import os
from fastapi import FastAPI, Query, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.geocoder import geocode_location
from app.weather import fetch_weather_data
from app.risk import calculate_route_risk

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

app = FastAPI(
    title="RouteSafe API",
    description="Live weather-based travel risk assessment API",
    version="1.0.0"
)

# Mount Static & Templates
static_dir = os.path.join(BASE_DIR, "static")
templates_dir = os.path.join(BASE_DIR, "templates")

if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

templates = Jinja2Templates(directory=templates_dir)

@app.get("/", response_class=HTMLResponse)
async def serve_index(request: Request):
    """
    Renders the main RouteSafe web application page.
    """
    return templates.TemplateResponse(request=request, name="index.html")

@app.get("/api/analyze-route")
async def analyze_route(
    origin: str = Query(..., description="Origin starting location"),
    destination: str = Query(..., description="Destination location")
):
    """
    Analyzes travel risk for a route by geocoding origin and destination,
    fetching real-time Open-Meteo weather data, and calculating a risk assessment score.
    """
    if not origin or not origin.strip():
        raise HTTPException(status_code=400, detail="Origin location is required.")
    if not destination or not destination.strip():
        raise HTTPException(status_code=400, detail="Destination location is required.")

    try:
        # Geocode locations
        origin_geo = await geocode_location(origin)
        dest_geo = await geocode_location(destination)

        # Fetch Open-Meteo weather data for destination
        weather_data = await fetch_weather_data(dest_geo["lat"], dest_geo["lon"], dest_geo["name"])

        # Calculate travel risk assessment
        risk_data = calculate_route_risk(weather_data)

        return JSONResponse(content={
            "status": "success",
            "origin": origin_geo,
            "destination": dest_geo,
            "weather": weather_data,
            "risk": risk_data
        })
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        print(f"[API Error] Route analysis failed: {e}")
        raise HTTPException(
            status_code=500,
            detail="RouteSafe is temporarily unable to analyze this route. Please try again."
        )
