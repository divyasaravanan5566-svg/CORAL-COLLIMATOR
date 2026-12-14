(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Six playable level definitions (Phase 1 architectural foundation).
   * Each level defines its grid, light emitter, coral targets, collimators, and obstacles.
   */
  const LEVELS = [
    {
      id: 1,
      name: "Tidal Awakening",
      subtitle: "Direct the cyan beam to the dormant coral.",
      cols: 9,
      rows: 5,
      emitter: { gx: 1, gy: 2, angleDeg: 0, color: "#38e8d4" },
      targets: [{ gx: 7, gy: 2, color: "#ff7a6b" }],
      collimators: [{ id: "c1", gx: 4, gy: 2, angleDeg: 0, type: "collimator" }],
      obstacles: [],
    },
    {
      id: 2,
      name: "Refracting Shelf",
      subtitle: "Bend the beam around the limestone outcrop.",
      cols: 9,
      rows: 5,
      emitter: { gx: 1, gy: 1, angleDeg: 0, color: "#38e8d4" },
      targets: [{ gx: 7, gy: 3, color: "#ff7a6b" }],
      collimators: [
        { id: "c1", gx: 4, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c2", gx: 4, gy: 3, angleDeg: 135, type: "mirror" },
      ],
      obstacles: [{ gx: 4, gy: 2 }],
    },
    {
      id: 3,
      name: "Twin Polyps",
      subtitle: "Route light across two reef chambers.",
      cols: 10,
      rows: 6,
      emitter: { gx: 1, gy: 2, angleDeg: 0, color: "#38e8d4" },
      targets: [
        { gx: 8, gy: 1, color: "#ff7a6b" },
        { gx: 8, gy: 4, color: "#ff7a6b" },
      ],
      collimators: [
        { id: "c1", gx: 4, gy: 2, angleDeg: 0, type: "splitter" },
        { id: "c2", gx: 6, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c3", gx: 6, gy: 4, angleDeg: 135, type: "mirror" },
      ],
      obstacles: [{ gx: 5, gy: 2 }],
    },
    {
      id: 4,
      name: "Kelp Labyrinth",
      subtitle: "Navigate through dense sea-stack formations.",
      cols: 10,
      rows: 6,
      emitter: { gx: 1, gy: 4, angleDeg: 270, color: "#38e8d4" },
      targets: [{ gx: 8, gy: 1, color: "#ff7a6b" }],
      collimators: [
        { id: "c1", gx: 1, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c2", gx: 5, gy: 1, angleDeg: 90, type: "collimator" },
        { id: "c3", gx: 5, gy: 4, angleDeg: 135, type: "mirror" },
      ],
      obstacles: [
        { gx: 3, gy: 2 },
        { gx: 3, gy: 3 },
        { gx: 7, gy: 3 },
      ],
    },
    {
      id: 5,
      name: "Prismatic Trench",
      subtitle: "Focus scattered beams into the deep trench.",
      cols: 11,
      rows: 6,
      emitter: { gx: 1, gy: 3, angleDeg: 0, color: "#38e8d4" },
      targets: [
        { gx: 9, gy: 1, color: "#ff7a6b" },
        { gx: 9, gy: 5, color: "#ff7a6b" },
      ],
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 0, type: "splitter" },
        { id: "c2", gx: 6, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c3", gx: 6, gy: 5, angleDeg: 135, type: "mirror" },
        { id: "c4", gx: 8, gy: 3, angleDeg: 90, type: "collimator" },
      ],
      obstacles: [
        { gx: 5, gy: 3 },
        { gx: 7, gy: 2 },
        { gx: 7, gy: 4 },
      ],
    },
    {
      id: 6,
      name: "Heart of the Atoll",
      subtitle: "Awaken the central sanctuary.",
      cols: 11,
      rows: 7,
      emitter: { gx: 1, gy: 3, angleDeg: 0, color: "#38e8d4" },
      targets: [
        { gx: 9, gy: 1, color: "#ff7a6b" },
        { gx: 9, gy: 3, color: "#ff7a6b" },
        { gx: 9, gy: 5, color: "#ff7a6b" },
      ],
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 0, type: "splitter" },
        { id: "c2", gx: 5, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c3", gx: 5, gy: 5, angleDeg: 135, type: "mirror" },
        { id: "c4", gx: 7, gy: 3, angleDeg: 0, type: "collimator" },
      ],
      obstacles: [
        { gx: 4, gy: 2 },
        { gx: 4, gy: 4 },
        { gx: 7, gy: 2 },
        { gx: 7, gy: 4 },
      ],
    },
  ];

  class LevelManager {
    constructor(levels = LEVELS) {
      this.levels = levels;
      this.currentIndex = 0;
    }

    getTotalLevels() {
      return this.levels.length;
    }

    getAllLevels() {
      return this.levels;
    }

    getLevel(index) {
      if (index < 0 || index >= this.levels.length) {
        return null;
      }
      return this.levels[index];
    }

    getCurrentLevel() {
      return this.levels[this.currentIndex];
    }

    setCurrentIndex(index) {
      if (index >= 0 && index < this.levels.length) {
        this.currentIndex = index;
        return true;
      }
      return false;
    }

    hasNextLevel() {
      return this.currentIndex + 1 < this.levels.length;
    }
  }

  CC.LEVELS = LEVELS;
  CC.LevelManager = LevelManager;
})(window);
