from typing import Dict, Any, List

def calculate_route_risk(weather: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes a travel risk score (0-100), risk level category, transparent reasons,
    and contextual safety recommendations based on destination weather data.
    """
    temp = weather.get("temperature", 20)
    wind = weather.get("wind_speed", 10)
    precip_prob = weather.get("precipitation_probability", 0)
    wmo_code = weather.get("weather_code", 0)
    condition = weather.get("condition", "Clear Sky")
    theme_key = weather.get("theme_key", "SUNNY")

    score = 5  # Base road risk
    reasons: List[Dict[str, Any]] = []
    recommendations: List[str] = []

    # 1. Weather Code Hazards (Severe conditions)
    if wmo_code in [95, 96, 99]:
        added = 30
        score += added
        reasons.append({
            "icon": "⛈️",
            "text": f"Severe thunderstorm advisory ({condition}): lightning and flash rain hazards.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Check official weather and road advisories before departure.")
        recommendations.append("Avoid parking or seeking shelter under large trees or power lines.")
    elif wmo_code in [73, 75, 85, 86]:
        added = 28
        score += added
        reasons.append({
            "icon": "❄️",
            "text": f"Heavy snowfall ({condition}): severe reduction in tire grip and road visibility.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Ensure vehicle is equipped with winter tires or snow chains.")
        recommendations.append("Check winter pass conditions before travelling.")
    elif wmo_code in [45, 48]:
        added = 22
        score += added
        reasons.append({
            "icon": "🌫️",
            "text": f"Dense fog detected ({condition}): forward visibility significantly impaired.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Use low-beam headlights or fog lights; never use high beams in fog.")
        recommendations.append("Maintain a generous trailing distance behind lead vehicles.")
    elif wmo_code in [63, 65, 82]:
        added = 22
        score += added
        reasons.append({
            "icon": "🌧️",
            "text": f"Heavy rainfall active ({condition}): high risk of hydroplaning and standing water.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Carry rain protection and allow extra travel time.")
        recommendations.append("Reduce speed on wet asphalt to prevent hydroplaning.")

    # 2. Rain / Precipitation Probability
    if precip_prob > 70:
        added = 25
        score += added
        reasons.append({
            "icon": "🌧️",
            "text": f"High rain probability ({precip_prob}%): slippery road surfaces expected.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Check windshield wipers and tire tread depth.")
    elif precip_prob > 40:
        added = 15
        score += added
        reasons.append({
            "icon": "🌦️",
            "text": f"Moderate rain probability ({precip_prob}%): intermittent wet roads.",
            "impact": "MEDIUM",
            "points": added
        })
        recommendations.append("Allow additional travel time for potential wet road slowdowns.")
    elif precip_prob <= 20:
        reasons.append({
            "icon": "☀️",
            "text": f"Dry condition forecast ({precip_prob}% precip): good tire traction.",
            "impact": "LOW",
            "points": 0
        })

    # 3. Wind Speed
    if wind > 50:
        added = 25
        score += added
        reasons.append({
            "icon": "💨",
            "text": f"Severe wind gusts ({wind} km/h): high crosswind threat on open bridges.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Use extra caution in exposed mountain passes and high bridges.")
    elif wind > 28:
        added = 14
        score += added
        reasons.append({
            "icon": "💨",
            "text": f"Breezy to gusty wind ({wind} km/h): mild vehicle instability.",
            "impact": "MEDIUM",
            "points": added
        })
        recommendations.append("Keep a firm grip on the steering wheel during open-highway driving.")
    else:
        reasons.append({
            "icon": "🍃",
            "text": f"Calm wind conditions ({wind} km/h): steady vehicle handling.",
            "impact": "LOW",
            "points": 0
        })

    # 4. Temperature Extremes
    if temp <= 0:
        added = 20
        score += added
        reasons.append({
            "icon": "🌡️",
            "text": f"Freezing temperature ({temp}°C): black ice risk on shaded bridges.",
            "impact": "HIGH",
            "points": added
        })
        recommendations.append("Watch out for invisible black ice patches on shaded road sections.")
        recommendations.append("Prepare thermal winter clothing and emergency supplies.")
    elif temp > 38:
        added = 12
        score += added
        reasons.append({
            "icon": "🌡️",
            "text": f"Extreme heat ({temp}°C): tire pressure stress and engine overheating risk.",
            "impact": "MEDIUM",
            "points": added
        })
        recommendations.append("Carry sufficient drinking water and check engine coolant levels.")
    else:
        reasons.append({
            "icon": "🌡️",
            "text": f"Moderate driving temperature ({temp}°C).",
            "impact": "LOW",
            "points": 0
        })

    if not recommendations:
        recommendations.append("Maintain standard safe driving practices.")
        recommendations.append("Inspect vehicle tire pressure and fluid levels before departure.")

    final_score = min(max(round(score), 0), 100)

    # Risk level thresholding
    if final_score >= 80:
        level = "SEVERE"
    elif final_score >= 55:
        level = "HIGH"
    elif final_score >= 30:
        level = "MODERATE"
    else:
        level = "LOW"

    # Deduplicate recommendations preserving order
    unique_recs = list(dict.fromkeys(recommendations))

    return {
        "score": final_score,
        "level": level,
        "reasons": reasons,
        "recommendations": unique_recs,
        "theme_key": theme_key
    }
