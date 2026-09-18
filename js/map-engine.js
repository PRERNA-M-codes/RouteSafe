/**
 * RouteSafe - Leaflet Map Visualization Engine
 * Renders origin/destination markers, route polyline, and dark tile layers.
 */

class RouteMapEngine {
  constructor(mapContainerId) {
    this.containerId = mapContainerId;
    this.map = null;
    this.originMarker = null;
    this.destMarker = null;
    this.routeLine = null;
  }

  init() {
    if (this.map) return;

    const container = document.getElementById(this.containerId);
    if (!container) return;

    // Default center (India view or global center)
    this.map = L.map(this.containerId, {
      zoomControl: true,
      scrollWheelZoom: false
    }).setView([25.0, 78.0], 5);

    // Dark styled OpenStreetMap tiles via CartoDB Dark Matter
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(this.map);

    // Resize map on window resize
    window.addEventListener('resize', () => {
      if (this.map) this.map.invalidateSize();
    });
  }

  renderRoute(origin, destination) {
    this.init();
    if (!this.map) return;

    // Remove existing layers
    if (this.originMarker) this.map.removeLayer(this.originMarker);
    if (this.destMarker) this.map.removeLayer(this.destMarker);
    if (this.routeLine) this.map.removeLayer(this.routeLine);

    const originLatLng = [origin.lat, origin.lon];
    const destLatLng = [destination.lat, destination.lon];

    // Custom Icon helper
    const createCustomIcon = (bgColor, labelText) => {
      return L.divIcon({
        className: 'custom-map-pin',
        html: `<div style="
          background: ${bgColor};
          color: white;
          font-weight: 800;
          font-size: 11px;
          padding: 4px 8px;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.5);
          border: 2px solid white;
          white-space: nowrap;
        ">${labelText}</div>`,
        iconSize: [60, 24],
        iconAnchor: [30, 12]
      });
    };

    // Add Origin Marker
    this.originMarker = L.marker(originLatLng, {
      icon: createCustomIcon('#10b981', `START: ${origin.name}`)
    }).addTo(this.map);

    // Add Destination Marker
    this.destMarker = L.marker(destLatLng, {
      icon: createCustomIcon('#ef4444', `END: ${destination.name}`)
    }).addTo(this.map);

    // Draw Polyline Route Line
    this.routeLine = L.polyline([originLatLng, destLatLng], {
      color: '#38bdf8',
      weight: 4,
      opacity: 0.8,
      dashArray: '8, 8',
      lineCap: 'round'
    }).addTo(this.map);

    // Fit map bounds to show both points with padding
    const bounds = L.latLngBounds([originLatLng, destLatLng]);
    this.map.fitBounds(bounds, { padding: [50, 50] });

    setTimeout(() => {
      this.map.invalidateSize();
    }, 200);
  }
}

// Global export
window.RouteMapEngine = RouteMapEngine;
