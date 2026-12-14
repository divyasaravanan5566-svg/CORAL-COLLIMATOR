(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Represents an optical collimator / mirror node placed on the reef grid.
   * Phase 1 establishes data structure, rotation state, and placeholder rendering.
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

    render(ctx, cellToWorld) {
      const { x, y } = cellToWorld(this.gx, this.gy);
      const rad = (this.angleDeg * Math.PI) / 180;

      ctx.save();
      ctx.translate(x, y);

      // Outer housing ring
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = this.hovered ? "rgba(56, 232, 212, 0.22)" : "rgba(10, 38, 58, 0.85)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.locked ? "#93bcc7" : this.color;
      ctx.stroke();

      // Optical lens / mirror bar
      ctx.rotate(rad);
      ctx.beginPath();
      ctx.roundRect(-16, -4, 32, 8, 4);
      ctx.fillStyle = this.color;
      ctx.fill();

      // Direction indicator notch
      ctx.beginPath();
      ctx.arc(10, 0, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#041522";
      ctx.fill();

      ctx.restore();
    }
  }

  CC.Collimator = Collimator;
})(window);
