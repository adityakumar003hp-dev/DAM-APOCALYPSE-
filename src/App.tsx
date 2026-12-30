import { useEffect, useRef, useState } from 'react';
import { DamEngine } from './game/DamEngine';
import { HydroSimulation } from './game/hydroSimulation';
import { StructuralHealthManager } from './game/structuralHealth';
import { CCTV_PRESET_DEFS } from './game/worldFacilitiesAndFleet';
import {
  DamSpawnTarget,
  DamTelemetry,
  GraphicsSettings,
  ROLE_CONFIG,
  TeamRole,
  ToolId,
} from './game/types';
import { GameHUD } from './components/GameHUD';
import { TeamSelectModal } from './components/TeamSelectModal';
import { ShopModal } from './components/ShopModal';
import { GraphicsModal } from './components/GraphicsModal';
import { DamTabletModal } from './components/DamTabletModal';
import { AppStage, MainMenuOverlay } from './components/MainMenuOverlay';
import { Overview360Overlay } from './components/Overview360Overlay';
import { MandatoryConfirmationOverlay, PrivacyPolicyOverlay } from './components/PrivacyAndConfirmOverlay';
import { AuthOverlay } from './components/AuthOverlay';
import { SmartOptimizerOverlay } from './components/SmartOptimizerOverlay';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { EcosystemSelectOverlay } from './components/EcosystemSelectOverlay';
import { VehicleGarageOverlay } from './components/VehicleGarageOverlay';
import { authClient, type AuthenticatedAccount } from './game/authClient';
import {
  checkHasValidSavedGame,
  loadLocalOnboardingState,
  saveLocalOnboardingState,
  type LocalOnboardingState,
} from './game/onboardingManager';
import {
  AppFlowState,
  buildAccountSwitchReset,
  flowStateToUiStage,
  guardFlowTransition,
  loadAccountPrefs,
  saveAccountPrefs,
  uiStageToFlowState,
} from './game/appFlowStore';
import { loadCareerProfile } from './game/careerStorage';
import {
  OCEAN_HABITATS,
  OCEAN_SPECIES_CATALOG,
  PRIMARY_GIANT_CREATURES,
  PRIMARY_RESERVOIR_HAZARDS,
} from './game/marineCatalog';
import { FORTY_AQUATIC_CREATURES } from './game/aquaticCreatureRegistry';
import { VORAXIS_ABILITY_CATALOG } from './game/voraxisTitan';

const _initCareer = loadCareerProfile();

const _initHydro = new HydroSimulation();
const _initStructural = new StructuralHealthManager();

