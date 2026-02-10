from fastapi import APIRouter, HTTPException, Query, Depends
from datetime import datetime

from app.models.city import CityGuide, SafetyLevel
from app.middleware.auth import get_optional_user
from app.database import get_database

router = APIRouter(prefix="/cities", tags=["City Guide"])


# ── Seed data ─────────────────────────────────────────────────────────────────

HOST_CITIES_SEED = [
    {
        "city": "New York / New Jersey",
        "country": "USA",
        "flag": "🇺🇸",
        "timezone": "America/New_York",
        "language": "English",
        "currency": "USD",
        "coordinates": {"lat": 40.8128, "lng": -74.0742},
        "stadium": {
            "name": "MetLife Stadium",
            "capacity": 82500,
            "opened_year": 2010,
            "surface": "artificial",
            "roof": False,
            "nearest_metro": "Meadowlands Sports Complex (NJ Transit)",
            "parking_spaces": 28000,
            "accessibility_info": "Full ADA compliance, 82 accessible suites",
            "gate_opening_mins_before": 120,
        },
        "transport_options": [
            {"name": "NJ Transit", "description": "Direct train from Penn Station", "cost_estimate": "$8-12", "journey_time_mins": 25, "tip": "Buy tickets in advance on match days"},
            {"name": "NYC Subway", "description": "Take A/C/E/1/2/3 to Penn Station then NJ Transit", "cost_estimate": "$4.50", "journey_time_mins": 45},
            {"name": "Rideshare", "description": "Uber/Lyft available but expensive on match days", "cost_estimate": "$40-80", "journey_time_mins": 60, "tip": "Book 2 hours before kickoff"},
            {"name": "Fan Shuttle", "description": "Official FIFA fan shuttles from Times Square", "cost_estimate": "$20", "journey_time_mins": 50},
        ],
        "fan_zones": [
            {"name": "Central Park Fan Zone", "address": "Rumsey Playfield, Central Park", "capacity": 50000, "opening_hours": "10:00 - 23:00 on match days", "features": ["Big screens", "Food vendors", "Cultural performances", "Beer garden"]},
        ],
        "attractions": [
            {"name": "Statue of Liberty", "description": "Iconic American landmark on Liberty Island", "category": "landmark", "distance_from_stadium_km": 18, "entry_fee": "$24", "recommended": True},
            {"name": "Times Square", "description": "The heart of NYC — lights, entertainment, dining", "category": "landmark", "distance_from_stadium_km": 14, "recommended": True},
            {"name": "Brooklyn Bridge", "description": "Historic bridge with stunning Manhattan views", "category": "landmark", "distance_from_stadium_km": 22},
        ],
        "weather": {"condition": "Sunny", "temperature_celsius": 24, "humidity_percent": 58, "wind_kmh": 12, "uv_index": 6, "atmosphere_label": "Clear & Warm", "match_day_forecast": "Warm summer evening, minimal rain risk"},
        "safety_level": SafetyLevel.HIGH,
        "safety_tips": ["Keep valuables secure on subway", "Stay in well-lit areas at night", "Use official transport after matches"],
        "emergency_numbers": {"Police": "911", "Ambulance": "911", "FIFA Helpline": "+1-800-FIFA-26"},
        "ai_travel_tip": "Take the NJ Transit train — it's by far the fastest and cheapest option. Book tickets before match day as they sell out fast!",
        "total_matches": 8,
    },
    {
        "city": "Los Angeles",
        "country": "USA",
        "flag": "🇺🇸",
        "timezone": "America/Los_Angeles",
        "language": "English",
        "currency": "USD",
        "coordinates": {"lat": 33.9535, "lng": -118.3392},
        "stadium": {
            "name": "SoFi Stadium",
            "capacity": 70240,
            "opened_year": 2020,
            "surface": "artificial",
            "roof": True,
            "nearest_metro": "Aviation/LAX station (Metro K Line)",
            "parking_spaces": 13000,
            "accessibility_info": "Full ADA compliance, climate-controlled translucent roof",
            "gate_opening_mins_before": 120,
        },
        "transport_options": [
            {"name": "Metro K Line", "description": "Light rail to Inglewood from downtown LA", "cost_estimate": "$1.75", "journey_time_mins": 35, "tip": "Tap card recommended, avoid cash"},
            {"name": "LAX FlyAway Bus", "description": "Direct from LAX airport to Union Station", "cost_estimate": "$9.75", "journey_time_mins": 30},
            {"name": "Rideshare", "description": "Highly recommended over driving — no parking stress", "cost_estimate": "$25-50", "journey_time_mins": 40},
        ],
        "fan_zones": [
            {"name": "Venice Beach Fan Zone", "address": "Venice Beach Boardwalk", "capacity": 30000, "opening_hours": "09:00 - 22:00", "features": ["Beach football", "Big screens", "Street food", "Live music"]},
        ],
        "attractions": [
            {"name": "Hollywood Walk of Fame", "description": "Star-lined boulevard in the heart of Hollywood", "category": "landmark", "distance_from_stadium_km": 22, "recommended": True},
            {"name": "Santa Monica Pier", "description": "Iconic pier with ocean views and amusement rides", "category": "landmark", "distance_from_stadium_km": 12},
            {"name": "Getty Center", "description": "World-class art museum with panoramic city views", "category": "museum", "distance_from_stadium_km": 18, "entry_fee": "Free (parking $20)", "recommended": True},
        ],
        "weather": {"condition": "Clear", "temperature_celsius": 28, "humidity_percent": 42, "wind_kmh": 8, "uv_index": 9, "atmosphere_label": "Hot & Sunny", "match_day_forecast": "Warm evening, bring sunscreen for afternoon arrivals"},
        "safety_level": SafetyLevel.MEDIUM,
        "safety_tips": ["Be cautious in unfamiliar neighborhoods", "Don't leave valuables in rental cars", "Use stadium-approved rideshare zones"],
        "emergency_numbers": {"Police": "911", "Ambulance": "911"},
        "ai_travel_tip": "LA traffic is legendary — arrive at least 3 hours early and use the Metro K Line. SoFi's retractable roof makes it a great venue regardless of weather!",
        "total_matches": 8,
    },
    {
        "city": "Mexico City",
        "country": "Mexico",
        "flag": "🇲🇽",
        "timezone": "America/Mexico_City",
        "language": "Spanish",
        "currency": "MXN",
        "coordinates": {"lat": 19.3030, "lng": -99.1506},
        "stadium": {
            "name": "Estadio Azteca",
            "capacity": 87523,
            "opened_year": 1966,
            "surface": "grass",
            "roof": False,
            "nearest_metro": "Estadio Azteca (Metro Line 2)",
            "parking_spaces": 5000,
            "accessibility_info": "Accessible entrances on all sides, limited wheelchair spaces",
            "gate_opening_mins_before": 150,
        },
        "transport_options": [
            {"name": "Metro Line 2", "description": "Direct to Estadio Azteca station", "cost_estimate": "7 MXN (~$0.35)", "journey_time_mins": 45, "tip": "The cheapest option — expect crowds post-match"},
            {"name": "Metrobus", "description": "BRT system across the city", "cost_estimate": "8 MXN", "journey_time_mins": 50},
            {"name": "DiDi / Uber", "description": "Rideshare widely available", "cost_estimate": "150-300 MXN ($8-16)", "journey_time_mins": 45},
        ],
        "fan_zones": [
            {"name": "Zócalo Fan Zone", "address": "Plaza de la Constitución, Centro Histórico", "capacity": 80000, "opening_hours": "08:00 - 24:00", "features": ["Giant screens", "Tacos & street food", "Lucha libre shows", "Cultural events"]},
        ],
        "attractions": [
            {"name": "Teotihuacan Pyramids", "description": "Ancient Aztec city with towering pyramids", "category": "landmark", "distance_from_stadium_km": 45, "entry_fee": "$5 USD", "recommended": True},
            {"name": "Frida Kahlo Museum", "description": "The Blue House — home of Mexico's iconic artist", "category": "museum", "distance_from_stadium_km": 10, "entry_fee": "270 MXN"},
            {"name": "Chapultepec Castle", "description": "Historic castle with stunning city views", "category": "landmark", "distance_from_stadium_km": 8, "entry_fee": "85 MXN"},
        ],
        "weather": {"condition": "Partly Cloudy", "temperature_celsius": 22, "humidity_percent": 68, "wind_kmh": 12, "uv_index": 7, "atmosphere_label": "High Humid • Wind", "match_day_forecast": "Afternoon showers possible — bring a light rain jacket"},
        "safety_level": SafetyLevel.MEDIUM,
        "safety_tips": ["Stick to tourist areas and Metro", "Avoid displaying expensive items", "Use official taxis (sitio) at night", "Altitude sickness possible at 2,240m above sea level"],
        "emergency_numbers": {"Police": "911", "Tourist Police": "+52-55-5250-0123"},
        "ai_travel_tip": "Azteca is football history — the stadium of the 'Hand of God' goal! Arrive very early and take the Metro. The altitude (2,240m) affects players noticeably.",
        "total_matches": 9,
    },
    {
        "city": "Dallas",
        "country": "USA",
        "flag": "🇺🇸",
        "timezone": "America/Chicago",
        "language": "English",
        "currency": "USD",
        "coordinates": {"lat": 32.7473, "lng": -97.0945},
        "stadium": {
            "name": "AT&T Stadium",
            "capacity": 80000,
            "opened_year": 2009,
            "surface": "artificial",
            "roof": True,
            "nearest_metro": "AT&T Station (TEXRail)",
            "parking_spaces": 12000,
            "accessibility_info": "Extensive ADA facilities, retractable roof for climate control",
            "gate_opening_mins_before": 120,
        },
        "transport_options": [
            {"name": "TEXRail", "description": "Commuter rail from Fort Worth to AT&T Stadium", "cost_estimate": "$3.50", "journey_time_mins": 30},
            {"name": "DART Bus", "description": "Bus from Dallas downtown", "cost_estimate": "$2.50", "journey_time_mins": 60},
            {"name": "Rideshare", "description": "Uber/Lyft widely available from Dallas", "cost_estimate": "$30-50"},
        ],
        "fan_zones": [
            {"name": "Klyde Warren Park Fan Zone", "address": "2012 Woodall Rodgers Fwy, Dallas", "capacity": 25000, "opening_hours": "10:00 - 23:00", "features": ["BBQ, Tex-Mex food", "Live country music", "Big screens", "Lawn games"]},
        ],
        "attractions": [
            {"name": "Sixth Floor Museum", "description": "JFK assassination site in the former Texas School Book Depository", "category": "museum", "distance_from_stadium_km": 20, "entry_fee": "$18", "recommended": True},
            {"name": "Deep Ellum", "description": "Hip arts & music district with live venues", "category": "nightlife", "distance_from_stadium_km": 22},
            {"name": "Reunion Tower", "description": "Observation deck with 360° city views", "category": "landmark", "distance_from_stadium_km": 19, "entry_fee": "$17"},
        ],
        "weather": {"condition": "Hot & Sunny", "temperature_celsius": 32, "humidity_percent": 38, "wind_kmh": 18, "uv_index": 10, "atmosphere_label": "Scorching", "match_day_forecast": "Extreme heat expected — hydrate well. Evening matches will be cooler."},
        "safety_level": SafetyLevel.HIGH,
        "safety_tips": ["Heat exhaustion risk — stay hydrated", "Bring sunscreen (UV index very high)", "AT&T Stadium is air conditioned — arrive early to cool down"],
        "emergency_numbers": {"Police": "911", "Ambulance": "911"},
        "ai_travel_tip": "Dallas in June is HOT — pack light clothing and bring a refillable water bottle. The retractable roof at AT&T Stadium makes it one of the most comfortable WC venues.",
        "total_matches": 9,
    },
    {
        "city": "Toronto",
        "country": "Canada",
        "flag": "🇨🇦",
        "timezone": "America/Toronto",
        "language": "English / French",
        "currency": "CAD",
        "coordinates": {"lat": 43.6332, "lng": -79.4189},
        "stadium": {
            "name": "BMO Field",
            "capacity": 45500,
            "opened_year": 2007,
            "surface": "grass",
            "roof": False,
            "nearest_metro": "Exhibition (Lakeshore West GO / 509/511 streetcar)",
            "parking_spaces": 2000,
            "accessibility_info": "Full accessibility compliance with loop induction systems",
            "gate_opening_mins_before": 120,
        },
        "transport_options": [
            {"name": "TTC Streetcar 509/511", "description": "Direct to Exhibition Loop from Union Station", "cost_estimate": "$3.30 CAD", "journey_time_mins": 15, "tip": "Use Presto card — contactless and fast"},
            {"name": "GO Transit", "description": "Regional rail from suburbs", "cost_estimate": "$6-10 CAD", "journey_time_mins": 20},
            {"name": "Bike Share", "description": "Toronto Bike Share has docks near BMO", "cost_estimate": "$3.25 CAD for 30 min"},
        ],
        "fan_zones": [
            {"name": "Nathan Phillips Square Fan Zone", "address": "100 Queen St W, Toronto", "capacity": 20000, "opening_hours": "10:00 - 22:00", "features": ["Poutine & diverse food", "Live DJ sets", "Cultural performances", "Official merchandise"]},
        ],
        "attractions": [
            {"name": "CN Tower", "description": "Iconic 553m tower with EdgeWalk experience", "category": "landmark", "distance_from_stadium_km": 2, "entry_fee": "$43 CAD", "recommended": True},
            {"name": "Distillery District", "description": "Historic Victorian industrial district with galleries and restaurants", "category": "food", "distance_from_stadium_km": 5, "recommended": True},
            {"name": "Royal Ontario Museum", "description": "World-class natural history museum", "category": "museum", "distance_from_stadium_km": 6, "entry_fee": "$25 CAD"},
        ],
        "weather": {"condition": "Mild & Clear", "temperature_celsius": 21, "humidity_percent": 52, "wind_kmh": 15, "uv_index": 5, "atmosphere_label": "Pleasant Summer", "match_day_forecast": "Ideal football weather — mild with light breeze"},
        "safety_level": SafetyLevel.HIGH,
        "safety_tips": ["Toronto is one of the safest major cities in North America", "Use Presto card on all TTC routes", "Keep proof of legal status if travelling from USA"],
        "emergency_numbers": {"Police": "911", "Ambulance": "911", "Non-emergency": "416-808-2222"},
        "ai_travel_tip": "Toronto offers the best weather for World Cup football — mild and pleasant! The CN Tower is minutes from BMO Field, so combine a match with the full Toronto experience.",
        "total_matches": 6,
    },
]


