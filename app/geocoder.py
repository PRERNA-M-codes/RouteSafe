import httpx
from typing import Dict, Any, Optional

# Offline fallback dataset for popular locations to guarantee 100% demo uptime
FALLBACK_LOCATIONS: Dict[str, Dict[str, Any]] = {
    "delhi": {"name": "Delhi", "lat": 28.6139, "lon": 77.2090},
    "manali": {"name": "Manali", "lat": 32.2432, "lon": 77.1892},
    "mumbai": {"name": "Mumbai", "lat": 19.0760, "lon": 72.8777},
    "bangalore": {"name": "Bangalore", "lat": 12.9716, "lon": 77.5946},
    "bengaluru": {"name": "Bangalore", "lat": 12.9716, "lon": 77.5946},
    "shimla": {"name": "Shimla", "lat": 31.1048, "lon": 77.1734},
    "london": {"name": "London", "lat": 51.5074, "lon": -0.1278},
    "new york": {"name": "New York", "lat": 40.7128, "lon": -74.0060},
    "tokyo": {"name": "Tokyo", "lat": 35.6762, "lon": 139.6503}
}

async def geocode_location(query: str) -> Dict[str, Any]:
    """
    Geocodes a location query to latitude & longitude coordinates.
    Uses Nominatim API with fallback support for offline/demo resilience.
    """
    if not query or not query.strip():
        raise ValueError("Location query cannot be empty.")

    clean_query = query.strip().lower()

    # Instant check in local dataset
    if clean_query in FALLBACK_LOCATIONS:
        return FALLBACK_LOCATIONS[clean_query]

    # Query Nominatim API with custom User-Agent
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "format": "json",
        "q": query.strip(),
        "limit": 1
    }
    headers = {
        "User-Agent": "RouteSafeHackathonApp/1.0 (contact@routesafe.example.com)"
    }

    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            response = await client.get(url, params=params, headers=headers)
            if response.status_code == 200:
                data = response.json()
                if data and len(data) > 0:
                    display_name = data[0].get("display_name", "").split(",")[0]
                    return {
                        "name": display_name or query.strip().title(),
                        "lat": float(data[0]["lat"]),
                        "lon": float(data[0]["lon"])
                    }
    except Exception as e:
        print(f"[Geocoder Warning] API request failed: {e}")

    # Partial match fallback
    for key, val in FALLBACK_LOCATIONS.items():
        if key in clean_query or clean_query in key:
            return val

    raise ValueError(f"Couldn't find location '{query}'. Please check the spelling or try a major city.")
