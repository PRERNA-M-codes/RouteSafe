import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.risk import calculate_route_risk

client = TestClient(app)

def test_read_index():
    response = client.get("/")
    assert response.status_code == 200
    assert "RouteSafe" in response.text

def test_analyze_route_valid():
    response = client.get("/api/analyze-route?origin=Delhi&destination=Manali")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "origin" in data
    assert "destination" in data
    assert "weather" in data
    assert "risk" in data
    assert "weather_code" in data["weather"]
    assert 0 <= data["risk"]["score"] <= 100
    assert data["risk"]["level"] in ["LOW", "MODERATE", "HIGH", "SEVERE"]

def test_analyze_route_empty_origin():
    response = client.get("/api/analyze-route?origin=&destination=Manali")
    assert response.status_code == 400
    assert "Origin location is required" in response.json()["detail"]

def test_analyze_route_empty_destination():
    response = client.get("/api/analyze-route?origin=Delhi&destination=")
    assert response.status_code == 400
    assert "Destination location is required" in response.json()["detail"]

def test_risk_calculation_thunderstorm():
    mock_weather = {
        "temperature": 18,
        "wind_speed": 45,
        "precipitation_probability": 85,
        "weather_code": 95,
        "condition": "Thunderstorm",
        "theme_key": "THUNDERSTORM"
    }
    result = calculate_route_risk(mock_weather)
    assert result["score"] >= 55
    assert result["level"] in ["HIGH", "SEVERE"]
    assert any(r["icon"] == "⛈️" for r in result["reasons"])
