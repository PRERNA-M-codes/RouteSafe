// RouteSafe JavaScript Frontend Engine

const ICON_MAP = {
    sunny: "fa-solid fa-sun",
    cloudy: "fa-solid fa-cloud-sun",
    rain: "fa-solid fa-cloud-showers-heavy",
    thunderstorm: "fa-solid fa-cloud-bolt",
    snow: "fa-solid fa-snowflake",
    fog: "fa-solid fa-smog"
};

const RISK_CONFIG = {
    LOW: {
        badgeClass: "risk-low",
        iconClass: "fa-solid fa-circle-check",
        label: "LOW RISK"
    },
    MODERATE: {
        badgeClass: "risk-moderate",
        iconClass: "fa-solid fa-triangle-exclamation",
        label: "MODERATE RISK"
    },
    HIGH: {
        badgeClass: "risk-high",
        iconClass: "fa-solid fa-skull-crossbones",
        label: "HIGH RISK"
    }
};

function swapLocations() {
    const originInput = document.getElementById("origin");
    const destInput = document.getElementById("destination");
    
    const temp = originInput.value;
    originInput.value = destInput.value;
    destInput.value = temp;
}

async function handleCheckRisk(event) {
    event.preventDefault();

    const origin = document.getElementById("origin").value.trim();
    const destination = document.getElementById("destination").value.trim();

    if (!origin || !destination) {
        showError("Please enter both origin and destination cities.");
        return;
    }

    hideError();
    setLoading(true);
    hideResults();

    try {
        const response = await fetch(`/api/check-risk?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`);
        
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Unable to fetch route weather data.");
        }

        renderResults(data);
    } catch (err) {
        showError(err.message || "Network error. Please check your connection and try again.");
    } finally {
        setLoading(false);
    }
}

function renderResults(data) {
    const { origin, destination, risk_level, risk_reason, primary_theme } = data;

    // 1. Update Background Theme
    updateTheme(primary_theme);

    // 2. Update Risk Banner
    const riskBadge = document.getElementById("risk-badge");
    const riskIcon = document.getElementById("risk-icon");
    const riskText = document.getElementById("risk-text");
    const riskReason = document.getElementById("risk-reason");

    const riskCfg = RISK_CONFIG[risk_level] || RISK_CONFIG.LOW;

    riskBadge.className = `risk-badge ${riskCfg.badgeClass}`;
    riskIcon.className = riskCfg.iconClass;
    riskText.textContent = riskCfg.label;
    riskReason.textContent = risk_reason;

    // 3. Update Origin Card
    document.getElementById("origin-name").textContent = origin.name;
    document.getElementById("origin-condition").textContent = origin.condition;
    document.getElementById("origin-icon").className = `${ICON_MAP[origin.theme] || ICON_MAP.cloudy} weather-hero-icon`;
    document.getElementById("origin-temp").textContent = origin.temp_c;
    document.getElementById("origin-temp-f").textContent = `(${origin.temp_f}°F)`;
    document.getElementById("origin-rain").textContent = `${origin.rain_prob}%`;
    document.getElementById("origin-wind").textContent = `${origin.wind_kmh} km/h`;

    // 4. Update Destination Card
    document.getElementById("dest-name").textContent = destination.name;
    document.getElementById("dest-condition").textContent = destination.condition;
    document.getElementById("dest-icon").className = `${ICON_MAP[destination.theme] || ICON_MAP.cloudy} weather-hero-icon`;
    document.getElementById("dest-temp").textContent = destination.temp_c;
    document.getElementById("dest-temp-f").textContent = `(${destination.temp_f}°F)`;
    document.getElementById("dest-rain").textContent = `${destination.rain_prob}%`;
    document.getElementById("dest-wind").textContent = `${destination.wind_kmh} km/h`;

    // Show Results Section
    document.getElementById("results-section").classList.remove("hidden");
}

function updateTheme(theme) {
    const validThemes = ["sunny", "cloudy", "rain", "thunderstorm", "snow", "fog"];
    const targetTheme = validThemes.includes(theme) ? theme : "sunny";
    
    // Remove all previous theme classes
    validThemes.forEach(t => document.body.classList.remove(`theme-${t}`));
    
    // Add new theme class
    document.body.classList.add(`theme-${targetTheme}`);
}

function setLoading(isLoading) {
    const btnSubmit = document.getElementById("btn-submit");
    const btnText = btnSubmit.querySelector(".btn-text");
    const spinner = btnSubmit.querySelector(".spinner");

    btnSubmit.disabled = isLoading;
    if (isLoading) {
        btnText.classList.add("hidden");
        spinner.classList.remove("hidden");
    } else {
        btnText.classList.remove("hidden");
        spinner.classList.add("hidden");
    }
}

function showError(msg) {
    const errorBox = document.getElementById("error-box");
    const errorMsg = document.getElementById("error-message");
    errorMsg.textContent = msg;
    errorBox.classList.remove("hidden");
}

function hideError() {
    document.getElementById("error-box").classList.add("hidden");
}

function hideResults() {
    document.getElementById("results-section").classList.add("hidden");
}
