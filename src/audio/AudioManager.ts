import { ASSET_MANIFEST } from '../config/constants';
import type { CollectibleKind, IGameAudio } from '../types/game';

const PENTATONIC_FREQS = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51
];

export class AudioManager implements IGameAudio {
  private ctx: AudioContext | null = null;
  private readonly bgm: HTMLAudioElement;
  private muted = false;
  private unlocked = false;

  constructor() {
    this.bgm = new Audio(ASSET_MANIFEST.audio.bgm);
    this.bgm.loop = true;
    this.bgm.preload = 'auto';
    this.bgm.volume = 0.3;
    this.bgm.addEventListener(
      'error',
      () => {
        if (!this.bgm.src.includes('wikimedia.org')) {
          this.bgm.src =
            'https://upload.wikimedia.org/wikipedia/commons/4/4d/Jingle_Bells_%28ISRC_USUAN1100187%29.mp3';
        }
      },
      { once: true }
    );
  }

  public get isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
  }

  public startBgm(): void {
    if (this.muted || !this.unlocked) return;
    void this.bgm.play().catch(() => {});
  }

  public pauseBgm(): void {
    this.bgm.pause();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.bgm.muted = this.muted;
    if (this.muted) {
      this.bgm.pause();
    } else if (this.unlocked) {
      void this.bgm.play().catch(() => {});
    }
    return this.muted;
  }

  public playDrop(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.13);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playDash(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playShield(broken: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = broken ? [987.77, 739.99, 523.25] : [523.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playBellNote(ctx, f, now + i * 0.045, 0.28, broken ? 0.14 : 0.11);
    });
  }

  public playElfSummon(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gliss = [659.25, 783.99, 987.77, 1318.51];
    gliss.forEach((f, i) => {
      this.playBellNote(ctx, f, now + i * 0.05, 0.32, 0.13);
    });
  }

  public playSignatureSkill(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [587.33, 880.0, 1174.66];
    chord.forEach((freq, i) => {
      this.playBellNote(ctx, freq, now + i * 0.04, 0.28, 0.13);
    });
  }

  public playDeliver(combo: number, isGolden: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const idx = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, combo - 1));
    const baseFreq = PENTATONIC_FREQS[idx];
    const now = ctx.currentTime;

    this.playBellNote(ctx, baseFreq, now, 0.28, 0.16);
    this.playBellNote(ctx, baseFreq * 1.5, now + 0.055, 0.3, 0.12);
    if (isGolden) {
      this.playBellNote(ctx, baseFreq * 2, now + 0.11, 0.42, 0.16);
      this.playBellNote(ctx, baseFreq * 2.5, now + 0.17, 0.46, 0.13);
    }
  }

  public playBossHit(defeated: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(defeated ? 320 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + (defeated ? 0.38 : 0.18));

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (defeated ? 0.4 : 0.2));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (defeated ? 0.42 : 0.21));

    if (defeated) {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      fanfare.forEach((f, idx) => {
        this.playBellNote(ctx, f, now + 0.12 + idx * 0.09, 0.48, 0.16);
      });
    } else {
      this.playBellNote(ctx, 880, now + 0.03, 0.2, 0.11);
    }
  }

  public playPickup(kind: CollectibleKind): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'star'
        ? [659.25, 783.99, 1046.5, 1318.51]
        : kind === 'heart'
          ? [523.25, 659.25, 783.99]
          : [587.33, 880.0];

    notes.forEach((freq, i) => {
      this.playBellNote(ctx, freq, now + i * 0.06, 0.26, 0.13);
    });
  }

  public playMiss(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playHit(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.26);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playGameEnd(victory: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = victory
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440.0, 392.0, 349.23, 293.66];

    notes.forEach((freq, i) => {
      this.playBellNote(ctx, freq, now + i * 0.11, 0.45, 0.15);
    });
  }

  private playBellNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.25, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration + 0.02);
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      this.unlock();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }
}
