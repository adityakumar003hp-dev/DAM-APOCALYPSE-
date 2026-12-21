import {
  HABITAT_BY_ID,
  MEGA_HABITATS,
  PRIMORDIAL_SPECIES_CATALOG,
  SPECIES_BY_ID,
  type EcosystemHabitatId,
  type TrophicLevel,
} from './primordialSpeciesCatalog';

export type WildlifeVoraxisResponse =
  | 'calm_protected'
  | 'cautious_watch'
  | 'fleeing_disturbance'
  | 'dormant_hold'
  | 'normal_foraging';

export type EcosystemLodTier = 'nearby_full' | 'mid_simplified' | 'distant_statistical';

export interface HabitatEnvState {
  habitatId: EcosystemHabitatId;
  temperatureC: number;
  waterQualityPct: number;
  waterDepthM: number;
  oxygenPct: number;
  humidityPct: number;
  atmosphericStabilityPct: number;
  geothermalActivityPct: number;
  lightIntensityPct: number;
  vegetationHealthPct: number;
  biologicalActivityPct: number;
  nutrientPoolPct: number;
  voraxisInfluencePct: number;
  wildlifeResponse: WildlifeVoraxisResponse;
  activeDisturbance: string | null;
  disturbanceTimerSec: number;
  migrationActivityPct: number;
  nestingSuccessPct: number;
}

export interface SpeciesRuntimeState {
  id: string;
  population: number;
  growthRatePct: number;
  healthPct: number;
  stressPct: number;
  migrationFlux: number;
  discovered: boolean;
  discoveredAtSec: number | null;
  observations: number;
  voraxisResponse: WildlifeVoraxisResponse;
  lodTier: EcosystemLodTier;
  activeBehavior: string;
}

export interface EcosystemHistoryPoint {
  timeSec: number;
  totalPopulation: number;
  producersPop: number;
  primaryPop: number;
  secondaryPop: number;
  tertiaryPop: number;
  decomposersPop: number;
  stabilityPct: number;
  envHealthPct: number;
  discoveredCount: number;
}

export interface EcosystemLogEntry {
  id: string;
  timeSec: number;
  kind: 'discovery' | 'migration' | 'disturbance' | 'recovery' | 'voraxis' | 'observation';
  habitatId: EcosystemHabitatId | 'all';
  message: string;
}

export interface HabitatTelemetrySnapshot {
  id: EcosystemHabitatId;
  code: string;
  name: string;
  shortName: string;
  speciesCount: number;
  discoveredCount: number;
  totalPopulation: number;
  carryingCapacity: number;
  env: HabitatEnvState;
}

export interface TrophicTierSummary {
  level: TrophicLevel;
  label: string;
  speciesCount: number;
  totalPopulation: number;
  avgHealthPct: number;
  avgStressPct: number;
  topSpeciesIds: string[];
}

export interface EcosystemTelemetrySnapshot {
  simTimeSec: number;
  totalSpecies: number;
  discoveredSpecies: number;
  undiscoveredSpecies: number;
  totalLivingPopulation: number;
  activeHabitats: number;
  ecosystemStabilityPct: number;
  environmentalHealthPct: number;
  biologicalActivityPct: number;
  nutrientCyclePct: number;
  lodCounts: {
    nearbyFull: number;
    midSimplified: number;
    distantStatistical: number;
  };
  voraxisAura: {
    influenceRadiusM: number;
    sanctuaryCalmPct: number;
    disturbanceIntensityPct: number;
    activeAbilityTrigger: string | null;
    chernobogLinkActive: boolean;
  };
  habitats: HabitatTelemetrySnapshot[];
  trophicSummary: TrophicTierSummary[];
  speciesStates: Record<string, SpeciesRuntimeState>;
  history: EcosystemHistoryPoint[];
  logs: EcosystemLogEntry[];
}

export interface EcosystemStepContext {
  dt: number;
  elapsed: number;
  probePos: { x: number; y: number; z: number };
  visionModeActive: boolean;
  voraxisPos: { x: number; y: number; z: number };
  voraxisAwakened: boolean;
  voraxisEvolutionTier: number;
  voraxisBehaviorState: string;
  voraxisActiveAbilityIds: string[];
  chernobogAwakened: boolean;
}

const STORAGE_KEY = 'dam_disaster_primordial_ecosystem_v1';

