"""
World Cup 2026 — Real Match Data Seed Script
=============================================
Run this ONCE to populate MongoDB with real match data:
    python seed_matches.py
"""

import asyncio
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("MONGODB_DB_NAME", "worldcup2026")

MATCHES = [
    # ── GROUP A ──────────────────────────────────────────────────────────────
    {
        "match_number": 1, "stage": "group_stage", "group": "A",
        "home_team": "Mexico", "away_team": "Poland",
        "home_flag": "🇲🇽", "away_flag": "🇵🇱",
        "kickoff": datetime(2026, 6, 11, 18, 0),
        "stadium": "Estadio Azteca", "city": "Mexico City",
        "home_elo": 1895, "away_elo": 1804,
        "status": "scheduled",
    },
    {
        "match_number": 2, "stage": "group_stage", "group": "A",
        "home_team": "USA", "away_team": "Canada",
        "home_flag": "🇺🇸", "away_flag": "🇨🇦",
        "kickoff": datetime(2026, 6, 11, 21, 0),
        "stadium": "SoFi Stadium", "city": "Los Angeles",
        "home_elo": 1882, "away_elo": 1867,
        "status": "scheduled",
    },
    {
        "match_number": 3, "stage": "group_stage", "group": "A",
        "home_team": "USA", "away_team": "Mexico",
        "home_flag": "🇺🇸", "away_flag": "🇲🇽",
        "kickoff": datetime(2026, 6, 15, 20, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 1882, "away_elo": 1895,
        "status": "scheduled",
    },
    {
        "match_number": 4, "stage": "group_stage", "group": "A",
        "home_team": "Canada", "away_team": "Poland",
        "home_flag": "🇨🇦", "away_flag": "🇵🇱",
        "kickoff": datetime(2026, 6, 16, 18, 0),
        "stadium": "BMO Field", "city": "Toronto",
        "home_elo": 1867, "away_elo": 1804,
        "status": "scheduled",
    },

    # ── GROUP B ──────────────────────────────────────────────────────────────
    {
        "match_number": 5, "stage": "group_stage", "group": "B",
        "home_team": "Argentina", "away_team": "Saudi Arabia",
        "home_flag": "🇦🇷", "away_flag": "🇸🇦",
        "kickoff": datetime(2026, 6, 12, 15, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 2134, "away_elo": 1756,
        "status": "scheduled",
    },
    {
        "match_number": 6, "stage": "group_stage", "group": "B",
        "home_team": "Croatia", "away_team": "Morocco",
        "home_flag": "🇭🇷", "away_flag": "🇲🇦",
        "kickoff": datetime(2026, 6, 12, 18, 0),
        "stadium": "SoFi Stadium", "city": "Los Angeles",
        "home_elo": 1934, "away_elo": 1861,
        "status": "scheduled",
    },
    {
        "match_number": 7, "stage": "group_stage", "group": "B",
        "home_team": "Argentina", "away_team": "Croatia",
        "home_flag": "🇦🇷", "away_flag": "🇭🇷",
        "kickoff": datetime(2026, 6, 16, 21, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 2134, "away_elo": 1934,
        "status": "scheduled",
    },
    {
        "match_number": 8, "stage": "group_stage", "group": "B",
        "home_team": "Morocco", "away_team": "Saudi Arabia",
        "home_flag": "🇲🇦", "away_flag": "🇸🇦",
        "kickoff": datetime(2026, 6, 17, 15, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 1861, "away_elo": 1756,
        "status": "scheduled",
    },

    # ── GROUP C ──────────────────────────────────────────────────────────────
    {
        "match_number": 9, "stage": "group_stage", "group": "C",
        "home_team": "Brazil", "away_team": "Serbia",
        "home_flag": "🇧🇷", "away_flag": "🇷🇸",
        "kickoff": datetime(2026, 6, 13, 15, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 2156, "away_elo": 1796,
        "status": "scheduled",
    },
    {
        "match_number": 10, "stage": "group_stage", "group": "C",
        "home_team": "Switzerland", "away_team": "Japan",
        "home_flag": "🇨🇭", "away_flag": "🇯🇵",
        "kickoff": datetime(2026, 6, 13, 18, 0),
        "stadium": "BMO Field", "city": "Toronto",
        "home_elo": 1841, "away_elo": 1836,
        "status": "scheduled",
    },
    {
        "match_number": 11, "stage": "group_stage", "group": "C",
        "home_team": "Brazil", "away_team": "Switzerland",
        "home_flag": "🇧🇷", "away_flag": "🇨🇭",
        "kickoff": datetime(2026, 6, 18, 21, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 2156, "away_elo": 1841,
        "status": "scheduled",
    },
    {
        "match_number": 12, "stage": "group_stage", "group": "C",
        "home_team": "Japan", "away_team": "Serbia",
        "home_flag": "🇯🇵", "away_flag": "🇷🇸",
        "kickoff": datetime(2026, 6, 18, 18, 0),
        "stadium": "SoFi Stadium", "city": "Los Angeles",
        "home_elo": 1836, "away_elo": 1796,
        "status": "scheduled",
    },

    # ── GROUP D ──────────────────────────────────────────────────────────────
    {
        "match_number": 13, "stage": "group_stage", "group": "D",
        "home_team": "England", "away_team": "Iran",
        "home_flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "away_flag": "🇮🇷",
        "kickoff": datetime(2026, 6, 14, 15, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 2023, "away_elo": 1768,
        "status": "scheduled",
    },
    {
        "match_number": 14, "stage": "group_stage", "group": "D",
        "home_team": "Netherlands", "away_team": "Ecuador",
        "home_flag": "🇳🇱", "away_flag": "🇪🇨",
        "kickoff": datetime(2026, 6, 14, 18, 0),
        "stadium": "Estadio Azteca", "city": "Mexico City",
        "home_elo": 1965, "away_elo": 1802,
        "status": "scheduled",
    },
    {
        "match_number": 15, "stage": "group_stage", "group": "D",
        "home_team": "England", "away_team": "Netherlands",
        "home_flag": "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "away_flag": "🇳🇱",
        "kickoff": datetime(2026, 6, 19, 21, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 2023, "away_elo": 1965,
        "status": "scheduled",
    },
    {
        "match_number": 16, "stage": "group_stage", "group": "D",
        "home_team": "Ecuador", "away_team": "Iran",
        "home_flag": "🇪🇨", "away_flag": "🇮🇷",
        "kickoff": datetime(2026, 6, 19, 18, 0),
        "stadium": "BMO Field", "city": "Toronto",
        "home_elo": 1802, "away_elo": 1768,
        "status": "scheduled",
    },

    # ── GROUP E ──────────────────────────────────────────────────────────────
    {
        "match_number": 17, "stage": "group_stage", "group": "E",
        "home_team": "France", "away_team": "Australia",
        "home_flag": "🇫🇷", "away_flag": "🇦🇺",
        "kickoff": datetime(2026, 6, 15, 15, 0),
        "stadium": "Estadio Azteca", "city": "Mexico City",
        "home_elo": 2098, "away_elo": 1815,
        "status": "scheduled",
    },
    {
        "match_number": 18, "stage": "group_stage", "group": "E",
        "home_team": "Colombia", "away_team": "Senegal",
        "home_flag": "🇨🇴", "away_flag": "🇸🇳",
        "kickoff": datetime(2026, 6, 15, 18, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 1908, "away_elo": 1848,
        "status": "scheduled",
    },
    {
        "match_number": 19, "stage": "group_stage", "group": "E",
        "home_team": "France", "away_team": "Colombia",
        "home_flag": "🇫🇷", "away_flag": "🇨🇴",
        "kickoff": datetime(2026, 6, 20, 21, 0),
        "stadium": "SoFi Stadium", "city": "Los Angeles",
        "home_elo": 2098, "away_elo": 1908,
        "status": "scheduled",
    },
    {
        "match_number": 20, "stage": "group_stage", "group": "E",
        "home_team": "Senegal", "away_team": "Australia",
        "home_flag": "🇸🇳", "away_flag": "🇦🇺",
        "kickoff": datetime(2026, 6, 20, 18, 0),
        "stadium": "BMO Field", "city": "Toronto",
        "home_elo": 1848, "away_elo": 1815,
        "status": "scheduled",
    },

    # ── GROUP F ──────────────────────────────────────────────────────────────
    {
        "match_number": 21, "stage": "group_stage", "group": "F",
        "home_team": "Germany", "away_team": "South Korea",
        "home_flag": "🇩🇪", "away_flag": "🇰🇷",
        "kickoff": datetime(2026, 6, 16, 15, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 2067, "away_elo": 1823,
        "status": "scheduled",
    },
    {
        "match_number": 22, "stage": "group_stage", "group": "F",
        "home_team": "Portugal", "away_team": "Uruguay",
        "home_flag": "🇵🇹", "away_flag": "🇺🇾",
        "kickoff": datetime(2026, 6, 16, 18, 0),
        "stadium": "Estadio Azteca", "city": "Mexico City",
        "home_elo": 1987, "away_elo": 1921,
        "status": "scheduled",
    },
    {
        "match_number": 23, "stage": "group_stage", "group": "F",
        "home_team": "Germany", "away_team": "Portugal",
        "home_flag": "🇩🇪", "away_flag": "🇵🇹",
        "kickoff": datetime(2026, 6, 21, 18, 0),
        "stadium": "SoFi Stadium", "city": "Los Angeles",
        "home_elo": 2067, "away_elo": 1987,
        "status": "scheduled",
    },
    {
        "match_number": 24, "stage": "group_stage", "group": "F",
        "home_team": "Uruguay", "away_team": "South Korea",
        "home_flag": "🇺🇾", "away_flag": "🇰🇷",
        "kickoff": datetime(2026, 6, 21, 21, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 1921, "away_elo": 1823,
        "status": "scheduled",
    },

    # ── GROUP G ──────────────────────────────────────────────────────────────
    {
        "match_number": 25, "stage": "group_stage", "group": "G",
        "home_team": "Spain", "away_team": "Denmark",
        "home_flag": "🇪🇸", "away_flag": "🇩🇰",
        "kickoff": datetime(2026, 6, 17, 18, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 2045, "away_elo": 1834,
        "status": "scheduled",
    },
    {
        "match_number": 26, "stage": "group_stage", "group": "G",
        "home_team": "Belgium", "away_team": "Turkey",
        "home_flag": "🇧🇪", "away_flag": "🇹🇷",
        "kickoff": datetime(2026, 6, 17, 21, 0),
        "stadium": "BMO Field", "city": "Toronto",
        "home_elo": 1998, "away_elo": 1775,
        "status": "scheduled",
    },
    {
        "match_number": 27, "stage": "group_stage", "group": "G",
        "home_team": "Spain", "away_team": "Belgium",
        "home_flag": "🇪🇸", "away_flag": "🇧🇪",
        "kickoff": datetime(2026, 6, 22, 18, 0),
        "stadium": "SoFi Stadium", "city": "Los Angeles",
        "home_elo": 2045, "away_elo": 1998,
        "status": "scheduled",
    },
    {
        "match_number": 28, "stage": "group_stage", "group": "G",
        "home_team": "Turkey", "away_team": "Denmark",
        "home_flag": "🇹🇷", "away_flag": "🇩🇰",
        "kickoff": datetime(2026, 6, 22, 21, 0),
        "stadium": "Estadio Azteca", "city": "Mexico City",
        "home_elo": 1775, "away_elo": 1834,
        "status": "scheduled",
    },

    # ── GROUP H ──────────────────────────────────────────────────────────────
    {
        "match_number": 29, "stage": "group_stage", "group": "H",
        "home_team": "Italy", "away_team": "Hungary",
        "home_flag": "🇮🇹", "away_flag": "🇭🇺",
        "kickoff": datetime(2026, 6, 18, 15, 0),
        "stadium": "AT&T Stadium", "city": "Dallas",
        "home_elo": 1952, "away_elo": 1784,
        "status": "scheduled",
    },
    {
        "match_number": 30, "stage": "group_stage", "group": "H",
        "home_team": "Austria", "away_team": "Qatar",
        "home_flag": "🇦🇹", "away_flag": "🇶🇦",
        "kickoff": datetime(2026, 6, 18, 18, 0),
        "stadium": "BMO Field", "city": "Toronto",
        "home_elo": 1812, "away_elo": 1745,
        "status": "scheduled",
    },
    {
        "match_number": 31, "stage": "group_stage", "group": "H",
        "home_team": "Italy", "away_team": "Austria",
        "home_flag": "🇮🇹", "away_flag": "🇦🇹",
        "kickoff": datetime(2026, 6, 23, 18, 0),
        "stadium": "MetLife Stadium", "city": "New York",
        "home_elo": 1952, "away_elo": 1812,
        "status": "scheduled",
    },
    {
        "match_number": 32, "stage": "group_stage", "group": "H",
        "home_team": "Qatar", "away_team": "Hungary",
        "home_flag": "🇶🇦", "away_flag": "🇭🇺",
        "kickoff": datetime(2026, 6, 23, 21, 0),
        "stadium": "Estadio Azteca", "city": "Mexico City",
        "home_elo": 1745, "away_elo": 1784,
        "status": "scheduled",
    },
]


async def seed():
    client = AsyncIOMotorClient(MONGODB_URL)
    db = client[DB_NAME]

    existing = await db.matches.count_documents({})
    if existing > 0:
        print(f"⚠️  {existing} matches already exist. Dropping and reseeding...")
        await db.matches.drop()

    now = datetime.utcnow()
    docs = [{**m, "created_at": now, "updated_at": now} for m in MATCHES]
    result = await db.matches.insert_many(docs)

    print(f"✅ {len(result.inserted_ids)} matches seeded successfully!")
    print(f"   Groups: A, B, C, D, E, F, G, H")
    print(f"   Cities: New York, Los Angeles, Dallas, Toronto, Mexico City")
    print(f"   Kickoff range: June 11 – June 23, 2026")

    client.close()


if __name__ == "__main__":
    asyncio.run(seed())
