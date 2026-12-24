/**
 * DAM DISASTER 2 — THE BLOOD MOON APOCALYPSE (PART 2 OF 3)
 * Central Three-Ecosystem Director & Phenomenon Activation Director:
 * - Coordinates the EXISTING terrestrial, aquatic, and aerial ecosystems without duplicating
 *   terrain, vegetation, water bodies, creatures, facilities, caverns, or Part 1 systems.
 * - Dynamically activates up to 15 condition-driven environmental phenomena (never all 15 at once,
 *   region-specific, respecting cooldowns & overlap groups so different cycles evolve naturally).
 * - Calculates 5 Apocalypse Intensity Levels (Disturbance -> Cataclysm) from real live world
 *   conditions with natural recovery and stabilization (never auto-escalates endlessly).
 * - Runs 5 condition-based Special Environmental Events (Crimson Wave, Silent Forest,
 *   Sky Distortion, Ancient Echo, Guardian's Warning linked to existing Voraxis state).
 * - Propagates cross-ecosystem disturbances and localized radial titan influence.
 * - Pure open-world environmental simulation: ZERO missions, quests, objectives, or forced actions.
 */

import type {
  BloodMoonPhase,
  BloodMoonStepOutput,
  ExtendedWeatherKind,
  WorldSubPhase,
} from './bloodMoonDirector';

export const ECOSYSTEM_SAVE_KEY = 'dd2_ecosystem_state_v1';

export type EcosystemDomain = 'terrestrial' | 'aquatic' | 'aerial';

export type EcosystemRegionId =
  | 'forest_ridge'
  | 'dam_basin'
  | 'deep_lake'
  | 'ocean_shelf'
  | 'primordial_rift'
  | 'hadal_cavern'
  | 'ancient_ruins'
  | 'sky_dome'
  | 'control_complex';

export type EnvironmentalPhenomenonId =
  | 'crimson_eclipse'
  | 'crimson_fog'
  | 'blood_aurora'
  | 'earth_resonance'
  | 'abyssal_signal'
  | 'crimson_storm'
  | 'facility_blackout'
  | 'shadow_movement'
  | 'skyfall_anomaly'
  | 'ancient_resonance'
  | 'bioluminescent_awakening'
  | 'mirror_waters'
  | 'aerial_migration'
  | 'deep_cavern_resonance'
  | 'false_dawn';

export type SpecialEnvironmentalEventId =
  | 'crimson_wave'
  | 'silent_forest'
  | 'sky_distortion'
  | 'ancient_echo'
  | 'guardians_warning';

export type ApocalypseIntensityLevel = 1 | 2 | 3 | 4 | 5;

export type TerrestrialWildlifeBehavior =
  | 'foraging'
  | 'resting'
  | 'alert'
  | 'seeking_shelter'
  | 'migrating'
  | 'grouping'
  | 'investigating'
  | 'silent_freeze';

export type AquaticWildlifeBehavior =
  | 'cruising'
  | 'diving_deep'
  | 'avoiding_disturbance'
  | 'schooling'
  | 'alert'
  | 'migrating'
  | 'investigating';

export type AerialWildlifeBehavior =
  | 'patrolling'
  | 'flocking'
  | 'ascending'
  | 'descending'
  | 'avoiding_storm'
  | 'migrating'
  | 'sheltering'
  | 'circling_anomaly';

export type EcosystemAudioCue =
  | 'crimson_fog_ambience'
  | 'earth_resonance'
  | 'abyssal_signal'
  | 'crimson_storm'
  | 'ancient_resonance'
  | 'sky_distortion'
  | 'false_dawn'
  | 'silent_forest'
  | 'blood_aurora'
  | 'cavern_resonance'
  | 'guardians_warning';

export interface PhenomenonDefinition {
  id: EnvironmentalPhenomenonId;
  label: string;
  ecosystemScope: EcosystemDomain | 'global';
  region: EcosystemRegionId;
  anchor: [number, number, number];
  radiusM: number;
  minIntensityLevel: ApocalypseIntensityLevel;
  overlapGroup: 'sky' | 'fog' | 'storm' | 'seismic' | 'aquatic' | 'facility' | 'mystic' | 'fauna';
  durationRangeMin: [number, number];
  cooldownMin: number;
  preferredPhases: BloodMoonPhase[];
  preferredWeather: ExtendedWeatherKind[];
  audioCue?: EcosystemAudioCue;
}

export const APOCALYPSE_INTENSITY_LABELS: Record<ApocalypseIntensityLevel, string> = {
  1: 'Disturbance',
  2: 'Escalation',
  3: 'Instability',
  4: 'Critical',
  5: 'Cataclysm',
};

