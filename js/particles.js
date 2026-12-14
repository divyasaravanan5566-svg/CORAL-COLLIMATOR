(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Multi-layered underwater particle system:
   * - Deep bokeh plankton motes (background depth)
   * - Bioluminescent drifting spores with sine-wave currents
   * - Translucent rising bubbles with specular highlights
   * - Smooth additive burst particles on crystal interactions
   */
  class ParticleSystem {
    constructor(logicalWidth = 1280, logicalHeight = 720) {
      this.width = logicalWidth;
      this.height = logicalHeight;
      this.particles = [];
      this.time = 0;

      this.bokehCount = 18;
      this.sporeCount = 34;
      this.bubbleCount = 16;

      this.seedAmbient();
    }

    seedAmbient() {
      this.particles = [];
      for (let i = 0; i < this.bokehCount; i++) {
        this.particles.push(this._createBokeh(true));
      }
      for (let i = 0; i < this.sporeCount; i++) {
        this.particles.push(this._createSpore(true));
      }
      for (let i = 0; i < this.bubbleCount; i++) {
        this.particles.push(this._createBubble(true));
      }
    }

    _createBokeh(randomY = false) {
      return {
        kind: "bokeh",
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 30,
        vx: (Math.random() - 0.5) * 8,
        vy: -(5 + Math.random() * 10),
        radius: 10 + Math.random() * 18,
        baseAlpha: 0.03 + Math.random() * 0.05,
        alpha: 0.05,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.4 ? "#24d8c8" : "#1a88b8",
      };
    }

    _createSpore(randomY = false) {
      return {
        kind: "spore",
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 16,
        vx: (Math.random() - 0.5) * 12,
        vy: -(10 + Math.random() * 18),
        radius: 1.2 + Math.random() * 2.4,
        baseAlpha: 0.25 + Math.random() * 0.45,
        alpha: 0.4,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 10 + Math.random() * 18,
        swayFreq: 0.6 + Math.random() * 0.9,
        color: Math.random() > 0.25 ? "#4cf5e0" : "#6fe3ff",
      };
    }

    _createBubble(randomY = false) {
      return {
        kind: "bubble",
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 20,
        vx: (Math.random() - 0.5) * 8,
        vy: -(24 + Math.random() * 26),
        radius: 2.5 + Math.random() * 4.5,
        alpha: 0.22 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        color: "#b4f8ff",
      };
    }

    emitBurst(x, y, color = "#38e8d4", count = 16) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 40 + Math.random() * 110;
        const maxLife = 0.45 + Math.random() * 0.4;
        this.particles.push({
          kind: "burst",
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 2.8,
          alpha: 1,
          life: maxLife,
          maxLife,
          color,
        });
      }
    }

    update(dt) {
      this.time += dt;

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];

        if (p.kind === "bokeh") {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.alpha = p.baseAlpha * (0.7 + 0.3 * Math.sin(this.time * 0.9 + p.phase));
          if (p.y < -40) this.particles[i] = this._createBokeh(false);
        } else if (p.kind === "spore") {
          p.x += (p.vx + Math.sin(this.time * p.swayFreq + p.phase) * p.swayAmp * 0.5) * dt;
          p.y += p.vy * dt;
          p.alpha = p.baseAlpha * (0.55 + 0.45 * Math.sin(this.time * 2.2 + p.phase));
          if (p.y < -16) this.particles[i] = this._createSpore(false);
        } else if (p.kind === "bubble") {
          p.x += (p.vx + Math.sin(this.time * 1.8 + p.phase) * 10) * dt;
          p.y += p.vy * dt;
          if (p.y < -20) this.particles[i] = this._createBubble(false);
        } else if (p.kind === "burst") {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.life -= dt;
          p.alpha = Math.max(0, p.life / p.maxLife);
          if (p.life <= 0) {
            this.particles.splice(i, 1);
            continue;
          }
        }

        if (p.x < -50) p.x = this.width + 45;
        else if (p.x > this.width + 50) p.x = -45;
      }
    }

    render(ctx) {
      ctx.save();

      // Soft bokeh & glowing spores with additive blending
      ctx.globalCompositeOperation = "lighter";
      for (const p of this.particles) {
        if (p.kind === "bokeh") {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "spore" || p.kind === "burst") {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = p.kind === "burst" ? 12 : 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crisp translucent bubbles
      ctx.globalCompositeOperation = "source-over";
      ctx.shadowBlur = 0;
      for (const p of this.particles) {
        if (p.kind !== "bubble") continue;
        ctx.globalAlpha = p.alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Specular highlight dot
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(p.x - p.radius * 0.35, p.y - p.radius * 0.35, p.radius * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    clearBursts() {
      this.particles = this.particles.filter((p) => p.kind !== "burst");
    }
  }

  CC.ParticleSystem = ParticleSystem;
})(window);
