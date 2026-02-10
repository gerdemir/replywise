from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.responses import RedirectResponse
from datetime import datetime
import httpx

from app.models.user import UserRegister, UserLogin, UserUpdate, UserPublic, Token, UserInDB
from app.services.auth_service import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    decode_token, get_token_expiry_seconds,
)
from app.middleware.auth import get_current_user
from app.database import get_database
from app.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ── Register ─────────────────────────────────────────────────────────────────

@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
async def register(body: UserRegister):
    db = get_database()

    # Check duplicates
    if await db.users.find_one({"email": body.email}):
        raise HTTPException(status_code=409, detail="Email already registered")
    if await db.users.find_one({"username": body.username}):
        raise HTTPException(status_code=409, detail="Username already taken")

    user_doc = {
        "username":           body.username,
        "email":              body.email,
        "hashed_password":    hash_password(body.password),
        "favorite_team":      body.favorite_team,
        "avatar_url":         None,
        "accuracy_score":     0.0,
        "total_predictions":  0,
        "correct_predictions": 0,
        "points":             0,
        "badges":             ["🆕 New Fan"],
        "is_active":          True,
        "is_verified":        False,
        "oauth_provider":     None,
        "oauth_sub":          None,
        "created_at":         datetime.utcnow(),
        "updated_at":         datetime.utcnow(),
    }

    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    # Create leaderboard entry
    await db.leaderboard.insert_one({
        "user_id":    user_id,
        "username":   body.username,
        "points":     0,
        "accuracy":   0.0,
        "predictions": 0,
        "updated_at": datetime.utcnow(),
    })

    return Token(
        access_token=create_access_token(user_id),
        refresh_token=create_refresh_token(user_id),
        expires_in=get_token_expiry_seconds(),
    )


# ── Login ─────────────────────────────────────────────────────────────────────

@router.post("/login", response_model=Token)
async def login(body: UserLogin):
    db = get_database()
    user = await db.users.find_one({"email": body.email})

    if not user or not verify_password(body.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account deactivated")

    user_id = str(user["_id"])
    return Token(
        access_token=create_access_token(user_id),
        refresh_token=create_refresh_token(user_id),
        expires_in=get_token_expiry_seconds(),
    )


# ── Refresh Token ─────────────────────────────────────────────────────────────

@router.post("/refresh", response_model=Token)
async def refresh_token(body: dict):
    token = body.get("refresh_token")
    if not token:
        raise HTTPException(status_code=422, detail="refresh_token required")

    payload = decode_token(token)
    if payload.type != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")

    db = get_database()
    from bson import ObjectId
    user = await db.users.find_one({"_id": ObjectId(payload.sub)})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    user_id = str(user["_id"])
    return Token(
        access_token=create_access_token(user_id),
        refresh_token=create_refresh_token(user_id),
        expires_in=get_token_expiry_seconds(),
    )


# ── Me / Profile ──────────────────────────────────────────────────────────────

@router.get("/me", response_model=UserPublic)
async def get_me(current_user: dict = Depends(get_current_user)):
    # Fetch rank from leaderboard
    db = get_database()
    lb_entry = await db.leaderboard.find_one({"user_id": current_user["id"]})
    rank = None
    if lb_entry:
        rank = await db.leaderboard.count_documents({"points": {"$gt": lb_entry["points"]}}) + 1

    return UserPublic(
        id=current_user["id"],
        username=current_user["username"],
        email=current_user["email"],
        favorite_team=current_user.get("favorite_team"),
        avatar_url=current_user.get("avatar_url"),
        accuracy_score=current_user.get("accuracy_score", 0.0),
        total_predictions=current_user.get("total_predictions", 0),
        points=current_user.get("points", 0),
        rank=rank,
        badges=current_user.get("badges", []),
        created_at=current_user["created_at"],
    )


@router.patch("/me", response_model=UserPublic)
async def update_profile(
    body: UserUpdate,
    current_user: dict = Depends(get_current_user),
):
    db = get_database()
    from bson import ObjectId

    updates = body.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=422, detail="No fields to update")

    updates["updated_at"] = datetime.utcnow()
    await db.users.update_one(
        {"_id": ObjectId(current_user["id"])},
        {"$set": updates}
    )
    return await get_me(current_user)


# ── Google OAuth ──────────────────────────────────────────────────────────────

@router.get("/google")
async def google_oauth_redirect():
    """Redirect user to Google consent screen."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=501, detail="Google OAuth not configured")

    params = (
        f"client_id={settings.GOOGLE_CLIENT_ID}"
        f"&redirect_uri={settings.GOOGLE_REDIRECT_URI}"
        f"&response_type=code"
        f"&scope=openid%20email%20profile"
        f"&access_type=offline"
    )
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@router.get("/google/callback", response_model=Token)
async def google_oauth_callback(code: str):
    """Handle Google OAuth callback, create/login user."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=501, detail="Google OAuth not configured")

    async with httpx.AsyncClient() as client:
        # Exchange code for tokens
        token_resp = await client.post("https://oauth2.googleapis.com/token", data={
            "client_id":     settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "code":          code,
            "grant_type":    "authorization_code",
            "redirect_uri":  settings.GOOGLE_REDIRECT_URI,
        })
        if token_resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Google token exchange failed")

        id_token = token_resp.json().get("id_token")
        userinfo_resp = await client.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {token_resp.json()['access_token']}"}
        )
        google_user = userinfo_resp.json()

    db = get_database()
    existing = await db.users.find_one({"email": google_user["email"]})

    if existing:
        user_id = str(existing["_id"])
    else:
        # Auto-register
        username_base = google_user.get("given_name", "fan").lower().replace(" ", "_")
        username = username_base
        counter = 1
        while await db.users.find_one({"username": username}):
            username = f"{username_base}{counter}"
            counter += 1

        doc = {
            "username":           username,
            "email":              google_user["email"],
            "hashed_password":    "",
            "favorite_team":      None,
            "avatar_url":         google_user.get("picture"),
            "accuracy_score":     0.0,
            "total_predictions":  0,
            "correct_predictions": 0,
            "points":             0,
            "badges":             ["🔗 Google Fan"],
            "is_active":          True,
            "is_verified":        True,
            "oauth_provider":     "google",
            "oauth_sub":          google_user["sub"],
            "created_at":         datetime.utcnow(),
            "updated_at":         datetime.utcnow(),
        }
        result = await db.users.insert_one(doc)
        user_id = str(result.inserted_id)

    return Token(
        access_token=create_access_token(user_id),
        refresh_token=create_refresh_token(user_id),
        expires_in=get_token_expiry_seconds(),
    )
