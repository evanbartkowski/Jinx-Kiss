/**
 * Web Audio API synthesizer for Jinx Kiss
 * Generates dynamic sound effects and ambient procedural chill music without external audio files or latency.
 */

export interface AudioSettings {
  masterVolume: number; // 0 - 1
  sfxVolume: number;    // 0 - 1
  musicVolume: number;  // 0 - 1
  isMuted: boolean;
  isMusicEnabled: boolean;
}

const SETTINGS_KEY = 'jinx_audio_settings_v2';

let audioCtx: AudioContext | null = null;
let musicGainNode: GainNode | null = null;
let sfxGainNode: GainNode | null = null;
let masterGainNode: GainNode | null = null;
let ambientMusicInterval: number | null = null;
let activeMusicOscillators: OscillatorNode[] = [];
let samplesPreloadStarted = false;
let activeWheelSpinSource: AudioBufferSourceNode | null = null;
let activeShuffleSource: AudioBufferSourceNode | null = null;
let lastPoolIndex: Record<string, number> = {};

const decodedSampleCache = new Map<string, AudioBuffer>();
const pendingSampleLoads = new Map<string, Promise<AudioBuffer | null>>();

const SFX_FILES = {
  cardFlip: ['/sfx/card-flip-1.mp3', '/sfx/card-flip-2.mp3'],
  shuffle: ['/sfx/card-shuffle.mp3'],
  success: ['/sfx/success-bell-applause.mp3'],
  whoosh: ['/sfx/whoosh-1.mp3', '/sfx/whoosh-2.mp3'],
  voteSubmit: ['/sfx/vote-submit.mp3'],
  voteReveal: ['/sfx/vote-reveal-roll.mp3'],
  mystery: ['/sfx/mystery-reveal.mp3', '/sfx/mystery-cosmic.mp3'],
  wheelSpin: ['/sfx/wheel-spin.mp3'],
  rareCard: ['/sfx/rare-card.mp3', '/sfx/rare-card-bell.mp3'],
  legendaryCard: ['/sfx/legendary-card.mp3'],
  levelUp: ['/sfx/level-up.mp3'],
  gameStart: ['/sfx/game-start.mp3'],
  gameSelect: ['/sfx/game-select.mp3'],
  buzzer: ['/sfx/buzzer.mp3'],
} as const;

const ALL_SFX_URLS = Array.from(new Set(Object.values(SFX_FILES).flat()));

function loadSample(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  if (decodedSampleCache.has(url)) {
    return Promise.resolve(decodedSampleCache.get(url)!);
  }
  const existing = pendingSampleLoads.get(url);
  if (existing) return existing;

  if (typeof fetch !== 'function') return Promise.resolve(null);

  const loadPromise = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
    .then((buffer) => {
      if (buffer) decodedSampleCache.set(url, buffer);
      return buffer;
    })
    .catch(() => null)
    .finally(() => {
      pendingSampleLoads.delete(url);
    });

  pendingSampleLoads.set(url, loadPromise);
  return loadPromise;
}

function preloadSfxSamples(ctx: AudioContext) {
  if (samplesPreloadStarted) return;
  samplesPreloadStarted = true;
  for (const url of ALL_SFX_URLS) {
    void loadSample(ctx, url);
  }
}

function pickFromPool(poolKey: string, urls: readonly string[]): string {
  if (urls.length <= 1) return urls[0];
  const prev = lastPoolIndex[poolKey];
  let idx = Math.floor(Math.random() * urls.length);
  if (idx === prev) idx = (idx + 1) % urls.length;
  lastPoolIndex[poolKey] = idx;
  return urls[idx];
}

