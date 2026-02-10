from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class MatchStage(str, Enum):
    GROUP = "group_stage"
    R16 = "round_of_16"
    QF = "quarter_final"
    SF = "semi_final"
    THIRD = "third_place"
    FINAL = "final"


class MatchStatus(str, Enum):
    SCHEDULED = "scheduled"
    LIVE = "live"
    FINISHED = "finished"
    POSTPONED = "postponed"


# ── Match Models ─────────────────────────────────────────────────────────────

class AIPrediction(BaseModel):
    home_win_prob: float            # 0-100
    draw_prob: float
    away_win_prob: float
    predicted_home_score: float
    predicted_away_score: float
    confidence: float               # 0-100
    model_version: str = "v1.0"
    data_points_analyzed: int = 0
    key_factors: list[str] = []


class MatchResult(BaseModel):
    home_score: int
    away_score: int
    penalties_home: Optional[int] = None
    penalties_away: Optional[int] = None


class Match(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    match_number: int
    stage: MatchStage
    group: Optional[str] = None     # "A", "B", ... for group stage
    home_team: str
    away_team: str
    home_flag: str
    away_flag: str
    kickoff: datetime
    stadium: str
    city: str
    status: MatchStatus = MatchStatus.SCHEDULED
    result: Optional[MatchResult] = None
    ai_prediction: Optional[AIPrediction] = None
    # Team stats for prediction engine
    home_elo: float = 1500.0
    away_elo: float = 1500.0
    attendance: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


# ── User Prediction Models ────────────────────────────────────────────────────

class PredictionOutcome(str, Enum):
    HOME_WIN = "home_win"
    DRAW = "draw"
    AWAY_WIN = "away_win"


class PredictionCreate(BaseModel):
    match_id: str
    predicted_outcome: PredictionOutcome
    predicted_home_score: int = Field(..., ge=0, le=20)
    predicted_away_score: int = Field(..., ge=0, le=20)

    model_config = {"json_schema_extra": {
        "example": {
            "match_id": "664a1b2c3d4e5f6789abcdef",
            "predicted_outcome": "home_win",
            "predicted_home_score": 2,
            "predicted_away_score": 1
        }
    }}


class PredictionResponse(BaseModel):
    id: str
    user_id: str
    match_id: str
    predicted_outcome: PredictionOutcome
    predicted_home_score: int
    predicted_away_score: int
    actual_outcome: Optional[PredictionOutcome] = None
    is_correct: Optional[bool] = None
    points_earned: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Simulation Models ────────────────────────────────────────────────────────

class SimulationRequest(BaseModel):
    match_id: Optional[str] = None          # None = full tournament
    simulations: int = Field(default=10_000, ge=100, le=100_000)
    include_upsets: bool = True             # model upset probability


class TeamSimResult(BaseModel):
    team: str
    flag: str
    group_stage_prob: float
    r16_prob: float
    qf_prob: float
    sf_prob: float
    final_prob: float
    champion_prob: float


class SimulationResult(BaseModel):
    simulation_id: str
    simulations_run: int
    duration_ms: float
    team_results: list[TeamSimResult]
    most_likely_final: dict          # {home: str, away: str, winner: str}
    model_version: str = "v1.0"
    created_at: datetime = Field(default_factory=datetime.utcnow)
