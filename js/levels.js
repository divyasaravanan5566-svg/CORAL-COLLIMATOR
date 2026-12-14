(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Six playable level definitions featuring emitters, two-node collimators,
   * target apertures, fragile crystal payloads, tilting beams, and calcifying tide barriers.
   */
  const LEVELS = [
    {
      id: 1,
      name: "Tidal Awakening",
      subtitle: "Align the two-node collimator to awaken the target aperture.",
      cols: 9,
      rows: 5,
      emitter: { gx: 1, gy: 2, angleDeg: 0, color: "#38e8d4", adjustable: true },
      targets: [{ gx: 7, gy: 2, color: "#ff7a6b" }],
      collimators: [{ id: "c1", gx: 4, gy: 2, angleDeg: 0, type: "two-node" }],
      fragilePayloads: [],
      tiltingBeams: [],
      tideBarriers: [],
      obstacles: [],
    },
    {
      id: 2,
      name: "Refracting Shelf",
      subtitle: "Guide the parallel beam past the calcifying tide barrier.",
      cols: 9,
      rows: 5,
      emitter: { gx: 1, gy: 1, angleDeg: 0, color: "#38e8d4", adjustable: true },
      targets: [{ gx: 7, gy: 3, color: "#ff7a6b" }],
      collimators: [
        { id: "c1", gx: 4, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c2", gx: 4, gy: 3, angleDeg: 135, type: "two-node" },
      ],
      fragilePayloads: [{ gx: 6, gy: 1 }],
      tiltingBeams: [],
      tideBarriers: [{ gx: 5, gy: 2, cycleSpeed: 0.8, phase: 0 }],
      obstacles: [{ gx: 4, gy: 2 }],
    },
    {
      id: 3,
      name: "Twin Polyps",
      subtitle: "Split and collimate light across two reef apertures.",
      cols: 10,
      rows: 6,
      emitter: { gx: 1, gy: 2, angleDeg: 0, color: "#38e8d4", adjustable: true },
      targets: [
        { gx: 8, gy: 1, color: "#ff7a6b" },
        { gx: 8, gy: 4, color: "#ff7a6b" },
      ],
      collimators: [
        { id: "c1", gx: 4, gy: 2, angleDeg: 0, type: "splitter" },
        { id: "c2", gx: 6, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c3", gx: 6, gy: 4, angleDeg: 135, type: "two-node" },
      ],
      fragilePayloads: [{ gx: 5, gy: 3 }],
      tiltingBeams: [{ gx: 2, gy: 5, baseAngleDeg: -35, tiltAmplitudeDeg: 20, tiltSpeed: 1.1 }],
      tideBarriers: [],
      obstacles: [{ gx: 5, gy: 2 }],
    },
    {
      id: 4,
      name: "Kelp Labyrinth",
      subtitle: "Navigate through sea-stacks and shifting tide barriers.",
      cols: 10,
      rows: 6,
      emitter: { gx: 1, gy: 4, angleDeg: 270, color: "#38e8d4", adjustable: true },
      targets: [{ gx: 8, gy: 1, color: "#ff7a6b" }],
      collimators: [
        { id: "c1", gx: 1, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c2", gx: 5, gy: 1, angleDeg: 90, type: "two-node" },
        { id: "c3", gx: 5, gy: 4, angleDeg: 135, type: "mirror" },
      ],
      fragilePayloads: [{ gx: 7, gy: 4 }],
      tiltingBeams: [],
      tideBarriers: [{ gx: 6, gy: 2, cycleSpeed: 0.9, phase: 1.2 }],
      obstacles: [
        { gx: 3, gy: 2 },
        { gx: 3, gy: 3 },
        { gx: 7, gy: 3 },
      ],
    },
    {
      id: 5,
      name: "Prismatic Trench",
      subtitle: "Avoid the fragile crystal while sweeping beams oscillate.",
      cols: 11,
      rows: 6,
      emitter: { gx: 1, gy: 3, angleDeg: 0, color: "#38e8d4", adjustable: true },
      targets: [
        { gx: 9, gy: 1, color: "#ff7a6b" },
        { gx: 9, gy: 5, color: "#ff7a6b" },
      ],
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 0, type: "splitter" },
        { id: "c2", gx: 6, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c3", gx: 6, gy: 5, angleDeg: 135, type: "mirror" },
        { id: "c4", gx: 8, gy: 3, angleDeg: 90, type: "two-node" },
      ],
      fragilePayloads: [{ gx: 4, gy: 2 }, { gx: 4, gy: 4 }],
      tiltingBeams: [{ gx: 2, gy: 0, baseAngleDeg: 25, tiltAmplitudeDeg: 18, tiltSpeed: 1.3 }],
      tideBarriers: [{ gx: 7, gy: 3, cycleSpeed: 0.75, phase: 0.5 }],
      obstacles: [
        { gx: 5, gy: 3 },
        { gx: 7, gy: 2 },
        { gx: 7, gy: 4 },
      ],
    },
    {
      id: 6,
      name: "Heart of the Atoll",
      subtitle: "Harmonize all beams to awaken the central sanctuary.",
      cols: 11,
      rows: 7,
      emitter: { gx: 1, gy: 3, angleDeg: 0, color: "#38e8d4", adjustable: true },
      targets: [
        { gx: 9, gy: 1, color: "#ff7a6b" },
        { gx: 9, gy: 3, color: "#ff7a6b" },
        { gx: 9, gy: 5, color: "#ff7a6b" },
      ],
      collimators: [
        { id: "c1", gx: 3, gy: 3, angleDeg: 0, type: "splitter" },
        { id: "c2", gx: 5, gy: 1, angleDeg: 45, type: "mirror" },
        { id: "c3", gx: 5, gy: 5, angleDeg: 135, type: "mirror" },
        { id: "c4", gx: 7, gy: 3, angleDeg: 0, type: "two-node" },
      ],
      fragilePayloads: [{ gx: 6, gy: 3 }],
      tiltingBeams: [
        { gx: 2, gy: 0, baseAngleDeg: 35, tiltAmplitudeDeg: 15, tiltSpeed: 1.0 },
        { gx: 2, gy: 6, baseAngleDeg: -35, tiltAmplitudeDeg: 15, tiltSpeed: 1.0 },
      ],
      tideBarriers: [
        { gx: 8, gy: 2, cycleSpeed: 0.85, phase: 0 },
        { gx: 8, gy: 4, cycleSpeed: 0.85, phase: Math.PI },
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