async def seed_cities_if_empty():
    """Called on startup to populate host cities if the collection is empty."""
    db = get_database()
    count = await db.cities.count_documents({})
    if count == 0:
        now = datetime.utcnow()
        docs = [{**c, "created_at": now, "updated_at": now} for c in HOST_CITIES_SEED]
        await db.cities.insert_many(docs)


# ── Routes ─────────────────────────────────────────────────────────────────────

@router.get("/", summary="List all host cities")
async def list_cities(country: str = Query(None)):
    db = get_database()
    query = {}
    if country:
        query["country"] = {"$regex": country, "$options": "i"}

    cities = []
    async for doc in db.cities.find(query).sort("total_matches", -1):
        cities.append({
            "id":           str(doc["_id"]),
            "city":         doc["city"],
            "country":      doc["country"],
            "flag":         doc["flag"],
            "stadium_name": doc["stadium"]["name"],
            "capacity":     doc["stadium"]["capacity"],
            "total_matches": doc["total_matches"],
            "safety_level": doc["safety_level"],
            "weather":      doc.get("weather"),
            "ai_travel_tip": doc.get("ai_travel_tip"),
        })
    return {"cities": cities}


@router.get("/{city_name}", summary="Get full city guide")
async def get_city(city_name: str):
    db = get_database()
    doc = await db.cities.find_one({"city": {"$regex": city_name, "$options": "i"}})
    if not doc:
        raise HTTPException(status_code=404, detail=f"City '{city_name}' not found")

    doc["id"] = str(doc["_id"])
    del doc["_id"]
    return doc


