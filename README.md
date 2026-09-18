# RouteSafe 🛡️
> **"Know the weather. Understand the journey."**

RouteSafe is a premium, hackathon-ready travel weather risk assessment web application built with **FastAPI** and modern vanilla **HTML5/CSS3/JavaScript**. It fetches real-time atmospheric data from Open-Meteo and OpenStreetMap Nominatim, computes a transparent 0–100 risk score, renders weather-reactive background particle visual effects, and displays interactive route maps.

---

## 🏗️ Architecture

```
routesafe/
├── app/
│   ├── __init__.py
│   ├── main.py             # FastAPI app server & API endpoints
│   ├── geocoder.py         # OpenStreetMap Nominatim geocoding & fallback coordinates
│   ├── weather.py          # Real Open-Meteo weather API client & WMO code parser
│   └── risk.py             # Risk calculation engine & recommendations algorithm
├── static/
│   ├── css/
│   │   └── main.css        # Glassmorphism styling, responsive layout & accessibility
│   └── js/
│       ├── canvas-weather.js # Dynamic 60fps weather background canvas engine
│       ├── map-engine.js    # Leaflet.js map renderer
│       └── app.js          # Main UI controller connecting to /api/analyze-route
├── templates/
│   └── index.html          # HTML5 layout with SVG favicon, SEO tags & ARIA markup
├── tests/
│   └── test_api.py         # Pytest API & unit test suite
├── requirements.txt        # Python dependencies
├── run.py                  # Server entrypoint launcher
└── README.md               # Documentation & presentation guide
```

---

## ⚡ Quickstart Setup & Launch Commands

### 1. Run the FastAPI Application
```bash
cd C:\Users\mprer\.gemini\antigravity\scratch\routesafe
python run.py
```

Open your browser and navigate to:
**`http://localhost:8000`**

### 2. Run Automated Pytest Suite
```bash
pytest tests/
```

---

## 📊 Travel Risk Calculation Engine Formula

RouteSafe calculates a transparent travel risk index ($R$) on a normalized $0 \text{ to } 100$ scale:

$$R = \text{Clamp}_{0}^{100}\left( S_{\text{base}} + S_{\text{WMO}} + S_{\text{precip}} + S_{\text{wind}} + S_{\text{temp}} \right)$$

Where:
- **Baseline Risk ($S_{\text{base}}$)**: $5$ points (general road hazard).
- **WMO Weather Code Hazard ($S_{\text{WMO}}$)**:
  - Severe Thunderstorm (`95`, `96`, `99`): $+30$ pts
  - Heavy Snow / Blizzard (`73`, `75`, `85`, `86`): $+28$ pts
  - Dense Fog (`45`, `48`): $+22$ pts
  - Heavy Rain (`63`, `65`, `82`): $+22$ pts
- **Precipitation Probability ($S_{\text{precip}}$)**:
  - $> 70\%$: $+25$ pts
  - $> 40\%$: $+15$ pts
- **Wind Speed ($S_{\text{wind}}$)**:
  - $> 50 \text{ km/h}$: $+25$ pts
  - $> 28 \text{ km/h}$: $+14$ pts
- **Temperature Extremes ($S_{\text{temp}}$)**:
  - $\le 0^\circ\text{C}$ (Freezing / Black Ice): $+20$ pts
  - $> 38^\circ\text{C}$ (Extreme Heat): $+12$ pts

### Risk Categorization Thresholds:
- **`0 – 29`**: **LOW** (Green) — Normal road conditions.
- **`30 – 54`**: **MODERATE** (Amber) — Exercise standard caution.
- **`55 – 79`**: **HIGH** (Orange) — Weather impacts expected; allow extra travel time.
- **`80 – 100`**: **SEVERE** (Red) — Severe weather advisories; check official road status.

---

## 🎮 Presentation Demo Mode

Click the **"☀️ Demo Weather"** dropdown button in the header navigation to instantly trigger any of the 7 atmospheric themes (*Sunny, Cloudy, Rain, Thunderstorm, Snow, Fog*) on the background canvas. Demo Mode only affects visual atmosphere rendering and preserves real backend API behavior.

---

## ⚠️ Limitations & Future Improvements

1. **Current Limitations**:
   - Visual route polyline represents direct coordinate vector connecting origin and destination.
   - Interpolates destination weather rather than multi-waypoint interval forecasts.
2. **Future Enhancements**:
   - Integration with OSRM (Open Source Routing Machine) for turn-by-turn road polyline routing.
   - Interval waypoint weather sampling along long-distance highways (e.g. every 50 km).
   - Real-time push alerts for active weather advisories.

---

## 🎙️ 30-Second Hackathon Presentation Pitch

> *"Driving long distances blindly into changing weather is a major cause of preventable highway accidents. **RouteSafe** bridges this safety gap by delivering an instant, weather-reactive risk assessment for any journey. Powered by FastAPI and real-time Open-Meteo weather data, RouteSafe evaluates road friction, wind stability, and severe atmospheric hazards into a transparent 0-to-100 safety score with actionable driver recommendations. Combined with smooth 60fps weather visualizations and interactive mapping, RouteSafe empowers drivers to know the weather and master their journey before hitting the road."*
