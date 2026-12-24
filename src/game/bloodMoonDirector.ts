/**
 * DAM DISASTER 2 — THE BLOOD MOON APOCALYPSE (Part 1 of 2)
 * Authoritative Blood Moon World Director:
 * - Single source of truth for the exact 5-cycles-per-24-hour schedule anchored at 00:00 (midnight):
 *     MORNING:    120 in-game minutes (000..120) — 2h 00m daylight
 *     SUNSET:     24 in-game minutes  (120..144) — 24m sunset transition
 *     BLOOD MOON: 120 in-game minutes (144..264) — 2h 00m STRICTLY nighttime; no sunrise until minute 264
 *     SUNRISE:    24 in-game minutes  (264..288) — 24m dawn & sunrise transition
 *     Total:      288 in-game minutes (4h 48m) × 5 = 1440 minutes (24h 00m exact!)
 * - Exact Blood Moon windows per 24-hour day:
 *     Cycle 1: 2:24 AM – 4:24 AM | Cycle 2: 7:12 AM – 9:12 AM | Cycle 3: 12:00 PM – 2:00 PM
 *     Cycle 4: 4:48 PM – 6:48 PM | Cycle 5: 9:36 PM – 11:36 PM
 * - Daily totals: Blood Moon 10h, Morning 10h, Sunset 2h, Sunrise 2h = 24h exact.
 * - 24-hour milestones NEVER reset the world, never interrupt an active Blood Moon, or titan combat.
 * - Pure environmental simulation: ZERO missions, quests, research objectives, or collectibles.
 */

export const BLOOD_MOON_START_MINUTES_OF_DAY = 0; // Anchored at 12:00 AM (00:00) for exact 5-cycle 24h day
export const MORNING_DURATION_MIN = 120; // 2 hours daylight
export const SUNSET_DURATION_MIN = 24; // 24 minutes
export const BLOOD_MOON_DURATION_MIN = 120; // 2 hours Blood Moon
export const SUNRISE_DURATION_MIN = 24; // 24 minutes
export const CYCLES_PER_DAY = 5;
export const CYCLE_TOTAL_MINUTES =
  MORNING_DURATION_MIN + SUNSET_DURATION_MIN + BLOOD_MOON_DURATION_MIN + SUNRISE_DURATION_MIN; // 288 minutes (4h 48m)

/** Default real-time progression speed: 0.5 in-game min/sec (24m sunset/sunrise=48s, 120m BM/morning=4m). */
export const DEFAULT_BLOOD_MOON_TIME_SCALE = 0.5;
export const BLOOD_MOON_SAVE_KEY = 'dd2_blood_moon_state_v1';

export type BloodMoonPhase = 'MORNING' | 'SUNSET' | 'BLOOD_MOON' | 'SUNRISE';

export type SunsetSubPhase =
  | 'early_sunset'
  | 'golden_horizon'
  | 'crimson_horizon'
  | 'environmental_transition'
  | 'final_sunset'
  | 'night_transition';

export type BloodMoonSubPhase =
  | 'crimson_warning'
  | 'blood_moon_rising'
  | 'three_ecosystem_transformation'
  | 'global_environmental_disturbance'
  | 'environmental_escalation'
  | 'atmospheric_intensification'
  | 'world_instability'
  | 'major_environmental_disturbance'
  | 'blood_moon_cataclysm'
  | 'blood_moon_sets';

export const BLOOD_MOON_PHASE_LABELS: Record<BloodMoonSubPhase, string> = {
  crimson_warning: 'Crimson Warning',
  blood_moon_rising: 'Blood Moon Rising',
  three_ecosystem_transformation: 'Three Ecosystem Transformation',
  global_environmental_disturbance: 'Global Environmental Disturbance',
  environmental_escalation: 'Environmental Escalation',
  atmospheric_intensification: 'Atmospheric Intensification',
  world_instability: 'World Instability',
  major_environmental_disturbance: 'Major Environmental Disturbance',
  blood_moon_cataclysm: 'Blood Moon Cataclysm',
  blood_moon_sets: 'Blood Moon Sets',
};

export type MorningSubPhase =
  | 'dawn'
  | 'daylight_establishment'
  | 'ecosystem_recovery'
  | 'titan_aftermath'
  | 'normal_exploration'
  | 'environmental_stabilization'
  | 'next_cycle_preparation'
  | 'final_transition';

export type WorldSubPhase = SunsetSubPhase | BloodMoonSubPhase | MorningSubPhase;

export type ExtendedWeatherKind =
  | 'clear'
  | 'light_rain'
  | 'heavy_rain'
  | 'thunderstorm'
  | 'crimson_storm'
  | 'regional_fog'
  | 'ground_mist'
  | 'strong_wind'
  | 'dust_storm'
  | 'atmospheric_haze'
  | 'morning_mist';

export type TitanCycleSignal =
  | 'dormant'
  | 'cavern_disturbance'
  | 'awaken'
  | 'detecting'
  | 'approach'
  | 'confront'
  | 'combat'
  | 'escalate'
  | 'climax'
  | 'aftermath';

export type BloodMoonAudioMood =
  | 'day_ambient'
  | 'sunset_warm'
  | 'sunset_tense'
  | 'blood_moon_warning'
  | 'blood_moon_rise'
  | 'blood_moon_full'
  | 'titan_awakening'
  | 'titan_combat'
  | 'blood_moon_climax'
  | 'dawn_recovery';

export interface RegionalWeatherSnapshot {
  terrestrial: ExtendedWeatherKind;
  aquatic: ExtendedWeatherKind;
  aerial: ExtendedWeatherKind;
}

export interface BloodMoonSerializedState {
  version: 1;
  totalElapsedMinutes: number;
  cycleNumber: number;
  lastSavedAt: string;
  encounterHistoryCount: number;
  moonsetSavedForCycle?: number;
  weatherSeed: number;
  regionalWeather?: RegionalWeatherSnapshot;
  paused: boolean;
  timeScale: number;
}

export interface BloodMoonLightingProfile {
  sunDir: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  moonDir: [number, number, number];
  moonElevation: number;
  moonColor: string;
  moonIntensity: number;
  moonHaloIntensity: number;
  crimsonFactor: number; // 0..1 atmospheric red lighting strength (never flat red overlay)
  skyTopColor: string;
  skyHorizonColor: string;
  cloudCrimsonEdge: string;
  cloudShadowColor: string;
  cloudCover: number;
  fogColor: string;
  fogDensity: number;
  groundMistDensity: number;
  redLightShaftStrength: number;
  auroraIntensity: number;
  auroraCrimsonMix: number;
  starVisibility: number;
  starMoonDimRadius: number;
  falseDawnGlow: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  exposure: number;
  waterSkyColor: string;
  waterDeepColor: string;
  waterMoonReflStrength: number;
  underwaterLightScale: number;
  underwaterCrimsonRefl: number;
  lightningFrequencyBoost: number;
}

export interface BloodMoonEcosystemSignals {
  terrestrialAlertLevel: number; // 0..1
  aquaticDisturbance: number; // 0..1
  aerialMigrationShift: number; // 0..1
  windFoliageGain: number; // 1.0..3.2
  wildlifeAlertLevel: number; // 0..1
  particleIntensity: number; // 0..1 (ash/spores/leaves/mist)
  facilityDisturbanceActive: boolean;
  sirenRequested: boolean;
  radarAnomalyStrength: number; // 0..1
  chernobogSignal: TitanCycleSignal;
  voraxisSignal: TitanCycleSignal;
  climaxIntensity: number; // 0..1
  audioMood: BloodMoonAudioMood;
  shouldSaveTitanSnapshot: boolean;
}

