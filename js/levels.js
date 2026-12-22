(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Reusable six-level configuration schema.
   * Each level defines metadata, background palette, starting state, puzzle objects,
   * tide barrier settings, and explicit win/lose conditions.
   */
  const LEVELS = [
    {
      levelNumber: 1,
      id: 1,
      name: "Reef Awakening",
      theme: "Bioluminescent Reef Shelves",
      difficulty: "Introductory",
      timeLimit: 120,
      subtitle: "Click the two-node collimator (or press Space) to align the parallel beam into the coral aperture.",
      cols: 9,
      rows: 5,
      background: {
        topColor: "#06213d",
        midColor: "#03152a",
        bottomColor: "#010914",
        glowColor: "rgba(30, 165, 190, 0.16)",
        rayAlpha: 0.055,
      },
      playerStart: { gx: 4, gy: 2, selectedIndex: 0 },
      collimators: [{ id: "c1", gx: 4, gy: 2, angleDeg: 45, type: "two-node" }],
      beamConfig: {
        emitter: { gx: 1, gy: 2, angleDeg: 0, color: "#38e8d4", adjustable: false, beamWidth: 10 },
        tiltingBeams: [],
        maxBounces: 8,
      },
      targets: [{ gx: 7, gy: 2, color: "#ff7a6b", apertureRadius: 19 }],
      crystalPayloads: {
        items: [],
        drainRate: 0.65,
        recoveryRate: 0.25,
      },
      obstacles: [],
      tideBarrierSettings: {
        barriers: [],
        defaultCycleSpeed: 0.8,
      },
      winConditions: {
        requireAllTargets: true,
        requireCollimated: true,
        minAccuracy: 70,
      },
      loseConditions: {
        shatterOnFragileHit: true,
        maxMoves: null,
      },
    },
    {
      levelNumber: 2,
      id: 2,
      name: "Tidal Pressure",
      theme: "High-pressure bioluminescent reef shelves",
      difficulty: "Easy",
      timeLimit: 150,
      subtitle: "Align the beam past the moving tide barrier and click the tilting beam to keep the crystal centered.",
      cols: 9,
      rows: 5,
      background: {
        topColor: "#051d38",
        midColor: "#031225",
        bottomColor: "#010812",
        glowColor: "rgba(22, 145, 175, 0.15)",
        rayAlpha: 0.05,
      },
      playerStart: { gx: 4, gy: 1, selectedIndex: 1 },
      collimators: [
        { id: "c1", gx: 4, gy: 1, angleDeg: 0, type: "mirror" },
        { id: "c2", gx: 4, gy: 3, angleDeg: 0, type: "mirror" },
        { id: "c3", gx: 6, gy: 3, angleDeg: 45, type: "two-node" },
      ],
      beamConfig: {
        emitter: { gx: 1, gy: 1, angleDeg: 0, color: "#38e8d4", adjustable: true, beamWidth: 10 },
        tiltingBeams: [
          {
            gx: 2,
            gy: 4,
            baseAngleDeg: 0,
            tiltAmplitudeDeg: 34,
            driftSpeed: 4.2,
            interactive: true,
          },
        ],
        maxBounces: 10,
      },
      targets: [{ gx: 7, gy: 3, color: "#ff7a6b", apertureRadius: 19 }],
      crystalPayloads: {
        items: [{ gx: 2, gy: 4, color: "#a594ff", integrity: 1, onTiltingBeam: true }],
        drainRate: 0.65,
        recoveryRate: 0.25,
      },
      obstacles: [{ gx: 2, gy: 2 }],
      tideBarrierSettings: {
        barriers: [
          { gx: 5, gy: 3, cycleSpeed: 0.75, phase: 0, moveAxis: "y", moveAmp: 0.95, moveSpeed: 0.8 },
        ],
        defaultCycleSpeed: 0.9,
      },
      winConditions: {
        requireAllTargets: true,
        requireCollimated: true,
        minAccuracy: 70,
      },
      loseConditions: {
        shatterOnFragileHit: true,
        maxMoves: null,
      },
    },
    {
      levelNumber: 3,
      id: 3,
      name: "Prism Labyrinth",
      theme: "Ancient Prism Reef",
      difficulty: "Medium",
      timeLimit: 180,
      subtitle: "Split the beam through the crystal prism and align rotating mirrors to awaken both apertures.",
      cols: 11,
      rows: 6,
      background: {
        topColor: "#06233f",
        midColor: "#031326",
        bottomColor: "#010812",
        glowColor: "rgba(28, 150, 180, 0.15)",
        rayAlpha: 0.05,
      },
      playerStart: { gx: 3, gy: 1, selectedIndex: 1 },
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 0, type: "splitter", locked: true },
        { id: "c2", gx: 3, gy: 1, angleDeg: 90, type: "mirror" },
        { id: "c3", gx: 3, gy: 5, angleDeg: 90, type: "mirror" },
        { id: "c4", gx: 6, gy: 1, angleDeg: 45, type: "two-node" },
        { id: "c5", gx: 6, gy: 5, angleDeg: 45, type: "mirror" },
        { id: "c6", gx: 6, gy: 4, angleDeg: 0, type: "two-node" },
        { id: "c7", gx: 6, gy: 3, angleDeg: 90, type: "mirror" },
      ],
      beamConfig: {
        emitter: { gx: 1, gy: 3, angleDeg: 0, color: "#38e8d4", adjustable: true, beamWidth: 10 },
        tiltingBeams: [],
        maxBounces: 12,
      },
      targets: [
        { gx: 9, gy: 1, color: "#ff7a6b", apertureRadius: 19 },
        { gx: 9, gy: 3, color: "#ff7a6b", apertureRadius: 19 },
      ],
      crystalPayloads: {
        items: [{ gx: 8, gy: 5, color: "#a594ff", integrity: 1 }],
        drainRate: 0.65,
        recoveryRate: 0.25,
      },
      obstacles: [
        { gx: 5, gy: 3 },
        { gx: 4, gy: 2 },
        { gx: 4, gy: 4 },
      ],
      tideBarrierSettings: {
        barriers: [
          { gx: 7, gy: 1, cycleSpeed: 0.75, phase: 0, moveAxis: "y", moveAmp: 0.65, moveSpeed: 0.75 },
        ],
        defaultCycleSpeed: 0.9,
      },
      winConditions: {
        requireAllTargets: true,
        requireCollimated: true,
        minAccuracy: 75,
      },
      loseConditions: {
        shatterOnFragileHit: true,
        maxMoves: null,
      },
    },
    {
      levelNumber: 4,
      id: 4,
      name: "Current Reversal",
      theme: "Reversing Ocean Currents",
      difficulty: "Challenging",
      timeLimit: 240,
      subtitle: "Align the beam through the reversing current zone and rotating coral gate.",
      cols: 10,
      rows: 6,
      background: {
        topColor: "#041a33",
        midColor: "#021022",
        bottomColor: "#010710",
        glowColor: "rgba(18, 130, 155, 0.14)",
        rayAlpha: 0.045,
      },
      playerStart: { gx: 3, gy: 3, selectedIndex: 1 },
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 45, type: "two-node" },
        { id: "c2", gx: 5, gy: 1, angleDeg: 90, type: "mirror" },
      ],
      beamConfig: {
        emitter: {
          gx: 1,
          gy: 3,
          angleDeg: 0,
          color: "#38e8d4",
          adjustable: true,
          beamWidth: 10,
          pulseMode: true,
          pulsePeriod: 2.6,
          pulseDuty: 0.72,
        },
        tiltingBeams: [],
        maxBounces: 10,
      },
      currentZones: [
        { gx: 5, gy: 3, forwardDeg: 270, reverseDeg: 90, switchPeriod: 5.5 },
      ],
      coralGates: [
        { gx: 7, gy: 1, angleDeg: 0, rotSpeedDeg: 32 },
      ],
      targets: [{ gx: 9, gy: 1, color: "#ff7a6b", apertureRadius: 19 }],
      crystalPayloads: {
        items: [],
        drainRate: 0.7,
        recoveryRate: 0.25,
      },
      obstacles: [
        { gx: 5, gy: 5 },
        { gx: 7, gy: 3 },
      ],
      tideBarrierSettings: {
        barriers: [],
        defaultCycleSpeed: 0.95,
      },
      winConditions: {
        requireAllTargets: true,
        requireCollimated: true,
        minAccuracy: 75,
      },
      loseConditions: {
        shatterOnFragileHit: true,
        maxMoves: null,
      },
    },
    {
      levelNumber: 5,
      id: 5,
      name: "Crystal Convergence",
      theme: "Deep Crystal Reef",
      difficulty: "Hard",
      timeLimit: 300,
      subtitle: "Divert the center beam around the fragile crystal and activate all three target apertures.",
      cols: 11,
      rows: 7,
      background: {
        topColor: "#03162b",
        midColor: "#020e1e",
        bottomColor: "#01060e",
        glowColor: "rgba(24, 125, 165, 0.14)",
        rayAlpha: 0.04,
      },
      playerStart: { gx: 4, gy: 3, selectedIndex: 1 },
      collimators: [
        { id: "c1", gx: 2, gy: 3, angleDeg: 0, type: "splitter", triSplitter: true, locked: true },
        { id: "c2", gx: 2, gy: 1, angleDeg: 90, type: "mirror" },
        { id: "c3", gx: 2, gy: 5, angleDeg: 0, type: "mirror" },
        { id: "c4", gx: 4, gy: 3, angleDeg: 0, type: "mirror" },
        { id: "c5", gx: 4, gy: 2, angleDeg: 90, type: "mirror" },
        { id: "c6", gx: 6, gy: 2, angleDeg: 0, type: "mirror" },
        { id: "c7", gx: 6, gy: 3, angleDeg: 0, type: "mirror" },
        { id: "c8", gx: 7, gy: 1, angleDeg: 45, type: "two-node" },
        { id: "c9", gx: 8, gy: 3, angleDeg: 45, type: "two-node" },
        { id: "c10", gx: 7, gy: 5, angleDeg: 45, type: "two-node" },
      ],
      beamConfig: {
        emitter: { gx: 0, gy: 3, angleDeg: 0, color: "#38e8d4", adjustable: true, beamWidth: 10 },
        tiltingBeams: [
          {
            gx: 5,
            gy: 3,
            baseAngleDeg: 0,
            tiltAmplitudeDeg: 32,
            driftSpeed: 3.8,
            interactive: true,
          },
        ],
        maxBounces: 14,
      },
      targets: [
        { gx: 10, gy: 1, color: "#ff7a6b", apertureRadius: 19 },
        { gx: 10, gy: 3, color: "#ff7a6b", apertureRadius: 19 },
        { gx: 10, gy: 5, color: "#ff7a6b", apertureRadius: 19 },
      ],
      crystalPayloads: {
        items: [{ gx: 5, gy: 3, color: "#a594ff", integrity: 1, onTiltingBeam: true }],
        drainRate: 0.75,
        recoveryRate: 0.25,
      },
      obstacles: [
        { gx: 5, gy: 1 },
        { gx: 5, gy: 5 },
      ],
      tideBarrierSettings: {
        barriers: [
          { gx: 8, gy: 1, cycleSpeed: 0.75, phase: 0, moveAxis: "y", moveAmp: 0.65, moveSpeed: 0.75 },
          { gx: 8, gy: 5, cycleSpeed: 0.8, phase: 1.2, moveAxis: "circle", moveAmp: 0.6, moveSpeed: 0.8 },
          { gx: 9, gy: 3, cycleSpeed: 0.8, phase: 0.5, moveAxis: "y", moveAmp: 0.65, moveSpeed: 0.85 },
        ],
        defaultCycleSpeed: 0.85,
      },
      winConditions: {
        requireAllTargets: true,
        requireCollimated: true,
        minAccuracy: 80,
      },
      loseConditions: {
        shatterOnFragileHit: true,
        maxMoves: null,
      },
    },
    {
      levelNumber: 6,
      id: 6,
      name: "The Final Collimation",
      theme: "The Ancient Heart of the Reef",
      difficulty: "Master",
      timeLimit: 360,
      subtitle: "Stage 1/3: Awaken the North Reef Aperture while stabilizing the central crystal.",
      stagedTargets: true,
      cols: 13,
      rows: 7,
      background: {
        topColor: "#041b36",
        midColor: "#021024",
        bottomColor: "#01060f",
        glowColor: "rgba(42, 185, 195, 0.18)",
        rayAlpha: 0.06,
      },
      playerStart: { gx: 3, gy: 1, selectedIndex: 1 },
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 0, type: "splitter", triSplitter: true, locked: true },
        { id: "c2", gx: 3, gy: 1, angleDeg: 90, type: "mirror" },
        { id: "c3", gx: 3, gy: 5, angleDeg: 0, type: "mirror" },
        { id: "c4", gx: 7, gy: 1, angleDeg: 45, type: "two-node" },
        { id: "c5", gx: 7, gy: 5, angleDeg: 45, type: "two-node" },
        { id: "c6", gx: 5, gy: 3, angleDeg: 45, type: "multi-node" },
      ],
      beamConfig: {
        emitter: {
          gx: 1,
          gy: 3,
          angleDeg: 0,
          color: "#38e8d4",
          adjustable: true,
          beamWidth: 10,
          pulseMode: true,
          pulsePeriod: 2.8,
          pulseDuty: 0.75,
        },
        tiltingBeams: [
          {
            gx: 6,
            gy: 4,
            baseAngleDeg: 0,
            tiltAmplitudeDeg: 32,
            driftSpeed: 4.0,
            interactive: true,
          },
        ],
        maxBounces: 14,
      },
      currentZones: [
        { gx: 5, gy: 5, forwardDeg: 0, reverseDeg: 180, switchPeriod: 6.0 },
      ],
      coralGates: [
        { gx: 9, gy: 5, angleDeg: 0, rotSpeedDeg: 28 },
        { gx: 7, gy: 3, angleDeg: 45, rotSpeedDeg: 32 },
      ],
      targets: [
        { gx: 11, gy: 1, color: "#ff7a6b", apertureRadius: 19, stage: 1 },
        { gx: 11, gy: 5, color: "#ff7a6b", apertureRadius: 19, stage: 2 },
        { gx: 11, gy: 3, color: "#ff7a6b", apertureRadius: 21, stage: 3 },
      ],
      crystalPayloads: {
        items: [{ gx: 6, gy: 4, color: "#a594ff", integrity: 1, onTiltingBeam: true }],
        drainRate: 0.8,
        recoveryRate: 0.25,
      },
      obstacles: [
        { gx: 5, gy: 2 },
        { gx: 8, gy: 2 },
        { gx: 8, gy: 4 },
      ],
      tideBarrierSettings: {
        barriers: [
          { gx: 9, gy: 1, cycleSpeed: 0.75, phase: 0, moveAxis: "y", moveAmp: 0.6, moveSpeed: 0.75 },
          { gx: 9, gy: 3, cycleSpeed: 0.8, phase: 1.0, moveAxis: "circle", moveAmp: 0.55, moveSpeed: 0.85 },
        ],
        defaultCycleSpeed: 0.85,
      },
      winConditions: {
        requireAllTargets: true,
        requireCollimated: true,
        minAccuracy: 80,
      },
      loseConditions: {
        shatterOnFragileHit: true,
        maxMoves: null,
      },
    },
  ];

  /**
   * Independent level-loading helper: instantiates fresh game objects
   * from a level configuration so restarts never leak prior state.
   */
  function createLevelInstance(config) {
    if (!config) return null;

    const emitter = new CC.ParticleEmitter({ ...config.beamConfig.emitter });
    const collimators = config.collimators.map((cfg) => new CC.Collimator({ ...cfg }));
    const targets = config.targets.map((cfg) => new CC.TargetAperture({ ...cfg }));
    const obstacles = config.obstacles.map((cfg) => new CC.ObstacleRock(cfg.gx, cfg.gy));
    const fragilePayloads = (config.crystalPayloads?.items || []).map(
      (cfg) => new CC.FragileCrystalPayload({ ...cfg })
    );
    const tiltingBeams = (config.beamConfig?.tiltingBeams || []).map(
      (cfg) => new CC.TiltingBeam({ ...cfg })
    );
    const tideBarriers = (config.tideBarrierSettings?.barriers || []).map(
      (cfg) =>
        new CC.CalcifyingTideBarrier({
          cycleSpeed: config.tideBarrierSettings.defaultCycleSpeed,
          ...cfg,
        })
    );
    const currentZones = (config.currentZones || []).map(
      (cfg) => new CC.CurrentFlowZone({ ...cfg })
    );
    const coralGates = (config.coralGates || []).map(
      (cfg) => new CC.RotatingCoralGate({ ...cfg })
    );

    return {
      config,
      emitter,
      collimators,
      targets,
      obstacles,
      fragilePayloads,
      tiltingBeams,
      tideBarriers,
      currentZones,
      coralGates,
    };
  }

  function loadLevelByIndex(index) {
    if (index < 0 || index >= LEVELS.length) return null;
    return createLevelInstance(LEVELS[index]);
  }

  function loadLevelByNumber(levelNumber) {
    const config = LEVELS.find((lvl) => lvl.levelNumber === levelNumber);
    return createLevelInstance(config);
  }

  const STORAGE_KEY = "coral_collimator_progress_v1";

  class LevelManager {
    constructor(levels = LEVELS) {
      this.levels = levels;
      this.currentIndex = 0;
      this.unlockedUpTo = 1;
      this.completedNumbers = new Set();
      this._loadProgress();
    }

    _loadProgress() {
      try {
        const raw = global.localStorage?.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (typeof parsed.unlockedUpTo === "number") {
          this.unlockedUpTo = Math.max(1, Math.min(this.levels.length, parsed.unlockedUpTo));
        }
        if (Array.isArray(parsed.completed)) {
          this.completedNumbers = new Set(parsed.completed);
        }
      } catch (_) {}
    }

    _saveProgress() {
      try {
        global.localStorage?.setItem(
          STORAGE_KEY,
          JSON.stringify({
            unlockedUpTo: this.unlockedUpTo,
            completed: Array.from(this.completedNumbers),
          })
        );
      } catch (_) {}
    }

    resetProgress() {
      this.unlockedUpTo = 1;
      this.currentIndex = 0;
      this.completedNumbers.clear();
      this._saveProgress();
    }

    getTotalLevels() {
      return this.levels.length;
    }

    getAllLevels() {
      return this.levels;
    }

    getLevel(index) {
      if (index < 0 || index >= this.levels.length) return null;
      return this.levels[index];
    }

    getCurrentLevel() {
      return this.levels[this.currentIndex];
    }

    isUnlocked(levelNumber) {
      return levelNumber <= this.unlockedUpTo;
    }

    setCurrentIndex(index) {
      if (index >= 0 && index < this.levels.length) {
        const lvl = this.levels[index];
        if (!this.isUnlocked(lvl.levelNumber)) return false;
        this.currentIndex = index;
        return true;
      }
      return false;
    }

    getPlayableStartIndex() {
      return Math.max(0, Math.min(this.levels.length - 1, this.unlockedUpTo - 1));
    }

    loadCurrentInstance() {
      return createLevelInstance(this.getCurrentLevel());
    }

    markCurrentCompleted() {
      const lvl = this.getCurrentLevel();
      if (!lvl) return;
      this.completedNumbers.add(lvl.levelNumber);
      if (lvl.levelNumber >= this.unlockedUpTo && this.unlockedUpTo < this.levels.length) {
        this.unlockedUpTo = lvl.levelNumber + 1;
      }
      this._saveProgress();
    }

    isCompleted(levelNumber) {
      return this.completedNumbers.has(levelNumber);
    }

    hasNextLevel() {
      return this.currentIndex + 1 < this.levels.length;
    }
  }

  /**
   * Validates level-specific win and lose conditions.
   */
  function validateLevelState({
    levelConfig,
    targets,
    fragilePayloads,
    accuracy,
    moves,
    timeRemaining,
  }) {
    if (!levelConfig) return { status: "playing", reason: null };

    const loseCfg = levelConfig.loseConditions || {};
    if (loseCfg.shatterOnFragileHit && fragilePayloads.some((p) => p.shattered)) {
      return { status: "lost", reason: "A fragile crystal payload shattered under pressure." };
    }
    if (timeRemaining !== undefined && timeRemaining <= 0) {
      return { status: "lost", reason: "Time expired before the reef chamber could be awakened." };
    }
    if (loseCfg.maxMoves !== null && loseCfg.maxMoves !== undefined && moves > loseCfg.maxMoves) {
      return { status: "lost", reason: "Move limit exceeded for this reef chamber." };
    }

    const winCfg = levelConfig.winConditions || {};
    const targetsOk = winCfg.requireAllTargets
      ? targets.length > 0 && targets.every((t) => t.awakened)
      : targets.some((t) => t.awakened);
    const accuracyOk = accuracy >= (winCfg.minAccuracy ?? 0);
    const stabilityOk =
      fragilePayloads.length === 0 ||
      fragilePayloads.every((p) => p.integrity >= (winCfg.minStability ?? 0.2));

    if (targetsOk && accuracyOk && stabilityOk) {
      return { status: "won", reason: null };
    }

    return { status: "playing", reason: null };
  }

  CC.LEVELS = LEVELS;
  CC.createLevelInstance = createLevelInstance;
  CC.loadLevelByIndex = loadLevelByIndex;
  CC.loadLevelByNumber = loadLevelByNumber;
  CC.validateLevelState = validateLevelState;
  CC.LevelManager = LevelManager;
})(window);