export const ENVIRONMENTAL_PHENOMENA_CATALOG: PhenomenonDefinition[] = [
  {
    id: 'crimson_eclipse',
    label: 'Crimson Eclipse',
    ecosystemScope: 'global',
    region: 'sky_dome',
    anchor: [0, 180, -220],
    radiusM: 1800,
    minIntensityLevel: 3,
    overlapGroup: 'sky',
    durationRangeMin: [8, 16],
    cooldownMin: 48,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['clear', 'atmospheric_haze', 'regional_fog', 'strong_wind'],
    audioCue: 'sky_distortion',
  },
  {
    id: 'crimson_fog',
    label: 'Crimson Fog',
    ecosystemScope: 'terrestrial',
    region: 'forest_ridge',
    anchor: [65, 22, -90],
    radiusM: 420,
    minIntensityLevel: 1,
    overlapGroup: 'fog',
    durationRangeMin: [10, 22],
    cooldownMin: 26,
    preferredPhases: ['SUNSET', 'BLOOD_MOON', 'SUNRISE'],
    preferredWeather: ['regional_fog', 'ground_mist', 'morning_mist', 'atmospheric_haze'],
    audioCue: 'crimson_fog_ambience',
  },
  {
    id: 'blood_aurora',
    label: 'Blood Aurora',
    ecosystemScope: 'aerial',
    region: 'sky_dome',
    anchor: [0, 240, -450],
    radiusM: 1800,
    minIntensityLevel: 2,
    overlapGroup: 'sky',
    durationRangeMin: [12, 24],
    cooldownMin: 30,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['clear', 'strong_wind', 'ground_mist', 'regional_fog'],
    audioCue: 'blood_aurora',
  },
  {
    id: 'earth_resonance',
    label: 'Earth Resonance',
    ecosystemScope: 'terrestrial',
    region: 'dam_basin',
    anchor: [-8, 16, -24],
    radiusM: 520,
    minIntensityLevel: 2,
    overlapGroup: 'seismic',
    durationRangeMin: [6, 12],
    cooldownMin: 28,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['dust_storm', 'strong_wind', 'crimson_storm', 'clear'],
    audioCue: 'earth_resonance',
  },
  {
    id: 'abyssal_signal',
    label: 'Abyssal Signal',
    ecosystemScope: 'aquatic',
    region: 'deep_lake',
    anchor: [0, 50, -560],
    radiusM: 480,
    minIntensityLevel: 2,
    overlapGroup: 'aquatic',
    durationRangeMin: [8, 16],
    cooldownMin: 26,
    preferredPhases: ['BLOOD_MOON', 'SUNSET'],
    preferredWeather: ['heavy_rain', 'regional_fog', 'crimson_storm', 'thunderstorm'],
    audioCue: 'abyssal_signal',
  },
  {
    id: 'crimson_storm',
    label: 'Crimson Storm',
    ecosystemScope: 'global',
    region: 'dam_basin',
    anchor: [0, 90, -180],
    radiusM: 950,
    minIntensityLevel: 3,
    overlapGroup: 'storm',
    durationRangeMin: [10, 20],
    cooldownMin: 36,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['crimson_storm', 'thunderstorm', 'heavy_rain'],
    audioCue: 'crimson_storm',
  },
  {
    id: 'facility_blackout',
    label: 'Facility Blackout',
    ecosystemScope: 'terrestrial',
    region: 'control_complex',
    anchor: [-22, 12, -14],
    radiusM: 280,
    minIntensityLevel: 3,
    overlapGroup: 'facility',
    durationRangeMin: [5, 11],
    cooldownMin: 44,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['thunderstorm', 'crimson_storm', 'strong_wind', 'dust_storm'],
  },
  {
    id: 'shadow_movement',
    label: 'Shadow Movement',
    ecosystemScope: 'terrestrial',
    region: 'forest_ridge',
    anchor: [-85, 28, -140],
    radiusM: 360,
    minIntensityLevel: 1,
    overlapGroup: 'fog',
    durationRangeMin: [5, 10],
    cooldownMin: 24,
    preferredPhases: ['BLOOD_MOON', 'SUNSET'],
    preferredWeather: ['regional_fog', 'ground_mist', 'dust_storm', 'atmospheric_haze'],
    audioCue: 'crimson_fog_ambience',
  },
  {
    id: 'skyfall_anomaly',
    label: 'Skyfall Anomaly',
    ecosystemScope: 'aerial',
    region: 'sky_dome',
    anchor: [180, 260, -520],
    radiusM: 1400,
    minIntensityLevel: 2,
    overlapGroup: 'sky',
    durationRangeMin: [4, 9],
    cooldownMin: 38,
    preferredPhases: ['BLOOD_MOON', 'SUNSET'],
    preferredWeather: ['clear', 'atmospheric_haze', 'strong_wind'],
    audioCue: 'sky_distortion',
  },
  {
    id: 'ancient_resonance',
    label: 'Ancient Resonance',
    ecosystemScope: 'terrestrial',
    region: 'ancient_ruins',
    anchor: [0, 30, -1080],
    radiusM: 460,
    minIntensityLevel: 2,
    overlapGroup: 'mystic',
    durationRangeMin: [8, 16],
    cooldownMin: 34,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['regional_fog', 'ground_mist', 'atmospheric_haze', 'clear'],
    audioCue: 'ancient_resonance',
  },
  {
    id: 'bioluminescent_awakening',
    label: 'Bioluminescent Awakening',
    ecosystemScope: 'aquatic',
    region: 'ocean_shelf',
    anchor: [0, -10, 520],
    radiusM: 640,
    minIntensityLevel: 1,
    overlapGroup: 'aquatic',
    durationRangeMin: [10, 22],
    cooldownMin: 26,
    preferredPhases: ['BLOOD_MOON', 'SUNSET'],
    preferredWeather: ['clear', 'light_rain', 'ground_mist', 'regional_fog'],
  },
  {
    id: 'mirror_waters',
    label: 'Mirror Waters',
    ecosystemScope: 'aquatic',
    region: 'dam_basin',
    anchor: [30, 58, -140],
    radiusM: 460,
    minIntensityLevel: 1,
    overlapGroup: 'aquatic',
    durationRangeMin: [8, 14],
    cooldownMin: 30,
    preferredPhases: ['SUNSET', 'BLOOD_MOON', 'SUNRISE'],
    preferredWeather: ['clear', 'atmospheric_haze', 'morning_mist', 'ground_mist'],
  },
  {
    id: 'aerial_migration',
    label: 'Aerial Migration',
    ecosystemScope: 'aerial',
    region: 'forest_ridge',
    anchor: [0, 125, -240],
    radiusM: 900,
    minIntensityLevel: 1,
    overlapGroup: 'fauna',
    durationRangeMin: [10, 18],
    cooldownMin: 22,
    preferredPhases: ['SUNSET', 'BLOOD_MOON', 'SUNRISE', 'MORNING'],
    preferredWeather: ['strong_wind', 'crimson_storm', 'thunderstorm', 'clear', 'atmospheric_haze'],
  },
  {
    id: 'deep_cavern_resonance',
    label: 'Deep Cavern Resonance',
    ecosystemScope: 'aquatic',
    region: 'hadal_cavern',
    anchor: [-12, -408, -568],
    radiusM: 480,
    minIntensityLevel: 2,
    overlapGroup: 'seismic',
    durationRangeMin: [8, 18],
    cooldownMin: 32,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['regional_fog', 'crimson_storm', 'heavy_rain', 'dust_storm', 'clear'],
    audioCue: 'cavern_resonance',
  },
  {
    id: 'false_dawn',
    label: 'False Dawn',
    ecosystemScope: 'aerial',
    region: 'sky_dome',
    anchor: [240, 160, -180],
    radiusM: 1800,
    minIntensityLevel: 2,
    overlapGroup: 'sky',
    durationRangeMin: [4, 7],
    cooldownMin: 55,
    preferredPhases: ['BLOOD_MOON'],
    preferredWeather: ['clear', 'regional_fog', 'ground_mist', 'atmospheric_haze'],
    audioCue: 'false_dawn',
  },
];

export const PHENOMENON_MAP: Record<EnvironmentalPhenomenonId, PhenomenonDefinition> =
  ENVIRONMENTAL_PHENOMENA_CATALOG.reduce((acc, def) => {
    acc[def.id] = def;
    return acc;
  }, {} as Record<EnvironmentalPhenomenonId, PhenomenonDefinition>);

export interface ActivePhenomenonState {
  id: EnvironmentalPhenomenonId;
  label: string;
  ecosystemScope: EcosystemDomain | 'global';
  region: EcosystemRegionId;
  anchor: [number, number, number];
  radiusM: number;
  intensity: number; // 0..1 smoothly ramps up & down
  peakIntensity: number;
  durationMin: number;
  elapsedMin: number;
  remainingMin: number;
  startedAtTotalMin: number;
}

export interface ActiveSpecialEventState {
  id: SpecialEnvironmentalEventId;
  label: string;
  region: EcosystemRegionId;
  intensity: number; // 0..1
  durationMin: number;
  elapsedMin: number;
  remainingMin: number;
}

export interface TerrestrialEcosystemState {
  stability: number; // 0..1
  disturbance: number; // 0..1
  alertness: number; // 0..1
  weather: ExtendedWeatherKind;
  canopyWindFactor: number;
  foliageSwayAmp: number;
  wetnessLevel: number;
  groundMistLevel: number;
  soilDustLevel: number;
  dominantBehavior: TerrestrialWildlifeBehavior;
}

export interface AquaticEcosystemState {
  stability: number; // 0..1
  disturbance: number; // 0..1
  alertness: number; // 0..1
  weather: ExtendedWeatherKind;
  waveEnergy: number; // 0..1
  underwaterVisibility: number; // 0..1
  bioluminescence: number; // 0..1
  mirrorFactor: number; // 0..1
  abyssalSignalStrength: number; // 0..1
  dominantBehavior: AquaticWildlifeBehavior;
}

export interface AerialEcosystemState {
  stability: number; // 0..1
  disturbance: number; // 0..1
  alertness: number; // 0..1
  weather: ExtendedWeatherKind;
  windShear: number; // 0..1
  visibility: number; // 0..1
  cloudDensity: number; // 0..1
  auroraStrength: number; // 0..1
  skyDistortion: number; // 0..1
  dominantBehavior: AerialWildlifeBehavior;
}

export interface EcosystemVisualModifiers {
  foliageWindScale: number;
  foliageCrimsonScatter: number;
  groundDustBoost: number;
  groundMistBoost: number;
  wetnessTarget: number;
  groundVibration: number;
  waveEnergyBoost: number;
  waterMirrorFactor: number;
  waterCrimsonReflBoost: number;
  abyssalSignalGlow: number;
  underwaterClarityScale: number;
  bioluminescenceBoost: number;
  auroraBoost: number;
  cloudCrimsonBoost: number;
  skyDistortion: number;
  skyfallGlow: number;
  falseDawnBoost: number;
  eclipseDimming: number;
  facilityBlackoutFactor: number;
  cavernResonanceGlow: number;
  ancientResonanceGlow: number;
  shadowMovementStrength: number;
  silentForestFactor: number;
  audioSilenceFactor: number;
  activeAudioCues: EcosystemAudioCue[];
}

