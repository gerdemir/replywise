from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class SafetyLevel(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class TransportMode(BaseModel):
    name: str
    description: str
    cost_estimate: str
    journey_time_mins: Optional[int] = None
    tip: Optional[str] = None


class FanZone(BaseModel):
    name: str
    address: str
    capacity: Optional[int] = None
    opening_hours: str
    features: list[str] = []
    coordinates: Optional[dict] = None     # {lat: float, lng: float}


class Attraction(BaseModel):
    name: str
    description: str
    category: str                           # "museum", "landmark", "food", "nightlife"
    distance_from_stadium_km: float
    entry_fee: Optional[str] = None
    recommended: bool = False


class WeatherInfo(BaseModel):
    condition: str
    temperature_celsius: float
    humidity_percent: int
    wind_kmh: float
    uv_index: int
    atmosphere_label: str
    match_day_forecast: str


class StadiumInfo(BaseModel):
    name: str
    capacity: int
    opened_year: int
    surface: str                            # "grass", "artificial"
    roof: bool
    nearest_metro: Optional[str] = None
    parking_spaces: Optional[int] = None
    accessibility_info: str = ""
    gate_opening_mins_before: int = 120    # gates open 2h before kickoff


# ── City Document ──────────────────────────────────────────────────────────

class CityGuide(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    city: str
    country: str
    flag: str
    timezone: str
    language: str
    currency: str
    stadium: StadiumInfo
    coordinates: dict               # {lat: float, lng: float}
    transport_options: list[TransportMode] = []
    fan_zones: list[FanZone] = []
    attractions: list[Attraction] = []
    weather: Optional[WeatherInfo] = None
    safety_level: SafetyLevel = SafetyLevel.HIGH
    safety_tips: list[str] = []
    emergency_numbers: dict = {}            # {"police": "911", "ambulance": "911"}
    ai_travel_tip: Optional[str] = None
    total_matches: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


class CityGuidePublic(BaseModel):
    """Lightweight version for list views."""
    id: str
    city: str
    country: str
    flag: str
    stadium_name: str
    capacity: int
    total_matches: int
    safety_level: SafetyLevel
    weather: Optional[WeatherInfo] = None
    ai_travel_tip: Optional[str] = None
