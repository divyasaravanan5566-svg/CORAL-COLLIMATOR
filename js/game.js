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
   * Phase 2 renders a rich bioluminescent underwater reef environment.
   */
  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");

      this.logicalWidth = 1280;
      this.logicalHeight = 720;
      this.dpr = 1;

      this.state = GameState.MENU;
      this.lastTime = 0;
      this.elapsedTime = 0;
      this.rafId = null;

      this.audio = new CC.AudioManager();
      this.particles = new CC.ParticleSystem(this.logicalWidth, this.logicalHeight);
      this.levels = new CC.LevelManager();
      this.player = new CC.Player();
      this.ui = new CC.UIManager(this);

      this.activeLevel = null;
      this.collimators = [];
      this.gridMetrics = { originX: 0, originY: 0, cellSize: 64 };

      this._reefScenery = this._buildReefScenery();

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
          col.hovered = Math.hypot(pt.x - pos.x, pt.y - pos.y) <= 28;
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
          if (Math.hypot(pt.x - pos.x, pt.y - pos.y) <= 28) {
            if (col.rotate(45)) {
              this.player.recordMove();
              this.audio.playRotate();
              this.particles.emitBurst(pos.x, pos.y, col.color, 16);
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
      this.elapsedTime += dt;
      this.particles.update(dt);
    }

    render() {
      const ctx = this.ctx;
      const scaleX = this.canvas.width / this.logicalWidth;
      const scaleY = this.canvas.height / this.logicalHeight;

      ctx.save();
      ctx.scale(scaleX, scaleY);

      this._renderOceanBackdrop(ctx);
      this._renderLightRays(ctx);
      this._renderDepthRidges(ctx);
      this._renderReefFlora(ctx);
      this.particles.render(ctx);

      if (this.activeLevel && this.state !== GameState.MENU && this.state !== GameState.LEVEL_SELECT) {
        this._renderLevelScene(ctx);
        this.player.render(ctx);
      }

      ctx.restore();
    }

    _buildReefScenery() {
      return {
        kelpClusters: [
          { x: 54, baseY: 720, height: 260, fronds: 3, hue: "#139c98", phase: 0.2 },
          { x: 132, baseY: 720, height: 190, fronds: 2, hue: "#1cc9b8", phase: 1.4 },
          { x: 1148, baseY: 720, height: 220, fronds: 3, hue: "#14a8a0", phase: 2.3 },
          { x: 1226, baseY: 720, height: 280, fronds: 3, hue: "#22d8c8", phase: 0.9 },
        ],
        coralClusters: [
          { x: 92, y: 705, scale: 1.0, color: "#28e8d6" },
          { x: 240, y: 712, scale: 0.72, color: "#14b8b8" },
          { x: 1035, y: 712, scale: 0.78, color: "#19c9be" },
          { x: 1185, y: 706, scale: 1.05, color: "#36f2df" },
        ],
      };
    }

    _renderOceanBackdrop(ctx) {
      const w = this.logicalWidth;
      const h = this.logicalHeight;

      // Deep navy ocean gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#051b33");
      bg.addColorStop(0.45, "#031225");
      bg.addColorStop(1, "#010812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric bioluminescent horizon glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.48, w * 0.65);
      glow.addColorStop(0, "rgba(20, 130, 155, 0.14)");
      glow.addColorStop(0.6, "rgba(8, 52, 84, 0.08)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    _renderLightRays(ctx) {
      const t = this.elapsedTime;
      const rays = [
        { x: 240, width: 170, sway: 22, speed: 0.32, alpha: 0.05 },
        { x: 560, width: 220, sway: 28, speed: 0.25, alpha: 0.065 },
        { x: 890, width: 160, sway: 18, speed: 0.36, alpha: 0.045 },
        { x: 1090, width: 130, sway: 16, speed: 0.28, alpha: 0.035 },
      ];

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const ray of rays) {
        const offset = Math.sin(t * ray.speed + ray.x) * ray.sway;
        const grad = ctx.createLinearGradient(ray.x, 0, ray.x + 120 + offset, 620);
        grad.addColorStop(0, `rgba(72, 235, 224, ${ray.alpha})`);
        grad.addColorStop(0.65, `rgba(28, 158, 185, ${ray.alpha * 0.45})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ray.x - ray.width * 0.35, 0);
        ctx.lineTo(ray.x + ray.width * 0.35, 0);
        ctx.lineTo(ray.x + ray.width * 0.9 + offset, 640);
        ctx.lineTo(ray.x - ray.width * 0.2 + offset, 640);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _renderDepthRidges(ctx) {
      const w = this.logicalWidth;
      const h = this.logicalHeight;

      // Far ridge silhouette
      ctx.fillStyle = "rgba(4, 24, 44, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 115);
      ctx.bezierCurveTo(210, h - 170, 390, h - 75, 620, h - 125);
      ctx.bezierCurveTo(840, h - 175, 1060, h - 85, w, h - 135);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Midground sea floor
      const floorGrad = ctx.createLinearGradient(0, h - 90, 0, h);
      floorGrad.addColorStop(0, "rgba(6, 33, 56, 0.85)");
      floorGrad.addColorStop(1, "#020b16");
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 56);
      ctx.bezierCurveTo(280, h - 25, 480, h - 75, 760, h - 45);
      ctx.bezierCurveTo(980, h - 22, 1130, h - 68, w, h - 42);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    _renderReefFlora(ctx) {
      const t = this.elapsedTime;

      // Swaying bioluminescent kelp fronds
      for (const cluster of this._reefScenery.kelpClusters) {
        for (let i = 0; i < cluster.fronds; i++) {
          const baseX = cluster.x + (i - 1) * 18;
          const height = cluster.height * (0.78 + i * 0.14);
          const sway = Math.sin(t * 1.15 + cluster.phase + i) * 22;

          ctx.save();
          const grad = ctx.createLinearGradient(baseX, cluster.baseY, baseX + sway, cluster.baseY - height);
          grad.addColorStop(0, "rgba(8, 56, 74, 0.75)");
          grad.addColorStop(0.6, cluster.hue);
          grad.addColorStop(1, "#7ffcf0");

          ctx.strokeStyle = grad;
          ctx.lineWidth = 5 - i * 0.7;
          ctx.lineCap = "round";
          ctx.shadowColor = cluster.hue;
          ctx.shadowBlur = 10;

          ctx.beginPath();
          ctx.moveTo(baseX, cluster.baseY);
          ctx.bezierCurveTo(
            baseX - 18,
            cluster.baseY - height * 0.35,
            baseX + 24 + sway * 0.5,
            cluster.baseY - height * 0.7,
            baseX + sway,
            cluster.baseY - height
          );
          ctx.stroke();

          // Glowing tip node
          ctx.fillStyle = "#b8fff8";
          ctx.beginPath();
          ctx.arc(baseX + sway, cluster.baseY - height, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Glowing cyan & turquoise coral formations
      for (const coral of this._reefScenery.coralClusters) {
        this._drawCoralFormation(ctx, coral.x, coral.y, coral.scale, coral.color, t);
      }
    }

    _drawCoralFormation(ctx, x, y, scale, color, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      const pulse = 0.75 + 0.25 * Math.sin(t * 1.9 + x * 0.02);
      ctx.strokeStyle = color;
      ctx.fillStyle = "#b8fff8";
      ctx.lineCap = "round";
      ctx.shadowColor = color;
      ctx.shadowBlur = 14 * pulse;

      const branches = [
        { cx1: -12, cy1: -28, cx2: -32, cy2: -54, ex: -38, ey: -74, w: 6 },
        { cx1: -4, cy1: -34, cx2: -10, cy2: -68, ex: -12, ey: -92, w: 7 },
        { cx1: 8, cy1: -32, cx2: 20, cy2: -62, ex: 28, ey: -84, w: 6 },
        { cx1: 16, cy1: -22, cx2: 38, cy2: -40, ex: 46, ey: -58, w: 5 },
      ];

      for (const b of branches) {
        ctx.lineWidth = b.w;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(b.cx1, b.cy1, b.cx2, b.cy2, b.ex, b.ey);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(b.ex, b.ey, b.w * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _renderLevelScene(ctx) {
      const level = this.activeLevel;
      const { originX, originY, cellSize } = this.gridMetrics;
      const t = this.elapsedTime;

      ctx.save();

      // Soft reef chamber glow behind active playfield
      const centerX = originX + (level.cols * cellSize) / 2;
      const centerY = originY + (level.rows * cellSize) / 2;
      const chamberGlow = ctx.createRadialGradient(
        centerX,
        centerY,
        40,
        centerX,
        centerY,
        Math.max(level.cols, level.rows) * cellSize * 0.65
      );
      chamberGlow.addColorStop(0, "rgba(18, 92, 122, 0.2)");
      chamberGlow.addColorStop(1, "rgba(4, 18, 34, 0)");
      ctx.fillStyle = chamberGlow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, Math.max(level.cols, level.rows) * cellSize * 0.68, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing reef-stone node dots instead of plain grid lines
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const pos = this.cellToWorld(c, r);
          ctx.fillStyle = "rgba(72, 232, 214, 0.14)";
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Organic sculpted sea-rock obstacles (no plain rectangles)
      for (const obs of level.obstacles) {
        this._drawSeaRock(ctx, obs.gx, obs.gy, cellSize);
      }

      // Glowing crystal light emitter
      this._drawEmitter(ctx, level.emitter, t);

      // Bioluminescent coral target polyps
      for (const target of level.targets) {
        this._drawCoralTarget(ctx, target, t);
      }

      // Crystal collimators
      for (const col of this.collimators) {
        col.render(ctx, (gx, gy) => this.cellToWorld(gx, gy), t);
      }

      ctx.restore();
    }

    _drawSeaRock(ctx, gx, gy, cellSize) {
      const pos = this.cellToWorld(gx, gy);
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

      // Subtle bioluminescent moss accent
      ctx.fillStyle = "rgba(56, 232, 212, 0.35)";
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.45, r * 0.16, 0, Math.PI * 2);
      ctx.arc(r * 0.12, -r * 0.55, r * 0.11, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawEmitter(ctx, emitter, t) {
      const pos = this.cellToWorld(emitter.gx, emitter.gy);
      const pulse = 0.85 + 0.15 * Math.sin(t * 3.2);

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

      // Rotating energy ring
      ctx.save();
      ctx.rotate(t * 0.9);
      ctx.strokeStyle = "rgba(120, 255, 244, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Glowing pearl core
      ctx.shadowColor = emitter.color;
      ctx.shadowBlur = 16 * pulse;
      ctx.fillStyle = "#d8fffb";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawCoralTarget(ctx, target, t) {
      const pos = this.cellToWorld(target.gx, target.gy);
      const pulse = 0.85 + 0.15 * Math.sin(t * 2.4 + target.gx);

      ctx.save();
      ctx.translate(pos.x, pos.y);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      aura.addColorStop(0, "rgba(255, 122, 107, 0.36)");
      aura.addColorStop(1, "rgba(255, 122, 107, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      // Organic multi-petal coral polyp
      ctx.strokeStyle = target.color;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = target.color;
      ctx.shadowBlur = 12 * pulse;

      const petals = 6;
      for (let i = 0; i < petals; i++) {
        const a = (Math.PI * 2 * i) / petals + Math.sin(t * 1.4 + i) * 0.06;
        const px = Math.cos(a) * 18;
        const py = Math.sin(a) * 18;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = "#ffb8ad";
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

  CC.GameState = GameState;
  CC.Game = Game;
})(window);