export interface EcosystemTelemetry {
  intensityLevel: ApocalypseIntensityLevel;
  intensityLabel: string;
  intensityScore: number; // 0..1
  globalStability: number; // 0..1
  activePhenomena: Array<{
    id: EnvironmentalPhenomenonId;
    label: string;
    region: EcosystemRegionId;
    intensity: number;
    remainingMin: number;
  }>;
  activeSpecialEvents: Array<{
    id: SpecialEnvironmentalEventId;
    label: string;
    region: EcosystemRegionId;
    intensity: number;
    remainingMin: number;
  }>;
  terrestrial: TerrestrialEcosystemState;
  aquatic: AquaticEcosystemState;
  aerial: AerialEcosystemState;
}

export interface EcosystemStepInput {
  dt: number;
  bloodMoon: BloodMoonStepOutput;
  activeDisasterCount?: number;
  rainIntensity?: number;
  windSpeedMs?: number;
  facilityGridBlackout?: boolean;
  playerPos?: { x: number; y: number; z: number };
  chernobog?: { x: number; y: number; z: number; awakened: boolean; beamFiring?: boolean };
  voraxis?: { x: number; y: number; z: number; awakened: boolean; duelPhase?: string };
  farLodMode?: boolean;
}

export interface EcosystemStepOutput {
  telemetry: EcosystemTelemetry;
  modifiers: EcosystemVisualModifiers;
  regionalInfluenceAtPlayer: number; // 0..1
  terrestrialTitanInfluence: number; // 0..1
  aquaticTitanInfluence: number; // 0..1
  aerialTitanInfluence: number; // 0..1
}

export interface EcosystemSyncPayload {
  intensityLevel: ApocalypseIntensityLevel;
  intensityScore: number;
  globalStability: number;
  activePhenomena: Array<{
    id: EnvironmentalPhenomenonId;
    region: EcosystemRegionId;
    intensity: number;
    remainingMin: number;
    durationMin: number;
  }>;
  activeSpecialEvents: Array<{
    id: SpecialEnvironmentalEventId;
    region: EcosystemRegionId;
    intensity: number;
    remainingMin: number;
    durationMin: number;
  }>;
  lastTickMs: number;
}

export interface EcosystemSerializedState {
  version: 1;
  savedAt: string;
  intensityLevel: ApocalypseIntensityLevel;
  intensityScore: number;
  terrestrialStability: number;
  aquaticStability: number;
  aerialStability: number;
  activePhenomena: ActivePhenomenonState[];
  activeSpecialEvents: ActiveSpecialEventState[];
  cooldownsUntilMin: Partial<Record<EnvironmentalPhenomenonId, number>>;
  recentPhenomenaHistory: EnvironmentalPhenomenonId[];
  lastEvaluatedCycle: number;
}

const SPECIAL_EVENT_LABELS: Record<SpecialEnvironmentalEventId, string> = {
  crimson_wave: 'Crimson Wave',
  silent_forest: 'Silent Forest',
  sky_distortion: 'Sky Distortion',
  ancient_echo: 'Ancient Echo',
  guardians_warning: "Guardian's Warning",
};

