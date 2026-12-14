(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Manages DOM overlays, HUD elements, and user button bindings.
   */
  class UIManager {
    constructor(game) {
      this.game = game;

      this.hud = document.getElementById("hud");
      this.hudLevelLabel = document.getElementById("hud-level-label");
      this.hudLevelName = document.getElementById("hud-level-name");

      this.screenMenu = document.getElementById("screen-menu");
      this.screenLevels = document.getElementById("screen-levels");
      this.screenPause = document.getElementById("screen-pause");
      this.screenComplete = document.getElementById("screen-complete");
      this.levelGrid = document.getElementById("level-grid");
      this.completeTitle = document.getElementById("complete-title");

      this.btnPlay = document.getElementById("btn-play");
      this.btnLevels = document.getElementById("btn-levels");
      this.btnLevelsBack = document.getElementById("btn-levels-back");
      this.btnMute = document.getElementById("btn-mute");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnPause = document.getElementById("btn-pause");
      this.btnResume = document.getElementById("btn-resume");
      this.btnPauseLevels = document.getElementById("btn-pause-levels");
      this.btnPauseMenu = document.getElementById("btn-pause-menu");
      this.btnNextLevel = document.getElementById("btn-next-level");
      this.btnCompleteLevels = document.getElementById("btn-complete-levels");

      this._bindEvents();
      this.renderLevelSelect();
    }

    _bindEvents() {
      this.btnPlay.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.startLevel(0);
      });

      this.btnLevels.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.LEVEL_SELECT);
      });

      this.btnLevelsBack.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.MENU);
      });

      this.btnMute.addEventListener("click", () => {
        const muted = this.game.audio.toggleMute();
        this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
        if (!muted) this.game.audio.playClick();
      });

      this.btnRestart.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.restartLevel();
      });

      this.btnPause.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.PAUSED);
      });

      this.btnResume.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.PLAYING);
      });

      this.btnPauseLevels.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.LEVEL_SELECT);
      });

      this.btnPauseMenu.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.MENU);
      });

      this.btnNextLevel.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.nextLevel();
      });

      this.btnCompleteLevels.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.LEVEL_SELECT);
      });
    }

    renderLevelSelect() {
      this.levelGrid.innerHTML = "";
      const levels = this.game.levels.getAllLevels();

      levels.forEach((level, index) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        card.innerHTML = `
          <span class="level-card-num">Level ${level.id}</span>
          <span class="level-card-name">${level.name}</span>
        `;
        card.addEventListener("click", () => {
          this.game.audio.playClick();
          this.game.startLevel(index);
        });
        this.levelGrid.appendChild(card);
      });
    }

    updateHUD(level, total) {
      if (!level) return;
      this.hudLevelLabel.textContent = `Level ${level.id} / ${total}`;
      this.hudLevelName.textContent = level.name;
    }

    syncState(state) {
      const S = CC.GameState;
      this.screenMenu.classList.toggle("hidden", state !== S.MENU);
      this.screenLevels.classList.toggle("hidden", state !== S.LEVEL_SELECT);
      this.screenPause.classList.toggle("hidden", state !== S.PAUSED);
      this.screenComplete.classList.toggle("hidden", state !== S.LEVEL_COMPLETE);

      const showHud = state === S.PLAYING || state === S.PAUSED || state === S.LEVEL_COMPLETE;
      this.hud.classList.toggle("hidden", !showHud);

      if (state === S.LEVEL_COMPLETE) {
        const hasNext = this.game.levels.hasNextLevel();
        this.btnNextLevel.classList.toggle("hidden", !hasNext);
        this.completeTitle.textContent = hasNext ? "Level Complete" : "All 6 Levels Complete!";
      }
    }
  }

  CC.UIManager = UIManager;
})(window);