@router.get("/{city_name}/matches", summary="Get matches scheduled in a specific city")
async def get_city_matches(city_name: str):
    db = get_database()
    matches = []
    async for doc in db.matches.find(
        {"city": {"$regex": city_name, "$options": "i"}}
    ).sort("kickoff", 1):
        doc["id"] = str(doc["_id"])
        del doc["_id"]
        matches.append(doc)
    return {"city": city_name, "matches": matches}


@router.get("/{city_name}/transport", summary="Get transport options for a city")
async def get_transport(city_name: str):
    db = get_database()
    doc = await db.cities.find_one(
        {"city": {"$regex": city_name, "$options": "i"}},
        {"transport_options": 1, "stadium": 1, "city": 1}
    )
    if not doc:
        raise HTTPException(status_code=404, detail="City not found")
    return {
        "city":             doc["city"],
        "stadium":          doc["stadium"]["name"],
        "nearest_metro":    doc["stadium"].get("nearest_metro"),
        "transport_options": doc.get("transport_options", []),
    }


@router.get("/{city_name}/fan-zones", summary="Get fan zones in a city")
async def get_fan_zones(city_name: str):
    db = get_database()
    doc = await db.cities.find_one(
        {"city": {"$regex": city_name, "$options": "i"}},
        {"fan_zones": 1, "city": 1}
    )
    if not doc:
        raise HTTPException(status_code=404, detail="City not found")
    return {"city": doc["city"], "fan_zones": doc.get("fan_zones", [])}
