/**
 * RouteSafe - Main Application Controller
 * Manages UI interaction, async loading states, results rendering, and demo mode.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Canvas Weather Background Engine
  const weatherCanvas = new WeatherCanvas('weather-canvas', 'atmosphere-overlay');
  const mapEngine = new RouteMapEngine('route-map');

  // DOM Elements
  const form = document.getElementById('route-form');
  const originInput = document.getElementById('origin-input');
  const destInput = document.getElementById('dest-input');
  const checkBtn = document.getElementById('check-btn');
  const presetPill = document.getElementById('preset-pill');

  const emptyState = document.getElementById('dashboard-empty');
  const loadingState = document.getElementById('dashboard-loading');
  const loadingStatusText = document.getElementById('loading-status-text');
  const errorState = document.getElementById('dashboard-error');
  const errorTitle = document.getElementById('error-title');
  const errorMsg = document.getElementById('error-msg');
  const retryBtn = document.getElementById('retry-btn');
  const activeDashboard = document.getElementById('dashboard-active');

  // Demo Mode Elements
  const demoToggleBtn = document.getElementById('demo-toggle-btn');
  const demoMenu = document.getElementById('demo-menu');
  const demoOpts = document.querySelectorAll('.demo-opt');
  const demoModeIndicator = document.getElementById('demo-mode-indicator');

  // Mobile Navigation
  const hamburgerBtn = document.getElementById('mobile-hamburger');
  const navLinks = document.getElementById('nav-links');

  let currentAnalysisResult = null;
  let isDemoActive = false;

  // --- 2. Mobile Nav Toggle ---
  if (hamburgerBtn && navLinks) {
    hamburgerBtn.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      const isOpen = navLinks.classList.contains('open');
      hamburgerBtn.setAttribute('aria-expanded', isOpen);
    });
  }

  // --- 3. Demo Mode Weather Switcher ---
  if (demoToggleBtn && demoMenu) {
    demoToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      demoMenu.classList.toggle('show');
    });

    document.addEventListener('click', () => {
      demoMenu.classList.remove('show');
    });

    demoOpts.forEach(opt => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const theme = opt.getAttribute('data-theme');
        
        // Update active class on options
        demoOpts.forEach(o => o.classList.remove('active'));
        opt.classList.add('active');

        // Apply theme to Canvas
        weatherCanvas.setTheme(theme);
        isDemoActive = true;
        if (demoModeIndicator) demoModeIndicator.style.display = 'inline-flex';

        demoMenu.classList.remove('show');
      });
    });
  }

  // --- 4. Preset Quick Link ("Try Delhi → Manali") ---
  if (presetPill) {
    presetPill.addEventListener('click', () => {
      originInput.value = 'Delhi';
      destInput.value = 'Manali';
      handleRouteCheck();
    });
  }

  // --- 5. Form Submission ---
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleRouteCheck();
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      showState('empty');
      originInput.focus();
    });
  }

  /**
   * Main Route Check Flow
   */
  async function handleRouteCheck() {
    const originVal = originInput.value.trim();
    const destVal = destInput.value.trim();

    if (!originVal) {
      showError('Missing Origin Location', 'Please enter a starting location.');
      originInput.focus();
      return;
    }
    if (!destVal) {
      showError('Missing Destination', 'Please enter a destination location.');
      destInput.focus();
      return;
    }

    // Disable button & Show Loading Overlay
    checkBtn.disabled = true;
    showState('loading');

    try {
      // Step 1: Geocode Locations
      updateLoadingStatus('Analyzing your journey...');
      await delay(400);

      const originLoc = await RouteWeatherService.geocode(originVal);
      const destLoc = await RouteWeatherService.geocode(destVal);

      // Step 2: Retrieve Live Weather
      updateLoadingStatus('Checking weather...');
      await delay(500);

      const weatherData = await RouteWeatherService.fetchWeather(destLoc.lat, destLoc.lon, destLoc.name);

      // Step 3: Calculate Risk Score & Recommendations
      updateLoadingStatus('Calculating risk...');
      await delay(400);

      const riskAnalysis = RouteRiskEngine.evaluate(weatherData);

      // Reset demo indicator if real analysis runs
      if (!isDemoActive) {
        weatherCanvas.setTheme(riskAnalysis.themeKey);
      }

      currentAnalysisResult = {
        origin: originLoc,
        destination: destLoc,
        weather: weatherData,
        risk: riskAnalysis
      };

      // Display Results Dashboard
      renderDashboard(currentAnalysisResult);
      showState('active');

      // Scroll smoothly to dashboard
      activeDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (err) {
      console.error('Route Check Error:', err);
      showError('Analysis Failed', err.message || 'RouteSafe is temporarily unable to analyze this route.');
    } finally {
      checkBtn.disabled = false;
    }
  }

  /**
   * Helper to switch UI view state
   */
  function showState(stateName) {
    emptyState.style.display = stateName === 'empty' ? 'block' : 'none';
    loadingState.style.display = stateName === 'loading' ? 'block' : 'none';
    errorState.style.display = stateName === 'error' ? 'block' : 'none';
    activeDashboard.style.display = stateName === 'active' ? 'grid' : 'none';
  }

  function updateLoadingStatus(text) {
    if (loadingStatusText) {
      loadingStatusText.textContent = text;
    }
  }

  function showError(title, message) {
    if (errorTitle) errorTitle.textContent = title;
    if (errorMsg) errorMsg.textContent = message;
    showState('error');
  }

  /**
   * Render Dashboard Results
   */
  function renderDashboard(data) {
    const { origin, destination, weather, risk } = data;

    // Origin & Destination Labels
    document.getElementById('dash-origin').textContent = origin.name;
    document.getElementById('dash-dest').textContent = destination.name;

    // Weather Metrics
    document.getElementById('dash-temp').textContent = `${weather.temperature}°C`;
    document.getElementById('dash-condition').textContent = weather.condition;
    document.getElementById('dash-rain-prob').textContent = `${weather.precipitationProbability}%`;
    document.getElementById('dash-wind').textContent = `${weather.windSpeed} km/h`;

    // Weather Condition Icon Helper
    const weatherIconEl = document.getElementById('dash-weather-icon');
    if (weatherIconEl) {
      weatherIconEl.textContent = getWeatherEmoji(risk.themeKey);
    }

    // Risk Level Badge
    const riskBadge = document.getElementById('dash-risk-badge');
    if (riskBadge) {
      riskBadge.textContent = risk.level;
      riskBadge.className = `risk-level-badge ${risk.level.toLowerCase()}`;
    }

    // Animated Count-Up Score & Circle Gauge
    animateRiskGauge(risk.score, risk.level);

    // Why This Score? (Reasons List)
    const reasonsContainer = document.getElementById('dash-reasons-list');
    if (reasonsContainer) {
      reasonsContainer.innerHTML = risk.reasons.map(r => `
        <li class="reason-item impact-${r.impact.toLowerCase()}">
          <span style="font-size: 1.2rem;">${r.icon}</span>
          <div>
            <strong>${r.text}</strong>
            ${r.points > 0 ? `<span style="opacity: 0.7; font-size: 0.8rem; margin-left: 6px;">(+${r.points} risk pts)</span>` : ''}
          </div>
        </li>
      `).join('');
    }

    // Recommendations List
    const recsContainer = document.getElementById('dash-recs-list');
    if (recsContainer) {
      recsContainer.innerHTML = risk.recommendations.map(rec => `
        <li class="rec-item">
          <div class="rec-bullet-icon">✓</div>
          <span>${rec}</span>
        </li>
      `).join('');
    }

    // Render Leaflet Map
    mapEngine.renderRoute(origin, destination);
  }

  /**
   * Count-up Animation for Risk Score Gauge
   */
  function animateRiskGauge(targetScore, level) {
    const scoreNumEl = document.getElementById('dash-score-number');
    const circleEl = document.getElementById('dash-circle-progress');
    
    if (!scoreNumEl || !circleEl) return;

    // Set Circle Color based on Risk Level
    const colorMap = {
      LOW: '#10b981',
      MODERATE: '#f59e0b',
      HIGH: '#f97316',
      SEVERE: '#ef4444'
    };
    circleEl.style.stroke = colorMap[level] || '#10b981';

    // SVG Circle Circumference = 2 * PI * r = 2 * PI * 70 ≈ 440
    const circumference = 440;
    const offset = circumference - (targetScore / 100) * circumference;

    // Check for prefers-reduced-motion
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      scoreNumEl.textContent = targetScore;
      circleEl.style.strokeDashoffset = offset;
      return;
    }

    // Animated Count-Up
    let current = 0;
    const duration = 1200; // ms
    const stepTime = 20;
    const steps = duration / stepTime;
    const increment = targetScore / steps;

    circleEl.style.strokeDashoffset = circumference;

    const timer = setInterval(() => {
      current += increment;
      if (current >= targetScore) {
        current = targetScore;
        clearInterval(timer);
      }
      scoreNumEl.textContent = Math.round(current);
    }, stepTime);

    // Smooth Stroke Animation
    setTimeout(() => {
      circleEl.style.strokeDashoffset = offset;
    }, 50);
  }

  function getWeatherEmoji(themeKey) {
    const map = {
      SUNNY: '☀️',
      PARTLY_CLOUDY: '🌤️',
      CLOUDY: '☁️',
      RAIN: '🌧️',
      THUNDERSTORM: '⛈️',
      SNOW: '❄️',
      FOG: '🌫️'
    };
    return map[themeKey] || '🌤️';
  }

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
});
