from fastapi import APIRouter, Depends, HTTPException, Query, status
from datetime import datetime
from bson import ObjectId
import secrets

from app.middleware.auth import get_current_user
from app.database import get_database

router = APIRouter(prefix="/social", tags=["Leaderboard & Social"])


# ── Global Leaderboard ────────────────────────────────────────────────────────

@router.get("/leaderboard", summary="Global prediction leaderboard")
async def global_leaderboard(
    limit: int = Query(50, ge=1, le=100),
    skip: int = Query(0, ge=0),
):
    db = get_database()
    pipeline = [
        {"$sort": {"points": -1}},
        {"$skip": skip},
        {"$limit": limit},
        {"$lookup": {
            "from": "users",
            "localField": "user_id",
            "foreignField": "_id",         # won't join on string but we enrich below
            "as": "user_data",
        }},
        {"$project": {
            "_id": 0,
            "user_id": 1,
            "username": 1,
            "points": 1,
            "accuracy": 1,
            "predictions": 1,
        }},
    ]

    entries = []
    async for doc in db.leaderboard.find({}).sort("points", -1).skip(skip).limit(limit):
        # Enrich with user badge/avatar
        user = await db.users.find_one({"_id": ObjectId(doc["user_id"])}) if ObjectId.is_valid(doc["user_id"]) else None
        entries.append({
            "rank":        skip + len(entries) + 1,
            "user_id":     doc["user_id"],
            "username":    doc["username"],
            "points":      doc["points"],
            "accuracy":    doc.get("accuracy", 0),
            "predictions": doc.get("predictions", 0),
            "avatar_url":  user.get("avatar_url") if user else None,
            "badges":      user.get("badges", []) if user else [],
            "favorite_team": user.get("favorite_team") if user else None,
        })

    total = await db.leaderboard.count_documents({})
    return {"total": total, "skip": skip, "entries": entries}


@router.get("/leaderboard/my-rank", summary="Get the current user's leaderboard rank")
async def my_rank(current_user: dict = Depends(get_current_user)):
    db = get_database()
    entry = await db.leaderboard.find_one({"user_id": current_user["id"]})
    if not entry:
        return {"rank": None, "points": 0, "accuracy": 0}

    rank = await db.leaderboard.count_documents({"points": {"$gt": entry["points"]}}) + 1
    return {
        "rank":        rank,
        "points":      entry["points"],
        "accuracy":    entry.get("accuracy", 0),
        "predictions": entry.get("predictions", 0),
    }


# ── Private Leagues ───────────────────────────────────────────────────────────

@router.post("/leagues", status_code=status.HTTP_201_CREATED, summary="Create a private prediction league")
async def create_league(
    body: dict,
    current_user: dict = Depends(get_current_user),
):
    name = body.get("name", "").strip()
    if not name or len(name) > 60:
        raise HTTPException(status_code=422, detail="League name must be 1-60 characters")

    db = get_database()

    # Check user hasn't already created too many leagues
    count = await db.leagues.count_documents({"created_by": current_user["id"]})
    if count >= 5:
        raise HTTPException(status_code=400, detail="Maximum 5 leagues per user")

    invite_code = secrets.token_urlsafe(8).upper()
    now = datetime.utcnow()
    league_doc = {
        "name":       name,
        "created_by": current_user["id"],
        "invite_code": invite_code,
        "members": [{
            "user_id":  current_user["id"],
            "username": current_user["username"],
            "role":     "admin",
            "joined_at": now,
        }],
        "max_members": body.get("max_members", 20),
        "is_public":   body.get("is_public", False),
        "created_at": now,
    }

    result = await db.leagues.insert_one(league_doc)
    return {
        "id":          str(result.inserted_id),
        "name":        name,
        "invite_code": invite_code,
        "members":     1,
        "message":     f"Share your invite code: {invite_code}",
    }


@router.post("/leagues/join", summary="Join a league with an invite code")
async def join_league(
    body: dict,
    current_user: dict = Depends(get_current_user),
):
    invite_code = body.get("invite_code", "").strip().upper()
    if not invite_code:
        raise HTTPException(status_code=422, detail="invite_code required")

    db = get_database()
    league = await db.leagues.find_one({"invite_code": invite_code})
    if not league:
        raise HTTPException(status_code=404, detail="Invalid invite code")

    # Already a member?
    member_ids = [m["user_id"] for m in league.get("members", [])]
    if current_user["id"] in member_ids:
        raise HTTPException(status_code=400, detail="Already a member of this league")

    if len(member_ids) >= league.get("max_members", 20):
        raise HTTPException(status_code=400, detail="League is full")

    new_member = {
        "user_id":  current_user["id"],
        "username": current_user["username"],
        "role":     "member",
        "joined_at": datetime.utcnow(),
    }
    await db.leagues.update_one(
        {"_id": league["_id"]},
        {"$push": {"members": new_member}}
    )
    return {"message": f"Joined league '{league['name']}' successfully", "league_id": str(league["_id"])}


