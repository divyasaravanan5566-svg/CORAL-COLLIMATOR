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
      pulseMode = false,
      pulsePeriod = 2.4,
      pulseDuty = 0.6,
    }) {
      super(gx, gy);
      this.id = id;
      this.angleDeg = angleDeg;
      this.visualAngleDeg = angleDeg;
      this.color = color;
      this.adjustable = adjustable;
      this.beamWidth = beamWidth;
      this.flowRate = flowRate;
      this.pulseMode = pulseMode;
      this.pulsePeriod = pulsePeriod;
      this.pulseDuty = pulseDuty;
      this.pulseActive = true;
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

      if (this.pulseMode) {
        const cycle = (this.age % this.pulsePeriod) / this.pulsePeriod;
        this.pulseActive = cycle < this.pulseDuty;
      } else {
        this.pulseActive = true;
      }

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

      ctx.save();
      ctx.rotate(this.ringAngle);
      ctx.strokeStyle = highlight ? "#b8fff8" : "rgba(120, 255, 244, 0.65)";
      ctx.lineWidth = highlight ? 2 : 1.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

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
   * 2. Parallel Particle Beam: renders a multi-ray parallel particle stream
   * with distinct visual states for uncollimated, collimated, and misaligned beams.
   */
  class ParallelParticleBeam {
    constructor({
      x1 = 0,
      y1 = 0,
      x2 = 0,
      y2 = 0,
      width = 8,
      color = "#38e8d4",
      collimated = false,
      misaligned = false,
      intensity = 1,
    }) {
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
      this.width = width;
      this.color = color;
      this.collimated = collimated;
      this.misaligned = misaligned;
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
      this.phase = (this.phase + dt * 1.9) % 1;
    }

    render(ctx, phaseOverride = null) {
      const dx = this.x2 - this.x1;
      const dy = this.y2 - this.y1;
      const len = Math.hypot(dx, dy);
      if (len < 2) return;

      const angle = Math.atan2(dy, dx);
      const phase = phaseOverride !== null ? phaseOverride : this.phase;
      const beamColor = this.misaligned ? "#ff8b6b" : this.color;
      const halfSpread = this.misaligned ? 14 : this.collimated ? 5 : 13;

      ctx.save();
      ctx.translate(this.x1, this.y1);
      ctx.rotate(angle);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = this.intensity;

      // Outer bioluminescent envelope
      const outerGrad = ctx.createLinearGradient(0, -halfSpread, 0, halfSpread);
      outerGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      outerGrad.addColorStop(
        0.5,
        this.misaligned ? "rgba(255, 139, 107, 0.32)" : "rgba(56, 232, 212, 0.3)"
      );
      outerGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(0, -halfSpread * 0.7);
      ctx.lineTo(len, this.collimated ? -halfSpread * 0.7 : -halfSpread * 1.45);
      ctx.lineTo(len, this.collimated ? halfSpread * 0.7 : halfSpread * 1.45);
      ctx.lineTo(0, halfSpread * 0.7);
      ctx.closePath();
      ctx.fill();

      // Parallel particle rays (3 parallel sub-rays when collimated, diverging when not)
      const offsets = this.collimated ? [-3.5, 0, 3.5] : [-6, 0, 6];
      const diverge = this.misaligned ? 14 : this.collimated ? 0 : 7;

      offsets.forEach((off, idx) => {
        ctx.strokeStyle =
          idx === 1
            ? this.misaligned
              ? "#ffd0c2"
              : "#e2fffc"
            : this.misaligned
              ? "rgba(255, 139, 107, 0.65)"
              : "rgba(92, 246, 230, 0.65)";
        ctx.lineWidth = idx === 1 ? (this.collimated ? 2.4 : 1.7) : 1.1;
        ctx.shadowColor = beamColor;
        ctx.shadowBlur = idx === 1 ? 12 : 6;
        ctx.beginPath();
        ctx.moveTo(0, off);
        ctx.lineTo(len, off + Math.sign(off) * diverge);
        ctx.stroke();
      });

      // Streaming particle motes
      const spacing = 34;
      const count = Math.max(1, Math.floor(len / spacing));
      ctx.shadowBlur = 8;
      for (let i = 0; i < count; i++) {
        const t = ((i / count) + phase) % 1;
        const px = t * len;
        const py = this.collimated ? 0 : Math.sin(t * 9 + i) * 4;
        ctx.fillStyle = this.misaligned ? "#ffd2c4" : "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, this.collimated ? 2.2 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * 3. Two-Node Collimator (plus mirror & splitter optics).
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
      triSplitter = false,
    }) {
      super(gx, gy);
      this.id = id;
      this.angleDeg = angleDeg;
      this.visualAngleDeg = angleDeg;
      this.type = type;
      this.color = color;
      this.locked = locked;
      this.nodeSpacing = nodeSpacing;
      this.triSplitter = triSplitter;
      this.hovered = false;
      this.selected = false;
      this.energized = false;
      this.misaligned = false;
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
      if (this.misaligned) {
        aura.addColorStop(0, "rgba(255, 122, 107, 0.42)");
        aura.addColorStop(1, "rgba(255, 122, 107, 0)");
      } else {
        aura.addColorStop(
          0,
          activeHighlight ? "rgba(76, 245, 224, 0.38)" : "rgba(56, 232, 212, 0.2)"
        );
        aura.addColorStop(1, "rgba(56, 232, 212, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal alignment ring (pulses coral if misaligned)
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.strokeStyle = this.misaligned
        ? "rgba(255, 132, 110, 0.88)"
        : this.selected
          ? "rgba(180, 255, 248, 0.94)"
          : this.hovered
            ? "rgba(120, 255, 240, 0.72)"
            : "rgba(56, 232, 212, 0.28)";
      ctx.lineWidth = activeHighlight || this.misaligned ? 2 : 1.1;
      ctx.stroke();

      ctx.rotate(rad);

      if (this.type === "mirror") {
        this._drawMirrorCrystal(ctx, pulse);
      } else if (this.type === "splitter") {
        this._drawSplitterCrystal(ctx, pulse);
      } else if (this.type === "multi-node") {
        this._drawMultiNodeCollimator(ctx, pulse);
      } else {
        this._drawTwoNodeCollimator(ctx, pulse);
      }

      ctx.restore();
    }

    _drawTwoNodeCollimator(ctx, pulse) {
      const d = this.nodeSpacing;
      const tint = this.misaligned ? "#ff8b6b" : this.color;

      const bridgeGrad = ctx.createLinearGradient(-d, 0, d, 0);
      bridgeGrad.addColorStop(0, this.misaligned ? "#8c352c" : "#1796a8");
      bridgeGrad.addColorStop(0.5, this.misaligned ? "#ffc0b5" : "#9cfcf2");
      bridgeGrad.addColorStop(1, this.misaligned ? "#8c352c" : "#1796a8");

      ctx.shadowColor = tint;
      ctx.shadowBlur = 12 * pulse;
      ctx.strokeStyle = bridgeGrad;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-d, 0);
      ctx.lineTo(d, 0);
      ctx.stroke();

      [-d, d].forEach((nx, idx) => {
        ctx.fillStyle = this.misaligned
          ? "#ffb4a6"
          : idx === 1
            ? "#b8fff8"
            : "#4cf5e0";
        ctx.beginPath();
        ctx.moveTo(nx, -10);
        ctx.lineTo(nx + 7, 0);
        ctx.lineTo(nx, 10);
        ctx.lineTo(nx - 7, 0);
        ctx.closePath();
        ctx.fill();
      });

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawMultiNodeCollimator(ctx, pulse) {
      const d = this.nodeSpacing + 3;
      const tint = this.misaligned ? "#ff8b6b" : "#7ffcf0";

      ctx.shadowColor = tint;
      ctx.shadowBlur = 14 * pulse;
      ctx.strokeStyle = tint;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-d, 0);
      ctx.lineTo(d, 0);
      ctx.stroke();

      [-d, 0, d].forEach((nx, idx) => {
        ctx.fillStyle = this.misaligned
          ? "#ffb4a6"
          : idx === 1
            ? "#ffffff"
            : "#59f3e2";
        ctx.beginPath();
        ctx.moveTo(nx, -10);
        ctx.lineTo(nx + 6.5, 0);
        ctx.lineTo(nx, 10);
        ctx.lineTo(nx - 6.5, 0);
        ctx.closePath();
        ctx.fill();
      });
    }

    _drawMirrorCrystal(ctx, pulse) {
      const tint = this.misaligned ? "#ff8b6b" : "#59f3e2";
      const grad = ctx.createLinearGradient(-18, -14, 18, 14);
      grad.addColorStop(0, this.misaligned ? "#8c352c" : "#178b9c");
      grad.addColorStop(0.5, this.misaligned ? "#ff9e85" : "#67f7e7");
      grad.addColorStop(1, this.misaligned ? "#ffd4c9" : "#d8fffb");

      ctx.shadowColor = tint;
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
      if (this.energized) {
        // Prism splitting refraction halo
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(165, 148, 255, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 23 + Math.sin(this.age * 5) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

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
    constructor({
      gx,
      gy,
      color = "#ff7a6b",
      apertureRadius = 19,
      stage = 1,
      expectedAngleDeg = null,
    }) {
      super(gx, gy);
      this.color = color;
      this.apertureRadius = apertureRadius;
      this.stage = stage;
      this.expectedAngleDeg = expectedAngleDeg;
      this.stageLocked = false;
      this.permanentAwakened = false;
      this.charge = 0;
      this.receivingBeam = false;
      this.beamRejectedReason = null;
      this.awakened = false;
    }

    update(dt) {
      super.update(dt);
      if (this.permanentAwakened) {
        this.charge = 1;
        this.awakened = true;
        return;
      }
      if (this.stageLocked) {
        this.charge = 0;
        this.awakened = false;
        return;
      }
      const rate = this.receivingBeam ? 1.5 : -0.9;
      this.charge = Math.max(0, Math.min(1, this.charge + rate * dt));
      this.awakened = this.charge >= 0.99;
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 2.4 + this.gx);
      const activeColor = this.awakened
        ? "#59f3e2"
        : this.stageLocked
          ? "rgba(147, 188, 199, 0.4)"
          : this.receivingBeam
            ? "#ffd180"
            : this.color;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      if (this.stageLocked) {
        ctx.globalAlpha = 0.45;
      }

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
      aura.addColorStop(
        0,
        this.awakened ? "rgba(76, 245, 224, 0.48)" : "rgba(255, 122, 107, 0.34)"
      );
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();

      // Charge progress ring
      if (this.charge > 0.02) {
        ctx.strokeStyle = "#7ffcf0";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.charge);
        ctx.stroke();
      }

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

      ctx.fillStyle = "#102336";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * 6. Fragile Crystal Payload: delicate bioluminescent crystal whose stability
   * changes based on beam hits or tilting-beam balance.
   */
  class FragileCrystalPayload extends GameObject {
    constructor({ gx, gy, color = "#a594ff", integrity = 1, onTiltingBeam = false }) {
      super(gx, gy);
      this.color = color;
      this.integrity = integrity;
      this.onTiltingBeam = onTiltingBeam;
      this.tiltDeg = 0;
      this.shattered = false;
      this.stressed = false;
      this.critical = false;
    }

    update(dt) {
      super.update(dt);
      if (this.shattered) return;

      if (this.stressed) {
        this.integrity = Math.max(0, this.integrity - 0.65 * dt);
      } else if (this.onTiltingBeam) {
        const absTilt = Math.abs(this.tiltDeg);
        if (absTilt <= 12) {
          this.integrity = Math.min(1, this.integrity + 0.24 * dt);
        } else {
          const severity = Math.min(1.5, (absTilt - 12) / 20);
          this.integrity = Math.max(0, this.integrity - 0.22 * severity * dt);
        }
      } else {
        this.integrity = Math.min(1, this.integrity + 0.25 * dt);
      }

      this.critical = this.integrity > 0 && this.integrity < 0.35;
      if (this.integrity <= 0) {
        this.shattered = true;
      }
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const bob = Math.sin(this.age * 2.1 + this.gx) * 2.5;
      const slideX = this.onTiltingBeam ? Math.sin((this.tiltDeg * Math.PI) / 180) * 22 : 0;
      const shake = this.stressed || this.critical ? (Math.random() - 0.5) * 3.5 : 0;
      const pulse = 0.8 + 0.2 * Math.sin(this.age * 3.5);
      const tint = this.critical || this.stressed ? "#ff7a6b" : this.color;

      ctx.save();
      ctx.translate(pos.x + slideX + shake, pos.y + bob);

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
      aura.addColorStop(
        0,
        this.critical || this.stressed ? "rgba(255, 122, 107, 0.52)" : "rgba(182, 166, 255, 0.38)"
      );
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      // Stability arc indicator
      if (this.onTiltingBeam || this.integrity < 0.99) {
        ctx.strokeStyle = this.critical ? "#ff7a6b" : "#59f3e2";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.integrity);
        ctx.stroke();
      }

      const grad = ctx.createLinearGradient(-12, -18, 12, 18);
      grad.addColorStop(0, "#f0ebff");
      grad.addColorStop(0.5, tint);
      grad.addColorStop(1, "#4c3f99");

      ctx.shadowColor = tint;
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
   * 7. Tilting Beam: oscillating or player-stabilized beam that affects crystal stability.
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
      interactive = false,
      driftSpeed = 9,
    }) {
      super(gx, gy);
      this.baseAngleDeg = baseAngleDeg;
      this.tiltAmplitudeDeg = tiltAmplitudeDeg;
      this.tiltSpeed = tiltSpeed;
      this.length = length;
      this.color = color;
      this.interactive = interactive;
      this.driftSpeed = driftSpeed;
      this.currentAngleDeg = baseAngleDeg;
      this.driftDir = 1;
      this.hovered = false;
    }

    stabilize(stepDeg = 14) {
      if (!this.interactive) return false;
      if (Math.abs(this.currentAngleDeg - this.baseAngleDeg) <= stepDeg) {
        this.currentAngleDeg = this.baseAngleDeg;
        this.driftDir = -this.driftDir;
      } else {
        this.currentAngleDeg -= Math.sign(this.currentAngleDeg - this.baseAngleDeg) * stepDeg;
      }
      return true;
    }

    update(dt) {
      super.update(dt);
      if (this.interactive) {
        // Continuous tidal drift away from center
        const tidePush = Math.sin(this.age * 0.7) >= 0 ? 1 : -1;
        this.currentAngleDeg += (this.driftDir * this.driftSpeed + tidePush * 2.5) * dt;
        const maxOffset = this.tiltAmplitudeDeg;
        if (this.currentAngleDeg > this.baseAngleDeg + maxOffset) {
          this.currentAngleDeg = this.baseAngleDeg + maxOffset;
        } else if (this.currentAngleDeg < this.baseAngleDeg - maxOffset) {
          this.currentAngleDeg = this.baseAngleDeg - maxOffset;
        }
      } else {
        this.currentAngleDeg =
          this.baseAngleDeg + Math.sin(this.age * this.tiltSpeed) * this.tiltAmplitudeDeg;
      }
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const rad = (this.currentAngleDeg * Math.PI) / 180;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      if (this.interactive) {
        // Balance platform bar
        ctx.save();
        ctx.rotate(rad);
        ctx.strokeStyle = this.hovered ? "#b8fff8" : "#59f3e2";
        ctx.lineWidth = 4;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(-36, 0);
        ctx.lineTo(36, 0);
        ctx.stroke();
        ctx.restore();
      } else {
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
      }

      ctx.fillStyle = "#195a73";
      ctx.strokeStyle = this.hovered ? "#ffffff" : this.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * 8. Calcifying Tide Barrier: organic reef barrier that moves and calcifies continuously.
   */
  class CalcifyingTideBarrier extends GameObject {
    constructor({
      gx,
      gy,
      cycleSpeed = 0.7,
      phase = 0,
      color = "#38e8d4",
      moveAxis = null,
      moveAmp = 0.85,
      moveSpeed = 1.1,
    }) {
      super(gx, gy);
      this.baseGx = gx;
      this.baseGy = gy;
      this.cycleSpeed = cycleSpeed;
      this.phase = phase;
      this.color = color;
      this.moveAxis = moveAxis;
      this.moveAmp = moveAmp;
      this.moveSpeed = moveSpeed;
      this.calcification = 1;
      this.isSolid = true;
    }

    update(dt) {
      super.update(dt);
      if (this.moveAxis === "x") {
        this.gx = this.baseGx + Math.sin(this.age * this.moveSpeed + this.phase) * this.moveAmp;
      } else if (this.moveAxis === "y") {
        this.gy = this.baseGy + Math.sin(this.age * this.moveSpeed + this.phase) * this.moveAmp;
      } else if (this.moveAxis === "circle") {
        this.gx = this.baseGx + Math.cos(this.age * this.moveSpeed + this.phase) * this.moveAmp;
        this.gy = this.baseGy + Math.sin(this.age * this.moveSpeed + this.phase) * this.moveAmp;
      }

      if (this.cycleSpeed > 0) {
        this.calcification = 0.55 + 0.45 * Math.sin(this.age * this.cycleSpeed + this.phase);
        this.isSolid = this.moveAxis ? true : this.calcification >= 0.45;
      }
    }

    render(ctx, cellToWorld, cellSize) {
      const pos = cellToWorld(this.gx, this.gy);
      const scale = 0.5 + 0.5 * this.calcification;
      const r = cellSize * 0.36 * scale;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.globalAlpha = 0.32 + 0.68 * this.calcification;

      if (this.moveAxis) {
        // Subtle tidal movement wake ring
        ctx.strokeStyle = "rgba(92, 246, 230, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6 + Math.sin(this.age * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 2, 0, 0, r);
      grad.addColorStop(0, "#2c7a8c");
      grad.addColorStop(0.65, "#133f57");
      grad.addColorStop(1, "#081c2b");

      ctx.fillStyle = grad;
      ctx.strokeStyle = this.isSolid ? "rgba(89, 243, 226, 0.62)" : "rgba(89, 243, 226, 0.2)";
      ctx.lineWidth = 1.6;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = this.isSolid ? 10 : 2;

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
   * 9. Current Flow Zone: periodic reversing underwater current that steers beams
   * along its active direction, with visual flow chevrons and reversal countdown.
   */
  class CurrentFlowZone extends GameObject {
    constructor({
      gx,
      gy,
      forwardDeg = 270,
      reverseDeg = 90,
      switchPeriod = 5.0,
      color = "#4cf5e0",
    }) {
      super(gx, gy);
      this.forwardDeg = forwardDeg;
      this.reverseDeg = reverseDeg;
      this.switchPeriod = switchPeriod;
      this.color = color;
      this.isReversed = false;
      this.activeDeg = forwardDeg;
      this.timeUntilSwitch = switchPeriod;
      this.switchProgress = 0;
    }

    update(dt) {
      super.update(dt);
      const totalCycle = this.switchPeriod * 2;
      const t = this.age % totalCycle;
      this.isReversed = t >= this.switchPeriod;
      this.activeDeg = this.isReversed ? this.reverseDeg : this.forwardDeg;
      const phaseTime = t % this.switchPeriod;
      this.timeUntilSwitch = this.switchPeriod - phaseTime;
      this.switchProgress = phaseTime / this.switchPeriod;
    }

    render(ctx, cellToWorld, cellSize) {
      const pos = cellToWorld(this.gx, this.gy);
      const r = cellSize * 0.44;
      const rad = (this.activeDeg * Math.PI) / 180;
      const warningSoon = this.timeUntilSwitch <= 1.2;
      const tint = warningSoon ? "#ffd180" : this.isReversed ? "#ff8b6b" : this.color;

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Soft swirling current zone backdrop
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
      grad.addColorStop(0, warningSoon ? "rgba(255, 209, 128, 0.24)" : "rgba(56, 232, 212, 0.2)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Countdown ring for next current reversal
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = tint;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - this.switchProgress));
      ctx.stroke();

      // Animated directional flow chevrons
      ctx.rotate(rad);
      const flowShift = ((this.age * 28) % 16) - 8;
      ctx.strokeStyle = tint;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      [-8, 6].forEach((offset) => {
        const cx = offset + flowShift * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - 5, -7);
        ctx.lineTo(cx + 3, 0);
        ctx.lineTo(cx - 5, 7);
        ctx.stroke();
      });

      ctx.restore();
    }
  }

  /**
   * 10. Rotating Coral Gate: organic coral ring with two opposite aperture gaps.
   * Lets beams pass when aligned with the gap, blocks when coral arms intersect the ray.
   */
  class RotatingCoralGate extends GameObject {
    constructor({ gx, gy, angleDeg = 0, rotSpeedDeg = 36, color = "#38e8d4" }) {
      super(gx, gy);
      this.angleDeg = angleDeg;
      this.rotSpeedDeg = rotSpeedDeg;
      this.color = color;
    }

    update(dt) {
      super.update(dt);
      this.angleDeg = (this.angleDeg + this.rotSpeedDeg * dt) % 360;
    }

    isOpenForRay(dx, dy) {
      const gateRad = (this.angleDeg * Math.PI) / 180;
      const gx = Math.cos(gateRad);
      const gy = Math.sin(gateRad);
      const dot = Math.abs(dx * gx + dy * gy);
      // Open when ray aligns within ~28 degrees of the gate's pass-through axis
      return dot >= Math.cos((28 * Math.PI) / 180);
    }

    render(ctx, cellToWorld, cellSize) {
      const pos = cellToWorld(this.gx, this.gy);
      const r = cellSize * 0.36;
      const rad = (this.angleDeg * Math.PI) / 180;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(rad);

      // Two curved coral arms leaving pass-through gaps along the local X axis
      ctx.strokeStyle = "#ff8b6b";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.shadowColor = "#ff7a6b";
      ctx.shadowBlur = 10;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0.5, Math.PI - 0.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI + 0.5, Math.PI * 2 - 0.5);
      ctx.stroke();

      // Subtle pass-through guide dots
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(127, 252, 240, 0.55)";
      ctx.beginPath();
      ctx.arc(-r, 0, 3, 0, Math.PI * 2);
      ctx.arc(r, 0, 3, 0, Math.PI * 2);
      ctx.fill();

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

  /**
   * Deterministic 2D ray-tracing & collimator physics solver.
   */
  class RayTracer {
    static rayCircleIntersect(ox, oy, dx, dy, cx, cy, radius) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - radius * radius;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;

      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;

      if (t1 > 2) return t1;
      if (t2 > 2) return t2;
      return null;
    }

    static trace({
      emitter,
      collimators,
      targets,
      obstacles,
      tideBarriers,
      fragilePayloads,
      currentZones = [],
      coralGates = [],
      cellToWorld,
      cellSize,
    }) {
      // Reset per-frame interaction flags
      for (const col of collimators) {
        col.energized = false;
        col.misaligned = false;
      }
      for (const target of targets) {
        target.receivingBeam = false;
        target.beamRejectedReason = null;
      }
      for (const payload of fragilePayloads) {
        payload.stressed = false;
      }

      const segments = [];
      const impacts = [];
      const maxBounces = 10;
      const startPos = cellToWorld(emitter.gx, emitter.gy);
      const startRad = (emitter.visualAngleDeg * Math.PI) / 180;

      const queue = [
        {
          ox: startPos.x,
          oy: startPos.y,
          dx: Math.cos(startRad),
          dy: Math.sin(startRad),
          collimated: false,
          accuracy: 1.0,
          depth: 0,
          ignoreObj: emitter,
        },
      ];

      let bestAccuracy = 0;

      while (queue.length > 0) {
        const ray = queue.shift();
        if (ray.depth >= maxBounces) continue;

        let closestT = 1600;
        let hit = null;

        const testObject = (obj, radius, kind) => {
          if (obj === ray.ignoreObj) return;
          const pos = cellToWorld(obj.gx, obj.gy);
          const t = RayTracer.rayCircleIntersect(ray.ox, ray.oy, ray.dx, ray.dy, pos.x, pos.y, radius);
          if (t !== null && t < closestT) {
            closestT = t;
            hit = { kind, obj, pos, t };
          }
        };

        for (const obs of obstacles) testObject(obs, cellSize * 0.36, "obstacle");
        for (const barrier of tideBarriers) {
          if (barrier.isSolid) {
            const scale = 0.5 + 0.5 * barrier.calcification;
            testObject(barrier, cellSize * 0.34 * scale, "barrier");
          }
        }
        for (const payload of fragilePayloads) {
          if (!payload.shattered) testObject(payload, 18, "fragile");
        }
        for (const target of targets) testObject(target, target.apertureRadius, "target");
        for (const col of collimators) testObject(col, 20, "collimator");
        for (const zone of currentZones) testObject(zone, 20, "currentZone");
        for (const gate of coralGates) {
          if (!gate.isOpenForRay(ray.dx, ray.dy)) {
            testObject(gate, cellSize * 0.34, "gateBlocked");
          }
        }

        // Clamp to viewport bounds if nothing hit
        if (!hit) {
          const ex = ray.ox + ray.dx * closestT;
          const ey = ray.oy + ray.dy * closestT;
          segments.push(
            new ParallelParticleBeam({
              x1: ray.ox,
              y1: ray.oy,
              x2: ex,
              y2: ey,
              color: emitter.color,
              collimated: ray.collimated,
            })
          );
          continue;
        }

        const hitX = ray.ox + ray.dx * hit.t;
        const hitY = ray.oy + ray.dy * hit.t;

        segments.push(
          new ParallelParticleBeam({
            x1: ray.ox,
            y1: ray.oy,
            x2:
              hit.kind === "collimator" || hit.kind === "currentZone"
                ? hit.pos.x
                : hitX,
            y2:
              hit.kind === "collimator" || hit.kind === "currentZone"
                ? hit.pos.y
                : hitY,
            color: emitter.color,
            collimated: ray.collimated,
            intensity: emitter.pulseActive ? 1 : 0.35,
          })
        );

        if (hit.kind === "obstacle" || hit.kind === "barrier" || hit.kind === "gateBlocked") {
          impacts.push({ x: hitX, y: hitY, kind: hit.kind });
        } else if (hit.kind === "fragile") {
          hit.obj.stressed = true;
          impacts.push({ x: hitX, y: hitY, kind: "fragile" });
        } else if (hit.kind === "currentZone") {
          const zoneRad = (hit.obj.activeDeg * Math.PI) / 180;
          queue.push({
            ox: hit.pos.x,
            oy: hit.pos.y,
            dx: Math.cos(zoneRad),
            dy: Math.sin(zoneRad),
            collimated: ray.collimated,
            accuracy: ray.accuracy,
            depth: ray.depth + 1,
            ignoreObj: hit.obj,
          });
        } else if (hit.kind === "target") {
          const beamWidth = ray.collimated ? 6 : 14;
          let directionOk = true;
          if (hit.obj.expectedAngleDeg !== null && hit.obj.expectedAngleDeg !== undefined) {
            const expRad = (hit.obj.expectedAngleDeg * Math.PI) / 180;
            const dot = ray.dx * Math.cos(expRad) + ray.dy * Math.sin(expRad);
            directionOk = dot >= Math.cos((25 * Math.PI) / 180);
          }

          const beamAccuracy = ray.collimated && directionOk ? ray.accuracy : ray.accuracy * 0.55;
          bestAccuracy = Math.max(bestAccuracy, beamAccuracy * 100);

          if (!ray.collimated || beamWidth > 8) {
            hit.obj.beamRejectedReason = "uncollimated";
          } else if (!directionOk) {
            hit.obj.beamRejectedReason = "direction";
          } else if (emitter.pulseActive && !hit.obj.stageLocked) {
            hit.obj.receivingBeam = true;
          }
        } else if (hit.kind === "collimator") {
          const col = hit.obj;
          col.energized = true;

          if (col.type === "two-node" || col.type === "multi-node") {
            const colRad = (col.visualAngleDeg * Math.PI) / 180;
            let cx = Math.cos(colRad);
            let cy = Math.sin(colRad);
            let dot = ray.dx * cx + ray.dy * cy;

            // Bidirectional axis alignment
            if (dot < 0) {
              cx = -cx;
              cy = -cy;
              dot = -dot;
            }

            const angleDiffDeg = (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;

            if (angleDiffDeg <= 25) {
              const factor = Math.cos((angleDiffDeg * Math.PI) / 180);
              queue.push({
                ox: hit.pos.x,
                oy: hit.pos.y,
                dx: cx,
                dy: cy,
                collimated: true,
                accuracy: ray.accuracy * factor,
                depth: ray.depth + 1,
                ignoreObj: col,
              });
            } else {
              col.misaligned = true;
              // Short misaligned flare feedback
              segments.push(
                new ParallelParticleBeam({
                  x1: hit.pos.x,
                  y1: hit.pos.y,
                  x2: hit.pos.x + ray.dx * 48,
                  y2: hit.pos.y + ray.dy * 48,
                  collimated: false,
                  misaligned: true,
                })
              );
            }
          } else if (col.type === "mirror") {
            // Mirror surface is along visualAngleDeg; normal is perpendicular
            const normRad = ((col.visualAngleDeg + 90) * Math.PI) / 180;
            const nx = Math.cos(normRad);
            const ny = Math.sin(normRad);
            const dot = ray.dx * nx + ray.dy * ny;

            // Edge-on grazing or near-retroreflection flags visual feedback
            if (Math.abs(dot) < 0.15) {
              col.misaligned = true;
              segments.push(
                new ParallelParticleBeam({
                  x1: hit.pos.x,
                  y1: hit.pos.y,
                  x2: hit.pos.x + ray.dx * 42,
                  y2: hit.pos.y + ray.dy * 42,
                  collimated: false,
                  misaligned: true,
                })
              );
            } else {
              const rx = ray.dx - 2 * dot * nx;
              const ry = ray.dy - 2 * dot * ny;
              const len = Math.hypot(rx, ry) || 1;

              queue.push({
                ox: hit.pos.x,
                oy: hit.pos.y,
                dx: rx / len,
                dy: ry / len,
                collimated: ray.collimated,
                accuracy: ray.accuracy,
                depth: ray.depth + 1,
                ignoreObj: col,
              });
            }
          } else if (col.type === "splitter") {
            const inAngle = Math.atan2(ray.dy, ray.dx);
            const offsets = col.triSplitter
              ? [-Math.PI / 2, 0, Math.PI / 2]
              : [-Math.PI / 2, Math.PI / 2];

            for (const off of offsets) {
              const outAngle = inAngle + off;
              queue.push({
                ox: hit.pos.x,
                oy: hit.pos.y,
                dx: Math.cos(outAngle),
                dy: Math.sin(outAngle),
                collimated: ray.collimated,
                accuracy: ray.accuracy,
                depth: ray.depth + 1,
                ignoreObj: col,
              });
            }
          }
        }
      }

      return { segments, impacts, accuracy: bestAccuracy };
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
  CC.CurrentFlowZone = CurrentFlowZone;
  CC.RotatingCoralGate = RotatingCoralGate;
  CC.ObstacleRock = ObstacleRock;
  CC.RayTracer = RayTracer;
})(window);
