"""
Hyrion API — main application entry point.
"""
import time
import uuid

import sentry_sdk
import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address

from app.config import settings
from app.routers.auth import router as auth_router
from app.routers.snapshots import router as snapshots_router
from app.routers.resumes import router as resumes_router
from app.routers.cover_letters import router as cl_router
from app.routers.analytics import analytics_router, interview_router
from app.routers.jobs import router as jobs_router
from app.routers.profile import router as profile_router
from app.routers.interview_prep import router as prep_router

# ─────────────────────────────────────────────────────────────
# Sentry (production error tracking)
# ─────────────────────────────────────────────────────────────
if settings.SENTRY_DSN and settings.is_production:
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        traces_sample_rate=0.1,
        profiles_sample_rate=0.1,
        environment=settings.ENVIRONMENT,
    )

logger = structlog.get_logger()

# ─────────────────────────────────────────────────────────────
# Rate limiter
# ─────────────────────────────────────────────────────────────
limiter = Limiter(
    key_func=get_remote_address,
    storage_uri=settings.RATE_LIMIT_STORAGE,
    default_limits=["200/minute"],
)

# ─────────────────────────────────────────────────────────────
# App
# ─────────────────────────────────────────────────────────────
app = FastAPI(
    title="Hyrion API",
    version="1.0.0",
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
    openapi_url="/openapi.json" if not settings.is_production else None,
)

app.state.limiter = limiter

# ─────────────────────────────────────────────────────────────
# Middleware (order matters: outermost = first to handle request)
# ─────────────────────────────────────────────────────────────

# HTTPS redirect in production
if settings.is_production:
    from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware
    app.add_middleware(HTTPSRedirectMiddleware)
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["api.hyrion.io", "*.hyrion.io"],
    )

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # settings.ALLOWED_ORIGINS
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=600,
)

# Rate limiting
# app.add_middleware(SlowAPIMiddleware)


# ─────────────────────────────────────────────────────────────
# Security headers middleware
# ─────────────────────────────────────────────────────────────
@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    if settings.is_production:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    return response


# ─────────────────────────────────────────────────────────────
# Request ID + structured logging middleware
# ─────────────────────────────────────────────────────────────
# @app.middleware("http")
# async def request_logging(request: Request, call_next):
#     request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
#     start = time.perf_counter()
# 
#     structlog.contextvars.clear_contextvars()
#     structlog.contextvars.bind_contextvars(
#         request_id=request_id,
#         method=request.method,
#         path=request.url.path,
#     )
# 
#     response = await call_next(request)
#     duration_ms = round((time.perf_counter() - start) * 1000, 2)
# 
#     logger.info(
#         "request_complete",
#         status=response.status_code,
#         duration_ms=duration_ms,
#     )
# 
#     response.headers["X-Request-ID"] = request_id
#     return response


# ─────────────────────────────────────────────────────────────
# Exception handlers
# ─────────────────────────────────────────────────────────────
@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Please slow down."},
        headers={"Retry-After": "60"},
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    import traceback
    traceback.print_exc()
    logger.error("unhandled_exception", exc_info=exc, path=request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": f"Error: {str(exc)}"},
    )


# ─────────────────────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────────────────────
API_PREFIX = "/api/v1"

# ─────────────────────────────────────────────────────────────
# Include Routers
# ─────────────────────────────────────────────────────────────
@app.post("/api/v1/test_upload")
async def test_upload(request: Request):
    print("Test upload triggered!")
    print(request.headers)
    body = await request.body()
    print(f"Body length: {len(body)}")
    return {"message": "received"}

app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(snapshots_router, prefix=API_PREFIX)
app.include_router(resumes_router, prefix=API_PREFIX)
app.include_router(cl_router, prefix=API_PREFIX)
app.include_router(analytics_router, prefix=API_PREFIX)
app.include_router(interview_router, prefix=API_PREFIX)
app.include_router(jobs_router, prefix=API_PREFIX)
app.include_router(profile_router, prefix=API_PREFIX)
app.include_router(prep_router, prefix=API_PREFIX)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