@router.get("/leagues/my-leagues", summary="Get leagues the current user belongs to")
async def my_leagues(current_user: dict = Depends(get_current_user)):
    db = get_database()
    leagues = []
    async for doc in db.leagues.find({"members.user_id": current_user["id"]}):
        leagues.append({
            "id":          str(doc["_id"]),
            "name":        doc["name"],
            "invite_code": doc["invite_code"] if doc["created_by"] == current_user["id"] else None,
            "members":     len(doc.get("members", [])),
            "is_admin":    doc["created_by"] == current_user["id"],
        })
    return {"leagues": leagues}


@router.get("/leagues/{league_id}", summary="Get league details and mini-leaderboard")
async def get_league(
    league_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = get_database()
    try:
        league = await db.leagues.find_one({"_id": ObjectId(league_id)})
    except Exception:
        raise HTTPException(status_code=422, detail="Invalid league ID")
    if not league:
        raise HTTPException(status_code=404, detail="League not found")

    # Auth check — must be a member
    member_ids = [m["user_id"] for m in league.get("members", [])]
    if current_user["id"] not in member_ids:
        raise HTTPException(status_code=403, detail="Not a member of this league")

    # Build leaderboard for this league
    member_leaderboard = []
    for member in league.get("members", []):
        entry = await db.leaderboard.find_one({"user_id": member["user_id"]})
        member_leaderboard.append({
            "user_id":  member["user_id"],
            "username": member["username"],
            "role":     member["role"],
            "points":   entry["points"] if entry else 0,
            "accuracy": entry.get("accuracy", 0) if entry else 0,
        })

    member_leaderboard.sort(key=lambda x: x["points"], reverse=True)
    for i, m in enumerate(member_leaderboard):
        m["rank"] = i + 1

    return {
        "id":          str(league["_id"]),
        "name":        league["name"],
        "created_by":  league["created_by"],
        "invite_code": league["invite_code"] if league["created_by"] == current_user["id"] else None,
        "members":     member_leaderboard,
        "created_at":  league["created_at"],
    }


# ── Achievements / Badges ─────────────────────────────────────────────────────

BADGE_DEFINITIONS = {
    "🆕 New Fan":         "Welcome to World Cup 2026 AI Fan Guide!",
    "🎯 First Prediction": "Made your first match prediction",
    "🔥 5-Day Streak":    "Submitted predictions 5 days in a row",
    "✅ 80% Accuracy":    "Achieved 80%+ prediction accuracy over 10+ matches",
    "⚡ Speed Demon":     "Submitted a prediction within 5 minutes of it opening",
    "🧠 AI Beater":       "Outperformed the AI model in a match prediction",
    "🏆 Champion Caller": "Correctly predicted the tournament winner",
    "🌍 Globetrotter":    "Viewed city guides for all 16 host cities",
    "🎮 Simulator":       "Ran 10+ tournament simulations",
    "🥇 Top 1%":          "Reached top 1% on the global leaderboard",
    "🔗 Google Fan":      "Signed in with Google",
}


@router.get("/badges", summary="Get all available achievement badges")
async def list_badges():
    return {
        "badges": [
            {"badge": badge, "description": desc}
            for badge, desc in BADGE_DEFINITIONS.items()
        ]
    }


@router.get("/badges/my-badges", summary="Get the current user's earned badges")
async def my_badges(current_user: dict = Depends(get_current_user)):
    return {
        "earned":    current_user.get("badges", []),
        "available": [b for b in BADGE_DEFINITIONS if b not in current_user.get("badges", [])],
    }


async def check_and_award_badges(user_id: str):
    """Background task: check if user qualifies for new badges."""
    db = get_database()
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        return

    new_badges = []
    current_badges = user.get("badges", [])

    # First prediction badge
    if user.get("total_predictions", 0) >= 1 and "🎯 First Prediction" not in current_badges:
        new_badges.append("🎯 First Prediction")

    # 80% accuracy
    if user.get("accuracy_score", 0) >= 80 and user.get("total_predictions", 0) >= 10:
        if "✅ 80% Accuracy" not in current_badges:
            new_badges.append("✅ 80% Accuracy")

    # Top 1%
    lb_entry = await db.leaderboard.find_one({"user_id": user_id})
    if lb_entry:
        rank = await db.leaderboard.count_documents({"points": {"$gt": lb_entry["points"]}}) + 1
        total = await db.leaderboard.count_documents({})
        if rank / total <= 0.01 and "🥇 Top 1%" not in current_badges:
            new_badges.append("🥇 Top 1%")

    if new_badges:
        await db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$addToSet": {"badges": {"$each": new_badges}}}
        )
