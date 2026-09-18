/**
 * RouteSafe - Travel Weather Risk Engine
 * Computes risk scores, breakdown factors, and actionable safety recommendations.
 */

class RouteRiskEngine {
  /**
   * Analyzes weather data and returns structured risk analysis
   * @param {Object} weather - Raw weather metrics (temp, condition, rainProb, windSpeed, humidity)
   * @returns {Object} Risk assessment output
   */
  static evaluate(weather) {
    const temp = weather.temperature || 20;
    const precipProb = weather.precipitationProbability || 0;
    const wind = weather.windSpeed || 10;
    const condition = (weather.condition || 'Clear').toLowerCase();

    let score = 5; // Base minimal road risk
    const reasons = [];
    const recommendations = [];

    // 1. Rain & Precipitation Probability
    if (precipProb > 70) {
      const added = 35;
      score += added;
      reasons.push({
        icon: '🌧️',
        text: `High rain probability (${precipProb}%) increases hydroplaning risk and lowers road grip.`,
        impact: 'HIGH',
        points: added
      });
      recommendations.push("Carry rain protection and inspect windshield wipers.");
      recommendations.push("Allow additional travel time due to wet road conditions.");
      recommendations.push("Check official road conditions before departure.");
    } else if (precipProb > 40) {
      const added = 20;
      score += added;
      reasons.push({
        icon: '🌧️',
        text: `Moderate rain probability (${precipProb}%) may cause intermittent wet road surfaces.`,
        impact: 'MEDIUM',
        points: added
      });
      recommendations.push("Allow additional travel time for potential rain delays.");
      recommendations.push("Maintain a safe braking distance from vehicles ahead.");
    } else if (precipProb > 20) {
      const added = 8;
      score += added;
      reasons.push({
        icon: '🌦️',
        text: `Light rain probability (${precipProb}%) has minimal impact on road friction.`,
        impact: 'LOW',
        points: added
      });
    } else {
      reasons.push({
        icon: '☀️',
        text: `Dry weather conditions (${precipProb}% precip) provide optimal road traction.`,
        impact: 'LOW',
        points: 0
      });
    }

    // 2. Wind Conditions
    if (wind > 50) {
      const added = 30;
      score += added;
      reasons.push({
        icon: '💨',
        text: `Severe wind speeds (${wind} km/h) pose strong crosswind hazards, especially for high-profile vehicles.`,
        impact: 'HIGH',
        points: added
      });
      recommendations.push("Use additional caution in exposed areas and high bridges.");
      recommendations.push("Hold steering wheel firmly with both hands to counter crosswinds.");
    } else if (wind > 28) {
      const added = 15;
      score += added;
      reasons.push({
        icon: '💨',
        text: `Breezy to gusty wind conditions (${wind} km/h) increase vehicle instability.`,
        impact: 'MEDIUM',
        points: added
      });
      recommendations.push("Use additional caution in exposed open areas.");
    } else {
      reasons.push({
        icon: '🍃',
        text: `Calm wind conditions (${wind} km/h) maintain vehicle stability.`,
        impact: 'LOW',
        points: 0
      });
    }

    // 3. Temperature Extremes (Freezing or Heatwave)
    if (temp <= 0) {
      const added = 25;
      score += added;
      reasons.push({
        icon: '❄️',
        text: `Freezing temperature (${temp}°C) creates black ice hazards on mountain passes and bridges.`,
        impact: 'HIGH',
        points: added
      });
      recommendations.push("Check winter road conditions and carry anti-skid tire chains.");
      recommendations.push("Prepare appropriate thermal winter clothing and emergency blankets.");
    } else if (temp > 38) {
      const added = 15;
      score += added;
      reasons.push({
        icon: '🌡️',
        text: `Extreme heat (${temp}°C) increases tire blowout risk and engine overheating probability.`,
        impact: 'MEDIUM',
        points: added
      });
      recommendations.push("Carry sufficient drinking water and monitor coolant levels.");
      recommendations.push("Check tire pressure before long stretches in extreme heat.");
    } else {
      reasons.push({
        icon: '🌡️',
        text: `Moderate temperature (${temp}°C) is comfortable for driving.`,
        impact: 'LOW',
        points: 0
      });
    }

    // 4. Special Severe Conditions (Thunderstorm, Snow, Fog)
    if (condition.includes('thunderstorm') || condition.includes('storm')) {
      const added = 25;
      score += added;
      reasons.push({
        icon: '⛈️',
        text: `Thunderstorm advisory in effect: risk of sudden heavy downpours and lightning.`,
        impact: 'HIGH',
        points: added
      });
      recommendations.push("Check official weather and road advisories before departure.");
      recommendations.push("Avoid parking or stopping under large trees or electrical poles.");
    } else if (condition.includes('snow') || condition.includes('blizzard')) {
      const added = 25;
      score += added;
      reasons.push({
        icon: '❄️',
        text: `Active snowfall reducing tire traction and sight distance.`,
        impact: 'HIGH',
        points: added
      });
      recommendations.push("Ensure vehicle is equipped with winter tires or snow chains.");
    } else if (condition.includes('fog') || condition.includes('mist')) {
      const added = 20;
      score += added;
      reasons.push({
        icon: '🌫️',
        text: `Dense fog reducing forward visibility distance significantly.`,
        impact: 'MEDIUM',
        points: added
      });
      recommendations.push("Use low-beam headlights or fog lights; never high beams.");
      recommendations.push("Reduce speed and listen for oncoming traffic at intersections.");
    }

    // Default recommendation if list is short
    if (recommendations.length === 0) {
      recommendations.push("Maintain standard defensive driving practices.");
      recommendations.push("Inspect tire pressure, brake responsiveness, and fluid levels.");
      recommendations.push("Keep emergency contact numbers handy.");
    }

    // Normalize final score (0 - 100)
    const finalScore = Math.min(Math.max(Math.round(score), 0), 100);

    // Determine Risk Level Category
    let level = 'LOW';
    if (finalScore >= 80) {
      level = 'SEVERE';
    } else if (finalScore >= 55) {
      level = 'HIGH';
    } else if (finalScore >= 30) {
      level = 'MODERATE';
    }

    // Map condition string to atmosphere theme key
    let themeKey = 'SUNNY';
    if (condition.includes('thunderstorm') || condition.includes('storm')) themeKey = 'THUNDERSTORM';
    else if (condition.includes('snow')) themeKey = 'SNOW';
    else if (condition.includes('rain') || condition.includes('drizzle')) themeKey = 'RAIN';
    else if (condition.includes('fog') || condition.includes('mist')) themeKey = 'FOG';
    else if (condition.includes('cloudy') || condition.includes('overcast')) {
      themeKey = precipProb > 30 ? 'CLOUDY' : 'PARTLY_CLOUDY';
    } else {
      themeKey = 'SUNNY';
    }

    return {
      score: finalScore,
      level: level,
      reasons: reasons,
      recommendations: [...new Set(recommendations)], // Deduplicate
      themeKey: themeKey
    };
  }
}

// Global export
window.RouteRiskEngine = RouteRiskEngine;