function playDecodedSample(
  ctx: AudioContext,
  poolKey: string,
  urls: readonly string[],
  options: {
    gain?: number;
    pitchJitter?: number;
    gainJitter?: number;
    trackAs?: 'wheel' | 'shuffle';
  } = {}
): boolean {
  if (!sfxGainNode) return false;
  const url = pickFromPool(poolKey, urls);
  const buffer = decodedSampleCache.get(url);
  if (!buffer) {
    void loadSample(ctx, url);
    return false;
  }

  try {
    if (options.trackAs === 'wheel' && activeWheelSpinSource) {
      try {
        activeWheelSpinSource.stop();
        activeWheelSpinSource.disconnect();
      } catch {}
      activeWheelSpinSource = null;
    }
    if (options.trackAs === 'shuffle' && activeShuffleSource) {
      try {
        activeShuffleSource.stop();
        activeShuffleSource.disconnect();
      } catch {}
      activeShuffleSource = null;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const pitchJitter = options.pitchJitter ?? 0;
    if (pitchJitter > 0) {
      source.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
    }

    const gainNode = ctx.createGain();
    const baseGain = options.gain ?? 0.5;
    const gainJitter = options.gainJitter ?? 0;
    gainNode.gain.value = Math.max(
      0.05,
      baseGain + (gainJitter > 0 ? (Math.random() * 2 - 1) * gainJitter : 0)
    );

    source.connect(gainNode);
    gainNode.connect(sfxGainNode);

    source.onended = () => {
      try {
        source.disconnect();
        gainNode.disconnect();
      } catch {}
      if (activeWheelSpinSource === source) activeWheelSpinSource = null;
      if (activeShuffleSource === source) activeShuffleSource = null;
    };

    if (options.trackAs === 'wheel') activeWheelSpinSource = source;
    if (options.trackAs === 'shuffle') activeShuffleSource = source;

    source.start(0);
    return true;
  } catch {
    return false;
  }
}

let settings: AudioSettings = {
  masterVolume: 0.8,
  sfxVolume: 0.8,
  musicVolume: 0.4,
  isMuted: false,
  isMusicEnabled: false,
};

// Initialize settings from localStorage
if (typeof window !== 'undefined') {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      settings = { ...settings, ...JSON.parse(saved) };
    }
  } catch {
    // fallback
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }

  if (audioCtx) {
    if (!masterGainNode) {
      masterGainNode = audioCtx.createGain();
      masterGainNode.gain.setValueAtTime(
        settings.isMuted ? 0 : settings.masterVolume,
        audioCtx.currentTime
      );
      masterGainNode.connect(audioCtx.destination);
    }
    if (!sfxGainNode) {
      sfxGainNode = audioCtx.createGain();
      sfxGainNode.gain.setValueAtTime(settings.sfxVolume, audioCtx.currentTime);
      sfxGainNode.connect(masterGainNode);
    }
    if (!musicGainNode) {
      musicGainNode = audioCtx.createGain();
      musicGainNode.gain.setValueAtTime(settings.musicVolume, audioCtx.currentTime);
      musicGainNode.connect(masterGainNode);
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    preloadSfxSamples(audioCtx);
  }

  return audioCtx;
}

function cleanupNode(osc: OscillatorNode, ...extraNodes: (AudioNode | null | undefined)[]) {
  const cleanup = () => {
    try {
      osc.disconnect();
    } catch {}
    for (const node of extraNodes) {
      if (node) {
        try {
          node.disconnect();
        } catch {}
      }
    }
  };
  osc.onended = cleanup;
}