const INITIAL_TELEMETRY: DamTelemetry = {
  waterLevel: 221,
  safetyLevel: 300,
  criticalLevel: 356,
  flowRate: 4.2,
  energyQuota: 28,
  quotaTimeLeft: 44,
  nukeUsed: false,
  selfDestructUsed: false,
  damIntegrity: 100,
  activeLeaks: 0,
  breachActive: false,
  breachCountdown: 0,
  evacuationActive: false,
  evacBoats: [1, 2, 3, 4].map((id) => ({
    id,
    timer: 6,
    state: 'hidden',
    passengers: 0,
  })),
  boardedBoatId: null,
  manualDestruction: {
    active: false,
    phase: 'idle',
    countdownSec: 0,
    totalCountdownSec: 30,
    warningFlash: null,
    warningFlashes: [
      'EVACUATE DAM',
      'EVACUATE FACILITY',
      'EMERGENCY LOCKDOWN',
      'REACH EVACUATE BOATS',
    ],
    primaryTurbinesJammed: false,
    waterRising: false,
    holesCount: 0,
    boatsSpawned: false,
    boatsWaiting: false,
    boatsEvacuating: false,
    boatsAtCenter: false,
    boatWindowRemainingSec: 0,
  },
  disasterStage: 'normal',
  reconstructionProgress: 0,
  reconstructionPhase: 'IDLE',
  survivedDisaster: false,
  impactStatusText: null,
  status: 'RISING',
  gameMode: 'free_operation',
  difficulty: _initHydro.difficulty,
  visualizationMode: 'normal',
  activeCctvId: null,
  cctvCameras: CCTV_PRESET_DEFS.map((c) => ({
    id: c.id,
    name: c.name,
    zone: c.zone,
    online: true,
  })),
  primaryDam: _initHydro.primaryDam,
  level330: _initHydro.level330,
  connectingRiverFlowM3s: 14.2,
  downstreamRiverHeightM: 0,
  pumps: _initHydro.pumps,
  treatment: _initHydro.treatment,
  grid: _initHydro.grid,
  structuralSections: _initStructural.sections,
  emergencyResponse: {
    sirenActive: false,
    lockdownGatesClosed: false,
    shelterOccupancy: 0,
    shelterCapacity: 80,
    medicalTeamReady: true,
    fireSquadDispatched: false,
    rescueSquadDispatched: false,
    lastAnnouncement: 'Twin-Dam Hydro Operations running at nominal baseline.',
    radioFeed: [],
  },
  underwater: {
    oxygenPct: 100,
    waterPressureBar: 1.0,
    depthM: 0,
    visibilityM: 19,
    samplesCollected: 0,
    lastSampleTurbidityNtu: 1.4,
    aquaticWildlifeCount: 1_000_000,
    speciesCount: 54,
    nearFieldFishCount: 420,
    submarinePiloting: false,
    reefLuminancePct: 68,
    reefStatus: 'NOMINAL BIO-GLOW',
    fishNearIntakes: 0,
    turbidityNtu: 1.4,
    primaryReservoir: {
      temperatureC: 13.4,
      dissolvedOxygenMgL: 9.2,
      turbidityNtu: 1.1,
      clarityM: 19.2,
      depthM: 19.5,
      currentSpeedMs: 0.28,
      sedimentMgL: 3.4,
      nutrientsMgL: 0.78,
      algaeConcMgL: 1.25,
      waterQualityIdx: 94,
      habitatHealthPct: 97,
      fishPopulation: 500_000,
      juvenileFishPop: 185_000,
      adultFishPop: 315_000,
      crocodilianCount: 4,
      turtleCount: 18,
    },
    secondaryReservoir: {
      temperatureC: 16.4,
      dissolvedOxygenMgL: 8.4,
      turbidityNtu: 1.9,
      clarityM: 15.6,
      depthM: 34.0,
      currentSpeedMs: 0.52,
      sedimentMgL: 5.2,
      nutrientsMgL: 1.22,
      algaeConcMgL: 2.1,
      waterQualityIdx: 88,
      habitatHealthPct: 93,
      fishPopulation: 500_000,
      juvenileFishPop: 170_000,
      adultFishPop: 330_000,
      crocodilianCount: 4,
      turtleCount: 18,
    },
    foodWeb: {
      phytoplanktonIdx: 0.75,
      zooplanktonIdx: 0.7,
      detritusIdx: 0.51,
      benthicInvertebratesIdx: 0.81,
      forageFishPop: 560_000,
      herbivoreFishPop: 170_000,
      omnivoreFishPop: 210_000,
      predatorFishPop: 60_000,
      foodWebBalancePct: 95,
    },
  },
  vehicles: [
    { id: 'atv', name: '4×4 Hydro Utility ATV', status: 'PARKED', location: 'Plaza Ramp', speedKmh: 0 },
    { id: 'truck', name: 'Heavy Maintenance Truck', status: 'PARKED', location: 'Workshop Yard', speedKmh: 0 },
    { id: 'excavator', name: 'Gorge Excavator', status: 'PARKED', location: 'Connecting Gorge', speedKmh: 0 },
    { id: 'forklift', name: 'Workshop Utility Forklift', status: 'PARKED', location: 'Workshop Bay', speedKmh: 0 },
    { id: 'helicopter', name: 'Secondary Dam AH-1Z Cobra Gunship', status: 'PARKED', location: 'Secondary Dam East Helipad', speedKmh: 0 },
    { id: 'cobra_primary', name: 'Primary Dam AH-1Z Cobra Gunship', status: 'PARKED', location: 'Primary Dam East Wing Helipad', speedKmh: 0 },
    { id: 'submarine', name: 'Primary Reservoir Research Sub', status: 'PARKED', location: 'Primary Reservoir', speedKmh: 0 },
    { id: 'submarine_deep', name: 'Deep Lake Bathyscaphe Sub', status: 'PARKED', location: 'Deep Lake (Zone 1)', speedKmh: 0 },
    { id: 'submarine_secondary', name: 'Secondary Littoral Explorer Sub', status: 'PARKED', location: 'Secondary Reservoir', speedKmh: 0 },
    { id: 'boat', name: 'Secondary / Downstream Speed Boat', status: 'PARKED', location: 'Secondary Reservoir & Downstream Basin', speedKmh: 0 },
    { id: 'boat_primary', name: 'Primary Reservoir Speed Boat', status: 'PARKED', location: 'Primary Reservoir Jetty', speedKmh: 0 },
    { id: 'boat_deep_lake', name: 'Deep Lake Speed Boat', status: 'PARKED', location: 'Deep Lake North Crest Jetty', speedKmh: 0 },
    { id: 'boat_ocean', name: 'Marine Ocean Interceptor Boat', status: 'PARKED', location: 'Marine Ocean Coastal Pier', speedKmh: 0 },
  ],
  activeVehicle: null,
  constructedBarriers: 0,
  eventHistory: [],
  damageReplay: [],
  activeDisasters: [],
  activeFires: 0,
  landslideBlocked: false,
  rupturedPipeActive: false,
  underwaterLeaksRemaining: 0,
  rov: {
    deployed: false,
    piloting: false,
    x: -48,
    y: 52,
    z: -55,
    batteryPct: 100,
    lightsOn: true,
    sonarPulseTimer: 0,
    nearestLeakDist: null,
  },
  inVehicle: false,
  onLadder: false,
  turbines: [1, 2, 3, 4, 5].map((id) => ({
    id,
    health: 100,
    active: true,
    underAttack: false,
    powerOutput: 38,
    rpm: 310,
    flowM3s: 9.8,
  })),
  turrets: [],
  points: _initCareer.points,
  health: 100,
  maxHealth: 100,
  ammo: 30,
  reserveAmmo: 120,
  role: 'engineer',
  selectedSpawnDam: 'dam2',
  equippedTool: 'wrench',
  inventory: ['wrench', 'extinguisher', 'builder', 'grapple', 'scuba', 'tablet', 'rov_ctrl'],
  unlockedRoles: _initCareer.unlockedRoles,
  ownedPasses: _initCareer.ownedPasses,
  activeAlert: null,
  roleMissionText: ROLE_CONFIG.engineer.missionBanner,
  interactPrompt: null,
  fps: 60,
  renderScale: 1,
  renderResolution: '1920×1080',
  locationName: 'Powerhouse Interior',
  isPointerLocked: false,
  cameraMode: 'third_person',
  shieldActive: false,
  flashlightOn: false,
  jetpackFuel: 100,
  isSwimming: false,
  downedInWater: false,
  tabletValveCooldown: 0,
  tabletTurbineCooldown: 0,
  tabletTurretCooldown: 0,
  adminStrikeCooldown: 0,
  playerCoords: { x: -18, y: 8, z: -14, yaw: Math.PI },
  bots: [],
  remotePlayers: [],
  multiplayer: {
    connected: false,
    reconnecting: false,
    roomId: '',
    serverName: 'Offline Solo',
    playerId: 'local',
    playerName: 'Unit-LOCAL',
    peerCount: 0,
    maxPlayers: 14,
    pingMs: 18,
    isHost: false,
    matchStatus: 'offline',
    countdownRemainingSec: null,
    roster: [],
  },
  scadaHack: {
    active: false,
    progressPct: 0,
    timeRemaining: 0,
    location: 'Main Control Room',
    cooldown: 0,
    gatesJammedUntil: 0,
  },
  helicopterOps: {
    active: false,
    vehicleId: null,
    damLabel: 'STANDBY',
    altitudeM: 0,
    weaponMode: 'guns',
    gunAmmo: 400,
    gunMaxAmmo: 400,
    rpgAmmo: 14,
    rpgMaxAmmo: 14,
    gunCooldown: 0,
    rpgCooldown: 0,
    canopyOpen: false,
    winchActive: false,
    fireDropCooldown: 0,
    rescuedCount: 0,
  },
  voraxisTracker: {
    enabled: true,
    distanceM: 2050,
    depthM: 230,
    bearingDeg: 0,
    relativeBearingDeg: 0,
    compassCardinal: 'N',
    coords: [-12, -156, -2060],
    nestCoords: [-12, -156, -2060],
    zoneLabel: 'Primordial Expanse (Voraxis Sanctuary)',
    routeSummary: 'Deep Lake North -> Rift Tunnel (Z:-870..-1100, Y<=56) -> Primordial Expanse (X:-12, Y:-156, Z:-2060)',
    discovered: false,
    awakened: false,
    behaviorState: 'DORMANT',
  },
  downstreamVillage: { bridgeFlooded: false, powerOnline: true, buildingsInundated: 0 },
  hazardMapZones: { collapseCenter: { x: -12, z: -38, radius: 70 }, waveZ: null, active: false },
  careerStats: { ..._initCareer.stats, escapesCompleted: _initCareer.stats.escapesCompleted ?? 0 },
  activeC4Count: 0,
  onZipline: false,
  grappleActive: false,
  cinematic: {
    active: false,
    eventId: '',
    kind: 'breach_imminent',
    title: '',
    subtitle: '',
    escapeHint: '',
    mode: 'flyover',
    progress: 0,
    timeRemaining: 0,
    canSkip: true,
  },
  cinematicPreference: 'auto_flyover',
  activeEscape: null,
  lastUniqueDeath: null,
  weather: {
    condition: 'overcast',
    rainIntensityPct: 45,
    fogDensity: 0.0034,
    windSpeedMs: 6.0,
    stormActive: false,
    autoTriggeredCritical: false,
  },
  morningGlory: { ..._initHydro.morningGlory },
  spillwayInspectionMode: 'off',
  compositeDam: _initHydro.compositeDam,
  primaryGiants: PRIMARY_GIANT_CREATURES.map((c) => ({
    id: c.id,
    commonName: c.commonName,
    scientificName: c.scientificName,
    lengthM: c.lengthM,
    habitatZone: c.habitatZone,
    behaviorState: 'patrol',
    distanceM: 120,
    isCamouflaged: false,
    encounterProbabilityPct: Math.round(c.encounterProbability * 100),
  })),
  primaryHazards: {
    totalCatalogCount: PRIMARY_RESERVOIR_HAZARDS.length,
    wildlifeCount: PRIMARY_RESERVOIR_HAZARDS.filter((h) => h.category === 'wildlife').length,
    environmentalCount: PRIMARY_RESERVOIR_HAZARDS.filter((h) => h.category === 'environmental').length,
    activeAlerts: [],
    mostUrgentWarning: null,
  },
  oceanEcosystem: {
    activeHabitat: OCEAN_HABITATS[0].id,
    activeHabitatName: OCEAN_HABITATS[0].name,
    waterDepthM: 8,
    salinityPsu: OCEAN_HABITATS[0].salinityPsu,
    temperatureC: OCEAN_HABITATS[0].temperatureC,
    dissolvedOxygenMgL: 7.4,
    currentSpeedMs: 0.65,
    lightPct: OCEAN_HABITATS[0].lightPct,
    simulatedMarinePop: OCEAN_SPECIES_CATALOG.reduce((s, sp) => s + sp.simulatedPopulation, 0),
    speciesCount: OCEAN_SPECIES_CATALOG.length,
    nearFieldCount: 420,
    habitatCount: OCEAN_HABITATS.length,
    bioluminescentActive: false,
    wildlifeSightings: [],
  },
  adaptivePerf: {
    enabled: true,
    targetFps: 60,
    mobileShaderActive: false,
    currentScale: 1,
    frameTimeMs: 16.6,
  },
  largeDamWater: {
    ..._initHydro.largeDamWater,
    verticalLiftGates: _initHydro.largeDamWater.verticalLiftGates.map((g) => ({ ...g })),
    sluiceOutlets: _initHydro.largeDamWater.sluiceOutlets.map((s) => ({ ...s })),
    outletWorks: { ..._initHydro.largeDamWater.outletWorks },
    stillingBasin: { ..._initHydro.largeDamWater.stillingBasin },
  },
  fortyCreatures: {
    totalCount: FORTY_AQUATIC_CREATURES.length,
    zones: [
      {
        zoneId: 'deep_lake',
        name: 'Deep Lake Behind Primary Dam',
        population: 9,
        sizeRangeLabel: '46–70 m',
        depthRangeLabel: '400–820 m',
        podSummary: '9 Abyssal Dam-Lurkers',
      },
      {
        zoneId: 'primary_reservoir',
        name: 'Primary Reservoir',
        population: 21,
        sizeRangeLabel: '26–35 m',
        depthRangeLabel: '100–250 m',
        podSummary: 'Alpha (7) · Beta (7) · Gamma (7)',
      },
      {
        zoneId: 'secondary_reservoir',
        name: 'Secondary Reservoir',
        population: 10,
        sizeRangeLabel: '2.6–4.0 m',
        depthRangeLabel: '15–40 m',
        podSummary: '10 Littoral Pack-Hunters',
      },
    ],
    creatures: FORTY_AQUATIC_CREATURES.map((c) => ({
      id: c.id,
      codeName: c.codeName,
      displayName: c.displayName,
      title: c.title,
      ecosystemZone: c.ecosystemZone,
      podId: c.podId,
      podLabel: c.podLabel,
      podRole: c.podRole,
      lengthMeters: c.lengthMeters,
      habitatName: c.habitatName,
      behaviorState: 'PATROL',
      simulatedDepthM: Math.round((c.simulatedDepthRangeM[0] + c.simulatedDepthRangeM[1]) * 0.5),
      distanceM: 180,
      alertLevelPct: 0,
      distinguishingFeatures: c.distinguishingFeatures,
      anchorCoords: [...c.habitatAnchor],
    })),
    lastSavedIso: null,
  },
  tiamatPrime: {
    specimenCode: 'SPECIMEN-00 · APEX SOVEREIGN',
    name: 'Tiamat-Prime (The Abyssal Monarch)',
    behaviorState: 'ABYSSAL_DORMANCY',
    simulatedDepthM: 760,
    distanceM: 320,
    heartRateBpm: 0.25,
    seismicPulseHz: 4.4,
    turbineIrritationPct: 8,
    exclusionBreached: false,
    displacementWaveCm: 22,
    standardSonarStatus: 'TERRAIN CLUTTER (SONAR BLIND)',
    seismicSensorStatus: 'LOW-FREQ DRIFT LOCK',
    coords: [-12, 22, -542],
    activeAlert: null,
  },
  aetherChernobog: {
    discovered: false,
    codeName: 'AETHER-CHERNOBOG',
    title: 'The Hadal Cherenkov Sovereign',
    classification: 'Singular Thermonuclear Abyssal Titan',
    behaviorState: 'HADAL_DORMANCY',
    currentZone: 'deep_lake',
    awakened: false,
    scaleFactor: 1.0,
    loreHeightM: 260,
    loreLengthM: 650,
    depthFt: 150000,
    depthM: 45720,
    distanceM: 1280,
    cherenkovOutputPct: 14,
    barrierActive: false,
    beamFiring: false,
    coords: [-12, -408, -568],
    activeAlert: null,
  },
  voraxis: {
    discovered: false,
    codeName: 'VORAXIS',
    title: 'The Cataclysmic Apex',
    classification: 'Primeval Tri-Realm Titan',
    behaviorState: 'DORMANT',
    realm: 'land',
    awakened: false,
    loreHeightM: 180,
    loreLengthM: 420,
    loreWingspanM: 650,
    healthPct: 100,
    energyPct: 100,
    bioArmorPct: 100,
    evolutionTier: 1,
    adaptiveArmorLevel: 1,
    threatCount: 0,
    distanceM: 4800,
    depthM: 0,
    coords: [-12, -156, -2060],
    abilities: VORAXIS_ABILITY_CATALOG.map((spec) => ({
      id: spec.id,
      label: spec.label,
      active: false,
      cooldownSec: 0,
      maxCooldownSec: spec.cooldownSec,
      energyCost: spec.energyCost,
      activeRemainingSec: 0,
    })),
    activeAbilityIds: [],
    chernobogSuppressedCount: 0,
    activeAlert: null,
  },
  visionMode: {
    enabled: false,
    trackedCount: 41,
    alertCount: 0,
    nearestTargetLabel: null,
    blips: [],
  },
  weaponAnim: {
    reloading: false,
    reloadProgressPct: 0,
    spinRatio: 0,
    caliberLabel: '9mm / 5.56 Gauss',
    chamberReady: true,
  },
  facilitiesOverview: [],
  relocatableBuildings: [],
  relocateFeedback: null,
  perfStats: {
    fps: 60,
    frameTimeMs: 16.6,
    qualityTier: 'high',
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    activeZones: ['surface'],
    culledZones: ['hadal_cavern', 'primordial_expanse', 'ocean'],
    drawCallsSaved: 0,
    culledShadowCasters: 0,
    planarReflectionMs: 0,
    memoryMb: null,
  },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DamEngine | null>(null);

  const [isTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  const [graphics, setGraphics] = useState<GraphicsSettings>(() => {
    const mobileUA =
      typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    const constrained = isTouchDevice || mobileUA;
    return {
      preset: constrained ? 'mobile_60fps' : 'high_performance',
      realisticMode: !constrained,
      adaptiveResolution: true,
      rayTracedReflections: !constrained,
      bloomEnabled: !constrained,
      shadowsEnabled: true,
      rainEnabled: true,
      timeOfDay: 'dusk',
      touchControlsMode: 'auto',
      fpsTarget: constrained ? 60 : 240,
      showFpsCounter: true,
    };
  });

  const [telemetry, setTelemetry] = useState<DamTelemetry>(INITIAL_TELEMETRY);
  const [appStage, setAppStage] = useState<AppStage>('intro');
  const [onboarding, setOnboarding] = useState<LocalOnboardingState>(() => loadLocalOnboardingState());
  const [authAccount, setAuthAccount] = useState<AuthenticatedAccount | null>(null);
  const [authRestored, setAuthRestored] = useState<boolean>(false);
  const [authExpiredBanner, setAuthExpiredBanner] = useState<string | null>(null);
  const [selectedEcosystem, setSelectedEcosystem] = useState<'reservoirs' | 'deep_lake' | 'marine_ocean'>('reservoirs');
  const [privacyReadonlyOpen, setPrivacyReadonlyOpen] = useState<boolean>(false);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [showOptimizerOverlay, setShowOptimizerOverlay] = useState<boolean>(false);
  const [hasValidSave, setHasValidSave] = useState<boolean>(() => checkHasValidSavedGame());
  const [callsign, setCallsign] = useState<string>('Operator-01');
  const [mpClientRefState, setMpClientRefState] = useState<ReturnType<DamEngine['getMultiplayerClient']> | null>(null);
  const [joinErrorBanner, setJoinErrorBanner] = useState<string | null>(null);
  const [teamModalOpen, setTeamModalOpen] = useState<boolean>(false);
  const [shopModalOpen, setShopModalOpen] = useState<boolean>(false);
  const [graphicsModalOpen, setGraphicsModalOpen] = useState<boolean>(false);
  const [tabletModalOpen, setTabletModalOpen] = useState<boolean>(false);
  const [unreadTabletAlerts, setUnreadTabletAlerts] = useState<number>(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      const tm = engineRef.current?.getTabletManager();
      if (tm) {
        const next = tm.getUnreadCriticalCount();
        setUnreadTabletAlerts((prev) => (prev === next ? prev : next));
      }
    }, 600);
    return () => window.clearInterval(id);
  }, []);
  const [muted, setMuted] = useState<boolean>(false);
  const [webglLost, setWebglLost] = useState<boolean>(false);

  const hydrateAccountState = (account: AuthenticatedAccount) => {
    const localPrefs = loadAccountPrefs(account.id);
    const serverPrefs = account.profile.preferences;
    const resolvedOverlay = serverPrefs?.showOptimizerOverlay ?? localPrefs.showOptimizerOverlay;
    const resolvedOptimizerMode = serverPrefs?.optimizerMode ?? localPrefs.optimizerMode;
    const resolvedMuted = serverPrefs?.muted ?? localPrefs.muted;
    const resolvedEco = account.profile.selectedEcosystem || localPrefs.selectedEcosystem;

    setAuthAccount(account);
    setAuthExpiredBanner(null);
    setCallsign(account.profile.displayName || account.username);
    setSelectedEcosystem(resolvedEco);
    setShowOptimizerOverlay(Boolean(resolvedOverlay));
    setMuted(Boolean(resolvedMuted));
    setHasValidSave(Boolean(account.profile.saveSummary?.hasSavedGame));

    engineRef.current?.setSmartOptimizerMode(resolvedOptimizerMode);
    engineRef.current?.sound.setMuted(Boolean(resolvedMuted));
    engineRef.current?.applyAccountProfile(account.profile);
    saveAccountPrefs(account.id, {
      optimizerMode: resolvedOptimizerMode,
      showOptimizerOverlay: Boolean(resolvedOverlay),
      selectedEcosystem: resolvedEco,
      muted: Boolean(resolvedMuted),
    });
  };

  const handleSessionExpired = (message?: string) => {
    authClient.clearMemoryToken();
    setAuthAccount(null);
    setProfileModalOpen(false);
    setHasValidSave(false);
    setAuthExpiredBanner(message || 'Your session expired. Please sign in again.');
    setAppStage('auth');
  };

  const syncProfilePatch = (patch: Parameters<typeof authClient.updateProfile>[0]) => {
    if (!authAccount) return;
    void authClient.updateProfile(patch).then((res) => {
      if (res.expired) {
        handleSessionExpired(res.error);
        return;
      }
      if (res.ok && res.account) {
        setAuthAccount(res.account);
      }
    });
  };

  const handleLogoutAndReset = () => {
    if (authAccount && !authAccount.isGuest && engineRef.current && hasValidSave) {
      void authClient
        .updateProfile({ saveSummary: engineRef.current.exportAccountSaveSummary() })
        .finally(() => {
          void authClient.logout();
        });
    } else {
      void authClient.logout();
    }
    const reset = buildAccountSwitchReset(false);
    authClient.clearMemoryToken();
    setAuthAccount(null);
    setProfileModalOpen(false);
    setHasValidSave(reset.resetHasValidSave);
    setShowOptimizerOverlay(false);
    setAuthExpiredBanner(null);
    setAppStage(reset.nextStage);
  };

  // Restore any existing server-side HttpOnly session on boot (non-blocking)
  useEffect(() => {
    let active = true;
    void authClient.restoreSession().then((res) => {
      if (!active) return;
      if (res.ok && res.account) {
        hydrateAccountState(res.account);
      } else if (res.expired) {
        setAuthExpiredBanner(res.error || 'Your previous session expired. Please sign in again.');
      }
      setAuthRestored(true);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-apply stored account preferences once WebGL engine initializes if session restored earlier
  useEffect(() => {
    if (authAccount && engineRef.current) {
      engineRef.current.setSmartOptimizerMode(
        authAccount.profile.preferences?.optimizerMode ?? 'full_auto'
      );
      engineRef.current.applyAccountProfile(authAccount.profile);
    }
  }, [authAccount?.id]);

  // Persist last flow state per account
  useEffect(() => {
    if (!authAccount) return;
    saveAccountPrefs(authAccount.id, { lastFlowState: uiStageToFlowState(appStage) });
  }, [appStage, authAccount]);

  const advanceAfterIntro = () => {
    const decision = guardFlowTransition(AppFlowState.MAIN_MENU, {
      onboarding,
      isAuthenticated: Boolean(authAccount),
      hasSelectedRole: Boolean(authAccount?.profile.onboardingCompleted),
      sessionExpired: Boolean(authExpiredBanner && !authAccount),
    });
    setAppStage(flowStateToUiStage(decision.target) as AppStage);
  };

  // Auto-advance Startup Animation & Title Reveal (9.6s) -> next mandatory stage (never skips Overview/Privacy/Confirm/Auth)
  useEffect(() => {
    if (appStage !== 'intro') return;
    const t = window.setTimeout(() => {
      if (!authRestored) {
        // Wait gracefully on overview for new players without blocking startup
        setAppStage(onboarding.overviewCompleted ? 'auth' : 'overview');
        return;
      }
      advanceAfterIntro();
    }, 9600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appStage, authRestored, authAccount, onboarding]);

  useEffect(() => {
    engineRef.current?.setPreviewStage(appStage);
  }, [appStage]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new DamEngine(el, graphics, (next) => {
      setTelemetry(next);
    });
    engine.setPreviewStage('intro');
    const mp = engine.getMultiplayerClient();
    setMpClientRefState(mp);
    setCallsign(mp.getPlayerName());
    engine.setMultiplayerCallbacks({
      onMatchStarted: () => {
        engine.sound.resume();
        setJoinErrorBanner(null);
        setAppStage('playing');
      },
      onJoinRejected: (_code, message) => {
        setJoinErrorBanner(message);
        setAppStage('server_browser');
      },
      onMatchError: (message) => {
        setJoinErrorBanner(message);
      },
    });
    engine.setOnOpenTablet(() => {
      document.exitPointerLock?.();
      setTabletModalOpen(true);
    });
    engineRef.current = engine;

    const canvas = el.querySelector('canvas');
    const handleLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleRestored = () => {
      setWebglLost(false);
    };
    canvas?.addEventListener('webglcontextlost', handleLost);
    canvas?.addEventListener('webglcontextrestored', handleRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', handleLost);
      canvas?.removeEventListener('webglcontextrestored', handleRestored);
      engine.dispose();
      engineRef.current = null;
      setMpClientRefState(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGraphicsChange = (next: GraphicsSettings) => {
    setGraphics(next);
    engineRef.current?.updateGraphicsSettings(next);
  };

  const handleSelectTeam = (role: TeamRole, spawnDam: DamSpawnTarget = telemetry.selectedSpawnDam) => {
    engineRef.current?.sound.resume();
    engineRef.current?.selectTeam(role, spawnDam);
  };

  const handleBuyItem = (id: ToolId) => {
    engineRef.current?.sound.resume();
    engineRef.current?.buyShopItem(id);
  };

  const handleToggleMute = () => {
    engineRef.current?.sound.resume();
    const nextMuted = !muted;
    setMuted(nextMuted);
    engineRef.current?.sound.setMuted(nextMuted);
    if (authAccount) {
      saveAccountPrefs(authAccount.id, { muted: nextMuted });
      syncProfilePatch({
        preferences: {
          ...authAccount.profile.preferences,
          muted: nextMuted,
        },
      });
    }
  };

  // Global Escape handler: cleanly exit active modal, CCTV feed, ROV, or fullscreen flyover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (teamModalOpen) {
        setTeamModalOpen(false);
        return;
      }
      if (shopModalOpen) {
        setShopModalOpen(false);
        return;
      }
      if (graphicsModalOpen) {
        setGraphicsModalOpen(false);
        return;
      }
      if (tabletModalOpen) {
        setTabletModalOpen(false);
        return;
      }
      if (appStage === 'playing') {
        const eng = engineRef.current;
        if (!eng) return;
        if (eng.exitCctv()) return;
        if (eng.exitRov()) return;
        if (telemetry.cinematic.active && telemetry.cinematic.mode === 'flyover') {
          eng.skipCinematic();
          return;
        }
        if (telemetry.spillwayInspectionMode !== 'off') {
          eng.setSpillwayInspectionMode('off');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    appStage,
    teamModalOpen,
    shopModalOpen,
    graphicsModalOpen,
    tabletModalOpen,
    telemetry.cinematic.active,
    telemetry.cinematic.mode,
    telemetry.spillwayInspectionMode,
  ]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        className="w-full h-full"
        onClick={() => {
          if (
            appStage === 'playing' &&
            !teamModalOpen &&
            !shopModalOpen &&
            !graphicsModalOpen &&
            !tabletModalOpen &&
            !isTouchDevice
          ) {
            engineRef.current?.requestPointerLock();
          }
        }}
      />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 text-center p-6">
          <h2 className="font-display text-2xl font-bold text-white">Graphics Context Interrupted</h2>
          <p className="text-sm text-zinc-400 mt-2">Restoring WebGL rendering pipeline...</p>
        </div>
      )}

      <MainMenuOverlay
        stage={appStage}
        graphics={graphics}
        telemetry={telemetry}
        mpClient={mpClientRefState}
        callsign={callsign}
        selectedRole={telemetry.role}
        selectedSpawnDam={telemetry.selectedSpawnDam}
        selectedGameMode={telemetry.gameMode}
        unlockedRoles={telemetry.unlockedRoles}
        points={telemetry.points}
        joinErrorBanner={joinErrorBanner}
        onClearJoinError={() => setJoinErrorBanner(null)}
        onChangeCallsign={(name) => {
          setCallsign(name);
          engineRef.current?.setPlayerCallsign(name);
        }}
        onSkipIntro={() => {
          engineRef.current?.sound.resume();
          advanceAfterIntro();
        }}
        onProceedToServerSelect={() => {
          engineRef.current?.sound.resume();
          setJoinErrorBanner(null);
          setAppStage('server_browser');
        }}
        onPlaySoloFromMenu={() => {
          engineRef.current?.sound.resume();
          engineRef.current?.leaveMultiplayerServer();
          setAppStage('mode_select');
        }}
        onOpenMultiplayerMenu={() => {
          engineRef.current?.sound.resume();
          setJoinErrorBanner(null);
          setAppStage('multiplayer_menu');
        }}
        onOpenRoleSelect={() => {
          engineRef.current?.sound.resume();
          setAppStage('role_select');
        }}
        onSetStage={(nextStage) => setAppStage(nextStage)}
        onGraphicsChange={handleGraphicsChange}
        onSelectRole={(role, spawnDam) => {
          handleSelectTeam(role, spawnDam);
          syncProfilePatch({ selectedRole: role, selectedSpawnDam: spawnDam });
        }}
        onSelectGameMode={(mode) => engineRef.current?.setGameMode(mode)}
        onStartSoloGame={() => {
          engineRef.current?.sound.resume();
          engineRef.current?.leaveMultiplayerServer();
          engineRef.current?.setMultiplayerMatchMode(false);
          setHasValidSave(true);
          if (authAccount && engineRef.current) {
            syncProfilePatch({ saveSummary: engineRef.current.exportAccountSaveSummary() });
          }
          setAppStage('playing');
        }}
        onServerJoined={(server, accessTicket) => {
          engineRef.current?.sound.resume();
          setJoinErrorBanner(null);
          engineRef.current?.joinVerifiedServer(server, accessTicket);
        }}
        onLeaveServer={() => {
          engineRef.current?.leaveMultiplayerServer();
          setAppStage('server_browser');
        }}
        onEnterMultiplayerMatch={() => {
          engineRef.current?.sound.resume();
          engineRef.current?.setMultiplayerMatchMode(true);
          setHasValidSave(true);
          setAppStage('playing');
        }}
        onBackToMenu={() => setAppStage('menu')}
        hasValidSave={hasValidSave}
        onContinueSavedGame={() => {
          if (!hasValidSave) return;
          engineRef.current?.sound.resume();
          engineRef.current?.leaveMultiplayerServer();
          engineRef.current?.setMultiplayerMatchMode(false);
          setAppStage('playing');
        }}
        onOpenEcosystemSelect={() => setAppStage('ecosystem_select')}
        onOpenVehicleGarage={() => setAppStage('vehicle_garage')}
        onOpenProfile={() => setProfileModalOpen(true)}
        onOpenSettings={() => setGraphicsModalOpen(true)}
        onOpenPrivacyReadonly={() => setPrivacyReadonlyOpen(true)}
        onExitToWelcome={handleLogoutAndReset}
        requireRoleConfirmation={Boolean(authAccount && !authAccount.profile.onboardingCompleted)}
        onConfirmRoleSelection={() => {
          syncProfilePatch({
            selectedRole: telemetry.role,
            selectedSpawnDam: telemetry.selectedSpawnDam,
            onboardingCompleted: true,
          });
          setAppStage('menu');
        }}
      />

      {appStage === 'overview' && (
        <Overview360Overlay
          onSelectTarget={(target) => engineRef.current?.setOverviewTarget(target)}
          onOrbitDelta={(dy, dp, dz) => engineRef.current?.adjustOverviewOrbit(dy, dp, dz)}
          onResetOrbit={() => engineRef.current?.resetOverviewOrbit()}
          onComplete={() => {
            const nextState: LocalOnboardingState = {
              ...onboarding,
              overviewCompleted: true,
              overviewCompletedAt: new Date().toISOString(),
            };
            setOnboarding(nextState);
            saveLocalOnboardingState(nextState);
            setAppStage('privacy');
          }}
        />
      )}

      {appStage === 'privacy' && (
        <PrivacyPolicyOverlay
          mode="mandatory"
          existingConsent={onboarding.privacyConsent}
          onAccept={(record) => {
            const nextState: LocalOnboardingState = {
              ...onboarding,
              privacyConsent: record,
            };
            setOnboarding(nextState);
            saveLocalOnboardingState(nextState);
            setAppStage('confirm');
          }}
        />
      )}

      {appStage === 'confirm' && onboarding.privacyConsent && (
        <MandatoryConfirmationOverlay
          privacyRecord={onboarding.privacyConsent}
          initialCallsign={callsign}
          onReviewPrivacy={() => setPrivacyReadonlyOpen(true)}
          onConfirm={(record) => {
            const nextState: LocalOnboardingState = {
              ...onboarding,
              confirmation: record,
            };
            setOnboarding(nextState);
            saveLocalOnboardingState(nextState);
            setCallsign(record.callsign);
            engineRef.current?.setPlayerCallsign(record.callsign);
            setAppStage('auth');
          }}
        />
      )}

      {appStage === 'auth' && (
        <AuthOverlay
          privacyConsent={onboarding.privacyConsent}
          confirmation={onboarding.confirmation}
          expiredBanner={authExpiredBanner}
          onAuthenticated={(account) => {
            hydrateAccountState(account);
            setAppStage(account.profile.onboardingCompleted ? 'menu' : 'role_select');
          }}
        />
      )}

      {appStage === 'ecosystem_select' && (
        <EcosystemSelectOverlay
          selectedId={selectedEcosystem}
          onPreviewTarget={(target) => engineRef.current?.setOverviewTarget(target)}
          onSelectEcosystem={(id) => {
            setSelectedEcosystem(id);
            if (authAccount) {
              saveAccountPrefs(authAccount.id, { selectedEcosystem: id });
              syncProfilePatch({ selectedEcosystem: id });
            }
          }}
          onLaunch={(id) => {
            setSelectedEcosystem(id);
            engineRef.current?.sound.resume();
            engineRef.current?.leaveMultiplayerServer();
            engineRef.current?.setMultiplayerMatchMode(false);
            if (id === 'deep_lake' || id === 'marine_ocean') {
              engineRef.current?.setGameMode('underwater_exploration');
            }
            setHasValidSave(true);
            if (authAccount && engineRef.current) {
              saveAccountPrefs(authAccount.id, { selectedEcosystem: id });
              syncProfilePatch({
                selectedEcosystem: id,
                saveSummary: engineRef.current.exportAccountSaveSummary(),
              });
            }
            setAppStage('playing');
          }}
          onBack={() => setAppStage('menu')}
        />
      )}

      {appStage === 'vehicle_garage' && (
        <VehicleGarageOverlay
          onPreviewTarget={(target) => engineRef.current?.setOverviewTarget(target)}
          onOrbitDelta={(dy, dp, dz) => engineRef.current?.adjustOverviewOrbit(dy, dp, dz)}
          onBack={() => setAppStage('menu')}
        />
      )}

      {privacyReadonlyOpen && (
        <PrivacyPolicyOverlay
          mode="readonly"
          existingConsent={onboarding.privacyConsent}
          onClose={() => setPrivacyReadonlyOpen(false)}
        />
      )}

      <PlayerProfileModal
        open={profileModalOpen}
        account={authAccount}
        selectedRole={telemetry.role}
        points={telemetry.points}
        onAccountUpdated={(nextAcc) => {
          setAuthAccount(nextAcc);
          setCallsign(nextAcc.profile.displayName || nextAcc.username);
          engineRef.current?.setPlayerCallsign(nextAcc.profile.displayName || nextAcc.username);
        }}
        onOpenRoleSelect={() => setAppStage('role_select')}
        onLogout={handleLogoutAndReset}
        onClose={() => setProfileModalOpen(false)}
      />

      <SmartOptimizerOverlay
        visible={showOptimizerOverlay}
        snapshot={telemetry.smartOptimizer}
        perfStats={telemetry.perfStats}
        onHide={() => {
          setShowOptimizerOverlay(false);
          if (authAccount) {
            saveAccountPrefs(authAccount.id, { showOptimizerOverlay: false });
            syncProfilePatch({
              preferences: {
                ...authAccount.profile.preferences,
                showOptimizerOverlay: false,
              },
            });
          }
        }}
      />

      {appStage === 'playing' && (
        <GameHUD
          telemetry={telemetry}
          graphics={graphics}
          muted={muted}
          isTouchDevice={isTouchDevice}
          onOpenTeam={() => {
            document.exitPointerLock?.();
            setTeamModalOpen(true);
          }}
          onOpenShop={() => {
            document.exitPointerLock?.();
            setShopModalOpen(true);
          }}
          onOpenGraphics={() => {
            document.exitPointerLock?.();
            setGraphicsModalOpen(true);
          }}
          onOpenTablet={() => {
            document.exitPointerLock?.();
            setTabletModalOpen(true);
          }}
          unreadTabletCriticalCount={tabletModalOpen ? 0 : unreadTabletAlerts}
          onToggleMute={handleToggleMute}
          onClaimGift={() => engineRef.current?.claimGiftPoints()}
          onEquipTool={(t) => engineRef.current?.equipTool(t)}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onCycleVizMode={() => {
            const order = ['normal', 'xray_dam', 'concrete_cutaway', 'blueprint_3d', 'water_flow_map', 'construction'] as const;
            const next = order[(order.indexOf(telemetry.visualizationMode) + 1) % order.length];
            engineRef.current?.setVisualizationMode(next);
          }}
          onExitCctv={() => engineRef.current?.exitCctv()}
          onExitVehicle={() => engineRef.current?.exitVehicle()}
          onExitRov={() => engineRef.current?.exitRov()}
          onExitOcean={() => engineRef.current?.useTabletAction('exit_ocean_expedition')}
          onExitBoat={() => engineRef.current?.exitEvacBoat()}
          onExitToMenu={() => {
            document.exitPointerLock?.();
            engineRef.current?.exitVehicle();
            engineRef.current?.exitRov();
            engineRef.current?.exitCctv();
            engineRef.current?.exitEvacBoat();
            engineRef.current?.leaveMultiplayerServer();
            setTabletModalOpen(false);
            setTeamModalOpen(false);
            setShopModalOpen(false);
            setGraphicsModalOpen(false);
            setAppStage('menu');
          }}
          onInteract={() => engineRef.current?.triggerInteract()}
          onReload={() => engineRef.current?.triggerReload()}
          onJump={() => engineRef.current?.triggerJump()}
          onToggleDive={() => engineRef.current?.toggleDive()}
          onVerticalControl={(dir, active) => engineRef.current?.setVerticalControl(dir, active)}
          onSprintActive={(active) => engineRef.current?.setSprintActive(active)}
          onToggleCrouch={() => engineRef.current?.toggleCrouch()}
          onSwimBoostActive={(active) => engineRef.current?.setSwimBoostActive(active)}
          onTurboActive={(active) => engineRef.current?.setTurboActive(active)}
          onTriggerTurbo={() => engineRef.current?.triggerTurbo()}
          onVehicleControl={(control, active) => engineRef.current?.setVehicleControl(control, active)}
          onPrimaryStart={() => engineRef.current?.triggerPrimaryAction(true)}
          onPrimaryEnd={() => engineRef.current?.triggerPrimaryAction(false)}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchLook={(dx, dy) => engineRef.current?.addTouchLook(dx, dy)}
          onRequestPointerLock={() => engineRef.current?.requestPointerLock()}
          onJoinRoom={(roomId) => engineRef.current?.joinMultiplayerRoom(roomId)}
          onHeliAction={(kind) => engineRef.current?.triggerHelicopterAction(kind)}
          onSkipCinematic={() => engineRef.current?.skipCinematic()}
          onToggleCinematicPip={() => engineRef.current?.toggleCinematicPip()}
          onDismissCinematic={() => engineRef.current?.dismissCinematic()}
          onSetSpillwayInspection={(mode) => engineRef.current?.setSpillwayInspectionMode(mode)}
          onToggleVisionMode={() => engineRef.current?.toggleAquaticVisionMode()}
          onToggleVoraxisTracker={() => engineRef.current?.toggleVoraxisTracker()}
          onTriggerManualDestruction={() => engineRef.current?.triggerManualDestructionSequence()}
          onVehicleSimAction={(action, payload) => engineRef.current?.triggerVehicleSimAction(action, payload)}
          onSetVehicleOperatingLevel={(lvl) => engineRef.current?.setVehicleOperatingLevel(lvl)}
          onUpdateVehicleInputSettings={(next) => engineRef.current?.updateVehicleInputSettings(next)}
          onResetVehicleControls={() => engineRef.current?.resetVehicleControls()}
          onUpdateMobileVehicleLayout={(next) => engineRef.current?.updateMobileVehicleLayout(next)}
          onTriggerBloodMoonCinematic={(shotId) =>
            engineRef.current?.triggerBloodMoonCinematic(shotId as never)
          }
          onDismissBloodMoonCinematic={() => engineRef.current?.dismissBloodMoonCinematic()}
        />
      )}

      <TeamSelectModal
        open={teamModalOpen}
        currentRole={telemetry.role}
        currentSpawnDam={telemetry.selectedSpawnDam}
        unlockedRoles={telemetry.unlockedRoles}
        points={telemetry.points}
        onSelect={handleSelectTeam}
        onClose={() => setTeamModalOpen(false)}
      />

      <ShopModal
        open={shopModalOpen}
        points={telemetry.points}
        inventory={telemetry.inventory}
        onBuy={handleBuyItem}
        onClose={() => setShopModalOpen(false)}
      />

      <GraphicsModal
        open={graphicsModalOpen}
        settings={graphics}
        fps={telemetry.fps}
        renderResolution={telemetry.renderResolution}
        renderScale={telemetry.renderScale}
        perfStats={telemetry.perfStats}
        smartOptimizer={telemetry.smartOptimizer}
        showOptimizerOverlay={showOptimizerOverlay}
        onToggleOptimizerOverlay={(show) => {
          setShowOptimizerOverlay(show);
          if (authAccount) {
            saveAccountPrefs(authAccount.id, { showOptimizerOverlay: show });
            syncProfilePatch({
              preferences: {
                ...authAccount.profile.preferences,
                showOptimizerOverlay: show,
              },
            });
          }
        }}
        onSetOptimizerMode={(mode) => {
          engineRef.current?.setSmartOptimizerMode(mode);
          if (authAccount) {
            saveAccountPrefs(authAccount.id, { optimizerMode: mode });
            syncProfilePatch({
              preferences: {
                ...authAccount.profile.preferences,
                optimizerMode: mode,
              },
            });
          }
        }}
        onSetPerformanceProfile={(profile) => {
          engineRef.current?.setPerformanceProfile(profile);
        }}
        onResetPerformanceDefaults={() => {
          engineRef.current?.resetPerformanceDefaults();
        }}
        onCleanupMemory={() => {
          engineRef.current?.triggerMemoryCleanup();
        }}
        onOpenPrivacyPolicy={() => setPrivacyReadonlyOpen(true)}
        onChange={handleGraphicsChange}
        onClose={() => setGraphicsModalOpen(false)}
      />

      <DamTabletModal
        open={tabletModalOpen}
        telemetry={telemetry}
        tabletManager={engineRef.current?.getTabletManager()}
        mpConnected={telemetry.multiplayer.connected}
        mpReconnecting={telemetry.multiplayer.reconnecting}
        onRequestSync={() => engineRef.current?.getMultiplayerClient().requestTabletSync()}
        onAction={(action, targetIdx, extraValue) =>
          engineRef.current?.useTabletAction(action, targetIdx, extraValue)
        }
        onClose={() => setTabletModalOpen(false)}
      />
    </div>
  );
}
