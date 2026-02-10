from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime
from bson import ObjectId


class PyObjectId(str):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(str(v)):
            raise ValueError(f"Invalid ObjectId: {v}")
        return str(v)


# ── Request / Input Models ──────────────────────────────────────────────────

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_]+$")
    email: EmailStr
    password: str = Field(..., min_length=8)
    favorite_team: Optional[str] = None

    model_config = {"json_schema_extra": {
        "example": {
            "username": "alexsterling",
            "email": "alex@example.com",
            "password": "securepassword",
            "favorite_team": "Brazil"
        }
    }}


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=30)
    favorite_team: Optional[str] = None
    avatar_url: Optional[str] = None


# ── Response / Output Models ────────────────────────────────────────────────

class UserPublic(BaseModel):
    """Safe public user profile — no password hash."""
    id: str
    username: str
    email: str
    favorite_team: Optional[str] = None
    avatar_url: Optional[str] = None
    accuracy_score: float = 0.0
    total_predictions: int = 0
    points: int = 0
    rank: Optional[int] = None
    badges: list[str] = []
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Database Document Model ─────────────────────────────────────────────────

class UserInDB(BaseModel):
    """Full user document as stored in MongoDB."""
    id: Optional[str] = Field(None, alias="_id")
    username: str
    email: str
    hashed_password: str
    favorite_team: Optional[str] = None
    avatar_url: Optional[str] = None
    accuracy_score: float = 0.0
    total_predictions: int = 0
    correct_predictions: int = 0
    points: int = 0
    badges: list[str] = []
    is_active: bool = True
    is_verified: bool = False
    oauth_provider: Optional[str] = None   # "google" | None
    oauth_sub: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


# ── Token Models ─────────────────────────────────────────────────────────────

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int    # seconds


class TokenPayload(BaseModel):
    sub: str            # user_id
    type: str           # "access" | "refresh"
    exp: Optional[int] = None
