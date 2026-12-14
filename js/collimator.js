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
   * Glowing crystal optical node placed on the reef grid.
   * Supports smooth delta-time rotation interpolation and distinct crystal silhouettes.
   */
  class Collimator extends GameObject {
    constructor({ id, gx, gy, angleDeg = 0, type = "mirror", color = "#38e8d4", locked = false }) {
      super(gx, gy);
      this.id = id;
      this.angleDeg = angleDeg;
      this.visualAngleDeg = angleDeg;
      this.type = type;
      this.color = color;
      this.locked = locked;
      this.hovered = false;
      this.selected = false;
    }

    rotate(stepDeg = 45) {
      if (this.locked) return false;
      this.angleDeg = (this.angleDeg + stepDeg + 360) % 360;
      return true;
    }

    update(dt) {
      super.update(dt);
      // Shortest-path angular interpolation using delta time
      let diff = ((this.angleDeg - this.visualAngleDeg + 540) % 360) - 180;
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

      // Ambient bioluminescent aura
      const auraRadius = activeHighlight ? 38 : 31;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
      aura.addColorStop(0, activeHighlight ? "rgba(76, 245, 224, 0.36)" : "rgba(56, 232, 212, 0.2)");
      aura.addColorStop(1, "rgba(56, 232, 212, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle pedestal ring
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.strokeStyle = this.selected
        ? "rgba(180, 255, 248, 0.92)"
        : this.hovered
          ? "rgba(120, 255, 240, 0.72)"
          : "rgba(56, 232, 212, 0.28)";
      ctx.lineWidth = activeHighlight ? 1.9 : 1.1;
      ctx.stroke();

      // Rotated crystal assembly
      ctx.rotate(rad);

      if (this.type === "mirror") {
        this._drawMirrorCrystal(ctx, pulse);
      } else if (this.type === "splitter") {
        this._drawSplitterCrystal(ctx, pulse);
      } else {
        this._drawCollimatorCrystal(ctx, pulse);
      }

      ctx.restore();
    }

    _drawCollimatorCrystal(ctx, pulse) {
      const grad = ctx.createLinearGradient(-20, -10, 20, 10);
      grad.addColorStop(0, "#126e82");
      grad.addColorStop(0.5, this.color);
      grad.addColorStop(1, "#b4fff7");

      ctx.shadowColor = this.color;
      ctx.shadowBlur = 14 * pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(8, -11);
      ctx.lineTo(-14, -8);
      ctx.lineTo(-20, 0);
      ctx.lineTo(-14, 8);
      ctx.lineTo(8, 11);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(7, -8);
      ctx.lineTo(-10, -5);
      ctx.lineTo(2, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#e8ffff";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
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
   * Reusable bioluminescent light emitter node.
   */
  class EmitterNode extends GameObject {
    constructor({ gx, gy, angleDeg = 0, color = "#38e8d4" }) {
      super(gx, gy);
      this.angleDeg = angleDeg;
      this.color = color;
      this.ringAngle = 0;
    }

    update(dt) {
      super.update(dt);
      this.ringAngle = (this.ringAngle + 0.9 * dt) % (Math.PI * 2);
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 3.2);

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
      glow.addColorStop(0, "rgba(180, 255, 248, 0.7)");
      glow.addColorStop(0.45, "rgba(56, 232, 212, 0.32)");
      glow.addColorStop(1, "rgba(56, 232, 212, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(this.ringAngle);
      ctx.strokeStyle = "rgba(120, 255, 244, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.shadowColor = this.color;
      ctx.shadowBlur = 16 * pulse;
      ctx.fillStyle = "#d8fffb";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Reusable coral polyp target node.
   */
  class TargetCoralNode extends GameObject {
    constructor({ gx, gy, color = "#ff7a6b" }) {
      super(gx, gy);
      this.color = color;
      this.awakened = false;
    }

    render(ctx, cellToWorld) {
      const pos = cellToWorld(this.gx, this.gy);
      const pulse = 0.85 + 0.15 * Math.sin(this.age * 2.4 + this.gx);

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      aura.addColorStop(0, this.awakened ? "rgba(76, 245, 224, 0.45)" : "rgba(255, 122, 107, 0.36)");
      aura.addColorStop(1, "rgba(255, 122, 107, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.awakened ? "#59f3e2" : this.color;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = this.awakened ? "#59f3e2" : this.color;
      ctx.shadowBlur = 12 * pulse;

      const petals = 6;
      for (let i = 0; i < petals; i++) {
        const a = (Math.PI * 2 * i) / petals + Math.sin(this.age * 1.4 + i) * 0.06;
        const px = Math.cos(a) * 18;
        const py = Math.sin(a) * 18;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = this.awakened ? "#b8fff8" : "#ffb8ad";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#16293d";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  /**
   * Reusable organic sea-rock obstacle node.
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
  CC.Collimator = Collimator;
  CC.EmitterNode = EmitterNode;
  CC.TargetCoralNode = TargetCoralNode;
  CC.ObstacleRock = ObstacleRock;
})(window);
