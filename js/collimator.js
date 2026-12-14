(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Represents a glowing crystal optical node placed on the reef grid.
   * Supports distinct faceted crystal silhouettes for collimator, mirror, and splitter types.
   */
  class Collimator {
    constructor({ id, gx, gy, angleDeg = 0, type = "mirror", color = "#38e8d4", locked = false }) {
      this.id = id;
      this.gx = gx;
      this.gy = gy;
      this.angleDeg = angleDeg;
      this.type = type;
      this.color = color;
      this.locked = locked;
      this.hovered = false;
    }

    rotate(stepDeg = 45) {
      if (this.locked) return false;
      this.angleDeg = (this.angleDeg + stepDeg + 360) % 360;
      return true;
    }

    render(ctx, cellToWorld, time = 0) {
      const { x, y } = cellToWorld(this.gx, this.gy);
      const rad = (this.angleDeg * Math.PI) / 180;
      const pulse = 0.85 + 0.15 * Math.sin(time * 2.6 + this.gx + this.gy);

      ctx.save();
      ctx.translate(x, y);

      // Ambient bioluminescent aura
      const auraRadius = this.hovered ? 38 : 31;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
      aura.addColorStop(0, this.hovered ? "rgba(76, 245, 224, 0.36)" : "rgba(56, 232, 212, 0.2)");
      aura.addColorStop(1, "rgba(56, 232, 212, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle pedestal ring
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.strokeStyle = this.hovered
        ? "rgba(120, 255, 240, 0.72)"
        : "rgba(56, 232, 212, 0.28)";
      ctx.lineWidth = this.hovered ? 1.8 : 1.1;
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
      // Elongated hexagonal focusing crystal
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

      // Inner facet highlight
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(7, -8);
      ctx.lineTo(-10, -5);
      ctx.lineTo(2, 0);
      ctx.closePath();
      ctx.fill();

      // Glowing core jewel
      ctx.fillStyle = "#e8ffff";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawMirrorCrystal(ctx, pulse) {
      // Angled prism reflector shard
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

      // Specular reflective edge
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-17, -4.5);
      ctx.lineTo(17, -4.5);
      ctx.stroke();
    }

    _drawSplitterCrystal(ctx, pulse) {
      // Tri-faceted bioluminescent prism diamond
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

      // Internal facet lines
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

  CC.Collimator = Collimator;
})(window);
