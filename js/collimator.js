(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Base reusable game object with grid coordinates and update/render lifecycle.
   */
  class GameObject {
    constructor(gx, gy) {
      this.gx = gx;
      this.gy = gy;
      this.age = 0;
    }

    update(dt) {
      this.age += dt;
    }

    render() {}
  }

  /**
   * 1. Particle Emitter: emits a stream of glowing bioluminescent particles in a direction.
   * Supports adjustable beam alignment.
   */
  class ParticleEmitter extends GameObject {
    constructor({
      id = "emitter",
      gx,
      gy,
      angleDeg = 0,
      color = "#38e8d4",
      adjustable = true,
      beamWidth = 10,
      flowRate = 1.0,
    }) {
      super(gx, gy);
      this.id = id;
      this.angleDeg = angleDeg;
      this.visualAngleDeg = angleDeg;
      this.color = color;
      this.adjustable = adjustable;
      this.beamWidth = beamWidth;
      this.flowRate = flowRate;
      this.ringAngle = 0;
      this.hovered = false;
      this.selected = false;
    }

    rotate(stepDeg = 15) {
      if (!this.adjustable) return false;
      this.angleDeg = (this.angleDeg + stepDeg + 360) % 360;
      return true;
    }

    update(dt) {
      super.update(dt);
      this.ringAngle = (this.ringAngle + 0.9 * dt) % (Math.PI * 2);

      const diff = ((this.angleDeg - this.visualAngleDeg + 540) % 360) - 180;
      if (Math.abs(diff) < 0.05) {
        this.visualAngleDeg = this.angleDeg;
      } else {
        this.visualAngleDeg = (this.visualAngleDeg + diff * (1 - Math.exp(-16 * dt)) + 360) % 360;
      }
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const rad = (this.visualAngleDeg * Math.PI) / 180;
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 3.2);
      const highlight = this.hovered || this.selected;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, highlight ? 44 : 38);
      glow.addColorStop(0, "rgba(180, 255, 248, 0.78)");
      glow.addColorStop(0.45, "rgba(56, 232, 212, 0.34)");
      glow.addColorStop(1, "rgba(56, 232, 212, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, highlight ? 44 : 38, 0, Math.PI * 2);
      ctx.fill();

      // Rotating alignment ring
      ctx.save();
      ctx.rotate(this.ringAngle);
      ctx.strokeStyle = highlight ? "#b8fff8" : "rgba(120, 255, 244, 0.65)";
      ctx.lineWidth = highlight ? 2 : 1.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Directional nozzle
      ctx.save();
      ctx.rotate(rad);
      ctx.fillStyle = "#59f3e2";
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 12 * pulse;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(10, -7);
      ctx.lineTo(10, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Pearl core
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 16 * pulse;
      ctx.fillStyle = "#e4fffd";
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * 2. Parallel Particle Beam: renders a collimated stream of glowing particles
   * along a linear segment with smooth animated energy pulses.
   */
  class ParallelParticleBeam {
    constructor({
      x1 = 0,
      y1 = 0,
      x2 = 0,
      y2 = 0,
      width = 8,
      color = "#38e8d4",
      collimated = true,
      intensity = 1,
    }) {
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
      this.width = width;
      this.color = color;
      this.collimated = collimated;
      this.intensity = intensity;
      this.phase = 0;
    }

    setEndpoints(x1, y1, x2, y2) {
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
    }

    update(dt) {
      this.phase = (this.phase + dt * 1.8) % 1;
    }

    render(ctx) {
      const dx = this.x2 - this.x1;
      const dy = this.y2 - this.y1;
      const len = Math.hypot(dx, dy);
      if (len < 2) return;

      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(this.x1, this.y1);
      ctx.rotate(angle);
      ctx.globalCompositeOperation = "lighter";

      // Outer bioluminescent beam aura
      const outerGrad = ctx.createLinearGradient(0, -this.width, 0, this.width);
      outerGrad.addColorStop(0, "rgba(56, 232, 212, 0)");
      outerGrad.addColorStop(0.5, "rgba(56, 232, 212, 0.32)");
      outerGrad.addColorStop(1, "rgba(56, 232, 212, 0)");

      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(0, -this.width);
      ctx.lineTo(len, this.collimated ? -this.width : -this.width * 1.65);
      ctx.lineTo(len, this.collimated ? this.width : this.width * 1.65);
      ctx.lineTo(0, this.width);
      ctx.closePath();
      ctx.fill();

      // Bright parallel core
      ctx.strokeStyle = "#c8fff9";
      ctx.lineWidth = this.collimated ? 2.4 : 1.6;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Animated streaming particle motes along the parallel beam
      const spacing = 36;
      const count = Math.max(1, Math.floor(len / spacing));
      ctx.shadowBlur = 8;
      for (let i = 0; i < count; i++) {
        const t = ((i / count) + this.phase) % 1;
        const px = t * len;
        const py = this.collimated ? 0 : Math.sin(t * 10 + i) * 3;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * 3. Two-Node Collimator (and crystal optics): focuses and aligns beams
   * using two coupled crystal aperture nodes with adjustable beam alignment.
   */
  class Collimator extends GameObject {
    constructor({
      id,
      gx,
      gy,
      angleDeg = 0,
      type = "two-node",
      color = "#38e8d4",
      locked = false,
      nodeSpacing = 14,
    }) {
      super(gx, gy);
      this.id = id;
      this.angleDeg = angleDeg;
      this.visualAngleDeg = angleDeg;
      this.type = type;
      this.color = color;
      this.locked = locked;
      this.nodeSpacing = nodeSpacing;
      this.hovered = false;
      this.selected = false;
      this.energized = false;
    }

    rotate(stepDeg = 45) {
      if (this.locked) return false;
      this.angleDeg = (this.angleDeg + stepDeg + 360) % 360;
      return true;
    }

    update(dt) {
      super.update(dt);
      const diff = ((this.angleDeg - this.visualAngleDeg + 540) % 360) - 180;
      if (Math.abs(diff) < 0.05) {
        this.visualAngleDeg = this.angleDeg;
      } else {
        const factor = 1 - Math.exp(-16 * dt);
        this.visualAngleDeg = (this.visualAngleDeg + diff * factor + 360) % 360;
      }
    }

    render(ctx, cellToWorld) {
      const { x, y } = cellToWorld(this.gx, this.gy);
      const rad = (this.visualAngleDeg * Math.PI) / 180;
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 2.6 + this.gx + this.gy);
      const activeHighlight = this.hovered || this.selected;

      ctx.save();
      ctx.translate(x, y);

      const auraRadius = activeHighlight ? 40 : 32;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
      aura.addColorStop(0, activeHighlight ? "rgba(76, 245, 224, 0.38)" : "rgba(56, 232, 212, 0.2)");
      aura.addColorStop(1, "rgba(56, 232, 212, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal alignment ring
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.strokeStyle = this.selected
        ? "rgba(180, 255, 248, 0.94)"
        : this.hovered
          ? "rgba(120, 255, 240, 0.72)"
          : "rgba(56, 232, 212, 0.28)";
      ctx.lineWidth = activeHighlight ? 1.9 : 1.1;
      ctx.stroke();

      ctx.rotate(rad);

      if (this.type === "mirror") {
        this._drawMirrorCrystal(ctx, pulse);
      } else if (this.type === "splitter") {
        this._drawSplitterCrystal(ctx, pulse);
      } else {
        this._drawTwoNodeCollimator(ctx, pulse);
      }

      ctx.restore();
    }

    _drawTwoNodeCollimator(ctx, pulse) {
      const d = this.nodeSpacing;

      // Glowing energy bridge between the two collimator nodes
      const bridgeGrad = ctx.createLinearGradient(-d, 0, d, 0);
      bridgeGrad.addColorStop(0, "#1796a8");
      bridgeGrad.addColorStop(0.5, "#9cfcf2");
      bridgeGrad.addColorStop(1, "#1796a8");

      ctx.shadowColor = this.color;
      ctx.shadowBlur = 12 * pulse;
      ctx.strokeStyle = bridgeGrad;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-d, 0);
      ctx.lineTo(d, 0);
      ctx.stroke();

      // Entry node & exit node crystals
      [-d, d].forEach((nx, idx) => {
        ctx.fillStyle = idx === 1 ? "#b8fff8" : "#4cf5e0";
        ctx.beginPath();
        ctx.moveTo(nx, -10);
        ctx.lineTo(nx + 7, 0);
        ctx.lineTo(nx, 10);
        ctx.lineTo(nx - 7, 0);
        ctx.closePath();
        ctx.fill();
      });

      // Central focusing jewel
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawMirrorCrystal(ctx, pulse) {
      const grad = ctx.createLinearGradient(-18, -14, 18, 14);
      grad.addColorStop(0, "#178b9c");
      grad.addColorStop(0.5, "#67f7e7");
      grad.addColorStop(1, "#d8fffb");

      ctx.shadowColor = "#59f3e2";
      ctx.shadowBlur = 14 * pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(20, -6);
      ctx.lineTo(14, 6);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-17, -4.5);
      ctx.lineTo(17, -4.5);
      ctx.stroke();
    }

    _drawSplitterCrystal(ctx, pulse) {
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, "#59f3e2");
      grad.addColorStop(1, "#126d82");

      ctx.shadowColor = "#59f3e2";
      ctx.shadowBlur = 16 * pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(17, 0);
      ctx.lineTo(0, 20);
      ctx.lineTo(-17, 0);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 20);
      ctx.moveTo(-17, 0);
      ctx.lineTo(17, 0);
      ctx.stroke();
    }
  }

  /**
   * 5. Target Aperture: bioluminescent coral aperture that charges when aligned with a beam.
   */
  class TargetAperture extends GameObject {
    constructor({ gx, gy, color = "#ff7a6b", apertureRadius = 18 }) {
      super(gx, gy);
      this.color = color;
      this.apertureRadius = apertureRadius;
      this.charge = 0;
      this.receivingBeam = false;
      this.awakened = false;
    }

    update(dt) {
      super.update(dt);
      const rate = this.receivingBeam ? 1.4 : -0.8;
      this.charge = Math.max(0, Math.min(1, this.charge + rate * dt));
      this.awakened = this.charge >= 0.99;
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 2.4 + this.gx);
      const activeColor = this.awakened ? "#59f3e2" : this.color;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
      aura.addColorStop(0, this.awakened ? "rgba(76, 245, 224, 0.45)" : "rgba(255, 122, 107, 0.34)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();

      // Organic coral aperture petals
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = activeColor;
      ctx.shadowBlur = 12 * pulse;

      const petals = 6;
      for (let i = 0; i < petals; i++) {
        const a = (Math.PI * 2 * i) / petals + Math.sin(this.age * 1.4 + i) * 0.06;
        const px = Math.cos(a) * this.apertureRadius;
        const py = Math.sin(a) * this.apertureRadius;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = this.awakened ? "#b8fff8" : "#ffb8ad";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner aperture ring
      ctx.fillStyle = "#102336";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * 6. Fragile Crystal Payload: delicate bioluminescent crystal that must be protected.
   */
  class FragileCrystalPayload extends GameObject {
    constructor({ gx, gy, color = "#a594ff", integrity = 1 }) {
      super(gx, gy);
      this.color = color;
      this.integrity = integrity;
      this.shattered = false;
      this.stressed = false;
    }

    update(dt) {
      super.update(dt);
      if (this.shattered) return;
      if (this.stressed) {
        this.integrity = Math.max(0, this.integrity - 0.35 * dt);
        if (this.integrity <= 0) this.shattered = true;
      } else {
        this.integrity = Math.min(1, this.integrity + 0.2 * dt);
      }
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const bob = Math.sin(this.age * 2.1 + this.gx) * 2.5;
      const pulse = 0.8 + 0.2 * Math.sin(this.age * 3.5);

      ctx.save();
      ctx.translate(pos.x, pos.y + bob);

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      aura.addColorStop(0, "rgba(182, 166, 255, 0.38)");
      aura.addColorStop(1, "rgba(165, 148, 255, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createLinearGradient(-12, -18, 12, 18);
      grad.addColorStop(0, "#f0ebff");
      grad.addColorStop(0.5, this.color);
      grad.addColorStop(1, "#4c3f99");

      ctx.shadowColor = this.color;
      ctx.shadowBlur = 14 * pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(12, -4);
      ctx.lineTo(8, 15);
      ctx.lineTo(0, 19);
      ctx.lineTo(-8, 15);
      ctx.lineTo(-12, -4);
      ctx.closePath();
      ctx.fill();

      // Delicate internal facet lines
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, 19);
      ctx.moveTo(-12, -4);
      ctx.lineTo(12, -4);
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * 7. Tilting Beam: oscillating crystal emitter that sweeps a glowing beam across an arc.
   */
  class TiltingBeam extends GameObject {
    constructor({
      gx,
      gy,
      baseAngleDeg = 0,
      tiltAmplitudeDeg = 25,
      tiltSpeed = 1.2,
      length = 120,
      color = "#4cf5e0",
    }) {
      super(gx, gy);
      this.baseAngleDeg = baseAngleDeg;
      this.tiltAmplitudeDeg = tiltAmplitudeDeg;
      this.tiltSpeed = tiltSpeed;
      this.length = length;
      this.color = color;
      this.currentAngleDeg = baseAngleDeg;
    }

    update(dt) {
      super.update(dt);
      this.currentAngleDeg =
        this.baseAngleDeg + Math.sin(this.age * this.tiltSpeed) * this.tiltAmplitudeDeg;
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const rad = (this.currentAngleDeg * Math.PI) / 180;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Sweeping glowing beam
      ctx.save();
      ctx.rotate(rad);
      ctx.globalCompositeOperation = "lighter";
      const beamGrad = ctx.createLinearGradient(0, 0, this.length, 0);
      beamGrad.addColorStop(0, "rgba(120, 255, 244, 0.85)");
      beamGrad.addColorStop(1, "rgba(56, 232, 212, 0)");
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(this.length, 0);
      ctx.stroke();
      ctx.restore();

      // Pivot crystal housing
      ctx.fillStyle = "#195a73";
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * 8. Calcifying Tide Barrier: organic reef barrier that calcifies and recedes with tidal cycles.
   */
  class CalcifyingTideBarrier extends GameObject {
    constructor({ gx, gy, cycleSpeed = 0.7, phase = 0, color = "#38e8d4" }) {
      super(gx, gy);
      this.cycleSpeed = cycleSpeed;
      this.phase = phase;
      this.color = color;
      this.calcification = 1;
      this.isSolid = true;
    }

    update(dt) {
      super.update(dt);
      if (this.cycleSpeed > 0) {
        this.calcification = 0.5 + 0.5 * Math.sin(this.age * this.cycleSpeed + this.phase);
        this.isSolid = this.calcification >= 0.45;
      }
    }

    render(ctx, cellToWorld, cellSize) {
      const pos = cellToWorld(this.gx, this.gy);
      const scale = 0.55 + 0.45 * this.calcification;
      const r = cellSize * 0.36 * scale;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.globalAlpha = 0.45 + 0.55 * this.calcification;

      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
      grad.addColorStop(0, "#2c7a8c");
      grad.addColorStop(0.65, "#133f57");
      grad.addColorStop(1, "#081c2b");

      ctx.fillStyle = grad;
      ctx.strokeStyle = this.isSolid ? "rgba(89, 243, 226, 0.58)" : "rgba(89, 243, 226, 0.22)";
      ctx.lineWidth = 1.6;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = this.isSolid ? 10 : 3;

      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, -r * 0.4);
      ctx.lineTo(r * 0.9, r * 0.5);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.9, r * 0.45);
      ctx.lineTo(-r * 0.8, -r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing mineral vein
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(156, 252, 242, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.25);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.35, r * 0.35);
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * Organic sculpted sea-rock obstacle node.
   */
  class ObstacleRock extends GameObject {
    render(ctx, cellToWorld, cellSize) {
      const pos = cellToWorld(this.gx, this.gy);
      const r = cellSize * 0.38;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const rockGrad = ctx.createLinearGradient(-r, -r, r, r);
      rockGrad.addColorStop(0, "#194360");
      rockGrad.addColorStop(0.55, "#0d283d");
      rockGrad.addColorStop(1, "#061523");

      ctx.fillStyle = rockGrad;
      ctx.strokeStyle = "rgba(86, 224, 212, 0.28)";
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(r * 0.72, -r * 0.55);
      ctx.lineTo(r * 0.96, r * 0.18);
      ctx.lineTo(r * 0.54, r * 0.86);
      ctx.lineTo(-r * 0.48, r * 0.92);
      ctx.lineTo(-r * 0.94, r * 0.25);
      ctx.lineTo(-r * 0.68, -r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(56, 232, 212, 0.35)";
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.45, r * 0.16, 0, Math.PI * 2);
      ctx.arc(r * 0.12, -r * 0.55, r * 0.11, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  CC.GameObject = GameObject;
  CC.ParticleEmitter = ParticleEmitter;
  CC.ParallelParticleBeam = ParallelParticleBeam;
  CC.Collimator = Collimator;
  CC.TargetAperture = TargetAperture;
  CC.FragileCrystalPayload = FragileCrystalPayload;
  CC.TiltingBeam = TiltingBeam;
  CC.CalcifyingTideBarrier = CalcifyingTideBarrier;
  CC.ObstacleRock = ObstacleRock;
})(window);
