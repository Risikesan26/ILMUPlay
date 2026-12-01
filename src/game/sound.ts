/**
 * Sound effects synthesised with WebAudio — zero audio files, works offline.
 * Initialised lazily on first user gesture (mobile autoplay policy).
 */

export class SoundSystem {
  private ctx: AudioContext | null = null;
  private muted = false;

  /** Call from a user gesture handler to unlock audio on iOS. */
  unlock(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        this.ctx = null; // no WebAudio support: play silently
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(
    type: OscillatorType,
    fromFreq: number,
    toFreq: number,
    durationMs: number,
    gain: number,
    delayMs = 0,
  ): void {
    if (this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), now + durationMs / 1000);
    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.05);
  }

  coin(): void {
    this.tone('square', 880, 1320, 90, 0.12);
    this.tone('square', 1320, 1760, 80, 0.1, 60);
  }

  hit(): void {
    this.tone('sawtooth', 300, 60, 250, 0.2);
    this.tone('square', 150, 40, 200, 0.15, 30);
  }

  shield(): void {
    this.tone('sine', 440, 880, 200, 0.15);
    this.tone('sine', 660, 990, 220, 0.1, 80);
  }

  boost(): void {
    this.tone('triangle', 220, 1200, 300, 0.15);
  }

  gameOver(): void {
    this.tone('square', 440, 440, 150, 0.15);
    this.tone('square', 330, 330, 150, 0.15, 160);
    this.tone('square', 220, 110, 400, 0.18, 320);
  }

  success(): void {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => this.tone('square', freq, freq, 140, 0.14, i * 120));
  }

  bugDiscovered(): void {
    this.tone('sawtooth', 600, 500, 120, 0.12);
    this.tone('sawtooth', 500, 620, 120, 0.12, 130);
  }

  uiClick(): void {
    this.tone('square', 660, 660, 40, 0.08);
  }
}

export const sound = new SoundSystem();
