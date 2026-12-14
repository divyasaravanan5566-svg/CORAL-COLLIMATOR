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
      this.hudDifficulty = document.getElementById("hud-difficulty");
      this.hudAccuracy = document.getElementById("hud-accuracy");
      this.hudTargets = document.getElementById("hud-targets");
      this.hudCurrent = document.getElementById("hud-current");
      this.hudTide = document.getElementById("hud-tide");
      this.hudStability = document.getElementById("hud-stability");
      this.hudStabilityFill = document.getElementById("hud-stability-fill");
      this.hudStabilityVal = document.getElementById("hud-stability-val");
      this.hudToast = document.getElementById("hud-toast");
      this.hudHint = document.getElementById("hud-hint");
      this.hudHintText = document.getElementById("hud-hint-text");
      this._toastTimer = null;
      this.touchControls = document.getElementById("touch-controls");
      this.btnTouchPrev = document.getElementById("btn-touch-prev");
      this.btnTouchNext = document.getElementById("btn-touch-next");
      this.btnTouchCCW = document.getElementById("btn-touch-ccw");
      this.btnTouchCW = document.getElementById("btn-touch-cw");
      this.btnTouchAction = document.getElementById("btn-touch-action");

      this.screenMenu = document.getElementById("screen-menu");
      this.screenLevels = document.getElementById("screen-levels");
      this.screenPause = document.getElementById("screen-pause");
      this.screenComplete = document.getElementById("screen-complete");
      this.screenGameOver = document.getElementById("screen-gameover");
      this.levelGrid = document.getElementById("level-grid");
      this.completeTitle = document.getElementById("complete-title");
      this.gameOverReason = document.getElementById("gameover-reason");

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
      this.btnRetry = document.getElementById("btn-retry");
      this.btnGameOverLevels = document.getElementById("btn-gameover-levels");
      this.btnGameOverMenu = document.getElementById("btn-gameover-menu");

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
        this.game.setState(CC.GameState.MAIN_MENU);
      });

      this.btnMute.addEventListener("click", () => {
        this.toggleMuteUI();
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
        this.game.setState(CC.GameState.MAIN_MENU);
      });

      this.btnNextLevel.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.nextLevel();
      });

      this.btnCompleteLevels.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.LEVEL_SELECT);
      });

      this.btnRetry.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.restartLevel();
      });

      this.btnGameOverLevels.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.LEVEL_SELECT);
      });

      this.btnGameOverMenu.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.MAIN_MENU);
      });

      if (this.btnTouchPrev) {
        this.btnTouchPrev.addEventListener("click", () => this.game.cycleSelection(-1));
        this.btnTouchNext.addEventListener("click", () => this.game.cycleSelection(1));
        this.btnTouchCCW.addEventListener("click", () => this.game.rotateSelected(-45));
        this.btnTouchCW.addEventListener("click", () => this.game.rotateSelected(45));
        this.btnTouchAction.addEventListener("click", () => this.game.activateTimingMechanism());
      }
    }

    toggleMuteUI() {
      const muted = this.game.audio.toggleMute();
      this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
      if (!muted) this.game.audio.playClick();
    }

    renderLevelSelect() {
      this.levelGrid.innerHTML = "";
      const levels = this.game.levels.getAllLevels();

      levels.forEach((level, index) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        const doneMark = this.game.levels.isCompleted(level.levelNumber) ? " ✓" : "";
        card.innerHTML = `
          <span class="level-card-num">Level ${level.levelNumber} · ${level.difficulty}${doneMark}</span>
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
      this.hudLevelLabel.textContent = `Level ${level.levelNumber} / ${total}`;
      this.hudLevelName.textContent = level.name;
      if (this.hudDifficulty) {
        this.hudDifficulty.textContent = level.difficulty;
      }
      this.updateAccuracy(0);
    }

    updateTargets(awakenedCount, totalCount) {
      if (!this.hudTargets) return;
      this.hudTargets.textContent = `Targets: ${awakenedCount} / ${totalCount}`;
    }

    updateCurrentStatus(zones) {
      if (!this.hudCurrent) return;
      const hasZones = zones && zones.length > 0;
      this.hudCurrent.classList.toggle("hidden", !hasZones);
      if (!hasZones) return;

      const z = zones[0];
      const deg = ((Math.round(z.activeDeg) % 360) + 360) % 360;
      const arrow =
        deg === 270 ? "↑" : deg === 90 ? "↓" : deg === 180 ? "←" : "→";
      this.hudCurrent.textContent = `Current: ${arrow} (${z.timeUntilSwitch.toFixed(1)}s)`;
    }

    updateTideWarning(barriers) {
      if (!this.hudTide) return;
      const hasBarriers = barriers && barriers.length > 0;
      this.hudTide.classList.toggle("hidden", !hasBarriers);
      if (!hasBarriers) return;

      const anySolid = barriers.some((b) => b.isSolid);
      this.hudTide.textContent = anySolid ? "Tide: Barrier Active" : "Tide: Path Clear";
      this.hudTide.classList.toggle("hud-badge-warn", anySolid);
    }

    showToast(message, type = "success", durationMs = 2200) {
      if (!this.hudToast) return;
      if (this._toastTimer) clearTimeout(this._toastTimer);

      this.hudToast.textContent = message;
      this.hudToast.classList.remove("hidden", "toast-warning", "toast-error");
      if (type === "warning") this.hudToast.classList.add("toast-warning");
      if (type === "error") this.hudToast.classList.add("toast-error");

      this._toastTimer = setTimeout(() => {
        this.hudToast.classList.add("hidden");
      }, durationMs);
    }

    updateAccuracy(percent) {
      if (!this.hudAccuracy) return;
      const clamped = Math.max(0, Math.min(100, Math.round(percent)));
      this.hudAccuracy.textContent = `Alignment: ${clamped}%`;
    }

    updateStability(hasPayloads, minIntegrity = 1) {
      if (!this.hudStability) return;
      this.hudStability.classList.toggle("hidden", !hasPayloads);
      if (!hasPayloads) return;

      const pct = Math.max(0, Math.min(100, Math.round(minIntegrity * 100)));
      this.hudStabilityFill.style.width = `${pct}%`;
      this.hudStabilityVal.textContent = `${pct}%`;
      this.hudStability.classList.toggle("critical", minIntegrity < 0.35);
    }

    updateHint(message, tone = "neutral") {
      if (!this.hudHint || !this.hudHintText) return;
      this.hudHintText.textContent = message;
      this.hudHint.classList.toggle("hint-warning", tone === "warning");
      this.hudHint.classList.toggle("hint-success", tone === "success");
    }

    setGameOverReason(reason) {
      if (this.gameOverReason && reason) {
        this.gameOverReason.textContent = reason;
      }
    }

    syncState(state) {
      const S = CC.GameState;
      this.screenMenu.classList.toggle("hidden", state !== S.MAIN_MENU);
      this.screenLevels.classList.toggle("hidden", state !== S.LEVEL_SELECT);
      this.screenPause.classList.toggle("hidden", state !== S.PAUSED);
      this.screenComplete.classList.toggle("hidden", state !== S.LEVEL_COMPLETED);
      this.screenGameOver.classList.toggle("hidden", state !== S.GAME_OVER);

      const showHud =
        state === S.PLAYING ||
        state === S.PAUSED ||
        state === S.LEVEL_COMPLETED ||
        state === S.GAME_OVER;
      this.hud.classList.toggle("hidden", !showHud);
      if (this.hudHint) {
        this.hudHint.classList.toggle("hidden", state !== S.PLAYING);
      }
      if (this.touchControls) {
        this.touchControls.classList.toggle("hidden", state !== S.PLAYING);
      }

      if (state === S.LEVEL_SELECT) {
        this.renderLevelSelect();
      }

      if (state === S.LEVEL_COMPLETED) {
        const hasNext = this.game.levels.hasNextLevel();
        this.btnNextLevel.classList.toggle("hidden", !hasNext);
        this.completeTitle.textContent = hasNext
          ? "Level Complete"
          : "Ending Unlocked: Reef Heart Restored!";
      }
    }
  }

  CC.UIManager = UIManager;
})(window);
