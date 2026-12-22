import { GameSettings, PlayerZone, WeatherType } from '../types';

export class MefakAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: GameSettings;
  private currentZone: PlayerZone = 'street';
  private currentWeather: WeatherType = 'sunny';
  private ambienceTimer = 0;
  private musicTimer = 0;
  private musicStep = 0;
  private unlocked = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  // Gentle oud-inspired Hijaz motif frequencies (D4, Eb4, F#4, G4, A4, Bb4, C#5, D5)
  private readonly hijazScale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33];
  private readonly motif = [0, 2, 3, 4, 3, 2, 1, 0, -1, 4, 5, 4, 3, 2, 1, 0];

  constructor(settings: GameSettings) {
    this.settings = settings;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.ambienceGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.ambienceGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Shared white/pink-ish noise buffer
      const length = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.6;
      }

      this.applyVolumes();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.applyVolumes();
  }

  public setEnvironment(zone: PlayerZone, weather: WeatherType): void {
    this.currentZone = zone;
    this.currentWeather = weather;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambienceGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const muteFactor = this.settings.muted ? 0 : 1;
    this.masterGain.gain.setTargetAtTime(this.settings.masterVolume * muteFactor, now, 0.08);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.16, now, 0.08);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambienceVolume * 0.3, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.45, now, 0.05);
  }

  public tick(dt: number, isPlaying: boolean): void {
    if (!this.unlocked || !this.ctx || this.ctx.state !== 'running' || this.settings.muted) return;

    this.ambienceTimer -= dt;
    if (this.ambienceTimer <= 0) {
      this.playLocationAmbienceBurst();
      this.ambienceTimer = 1.6 + Math.random() * 2.8;
    }

    if (isPlaying) {
      this.musicTimer -= dt;
      if (this.musicTimer <= 0) {
        this.playSoftOudNote();
        this.musicTimer = this.currentZone === 'ahwa' ? 0.55 : 1.05;
      }
    }
  }

  private playSoftOudNote(): void {
    if (!this.ctx || !this.musicGain) return;
    const degree = this.motif[this.musicStep % this.motif.length];
    this.musicStep++;
    if (degree < 0) return;

    const now = this.ctx.currentTime;
    const freq = this.hijazScale[degree] * (this.currentZone === 'workshop' ? 0.5 : 1);
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.85);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.0);
    osc2.stop(now + 1.0);
  }

  private playLocationAmbienceBurst(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Rain wash when raining outdoors
    if (this.currentWeather === 'rainy') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(this.currentZone === 'street' ? 1800 : 850, now);
      bp.Q.value = 0.7;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(this.currentZone === 'street' ? 0.22 : 0.08, now + 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.ambienceGain);
      src.start(now);
      src.stop(now + 2.0);
    }

    if (this.currentZone === 'street' || this.currentZone === 'ahwa') {
      const roll = Math.random();
      if (roll < 0.22) {
        // Distant Cairo car horn (double toot)
        const base = 360 + Math.random() * 110;
        this.playHornToot(base, now, 0.14);
        if (Math.random() < 0.55) {
          this.playHornToot(base * 1.02, now + 0.21, 0.18);
        }
      } else if (roll < 0.5) {
        // Bird chirp / breeze
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2200 + Math.random() * 600, now);
        osc.frequency.exponentialRampToValueAtTime(2950 + Math.random() * 500, now + 0.12);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.04, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (this.currentZone === 'ahwa') {
        // Subtle spoon stirring tea glass clink
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2900 + Math.random() * 400, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.06, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g);
        g.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.14);
      } else {
        // Soft passing vehicle rumble
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(240, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.6);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
        src.connect(lp);
        lp.connect(g);
        g.connect(this.ambienceGain);
        src.start(now);
        src.stop(now + 1.9);
      }
    } else if (this.currentZone === 'workshop') {
      // Soft fluorescent/soldering hum
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(100, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.03, now + 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(now);
      osc.stop(now + 1.7);
    }
  }

  private playHornToot(freq: number, startTime: number, dur: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, startTime);
    o2.frequency.setValueAtTime(freq * 1.25, startTime);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, startTime);
    filter.Q.value = 1.6;
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(0.045, startTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    o1.connect(filter);
    o2.connect(filter);
    filter.connect(g);
    g.connect(this.ambienceGain);
    o1.start(startTime);
    o2.start(startTime);
    o1.stop(startTime + dur + 0.02);
    o2.stop(startTime + dur + 0.02);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(this.currentZone === 'street' ? 420 : 280, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.1);
  }

  public playSfx(
    kind:
      | 'click'
      | 'coin'
      | 'error'
      | 'door'
      | 'switch'
      | 'fridge'
      | 'sizzle'
      | 'drink'
      | 'eat'
      | 'screw'
      | 'wire'
      | 'cover'
      | 'multimeter'
      | 'solder'
      | 'radio_on'
      | 'radio_static'
      | 'success'
      | 'horn'
      | 'engine_start'
      | 'engine_stop'
      | 'blinker'
      | 'bike_bell'
  ): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.settings.muted) return;
    const now = this.ctx.currentTime;

    switch (kind) {
      case 'click': {
        this.tone(740, 'triangle', 0.05, 0.16, now, 520);
        break;
      }
      case 'switch': {
        this.tone(1100, 'square', 0.03, 0.14, now, 620);
        this.tone(420, 'square', 0.025, 0.1, now + 0.03, 300);
        break;
      }
      case 'door': {
        this.tone(130, 'sawtooth', 0.18, 0.18, now, 95);
        this.noiseBurst(280, 0.16, 0.14, now);
        break;
      }
      case 'fridge': {
        this.noiseBurst(520, 0.25, 0.18, now);
        this.tone(180, 'sine', 0.28, 0.12, now, 120);
        break;
      }
      case 'sizzle': {
        this.noiseBurst(3200, 0.65, 0.16, now, 'highpass');
        break;
      }
      case 'drink': {
        this.tone(460, 'sine', 0.09, 0.18, now, 720);
        this.tone(540, 'sine', 0.09, 0.18, now + 0.12, 820);
        break;
      }
      case 'eat': {
        this.noiseBurst(900, 0.11, 0.16, now);
        this.noiseBurst(1100, 0.1, 0.14, now + 0.16);
        break;
      }
      case 'coin': {
        this.tone(987, 'sine', 0.12, 0.24, now);
        this.tone(1318, 'sine', 0.24, 0.22, now + 0.07);
        break;
      }
      case 'error': {
        this.tone(240, 'sawtooth', 0.14, 0.18, now, 190);
        this.tone(180, 'sawtooth', 0.18, 0.16, now + 0.1, 140);
        break;
      }
      case 'screw': {
        // Metallic ratchet clicks
        for (let i = 0; i < 4; i++) {
          this.tone(1450 + i * 90, 'square', 0.025, 0.12, now + i * 0.055, 920);
        }
        break;
      }
      case 'wire': {
        this.tone(620, 'triangle', 0.08, 0.2, now, 280);
        this.noiseBurst(2100, 0.06, 0.12, now);
        break;
      }
      case 'cover': {
        this.tone(210, 'triangle', 0.14, 0.22, now, 110);
        this.noiseBurst(640, 0.12, 0.14, now);
        break;
      }
      case 'multimeter': {
        this.tone(2050, 'sine', 0.26, 0.22, now);
        break;
      }
      case 'solder': {
        this.noiseBurst(3800, 0.42, 0.2, now, 'highpass');
        this.tone(520, 'sine', 0.12, 0.08, now + 0.15, 780);
        break;
      }
      case 'radio_static': {
        this.noiseBurst(1600, 0.55, 0.24, now);
        break;
      }
      case 'radio_on': {
        // Warm vintage chord + radio click
        this.tone(900, 'square', 0.03, 0.15, now, 420);
        this.tone(293.66, 'triangle', 0.45, 0.2, now + 0.08);
        this.tone(369.99, 'triangle', 0.45, 0.18, now + 0.14);
        this.tone(440.0, 'triangle', 0.55, 0.2, now + 0.2);
        this.tone(587.33, 'sine', 0.65, 0.16, now + 0.28);
        break;
      }
      case 'success': {
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((n, idx) => this.tone(n, 'triangle', 0.24, 0.22, now + idx * 0.08));
        break;
      }
      case 'horn': {
        // Punchy dual-tone Egyptian street horn
        this.tone(392, 'sawtooth', 0.22, 0.2, now);
        this.tone(493.88, 'sawtooth', 0.22, 0.16, now);
        break;
      }
      case 'engine_start': {
        this.noiseBurst(260, 0.35, 0.2, now);
        this.tone(68, 'sawtooth', 0.18, 0.22, now, 118);
        this.tone(112, 'sawtooth', 0.32, 0.2, now + 0.16, 86);
        break;
      }
      case 'engine_stop': {
        this.tone(92, 'sawtooth', 0.28, 0.16, now, 38);
        break;
      }
      case 'blinker': {
        this.tone(1320, 'square', 0.022, 0.07, now, 980);
        break;
      }
      case 'bike_bell': {
        this.tone(2480, 'sine', 0.26, 0.22, now);
        this.tone(2960, 'sine', 0.22, 0.14, now + 0.09);
        break;
      }
    }
  }

  public updateEngineSound(
    vehicleType: 'car' | 'motorcycle' | 'bicycle' | null,
    engineOn: boolean,
    speedRatio: number
  ): void {
    if (!this.ctx || !this.sfxGain || !this.unlocked) return;
    const active = vehicleType !== null && vehicleType !== 'bicycle' && engineOn && !this.settings.muted;
    const now = this.ctx.currentTime;

    if (!active) {
      if (this.engineGain) {
        this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      return;
    }

    if (!this.engineOsc || !this.engineGain || !this.engineFilter) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineFilter.type = 'lowpass';
      this.engineFilter.Q.value = 2.2;
      this.engineGain.gain.value = 0.0001;
      this.engineOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);
      this.engineOsc.start(now);
    }

    const baseFreq = vehicleType === 'motorcycle' ? 76 : 48;
    const targetFreq = baseFreq + Math.min(1, Math.max(0, speedRatio)) * (vehicleType === 'motorcycle' ? 148 : 88);
    const targetCutoff = vehicleType === 'motorcycle' ? 520 + speedRatio * 900 : 280 + speedRatio * 560;
    const targetVol = 0.09 + Math.min(1, speedRatio) * 0.09;

    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.1);
  }

  public speakLine(text: string, lang: 'ar-eg' | 'en'): void {
    if (this.settings.muted || this.settings.voiceVolume < 0.05) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'ar-eg' ? 'ar-EG' : 'en-US';
      u.volume = Math.min(1, this.settings.masterVolume * this.settings.voiceVolume);
      u.rate = lang === 'ar-eg' ? 1.0 : 1.05;
      window.speechSynthesis.speak(u);
    } catch {
      // Safe silent fallback on browsers without TTS voices
    }
  }

  public playMultimeterBeep(kind: 'contact' | 'continuity' | 'fault' = 'contact'): void {
    if (!this.ctx || !this.sfxGain || !this.unlocked || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (kind === 'continuity') {
      // Crisp digital continuity buzzer chirp
      this.tone(2420, 'square', 0.14, 0.06, now);
    } else if (kind === 'fault') {
      // Distinct short double low warning beep for shorted/faulty reading
      this.tone(1180, 'triangle', 0.08, 0.11, now);
      this.tone(860, 'triangle', 0.12, 0.12, now + 0.1);
    } else {
      // Clean single high contact confirmation beep
      this.tone(2050, 'sine', 0.075, 0.09, now);
    }
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    amp: number,
    startTime: number,
    endFreq?: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + dur);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(amp, startTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private noiseBurst(
    freq: number,
    dur: number,
    amp: number,
    startTime: number,
    type: BiquadFilterType = 'bandpass'
  ): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, startTime);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(amp, startTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}
