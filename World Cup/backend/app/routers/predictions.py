from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from datetime import datetime
from bson import ObjectId
import asyncio

from app.models.match import (
    Match, PredictionCreate, PredictionResponse,
    SimulationRequest, SimulationResult, MatchStatus, PredictionOutcome
)
from app.services.ai_engine import (
    generate_ai_prediction, run_tournament_simulation, ELO_RATINGS, TEAM_FLAGS
)
from app.middleware.auth import get_current_user, get_optional_user
from app.database import get_database

router = APIRouter(prefix="/predictions", tags=["AI Predictions"])


# ── Matches ───────────────────────────────────────────────────────────────────

@router.get("/matches", summary="List all matches with AI predictions")
async def list_matches(
    stage: str = Query(None, description="Filter by stage"),
    city: str = Query(None),
    limit: int = Query(20, ge=1, le=100),
    skip: int = Query(0, ge=0),
    current_user: dict = Depends(get_optional_user),
):
    db = get_database()
    query: dict = {}
    if stage:
        query["stage"] = stage
    if city:
        query["city"] = {"$regex": city, "$options": "i"}

    cursor = db.matches.find(query).sort("kickoff", 1).skip(skip).limit(limit)
    matches = []
    async for doc in cursor:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        matches.append(doc)

    total = await db.matches.count_documents(query)
    return {"total": total, "matches": matches}


@router.get("/matches/{match_id}", summary="Get a single match with full AI prediction")
async def get_match(match_id: str):
    db = get_database()
    try:
        doc = await db.matches.find_one({"_id": ObjectId(match_id)})
    except Exception:
        raise HTTPException(status_code=422, detail="Invalid match ID")

    if not doc:
        raise HTTPException(status_code=404, detail="Match not found")

    # Generate fresh AI prediction if not cached
    if not doc.get("ai_prediction"):
        prediction = generate_ai_prediction(
            home_team=doc["home_team"],
            away_team=doc["away_team"],
            home_elo=doc.get("home_elo"),
            away_elo=doc.get("away_elo"),
            stage=doc.get("stage", "group_stage"),
        )
        await db.matches.update_one(
            {"_id": ObjectId(match_id)},
            {"$set": {"ai_prediction": prediction.model_dump()}}
        )
        doc["ai_prediction"] = prediction.model_dump()

    doc["id"] = str(doc["_id"])
    del doc["_id"]
    return doc


@router.post("/matches/{match_id}/ai-analysis", summary="Force-refresh AI analysis for a match")
async def refresh_ai_analysis(match_id: str):
    db = get_database()
    try:
        doc = await db.matches.find_one({"_id": ObjectId(match_id)})
    except Exception:
        raise HTTPException(status_code=422, detail="Invalid match ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Match not found")

    prediction = generate_ai_prediction(
        home_team=doc["home_team"],
        away_team=doc["away_team"],
        home_elo=doc.get("home_elo"),
        away_elo=doc.get("away_elo"),
        stage=doc.get("stage", "group_stage"),
    )
    await db.matches.update_one(
        {"_id": ObjectId(match_id)},
        {"$set": {"ai_prediction": prediction.model_dump(), "updated_at": datetime.utcnow()}}
    )
    return prediction


# ── Head-to-Head Quick Prediction ────────────────────────────────────────────

@router.get("/quick-predict", summary="Quick AI prediction for any two teams")
async def quick_predict(
    home: str = Query(..., description="Home team name"),
    away: str = Query(..., description="Away team name"),
    stage: str = Query("group_stage"),
):
    if home not in ELO_RATINGS:
        raise HTTPException(status_code=404, detail=f"Team '{home}' not found")
    if away not in ELO_RATINGS:
        raise HTTPException(status_code=404, detail=f"Team '{away}' not found")

    prediction = generate_ai_prediction(
        home_team=home,
        away_team=away,
        stage=stage,
    )
    return {
        "home_team": {"name": home, "flag": TEAM_FLAGS.get(home, "🏳️"), "elo": ELO_RATINGS[home]},
        "away_team": {"name": away, "flag": TEAM_FLAGS.get(away, "🏳️"), "elo": ELO_RATINGS[away]},
        "prediction": prediction,
    }


# ── Tournament Simulation ─────────────────────────────────────────────────────

@router.post("/simulate", response_model=SimulationResult, summary="Run Monte Carlo tournament simulation")
async def simulate_tournament(
    body: SimulationRequest,
    current_user: dict = Depends(get_optional_user),
):
    db = get_database()
    simulations = body.simulations

    # Check simulation cache (skip for small runs)
    cache_key = f"sim_{simulations}_{body.include_upsets}"
    if simulations >= 1000:
        cached = await db.simulations.find_one({"cache_key": cache_key})
        if cached:
            cached["id"] = str(cached["_id"])
            del cached["_id"]
            del cached["cache_key"]
            return SimulationResult(**cached)

    # Run simulation in a thread pool to avoid blocking the event loop
    result = await asyncio.get_event_loop().run_in_executor(
        None,
        run_tournament_simulation,
        simulations,
        body.include_upsets,
    )

    # Cache result
    if simulations >= 1000:
        await db.simulations.insert_one({
            **result.model_dump(),
            "cache_key": cache_key,
        })

    return result


