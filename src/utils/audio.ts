import type { EmotionId } from '../data/emotions';

class ClassroomAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private musicEnabled = true;
  private sfxEnabled = true;
  private isPlayingMusic = false;

  // Cheerful C-major pentatonic marimba melody (Hz)
  private readonly melodyNotes: Array<number | null> = [
    523.25, // C5
    659.25, // E5
    783.99, // G5
    659.25, // E5
    880.0,  // A5
    783.99, // G5
    659.25, // E5
    587.33, // D5
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    659.25, // E5
    587.33, // D5
    523.25, // C5
    null,   // rest
  ];

  private readonly bassNotes: Array<number | null> = [
    261.63, // C4
    null,
    196.0,  // G3
    null,
    220.0,  // A3
    null,
    196.0,  // G3
    null,
    174.61, // F3
    null,
    261.63, // C4
    null,
    196.0,  // G3
    null,
    261.63, // C4
    null,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public startMusic(): void {
    if (!this.musicEnabled || this.isPlayingMusic) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlayingMusic = true;
    this.stepIndex = 0;

    // 285ms per eighth-note ~ 105 BPM light cheerful pace
    const tick = () => {
      if (!this.isPlayingMusic || !this.musicEnabled) return;
      const activeCtx = this.ensureContext();
      if (!activeCtx) return;

      const idx = this.stepIndex % this.melodyNotes.length;
      const melodyFreq = this.melodyNotes[idx];
      const bassFreq = this.bassNotes[idx];
      const now = activeCtx.currentTime;

      if (melodyFreq) {
        this.playPluck(activeCtx, melodyFreq, now, 0.24, 0.042, 'triangle');
      }
      if (bassFreq) {
        this.playPluck(activeCtx, bassFreq, now, 0.34, 0.032, 'sine');
      }

      this.stepIndex += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 290);
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playPluck(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playCatchSfx(emotion: EmotionId): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (emotion) {
      case 'happy':
        this.playPluck(ctx, 523.25, now, 0.14, 0.11, 'triangle');
        this.playPluck(ctx, 659.25, now + 0.06, 0.16, 0.11, 'triangle');
        this.playPluck(ctx, 783.99, now + 0.12, 0.22, 0.12, 'triangle');
        break;
      case 'scared':
        this.playPluck(ctx, 587.33, now, 0.09, 0.1, 'sine');
        this.playPluck(ctx, 740.0, now + 0.07, 0.15, 0.1, 'sine');
        break;
      case 'angry':
        this.playPluck(ctx, 329.63, now, 0.11, 0.11, 'triangle');
        this.playPluck(ctx, 392.0, now + 0.07, 0.15, 0.1, 'triangle');
        break;
      case 'sad':
        this.playPluck(ctx, 523.25, now, 0.16, 0.09, 'sine');
        this.playPluck(ctx, 440.0, now + 0.09, 0.22, 0.09, 'sine');
        break;
      case 'sleepy':
        this.playPluck(ctx, 659.25, now, 0.2, 0.08, 'sine');
        this.playPluck(ctx, 523.25, now + 0.1, 0.28, 0.08, 'sine');
        break;
    }
  }

  public playFullWarningSfx(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playPluck(ctx, 240, now, 0.12, 0.09, 'triangle');
    this.playPluck(ctx, 196, now + 0.08, 0.14, 0.08, 'triangle');
  }

  public playCategoryCompleteSfx(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playPluck(ctx, freq, now + idx * 0.07, 0.22, 0.11, 'triangle');
    });
  }

  public playVictoryFanfare(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.12, d: 0.16 },
      { f: 783.99, t: 0.24, d: 0.16 },
      { f: 1046.5, t: 0.36, d: 0.45 },
    ];
    fanfare.forEach((note) => {
      this.playPluck(ctx, note.f, now + note.t, note.d, 0.13, 'triangle');
    });
  }

  public speakEnglish(text: string, rate = 0.92): void {
    if (!this.sfxEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = rate;
      utterance.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.startsWith('en-US') && /google|samantha|natural|aria|jenny/i.test(v.name)) ||
        voices.find((v) => v.lang.startsWith('en-'));
      if (preferred) {
        utterance.voice = preferred;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis gracefully skipped if unavailable
    }
  }
}

export const audioEngine = new ClassroomAudioEngine();
