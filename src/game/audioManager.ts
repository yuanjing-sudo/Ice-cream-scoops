/**
 * Procedural Web Audio synthesizer for Scoop Match.
 * Provides crisp tactile sound effects and a gentle relaxing music-box loop
 * with independent Music and SFX volume controls and zero external file dependencies.
 */

const PENTATONIC_SCALE = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66,// D6
  1318.51,// E6
];

const MUSIC_MELODY = [
  659.25, 783.99, 880.0, 783.99,
  659.25, 587.33, 523.25, 0,
  587.33, 659.25, 783.99, 1046.5,
  880.0, 783.99, 659.25, 0,
  523.25, 659.25, 783.99, 880.0,
  1046.5, 880.0, 783.99, 659.25,
  587.33, 783.99, 659.25, 587.33,
  523.25, 0, 523.25, 0,
];

const MUSIC_BASS = [
  261.63, 196.0, 220.0, 174.61,
  261.63, 196.0, 174.61, 196.0,
];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private musicVolume = 0.4;
  private sfxVolume = 0.72;
  private muted = false;
  private musicTimer: number | null = null;
  private melodyStep = 0;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public suspend(): void {
    if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
  }

  public setVolumes(musicVolume: number, sfxVolume: number, muted: boolean): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.65, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.14, now, 0.08);
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined') return;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.musicVolume <= 0.01) return;
      if (this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = MUSIC_MELODY[this.melodyStep % MUSIC_MELODY.length];
      if (freq > 0) {
        this.playMusicBoxNote(freq, now, 0.42, 0.55);
      }
      if (this.melodyStep % 4 === 0) {
        const bassFreq = MUSIC_BASS[Math.floor(this.melodyStep / 4) % MUSIC_BASS.length];
        this.playPadNote(bassFreq, now, 1.35, 0.35);
      }
      this.melodyStep++;
    }, 390);
  }

  private playMusicBoxNote(freq: number, startTime: number, duration: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.18, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(vol, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(this.musicGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration + 0.02);
  }

  private playPadNote(freq: number, startTime: number, duration: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(vol, startTime + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.35,
    delay = 0,
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSelect(): void {
    this.unlock();
    this.playTone(520, 740, 0.085, 'sine', 0.25);
  }

  public playSwap(): void {
    this.unlock();
    this.playTone(360, 560, 0.11, 'triangle', 0.2);
  }

  public playInvalidSwap(): void {
    this.unlock();
    this.playTone(260, 175, 0.13, 'sawtooth', 0.14);
    this.playTone(210, 145, 0.14, 'triangle', 0.18, 0.08);
  }

  public playMatch(comboStep: number, clearedCount: number): void {
    this.unlock();
    const idx = Math.min(PENTATONIC_SCALE.length - 1, Math.max(0, comboStep - 1));
    const base = PENTATONIC_SCALE[idx];
    this.playTone(base, base * 1.04, 0.18, 'sine', 0.32);
    this.playTone(base * 1.25, base * 1.28, 0.2, 'triangle', 0.2, 0.045);
    if (clearedCount >= 5 || comboStep >= 3) {
      this.playTone(base * 1.5, base * 1.52, 0.28, 'sine', 0.26, 0.09);
    }
    if (comboStep >= 4) {
      this.playTone(base * 2, base * 2.02, 0.32, 'sine', 0.18, 0.14);
    }
  }

  public playSpecialCreate(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, n * 1.02, 0.24, 'triangle', 0.24, i * 0.045);
    });
  }

  public playSpecialBlast(power: 'STRIPED' | 'BOMB' | 'RAINBOW' | 'SUPER'): void {
    this.unlock();
    if (power === 'STRIPED') {
      this.playTone(900, 260, 0.24, 'sawtooth', 0.16);
      this.playTone(1200, 520, 0.2, 'triangle', 0.22, 0.03);
    } else if (power === 'BOMB') {
      this.playTone(180, 48, 0.34, 'triangle', 0.5);
      this.playTone(420, 90, 0.22, 'sawtooth', 0.18);
    } else if (power === 'SUPER') {
      this.playTone(220, 55, 0.42, 'triangle', 0.55);
      this.playTone(587.33, 1174.66, 0.38, 'sine', 0.26, 0.04);
      this.playTone(783.99, 1567.98, 0.4, 'triangle', 0.22, 0.1);
    } else {
      const shimmer = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      shimmer.forEach((n, i) => {
        this.playTone(n, n * 1.05, 0.36, 'sine', 0.22, i * 0.04);
      });
    }
  }

  public playObstacleHit(): void {
    this.unlock();
    this.playTone(320, 140, 0.1, 'square', 0.1);
    this.playTone(880, 420, 0.09, 'triangle', 0.14, 0.015);
  }

  public playLand(): void {
    this.unlock();
    this.playTone(165, 95, 0.055, 'sine', 0.08);
  }

  public playPerfectClear(): void {
    this.unlock();
    const notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53];
    notes.forEach((freq, index) => this.playTone(freq, freq * 1.015, 0.42, 'sine', 0.24, index * 0.075));
  }

  public playWorldUnlock(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, index) => this.playTone(freq, freq * 1.025, 0.3, 'triangle', 0.22, index * 0.09));
  }

  public playVictory(): void {
    this.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.58, 0.72];
    fanfare.forEach((f, i) => {
      this.playTone(f, f, i === fanfare.length - 1 ? 0.65 : 0.24, 'triangle', 0.28, delays[i]);
    });
  }

  public playGameOver(): void {
    this.unlock();
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((f, i) => {
      this.playTone(f, f * 0.96, 0.32, 'sine', 0.24, i * 0.13);
    });
  }

  public playAchievement(): void {
    this.unlock();
    const notes = [659.25, 880, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      this.playTone(f, f, 0.32, 'sine', 0.26, i * 0.07);
    });
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioManager = new AudioManager();
