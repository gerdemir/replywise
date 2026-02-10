from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING
from app.config import settings
import logging

logger = logging.getLogger(__name__)

client: AsyncIOMotorClient = None


async def connect_to_mongo():
    global client
    logger.info("Connecting to MongoDB...")
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    # Verify connection
    await client.admin.command("ping")
    logger.info("✅ MongoDB connected successfully")
    await create_indexes()


async def close_mongo_connection():
    global client
    if client:
        client.close()
        logger.info("MongoDB connection closed")


def get_database():
    return client[settings.MONGODB_DB_NAME]


async def create_indexes():
    """Create all MongoDB indexes for performance."""
    db = get_database()

    # Users
    await db.users.create_index([("email", ASCENDING)], unique=True)
    await db.users.create_index([("username", ASCENDING)], unique=True)

    # Matches
    await db.matches.create_index([("kickoff", ASCENDING)])
    await db.matches.create_index([("home_team", ASCENDING), ("away_team", ASCENDING)])
    await db.matches.create_index([("city", ASCENDING)])

    # Predictions
    await db.predictions.create_index([("user_id", ASCENDING), ("match_id", ASCENDING)], unique=True)
    await db.predictions.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])

    # Leaderboard
    await db.leaderboard.create_index([("points", DESCENDING)])
    await db.leaderboard.create_index([("user_id", ASCENDING)], unique=True)

    # Simulation results (TTL: 1 hour cache)
    await db.simulations.create_index([("created_at", ASCENDING)], expireAfterSeconds=3600)

    logger.info("✅ Database indexes created")
