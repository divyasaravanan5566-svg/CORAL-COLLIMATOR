(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Manages DOM overlays, HUD elements, and user button bindings.
   */
  class UIManager {
    constructor(game) {
      this.game = game;
      this._hudCache = {};

      this.hud = document.getElementById("hud");
      this.hudLevelLabel = document.getElementById("hud-level-label");
      this.hudLevelName = document.getElementById("hud-level-name");
      this.hudDifficulty = document.getElementById("hud-difficulty");
      this.hudAccuracy = document.getElementById("hud-accuracy");
      this.hudTargets = document.getElementById("hud-targets");
      this.hudTimer = document.getElementById("hud-timer");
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
      this.screenHowTo = document.getElementById("screen-howto");
      this.screenSettings = document.getElementById("screen-settings");
      this.screenCredits = document.getElementById("screen-credits");
      this.screenPause = document.getElementById("screen-pause");
      this.screenComplete = document.getElementById("screen-complete");
      this.screenGameOver = document.getElementById("screen-gameover");
      this.levelGrid = document.getElementById("level-grid");
      this.completeTitle = document.getElementById("complete-title");
      this.completeLevelName = document.getElementById("complete-level-name");
      this.completeSummary = document.getElementById("complete-summary");
      this.gameOverReason = document.getElementById("gameover-reason");

      this.btnPlay = document.getElementById("btn-play");
      this.btnLevels = document.getElementById("btn-levels");
      this.btnHowTo = document.getElementById("btn-howto");
      this.btnSettings = document.getElementById("btn-settings");
      this.btnCredits = document.getElementById("btn-credits");
      this.btnHowToBack = document.getElementById("btn-howto-back");
      this.btnSettingsMute = document.getElementById("btn-settings-mute");
      this.inputVolume = document.getElementById("input-volume");
      this.btnSettingsFine = document.getElementById("btn-settings-fine");
      this.btnSettingsReset = document.getElementById("btn-settings-reset");
      this.btnSettingsBack = document.getElementById("btn-settings-back");
      this.btnCreditsBack = document.getElementById("btn-credits-back");
      this.btnLevelsBack = document.getElementById("btn-levels-back");
      this.btnMute = document.getElementById("btn-mute");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnPause = document.getElementById("btn-pause");
      this.btnResume = document.getElementById("btn-resume");
      this.btnPauseRestart = document.getElementById("btn-pause-restart");
      this.btnPauseLevels = document.getElementById("btn-pause-levels");
      this.btnPauseMenu = document.getElementById("btn-pause-menu");
      this.btnNextLevel = document.getElementById("btn-next-level");
      this.btnReplay = document.getElementById("btn-replay");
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
        this.game.startLevel(this.game.levels.getPlayableStartIndex());
      });

      this.btnLevels.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.LEVEL_SELECT);
      });

      this.btnHowTo.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.HOW_TO_PLAY);
      });

      this.btnSettings.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.SETTINGS);
      });

      this.btnCredits.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.CREDITS);
      });

      this.btnHowToBack.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.MAIN_MENU);
      });

      this.btnSettingsMute.addEventListener("click", () => {
        this.toggleMuteUI();
      });

      if (this.inputVolume) {
        this.inputVolume.addEventListener("input", (e) => {
          this.game.audio.unlock();
          this.game.audio.setVolume(Number(e.target.value) / 100);
        });
      }

      this.btnSettingsFine.addEventListener("click", () => {
        const fine = this.game.player.toggleFineAlignment();
        this.btnSettingsFine.textContent = fine ? "Fine: On" : "Fine: Off";
        this.game.audio.playClick();
      });

      this.btnSettingsReset.addEventListener("click", () => {
        this.game.levels.resetProgress();
        this.renderLevelSelect();
        this.game.audio.playClick();
        this.btnSettingsReset.textContent = "Progress Reset!";
        setTimeout(() => {
          this.btnSettingsReset.textContent = "Reset Progress";
        }, 1500);
      });

      this.btnSettingsBack.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.MAIN_MENU);
      });

      this.btnCreditsBack.addEventListener("click", () => {
        this.game.audio.playClick();
        this.game.setState(CC.GameState.MAIN_MENU);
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

      if (this.btnPauseRestart) {
        this.btnPauseRestart.addEventListener("click", () => {
          this.game.audio.playClick();
          this.game.restartLevel();
        });
      }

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

      if (this.btnReplay) {
        this.btnReplay.addEventListener("click", () => {
          this.game.audio.playClick();
          this.game.restartLevel();
        });
      }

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
      const label = muted ? "Sound: Off" : "Sound: On";
      this.btnMute.textContent = label;
      if (this.btnSettingsMute) this.btnSettingsMute.textContent = label;
      if (!muted) this.game.audio.playClick();
    }

    renderLevelSelect() {
      this.levelGrid.innerHTML = "";
      const levels = this.game.levels.getAllLevels();
      const currentIdx = this.game.levels.currentIndex;

      levels.forEach((level, index) => {
        const unlocked = this.game.levels.isUnlocked(level.levelNumber);
        const completed = this.game.levels.isCompleted(level.levelNumber);
        const isCurrent = index === currentIdx && unlocked;

        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        if (!unlocked) card.classList.add("level-card-locked");
        if (isCurrent) card.classList.add("level-card-current");
        card.disabled = !unlocked;

        const statusText = !unlocked
          ? "🔒 Locked"
          : completed
            ? "✓ Completed"
            : isCurrent
              ? "● Current"
              : "Unlocked";

        card.innerHTML = `
          <span class="level-card-num">Level ${level.levelNumber} · ${level.difficulty}</span>
          <span class="level-card-name">${level.name}</span>
          <span class="level-card-status ${completed ? "done" : ""}">${statusText}</span>
        `;
        if (unlocked) {
          card.addEventListener("click", () => {
            this.game.audio.playClick();
            this.game.startLevel(index);
          });
        }
        this.levelGrid.appendChild(card);
      });
    }

    updateHUD(level, total) {
      if (!level) return;
      this._hudCache = {};
      this.hudLevelLabel.textContent = `Level ${level.levelNumber} / ${total}`;
      this.hudLevelName.textContent = level.name;
      if (this.hudDifficulty) {
        this.hudDifficulty.textContent = level.difficulty;
      }
      this.updateAccuracy(0);
      this.updateTimer(level.timeLimit || 180);
    }

    updateTimer(secondsLeft) {
      if (!this.hudTimer) return;
      const whole = Math.max(0, Math.ceil(secondsLeft));
      const isLow = whole <= 15;
      if (this._hudCache.timerWhole !== whole) {
        this._hudCache.timerWhole = whole;
        const mins = Math.floor(whole / 60);
        const secs = whole % 60;
        this.hudTimer.textContent = `Time: ${mins}:${secs < 10 ? "0" : ""}${secs}`;
      }
      if (this._hudCache.timerLow !== isLow) {
        this._hudCache.timerLow = isLow;
        this.hudTimer.classList.toggle("hud-badge-warn", isLow);
      }
    }

    updateTargets(awakenedCount, totalCount) {
      if (!this.hudTargets) return;
      const text = `Targets: ${awakenedCount} / ${totalCount}`;
      if (this._hudCache.targets === text) return;
      this._hudCache.targets = text;
      this.hudTargets.textContent = text;
    }

    updateCurrentStatus(zones) {
      if (!this.hudCurrent) return;
      const hasZones = Boolean(zones && zones.length > 0);
      if (this._hudCache.hasZones !== hasZones) {
        this._hudCache.hasZones = hasZones;
        this.hudCurrent.classList.toggle("hidden", !hasZones);
      }
      if (!hasZones) return;

      const z = zones[0];
      const deg = ((Math.round(z.activeDeg) % 360) + 360) % 360;
      const arrow =
        deg === 270 ? "↑" : deg === 90 ? "↓" : deg === 180 ? "←" : "→";
      const text = `Current: ${arrow} (${z.timeUntilSwitch.toFixed(1)}s)`;
      if (this._hudCache.current === text) return;
      this._hudCache.current = text;
      this.hudCurrent.textContent = text;
    }

    updateTideWarning(barriers) {
      if (!this.hudTide) return;
      const hasBarriers = Boolean(barriers && barriers.length > 0);
      if (this._hudCache.hasBarriers !== hasBarriers) {
        this._hudCache.hasBarriers = hasBarriers;
        this.hudTide.classList.toggle("hidden", !hasBarriers);
      }
      if (!hasBarriers) return;

      const anySolid = barriers.some((b) => b.isSolid);
      if (this._hudCache.tideSolid === anySolid) return;
      this._hudCache.tideSolid = anySolid;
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
      if (this._hudCache.accuracy === clamped) return;
      this._hudCache.accuracy = clamped;
      this.hudAccuracy.textContent = `Alignment: ${clamped}%`;
    }

    updateStability(hasPayloads, minIntegrity = 1) {
      if (!this.hudStability) return;
      const show = Boolean(hasPayloads);
      if (this._hudCache.hasPayloads !== show) {
        this._hudCache.hasPayloads = show;
        this.hudStability.classList.toggle("hidden", !show);
      }
      if (!show) return;

      const pct = Math.max(0, Math.min(100, Math.round(minIntegrity * 100)));
      const critical = minIntegrity < 0.35;
      if (this._hudCache.stabilityPct !== pct) {
        this._hudCache.stabilityPct = pct;
        this.hudStabilityFill.style.width = `${pct}%`;
        this.hudStabilityVal.textContent = `${pct}%`;
      }
      if (this._hudCache.stabilityCritical !== critical) {
        this._hudCache.stabilityCritical = critical;
        this.hudStability.classList.toggle("critical", critical);
      }
    }

    updateHint(message, tone = "neutral") {
      if (!this.hudHint || !this.hudHintText) return;
      if (this._hudCache.hintMsg === message && this._hudCache.hintTone === tone) return;
      this._hudCache.hintMsg = message;
      this._hudCache.hintTone = tone;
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
      this.screenHowTo.classList.toggle("hidden", state !== S.HOW_TO_PLAY);
      this.screenSettings.classList.toggle("hidden", state !== S.SETTINGS);
      this.screenCredits.classList.toggle("hidden", state !== S.CREDITS);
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
        const lvl = this.game.activeLevel;
        this.btnNextLevel.classList.toggle("hidden", !hasNext);
        this.completeTitle.textContent = hasNext
          ? "Level Complete"
          : "Ending Unlocked: Reef Heart Restored!";
        if (this.completeLevelName && lvl) {
          this.completeLevelName.textContent = `Level ${lvl.levelNumber}: ${lvl.name}`;
        }
        if (this.completeSummary) {
          const acc = Math.round(this.game.alignmentAccuracy || 0);
          const moves = this.game.player.moves;
          const timeSec = (this.game.levelElapsedTime || 0).toFixed(1);
          this.completeSummary.textContent = `Alignment: ${acc}% · Moves: ${moves} · Time: ${timeSec}s`;
        }
      }
    }
  }

  CC.UIManager = UIManager;
})(window);
