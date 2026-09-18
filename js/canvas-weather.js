/**
 * RouteSafe - Canvas Weather Atmosphere Engine
 * High-performance HTML5 Canvas dynamic particle & theme background manager.
 */

class WeatherCanvas {
  constructor(canvasId, overlayId) {
    this.canvas = document.getElementById(canvasId);
    this.overlay = document.getElementById(overlayId);
    if (!this.canvas) return;

    this.ctx = this.canvas.getContext('2d');
    this.currentTheme = 'SUNNY';
    this.particles = [];
    this.clouds = [];
    this.lightningAlpha = 0;
    this.animationFrameId = null;

    // Detect mobile device to cap particle counts
    this.isMobile = window.innerWidth <= 768;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    
    // Listen for reduced motion preference changes
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
      if (this.reducedMotion) {
        this.stop();
      } else {
        this.start();
      }
    });

    this.setTheme('SUNNY');
    if (!this.reducedMotion) {
      this.start();
    }
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.isMobile = window.innerWidth <= 768;
    this.initParticlesForTheme(this.currentTheme);
  }

  setTheme(themeName) {
    const validThemes = ['SUNNY', 'PARTLY_CLOUDY', 'CLOUDY', 'RAIN', 'THUNDERSTORM', 'SNOW', 'FOG'];
    this.currentTheme = validThemes.includes(themeName) ? themeName : 'SUNNY';
    
    this.updateOverlayGradient(this.currentTheme);
    this.initParticlesForTheme(this.currentTheme);
  }

  updateOverlayGradient(theme) {
    if (!this.overlay) return;

    const gradients = {
      SUNNY: 'radial-gradient(circle at 75% 20%, #1e3a8a 0%, #0f172a 65%, #0b0f19 100%)',
      PARTLY_CLOUDY: 'radial-gradient(circle at 60% 25%, #1e293b 0%, #0f172a 70%, #0b0f19 100%)',
      CLOUDY: 'linear-gradient(180deg, #1e293b 0%, #0f172a 80%, #080c14 100%)',
      RAIN: 'linear-gradient(180deg, #0f172a 0%, #020617 85%, #070a12 100%)',
      THUNDERSTORM: 'linear-gradient(180deg, #030712 0%, #0f172a 60%, #020617 100%)',
      SNOW: 'radial-gradient(circle at 50% 10%, #1e293b 0%, #0f172a 75%, #0b0f19 100%)',
      FOG: 'linear-gradient(180deg, #334155 0%, #1e293b 50%, #0f172a 100%)'
    };

    this.overlay.style.background = gradients[theme] || gradients.SUNNY;
  }

  initParticlesForTheme(theme) {
    this.particles = [];
    this.clouds = [];
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Particle multipliers
    const particleCount = this.isMobile ? 45 : 120;
    const cloudCount = this.isMobile ? 3 : 6;

    if (theme === 'RAIN' || theme === 'THUNDERSTORM') {
      for (let i = 0; i < particleCount; i++) {
        this.particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          length: Math.random() * 20 + 12,
          speedY: Math.random() * 12 + 15,
          speedX: -Math.random() * 2 - 1,
          opacity: Math.random() * 0.5 + 0.3
        });
      }
    } else if (theme === 'SNOW') {
      for (let i = 0; i < particleCount; i++) {
        this.particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          radius: Math.random() * 3 + 1.5,
          speedY: Math.random() * 1.5 + 0.8,
          swaySpeed: Math.random() * 0.03 + 0.01,
          swayAngle: Math.random() * Math.PI * 2,
          opacity: Math.random() * 0.6 + 0.3
        });
      }
    } else if (theme === 'FOG') {
      const fogCount = this.isMobile ? 4 : 8;
      for (let i = 0; i < fogCount; i++) {
        this.particles.push({
          x: Math.random() * w,
          y: (h / fogCount) * i + Math.random() * 40,
          radius: Math.random() * 200 + 150,
          speedX: Math.random() * 0.4 + 0.1,
          opacity: Math.random() * 0.12 + 0.05
        });
      }
    }

    // Initialize clouds for cloud-bearing themes
    if (['SUNNY', 'PARTLY_CLOUDY', 'CLOUDY', 'RAIN', 'THUNDERSTORM'].includes(theme)) {
      for (let i = 0; i < cloudCount; i++) {
        this.clouds.push({
          x: Math.random() * w,
          y: Math.random() * (h * 0.4),
          radius: Math.random() * 60 + 40,
          speedX: Math.random() * 0.3 + 0.1,
          opacity: theme === 'SUNNY' ? 0.08 : (theme === 'THUNDERSTORM' ? 0.4 : 0.2)
        });
      }
    }
  }

  start() {
    if (this.animationFrameId) return;
    const loop = () => {
      this.update();
      this.draw();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    loop();
  }

  stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  update() {
    if (this.reducedMotion) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Update Particles
    for (let p of this.particles) {
      if (this.currentTheme === 'RAIN' || this.currentTheme === 'THUNDERSTORM') {
        p.y += p.speedY;
        p.x += p.speedX;
        if (p.y > h) {
          p.y = -p.length;
          p.x = Math.random() * w;
        }
      } else if (this.currentTheme === 'SNOW') {
        p.y += p.speedY;
        p.swayAngle += p.swaySpeed;
        p.x += Math.sin(p.swayAngle) * 0.7;
        if (p.y > h) {
          p.y = -p.radius;
          p.x = Math.random() * w;
        }
      } else if (this.currentTheme === 'FOG') {
        p.x += p.speedX;
        if (p.x - p.radius > w) {
          p.x = -p.radius;
        }
      }
    }

    // Update Clouds
    for (let c of this.clouds) {
      c.x += c.speedX;
      if (c.x - c.radius * 2 > w) {
        c.x = -c.radius * 2;
        c.y = Math.random() * (h * 0.4);
      }
    }

    // Lightning Flash Trigger for Thunderstorm
    if (this.currentTheme === 'THUNDERSTORM') {
      if (Math.random() < 0.006 && this.lightningAlpha <= 0) {
        this.lightningAlpha = Math.random() * 0.5 + 0.3;
      }
      if (this.lightningAlpha > 0) {
        this.lightningAlpha -= 0.04;
      }
    } else {
      this.lightningAlpha = 0;
    }
  }

  draw() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    if (this.reducedMotion) return;

    // Draw Sun for Sunny & Partly Cloudy
    if (this.currentTheme === 'SUNNY' || this.currentTheme === 'PARTLY_CLOUDY') {
      const sunX = w * 0.8;
      const sunY = h * 0.2;

      // Glow
      const glowGrad = this.ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 160);
      glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      glowGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.1)');
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      this.ctx.fillStyle = glowGrad;
      this.ctx.beginPath();
      this.ctx.arc(sunX, sunY, 160, 0, Math.PI * 2);
      this.ctx.fill();

      // Sun Disc
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      this.ctx.beginPath();
      this.ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw Clouds
    for (let c of this.clouds) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${c.opacity})`;
      this.ctx.beginPath();
      this.ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      this.ctx.arc(c.x + c.radius * 0.5, c.y - c.radius * 0.3, c.radius * 0.7, 0, Math.PI * 2);
      this.ctx.arc(c.x - c.radius * 0.5, c.y - c.radius * 0.2, c.radius * 0.6, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw Rain / Snow / Fog Particles
    if (this.currentTheme === 'RAIN' || this.currentTheme === 'THUNDERSTORM') {
      this.ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      for (let p of this.particles) {
        this.ctx.moveTo(p.x, p.y);
        this.ctx.lineTo(p.x + p.speedX, p.y + p.length);
      }
      this.ctx.stroke();
    } else if (this.currentTheme === 'SNOW') {
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      for (let p of this.particles) {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fill();
      }
    } else if (this.currentTheme === 'FOG') {
      for (let p of this.particles) {
        const fogGrad = this.ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.radius);
        fogGrad.addColorStop(0, `rgba(203, 213, 225, ${p.opacity})`);
        fogGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        this.ctx.fillStyle = fogGrad;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // Draw Lightning Overlay
    if (this.lightningAlpha > 0) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${this.lightningAlpha})`;
      this.ctx.fillRect(0, 0, w, h);
    }
  }
}

// Global instance export
window.WeatherCanvas = WeatherCanvas;
