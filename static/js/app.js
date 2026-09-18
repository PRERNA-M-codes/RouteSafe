/**
 * RouteSafe - Main Application Frontend Controller
 * Connects frontend UI to FastAPI backend endpoint `/api/analyze-route`.
 */

document.addEventListener('DOMContentLoaded', () => {
  const weatherCanvas = new WeatherCanvas('weather-canvas', 'atmosphere-overlay');
  const mapEngine = new RouteMapEngine('route-map');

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

  const demoToggleBtn = document.getElementById('demo-toggle-btn');
  const demoMenu = document.getElementById('demo-menu');
  const demoOpts = document.querySelectorAll('.demo-opt');
  const demoModeIndicator = document.getElementById('demo-mode-indicator');

  const hamburgerBtn = document.getElementById('mobile-hamburger');
  const navLinks = document.getElementById('nav-links');

  let currentAnalysisResult = null;
  let isDemoActive = false;

  // Mobile Navigation Toggle
  if (hamburgerBtn && navLinks) {
    hamburgerBtn.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      const isOpen = navLinks.classList.contains('open');
      hamburgerBtn.setAttribute('aria-expanded', isOpen);
    });
  }

  // Demo Mode Dropdown Controller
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
        
        demoOpts.forEach(o => o.classList.remove('active'));
        opt.classList.add('active');

        weatherCanvas.setTheme(theme);
        isDemoActive = true;
        if (demoModeIndicator) demoModeIndicator.style.display = 'inline-flex';

        demoMenu.classList.remove('show');
      });
    });
  }

  // Quick Preset Link ("Try Delhi → Manali")
  if (presetPill) {
    presetPill.addEventListener('click', () => {
      originInput.value = 'Delhi';
      destInput.value = 'Manali';
      handleRouteCheck();
    });
  }

  // Form Submission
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
   * Performs Route Analysis by calling FastAPI /api/analyze-route
   */
  async function handleRouteCheck() {
    const originVal = originInput.value.trim();
    const destVal = destInput.value.trim();

    if (!originVal) {
      showError('Missing Origin', 'Please enter a starting location.');
      originInput.focus();
      return;
    }
    if (!destVal) {
      showError('Missing Destination', 'Please enter a destination location.');
      destInput.focus();
      return;
    }

    checkBtn.disabled = true;
    showState('loading');

    try {
      updateLoadingStatus('Analyzing your journey...');
      await delay(400);

      updateLoadingStatus('Checking weather...');
      await delay(400);

      // Call FastAPI Backend Endpoint
      const url = `/api/analyze-route?origin=${encodeURIComponent(originVal)}&destination=${encodeURIComponent(destVal)}`;
      const response = await fetch(url);
      const resData = await response.json();

      if (!response.ok || resData.status !== 'success') {
        throw new Error(resData.detail || resData.message || 'Unable to analyze route.');
      }

      updateLoadingStatus('Calculating risk...');
      await delay(400);

      currentAnalysisResult = resData;

      // Update Weather Canvas Theme if Demo Mode is not locked
      if (!isDemoActive) {
        weatherCanvas.setTheme(currentAnalysisResult.risk.theme_key);
      }

      renderDashboard(currentAnalysisResult);
      showState('active');

      activeDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (err) {
      console.error('API Error:', err);
      showError('Analysis Failed', err.message || 'RouteSafe is temporarily unable to analyze this route.');
    } finally {
      checkBtn.disabled = false;
    }
  }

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

  function renderDashboard(data) {
    const { origin, destination, weather, risk } = data;

    document.getElementById('dash-origin').textContent = origin.name;
    document.getElementById('dash-dest').textContent = destination.name;

    document.getElementById('dash-temp').textContent = `${weather.temperature}°C`;
    document.getElementById('dash-condition').textContent = weather.condition;
    document.getElementById('dash-rain-prob').textContent = `${weather.precipitation_probability}%`;
    document.getElementById('dash-wind').textContent = `${weather.wind_speed} km/h`;

    const weatherIconEl = document.getElementById('dash-weather-icon');
    if (weatherIconEl) {
      weatherIconEl.textContent = getWeatherEmoji(risk.theme_key);
    }

    const riskBadge = document.getElementById('dash-risk-badge');
    if (riskBadge) {
      riskBadge.textContent = risk.level;
      riskBadge.className = `risk-level-badge ${risk.level.toLowerCase()}`;
    }

    animateRiskGauge(risk.score, risk.level);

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

    const recsContainer = document.getElementById('dash-recs-list');
    if (recsContainer) {
      recsContainer.innerHTML = risk.recommendations.map(rec => `
        <li class="rec-item">
          <div class="rec-bullet-icon">✓</div>
          <span>${rec}</span>
        </li>
      `).join('');
    }

    mapEngine.renderRoute(origin, destination);
  }

  function animateRiskGauge(targetScore, level) {
    const scoreNumEl = document.getElementById('dash-score-number');
    const circleEl = document.getElementById('dash-circle-progress');
    
    if (!scoreNumEl || !circleEl) return;

    const colorMap = {
      LOW: '#10b981',
      MODERATE: '#f59e0b',
      HIGH: '#f97316',
      SEVERE: '#ef4444'
    };
    circleEl.style.stroke = colorMap[level] || '#10b981';

    const circumference = 440;
    const offset = circumference - (targetScore / 100) * circumference;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      scoreNumEl.textContent = targetScore;
      circleEl.style.strokeDashoffset = offset;
      return;
    }

    let current = 0;
    const duration = 1200;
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
