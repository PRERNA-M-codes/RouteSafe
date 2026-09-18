import os
import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Dict, Any

app = FastAPI(title="RouteSafe - Travel Weather Risk Checker")

# Open-Meteo Weather Code Mapping
WMO_CODES = {
    0: ("Clear Sky", "sunny"),
    1: ("Mainly Clear", "sunny"),
    2: ("Partly Cloudy", "cloudy"),
    3: ("Overcast", "cloudy"),
    45: ("Foggy", "fog"),
    48: ("Depositing Rime Fog", "fog"),
    51: ("Light Drizzle", "rain"),
    53: ("Moderate Drizzle", "rain"),
    55: ("Dense Drizzle", "rain"),
    56: ("Freezing Drizzle", "rain"),
    57: ("Dense Freezing Drizzle", "rain"),
    61: ("Slight Rain", "rain"),
    63: ("Moderate Rain", "rain"),
    65: ("Heavy Rain", "rain"),
    66: ("Freezing Rain", "rain"),
    67: ("Heavy Freezing Rain", "rain"),
    71: ("Slight Snow", "snow"),
    73: ("Moderate Snow", "snow"),
    75: ("Heavy Snow", "snow"),
    77: ("Snow Grains", "snow"),
    80: ("Slight Rain Showers", "rain"),
    81: ("Moderate Rain Showers", "rain"),
    82: ("Violent Rain Showers", "rain"),
    85: ("Slight Snow Showers", "snow"),
    86: ("Heavy Snow Showers", "snow"),
    95: ("Thunderstorm", "thunderstorm"),
    96: ("Thunderstorm with Light Hail", "thunderstorm"),
    99: ("Thunderstorm with Heavy Hail", "thunderstorm")
}

THEME_PRIORITY = {
    "thunderstorm": 6,
    "snow": 5,
    "rain": 4,
    "fog": 3,
    "cloudy": 2,
    "sunny": 1
}

async def geocode_city(city_name: str) -> Dict[str, Any]:
    url = "https://geocoding-api.open-meteo.com/v1/search"
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.get(url, params={"name": city_name, "count": 1, "language": "en", "format": "json"})
        if res.status_code != 200:
            raise HTTPException(status_code=502, detail=f"Failed to reach geocoding service for '{city_name}'.")
        data = res.json()
        results = data.get("results")
        if not results:
            raise HTTPException(status_code=440 if False else 404, detail=f"City '{city_name}' not found. Please check spelling.")
        first = results[0]
        country = first.get("country", "")
        name = first.get("name", city_name)
        display_name = f"{name}, {country}" if country else name
        return {
            "name": display_name,
            "lat": first["latitude"],
            "lon": first["longitude"]
        }

async def fetch_weather(lat: float, lon: float) -> Dict[str, Any]:
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
        "hourly": "precipitation_probability,weather_code",
        "forecast_days": 1
    }
    async with httpx.AsyncClient(timeout=8.0) as client:
        res = await client.get(url, params=params)
        if res.status_code != 200:
            raise HTTPException(status_code=502, detail="Failed to fetch weather data from Open-Meteo.")
        data = res.json()
        current = data.get("current", {})
        hourly = data.get("hourly", {})

        weather_code = current.get("weather_code", 0)
        temp_c = current.get("temperature_2m", 0.0)
        wind_kmh = current.get("wind_speed_10m", 0.0)
        
        # Max rain prob over next few hours or first hourly entry
        probs = hourly.get("precipitation_probability", [0])
        rain_prob = max(probs[:6]) if probs else 0

        condition, theme = WMO_CODES.get(weather_code, ("Unknown", "cloudy"))

        return {
            "temp_c": round(temp_c, 1),
            "temp_f": round(temp_c * 9/5 + 32, 1),
            "wind_kmh": round(wind_kmh, 1),
            "rain_prob": int(rain_prob),
            "weather_code": weather_code,
            "condition": condition,
            "theme": theme
        }

def calculate_risk(from_w: Dict[str, Any], to_w: Dict[str, Any]):
    reasons = []
    max_score = 0
    
    for loc_name, w in [("Origin", from_w), ("Destination", to_w)]:
        score = 0
        code = w["weather_code"]
        wind = w["wind_kmh"]
        rain = w["rain_prob"]
        temp = w["temp_c"]

        # Severe condition checks
        if code in [95, 96, 99]:
            score += 35
            reasons.append(f"Thunderstorms active at {loc_name}")
        elif code in [65, 67, 75, 82, 86]:
            score += 25
            reasons.append(f"Heavy rain/snow precipitation at {loc_name}")
        elif code in [61, 63, 66, 71, 73, 77, 80, 81, 85]:
            score += 15
            reasons.append(f"Rain or snow present at {loc_name}")
        elif code in [45, 48]:
            score += 15
            reasons.append(f"Low visibility fog at {loc_name}")
        elif code in [51, 53, 55]:
            score += 8
        
        # Wind checks
        if wind >= 45:
            score += 20
            reasons.append(f"High winds ({wind} km/h) at {loc_name}")
        elif wind >= 25:
            score += 10
            reasons.append(f"Moderate winds ({wind} km/h) at {loc_name}")

        # Rain probability check
        if rain >= 70:
            score += 15
            reasons.append(f"High chance of rain ({rain}%) at {loc_name}")
        elif rain >= 40:
            score += 8

        # Freezing conditions check
        if temp <= 0 and (rain > 20 or code > 0):
            score += 15
            reasons.append(f"Freezing temperatures ({temp}°C) & potential ice hazard at {loc_name}")

        if score > max_score:
            max_score = score

    if max_score >= 30:
        level = "HIGH"
    elif max_score >= 15:
        level = "MODERATE"
    else:
        level = "LOW"

    if not reasons:
        summary_reason = "Favorable weather conditions detected along the route. Safe driving!"
    else:
        summary_reason = "; ".join(reasons)

    # Determine primary background theme
    t1 = from_w["theme"]
    t2 = to_w["theme"]
    primary_theme = t1 if THEME_PRIORITY.get(t1, 1) >= THEME_PRIORITY.get(t2, 1) else t2

    return level, summary_reason, primary_theme

@app.get("/api/check-risk")
async def check_risk(origin: str = Query(..., min_length=1), destination: str = Query(..., min_length=1)):
    if not origin.strip() or not destination.strip():
        raise HTTPException(status_code=400, detail="Please enter both origin and destination cities.")

    from_geo = await geocode_city(origin.strip())
    to_geo = await geocode_city(destination.strip())

    from_weather = await fetch_weather(from_geo["lat"], from_geo["lon"])
    to_weather = await fetch_weather(to_geo["lat"], to_geo["lon"])

    from_data = {"name": from_geo["name"], **from_weather}
    to_data = {"name": to_geo["name"], **to_weather}

    risk_level, risk_reason, primary_theme = calculate_risk(from_data, to_data)

    return {
        "origin": from_data,
        "destination": to_data,
        "risk_level": risk_level,
        "risk_reason": risk_reason,
        "primary_theme": primary_theme
    }

# Serve frontend static files
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def read_index():
    return FileResponse("static/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
