(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Lightweight Web Audio API sound manager with mute support.
   * Synthesizes simple placeholder tones so the game runs locally with no external audio files.
   */
  class AudioManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    playTone(frequency = 440, duration = 0.08, type = "sine", volume = 0.08) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    playClick() {
      this.playTone(520, 0.06, "triangle", 0.06);
    }

    playRotate() {
      this.playTone(660, 0.07, "sine", 0.07);
    }

    playLevelComplete() {
      this.playTone(523.25, 0.12, "sine", 0.08);
      setTimeout(() => this.playTone(659.25, 0.12, "sine", 0.08), 90);
      setTimeout(() => this.playTone(783.99, 0.2, "sine", 0.09), 180);
    }
  }

  CC.AudioManager = AudioManager;
})(window);
