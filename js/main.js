(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      console.error("Coral Collimator: #gameCanvas element not found.");
      return;
    }

    const game = new CC.Game(canvas);
    game.start();

    // Expose instance for debugging during development
    CC.instance = game;
  });
})(window);