export interface BloodMoonTelemetry {
  enabled: boolean;
  cycleNumber: number;
  dayCycleNumber: number; // 1..5 within the current 24h day
  dayNumber: number;
  phase: BloodMoonPhase;
  subPhase: WorldSubPhase;
  subPhaseLabel: string;
  subPhaseRemainingMin: number;
  cycleMinute: number; // 0..288
  phaseMinute: number; // 0..120 | 0..24
  phaseDurationMin: number;
  phaseRemainingMin: number;
  timeUntilNextBloodMoonMin: number; // 0 during active Blood Moon
  totalElapsedMinutes: number;
  clock24hMinutes: number; // 0..1440
  formattedClock: string;
  weatherKind: ExtendedWeatherKind;
  regionalWeather: RegionalWeatherSnapshot;
  crimsonFactor: number;
  moonElevation: number;
  timeScale: number;
  encounterHistoryCount: number;
  audioMood: BloodMoonAudioMood;
  facilityDisturbanceActive: boolean;
  radarAnomalyStrength: number;
  chernobogSignal: TitanCycleSignal;
  voraxisSignal: TitanCycleSignal;
}

export interface BloodMoonStepOutput {
  telemetry: BloodMoonTelemetry;
  lighting: BloodMoonLightingProfile;
  weatherKind: ExtendedWeatherKind;
  regionalWeather: RegionalWeatherSnapshot;
  windSpeedMs: number;
  rainIntensity: number;
  ecosystem: BloodMoonEcosystemSignals;
}

export interface BloodMoonSyncPayload {
  totalElapsedMinutes: number;
  cycleNumber?: number;
  timeScale?: number;
  serverTime?: number;
}

// Fast allocation-free color interpolation helpers
function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const k = clamp01(t);
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const r = Math.round(lerp(a[0], b[0], k));
  const g = Math.round(lerp(a[1], b[1], k));
  const bl = Math.round(lerp(a[2], b[2], k));
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