const TROPHIC_ORDER: readonly { level: TrophicLevel; label: string }[] = [
  { level: 'producer', label: 'Producers' },
  { level: 'primary_consumer', label: 'Primary Consumers' },
  { level: 'secondary_consumer', label: 'Secondary Consumers' },
  { level: 'tertiary_consumer', label: 'Tertiary Consumers' },
  { level: 'decomposer', label: 'Decomposers' },
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

interface PersistedEcoSave {
  discoveredIds: string[];
  observations: Record<string, number>;
  logs: EcosystemLogEntry[];
}

/**
 * Persistent, deterministic living ecosystem simulation for the 210 unique species
 * across the 7 Mega Habitats inside The Primordial Expanse.
 */
export class PrimordialEcosystemSim {
  public readonly habitatEnv: Record<EcosystemHabitatId, HabitatEnvState>;
  public readonly speciesStates: Record<string, SpeciesRuntimeState>;
  public readonly history: EcosystemHistoryPoint[] = [];
  public readonly logs: EcosystemLogEntry[] = [];

  private simTimeSec = 0;
  private accumTickSec = 0;
  private historyAccumSec = 0;
  private saveAccumSec = 0;
  private logSeq = 1;
  private lastVoraxisDisturbActive = false;
  private lastChernobogAlert = false;
  private habitatIndexCursor = 0;
  private cachedSnapshot: EcosystemTelemetrySnapshot | null = null;
  private snapshotDirty = true;
  private lastSnapshotSimTime = -1;

  private lastVoraxisAura = {
    influenceRadiusM: 320,
    sanctuaryCalmPct: 92,
    disturbanceIntensityPct: 0,
    activeAbilityTrigger: null as string | null,
    chernobogLinkActive: false,
  };

  private lodCounts = {
    nearbyFull: 0,
    midSimplified: 0,
    distantStatistical: 0,
  };

  constructor(enablePersistence = true) {
    this.habitatEnv = {} as Record<EcosystemHabitatId, HabitatEnvState>;
    for (const h of MEGA_HABITATS) {
      this.habitatEnv[h.id] = {
        habitatId: h.id,
        temperatureC: h.baseEnv.temperatureC,
        waterQualityPct: h.baseEnv.waterQualityPct,
        waterDepthM: h.baseEnv.waterDepthM,
        oxygenPct: h.baseEnv.oxygenPct,
        humidityPct: h.baseEnv.humidityPct,
        atmosphericStabilityPct: h.baseEnv.atmosphericStabilityPct,
        geothermalActivityPct: h.baseEnv.geothermalActivityPct,
        lightIntensityPct: h.baseEnv.lightIntensityPct,
        vegetationHealthPct: h.baseEnv.vegetationHealthPct,
        biologicalActivityPct: 78,
        nutrientPoolPct: 76,
        voraxisInfluencePct: h.id === 'voraxis_sanctuary' ? 96 : 28,
        wildlifeResponse: h.id === 'voraxis_sanctuary' ? 'calm_protected' : 'normal_foraging',
        activeDisturbance: null,
        disturbanceTimerSec: 0,
        migrationActivityPct: 18,
        nestingSuccessPct: 84,
      };
    }

    this.speciesStates = {};
    for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
      // Seed initial baseline discoveries for the most common entrance/tunnel & ocean species
      const initialDiscovered =
        sp.habitatId === 'sunken_rift_network' && sp.rarity === 'common' && sp.category !== 'rare_undiscovered';
      this.speciesStates[sp.id] = {
        id: sp.id,
        population: sp.initialPopulation,
        growthRatePct: 0,
        healthPct: 92,
        stressPct: 6,
        migrationFlux: 0,
        discovered: initialDiscovered,
        discoveredAtSec: initialDiscovered ? 0 : null,
        observations: initialDiscovered ? 1 : 0,
        voraxisResponse:
          sp.habitatId === 'voraxis_sanctuary' ? 'calm_protected' : 'normal_foraging',
        lodTier: 'distant_statistical',
        activeBehavior: sp.behaviorProfile,
      };
    }

    if (enablePersistence) {
      this.loadPersistence();
    }

    this.pushLog(
      'voraxis',
      'voraxis_sanctuary',
      'Primordial Expanse telemetry online: 210 species linked across 7 mega habitats under Voraxis Apex Guardian balance.'
    );
    this.recordHistoryPoint();
  }

  private pushLog(
    kind: EcosystemLogEntry['kind'],
    habitatId: EcosystemHabitatId | 'all',
    message: string
  ): void {
    this.logs.unshift({
      id: `ecolog_${this.logSeq++}`,
      timeSec: Number(this.simTimeSec.toFixed(1)),
      kind,
      habitatId,
      message,
    });
    if (this.logs.length > 48) {
      this.logs.length = 48;
    }
  }

  private loadPersistence(): void {
    const store = getSafeStorage();
    if (!store) return;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedEcoSave>;
      if (Array.isArray(parsed.discoveredIds)) {
        for (const id of parsed.discoveredIds) {
          if (this.speciesStates[id]) {
            this.speciesStates[id].discovered = true;
            this.speciesStates[id].discoveredAtSec = 0;
          }
        }
      }
      if (parsed.observations && typeof parsed.observations === 'object') {
        for (const [id, count] of Object.entries(parsed.observations)) {
          if (this.speciesStates[id] && typeof count === 'number' && Number.isFinite(count)) {
            this.speciesStates[id].observations = Math.max(0, Math.round(count));
          }
        }
      }
      if (Array.isArray(parsed.logs)) {
        this.logs.splice(0, this.logs.length, ...parsed.logs.slice(0, 24));
      }
    } catch {
      // Ignore malformed browser storage
    }
  }

  public savePersistence(): void {
    const store = getSafeStorage();
    if (!store) return;
    try {
      const discoveredIds: string[] = [];
      const observations: Record<string, number> = {};
      for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
        const st = this.speciesStates[sp.id];
        if (st.discovered) discoveredIds.push(sp.id);
        if (st.observations > 0) observations[sp.id] = st.observations;
      }
      const payload: PersistedEcoSave = {
        discoveredIds,
        observations,
        logs: this.logs.slice(0, 24),
      };
      store.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota safe
    }
  }

  /** Manual / Dossier field action: scan and record a specific species. */
  public scanSpecies(speciesId: string): boolean {
    const sp = SPECIES_BY_ID[speciesId];
    const st = this.speciesStates[speciesId];
    if (!sp || !st) return false;
    const wasNew = !st.discovered;
    st.discovered = true;
    if (st.discoveredAtSec === null) st.discoveredAtSec = Number(this.simTimeSec.toFixed(1));
    st.observations += 1;
    this.pushLog(
      wasNew ? 'discovery' : 'observation',
      sp.habitatId,
      wasNew
        ? `New species catalogued: ${sp.commonName} (${sp.scientificName}) in ${HABITAT_BY_ID[sp.habitatId].shortName}.`
        : `Field observation logged for ${sp.commonName} — pop ${Math.round(st.population)}, health ${Math.round(st.healthPct)}%.`
    );
    this.snapshotDirty = true;
    this.savePersistence();
    return true;
  }

  /** Manual / Dossier field action: run a pulse scan across an entire habitat. */
  public surveyHabitat(habitatId: EcosystemHabitatId, maxNewDiscoveries = 4): number {
    const hab = HABITAT_BY_ID[habitatId];
    if (!hab) return 0;
    let discoveredCount = 0;
    for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
      if (sp.habitatId !== habitatId) continue;
      const st = this.speciesStates[sp.id];
      if (!st.discovered && discoveredCount < maxNewDiscoveries) {
        st.discovered = true;
        st.discoveredAtSec = Number(this.simTimeSec.toFixed(1));
        st.observations += 1;
        discoveredCount++;
      }
    }
    this.pushLog(
      'observation',
      habitatId,
      discoveredCount > 0
        ? `Habitat pulse survey in ${hab.shortName} catalogued ${discoveredCount} previously undocumented species.`
        : `Habitat pulse survey refreshed telemetry across all ${hab.shortName} populations.`
    );
    this.snapshotDirty = true;
    this.savePersistence();
    return discoveredCount;
  }

  /** Interactive environmental disturbance simulator (mutates live habitat state & triggers ecological feedback). */
  public triggerHabitatDisturbance(
    habitatId: EcosystemHabitatId,
    kind: 'geothermal_surge' | 'oxygen_drop' | 'water_contamination' | 'calm_stabilize'
  ): void {
    const hab = HABITAT_BY_ID[habitatId];
    const env = this.habitatEnv[habitatId];
    if (!hab || !env) return;

    if (kind === 'calm_stabilize') {
      env.temperatureC = hab.baseEnv.temperatureC;
      env.waterQualityPct = Math.max(env.waterQualityPct, hab.baseEnv.waterQualityPct);
      env.oxygenPct = Math.max(env.oxygenPct, hab.baseEnv.oxygenPct);
      env.geothermalActivityPct = hab.baseEnv.geothermalActivityPct;
      env.atmosphericStabilityPct = Math.max(env.atmosphericStabilityPct, 90);
      env.vegetationHealthPct = Math.min(100, env.vegetationHealthPct + 12);
      env.nutrientPoolPct = Math.min(100, env.nutrientPoolPct + 14);
      env.activeDisturbance = null;
      env.disturbanceTimerSec = 0;
      this.pushLog('recovery', habitatId, `${hab.shortName} stabilized: oxygen, nutrients, and water clarity restored.`);
      this.snapshotDirty = true;
      return;
    }

    env.disturbanceTimerSec = 45;
    if (kind === 'geothermal_surge') {
      env.temperatureC += 16.5;
      env.geothermalActivityPct = clamp(env.geothermalActivityPct + 32, 0, 100);
      env.atmosphericStabilityPct = clamp(env.atmosphericStabilityPct - 24, 15, 100);
      env.activeDisturbance = 'Geothermal Surge';
      this.pushLog('disturbance', habitatId, `Geothermal surge detected in ${hab.shortName}: +16.5°C thermal spike affecting cold-sensitive species.`);
    } else if (kind === 'oxygen_drop') {
      env.oxygenPct = clamp(env.oxygenPct - 28, 18, 100);
      env.atmosphericStabilityPct = clamp(env.atmosphericStabilityPct - 18, 15, 100);
      env.activeDisturbance = 'Hypoxic Layer';
      this.pushLog('disturbance', habitatId, `Oxygen depletion alert in ${hab.shortName}: -28% dissolved/ambient O₂ triggering migration stress.`);
    } else if (kind === 'water_contamination') {
      env.waterQualityPct = clamp(env.waterQualityPct - 32, 20, 100);
      env.vegetationHealthPct = clamp(env.vegetationHealthPct - 18, 22, 100);
      env.activeDisturbance = 'Turbidity & Mineral Plume';
      this.pushLog('disturbance', habitatId, `Water-quality drop in ${hab.shortName}: mineral plume impairing producers and aquatic grazers.`);
    }
    this.snapshotDirty = true;
  }

  /** Step live ecosystem simulation with 3-tier distance LOD & trophic food-web dynamics. */
  public step(ctx: EcosystemStepContext): void {
    const dt = clamp(ctx.dt, 0, 0.25);
    this.simTimeSec += dt;
    this.accumTickSec += dt;
    this.historyAccumSec += dt;
    this.saveAccumSec += dt;

    // Step habitat & trophic food web at ~2 Hz (ultra smooth, minimal CPU overhead)
    const stepInterval = 0.5;
    if (this.accumTickSec < stepInterval) {
      return;
    }
    const simDt = this.accumTickSec;
    this.accumTickSec = 0;

    // 1. Evaluate Voraxis Apex Guardian territorial aura across all habitats
    const activeRoar = ctx.voraxisActiveAbilityIds.includes('SEISMIC_ROAR');
    const activeSonar = ctx.voraxisActiveAbilityIds.includes('PREDATOR_SONAR');
    const activePressure = ctx.voraxisActiveAbilityIds.includes('ABYSSAL_PRESSURE_CONTROL');
    const activeCataclysm =
      activeRoar ||
      activePressure ||
      ctx.voraxisBehaviorState === 'DEFENDING' ||
      ctx.voraxisBehaviorState === 'INTERCEPTING';
    const triggerLabel = activeRoar
      ? 'SEISMIC_ROAR'
      : activePressure
      ? 'ABYSSAL_PRESSURE_CONTROL'
      : activeSonar
      ? 'PREDATOR_SONAR'
      : null;

    const influenceRadiusM =
      320 +
      (ctx.voraxisEvolutionTier - 1) * 140 +
      (ctx.voraxisAwakened ? 240 : 0) +
      (activeCataclysm ? 280 : 0);

    const disturbanceIntensityPct = clamp(
      (activeCataclysm ? 68 : 0) +
        (activeSonar ? 24 : 0) +
        (ctx.voraxisAwakened ? 22 : 0) +
        (ctx.chernobogAwakened ? 35 : 0),
      0,
      100
    );

    this.lastVoraxisAura = {
      influenceRadiusM,
      sanctuaryCalmPct: clamp(100 - disturbanceIntensityPct * 0.72, 18, 100),
      disturbanceIntensityPct,
      activeAbilityTrigger: triggerLabel,
      chernobogLinkActive: ctx.chernobogAwakened,
    };

    if (activeCataclysm && !this.lastVoraxisDisturbActive) {
      this.pushLog(
        'voraxis',
        'voraxis_sanctuary',
        `Voraxis territorial event (${triggerLabel ?? ctx.voraxisBehaviorState}): evasive species migrating outward while symbiotes hold calm formation.`
      );
    }
    this.lastVoraxisDisturbActive = activeCataclysm;

    if (ctx.chernobogAwakened && !this.lastChernobogAlert) {
      this.pushLog(
        'disturbance',
        'abyssal_ocean',
        'Aether-Chernobog awakening ripple detected across deep basins — heightened caution & migration across all 7 habitats.'
      );
    }
    this.lastChernobogAlert = ctx.chernobogAwakened;

    // 2. Update Environmental States & Trophic Biomass per Habitat
    const prodBiomass: Record<EcosystemHabitatId, number> = {} as Record<EcosystemHabitatId, number>;
    const herbBiomass: Record<EcosystemHabitatId, number> = {} as Record<EcosystemHabitatId, number>;
    const secBiomass: Record<EcosystemHabitatId, number> = {} as Record<EcosystemHabitatId, number>;
    const tertBiomass: Record<EcosystemHabitatId, number> = {} as Record<EcosystemHabitatId, number>;
    const decompBiomass: Record<EcosystemHabitatId, number> = {} as Record<EcosystemHabitatId, number>;
    const capTotals: Record<EcosystemHabitatId, { p: number; h: number; s: number; t: number; d: number }> =
      {} as Record<EcosystemHabitatId, { p: number; h: number; s: number; t: number; d: number }>;

    let nearbyFull = 0;
    let midSimplified = 0;
    let distantStatistical = 0;

    for (const hab of MEGA_HABITATS) {
      const env = this.habitatEnv[hab.id];
      const base = hab.baseEnv;

      // Subtle natural subterranean cycles (geothermal breathing, atmospheric currents)
      const cyclePhase = this.simTimeSec * 0.04 + hab.center[0] * 0.002;
      if (env.disturbanceTimerSec > 0) {
        env.disturbanceTimerSec = Math.max(0, env.disturbanceTimerSec - simDt);
        if (env.disturbanceTimerSec === 0) {
          env.activeDisturbance = null;
          this.pushLog('recovery', hab.id, `${hab.shortName} environmental anomaly subsiding; natural recovery active.`);
        }
      }

      // Gentle equilibrium drift back toward habitat baseline
      const relax = 1 - Math.exp(-0.045 * simDt);
      env.temperatureC += (base.temperatureC + Math.sin(cyclePhase) * 1.4 - env.temperatureC) * relax;
      env.waterQualityPct += (base.waterQualityPct + Math.cos(cyclePhase * 0.7) * 2.2 - env.waterQualityPct) * relax;
      env.oxygenPct += (base.oxygenPct + Math.sin(cyclePhase * 0.9) * 1.8 - env.oxygenPct) * relax;
      env.humidityPct += (base.humidityPct + Math.cos(cyclePhase * 0.5) * 1.6 - env.humidityPct) * relax;
      env.geothermalActivityPct += (base.geothermalActivityPct + Math.sin(cyclePhase * 1.3) * 4.0 - env.geothermalActivityPct) * relax;
      env.lightIntensityPct = clamp(base.lightIntensityPct + Math.sin(cyclePhase * 0.6) * 3.0, 5, 100);
      env.atmosphericStabilityPct += (base.atmosphericStabilityPct - disturbanceIntensityPct * 0.16 - env.atmosphericStabilityPct) * relax;

      const distToVoraxis = Math.hypot(
        hab.center[0] - ctx.voraxisPos.x,
        hab.center[1] - ctx.voraxisPos.y,
        hab.center[2] - ctx.voraxisPos.z
      );
      const auraFactor = clamp(1 - distToVoraxis / Math.max(400, influenceRadiusM * 2.4), 0.12, 1.0);
      env.voraxisInfluencePct = Math.round(
        clamp(
          (hab.id === 'voraxis_sanctuary' ? 94 : 18 + auraFactor * 62) + (activeCataclysm ? 14 : 0),
          10,
          100
        )
      );

      if (activeCataclysm && auraFactor > 0.36) {
        env.wildlifeResponse = 'fleeing_disturbance';
      } else if (ctx.chernobogAwakened) {
        env.wildlifeResponse = 'cautious_watch';
      } else if (hab.id === 'voraxis_sanctuary' && !ctx.voraxisAwakened) {
        env.wildlifeResponse = 'calm_protected';
      } else if (ctx.voraxisAwakened && auraFactor > 0.45) {
        env.wildlifeResponse = 'cautious_watch';
      } else {
        env.wildlifeResponse = 'normal_foraging';
      }

      prodBiomass[hab.id] = 0;
      herbBiomass[hab.id] = 0;
      secBiomass[hab.id] = 0;
      tertBiomass[hab.id] = 0;
      decompBiomass[hab.id] = 0;
      capTotals[hab.id] = { p: 0, h: 0, s: 0, t: 0, d: 0 };
    }

    // Aggregate trophic biomass per habitat before differential update
    for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
      const pop = this.speciesStates[sp.id].population;
      const h = sp.habitatId;
      if (sp.trophicLevel === 'producer') {
        prodBiomass[h] += pop;
        capTotals[h].p += sp.carryingCapacity;
      } else if (sp.trophicLevel === 'primary_consumer') {
        herbBiomass[h] += pop;
        capTotals[h].h += sp.carryingCapacity;
      } else if (sp.trophicLevel === 'secondary_consumer') {
        secBiomass[h] += pop;
        capTotals[h].s += sp.carryingCapacity;
      } else if (sp.trophicLevel === 'tertiary_consumer') {
        tertBiomass[h] += pop;
        capTotals[h].t += sp.carryingCapacity;
      } else {
        decompBiomass[h] += pop;
        capTotals[h].d += sp.carryingCapacity;
      }
    }

    // Auto-discovery proximity check when player explores inside the cavern / tunnel
    const discoverRadius = ctx.visionModeActive ? 290 : 175;
    let autoDiscoveredThisTick = 0;

    // 3. Update Individual Species Populations, Environmental Coupling, Food Web & LOD Tiers
    this.habitatIndexCursor = (this.habitatIndexCursor + 1) % MEGA_HABITATS.length;
    const priorityHabId = MEGA_HABITATS[this.habitatIndexCursor].id;

    for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
      const st = this.speciesStates[sp.id];
      const hab = HABITAT_BY_ID[sp.habitatId];
      const env = this.habitatEnv[sp.habitatId];
      const caps = capTotals[sp.habitatId];

      const distToPlayer = Math.hypot(
        hab.center[0] - ctx.probePos.x,
        hab.center[1] - ctx.probePos.y,
        hab.center[2] - ctx.probePos.z
      );
      if (distToPlayer <= 260) {
        st.lodTier = 'nearby_full';
        nearbyFull++;
      } else if (distToPlayer <= 680) {
        st.lodTier = 'mid_simplified';
        midSimplified++;
      } else {
        st.lodTier = 'distant_statistical';
        distantStatistical++;
      }

      // Passive exploration discovery inside the real 3D habitat
      if (!st.discovered && autoDiscoveredThisTick < 2 && distToPlayer <= discoverRadius) {
        const rareGate = sp.rarity === 'mythic_undiscovered' ? ctx.visionModeActive && distToPlayer < 130 : true;
        if (rareGate && ((sp.index + Math.floor(this.simTimeSec)) % 17 === 0)) {
          st.discovered = true;
          st.discoveredAtSec = Number(this.simTimeSec.toFixed(1));
          st.observations += 1;
          autoDiscoveredThisTick++;
          this.pushLog(
            'discovery',
            sp.habitatId,
            `Auto-scanned near ${hab.shortName}: ${sp.commonName} (${sp.scientificName}).`
          );
        }
      }

      // Environmental stress check from real species tolerance bounds
      const tol = sp.environmentalTolerance;
      let envStress = 0;
      if (env.temperatureC < tol.tempMinC) envStress += (tol.tempMinC - env.temperatureC) * 2.2;
      if (env.temperatureC > tol.tempMaxC) envStress += (env.temperatureC - tol.tempMaxC) * 2.6;
      if (env.oxygenPct < tol.oxygenMinPct) envStress += (tol.oxygenMinPct - env.oxygenPct) * 1.9;
      if (hab.isAquatic && env.waterQualityPct < tol.waterQualityMinPct) {
        envStress += (tol.waterQualityMinPct - env.waterQualityPct) * 1.8;
      }

      // Voraxis species-specific territorial reaction
      let voraxisStress = 0;
      if (sp.voraxisAffinity === 'disturbance_flee' && (activeCataclysm || ctx.chernobogAwakened)) {
        st.voraxisResponse = 'fleeing_disturbance';
        voraxisStress = activeCataclysm ? 18 : 10;
        st.activeBehavior = 'migrating';
      } else if (sp.voraxisAffinity === 'guardian_symbiote') {
        st.voraxisResponse = activeCataclysm ? 'cautious_watch' : 'calm_protected';
        st.activeBehavior = sp.behaviorProfile;
      } else if (sp.voraxisAffinity === 'sanctuary_calm') {
        st.voraxisResponse = activeCataclysm ? 'cautious_watch' : 'calm_protected';
        st.activeBehavior = ctx.voraxisAwakened ? sp.behaviorProfile : 'grazing';
      } else if (ctx.voraxisAwakened && env.voraxisInfluencePct > 52) {
        st.voraxisResponse = 'cautious_watch';
        voraxisStress = 6;
        st.activeBehavior = sp.behaviorProfile;
      } else {
        st.voraxisResponse = env.wildlifeResponse === 'fleeing_disturbance' ? 'cautious_watch' : 'normal_foraging';
        st.activeBehavior = sp.behaviorProfile;
      }

      // Real trophic coupling ratio
      const prodRatio = caps.p > 0 ? prodBiomass[sp.habitatId] / caps.p : 0.7;
      const herbRatio = caps.h > 0 ? herbBiomass[sp.habitatId] / caps.h : 0.7;
      const secRatio = caps.s > 0 ? secBiomass[sp.habitatId] / caps.s : 0.7;
      const tertRatio = caps.t > 0 ? tertBiomass[sp.habitatId] / caps.t : 0.5;
      const decompRatio = caps.d > 0 ? decompBiomass[sp.habitatId] / caps.d : 0.7;

      let foodSupply = 1.0;
      let predationPressure = 0.0;
      if (sp.trophicLevel === 'producer') {
        const lightBoost = 0.55 + (env.lightIntensityPct / 100) * 0.45 + (env.geothermalActivityPct / 100) * tol.geothermalAffinity * 0.35;
        foodSupply = clamp((env.nutrientPoolPct / 75) * lightBoost * (env.vegetationHealthPct / 80), 0.25, 1.4);
        predationPressure = clamp(herbRatio * 0.26, 0, 0.48);
      } else if (sp.trophicLevel === 'primary_consumer') {
        foodSupply = clamp(prodRatio * 1.15, 0.22, 1.35);
        predationPressure = clamp(secRatio * 0.28 + tertRatio * 0.14, 0, 0.52);
      } else if (sp.trophicLevel === 'secondary_consumer') {
        foodSupply = clamp((herbRatio * 0.8 + prodRatio * 0.2) * 1.12, 0.2, 1.3);
        predationPressure = clamp(tertRatio * 0.3, 0, 0.46);
      } else if (sp.trophicLevel === 'tertiary_consumer') {
        foodSupply = clamp((secRatio * 0.65 + herbRatio * 0.35) * 1.15, 0.2, 1.3);
        predationPressure = 0.04;
      } else {
        // Decomposers thrive on overall ecosystem turnover & stress detritus
        foodSupply = clamp(0.7 + (1 - env.vegetationHealthPct / 100) * 0.4 + envStress * 0.01, 0.5, 1.45);
        predationPressure = 0.05;
      }

      const logisticFactor = 1 - st.population / sp.carryingCapacity;
      const envPenalty = clamp((envStress + voraxisStress) / 100, 0, 0.72);
      const netRate =
        sp.reproductionRate * (foodSupply * logisticFactor - predationPressure * 0.35 - envPenalty * 0.55) +
        (decompRatio - 0.65) * 0.015;

      // Update priority habitat + nearby habitats every tick; others at lighter statistical cadence
      const stepWeight = st.lodTier === 'nearby_full' || sp.habitatId === priorityHabId ? simDt * 0.32 : simDt * 0.16;
      const deltaPop = st.population * netRate * stepWeight;
      const floorPop = Math.max(1, Math.round(sp.carryingCapacity * 0.12));
      st.population = clamp(st.population + deltaPop, floorPop, sp.carryingCapacity);
      st.growthRatePct = Number(clamp(netRate * 100, -35, 35).toFixed(2));
      st.stressPct = Number(clamp(envStress + voraxisStress + Math.max(0, 1 - foodSupply) * 28, 0, 100).toFixed(1));
      st.healthPct = Number(clamp(100 - st.stressPct * 0.72, 18, 100).toFixed(1));
      st.migrationFlux = Number(
        clamp((envStress * 0.4 + (st.voraxisResponse === 'fleeing_disturbance' ? 42 : 0)) * (sp.behaviorProfile === 'migrating' ? 1.4 : 0.8), 0, 100).toFixed(1)
      );
    }

    // 4. Recompute Nutrient Recycling, Vegetation Health & Biological Activity per Habitat
    for (const hab of MEGA_HABITATS) {
      const env = this.habitatEnv[hab.id];
      const caps = capTotals[hab.id];
      const prodR = caps.p > 0 ? prodBiomass[hab.id] / caps.p : 0.7;
      const decompR = caps.d > 0 ? decompBiomass[hab.id] / caps.d : 0.7;
      const herbR = caps.h > 0 ? herbBiomass[hab.id] / caps.h : 0.7;

      const targetVeg = clamp(prodR * 105 - (env.waterQualityPct < 60 && hab.isAquatic ? 18 : 0), 22, 100);
      env.vegetationHealthPct = Number(clamp(env.vegetationHealthPct + (targetVeg - env.vegetationHealthPct) * 0.08, 15, 100).toFixed(1));

      const nutrientRecycle = (decompR * 2.1 - prodR * 1.15) * simDt * 0.4;
      env.nutrientPoolPct = Number(clamp(env.nutrientPoolPct + nutrientRecycle, 24, 100).toFixed(1));

      env.biologicalActivityPct = Number(
        clamp((prodR * 35 + herbR * 35 + decompR * 30) - (env.activeDisturbance ? 16 : 0), 18, 100).toFixed(1)
      );
      env.migrationActivityPct = Number(
        clamp(14 + (env.activeDisturbance ? 34 : 0) + (activeCataclysm ? 28 : 0), 5, 100).toFixed(1)
      );
      env.nestingSuccessPct = Number(
        clamp(env.atmosphericStabilityPct * 0.55 + env.vegetationHealthPct * 0.45 - (activeCataclysm ? 14 : 0), 20, 100).toFixed(1)
      );
      env.temperatureC = Number(env.temperatureC.toFixed(1));
      env.waterQualityPct = Number(env.waterQualityPct.toFixed(1));
      env.oxygenPct = Number(env.oxygenPct.toFixed(1));
      env.humidityPct = Number(env.humidityPct.toFixed(1));
      env.geothermalActivityPct = Number(env.geothermalActivityPct.toFixed(1));
      env.atmosphericStabilityPct = Number(env.atmosphericStabilityPct.toFixed(1));
    }

    this.lodCounts = { nearbyFull, midSimplified, distantStatistical };
    this.snapshotDirty = true;

    if (this.historyAccumSec >= 10) {
      this.historyAccumSec = 0;
      this.recordHistoryPoint();
    }
    if (this.saveAccumSec >= 30) {
      this.saveAccumSec = 0;
      this.savePersistence();
    }
  }

  private recordHistoryPoint(): void {
    let producersPop = 0;
    let primaryPop = 0;
    let secondaryPop = 0;
    let tertiaryPop = 0;
    let decomposersPop = 0;
    let discoveredCount = 0;

    for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
      const st = this.speciesStates[sp.id];
      const p = Math.round(st.population);
      if (st.discovered) discoveredCount++;
      if (sp.trophicLevel === 'producer') producersPop += p;
      else if (sp.trophicLevel === 'primary_consumer') primaryPop += p;
      else if (sp.trophicLevel === 'secondary_consumer') secondaryPop += p;
      else if (sp.trophicLevel === 'tertiary_consumer') tertiaryPop += p;
      else decomposersPop += p;
    }

    const habEnvs = MEGA_HABITATS.map((h) => this.habitatEnv[h.id]);
    const stabilityPct = Math.round(
      habEnvs.reduce((s, e) => s + e.atmosphericStabilityPct, 0) / habEnvs.length
    );
    const envHealthPct = Math.round(
      habEnvs.reduce((s, e) => s + (e.waterQualityPct + e.oxygenPct + e.vegetationHealthPct) / 3, 0) /
        habEnvs.length
    );

    this.history.push({
      timeSec: Math.round(this.simTimeSec),
      totalPopulation: producersPop + primaryPop + secondaryPop + tertiaryPop + decomposersPop,
      producersPop,
      primaryPop,
      secondaryPop,
      tertiaryPop,
      decomposersPop,
      stabilityPct,
      envHealthPct,
      discoveredCount,
    });
    if (this.history.length > 36) {
      this.history.shift();
    }
  }

  public getSnapshot(): EcosystemTelemetrySnapshot {
    if (
      !this.snapshotDirty &&
      this.cachedSnapshot &&
      this.simTimeSec - this.lastSnapshotSimTime < 1.0
    ) {
      return this.cachedSnapshot;
    }
    let totalLivingPopulation = 0;
    let discoveredSpecies = 0;

    const trophicBuckets: Record<
      TrophicLevel,
      { speciesCount: number; totalPop: number; healthSum: number; stressSum: number; top: Array<{ id: string; pop: number }> }
    > = {
      producer: { speciesCount: 0, totalPop: 0, healthSum: 0, stressSum: 0, top: [] },
      primary_consumer: { speciesCount: 0, totalPop: 0, healthSum: 0, stressSum: 0, top: [] },
      secondary_consumer: { speciesCount: 0, totalPop: 0, healthSum: 0, stressSum: 0, top: [] },
      tertiary_consumer: { speciesCount: 0, totalPop: 0, healthSum: 0, stressSum: 0, top: [] },
      decomposer: { speciesCount: 0, totalPop: 0, healthSum: 0, stressSum: 0, top: [] },
    };

    const habAgg: Record<EcosystemHabitatId, { count: number; disc: number; pop: number; cap: number }> =
      {} as Record<EcosystemHabitatId, { count: number; disc: number; pop: number; cap: number }>;
    for (const h of MEGA_HABITATS) {
      habAgg[h.id] = { count: 0, disc: 0, pop: 0, cap: 0 };
    }

    for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
      const st = this.speciesStates[sp.id];
      const pop = Math.round(st.population);
      totalLivingPopulation += pop;
      if (st.discovered) discoveredSpecies++;

      const ha = habAgg[sp.habitatId];
      ha.count++;
      if (st.discovered) ha.disc++;
      ha.pop += pop;
      ha.cap += sp.carryingCapacity;

      const tb = trophicBuckets[sp.trophicLevel];
      tb.speciesCount++;
      tb.totalPop += pop;
      tb.healthSum += st.healthPct;
      tb.stressSum += st.stressPct;
      tb.top.push({ id: sp.id, pop });
    }

    const habitats: HabitatTelemetrySnapshot[] = MEGA_HABITATS.map((h) => ({
      id: h.id,
      code: h.code,
      name: h.name,
      shortName: h.shortName,
      speciesCount: habAgg[h.id].count,
      discoveredCount: habAgg[h.id].disc,
      totalPopulation: habAgg[h.id].pop,
      carryingCapacity: habAgg[h.id].cap,
      env: { ...this.habitatEnv[h.id] },
    }));

    const trophicSummary: TrophicTierSummary[] = TROPHIC_ORDER.map(({ level, label }) => {
      const tb = trophicBuckets[level];
      tb.top.sort((a, b) => b.pop - a.pop);
      return {
        level,
        label,
        speciesCount: tb.speciesCount,
        totalPopulation: tb.totalPop,
        avgHealthPct: tb.speciesCount > 0 ? Math.round(tb.healthSum / tb.speciesCount) : 0,
        avgStressPct: tb.speciesCount > 0 ? Math.round(tb.stressSum / tb.speciesCount) : 0,
        topSpeciesIds: tb.top.slice(0, 4).map((x) => x.id),
      };
    });

    const envList = Object.values(this.habitatEnv);
    const ecosystemStabilityPct = Math.round(
      envList.reduce((s, e) => s + e.atmosphericStabilityPct, 0) / envList.length
    );
    const environmentalHealthPct = Math.round(
      envList.reduce((s, e) => s + (e.waterQualityPct + e.oxygenPct + e.vegetationHealthPct) / 3, 0) /
        envList.length
    );
    const biologicalActivityPct = Math.round(
      envList.reduce((s, e) => s + e.biologicalActivityPct, 0) / envList.length
    );
    const nutrientCyclePct = Math.round(
      envList.reduce((s, e) => s + e.nutrientPoolPct, 0) / envList.length
    );

    // Clone lightweight species state snapshot for React telemetry safety
    const statesCopy: Record<string, SpeciesRuntimeState> = {};
    for (const key in this.speciesStates) {
      statesCopy[key] = { ...this.speciesStates[key] };
    }

    const snapshot: EcosystemTelemetrySnapshot = {
      simTimeSec: Math.round(this.simTimeSec),
      totalSpecies: PRIMORDIAL_SPECIES_CATALOG.length,
      discoveredSpecies,
      undiscoveredSpecies: PRIMORDIAL_SPECIES_CATALOG.length - discoveredSpecies,
      totalLivingPopulation,
      activeHabitats: habitats.filter((h) => h.totalPopulation > 0).length,
      ecosystemStabilityPct,
      environmentalHealthPct,
      biologicalActivityPct,
      nutrientCyclePct,
      lodCounts: { ...this.lodCounts },
      voraxisAura: { ...this.lastVoraxisAura },
      habitats,
      trophicSummary,
      speciesStates: statesCopy,
      history: this.history.slice(),
      logs: this.logs.slice(0, 32),
    };
    this.cachedSnapshot = snapshot;
    this.snapshotDirty = false;
    this.lastSnapshotSimTime = this.simTimeSec;
    return snapshot;
  }
}
