import asyncio
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_routes():
    print("Testing GET / ...")
    res = client.get("/")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    print("GET / OK!")

    print("Testing GET /api/check-risk (London to Paris)...")
    res = client.get("/api/check-risk?origin=London&destination=Paris")
    assert res.status_code == 200, f"Expected 200, got {res.content}"
    data = res.json()
    print("API Response:")
    print("Origin:", data['origin']['name'], data['origin']['temp_c'], "°C, Rain:", data['origin']['rain_prob'], "%, Wind:", data['origin']['wind_kmh'], "km/h")
    print("Destination:", data['destination']['name'], data['destination']['temp_c'], "°C, Rain:", data['destination']['rain_prob'], "%, Wind:", data['destination']['wind_kmh'], "km/h")
    print("Risk Level:", data['risk_level'])
    print("Risk Reason:", data['risk_reason'])
    print("Primary Theme:", data['primary_theme'])
    
    print("\nTesting Invalid City Error Handling...")
    res_err = client.get("/api/check-risk?origin=asdfghjkl12345&destination=Paris")
    assert res_err.status_code in [404, 502], f"Expected error code, got {res_err.status_code}"
    print("Error response handled correctly:", res_err.json())

    print("\nALL VERIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_routes()
