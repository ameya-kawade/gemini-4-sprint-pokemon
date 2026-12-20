import Phaser from "phaser";

// Gentle 32-step (4-bar, eighth-note) GBA town melody in C major (Hz; 0 = rest)
const MELODY_HZ: readonly number[] = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25, // C5 - E5 G5 E5 - D5 C5
  440.0, 0, 523.25, 659.25, 587.33, 0, 0, 0, // A4 - C5 E5 D5 - - -
  349.23, 0, 440.0, 523.25, 587.33, 0, 659.25, 523.25, // F4 - A4 C5 D5 - E5 C5
  587.33, 0, 523.25, 493.88, 523.25, 0, 0, 0, // D5 - C5 B4 C5 - - -
];

const BASS_HZ: readonly number[] = [
  130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0, // C3 / G3
  110.0, 0, 164.81, 0, 146.83, 0, 196.0, 0, // A2 / E3 / D3 / G3
  174.61, 0, 220.0, 0, 174.61, 0, 130.81, 0, // F3 / A3 / F3 / C3
  196.0, 0, 146.83, 0, 130.81, 0, 196.0, 0, // G3 / D3 / C3 / G3
];

const STEP_MS = 260;

export class TownChiptunePlayer {
  private scene: Phaser.Scene;
  private timer: Phaser.Time.TimerEvent | null = null;
  private musicGain: GainNode | null = null;
  private stepIndex = 0;
  private started = false;
  private muted = false;
  private focusPaused = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  private canPlayAudio(): boolean {
    if (this.muted || this.focusPaused) {
      return false;
    }
    if (typeof document !== "undefined") {
      if (document.hidden || !document.hasFocus()) {
        return false;
      }
    }
    return true;
  }

  private syncGain(): void {
    if (
      this.musicGain &&
      this.scene.sound instanceof Phaser.Sound.WebAudioSoundManager
    ) {
      const ctx = this.scene.sound.context;
      if (ctx) {
        this.musicGain.gain.setValueAtTime(
          this.muted || this.focusPaused ? 0 : 1,
          ctx.currentTime
        );
      }
    }
  }

  start(): void {
    if (this.started) {
      return;
    }

    const soundManager = this.scene.sound;
    if (!(soundManager instanceof Phaser.Sound.WebAudioSoundManager)) {
      return;
    }

    const ctx = soundManager.context;
    if (!ctx) {
      return;
    }

    if (ctx.state === "suspended" && this.canPlayAudio()) {
      void ctx.resume();
    }

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.muted || this.focusPaused ? 0 : 1;
    this.musicGain.connect(soundManager.masterVolumeNode);

    this.started = true;
    this.stepIndex = 0;

    // Play step 0 immediately, then advance every STEP_MS via Scene Clock
    this.playStep(ctx);
    this.timer = this.scene.time.addEvent({
      delay: STEP_MS,
      loop: true,
      callback: () => {
        if (!this.started || !this.musicGain) {
          return;
        }
        this.playStep(ctx);
      },
    });
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGain();
  }

  setFocusPaused(paused: boolean): void {
    this.focusPaused = paused;
    this.syncGain();
    if (
      !paused &&
      this.started &&
      this.canPlayAudio() &&
      this.scene.sound instanceof Phaser.Sound.WebAudioSoundManager
    ) {
      const ctx = this.scene.sound.context;
      if (ctx && ctx.state === "suspended") {
        void ctx.resume();
      }
    }
  }

  stop(): void {
    this.started = false;
    if (this.timer) {
      this.timer.remove(false);
      this.timer = null;
    }
    if (this.musicGain) {
      try {
        this.musicGain.disconnect();
      } catch {
        // Ignore disconnect errors if context already closed
      }
      this.musicGain = null;
    }
  }

  private playStep(ctx: AudioContext): void {
    if (!this.musicGain || !this.canPlayAudio() || ctx.state !== "running") {
      this.stepIndex = (this.stepIndex + 1) % MELODY_HZ.length;
      return;
    }

    const idx = this.stepIndex;
    this.stepIndex = (idx + 1) % MELODY_HZ.length;

    const now = ctx.currentTime + 0.015;
    const melFreq = MELODY_HZ[idx];
    const bassFreq = BASS_HZ[idx];

    if (melFreq > 0) {
      this.triggerNote(ctx, melFreq, "triangle", 0.055, now, 0.22);
    }
    if (bassFreq > 0) {
      this.triggerNote(ctx, bassFreq, "sine", 0.06, now, 0.24);
    }
  }

  private triggerNote(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    peakGain: number,
    startTime: number,
    durationSec: number
  ): void {
    if (!this.musicGain) {
      return;
    }

    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(env);
    env.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }
}
