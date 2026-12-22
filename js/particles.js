(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Multi-layered underwater particle system optimized with pre-rendered glow sprites
   * (eliminates per-frame shadowBlur and createRadialGradient allocations).
   */
  class ParticleSystem {
    constructor(logicalWidth = 1280, logicalHeight = 720) {
      this.width = logicalWidth;
      this.height = logicalHeight;
      this.particles = [];
      this.time = 0;

      this.bokehCount = 16;
      this.sporeCount = 30;
      this.bubbleCount = 14;
      this.maxBursts = 90;

      this._glowSprites = this._createGlowSprites();
      this.seedAmbient();
    }

    _createGlowSprites() {
      const makeSprite = (innerColor, outerColor) => {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 64;
        const gctx = c.getContext("2d");
        const grad = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, innerColor);
        grad.addColorStop(0.4, outerColor);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, 64, 64);
        return c;
      };

      return {
        cyan: makeSprite("rgba(220, 255, 252, 1)", "rgba(56, 232, 212, 0.55)"),
        blue: makeSprite("rgba(180, 240, 255, 1)", "rgba(26, 136, 184, 0.45)"),
        violet: makeSprite("rgba(235, 225, 255, 1)", "rgba(165, 148, 255, 0.55)"),
        coral: makeSprite("rgba(255, 215, 205, 1)", "rgba(255, 122, 107, 0.55)"),
        gold: makeSprite("rgba(255, 245, 210, 1)", "rgba(255, 209, 128, 0.55)"),
      };
    }

    _spriteForColor(color) {
      if (!color) return this._glowSprites.cyan;
      const lc = color.toLowerCase();
      if (lc.includes("ff7a6b") || lc.includes("ff8b6b")) return this._glowSprites.coral;
      if (lc.includes("a594ff") || lc.includes("b6a6ff")) return this._glowSprites.violet;
      if (lc.includes("ffd180")) return this._glowSprites.gold;
      if (lc.includes("1a88b8")) return this._glowSprites.blue;
      return this._glowSprites.cyan;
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
      const sprite = Math.random() > 0.4 ? this._glowSprites.cyan : this._glowSprites.blue;
      return {
        kind: "bokeh",
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 30,
        vx: (Math.random() - 0.5) * 8,
        vy: -(5 + Math.random() * 10),
        radius: 12 + Math.random() * 18,
        baseAlpha: 0.08 + Math.random() * 0.1,
        alpha: 0.1,
        phase: Math.random() * Math.PI * 2,
        sprite,
      };
    }

    _createSpore(randomY = false) {
      return {
        kind: "spore",
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 16,
        vx: (Math.random() - 0.5) * 12,
        vy: -(10 + Math.random() * 18),
        radius: 3 + Math.random() * 3.5,
        baseAlpha: 0.35 + Math.random() * 0.45,
        alpha: 0.5,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 10 + Math.random() * 18,
        swayFreq: 0.6 + Math.random() * 0.9,
        sprite: Math.random() > 0.25 ? this._glowSprites.cyan : this._glowSprites.blue,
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
      let burstCount = 0;
      for (let i = 0; i < this.particles.length; i++) {
        if (this.particles[i].kind === "burst") burstCount++;
      }
      const allowed = Math.min(count, Math.max(0, this.maxBursts - burstCount));
      const sprite = this._spriteForColor(color);

      for (let i = 0; i < allowed; i++) {
        const angle = (Math.PI * 2 * i) / Math.max(1, allowed) + (Math.random() - 0.5) * 0.4;
        const speed = 40 + Math.random() * 110;
        const maxLife = 0.45 + Math.random() * 0.4;
        this.particles.push({
          kind: "burst",
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 4.5 + Math.random() * 4.5,
          alpha: 1,
          life: maxLife,
          maxLife,
          sprite,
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
          const drag = Math.pow(0.94, dt * 60);
          p.vx *= drag;
          p.vy *= drag;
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

      // Pre-rendered glow sprites with additive blending (zero shadowBlur overhead)
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.kind === "bubble") continue;
        const size = p.radius * 2;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(p.sprite, p.x - p.radius, p.y - p.radius, size, size);
      }

      // Crisp translucent bubbles
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#b4f8ff";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.kind !== "bubble") continue;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();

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
