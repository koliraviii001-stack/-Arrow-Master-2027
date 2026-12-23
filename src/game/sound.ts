// Crisp Web Audio API synthesizer + ambient puzzle music loop for Arrow Master 2027

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private sfxVolume = 0.85;
  private musicEnabled = true;
  private musicVolume = 0.45;

  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicRunning = false;
  private musicPaused = false;

  public setEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public isEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.85));
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.updateMusicGain();
    if (enabled && this.ctx && !this.musicRunning && !this.musicPaused) {
      this.startMusicLoop();
    } else if (!enabled) {
      this.stopMusicTimer();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.45));
    this.updateMusicGain();
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    this.updateMusicGain();
  }

  private updateMusicGain(): void {
    if (!this.ctx || !this.musicGain) return;
    const target = this.musicEnabled && !this.musicPaused ? this.musicVolume * 0.22 : 0;
    try {
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    } catch {
      this.musicGain.gain.value = target;
    }
  }

  private ensureContext(allowWhenSfxOff = false): AudioContext | null {
    if (!allowWhenSfxOff && !this.sfxEnabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicGain && this.ctx) {
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value =
        this.musicEnabled && !this.musicPaused ? this.musicVolume * 0.22 : 0;
      this.musicGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Unlock audio context on first pointer gesture (important on iOS/mobile) and begin ambient music if enabled. */
  public unlock(): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (this.musicEnabled && !this.musicRunning) {
      this.startMusicLoop();
    }
    this.updateMusicGain();
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicRunning = false;
  }

  /** Soft, relaxing geometric puzzle soundtrack using gentle marimba plucks & warm pad chords. */
  private startMusicLoop(): void {
    if (this.musicRunning || !this.musicEnabled || typeof window === 'undefined') return;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.musicGain) return;

    this.musicRunning = true;

    // Dreamy Fmaj7 -> Dm7 -> Bbmaj7 -> C6 chord progression (in Hz)
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 261.63],
    ];
    const arpPatterns = [
      [349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 392.0, 440.0],
      [293.66, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23, 392.0],
      [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 349.23, 440.0],
      [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    ];

    const tick = () => {
      if (!this.musicEnabled || this.musicPaused || !this.ctx || !this.musicGain) return;
      if (this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime;
      const bar = Math.floor(this.musicStep / 8) % chords.length;
      const beatInBar = this.musicStep % 8;

      // Warm soft pad on beat 0 of each bar
      if (beatInBar === 0) {
        const chord = chords[bar];
        chord.forEach((freq, idx) => {
          if (!this.ctx || !this.musicGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(idx === 0 ? 380 : 620, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.08, now + 0.55);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + 3.5);
        });
      }

      // Gentle marimba/celesta arpeggio pulse on selected beats
      if (beatInBar % 2 === 0 || (bar % 2 === 1 && beatInBar === 7)) {
        const note = arpPatterns[bar][beatInBar];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now);

        const peak = beatInBar === 0 ? 0.16 : 0.1;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.88);
      }

      this.musicStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 440);
  }

  private scaled(base: number): number {
    return Math.max(0.0001, base * this.sfxVolume);
  }

  /** Ascending crisp marimba/glass chime when an arrow slides cleanly out. */
  public playSlideOut(combo: number): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const step = semitones[Math.min(Math.max(0, combo - 1), semitones.length - 1)];
    const baseFreq = 392 * Math.pow(2, step / 12);

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq * 0.82, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.085);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.0, now + 0.22);

    gain1.gain.setValueAtTime(0.0001, now);
    gain1.gain.linearRampToValueAtTime(this.scaled(0.18), now + 0.015);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.28);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(baseFreq * 2, now + 0.015);
    gain2.gain.setValueAtTime(0.0001, now + 0.015);
    gain2.gain.linearRampToValueAtTime(this.scaled(0.08), now + 0.03);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.015);
    osc2.stop(now + 0.22);
  }

  /** Sparkling coin collect chime for gold arrows and bonus coin rewards. */
  public playCoin(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [987.77, 1318.51];
    notes.forEach((freq, i) => {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(0.14), start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  /** Tactile wooden double-thud warning when an arrow is blocked. */
  public playBlocked(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.095].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(idx === 0 ? 195 : 148, now + offset);
      osc.frequency.exponentialRampToValueAtTime(68, now + offset + 0.09);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(this.scaled(0.2), now + offset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  /** Crystalline shimmer for hint activation. */
  public playHint(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [659.25, 987.77, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.0001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(this.scaled(0.095), now + i * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.38);
    });
  }

  /** Uplifting victory fanfare when clearing a level. */
  public playLevelComplete(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const start = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(0.14), start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (i === notes.length - 1 ? 0.65 : 0.34));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  /** Gentle descending cadence when all 3 lives are lost. */
  public playGameOver(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [329.63, 293.66, 246.94, 196.0];
    notes.forEach((freq, i) => {
      const start = now + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(0.12), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  /** Ultra-light crisp button click. */
  public playClick(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
    gain.gain.setValueAtTime(this.scaled(0.065), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Dramatic low brass swell when entering a Legendary Boss arena. */
  public playBossIntro(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [110, 164.81, 220];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.98, now + i * 0.04);
      osc.frequency.linearRampToValueAtTime(f, now + 0.35);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(680, now + 0.38);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.85);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.scaled(0.08), now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.96);
    });
  }

  /** Crisp impact hit sound when an escaping arrow strikes the Boss. */
  public playBossHit(combo: number): void {
    this.playSlideOut(combo);
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.08;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(this.scaled(0.18), now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Metallic shield clang when an arrow hits a moving obstacle. */
  public playShieldClang(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [420, 668, 912].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.18);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(880, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(this.scaled(0.11), now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  /** Epic triumphant orchestral fanfare when defeating a Legendary Boss! */
  public playBossDefeat(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((freq, i) => {
      const start = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i >= 4 ? 'triangle' : 'sawtooth';

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(i >= 4 ? 2600 : 1200, start);

      osc.frequency.setValueAtTime(freq, start);
      const dur = i === fanfare.length - 1 ? 0.95 : 0.42;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(i >= 4 ? 0.14 : 0.085), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  }

  /** Sparkling high crystalline chime for earning diamonds. */
  public playDiamond(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((freq, i) => {
      const start = now + i * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(0.11), start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /** Joyful gift-claim reward chime (or grand celebration fanfare on Day 7 Mega). */
  public playDailyClaim(isMega = false): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = isMega
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
      : [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((freq, i) => {
      const start = now + i * (isMega ? 0.07 : 0.06);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i >= notes.length - 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      const dur = i === notes.length - 1 ? (isMega ? 0.9 : 0.55) : 0.3;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(isMega ? 0.145 : 0.125), start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  }

  /** Gleaming jewel chord when unlocking a new premium arrow skin. */
  public playSkinUnlock(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 987.77, 1318.51];
    chord.forEach((freq, i) => {
      const start = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(0.11), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.62);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.66);
    });
  }

  /** Crisp glossy click-chime when equipping a skin. */
  public playEquip(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const start = now + i * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(this.scaled(0.09), start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.16);
    });
  }
}

export const soundEngine = new SoundEngine();

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported browsers
    }
  }
}
