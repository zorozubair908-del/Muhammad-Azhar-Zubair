import { MusicMood } from "../film/tributeData";

// D Hijaz / Maqam scale frequencies (Hz) for emotional Middle-Eastern / devotional atmosphere
const MOOD_CHORDS: Record<MusicMood, number[]> = {
  reverent: [73.42, 110.0, 146.83, 220.0, 277.18], // D2, A2, D3, A3, C#4
  contemplative: [73.42, 110.0, 146.83, 174.61, 233.08], // D2, A2, D3, F3, Bb3
  heroic: [73.42, 110.0, 146.83, 185.0, 220.0], // D2, A2, D3, F#3, A3
  elegiac: [65.41, 98.0, 146.83, 155.56, 220.0], // C2, G2, D3, Eb3, A3
};

const MELODY_NOTES_HIJAZ = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33];

export interface MixerLevels {
  music: number; // 0..1
  ambience: number; // 0..1
  voiceover: number; // 0..1
  muted: boolean;
}

export class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  private droneOscs: OscillatorNode[] = [];
  private droneGains: GainNode[] = [];
  private droneFilter: BiquadFilterNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;

  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private voiceBufferCache = new Map<string, AudioBuffer>();

  private pulseInterval: number | null = null;
  private melodyInterval: number | null = null;
  private currentMood: MusicMood = "reverent";
  private isPlaying = false;
  private levels: MixerLevels = {
    music: 0.72,
    ambience: 0.45,
    voiceover: 0.95,
    muted: false,
  };

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.levels.muted ? 0 : 0.9;

    const duckGain = ctx.createGain();
    duckGain.gain.value = 1.0;

    const musicBus = ctx.createGain();
    musicBus.gain.value = this.levels.music;

    const ambienceBus = ctx.createGain();
    ambienceBus.gain.value = this.levels.ambience;

    const voiceBus = ctx.createGain();
    voiceBus.gain.value = this.levels.voiceover;

    // Clean dry path for narrator voiceover (zero echo/reverb) with gentle 75Hz rumble cleanup
    const voiceHighPass = ctx.createBiquadFilter();
    voiceHighPass.type = "highpass";
    voiceHighPass.frequency.value = 75;

    // Subtle soft warmth delay strictly for music chimes (never attached to voiceBus)
    const musicDelay = ctx.createDelay(1.0);
    musicDelay.delayTime.value = 0.32;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.16;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 1100;

    musicDelay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(musicDelay);
    delayFilter.connect(duckGain);

    musicBus.connect(duckGain);
    musicBus.connect(musicDelay);
    duckGain.connect(compressor);
    ambienceBus.connect(duckGain);
    voiceBus.connect(voiceHighPass);
    voiceHighPass.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const streamDest = ctx.createMediaStreamDestination();
    masterGain.connect(streamDest);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.musicBus = musicBus;
    this.duckGain = duckGain;
    this.ambienceBus = ambienceBus;
    this.voiceBus = voiceBus;
    this.streamDest = streamDest;

    this.setupDroneBed(ctx, musicBus);
    this.setupWindAmbience(ctx, ambienceBus);

    return ctx;
  }

  private setupDroneBed(ctx: AudioContext, dest: AudioNode) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 460;
    filter.Q.value = 1.1;
    filter.connect(dest);
    this.droneFilter = filter;

    // Subtle filter breath LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const freqs = MOOD_CHORDS[this.currentMood];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 2 ? "sine" : "triangle";
      osc.frequency.value = f;
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 4;

      const g = ctx.createGain();
      g.gain.value = 0;
      osc.connect(g);
      g.connect(filter);
      osc.start();

      this.droneOscs.push(osc);
      this.droneGains.push(g);
    });
  }

  private setupWindAmbience(ctx: AudioContext, dest: AudioNode) {
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.14;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    const g = ctx.createGain();
    g.gain.value = 0;

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start();

    this.noiseSource = src;
    // Store gain on node via property-free reference by connecting to ambienceBus directly
    g.gain.setTargetAtTime(0.35, ctx.currentTime, 0.5);
  }

  public getAudioStream(): MediaStream | null {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    return this.streamDest?.stream ?? null;
  }

  public setLevels(next: Partial<MixerLevels>) {
    this.levels = { ...this.levels, ...next };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.levels.muted ? 0 : 0.9, now, 0.08);
    }
    if (this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.levels.music, now, 0.08);
    }
    if (this.ambienceBus) {
      this.ambienceBus.gain.setTargetAtTime(this.levels.ambience, now, 0.08);
    }
    if (this.voiceBus) {
      this.voiceBus.gain.setTargetAtTime(this.levels.voiceover, now, 0.08);
    }
  }

  public getLevels(): MixerLevels {
    return { ...this.levels };
  }

  public setMood(mood: MusicMood) {
    if (this.currentMood === mood && this.ctx) return;
    this.currentMood = mood;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = MOOD_CHORDS[mood];
    this.droneOscs.forEach((osc, i) => {
      if (freqs[i]) {
        osc.frequency.setTargetAtTime(freqs[i], now, 1.2);
      }
    });
    if (this.droneFilter) {
      const cutoff = mood === "heroic" ? 680 : mood === "elegiac" ? 390 : 480;
      this.droneFilter.frequency.setTargetAtTime(cutoff, now, 1.0);
    }
  }

  public playTransitionChime() {
    if (!this.isPlaying || !this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const freqs = [293.66, 440.0];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.musicBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.032, now + i * 0.16 + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 2.2);
      osc.connect(g);
      g.connect(this.musicBus);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 2.3);
    });
  }

  private triggerMelodicPhrase() {
    if (!this.isPlaying || !this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const note =
      MELODY_NOTES_HIJAZ[Math.floor(Math.random() * MELODY_NOTES_HIJAZ.length)];

    // Warm bowed ney/cello-like harmonic voice
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(note, now);
    osc.frequency.exponentialRampToValueAtTime(note * 1.002, now + 2.0);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 720;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.036, now + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 4.6);
  }

  private triggerFrameDrumPulse() {
    if (!this.isPlaying || !this.ctx || !this.musicBus) return;
    if (this.currentMood !== "heroic" && this.currentMood !== "reverent") return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.26);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(
      this.currentMood === "heroic" ? 0.14 : 0.07,
      now + 0.015
    );
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public start() {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    this.isPlaying = true;
    const now = ctx.currentTime;
    const baseVols = [0.16, 0.12, 0.1, 0.07, 0.055];
    this.droneGains.forEach((g, idx) => {
      g.gain.setTargetAtTime(baseVols[idx] ?? 0.05, now, 0.8);
    });

    if (this.melodyInterval === null) {
      this.triggerMelodicPhrase();
      this.melodyInterval = window.setInterval(() => this.triggerMelodicPhrase(), 4200);
    }
    if (this.pulseInterval === null) {
      this.pulseInterval = window.setInterval(() => this.triggerFrameDrumPulse(), 2200);
    }
  }

  public pause() {
    this.isPlaying = false;
    this.stopVoiceover();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.droneGains.forEach((g) => {
      g.gain.setTargetAtTime(0, now, 0.35);
    });
    if (this.melodyInterval !== null) {
      clearInterval(this.melodyInterval);
      this.melodyInterval = null;
    }
    if (this.pulseInterval !== null) {
      clearInterval(this.pulseInterval);
      this.pulseInterval = null;
    }
  }

  public stopVoiceover() {
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
      } catch {
        // already stopped
      }
      this.activeVoiceSource.disconnect();
      this.activeVoiceSource = null;
    }
    if (this.ctx && this.duckGain) {
      this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.3);
    }
  }

  public async decodeAndCacheVoiceover(key: string, base64Wav: string): Promise<AudioBuffer> {
    const existing = this.voiceBufferCache.get(key);
    if (existing) return existing;

    const ctx = this.ensureContext();
    const binaryString = atob(base64Wav);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
    this.voiceBufferCache.set(key, decoded);
    return decoded;
  }

  public hasCachedVoiceover(key: string): boolean {
    return this.voiceBufferCache.has(key);
  }

  public playCachedVoiceover(key: string, chapterLocalSec = 0, leadInSec = 0.5) {
    const buffer = this.voiceBufferCache.get(key);
    if (!buffer || !this.ctx || !this.voiceBus) return;
    const audioOffset = chapterLocalSec - leadInSec;
    if (audioOffset >= buffer.duration) {
      this.stopVoiceover();
      return;
    }

    this.stopVoiceover();
    const ctx = this.ctx;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.voiceBus);

    const startDelay = audioOffset < 0 ? -audioOffset : 0;
    const bufferStart = Math.max(0, audioOffset);

    // Smoothly duck music under narrator without abrupt jump
    if (this.duckGain) {
      this.duckGain.gain.setTargetAtTime(0.24, ctx.currentTime + startDelay, 0.35);
    }

    src.onended = () => {
      if (this.activeVoiceSource === src) {
        this.activeVoiceSource = null;
        if (this.ctx && this.duckGain) {
          this.duckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.55);
        }
      }
    };

    src.start(ctx.currentTime + startDelay, bufferStart);
    this.activeVoiceSource = src;
  }

  public dispose() {
    this.pause();
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
      } catch {
        // ignore
      }
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