const SPECIAL_EVENT_REGIONS: Record<SpecialEnvironmentalEventId, EcosystemRegionId> = {
  crimson_wave: 'ocean_shelf',
  silent_forest: 'forest_ridge',
  sky_distortion: 'sky_dome',
  ancient_echo: 'ancient_ruins',
  guardians_warning: 'primordial_rift',
};

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function seededRoll(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function radialInfluence(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  radiusM: number
): number {
  const d = Math.hypot(px - ax, py - ay, pz - az);
  if (d >= radiusM) return 0;
  const k = 1 - d / Math.max(1, radiusM);
  return k * k;
}

export function computeApocalypseIntensity(params: {
  phase: BloodMoonPhase;
  subPhase: WorldSubPhase;
  phaseMinute: number;
  crimsonFactor: number;
  rainIntensity: number;
  windSpeedMs: number;
  activeDisasterCount: number;
  chernobogAwakened: boolean;
  voraxisAwakened: boolean;
  voraxisClashing: boolean;
  activePhenomenaCount: number;
}): { level: ApocalypseIntensityLevel; score: number } {
  let score = 0;

  // Phase baseline (allows full recovery during MORNING / SUNRISE)
  if (params.phase === 'MORNING') {
    score = 0.04 + Math.max(0, 1 - params.phaseMinute / 40) * 0.14;
  } else if (params.phase === 'SUNRISE') {
    score = lerp(0.28, 0.08, clamp01(params.phaseMinute / 24));
  } else if (params.phase === 'SUNSET') {
    score = lerp(0.1, 0.34, clamp01(params.phaseMinute / 24));
  } else {
    // BLOOD_MOON (120m) — shaped by actual live sub-phase, never forced upward across cycles
    const bmCurve = Math.sin(clamp01(params.phaseMinute / 120) * Math.PI);
    score = 0.24 + bmCurve * 0.34;
    if (params.subPhase === 'blood_moon_cataclysm') score += 0.24;
    else if (params.subPhase === 'major_environmental_disturbance') score += 0.16;
    else if (params.subPhase === 'world_instability') score += 0.1;
    else if (params.subPhase === 'blood_moon_sets') score -= 0.16;
  }

  // Real environmental & world contributions
  score += params.crimsonFactor * 0.16;
  score += clamp01(params.rainIntensity) * 0.08;
  score += clamp01((params.windSpeedMs - 6) / 22) * 0.08;
  score += Math.min(0.18, params.activeDisasterCount * 0.05);
  score += params.chernobogAwakened ? 0.11 : 0;
  score += params.voraxisAwakened ? 0.09 : 0;
  score += params.voraxisClashing ? 0.14 : 0;
  score += Math.min(0.1, params.activePhenomenaCount * 0.02);

  const clamped = clamp01(score);
  let level: ApocalypseIntensityLevel = 1;
  if (clamped >= 0.84) level = 5;
  else if (clamped >= 0.66) level = 4;
  else if (clamped >= 0.46) level = 3;
  else if (clamped >= 0.26) level = 2;

  return { level, score: Number(clamped.toFixed(3)) };
}

function maxConcurrentPhenomenaForLevel(level: ApocalypseIntensityLevel): number {
  switch (level) {
    case 5:
      return 5;
    case 4:
      return 4;
    case 3:
      return 3;
    case 2:
      return 2;
    default:
      return 1;
  }
}

export class EcosystemDirector {
  public activePhenomena: ActivePhenomenonState[] = [];
  public activeSpecialEvents: ActiveSpecialEventState[] = [];
  public intensityLevel: ApocalypseIntensityLevel = 1;
  public intensityScore = 0.08;

  private terrestrialStability = 0.96;
  private aquaticStability = 0.96;
  private aerialStability = 0.96;
  private cooldownsUntilMin: Partial<Record<EnvironmentalPhenomenonId, number>> = {};
  private recentPhenomenaHistory: EnvironmentalPhenomenonId[] = [];
  private lastEvaluatedCycle = -1;
  private lastActivationCheckTotalMin = -999;
  private lastSpecialEventCheckTotalMin = -999;
  private lastOutput: EcosystemStepOutput | null = null;
  private readonly _audioCuesScratch: EcosystemAudioCue[] = [];

  constructor(options?: { autoLoad?: boolean }) {
    if (options?.autoLoad !== false) {
      this.loadFromStorage();
    }
  }

  public getMaxConcurrentPhenomena(): number {
    return maxConcurrentPhenomenaForLevel(this.intensityLevel);
  }

  public step(input: EcosystemStepInput): EcosystemStepOutput {
    const dt = Math.max(0, Math.min(0.25, input.dt));
    const bm = input.bloodMoon;
    const bmTel = bm.telemetry;
    const bmTimeScale = bmTel.timeScale;
    const dMin = (dt * bmTimeScale); // elapsed in-game minutes this tick
    const totalMin = bmTel.totalElapsedMinutes;
    const phase = bmTel.phase;
    const subPhase = bmTel.subPhase;
    const regionalW = bm.regionalWeather;

    const rain = Math.max(bm.rainIntensity, input.rainIntensity ?? 0);
    const wind = Math.max(bm.windSpeedMs, input.windSpeedMs ?? 0);
    const chAwake = Boolean(input.chernobog?.awakened);
    const vxAwake = Boolean(input.voraxis?.awakened);
    const vxClashing =
      input.voraxis?.duelPhase === 'clashing' || input.voraxis?.duelPhase === 'finisher';
    const disasterCount = Math.max(0, input.activeDisasterCount ?? 0);

    // 1. Advance & expire active phenomena cleanly (smooth ramp in/out envelope)
    for (let i = this.activePhenomena.length - 1; i >= 0; i--) {
      const p = this.activePhenomena[i];
      p.elapsedMin += dMin;
      p.remainingMin = Math.max(0, p.durationMin - p.elapsedMin);
      const tNorm = clamp01(p.elapsedMin / Math.max(0.01, p.durationMin));
      const rampIn = clamp01(tNorm / 0.18);
      const rampOut = clamp01((1 - tNorm) / 0.2);
      p.intensity = Number((p.peakIntensity * Math.min(rampIn, rampOut)).toFixed(3));
      if (p.remainingMin <= 0) {
        const def = PHENOMENON_MAP[p.id];
        this.cooldownsUntilMin[p.id] = totalMin + (def?.cooldownMin ?? 25);
        this.activePhenomena.splice(i, 1);
      }
    }

    // 2. Advance & expire active special environmental events
    for (let i = this.activeSpecialEvents.length - 1; i >= 0; i--) {
      const ev = this.activeSpecialEvents[i];
      ev.elapsedMin += dMin;
      ev.remainingMin = Math.max(0, ev.durationMin - ev.elapsedMin);
      const tNorm = clamp01(ev.elapsedMin / Math.max(0.01, ev.durationMin));
      ev.intensity = Number(Math.min(clamp01(tNorm / 0.2), clamp01((1 - tNorm) / 0.22)).toFixed(3));
      if (ev.remainingMin <= 0) {
        this.activeSpecialEvents.splice(i, 1);
      }
    }

    // 3. Recompute dynamic Apocalypse Intensity Level (allows natural recovery!)
    const intensityCalc = computeApocalypseIntensity({
      phase,
      subPhase,
      phaseMinute: bmTel.phaseMinute,
      crimsonFactor: bm.lighting.crimsonFactor,
      rainIntensity: rain,
      windSpeedMs: wind,
      activeDisasterCount: disasterCount,
      chernobogAwakened: chAwake,
      voraxisAwakened: vxAwake,
      voraxisClashing: vxClashing,
      activePhenomenaCount: this.activePhenomena.length,
    });
    this.intensityLevel = intensityCalc.level;
    this.intensityScore = intensityCalc.score;

    // 4. Condition-based Phenomenon Activation Director (throttled for stability & variety)
    const shouldCheckActivation =
      totalMin - this.lastActivationCheckTotalMin >= 3.5 ||
      this.lastEvaluatedCycle !== bmTel.cycleNumber ||
      this.lastActivationCheckTotalMin > totalMin;
    if (shouldCheckActivation) {
      this.lastActivationCheckTotalMin = totalMin;
      this.lastEvaluatedCycle = bmTel.cycleNumber;
      this.tryActivateConditionalPhenomena(totalMin, bm, chAwake, vxAwake);
    }

    // 5. Condition-based Special Environmental Events
    const shouldCheckSpecial =
      totalMin - this.lastSpecialEventCheckTotalMin >= 5.0 ||
      this.lastSpecialEventCheckTotalMin > totalMin;
    if (shouldCheckSpecial) {
      this.lastSpecialEventCheckTotalMin = totalMin;
      this.tryActivateSpecialEvents(totalMin, bm, rain, wind, vxAwake, chAwake);
    }

    // 6. Accumulate visual/audio modifiers from active phenomena & special events
    const mods = this.computeModifiers(bm, rain, wind, Boolean(input.facilityGridBlackout));

    // 7. Localized radial titan influence (proportional to actual position, never blindly global)
    const pPos = input.playerPos ?? { x: 0, y: 12, z: 0 };
    let chInfl = 0;
    let vxInfl = 0;
    if (input.chernobog?.awakened) {
      chInfl = radialInfluence(
        pPos.x,
        pPos.y,
        pPos.z,
        input.chernobog.x,
        input.chernobog.y,
        input.chernobog.z,
        620
      );
      if (input.chernobog.beamFiring) chInfl = clamp01(chInfl * 1.35);
    }
    if (input.voraxis?.awakened) {
      vxInfl = radialInfluence(
        pPos.x,
        pPos.y,
        pPos.z,
        input.voraxis.x,
        input.voraxis.y,
        input.voraxis.z,
        700
      );
      if (vxClashing) vxInfl = clamp01(vxInfl * 1.35);
    }

    const terrestrialTitanInfluence = clamp01(Math.max(chInfl * 0.72, vxInfl * 0.85));
    const aquaticTitanInfluence = clamp01(Math.max(chInfl * 1.0, vxInfl * 0.65));
    const aerialTitanInfluence = clamp01(Math.max(chInfl * 0.55, vxInfl * 1.0));

    // 8. Cross-ecosystem coupled disturbance & stability simulation
    const weatherStress = clamp01(rain * 0.45 + clamp01((wind - 6) / 22) * 0.55);
    const terrWeather = regionalW.terrestrial;
    const aqWeather = regionalW.aquatic;
    const aerWeather = regionalW.aerial;

    const baseTerrDist = clamp01(
      bm.ecosystem.terrestrialAlertLevel * 0.5 +
        (terrWeather === 'crimson_storm' || terrWeather === 'thunderstorm' ? 0.3 : terrWeather === 'dust_storm' || terrWeather === 'strong_wind' ? 0.2 : 0.05) +
        mods.groundVibration * 0.35 +
        mods.shadowMovementStrength * 0.25 +
        terrestrialTitanInfluence * 0.35
    );
    const baseAqDist = clamp01(
      bm.ecosystem.aquaticDisturbance * 0.5 +
        (aqWeather === 'crimson_storm' || aqWeather === 'thunderstorm' ? 0.3 : aqWeather === 'heavy_rain' ? 0.22 : 0.05) +
        mods.abyssalSignalGlow * 0.3 +
        mods.cavernResonanceGlow * 0.25 +
        aquaticTitanInfluence * 0.35
    );
    const baseAerDist = clamp01(
      bm.ecosystem.aerialMigrationShift * 0.5 +
        (aerWeather === 'crimson_storm' || aerWeather === 'thunderstorm' ? 0.32 : aerWeather === 'strong_wind' ? 0.24 : 0.05) +
        mods.skyDistortion * 0.3 +
        mods.eclipseDimming * 0.2 +
        aerialTitanInfluence * 0.35
    );

    // Cross-ecosystem propagation (atmospheric/weather anomalies bleed gently into neighbor ecosystems)
    const terrDist = clamp01(baseTerrDist + baseAerDist * 0.16 + baseAqDist * 0.08 + weatherStress * 0.1);
    const aqDist = clamp01(baseAqDist + baseAerDist * 0.18 + baseTerrDist * 0.1 + weatherStress * 0.12);
    const aerDist = clamp01(baseAerDist + baseTerrDist * 0.14 + baseAqDist * 0.08 + weatherStress * 0.14);

    const stabilityStep = Math.min(1, Math.max(dt * 0.15, 0.02));
    this.terrestrialStability = lerp(this.terrestrialStability, 1 - terrDist * 0.72, stabilityStep);
    this.aquaticStability = lerp(this.aquaticStability, 1 - aqDist * 0.72, stabilityStep);
    this.aerialStability = lerp(this.aerialStability, 1 - aerDist * 0.72, stabilityStep);

    // 9. Distinct per-ecosystem wildlife behavior selection (species-level autonomy preserved)
    const terrestrialBehavior = this.resolveTerrestrialBehavior(phase, terrDist, terrWeather, mods);
    const aquaticBehavior = this.resolveAquaticBehavior(phase, aqDist, aqWeather, mods);
    const aerialBehavior = this.resolveAerialBehavior(phase, aerDist, aerWeather, mods);

    // 10. Compute regional influence at the player's current position
    let regionalInfluenceAtPlayer = 0;
    for (let i = 0; i < this.activePhenomena.length; i++) {
      const p = this.activePhenomena[i];
      const inf = radialInfluence(
        pPos.x,
        pPos.y,
        pPos.z,
        p.anchor[0],
        p.anchor[1],
        p.anchor[2],
        p.radiusM
      );
      regionalInfluenceAtPlayer = Math.max(regionalInfluenceAtPlayer, inf * p.intensity);
    }

    const terrestrial: TerrestrialEcosystemState = {
      stability: Number(this.terrestrialStability.toFixed(3)),
      disturbance: Number(terrDist.toFixed(3)),
      alertness: Number(clamp01(bm.ecosystem.wildlifeAlertLevel * 0.6 + terrDist * 0.5).toFixed(3)),
      weather: terrWeather,
      canopyWindFactor: Number(mods.foliageWindScale.toFixed(2)),
      foliageSwayAmp: Number(clamp01(0.18 + (wind / 24) * 0.52 + mods.groundVibration * 0.3).toFixed(3)),
      wetnessLevel: Number(mods.wetnessTarget.toFixed(3)),
      groundMistLevel: Number(clamp01(bm.lighting.groundMistDensity + mods.groundMistBoost).toFixed(3)),
      soilDustLevel: Number(clamp01(mods.groundDustBoost + (terrWeather === 'dust_storm' ? 0.5 : 0)).toFixed(3)),
      dominantBehavior: terrestrialBehavior,
    };

    const aquatic: AquaticEcosystemState = {
      stability: Number(this.aquaticStability.toFixed(3)),
      disturbance: Number(aqDist.toFixed(3)),
      alertness: Number(clamp01(bm.ecosystem.aquaticDisturbance * 0.55 + aqDist * 0.5).toFixed(3)),
      weather: aqWeather,
      waveEnergy: Number(clamp01(0.2 + (wind / 26) * 0.45 + mods.waveEnergyBoost * 0.4).toFixed(3)),
      underwaterVisibility: Number(clamp01(bm.lighting.underwaterLightScale * mods.underwaterClarityScale).toFixed(3)),
      bioluminescence: Number(clamp01(mods.bioluminescenceBoost).toFixed(3)),
      mirrorFactor: Number(clamp01(mods.waterMirrorFactor).toFixed(3)),
      abyssalSignalStrength: Number(clamp01(mods.abyssalSignalGlow).toFixed(3)),
      dominantBehavior: aquaticBehavior,
    };

    const aerial: AerialEcosystemState = {
      stability: Number(this.aerialStability.toFixed(3)),
      disturbance: Number(aerDist.toFixed(3)),
      alertness: Number(clamp01(bm.ecosystem.aerialMigrationShift * 0.55 + aerDist * 0.5).toFixed(3)),
      weather: aerWeather,
      windShear: Number(clamp01(wind / 26).toFixed(3)),
      visibility: Number(clamp01(1 - bm.lighting.fogDensity * 130 - mods.groundMistBoost * 0.28).toFixed(3)),
      cloudDensity: Number(clamp01(bm.lighting.cloudCover + mods.cloudCrimsonBoost * 0.2).toFixed(3)),
      auroraStrength: Number(clamp01(bm.lighting.auroraIntensity + mods.auroraBoost).toFixed(3)),
      skyDistortion: Number(clamp01(mods.skyDistortion).toFixed(3)),
      dominantBehavior: aerialBehavior,
    };

    const globalStability = Number(
      ((this.terrestrialStability + this.aquaticStability + this.aerialStability) / 3).toFixed(3)
    );

    const telemetry: EcosystemTelemetry = {
      intensityLevel: this.intensityLevel,
      intensityLabel: APOCALYPSE_INTENSITY_LABELS[this.intensityLevel],
      intensityScore: this.intensityScore,
      globalStability,
      activePhenomena: this.activePhenomena.map((p) => ({
        id: p.id,
        label: p.label,
        region: p.region,
        intensity: p.intensity,
        remainingMin: Number(p.remainingMin.toFixed(1)),
      })),
      activeSpecialEvents: this.activeSpecialEvents.map((ev) => ({
        id: ev.id,
        label: ev.label,
        region: ev.region,
        intensity: ev.intensity,
        remainingMin: Number(ev.remainingMin.toFixed(1)),
      })),
      terrestrial,
      aquatic,
      aerial,
    };

    const output: EcosystemStepOutput = {
      telemetry,
      modifiers: mods,
      regionalInfluenceAtPlayer: Number(clamp01(regionalInfluenceAtPlayer).toFixed(3)),
      terrestrialTitanInfluence: Number(terrestrialTitanInfluence.toFixed(3)),
      aquaticTitanInfluence: Number(aquaticTitanInfluence.toFixed(3)),
      aerialTitanInfluence: Number(aerialTitanInfluence.toFixed(3)),
    };
    this.lastOutput = output;
    return output;
  }

  private tryActivateConditionalPhenomena(
    totalMin: number,
    bm: BloodMoonStepOutput,
    chAwake: boolean,
    vxAwake: boolean
  ): void {
    const cap = maxConcurrentPhenomenaForLevel(this.intensityLevel);
    if (this.activePhenomena.length >= cap) return;

    const phase = bm.telemetry.phase;
    const cycle = bm.telemetry.cycleNumber;
    const bmMin = bm.telemetry.phaseMinute;
    const weatherSet = new Set<ExtendedWeatherKind>([
      bm.weatherKind,
      bm.regionalWeather.terrestrial,
      bm.regionalWeather.aquatic,
      bm.regionalWeather.aerial,
    ]);

    const usedGroups = new Set<string>();
    const activeIds = new Set<EnvironmentalPhenomenonId>();
    for (const p of this.activePhenomena) {
      activeIds.add(p.id);
      const def = PHENOMENON_MAP[p.id];
      if (def) usedGroups.add(def.overlapGroup);
    }

    const candidates: Array<{ def: PhenomenonDefinition; score: number }> = [];
    for (let i = 0; i < ENVIRONMENTAL_PHENOMENA_CATALOG.length; i++) {
      const def = ENVIRONMENTAL_PHENOMENA_CATALOG[i];
      if (activeIds.has(def.id)) continue;
      if (usedGroups.has(def.overlapGroup)) continue;
      if (this.intensityLevel < def.minIntensityLevel) continue;
      if (!def.preferredPhases.includes(phase)) continue;

      const cd = this.cooldownsUntilMin[def.id] ?? 0;
      if (totalMin < cd) continue;

      // Special timing rule: False Dawn only occurs in the final 25m of Blood Moon before actual sunrise
      if (def.id === 'false_dawn' && (phase !== 'BLOOD_MOON' || bmMin < 95 || bmMin > 118)) {
        continue;
      }
      // Deep Cavern Resonance favored when cavern disturbance / Chernobog is active
      if (def.id === 'deep_cavern_resonance' && phase === 'BLOOD_MOON' && bmMin < 30 && !chAwake) {
        continue;
      }

      let score = 0.25;
      if (def.preferredWeather.some((w) => weatherSet.has(w))) score += 0.45;
      if (def.id === 'deep_cavern_resonance' && chAwake) score += 0.55;
      if (def.id === 'ancient_resonance' && vxAwake) score += 0.45;
      if (def.id === 'crimson_storm' && weatherSet.has('crimson_storm')) score += 0.4;
      // Variety penalty if seen in the previous 2 activations so every Blood Moon feels distinct
      const recentIdx = this.recentPhenomenaHistory.indexOf(def.id);
      if (recentIdx >= 0 && recentIdx >= this.recentPhenomenaHistory.length - 4) {
        score -= 0.22;
      }

      const roll = seededRoll(cycle * 31.7 + Math.floor(totalMin / 4) * 7.3 + i * 19.1);
      score += roll * 0.6;
      candidates.push({ def, score });
    }

    if (candidates.length === 0) return;
    candidates.sort((a, b) => b.score - a.score);

    const pick = candidates[0];
    if (pick.score < 0.58) return;

    const durRoll = seededRoll(cycle * 17.3 + totalMin * 0.9 + pick.def.id.length * 13.7);
    const [dMinLo, dMinHi] = pick.def.durationRangeMin;
    const durationMin = dMinLo + durRoll * (dMinHi - dMinLo);
    const peakIntensity = clamp01(0.55 + this.intensityScore * 0.45);

    this.activePhenomena.push({
      id: pick.def.id,
      label: pick.def.label,
      ecosystemScope: pick.def.ecosystemScope,
      region: pick.def.region,
      anchor: [...pick.def.anchor] as [number, number, number],
      radiusM: pick.def.radiusM,
      intensity: 0.05,
      peakIntensity: Number(peakIntensity.toFixed(3)),
      durationMin: Number(durationMin.toFixed(2)),
      elapsedMin: 0,
      remainingMin: Number(durationMin.toFixed(2)),
      startedAtTotalMin: totalMin,
    });
    this.recentPhenomenaHistory.push(pick.def.id);
    if (this.recentPhenomenaHistory.length > 10) {
      this.recentPhenomenaHistory.shift();
    }
  }

  private tryActivateSpecialEvents(
    totalMin: number,
    bm: BloodMoonStepOutput,
    rain: number,
    wind: number,
    vxAwake: boolean,
    chAwake: boolean
  ): void {
    const activeIds = new Set(this.activeSpecialEvents.map((e) => e.id));
    const phase = bm.telemetry.phase;
    const cycle = bm.telemetry.cycleNumber;

    const spawnSpecial = (id: SpecialEnvironmentalEventId, durationMin: number) => {
      if (activeIds.has(id) || this.activeSpecialEvents.length >= 2) return;
      this.activeSpecialEvents.push({
        id,
        label: SPECIAL_EVENT_LABELS[id],
        region: SPECIAL_EVENT_REGIONS[id],
        intensity: 0.08,
        durationMin,
        elapsedMin: 0,
        remainingMin: durationMin,
      });
      activeIds.add(id);
    };

    // Condition-based Guardian's Warning tied to existing Voraxis state
    if (vxAwake && (chAwake || phase === 'BLOOD_MOON') && !activeIds.has('guardians_warning')) {
      spawnSpecial('guardians_warning', 9);
      return;
    }

    if (phase !== 'BLOOD_MOON') return;

    const roll = seededRoll(cycle * 53.1 + Math.floor(totalMin / 6) * 11.7);
    if (
      (bm.regionalWeather.aquatic === 'crimson_storm' || wind >= 18) &&
      roll > 0.62
    ) {
      spawnSpecial('crimson_wave', 7);
    } else if (
      (this.intensityLevel === 2 || this.intensityLevel === 3) &&
      rain < 0.25 &&
      roll < 0.28
    ) {
      spawnSpecial('silent_forest', 6);
    } else if (this.intensityLevel >= 3 && roll > 0.78) {
      spawnSpecial('sky_distortion', 6);
    } else if (bm.telemetry.phaseMinute >= 40 && bm.telemetry.phaseMinute <= 95 && roll > 0.4 && roll < 0.56) {
      spawnSpecial('ancient_echo', 8);
    }
  }

  private computeModifiers(
    bm: BloodMoonStepOutput,
    rain: number,
    wind: number,
    facilityGridBlackout: boolean
  ): EcosystemVisualModifiers {
    this._audioCuesScratch.length = 0;

    let foliageWindScale = bm.ecosystem.windFoliageGain;
    let foliageCrimsonScatter = bm.lighting.crimsonFactor * 0.65;
    let groundDustBoost = bm.ecosystem.particleIntensity * 0.45;
    let groundMistBoost = 0;
    let wetnessTarget = rain > 0.15 ? Math.max(0.55, rain) : bm.telemetry.phase === 'SUNRISE' ? 0.32 : 0.18;
    let groundVibration = 0;

    let waveEnergyBoost = 0;
    let waterMirrorFactor = 0;
    let waterCrimsonReflBoost = 0;
    let abyssalSignalGlow = 0;
    let underwaterClarityScale = 1.0;
    let bioluminescenceBoost = 0;

    let auroraBoost = 0;
    let cloudCrimsonBoost = 0;
    let skyDistortion = 0;
    let skyfallGlow = 0;
    let falseDawnBoost = 0;
    let eclipseDimming = 0;

    let facilityBlackoutFactor = facilityGridBlackout ? 0.72 : 0;
    let cavernResonanceGlow = 0;
    let ancientResonanceGlow = 0;
    let shadowMovementStrength = 0;
    let silentForestFactor = 0;
    let audioSilenceFactor = 0;

    for (let i = 0; i < this.activePhenomena.length; i++) {
      const p = this.activePhenomena[i];
      const k = p.intensity;
      const def = PHENOMENON_MAP[p.id];
      if (def?.audioCue && !this._audioCuesScratch.includes(def.audioCue)) {
        this._audioCuesScratch.push(def.audioCue);
      }

      switch (p.id) {
        case 'crimson_eclipse':
          eclipseDimming = Math.max(eclipseDimming, k * 0.7);
          cloudCrimsonBoost = Math.max(cloudCrimsonBoost, k * 0.48);
          foliageCrimsonScatter = Math.max(foliageCrimsonScatter, k * 0.85);
          break;
        case 'crimson_fog':
          groundMistBoost = Math.max(groundMistBoost, k * 0.65);
          foliageCrimsonScatter = Math.max(foliageCrimsonScatter, k * 0.6);
          break;
        case 'blood_aurora':
          auroraBoost = Math.max(auroraBoost, k * 0.88);
          waterCrimsonReflBoost = Math.max(waterCrimsonReflBoost, k * 0.25);
          break;
        case 'earth_resonance':
          groundVibration = Math.max(groundVibration, k * 0.72);
          groundDustBoost = Math.max(groundDustBoost, k * 0.82);
          foliageWindScale = Math.max(foliageWindScale, 1.5 + k * 1.4);
          break;
        case 'abyssal_signal':
          abyssalSignalGlow = Math.max(abyssalSignalGlow, k * 0.88);
          underwaterClarityScale *= 1 - k * 0.14;
          waveEnergyBoost = Math.max(waveEnergyBoost, k * 0.42);
          break;
        case 'crimson_storm':
          foliageWindScale = Math.max(foliageWindScale, 2.2 + k * 1.4);
          waveEnergyBoost = Math.max(waveEnergyBoost, k * 0.85);
          cloudCrimsonBoost = Math.max(cloudCrimsonBoost, k * 0.62);
          wetnessTarget = Math.max(wetnessTarget, 0.82 + k * 0.16);
          groundMistBoost = Math.max(groundMistBoost, k * 0.35);
          break;
        case 'facility_blackout':
          facilityBlackoutFactor = Math.max(facilityBlackoutFactor, k * 0.85);
          break;
        case 'shadow_movement':
          shadowMovementStrength = Math.max(shadowMovementStrength, k * 0.85);
          groundMistBoost = Math.max(groundMistBoost, k * 0.28);
          break;
        case 'skyfall_anomaly':
          skyfallGlow = Math.max(skyfallGlow, k * 0.92);
          cloudCrimsonBoost = Math.max(cloudCrimsonBoost, k * 0.35);
          waterCrimsonReflBoost = Math.max(waterCrimsonReflBoost, k * 0.3);
          break;
        case 'ancient_resonance':
          ancientResonanceGlow = Math.max(ancientResonanceGlow, k * 0.86);
          groundDustBoost = Math.max(groundDustBoost, k * 0.45);
          break;
        case 'bioluminescent_awakening':
          bioluminescenceBoost = Math.max(bioluminescenceBoost, k * 0.95);
          underwaterClarityScale = Math.min(1.25, underwaterClarityScale + k * 0.18);
          break;
        case 'mirror_waters':
          waterMirrorFactor = Math.max(waterMirrorFactor, k * 0.9);
          waterCrimsonReflBoost = Math.max(waterCrimsonReflBoost, k * 0.45);
          break;
        case 'aerial_migration':
          foliageWindScale = Math.max(foliageWindScale, 1.35 + k * 0.55);
          break;
        case 'deep_cavern_resonance':
          cavernResonanceGlow = Math.max(cavernResonanceGlow, k * 0.92);
          groundVibration = Math.max(groundVibration, k * 0.45);
          abyssalSignalGlow = Math.max(abyssalSignalGlow, k * 0.5);
          break;
        case 'false_dawn':
          falseDawnBoost = Math.max(falseDawnBoost, k * 0.65);
          break;
      }
    }

    for (let i = 0; i < this.activeSpecialEvents.length; i++) {
      const ev = this.activeSpecialEvents[i];
      const k = ev.intensity;
      switch (ev.id) {
        case 'crimson_wave':
          waveEnergyBoost = Math.max(waveEnergyBoost, k * 0.92);
          waterCrimsonReflBoost = Math.max(waterCrimsonReflBoost, k * 0.52);
          break;
        case 'silent_forest':
          silentForestFactor = Math.max(silentForestFactor, k);
          audioSilenceFactor = Math.max(audioSilenceFactor, k * 0.58);
          if (!this._audioCuesScratch.includes('silent_forest')) {
            this._audioCuesScratch.push('silent_forest');
          }
          break;
        case 'sky_distortion':
          skyDistortion = Math.max(skyDistortion, k * 0.85);
          if (!this._audioCuesScratch.includes('sky_distortion')) {
            this._audioCuesScratch.push('sky_distortion');
          }
          break;
        case 'ancient_echo':
          ancientResonanceGlow = Math.max(ancientResonanceGlow, k * 0.72);
          if (!this._audioCuesScratch.includes('ancient_resonance')) {
            this._audioCuesScratch.push('ancient_resonance');
          }
          break;
        case 'guardians_warning':
          auroraBoost = Math.max(auroraBoost, k * 0.42);
          groundVibration = Math.max(groundVibration, k * 0.36);
          if (!this._audioCuesScratch.includes('guardians_warning')) {
            this._audioCuesScratch.push('guardians_warning');
          }
          break;
      }
    }

    // Wind boosts baseline dust gently during dry weather
    if (rain < 0.15 && wind > 10) {
      groundDustBoost = Math.max(groundDustBoost, clamp01((wind - 10) / 18) * 0.6);
    }

    return {
      foliageWindScale: Math.min(3.8, foliageWindScale),
      foliageCrimsonScatter: clamp01(foliageCrimsonScatter),
      groundDustBoost: clamp01(groundDustBoost),
      groundMistBoost: clamp01(groundMistBoost),
      wetnessTarget: clamp01(wetnessTarget),
      groundVibration: clamp01(groundVibration),
      waveEnergyBoost: clamp01(waveEnergyBoost),
      waterMirrorFactor: clamp01(waterMirrorFactor),
      waterCrimsonReflBoost: clamp01(waterCrimsonReflBoost),
      abyssalSignalGlow: clamp01(abyssalSignalGlow),
      underwaterClarityScale: Math.max(0.55, Math.min(1.25, underwaterClarityScale)),
      bioluminescenceBoost: clamp01(bioluminescenceBoost),
      auroraBoost: clamp01(auroraBoost),
      cloudCrimsonBoost: clamp01(cloudCrimsonBoost),
      skyDistortion: clamp01(skyDistortion),
      skyfallGlow: clamp01(skyfallGlow),
      falseDawnBoost: clamp01(falseDawnBoost),
      eclipseDimming: clamp01(eclipseDimming),
      facilityBlackoutFactor: clamp01(facilityBlackoutFactor),
      cavernResonanceGlow: clamp01(cavernResonanceGlow),
      ancientResonanceGlow: clamp01(ancientResonanceGlow),
      shadowMovementStrength: clamp01(shadowMovementStrength),
      silentForestFactor: clamp01(silentForestFactor),
      audioSilenceFactor: clamp01(audioSilenceFactor),
      activeAudioCues: [...this._audioCuesScratch],
    };
  }

  private resolveTerrestrialBehavior(
    phase: BloodMoonPhase,
    disturbance: number,
    weather: ExtendedWeatherKind,
    mods: EcosystemVisualModifiers
  ): TerrestrialWildlifeBehavior {
    if (mods.silentForestFactor > 0.35) return 'silent_freeze';
    if (weather === 'crimson_storm' || weather === 'thunderstorm' || disturbance > 0.78) {
      return 'seeking_shelter';
    }
    if (mods.shadowMovementStrength > 0.4) return 'investigating';
    if (phase === 'BLOOD_MOON') {
      if (disturbance > 0.56) return 'migrating';
      if (disturbance > 0.36) return 'grouping';
      return 'alert';
    }
    if (phase === 'SUNSET') return 'grouping';
    if (phase === 'SUNRISE') return 'resting';
    return disturbance > 0.25 ? 'alert' : 'foraging';
  }

  private resolveAquaticBehavior(
    phase: BloodMoonPhase,
    disturbance: number,
    weather: ExtendedWeatherKind,
    mods: EcosystemVisualModifiers
  ): AquaticWildlifeBehavior {
    if (mods.abyssalSignalGlow > 0.45) return 'investigating';
    if (disturbance > 0.72 || mods.cavernResonanceGlow > 0.5) return 'avoiding_disturbance';
    if (weather === 'crimson_storm' || weather === 'thunderstorm') return 'diving_deep';
    if (phase === 'BLOOD_MOON') {
      return disturbance > 0.42 ? 'migrating' : 'schooling';
    }
    if (phase === 'SUNSET') return 'alert';
    return 'cruising';
  }

  private resolveAerialBehavior(
    phase: BloodMoonPhase,
    disturbance: number,
    weather: ExtendedWeatherKind,
    mods: EcosystemVisualModifiers
  ): AerialWildlifeBehavior {
    if (weather === 'crimson_storm' || weather === 'thunderstorm') return 'avoiding_storm';
    if (this.activePhenomena.some((p) => p.id === 'aerial_migration')) return 'migrating';
    if (mods.skyDistortion > 0.45 || mods.skyfallGlow > 0.45) return 'circling_anomaly';
    if (disturbance > 0.75) return 'sheltering';
    if (phase === 'BLOOD_MOON') return disturbance > 0.4 ? 'ascending' : 'flocking';
    if (phase === 'SUNSET') return 'descending';
    return 'patrolling';
  }

  public getLastOutput(): EcosystemStepOutput | null {
    return this.lastOutput;
  }

  public createSyncPayload(): EcosystemSyncPayload {
    return {
      intensityLevel: this.intensityLevel,
      intensityScore: this.intensityScore,
      globalStability: Number(
        ((this.terrestrialStability + this.aquaticStability + this.aerialStability) / 3).toFixed(3)
      ),
      activePhenomena: this.activePhenomena.map((p) => ({
        id: p.id,
        region: p.region,
        intensity: p.intensity,
        remainingMin: Number(p.remainingMin.toFixed(2)),
        durationMin: p.durationMin,
      })),
      activeSpecialEvents: this.activeSpecialEvents.map((e) => ({
        id: e.id,
        region: e.region,
        intensity: e.intensity,
        remainingMin: Number(e.remainingMin.toFixed(2)),
        durationMin: e.durationMin,
      })),
      lastTickMs: Date.now(),
    };
  }

  /** Idempotent authoritative multiplayer sync — prevents duplicate phenomena across clients. */
  public applyServerSync(sync: Partial<EcosystemSyncPayload> | null | undefined): void {
    if (!sync || typeof sync !== 'object') return;
    if (
      typeof sync.intensityLevel === 'number' &&
      sync.intensityLevel >= 1 &&
      sync.intensityLevel <= 5
    ) {
      this.intensityLevel = Math.round(sync.intensityLevel) as ApocalypseIntensityLevel;
    }
    if (typeof sync.intensityScore === 'number' && Number.isFinite(sync.intensityScore)) {
      this.intensityScore = clamp01(sync.intensityScore);
    }
    if (Array.isArray(sync.activePhenomena)) {
      const seen = new Set<EnvironmentalPhenomenonId>();
      const rebuilt: ActivePhenomenonState[] = [];
      for (const incoming of sync.activePhenomena) {
        const def = PHENOMENON_MAP[incoming.id];
        if (!def || seen.has(def.id)) continue;
        seen.add(def.id);
        const dur = Math.max(0.5, incoming.durationMin || 10);
        const rem = Math.max(0, Math.min(dur, incoming.remainingMin ?? dur));
        rebuilt.push({
          id: def.id,
          label: def.label,
          ecosystemScope: def.ecosystemScope,
          region: incoming.region || def.region,
          anchor: [...def.anchor] as [number, number, number],
          radiusM: def.radiusM,
          intensity: clamp01(incoming.intensity ?? 0.5),
          peakIntensity: Math.max(0.5, clamp01(incoming.intensity ?? 0.7)),
          durationMin: dur,
          elapsedMin: dur - rem,
          remainingMin: rem,
          startedAtTotalMin: 0,
        });
      }
      this.activePhenomena = rebuilt;
    }
    if (Array.isArray(sync.activeSpecialEvents)) {
      const seen = new Set<SpecialEnvironmentalEventId>();
      const rebuilt: ActiveSpecialEventState[] = [];
      for (const ev of sync.activeSpecialEvents) {
        if (!SPECIAL_EVENT_LABELS[ev.id] || seen.has(ev.id)) continue;
        seen.add(ev.id);
        const dur = Math.max(0.5, ev.durationMin || 6);
        const rem = Math.max(0, Math.min(dur, ev.remainingMin ?? dur));
        rebuilt.push({
          id: ev.id,
          label: SPECIAL_EVENT_LABELS[ev.id],
          region: ev.region || SPECIAL_EVENT_REGIONS[ev.id],
          intensity: clamp01(ev.intensity ?? 0.5),
          durationMin: dur,
          elapsedMin: dur - rem,
          remainingMin: rem,
        });
      }
      this.activeSpecialEvents = rebuilt;
    }
  }

  public serialize(): EcosystemSerializedState {
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      intensityLevel: this.intensityLevel,
      intensityScore: this.intensityScore,
      terrestrialStability: this.terrestrialStability,
      aquaticStability: this.aquaticStability,
      aerialStability: this.aerialStability,
      activePhenomena: this.activePhenomena.map((p) => ({
        ...p,
        anchor: [...p.anchor] as [number, number, number],
      })),
      activeSpecialEvents: this.activeSpecialEvents.map((e) => ({ ...e })),
      cooldownsUntilMin: { ...this.cooldownsUntilMin },
      recentPhenomenaHistory: [...this.recentPhenomenaHistory],
      lastEvaluatedCycle: this.lastEvaluatedCycle,
    };
  }

  public deserialize(raw: Partial<EcosystemSerializedState> | null | undefined): boolean {
    if (!raw || raw.version !== 1) return false;
    if (
      typeof raw.intensityLevel === 'number' &&
      raw.intensityLevel >= 1 &&
      raw.intensityLevel <= 5
    ) {
      this.intensityLevel = Math.round(raw.intensityLevel) as ApocalypseIntensityLevel;
    }
    if (typeof raw.intensityScore === 'number' && Number.isFinite(raw.intensityScore)) {
      this.intensityScore = clamp01(raw.intensityScore);
    }
    if (typeof raw.terrestrialStability === 'number' && Number.isFinite(raw.terrestrialStability)) {
      this.terrestrialStability = clamp01(raw.terrestrialStability);
    }
    if (typeof raw.aquaticStability === 'number' && Number.isFinite(raw.aquaticStability)) {
      this.aquaticStability = clamp01(raw.aquaticStability);
    }
    if (typeof raw.aerialStability === 'number' && Number.isFinite(raw.aerialStability)) {
      this.aerialStability = clamp01(raw.aerialStability);
    }
    if (Array.isArray(raw.activePhenomena)) {
      this.activePhenomena = raw.activePhenomena
        .filter((p) => p && PHENOMENON_MAP[p.id] && p.remainingMin > 0)
        .map((p) => ({
          ...p,
          anchor: [...PHENOMENON_MAP[p.id].anchor] as [number, number, number],
        }));
    }
    if (Array.isArray(raw.activeSpecialEvents)) {
      this.activeSpecialEvents = raw.activeSpecialEvents
        .filter((e) => e && SPECIAL_EVENT_LABELS[e.id] && e.remainingMin > 0)
        .map((e) => ({ ...e }));
    }
    if (raw.cooldownsUntilMin && typeof raw.cooldownsUntilMin === 'object') {
      this.cooldownsUntilMin = { ...raw.cooldownsUntilMin };
    }
    if (Array.isArray(raw.recentPhenomenaHistory)) {
      this.recentPhenomenaHistory = raw.recentPhenomenaHistory.filter(
        (id) => Boolean(PHENOMENON_MAP[id])
      );
    }
    if (typeof raw.lastEvaluatedCycle === 'number' && Number.isFinite(raw.lastEvaluatedCycle)) {
      this.lastEvaluatedCycle = raw.lastEvaluatedCycle;
    }
    return true;
  }

  public saveToStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(ECOSYSTEM_SAVE_KEY, JSON.stringify(this.serialize()));
    } catch {
      // Non-fatal in private browsing / quota limits
    }
  }

  public loadFromStorage(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    try {
      const raw = window.localStorage.getItem(ECOSYSTEM_SAVE_KEY);
      if (!raw) return false;
      return this.deserialize(JSON.parse(raw) as Partial<EcosystemSerializedState>);
    } catch {
      return false;
    }
  }
}
