(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  const GameState = Object.freeze({
    MAIN_MENU: "MAIN_MENU",
    LEVEL_SELECT: "LEVEL_SELECT",
    HOW_TO_PLAY: "HOW_TO_PLAY",
    SETTINGS: "SETTINGS",
    CREDITS: "CREDITS",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETED: "LEVEL_COMPLETED",
    GAME_OVER: "GAME_OVER",
  });

  /**
   * Core HTML5 Canvas game engine:
   * - requestAnimationFrame loop with separated update(dt) and render()
   * - Responsive scaling & ResizeObserver
   * - Keyboard + mouse input handling
   * - Centralized 6-state manager & Phase 4 puzzle objects
   */
  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");

      this.logicalWidth = 1280;
      this.logicalHeight = 720;
      this.dpr = 1;

      this.state = GameState.MAIN_MENU;
      this.lastTime = 0;
      this.elapsedTime = 0;
      this.rafId = null;

      this.audio = new CC.AudioManager();
      this.particles = new CC.ParticleSystem(this.logicalWidth, this.logicalHeight);
      this.levels = new CC.LevelManager();
      this.player = new CC.Player();
      this.ui = new CC.UIManager(this);

      // Active level & puzzle objects
      this.activeLevel = null;
      this.emitterNode = null;
      this.beamSegments = [];
      this.beamImpacts = [];
      this.beamPhase = 0;
      this.alignmentAccuracy = 0;
      this.targetNodes = [];
      this.obstacleNodes = [];
      this.collimators = [];
      this.fragilePayloads = [];
      this.tiltingBeams = [];
      this.tideBarriers = [];
      this.currentZones = [];
      this.coralGates = [];
      this.adjustableNodes = [];
      this.completionWaves = [];
      this.currentStage = 1;
      this.completionWaves = [];
      this._dragState = { active: false, node: null, startX: 0, startY: 0, moved: false };
      this._canvasRect = null;
      this._backdropCanvas = null;
      this._needsRayTrace = true;
      this.gridMetrics = { originX: 0, originY: 0, cellSize: 64 };

      this._reefScenery = this._buildReefScenery();

      this._bindInputEvents();
      this._observeResize();
      this.resize();
      this._buildBackdropCache();

      this.setState(GameState.MAIN_MENU);
    }

    setState(nextState) {
      this.state = nextState;
      this.ui.syncState(nextState);
    }

    triggerLevelComplete() {
      this.levels.markCurrentCompleted();
      this.audio.playLevelComplete();
      this.ui.showToast("Reef Chamber Awakened!", "success", 2600);

      // Spawn celebratory bioluminescent completion waves from each awakened target
      const levelNum = this.activeLevel?.levelNumber;
      const isFinal = levelNum === 6;
      const isPrismLevel = levelNum === 3;
      this.completionWaves = this.targetNodes.map((t) => {
        const pos = this.cellToWorld(t.gx, t.gy);
        this.particles.emitBurst(
          pos.x,
          pos.y,
          isFinal ? "#ffd180" : isPrismLevel ? "#a594ff" : "#59f3e2",
          isFinal ? 36 : 28
        );
        return {
          x: pos.x,
          y: pos.y,
          radius: 14,
          alpha: 0.95,
          variant: isFinal ? "final" : isPrismLevel ? "prism" : "ring",
          angle: 0,
        };
      });

      if (isFinal) {
        // Grand Atoll Heart shockwave from center of the reef
        this.completionWaves.push({
          x: this.logicalWidth / 2,
          y: this.logicalHeight / 2,
          radius: 24,
          alpha: 1,
          variant: "final",
          angle: 0,
        });
      }

      this.setState(GameState.LEVEL_COMPLETED);
    }

    triggerGameOver(reason = "The reef chamber lost resonance.") {
      this.audio.playFailure();
      this.ui.showToast(reason, "error", 2800);
      this.ui.setGameOverReason(reason);
      this.setState(GameState.GAME_OVER);
    }

    start() {
      if (this.rafId !== null) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
        this.lastTime = now;
        this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _observeResize() {
      const stage = this.canvas.parentElement;
      if (typeof ResizeObserver !== "undefined" && stage) {
        this._resizeObserver = new ResizeObserver(() => this.resize());
        this._resizeObserver.observe(stage);
      }
      global.addEventListener("resize", () => this.resize());
    }

    resize() {
      const stage = this.canvas.parentElement;
      const rect = stage.getBoundingClientRect();
      this._canvasRect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);

      this.canvas.width = Math.max(1, Math.floor(rect.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(rect.height * this.dpr));
    }

    startLevel(index) {
      if (!this.levels.setCurrentIndex(index)) return;
      const instance = this.levels.loadCurrentInstance();
      if (!instance) return;

      this.activeLevel = instance.config;
      this.levelElapsedTime = 0;
      this.timeRemaining = this.activeLevel.timeLimit || 180;
      this._warnedLowTime = false;
      this.player.reset();
      this.player.selectedIndex = this.activeLevel.playerStart?.selectedIndex || 0;
      this.particles.seedAmbient();

      this.emitterNode = instance.emitter;
      this.beamSegments = [];
      this.beamImpacts = [];
      this.beamPhase = 0;
      this.alignmentAccuracy = 0;
      this.targetNodes = instance.targets;
      this.obstacleNodes = instance.obstacles;
      this.collimators = instance.collimators;
      this.fragilePayloads = instance.fragilePayloads;
      this.tiltingBeams = instance.tiltingBeams;
      this.tideBarriers = instance.tideBarriers;
      this.currentZones = instance.currentZones || [];
      this.coralGates = instance.coralGates || [];
      this.currentStage = 1;
      this.completionWaves = [];

      this.adjustableNodes = [
        ...(this.emitterNode.adjustable ? [this.emitterNode] : []),
        ...this.collimators.filter((c) => !c.locked),
      ];

      this._syncKeyboardSelection();
      this._computeGridMetrics();
      this._buildBackdropCache();
      this._needsRayTrace = true;
      this._traceBeams();
      this.ui.updateHUD(this.activeLevel, this.levels.getTotalLevels());
      this.ui.updateTargets(0, this.targetNodes.length);
      this.ui.updateTimer(this.timeRemaining);
      this.ui.updateCurrentStatus(this.currentZones);
      this.ui.updateTideWarning(this.tideBarriers);
      this.ui.updateStability(this.fragilePayloads.length > 0, 1);
      this._warnedCritical = false;
      this._wasBeamConnected = false;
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

      // Precompute cached world coordinates for all grid entities
      const cachePos = (obj) => {
        if (!obj) return;
        const p = this.cellToWorld(obj.gx, obj.gy);
        obj._wx = p.x;
        obj._wy = p.y;
      };
      cachePos(this.emitterNode);
      this.targetNodes.forEach(cachePos);
      this.obstacleNodes.forEach(cachePos);
      this.collimators.forEach(cachePos);
      this.fragilePayloads.forEach(cachePos);
      this.tiltingBeams.forEach(cachePos);
      this.tideBarriers.forEach(cachePos);
      this.currentZones.forEach(cachePos);
      this.coralGates.forEach(cachePos);
    }

    cellToWorld(gx, gy) {
      const { originX, originY, cellSize } = this.gridMetrics;
      return {
        x: originX + (gx + 0.5) * cellSize,
        y: originY + (gy + 0.5) * cellSize,
      };
    }

    _toLogicalPoint(clientX, clientY) {
      const rect = this._canvasRect || this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * this.logicalWidth,
        y: ((clientY - rect.top) / rect.height) * this.logicalHeight,
      };
    }

    _syncKeyboardSelection() {
      if (this.adjustableNodes.length === 0) return;
      const len = this.adjustableNodes.length;
      const idx = ((this.player.selectedIndex % len) + len) % len;
      this.player.selectedIndex = idx;
      this.adjustableNodes.forEach((node, i) => {
        node.selected = i === idx;
      });
    }

    _rotateNode(node, stepDeg) {
      if (!node || !node.rotate(stepDeg)) return;
      this._needsRayTrace = true;
      const pos = this.cellToWorld(node.gx, node.gy);
      this.player.recordMove();
      this.audio.playRotate();
      this.particles.emitBurst(pos.x, pos.y, node.color, 14);
    }

    cycleSelection(delta) {
      if (this.state !== GameState.PLAYING || this.adjustableNodes.length === 0) return;
      this.player.selectedIndex += delta;
      this._syncKeyboardSelection();
      this.audio.playClick();
    }

    rotateSelected(stepDeg) {
      if (this.state !== GameState.PLAYING) return;
      this.audio.unlock();
      this._rotateNode(this.adjustableNodes[this.player.selectedIndex], stepDeg);
    }

    activateTimingMechanism() {
      if (this.state !== GameState.PLAYING) return;
      this.audio.unlock();
      const interactiveBeam = this.tiltingBeams.find((b) => b.interactive);
      if (interactiveBeam) {
        interactiveBeam.stabilize(15);
        const pos = this.cellToWorld(interactiveBeam.gx, interactiveBeam.gy);
        this.audio.playClick();
        this.particles.emitBurst(pos.x, pos.y, "#a594ff", 10);
      } else {
        this.rotateSelected(this.player.getAlignmentStep());
      }
    }

    _traceBeams() {
      if (!this.emitterNode || !this.activeLevel) return;
      const result = CC.RayTracer.trace({
        emitter: this.emitterNode,
        collimators: this.collimators,
        targets: this.targetNodes,
        obstacles: this.obstacleNodes,
        tideBarriers: this.tideBarriers,
        fragilePayloads: this.fragilePayloads,
        currentZones: this.currentZones,
        coralGates: this.coralGates,
        cellToWorld: (gx, gy) => this.cellToWorld(gx, gy),
        cellSize: this.gridMetrics.cellSize,
      });

      this.beamSegments = result.segments;
      this.beamImpacts = result.impacts || [];
      this.alignmentAccuracy = result.accuracy;
      this.ui.updateAccuracy(this.alignmentAccuracy);

      const anyMisaligned = this.collimators.some((c) => c.misaligned);
      const anyReceiving = this.targetNodes.some((t) => t.receivingBeam);
      const anyCritical = this.fragilePayloads.some((p) => p.critical);
      const rejectedTarget = this.targetNodes.find((t) => t.beamRejectedReason);

      if (anyCritical) {
        this.ui.updateHint("WARNING: Crystal stability critical! Click the tilting beam to center it!", "warning");
      } else if (rejectedTarget?.beamRejectedReason === "uncollimated") {
        this.ui.updateHint("Beam too wide — route it through a collimator to narrow the rays!", "warning");
      } else if (rejectedTarget?.beamRejectedReason === "direction") {
        this.ui.updateHint("Incorrect beam entry angle at target aperture!", "warning");
      } else if (this.activeLevel.stagedTargets) {
        const stageHints = {
          1: "Stage 1/3: Awaken the North Reef Aperture while keeping the crystal centered.",
          2: "Stage 2/3: Guide the South branch through the reversing current and rotating gate.",
          3: "Stage 3/3: Final Timing Sequence — pulse the Heart Beam through the coral gate and tide barrier!",
        };
        this.ui.updateHint(
          anyReceiving ? "Stage aperture charging! Hold steady..." : stageHints[this.currentStage] || this.activeLevel.subtitle,
          anyReceiving ? "success" : "neutral"
        );
      } else if (anyReceiving) {
        this.ui.updateHint("Beam connected! Hold steady to awaken the coral aperture.", "success");
      } else if (anyMisaligned) {
        this.ui.updateHint("Collimator misaligned — rotate the crystal to narrow and align the beam.", "warning");
      } else {
        this.ui.updateHint(this.activeLevel.subtitle, "neutral");
      }
    }

    _bindInputEvents() {
      this.canvas.addEventListener("pointermove", (e) => {
        const pt = this._toLogicalPoint(e.clientX, e.clientY);
        this.player.setPointer(pt.x, pt.y, true);

        if (this.state !== GameState.PLAYING) return;

        // Smooth, immediate drag-to-aim for adjustable nodes
        if (this._dragState.active && this._dragState.node) {
          const dxStart = pt.x - this._dragState.startX;
          const dyStart = pt.y - this._dragState.startY;
          if (this._dragState.moved || dxStart * dxStart + dyStart * dyStart > 36) {
            this._dragState.moved = true;
            const node = this._dragState.node;
            const nx = node._wx !== undefined ? node._wx : this.cellToWorld(node.gx, node.gy).x;
            const ny = node._wy !== undefined ? node._wy : this.cellToWorld(node.gx, node.gy).y;
            const rawDeg = (Math.atan2(pt.y - ny, pt.x - nx) * 180) / Math.PI;
            const snapped = (Math.round(rawDeg / 15) * 15 + 360) % 360;
            if (node.angleDeg !== snapped) {
              node.angleDeg = snapped;
              node.visualAngleDeg = snapped;
              this._needsRayTrace = true;
            }
          }
          return;
        }

        for (let i = 0; i < this.adjustableNodes.length; i++) {
          const node = this.adjustableNodes[i];
          const dx = pt.x - node._wx;
          const dy = pt.y - node._wy;
          node.hovered = dx * dx + dy * dy <= 784;
        }
        for (let i = 0; i < this.tiltingBeams.length; i++) {
          const beam = this.tiltingBeams[i];
          if (!beam.interactive) continue;
          const dx = pt.x - beam._wx;
          const dy = pt.y - beam._wy;
          beam.hovered = dx * dx + dy * dy <= 1296;
        }
      });

      this.canvas.addEventListener("pointerleave", () => {
        if (!this._dragState.active) {
          this.player.setPointer(0, 0, false);
        }
        for (const node of this.adjustableNodes) {
          node.hovered = false;
        }
      });

      this.canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        this.audio.unlock();
        if (this.state !== GameState.PLAYING) return;

        const pt = this._toLogicalPoint(e.clientX, e.clientY);

        // Check interactive tilting beam switches first
        for (let i = 0; i < this.tiltingBeams.length; i++) {
          const beam = this.tiltingBeams[i];
          if (!beam.interactive) continue;
          const dx = pt.x - beam._wx;
          const dy = pt.y - beam._wy;
          if (dx * dx + dy * dy <= 1296) {
            beam.stabilize(15);
            this.audio.playClick();
            this.particles.emitBurst(beam._wx, beam._wy, "#a594ff", 10);
            return;
          }
        }

        // Check adjustable collimator / emitter nodes (click or start drag)
        for (let idx = 0; idx < this.adjustableNodes.length; idx++) {
          const node = this.adjustableNodes[idx];
          const dx = pt.x - node._wx;
          const dy = pt.y - node._wy;
          if (dx * dx + dy * dy <= 784) {
            this.player.selectedIndex = idx;
            this._syncKeyboardSelection();
            this._dragState = {
              active: true,
              node,
              startX: pt.x,
              startY: pt.y,
              moved: false,
              button: e.button,
              shiftKey: e.shiftKey,
            };
            if (this.canvas.setPointerCapture && e.pointerId !== undefined) {
              try {
                this.canvas.setPointerCapture(e.pointerId);
              } catch (_) {}
            }
            break;
          }
        }
      });

      const endDrag = (e) => {
        if (!this._dragState.active) return;
        const { node, moved, button, shiftKey } = this._dragState;
        this._dragState = { active: false, node: null, startX: 0, startY: 0, moved: false };
        if (this.canvas.releasePointerCapture && e?.pointerId !== undefined) {
          try {
            this.canvas.releasePointerCapture(e.pointerId);
          } catch (_) {}
        }

        if (!moved && node && this.state === GameState.PLAYING) {
          const step = shiftKey ? 15 : this.player.getAlignmentStep();
          const stepDeg = button === 2 ? -step : step;
          this._rotateNode(node, stepDeg);
        } else if (moved && node) {
          this.player.recordMove();
          this.audio.playRotate();
        }
      };

      global.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);

      global.addEventListener("keydown", (e) => {
        const key = e.key.toLowerCase();

        // Prevent browser scrolling on game control keys
        if (
          e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight" ||
          e.key === " "
        ) {
          e.preventDefault();
        }

        if (key === "m") {
          this.ui.toggleMuteUI();
          return;
        }

        if (e.key === "Escape" || key === "p") {
          if (this.state === GameState.PLAYING) {
            this.setState(GameState.PAUSED);
          } else if (this.state === GameState.PAUSED) {
            this.setState(GameState.PLAYING);
          }
          return;
        }

        if (
          key === "r" &&
          (this.state === GameState.PLAYING ||
            this.state === GameState.PAUSED ||
            this.state === GameState.GAME_OVER ||
            this.state === GameState.LEVEL_COMPLETED)
        ) {
          this.restartLevel();
          return;
        }

        if (this.state !== GameState.PLAYING) return;

        if (key === "f") {
          this.player.toggleFineAlignment();
          return;
        }

        const step = e.shiftKey ? 15 : this.player.getAlignmentStep();

        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          this.cycleSelection(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          this.cycleSelection(-1);
        } else if (key === "w") {
          this.rotateSelected(-15);
        } else if (key === "s") {
          this.rotateSelected(15);
        } else if (key === "a") {
          this.rotateSelected(-step);
        } else if (key === "d" || key === "e" || e.key === "Enter") {
          this.rotateSelected(step);
        } else if (key === "q") {
          this.rotateSelected(-step);
        } else if (e.key === " ") {
          this.activateTimingMechanism();
        }
      });
    }

    update(dt) {
      if (this.state === GameState.PAUSED) return;

      this.elapsedTime += dt;
      this.particles.update(dt);
      this.player.update(dt);

      // Update celebratory completion wave rings & particles
      for (let i = this.completionWaves.length - 1; i >= 0; i--) {
        const w = this.completionWaves[i];
        w.radius += 190 * dt;
        w.alpha -= 0.85 * dt;
        w.angle = (w.angle || 0) + 2.2 * dt;
        if (w.alpha <= 0) this.completionWaves.splice(i, 1);
      }

      if (this.state === GameState.LEVEL_COMPLETED && Math.random() < dt * 10) {
        this.particles.emitBurst(
          160 + Math.random() * (this.logicalWidth - 320),
          120 + Math.random() * (this.logicalHeight - 240),
          Math.random() > 0.5 ? "#59f3e2" : "#ffd180",
          4
        );
      }

      if (this.state === GameState.PLAYING && this.activeLevel) {
        this.levelElapsedTime = (this.levelElapsedTime || 0) + dt;
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        this.ui.updateTimer(this.timeRemaining);
        if (this.timeRemaining <= 15 && !this._warnedLowTime) {
          this._warnedLowTime = true;
          this.ui.showToast("15 seconds remaining!", "warning", 2000);
        }
        this.beamPhase = (this.beamPhase + dt * 1.9) % 1;

        let rotatingOrDynamic =
          this._needsRayTrace ||
          this.tideBarriers.length > 0 ||
          this.coralGates.length > 0 ||
          this.currentZones.length > 0 ||
          Boolean(this.emitterNode && this.emitterNode.pulseMode);

        if (this.emitterNode) {
          const prevAngle = this.emitterNode.visualAngleDeg;
          this.emitterNode.update(dt);
          if (Math.abs(this.emitterNode.visualAngleDeg - prevAngle) > 0.01) {
            rotatingOrDynamic = true;
          }
        }
        for (let i = 0; i < this.collimators.length; i++) {
          const col = this.collimators[i];
          const prevAngle = col.visualAngleDeg;
          col.update(dt);
          if (Math.abs(col.visualAngleDeg - prevAngle) > 0.01) {
            rotatingOrDynamic = true;
          }
        }
        for (const obs of this.obstacleNodes) obs.update(dt);
        for (const barrier of this.tideBarriers) {
          barrier.update(dt);
          const bp = this.cellToWorld(barrier.gx, barrier.gy);
          barrier._wx = bp.x;
          barrier._wy = bp.y;
        }
        for (const beam of this.tiltingBeams) beam.update(dt);
        for (const zone of this.currentZones) zone.update(dt);
        for (const gate of this.coralGates) gate.update(dt);

        // Link tilting beam angle to payloads sitting on it
        const interactiveBeam = this.tiltingBeams.find((b) => b.interactive);
        if (interactiveBeam) {
          for (const payload of this.fragilePayloads) {
            if (payload.onTiltingBeam) {
              payload.tiltDeg = interactiveBeam.currentAngleDeg - interactiveBeam.baseAngleDeg;
            }
          }
        }

        if (rotatingOrDynamic) {
          this._traceBeams();
          this._needsRayTrace = false;
        }

        // Enforce sequential stage unlocking when stagedTargets is enabled
        if (this.activeLevel.stagedTargets) {
          for (const target of this.targetNodes) {
            target.stageLocked = target.stage > this.currentStage;
          }
        }

        const anyConnected = this.targetNodes.some((t) => t.receivingBeam && !t.stageLocked);
        if (anyConnected && !this._wasBeamConnected) {
          this.audio.playBeamActivate();
        }
        this._wasBeamConnected = anyConnected;

        // Subtle glowing particle trails along active collimated beams
        for (const seg of this.beamSegments) {
          if (seg.collimated && Math.random() < dt * 4) {
            const t = Math.random();
            this.particles.emitBurst(
              seg.x1 + (seg.x2 - seg.x1) * t,
              seg.y1 + (seg.y2 - seg.y1) * t,
              "#7ffcf0",
              1
            );
          }
        }

        for (const target of this.targetNodes) {
          const prevAwakened = target.awakened;
          target.update(dt);
          if (!prevAwakened && target.awakened) {
            const pos = this.cellToWorld(target.gx, target.gy);
            this.particles.emitBurst(pos.x, pos.y, "#7ffcf0", 20);
            this.audio.playTargetActivate();
          }
          if (this.activeLevel.stagedTargets && target.awakened && !target.permanentAwakened) {
            target.permanentAwakened = true;
            const pos = this.cellToWorld(target.gx, target.gy);
            this.particles.emitBurst(pos.x, pos.y, "#7ffcf0", 20);
            if (target.stage === this.currentStage && this.currentStage < 3) {
              this.currentStage += 1;
              this.audio.playLevelComplete();
            }
          }
          if (target.receivingBeam && !target.stageLocked && Math.random() < dt * 8) {
            const pos = this.cellToWorld(target.gx, target.gy);
            this.particles.emitBurst(pos.x, pos.y, "#59f3e2", 2);
          }
        }
        for (const payload of this.fragilePayloads) {
          payload.update(dt);
          if (payload.shattered) {
            const pos = this.cellToWorld(payload.gx, payload.gy);
            this.particles.emitBurst(pos.x, pos.y, "#ff7a6b", 24);
          }
        }

        if (this.fragilePayloads.length > 0) {
          const minIntegrity = Math.min(...this.fragilePayloads.map((p) => p.integrity));
          this.ui.updateStability(true, minIntegrity);
          if (minIntegrity < 0.35 && !this._warnedCritical) {
            this._warnedCritical = true;
            this.audio.playCrystalWarning();
            this.ui.showToast("Warning: Crystal Stability Critical!", "warning", 2000);
          } else if (minIntegrity >= 0.5) {
            this._warnedCritical = false;
          }
        }

        const awakenedCount = this.targetNodes.filter((t) => t.awakened).length;
        this.ui.updateTargets(awakenedCount, this.targetNodes.length);
        this.ui.updateCurrentStatus(this.currentZones);
        this.ui.updateTideWarning(this.tideBarriers);

        const validation = CC.validateLevelState({
          levelConfig: this.activeLevel,
          targets: this.targetNodes,
          fragilePayloads: this.fragilePayloads,
          accuracy: this.alignmentAccuracy,
          moves: this.player.moves,
          timeRemaining: this.timeRemaining,
        });

        if (validation.status === "lost") {
          this.triggerGameOver(validation.reason);
          return;
        }
        if (validation.status === "won") {
          this.triggerLevelComplete();
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const scaleX = this.canvas.width / this.logicalWidth;
      const scaleY = this.canvas.height / this.logicalHeight;

      ctx.save();
      ctx.scale(scaleX, scaleY);

      if (this._backdropCanvas) {
        ctx.drawImage(this._backdropCanvas, 0, 0);
      } else {
        this._renderOceanBackdrop(ctx);
        this._renderDepthRidges(ctx);
      }
      this._renderLightRays(ctx);
      this._renderReefFlora(ctx);
      this.particles.render(ctx);

      const showBoard =
        this.activeLevel &&
        this.state !== GameState.MAIN_MENU &&
        this.state !== GameState.LEVEL_SELECT &&
        this.state !== GameState.HOW_TO_PLAY &&
        this.state !== GameState.SETTINGS &&
        this.state !== GameState.CREDITS;

      if (showBoard) {
        this._renderLevelScene(ctx);
        this.player.render(ctx);
      }

      ctx.restore();
    }

    _buildBackdropCache() {
      const c = document.createElement("canvas");
      c.width = this.logicalWidth;
      c.height = this.logicalHeight;
      const bctx = c.getContext("2d");
      this._renderOceanBackdrop(bctx);
      this._renderDepthRidges(bctx);
      this._backdropCanvas = c;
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
      const bgCfg = this.activeLevel?.background || {
        topColor: "#051b33",
        midColor: "#031225",
        bottomColor: "#010812",
        glowColor: "rgba(20, 130, 155, 0.14)",
      };

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, bgCfg.topColor);
      bg.addColorStop(0.45, bgCfg.midColor);
      bg.addColorStop(1, bgCfg.bottomColor);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.48, w * 0.65);
      glow.addColorStop(0, bgCfg.glowColor);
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

      ctx.fillStyle = "rgba(4, 24, 44, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 115);
      ctx.bezierCurveTo(210, h - 170, 390, h - 75, 620, h - 125);
      ctx.bezierCurveTo(840, h - 175, 1060, h - 85, w, h - 135);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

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

          ctx.fillStyle = "#b8fff8";
          ctx.beginPath();
          ctx.arc(baseX + sway, cluster.baseY - height, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (const coral of this._reefScenery.coralClusters) {
        this._drawCoralFormation(ctx, coral.x, coral.y, coral.scale, coral.color, t);
      }
    }

    _drawCoralFormation(ctx, x, y, scale, color, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.strokeStyle = color;
      ctx.fillStyle = "#b8fff8";
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.78 + 0.22 * Math.sin(t * 1.9 + x * 0.02);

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
      const cellToWorld = (gx, gy) => this.cellToWorld(gx, gy);

      ctx.save();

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

      ctx.fillStyle = "rgba(72, 232, 214, 0.14)";
      ctx.beginPath();
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const pos = this.cellToWorld(c, r);
          ctx.moveTo(pos.x + 2.2, pos.y);
          ctx.arc(pos.x, pos.y, 2.2, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      for (const zone of this.currentZones) {
        zone.render(ctx, cellToWorld, cellSize);
      }

      for (const gate of this.coralGates) {
        gate.render(ctx, cellToWorld, cellSize);
      }

      for (let i = 0; i < this.beamSegments.length; i++) {
        CC.ParallelParticleBeam.renderSegment(ctx, this.beamSegments[i], this.beamPhase);
      }

      // Render beam impact glow on obstacles, calcified barriers, and closed gates
      for (const imp of this.beamImpacts) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = imp.kind === "fragile" ? "rgba(255, 122, 107, 0.85)" : "rgba(127, 252, 240, 0.7)";
        ctx.beginPath();
        ctx.arc(imp.x, imp.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const obs of this.obstacleNodes) {
        obs.render(ctx, cellToWorld, cellSize);
      }

      for (const barrier of this.tideBarriers) {
        barrier.render(ctx, cellToWorld, cellSize);
      }

      for (const beam of this.tiltingBeams) {
        beam.render(ctx, cellToWorld);
      }

      for (const payload of this.fragilePayloads) {
        payload.render(ctx, cellToWorld);
      }

      if (this.emitterNode) {
        this.emitterNode.render(ctx, cellToWorld);
      }

      for (const target of this.targetNodes) {
        target.render(ctx, cellToWorld);
      }

      for (const col of this.collimators) {
        col.render(ctx, cellToWorld);
      }

      // Render celebratory completion shockwave rings / prism diamonds
      for (const w of this.completionWaves) {
        ctx.save();
        ctx.translate(w.x, w.y);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.strokeStyle =
          w.variant === "final" ? "#ffd180" : w.variant === "prism" ? "#b6a6ff" : "#7ffcf0";
        ctx.lineWidth = w.variant === "final" ? 3.5 : 3;
        if (w.variant === "final") {
          ctx.beginPath();
          ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#7ffcf0";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, w.radius * 0.72, 0, Math.PI * 2);
          ctx.stroke();
        } else if (w.variant === "prism") {
          ctx.rotate(w.angle || 0);
          ctx.beginPath();
          ctx.moveTo(0, -w.radius);
          ctx.lineTo(w.radius, 0);
          ctx.lineTo(0, w.radius);
          ctx.lineTo(-w.radius, 0);
          ctx.closePath();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    }
  }

  CC.GameState = GameState;
  CC.Game = Game;
})(window);
