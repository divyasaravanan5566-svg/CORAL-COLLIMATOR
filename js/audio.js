(function (global) {
  "use strict";

  const CC = (global.CoralCollimator = global.CoralCollimator || {});

  /**
   * Web Audio API sound & underwater ambient synthesizer.
   * Requires no external audio files and fails gracefully if Web Audio is unavailable.
   */
  class AudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambientGain = null;
      this.ambientStarted = false;
      this.muted = false;
      this.volume = 0.7;
    }

    unlock() {
      try {
        if (!this.ctx) {
          const AudioCtx = global.AudioContext || global.webkitAudioContext;
          if (!AudioCtx) return;
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : this.volume;
          this.masterGain.connect(this.ctx.destination);
        }

        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }

        if (!this.ambientStarted) {
          this._startAmbient();
        }
      } catch (_) {}
    }

    _startAmbient() {
      if (!this.ctx || !this.masterGain || this.ambientStarted) return;
      try {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const ambGain = this.ctx.createGain();

        osc1.type = "sine";
        osc1.frequency.value = 55;
        osc2.type = "triangle";
        osc2.frequency.value = 82.5;

        filter.type = "lowpass";
        filter.frequency.value = 180;

        ambGain.gain.value = 0.045;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(ambGain);
        ambGain.connect(this.masterGain);

        osc1.start();
        osc2.start();

        this.ambientGain = ambGain;
        this.ambientStarted = true;
      } catch (_) {}
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val)));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime
        );
      }
      return this.volume;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime
        );
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    playTone(frequency = 440, duration = 0.08, type = "sine", volume = 0.1) {
      if (this.muted || this.volume <= 0) return;
      this.unlock();
      if (!this.ctx || !this.masterGain) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, now);

        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + duration);
      } catch (_) {}
    }

    playClick() {
      this.playTone(540, 0.06, "triangle", 0.09);
    }

    playRotate() {
      this.playTone(680, 0.07, "sine", 0.09);
    }

    playBeamActivate() {
      this.playTone(440, 0.12, "sine", 0.08);
      setTimeout(() => this.playTone(880, 0.14, "sine", 0.07), 50);
    }

    playCrystalWarning() {
      this.playTone(310, 0.14, "sawtooth", 0.06);
      setTimeout(() => this.playTone(260, 0.16, "sawtooth", 0.05), 110);
    }

    playTargetActivate() {
      this.playTone(587.33, 0.14, "sine", 0.1);
      setTimeout(() => this.playTone(880, 0.22, "triangle", 0.09), 75);
    }

    playLevelComplete() {
      this.playTone(523.25, 0.14, "sine", 0.1);
      setTimeout(() => this.playTone(659.25, 0.14, "sine", 0.1), 90);
      setTimeout(() => this.playTone(783.99, 0.16, "sine", 0.1), 180);
      setTimeout(() => this.playTone(1046.5, 0.28, "triangle", 0.11), 270);
    }

    playFailure() {
      this.playTone(240, 0.18, "sawtooth", 0.09);
      setTimeout(() => this.playTone(175, 0.26, "sawtooth", 0.09), 140);
    }
  }

  CC.AudioManager = AudioManager;
})(window);
