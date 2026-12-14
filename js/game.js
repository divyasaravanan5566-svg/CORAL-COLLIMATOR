(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  const GameState = Object.freeze({
    MENU: "MENU",
    LEVEL_SELECT: "LEVEL_SELECT",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
  });

  /**
   * Centralized game state manager, responsive canvas controller, and main loop.
   */
  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");

      // Logical coordinate space (16:9)
      this.logicalWidth = 1280;
      this.logicalHeight = 720;
      this.dpr = 1;

      this.state = GameState.MENU;
      this.lastTime = 0;
      this.rafId = null;

      // Core subsystems
      this.audio = new CC.AudioManager();
      this.particles = new CC.ParticleSystem(this.logicalWidth, this.logicalHeight);
      this.levels = new CC.LevelManager();
      this.player = new CC.Player();
      this.ui = new CC.UIManager(this);

      // Active level entities
      this.activeLevel = null;
      this.collimators = [];
      this.gridMetrics = { originX: 0, originY: 0, cellSize: 64 };

      this._bindCanvasEvents();
      this.resize();
      global.addEventListener("resize", () => this.resize());

      this.setState(GameState.MENU);
    }

    setState(nextState) {
      this.state = nextState;
      this.ui.syncState(nextState);
    }

    start() {
      if (this.rafId !== null) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    resize() {
      const stage = this.canvas.parentElement;
      const rect = stage.getBoundingClientRect();
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);

      this.canvas.width = Math.max(1, Math.floor(rect.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * this.dpr));
    }

    startLevel(index) {
      if (!this.levels.setCurrentIndex(index)) return;
      this.activeLevel = this.levels.getCurrentLevel();
      this.player.reset();
      this.particles.clearBursts();

      this.collimators = this.activeLevel.collimators.map(
        (cfg) => new CC.Collimator(cfg)
      );

      this._computeGridMetrics();
      this.ui.updateHUD(this.activeLevel, this.levels.getTotalLevels());
      this.setState(GameState.PLAYING);
    }

    restartLevel() {
      this.startLevel(this.levels.currentIndex);
    }

    nextLevel() {
      if (this.levels.hasNextLevel()) {
        this.startLevel(this.levels.currentIndex + 1);
      } else {
        this.setState(GameState.LEVEL_SELECT);
      }
    }

    _computeGridMetrics() {
      if (!this.activeLevel) return;
      const paddingX = 140;
      const paddingY = 120;
      const availW = this.logicalWidth - paddingX * 2;
      const availH = this.logicalHeight - paddingY * 2;
      const cellSize = Math.floor(
        Math.min(availW / this.activeLevel.cols, availH / this.activeLevel.rows)
      );

      const gridW = cellSize * this.activeLevel.cols;
      const gridH = cellSize * this.activeLevel.rows;

      this.gridMetrics = {
        cellSize,
        originX: (this.logicalWidth - gridW) / 2,
        originY: (this.logicalHeight - gridH) / 2 + 16,
      };
    }

    cellToWorld(gx, gy) {
      const { originX, originY, cellSize } = this.gridMetrics;
      return {
        x: originX + (gx + 0.5) * cellSize,
        y: originY + (gy + 0.5) * cellSize,
      };
    }

    _toLogicalPoint(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
        y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
      };
    }

    _bindCanvasEvents() {
      this.canvas.addEventListener("pointermove", (e) => {
        const pt = this._toLogicalPoint(e.clientX, e.clientY);
        this.player.setPointer(pt.x, pt.y, true);

        if (this.state !== GameState.PLAYING) return;
        for (const col of this.collimators) {
          const pos = this.cellToWorld(col.gx, col.gy);
          const dist = Math.hypot(pt.x - pos.x, pt.y - pos.y);
          col.hovered = dist <= 26;
        }
      });

      this.canvas.addEventListener("pointerleave", () => {
        this.player.setPointer(0, 0, false);
        for (const col of this.collimators) {
          col.hovered = false;
        }
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        this.audio.unlock();
        if (this.state !== GameState.PLAYING) return;

        const pt = this._toLogicalPoint(e.clientX, e.clientY);
        for (const col of this.collimators) {
          const pos = this.cellToWorld(col.gx, col.gy);
          if (Math.hypot(pt.x - pos.x, pt.y - pos.y) <= 26) {
            if (col.rotate(45)) {
              this.player.recordMove();
              this.audio.playRotate();
              this.particles.emitBurst(pos.x, pos.y, col.color, 10);
            }
            break;
          }
        }
      });

      global.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.state === GameState.PLAYING) {
            this.setState(GameState.PAUSED);
          } else if (this.state === GameState.PAUSED) {
            this.setState(GameState.PLAYING);
          }
        }
      });
    }

    update(dt) {
      if (this.state === GameState.PAUSED) return;
      this.particles.update(dt);
    }

    render() {
      const ctx = this.ctx;
      const scaleX = this.canvas.width / this.logicalWidth;
      const scaleY = this.canvas.height / this.logicalHeight;

      ctx.save();
      ctx.scale(scaleX, scaleY);

      this._renderBackground(ctx);
      this.particles.render(ctx);

      if (this.activeLevel && this.state !== GameState.MENU && this.state !== GameState.LEVEL_SELECT) {
        this._renderLevelPreview(ctx);
        this.player.render(ctx);
      }

      ctx.restore();
    }

    _renderBackground(ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.logicalHeight);
      grad.addColorStop(0, "#082940");
      grad.addColorStop(1, "#03111c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    _renderLevelPreview(ctx) {
      const level = this.activeLevel;
      const { originX, originY, cellSize } = this.gridMetrics;

      // Subtle reef grid
      ctx.save();
      ctx.strokeStyle = "rgba(56, 232, 212, 0.12)";
      ctx.lineWidth = 1;
      for (let c = 0; c <= level.cols; c++) {
        const x = originX + c * cellSize;
        ctx.beginPath();
        ctx.moveTo(x, originY);
        ctx.lineTo(x, originY + level.rows * cellSize);
        ctx.stroke();
      }
      for (let r = 0; r <= level.rows; r++) {
        const y = originY + r * cellSize;
        ctx.beginPath();
        ctx.moveTo(originX, y);
        ctx.lineTo(originX + level.cols * cellSize, y);
        ctx.stroke();
      }

      // Obstacles
      ctx.fillStyle = "rgba(18, 52, 74, 0.9)";
      ctx.strokeStyle = "rgba(147, 188, 199, 0.25)";
      for (const obs of level.obstacles) {
        const pos = this.cellToWorld(obs.gx, obs.gy);
        const half = cellSize * 0.36;
        ctx.beginPath();
        ctx.roundRect(pos.x - half, pos.y - half, half * 2, half * 2, 8);
        ctx.fill();
        ctx.stroke();
      }

      // Emitter
      const em = this.cellToWorld(level.emitter.gx, level.emitter.gy);
      ctx.beginPath();
      ctx.arc(em.x, em.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = level.emitter.color;
      ctx.fill();

      // Targets
      for (const target of level.targets) {
        const tg = this.cellToWorld(target.gx, target.gy);
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, 18, 0, Math.PI * 2);
        ctx.strokeStyle = target.color;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Collimators
      for (const col of this.collimators) {
        col.render(ctx, (gx, gy) => this.cellToWorld(gx, gy));
      }

      ctx.restore();
    }
  }

  CC.GameState = GameState;
  CC.Game = Game;
})(window);