export function formatInGameClock(clockMinutesOfDay: number): string {
  const wrapped = ((Math.floor(clockMinutesOfDay) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export function getTimeUntilNextBloodMoonMin(cycleMinute: number): number {
  const cm = ((cycleMinute % CYCLE_TOTAL_MINUTES) + CYCLE_TOTAL_MINUTES) % CYCLE_TOTAL_MINUTES;
  const bmStart = MORNING_DURATION_MIN + SUNSET_DURATION_MIN; // 144
  const bmEnd = bmStart + BLOOD_MOON_DURATION_MIN; // 264
  if (cm >= bmStart && cm < bmEnd) return 0;
  if (cm < bmStart) return bmStart - cm;
  return CYCLE_TOTAL_MINUTES - cm + bmStart;
}

function formatSubPhaseLabel(phase: BloodMoonPhase, subPhase: WorldSubPhase): string {
  if (phase === 'BLOOD_MOON' && subPhase in BLOOD_MOON_PHASE_LABELS) {
    return BLOOD_MOON_PHASE_LABELS[subPhase as BloodMoonSubPhase];
  }
  return subPhase
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function resolvePhaseFromCycleMinute(cycleMinute: number): {
  phase: BloodMoonPhase;
  phaseMinute: number;
  phaseDurationMin: number;
  phaseRemainingMin: number;
  subPhase: WorldSubPhase;
  subPhaseRemainingMin: number;
} {
  const cm = ((cycleMinute % CYCLE_TOTAL_MINUTES) + CYCLE_TOTAL_MINUTES) % CYCLE_TOTAL_MINUTES;

  if (cm < MORNING_DURATION_MIN) {
    const pm = cm;
    let subPhase: MorningSubPhase = 'ecosystem_recovery';
    let subEnd = 30;
    if (pm >= 112) {
      subPhase = 'final_transition';
      subEnd = 120;
    } else if (pm >= 96) {
      subPhase = 'next_cycle_preparation';
      subEnd = 112;
    } else if (pm >= 78) {
      subPhase = 'environmental_stabilization';
      subEnd = 96;
    } else if (pm >= 54) {
      subPhase = 'normal_exploration';
      subEnd = 78;
    } else if (pm >= 30) {
      subPhase = 'titan_aftermath';
      subEnd = 54;
    }
    return {
      phase: 'MORNING',
      phaseMinute: pm,
      phaseDurationMin: MORNING_DURATION_MIN,
      phaseRemainingMin: MORNING_DURATION_MIN - pm,
      subPhase,
      subPhaseRemainingMin: subEnd - pm,
    };
  }

  if (cm < MORNING_DURATION_MIN + SUNSET_DURATION_MIN) {
    const pm = cm - MORNING_DURATION_MIN;
    let subPhase: SunsetSubPhase = 'early_sunset';
    let subEnd = 4;
    if (pm >= 20) {
      subPhase = 'night_transition';
      subEnd = 24;
    } else if (pm >= 16) {
      subPhase = 'final_sunset';
      subEnd = 20;
    } else if (pm >= 12) {
      subPhase = 'environmental_transition';
      subEnd = 16;
    } else if (pm >= 8) {
      subPhase = 'crimson_horizon';
      subEnd = 12;
    } else if (pm >= 4) {
      subPhase = 'golden_horizon';
      subEnd = 8;
    }
    return {
      phase: 'SUNSET',
      phaseMinute: pm,
      phaseDurationMin: SUNSET_DURATION_MIN,
      phaseRemainingMin: SUNSET_DURATION_MIN - pm,
      subPhase,
      subPhaseRemainingMin: subEnd - pm,
    };
  }

  if (cm < MORNING_DURATION_MIN + SUNSET_DURATION_MIN + BLOOD_MOON_DURATION_MIN) {
    const pm = cm - MORNING_DURATION_MIN - SUNSET_DURATION_MIN;
    // Exact 10 relative Blood Moon windows (sum = 120m):
    // 0-10, 10-20, 20-35, 35-45, 45-60, 60-75, 75-90, 90-105, 105-115, 115-120
    let subPhase: BloodMoonSubPhase = 'crimson_warning';
    let subEnd = 10;
    if (pm >= 115) {
      subPhase = 'blood_moon_sets';
      subEnd = 120;
    } else if (pm >= 105) {
      subPhase = 'blood_moon_cataclysm';
      subEnd = 115;
    } else if (pm >= 90) {
      subPhase = 'major_environmental_disturbance';
      subEnd = 105;
    } else if (pm >= 75) {
      subPhase = 'world_instability';
      subEnd = 90;
    } else if (pm >= 60) {
      subPhase = 'atmospheric_intensification';
      subEnd = 75;
    } else if (pm >= 45) {
      subPhase = 'environmental_escalation';
      subEnd = 60;
    } else if (pm >= 35) {
      subPhase = 'global_environmental_disturbance';
      subEnd = 45;
    } else if (pm >= 20) {
      subPhase = 'three_ecosystem_transformation';
      subEnd = 35;
    } else if (pm >= 10) {
      subPhase = 'blood_moon_rising';
      subEnd = 20;
    }
    return {
      phase: 'BLOOD_MOON',
      phaseMinute: pm,
      phaseDurationMin: BLOOD_MOON_DURATION_MIN,
      phaseRemainingMin: BLOOD_MOON_DURATION_MIN - pm,
      subPhase,
      subPhaseRemainingMin: subEnd - pm,
    };
  }

  const pm = cm - MORNING_DURATION_MIN - SUNSET_DURATION_MIN - BLOOD_MOON_DURATION_MIN;
  const subPhase: MorningSubPhase = pm >= 12 ? 'daylight_establishment' : 'dawn';
  const subEnd = pm >= 12 ? 24 : 12;
  return {
    phase: 'SUNRISE',
    phaseMinute: pm,
    phaseDurationMin: SUNRISE_DURATION_MIN,
    phaseRemainingMin: SUNRISE_DURATION_MIN - pm,
    subPhase,
    subPhaseRemainingMin: subEnd - pm,
  };
}

/** Computes the exact 24-hour timeline metadata without resetting at midnight or 24h milestones. */
export function getCycleScheduleSnapshot(totalElapsedMinutes: number): {
  cycleNumber: number;
  dayNumber: number;
  cycleMinute: number;
  clock24hMinutes: number;
  formattedClock: string;
} {
  const safeTotal = Math.max(0, totalElapsedMinutes);
  const cycleNumber = Math.floor(safeTotal / CYCLE_TOTAL_MINUTES) + 1;
  const cycleMinute = safeTotal % CYCLE_TOTAL_MINUTES;
  const absClock = BLOOD_MOON_START_MINUTES_OF_DAY + safeTotal;
  const dayNumber = Math.floor(absClock / 1440) + 1;
  const clock24hMinutes = absClock % 1440;
  return {
    cycleNumber,
    dayNumber,
    cycleMinute,
    clock24hMinutes,
    formattedClock: formatInGameClock(clock24hMinutes),
  };
}

export function evaluateDynamicWeather(
  phase: BloodMoonPhase,
  phaseMinute: number,
  cycleNumber: number,
  weatherSeed: number
): { kind: ExtendedWeatherKind; windSpeedMs: number; rainIntensity: number } {
  const hash = Math.sin((cycleNumber * 12.9898 + weatherSeed * 78.233 + Math.floor(phaseMinute / 15) * 3.17)) * 43758.5453;
  const roll = hash - Math.floor(hash);

  if (phase === 'SUNSET') {
    if (phaseMinute < 8) return { kind: 'atmospheric_haze', windSpeedMs: 4.5, rainIntensity: 0 };
    if (phaseMinute < 16) return { kind: roll > 0.6 ? 'light_rain' : 'atmospheric_haze', windSpeedMs: 6.2, rainIntensity: roll > 0.6 ? 0.28 : 0 };
    return { kind: 'ground_mist', windSpeedMs: 7.4, rainIntensity: 0.08 };
  }

  if (phase === 'BLOOD_MOON') {
    if (phaseMinute < 10) return { kind: 'regional_fog', windSpeedMs: 8.5, rainIntensity: 0.1 };
    if (phaseMinute < 20) return { kind: 'ground_mist', windSpeedMs: 9.8, rainIntensity: 0.14 };
    if (phaseMinute < 35) return { kind: roll > 0.5 ? 'regional_fog' : 'strong_wind', windSpeedMs: 12.0, rainIntensity: 0.2 };
    if (phaseMinute < 45) return { kind: 'strong_wind', windSpeedMs: 15.2, rainIntensity: 0.35 };
    if (phaseMinute < 60) return { kind: 'dust_storm', windSpeedMs: 17.5, rainIntensity: 0.22 };
    if (phaseMinute < 75) return { kind: 'crimson_storm', windSpeedMs: 19.0, rainIntensity: 0.58 };
    if (phaseMinute < 90) return { kind: 'heavy_rain', windSpeedMs: 16.5, rainIntensity: 0.68 };
    if (phaseMinute < 100) return { kind: 'thunderstorm', windSpeedMs: 20.5, rainIntensity: 0.78 };
    if (phaseMinute < 115) return { kind: 'crimson_storm', windSpeedMs: 24.5, rainIntensity: 0.88 };
    return { kind: 'regional_fog', windSpeedMs: 11.0, rainIntensity: 0.25 };
  }

  if (phase === 'SUNRISE') {
    if (phaseMinute < 12) return { kind: 'morning_mist', windSpeedMs: 5.5, rainIntensity: 0.04 };
    return { kind: 'ground_mist', windSpeedMs: 4.8, rainIntensity: 0 };
  }

  // MORNING (120m)
  if (phaseMinute < 24) return { kind: roll > 0.55 ? 'light_rain' : 'clear', windSpeedMs: 4.2, rainIntensity: roll > 0.55 ? 0.24 : 0 };
  if (phaseMinute < 96) return { kind: roll > 0.78 ? 'light_rain' : 'clear', windSpeedMs: 3.8, rainIntensity: roll > 0.78 ? 0.18 : 0 };
  return { kind: 'atmospheric_haze', windSpeedMs: 4.6, rainIntensity: 0 };
}

function deterministicRoll(cycleNumber: number, weatherSeed: number, phaseMinute: number, salt: number): number {
  const hash =
    Math.sin(cycleNumber * 12.9898 + weatherSeed * 78.233 + Math.floor(phaseMinute / 10) * 3.17 + salt * 41.31) *
    43758.5453;
  return hash - Math.floor(hash);
}

/** Deterministic regional weather allowing terrestrial, aquatic, and aerial ecosystems to diverge simultaneously. */
export function evaluateRegionalWeather(
  phase: BloodMoonPhase,
  phaseMinute: number,
  cycleNumber: number,
  weatherSeed: number
): RegionalWeatherSnapshot {
  const base = evaluateDynamicWeather(phase, phaseMinute, cycleNumber, weatherSeed).kind;
  const rT = deterministicRoll(cycleNumber, weatherSeed, phaseMinute, 1);
  const rQ = deterministicRoll(cycleNumber, weatherSeed, phaseMinute, 2);
  const rA = deterministicRoll(cycleNumber, weatherSeed, phaseMinute, 3);

  if (phase === 'BLOOD_MOON') {
    const bmPool: ExtendedWeatherKind[] = [
      'regional_fog',
      'ground_mist',
      'strong_wind',
      'dust_storm',
      'heavy_rain',
      'thunderstorm',
      'crimson_storm',
    ];
    const aquaticPool: ExtendedWeatherKind[] = [
      'heavy_rain',
      'thunderstorm',
      'crimson_storm',
      'regional_fog',
      'strong_wind',
    ];
    const aerialPool: ExtendedWeatherKind[] = [
      'strong_wind',
      'thunderstorm',
      'crimson_storm',
      'atmospheric_haze',
      'dust_storm',
    ];
    const terrestrial: ExtendedWeatherKind =
      rT > 0.35 ? bmPool[Math.floor(rT * bmPool.length) % bmPool.length] : base;
    const aquatic: ExtendedWeatherKind =
      rQ > 0.25 ? aquaticPool[Math.floor(rQ * aquaticPool.length) % aquaticPool.length] : base;
    const aerial: ExtendedWeatherKind =
      rA > 0.2 ? aerialPool[Math.floor(rA * aerialPool.length) % aerialPool.length] : base;
    return { terrestrial, aquatic, aerial };
  }

  if (phase === 'SUNSET') {
    return {
      terrestrial: rT > 0.55 ? 'atmospheric_haze' : base,
      aquatic: rQ > 0.5 ? 'ground_mist' : base,
      aerial: rA > 0.6 ? 'strong_wind' : 'atmospheric_haze',
    };
  }

  if (phase === 'SUNRISE') {
    return {
      terrestrial: rT > 0.5 ? 'morning_mist' : base,
      aquatic: rQ > 0.45 ? 'ground_mist' : 'morning_mist',
      aerial: rA > 0.65 ? 'clear' : 'atmospheric_haze',
    };
  }

  // MORNING
  return {
    terrestrial: rT > 0.72 ? 'light_rain' : base,
    aquatic: rQ > 0.62 ? 'regional_fog' : rQ > 0.35 ? 'clear' : 'light_rain',
    aerial: rA > 0.78 ? 'strong_wind' : rA > 0.4 ? 'clear' : 'atmospheric_haze',
  };
}

export function computeCelestialLighting(
  phase: BloodMoonPhase,
  phaseMinute: number,
  weatherKind: ExtendedWeatherKind
): BloodMoonLightingProfile {
  let sunDir: [number, number, number] = normalize3(-0.65, 0.28, 0.7);
  let sunColor = '#ffd4a3';
  let sunIntensity = 1.65;

  let moonDir: [number, number, number] = normalize3(0.45, -0.35, -0.78);
  let moonElevation = -0.35;
  let moonColor = '#d9382e';
  let moonIntensity = 0.0;
  let moonHaloIntensity = 0.0;
  let crimsonFactor = 0.0;

  let skyTopColor = '#1c3b6e';
  let skyHorizonColor = '#e88b54';
  let cloudCrimsonEdge = '#ff9a68';
  let cloudShadowColor = '#3a344c';
  let cloudCover = 0.48;
  let fogColor = '#8f5d4b';
  let fogDensity = 0.0022;
  let groundMistDensity = 0.0;
  let redLightShaftStrength = 0.0;
  let auroraIntensity = 0.0;
  let auroraCrimsonMix = 0.0;
  let starVisibility = 0.0;
  let starMoonDimRadius = 0.18;
  let falseDawnGlow = 0.0;

  let hemiSkyColor = '#f5a97f';
  let hemiGroundColor = '#281d21';
  let hemiIntensity = 0.92;
  let rimColor = '#fb923c';
  let rimIntensity = 0.62;
  let exposure = 1.14;
  let waterSkyColor = '#6f6c88';
  let waterDeepColor = '#0a2540';
  let waterMoonReflStrength = 0.0;
  let underwaterLightScale = 0.85;
  let underwaterCrimsonRefl = 0.0;
  let lightningFrequencyBoost = 0.0;

  if (phase === 'SUNSET') {
    const t = clamp01(phaseMinute / SUNSET_DURATION_MIN);
    const sunElev = lerp(0.32, -0.14, smoothstep(0.0, 0.92, t));
    const sunAz = lerp(-0.85, -1.35, t);
    sunDir = normalize3(Math.cos(sunAz) * 0.9, sunElev, Math.sin(sunAz) * 0.9);
    sunIntensity = lerp(2.25, 0.0, smoothstep(0.18, 0.88, t));

    if (t < 1 / 6) {
      const k = t * 6;
      sunColor = lerpHex('#fff2d6', '#ffaa5b', k);
      skyTopColor = lerpHex('#1d4ed8', '#1f3668', k);
      skyHorizonColor = lerpHex('#93c5fd', '#f4a261', k);
      fogColor = lerpHex('#7aa7d6', '#b07b5e', k);
      hemiSkyColor = lerpHex('#bae6fd', '#f5b085', k);
      hemiIntensity = lerp(1.16, 0.96, k);
      waterSkyColor = lerpHex('#5ea4e6', '#8d7a8e', k);
      waterDeepColor = '#043568';
    } else if (t < 2 / 6) {
      const k = (t - 1 / 6) * 6;
      sunColor = lerpHex('#ffaa5b', '#f97336', k);
      skyTopColor = lerpHex('#1f3668', '#1e2752', k);
      skyHorizonColor = lerpHex('#f4a261', '#e76f51', k);
      cloudCrimsonEdge = lerpHex('#ffcf96', '#ff7b52', k);
      fogColor = lerpHex('#b07b5e', '#8f4f42', k);
      hemiSkyColor = lerpHex('#f5b085', '#dc7e65', k);
      hemiIntensity = lerp(0.96, 0.82, k);
      fogDensity = lerp(0.0021, 0.0026, k);
      waterSkyColor = lerpHex('#8d7a8e', '#7f515e', k);
      waterDeepColor = '#07243d';
    } else if (t < 3 / 6) {
      const k = (t - 2 / 6) * 6;
      sunColor = lerpHex('#f97336', '#d84730', k);
      skyTopColor = lerpHex('#1e2752', '#171a38', k);
      skyHorizonColor = lerpHex('#e76f51', '#b53f3a', k);
      cloudCrimsonEdge = lerpHex('#ff7b52', '#e04f46', k);
      cloudShadowColor = lerpHex('#3a344c', '#341a24', k);
      fogColor = lerpHex('#8f4f42', '#642c2e', k);
      hemiSkyColor = lerpHex('#dc7e65', '#a8514e', k);
      hemiIntensity = lerp(0.82, 0.68, k);
      fogDensity = lerp(0.0026, 0.0031, k);
      crimsonFactor = lerp(0.04, 0.16, k);
      waterSkyColor = lerpHex('#7f515e', '#582f3b', k);
      waterDeepColor = '#081b2e';
      starVisibility = lerp(0.0, 0.14, k);
    } else if (t < 4 / 6) {
      const k = (t - 3 / 6) * 6;
      sunColor = lerpHex('#d84730', '#9f2a2a', k);
      skyTopColor = lerpHex('#171a38', '#0e1126', k);
      skyHorizonColor = lerpHex('#b53f3a', '#6e2529', k);
      cloudCrimsonEdge = lerpHex('#e04f46', '#a43638', k);
      fogColor = lerpHex('#642c2e', '#3c1c23', k);
      hemiSkyColor = lerpHex('#a8514e', '#633540', k);
      hemiIntensity = lerp(0.68, 0.56, k);
      groundMistDensity = lerp(0.0, 0.25, k);
      crimsonFactor = lerp(0.16, 0.22, k);
      starVisibility = lerp(0.14, 0.38, k);
      underwaterLightScale = lerp(0.65, 0.42, k);
    } else if (t < 5 / 6) {
      const k = (t - 4 / 6) * 6;
      sunColor = lerpHex('#9f2a2a', '#59181d', k);
      skyTopColor = lerpHex('#0e1126', '#080b19', k);
      skyHorizonColor = lerpHex('#6e2529', '#3f1920', k);
      cloudCrimsonEdge = lerpHex('#a43638', '#68242a', k);
      fogColor = lerpHex('#3c1c23', '#23131b', k);
      hemiSkyColor = lerpHex('#633540', '#3d2838', k);
      hemiIntensity = lerp(0.56, 0.48, k);
      groundMistDensity = lerp(0.25, 0.38, k);
      crimsonFactor = lerp(0.22, 0.24, k);
      starVisibility = lerp(0.38, 0.68, k);
      underwaterLightScale = lerp(0.42, 0.26, k);
    } else {
      const k = (t - 5 / 6) * 6;
      sunIntensity = 0.0; // Direct sunlight disabled in final night transition
      skyTopColor = lerpHex('#080b19', '#05060f', k);
      skyHorizonColor = lerpHex('#3f1920', '#231018', k);
      cloudCrimsonEdge = lerpHex('#68242a', '#4f1b22', k);
      cloudShadowColor = '#1a0c13';
      fogColor = lerpHex('#23131b', '#140c12', k);
      hemiSkyColor = lerpHex('#3d2838', '#2a1c28', k);
      hemiGroundColor = '#0c080c';
      hemiIntensity = lerp(0.48, 0.44, k);
      groundMistDensity = lerp(0.38, 0.48, k);
      crimsonFactor = lerp(0.24, 0.28, k);
      starVisibility = lerp(0.68, 0.92, k);
      waterSkyColor = '#1d1a2c';
      waterDeepColor = '#040e1d';
      underwaterLightScale = 0.2;
    }
    rimColor = lerpHex('#fb923c', '#8f2e3a', t);
    rimIntensity = lerp(0.62, 0.32, t);
    exposure = lerp(1.18, 1.06, t);
  } else if (phase === 'BLOOD_MOON') {
    // STRICTLY NIGHTTIME FOR ALL 120 MINUTES — sun stays buried below horizon
    sunDir = normalize3(-0.3, -0.75, -0.58);
    sunIntensity = 0.0;

    // Smooth moon arc: rises 10..20m, high overhead 20..115m, sets 115..120m
    if (phaseMinute < 10) {
      moonElevation = lerp(-0.18, -0.02, phaseMinute / 10);
    } else if (phaseMinute < 20) {
      moonElevation = lerp(-0.02, 0.26, smoothstep(10, 20, phaseMinute));
    } else if (phaseMinute < 115) {
      const arcT = (phaseMinute - 20) / 95;
      moonElevation = 0.26 + Math.sin(arcT * Math.PI) * 0.42;
    } else {
      moonElevation = lerp(0.26, -0.08, smoothstep(115, 120, phaseMinute));
    }
    const moonAz = lerp(-0.65, 1.15, phaseMinute / BLOOD_MOON_DURATION_MIN);
    moonDir = normalize3(Math.cos(moonAz) * 0.85, moonElevation, -0.55 - Math.sin(moonAz) * 0.25);

    const riseFade = smoothstep(8, 22, phaseMinute);
    // Peaks at 1.0 across Blood Moon Cataclysm (105..115m) and fades during Blood Moon Sets (115..120m)
    const climaxBoost =
      smoothstep(90, 105, phaseMinute) * (1 - smoothstep(115, 120, phaseMinute));
    const moonsetFade = 1 - smoothstep(115, 120, phaseMinute);

    crimsonFactor = clamp01(lerp(0.28, 0.78, riseFade) + climaxBoost * 0.2) * Math.max(0.25, moonsetFade);
    moonColor = lerpHex('#cf4134', '#ea3329', climaxBoost);
    moonIntensity = (0.18 + riseFade * 1.18 + climaxBoost * 0.52) * moonsetFade;
    moonHaloIntensity = (0.15 + riseFade * 0.85 + climaxBoost * 0.42) * moonsetFade;

    skyTopColor = lerpHex('#06050d', '#1c050a', crimsonFactor * 0.75);
    skyHorizonColor = lerpHex('#2b1118', '#5e1419', crimsonFactor * 0.9);
    cloudCrimsonEdge = lerpHex('#752224', '#c9342d', clamp01(riseFade * 0.85 + climaxBoost * 0.35));
    cloudShadowColor = lerpHex('#14080d', '#29090d', crimsonFactor * 0.8);
    cloudCover = clamp01(0.46 + riseFade * 0.22 + climaxBoost * 0.2);

    fogColor = lerpHex('#1a0c12', '#3a1115', crimsonFactor * 0.85);
    fogDensity = 0.0024 + riseFade * 0.0014 + climaxBoost * 0.0012;
    groundMistDensity = clamp01(0.42 + riseFade * 0.28 + climaxBoost * 0.2);
    redLightShaftStrength = clamp01(riseFade * 0.65 + climaxBoost * 0.35) * moonsetFade;

    auroraIntensity =
      phaseMinute >= 20 && phaseMinute < 116
        ? clamp01(smoothstep(20, 35, phaseMinute) * 0.78 + climaxBoost * 0.25) * moonsetFade
        : 0;
    auroraCrimsonMix = clamp01(0.48 + climaxBoost * 0.42);
    starVisibility = lerp(0.95, 0.56, crimsonFactor * 0.7) * moonsetFade;
    starMoonDimRadius = 0.24 + climaxBoost * 0.1;

    hemiSkyColor = lerpHex('#33202e', '#6f2326', crimsonFactor * 0.82);
    hemiGroundColor = lerpHex('#0c070a', '#1f0b0e', crimsonFactor * 0.68);
    hemiIntensity = 0.46 + riseFade * 0.24 + climaxBoost * 0.14;
    rimColor = lerpHex('#9e2c32', '#df4135', crimsonFactor * 0.85);
    rimIntensity = 0.38 + riseFade * 0.44 + climaxBoost * 0.26;
    exposure = 1.06 + riseFade * 0.08;

    waterSkyColor = lerpHex('#241822', '#521a20', crimsonFactor * 0.82);
    waterDeepColor = lerpHex('#040c18', '#150812', crimsonFactor * 0.65);
    waterMoonReflStrength = clamp01(riseFade * 0.92 + climaxBoost * 0.35) * moonsetFade;
    underwaterLightScale = lerp(0.24, 0.36, riseFade * 0.5) * (1 - climaxBoost * 0.25);
    underwaterCrimsonRefl = clamp01(crimsonFactor * 0.58);

    // Subtle false dawn horizon peek ONLY in final 2 minutes of moonset (still before sunrise)
    if (phaseMinute >= 118) {
      falseDawnGlow = (phaseMinute - 118) / 2;
      skyHorizonColor = lerpHex(skyHorizonColor, '#4c3448', falseDawnGlow * 0.45);
    }

    if (phaseMinute >= 35 && phaseMinute < 45) lightningFrequencyBoost = 0.08;
    else if (phaseMinute >= 60 && phaseMinute < 90) lightningFrequencyBoost = 0.16;
    else if (phaseMinute >= 90 && phaseMinute < 115) lightningFrequencyBoost = 0.34;
  } else if (phase === 'SUNRISE') {
    // SUNRISE (24m): 0..12m dawn, 12..24m daylight establishment
    const t = clamp01(phaseMinute / SUNRISE_DURATION_MIN);
    if (phaseMinute < 12) {
      const k = phaseMinute / 12;
      sunDir = normalize3(0.75, lerp(-0.08, 0.18, k), 0.62);
      sunColor = lerpHex('#d8997e', '#ffe4b8', k);
      sunIntensity = lerp(0.0, 1.45, k);
      moonElevation = lerp(-0.08, -0.35, k);
      moonIntensity = lerp(0.08, 0, k);
      crimsonFactor = lerp(0.18, 0.0, k);
      skyTopColor = lerpHex('#151d36', '#214780', k);
      skyHorizonColor = lerpHex('#58657e', '#a9c0d8', k);
      cloudCrimsonEdge = lerpHex('#c48980', '#e6edf5', k);
      cloudShadowColor = lerpHex('#242b3c', '#546b82', k);
      fogColor = lerpHex('#334057', '#7b99b8', k);
      fogDensity = lerp(0.0036, 0.0028, k);
      groundMistDensity = lerp(0.55, 0.32, k);
      starVisibility = lerp(0.35, 0.0, k);
      falseDawnGlow = lerp(0.45, 0.0, k);
      hemiSkyColor = lerpHex('#5b7394', '#a6d4fa', k);
      hemiGroundColor = lerpHex('#141c29', '#1e3548', k);
      hemiIntensity = lerp(0.5, 0.96, k);
      rimColor = lerpHex('#93c5fd', '#bae6fd', k);
      waterSkyColor = lerpHex('#344c6c', '#5e95c7', k);
      waterDeepColor = lerpHex('#061a30', '#043263', k);
      underwaterLightScale = lerp(0.32, 0.78, k);
    } else {
      const k = (phaseMinute - 12) / 12;
      sunDir = normalize3(0.68, lerp(0.18, 0.56, k), 0.58);
      sunColor = lerpHex('#ffe4b8', '#fff7ed', k);
      sunIntensity = lerp(1.45, 2.55, k);
      skyTopColor = lerpHex('#214780', '#1d4ed8', k);
      skyHorizonColor = lerpHex('#a9c0d8', '#93c5fd', k);
      fogColor = lerpHex('#7b99b8', '#7aa7d6', k);
      fogDensity = lerp(0.0028, 0.0019, k);
      groundMistDensity = lerp(0.32, 0.0, k);
      hemiSkyColor = '#bae6fd';
      hemiGroundColor = '#173b56';
      hemiIntensity = lerp(0.96, 1.2, k);
      rimColor = '#bae6fd';
      waterSkyColor = '#67b7f7';
      waterDeepColor = '#024585';
      underwaterLightScale = lerp(0.78, 1.0, k);
    }
    exposure = lerp(1.1, 1.2, t);
  } else {
    // MORNING / DAYLIGHT (120m)
    if (phaseMinute < 96) {
      const noonArc = phaseMinute / 96;
      sunDir = normalize3(
        lerp(0.68, -0.45, noonArc),
        0.56 + Math.sin(noonArc * Math.PI) * 0.28,
        0.58
      );
      sunColor = '#fff7ed';
      sunIntensity = 2.65;
      skyTopColor = '#1d4ed8';
      skyHorizonColor = '#93c5fd';
      cloudCrimsonEdge = '#f8fafc';
      cloudShadowColor = '#64748b';
      cloudCover = 0.36;
      fogColor = '#7aa7d6';
      fogDensity = 0.0018;
      hemiSkyColor = '#bae6fd';
      hemiGroundColor = '#173b56';
      hemiIntensity = 1.2;
      rimColor = '#bae6fd';
      waterSkyColor = '#67b7f7';
      waterDeepColor = '#024585';
      underwaterLightScale = 1.0;
    } else {
      // 96..120: Next cycle preparation & final transition into Sunset
      const k = (phaseMinute - 96) / 24;
      sunDir = normalize3(lerp(-0.45, -0.74, k), lerp(0.56, 0.32, k), lerp(0.58, 0.68, k));
      sunColor = lerpHex('#fff7ed', '#fff2d6', k);
      sunIntensity = lerp(2.65, 2.25, k);
      skyTopColor = lerpHex('#1d4ed8', '#1d46ba', k);
      skyHorizonColor = lerpHex('#93c5fd', '#d6b4a6', k);
      cloudCrimsonEdge = lerpHex('#f8fafc', '#ffd6ad', k);
      fogColor = lerpHex('#7aa7d6', '#9b96a0', k);
      fogDensity = lerp(0.0018, 0.0021, k);
      hemiSkyColor = lerpHex('#bae6fd', '#cde0f5', k);
      hemiGroundColor = '#1c3246';
      hemiIntensity = lerp(1.2, 1.16, k);
      waterSkyColor = lerpHex('#67b7f7', '#5ea4e6', k);
      waterDeepColor = '#043568';
      underwaterLightScale = lerp(1.0, 0.85, k);
    }
    exposure = 1.22;
  }

  // Regional weather modulation
  if (weatherKind === 'regional_fog' || weatherKind === 'morning_mist') {
    fogDensity += 0.0024;
    cloudCover = Math.min(0.95, cloudCover + 0.16);
    groundMistDensity = Math.min(1, groundMistDensity + 0.28);
  } else if (weatherKind === 'crimson_storm') {
    fogDensity += 0.0018;
    cloudCover = Math.min(0.96, cloudCover + 0.24);
    lightningFrequencyBoost = Math.max(lightningFrequencyBoost, 0.32);
  } else if (weatherKind === 'thunderstorm' || weatherKind === 'heavy_rain') {
    fogDensity += 0.0015;
    cloudCover = Math.min(0.94, cloudCover + 0.22);
    lightningFrequencyBoost = Math.max(lightningFrequencyBoost, weatherKind === 'thunderstorm' ? 0.26 : 0.06);
  } else if (weatherKind === 'dust_storm') {
    fogDensity += 0.0022;
    groundMistDensity = Math.min(1, groundMistDensity + 0.22);
  }

  return {
    sunDir,
    sunColor,
    sunIntensity,
    moonDir,
    moonElevation,
    moonColor,
    moonIntensity,
    moonHaloIntensity,
    crimsonFactor,
    skyTopColor,
    skyHorizonColor,
    cloudCrimsonEdge,
    cloudShadowColor,
    cloudCover: clamp01(cloudCover),
    fogColor,
    fogDensity,
    groundMistDensity: clamp01(groundMistDensity),
    redLightShaftStrength,
    auroraIntensity,
    auroraCrimsonMix,
    starVisibility: clamp01(starVisibility),
    starMoonDimRadius,
    falseDawnGlow,
    hemiSkyColor,
    hemiGroundColor,
    hemiIntensity,
    rimColor,
    rimIntensity,
    exposure,
    waterSkyColor,
    waterDeepColor,
    waterMoonReflStrength,
    underwaterLightScale,
    underwaterCrimsonRefl,
    lightningFrequencyBoost,
  };
}

export function evaluateEcosystemSignals(
  phase: BloodMoonPhase,
  phaseMinute: number,
  justEnteredMoonset: boolean
): BloodMoonEcosystemSignals {
  if (phase === 'SUNSET') {
    const t = clamp01(phaseMinute / SUNSET_DURATION_MIN);
    return {
      terrestrialAlertLevel: lerp(0.05, 0.35, t),
      aquaticDisturbance: lerp(0.02, 0.2, t),
      aerialMigrationShift: lerp(0.1, 0.4, t),
      windFoliageGain: lerp(1.0, 1.45, t),
      wildlifeAlertLevel: lerp(0.05, 0.42, t),
      particleIntensity: lerp(0.12, 0.32, t),
      facilityDisturbanceActive: false,
      sirenRequested: false,
      radarAnomalyStrength: lerp(0.0, 0.12, t),
      chernobogSignal: 'dormant',
      voraxisSignal: 'dormant',
      climaxIntensity: 0,
      audioMood: phaseMinute < 15 ? 'sunset_warm' : 'sunset_tense',
      shouldSaveTitanSnapshot: false,
    };
  }

  if (phase === 'BLOOD_MOON') {
    let chernobogSignal: TitanCycleSignal = 'dormant';
    let voraxisSignal: TitanCycleSignal = 'dormant';
    let audioMood: BloodMoonAudioMood = 'blood_moon_warning';
    let climaxIntensity = 0;

    if (phaseMinute < 10) {
      audioMood = 'blood_moon_warning';
    } else if (phaseMinute < 20) {
      audioMood = 'blood_moon_rise';
    } else if (phaseMinute < 35) {
      audioMood = 'blood_moon_full';
    } else if (phaseMinute < 45) {
      audioMood = 'blood_moon_full';
      chernobogSignal = 'cavern_disturbance';
    } else if (phaseMinute < 60) {
      audioMood = 'titan_awakening';
      chernobogSignal = 'awaken';
    } else if (phaseMinute < 75) {
      audioMood = 'titan_awakening';
      chernobogSignal = 'approach';
      voraxisSignal = 'detecting';
    } else if (phaseMinute < 90) {
      audioMood = 'titan_combat';
      chernobogSignal = 'confront';
      voraxisSignal = 'confront';
    } else if (phaseMinute < 100) {
      audioMood = 'titan_combat';
      chernobogSignal = 'combat';
      voraxisSignal = 'combat';
      climaxIntensity = 0.45;
    } else if (phaseMinute < 105) {
      audioMood = 'titan_combat';
      chernobogSignal = 'escalate';
      voraxisSignal = 'escalate';
      climaxIntensity = 0.78;
    } else if (phaseMinute < 115) {
      audioMood = 'blood_moon_climax';
      chernobogSignal = 'climax';
      voraxisSignal = 'climax';
      climaxIntensity = 1.0;
    } else {
      audioMood = 'dawn_recovery';
      chernobogSignal = 'aftermath';
      voraxisSignal = 'aftermath';
      climaxIntensity = lerp(0.85, 0.25, (phaseMinute - 115) / 5);
    }

    const facilityDisturbanceActive = phaseMinute >= 35 && phaseMinute < 118;
    const sirenRequested = phaseMinute >= 35 && phaseMinute < 48;
    const radarAnomalyStrength =
      phaseMinute < 35
        ? lerp(0.15, 0.38, phaseMinute / 35)
        : phaseMinute < 60
        ? lerp(0.42, 0.76, (phaseMinute - 35) / 25)
        : phaseMinute < 115
        ? lerp(0.76, 1.0, (phaseMinute - 60) / 55)
        : lerp(0.8, 0.32, (phaseMinute - 115) / 5);

    return {
      terrestrialAlertLevel: clamp01(0.45 + climaxIntensity * 0.55),
      aquaticDisturbance: clamp01(0.35 + radarAnomalyStrength * 0.65),
      aerialMigrationShift: clamp01(0.5 + climaxIntensity * 0.5),
      windFoliageGain: 1.55 + radarAnomalyStrength * 1.45,
      wildlifeAlertLevel: clamp01(0.5 + radarAnomalyStrength * 0.5),
      particleIntensity: clamp01(0.45 + climaxIntensity * 0.55),
      facilityDisturbanceActive,
      sirenRequested,
      radarAnomalyStrength,
      chernobogSignal,
      voraxisSignal,
      climaxIntensity,
      audioMood,
      shouldSaveTitanSnapshot: justEnteredMoonset,
    };
  }

  if (phase === 'SUNRISE') {
    const t = clamp01(phaseMinute / SUNRISE_DURATION_MIN);
    return {
      terrestrialAlertLevel: lerp(0.35, 0.16, t),
      aquaticDisturbance: lerp(0.28, 0.12, t),
      aerialMigrationShift: lerp(0.32, 0.14, t),
      windFoliageGain: lerp(1.35, 1.08, t),
      wildlifeAlertLevel: lerp(0.3, 0.14, t),
      particleIntensity: lerp(0.32, 0.14, t),
      facilityDisturbanceActive: false,
      sirenRequested: false,
      radarAnomalyStrength: lerp(0.26, 0.08, t),
      chernobogSignal: 'aftermath',
      voraxisSignal: 'aftermath',
      climaxIntensity: 0,
      audioMood: 'dawn_recovery',
      shouldSaveTitanSnapshot: false,
    };
  }

  // MORNING (120m)
  const recover = smoothstep(0, 40, phaseMinute);
  const nextPrep = smoothstep(96, 120, phaseMinute);
  return {
    terrestrialAlertLevel: clamp01(lerp(0.16, 0.05, recover) + nextPrep * 0.12),
    aquaticDisturbance: clamp01(lerp(0.12, 0.04, recover) + nextPrep * 0.08),
    aerialMigrationShift: clamp01(lerp(0.14, 0.05, recover) + nextPrep * 0.1),
    windFoliageGain: lerp(1.08, 1.0, recover) + nextPrep * 0.2,
    wildlifeAlertLevel: clamp01(lerp(0.14, 0.04, recover) + nextPrep * 0.15),
    particleIntensity: lerp(0.14, 0.08, recover),
    facilityDisturbanceActive: false,
    sirenRequested: false,
    radarAnomalyStrength: lerp(0.08, 0.02, recover),
    chernobogSignal: 'aftermath',
    voraxisSignal: 'aftermath',
    climaxIntensity: 0,
    audioMood: phaseMinute >= 108 ? 'sunset_warm' : 'day_ambient',
    shouldSaveTitanSnapshot: false,
  };
}

export class BloodMoonWorldDirector {
  public totalElapsedMinutes = 0;
  public timeScale = DEFAULT_BLOOD_MOON_TIME_SCALE;
  public paused = false;
  public encounterHistoryCount = 0;
  public weatherSeed = 17;

  private lastPhase: BloodMoonPhase = 'MORNING';
  private lastSubPhase: WorldSubPhase = 'ecosystem_recovery';
  private lastRegionalWeather: RegionalWeatherSnapshot = {
    terrestrial: 'clear',
    aquatic: 'clear',
    aerial: 'clear',
  };
  private lastOutput: BloodMoonStepOutput | null = null;
  private moonsetSavedForCycle = -1;

  constructor(options?: { autoLoad?: boolean; initialElapsedMinutes?: number; timeScale?: number }) {
    if (typeof options?.initialElapsedMinutes === 'number' && Number.isFinite(options.initialElapsedMinutes)) {
      this.totalElapsedMinutes = Math.max(0, options.initialElapsedMinutes);
    }
    if (typeof options?.timeScale === 'number' && Number.isFinite(options.timeScale)) {
      this.timeScale = Math.max(0, options.timeScale);
    }
    if (options?.autoLoad !== false) {
      this.loadFromStorage();
    }
    const initSchedule = getCycleScheduleSnapshot(this.totalElapsedMinutes);
    const initPhase = resolvePhaseFromCycleMinute(initSchedule.cycleMinute);
    this.lastPhase = initPhase.phase;
    this.lastSubPhase = initPhase.subPhase;
  }

  public setTimeScale(inGameMinutesPerRealSec: number): void {
    this.timeScale = Math.max(0, Math.min(120, inGameMinutesPerRealSec));
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  /** Jumps smoothly to a minute offset inside the current cycle (useful for inspection & testing). */
  public jumpToCycleMinute(cycleMinute: number): BloodMoonStepOutput {
    const schedule = getCycleScheduleSnapshot(this.totalElapsedMinutes);
    const baseCycleStart = (schedule.cycleNumber - 1) * CYCLE_TOTAL_MINUTES;
    const clamped = ((cycleMinute % CYCLE_TOTAL_MINUTES) + CYCLE_TOTAL_MINUTES) % CYCLE_TOTAL_MINUTES;
    this.totalElapsedMinutes = baseCycleStart + clamped;
    return this.step(0);
  }

  /** Authoritative multiplayer server sync (idempotent, never resets an active encounter). */
  public applyServerSync(sync: BloodMoonSyncPayload): void {
    if (!Number.isFinite(sync.totalElapsedMinutes)) return;
    const incoming = Math.max(0, sync.totalElapsedMinutes);
    // Avoid jitter on sub-second drift while snapping cleanly on reconnect/join
    if (Math.abs(incoming - this.totalElapsedMinutes) > 0.35) {
      this.totalElapsedMinutes = incoming;
    }
    if (typeof sync.timeScale === 'number' && Number.isFinite(sync.timeScale)) {
      this.timeScale = Math.max(0, Math.min(120, sync.timeScale));
    }
  }

  public step(dtRealSec: number): BloodMoonStepOutput {
    const safeDt = Math.max(0, Math.min(0.25, dtRealSec));
    if (!this.paused && safeDt > 0) {
      this.totalElapsedMinutes += safeDt * this.timeScale;
    }

    const schedule = getCycleScheduleSnapshot(this.totalElapsedMinutes);
    const phaseInfo = resolvePhaseFromCycleMinute(schedule.cycleMinute);
    const weather = evaluateDynamicWeather(
      phaseInfo.phase,
      phaseInfo.phaseMinute,
      schedule.cycleNumber,
      this.weatherSeed
    );
    const regionalWeather = evaluateRegionalWeather(
      phaseInfo.phase,
      phaseInfo.phaseMinute,
      schedule.cycleNumber,
      this.weatherSeed
    );
    this.lastRegionalWeather = regionalWeather;
    const lighting = computeCelestialLighting(phaseInfo.phase, phaseInfo.phaseMinute, weather.kind);

    let justEnteredMoonset = false;
    if (
      phaseInfo.phase === 'BLOOD_MOON' &&
      phaseInfo.subPhase === 'blood_moon_sets' &&
      this.moonsetSavedForCycle !== schedule.cycleNumber
    ) {
      this.moonsetSavedForCycle = schedule.cycleNumber;
      this.encounterHistoryCount += 1;
      justEnteredMoonset = true;
    }

    const ecosystem = evaluateEcosystemSignals(phaseInfo.phase, phaseInfo.phaseMinute, justEnteredMoonset);
    this.lastPhase = phaseInfo.phase;
    this.lastSubPhase = phaseInfo.subPhase;
    const dayCycleNumber = ((schedule.cycleNumber - 1) % CYCLES_PER_DAY) + 1;
    const timeUntilNextBloodMoonMin = getTimeUntilNextBloodMoonMin(schedule.cycleMinute);

    const telemetry: BloodMoonTelemetry = {
      enabled: true,
      cycleNumber: schedule.cycleNumber,
      dayCycleNumber,
      dayNumber: schedule.dayNumber,
      phase: phaseInfo.phase,
      subPhase: phaseInfo.subPhase,
      subPhaseLabel: formatSubPhaseLabel(phaseInfo.phase, phaseInfo.subPhase),
      subPhaseRemainingMin: Number(phaseInfo.subPhaseRemainingMin.toFixed(2)),
      cycleMinute: Number(schedule.cycleMinute.toFixed(2)),
      phaseMinute: Number(phaseInfo.phaseMinute.toFixed(2)),
      phaseDurationMin: phaseInfo.phaseDurationMin,
      phaseRemainingMin: Number(phaseInfo.phaseRemainingMin.toFixed(2)),
      timeUntilNextBloodMoonMin: Number(timeUntilNextBloodMoonMin.toFixed(2)),
      totalElapsedMinutes: Number(this.totalElapsedMinutes.toFixed(2)),
      clock24hMinutes: Number(schedule.clock24hMinutes.toFixed(2)),
      formattedClock: schedule.formattedClock,
      weatherKind: weather.kind,
      regionalWeather,
      crimsonFactor: Number(lighting.crimsonFactor.toFixed(3)),
      moonElevation: Number(lighting.moonElevation.toFixed(3)),
      timeScale: this.timeScale,
      encounterHistoryCount: this.encounterHistoryCount,
      audioMood: ecosystem.audioMood,
      facilityDisturbanceActive: ecosystem.facilityDisturbanceActive,
      radarAnomalyStrength: Number(ecosystem.radarAnomalyStrength.toFixed(2)),
      chernobogSignal: ecosystem.chernobogSignal,
      voraxisSignal: ecosystem.voraxisSignal,
    };

    const output: BloodMoonStepOutput = {
      telemetry,
      lighting,
      weatherKind: weather.kind,
      regionalWeather,
      windSpeedMs: weather.windSpeedMs,
      rainIntensity: weather.rainIntensity,
      ecosystem,
    };
    this.lastOutput = output;
    return output;
  }

  public getLastOutput(): BloodMoonStepOutput {
    return this.lastOutput ?? this.step(0);
  }

  public getCurrentPhase(): BloodMoonPhase {
    return this.lastPhase;
  }

  public getCurrentSubPhase(): WorldSubPhase {
    return this.lastSubPhase;
  }

  public serialize(): BloodMoonSerializedState {
    const schedule = getCycleScheduleSnapshot(this.totalElapsedMinutes);
    return {
      version: 1,
      totalElapsedMinutes: this.totalElapsedMinutes,
      cycleNumber: schedule.cycleNumber,
      lastSavedAt: new Date().toISOString(),
      encounterHistoryCount: this.encounterHistoryCount,
      moonsetSavedForCycle: this.moonsetSavedForCycle,
      weatherSeed: this.weatherSeed,
      regionalWeather: { ...this.lastRegionalWeather },
      paused: this.paused,
      timeScale: this.timeScale,
    };
  }

  public deserialize(raw: Partial<BloodMoonSerializedState> | null | undefined): boolean {
    if (!raw || raw.version !== 1) return false;
    if (typeof raw.totalElapsedMinutes === 'number' && Number.isFinite(raw.totalElapsedMinutes)) {
      this.totalElapsedMinutes = Math.max(0, raw.totalElapsedMinutes);
    }
    if (typeof raw.encounterHistoryCount === 'number' && Number.isFinite(raw.encounterHistoryCount)) {
      this.encounterHistoryCount = Math.max(0, Math.floor(raw.encounterHistoryCount));
    }
    if (typeof raw.moonsetSavedForCycle === 'number' && Number.isFinite(raw.moonsetSavedForCycle)) {
      this.moonsetSavedForCycle = Math.floor(raw.moonsetSavedForCycle);
    }
    if (typeof raw.weatherSeed === 'number' && Number.isFinite(raw.weatherSeed)) {
      this.weatherSeed = raw.weatherSeed;
    }
    if (raw.regionalWeather && typeof raw.regionalWeather === 'object') {
      const rw = raw.regionalWeather;
      if (rw.terrestrial && rw.aquatic && rw.aerial) {
        this.lastRegionalWeather = {
          terrestrial: rw.terrestrial,
          aquatic: rw.aquatic,
          aerial: rw.aerial,
        };
      }
    }
    if (typeof raw.paused === 'boolean') {
      this.paused = raw.paused;
    }
    if (typeof raw.timeScale === 'number' && Number.isFinite(raw.timeScale)) {
      this.timeScale = Math.max(0, Math.min(120, raw.timeScale));
    }
    this.lastOutput = this.step(0);
    return true;
  }

  public saveToStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(BLOOD_MOON_SAVE_KEY, JSON.stringify(this.serialize()));
    } catch {
      // Non-fatal in private browsing / quota limits
    }
  }

  public loadFromStorage(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    try {
      const raw = window.localStorage.getItem(BLOOD_MOON_SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<BloodMoonSerializedState>;
      return this.deserialize(parsed);
    } catch {
      return false;
    }
  }
}