@router.get("/teams", summary="List all teams with Elo ratings and championship odds")
async def list_teams():
    """Returns all 32 teams ranked by Elo rating."""
    teams = []
    for name, elo in sorted(ELO_RATINGS.items(), key=lambda x: x[1], reverse=True):
        teams.append({
            "name":  name,
            "flag":  TEAM_FLAGS.get(name, "🏳️"),
            "elo":   elo,
        })
    return {"teams": teams}


# ── User Predictions (Auth Required) ─────────────────────────────────────────

@router.post("/my-predictions", response_model=PredictionResponse, status_code=201)
async def submit_prediction(
    body: PredictionCreate,
    current_user: dict = Depends(get_current_user),
):
    db = get_database()

    # Verify match exists and hasn't started
    try:
        match = await db.matches.find_one({"_id": ObjectId(body.match_id)})
    except Exception:
        raise HTTPException(status_code=422, detail="Invalid match ID")
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    if match.get("status") in [MatchStatus.LIVE, MatchStatus.FINISHED]:
        raise HTTPException(status_code=400, detail="Cannot predict after match has started")

    # Upsert prediction (one per user per match)
    now = datetime.utcnow()
    pred_doc = {
        "user_id":              current_user["id"],
        "match_id":             body.match_id,
        "predicted_outcome":    body.predicted_outcome,
        "predicted_home_score": body.predicted_home_score,
        "predicted_away_score": body.predicted_away_score,
        "actual_outcome":       None,
        "is_correct":           None,
        "points_earned":        0,
        "created_at":           now,
        "updated_at":           now,
    }

    existing = await db.predictions.find_one({
        "user_id": current_user["id"],
        "match_id": body.match_id,
    })

    if existing:
        await db.predictions.update_one(
            {"_id": existing["_id"]},
            {"$set": {**pred_doc, "created_at": existing["created_at"]}}
        )
        pred_doc["id"] = str(existing["_id"])
    else:
        result = await db.predictions.insert_one(pred_doc)
        pred_doc["id"] = str(result.inserted_id)
        # Increment user prediction count
        await db.users.update_one(
            {"_id": ObjectId(current_user["id"])},
            {"$inc": {"total_predictions": 1}}
        )

    return PredictionResponse(**pred_doc)


@router.get("/my-predictions", summary="Get all predictions submitted by the current user")
async def get_my_predictions(
    current_user: dict = Depends(get_current_user),
    limit: int = Query(50, ge=1, le=200),
    skip: int = Query(0, ge=0),
):
    db = get_database()
    cursor = db.predictions.find(
        {"user_id": current_user["id"]}
    ).sort("created_at", -1).skip(skip).limit(limit)

    predictions = []
    async for doc in cursor:
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        predictions.append(doc)

    return {
        "total": await db.predictions.count_documents({"user_id": current_user["id"]}),
        "predictions": predictions,
    }


# ── Internal: Score Predictions After Match Ends ─────────────────────────────

@router.post("/matches/{match_id}/score-predictions", include_in_schema=False)
async def score_predictions(match_id: str, background_tasks: BackgroundTasks):
    """Called internally after a match finishes to award points."""
    background_tasks.add_task(_award_prediction_points, match_id)
    return {"status": "scoring queued"}


async def _award_prediction_points(match_id: str):
    db = get_database()
    match = await db.matches.find_one({"_id": ObjectId(match_id)})
    if not match or not match.get("result"):
        return

    result = match["result"]
    hs, as_ = result["home_score"], result["away_score"]
    actual_outcome = (
        PredictionOutcome.HOME_WIN if hs > as_
        else PredictionOutcome.AWAY_WIN if as_ > hs
        else PredictionOutcome.DRAW
    )

    cursor = db.predictions.find({"match_id": match_id, "is_correct": None})
    async for pred in cursor:
        is_correct = pred["predicted_outcome"] == actual_outcome
        score_bonus = (
            pred["predicted_home_score"] == hs and
            pred["predicted_away_score"] == as_
        )
        points = 10 if is_correct else 0
        points += 5 if score_bonus else 0

        await db.predictions.update_one(
            {"_id": pred["_id"]},
            {"$set": {
                "actual_outcome": actual_outcome,
                "is_correct":     is_correct,
                "points_earned":  points,
            }}
        )

        if points > 0:
            await db.users.update_one(
                {"_id": ObjectId(pred["user_id"])},
                {"$inc": {
                    "points": points,
                    "correct_predictions": 1 if is_correct else 0,
                }}
            )
            await db.leaderboard.update_one(
                {"user_id": pred["user_id"]},
                {"$inc": {"points": points}},
                upsert=True,
            )
