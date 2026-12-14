(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Ambient underwater bubbles and lightweight burst particles.
   */
  class ParticleSystem {
    constructor(logicalWidth = 1280, logicalHeight = 720) {
      this.width = logicalWidth;
      this.height = logicalHeight;
      this.particles = [];
      this.ambientCount = 28;
      this.seedAmbient();
    }

    seedAmbient() {
      this.particles = [];
      for (let i = 0; i < this.ambientCount; i++) {
        this.particles.push(this._createAmbientParticle(true));
      }
    }

    _createAmbientParticle(randomY = false) {
      return {
        kind: "ambient",
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 12,
        vx: (Math.random() - 0.5) * 14,
        vy: -(12 + Math.random() * 24),
        radius: 1.5 + Math.random() * 3,
        alpha: 0.15 + Math.random() * 0.35,
        life: Infinity,
        maxLife: Infinity,
        color: Math.random() > 0.3 ? "#38e8d4" : "#7ee8fa",
      };
    }

    emitBurst(x, y, color = "#38e8d4", count = 12) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 35 + Math.random() * 90;
        const maxLife = 0.4 + Math.random() * 0.35;
        this.particles.push({
          kind: "burst",
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.5,
          alpha: 0.9,
          life: maxLife,
          maxLife,
          color,
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.kind === "ambient") {
          if (p.y < -12) {
            this.particles[i] = this._createAmbientParticle(false);
          } else if (p.x < -12) {
            p.x = this.width + 12;
          } else if (p.x > this.width + 12) {
            p.x = -12;
          }
        } else {
          p.life -= dt;
          p.alpha = Math.max(0, p.life / p.maxLife);
          if (p.life <= 0) {
            this.particles.splice(i, 1);
          }
        }
      }
    }

    render(ctx) {
      ctx.save();
      for (const p of this.particles) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    clearBursts() {
      this.particles = this.particles.filter((p) => p.kind === "ambient");
    }
  }

  CC.ParticleSystem = ParticleSystem;
})(window);