export const soundEffects = {
  getSettings(): AudioSettings {
    return { ...settings };
  },

  isMuted(): boolean {
    return settings.isMuted;
  },

  setMasterVolume(val: number) {
    settings.masterVolume = Math.max(0, Math.min(1, val));
    if (masterGainNode && audioCtx) {
      masterGainNode.gain.setValueAtTime(
        settings.isMuted ? 0 : settings.masterVolume,
        audioCtx.currentTime
      );
    }
    saveSettings();
  },

  setSfxVolume(val: number) {
    settings.sfxVolume = Math.max(0, Math.min(1, val));
    if (sfxGainNode && audioCtx) {
      sfxGainNode.gain.setValueAtTime(settings.sfxVolume, audioCtx.currentTime);
    }
    saveSettings();
  },

  setMusicVolume(val: number) {
    settings.musicVolume = Math.max(0, Math.min(1, val));
    if (musicGainNode && audioCtx) {
      musicGainNode.gain.setValueAtTime(settings.musicVolume, audioCtx.currentTime);
    }
    saveSettings();
  },

  setMuted(muted: boolean) {
    settings.isMuted = muted;
    if (masterGainNode && audioCtx) {
      masterGainNode.gain.setValueAtTime(
        muted ? 0 : settings.masterVolume,
        audioCtx.currentTime
      );
    }
    saveSettings();
  },

  toggleMute(): boolean {
    const next = !settings.isMuted;
    this.setMuted(next);
    return next;
  },

  /**
   * Crisp, physical card flip with textured air swoosh & subtle felt snap
   */
  playCardFlip() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'cardFlip', SFX_FILES.cardFlip, { gain: 0.55, pitchJitter: 0.04, gainJitter: 0.05 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      
      // Resonant air swoosh
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(350, now + 0.14);
      filter.Q.setValueAtTime(1.8, now);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.14);
      cleanupNode(osc, filter, gain);

      // Micro card snap transient
      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = 'sine';
      snapOsc.frequency.setValueAtTime(1800, now + 0.01);
      snapOsc.frequency.exponentialRampToValueAtTime(220, now + 0.04);
      snapGain.gain.setValueAtTime(0.12, now + 0.01);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      snapOsc.connect(snapGain);
      snapGain.connect(sfxGainNode);
      snapOsc.start(now + 0.01);
      snapOsc.stop(now + 0.04);
      cleanupNode(snapOsc, snapGain);
    } catch {
      // autoplay fallback
    }
  },

  /**
   * High-tech neon tactile button click
   */
  playClick() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.045);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      osc.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.045);
      cleanupNode(osc, gain);
    } catch {
      // ignore
    }
  },

  /**
   * Mechanical or casino wheel tick
   */
  playTick() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(820, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.028);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      osc.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.028);
    } catch {
      // ignore
    }
  },

  /**
   * Alias for wheel tick sound
   */
  playWheelTick() {
    this.playTick();
  },

  /**
   * Play continuous slowing ratchet sound while a spinning wheel runs.
   * Returns true if the MP3 track started playing (so caller can skip per-slice synth ticks).
   */
  playWheelSpin(): boolean {
    if (settings.isMuted) return false;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return false;
    return playDecodedSample(ctx, 'wheelSpin', SFX_FILES.wheelSpin, { gain: 0.45, trackAs: 'wheel' });
  },

  stopWheelSpin() {
    if (!activeWheelSpinSource) return;
    try {
      activeWheelSpinSource.stop();
      activeWheelSpinSource.disconnect();
    } catch {}
    activeWheelSpinSource = null;
  },

  /**
   * Rich physical deck shuffle sound: multi-stage card flutter and felt riffle
   */
  playShuffle() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'shuffle', SFX_FILES.shuffle, { gain: 0.55, trackAs: 'shuffle' })) {
      return;
    }
    const outNode = sfxGainNode;

    try {
      const now = ctx.currentTime;

      // 4 quick flutter ripples to simulate riffle shuffle
      [0, 0.045, 0.09, 0.135].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900 + idx * 120, now + offset);
        filter.frequency.exponentialRampToValueAtTime(320, now + offset + 0.06);
        filter.Q.setValueAtTime(2.2, now + offset);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(380 + idx * 40, now + offset);
        osc.frequency.exponentialRampToValueAtTime(140, now + offset + 0.06);

        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.18, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(outNode);

        osc.start(now + offset);
        osc.stop(now + offset + 0.06);
      });

      // Concluding deck tap
      const tapOsc = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tapOsc.type = 'sine';
      tapOsc.frequency.setValueAtTime(220, now + 0.19);
      tapOsc.frequency.exponentialRampToValueAtTime(80, now + 0.26);
      tapGain.gain.setValueAtTime(0.2, now + 0.19);
      tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      tapOsc.connect(tapGain);
      tapGain.connect(outNode);
      tapOsc.start(now + 0.19);
      tapOsc.stop(now + 0.26);
    } catch {
      // ignore
    }
  },

  /**
   * Energetic, celebratory game launch chime
   */
  playGameStart() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'gameStart', SFX_FILES.gameStart, { gain: 0.48 })) {
      return;
    }
    const outNode = sfxGainNode;

    try {
      const now = ctx.currentTime;
      // Ascending major arpeggio: C4, E4, G4, C5, E5
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);

        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.linearRampToValueAtTime(0.22, now + idx * 0.055 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.28);

        osc.connect(gain);
        gain.connect(outNode);

        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.28);
        cleanupNode(osc, gain);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Dynamic, tactile sound effect played when clicking a game to play
   */
  playGameSelect(gameId?: string) {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'gameSelect', SFX_FILES.gameSelect, { gain: 0.44, pitchJitter: 0.03 })) {
      return;
    }
    const outNode = sfxGainNode;

    try {
      const now = ctx.currentTime;

      // 1. Tactile punch transient
      const punchOsc = ctx.createOscillator();
      const punchGain = ctx.createGain();
      punchOsc.type = 'sine';
      punchOsc.frequency.setValueAtTime(180, now);
      punchOsc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
      punchGain.gain.setValueAtTime(0.22, now);
      punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      punchOsc.connect(punchGain);
      punchGain.connect(outNode);
      punchOsc.start(now);
      punchOsc.stop(now + 0.06);
      cleanupNode(punchOsc, punchGain);

      // 2. Game-customized harmonic chime frequencies
      let freqs = [523.25, 659.25, 783.99]; // C5, E5, G5 default cheerful triad
      if (gameId === 'chaos-mix') {
        freqs = [440.00, 554.37, 659.25, 880.00]; // A4, C#5, E5, A5 vibrant chord
      } else if (gameId === 'dare-roulette') {
        freqs = [587.33, 739.99, 880.00]; // D5, F#5, A5 energetic high spin
      } else if (gameId === 'truth-or-dare' || gameId === 'truth-or-sip') {
        freqs = [493.88, 622.25, 739.99, 987.77]; // B4, D#5, F#5, B5 electric neon
      } else if (gameId === 'red-flag-green-flag') {
        freqs = [392.00, 523.25, 659.25]; // G4, C5, E5 dual tone balance
      } else if (gameId === 'hot-takes' || gameId === 'hot-seat') {
        freqs = [466.16, 587.33, 698.46]; // Bb4, D5, F5 fiery brass-like
      }

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.02 + idx * 0.04);

        gain.gain.setValueAtTime(0.001, now + 0.02 + idx * 0.04);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.02 + idx * 0.04 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02 + idx * 0.04 + 0.22);

        osc.connect(gain);
        gain.connect(outNode);

        osc.start(now + 0.02 + idx * 0.04);
        osc.stop(now + 0.02 + idx * 0.04 + 0.22);
        cleanupNode(osc, gain);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Cinematic impact whoosh for intense/unhinged prompt reveals
   */
  playImpactWhoosh() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'whoosh', SFX_FILES.whoosh, { gain: 0.45, pitchJitter: 0.04 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, now);
      filter.frequency.exponentialRampToValueAtTime(80, now + 0.35);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.35);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // ignore
    }
  },

  /**
   * Soft rhythmic timer warning chime
   */
  playTimerBeep() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // ignore
    }
  },

  /**
   * Success / fanfare
   */
  playSuccess() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'success', SFX_FILES.success, { gain: 0.5 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        gain.gain.setValueAtTime(0.001, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.32);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.32);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Celebration alias
   */
  playCelebration() {
    this.playSuccess();
  },

  /**
   * Rare / Epic card shimmer
   */
  playRareCard() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'rareCard', SFX_FILES.rareCard, { gain: 0.5 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const chord = [440, 554.37, 659.25, 830.61, 1108.73]; // A4, C#5, E5, G#5, C#6
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);

        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.06 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.7);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.7);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Legendary card fanfare: deep sub rumble + soaring golden chords + ascending sparkling celestial chimes
   */
  playLegendaryCard() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'legendaryCard', SFX_FILES.legendaryCard, { gain: 0.58 })) {
      return;
    }

    try {
      const now = ctx.currentTime;

      // 1. Deep sub impact rumble
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(75, now);
      subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.9);
      subGain.gain.setValueAtTime(0.4, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      subOsc.connect(subGain);
      subGain.connect(sfxGainNode);
      subOsc.start(now);
      subOsc.stop(now + 0.9);

      // 2. Golden major power chords (E4, A4, C#5, E5, A5, C#6, E6)
      const chord = [329.63, 440, 554.37, 659.25, 880, 1108.73, 1318.51];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);

        gain.gain.setValueAtTime(0.001, now + idx * 0.04);
        gain.gain.linearRampToValueAtTime(0.22, now + idx * 0.04 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 1.4);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 1.4);
      });

      // 3. Ascending sparkling celestial chime sparkles (high crystalline harmonics)
      const chimes = [1318.5, 1648.1, 1975.5, 2217.4, 2637.0, 3136.0, 3520.0];
      chimes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.15 + idx * 0.05);

        gain.gain.setValueAtTime(0.001, now + 0.15 + idx * 0.05);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.15 + idx * 0.05 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15 + idx * 0.05 + 0.6);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + 0.15 + idx * 0.05);
        osc.stop(now + 0.15 + idx * 0.05 + 0.6);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Voting submit confirmation ping
   */
  playVoteSubmit() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'voteSubmit', SFX_FILES.voteSubmit, { gain: 0.48, pitchJitter: 0.02 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // ignore
    }
  },

  /**
   * Voting result reveal drumroll ramp + chime
   */
  playVoteReveal() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'voteReveal', SFX_FILES.voteReveal, { gain: 0.5 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      // Snappy reveal chords
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);

        gain.gain.setValueAtTime(0.18, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.5);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.5);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Progressive Difficulty level up jingle
   */
  playLevelUp() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'levelUp', SFX_FILES.levelUp, { gain: 0.52 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880, 1108.73]; // Ascending A major
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        gain.gain.setValueAtTime(0.001, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.45);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.45);
      });
    } catch {
      // ignore
    }
  },

  /**
   * Comedic "bawk-bawk-BWAAAWK!" rubber-chicken sound effect for chickening out
   */
  playChickenOut() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    const outNode = sfxGainNode;

    try {
      const now = ctx.currentTime;

      const triggerCluck = (
        offset: number,
        duration: number,
        fStart: number,
        fPeak: number,
        fEnd: number,
        filterStart: number,
        filterPeak: number,
        filterEnd: number,
        peakGain: number,
        withVibrato = false
      ) => {
        const start = now + offset;
        const stop = start + duration;

        const saw = ctx.createOscillator();
        const tri = ctx.createOscillator();
        const formant = ctx.createBiquadFilter();
        const warmth = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        saw.type = 'sawtooth';
        tri.type = 'triangle';

        saw.frequency.setValueAtTime(fStart, start);
        saw.frequency.exponentialRampToValueAtTime(fPeak, start + Math.min(0.045, duration * 0.35));
        saw.frequency.exponentialRampToValueAtTime(fEnd, stop);

        tri.frequency.setValueAtTime(fStart * 1.01, start);
        tri.frequency.exponentialRampToValueAtTime(fPeak * 1.01, start + Math.min(0.045, duration * 0.35));
        tri.frequency.exponentialRampToValueAtTime(fEnd * 0.99, stop);

        formant.type = 'bandpass';
        formant.Q.setValueAtTime(3.2, start);
        formant.frequency.setValueAtTime(filterStart, start);
        formant.frequency.exponentialRampToValueAtTime(filterPeak, start + Math.min(0.05, duration * 0.35));
        formant.frequency.exponentialRampToValueAtTime(filterEnd, stop);

        warmth.type = 'lowpass';
        warmth.frequency.setValueAtTime(2400, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(peakGain * 0.72, start + duration * 0.55);
        gain.gain.exponentialRampToValueAtTime(0.001, stop);

        saw.connect(formant);
        tri.connect(formant);
        formant.connect(warmth);
        warmth.connect(gain);
        gain.connect(outNode);

        if (withVibrato) {
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(24, start);
          lfoGain.gain.setValueAtTime(28, start);
          lfo.connect(lfoGain);
          lfoGain.connect(saw.frequency);
          lfoGain.connect(tri.frequency);
          lfo.start(start);
          lfo.stop(stop);
          cleanupNode(lfo, lfoGain);
        }

        saw.start(start);
        tri.start(start);
        saw.stop(stop);
        tri.stop(stop);
        cleanupNode(saw, tri, formant, warmth, gain);
      };

      // Bawk!
      triggerCluck(0.0, 0.1, 330, 660, 390, 920, 1520, 860, 0.2);
      // Bawk!
      triggerCluck(0.13, 0.1, 370, 760, 420, 1020, 1720, 920, 0.22);
      // BWAAAAWK! (classic wobbly downward slide)
      triggerCluck(0.26, 0.44, 520, 890, 210, 1300, 1980, 560, 0.25, true);
    } catch {
      // ignore
    }
  },

  /**
   * Buzzer / penalty
   */
  playBuzzer() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'buzzer', SFX_FILES.buzzer, { gain: 0.5 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.28);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(sfxGainNode);

      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // ignore
    }
  },

  /**
   * Ethereal mystery chime
   */
  playMystery() {
    if (settings.isMuted) return;
    const ctx = getAudioContext();
    if (!ctx || !sfxGainNode) return;
    if (playDecodedSample(ctx, 'mystery', SFX_FILES.mystery, { gain: 0.5 })) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const chord = [392.0, 587.33, 880.0, 1174.66];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);

        gain.gain.setValueAtTime(0.14, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.8);

        osc.connect(gain);
        gain.connect(sfxGainNode!);

        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.8);
      });
    } catch {
      // ignore
    }
  },

  // ===================== AMBIENT BACKGROUND SYNTH MUSIC =====================

  isMusicPlaying(): boolean {
    return settings.isMusicEnabled && ambientMusicInterval !== null;
  },

  toggleMusic(): boolean {
    if (this.isMusicPlaying()) {
      this.stopAmbientMusic();
      return false;
    } else {
      this.startAmbientMusic();
      return true;
    }
  },

  startAmbientMusic() {
    settings.isMusicEnabled = true;
    saveSettings();

    const ctx = getAudioContext();
    if (!ctx || !musicGainNode) return;

    if (ambientMusicInterval !== null) {
      clearInterval(ambientMusicInterval);
    }

    // Chill synthwave ambient chord progressions (A minor 9, F major 7, C major 7, E minor 7)
    const chordProgression: number[][] = [
      [220.0, 261.63, 329.63, 493.88], // Am9 (A3, C4, E4, B4)
      [174.61, 220.0, 261.63, 329.63], // Fmaj7 (F3, A3, C4, E4)
      [130.81, 196.0, 246.94, 329.63], // Cmaj7 (C3, G3, B3, E4)
      [164.81, 196.0, 246.94, 293.66], // Em7 (E3, G3, B3, D4)
    ];

    let chordStep = 0;

    const playChord = () => {
      if (settings.isMuted || !settings.isMusicEnabled) return;
      const now = ctx.currentTime;
      const currentChord = chordProgression[chordStep % chordProgression.length];
      chordStep++;

      currentChord.forEach((freq) => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(360, now);

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          // Slow atmospheric swell & decay (4 seconds)
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.06, now + 1.6);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(musicGainNode!);

          osc.start(now);
          osc.stop(now + 4.2);
          cleanupNode(osc, filter, gain);

          activeMusicOscillators.push(osc);
          setTimeout(() => {
            const idx = activeMusicOscillators.indexOf(osc);
            if (idx >= 0) activeMusicOscillators.splice(idx, 1);
          }, 4500);
        } catch {
          // ignore
        }
      });
    };

    // Play first chord immediately, then loop every 4.0 seconds
    playChord();
    ambientMusicInterval = window.setInterval(playChord, 4000);
  },

  stopAmbientMusic() {
    settings.isMusicEnabled = false;
    saveSettings();

    if (ambientMusicInterval !== null) {
      clearInterval(ambientMusicInterval);
      ambientMusicInterval = null;
    }

    activeMusicOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    activeMusicOscillators = [];
  },
};
