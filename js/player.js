(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Handles player pointer & keyboard interaction state for selecting/rotating collimators.
   * Phase 1 provides clean input tracking and cursor highlight foundation.
   */
  class Player {
    constructor() {
      this.pointerX = 0;
      this.pointerY = 0;
      this.pointerActive = false;
      this.selectedCollimatorId = null;
      this.moves = 0;
    }

    reset() {
      this.selectedCollimatorId = null;
      this.moves = 0;
    }

    setPointer(x, y, active = true) {
      this.pointerX = x;
      this.pointerY = y;
      this.pointerActive = active;
    }

    recordMove() {
      this.moves += 1;
    }

    render(ctx) {
      if (!this.pointerActive) return;

      ctx.save();
      ctx.beginPath();
      ctx.arc(this.pointerX, this.pointerY, 10, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 232, 212, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  CC.Player = Player;
})(window);
