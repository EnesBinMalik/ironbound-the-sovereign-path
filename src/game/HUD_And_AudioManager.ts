import { GameSettings } from './types';

export type SurfaceType = 'grass' | 'stone' | 'water' | 'snow' | 'wood';
export type MusicMood = 'menu' | 'explore' | 'combat' | 'boss' | 'victory';

/**
 * HUD_And_AudioManager
 * Synthesizes 100% procedural Web Audio API sound effects (Foley footsteps, sword clangs,
 * parry sparks, bow release, campfire/wind ambience) and adaptive dynamic music.
 * Also handles Gamepad API polling alongside keyboard/mouse state.
 */
export class HUD_And_AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private currentMood: MusicMood = 'menu';
  private musicStepTimer = 0;
  private musicStepIndex = 0;
  private settings: GameSettings;
  private unlocked = false;

  constructor(settings: GameSettings) {
    this.settings = settings;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.masterVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume * 0.45, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
  }

  public unlockAudio(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();

      this.masterGain.gain.value = this.settings.masterVolume;
      this.musicGain.gain.value = this.settings.musicVolume * 0.45;
      this.sfxGain.gain.value = this.settings.sfxVolume;
      this.ambientGain.gain.value = 0.22;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.sfxGain);
      this.masterGain.connect(this.ctx.destination);

      // Create reusable 2-second white noise buffer
      const length = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Continuous subtle wind bed
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 340;
      this.windFilter.Q.value = 1.6;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.ambientGain);
      windSrc.start();

      this.unlocked = true;
    } catch {
      // AudioContext unavailable in restricted headless contexts
    }
  }

  public setMusicMood(mood: MusicMood): void {
    if (this.currentMood !== mood) {
      this.currentMood = mood;
      this.musicStepIndex = 0;
    }
  }

  public update(dt: number, windIntensity: number, nearCampfire: boolean): void {
    if (!this.ctx || !this.unlocked || this.ctx.state !== 'running') return;

    if (this.windFilter && this.ambientGain) {
      const targetFreq = 260 + windIntensity * 520;
      const targetGain = 0.08 + windIntensity * 0.22 + (nearCampfire ? 0.08 : 0);
      this.windFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.2);
      this.ambientGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.2);
    }

    // Procedural adaptive score pulse
    const tempo =
      this.currentMood === 'boss'
        ? 0.28
        : this.currentMood === 'combat'
          ? 0.36
          : this.currentMood === 'victory'
            ? 0.55
            : 0.72;

    this.musicStepTimer += dt;
    if (this.musicStepTimer >= tempo) {
      this.musicStepTimer = 0;
      this.playMusicNote(this.musicStepIndex++);
    }
  }

  private playMusicNote(step: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    // D Dorian / Minor medieval intervals
    const exploreNotes = [146.83, 174.61, 220.0, 261.63, 220.0, 196.0, 174.61, 164.81];
    const combatNotes = [146.83, 146.83, 174.61, 164.81, 220.0, 196.0, 174.61, 130.81];
    const bossNotes = [110.0, 116.54, 146.83, 130.81, 110.0, 164.81, 155.56, 110.0];
    const victoryNotes = [146.83, 220.0, 293.66, 369.99, 440.0, 369.99, 293.66, 220.0];

    const scale =
      this.currentMood === 'boss'
        ? bossNotes
        : this.currentMood === 'combat'
          ? combatNotes
          : this.currentMood === 'victory'
            ? victoryNotes
            : exploreNotes;

    const freq = scale[step % scale.length];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this.currentMood === 'boss' || this.currentMood === 'combat' ? 'sawtooth' : 'triangle';

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.currentMood === 'boss' ? 950 : 620;

    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (this.currentMood === 'boss' ? 0.25 : 0.65));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + 0.7);

    // Low war drum on combat/boss beats
    if ((this.currentMood === 'combat' || this.currentMood === 'boss') && step % 2 === 0) {
      const drum = this.ctx.createOscillator();
      const dGain = this.ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(92, now);
      drum.frequency.exponentialRampToValueAtTime(38, now + 0.16);
      dGain.gain.setValueAtTime(0.28, now);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      drum.connect(dGain);
      dGain.connect(this.musicGain);
      drum.start(now);
      drum.stop(now + 0.22);
    }
  }

  public playFootstep(surface: SurfaceType, sprinting: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (surface === 'water') {
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 1.1;
    } else if (surface === 'stone' || surface === 'wood') {
      filter.type = 'highpass';
      filter.frequency.value = 720;
    } else if (surface === 'snow') {
      filter.type = 'bandpass';
      filter.frequency.value = 2100;
      filter.Q.value = 2.2;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 540;
    }

    const vol = sprinting ? 0.24 : 0.13;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (surface === 'water' ? 0.22 : 0.1));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 0.5, 0.24);
  }

  public playSwordSwing(heavy = false): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 480 : 880, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 180 : 320, now + 0.18);
    filter.Q.value = 2.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.34 : 0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.28 : 0.17));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, 0, 0.3);
  }

  public playHitImpact(type: 'flesh' | 'armor' | 'wall' | 'parry'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (type === 'parry') {
      // Crisp metallic ring + low impact punch
      [1180, 1760, 2480].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.24 / (idx + 1), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.45);
      });
      return;
    }

    if (type === 'wall' || type === 'armor') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(type === 'wall' ? 920 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    // Flesh hit thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playBowRelease(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.15);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playCraftOrSharpen(isSharpen: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isSharpen ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isSharpen ? 1400 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(isSharpen ? 2100 : 660, now + 0.22);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public pollGamepad(): {
    connected: boolean;
    moveX: number;
    moveZ: number;
    lookX: number;
    lookY: number;
    jump: boolean;
    dodge: boolean;
    attack: boolean;
    block: boolean;
    sprint: boolean;
    interact: boolean;
  } {
    const empty = {
      connected: false,
      moveX: 0,
      moveZ: 0,
      lookX: 0,
      lookY: 0,
      jump: false,
      dodge: false,
      attack: false,
      block: false,
      sprint: false,
      interact: false,
    };
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return empty;
    const dead = (v: number) => (Math.abs(v) < 0.16 ? 0 : v);
    return {
      connected: true,
      moveX: dead(pad.axes[0] ?? 0),
      moveZ: dead(pad.axes[1] ?? 0),
      lookX: dead(pad.axes[2] ?? 0),
      lookY: dead(pad.axes[3] ?? 0),
      jump: Boolean(pad.buttons[0]?.pressed),
      dodge: Boolean(pad.buttons[1]?.pressed),
      interact: Boolean(pad.buttons[2]?.pressed),
      attack: Boolean(pad.buttons[7]?.pressed || pad.buttons[5]?.pressed),
      block: Boolean(pad.buttons[6]?.pressed || pad.buttons[4]?.pressed),
      sprint: Boolean(pad.buttons[10]?.pressed),
    };
  }
}
