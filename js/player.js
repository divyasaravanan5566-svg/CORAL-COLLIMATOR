(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Handles player pointer & keyboard interaction state with delta-time-smoothed reticle movement.
   */
  class Player {
    constructor() {
      this.x = 640;
      this.y = 360;
      this.targetX = 640;
      this.targetY = 360;
      this.pointerActive = false;
      this.selectedIndex = 0;
      this.moves = 0;
      this.pulseAge = 0;
    }

    reset() {
      this.selectedIndex = 0;
      this.moves = 0;
    }

    setPointer(x, y, active = true) {
      if (!this.pointerActive && active) {
        this.x = x;
        this.y = y;
      }
      this.targetX = x;
      this.targetY = y;
      this.pointerActive = active;
    }

    recordMove() {
      this.moves += 1;
    }

    update(dt) {
      this.pulseAge += dt;
      if (!this.pointerActive) return;

      const factor = 1 - Math.exp(-24 * dt);
      this.x += (this.targetX - this.x) * factor;
      this.y += (this.targetY - this.y) * factor;
    }

    render(ctx) {
      if (!this.pointerActive) return;

      const radius = 9 + Math.sin(this.pulseAge * 4) * 1.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(89, 243, 226, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  CC.Player = Player;
})(window);
