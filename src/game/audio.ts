export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private hydroGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private turbineOsc: OscillatorNode | null = null;
  private turbineGain: GainNode | null = null;
  private vehicleOsc: OscillatorNode | null = null;
  private vehicleFilter: BiquadFilterNode | null = null;
  private vehicleGain: GainNode | null = null;
  private muted = false;
  private initialized = false;
  private lastAlarmTime = 0;
  private lastImpactSoundAt = 0;
  private lastShellSoundAt = 0;
  private lastHitMarkerAt = 0;
  // Blood Moon layered atmospheric + adaptive soundtrack continuous nodes
  private bloodMoonDroneOscA: OscillatorNode | null = null;
  private bloodMoonDroneOscB: OscillatorNode | null = null;
  private bloodMoonDroneFilter: BiquadFilterNode | null = null;
  private bloodMoonDroneGain: GainNode | null = null;
  private windBedFilter: BiquadFilterNode | null = null;
  private windBedGain: GainNode | null = null;
  private musicPulseOsc: OscillatorNode | null = null;
  private musicPulseFilter: BiquadFilterNode | null = null;
  private musicPulseGain: GainNode | null = null;
  private lastChernobogSoundAt = 0;
  private lastVoraxisSpatialAt = 0;
  private lastMusicBeatAt = 0;
  private voiceLimit = 24;

  public setVoiceBudget(maxVoices: number): void {
    this.voiceLimit = Math.max(6, Math.min(48, Math.round(maxVoices)));
  }

  public getVoiceBudget(): number {
    return this.voiceLimit;
  }

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.42;
    this.masterFilter = this.ctx.createBiquadFilter();
    this.masterFilter.type = 'lowpass';
    this.masterFilter.frequency.value = 20000;
    this.masterFilter.Q.value = 0.85;
    this.masterGain.connect(this.masterFilter);
    this.masterFilter.connect(this.ctx.destination);

    // Procedural rushing hydro water & rain noise buffer
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.5;
    }

    // Hydro spillway roar
    const hydroSrc = this.ctx.createBufferSource();
    hydroSrc.buffer = noiseBuffer;
    hydroSrc.loop = true;
    const hydroFilter = this.ctx.createBiquadFilter();
    hydroFilter.type = 'lowpass';
    hydroFilter.frequency.value = 340;
    this.hydroGain = this.ctx.createGain();
    this.hydroGain.gain.value = 0.18;
    hydroSrc.connect(hydroFilter);
    hydroFilter.connect(this.hydroGain);
    this.hydroGain.connect(this.masterGain);
    hydroSrc.start();

    // Rain ambience
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.05;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();

    // Turbine generator drone
    this.turbineOsc = this.ctx.createOscillator();
    this.turbineOsc.type = 'sawtooth';
    this.turbineOsc.frequency.value = 54;
    const turbFilter = this.ctx.createBiquadFilter();
    turbFilter.type = 'lowpass';
    turbFilter.frequency.value = 140;
    this.turbineGain = this.ctx.createGain();
    this.turbineGain.gain.value = 0.06;
    this.turbineOsc.connect(turbFilter);
    turbFilter.connect(this.turbineGain);
    this.turbineGain.connect(this.masterGain);
    this.turbineOsc.start();

    // Continuous helicopter turbine / submarine hydro-propulsion synth (silent until active)
    this.vehicleOsc = this.ctx.createOscillator();
    this.vehicleOsc.type = 'sawtooth';
    this.vehicleOsc.frequency.value = 60;
    this.vehicleFilter = this.ctx.createBiquadFilter();
    this.vehicleFilter.type = 'lowpass';
    this.vehicleFilter.frequency.value = 260;
    this.vehicleFilter.Q.value = 1.1;
    this.vehicleGain = this.ctx.createGain();
    this.vehicleGain.gain.value = 0.0;
    this.vehicleOsc.connect(this.vehicleFilter);
    this.vehicleFilter.connect(this.vehicleGain);
    this.vehicleGain.connect(this.masterGain);
    this.vehicleOsc.start();

    // Continuous Blood Moon atmospheric drone (sub-harmonic crimson bed, silent in calm daylight)
    this.bloodMoonDroneOscA = this.ctx.createOscillator();
    this.bloodMoonDroneOscB = this.ctx.createOscillator();
    this.bloodMoonDroneOscA.type = 'sawtooth';
    this.bloodMoonDroneOscB.type = 'triangle';
    this.bloodMoonDroneOscA.frequency.value = 38;
    this.bloodMoonDroneOscB.frequency.value = 57;
    this.bloodMoonDroneFilter = this.ctx.createBiquadFilter();
    this.bloodMoonDroneFilter.type = 'lowpass';
    this.bloodMoonDroneFilter.frequency.value = 110;
    this.bloodMoonDroneFilter.Q.value = 1.4;
    this.bloodMoonDroneGain = this.ctx.createGain();
    this.bloodMoonDroneGain.gain.value = 0.0;
    this.bloodMoonDroneOscA.connect(this.bloodMoonDroneFilter);
    this.bloodMoonDroneOscB.connect(this.bloodMoonDroneFilter);
    this.bloodMoonDroneFilter.connect(this.bloodMoonDroneGain);
    this.bloodMoonDroneGain.connect(this.masterGain);
    this.bloodMoonDroneOscA.start();
    this.bloodMoonDroneOscB.start();

    // Layered ecosystem wind (foliage/aerial altitude wind bed)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    this.windBedFilter = this.ctx.createBiquadFilter();
    this.windBedFilter.type = 'bandpass';
    this.windBedFilter.frequency.value = 380;
    this.windBedFilter.Q.value = 1.1;
    this.windBedGain = this.ctx.createGain();
    this.windBedGain.gain.value = 0.0;
    windSrc.connect(this.windBedFilter);
    this.windBedFilter.connect(this.windBedGain);
    this.windBedGain.connect(this.masterGain);
    windSrc.start();

    // Adaptive procedural titan-encounter soundtrack bed (original harmonic low brass/cello pulse)
    this.musicPulseOsc = this.ctx.createOscillator();
    this.musicPulseOsc.type = 'sawtooth';
    this.musicPulseOsc.frequency.value = 55;
    this.musicPulseFilter = this.ctx.createBiquadFilter();
    this.musicPulseFilter.type = 'lowpass';
    this.musicPulseFilter.frequency.value = 180;
    this.musicPulseFilter.Q.value = 1.8;
    this.musicPulseGain = this.ctx.createGain();
    this.musicPulseGain.gain.value = 0.0;
    this.musicPulseOsc.connect(this.musicPulseFilter);
    this.musicPulseFilter.connect(this.musicPulseGain);
    this.musicPulseGain.connect(this.masterGain);
    this.musicPulseOsc.start();

    this.initialized = true;
  }

  public resume(): void {
    if (!this.initialized) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSubmerged(submerged: boolean, depthM = 0): void {
    if (!this.ctx || !this.masterFilter) return;
    const cutoff = submerged ? Math.max(320, 740 - depthM * 16) : 20000;
    this.masterFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.14);
  }

  public updateAmbience(
    turbineSpinSum: number,
    rainActive: boolean,
    isCritical: boolean,
    primarySpinSum = 3
  ): void {
    if (!this.ctx || !this.hydroGain || !this.rainGain || !this.turbineGain) return;
    const t = this.ctx.currentTime;
    const hydroTarget = 0.08 + ((turbineSpinSum + primarySpinSum) / 10) * 0.24;
    this.hydroGain.gain.setTargetAtTime(hydroTarget, t, 0.28);
    this.rainGain.gain.setTargetAtTime(rainActive ? 0.08 : 0.01, t, 0.4);
    const weightedSpin = turbineSpinSum + primarySpinSum * 0.65;
    const turbineTarget = weightedSpin <= 0.01 ? 0.0 : weightedSpin * 0.016;
    this.turbineGain.gain.setTargetAtTime(turbineTarget, t, 0.22);

    if (isCritical && !this.muted && t - this.lastAlarmTime > 2.2) {
      this.lastAlarmTime = t;
      this.playAlarmPulse();
    }
  }

  public playGunshot(heavy = false, weaponId?: 'm4a1' | 'pistol' | 'minigun' | 'rpg'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const cfg =
      weaponId === 'rpg'
        ? { f0: 96, f1: 24, crack: 860, dur: 0.26, vol: 0.4, wave: 'sawtooth' as OscillatorType }
        : weaponId === 'minigun'
        ? { f0: 148, f1: 34, crack: 1650, dur: 0.095, vol: 0.3, wave: 'sawtooth' as OscillatorType }
        : weaponId === 'pistol'
        ? { f0: 260, f1: 68, crack: 2700, dur: 0.08, vol: 0.2, wave: 'triangle' as OscillatorType }
        : weaponId === 'm4a1'
        ? { f0: 195, f1: 42, crack: 2100, dur: 0.11, vol: 0.25, wave: 'triangle' as OscillatorType }
        : heavy
        ? { f0: 140, f1: 38, crack: 1400, dur: 0.16, vol: 0.34, wave: 'sawtooth' as OscillatorType }
        : { f0: 210, f1: 38, crack: 2100, dur: 0.09, vol: 0.22, wave: 'triangle' as OscillatorType };

    // Low-end sub punch
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = cfg.wave;
    osc.frequency.setValueAtTime(cfg.f0, now);
    osc.frequency.exponentialRampToValueAtTime(cfg.f1, now + cfg.dur);

    gain.gain.setValueAtTime(cfg.vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.dur + 0.02);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + cfg.dur + 0.03);

    // Crisp transient crack layer (gives distinct Tarkov/CoD-style punch per firearm)
    const crackOsc = this.ctx.createOscillator();
    const crackGain = this.ctx.createGain();
    crackOsc.type = 'square';
    crackOsc.frequency.setValueAtTime(cfg.crack + (Math.random() - 0.5) * 180, now);
    crackOsc.frequency.exponentialRampToValueAtTime(Math.max(180, cfg.crack * 0.25), now + 0.032);
    crackGain.gain.setValueAtTime(cfg.vol * 0.22, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    crackOsc.connect(crackGain);
    crackGain.connect(this.masterGain);
    crackOsc.start(now);
    crackOsc.stop(now + 0.042);
  }

  public playReloadStageSound(
    stage: 'mag_out' | 'mag_insert' | 'bolt_rack',
    weaponId: 'm4a1' | 'pistol' | 'minigun' | 'rpg' = 'm4a1'
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const heavy = weaponId === 'minigun' || weaponId === 'rpg';
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (stage === 'mag_out') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(heavy ? 240 : 410, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 120 : 210, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (stage === 'mag_insert') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(heavy ? 190 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 360 : 590, now + 0.065);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(heavy ? 420 : 760, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 220 : 420, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playMaterialImpactSound(
    material: 'concrete' | 'metal' | 'glass' | 'wood' | 'ground' | 'water',
    distanceM = 12
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Prevent overlapping harsh audio spam during rapid fire
    if (now - this.lastImpactSoundAt < 0.042) return;
    this.lastImpactSoundAt = now;

    const atten = Math.max(0.08, Math.min(1.0, 1 - distanceM / 130));
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (material === 'metal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1850 + Math.random() * 520, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      gain.gain.setValueAtTime(0.11 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (material === 'glass') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(3200 + Math.random() * 900, now);
      osc.frequency.exponentialRampToValueAtTime(1250, now + 0.14);
      gain.gain.setValueAtTime(0.1 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    } else if (material === 'water') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.16);
      gain.gain.setValueAtTime(0.12 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else if (material === 'wood') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
      gain.gain.setValueAtTime(0.12 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else {
      // concrete / ground thud
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(material === 'concrete' ? 240 : 165, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.1);
      gain.gain.setValueAtTime(0.13 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playHitMarkerSound(kind: 'normal' | 'armor' | 'armor_break' | 'kill'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHitMarkerAt < 0.035 && kind !== 'kill') return;
    this.lastHitMarkerAt = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (kind === 'kill') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(1820, now + 0.09);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (kind === 'armor_break') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2200, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.13);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else if (kind === 'armor') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(1550, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.04);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    }
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playWeaponSwitchSound(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playWeaponInspectSound(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.06);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCinematicTitleImpact(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.55);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + 0.55);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  public playWrenchClang(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920 + Math.random() * 180, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playExplosion(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.65);
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playDamRupture(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Sub-bass structural concrete fracture crack & seismic shockwave
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(72, now);
    sub.frequency.exponentialRampToValueAtTime(19, now + 1.85);
    subGain.gain.setValueAtTime(0.85, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 2.05);

    // 2. Sustained low-pass filtered torrential tsunami roar
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 3.8);
    const buf = this.ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.06 * w) / 1.06;
      ch[i] = last * 3.0;
    }
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(880, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 3.6);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.02, now);
    nGain.gain.linearRampToValueAtTime(0.68, now + 0.18);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 3.75);
    noiseSrc.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noiseSrc.start(now);
    noiseSrc.stop(now + 3.8);
  }

  public playPointChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.07);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playAlarmPulse(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(740, now + 0.25);
    osc.frequency.linearRampToValueAtTime(520, now + 0.5);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playValveGear(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.linearRampToValueAtTime(195, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSonarPing(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1280, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.38);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playExtinguisherSpray(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.18);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playElectricalTrip(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.35);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playSirenWail(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.linearRampToValueAtTime(760, now + 0.6);
    osc.frequency.linearRampToValueAtTime(420, now + 1.2);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.28);
  }

  public playThunderCrack(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 1.1);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  public playConcreteCrack(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.32);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playRadioBleep(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.setValueAtTime(1860, now + 0.04);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playBubble(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.12);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playCreatureVocalization(
    signature: 'korgath_click' | 'sola_whistle' | 'torin_rumble' | 'echo_bark',
    gainScale = 0.5
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.02, Math.min(1, gainScale));

    if (signature === 'korgath_click') {
      // Deep territorial low-frequency hydrophone double click
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.09);
        gain.gain.setValueAtTime(0.22 * vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.11);
      }
    } else if (signature === 'sola_whistle') {
      // High-pitched harmonic warning whistle in turbid water
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1680, now);
      osc.frequency.linearRampToValueAtTime(2180, now + 0.18);
      osc.frequency.linearRampToValueAtTime(1540, now + 0.36);
      gain.gain.setValueAtTime(0.11 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (signature === 'torin_rumble') {
      // Sub-bass resonant rumble across Beta/Gamma basin
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 110;
      osc.frequency.setValueAtTime(58, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.9);
      gain.gain.setValueAtTime(0.24 * vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.0);
    } else {
      // echo_bark: rapid shoreline clicking-bark triad
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.11;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(620 + i * 70, t);
        osc.frequency.exponentialRampToValueAtTime(290, t + 0.06);
        gain.gain.setValueAtTime(0.1 * vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.08);
      }
    }
  }

  public playReloadSound(heavy = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Two-stage magazine release & chamber lock click
    const stages: Array<[number, number, number]> = [
      [0, heavy ? 260 : 420, 0.07],
      [0.24, heavy ? 340 : 640, 0.09],
    ];
    for (const [offset, freq, dur] of stages) {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + dur);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }
  }

  public playShellClink(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastShellSoundAt < 0.065) return;
    this.lastShellSoundAt = now;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 2400 + Math.random() * 650;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.045);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playTiamatInfrasound(pulseHz = 6.2, intensity = 0.7): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.05, Math.min(0.85, intensity));
    // Audible sub-harmonic carrier modulated by 4-9 Hz infrasound LFO
    const carrier = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const masterVca = this.ctx.createGain();
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(34, now);
    carrier.frequency.exponentialRampToValueAtTime(24, now + 1.35);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(Math.max(4, Math.min(9, pulseHz)), now);
    lfoGain.gain.value = 0.14 * vol;
    masterVca.gain.setValueAtTime(0.28 * vol, now);
    masterVca.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 95;

    lfo.connect(lfoGain);
    lfoGain.connect(masterVca.gain);
    carrier.connect(filter);
    filter.connect(masterVca);
    masterVca.connect(this.masterGain);
    carrier.start(now);
    lfo.start(now);
    carrier.stop(now + 1.42);
    lfo.stop(now + 1.42);
  }

  public playVoraxisSoundEvent(
    kind:
      | 'seismic_roar'
      | 'predator_sonar'
      | 'cataclysm_pulse'
      | 'storm_wings'
      | 'null_shield'
      | 'hydro_surge'
      | 'titan_strike'
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    if (kind === 'seismic_roar' || kind === 'cataclysm_pulse') {
      // Titanic dual-oscillator sub-bass roar & thermonuclear pulse boom
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      const dur = kind === 'cataclysm_pulse' ? 2.1 : 1.55;
      oscA.frequency.setValueAtTime(kind === 'cataclysm_pulse' ? 68 : 54, now);
      oscA.frequency.exponentialRampToValueAtTime(18, now + dur);
      oscB.frequency.setValueAtTime(kind === 'cataclysm_pulse' ? 112 : 84, now);
      oscB.frequency.exponentialRampToValueAtTime(24, now + dur);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(kind === 'cataclysm_pulse' ? 420 : 240, now);
      filter.frequency.exponentialRampToValueAtTime(75, now + dur);
      gain.gain.setValueAtTime(kind === 'cataclysm_pulse' ? 0.58 : 0.44, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + dur + 0.04);
      oscB.stop(now + dur + 0.04);
    } else if (kind === 'predator_sonar') {
      // Deep abyssal resonant dual-harmonic sonar sweep
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.72);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.78);
    } else if (kind === 'null_shield') {
      // High-energy phase-inversion barrier hum
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(310, now + 0.35);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.85);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.92);
    } else {
      // Storm Wings / Hydro Surge / Titan Strike heavy impact whoosh
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'titan_strike' ? 92 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 0.65);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.72);
    }
  }

  /** Spatial distance-attenuated Voraxis trigger (respects voice budget / anti-spam). */
  public playVoraxisSpatialSound(
    kind:
      | 'seismic_roar'
      | 'predator_sonar'
      | 'cataclysm_pulse'
      | 'storm_wings'
      | 'null_shield'
      | 'hydro_surge'
      | 'titan_strike',
    distanceM: number
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastVoraxisSpatialAt < 0.28) return;
    if (distanceM > 1400) return;
    this.lastVoraxisSpatialAt = now;
    this.playVoraxisSoundEvent(kind);
  }

  /** Distinct Aether-Chernobog Cherenkov reactor / gamma beam / barrier / wing identity with distance attenuation. */
  public playChernobogSoundEvent(
    kind: 'awakening' | 'gamma_beam' | 'barrier' | 'wing_surge' | 'presence',
    distanceM: number
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastChernobogSoundAt < 0.35) return;
    const atten = Math.max(0, Math.min(1, 1 - distanceM / 1350));
    if (atten <= 0.03) return;
    this.lastChernobogSoundAt = now;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'bandpass';

    if (kind === 'awakening') {
      oscA.type = 'sawtooth';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(34, now);
      oscA.frequency.exponentialRampToValueAtTime(92, now + 1.8);
      oscB.frequency.setValueAtTime(160, now);
      oscB.frequency.exponentialRampToValueAtTime(62, now + 1.8);
      filter.frequency.value = 260;
      filter.Q.value = 1.6;
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.32 * atten, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
      oscA.stop(now + 2.15);
      oscB.stop(now + 2.15);
    } else if (kind === 'gamma_beam') {
      oscA.type = 'sawtooth';
      oscB.type = 'square';
      oscA.frequency.setValueAtTime(220, now);
      oscA.frequency.exponentialRampToValueAtTime(88, now + 0.65);
      oscB.frequency.setValueAtTime(440, now);
      oscB.frequency.exponentialRampToValueAtTime(140, now + 0.65);
      filter.frequency.value = 640;
      filter.Q.value = 2.1;
      gain.gain.setValueAtTime(0.18 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      oscA.stop(now + 0.75);
      oscB.stop(now + 0.75);
    } else if (kind === 'barrier') {
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(128, now);
      oscA.frequency.linearRampToValueAtTime(196, now + 0.5);
      oscB.frequency.setValueAtTime(256, now);
      oscB.frequency.linearRampToValueAtTime(182, now + 0.5);
      filter.frequency.value = 420;
      gain.gain.setValueAtTime(0.16 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      oscA.stop(now + 0.72);
      oscB.stop(now + 0.72);
    } else {
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(kind === 'wing_surge' ? 78 : 42, now);
      oscA.frequency.exponentialRampToValueAtTime(24, now + 0.9);
      oscB.frequency.setValueAtTime(kind === 'wing_surge' ? 116 : 64, now);
      oscB.frequency.exponentialRampToValueAtTime(32, now + 0.9);
      filter.frequency.value = 180;
      gain.gain.setValueAtTime(0.18 * atten, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      oscA.stop(now + 1.0);
      oscB.stop(now + 1.0);
    }

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    oscA.start(now);
    oscB.start(now);
  }

  /** Smoothly updates Blood Moon atmospheric drone, 3-ecosystem wind bed, and adaptive fight soundtrack. */
  public updateBloodMoonAudio(params: {
    phase: 'SUNSET' | 'BLOOD_MOON' | 'SUNRISE' | 'MORNING';
    crimsonFactor: number;
    windSpeedMs: number;
    playerAltitudeM: number;
    submerged: boolean;
    musicIntensity: number;
    audioSilenceDip: number;
    soundtrackCue:
      | 'idle'
      | 'first_contact'
      | 'opening_clash'
      | 'escalation'
      | 'major_confrontation'
      | 'climax'
      | 'moonset_fade';
    nearestTitanDistanceM: number;
    silentForestFactor?: number;
    abyssalSignalStrength?: number;
    earthResonanceStrength?: number;
    ancientResonanceStrength?: number;
    skyDistortionStrength?: number;
    auroraStrength?: number;
  }): void {
    if (
      !this.ctx ||
      !this.bloodMoonDroneGain ||
      !this.bloodMoonDroneFilter ||
      !this.bloodMoonDroneOscA ||
      !this.bloodMoonDroneOscB ||
      !this.windBedGain ||
      !this.windBedFilter ||
      !this.musicPulseGain ||
      !this.musicPulseFilter ||
      !this.musicPulseOsc
    ) {
      return;
    }

    const t = this.ctx.currentTime;
    const silentDip = 1 - Math.max(0, Math.min(0.65, params.silentForestFactor ?? 0));
    const dip = (1 - Math.max(0, Math.min(0.75, params.audioSilenceDip))) * silentDip;
    const titanPresence = Math.max(0, Math.min(1, 1 - params.nearestTitanDistanceM / 1100));
    const abyssal = Math.max(0, Math.min(1, params.abyssalSignalStrength ?? 0));
    const earthRes = Math.max(0, Math.min(1, params.earthResonanceStrength ?? 0));
    const ancientRes = Math.max(0, Math.min(1, params.ancientResonanceStrength ?? 0));
    const skyDist = Math.max(0, Math.min(1, params.skyDistortionStrength ?? 0));
    const aurora = Math.max(0, Math.min(1, params.auroraStrength ?? 0));

    // Crimson atmospheric drone (deep harmonic resonance scaled by Blood Moon phase, phenomena & silence dip)
    const droneBase =
      params.phase === 'BLOOD_MOON'
        ? 0.045 + params.crimsonFactor * 0.075
        : params.phase === 'SUNSET'
        ? 0.015 + params.crimsonFactor * 0.03
        : params.crimsonFactor * 0.025;
    const phenomenonDrone =
      earthRes * 0.03 + abyssal * (params.submerged ? 0.04 : 0.012) + ancientRes * 0.022 + aurora * 0.012;
    const droneTarget = (droneBase + titanPresence * 0.035 + phenomenonDrone) * dip;
    this.bloodMoonDroneGain.gain.setTargetAtTime(droneTarget, t, 0.35);
    this.bloodMoonDroneFilter.frequency.setTargetAtTime(
      params.submerged
        ? 82 + abyssal * 95
        : 95 + params.crimsonFactor * 125 + params.musicIntensity * 85 + skyDist * 110 + earthRes * 45,
      t,
      0.35
    );
    const freqA = 36 + params.crimsonFactor * 6 + Math.sin(t * (0.22 + skyDist * 0.4)) * (1.4 + earthRes * 2.2) - abyssal * 4;
    this.bloodMoonDroneOscA.frequency.setTargetAtTime(freqA, t, 0.2);
    this.bloodMoonDroneOscB.frequency.setTargetAtTime(freqA * (1.498 + ancientRes * 0.025), t, 0.2);

    // Three-ecosystem wind layer (quiet underwater, rich in terrestrial breeze & aerial altitude)
    const altGain = Math.max(0, Math.min(1, (params.playerAltitudeM - 20) / 140));
    const windNorm = Math.max(0, Math.min(1, params.windSpeedMs / 24));
    const windTarget = params.submerged
      ? 0.008 + abyssal * 0.018
      : (0.018 + windNorm * 0.068 + altGain * 0.045 + aurora * 0.018) * dip;
    this.windBedGain.gain.setTargetAtTime(windTarget, t, 0.3);
    this.windBedFilter.frequency.setTargetAtTime(
      params.submerged ? 140 + abyssal * 120 : 280 + windNorm * 420 + altGain * 340 + skyDist * 180,
      t,
      0.3
    );

    // Adaptive procedural titan-encounter soundtrack pulse (zero copyrighted tracks, smooth crossfade)
    if (params.soundtrackCue === 'idle' || params.musicIntensity <= 0.02) {
      this.musicPulseGain.gain.setTargetAtTime(0.0, t, 0.45);
    } else {
      const pulsePeriod =
        params.soundtrackCue === 'climax'
          ? 0.48
          : params.soundtrackCue === 'major_confrontation'
          ? 0.62
          : params.soundtrackCue === 'escalation' || params.soundtrackCue === 'opening_clash'
          ? 0.8
          : 1.4;
      if (t - this.lastMusicBeatAt >= pulsePeriod) {
        this.lastMusicBeatAt = t;
        const notes =
          params.soundtrackCue === 'climax'
            ? [55, 58.27, 65.41, 49]
            : params.soundtrackCue === 'major_confrontation'
            ? [55, 55, 65.41, 61.74]
            : params.soundtrackCue === 'escalation'
            ? [55, 51.91, 49]
            : [49, 46.25];
        const note = notes[Math.floor(t / pulsePeriod) % notes.length];
        this.musicPulseOsc.frequency.setTargetAtTime(note, t, 0.05);
        this.musicPulseFilter.frequency.setTargetAtTime(
          params.submerged ? 140 : 180 + params.musicIntensity * 320,
          t,
          0.08
        );
        const peak = (0.045 + params.musicIntensity * 0.11) * dip;
        this.musicPulseGain.gain.setTargetAtTime(peak, t, 0.04);
      } else {
        this.musicPulseGain.gain.setTargetAtTime(
          (0.02 + params.musicIntensity * 0.048) * dip,
          t,
          0.22
        );
      }
    }
  }

  public playCreatureStrikeVfx(
    vfxType:
      | 'pressure_ring'
      | 'electro_arcs'
      | 'silt_cloud'
      | 'ink_burst'
      | 'suction_vortex'
      | 'slash_arc'
      | 'breach_splash'
      | 'hypno_flare'
      | 'mucus_veil'
      | 'sonic_ripple'
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (vfxType === 'electro_arcs') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.34);
      filter.type = 'bandpass';
      filter.frequency.value = 1200;
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (vfxType === 'slash_arc') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
      filter.type = 'highpass';
      filter.frequency.value = 260;
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (vfxType === 'suction_vortex' || vfxType === 'silt_cloud' || vfxType === 'ink_burst' || vfxType === 'mucus_veil') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(vfxType === 'suction_vortex' ? 190 : 120, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.55);
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (vfxType === 'hypno_flare' || vfxType === 'sonic_ripple') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.45);
      filter.type = 'bandpass';
      filter.frequency.value = 600;
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.5);
    } else {
      // pressure_ring / breach_splash deep thump
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.52);
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.57);
    }
  }

  public updateVehiclePropulsion(
    kind: 'none' | 'helicopter' | 'submarine' | 'boat',
    speedRatio: number,
    turboActive: boolean
  ): void {
    if (!this.ctx || !this.vehicleOsc || !this.vehicleFilter || !this.vehicleGain) return;
    const t = this.ctx.currentTime;
    const spd = Math.max(0, Math.min(1.6, speedRatio));
    if (kind === 'none' || this.muted) {
      this.vehicleGain.gain.setTargetAtTime(0, t, 0.14);
      return;
    }
    if (kind === 'helicopter') {
      const targetFreq = 46 + spd * 38 + (turboActive ? 34 : 0);
      const targetCutoff = 190 + spd * 240 + (turboActive ? 420 : 0);
      const targetGain = 0.045 + spd * 0.045 + (turboActive ? 0.055 : 0);
      this.vehicleOsc.frequency.setTargetAtTime(targetFreq, t, 0.09);
      this.vehicleFilter.frequency.setTargetAtTime(targetCutoff, t, 0.09);
      this.vehicleGain.gain.setTargetAtTime(targetGain, t, 0.1);
    } else if (kind === 'submarine') {
      const targetFreq = 34 + spd * 28 + (turboActive ? 26 : 0);
      const targetCutoff = 120 + spd * 150 + (turboActive ? 220 : 0);
      const targetGain = 0.025 + spd * 0.04 + (turboActive ? 0.048 : 0);
      this.vehicleOsc.frequency.setTargetAtTime(targetFreq, t, 0.12);
      this.vehicleFilter.frequency.setTargetAtTime(targetCutoff, t, 0.12);
      this.vehicleGain.gain.setTargetAtTime(targetGain, t, 0.12);
    } else {
      const targetFreq = 58 + spd * 54 + (turboActive ? 28 : 0);
      const targetCutoff = 210 + spd * 280 + (turboActive ? 260 : 0);
      const targetGain = 0.02 + spd * 0.036 + (turboActive ? 0.032 : 0);
      this.vehicleOsc.frequency.setTargetAtTime(targetFreq, t, 0.1);
      this.vehicleFilter.frequency.setTargetAtTime(targetCutoff, t, 0.1);
      this.vehicleGain.gain.setTargetAtTime(targetGain, t, 0.1);
    }
  }

  public playTurboEngage(kind: 'helicopter' | 'submarine' | 'swim'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    if (kind === 'helicopter') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.34);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(1150, now + 0.34);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    } else if (kind === 'submarine') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.38);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(580, now + 0.38);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.24);
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    }
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playTurboEnd(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.28);
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playVehicleEventSound(
    kind:
      | 'engine_on'
      | 'engine_off'
      | 'gear_shift'
      | 'hydraulic'
      | 'warning'
      | 'anchor'
      | 'sonar'
      | 'sample'
      | 'winch_down'
      | 'winch_up'
      | 'chime'
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (kind === 'sonar') {
      this.playSonarPing();
      return;
    }
    if (kind === 'chime') {
      this.playPointChime();
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'lowpass';

    if (kind === 'engine_on') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.exponentialRampToValueAtTime(118, now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(76, now + 0.42);
      filter.frequency.value = 340;
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    } else if (kind === 'engine_off') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.38);
      filter.frequency.value = 260;
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    } else if (kind === 'gear_shift') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
      filter.frequency.value = 620;
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (kind === 'hydraulic') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.linearRampToValueAtTime(195, now + 0.16);
      filter.frequency.value = 480;
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    } else if (kind === 'warning') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(620, now + 0.09);
      filter.frequency.value = 1800;
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else if (kind === 'anchor') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.32);
      filter.frequency.value = 280;
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    } else if (kind === 'sample') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
      filter.frequency.value = 2200;
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    } else {
      // winch_down / winch_up
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'winch_down' ? 240 : 140, now);
      osc.frequency.linearRampToValueAtTime(kind === 'winch_down' ? 140 : 280, now + 0.28);
      filter.frequency.value = 640;
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterFilter = null;
    this.vehicleOsc = null;
    this.vehicleFilter = null;
    this.vehicleGain = null;
    this.bloodMoonDroneOscA = null;
    this.bloodMoonDroneOscB = null;
    this.bloodMoonDroneFilter = null;
    this.bloodMoonDroneGain = null;
    this.windBedFilter = null;
    this.windBedGain = null;
    this.musicPulseOsc = null;
    this.musicPulseFilter = null;
    this.musicPulseGain = null;
    this.initialized = false;
  }
}
