import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TabletManager } from './tabletManager';
import { validateTabletCommand } from './tabletPermissions';

import {
  CameraMode,
  CinematicEventKind,
  CinematicPreference,
  DAM_SPAWN_COORDS,
  DamSpawnTarget,
  DamTelemetry,
  DeathClassificationTelemetry,
  DifficultyMode,
  DisasterType,
  EvacBoatTelemetry,
  GameModeId,
  getModFractionSpawn,
  GraphicsSettings,
  InteractPrompt,
  LocomotionMode,
  MovementTelemetry,
  RadioMessage,
  ROLE_CONFIG,
  SHOP_ITEMS,
  SpillwayInspectionMode,
  StructuralSectionId,
  TeamRole,
  TimeOfDay,
  ToolId,
  TurbineState,
  TurretState,
  VehicleFleetItem,
  VehicleType,
  VisualizationMode,
} from './types';
import { TextureLibrary, MonitorScreenRenderer } from './textures';
import {
  AtmosphericParticleUniforms,
  createAtmosphericParticleMaterial,
  createGpuRainMaterial,
  createRealisticPuddleMaterial,
  createReservoirWaterMaterial,
  createSkyDomeMaterial,
  createVolumetricShaftMaterial,
  GpuRainUniforms,
  VolumetricShaftUniforms,
  WaterUniforms,
} from './materials';
import { buildDamWorld, DamWorld } from './worldBuilder';
import {
  createStaminaState,
  createTurboState,
  dampScalar,
  MOVEMENT_CONFIG,
  stepSprintStamina,
  stepTurboState,
} from './movementConfig';
import { VehicleActionFeedback, VehicleSystemManager } from './vehicleManager';
import type {
  CobraCreatureScanEntry,
  MobileVehicleLayoutSettings,
  VehicleControlBindings,
  VehicleInputSettings,
  VehicleOperatingLevel,
  VehicleSurfaceTerrain,
} from './vehicleTypes';
import { HydroSimulation } from './hydroSimulation';
import { DisasterCallbacks, DisasterDirector } from './disasterDirector';
import {
  LAKE_MORNING_GLORY_PLUNGE_POS,
  MORNING_GLORY_CENTER_X,
  MORNING_GLORY_CENTER_Z,
  MORNING_GLORY_PLUNGE_POS,
  SpillwayConduitDescriptor,
  updateMorningGlorySpillway,
} from './morningGlorySpillway';
import { StructuralHealthManager } from './structuralHealth';
import { EvaluablePlayer, ImpactDamageManager, ImpactEvent, PlayerImpactResult } from './ImpactDamageManager';
import { DamReconstructionManager } from './DamReconstructionManager';
import { PlayerRespawnManager } from './PlayerRespawnManager';
import { BotManager } from './BotManager';
import { MultiplayerClient, RemotePlayerPacket } from './multiplayerClient';
import {
  MAX_SERVER_PLAYERS,
  PublicServerInfo,
  SERVER_MAPS,
  ServerMapId,
} from './multiplayerTypes';
import { loadCareerProfile, resetCareerProfile, saveCareerProfile } from './careerStorage';
import { CinematicDirector, CINEMATIC_EVENT_CATALOG } from './CinematicDirector';
import { ManualDestructionController } from './manualDestruction';
import {
  animateCharacterRig,
  CharacterRig,
  createCharacterRig,
} from './entities';
import { SoundEngine } from './audio';
import {
  SecondaryReservoirEcosystem,
  UnderwaterEcoMetrics,
  UnderwaterEcosystem,
} from './UnderwaterEcosystem';
import { WeatherStepOutput, WeatherSystemManager } from './WeatherSystemManager';
import { updateCompositeDamFeatures } from './compositeDamFeatures';
import { updateLargeDamWaterSystem } from './largeDamWaterSystem';
import {
  PrimaryHazardDirector,
  PrimaryHazardEffect,
  PrimaryReservoirEcosystem,
} from './primaryReservoirHazards';
import {
  OCEAN_HABITATS,
  PRIMARY_RESERVOIR_HAZARDS,
} from './marineCatalog';
import {
  OceanEcosystem,
  OCEAN_WATER_SURFACE_Y,
  OCEAN_Z_MIN,
} from './oceanEcosystem';
import { OceanHabitatId } from './types';
import {
  computeAdaptive1080pPixelRatio,
  detectConstrainedMobileDevice,
  getQualityTierBudget,
  getTargetFrameMs,
  PerformanceQualityTier,
  resolveAdaptiveTargetMs,
  shouldStepAdaptiveResolution,
  snapCoordToTexelGrid,
  stepAdaptiveScale,
  stepQualityTier,
} from './adaptiveScaling';
import {
  BiomeVisibilityState,
  evaluateBiomeVisibility,
} from './visibilityDirector';
import { toEngineFpsTarget, type SmartGraphicsProfileId, type SmartOptimizerMode } from './smartOptimizer';
import {
  CentralPerformanceCoordinator,
  type MasterPerformanceProfile,
} from './performanceCoordinator';
import {
  CreatureAIScheduler,
  EcosystemBudgetOptimizer,
  InputResponseManager,
  PhysicsStabilityManager,
  WorldStreamingManager,
} from './gameplaySmoothnessManagers';
import {
  BloodMoonWorldDirector,
  type BloodMoonStepOutput,
} from './bloodMoonDirector';
import {
  EcosystemDirector,
  type EcosystemStepOutput,
} from './ecosystemDirector';
import {
  TitanEncounterDirector,
  computeCinematicShotFrame,
  computeConclusionCinematicFrame,
  type BloodMoonCinematicShotId,
  type TitanEncounterStepOutput,
} from './titanEncounterDirector';
import { GlobalApocalypseStateManager } from './apocalypseStateManager';
import { computeOrbitCameraPose, type OverviewCameraTarget } from './overviewCatalog';
import type { AccountProfileData } from './authClient';
import {
  ABYSSAL_SHAFT_CENTER,
  DEEP_LAKE_BOUNDS,
  PRIMORDIAL_EXPANSE_BOUNDS,
  PRIMORDIAL_TUNNEL_BOUNDS,
  VORAXIS_NEST_POS,
  getDeepLakeDepthProfile,
  getSubterraneanFloorAndBounds,
} from './deepLakeExpansion';
import { FortyCreatureEcosystemCoordinator } from './aquaticCreatureManagers';
import { BenthicFloraFaunaManager } from './benthicEcosystem';
import {
  APEX_TITAN_COMBAT_PROFILES,
  CreatureStrikeEvent,
} from './creatureCombatProfiles';
import { TiamatPrimeManager, TiamatSimResult, TIAMAT_WORLD_TO_LORE_SCALE } from './tiamatPrime';
import {
  AetherChernobogManager,
  CHERNOBOG_PRIMARY_DAM_DUEL_POS,
  ChernobogSimResult,
} from './aetherChernobog';
import {
  AerialTitanDuelVfx,
  VoraxisManager,
  VoraxisSimResult,
} from './voraxisTitan';
import { PrimordialEcosystemSim } from './primordialEcosystemSim';
import type { EcosystemHabitatId } from './primordialSpeciesCatalog';
import type { VoraxisAbilityId, VoraxisTelemetry, VoraxisTrackerTelemetry } from './types';
import {
  clearAquaticEcosystemSave,
  loadAquaticEcosystemState,
  saveAquaticEcosystemState,
} from './aquaticSaveStorage';
import type { VisionCreatureBlip } from './types';
import { validateAndApplyRelocation } from './buildingRelocation';
import {
  AMMO_CATEGORIES,
  computeUnifiedCombatDamage,
  evaluateStartupTourCamera,
  FeedbackIntensity,
  getFeedbackMultiplier,
  getReloadPhase,
  getWeaponCombatProfile,
  IMPACT_MATERIAL_PROFILES,
  ImpactMaterial,
  isFirearmId,
  ReloadPhase,
  STARTUP_TIMELINE,
} from './combatSystem';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
const _conduitSamplePt = new THREE.Vector3();
const _conduitSampleTan = new THREE.Vector3();
const _conduitRad = new THREE.Vector3();
const _conduitMoveVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camFwdScratch = new THREE.Vector3();
const _casingRightScratch = new THREE.Vector3();
const MAX_TRACERS = 48;
const MAX_CASINGS = 64;
const MAX_SPARKS = 160;
const PRIMARY_WILDLIFE_HAZARD_COUNT = PRIMARY_RESERVOIR_HAZARDS.filter((h) => h.category === 'wildlife').length;
const PRIMARY_ENV_HAZARD_COUNT = PRIMARY_RESERVOIR_HAZARDS.filter((h) => h.category === 'environmental').length;

const RayTraceGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.18 },
    uContrast: { value: 1.07 },
    uRealistic: { value: 0.0 },
    uTexel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) },
    uSubmerged: { value: 0.0 },
    uSubDepth: { value: 0.0 },
    uTurbidity: { value: 0.0 },
    uTime: { value: 0.0 },
    uVisionMode: { value: 0.0 },
    uInfrasoundPulse: { value: 0.0 },
    uSunScreenPos: { value: new THREE.Vector2(0.5, 0.72) },
    uSunRayStrength: { value: 0.0 },
    uSunRayColor: { value: new THREE.Color('#fde68a') },
    uCrimsonGrade: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uContrast;
    uniform float uRealistic;
    uniform vec2 uTexel;
    uniform float uSubmerged;
    uniform float uSubDepth;
    uniform float uTurbidity;
    uniform float uTime;
    uniform float uVisionMode;
    uniform float uInfrasoundPulse;
    uniform vec2 uSunScreenPos;
    uniform float uSunRayStrength;
    uniform vec3 uSunRayColor;
    uniform float uCrimsonGrade;
    varying vec2 vUv;

    float ignHash(vec2 p) {
      return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    }

    void main() {
      vec2 uv = vUv;
      if (uSubmerged > 0.01) {
        float amp = 0.0024 * uSubmerged;
        uv.x += sin(uv.y * 18.0 + uTime * 2.7) * amp;
        uv.y += cos(uv.x * 14.0 + uTime * 2.1) * amp;
        uv = clamp(uv, vec2(0.002), vec2(0.998));
      }
      if (uInfrasoundPulse > 0.01) {
        float pulseWave = sin(length(uv - vec2(0.5)) * 28.0 - uTime * 16.0) * 0.0022 * uInfrasoundPulse;
        uv = clamp(uv + vec2(pulseWave, pulseWave * 0.65), vec2(0.002), vec2(0.998));
      }
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (uSubmerged > 0.01) {
        // Subtle optical dispersion near peripheral lens edge when submerged
        float edgeDisp = length(uv - vec2(0.5)) * 0.0032 * uSubmerged;
        float rDisp = texture2D(tDiffuse, clamp(uv + vec2(edgeDisp, 0.0), vec2(0.002), vec2(0.998))).r;
        float bDisp = texture2D(tDiffuse, clamp(uv - vec2(edgeDisp, 0.0), vec2(0.002), vec2(0.998))).b;
        c.r = mix(c.r, rDisp, 0.55);
        c.b = mix(c.b, bDisp, 0.55);
      } else if (uRealistic > 0.5) {
        // Subtle peripheral optical chromatic aberration matching cinema prime lenses
        float lensDisp = pow(length(uv - vec2(0.5)) * 1.4, 2.0) * 0.00072;
        c.r = mix(c.r, texture2D(tDiffuse, clamp(uv + vec2(lensDisp, 0.0), vec2(0.002), vec2(0.998))).r, 0.30);
        c.b = mix(c.b, texture2D(tDiffuse, clamp(uv - vec2(lensDisp, 0.0), vec2(0.002), vec2(0.998))).b, 0.30);
      }
      // Neighborhood-clamped Contrast-Adaptive Sharpening (CAS): razor-sharp textures with zero ringing halos
      vec3 n = texture2D(tDiffuse, uv + vec2(0.0, uTexel.y)).rgb;
      vec3 s = texture2D(tDiffuse, uv - vec2(0.0, uTexel.y)).rgb;
      vec3 e = texture2D(tDiffuse, uv + vec2(uTexel.x, 0.0)).rgb;
      vec3 w = texture2D(tDiffuse, uv - vec2(uTexel.x, 0.0)).rgb;
      vec3 minN = min(c, min(min(n, s), min(e, w)));
      vec3 maxN = max(c, max(max(n, s), max(e, w)));
      vec3 blur = (n + s + e + w) * 0.25;
      float sharpGain = mix(0.28, 0.50, uRealistic);
      vec3 sharpened = c + (c - blur) * sharpGain;
      c = max(vec3(0.0), clamp(sharpened, minN * 0.96, maxN * 1.04));

      // Jittered 10-tap radial volumetric crepuscular light shafts (interleaved gradient noise removes banding)
      if (uSunRayStrength > 0.01 && uSubmerged < 0.65) {
        float jitter = ignHash(gl_FragCoord.xy + fract(uTime * 0.13) * 17.0);
        vec2 rayStep = (uv - uSunScreenPos) * 0.064;
        vec2 sampleUv = uv - rayStep * jitter;
        float decay = 1.0;
        float godRayAccum = 0.0;
        for (int i = 0; i < 10; i++) {
          sampleUv -= rayStep;
          vec3 tap = texture2D(tDiffuse, clamp(sampleUv, vec2(0.004), vec2(0.996))).rgb;
          float tapLum = dot(tap, vec3(0.2126, 0.7152, 0.0722));
          godRayAccum += smoothstep(0.66, 1.42, tapLum) * decay;
          decay *= 0.84;
        }
        float sunDist = distance(uv, uSunScreenPos);
        float sunProxFade = 1.0 - smoothstep(0.18, 1.15, sunDist);
        c += uSunRayColor * (godRayAccum * 0.036 * uSunRayStrength * (0.40 + 0.60 * sunProxFade));

        // Subtle horizontal anamorphic solar streak lens glint on ultra-realistic exterior daylight/sunset shots
        if (uRealistic > 0.5) {
          float dySun = abs(uv.y - uSunScreenPos.y);
          float dxSun = abs(uv.x - uSunScreenPos.x);
          float streak = exp(-dySun * 92.0) * exp(-dxSun * 3.8);
          vec3 glintCol = mix(uSunRayColor, vec3(0.68, 0.86, 1.0), 0.35);
          c += glintCol * streak * 0.14 * uSunRayStrength;
        }
      }

      if (uSubmerged > 0.01) {
        // Beer-Lambert underwater red-channel absorption + cyan/murky scatter + gentle caustic shimmer
        vec3 absorb = exp(-vec3(0.115, 0.034, 0.016) * clamp(uSubDepth, 0.5, 24.0) * 0.42);
        c *= mix(vec3(1.0), absorb, uSubmerged * (0.88 - uVisionMode * 0.45));
        float caustShim = pow(0.5 + 0.5 * sin(uv.x * 22.0 + uTime * 2.1 + sin(uv.y * 16.0 - uTime * 1.6)), 3.0);
        c += vec3(0.05, 0.24, 0.28) * caustShim * uSubmerged * (1.0 - uTurbidity * 0.7) * 0.22;
        vec3 waterTint = mix(vec3(0.04, 0.30, 0.42), vec3(0.12, 0.28, 0.22), uTurbidity);
        c = mix(c, waterTint, uSubmerged * (0.14 + uTurbidity * 0.18) * (1.0 - uVisionMode * 0.55));
      }
      if (uVisionMode > 0.01) {
        // Bio-Sonar Vision amplification: enhances abyssal silhouettes, adds subtle cyan/violet sonar scanline
        float scan = 0.5 + 0.5 * sin(uv.y * 210.0 - uTime * 6.0);
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 sonarTint = mix(vec3(0.04, 0.22, 0.32), vec3(0.12, 0.85, 0.96), smoothstep(0.08, 0.58, lum));
        c = mix(c, sonarTint * (0.88 + scan * 0.12) + c * 0.48, uVisionMode * 0.52);
      }
      // Filmic HDR shadow-preserving micro-contrast + subtle split-tone grade (cool shadows, warm highlights)
      c = max(vec3(0.0), (c - 0.18) * uContrast + 0.18);
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float shadowMask = 1.0 - smoothstep(0.02, 0.42, luma);
      float hiMask = smoothstep(0.38, 1.15, luma);
      vec3 shadowTone = mix(vec3(0.95, 0.985, 1.05), vec3(1.06, 0.92, 0.94), uCrimsonGrade * 0.65);
      vec3 hiTone = mix(vec3(1.03, 1.01, 0.97), vec3(1.08, 0.94, 0.92), uCrimsonGrade * 0.55);
      c *= mix(vec3(1.0), shadowTone, shadowMask * (0.45 + 0.35 * uRealistic));
      c *= mix(vec3(1.0), hiTone, hiMask * (0.35 + 0.25 * uRealistic));
      // Gentle HDR shoulder roll-off before OutputPass ACESFilmicToneMapping to retain cloud/emissive detail
      c = c / (1.0 + max(vec3(0.0), c - 1.6) * 0.18);
      c = max(vec3(0.0), mix(vec3(luma), c, 1.05 + uRealistic * 0.11));
      float d = distance(vUv, vec2(0.5));
      c *= smoothstep(1.06, 1.0 - (uVignette + uSubmerged * 0.14), d);
      // Anti-banding micro-dither (1 LSB) keeps night sky & underwater gradients velvety smooth
      float dither = (ignHash(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
      gl_FragColor = vec4(max(vec3(0.0), c + dither), 1.0);
    }
  `,
};

interface ShatterChunk {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
}

interface SplashDrop {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  minY: number;
}

interface StressFractureRuntime {
  active: boolean;
  x: number;
  y: number;
  z: number;
  size: number;
  rotZ: number;
  severity: number;
}

interface TracerBolt {
  mesh: THREE.Group;
  coreMesh: THREE.Mesh;
  trailMesh: THREE.Mesh;
  finsGroup: THREE.Group;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
  fromPlayer: boolean;
  fromRaider: boolean;
  damage: number;
  isRocket: boolean;
}

interface ShellCasingDrop {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

interface SparkDrop {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity?: number;
  scale?: number;
}

interface EvacBoatRuntime {
  id: number;
  state: EvacBoatTelemetry['state'];
  pos: THREE.Vector3;
  berthX: number;
  arriveDelay: number;
  timer: number;
  lastDrawnSec: number;
  yaw: number;
  passengers: number;
}

export class DamEngine {
  private container: HTMLElement;
  private onTelemetry: (t: DamTelemetry) => void;
  private isSoftwareGl: boolean;
  private isMobileDevice: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private pmremGenerator: THREE.PMREMGenerator;
  private envScene: THREE.Scene;
  private envSkyUniforms: ReturnType<typeof createSkyDomeMaterial>['uniforms'];
  private envRT: THREE.WebGLRenderTarget | null = null;
  private cubeRT: THREE.WebGLCubeRenderTarget | null = null;
  private cubeCam: THREE.CubeCamera | null = null;
  private planarReflRT: THREE.WebGLRenderTarget | null = null;
  private planarReflCam = new THREE.PerspectiveCamera();
  private planarReflMatrix = new THREE.Matrix4();
  private readonly _planarPlane = new THREE.Plane();
  private readonly _planarNormal = new THREE.Vector3(0, 1, 0);
  private readonly _planarPoint = new THREE.Vector3();
  private readonly _planarClipPlane = new THREE.Vector4();
  private readonly _planarQ = new THREE.Vector4();
  private readonly _planarVirtualCam = new THREE.Vector3();
  private readonly _planarReflectTarget = new THREE.Vector3();
  private readonly _planarLookAtWorld = new THREE.Vector3();
  private readonly _planarRotMat = new THREE.Matrix4();
  private readonly _planarProjMat = new THREE.Matrix4();
  private readonly _sunPosWorldScratch = new THREE.Vector3();
  private readonly _sunScreenScratch = new THREE.Vector3();
  private readonly _splashLookScratch = new THREE.Vector3();

  private texLib: TextureLibrary;
  private monitors: MonitorScreenRenderer;
  private world: DamWorld;
  private underwaterEco: UnderwaterEcosystem;
  private primaryEco: PrimaryReservoirEcosystem;
  private primaryHazardDirector: PrimaryHazardDirector;
  private secondaryEco: SecondaryReservoirEcosystem;
  private oceanEco: OceanEcosystem;
  private benthicEco: BenthicFloraFaunaManager;
  private fortyCreatures: FortyCreatureEcosystemCoordinator;
  private creatureStatusEffect: {
    effect: string;
    label: string;
    colorHex: string;
    remainingSec: number;
  } | null = null;
  private lastCreatureStrikeSoundElapsed = -99;
  private tiamatPrime!: TiamatPrimeManager;
  private aetherChernobog!: AetherChernobogManager;
  private voraxis!: VoraxisManager;
  private primordialEcosystem!: PrimordialEcosystemSim;
  private aerialDuelVfx!: AerialTitanDuelVfx;
  private lastVoraxisWarnBucket = -1;
  private lastVoraxisResult: VoraxisSimResult = {
    discovered: false,
    awakened: false,
    behaviorState: 'DORMANT',
    realm: 'land',
    activeAbilityIds: [],
    triggeredSounds: [],
    drainChernobogNow: false,
    duelPhase: 'idle',
    duelCountdownRemainingSec: 0,
    duelBurstEvent: null,
    cameraShake: 0,
    pushVector: { x: 0, y: 0, z: 0 },
    playerDamageDelta: 0,
    activeAlert: null,
  };
  private lastChernobogResult: ChernobogSimResult = {
    discovered: false,
    behaviorState: 'HADAL_DORMANCY',
    awakened: false,
    awakenedElapsedSec: 0,
    barrierActive: false,
    beamFiring: false,
    cherenkovOutputPct: 14,
    scaleFactor: 1.0,
    activeAlert: null,
  };
  private tiamatAcousticBoost = false;
  private tiamatAudioCooldown = 0;
  private lastTiamatResult: TiamatSimResult = {
    behaviorState: 'ABYSSAL_DORMANCY',
    heartRateBpm: 0.25,
    seismicPulseHz: 4.4,
    pulseActive: false,
    turbineIrritationPct: 8,
    exclusionBreached: false,
    exclusionDistanceLoreM: 380,
    intakeStrikeDelta: 0,
    displacementWaveCm: 0,
    shaderDistortion: 0,
    activeAlert: null,
  };
  private aquaticVisionMode = false;
  private visionBlipsScratch: VisionCreatureBlip[] = [];
  private visionModeBlend = 0;
  private lastAquaticSaveIso: string | null = null;
  private lastAquaticSaveElapsed = 0;
  private lastCreatureVocalElapsed = -99;
  private currentPlayerMoveSpeed = 0;
  private oceanExpeditionActive = false;
  private inConduitPipe: SpillwayConduitDescriptor | null = null;
  private conduitTravelDir: 1 | -1 = 1;
  private conduitPortalCooldown = 0;
  private lastConduitNotifySec = -999;
  private lastHazardBeepSec = -999;
  private lastPrimaryHazardResult: PrimaryHazardEffect = {
    currentPush: new THREE.Vector3(),
    healthDamagePerSec: 0,
    oxygenDrainMultiplier: 1.0,
    visibilityOverrideM: null,
    activeAlerts: [],
    mostUrgentWarning: null,
    newlyTriggeredSound: null,
  };
  private weatherManager = new WeatherSystemManager();
  private weatherState: WeatherStepOutput = {
    condition: 'overcast',
    effectiveTimeOfDay: 'dusk',
    effectiveRainEnabled: true,
    rainIntensity: 0.45,
    fogDensity: 0.0034,
    cloudCover: 0.54,
    windSpeedMs: 6.0,
    lightningFrequency: 0,
    autoTriggeredCritical: false,
    telemetry: {
      condition: 'overcast',
      rainIntensityPct: 45,
      fogDensity: 0.0034,
      windSpeedMs: 6.0,
      stormActive: false,
      autoTriggeredCritical: false,
    },
  };
  private lastAppliedEffectiveTod: TimeOfDay = 'dusk';
  private ecoMetrics: UnderwaterEcoMetrics = {
    activeFishCount: 420,
    simulatedPopulation: 1_000_000,
    speciesCount: 54,
    fishNearIntakes: 0,
    averageSuctionStress: 0,
    reefBioState: {
      luminancePct: 68,
      pulseHz: 1.2,
      hueShift: 0.2,
      pressureNormalized: 0.4,
      turbidityNormalized: 0.04,
      statusLabel: 'NOMINAL BIO-GLOW',
    },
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
  };
  private cameraSubmergeBlend = 0;
  private reefOverpressureCineCooldown = 0;
  private readonly _underwaterFogColor = new THREE.Color('#0a3b52');
  private readonly _turbidFogColor = new THREE.Color('#1d4438');
  private readonly _tmpSubFogColor = new THREE.Color();
  private waterUniforms: WaterUniforms;
  private puddleUniforms!: ReturnType<typeof createRealisticPuddleMaterial>['uniforms'];
  private skyUniforms: ReturnType<typeof createSkyDomeMaterial>['uniforms'];
  private skyDome!: THREE.Mesh;
  private readonly _primordialBgColor = new THREE.Color('#060b16');
  private readonly _hadalBgColor = new THREE.Color('#02050b');
  private rainUniforms!: GpuRainUniforms;
  private sunLight: THREE.DirectionalLight;
  private moonLight!: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private flashlight: THREE.SpotLight;
  private rainPoints: THREE.Points;
  private bloodMoonDirector = new BloodMoonWorldDirector({ autoLoad: true });
  private lastBloodMoonOutput: BloodMoonStepOutput = this.bloodMoonDirector.getLastOutput();
  private ecosystemDirector = new EcosystemDirector({ autoLoad: true });
  private lastEcosystemOutput: EcosystemStepOutput | null = null;
  private titanEncounterDirector = new TitanEncounterDirector({ autoLoad: true });
  private apocalypseManager = new GlobalApocalypseStateManager(
    this.bloodMoonDirector,
    this.ecosystemDirector,
    this.titanEncounterDirector
  );
  private lastTitanEncounterOutput: TitanEncounterStepOutput | null = null;
  private titanSnapshotRestored = false;
  private lastBloodMoonSaveSec = 0;
  private bloodMoonChernobogTriggeredCycle = -1;
  private bloodMoonSirenTriggeredCycle = -1;
  private lastChernobogAudioPulseSec = 0;
  private readonly _bmSkyTop = new THREE.Color();
  private readonly _bmSkyHorizon = new THREE.Color();
  private readonly _bmFog = new THREE.Color();
  private readonly _bmSunCol = new THREE.Color();
  private readonly _bmMoonCol = new THREE.Color();
  private readonly _bmHemiSky = new THREE.Color();
  private readonly _bmHemiGround = new THREE.Color();
  private readonly _bmRimCol = new THREE.Color();
  private readonly _bmWaterSky = new THREE.Color();
  private readonly _bmWaterDeep = new THREE.Color();
  private readonly _bmCloudEdge = new THREE.Color();
  private readonly _bmCloudShadow = new THREE.Color();
  private readonly _bmSunDir = new THREE.Vector3();
  private readonly _bmMoonDir = new THREE.Vector3();
  private dustPoints!: THREE.Points;
  private dustUniforms!: AtmosphericParticleUniforms;
  private marineSnowPoints!: THREE.Points;
  private marineSnowUniforms!: AtmosphericParticleUniforms;
  private volumetricShafts: Array<{
    mesh: THREE.Mesh;
    uniforms: VolumetricShaftUniforms;
    kind: 'sun_water' | 'searchlight';
    baseOp: number;
    baseYaw: number;
    sweepPhase: number;
  }> = [];
  private rtPass: ShaderPass | null = null;
  private interiorPointLights: THREE.PointLight[] = [];
  private relocateFeedback: string | null = null;
  private static readonly FLEET_VEHICLE_KEYS = [
    'truck',
    'forklift',
    'excavator',
    'helicopter',
    'cobra_primary',
    'submarine',
    'submarine_deep',
    'submarine_secondary',
    'boat',
    'boat_primary',
    'boat_deep_lake',
    'boat_ocean',
  ] as const;
  private static readonly HELI_KEYS = ['helicopter', 'cobra_primary'] as const;
  private readonly _primaryTurbineActiveScratch: boolean[] = [true, true, true, true, true];

  private boltCoreGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.68, 6);
  private boltTrailGeo = new THREE.CylinderGeometry(0.015, 0.065, 1.85, 6);
  private rocketBodyGeo = new THREE.CylinderGeometry(0.07, 0.095, 0.62, 8);
  private rocketFinGeo = new THREE.BoxGeometry(0.24, 0.02, 0.14);
  private playerBoltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private playerTrailMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  private securityBoltMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  private securityTrailMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  private rocketMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  private rocketFinMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });

  private shatterChunks: ShatterChunk[] = [];
  private splashInst!: THREE.InstancedMesh;
  private splashDrops: SplashDrop[] = [];
  private splashDummy = new THREE.Object3D();
  private casingInst!: THREE.InstancedMesh;
  private casings: ShellCasingDrop[] = [];
  private casingDummy = new THREE.Object3D();
  private sparkInst!: THREE.InstancedMesh;
  private sparks: SparkDrop[] = [];
  private sparkDummy = new THREE.Object3D();

  public sound = new SoundEngine();

  // Player State
  private playerRig: CharacterRig;
  private fpWeaponGroup!: THREE.Group;
  private fpWeaponRecoilGroup!: THREE.Group;
  private fpMagMesh!: THREE.Mesh;
  private fpBarrelMesh!: THREE.Mesh;
  private fpMinigunRotor!: THREE.Group;
  private fpRpgTip!: THREE.Mesh;
  private fpMuzzleFlash!: THREE.Mesh;
  private fpMuzzleLight!: THREE.PointLight;
  private playerPos = new THREE.Vector3(24, 8.0, 6);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private cameraYaw = 0;
  private cameraPitch = 0.22;
  private cameraMode: CameraMode = 'third_person';
  private onGround = true;
  private swingTimer = 0;
  private fireCooldown = 0;
  private weaponRecoil = 0;
  private minigunSpinRatio = 0;
  private minigunRotorAngle = 0;
  private muzzleFlashTimer = 0;
  private reloadTimer = 0;
  private reloadDuration = 0;
  private reloadTargetTool: ToolId | null = null;
  private reloadIsEmpty = false;
  private lastReloadPhase: ReloadPhase = 'ready';
  private weaponInspectTimer = 0;
  private weaponInspectDuration = 0;
  private weaponSwitchTimer = 0;
  private weaponSwitchDuration = 0;
  private recoilCameraKick = 0;
  private recoilYawKick = 0;
  private feedbackIntensity: FeedbackIntensity = 'standard';
  private armor = 75;
  private maxArmor = 100;
  private playerHitReaction = 0;
  private playerHitReactionDir = 1;
  private damageFlashSeq = 0;
  private damageFlashIntensity = 0;
  private lastHitFeedback: DamTelemetry['hitFeedback'] = null;
  private hitFeedbackSeq = 0;
  private hitFeedbackClearTimer = 0;
  private startupTitleAudioPlayed = false;
  private sparkColorScratch = new THREE.Color();
  private isAiming = false;
  private isFiring = false;
  private jetpackFuel = 100;
  private flashlightOn = false;
  private isSwimming = false;
  private isDiving = false;
  private touchDiveActive = false;
  private verticalControlUp = false;
  private verticalControlDown = false;
  private touchSprintActive = false;
  private touchCrouchActive = false;
  private touchSwimBoostActive = false;
  private touchTurboActive = false;
  private turboPulsePending = false;
  private vehicleUiControls = {
    accelerate: false,
    reverse: false,
    left: false,
    right: false,
    ascend: false,
    descend: false,
  };
  private staminaState = createStaminaState();
  private swimTurboState = createTurboState();
  private heliTurboState = createTurboState();
  private subTurboState = createTurboState();
  private boatTurboState = createTurboState();
  private playerHorizVel = new THREE.Vector2(0, 0);
  private vehicleHorizVel = new THREE.Vector2(0, 0);
  private isSprintingNow = false;
  private isCrouchingNow = false;
  private isSwimBoostingNow = false;
  private currentLocomotionMode: LocomotionMode = 'idle';
  private currentMaxSpeedKmh = MOVEMENT_CONFIG.playerLand.runSpeed * 3.6;
  private currentDisplaySpeedMs = 0;
  private downedInWaterTimer = 0;

  // Input State
  private keys: Record<string, boolean> = {};
  private touchMove = new THREE.Vector2(0, 0);
  private pointerLocked = false;

  private hydro = new HydroSimulation();
  private disasterDirector = new DisasterDirector();
  private structural = new StructuralHealthManager();
  private impactManager = new ImpactDamageManager();
  private reconstructionManager = new DamReconstructionManager({
    autoActivateOnDamage: false,
    crackAutoActivateDelaySec: 4.5,
    crackRepairDurationSec: 3.5,
    partialBreakDurationSec: 4.5,
    collapseDurationSec: 6.2,
  });
  private respawnManager = new PlayerRespawnManager();
  private cinematicDirector = new CinematicDirector();
  private pipCamera!: THREE.PerspectiveCamera;
  private pipCamPos = new THREE.Vector3();
  private pipCamLook = new THREE.Vector3();
  private lastUniqueDeath: DeathClassificationTelemetry | null = null;
  private manualWheelAnimTimers: [number, number] = [0, 0];

  // Game Mode, Visualization & Emergency Systems (Parts 13-23)
  private gameMode: GameModeId = 'free_operation';
  private visualizationMode: VisualizationMode = 'normal';
  private spillwayInspectionMode: SpillwayInspectionMode = 'off';
  private activeCctvId: number | null = null;
  private sirenActive = false;
  private nextSirenPulse = 0;
  private lockdownGatesClosed = false;
  private shelterDoorOpen = false;
  private lastAnnouncement = 'Twin-Dam Hydro Operations running at nominal capacity.';
  private radioFeed: RadioMessage[] = [
    { id: 1, timeSec: 0, sender: 'AEGIS-CORE', channel: 'OPS', text: 'Autonomous SCADA telemetry online across Primary & Secondary Dams.' },
    { id: 2, timeSec: 2, sender: 'SEC-GATE', channel: 'SEC', text: 'Approach perimeter sensors online and CCTV cameras active.' },
  ];
  private nextRadioId = 3;
  private oxygenPct = 100;
  private samplesCollected = 0;
  private lastSampleTurbidityNtu = 1.4;
  private craneManualAngle = 0;
  private craneSweepTimer = 0;

  // Two-Dam Player Expansion & Fleet State
  public readonly vehicleSim = new VehicleSystemManager();
  private inVehicle = false;
  private activeVehicle: VehicleType | null = null;
  private atvPos = new THREE.Vector3(34, 8.0, -2);
  private atvYaw = Math.PI;
  private atvVisualPitchRad = 0;
  private atvVisualOffsetY = 0;
  private truckVisualSagM = 0;
  private cobraScanScratch: CobraCreatureScanEntry[] = [];
  private vehicleStates: Record<VehicleType, { pos: THREE.Vector3; yaw: number; speedKmh: number }> = {
    atv: { pos: new THREE.Vector3(34, 8.0, -2), yaw: Math.PI, speedKmh: 0 },
    truck: { pos: new THREE.Vector3(85, 8.0, 17), yaw: -Math.PI / 2, speedKmh: 0 },
    forklift: { pos: new THREE.Vector3(85, 8.0, 27), yaw: -Math.PI / 2, speedKmh: 0 },
    excavator: { pos: new THREE.Vector3(59, 74.5, -334), yaw: Math.PI, speedKmh: 0 },
    helicopter: { pos: new THREE.Vector3(104, 8.0, -18), yaw: Math.PI, speedKmh: 0 },
    cobra_primary: { pos: new THREE.Vector3(38.0, 94.4, -384.25), yaw: Math.PI * 0.75, speedKmh: 0 },
    submarine: { pos: new THREE.Vector3(-52, 57.2, -68), yaw: 0, speedKmh: 0 },
    submarine_deep: { pos: new THREE.Vector3(-18, 96.5, -456), yaw: Math.PI, speedKmh: 0 },
    submarine_secondary: { pos: new THREE.Vector3(-34, -1.6, 74), yaw: 0, speedKmh: 0 },
    boat: { pos: new THREE.Vector3(-36, 0.15, 12), yaw: Math.PI, speedKmh: 0 },
    boat_primary: { pos: new THREE.Vector3(-59, 58.15, -228), yaw: 0, speedKmh: 0 },
    boat_deep_lake: { pos: new THREE.Vector3(-34, 98.15, -451), yaw: Math.PI, speedKmh: 0 },
    boat_ocean: { pos: new THREE.Vector3(5.8, -1.85, 504), yaw: 0, speedKmh: 0 },
  };
  private boatDynamics: Record<
    'boat' | 'boat_primary' | 'boat_deep_lake' | 'boat_ocean',
    { speedMs: number; rollRad: number; pitchRad: number }
  > = {
    boat: { speedMs: 0, rollRad: 0, pitchRad: 0 },
    boat_primary: { speedMs: 0, rollRad: 0, pitchRad: 0 },
    boat_deep_lake: { speedMs: 0, rollRad: 0, pitchRad: 0 },
    boat_ocean: { speedMs: 0, rollRad: 0, pitchRad: 0 },
  };
  private onLadder = false;
  private aircraftProgress = 0; // 0 = hidden, 0..1 = crashing, >1 = crashed
  private rovDeployed = false;
  private rovPiloting = false;
  private rovPos = new THREE.Vector3(-48, 52, -55);
  private rovYaw = Math.PI;
  private rovBattery = 100;
  private rovLightsOn = true;
  private rovSonarTimer = 0;

  private botManager!: BotManager;
  private mpClient!: MultiplayerClient;
  private readonly tabletManager = new TabletManager('engineer');
  private mpConnected = false;
  private mpReconnecting = false;
  private mpRoomId = '';
  private mpPlayerId = 'local';
  private mpPeerCount = 0;
  private mpPingMs = 18;
  private mpServerInfo: PublicServerInfo | null = null;
  private mpMatchMode = false;
  private onMpMatchStartedCb?: (server: PublicServerInfo) => void;
  private onMpJoinRejectedCb?: (code: string, message: string) => void;
  private onMpMatchErrorCb?: (message: string) => void;
  private isRemoteUpdate = false;
  private lastMpMoveSent = 0;
  private remoteRigs = new Map<
    string,
    {
      rig: CharacterRig;
      curPos: THREE.Vector3;
      targetPos: THREE.Vector3;
      targetYaw: number;
      packet: RemotePlayerPacket;
    }
  >();

  // Grapple Hook, Canyon Zipline, Helicopter Rescue Ops & SCADA Hack
  private grappleActive = false;
  private grappleTarget = new THREE.Vector3();
  private grappleLine!: THREE.Line;
  private grappleLinePositions = new Float32Array(6);
  private grappleHookMesh!: THREE.Mesh;
  private onZipline = false;
  private ziplineDirToOutpost = true;
  private ziplineProgress = 0;
  private heliWinchActive = false;
  private heliWinchLine!: THREE.Line;
  private heliWinchPositions = new Float32Array(6);
  private heliFireDropCooldown = 0;
  private heliRescuedCount = 0;
  private cobraWeaponMode: 'guns' | 'rpg' = 'guns';
  private cobraGunAmmo: Record<'helicopter' | 'cobra_primary', number> = { helicopter: 400, cobra_primary: 400 };
  private cobraRpgAmmo: Record<'helicopter' | 'cobra_primary', number> = { helicopter: 14, cobra_primary: 14 };
  private cobraGunCooldown = 0;
  private cobraRpgCooldown = 0;
  private cobraRpgAlternate: Record<'helicopter' | 'cobra_primary', boolean> = { helicopter: false, cobra_primary: false };
  private cobraMuzzleFlashTimer: Record<'helicopter' | 'cobra_primary', number> = { helicopter: 0, cobra_primary: 0 };
  private cobraCanopyOpen: Record<'helicopter' | 'cobra_primary', boolean> = { helicopter: false, cobra_primary: false };
  private cobraCanopyAngle: Record<'helicopter' | 'cobra_primary', number> = { helicopter: 0, cobra_primary: 0 };
  private cobraFlightDyn: Record<'helicopter' | 'cobra_primary', { pitchRad: number; bankRad: number }> = {
    helicopter: { pitchRad: 0, bankRad: 0 },
    cobra_primary: { pitchRad: 0, bankRad: 0 },
  };
  private voraxisTrackerEnabled = true;
  private scadaHackActive = false;
  private scadaHackRemaining = 0;
  private scadaHackLocation = 'Main Control Room';
  private scadaHackCooldown = 0;
  private scadaGatesJammedRemaining = 0;

  // Game & Dam State (Career persisted)
  private careerProfile = loadCareerProfile();
  private role: TeamRole = 'engineer';
  private selectedSpawnDam: DamSpawnTarget = 'dam2';
  private unlockedRoles: TeamRole[] = [...this.careerProfile.unlockedRoles];
  private ownedPasses: ToolId[] = [...this.careerProfile.ownedPasses];
  private inventory: ToolId[] = ['wrench', 'extinguisher', 'builder', 'grapple', 'scuba', 'tablet', 'rov_ctrl'];
  private equippedTool: ToolId = 'wrench';
  private points = this.careerProfile.points;
  private health = 100;
  private maxHealth = 100;
  private ammo = 30;
  private reserveAmmo = 120;
  private tabletValveCooldown = 0;
  private tabletTurbineCooldown = 0;
  private tabletTurretCooldown = 0;
  private adminStrikeCooldown = 0;
  private onOpenTabletCb?: () => void;

  private waterLevel = 221;
  private safetyLevel = 300;
  private criticalLevel = 356;
  private flowRate = 4.2;
  private energyQuota = 28;
  private quotaTimeLeft = 44;
  private nukeUsed = false;
  private selfDestructUsed = false;
  private lightningFlash = 0;
  private baseSunIntensity = 1.55;
  private baseHemiIntensity = 0.92;
  private baseRimIntensity = 0.65;
  private baseSunOffset = new THREE.Vector3(55, 88, 62);
  private sunFocus = new THREE.Vector3(0, 12, -10);
  private baseSkyTop = new THREE.Color('#0c2142');
  private baseSkyHorizon = new THREE.Color('#375a82');
  private baseFogColor = new THREE.Color('#28415e');
  private readonly _flashColor = new THREE.Color('#dbeafe');
  private headFactor = 1.0;
  private damIntegrity = 100;
  private breachActive = false;
  private breachCountdown = 0;
  private fractures: StressFractureRuntime[] = Array.from({ length: 10 }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    size: 7.5,
    rotZ: 0,
    severity: 0.45,
  }));
  private fractureSpawnTimer = 6.0;
  private nextFractureVariant = 0;

  // Startup Preview Stage, Evacuation Boats & Disaster Cycle
  private previewStage:
    | 'intro'
    | 'overview'
    | 'privacy'
    | 'confirm'
    | 'auth'
    | 'role_select'
    | 'menu'
    | 'mode_select'
    | 'ecosystem_select'
    | 'vehicle_garage'
    | 'profile'
    | 'multiplayer_menu'
    | 'server_browser'
    | 'waiting_room'
    | 'playing' = 'intro';
  public readonly performanceCoordinator = new CentralPerformanceCoordinator();
  public readonly smartOptimizer = this.performanceCoordinator.smartOptimizer;
  private readonly inputManager = new InputResponseManager();
  private readonly ecosystemOptimizer = new EcosystemBudgetOptimizer();
  private readonly worldStreaming = new WorldStreamingManager(2);
  private readonly physicsStability = new PhysicsStabilityManager(60, 4);
  private readonly creatureAiScheduler = new CreatureAIScheduler(115, 340);
  private lastManagedBloomEnabled = true;
  private overviewTarget: OverviewCameraTarget | null = null;
  private overviewYaw = -0.56;
  private overviewPitch = 0.28;
  private overviewDist = 96;
  private snapCameraNextFrame = true;
  private introElapsed = 0;
  private evacuationActive = false;
  private manualDestruction = new ManualDestructionController();
  private disasterStage: DamTelemetry['disasterStage'] = 'normal';
  private disasterTimer = 0;
  private breakElapsed = 0;
  private seismicShake = 0;
  private floodSurgeY = 0;
  private reconstructionProgress = 0;
  private reconstructionPhaseLabel = 'IDLE';
  private survivedDisaster = false;
  private playerImpactedByBreak = false;
  private peripheralWaveHitApplied = false;
  private breakEventSeq = 0;
  private impactStatusText: string | null = null;
  private boardedBoatId: number | null = null;
  private evacBoatStates: EvacBoatRuntime[] = [-60, -48, -36, -24].map((berthX, idx) => ({
    id: idx + 1,
    state: 'hidden',
    pos: new THREE.Vector3(berthX, 0.15, 48),
    berthX,
    arriveDelay: 0,
    timer: 6.0,
    lastDrawnSec: -1,
    yaw: Math.PI,
    passengers: 0,
  }));

  private turbines: TurbineState[] = Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    health: 100,
    active: true,
    underAttack: false,
    powerOutput: 38,
    rpm: 310,
    flowM3s: 9.8,
    status: 'RUNNING',
    rpmRatio: 1,
    flowRatio: 1,
    effectIntensity: 1,
    jammed: false,
  }));

  private turrets: TurretState[] = [];
  private tracerPool: TracerBolt[] = [];

  private activeAlert: string | null = null;
  private alertTimer = 0;
  private roleMissionText: string | null = ROLE_CONFIG.engineer.missionBanner;
  private missionTimer = 6.0;

  // Graphics & Adaptive Resolution
  private graphics: GraphicsSettings;
  private renderScale = 1.0;
  private lastAppliedDpr = 0;
  private lastAdaptiveStepElapsed = 0;
  private qualityTier: PerformanceQualityTier = 'high';
  private lastTierStepElapsed = 0;
  private lastPlanarReflFrame = -999;
  private lastPlanarReflMs = 0;
  private lastPlanarCamPos = new THREE.Vector3(1e6, 1e6, 1e6);
  private lastPlanarCamQuat = new THREE.Quaternion();
  private lastMainDrawCalls = 0;
  private lastMainTriangles = 0;
  private gamepadMoveScratch = { x: 0, y: 0 };
  private prevGamepadJump = false;
  private prevGamepadInteract = false;
  private prevGamepadReload = false;
  private prevGamepadCam = false;
  private prevGamepadTrigger = false;
  private facilitiesCacheDirty = true;
  private relocatablesCacheDirty = true;
  private cachedFacilitiesOverview: DamTelemetry['facilitiesOverview'] = [];
  private cachedRelocatableBuildings: DamTelemetry['relocatableBuildings'] = [];
  private visibilityScratch: BiomeVisibilityState = {
    hadalCavernVisible: true,
    primordialExpanseVisible: true,
    deepLakeSurfaceVisible: true,
    oceanEcosystemVisible: true,
    benthicEcosystemVisible: true,
    vortarixIslandVisible: true,
    secondaryFacilityLightsVisible: true,
    chernobogRigVisible: true,
    voraxisRigVisible: true,
    activeZones: 9,
    culledZones: 0,
  };
  private activeZoneNamesScratch: string[] = [];
  private culledZoneNamesScratch: string[] = [];
  private frameTimeEma = 16.6;
  private fps = 60;
  private frameTimesRing = new Float32Array(60);
  private frameTimesIdx = 0;
  private frameTimesFilled = 0;
  private onePctLowFps = 60;
  private lastCpuFrameMs = 0;
  private lastTickAcceptedAtMs = 0;
  private consecutiveTickErrors = 0;
  private gpuGuardActive = false;
  private lastUiEmit = 0;
  private lastMonitorUpdate = -1;
  private lastEnvBakeElapsed = -99;
  private lastEnvBakeCrimson = -1;
  private lastEnvBakeSunY = -99;
  private lastEnvBakeCloud = -1;
  private latestTelemetry: DamTelemetry | null = null;
  private facilityLightById = new Map<string, DamWorld['facilitiesBundle']['lights'][number]>();
  private facilityGarageById = new Map<string, DamWorld['facilitiesBundle']['garageDoors'][number]>();
  private specialDoorById = new Map<string, DamWorld['specialDoors'][number]>();
  private _weatherDisastersScratch: Array<{ type: DisasterType; stage: string; severity: number }> = [];
  private _ecoDisasterTypesScratch: DisasterType[] = [];
  private contextLost = false;
  private postProcessFailed = false;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private frameCount = 0;

  constructor(
    container: HTMLElement,
    initialSettings: GraphicsSettings,
    onTelemetry: (t: DamTelemetry) => void
  ) {
    this.container = container;
    this.graphics = { ...initialSettings };
    this.onTelemetry = onTelemetry;
    this.isMobileDevice = detectConstrainedMobileDevice();

    // Software-WebGL Detection per Three.js Skill Directive
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobileDevice && this.graphics.preset !== 'mobile_60fps',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.graphics.shadowsEnabled;
    this.renderer.shadowMap.type =
      this.graphics.preset === 'pc_ultra_rt' && !this.isMobileDevice
        ? THREE.PCFSoftShadowMap
        : THREE.PCFShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.applyPixelRatio();
    this.performanceCoordinator.attachWebGLContext(this.renderer.getContext());

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x1f2d3d, 0.0022);
    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.2,
      4800
    );
    this.pipCamera = new THREE.PerspectiveCamera(56, 16 / 9, 0.5, 4800);

    // Outdoor Atmospheric PMREM IBL Environment (Alpine Sky + Horizon Ridges + Water Bounce)
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envScene = new THREE.Scene();
    const envSky = createSkyDomeMaterial();
    this.envSkyUniforms = envSky.uniforms;
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 20, 12), envSky.material));
    const envRidge = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 46, 14, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x1a2632, side: THREE.BackSide })
    );
    envRidge.position.y = 2;
    this.envScene.add(envRidge);
    const envFloor = new THREE.Mesh(
      new THREE.CircleGeometry(46, 24),
      new THREE.MeshBasicMaterial({ color: 0x0a2540 })
    );
    envFloor.rotation.x = -Math.PI / 2;
    envFloor.position.y = -2;
    this.envScene.add(envFloor);

    // Dynamic HDR CubeCamera for real-time sky/helicopter/lightning environment reflections
    const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
    const canHalfFloatFboInit =
      this.renderer.capabilities.isWebGL2 &&
      (this.renderer.extensions.has('EXT_color_buffer_float') ||
        this.renderer.extensions.has('EXT_color_buffer_half_float'));
    if (!this.isSoftwareGl && (!this.isMobileDevice || maxTex >= 4096)) {
      const cubeRes = this.isMobileDevice ? 128 : 256;
      this.cubeRT = new THREE.WebGLCubeRenderTarget(cubeRes, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        type: canHalfFloatFboInit ? THREE.HalfFloatType : THREE.UnsignedByteType,
      });
      this.cubeCam = new THREE.CubeCamera(1, 450, this.cubeRT);
      this.cubeCam.position.set(-15, 6, 12);
      this.scene.add(this.cubeCam);
    }

    // Lighting Rig (Key Sun/Moon + Water-Bounce Rim Light + Cool Sky Fill)
    this.hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x263238, 0.92);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.55);
    this.rimLight.position.set(-45, 34, 115);
    this.scene.add(this.rimLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 1.95);
    this.sunLight.position.set(55, 88, 62);
    this.sunLight.castShadow = !this.isSoftwareGl && this.graphics.shadowsEnabled;
    const initShadowRes =
      !this.isMobileDevice && this.graphics.preset === 'pc_ultra_rt' && this.graphics.realisticMode && maxTex >= 4096
        ? 4096
        : !this.isMobileDevice && (this.graphics.preset === 'pc_ultra_rt' || this.graphics.realisticMode)
        ? Math.min(2048, maxTex)
        : Math.min(1024, maxTex);
    this.sunLight.shadow.mapSize.set(initShadowRes, initShadowRes);
    const d = 96;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 265;
    this.sunLight.shadow.bias = initShadowRes >= 4096 ? -0.00022 : -0.00035;
    this.sunLight.shadow.normalBias = initShadowRes >= 4096 ? 0.015 : 0.022;
    this.sunLight.shadow.radius = initShadowRes >= 4096 ? 2.1 : 2.4;
    this.sunLight.target.position.copy(this.sunFocus);
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Dedicated directional Blood Moon light (true 3D crimson moonlight + dynamic falloff, NOT a red screen filter)
    this.moonLight = new THREE.DirectionalLight(0xd9382e, 0.0);
    this.moonLight.position.set(45, 58, -72);
    this.moonLight.castShadow = false;
    this.moonLight.target.position.copy(this.sunFocus);
    this.scene.add(this.moonLight);
    this.scene.add(this.moonLight.target);

    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xf8fafc, 0, 22, 1.5);
      this.scene.add(pl);
      this.interiorPointLights.push(pl);
    }

    // Procedural Textures, Shaders, and Full Dam Complex
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const highDetailTex =
      !this.isSoftwareGl &&
      !this.isMobileDevice &&
      this.graphics.preset !== 'mobile_60fps' &&
      maxTex >= 2048;
    this.texLib = new TextureLibrary(maxAniso, highDetailTex);
    this.monitors = new MonitorScreenRenderer(Math.min(highDetailTex ? 8 : 4, maxAniso));

    const sky = createSkyDomeMaterial();
    this.skyUniforms = sky.uniforms;
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(2200, 28, 18), sky.material);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    const water = createReservoirWaterMaterial();
    this.waterUniforms = water.uniforms;
    const puddle = createRealisticPuddleMaterial();
    this.puddleUniforms = puddle.uniforms;
    if (this.cubeRT) {
      this.waterUniforms.uHasEnvMap.value = 1.0;
      this.waterUniforms.uEnvMap.value = this.cubeRT.texture;
      this.puddleUniforms.uHasEnvMap.value = 1.0;
      this.puddleUniforms.uEnvMap.value = this.cubeRT.texture;
    } else {
      this.waterUniforms.uHasEnvMap.value = 0.0;
      this.puddleUniforms.uHasEnvMap.value = 0.0;
    }

    this.world = buildDamWorld(this.scene, this.texLib, this.monitors, water.material, puddle.material);
    for (let i = 0; i < this.world.facilitiesBundle.lights.length; i++) {
      const lz = this.world.facilitiesBundle.lights[i];
      this.facilityLightById.set(lz.id, lz);
    }
    for (let i = 0; i < this.world.facilitiesBundle.garageDoors.length; i++) {
      const gd = this.world.facilitiesBundle.garageDoors[i];
      this.facilityGarageById.set(gd.id, gd);
    }
    for (let i = 0; i < this.world.specialDoors.length; i++) {
      const sd = this.world.specialDoors[i];
      this.specialDoorById.set(sd.id, sd);
    }
    this.underwaterEco = new UnderwaterEcosystem(this.scene, this.world.getTerrainHeight, this.texLib);
    this.primaryEco = new PrimaryReservoirEcosystem(this.scene, this.world.getTerrainHeight);
    this.primaryHazardDirector = new PrimaryHazardDirector(this.scene);
    this.secondaryEco = new SecondaryReservoirEcosystem(this.scene, this.world.getTerrainHeight);
    this.oceanEco = new OceanEcosystem(this.scene, this.cubeRT?.texture ?? null, this.texLib);
    this.benthicEco = new BenthicFloraFaunaManager(this.scene, this.world.getTerrainHeight, this.texLib);
    this.fortyCreatures = new FortyCreatureEcosystemCoordinator(this.scene, this.world.getTerrainHeight);
    const savedAquatic = loadAquaticEcosystemState();
    if (savedAquatic) {
      this.fortyCreatures.restore(savedAquatic);
      this.lastAquaticSaveIso = savedAquatic.savedAtIso;
    }
    this.tiamatPrime = new TiamatPrimeManager(this.scene, this.world.getTerrainHeight);
    this.aetherChernobog = new AetherChernobogManager(this.scene);
    this.voraxis = new VoraxisManager(this.scene);
    this.primordialEcosystem = new PrimordialEcosystemSim();
    this.aerialDuelVfx = new AerialTitanDuelVfx(this.scene);
    this.world.puddleGroup.visible = this.graphics.realisticMode;
    this.world.expansion.primaryPuddleGroup.visible = this.graphics.realisticMode;
    this.turrets = this.world.turrets.map((t, i) => ({
      id: t.id,
      label: `Defense Turret ${i + 1}`,
      health: 100,
      active: true,
      x: t.position.x,
      y: t.position.y,
      z: t.position.z,
    }));

    // Player Rig + Helmet Flashlight + First-Person Animated Viewmodel
    this.playerRig = createCharacterRig(this.role);
    this.scene.add(this.playerRig.root);
    this.scene.add(this.camera);
    this.initFpViewmodel();
    this.flashlight = new THREE.SpotLight(0xfef9c3, 0, 56, Math.PI / 6, 0.42, 1.35);
    this.flashlight.position.set(0, 1.9, 0.2);
    this.flashlight.target.position.set(0, 1.4, 8);
    this.flashlight.castShadow = false;
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.camera.near = 0.5;
    this.flashlight.shadow.camera.far = 56;
    this.flashlight.shadow.bias = -0.0006;
    this.playerRig.root.add(this.flashlight);
    this.playerRig.root.add(this.flashlight.target);

    // Rain, Sunlit Atmospheric Canyon Dust, Underwater Marine Snow & 3D Volumetric Shafts
    this.rainPoints = this.createRainSystem();
    this.scene.add(this.rainPoints);
    this.initVolumetricAtmosphere();

    // Pre-allocate Zero-GC Water Splash, Brass Casing & Spark/Cavitation Pools
    this.initSplashSystem();
    this.initWeaponParticlePools();

    // Pre-allocate Zero-GC Player Shatter-Into-Pieces Pool (8 chunks)
    this.initShatterPool();

    // Pre-allocate zero-GC Composite Tracer + Rocket Pool
    this.boltCoreGeo.rotateX(Math.PI / 2);
    this.boltTrailGeo.rotateX(Math.PI / 2);
    this.rocketBodyGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < MAX_TRACERS; i++) {
      const mesh = new THREE.Group();
      const coreMesh = new THREE.Mesh(this.boltCoreGeo, this.playerBoltMat);
      const trailMesh = new THREE.Mesh(this.boltTrailGeo, this.playerTrailMat);
      trailMesh.position.z = -1.15;
      const finsGroup = new THREE.Group();
      const finH = new THREE.Mesh(this.rocketFinGeo, this.rocketFinMat);
      finH.position.z = -0.25;
      const finV = new THREE.Mesh(this.rocketFinGeo, this.rocketFinMat);
      finV.rotation.z = Math.PI / 2;
      finV.position.z = -0.25;
      finsGroup.add(finH, finV);
      finsGroup.visible = false;
      mesh.add(coreMesh, trailMesh, finsGroup);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracerPool.push({
        mesh,
        coreMesh,
        trailMesh,
        finsGroup,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1.8,
        active: false,
        fromPlayer: false,
        fromRaider: false,
        damage: 0,
        isRocket: false,
      });
    }

    // Setup Post-Processing only when explicitly enabled
    this.rebuildPostProcessing();
    this.applyRealisticPbrMode(this.graphics.realisticMode);
    this.applyTimeOfDay(this.graphics.timeOfDay);

    // Pre-compile shaders & bake CubeCamera reflections once on real GPU (crash-safe)
    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Non-fatal driver precompile fallback
      }
    }

    // Initialize AI Squads (Raiders, Security Guards, Engineers)
    this.botManager = new BotManager(this.scene);

    // Pre-allocated Grapple Hook Tether & Helicopter Rescue Winch Lines (Zero-GC)
    const gLineGeo = new THREE.BufferGeometry();
    gLineGeo.setAttribute('position', new THREE.BufferAttribute(this.grappleLinePositions, 3));
    this.grappleLine = new THREE.Line(gLineGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    this.grappleLine.frustumCulled = false;
    this.grappleLine.visible = false;
    this.scene.add(this.grappleLine);

    this.grappleHookMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    this.grappleHookMesh.visible = false;
    this.scene.add(this.grappleHookMesh);

    const wLineGeo = new THREE.BufferGeometry();
    wLineGeo.setAttribute('position', new THREE.BufferAttribute(this.heliWinchPositions, 3));
    this.heliWinchLine = new THREE.Line(wLineGeo, new THREE.LineBasicMaterial({ color: 0xfacc15 }));
    this.heliWinchLine.frustumCulled = false;
    this.heliWinchLine.visible = false;
    this.scene.add(this.heliWinchLine);

    // Initialize Real-Time Multiplayer WebSocket Client
    this.initMultiplayerClient();

    this.bindEvents();
    this.spawnPlayerForRole(this.role);
    this.tick();
  }

  private persistCareer(): void {
    this.careerProfile.points = this.points;
    this.careerProfile.unlockedRoles = [...this.unlockedRoles];
    this.careerProfile.ownedPasses = [...this.ownedPasses];
    saveCareerProfile(this.careerProfile);
  }

  private initMultiplayerClient(): void {
    this.tabletManager.setFeedbackHooks({
      onAudio: (kind) => {
        if (kind === 'emergency') this.sound.playSirenWail();
        else if (kind === 'alert') this.sound.playSonarPing();
        else if (kind === 'confirm') this.sound.playPointChime();
        else this.sound.playRadioBleep();
      },
    });
    this.mpClient = new MultiplayerClient({
      onStatusChange: (connected, roomId, playerId, peerCount, meta) => {
        const wasConnected = this.mpConnected;
        this.mpConnected = connected;
        this.mpReconnecting = Boolean(meta?.reconnecting);
        this.mpRoomId = roomId;
        this.mpPlayerId = playerId;
        this.mpPeerCount = peerCount;
        if (typeof meta?.pingMs === 'number') this.mpPingMs = meta.pingMs;
        if (meta?.serverInfo !== undefined) this.mpServerInfo = meta.serverInfo;
        if (connected && !wasConnected) {
          const queued = this.tabletManager.drainOfflineQueueForReconnect();
          if (queued.length > 0) {
            this.mpClient.sendTabletCommandBatch(
              queued.map((c) => ({
                commandId: c.commandId,
                action: c.action,
                targetIdx: c.targetIdx,
                extraValue: c.extraValue,
                roleSessionId: c.sessionId,
              }))
            );
          }
          this.mpClient.requestTabletSync();
        }
        this.emitTelemetry();
      },
      onRoomSync: (players, shared, _serverTime, serverInfo) => {
        // Clear stale rigs not in room
        const ids = new Set(players.map((p) => p.id));
        for (const [rid, entry] of this.remoteRigs.entries()) {
          if (!ids.has(rid)) {
            this.scene.remove(entry.rig.root);
            this.remoteRigs.delete(rid);
          }
        }
        for (const p of players) {
          this.upsertRemotePlayer(p);
        }
        if (serverInfo) {
          this.mpServerInfo = serverInfo;
        }
        if (shared) {
          this.isRemoteUpdate = true;
          shared.primaryTurbinesActive?.forEach((act, idx) => {
            const pt = this.hydro.primaryDam.turbines[idx];
            if (pt) pt.active = act;
          });
          shared.turbinesActive?.forEach((act, idx) => {
            if (this.turbines[idx]) this.turbines[idx].active = act;
          });
          if (shared.bloodMoon) {
            this.bloodMoonDirector.applyServerSync(shared.bloodMoon);
          }
          if (shared.ecosystem) {
            this.ecosystemDirector.applyServerSync(shared.ecosystem);
          }
          if (shared.titanEncounter) {
            this.titanEncounterDirector.applyServerSync(shared.titanEncounter);
          }
          this.isRemoteUpdate = false;
        }
        this.emitTelemetry();
      },
      onBloodMoonSync: (sync) => {
        this.bloodMoonDirector.applyServerSync(sync);
      },
      onEcosystemSync: (sync) => {
        this.ecosystemDirector.applyServerSync(sync);
      },
      onTitanEncounterSync: (sync) => {
        this.titanEncounterDirector.applyServerSync(sync);
      },
      onRoomStateUpdate: (serverInfo) => {
        this.mpServerInfo = serverInfo;
        this.emitTelemetry();
      },
      onMatchCountdown: (serverInfo) => {
        this.mpServerInfo = serverInfo;
        this.emitTelemetry();
      },
      onMatchStarted: (serverInfo) => {
        this.mpServerInfo = serverInfo;
        this.setMultiplayerMatchMode(true);
        this.applyServerMapAndMode(serverInfo.mapId, serverInfo.gameMode, false);
        this.onMpMatchStartedCb?.(serverInfo);
        this.emitTelemetry();
      },
      onJoinRejected: (code, message) => {
        this.mpConnected = false;
        this.mpReconnecting = false;
        this.mpRoomId = '';
        this.mpServerInfo = null;
        this.onMpJoinRejectedCb?.(code, message);
        this.emitTelemetry();
      },
      onMatchError: (message) => {
        this.onMpMatchErrorCb?.(message);
      },
      onPlayerJoined: (player) => {
        this.upsertRemotePlayer(player);
        this.showAlert(`${player.name} (${player.role.toUpperCase()}) joined server ${this.mpRoomId}`);
      },
      onPlayerMoved: (player) => {
        this.upsertRemotePlayer(player);
      },
      onPlayerLeft: (playerId) => {
        const entry = this.remoteRigs.get(playerId);
        if (entry) {
          this.scene.remove(entry.rig.root);
          this.remoteRigs.delete(playerId);
        }
      },
      onDamAction: (_actorId, action, targetIdx, extraValue) => {
        this.isRemoteUpdate = true;
        const safeExtra =
          typeof extraValue === 'number' || typeof extraValue === 'string' ? extraValue : undefined;
        this.useTabletAction(action, targetIdx, safeExtra);
        this.isRemoteUpdate = false;
      },
      onScadaUpdate: (scadaHack, serverTime, meta) => {
        this.scadaHackActive = scadaHack.active;
        this.scadaHackLocation = scadaHack.location;
        this.scadaHackRemaining = scadaHack.active ? Math.max(0, (scadaHack.endsAt - serverTime) / 1000) : 0;
        if (scadaHack.gatesJammedUntil > serverTime) {
          this.scadaGatesJammedRemaining = (scadaHack.gatesJammedUntil - serverTime) / 1000;
        }
        if (meta?.thwartedBy) {
          this.showAlert(`SCADA BREACH THWARTED by ${meta.thwartedBy}!`);
          this.sound.playPointChime();
        } else if (meta?.breached) {
          this.applyScadaBreachLockout();
        }
      },
      onCombatHit: (_attackerId, damage) => {
        if (this.respawnManager.isPlayerDowned('local_player')) return;
        this.applyLocalIncomingDamage(damage, 'Eliminated in multiplayer combat!');
      },
      onRoleSession: (rs, meta) => {
        this.tabletManager.transitionRoleSession(rs.role, {
          serverSessionId: rs.roleSessionId,
          source: 'server',
          chernobogDiscovered: this.aetherChernobog?.state.discovered,
        });
        if (meta?.auditLog) {
          this.tabletManager.mergeServerAuditLog(meta.auditLog);
        }
        this.tabletManager.checkVersionCompatibility(rs.tabletVersion);
        this.tabletManager.markSynced();
      },
      onTabletCommandResult: (res) => {
        if (res.commandId) {
          this.tabletManager.markCommandResult(res.commandId, res.ok, res.reason);
        }
        if (!res.ok && res.reason) {
          this.showAlert(res.reason);
        }
      },
      onTabletBatchResult: (results) => {
        for (const r of results) {
          if (r.commandId) this.tabletManager.markCommandResult(r.commandId, r.ok, r.reason);
        }
      },
      onTabletSync: (payload) => {
        if (payload.roleSession) {
          this.tabletManager.transitionRoleSession(payload.roleSession.role, {
            serverSessionId: payload.roleSession.roleSessionId,
            source: 'server',
            chernobogDiscovered: this.aetherChernobog?.state.discovered,
          });
        }
        if (payload.auditLog) {
          this.tabletManager.mergeServerAuditLog(payload.auditLog);
        }
        this.tabletManager.checkVersionCompatibility(payload.tabletVersion);
        this.tabletManager.markSynced();
      },
    });
    this.mpPlayerId = this.mpClient.getPlayerId();
  }

  public getMultiplayerClient(): MultiplayerClient {
    return this.mpClient;
  }

  public getTabletManager(): TabletManager {
    return this.tabletManager;
  }

  public setMultiplayerCallbacks(cbs: {
    onMatchStarted?: (server: PublicServerInfo) => void;
    onJoinRejected?: (code: string, message: string) => void;
    onMatchError?: (message: string) => void;
  }): void {
    this.onMpMatchStartedCb = cbs.onMatchStarted;
    this.onMpJoinRejectedCb = cbs.onJoinRejected;
    this.onMpMatchErrorCb = cbs.onMatchError;
  }

  public setPlayerCallsign(name: string): void {
    this.mpClient.setPlayerName(name);
    if (this.mpConnected) {
      this.mpClient.updateWaitingRole(this.role, this.selectedSpawnDam, name);
    }
    this.emitTelemetry();
  }

  public setMultiplayerMatchMode(enabled: boolean): void {
    this.mpMatchMode = enabled;
    // Strict human-only 14-player matches: never spawn or run AI bots as substitute players
    this.botManager.setEnabled(!enabled);
    if (!enabled) {
      for (const [, entry] of this.remoteRigs.entries()) {
        this.scene.remove(entry.rig.root);
      }
      this.remoteRigs.clear();
    }
    this.emitTelemetry();
  }

  public isMultiplayerMatchMode(): boolean {
    return this.mpMatchMode;
  }

  public applyServerMapAndMode(
    mapId: ServerMapId,
    gameMode: GameModeId,
    inWaitingRoom = false
  ): void {
    this.setGameMode(gameMode, {
      preserveRole: true,
      skipAutoVehicle: inWaitingRoom,
    });
    const mapDef = SERVER_MAPS.find((m) => m.id === mapId);
    if (mapDef?.spawnOverride && !this.inVehicle) {
      this.playerPos.set(mapDef.spawnOverride.x, mapDef.spawnOverride.y, mapDef.spawnOverride.z);
      this.playerVel.set(0, 0, 0);
      this.cameraYaw = mapDef.spawnOverride.yaw;
      this.snapCameraNextFrame = true;
    } else if (!this.inVehicle) {
      this.spawnPlayerForRole(this.role, this.selectedSpawnDam);
    }
  }

  public joinVerifiedServer(server: PublicServerInfo, accessTicket?: string): void {
    this.mpRoomId = server.id;
    this.mpServerInfo = server;
    this.setMultiplayerMatchMode(true);
    this.applyServerMapAndMode(server.mapId, server.gameMode, server.status !== 'in_progress');
    this.mpClient.connect(
      server.id,
      {
        role: this.role,
        spawnDam: this.selectedSpawnDam,
        x: this.playerPos.x,
        y: this.playerPos.y,
        z: this.playerPos.z,
        yaw: this.playerYaw,
        tool: this.equippedTool,
        health: this.health,
        maxHealth: this.maxHealth,
        isAlive: !this.respawnManager.isPlayerDowned('local_player'),
        isSwimming: this.isSwimming,
      },
      accessTicket
    );
    this.emitTelemetry();
  }

  public leaveMultiplayerServer(): void {
    this.mpClient.leaveServer();
    this.mpConnected = false;
    this.mpReconnecting = false;
    this.mpRoomId = '';
    this.mpPeerCount = 0;
    this.mpServerInfo = null;
    this.setMultiplayerMatchMode(false);
    this.emitTelemetry();
  }

  private upsertRemotePlayer(p: RemotePlayerPacket): void {
    const existing = this.remoteRigs.get(p.id);
    if (existing) {
      if (existing.packet.role !== p.role) {
        this.scene.remove(existing.rig.root);
        existing.rig = createCharacterRig((ROLE_CONFIG[p.role as TeamRole] ? p.role : 'engineer') as TeamRole);
        existing.rig.root.position.copy(existing.curPos);
        this.scene.add(existing.rig.root);
      }
      existing.packet = p;
      existing.targetPos.set(p.x, p.y, p.z);
      existing.targetYaw = p.yaw;
      existing.rig.root.visible = p.isAlive;
    } else {
      const rig = createCharacterRig((ROLE_CONFIG[p.role as TeamRole] ? p.role : 'engineer') as TeamRole);
      rig.root.position.set(p.x, p.y, p.z);
      rig.root.visible = p.isAlive;
      this.scene.add(rig.root);
      this.remoteRigs.set(p.id, {
        rig,
        curPos: new THREE.Vector3(p.x, p.y, p.z),
        targetPos: new THREE.Vector3(p.x, p.y, p.z),
        targetYaw: p.yaw,
        packet: p,
      });
    }
  }

  public async joinMultiplayerRoom(roomId: string): Promise<void> {
    const clean = roomId.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20) || 'SRV-001';
    try {
      const verify = await this.mpClient.verifyJoinServer(clean);
      if (!verify.ok || !verify.server) {
        this.showAlert(verify.message || `Unable to join server ${clean}`);
        return;
      }
      this.joinVerifiedServer(verify.server, verify.accessTicket);
      this.showAlert(`Connected to Multiplayer Server ${clean} (${verify.server.playerCount + 1}/${MAX_SERVER_PLAYERS})`);
    } catch {
      this.showAlert(`Failed to reach server ${clean}`);
    }
  }

  public toggleVoraxisTracker(): boolean {
    this.voraxisTrackerEnabled = !this.voraxisTrackerEnabled;
    this.sound.playSonarPing();
    this.showAlert(
      this.voraxisTrackerEnabled
        ? 'VORAXIS TRACKER ONLINE: Bearing, Distance & Primordial Rift route locked on HUD.'
        : 'Voraxis Live HUD Tracker minimized.'
    );
    this.emitTelemetry();
    return this.voraxisTrackerEnabled;
  }

  public triggerHelicopterAction(
    kind: 'winch' | 'fire_drop' | 'guns' | 'rpg' | 'toggle_weapon' | 'toggle_canopy'
  ): void {
    if (!this.inVehicle || !this.isHelicopterVehicle(this.activeVehicle)) return;
    const heliId = this.activeVehicle;
    const damTitle = heliId === 'cobra_primary' ? 'PRIMARY DAM COBRA' : 'SECONDARY DAM COBRA';

    if (kind === 'winch') {
      this.heliWinchActive = !this.heliWinchActive;
      this.sound.playValveGear();
      this.showAlert(
        this.heliWinchActive
          ? `${damTitle} RESCUE WINCH DEPLOYED — Hover below 24m over survivors/bots!`
          : `${damTitle} Rescue Winch retracted.`
      );
    } else if (kind === 'toggle_weapon') {
      this.cobraWeaponMode = this.cobraWeaponMode === 'guns' ? 'rpg' : 'guns';
      this.sound.playRadioBleep();
      this.showAlert(
        `${damTitle} WEAPONS: ${this.cobraWeaponMode === 'guns' ? '20mm M197 CHIN GATLING' : '7-TUBE HYDRA-70 RPG PODS'}`
      );
    } else if (kind === 'toggle_canopy') {
      this.cobraCanopyOpen[heliId] = !this.cobraCanopyOpen[heliId];
      this.sound.playValveGear();
      this.showAlert(
        `${damTitle} COCKPIT CANOPY ${this.cobraCanopyOpen[heliId] ? 'OPENED' : 'SEALED'}`
      );
    } else if (kind === 'guns') {
      this.fireCobraGuns(heliId);
      return;
    } else if (kind === 'rpg') {
      this.fireCobraRpg(heliId);
      return;
    } else if (kind === 'fire_drop') {
      if (this.heliFireDropCooldown > 0) {
        this.showAlert(`Cryo-Foam Tank recharging (${Math.ceil(this.heliFireDropCooldown)}s)`);
        return;
      }
      this.heliFireDropCooldown = 5.0;
      const hPos = this.vehicleStates[heliId].pos;
      this.emitSplash(hPos.x, Math.max(8, hPos.y - 4), hPos.z, 36, 12, -10, 2.5, 0);
      this.sound.playExtinguisherSpray();
      let putOut = 0;
      this.world.expansion.fireClusters.forEach((fire, idx) => {
        if (fire.active && Math.hypot(hPos.x - fire.pos.x, hPos.z - fire.pos.z) < 26) {
          fire.active = false;
          fire.intensity = 0;
          fire.group.visible = false;
          const tx = this.hydro.grid.transformers[idx];
          if (tx) tx.onFire = false;
          putOut++;
        }
      });
      if (putOut > 0) {
        this.points += 40 * putOut;
        this.careerProfile.stats.repairsCompleted += putOut;
        this.persistCareer();
        this.sound.playPointChime();
        this.showAlert(`AERIAL CRYO-FOAM DROP: Extinguished ${putOut} fire(s)! (+${40 * putOut} pts)`);
      } else {
        this.showAlert('Cryo-Foam dropped! Hover closer to Switchyard / Crash fires.');
      }
    }
    this.emitTelemetry();
  }

  private fireCobraGuns(heliId: 'helicopter' | 'cobra_primary'): void {
    if (this.cobraGunCooldown > 0) return;
    if (this.cobraGunAmmo[heliId] <= 0) {
      this.cobraGunAmmo[heliId] = 400;
      this.sound.playReloadSound(true);
      this.showAlert('20mm M197 Chin Cannon ammo belt reloaded (400 rds).');
      return;
    }
    this.cobraGunAmmo[heliId]--;
    this.cobraGunCooldown = 0.075;
    this.cobraMuzzleFlashTimer[heliId] = 0.055;
    this.sound.playGunshot(false);

    const rig = this.world.facilities.cobraRigs[heliId];
    this.camera.getWorldDirection(_v4);
    if (rig) {
      rig.muzzleFlash.getWorldPosition(_v5);
    } else {
      const hPos = this.vehicleStates[heliId].pos;
      _v5.set(hPos.x, hPos.y + 0.7, hPos.z).addScaledVector(_v4, 4.2);
    }
    this.spawnShellCasing(_v5, _v4);
    this.spawnSparkBurst(_v5.x, _v5.y, _v5.z, 4, false);
    this.acquireTracer(
      _v5,
      _v4,
      118,
      1.9,
      true,
      this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider',
      38,
      false
    );
  }

  private fireCobraRpg(heliId: 'helicopter' | 'cobra_primary'): void {
    if (this.cobraRpgCooldown > 0) return;
    if (this.cobraRpgAmmo[heliId] <= 0) {
      this.cobraRpgAmmo[heliId] = 14;
      this.sound.playReloadSound(true);
      this.showAlert('Hydra-70 Dual 7-Tube RPG Pods rearmed (14 rockets).');
      return;
    }
    this.cobraRpgAmmo[heliId]--;
    this.cobraRpgCooldown = 0.52;
    this.sound.playGunshot(true);

    const rig = this.world.facilities.cobraRigs[heliId];
    this.camera.getWorldDirection(_v4);
    const useLeft = !this.cobraRpgAlternate[heliId];
    this.cobraRpgAlternate[heliId] = useLeft;
    if (rig) {
      (useLeft ? rig.leftRocketPod : rig.rightRocketPod).getWorldPosition(_v5);
      _v5.addScaledVector(_v4, 1.4);
    } else {
      const hPos = this.vehicleStates[heliId].pos;
      _v5.set(hPos.x + (useLeft ? -1.6 : 1.6), hPos.y + 1.0, hPos.z).addScaledVector(_v4, 2.2);
    }
    this.spawnSparkBurst(_v5.x, _v5.y, _v5.z, 12, true);
    this.acquireTracer(
      _v5,
      _v4,
      68,
      3.2,
      true,
      this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider',
      220,
      true
    );
    this.emitTelemetry();
  }

  private initWeaponParticlePools(): void {
    const casingGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.085, 6);
    casingGeo.rotateZ(Math.PI / 2);
    const casingMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.88,
      roughness: 0.22,
    });
    this.casingInst = new THREE.InstancedMesh(casingGeo, casingMat, MAX_CASINGS);
    this.casingInst.frustumCulled = false;
    this.casingDummy.scale.set(0, 0, 0);
    this.casingDummy.updateMatrix();
    for (let i = 0; i < MAX_CASINGS; i++) {
      this.casingInst.setMatrixAt(i, this.casingDummy.matrix);
      this.casings.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
      });
    }
    this.casingInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.casingInst);

    const sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARKS);
    this.sparkInst.frustumCulled = false;
    this.sparkDummy.scale.set(0, 0, 0);
    this.sparkDummy.updateMatrix();
    this.sparkColorScratch.setHex(0xfde047);
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparkInst.setMatrixAt(i, this.sparkDummy.matrix);
      this.sparkInst.setColorAt(i, this.sparkColorScratch);
      this.sparks.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.35,
        gravity: 6.5,
        scale: 1.0,
      });
    }
    this.sparkInst.instanceMatrix.needsUpdate = true;
    if (this.sparkInst.instanceColor) this.sparkInst.instanceColor.needsUpdate = true;
    this.scene.add(this.sparkInst);
  }

  private initFpViewmodel(): void {
    this.fpWeaponGroup = new THREE.Group();
    this.fpWeaponGroup.position.set(0.27, -0.22, -0.54);
    this.fpWeaponGroup.visible = false;

    this.fpWeaponRecoilGroup = new THREE.Group();
    this.fpWeaponGroup.add(this.fpWeaponRecoilGroup);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.3 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.38 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      metalness: 0.5,
      roughness: 0.25,
    });

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.42), bodyMat);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.028, 0.36), railMat);
    topRail.position.set(0, 0.068, -0.02);
    const holoOptic = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.036, 0.08), accentMat);
    holoOptic.position.set(0, 0.096, 0.02);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.12, 0.06), railMat);
    grip.position.set(0, -0.095, 0.12);
    grip.rotation.x = 0.22;

    this.fpMagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.072), railMat);
    this.fpMagMesh.position.set(0, -0.11, -0.03);
    this.fpMagMesh.rotation.x = -0.14;

    this.fpBarrelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.36, 8), railMat);
    this.fpBarrelMesh.rotation.x = Math.PI / 2;
    this.fpBarrelMesh.position.set(0, 0.015, -0.35);

    this.fpMinigunRotor = new THREE.Group();
    this.fpMinigunRotor.position.set(0, 0.01, -0.34);
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.38, 6), bodyMat);
      rod.rotation.x = Math.PI / 2;
      rod.position.set(Math.cos(ang) * 0.032, Math.sin(ang) * 0.032, 0);
      this.fpMinigunRotor.add(rod);
    }
    this.fpMinigunRotor.visible = false;

    this.fpRpgTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.048, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.45, roughness: 0.35 })
    );
    this.fpRpgTip.rotation.x = -Math.PI / 2;
    this.fpRpgTip.position.set(0, 0.015, -0.52);
    this.fpRpgTip.visible = false;

    this.fpMuzzleFlash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.fpMuzzleFlash.position.set(0, 0.016, -0.58);
    this.fpMuzzleFlash.visible = false;

    this.fpMuzzleLight = new THREE.PointLight(0xfde047, 0, 12, 1.8);
    this.fpMuzzleLight.position.set(0, 0.04, -0.62);

    this.fpWeaponRecoilGroup.add(
      receiver,
      topRail,
      holoOptic,
      grip,
      this.fpMagMesh,
      this.fpBarrelMesh,
      this.fpMinigunRotor,
      this.fpRpgTip,
      this.fpMuzzleFlash,
      this.fpMuzzleLight
    );
    this.fpWeaponGroup.traverse((o) => {
      o.frustumCulled = false;
    });
    this.camera.add(this.fpWeaponGroup);
    this.syncFpViewmodelAppearance();
  }

  private syncFpViewmodelAppearance(): void {
    if (!this.fpMinigunRotor || !this.fpBarrelMesh || !this.fpRpgTip || !this.fpMagMesh) return;
    const isMinigun = this.equippedTool === 'minigun';
    const isRpg = this.equippedTool === 'rpg';
    const isPistol = this.equippedTool === 'pistol';
    this.fpMinigunRotor.visible = isMinigun;
    this.fpBarrelMesh.visible = !isMinigun;
    this.fpRpgTip.visible = isRpg && this.ammo > 0;
    this.fpMagMesh.visible = !isRpg;
    this.fpBarrelMesh.scale.set(isRpg ? 2.1 : 1, isPistol ? 0.48 : isRpg ? 1.25 : 1, isRpg ? 2.1 : 1);
    this.fpMuzzleFlash.position.z = isRpg ? -0.64 : isPistol ? -0.36 : -0.56;
  }

  private spawnShellCasing(origin: THREE.Vector3, forwardDir: THREE.Vector3): void {
    for (let i = 0; i < this.casings.length; i++) {
      const c = this.casings[i];
      if (c.active) continue;
      c.active = true;
      c.life = 1.45;
      _casingRightScratch.crossVectors(forwardDir, _v6.set(0, 1, 0)).normalize();
      c.pos.copy(origin).addScaledVector(_casingRightScratch, 0.16);
      c.vel.set(
        _casingRightScratch.x * (2.6 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.6,
        2.3 + Math.random() * 1.3,
        _casingRightScratch.z * (2.6 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.6
      );
      c.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      c.rotVel.set(16 + Math.random() * 14, 18 + Math.random() * 12, 22 + Math.random() * 12);
      return;
    }
  }

  private spawnSparkBurst(x: number, y: number, z: number, count: number, heavy: boolean): void {
    this.sparkColorScratch.setHex(heavy ? 0xfb923c : 0xfde047);
    let spawned = 0;
    let colorDirty = false;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const s = this.sparks[i];
      if (s.active) continue;
      s.active = true;
      s.maxLife = heavy ? 0.52 : 0.28;
      s.life = s.maxLife;
      s.gravity = heavy ? 9.5 : 6.5;
      s.scale = heavy ? 1.35 : 1.0;
      s.pos.set(x, y, z);
      const spd = heavy ? 11.5 : 6.2;
      s.vel.set(
        (Math.random() - 0.5) * spd * 2,
        (Math.random() - 0.25) * spd * 1.6,
        (Math.random() - 0.5) * spd * 2
      );
      this.sparkInst.setColorAt(i, this.sparkColorScratch);
      colorDirty = true;
      spawned++;
    }
    if (colorDirty && this.sparkInst.instanceColor) {
      this.sparkInst.instanceColor.needsUpdate = true;
    }
  }

  private spawnMaterialImpact(
    material: ImpactMaterial,
    x: number,
    y: number,
    z: number,
    scaleMult = 1.0
  ): void {
    const profile = IMPACT_MATERIAL_PROFILES[material];
    const targetCount = Math.min(24, Math.round(profile.count * scaleMult));
    this.sparkColorScratch.setHex(profile.colorHex);
    let spawned = 0;
    let colorDirty = false;
    for (let i = 0; i < this.sparks.length && spawned < targetCount; i++) {
      const s = this.sparks[i];
      if (s.active) continue;
      s.active = true;
      s.maxLife = profile.lifeSec * (0.8 + Math.random() * 0.45);
      s.life = s.maxLife;
      s.gravity = profile.gravity;
      s.scale = profile.scale * scaleMult * (0.75 + Math.random() * 0.5);
      s.pos.set(x, y, z);
      const spd = profile.spreadSpeed * (0.65 + Math.random() * 0.7);
      s.vel.set(
        (Math.random() - 0.5) * spd * 1.8,
        profile.upBias + Math.random() * spd * 0.9,
        (Math.random() - 0.5) * spd * 1.8
      );
      this.sparkInst.setColorAt(i, this.sparkColorScratch);
      colorDirty = true;
      spawned++;
    }
    if (colorDirty && this.sparkInst.instanceColor) {
      this.sparkInst.instanceColor.needsUpdate = true;
    }
    const distM = Math.hypot(x - this.playerPos.x, y - this.playerPos.y, z - this.playerPos.z);
    this.sound.playMaterialImpactSound(material, distM);
  }

  private applyLocalIncomingDamage(
    rawDamage: number,
    deathReason: string,
    ammoCategory?: 'ball_556' | 'pistol_9mm' | 'heavy_762' | 'rocket_he'
  ): void {
    const res = computeUnifiedCombatDamage({
      rawDamage,
      health: this.health,
      maxHealth: this.maxHealth,
      armor: this.armor,
      shieldActive: this.equippedTool === 'shield',
      ammoCategory,
    });
    this.health = res.remainingHealth;
    this.armor = res.remainingArmor;
    this.playerHitReaction = Math.min(1.0, this.playerHitReaction + (res.armorBroken ? 1.0 : 0.65));
    this.playerHitReactionDir = Math.random() > 0.5 ? 1 : -1;
    this.damageFlashSeq++;
    this.damageFlashIntensity = Math.min(1.0, (res.healthDamage + res.armorDamage * 0.45) / 28);
    this.seismicShake = Math.max(this.seismicShake, res.armorBroken ? 0.45 : 0.18);
    if (res.armorBroken) {
      this.sound.playHitMarkerSound('armor_break');
      this.showAlert('ARMOR PLATE SHATTERED — Take cover or restock!');
    }
    if (this.health <= 0) {
      this.triggerPlayerDeathIntoWater(deathReason);
    }
  }

  private registerOutgoingHitFeedback(
    kind: 'normal' | 'armor' | 'armor_break' | 'kill',
    damage: number,
    material?: string
  ): void {
    this.hitFeedbackSeq++;
    this.lastHitFeedback = { kind, seq: this.hitFeedbackSeq, damage: Math.round(damage), material };
    this.hitFeedbackClearTimer = kind === 'kill' ? 0.48 : 0.28;
    this.sound.playHitMarkerSound(kind);
  }

  public triggerWeaponInspect(): void {
    if (this.reloadTimer > 0 || !isFirearmId(this.equippedTool) || this.inVehicle || this.rovPiloting) return;
    const profile = getWeaponCombatProfile(this.equippedTool);
    this.weaponInspectDuration = profile.inspectDurationSec;
    this.weaponInspectTimer = profile.inspectDurationSec;
    this.sound.playWeaponInspectSound();
    this.emitTelemetry();
  }

  public setFeedbackIntensity(intensity: FeedbackIntensity): void {
    this.feedbackIntensity = intensity;
    this.emitTelemetry();
  }

  private initSplashSystem(): void {
    const count = 1200;
    const dropGeo = new THREE.SphereGeometry(0.16, 6, 5);
    const dropMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf7ff,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.86,
    });
    this.splashInst = new THREE.InstancedMesh(dropGeo, dropMat, count);
    this.splashInst.frustumCulled = false;
    this.splashDummy.scale.set(0, 0, 0);
    this.splashDummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      this.splashInst.setMatrixAt(i, this.splashDummy.matrix);
      this.splashDrops.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        minY: Number.NaN,
      });
    }
    this.splashInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.splashInst);
  }

  private emitSplash(
    x: number,
    y: number,
    z: number,
    count: number,
    spread = 6.0,
    upSpeed = 8.5,
    jitter = 1.4,
    biasVelZ = 0,
    minY = Number.NaN
  ): void {
    const dx = x - this.camera.position.x;
    const dy = y - this.camera.position.y;
    const dz = z - this.camera.position.z;
    if (dx * dx + dy * dy + dz * dz > 260 * 260) return;

    let spawned = 0;
    for (let i = 0; i < this.splashDrops.length && spawned < count; i++) {
      const d = this.splashDrops[i];
      if (!d.active) {
        d.active = true;
        d.pos.set(x + (Math.random() - 0.5) * jitter, y, z + (Math.random() - 0.5) * jitter);
        d.vel.set(
          (Math.random() - 0.5) * spread,
          upSpeed * (0.55 + Math.random() * 0.65),
          (Math.random() - 0.5) * spread + biasVelZ
        );
        d.life = 0.55 + Math.random() * 0.45;
        d.minY = minY;
        spawned++;
      }
    }
  }

  private initShatterPool(): void {
    const specs: Array<[number, number, number, number]> = [
      [0.78, 0.88, 0.44, 0x3b82f6], // Torso
      [0.48, 0.48, 0.48, 0xf1f5f9], // Head
      [0.54, 0.22, 0.54, 0xd97706], // Helmet/Hat
      [0.28, 0.72, 0.28, 0x9ca3af], // Left arm
      [0.28, 0.72, 0.28, 0x9ca3af], // Right arm
      [0.34, 0.78, 0.34, 0x1e293b], // Left leg
      [0.34, 0.78, 0.34, 0x1e293b], // Right leg
      [0.22, 0.22, 0.65, 0x334155], // Tool/weapon chunk
    ];
    for (const [w, h, d, col] of specs) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.shatterChunks.push({
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        angVel: new THREE.Vector3(),
      });
    }
  }

  private createRainSystem(): THREE.Points {
    const count = this.graphics.preset === 'mobile_60fps' ? 750 : 1600;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 180;
      pos[i * 3 + 1] = Math.random() * 68;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const gpuRain = createGpuRainMaterial();
    this.rainUniforms = gpuRain.uniforms;
    const points = new THREE.Points(geo, gpuRain.material);
    points.frustumCulled = false;
    return points;
  }

  private initVolumetricAtmosphere(): void {
    const isMobileBudget = this.graphics.preset === 'mobile_60fps' || this.isMobileDevice;
    const particleCount = isMobileBudget ? 360 : 760;

    // 1. Atmospheric Canyon Dust & Dam Spray Motes (above water)
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(particleCount * 3);
    const dustSeed = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 140;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 48;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 140;
      dustSeed[i] = Math.random();
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeed, 1));
    const dustMat = createAtmosphericParticleMaterial({
      colorHex: 0xffe8c2,
      intensity: 0.34,
      riseSpeed: 0.55,
      pointScale: 130,
      volumeSpan: 140,
      volumeHeight: 48,
    });
    this.dustUniforms = dustMat.uniforms;
    this.dustPoints = new THREE.Points(dustGeo, dustMat.material);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);

    // 2. Underwater Abyssal Marine Snow & Rising Micro-Bubbles
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(particleCount * 3);
    const snowSeed = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 110;
      snowPos[i * 3 + 1] = (Math.random() - 0.5) * 42;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
      snowSeed[i] = Math.random();
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeed, 1));
    const snowMat = createAtmosphericParticleMaterial({
      colorHex: 0x7dd3fc,
      intensity: 0.52,
      riseSpeed: 1.4,
      pointScale: 145,
      volumeSpan: 110,
      volumeHeight: 42,
    });
    this.marineSnowUniforms = snowMat.uniforms;
    this.marineSnowPoints = new THREE.Points(snowGeo, snowMat.material);
    this.marineSnowPoints.frustumCulled = false;
    this.marineSnowPoints.visible = false;
    this.scene.add(this.marineSnowPoints);

    // 3. 3D Volumetric Underwater Crepuscular Shafts & Dam Searchlight Cones
    const waterShaftGeo = new THREE.CylinderGeometry(2.2, 7.6, 38, 18, 1, true);
    const waterShaftPlacements: ReadonlyArray<[number, number, number]> = [
      [-15, -14, 16],
      [-52, -16, 42],
      [-10, 42, -110],
      [-28, 42, -172],
      [14, 78, -540],
      [-32, 78, -680],
    ];
    for (let i = 0; i < waterShaftPlacements.length; i++) {
      const [x, y, z] = waterShaftPlacements[i];
      const shaftMat = createVolumetricShaftMaterial(0x7dd3fc, 0.11);
      const mesh = new THREE.Mesh(waterShaftGeo, shaftMat.material);
      mesh.position.set(x, y, z);
      mesh.rotation.z = -0.24;
      mesh.rotation.x = 0.18;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.volumetricShafts.push({
        mesh,
        uniforms: shaftMat.uniforms,
        kind: 'sun_water',
        baseOp: 0.11,
        baseYaw: 0,
        sweepPhase: i * 1.1,
      });
    }

    const searchGeo = new THREE.CylinderGeometry(0.45, 7.2, 48, 18, 1, true);
    searchGeo.translate(0, -24, 0);
    const searchPlacements: ReadonlyArray<[number, number, number, number]> = [
      [-42, 34, -8, -0.35],
      [22, 34, -8, 0.35],
      [-34, 114, -402, -0.25],
      [16, 114, -402, 0.25],
    ];
    for (let i = 0; i < searchPlacements.length; i++) {
      const [x, y, z, yaw] = searchPlacements[i];
      const beamMat = createVolumetricShaftMaterial(0xe0f2fe, 0.12);
      const mesh = new THREE.Mesh(searchGeo, beamMat.material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(0.55, yaw, 0);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.volumetricShafts.push({
        mesh,
        uniforms: beamMat.uniforms,
        kind: 'searchlight',
        baseOp: 0.12,
        baseYaw: yaw,
        sweepPhase: i * 1.6,
      });
    }
  }

  private setFlashlightEnabled(on: boolean): void {
    this.flashlightOn = on;
    this.flashlight.intensity = on ? 24 : 0;
    this.flashlight.castShadow =
      on && !this.isSoftwareGl && !this.isMobileDevice && this.graphics.shadowsEnabled;
  }

  private updatePlanarReflection(): void {
    const mobileMode =
      this.graphics.preset === 'mobile_60fps' ||
      (this.isMobileDevice && this.graphics.preset !== 'pc_ultra_rt');
    if (
      !this.graphics.rayTracedReflections ||
      this.isSoftwareGl ||
      mobileMode ||
      this.contextLost ||
      this.gpuGuardActive ||
      this.frameTimeEma > 26.0 ||
      this.cameraSubmergeBlend > 0.25
    ) {
      this.waterUniforms.uHasPlanarRefl.value = 0.0;
      this.lastPlanarReflMs = 0;
      return;
    }

    const camPos = this.camera.position;
    if (camPos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ || (camPos.z <= -340 && camPos.y < 5.0)) {
      this.waterUniforms.uHasPlanarRefl.value = 0.0;
      this.lastPlanarReflMs = 0;
      return;
    }

    let planeY = this.floodSurgeY;
    if (camPos.z < -42 && camPos.z > -255) {
      planeY = this.world.upperWaterMesh.position.y;
    } else if (camPos.z <= -422 && camPos.y > 90) {
      planeY = this.world.expansion.upperCatchmentWater.position.y;
    }

    if (camPos.y <= planeY + 0.4) {
      this.waterUniforms.uHasPlanarRefl.value = 0.0;
      this.lastPlanarReflMs = 0;
      return;
    }

    const budget = getQualityTierBudget(this.qualityTier, this.graphics.preset, this.isMobileDevice);
    const interval = Math.max(1, budget.planarReflectionIntervalFrames);
    const camMovedSq = this.lastPlanarCamPos.distanceToSquared(camPos);
    const camRotDelta = 1 - Math.abs(this.lastPlanarCamQuat.dot(this.camera.quaternion));
    if (
      this.planarReflRT &&
      this.waterUniforms.uHasPlanarRefl.value > 0.5 &&
      this.frameCount - this.lastPlanarReflFrame < interval &&
      camMovedSq < 2.25 &&
      camRotDelta < 0.0025
    ) {
      return;
    }

    const cw = Math.max(1, this.container.clientWidth || window.innerWidth);
    const ch = Math.max(1, this.container.clientHeight || window.innerHeight);
    const scale = budget.planarReflectionResScale;
    const maxW = budget.maxPlanarReflWidth;
    const targetW = Math.min(maxW, Math.max(320, Math.round(cw * scale)));
    const targetH = Math.min(Math.round((maxW * 9) / 16), Math.max(180, Math.round(ch * scale)));

    if (
      !this.planarReflRT ||
      Math.abs(this.planarReflRT.width - targetW) > targetW * 0.22 ||
      Math.abs(this.planarReflRT.height - targetH) > targetH * 0.22
    ) {
      this.planarReflRT?.dispose();
      this.planarReflRT = new THREE.WebGLRenderTarget(targetW, targetH, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
      });
    }

    this._planarPoint.set(0, planeY, 0);
    this._planarNormal.set(0, 1, 0);
    this._planarPlane.setFromNormalAndCoplanarPoint(this._planarNormal, this._planarPoint);

    this.camera.updateMatrixWorld();
    this._planarVirtualCam.copy(camPos).sub(this._planarPoint).reflect(this._planarNormal).add(this._planarPoint);

    this._planarRotMat.extractRotation(this.camera.matrixWorld);
    this._planarLookAtWorld.set(0, 0, -1).applyMatrix4(this._planarRotMat).add(camPos);
    this._planarReflectTarget
      .copy(this._planarLookAtWorld)
      .sub(this._planarPoint)
      .reflect(this._planarNormal)
      .add(this._planarPoint);

    this._planarRotMat.extractRotation(this.camera.matrixWorld);
    _v3.set(0, 1, 0).applyMatrix4(this._planarRotMat).reflect(this._planarNormal);

    this.planarReflCam.fov = this.camera.fov;
    this.planarReflCam.aspect = this.camera.aspect;
    this.planarReflCam.near = this.camera.near;
    this.planarReflCam.far = this.camera.far;
    this.planarReflCam.position.copy(this._planarVirtualCam);
    this.planarReflCam.up.copy(_v3);
    this.planarReflCam.lookAt(this._planarReflectTarget);
    this.planarReflCam.updateMatrixWorld();
    this.planarReflCam.updateProjectionMatrix();

    // Texture projection matrix for shader (UVs in [0..1])
    this.planarReflMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    this.planarReflMatrix.multiply(this.planarReflCam.projectionMatrix);
    this.planarReflMatrix.multiply(this.planarReflCam.matrixWorldInverse);

    // Oblique near-plane clipping directly inside projection matrix (eliminates underwater artifacts)
    this._planarPlane.applyMatrix4(this.planarReflCam.matrixWorldInverse);
    this._planarClipPlane.set(
      this._planarPlane.normal.x,
      this._planarPlane.normal.y,
      this._planarPlane.normal.z,
      this._planarPlane.constant
    );
    this._planarProjMat.copy(this.planarReflCam.projectionMatrix);
    const pe = this._planarProjMat.elements;
    this._planarQ.x = (Math.sign(this._planarClipPlane.x) + pe[8]) / pe[0];
    this._planarQ.y = (Math.sign(this._planarClipPlane.y) + pe[9]) / pe[5];
    this._planarQ.z = -1.0;
    this._planarQ.w = (1.0 + pe[10]) / pe[14];
    this._planarClipPlane.multiplyScalar(2.0 / this._planarClipPlane.dot(this._planarQ));
    pe[2] = this._planarClipPlane.x;
    pe[6] = this._planarClipPlane.y;
    pe[10] = this._planarClipPlane.z + 1.0;
    pe[14] = this._planarClipPlane.w;
    this.planarReflCam.projectionMatrix.copy(this._planarProjMat);

    // Hide water planes, rain/dust, and deep subterranean/benthic biomes while capturing surface reflection pass
    const prevWaterVis = this.world.waterMesh.visible;
    const prevUpperVis = this.world.upperWaterMesh.visible;
    const prevSecVis = this.world.secondaryWaterMesh.visible;
    const prevCatchVis = this.world.expansion.upperCatchmentWater.visible;
    const prevRainVis = this.rainPoints.visible;
    const prevDustVis = this.dustPoints.visible;
    const prevHadalVis = this.world.hadalCavern.root.visible;
    const prevPrimVis = this.world.primordialExpanse.root.visible;
    const prevBenthicVis = this.benthicEco.root.visible;
    const prevChernVis = this.aetherChernobog.rig.root.visible;
    const prevVorVis = this.voraxis.rig.root.visible;
    const prevShadowAuto = this.renderer.shadowMap.autoUpdate;

    this.world.waterMesh.visible = false;
    this.world.upperWaterMesh.visible = false;
    this.world.secondaryWaterMesh.visible = false;
    this.world.expansion.upperCatchmentWater.visible = false;
    for (let r = 0; r < this.world.expansion.connectingRiverMeshes.length; r++) {
      this.world.expansion.connectingRiverMeshes[r].visible = false;
    }
    this.rainPoints.visible = false;
    this.dustPoints.visible = false;
    this.world.hadalCavern.root.visible = false;
    this.world.primordialExpanse.root.visible = false;
    this.benthicEco.root.visible = false;
    if (!this.aetherChernobog.state.awakened) this.aetherChernobog.rig.root.visible = false;
    if (!this.voraxis.state.awakened && this.voraxis.state.duelPhase === 'idle') {
      this.voraxis.rig.root.visible = false;
    }
    this.renderer.shadowMap.autoUpdate = false;

    const prevRT = this.renderer.getRenderTarget();
    const reflStartMs = performance.now();
    try {
      this.renderer.setRenderTarget(this.planarReflRT);
      this.renderer.clear();
      this.renderer.render(this.scene, this.planarReflCam);
      this.waterUniforms.uHasPlanarRefl.value = 1.0;
      this.waterUniforms.uPlanarReflTex.value = this.planarReflRT.texture;
      this.waterUniforms.uPlanarReflMatrix.value.copy(this.planarReflMatrix);
      this.waterUniforms.uPlanarPlaneY.value = planeY;
      this.lastPlanarReflFrame = this.frameCount;
      this.lastPlanarCamPos.copy(camPos);
      this.lastPlanarCamQuat.copy(this.camera.quaternion);
      this.lastPlanarReflMs = Number((performance.now() - reflStartMs).toFixed(2));
    } catch {
      this.waterUniforms.uHasPlanarRefl.value = 0.0;
      this.lastPlanarReflMs = 0;
    } finally {
      this.renderer.setRenderTarget(prevRT);
      this.renderer.shadowMap.autoUpdate = prevShadowAuto;
      this.world.waterMesh.visible = prevWaterVis;
      this.world.upperWaterMesh.visible = prevUpperVis;
      this.world.secondaryWaterMesh.visible = prevSecVis;
      this.world.expansion.upperCatchmentWater.visible = prevCatchVis;
      for (let r = 0; r < this.world.expansion.connectingRiverMeshes.length; r++) {
        this.world.expansion.connectingRiverMeshes[r].visible = true;
      }
      this.rainPoints.visible = prevRainVis;
      this.dustPoints.visible = prevDustVis;
      this.world.hadalCavern.root.visible = prevHadalVis;
      this.world.primordialExpanse.root.visible = prevPrimVis;
      this.benthicEco.root.visible = prevBenthicVis;
      this.aetherChernobog.rig.root.visible = prevChernVis;
      this.voraxis.rig.root.visible = prevVorVis;
    }
  }

  private rebuildPostProcessing(): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
      this.rtPass = null;
    }

    const useComposer =
      !this.isSoftwareGl &&
      !this.contextLost &&
      !this.postProcessFailed &&
      (this.graphics.realisticMode ||
        (this.graphics.preset !== 'mobile_60fps' &&
          (this.graphics.bloomEnabled || this.graphics.preset === 'pc_ultra_rt')));

    if (!useComposer) return;

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dpr = Math.max(0.65, this.renderer.getPixelRatio() || 1);
    const maxSamples = this.renderer.capabilities.maxSamples || 0;
    const canHalfFloatFbo =
      this.renderer.capabilities.isWebGL2 &&
      (this.renderer.extensions.has('EXT_color_buffer_float') ||
        this.renderer.extensions.has('EXT_color_buffer_half_float'));
    const msaaSamples =
      !this.isMobileDevice &&
      this.graphics.preset !== 'mobile_60fps' &&
      canHalfFloatFbo &&
      maxSamples >= 2
        ? this.graphics.preset === 'pc_ultra_rt' && this.graphics.realisticMode && maxSamples >= 4
          ? 4
          : 2
        : 0;
    const composerTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.round(w * dpr)),
      Math.max(1, Math.round(h * dpr)),
      {
        type: canHalfFloatFbo ? THREE.HalfFloatType : THREE.UnsignedByteType,
        samples: msaaSamples,
      }
    );
    this.composer = new EffectComposer(this.renderer, composerTarget);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);

    this.composer.addPass(new RenderPass(this.scene, this.camera));

    if (this.graphics.bloomEnabled || this.graphics.realisticMode) {
      const strength = this.graphics.realisticMode ? 0.34 : 0.24;
      const halfW = Math.max(256, Math.round(w * 0.5));
      const halfH = Math.max(144, Math.round(h * 0.5));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(halfW, halfH), strength, 0.50, 0.88);
      this.composer.addPass(this.bloomPass);
    }

    if (this.graphics.preset === 'pc_ultra_rt' || this.graphics.realisticMode) {
      this.rtPass = new ShaderPass(RayTraceGradingShader);
      this.rtPass.uniforms.uRealistic.value = this.graphics.realisticMode ? 1.0 : 0.0;
      this.rtPass.uniforms.uContrast.value = this.graphics.realisticMode ? 1.08 : 1.05;
      this.rtPass.uniforms.uVignette.value = 0.18;
      this.rtPass.uniforms.uTexel.value.set(1 / (w * dpr), 1 / (h * dpr));
      this.composer.addPass(this.rtPass);
    }

    this.composer.addPass(new OutputPass());
  }

  private applyPixelRatio(): void {
    const vw = Math.max(1, this.container.clientWidth || window.innerWidth);
    const vh = Math.max(1, this.container.clientHeight || window.innerHeight);
    if (this.isSoftwareGl) {
      this.renderScale = 1.0;
      if (this.lastAppliedDpr !== 1) {
        this.renderer.setPixelRatio(1);
        this.lastAppliedDpr = 1;
      }
      return;
    }

    const { dpr } = computeAdaptive1080pPixelRatio({
      viewportWidth: vw,
      viewportHeight: vh,
      devicePixelRatio: window.devicePixelRatio || 1,
      renderScale: this.renderScale,
      preset: this.graphics.preset,
      realisticMode: this.graphics.realisticMode,
      isSoftwareGl: this.isSoftwareGl,
      isMobileDevice: this.isMobileDevice,
    });

    // Skip redundant WebGL render-target reallocations unless quantized DPR actually changes
    if (Math.abs(dpr - this.lastAppliedDpr) < 0.04) {
      return;
    }
    this.lastAppliedDpr = dpr;
    this.renderer.setPixelRatio(dpr);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(256, Math.round(vw * 0.5 * Math.min(1, dpr))),
        Math.max(144, Math.round(vh * 0.5 * Math.min(1, dpr)))
      );
    }
    if (this.rtPass) {
      this.rtPass.uniforms.uTexel.value.set(1 / (vw * dpr), 1 / (vh * dpr));
    }
  }

  private applyRealisticPbrMode(enabled: boolean): void {
    const mats = this.world.damMaterials;
    const isWet = enabled || this.graphics.rainEnabled;
    this.scene.environmentIntensity = enabled ? 1.18 : 0.92;
    if (enabled) {
      mats.damConcrete.roughness = isWet ? 0.44 : 0.54;
      mats.damConcrete.envMapIntensity = isWet ? 1.68 : 1.48;
      mats.damConcrete.normalScale.set(1.25, 1.25);
      mats.damConcrete.aoMapIntensity = 0.92;
      mats.cleanConcrete.roughness = isWet ? 0.34 : 0.44;
      mats.cleanConcrete.envMapIntensity = isWet ? 1.62 : 1.42;
      mats.cleanConcrete.normalScale.set(1.15, 1.15);
      mats.cleanConcrete.aoMapIntensity = 0.88;
      mats.road.roughness = isWet ? 0.20 : 0.32;
      mats.road.envMapIntensity = isWet ? 1.92 : 1.60;
      mats.road.normalScale.set(1.22, 1.22);
      mats.steel.roughness = isWet ? 0.15 : 0.21;
      mats.steel.envMapIntensity = 1.90;
      mats.steel.normalScale.set(1.18, 1.18);
      mats.floorTile.roughness = 0.26;
      mats.floorTile.envMapIntensity = 1.48;
      mats.floorTile.normalScale.set(1.15, 1.15);
      mats.terrain.roughness = isWet ? 0.56 : 0.70;
      mats.terrain.normalScale.set(1.28, 1.28);
      mats.terrain.aoMapIntensity = 0.92;
      this.baseRimIntensity = 0.84;
    } else {
      mats.damConcrete.roughness = this.graphics.rainEnabled ? 0.68 : 0.88;
      mats.damConcrete.envMapIntensity = this.graphics.rainEnabled ? 1.12 : 0.88;
      mats.damConcrete.normalScale.set(1.0, 1.0);
      mats.damConcrete.aoMapIntensity = 0.75;
      mats.cleanConcrete.roughness = this.graphics.rainEnabled ? 0.58 : 0.76;
      mats.cleanConcrete.envMapIntensity = this.graphics.rainEnabled ? 1.15 : 0.92;
      mats.cleanConcrete.normalScale.set(1.0, 1.0);
      mats.cleanConcrete.aoMapIntensity = 0.72;
      mats.road.roughness = this.graphics.rainEnabled ? 0.44 : 0.72;
      mats.road.envMapIntensity = this.graphics.rainEnabled ? 1.24 : 0.95;
      mats.road.normalScale.set(1.0, 1.0);
      mats.steel.roughness = 0.3;
      mats.steel.envMapIntensity = 1.4;
      mats.steel.normalScale.set(1.0, 1.0);
      mats.floorTile.roughness = 0.48;
      mats.floorTile.envMapIntensity = 1.05;
      mats.floorTile.normalScale.set(1.0, 1.0);
      mats.terrain.roughness = 0.92;
      mats.terrain.normalScale.set(1.0, 1.0);
      mats.terrain.aoMapIntensity = 0.75;
      this.baseRimIntensity = 0.62;
    }
    this.rimLight.intensity = this.baseRimIntensity;
    this.world.mistSprites.forEach((sp) => {
      (sp.material as THREE.SpriteMaterial).opacity = enabled ? 0.34 : 0.16;
    });
    this.world.secondaryNozzleMistSprites.forEach((sp) => {
      (sp.material as THREE.SpriteMaterial).opacity = enabled ? 0.30 : 0.14;
    });
    this.world.expansion.primaryMistSprites.forEach((sp) => {
      (sp.material as THREE.SpriteMaterial).opacity = enabled ? 0.34 : 0.16;
    });
    this.world.expansion.primarySpillwayMistSprites.forEach((sp) => {
      (sp.material as THREE.SpriteMaterial).opacity = enabled ? 0.34 : 0.16;
    });
  }

  public updateGraphicsSettings(next: GraphicsSettings): void {
    const prevPreset = this.graphics.preset;
    const prevBloom = this.graphics.bloomEnabled;
    const prevRealistic = this.graphics.realisticMode;
    this.graphics = { ...next };

    this.world.puddleGroup.visible = next.realisticMode;
    this.world.expansion.primaryPuddleGroup.visible = next.realisticMode;
    this.waterUniforms.uRealisticMode.value = next.realisticMode ? 1.0 : 0.0;
    this.applyRealisticPbrMode(next.realisticMode);

    if (!next.adaptiveResolution) {
      this.renderScale = 1.0;
    } else if (next.preset === 'mobile_60fps' && !next.realisticMode) {
      this.renderScale = Math.min(this.renderScale, 1.0);
    }

    this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.shadowsEnabled;
    this.renderer.shadowMap.autoUpdate = true;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.shadowMap.type =
      next.preset === 'pc_ultra_rt' || next.realisticMode ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sunLight.castShadow = !this.isSoftwareGl && next.shadowsEnabled;
    this.flashlight.castShadow =
      this.flashlightOn && !this.isSoftwareGl && !this.isMobileDevice && next.shadowsEnabled;
    const maxTex = this.renderer.capabilities.maxTextureSize || 2048;
    const targetShadowSize =
      !this.isMobileDevice && next.preset === 'pc_ultra_rt' && next.realisticMode && maxTex >= 4096
        ? 4096
        : !this.isMobileDevice && (next.preset === 'pc_ultra_rt' || next.realisticMode)
        ? Math.min(2048, maxTex)
        : 1024;
    if (this.sunLight.shadow.mapSize.x !== targetShadowSize) {
      this.sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
      this.sunLight.shadow.bias = targetShadowSize >= 4096 ? -0.00022 : -0.00035;
      this.sunLight.shadow.normalBias = targetShadowSize >= 4096 ? 0.015 : 0.022;
      this.sunLight.shadow.radius = targetShadowSize >= 4096 ? 2.1 : 2.4;
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }

    this.qualityTier =
      this.isMobileDevice || next.preset === 'mobile_60fps'
        ? 'balanced'
        : next.preset === 'pc_ultra_rt' && next.realisticMode
        ? 'ultra'
        : next.preset === 'high_performance'
        ? 'balanced'
        : 'high';

    if (prevPreset !== next.preset || prevBloom !== next.bloomEnabled || prevRealistic !== next.realisticMode) {
      this.rebuildPostProcessing();
      this.lastAppliedDpr = 0;
    }
    this.applyPixelRatio();
    this.applyTimeOfDay(next.timeOfDay);
  }

  public applyTimeOfDay(tod: TimeOfDay): void {
    const isReal = this.graphics.realisticMode;
    if (tod === 'dusk') {
      this.sunLight.position.set(-76, 36, 84);
      this.baseSkyTop.set('#0c2142');
      this.baseSkyHorizon.set('#3b5f87');
      this.skyUniforms.uSunColor.value.set('#fcd9b6');
      this.skyUniforms.uCloudCover.value = 0.54;
      this.sunLight.color.set('#fde6cf');
      this.sunLight.intensity = isReal ? 1.82 : 1.6;
      this.hemiLight.color.set('#93c5fd');
      this.hemiLight.groundColor.set('#0f243a');
      this.baseHemiIntensity = isReal ? 1.02 : 0.92;
      this.baseFogColor.set('#28415e');
      this.rimLight.color.set('#7dd3fc');
      this.waterUniforms.uSkyColor.value.set(isReal ? '#4982bd' : '#3a6696');
      this.waterUniforms.uDeepColor.value.set(isReal ? '#03356b' : '#062b52');
      this.puddleUniforms.uSkyColor.value.set(isReal ? '#4982bd' : '#3a6696');
      this.renderer.toneMappingExposure = isReal ? 1.18 : 1.12;
    } else if (tod === 'storm') {
      this.sunLight.position.set(38, 74, 54);
      this.baseSkyTop.set('#071326');
      this.baseSkyHorizon.set('#243b59');
      this.skyUniforms.uSunColor.value.set('#94a3b8');
      this.skyUniforms.uCloudCover.value = 0.86;
      this.sunLight.color.set('#cbd5e1');
      this.sunLight.intensity = isReal ? 1.22 : 1.05;
      this.hemiLight.color.set('#7dd3fc');
      this.hemiLight.groundColor.set('#0c1b2c');
      this.baseHemiIntensity = isReal ? 0.86 : 0.78;
      this.baseFogColor.set('#1c2d42');
      this.rimLight.color.set('#38bdf8');
      this.waterUniforms.uSkyColor.value.set(isReal ? '#316296' : '#284d78');
      this.waterUniforms.uDeepColor.value.set(isReal ? '#032954' : '#052242');
      this.puddleUniforms.uSkyColor.value.set(isReal ? '#316296' : '#284d78');
      this.renderer.toneMappingExposure = isReal ? 1.14 : 1.08;
    } else if (tod === 'daylight') {
      this.sunLight.position.set(62, 94, 66);
      this.baseSkyTop.set('#1d4ed8');
      this.baseSkyHorizon.set('#93c5fd');
      this.skyUniforms.uSunColor.value.set('#fef08a');
      this.skyUniforms.uCloudCover.value = 0.4;
      this.sunLight.color.set('#fff7ed');
      this.sunLight.intensity = isReal ? 2.75 : 2.5;
      this.hemiLight.color.set('#bae6fd');
      this.hemiLight.groundColor.set('#173b56');
      this.baseHemiIntensity = isReal ? 1.2 : 1.12;
      this.baseFogColor.set('#7aa7d6');
      this.rimLight.color.set('#bae6fd');
      this.waterUniforms.uSkyColor.value.set(isReal ? '#67b7f7' : '#589ee0');
      this.waterUniforms.uDeepColor.value.set(isReal ? '#024585' : '#05386e');
      this.puddleUniforms.uSkyColor.value.set(isReal ? '#67b7f7' : '#589ee0');
      this.renderer.toneMappingExposure = isReal ? 1.22 : 1.15;
    } else {
      // night
      this.sunLight.position.set(-48, 70, 74);
      this.baseSkyTop.set('#020714');
      this.baseSkyHorizon.set('#11223d');
      this.skyUniforms.uSunColor.value.set('#93c5fd');
      this.skyUniforms.uCloudCover.value = 0.35;
      this.sunLight.color.set('#93c5fd');
      this.sunLight.intensity = isReal ? 0.85 : 0.76;
      this.hemiLight.color.set('#38bdf8');
      this.hemiLight.groundColor.set('#07111f');
      this.baseHemiIntensity = isReal ? 0.68 : 0.6;
      this.baseFogColor.set('#0b1629');
      this.rimLight.color.set('#38bdf8');
      this.waterUniforms.uSkyColor.value.set(isReal ? '#1e4675' : '#163459');
      this.waterUniforms.uDeepColor.value.set(isReal ? '#022147' : '#041a36');
      this.puddleUniforms.uSkyColor.value.set(isReal ? '#1e4675' : '#163459');
      this.renderer.toneMappingExposure = isReal ? 1.12 : 1.06;
    }

    // Physically synchronize celestial direction & color temperature across SkyDome, Water, and Turbine Ejection shaders
    this.baseSunOffset.copy(this.sunLight.position);
    _v1.copy(this.baseSunOffset).normalize();
    this.sunLight.position.copy(this.sunFocus).add(this.baseSunOffset);
    this.sunLight.target.position.copy(this.sunFocus);
    this.skyUniforms.uSunDir.value.copy(_v1);
    this.skyUniforms.uTopColor.value.copy(this.baseSkyTop);
    this.skyUniforms.uHorizonColor.value.copy(this.baseSkyHorizon);
    this.waterUniforms.uSunDir.value.copy(_v1);
    this.waterUniforms.uSunColor.value.copy(this.sunLight.color);
    (this.scene.fog as THREE.FogExp2).color.copy(this.baseFogColor);
    this.hemiLight.intensity = this.baseHemiIntensity;
    this.baseSunIntensity = this.sunLight.intensity;

    for (let i = 0; i < this.world.turbineJetUniforms.length; i++) {
      for (const u of this.world.turbineJetUniforms[i]) {
        u.uSunColor.value.copy(this.sunLight.color);
        u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
      }
    }
    for (let i = 0; i < this.world.expansion.primaryTurbineJetUniforms.length; i++) {
      for (const u of this.world.expansion.primaryTurbineJetUniforms[i]) {
        u.uSunColor.value.copy(this.sunLight.color);
        u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
      }
    }
    for (let i = 0; i < this.world.expansion.gorgeDiffuserJetUniforms.length; i++) {
      const u = this.world.expansion.gorgeDiffuserJetUniforms[i];
      u.uSunColor.value.copy(this.sunLight.color);
      u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
    }
    for (let i = 0; i < this.world.expansion.primarySpillwayJetUniforms.length; i++) {
      for (const u of this.world.expansion.primarySpillwayJetUniforms[i]) {
        u.uSunColor.value.copy(this.sunLight.color);
        u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
      }
    }
    for (let i = 0; i < this.world.compositeDam.spillwayGates.length; i++) {
      for (const u of this.world.compositeDam.spillwayGates[i].jetUniforms) {
        u.uSunColor.value.copy(this.sunLight.color);
        u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
      }
    }
    for (const u of this.world.compositeDam.conduitJetUniforms) {
      u.uSunColor.value.copy(this.sunLight.color);
      u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
    }
    for (const u of this.world.compositeDam.auxJetUniforms) {
      u.uSunColor.value.copy(this.sunLight.color);
      u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
    }
    for (let i = 0; i < this.world.largeDamWater.verticalGates.length; i++) {
      for (const u of this.world.largeDamWater.verticalGates[i].jetUniforms) {
        u.uSunColor.value.copy(this.sunLight.color);
        u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
      }
    }
    for (let i = 0; i < this.world.largeDamWater.sluiceOutlets.length; i++) {
      for (const u of this.world.largeDamWater.sluiceOutlets[i].jetUniforms) {
        u.uSunColor.value.copy(this.sunLight.color);
        u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
      }
    }
    for (const u of this.world.largeDamWater.secondaryFeedJetUniforms) {
      u.uSunColor.value.copy(this.sunLight.color);
      u.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
    }
    this.world.largeDamWater.overflowBoilUniforms.uSunColor.value.copy(this.sunLight.color);
    this.world.largeDamWater.overflowBoilUniforms.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);

    for (let i = 0; i < this.world.breakWaveUniforms.length; i++) {
      const bw = this.world.breakWaveUniforms[i];
      bw.uSunDir.value.copy(_v1);
      bw.uSunColor.value.copy(this.sunLight.color);
      bw.uSkyColor.value.copy(this.waterUniforms.uSkyColor.value);
    }

    for (let i = 0; i < this.world.proceduralFractures.length; i++) {
      this.world.proceduralFractures[i].leakUniforms.uSunColor.value.copy(this.sunLight.color);
    }

    // Re-bake outdoor PMREM sky/sun/water IBL reflections so PBR concrete, steel & cliffs match time of day
    if (!this.envRT || !this.isSoftwareGl) {
      this.bakeOutdoorEnvironment();
    }

    // Bake environment CubeMap once per lighting change (zero per-frame overhead, crash-safe)
    if (this.cubeCam && !this.isSoftwareGl && !this.contextLost) {
      const prevSkyVisible = this.skyDome.visible;
      const prevSkyPosX = this.skyDome.position.x;
      const prevSkyPosZ = this.skyDome.position.z;
      const prevBg = this.scene.background;
      this.skyDome.visible = true;
      this.skyDome.position.set(0, 0, 0);
      this.scene.background = null;
      this.world.waterMesh.visible = false;
      this.world.upperWaterMesh.visible = false;
      this.world.secondaryWaterMesh.visible = false;
      this.world.expansion.upperCatchmentWater.visible = false;
      for (let r = 0; r < this.world.expansion.connectingRiverMeshes.length; r++) {
        this.world.expansion.connectingRiverMeshes[r].visible = false;
      }
      try {
        this.cubeCam.update(this.renderer, this.scene);
      } catch {
        // Ignore transient GPU cubemap failure without stalling engine startup
      } finally {
        this.skyDome.visible = prevSkyVisible;
        this.skyDome.position.set(prevSkyPosX, 0, prevSkyPosZ);
        this.scene.background = prevBg;
        this.world.waterMesh.visible = true;
        this.world.upperWaterMesh.visible = true;
        this.world.secondaryWaterMesh.visible = true;
        this.world.expansion.upperCatchmentWater.visible = true;
        for (let r = 0; r < this.world.expansion.connectingRiverMeshes.length; r++) {
          this.world.expansion.connectingRiverMeshes[r].visible = true;
        }
      }
    }
  }

  private bakeOutdoorEnvironment(): void {
    this.envSkyUniforms.uTopColor.value.copy(this.baseSkyTop);
    this.envSkyUniforms.uHorizonColor.value.copy(this.baseSkyHorizon);
    this.envSkyUniforms.uSunColor.value.copy(this.skyUniforms.uSunColor.value);
    this.envSkyUniforms.uSunDir.value.copy(this.skyUniforms.uSunDir.value);
    this.envSkyUniforms.uCloudCover.value = this.skyUniforms.uCloudCover.value;
    this.envSkyUniforms.uLightningFlash.value = 0;
    this.envSkyUniforms.uMoonDir.value.copy(this.skyUniforms.uMoonDir.value);
    this.envSkyUniforms.uMoonColor.value.copy(this.skyUniforms.uMoonColor.value);
    this.envSkyUniforms.uMoonIntensity.value = this.skyUniforms.uMoonIntensity.value;
    this.envSkyUniforms.uMoonHaloIntensity.value = this.skyUniforms.uMoonHaloIntensity.value;
    this.envSkyUniforms.uCrimsonFactor.value = this.skyUniforms.uCrimsonFactor.value;
    this.envSkyUniforms.uCloudCrimsonEdge.value.copy(this.skyUniforms.uCloudCrimsonEdge.value);
    this.envSkyUniforms.uCloudShadowColor.value.copy(this.skyUniforms.uCloudShadowColor.value);
    this.envSkyUniforms.uAuroraIntensity.value = this.skyUniforms.uAuroraIntensity.value;
    this.envSkyUniforms.uAuroraCrimsonMix.value = this.skyUniforms.uAuroraCrimsonMix.value;
    this.envSkyUniforms.uStarVisibility.value = this.skyUniforms.uStarVisibility.value;
    this.envSkyUniforms.uStarDimNearMoon.value = this.skyUniforms.uStarDimNearMoon.value;
    this.envSkyUniforms.uFalseDawn.value = this.skyUniforms.uFalseDawn.value;

    const nextRT = this.pmremGenerator.fromScene(this.envScene, 0.04);
    if (this.envRT) {
      this.envRT.dispose();
    }
    this.envRT = nextRT;
    this.scene.environment = this.envRT.texture;
  }

  // =========================================================
  // PUBLIC GAMEPLAY ACTIONS (Called from HUD / Modals)
  // =========================================================
  public setPreviewStage(
    stage:
      | 'intro'
      | 'overview'
      | 'privacy'
      | 'confirm'
      | 'auth'
      | 'role_select'
      | 'menu'
      | 'mode_select'
      | 'ecosystem_select'
      | 'vehicle_garage'
      | 'profile'
      | 'multiplayer_menu'
      | 'server_browser'
      | 'waiting_room'
      | 'playing'
  ): void {
    const prevStage = this.previewStage;
    this.previewStage = stage;
    if (prevStage !== stage) {
      this.snapCameraNextFrame = true;
    }
    if (stage === 'intro') {
      this.introElapsed = 0;
      this.startupTitleAudioPlayed = false;
    }
    const isShowcaseStage =
      stage === 'overview' || stage === 'vehicle_garage' || stage === 'ecosystem_select';
    if (!isShowcaseStage && this.overviewTarget) {
      this.overviewTarget = null;
    }
    if (stage !== 'playing') {
      document.exitPointerLock?.();
    } else {
      if (prevStage !== 'playing') {
        this.cameraMode = 'third_person';
        this.overviewTarget = null;
      }
      this.emitTelemetry();
    }
  }

  public setOverviewTarget(target: OverviewCameraTarget | null): void {
    this.overviewTarget = target;
    if (target) {
      this.overviewYaw = target.defaultYaw;
      this.overviewPitch = target.defaultPitch;
      this.overviewDist = target.defaultDistance;
    }
  }

  public adjustOverviewOrbit(deltaYaw: number, deltaPitch: number, deltaZoom: number): void {
    if (!this.overviewTarget) return;
    this.overviewYaw += deltaYaw;
    this.overviewPitch = Math.max(-0.2, Math.min(1.2, this.overviewPitch + deltaPitch));
    this.overviewDist = Math.max(
      this.overviewTarget.minDistance,
      Math.min(this.overviewTarget.maxDistance, this.overviewDist + deltaZoom)
    );
  }

  public resetOverviewOrbit(): void {
    if (!this.overviewTarget) return;
    this.overviewYaw = this.overviewTarget.defaultYaw;
    this.overviewPitch = this.overviewTarget.defaultPitch;
    this.overviewDist = this.overviewTarget.defaultDistance;
  }

  public setSmartOptimizerMode(mode: SmartOptimizerMode): void {
    this.performanceCoordinator.setSmartMode(mode, this.clock.getElapsedTime());
  }

  public setPerformanceProfile(profile: MasterPerformanceProfile): void {
    const budget = this.performanceCoordinator.setMasterProfile(profile, this.clock.getElapsedTime());
    this.qualityTier = budget.engineTier;
    this.renderScale = budget.targetRenderScale;
    this.sound.setVoiceBudget(budget.audioVoiceLimit);
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.gpuGuardActive && budget.bloomEnabled;
      if (!this.bloomPass.enabled) this.bloomPass.strength = 0;
    }
    this.applyPixelRatio();
    this.emitTelemetry();
  }

  public resetPerformanceDefaults(): void {
    const budget = this.performanceCoordinator.resetDefaults(this.clock.getElapsedTime());
    this.qualityTier = budget.engineTier;
    this.renderScale = budget.targetRenderScale;
    this.gpuGuardActive = false;
    this.sound.setVoiceBudget(budget.audioVoiceLimit);
    this.applyPixelRatio();
    this.emitTelemetry();
  }

  public triggerMemoryCleanup(): number {
    let freed = 0;
    if (this.sunLight.shadow.map && this.camera.position.y < -100) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
      freed++;
    }
    this.worldStreaming.clear();
    this.renderer.renderLists.dispose();
    freed++;
    this.performanceCoordinator.recordMemoryCleanup(this.clock.getElapsedTime(), freed);
    this.emitTelemetry();
    return freed;
  }

  public getBloodMoonDirector(): BloodMoonWorldDirector {
    return this.bloodMoonDirector;
  }

  public getEcosystemDirector(): EcosystemDirector {
    return this.ecosystemDirector;
  }

  public setBloodMoonTimeScale(inGameMinutesPerRealSec: number): void {
    this.bloodMoonDirector.setTimeScale(inGameMinutesPerRealSec);
    this.bloodMoonDirector.saveToStorage();
  }

  public jumpBloodMoonCycleMinute(cycleMinute: number): void {
    this.lastBloodMoonOutput = this.bloodMoonDirector.jumpToCycleMinute(cycleMinute);
    this.bloodMoonDirector.saveToStorage();
    this.emitTelemetry();
  }

  public getTitanEncounterDirector(): TitanEncounterDirector {
    return this.titanEncounterDirector;
  }

  public getApocalypseManager(): GlobalApocalypseStateManager {
    return this.apocalypseManager;
  }

  public triggerBloodMoonCinematic(shotId: BloodMoonCinematicShotId, durationSec = 7.5): void {
    this.titanEncounterDirector.setActiveCinematicShot(shotId, durationSec);
    this.emitTelemetry();
  }

  public dismissBloodMoonCinematic(): void {
    this.titanEncounterDirector.dismissCinematicShot();
    this.emitTelemetry();
  }

  public setSmartOptimizerProfile(profileId: SmartGraphicsProfileId): void {
    const budget = this.performanceCoordinator.setManualSmartProfile(profileId, this.clock.getElapsedTime());
    this.qualityTier = budget.engineTier;
    this.renderScale = budget.targetRenderScale;
    this.sound.setVoiceBudget(budget.audioVoiceLimit);
    this.applyPixelRatio();
  }

  public applyAccountProfile(profile: AccountProfileData): void {
    if (profile.displayName) {
      this.setPlayerCallsign(profile.displayName);
    }
    if (profile.preferences) {
      if (
        profile.preferences.optimizerMode === 'full_auto' ||
        profile.preferences.optimizerMode === 'manual_override'
      ) {
        this.smartOptimizer.setMode(profile.preferences.optimizerMode);
      }
      if (typeof profile.preferences.muted === 'boolean') {
        this.sound.setMuted(profile.preferences.muted);
      }
    }
    if (profile.saveSummary) {
      const s = profile.saveSummary;
      if (Number.isFinite(s.points)) this.points = Math.max(0, s.points);
      if (Array.isArray(s.unlockedRoles) && s.unlockedRoles.length > 0) {
        this.unlockedRoles = Array.from(new Set(s.unlockedRoles as TeamRole[]));
      }
      if (Array.isArray(s.ownedPasses)) {
        this.ownedPasses = s.ownedPasses as ToolId[];
      }
      if (s.stats) {
        this.careerProfile.stats = {
          disastersSurvived: Number(s.stats.disastersSurvived) || 0,
          raidsNeutralized: Number(s.stats.raidsNeutralized) || 0,
          repairsCompleted: Number(s.stats.repairsCompleted) || 0,
          hacksThwarted: Number(s.stats.hacksThwarted) || 0,
          escapesCompleted: Number(s.stats.escapesCompleted) || 0,
          peakGenerationMw: Math.max(190, Number(s.stats.peakGenerationMw) || 190),
        };
      }
      this.persistCareer();
    }
    if (profile.selectedSpawnDam === 'dam1' || profile.selectedSpawnDam === 'dam2') {
      this.selectedSpawnDam = profile.selectedSpawnDam;
    }
    if (
      profile.selectedRole &&
      profile.selectedRole in ROLE_CONFIG &&
      this.unlockedRoles.includes(profile.selectedRole as TeamRole)
    ) {
      this.role = profile.selectedRole as TeamRole;
    }
    this.emitTelemetry();
  }

  public exportAccountSaveSummary(): AccountProfileData['saveSummary'] {
    return {
      hasSavedGame: true,
      lastSavedAt: new Date().toISOString(),
      points: Math.round(this.points),
      unlockedRoles: [...this.unlockedRoles],
      ownedPasses: [...this.ownedPasses],
      stats: { ...this.careerProfile.stats },
    };
  }

  public selectTeam(role: TeamRole, spawnDam: DamSpawnTarget = this.selectedSpawnDam): boolean {
    const cfg = ROLE_CONFIG[role];
    if (!this.unlockedRoles.includes(role)) {
      if (this.points < cfg.unlockCost) return false;
      this.points -= cfg.unlockCost;
      this.unlockedRoles.push(role);
      this.sound.playPointChime();
    }

    this.role = role;
    this.selectedSpawnDam = spawnDam;
    this.grappleActive = false;
    this.onZipline = false;
    // Rebuild player rig with new team uniform & headgear (dispose previous meshes to prevent GPU leaks)
    this.playerRig.root.remove(this.flashlight);
    this.playerRig.root.remove(this.flashlight.target);
    this.scene.remove(this.playerRig.root);
    this.disposeCharacterRig(this.playerRig);
    this.playerRig = createCharacterRig(role);
    this.playerRig.root.add(this.flashlight);
    this.playerRig.root.add(this.flashlight.target);
    this.scene.add(this.playerRig.root);

    // Populate inventory with role tools + owned passes
    const merged = new Set<ToolId>([...cfg.defaultTools, ...this.ownedPasses]);
    this.inventory = Array.from(merged);
    this.equippedTool = this.inventory[0];
    this.ammo = isFirearmId(this.equippedTool) ? getWeaponCombatProfile(this.equippedTool).magCapacity : 30;
    this.reserveAmmo = 180;
    this.maxHealth = role === 'admin_security' ? 160 : role === 'admin_dam' ? 140 : 100;
    this.health = this.maxHealth;
    this.maxArmor = role === 'admin_security' ? 120 : role === 'security' || role === 'admin_dam' ? 100 : 75;
    this.armor = this.maxArmor;
    this.spawnPlayerForRole(role, spawnDam);
    const damLabel = spawnDam === 'dam1' ? 'Primary Dam (Dam 1)' : 'Secondary Dam (Dam 2)';
    this.roleMissionText = `${cfg.missionBanner} [${damLabel}]`;
    this.missionTimer = 6.5;
    this.persistCareer();
    this.tabletManager.transitionRoleSession(role, {
      source: 'local',
      chernobogDiscovered: this.aetherChernobog?.state.discovered,
    });
    if (this.mpConnected) {
      this.mpClient.updateWaitingRole(role, spawnDam);
    }
    this.emitTelemetry();
    return true;
  }

  private spawnPlayerForRole(role: TeamRole, spawnDam: DamSpawnTarget = this.selectedSpawnDam): void {
    const coords = getModFractionSpawn(role, spawnDam) ?? DAM_SPAWN_COORDS.dam2.engineer;
    this.playerPos.set(coords.x, coords.y, coords.z);
    this.playerVel.set(0, 0, 0);
    this.cameraYaw = 0;
    this.snapCameraNextFrame = true;
  }

  public buyShopItem(itemId: ToolId): boolean {
    if (this.inventory.includes(itemId)) {
      this.equippedTool = itemId;
      this.emitTelemetry();
      return true;
    }
    const item = SHOP_ITEMS.find((s) => s.id === itemId);
    if (!item || this.points < item.cost) return false;
    this.points -= item.cost;
    if (item.category === 'pass') this.ownedPasses.push(itemId);
    this.inventory.push(itemId);
    this.equippedTool = itemId;
    if (itemId === 'minigun') this.ammo = 120;
    this.sound.playPointChime();
    this.persistCareer();
    this.emitTelemetry();
    return true;
  }

  public claimGiftPoints(): number {
    const bonus = 150;
    this.points += bonus;
    this.persistCareer();
    this.sound.playPointChime();
    this.showAlert(`Daily Supply Drop claimed! +${bonus} Points`);
    this.emitTelemetry();
    return bonus;
  }

  public equipTool(tool: ToolId): void {
    if (!this.inventory.includes(tool)) return;
    if (this.reloadTimer > 0 && this.reloadTargetTool !== tool) {
      // Safe interruption: cancel pending reload without losing or duplicating ammo
      this.reloadTimer = 0;
      this.reloadDuration = 0;
      this.reloadTargetTool = null;
      this.reloadIsEmpty = false;
      this.lastReloadPhase = 'ready';
    }
    this.weaponInspectTimer = 0;
    this.weaponInspectDuration = 0;
    this.equippedTool = tool;
    if (isFirearmId(tool)) {
      const profile = getWeaponCombatProfile(tool);
      this.weaponSwitchDuration = profile.drawDurationSec;
      this.weaponSwitchTimer = profile.drawDurationSec;
      this.sound.playWeaponSwitchSound();
    } else {
      this.weaponSwitchTimer = 0;
      this.weaponSwitchDuration = 0;
    }
    this.syncFpViewmodelAppearance();
    if (tool === 'flashlight') {
      this.setFlashlightEnabled(!this.flashlightOn);
    } else if (tool === 'rov_ctrl') {
      this.rovDeployed = true;
      this.rovPiloting = !this.rovPiloting;
      this.inVehicle = false;
      this.activeVehicle = null;
      this.sound.playSonarPing();
      this.showAlert(
        this.rovPiloting
          ? 'ROV Drone PILOTING active in Primary Reservoir! WASD move, Space ascend, Shift dive, [E] repair leak.'
          : 'Exited ROV feed back to operator camera.'
      );
    } else if (tool === 'builder') {
      this.setVisualizationMode(this.visualizationMode === 'construction' ? 'normal' : 'construction');
    } else if (tool === 'scuba') {
      this.oxygenPct = 100;
      this.showAlert('Scuba Rebreather & Water Probe active! Dive safely up to 8 bar.');
    }
    this.playerRig.shieldMesh.visible = tool === 'shield';
    this.emitTelemetry();
  }

  public toggleAquaticVisionMode(): boolean {
    this.aquaticVisionMode = !this.aquaticVisionMode;
    this.sound.playSonarPing();
    if (this.aquaticVisionMode) {
      this.showAlert(
        `BIO-SONAR VISION ENABLED: Tracking Tiamat-Prime & ${this.fortyCreatures.getAllCreatures().length} Aquatic Specimens (Distance · Behaviour · Alerts)`
      );
    } else {
      this.visionBlipsScratch.length = 0;
      this.showAlert('Bio-Sonar Aquatic Vision disabled.');
    }
    this.emitTelemetry();
    return this.aquaticVisionMode;
  }

  public cycleCameraMode(): void {
    this.activeCctvId = null;
    if (this.spillwayInspectionMode !== 'off') {
      this.setSpillwayInspectionMode('off');
    }
    const order: CameraMode[] = ['third_person', 'first_person', 'overview', 'cinematic'];
    this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.emitTelemetry();
  }

  public setSpillwayInspectionMode(mode: SpillwayInspectionMode): void {
    this.spillwayInspectionMode = mode;
    if (mode !== 'off') {
      this.activeCctvId = null;
      this.rovPiloting = false;
    }
    if (this.world?.weatherUniforms?.uSpillwayCutaway) {
      this.world.weatherUniforms.uSpillwayCutaway.value = mode === 'cutaway' ? 1.0 : 0.0;
    }
    if (mode === 'overhead') {
      this.showAlert('Morning Glory Inspection: OVERHEAD BELL-MOUTH FUNNEL VIEW');
    } else if (mode === 'cutaway') {
      this.showAlert('Morning Glory Inspection: UNDERGROUND SHAFT & TUNNEL CUTAWAY');
    } else {
      this.showAlert('Exited Morning Glory Inspection Mode.');
    }
    this.emitTelemetry();
  }

  public cycleSpillwayInspectionMode(): void {
    const next: SpillwayInspectionMode =
      this.spillwayInspectionMode === 'off'
        ? 'overhead'
        : this.spillwayInspectionMode === 'overhead'
        ? 'cutaway'
        : 'off';
    this.setSpillwayInspectionMode(next);
  }

  public setVisualizationMode(mode: VisualizationMode): void {
    this.visualizationMode = mode;
    const { damConcrete, cleanConcrete } = this.world.damMaterials;
    const isXray = mode === 'xray_dam' || mode === 'concrete_cutaway';
    const isBlueprint = mode === 'blueprint_3d';

    damConcrete.transparent = isXray;
    damConcrete.opacity = mode === 'xray_dam' ? 0.28 : mode === 'concrete_cutaway' ? 0.45 : 1.0;
    damConcrete.wireframe = isBlueprint;
    damConcrete.needsUpdate = true;

    cleanConcrete.transparent = isXray;
    cleanConcrete.opacity = mode === 'xray_dam' ? 0.35 : mode === 'concrete_cutaway' ? 0.55 : 1.0;
    cleanConcrete.wireframe = isBlueprint;
    cleanConcrete.needsUpdate = true;

    this.world.facilities.xraySkeletonGroup.visible = isXray || isBlueprint;
    this.world.facilities.waterFlowOverlayGroup.visible = mode === 'water_flow_map';

    for (const slot of this.world.facilities.barrierSlots) {
      slot.previewMesh.visible = !slot.built && mode === 'construction';
    }
    this.structural.logEvent('STRUCTURAL', 'info', `Visualization switched to ${mode.replace(/_/g, ' ').toUpperCase()}.`);
    this.emitTelemetry();
  }

  public setGameMode(
    mode: GameModeId,
    options?: { preserveRole?: boolean; skipAutoVehicle?: boolean }
  ): void {
    this.gameMode = mode;
    this.activeCctvId = null;
    this.inVehicle = false;
    this.activeVehicle = null;
    this.rovPiloting = false;

    if (mode === 'free_operation') {
      this.hydro.difficulty = 'normal';
      this.disasterDirector.setDifficulty('normal');
      this.applyTimeOfDay('dusk');
      this.setVisualizationMode('normal');
      this.spawnPlayerForRole(this.role);
    } else if (mode === 'disaster_survival') {
      this.hydro.difficulty = 'hard';
      this.disasterDirector.setDifficulty('hard');
      this.applyTimeOfDay('storm');
      this.showAlert('DISASTER SURVIVAL: Natural disasters disabled — trigger Manual Destruction Sequence when ready!');
    } else if (mode === 'underwater_exploration') {
      this.hydro.difficulty = 'normal';
      this.disasterDirector.setDifficulty('normal');
      this.applyTimeOfDay('daylight');
      if (!this.inventory.includes('scuba')) this.inventory.push('scuba');
      this.equippedTool = 'scuba';
      if (!options?.skipAutoVehicle) {
        this.boardVehicle('submarine');
      }
    } else if (mode === 'realistic_engineer') {
      if (!options?.preserveRole) {
        this.selectTeam('engineer');
      }
      this.hydro.difficulty = 'hard';
      this.disasterDirector.setDifficulty('hard');
      this.setVisualizationMode('xray_dam');
    } else if (mode === 'construction_mode') {
      if (!this.inventory.includes('builder')) this.inventory.push('builder');
      this.equippedTool = 'builder';
      this.setVisualizationMode('construction');
      this.playerPos.set(40, 8.2, 6);
    } else if (mode === 'emergency_response') {
      this.sirenActive = true;
      this.lockdownGatesClosed = true;
      this.applyLockdownGatePhysics(true);
      this.playerPos.set(42, 8.2, 18);
    } else if (mode === 'dam_failure_survival') {
      this.hydro.difficulty = 'survival';
      this.disasterDirector.setDifficulty('survival');
      this.applyTimeOfDay('storm');
      this.triggerManualDestructionSequence();
    } else if (mode === 'extreme_weather') {
      this.hydro.difficulty = 'extreme';
      this.disasterDirector.setDifficulty('extreme');
      this.graphics.rainEnabled = true;
      this.applyTimeOfDay('storm');
    }
    this.structural.logEvent('HYDRO', 'warn', `Switched Scenario Mode -> ${mode.replace(/_/g, ' ').toUpperCase()}.`);
    this.pushRadio('PA', 'COMMAND', `Scenario Mode active: ${mode.replace(/_/g, ' ').toUpperCase()}.`);
    this.emitTelemetry();
  }

  private pushRadio(channel: RadioMessage['channel'], sender: string, text: string): void {
    this.radioFeed.unshift({
      id: this.nextRadioId++,
      timeSec: Math.round(this.clock.getElapsedTime()),
      sender,
      channel,
      text,
    });
    if (this.radioFeed.length > 24) this.radioFeed.length = 24;
    const category =
      channel === 'SEC' ? 'intrusion' : channel === 'FIRE' || channel === 'RESCUE' ? 'emergency' : 'system';
    this.tabletManager.pushNotification({
      category,
      severity: channel === 'PA' ? 'warning' : 'info',
      title: `${channel} · ${sender}`,
      message: text,
    });
  }

  private applyLockdownGatePhysics(closed: boolean): void {
    const gw = this.world.facilities.securityGateWall;
    const cb = this.world.facilities.securityGateClosedBounds;
    if (closed) {
      Object.assign(gw, cb);
    } else {
      gw.minX = 0; gw.maxX = 0; gw.minY = 999; gw.maxY = 999; gw.minZ = 0; gw.maxZ = 0;
    }
  }

  private isHelicopterVehicle(type: VehicleType | null): type is 'helicopter' | 'cobra_primary' {
    return type === 'helicopter' || type === 'cobra_primary';
  }

  private isSubmarineVehicle(type: VehicleType | null): boolean {
    return type === 'submarine' || type === 'submarine_deep' || type === 'submarine_secondary';
  }

  private isBoatVehicle(
    type: VehicleType | null
  ): type is 'boat' | 'boat_primary' | 'boat_deep_lake' | 'boat_ocean' {
    return (
      type === 'boat' ||
      type === 'boat_primary' ||
      type === 'boat_deep_lake' ||
      type === 'boat_ocean'
    );
  }

  private getActiveSubmarinePos(): THREE.Vector3 {
    if (this.activeVehicle === 'submarine_deep') return this.vehicleStates.submarine_deep.pos;
    if (this.activeVehicle === 'submarine_secondary') return this.vehicleStates.submarine_secondary.pos;
    return this.vehicleStates.submarine.pos;
  }

  public exitVehicle(): boolean {
    if (!this.inVehicle || !this.activeVehicle) return false;
    const type = this.activeVehicle;
    const cur = this.vehicleStates[type];
    const isSub = this.isSubmarineVehicle(type);
    this.inVehicle = false;
    this.activeVehicle = null;
    this.inConduitPipe = null;
    const safeY = isSub
      ? Math.max(cur.pos.y + 0.35, this.world.getTerrainHeight(cur.pos.x - 2.4, cur.pos.z) + 1.2)
      : Math.max(cur.pos.y + 0.3, this.world.getGroundHeight(cur.pos.x - 2.4, cur.pos.y + 1.5, cur.pos.z));
    this.playerPos.set(cur.pos.x - 2.4, safeY, cur.pos.z);
    this.playerVel.set(0, 0, 0);
    this.isSwimming = isSub;
    this.isDiving = false;
    this.vehicleHorizVel.set(0, 0);
    this.resetVehicleUiControls();
    this.sound.updateVehiclePropulsion('none', 0, false);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.visible = true;
    const inter = this.world.interactives.find((it) => it.type === 'vehicle' && it.extraId === type);
    if (inter) inter.position.copy(cur.pos);
    if (this.isHelicopterVehicle(type)) {
      const canopyInter = this.world.interactives.find(
        (it) => it.type === 'cobra_canopy' && it.extraId === type
      );
      if (canopyInter) canopyInter.position.set(cur.pos.x - 2.2, cur.pos.y + 0.9, cur.pos.z + 1.8);
    }
    this.vehicleSim.onExitVehicle(type);
    this.sound.playPointChime();
    this.showAlert(`Exited ${type.replace(/_/g, ' ').toUpperCase()}.`);
    this.emitTelemetry();
    return true;
  }

  public setVehicleOperatingLevel(level: VehicleOperatingLevel): void {
    this.vehicleSim.setOperatingLevel(level);
    this.showAlert(`Vehicle Operating Level: ${level.toUpperCase()}`);
    this.emitTelemetry();
  }

  public updateVehicleInputSettings(next: Partial<VehicleInputSettings>): void {
    this.vehicleSim.updateInputSettings(next);
    this.emitTelemetry();
  }

  public updateVehicleBinding(action: keyof VehicleControlBindings, code: string): void {
    this.vehicleSim.updateBinding(action, code);
    this.emitTelemetry();
  }

  public resetVehicleControls(): void {
    this.vehicleSim.resetControls();
    this.showAlert('Vehicle controls & deadzone reset to defaults.');
    this.emitTelemetry();
  }

  public updateMobileVehicleLayout(next: Partial<MobileVehicleLayoutSettings>): void {
    this.vehicleSim.updateMobileLayout(next);
    this.emitTelemetry();
  }

  public triggerVehicleSimAction(action: string, payload?: string): void {
    if (!this.inVehicle || !this.activeVehicle) return;
    const fb = this.vehicleSim.triggerAction(this.activeVehicle, action, payload);
    this.applyVehicleActionFeedback(this.activeVehicle, fb);
    this.emitTelemetry();
  }

  private applyVehicleActionFeedback(id: VehicleType, fb: VehicleActionFeedback): void {
    if (fb.sound) this.sound.playVehicleEventSound(fb.sound);
    if (fb.alert) this.showAlert(fb.alert);
    if (fb.toggleCanopy && this.isHelicopterVehicle(id)) {
      this.cobraCanopyOpen[id] = !this.cobraCanopyOpen[id];
    }
    if (fb.triggerExcavateLandslide && this.disasterDirector.landslideBlocked) {
      const p = this.vehicleStates.excavator.pos;
      if (Math.hypot(p.x - 64, p.z + 345) < 28) {
        this.disasterDirector.landslideBlocked = false;
        this.world.expansion.landslideGroup.visible = false;
        this.points += 60;
        this.sound.playPointChime();
        this.showAlert('Gorge Landslide CLEARED with Excavator! (+60 pts)');
      }
    }
    if (fb.triggerRecovery) {
      const st = this.vehicleStates[id];
      if (id === 'atv') st.pos.set(34, 8.0, -2);
      else if (id === 'truck') st.pos.set(85, 8.0, 17);
      else if (id === 'forklift') st.pos.set(85, 8.0, 27);
      else if (id === 'excavator') st.pos.set(59, 74.5, -334);
      else if (id === 'helicopter') st.pos.set(104, 8.0, -18);
      else if (id === 'cobra_primary') st.pos.set(38.0, 94.4, -384.25);
      else if (id === 'submarine') st.pos.set(-52, 57.2, -68);
      else if (id === 'submarine_deep') st.pos.set(-18, 96.5, -456);
      else if (id === 'submarine_secondary') st.pos.set(-34, -1.6, 74);
      else if (id === 'boat') st.pos.set(-36, 0.15, 12);
      else if (id === 'boat_primary') st.pos.set(-59, 58.15, -228);
      else if (id === 'boat_deep_lake') st.pos.set(-34, 98.15, -451);
      else if (id === 'boat_ocean') st.pos.set(5.8, -1.85, 504);
      this.vehicleHorizVel.set(0, 0);
    }
  }

  private gatherNearbyCreaturesForCobra(origin: THREE.Vector3): CobraCreatureScanEntry[] {
    const out = this.cobraScanScratch;
    out.length = 0;

    // 1. Titan Prime (Tiamat Prime) — Special Protected Apex Protocol
    if (this.tiamatPrime?.state) {
      const ts = this.tiamatPrime.state;
      const dist = Math.hypot(origin.x - ts.x, origin.y - ts.y, origin.z - ts.z);
      if (dist < 420) {
        out.push({
          id: 'titan_prime',
          name: 'Titan Prime (Tiamat)',
          ecosystem: ts.currentZone || 'Abyssal Sanctuary',
          recoveryClass: 'SPECIAL',
          estimatedMassKg: 480000,
          distanceM: Math.round(dist),
          position: { x: ts.x, y: ts.y, z: ts.z },
          status: 'PROTECTED_SPECIAL',
        });
      }
    }

    // 2. Voraxis Apex — Special Protocol
    if (this.voraxis?.state) {
      const vs = this.voraxis.state;
      const dist = Math.hypot(origin.x - vs.x, origin.y - vs.y, origin.z - vs.z);
      if (dist < 480) {
        out.push({
          id: 'voraxis_apex',
          name: 'Voraxis Apex',
          ecosystem: 'Primordial Expanse',
          recoveryClass: 'SPECIAL',
          estimatedMassKg: 920000,
          distanceM: Math.round(dist),
          position: { x: vs.x, y: vs.y, z: vs.z },
          status: 'PROTECTED_SPECIAL',
        });
      }
    }

    // 3. Aether-Chernobog — Special Protocol
    if (this.aetherChernobog?.state) {
      const cs = this.aetherChernobog.state;
      const dist = Math.hypot(origin.x - cs.x, origin.y - cs.y, origin.z - cs.z);
      if (dist < 480) {
        out.push({
          id: 'aether_chernobog',
          name: 'Aether-Chernobog',
          ecosystem: 'Hadal Cavern',
          recoveryClass: 'SPECIAL',
          estimatedMassKg: 610000,
          distanceM: Math.round(dist),
          position: { x: cs.x, y: cs.y, z: cs.z },
          status: 'PROTECTED_SPECIAL',
        });
      }
    }

    // 4. Local ecosystem fauna (SMALL, MEDIUM, LARGE rescueable examples anchored to dam/reservoir habitats)
    const sampleFauna: Array<{ id: string; name: string; eco: string; cls: 'SMALL' | 'MEDIUM' | 'LARGE'; mass: number; x: number; y: number; z: number }> = [
      { id: 'eco_falcon_1', name: 'Canyon Peregrine', eco: 'Mountain Highlands', cls: 'SMALL', mass: 18, x: 46, y: 98, z: -360 },
      { id: 'eco_otter_1', name: 'Reservoir River Otter', eco: 'Primary Reservoir', cls: 'SMALL', mass: 26, x: -48, y: 58.2, z: -180 },
      { id: 'eco_deer_1', name: 'Highland Stag', eco: 'Gorge Forest', cls: 'MEDIUM', mass: 185, x: 76, y: 12, z: -65 },
      { id: 'eco_seal_1', name: 'Coastal Harbor Seal', eco: 'Marine Ocean', cls: 'MEDIUM', mass: 240, x: 18, y: -1.2, z: 485 },
      { id: 'eco_manta_1', name: 'Pelagic Reef Manta', eco: 'Marine Ocean', cls: 'LARGE', mass: 1180, x: -12, y: -1.5, z: 540 },
      { id: 'eco_elk_1', name: 'Alpine Bull Elk', eco: 'Deep Lake Shore', cls: 'LARGE', mass: 980, x: -42, y: 98.4, z: -420 },
    ];
    for (let i = 0; i < sampleFauna.length; i++) {
      const f = sampleFauna[i];
      const dist = Math.hypot(origin.x - f.x, origin.y - f.y, origin.z - f.z);
      if (dist < 380) {
        out.push({
          id: f.id,
          name: f.name,
          ecosystem: f.eco,
          recoveryClass: f.cls,
          estimatedMassKg: f.mass,
          distanceM: Math.round(dist),
          position: { x: f.x, y: f.y, z: f.z },
          status: 'NEARBY',
        });
      }
    }
    out.sort((a, b) => a.distanceM - b.distanceM);
    return out;
  }

  public exitRov(): boolean {
    if (!this.rovPiloting) return false;
    this.rovPiloting = false;
    this.playerRig.root.visible = true;
    this.sound.playSonarPing();
    this.showAlert('ROV Telemetry returned to dock console.');
    this.emitTelemetry();
    return true;
  }

  public exitCctv(): boolean {
    if (this.activeCctvId === null) return false;
    this.activeCctvId = null;
    this.sound.playRadioBleep();
    this.showAlert('Exited CCTV Camera Feed.');
    this.emitTelemetry();
    return true;
  }

  public exitEvacBoat(): boolean {
    if (this.boardedBoatId === null) return false;
    const b = this.evacBoatStates[this.boardedBoatId - 1];
    if (b && b.passengers > 0) b.passengers -= 1;
    this.boardedBoatId = null;
    this.playerVel.set(0, 0, 0);
    this.playerRig.root.visible = true;
    this.sound.playPointChime();
    this.showAlert('Disembarked Evacuation Boat.');
    this.emitTelemetry();
    return true;
  }

  private boardVehicle(type: VehicleType): void {
    if (this.activeVehicle === type && this.inVehicle) {
      this.exitVehicle();
      return;
    }
    this.rovPiloting = false;
    this.activeCctvId = null;
    this.inVehicle = true;
    this.activeVehicle = type;
    const st = this.vehicleStates[type];
    this.playerPos.copy(st.pos);
    this.snapCameraNextFrame = true;
    this.cameraMode = 'third_person';
    if (this.isHelicopterVehicle(type)) {
      this.cameraYaw = type === 'cobra_primary' ? -Math.PI * 0.25 : -Math.PI * 0.25;
      this.cameraPitch = 0.22;
      const damLabel = type === 'cobra_primary' ? 'PRIMARY DAM AH-1Z COBRA' : 'SECONDARY DAM AH-1Z COBRA';
      this.showAlert(`${damLabel}: WASD Fly · Shift/X Turbo · Space/C Alt · LMB Fire · RMB RPG · Q Swap · E Exit`);
    } else if (type === 'submarine_deep') {
      this.showAlert('DEEP LAKE SUBMARINE: WASD Cruise · Shift/X Turbo · Space Ascend · C/Down Dive · [E] Exit.');
    } else if (type === 'submarine_secondary') {
      this.showAlert('SECONDARY SUBMARINE: WASD Cruise · Shift/X Turbo · Space Ascend · C/Down Dive · [E] Exit.');
    } else if (type === 'submarine') {
      this.showAlert('PRIMARY SUBMARINE: WASD Cruise · Shift/X Turbo · Space Ascend · C/Down Dive · [E] Exit.');
    } else if (type === 'excavator') {
      this.showAlert('EXCAVATOR ACTIVE: Drive to Gorge Landslide (Z=-345) & press [E] to excavate.');
    } else if (this.isBoatVehicle(type)) {
      this.cameraYaw = type === 'boat_deep_lake' ? st.yaw + Math.PI - 0.35 : st.yaw + Math.PI;
      this.cameraPitch = 0.22;
      const zoneLabel =
        type === 'boat_deep_lake'
          ? 'DEEP LAKE SPEED BOAT'
          : type === 'boat_primary'
          ? 'PRIMARY RESERVOIR SPEED BOAT'
          : type === 'boat_ocean'
          ? 'MARINE OCEAN INTERCEPTOR'
          : 'SECONDARY / DOWNSTREAM SPEED BOAT';
      this.showAlert(`${zoneLabel}: W/S Throttle & Reverse · A/D Steer · Shift Boost · [E] Exit.`);
    } else {
      this.showAlert(`Driving ${type.toUpperCase()}! Press [E] to exit.`);
    }
    this.vehicleSim.onEnterVehicle(type);
    this.sound.playVehicleEventSound('engine_on');
    this.emitTelemetry();
  }

  public triggerReload(): void {
    if (this.inVehicle && this.isHelicopterVehicle(this.activeVehicle)) {
      const heliId = this.activeVehicle;
      this.cobraGunAmmo[heliId] = 400;
      this.cobraRpgAmmo[heliId] = 14;
      this.sound.playReloadSound(true);
      this.showAlert('AH-1Z Cobra Rearmed: 400× 20mm rounds + 14× Hydra-70 RPGs.');
      this.emitTelemetry();
      return;
    }
    if (this.reloadTimer > 0 || this.reserveAmmo <= 0) return;
    const profile = getWeaponCombatProfile(this.equippedTool);
    const cap = profile.magCapacity;
    const needed = cap - this.ammo;
    if (needed <= 0) return;
    this.weaponInspectTimer = 0;
    this.reloadIsEmpty = this.ammo <= 0;
    this.reloadDuration = this.reloadIsEmpty ? profile.emptyReloadDurationSec : profile.reloadDurationSec;
    this.reloadTimer = this.reloadDuration;
    this.reloadTargetTool = this.equippedTool;
    this.lastReloadPhase = 'mag_out';
    if (isFirearmId(this.equippedTool)) {
      this.sound.playReloadStageSound('mag_out', this.equippedTool);
    } else {
      this.sound.playReloadSound(false);
    }
    this.emitTelemetry();
  }

  public triggerPrimaryAction(active: boolean): void {
    this.sound.resume();
    this.isFiring = active;
    if (active) {
      this.performToolUse();
    }
  }

  public triggerJump(): void {
    this.sound.resume();
    if (this.downedInWaterTimer > 0 || this.rovPiloting || this.inVehicle) return;
    if (this.isSwimming) {
      this.playerVel.y = MOVEMENT_CONFIG.playerSwim.surfaceAscendSpeed;
      return;
    }
    if (this.onGround) {
      this.playerVel.y = MOVEMENT_CONFIG.playerLand.jumpVelocity;
      this.onGround = false;
      this.touchCrouchActive = false;
    } else if (this.inventory.includes('jetpack') && this.jetpackFuel > 5) {
      this.playerVel.y = 9.2;
      this.jetpackFuel = Math.max(0, this.jetpackFuel - 16);
    }
  }

  public triggerInteract(): void {
    this.sound.resume();
    if (this.activeCctvId !== null) {
      this.exitCctv();
      return;
    }
    if (this.inVehicle && this.activeVehicle) {
      if (
        this.activeVehicle === 'excavator' &&
        this.disasterDirector.landslideBlocked &&
        this.vehicleStates.excavator.pos.z < -328
      ) {
        this.disasterDirector.landslideBlocked = false;
        this.world.expansion.landslideGroup.visible = false;
        this.points += 50;
        this.sound.playWrenchClang();
        this.showAlert('Excavator cleared Gorge Landslide! (+50 pts)');
        this.emitTelemetry();
        return;
      }
      this.exitVehicle();
      return;
    }
    const prompt = this.findNearestInteractive();
    if (!prompt) return;

    if (prompt.type === 'evac_boat' && prompt.targetIndex !== undefined) {
      const boat = this.evacBoatStates[prompt.targetIndex];
      if (!boat) return;
      if (this.boardedBoatId === boat.id) {
        if (boat.state === 'waiting') {
          boat.state = 'to_tunnel';
          boat.timer = 0;
          this.showAlert(`Evac Boat #${boat.id} departing immediately through Tunnel to Emergency Evacuation Center!`);
        }
      } else if (boat.state === 'waiting' || boat.state === 'arriving') {
        this.boardedBoatId = boat.id;
        boat.passengers = Math.max(1, boat.passengers + 1);
        this.isSwimming = false;
        this.playerVel.set(0, 0, 0);
        this.sound.playPointChime();
        this.showAlert(
          `Boarded Evac Boat #${boat.id}! Tunnel departure at 20s (${Math.ceil(boat.timer)}s) or press [E] to Depart Now!`
        );
      }
    } else if (prompt.type === 'turbine' && prompt.targetIndex !== undefined) {
      const tb = this.turbines[prompt.targetIndex];
      if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
        tb.health = Math.max(0, tb.health - 45);
        tb.active = tb.health > 20;
        tb.jammed = tb.health <= 20;
        tb.underAttack = true;
        this.points += 20;
        this.sound.playExplosion();
        this.showAlert(`Turbine ${tb.id} sabotaged by raiders!`);
      } else {
        tb.health = Math.min(100, tb.health + 45);
        tb.active = tb.health > 20;
        if (tb.health > 20) tb.jammed = false;
        tb.underAttack = false;
        this.points += 18;
        this.sound.playWrenchClang();
        this.showAlert(`Turbine ${tb.id} repaired and stabilized! (+18 pts)`);
      }
    } else if (prompt.type === 'turret' && prompt.targetIndex !== undefined) {
      const tr = this.turrets[prompt.targetIndex];
      if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
        tr.health = Math.max(0, tr.health - 55);
        tr.active = tr.health > 25;
        this.points += 15;
        this.sound.playExplosion();
      } else {
        tr.health = 100;
        tr.active = true;
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert(`${tr.label} restored online! (+15 pts)`);
      }
    } else if (prompt.type === 'breach') {
      if (this.damIntegrity < 100 || this.breachActive) {
        this.damIntegrity = Math.min(100, this.damIntegrity + 40);
        if (this.damIntegrity > 50) this.breachActive = false;
        this.points += 25;
        this.sound.playWrenchClang();
        this.showAlert('Dam structural wall reinforced! (+25 pts)');
      }
    } else if (prompt.type === 'fracture' && prompt.targetIndex !== undefined) {
      const f = this.fractures[prompt.targetIndex];
      const vis = this.world.proceduralFractures[prompt.targetIndex];
      if (f && f.active && vis) {
        if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
          f.severity = Math.min(1.0, f.severity + 0.28);
          this.damIntegrity = Math.max(0, this.damIntegrity - 10);
          this.points += 15;
          this.sound.playExplosion();
          this.showAlert('Stress fracture widened! Dam leak intensifying! (+15 pts)');
        } else {
          f.active = false;
          vis.group.visible = false;
          this.damIntegrity = Math.min(100, this.damIntegrity + 9);
          this.points += 20;
          this.sound.playWrenchClang();
          this.showAlert('Stress fracture sealed & patched! (+20 pts)');
        }
      }
    } else if (prompt.type === 'door' && prompt.targetIndex !== undefined) {
      const door = this.world.specialDoors[prompt.targetIndex];
      if (door) {
        door.isOpen = !door.isOpen;
        if (door.isOpen) {
          door.wallBox.minX = 0;
          door.wallBox.maxX = 0;
          door.wallBox.minY = 999;
          door.wallBox.maxY = 999;
          door.wallBox.minZ = 0;
          door.wallBox.maxZ = 0;
        } else {
          door.wallBox.minX = door.closedBounds.minX;
          door.wallBox.maxX = door.closedBounds.maxX;
          door.wallBox.minY = door.closedBounds.minY;
          door.wallBox.maxY = door.closedBounds.maxY;
          door.wallBox.minZ = door.closedBounds.minZ;
          door.wallBox.maxZ = door.closedBounds.maxZ;
        }
        this.facilitiesCacheDirty = true;
        this.sound.playWrenchClang();
        this.showAlert(`${door.label} ${door.isOpen ? 'OPENED' : 'SEALED'}!`);
      }
    } else if (prompt.type === 'elevator') {
      const goingDown = this.playerPos.y > 15;
      if (goingDown) {
        this.playerPos.set(44.0, 8.0, -9.5);
        this.showAlert('Elevator arrived at Main Entrance Plaza!');
      } else {
        this.playerPos.set(-38.0, 18.6, -15.6);
        this.showAlert('Elevator arrived at Powerhouse Roof!');
      }
      this.playerVel.set(0, 0, 0);
      this.sound.playPointChime();
    } else if (prompt.type === 'nuke') {
      if (this.nukeUsed) {
        this.showAlert('STRATEGIC EMP / NUKE console already expended this cycle!');
      } else {
        this.nukeUsed = true;
        this.lightningFlash = 1.6;
        this.world.expansion.fireClusters.forEach((f) => {
          f.active = false;
          f.group.visible = false;
        });
        this.points += 50;
        this.sound.playExplosion();
        const blastRes = this.impactManager.evaluatePlayerImpact(this.getLocalPlayerSnapshot(), {
          id: `emp_pulse_${++this.breakEventSeq}`,
          kind: 'explosion',
          epicenter: { x: -24, y: 12, z: -20 },
          lethalRadius: 12,
          maxRadius: 28,
          severity: 1.0,
        });
        if (blastRes.killed) {
          this.health = 0;
          this.triggerPlayerDeathIntoWater(blastRes.reason, 22);
        } else if (blastRes.damageApplied > 0) {
          this.health = blastRes.remainingHealth;
          this.showAlert(`EMP Shockwave (-${blastRes.damageApplied} HP) — All fires suppressed (+50 pts)`);
        } else {
          this.showAlert('STRATEGIC PLASMA PULSE DETONATED! All fires suppressed (+50 pts)');
        }
      }
    } else if (prompt.type === 'self_destruct') {
      if (this.manualDestruction.active || this.selfDestructUsed) {
        this.showAlert('MANUAL DESTRUCTION SEQUENCE ALREADY IN PROGRESS!');
      } else {
        this.triggerManualDestructionSequence();
      }
    } else if (prompt.type === 'spawner') {
      this.ammo = this.equippedTool === 'minigun' ? 120 : 30;
      this.reserveAmmo = 180;
      this.health = Math.min(this.maxHealth, this.health + 35);
      this.sound.playPointChime();
      this.showAlert(`${prompt.label}: Resupplied Ammo & +35 Health!`);
    } else if (prompt.type === 'primary_gate' && prompt.targetIndex !== undefined) {
      const gate = this.hydro.primaryDam.gates[prompt.targetIndex];
      if (gate) {
        if (gate.jammed) {
          gate.jammed = false;
          gate.health = 100;
          this.points += 20;
          this.sound.playWrenchClang();
          this.showAlert(`${gate.label} hydraulic hoist repaired & unjammed! (+20 pts)`);
        } else {
          gate.targetOpening = gate.targetOpening >= 90 ? 0 : gate.targetOpening >= 45 ? 100 : 50;
          this.sound.playValveGear();
          this.showAlert(`${gate.label} set to ${gate.targetOpening}% opening!`);
        }
      }
    } else if (prompt.type === 'primary_turbine' && prompt.targetIndex !== undefined) {
      const pt = this.hydro.primaryDam.turbines[prompt.targetIndex];
      if (pt) {
        pt.active = !pt.active;
        if (!this.isRemoteUpdate) {
          this.mpClient.sendDamAction('primary_turbine_toggle', prompt.targetIndex, pt.active);
        }
        this.sound.playWrenchClang();
        this.showAlert(`Primary Dam Turbine ${pt.id} switched ${pt.active ? 'ONLINE' : 'OFFLINE'}!`);
      }
    } else if (prompt.type === 'primary_panel') {
      const allActive = this.hydro.primaryDam.turbines.every((t) => t.active);
      const nextActive = !allActive;
      this.hydro.primaryDam.turbines.forEach((t, idx) => {
        t.active = nextActive;
        if (!this.isRemoteUpdate) {
          this.mpClient.sendDamAction('primary_turbine_toggle', idx, nextActive);
        }
      });
      if (nextActive) {
        this.hydro.primaryDam.lakeIntakeValvesOpen = [true, true, true];
      }
      this.points += 10;
      this.sound.playPointChime();
      this.showAlert(
        `Primary Hydro-Core: All 5 Turbines (PT-1..PT-5) ${nextActive ? 'SYNCHRONIZED ONLINE' : 'ISOLATED'}! (+10 pts)`
      );
    } else if (prompt.type === 'facility_station' && prompt.extraId) {
      const station = prompt.extraId;
      if (station === 'primary_cafeteria' || station === 'secondary_cafeteria') {
        this.health = Math.min(this.maxHealth, this.health + 50);
        this.oxygenPct = 100;
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: Hot meal & espresso (+50 HP, full stamina)!`);
      } else if (station === 'primary_breakroom' || station === 'secondary_breakroom') {
        this.health = Math.min(this.maxHealth, this.health + 35);
        this.ammo = this.equippedTool === 'minigun' ? 120 : 30;
        this.reserveAmmo = Math.max(this.reserveAmmo, 180);
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: Rested & restocked (+35 HP & full ammo)!`);
      } else if (station === 'primary_meeting' || station === 'secondary_meeting') {
        this.points += 15;
        this.reserveAmmo = Math.min(240, this.reserveAmmo + 30);
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: Tactical Hydro Briefing complete (+15 pts & +30 reserve ammo)!`);
      } else if (station === 'primary_lobby' || station === 'secondary_lobby') {
        this.points += 5;
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: Welcome — Explore Control, Meeting, Cafeteria, Break Room & Turbine Hall!`);
      } else if (station === 'primary_generator') {
        this.hydro.primaryDam.turbines.forEach((t, idx) => {
          t.active = true;
          if (!this.isRemoteUpdate) {
            this.mpClient.sendDamAction('primary_turbine_toggle', idx, true);
          }
        });
        this.hydro.primaryDam.lakeIntakeValvesOpen = [true, true, true];
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert('Primary Generator Room: All 5 PG-1..PG-5 synchronous hydro units online (+15 pts)!');
      } else if (station === 'secondary_generator' || station === 'secondary_control') {
        this.turbines.forEach((t) => {
          t.health = 100;
          t.active = true;
          t.jammed = false;
          t.underAttack = false;
        });
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert(`${prompt.label}: Secondary Dam turbines & generators synchronized (+15 pts)!`);
      } else if (station === 'admin_office') {
        this.points += 10;
        this.sound.playPointChime();
        this.pushRadio('OPS', 'ADMIN-DESK', `${prompt.label}: Daily operations shift logs verified.`);
        this.showAlert(`${prompt.label}: Operations records & shift roster synced (+10 pts)!`);
      } else if (station === 'eoc_command') {
        this.points += 15;
        this.sound.playRadioBleep();
        this.pushRadio('PA', 'EOC-COMMAND', `${prompt.label}: Emergency readiness & evacuation links verified.`);
        this.showAlert(`${prompt.label}: EOC Crisis Command channels verified (+15 pts)!`);
      } else if (station === 'it_noc') {
        this.points += 15;
        this.sound.playRadioBleep();
        this.showAlert(`${prompt.label}: SCADA fiber ring & NOC telemetry 100% healthy (+15 pts)!`);
      } else if (station === 'switchgear_reset') {
        this.hydro.grid.switchgearTripped = false;
        this.hydro.grid.blackoutActive = false;
        this.hydro.grid.transformers.forEach((tx) => {
          if (!tx.onFire) {
            tx.tripped = false;
            tx.health = 100;
            tx.tempC = 48;
          }
        });
        this.points += 15;
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: 230kV Switchgear breakers synchronized & reset (+15 pts)!`);
      } else if (station === 'backup_power') {
        this.hydro.grid.dieselBackupActive = !this.hydro.grid.dieselBackupActive;
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert(
          `${prompt.label}: Emergency Diesel Genset & UPS ${this.hydro.grid.dieselBackupActive ? 'STARTED' : 'STANDBY'} (+15 pts)!`
        );
      } else if (station === 'instrumentation_cal') {
        this.structural.repairSection('main_crest', 15);
        this.structural.repairSection('primary_wall', 15);
        this.points += 15;
        this.sound.playRadioBleep();
        this.showAlert(`${prompt.label}: Seismographs, strain gauges & piezometers calibrated (+15 pts)!`);
      } else if (station === 'water_lab_test') {
        this.samplesCollected += 1;
        this.lastSampleTurbidityNtu = Number(this.hydro.treatment.turbidityNtu.toFixed(2));
        this.points += 15;
        this.sound.playPointChime();
        this.showAlert(
          `${prompt.label}: Lab sample #${this.samplesCollected} analyzed (${this.lastSampleTurbidityNtu} NTU · pH 7.4) (+15 pts)!`
        );
      } else if (station === 'fire_panel') {
        let cleared = 0;
        this.world.expansion.fireClusters.forEach((f, idx) => {
          if (f.active && f.pos.distanceTo(this.playerPos) < 95) {
            f.active = false;
            f.intensity = 0;
            f.group.visible = false;
            if (this.hydro.grid.transformers[idx]) this.hydro.grid.transformers[idx].onFire = false;
            cleared++;
          }
        });
        this.points += 15 + cleared * 20;
        this.sound.playExtinguisherSpray();
        this.showAlert(
          `${prompt.label}: Deluge pressure & CO₂ suppression test pass${cleared > 0 ? ` (${cleared} nearby fires suppressed!)` : ''} (+${15 + cleared * 20} pts)!`
        );
      } else if (station === 'medical_triage') {
        this.health = this.maxHealth;
        this.oxygenPct = 100;
        this.points += 10;
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: Full emergency treatment complete (100% HP & O₂)!`);
      } else if (station === 'locker_ppe') {
        this.health = Math.min(this.maxHealth, this.health + 25);
        this.ammo = this.equippedTool === 'minigun' ? 120 : 30;
        this.reserveAmmo = Math.max(this.reserveAmmo, 180);
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: PPE gear & ammo restocked (+25 HP)!`);
      } else if (station === 'warehouse_restock') {
        this.ammo = this.equippedTool === 'minigun' ? 120 : 30;
        this.reserveAmmo = 240;
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert(`${prompt.label}: Engineering tools, spare parts & ammo restocked (+15 pts)!`);
      } else if (station === 'mechanical_repair') {
        this.turbines.forEach((t) => (t.health = Math.min(100, t.health + 25)));
        this.hydro.primaryDam.turbines.forEach((t) => (t.health = Math.min(100, t.health + 25)));
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert(`${prompt.label}: Precision seals & turbine shafts serviced (+15 pts)!`);
      } else if (station === 'garage_service') {
        this.points += 15;
        this.sound.playWrenchClang();
        this.showAlert(`${prompt.label}: Hydraulic service lift & fleet diagnostics green (+15 pts)!`);
      } else if (station === 'parking_dispatch') {
        const parkSpot = this.playerPos.clone().add(new THREE.Vector3(3.2, 0, 2.5));
        parkSpot.y = this.world.getGroundHeight(parkSpot.x, parkSpot.y + 1, parkSpot.z);
        this.vehicleStates.atv.pos.copy(parkSpot);
        this.points += 5;
        this.sound.playPointChime();
        this.showAlert(`${prompt.label}: 4×4 Fleet ATV dispatched beside EV charging bay!`);
      } else if (station === 'drainage_gallery') {
        this.hydro.level330.tunnelFloodDepth = Math.max(0, this.hydro.level330.tunnelFloodDepth - 0.5);
        this.points += 15;
        this.sound.playValveGear();
        this.showAlert(`${prompt.label}: Sump pumps cycled & V-notch seepage nominal (+15 pts)!`);
      } else if (station === 'inspection_gallery') {
        this.points += 15;
        this.sound.playRadioBleep();
        this.showAlert(`${prompt.label}: Structural piezometers & plumb-line deflection logged (+15 pts)!`);
      } else if (station === 'prim_security') {
        this.points += 15;
        this.sound.playRadioBleep();
        this.showAlert(`${prompt.label}: Primary perimeter CCTV & access gates verified (+15 pts)!`);
      } else if (station === 'vortarix_jetty') {
        this.points += 15;
        this.sound.playPointChime();
        this.showAlert('Vortarix Jetty: Research moorings active — hike the eastern ridge trail or explore the western Sea Cave!');
      } else if (station === 'vortarix_cave') {
        this.points += 25;
        this.sound.playSonarPing();
        this.showAlert('Vortarix Sea Cave: Bioluminescent basalt veins resonate with the Hadal Cherenkov signature (+25 pts)!');
      } else if (station === 'vortarix_beacon') {
        this.points += 30;
        this.health = Math.min(this.maxHealth, this.health + 30);
        this.oxygenPct = 100;
        this.sound.playPointChime();
        this.showAlert('Vortarix Summit Beacon: Optical array synchronized across Deep Lake (+30 pts, +30 HP)!');
      }
    } else if (prompt.type === 'garage_door' && prompt.targetIndex !== undefined) {
      const gd = this.world.facilitiesBundle.garageDoors[prompt.targetIndex];
      if (gd) {
        gd.isOpen = !gd.isOpen;
        Object.assign(
          gd.wallBox,
          gd.isOpen
            ? { minX: 0, maxX: 0, minY: 999, maxY: 999, minZ: 0, maxZ: 0 }
            : gd.closedBounds
        );
        if (gd.statusMat) gd.statusMat.color.setHex(gd.isOpen ? 0x22c55e : 0xf59e0b);
        this.facilitiesCacheDirty = true;
        this.sound.playWrenchClang();
        this.showAlert(`${gd.label}: Roll-up bay shutter ${gd.isOpen ? 'OPENED' : 'CLOSED'}!`);
      }
    } else if (prompt.type === 'light_switch' && prompt.extraId) {
      const lz = this.world.facilitiesBundle.lights.find((l) => l.id === prompt.extraId);
      if (lz) {
        lz.lightsOn = !lz.lightsOn;
        lz.fixtureMat.color.setHex(lz.lightsOn ? lz.lightColor : 0x1e293b);
        if (lz.switchIndicatorMat) lz.switchIndicatorMat.color.setHex(lz.lightsOn ? 0x22c55e : 0xef4444);
        this.facilitiesCacheDirty = true;
        this.sound.playRadioBleep();
        this.showAlert(`${lz.facilityName}: Interior lights switched ${lz.lightsOn ? 'ON' : 'OFF'}!`);
      }
    } else if (prompt.type === 'emv_wheel' && prompt.targetIndex !== undefined) {
      const emv = this.hydro.level330.valves[prompt.targetIndex];
      if (emv) {
        emv.manualOverride = true;
        emv.targetOpening = (Math.round(emv.targetOpening / 25) * 25 + 25) % 125;
        this.sound.playValveGear();
        this.points += 10;
        this.showAlert(`${emv.label} Handwheel rotated -> ${emv.targetOpening}% Manual Override!`);
      }
    } else if (prompt.type === 'primary_intake_valve' && prompt.targetIndex !== undefined) {
      const idx = prompt.targetIndex;
      const nextOpen = !(this.hydro.primaryDam.lakeIntakeValvesOpen[idx] !== false);
      this.hydro.primaryDam.lakeIntakeValvesOpen[idx] = nextOpen;
      this.sound.playValveGear();
      this.points += 10;
      this.showAlert(
        `Deep-Lake Intake Tower ${idx + 1} (PT-${idx + 1}) ${nextOpen ? 'OPENED — Turbine fed!' : 'ISOLATED — Penstock closed!'}`
      );
    } else if (prompt.type === 'gorge_bypass_valve') {
      const cur = Math.round(this.hydro.primaryDam.gorgeBypassTarget / 25) * 25;
      const next = (cur + 25) % 125;
      this.hydro.primaryDam.gorgeBypassTarget = next;
      this.sound.playValveGear();
      this.points += 10;
      this.showAlert(`Twin Gorge Siphon Pipeline set to ${next}% flow!`);
    } else if (prompt.type === 'ladder') {
      // Snap smoothly up or down connected vertical ladder
      const ladder = this.world.expansion.ladders.find(
        (l) => Math.hypot(this.playerPos.x - l.x, this.playerPos.z - l.z) < l.radius + 1.8
      );
      if (ladder) {
        if (ladder.id.startsWith('main_dam_')) {
          this.showAlert('Secondary Dam ladder ready — hold [SPACE] to climb continuously.');
        } else {
          const nearTop = Math.abs(this.playerPos.y - ladder.maxY) < Math.abs(this.playerPos.y - ladder.minY);
          this.playerPos.y = nearTop ? ladder.minY : ladder.maxY + 0.05;
          this.playerPos.x = ladder.x;
          this.playerPos.z = ladder.z + (nearTop ? 0.8 : -0.6);
          this.playerVel.set(0, 0, 0);
          this.sound.playWrenchClang();
          this.showAlert(nearTop ? 'Climbed down steel ladder.' : 'Climbed ladder onto elevated catwalk!');
        }
      }
    } else if (prompt.type === 'extinguish' && prompt.targetIndex !== undefined) {
      const fire = this.world.expansion.fireClusters[prompt.targetIndex];
      if (fire && fire.active) {
        fire.intensity = Math.max(0, fire.intensity - 0.55);
        this.sound.playExtinguisherSpray();
        if (fire.intensity <= 0.05) {
          fire.active = false;
          fire.group.visible = false;
          this.hydro.grid.transformers.forEach((tx, idx) => {
            if (idx === prompt.targetIndex) tx.onFire = false;
          });
          this.points += 25;
          this.showAlert('Fire extinguished cleanly! (+25 pts)');
        } else {
          this.showAlert('Suppressing fire... Spray again or activate Firefighting Pump!');
        }
      }
    } else if (prompt.type === 'treatment_ctrl') {
      this.hydro.treatment.active = true;
      this.hydro.treatment.disinfectionActive = true;
      this.hydro.treatment.screeningHealth = 100;
      this.hydro.treatment.fault = false;
      this.points += 20;
      this.sound.playPointChime();
      this.showAlert('Water Treatment screens cleaned & chlorination restored (+20 pts)!');
    } else if (prompt.type === 'breaker' && prompt.targetIndex !== undefined) {
      if (prompt.targetIndex === 99) {
        this.hydro.grid.switchgearTripped = false;
        this.hydro.grid.blackoutActive = false;
        this.sound.playPointChime();
        this.showAlert('Main 230kV Grid Switchgear RESET — Grid synchronizing!');
      } else {
        const tx = this.hydro.grid.transformers[prompt.targetIndex];
        if (tx) {
          if (tx.onFire) {
            this.showAlert(`Extinguish fire on ${tx.label} before re-closing breaker!`);
          } else {
            tx.tripped = false;
            tx.health = 100;
            tx.tempC = 48;
            this.points += 20;
            this.sound.playPointChime();
            this.showAlert(`${tx.label} restored online! (+20 pts)`);
          }
        }
      }
    } else if (prompt.type === 'pump_skid' && prompt.targetIndex !== undefined) {
      const pump = this.hydro.pumps[prompt.targetIndex];
      if (pump) {
        if (pump.fault || pump.health < 50) {
          pump.fault = false;
          pump.health = 100;
          pump.running = true;
          this.points += 18;
          this.sound.playWrenchClang();
          this.showAlert(`${pump.name} repaired & started (+18 pts)!`);
        } else {
          pump.running = !pump.running;
          this.sound.playPointChime();
          this.showAlert(`${pump.name} ${pump.running ? 'STARTED' : 'STOPPED'}.`);
        }
      }
    } else if (prompt.type === 'rov_console') {
      this.rovDeployed = true;
      this.rovPiloting = !this.rovPiloting;
      this.inVehicle = false;
      this.sound.playSonarPing();
      this.showAlert(
        this.rovPiloting
          ? 'ROV Submersible launched! Pilot underwater to locate & repair reservoir leaks.'
          : 'ROV Telemetry returned to dock console.'
      );
    } else if (prompt.type === 'cobra_canopy') {
      const heliId = prompt.extraId === 'cobra_primary' ? 'cobra_primary' : 'helicopter';
      this.cobraCanopyOpen[heliId] = !this.cobraCanopyOpen[heliId];
      this.sound.playValveGear();
      const damLabel = heliId === 'cobra_primary' ? 'Primary Dam' : 'Secondary Dam';
      this.showAlert(
        `${damLabel} AH-1Z Cobra Canopy ${this.cobraCanopyOpen[heliId] ? 'OPENED — Inspect Tandem Gunner/Pilot Cockpit & MFDs!' : 'CLOSED.'}`
      );
    } else if (prompt.type === 'vehicle') {
      const vType = (prompt.extraId as VehicleType | undefined) ?? 'atv';
      if (this.inVehicle && this.activeVehicle === 'excavator' && this.disasterDirector.landslideBlocked &&
          this.vehicleStates.excavator.pos.z < -328) {
        this.disasterDirector.landslideBlocked = false;
        this.world.expansion.landslideGroup.visible = false;
        this.points += 50;
        this.sound.playWrenchClang();
        this.showAlert('Excavator cleared Gorge Landslide! (+50 pts)');
      } else {
        this.boardVehicle(vType);
      }
    } else if (prompt.type === 'landslide_clear') {
      this.disasterDirector.landslideBlocked = false;
      this.world.expansion.landslideGroup.visible = false;
      this.points += 40;
      this.sound.playWrenchClang();
      this.structural.repairSection('gorge_abutment', 30);
      this.showAlert('Gorge Road Landslide excavated & Connecting River flow restored! (+40 pts)');
    } else if (prompt.type === 'pipe_repair') {
      this.disasterDirector.rupturedPipeActive = false;
      this.hydro.level330.valves.forEach((v) => {
        v.ruptured = false;
        v.leaking = false;
      });
      this.world.expansion.pipeRuptureGroup.visible = false;
      this.structural.repairSection('emv_tunnel', 40);
      this.points += 35;
      this.sound.playWrenchClang();
      this.showAlert('Underground EMV Steel Pipe clamped & welded! (+35 pts)');
    } else if (prompt.type === 'underwater_repair' && prompt.targetIndex !== undefined) {
      const leak = this.world.expansion.underwaterLeaks[prompt.targetIndex];
      if (leak && leak.active) {
        leak.active = false;
        leak.group.visible = false;
        this.structural.repairSection('main_foundation', 30);
        this.points += 45;
        this.sound.playSonarPing();
        this.showAlert(`Underwater Intake / Foundation Leak #${leak.id} sealed! (+45 pts)`);
      }
    } else if (prompt.type === 'water_sample' && prompt.targetIndex !== undefined) {
      const probe = this.world.facilities.waterProbes[prompt.targetIndex];
      if (probe) {
        probe.sampled = true;
        (probe.beacon.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
        this.samplesCollected++;
        this.lastSampleTurbidityNtu = Number(this.hydro.treatment.turbidityNtu.toFixed(2));
        this.points += 25;
        this.sound.playBubble();
        this.showAlert(`${probe.label} sampled! Turbidity: ${this.lastSampleTurbidityNtu} NTU (+25 pts)`);
      }
    } else if (prompt.type === 'section_repair') {
      const weakest = [...this.structural.sections].sort((a, b) => a.structuralIntegrity - b.structuralIntegrity)[0];
      if (weakest) {
        this.structural.repairSection(weakest.id, 42);
        this.damIntegrity = Math.min(100, this.damIntegrity + 12);
        this.points += 30;
        this.sound.playWrenchClang();
        this.showAlert(`Workshop Reinforced ${weakest.name} to ${Math.round(weakest.structuralIntegrity)}% (+30 pts)!`);
      }
    } else if (prompt.type === 'crane_ctrl') {
      this.craneManualAngle += Math.PI / 4;
      this.craneSweepTimer = 2.0;
      this.sound.playValveGear();
      this.showAlert('Heavy Gantry Crane rotating over Spillway Yard!');
    } else if (prompt.type === 'cctv_terminal') {
      const nextId = this.activeCctvId === null ? 1 : (this.activeCctvId % this.world.facilities.cctvCameras.length) + 1;
      this.activeCctvId = nextId;
      this.sound.playRadioBleep();
      this.showAlert(`CCTV Feed Active: CAM-0${nextId}`);
    } else if (prompt.type === 'security_gate') {
      this.lockdownGatesClosed = !this.lockdownGatesClosed;
      this.applyLockdownGatePhysics(this.lockdownGatesClosed);
      this.sound.playWrenchClang();
      this.pushRadio('SEC', 'GATEHOUSE', `Security Lockdown Barrier ${this.lockdownGatesClosed ? 'ENGAGED' : 'OPENED'}.`);
      this.showAlert(`Approach Security Gate ${this.lockdownGatesClosed ? 'LOCKED DOWN' : 'OPENED'}!`);
    } else if (prompt.type === 'shelter_door') {
      this.shelterDoorOpen = !this.shelterDoorOpen;
      const dw = this.world.facilities.shelterDoorWall;
      const db = this.world.facilities.shelterDoorClosedBounds;
      if (this.shelterDoorOpen) {
        dw.minX = 0; dw.maxX = 0; dw.minY = 999; dw.maxY = 999; dw.minZ = 0; dw.maxZ = 0;
        this.health = Math.min(this.maxHealth, this.health + 25);
        this.oxygenPct = 100;
        this.showAlert('Blast Shelter opened · +25 HP Medical Triage applied!');
      } else {
        Object.assign(dw, db);
        this.showAlert('Emergency Blast Shelter Door SEALED!');
      }
      this.sound.playWrenchClang();
    } else if (prompt.type === 'build_spot' && prompt.extraId) {
      const slot = this.world.facilities.barrierSlots.find((b) => b.id === prompt.extraId);
      if (slot && !slot.built) {
        slot.built = true;
        slot.builtMesh.visible = true;
        slot.previewMesh.visible = false;
        Object.assign(slot.wallBox, slot.closedBounds);
        this.points += 35;
        this.sound.playWrenchClang();
        this.structural.logEvent('STRUCTURAL', 'info', `Constructed ${slot.label} (+35 pts).`);
        this.showAlert(`Constructed ${slot.label}! Flood protection active (+35 pts).`);
      }
    } else if (prompt.type === 'zipline') {
      this.grappleActive = false;
      this.onZipline = true;
      this.ziplineDirToOutpost = prompt.extraId === 'to_outpost';
      this.ziplineProgress = this.ziplineDirToOutpost ? 0 : 1;
      this.playerVel.set(0, 0, 0);
      this.sound.playValveGear();
      this.showAlert('Riding Canyon Zipline across Hydro Gorge! Press [Space] anytime to drop.');
    } else if (prompt.type === 'npc_c4' && prompt.targetIndex !== undefined) {
      if (this.botManager.defuseC4(prompt.targetIndex)) {
        this.points += 55;
        this.careerProfile.stats.raidsNeutralized++;
        this.persistCareer();
        this.sound.playPointChime();
        this.showAlert('C4 Explosive Defused cleanly! (+55 pts)');
      }
    } else if (prompt.type === 'scada_hack') {
      const isRaider =
        this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider';
      if (this.scadaHackActive) {
        if (!isRaider) {
          this.scadaHackActive = false;
          this.scadaHackRemaining = 0;
          this.scadaHackCooldown = 20;
          this.points += 65;
          this.careerProfile.stats.hacksThwarted++;
          this.persistCareer();
          this.mpClient.sendScadaHackCounter();
          this.sound.playPointChime();
          this.showAlert('SCADA HACK OVERRIDDEN! Spillway & EMV telemetry secured! (+65 pts)');
        } else {
          this.showAlert(`SCADA Breach already uploading (${Math.ceil(this.scadaHackRemaining)}s left)...`);
        }
      } else if (isRaider) {
        if (this.scadaHackCooldown > 0) {
          this.showAlert(`SCADA firewall cooling down (${Math.ceil(this.scadaHackCooldown)}s)`);
        } else {
          this.scadaHackActive = true;
          this.scadaHackRemaining = 15.0;
          this.scadaHackLocation = prompt.extraId || 'Main Control Room';
          this.mpClient.sendScadaHackStart(this.scadaHackLocation);
          this.sound.playElectricalTrip();
          this.pushRadio('SEC', 'INTRUSION-AI', `ALERT: SCADA Terminal Breach underway at ${this.scadaHackLocation}!`);
          this.showAlert(`SCADA HACK INITIATED at ${this.scadaHackLocation}! Complete in 15s to jam gates!`);
        }
      } else {
        this.showAlert('SCADA Core Secure — No active Raider intrusion detected.');
      }
    } else if (prompt.type === 'counter_hack') {
      this.scadaHackActive = false;
      this.scadaHackRemaining = 0;
      this.scadaHackCooldown = 20;
      this.points += 65;
      this.careerProfile.stats.hacksThwarted++;
      this.persistCareer();
      this.mpClient.sendScadaHackCounter();
      this.sound.playPointChime();
      this.showAlert('SCADA COUNTER-OVERRIDE COMPLETE! Breach neutralized! (+65 pts)');
    } else if (prompt.type === 'manual_seal_wheel') {
      const wIdx = prompt.targetIndex === 1 ? 1 : 0;
      this.manualWheelAnimTimers[wIdx] = 1.6;
      this.sound.playValveGear();
      // Mechanical handwheel operates physically even during digital SCADA lockout!
      this.hydro.level330.valves.forEach((v) => {
        v.manualOverride = true;
        v.targetOpening = 100;
        v.opening = Math.max(v.opening, 75);
      });
      this.waterLevel = Math.max(205, this.waterLevel - 18);
      if (this.breachActive || this.waterLevel >= this.safetyLevel - 10 || this.fractures.some((f) => f.active)) {
        this.triggerEmergencyDamSeal();
      } else {
        this.points += 40;
        this.persistCareer();
        this.showAlert(`Mechanical Gallery Handwheel #${wIdx + 1} turned — Pressure relief open (+40 pts)`);
      }
    } else if (prompt.type === 'spillway_gate' && prompt.targetIndex !== undefined) {
      const g = this.hydro.compositeDam.spillwayGates[prompt.targetIndex];
      if (g) {
        if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
          this.hydro.damageCompositeTarget('spillway_gate', prompt.targetIndex, 42);
          this.points += 20;
          this.sound.playExplosion();
          this.showAlert(`${g.label} hoist sabotaged! (+20 pts)`);
        } else if (g.jammed || g.sabotaged || g.health < 75) {
          this.hydro.repairCompositeTarget('spillway_gate', prompt.targetIndex, 55);
          this.points += 22;
          this.sound.playWrenchClang();
          this.showAlert(`${g.label} repaired & unjammed! (+22 pts)`);
        } else {
          g.targetOpening = g.targetOpening >= 90 ? 0 : g.targetOpening >= 45 ? 100 : 50;
          this.sound.playValveGear();
          this.showAlert(`${g.label} set to ${g.targetOpening}% opening!`);
        }
      }
    } else if (prompt.type === 'conduit_valve') {
      const c = this.hydro.compositeDam.conduit;
      if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
        this.hydro.damageCompositeTarget('conduit', 0, 40);
        this.points += 20;
        this.sound.playExplosion();
        this.showAlert('Conduit Outlet Valve sabotaged! (+20 pts)');
      } else if (c.jammed || c.outletHealth < 75 || c.conduitPipeHealth < 75) {
        this.hydro.repairCompositeTarget('conduit', 0, 55);
        this.points += 25;
        this.sound.playWrenchClang();
        this.showAlert('Conduit Intake, Pipe & Outlet Valve repaired! (+25 pts)');
      } else {
        c.outletValveOpening = c.outletValveOpening >= 90 ? 0 : c.outletValveOpening >= 45 ? 100 : 50;
        this.sound.playValveGear();
        this.showAlert(`Conduit Outlet Valve set to ${c.outletValveOpening}%!`);
      }
    } else if (prompt.type === 'aux_spillway') {
      if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
        this.hydro.damageCompositeTarget('aux_spillway', 0, 40);
        this.points += 20;
        this.sound.playExplosion();
        this.showAlert('Auxiliary Spillway weir obstructed! (+20 pts)');
      } else {
        this.hydro.repairCompositeTarget('aux_spillway', 0, 60);
        this.points += 25;
        this.sound.playWrenchClang();
        this.showAlert('Auxiliary Spillway cleared & concrete apron reinforced! (+25 pts)');
      }
    } else if (prompt.type === 'riprap_repair') {
      const zoneIdx = Math.max(
        0,
        this.hydro.compositeDam.riprapZones.findIndex((z) => z.id === prompt.extraId)
      );
      if (this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider') {
        this.hydro.damageCompositeTarget('riprap', zoneIdx, 35);
        this.points += 15;
        this.sound.playExplosion();
        this.showAlert('Erosion Riprap undermined! (+15 pts)');
      } else {
        const lbl = this.hydro.repairCompositeTarget('riprap', zoneIdx, 55);
        this.hydro.repairCompositeTarget('earthen', 0, 30);
        this.points += 24;
        this.sound.playWrenchClang();
        this.showAlert(`${lbl} armored with fresh granite riprap! (+24 pts)`);
      }
    } else if (prompt.type === 'vertical_gate' && prompt.targetIndex !== undefined) {
      const vg = this.hydro.largeDamWater.verticalLiftGates[prompt.targetIndex];
      if (vg) {
        if (vg.jammed || vg.health < 75) {
          this.hydro.repairLargeDamTarget('vertical_gate', prompt.targetIndex, 55);
          this.points += 22;
          this.sound.playWrenchClang();
          this.showAlert(`${vg.label} hoisting gantry repaired! (+22 pts)`);
        } else {
          vg.targetOpening = vg.targetOpening >= 90 ? 0 : vg.targetOpening >= 45 ? 100 : 50;
          this.sound.playValveGear();
          this.showAlert(`${vg.label} vertical lift set to ${vg.targetOpening}%!`);
        }
      }
    } else if (prompt.type === 'sluice_gate' && prompt.targetIndex !== undefined) {
      const sl = this.hydro.largeDamWater.sluiceOutlets[prompt.targetIndex];
      if (sl) {
        if (sl.jammed || sl.health < 75) {
          this.hydro.repairLargeDamTarget('sluice_gate', prompt.targetIndex, 55);
          this.points += 22;
          this.sound.playWrenchClang();
          this.showAlert(`${sl.label} hydraulic ram & seal repaired! (+22 pts)`);
        } else if (sl.sedimentLoadPct > 35 && !sl.sedimentFlushActive) {
          sl.sedimentFlushActive = true;
          sl.targetOpening = Math.max(sl.targetOpening, 65);
          this.sound.playValveGear();
          this.showAlert(`${sl.label} Sediment Flush activated! Discharging silt plume into Stilling Basin.`);
        } else {
          sl.targetOpening = sl.targetOpening >= 90 ? 0 : sl.targetOpening >= 45 ? 100 : 50;
          if (sl.targetOpening === 0) sl.sedimentFlushActive = false;
          this.sound.playValveGear();
          this.showAlert(`${sl.label} set to ${sl.targetOpening}% opening!`);
        }
      }
    } else if (prompt.type === 'outlet_works') {
      const ow = this.hydro.largeDamWater.outletWorks;
      if (ow.screenClogPct > 20 || ow.intakeScreenHealthPct < 85) {
        this.hydro.repairLargeDamTarget('intake_screen', 0, 55);
        this.points += 25;
        this.sound.playWrenchClang();
        this.showAlert('Outlet Works Trash-Rack Screens backwashed & cleared! (+25 pts)');
      } else {
        ow.irrigationValveTarget = ow.irrigationValveTarget >= 80 ? 25 : ow.irrigationValveTarget + 25;
        this.sound.playValveGear();
        this.showAlert(`Irrigation Distribution Canal valve set to ${ow.irrigationValveTarget}%!`);
      }
    }
    this.emitTelemetry();
  }

  private applyScadaBreachLockout(): void {
    this.scadaGatesJammedRemaining = 22.0;
    this.hydro.primaryDam.gates.forEach((g) => {
      g.jammed = true;
    });
    this.sound.playSirenWail();
    this.cinematicDirector.trigger('scada_breach', 'pip');
    this.structural.logEvent('SECURITY', 'critical', 'Raider SCADA Breach succeeded — Spillway & EMV controls locked for 22s!');
    this.showAlert('CRITICAL: RAIDER SCADA BREACH COMPLETE! Use Mechanical Handwheels in Gallery!');
  }

  public triggerManualDestructionSequence(): boolean {
    if (this.manualDestruction.active || this.disasterStage !== 'normal') {
      this.showAlert('Destruction sequence already active!');
      return false;
    }
    const started = this.manualDestruction.start();
    if (!started) return false;

    this.selfDestructUsed = true;
    this.sirenActive = true;
    this.lockdownGatesClosed = true;
    this.applyLockdownGatePhysics(true);

    // Raiders jam all 5 Primary Dam turbines (coasts smoothly down to JAMMED stop)
    this.hydro.primaryDam.turbines.forEach((pt) => {
      pt.active = false;
      pt.jammed = true;
      pt.health = 15;
    });
    this.hydro.primaryDam.alarmActive = true;
    this.waterLevel = Math.max(this.waterLevel, 252);
    this.hydro.primaryDam.upperReservoirLevel = Math.max(this.hydro.primaryDam.upperReservoirLevel, 102);

    this.sound.playExplosion();
    this.sound.playSirenWail();
    this.lastAnnouncement =
      'RAIDERS JAMMED PRIMARY DAM TURBINES! EVACUATE DAM · EVACUATE FACILITY · EMERGENCY LOCKDOWN · REACH EVACUATE BOATS!';
    this.pushRadio('PA', 'EMERGENCY COMMAND', this.lastAnnouncement);
    this.structural.logEvent(
      'SECURITY',
      'critical',
      'MANUAL DESTRUCTION SEQUENCE: Raiders jammed Primary Dam turbines! Water rising, holes forming, 30s countdown active.'
    );
    this.showAlert('RAIDERS JAMMED PRIMARY DAM TURBINES! 30s COUNTDOWN — REACH EVACUATION BOATS!');
    this.emitTelemetry();
    return true;
  }

  public triggerEmergencyDamSeal(): void {
    this.manualDestruction.reset();
    this.selfDestructUsed = false;
    this.breachActive = false;
    this.evacuationActive = false;
    this.sirenActive = false;
    this.lockdownGatesClosed = false;
    this.applyLockdownGatePhysics(false);
    this.disasterStage = 'normal';
    this.waterLevel = Math.min(this.waterLevel, 248);
    this.damIntegrity = Math.max(this.damIntegrity, 92);
    this.hydro.primaryDam.gates.forEach((g) => {
      g.jammed = false;
      g.targetOpening = 20;
    });
    this.hydro.primaryDam.turbines.forEach((pt) => {
      pt.active = true;
      pt.jammed = false;
      pt.health = 100;
    });
    this.clearAllFractures();
    this.hydro.grid.blackoutActive = false;
    this.hydro.grid.switchgearTripped = false;
    this.world.expansion.fireClusters.forEach((f) => {
      f.active = false;
      f.group.visible = false;
    });
    this.disasterDirector.activeDisasters = [];
    this.floodSurgeY = 0;
    this.world.waterMesh.position.y = 0;
    this.world.secondaryWaterMesh.position.y = 0;
    this.points += 180;
    this.careerProfile.stats.repairsCompleted++;
    this.persistCareer();
    this.sound.playPointChime();
    this.cinematicDirector.trigger('emergency_seal');
    this.structural.logEvent('STRUCTURAL', 'info', 'Emergency Dam Sealing executed — Basin stabilized & wall secured!');
    this.showAlert('EMERGENCY DAM SEALING EXECUTED! Basin stabilized & crest sealed! (+180 pts)');
    this.emitTelemetry();
  }

  public skipCinematic(): void {
    this.cinematicDirector.skip();
    this.emitTelemetry();
  }

  public dismissCinematic(): void {
    this.cinematicDirector.dismissCompletely();
    this.emitTelemetry();
  }

  public toggleCinematicPip(): void {
    this.cinematicDirector.toggleFlyoverPip();
    this.emitTelemetry();
  }

  public setCinematicPreference(pref: CinematicPreference): void {
    this.cinematicDirector.preference = pref;
    this.emitTelemetry();
  }

  public triggerCinematicEvent(kind: CinematicEventKind): void {
    if (kind === 'emergency_seal') {
      this.triggerEmergencyDamSeal();
      return;
    }
    const item = CINEMATIC_EVENT_CATALOG.find((c) => c.kind === kind);
    if (kind === 'breach_imminent') {
      this.waterLevel = Math.max(this.waterLevel, this.safetyLevel + 8);
    } else if (kind === 'dam_collapse') {
      this.damIntegrity = 0;
      this.waterLevel = Math.max(this.waterLevel, this.criticalLevel + 2);
    } else if (kind === 'scada_breach') {
      this.applyScadaBreachLockout();
      this.emitTelemetry();
      return;
    } else if (item?.mappedDisaster) {
      this.disasterDirector.triggerDisaster(item.mappedDisaster, 3, this.getDisasterCallbacks());
    }
    this.cinematicDirector.trigger(kind);
    this.emitTelemetry();
  }

  public setOnOpenTablet(cb: () => void): void {
    this.onOpenTabletCb = cb;
  }

  public useTabletAction(
    action: string,
    targetIdx = 0,
    extraValue?: number | string
  ): void {
    this.sound.resume();
    if (action === 'reset_career_stats') {
      this.careerProfile = resetCareerProfile();
      this.points = this.careerProfile.points;
      this.unlockedRoles = [...this.careerProfile.unlockedRoles];
      this.ownedPasses = [...this.careerProfile.ownedPasses];
      this.showAlert('Career Milestones & Stats reset cleanly.');
      this.emitTelemetry();
      return;
    }

    if (action === 'join_room' && typeof extraValue === 'string') {
      this.joinMultiplayerRoom(extraValue);
      return;
    }

    const isDamAdmin = this.role === 'admin_dam';
    const isSecAdmin = this.role === 'admin_security';

    let queuedCommandId: string | undefined;
    // Authoritative local RBAC guard (server independently re-validates every networked action)
    if (!this.isRemoteUpdate) {
      const check = validateTabletCommand({
        role: this.role,
        sessionValid: !this.tabletManager.isSessionRevoked(this.tabletManager.getSession().sessionId),
        action,
        scadaJammed: this.scadaGatesJammedRemaining > 0,
        targetIdx,
        extraValue,
      });
      if (!check.allowed) {
        this.tabletManager.recordAudit({
          action,
          category: 'security',
          outcome: 'denied',
          detail: check.reason,
          source: 'local',
        });
        this.tabletManager.dispatchFeedback('deny');
        this.showAlert(check.reason);
        return;
      }
      const queued = this.tabletManager.enqueueCommand({
        action,
        targetIdx,
        extraValue,
        online: this.mpConnected,
        scadaJammed: this.scadaGatesJammedRemaining > 0,
      });
      if (!queued.accepted) {
        if (queued.command.reason) this.showAlert(queued.command.reason);
        return;
      }
      queuedCommandId = queued.command.commandId;
      if (this.mpConnected && (action === 'emv_set' || action === 'primary_gate_set')) {
        this.mpClient.sendTabletCommand({
          commandId: queuedCommandId,
          action,
          targetIdx,
          extraValue,
          roleSessionId: this.tabletManager.getSession().sessionId,
        });
      }
    }

    if (
      this.scadaGatesJammedRemaining > 0 &&
      !isDamAdmin &&
      (action === 'primary_turbine_toggle' || action === 'emv_set' || action === 'primary_gate_set')
    ) {
      this.showAlert(`SCADA LOCKED BY RAIDER BREACH (${Math.ceil(this.scadaGatesJammedRemaining)}s remaining)!`);
      return;
    }

    if (action === 'primary_turbine_toggle') {
      const pt = this.hydro.primaryDam.turbines[targetIdx];
      if (!pt) return;
      pt.active = typeof extraValue === 'boolean' ? extraValue : !pt.active;
      if (pt.active && pt.health <= 20) pt.health = 65;
      if (pt.active) pt.jammed = false;
      pt.status = pt.jammed || pt.health <= 20
        ? 'JAMMED'
        : pt.active
        ? (pt.rpmRatio ?? 0) >= 0.995 ? 'RUNNING' : 'RESTARTING'
        : (pt.rpmRatio ?? 1) > 0.005 ? 'SHUTTING_DOWN' : 'STOPPED';
      if (!this.isRemoteUpdate) {
        this.mpClient.sendTabletCommand({
          commandId: queuedCommandId,
          action: 'primary_turbine_toggle',
          targetIdx,
          extraValue: pt.active,
          roleSessionId: this.tabletManager.getSession().sessionId,
        });
      }
      this.sound.playWrenchClang();
      this.showAlert(`Primary Dam Turbine PT-${pt.id} switched ${pt.active ? 'ON' : 'OFF'}!`);
    } else if (action === 'toggle_turbine') {
      const tb = this.turbines[targetIdx];
      if (!tb) return;
      if (!isDamAdmin && !this.isRemoteUpdate && this.tabletTurbineCooldown > 0) {
        this.showAlert(`Turbine switch recharging (${Math.ceil(this.tabletTurbineCooldown)}s)`);
        return;
      }
      tb.active = typeof extraValue === 'boolean' ? extraValue : !tb.active;
      if (tb.active && tb.health <= 20) tb.health = 50;
      if (tb.active) tb.jammed = false;
      tb.status = tb.jammed || tb.health <= 20
        ? 'JAMMED'
        : tb.active
        ? (tb.rpmRatio ?? 0) >= 0.995 ? 'RUNNING' : 'RESTARTING'
        : (tb.rpmRatio ?? 1) > 0.005 ? 'SHUTTING_DOWN' : 'STOPPED';
      if (!isDamAdmin && !this.isRemoteUpdate) this.tabletTurbineCooldown = 12;
      if (!this.isRemoteUpdate) {
        this.mpClient.sendTabletCommand({
          commandId: queuedCommandId,
          action: 'toggle_turbine',
          targetIdx,
          extraValue: tb.active,
          roleSessionId: this.tabletManager.getSession().sessionId,
        });
      }
      this.sound.playWrenchClang();
      this.showAlert(`Turbine ${tb.id} switched ${tb.active ? 'ON' : 'OFF'}!`);
    } else if (action === 'pulse_turbine') {
      const tb = this.turbines[targetIdx];
      if (!tb) return;
      if (!isDamAdmin && this.tabletTurbineCooldown > 0) {
        this.showAlert(`Turbine remote pulse on cooldown (${Math.ceil(this.tabletTurbineCooldown)}s)`);
        return;
      }
      if (isDamAdmin) {
        tb.health = 100;
        tb.active = true;
        tb.jammed = false;
        tb.underAttack = false;
        this.showAlert(`ADMIN OVERRIDE: Turbine ${tb.id} restored to 100%!`);
      } else {
        tb.health = Math.min(75, tb.health + 15);
        tb.active = tb.health > 20;
        if (tb.health > 20) tb.jammed = false;
        this.tabletTurbineCooldown = 20;
        this.showAlert(`Tablet Pulse: Turbine ${tb.id} boosted to ${Math.round(tb.health)}% (Wrench needed for 100%)`);
      }
      this.sound.playWrenchClang();
    } else if (action === 'reboot_turret') {
      const tr = this.turrets[targetIdx];
      if (!tr) return;
      if (!isDamAdmin && !isSecAdmin && this.tabletTurretCooldown > 0) {
        this.showAlert(`Turret uplink on cooldown (${Math.ceil(this.tabletTurretCooldown)}s)`);
        return;
      }
      if (isDamAdmin || isSecAdmin) {
        tr.health = 100;
        tr.active = true;
        this.showAlert(`ADMIN COMMAND: ${tr.label} overcharged online!`);
      } else {
        tr.health = Math.min(70, tr.health + 25);
        tr.active = tr.health > 25;
        this.tabletTurretCooldown = 25;
        this.showAlert(`Tablet Reboot: ${tr.label} online at ${Math.round(tr.health)}%`);
      }
      this.sound.playPointChime();
    } else if (action === 'admin_repair_all' && isDamAdmin) {
      this.manualDestruction.reset();
      this.damIntegrity = 100;
      this.breachActive = false;
      this.disasterStage = 'normal';
      this.evacuationActive = false;
      this.selfDestructUsed = false;
      this.nukeUsed = false;
      this.sirenActive = false;
      this.lockdownGatesClosed = false;
      this.applyLockdownGatePhysics(false);
      this.reconstructionProgress = 0;
      this.reconstructionPhaseLabel = 'IDLE';
      this.impactStatusText = null;
      this.reconstructionManager.reset();
      this.structural.reset();
      this.clearAllFractures();
      this.waterLevel = Math.min(this.waterLevel, 240);
      this.floodSurgeY = 0;
      this.world.waterMesh.position.y = 0;
      this.world.secondaryWaterMesh.position.y = 0;
      this.world.damCenterBreakGroup.visible = true;
      this.world.damCenterBreakGroup.scale.set(1, 1, 1);
      this.world.damCenterWallBox.minY = 0;
      this.world.damCenterWallBox.maxY = 70;
      for (const pw of this.world.damCenterParapetWallBoxes) {
        pw.minY = 70.2;
        pw.maxY = 71.8;
      }
      this.world.bigHoleGroup.visible = false;
      this.world.bigHoleGroup.scale.set(1, 1, 1);
      this.world.tidalWaveMesh.visible = false;
      this.world.craneGroup.rotation.y = 0;
      this.world.breachDebrisPool.forEach((d) => {
        d.mesh.visible = false;
        d.mesh.scale.setScalar(1);
      });
      this.world.breachMistSprites.forEach((sp) => (sp.visible = false));
      this.world.waveCrestSprites.forEach((sp) => (sp.visible = false));
      this.hydro.reset();
      this.disasterDirector.reset(this.hydro.difficulty);
      this.world.expansion.landslideGroup.visible = false;
      this.world.expansion.pipeRuptureGroup.visible = false;
      this.world.expansion.fireClusters.forEach((f) => {
        f.active = false;
        f.group.visible = false;
      });
      this.world.expansion.underwaterLeaks.forEach((l) => {
        l.active = false;
        l.group.visible = false;
      });
      this.turbines.forEach((t) => {
        t.health = 100;
        t.active = true;
        t.underAttack = false;
      });
      this.turrets.forEach((tr) => {
        tr.health = 100;
        tr.active = true;
      });
      this.hydro.repairCompositeTarget('all');
      this.sound.playPointChime();
      this.showAlert('ADMIN DAM OVERRIDE: Both Dams, Composite Spillways, Switchyard, Pumps & Treatment Restored!');
    } else if (action === 'admin_water_up' && isDamAdmin) {
      this.waterLevel = Math.min(this.criticalLevel + 10, this.waterLevel + 35);
      this.showAlert(`ADMIN: Secondary Dam Water Level raised to ${Math.round(this.waterLevel)}`);
    } else if (action === 'admin_water_down' && isDamAdmin) {
      this.waterLevel = Math.max(125, this.waterLevel - 40);
      this.showAlert(`ADMIN: Secondary Dam Water Level drained to ${Math.round(this.waterLevel)}`);
    } else if (action === 'primary_gate_set') {
      const g = this.hydro.primaryDam.gates[targetIdx];
      if (g) {
        g.targetOpening = THREE.MathUtils.clamp(Number(extraValue ?? (g.targetOpening > 50 ? 0 : 100)), 0, 100);
        g.jammed = false;
        this.sound.playValveGear();
      }
    } else if (action === 'primary_toggle_auto') {
      this.hydro.primaryDam.autoSpillway = !this.hydro.primaryDam.autoSpillway;
      this.sound.playPointChime();
    } else if (action === 'emv_set') {
      const v = this.hydro.level330.valves[targetIdx];
      if (v) {
        v.manualOverride = true;
        v.targetOpening = THREE.MathUtils.clamp(Number(extraValue ?? (v.targetOpening > 50 ? 0 : 100)), 0, 100);
        this.sound.playValveGear();
      }
    } else if (action === 'emv_auto_toggle') {
      this.hydro.level330.autoEnabled = !this.hydro.level330.autoEnabled;
      this.hydro.level330.valves.forEach((v) => {
        v.manualOverride = false;
      });
      this.sound.playPointChime();
    } else if (action === 'emv_ack_alarm') {
      this.hydro.level330.alarmAcknowledged = true;
      this.sound.playPointChime();
    } else if (action === 'emv_threshold') {
      this.hydro.level330.resetThreshold = THREE.MathUtils.clamp(Number(extraValue ?? 312), 260, 326);
    } else if (action === 'pump_toggle') {
      const p = this.hydro.pumps[targetIdx];
      if (p) {
        p.running = !p.running;
        if (p.fault) {
          p.fault = false;
          p.health = 100;
        }
        this.sound.playPointChime();
      }
    } else if (action === 'treatment_toggle') {
      this.hydro.treatment.active = !this.hydro.treatment.active;
      this.sound.playPointChime();
    } else if (action === 'treatment_repair') {
      this.hydro.treatment.screeningHealth = 100;
      this.hydro.treatment.disinfectionActive = true;
      this.hydro.treatment.fault = false;
      this.sound.playWrenchClang();
    } else if (action === 'grid_reset_breaker') {
      this.hydro.grid.switchgearTripped = false;
      this.hydro.grid.blackoutActive = false;
      this.hydro.grid.transformers.forEach((tx) => {
        if (!tx.onFire) {
          tx.tripped = false;
          tx.health = 100;
          tx.tempC = 48;
        }
      });
      this.sound.playPointChime();
      this.showAlert('Grid Switchgear & Transformers reset.');
    } else if (action === 'grid_toggle_diesel') {
      this.hydro.grid.dieselBackupActive = !this.hydro.grid.dieselBackupActive;
      this.sound.playPointChime();
    } else if (action === 'set_difficulty' && typeof extraValue === 'string') {
      const diff = extraValue as DifficultyMode;
      this.hydro.difficulty = diff;
      this.disasterDirector.setDifficulty(diff);
      this.sound.playPointChime();
      this.showAlert(`Operations Difficulty set to ${diff.toUpperCase()}.`);
    } else if (action === 'trigger_manual_destruction') {
      this.triggerManualDestructionSequence();
    } else if (action === 'trigger_disaster' && typeof extraValue === 'string') {
      if (extraValue === 'structural_collapse') {
        this.triggerManualDestructionSequence();
      } else {
        this.disasterDirector.triggerDisaster(extraValue as DisasterType, targetIdx || 2, this.getDisasterCallbacks());
      }
    } else if (action === 'rov_toggle') {
      this.rovDeployed = true;
      this.rovPiloting = !this.rovPiloting;
      this.inVehicle = false;
      this.sound.playSonarPing();
    } else if (action === 'rov_sonar') {
      this.rovSonarTimer = 2.0;
      this.sound.playSonarPing();
    } else if (action === 'teleport_sector' && typeof extraValue === 'string') {
      this.inVehicle = false;
      this.activeVehicle = null;
      this.rovPiloting = false;
      this.activeCctvId = null;
      this.playerVel.set(0, 0, 0);
      if (extraValue === 'primary_dam') this.playerPos.set(45, 88.2, -400);
      else if (extraValue === 'emv_tunnel') this.playerPos.set(54.5, 2.2, -3);
      else if (extraValue === 'switchyard') this.playerPos.set(74, 8.2, -15);
      else if (extraValue === 'treatment') this.playerPos.set(74.5, 8.2, 46);
      else if (extraValue === 'main_control') this.playerPos.set(-20, 8.2, -23.5);
      else if (extraValue === 'medical') this.playerPos.set(16, 8.2, 23.5);
      else if (extraValue === 'security') this.playerPos.set(44, 8.2, 22);
      else if (extraValue === 'workshop') this.playerPos.set(90, 8.2, 22);
      else if (extraValue === 'atv') {
        this.boardVehicle('atv');
      } else if (extraValue === 'helicopter') {
        this.boardVehicle('helicopter');
      } else if (extraValue === 'cobra_primary') {
        this.boardVehicle('cobra_primary');
      } else if (extraValue === 'voraxis_nest_gate') {
        this.playerPos.set(-43, 100.8, -826);
        this.cameraYaw = -0.52;
        this.cameraPitch = 0.08;
        this.playerYaw = this.cameraYaw + Math.PI;
      } else if (extraValue === 'submarine') {
        this.boardVehicle('submarine');
      } else if (extraValue === 'submarine_deep') {
        this.boardVehicle('submarine_deep');
      } else if (extraValue === 'submarine_secondary') {
        this.boardVehicle('submarine_secondary');
      } else if (extraValue === 'boat') {
        this.boardVehicle('boat');
      } else if (extraValue === 'boat_primary') {
        this.boardVehicle('boat_primary');
      } else if (extraValue === 'boat_deep_lake') {
        this.boardVehicle('boat_deep_lake');
      } else if (extraValue === 'boat_ocean') {
        this.boardVehicle('boat_ocean');
      } else if (extraValue === 'excavator') {
        this.boardVehicle('excavator');
      } else if (extraValue === 'morning_glory') {
        this.playerPos.set(-96, 70.3, -41);
      } else if (extraValue === 'morning_glory_outlet') {
        this.playerPos.set(-80, 12.2, 8);
      }
      this.snapCameraNextFrame = true;
      this.sound.playPointChime();
      this.showAlert(`Dispatched to ${this.world.getLocationName(this.playerPos.x, this.playerPos.y, this.playerPos.z)}!`);
    } else if (action === 'set_game_mode' && typeof extraValue === 'string') {
      this.setGameMode(extraValue as GameModeId);
    } else if (action === 'set_viz_mode' && typeof extraValue === 'string') {
      this.setVisualizationMode(extraValue as VisualizationMode);
    } else if (action === 'set_spillway_inspection' && typeof extraValue === 'string') {
      this.setSpillwayInspectionMode(extraValue as SpillwayInspectionMode);
    } else if (action === 'open_primary_inflow_test') {
      this.hydro.primaryDam.turbines.forEach((t) => {
        t.active = true;
      });
      this.hydro.primaryDam.lakeIntakeValvesOpen = [true, true, true];
      this.hydro.primaryDam.gorgeBypassTarget = 100;
      this.sound.playValveGear();
      this.showAlert('Primary Dam 5 Turbines & Siphon opened 100% to feed Primary Reservoir!');
    } else if (action === 'composite_gate_set') {
      const g = this.hydro.compositeDam.spillwayGates[targetIdx];
      if (g) {
        g.targetOpening = THREE.MathUtils.clamp(Number(extraValue ?? (g.targetOpening > 50 ? 0 : 100)), 0, 100);
        g.jammed = false;
        this.sound.playValveGear();
      }
    } else if (action === 'composite_gate_toggle_auto') {
      const anyOpen = this.hydro.compositeDam.spillwayGates.some((g) => g.targetOpening > 20);
      const nextTarget = anyOpen ? 0 : 75;
      this.hydro.compositeDam.spillwayGates.forEach((g) => {
        g.jammed = false;
        g.targetOpening = nextTarget;
      });
      this.sound.playPointChime();
    } else if (action === 'composite_conduit_set') {
      this.hydro.compositeDam.conduit.outletValveTarget = THREE.MathUtils.clamp(
        Number(extraValue ?? (this.hydro.compositeDam.conduit.outletValveTarget > 50 ? 0 : 100)),
        0,
        100
      );
      this.hydro.compositeDam.conduit.jammed = false;
      this.sound.playValveGear();
    } else if (action === 'composite_repair_all') {
      this.hydro.repairCompositeTarget('all');
      this.sound.playWrenchClang();
      this.showAlert('All Composite Dam Spillway Gates, Conduit & Riprap repaired to 100%!');
    } else if (action === 'composite_repair_target' && typeof extraValue === 'string') {
      const lbl = this.hydro.repairCompositeTarget(
        extraValue as 'spillway_gate' | 'conduit' | 'aux_spillway' | 'riprap' | 'earthen',
        targetIdx,
        55
      );
      this.sound.playWrenchClang();
      this.showAlert(`${lbl} reinforced!`);
    } else if (action === 'dispatch_ocean_habitat' && typeof extraValue === 'string') {
      const hab = OCEAN_HABITATS.find((h) => h.id === (extraValue as OceanHabitatId)) ?? OCEAN_HABITATS[0];
      this.oceanExpeditionActive = true;
      this.rovPiloting = false;
      this.boardVehicle('submarine');
      const subState = this.vehicleStates.submarine;
      subState.pos.set(hab.center[0], hab.center[1], hab.center[2]);
      this.playerPos.set(hab.center[0], hab.center[1] + 0.4, hab.center[2]);
      this.sound.playSonarPing();
      this.showAlert(`Ocean Submarine deployed to ${hab.name} (${hab.depthRangeM[0]}-${hab.depthRangeM[1]}m)!`);
    } else if (action === 'exit_ocean_expedition') {
      this.oceanExpeditionActive = false;
      this.inVehicle = false;
      this.activeVehicle = null;
      this.isSwimming = false;
      this.inConduitPipe = null;
      this.vehicleStates.submarine.pos.set(-36, 48, -112);
      this.playerPos.set(-20, 8.2, -23.5);
      this.playerVel.set(0, 0, 0);
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.visible = true;
      this.sound.playPointChime();
      this.showAlert('Ocean Expedition concluded — Returned to Main Control Deck.');
    } else if (action === 'vertical_gate_set') {
      const vg = this.hydro.largeDamWater.verticalLiftGates[targetIdx];
      if (vg) {
        vg.targetOpening = THREE.MathUtils.clamp(Number(extraValue ?? (vg.targetOpening > 50 ? 0 : 100)), 0, 100);
        vg.jammed = false;
        this.sound.playValveGear();
      }
    } else if (action === 'sluice_gate_set') {
      const sl = this.hydro.largeDamWater.sluiceOutlets[targetIdx];
      if (sl) {
        sl.targetOpening = THREE.MathUtils.clamp(Number(extraValue ?? (sl.targetOpening > 50 ? 0 : 100)), 0, 100);
        sl.jammed = false;
        if (sl.targetOpening <= 5) sl.sedimentFlushActive = false;
        this.sound.playValveGear();
      }
    } else if (action === 'sluice_flush_toggle') {
      const sl = this.hydro.largeDamWater.sluiceOutlets[targetIdx];
      if (sl) {
        sl.sedimentFlushActive = !sl.sedimentFlushActive;
        if (sl.sedimentFlushActive) {
          sl.targetOpening = Math.max(sl.targetOpening, 70);
          sl.jammed = false;
          this.showAlert(`${sl.label} Sediment Flush ACTIVE — discharging silt into Stilling Basin.`);
        }
        this.sound.playValveGear();
      }
    } else if (action === 'outlet_irrigation_set') {
      this.hydro.largeDamWater.outletWorks.irrigationValveTarget = THREE.MathUtils.clamp(
        Number(extraValue ?? 45),
        0,
        100
      );
      this.sound.playValveGear();
    } else if (action === 'outlet_secondary_set') {
      this.hydro.largeDamWater.outletWorks.secondaryFeedValveTarget = THREE.MathUtils.clamp(
        Number(extraValue ?? 25),
        0,
        100
      );
      this.sound.playValveGear();
    } else if (action === 'outlet_clean_screens') {
      this.hydro.repairLargeDamTarget('intake_screen', 0, 60);
      this.sound.playWrenchClang();
      this.showAlert('Outlet Works Intake Trash-Rack Screens backwashed & cleared!');
    } else if (action === 'large_dam_repair_all') {
      this.hydro.repairLargeDamTarget('all');
      this.hydro.repairCompositeTarget('all');
      this.sound.playWrenchClang();
      this.showAlert('All Spillway Gates, Sluice Outlets & Intake Screens restored to 100%!');
    } else if (action === 'set_cctv') {
      this.activeCctvId = targetIdx > 0 ? targetIdx : null;
      this.sound.playRadioBleep();
    } else if (action === 'repair_section' && typeof extraValue === 'string') {
      const s = this.structural.repairSection(extraValue as StructuralSectionId, 45);
      if (s) {
        this.sound.playWrenchClang();
        this.showAlert(`Structural Crew reinforced ${s.name} -> ${Math.round(s.structuralIntegrity)}%`);
      }
    } else if (action === 'toggle_siren') {
      this.sirenActive = !this.sirenActive;
      if (this.sirenActive) this.sound.playSirenWail();
      this.pushRadio('PA', 'COMMAND', `Emergency Sirens ${this.sirenActive ? 'ACTIVATED' : 'SILENCED'}.`);
    } else if (action === 'toggle_lockdown') {
      this.lockdownGatesClosed = !this.lockdownGatesClosed;
      this.applyLockdownGatePhysics(this.lockdownGatesClosed);
      this.sound.playWrenchClang();
      this.pushRadio('SEC', 'COMMAND', `Facility Security Lockdown ${this.lockdownGatesClosed ? 'ENGAGED' : 'CLEARED'}.`);
    } else if (action === 'broadcast_pa' && typeof extraValue === 'string') {
      this.lastAnnouncement = extraValue;
      this.sound.playRadioBleep();
      this.pushRadio('PA', 'PA-SYSTEM', extraValue);
      this.showAlert(`PA BROADCAST: ${extraValue}`);
    } else if (action === 'set_time_of_day' && typeof extraValue === 'string') {
      this.updateGraphicsSettings({ ...this.graphics, timeOfDay: extraValue as TimeOfDay });
      this.showAlert(`Weather / Time set to ${extraValue.toUpperCase()}.`);
    } else if (action === 'toggle_rain') {
      this.updateGraphicsSettings({ ...this.graphics, rainEnabled: !this.graphics.rainEnabled });
    } else if (action === 'build_barrier' && typeof extraValue === 'string') {
      const slot = this.world.facilities.barrierSlots.find((b) => b.id === extraValue);
      if (slot && !slot.built) {
        slot.built = true;
        slot.builtMesh.visible = true;
        slot.previewMesh.visible = false;
        Object.assign(slot.wallBox, slot.closedBounds);
        this.sound.playWrenchClang();
        this.showAlert(`Constructed ${slot.label}!`);
      }
    } else if (action === 'board_vehicle' && typeof extraValue === 'string') {
      this.boardVehicle(extraValue as VehicleType);
    } else if (action === 'clear_all_disasters') {
      this.disasterDirector.reset(this.hydro.difficulty);
      this.sirenActive = false;
      this.cinematicDirector.clearEscape();
      this.structural.logEvent('DISASTER', 'info', 'All active disasters cleared by Command Center.');
      this.showAlert('All active disasters cleared.');
    } else if (action === 'trigger_cinematic_event' && typeof extraValue === 'string') {
      this.triggerCinematicEvent(extraValue as CinematicEventKind);
      return;
    } else if (action === 'set_cinematic_pref' && typeof extraValue === 'string') {
      this.setCinematicPreference(extraValue as CinematicPreference);
      return;
    } else if (action === 'emergency_seal_dam') {
      this.triggerEmergencyDamSeal();
      return;
    } else if (action === 'save_aquatic_eco') {
      const data = this.fortyCreatures.serialize();
      saveAquaticEcosystemState(data);
      this.lastAquaticSaveIso = data.savedAtIso;
      this.sound.playPointChime();
      this.showAlert('Saved all 40 aquatic creatures across Deep Lake, Primary & Secondary Reservoirs!');
    } else if (action === 'reset_aquatic_eco') {
      clearAquaticEcosystemSave();
      this.fortyCreatures.resetToInitialHabitats();
      this.lastAquaticSaveIso = null;
      this.sound.playPointChime();
      this.showAlert('Restored all 40 creatures to initial isolated zone habitats.');
    } else if (action === 'dive_deep_lake') {
      this.oceanExpeditionActive = false;
      this.rovPiloting = false;
      this.activeCctvId = null;
      if (!this.inVehicle || this.activeVehicle !== 'submarine_deep') {
        this.boardVehicle('submarine_deep');
      }
      this.vehicleStates.submarine_deep.pos.set(-14, 72, -492);
      this.vehicleStates.submarine_deep.yaw = Math.PI;
      this.playerPos.set(-14, 72.4, -492);
      this.sound.playSonarPing();
      this.showAlert('Deep Lake Bathyscaphe deployed (9 Abyssal Giants · 400–820m)! [Shift/Down] Dive · [Space/Up] Ascend');
    } else if (action === 'dive_primary_pods') {
      this.oceanExpeditionActive = false;
      this.rovPiloting = false;
      this.activeCctvId = null;
      if (!this.inVehicle || this.activeVehicle !== 'submarine') {
        this.boardVehicle('submarine');
      }
      this.vehicleStates.submarine.pos.set(8, 38, -146);
      this.vehicleStates.submarine.yaw = 0;
      this.playerPos.set(8, 38.4, -146);
      this.sound.playSonarPing();
      this.showAlert('Primary Submarine deployed to Reservoir Pods (21 Creatures · Alpha/Beta/Gamma Pods)!');
    } else if (action === 'dive_secondary_pack') {
      this.oceanExpeditionActive = false;
      this.rovPiloting = false;
      this.activeCctvId = null;
      if (!this.inVehicle || this.activeVehicle !== 'submarine_secondary') {
        this.boardVehicle('submarine_secondary');
      }
      this.vehicleStates.submarine_secondary.pos.set(-34, -2.0, 82);
      this.vehicleStates.submarine_secondary.yaw = 0;
      this.playerPos.set(-34, -1.6, 82);
      this.sound.playSonarPing();
      this.showAlert('Secondary Reservoir Micro-Sub deployed (10 Littoral Pack-Hunters · Press [E] anytime for Scuba dive)!');
    } else if (action === 'toggle_vision_mode') {
      this.toggleAquaticVisionMode();
    } else if (action === 'tiamat_acoustic_test') {
      this.tiamatAcousticBoost = true;
      this.sound.playTiamatInfrasound(6.8, 0.85);
      this.showAlert('Acoustic Resonance Test Triggered near Deep Gorge Intakes — Monitoring Tiamat-Prime Response!');
    } else if (action === 'toggle_facility_light' && typeof extraValue === 'string') {
      if (extraValue === 'ALL_ON' || extraValue === 'ALL_OFF') {
        const turnOn = extraValue === 'ALL_ON';
        for (const lz of this.world.facilitiesBundle.lights) {
          lz.lightsOn = turnOn;
          lz.fixtureMat.color.setHex(turnOn ? lz.lightColor : 0x1e293b);
          if (lz.switchIndicatorMat) lz.switchIndicatorMat.color.setHex(turnOn ? 0x22c55e : 0xef4444);
        }
        this.facilitiesCacheDirty = true;
        this.sound.playRadioBleep();
        this.showAlert(`All ${this.world.facilitiesBundle.lights.length} facility lighting zones switched ${turnOn ? 'ON' : 'OFF'}.`);
      } else {
        const lz = this.world.facilitiesBundle.lights.find((l) => l.id === extraValue);
        if (lz) {
          lz.lightsOn = !lz.lightsOn;
          lz.fixtureMat.color.setHex(lz.lightsOn ? lz.lightColor : 0x1e293b);
          if (lz.switchIndicatorMat) lz.switchIndicatorMat.color.setHex(lz.lightsOn ? 0x22c55e : 0xef4444);
          this.facilitiesCacheDirty = true;
          this.sound.playRadioBleep();
        }
      }
    } else if (action === 'toggle_garage_door') {
      const gd =
        typeof extraValue === 'string'
          ? this.world.facilitiesBundle.garageDoors.find((g) => g.id === extraValue)
          : this.world.facilitiesBundle.garageDoors[targetIdx];
      if (gd) {
        gd.isOpen = !gd.isOpen;
        Object.assign(
          gd.wallBox,
          gd.isOpen
            ? { minX: 0, maxX: 0, minY: 999, maxY: 999, minZ: 0, maxZ: 0 }
            : gd.closedBounds
        );
        if (gd.statusMat) gd.statusMat.color.setHex(gd.isOpen ? 0x22c55e : 0xf59e0b);
        this.facilitiesCacheDirty = true;
        this.sound.playWrenchClang();
      }
    } else if (action === 'teleport_facility' && typeof extraValue === 'string') {
      const rec = this.world.facilitiesBundle.records.find((r) => r.id === extraValue);
      if (rec) {
        this.inVehicle = false;
        this.activeVehicle = null;
        this.rovPiloting = false;
        this.activeCctvId = null;
        this.playerVel.set(0, 0, 0);
        this.playerPos.set(rec.teleportPos.x, rec.teleportPos.y, rec.teleportPos.z);
        this.snapCameraNextFrame = true;
        this.sound.playPointChime();
        this.showAlert(`Arrived at ${rec.name}!`);
      }
    } else if (
      (action === 'relocate_building' ||
        action === 'rotate_building' ||
        action === 'scale_building' ||
        action === 'reset_building') &&
      typeof extraValue === 'string'
    ) {
      let buildingId = extraValue;
      let parsed: { id?: string; x?: number; z?: number; rotDeg?: number; scale?: number } | null = null;
      if (extraValue.startsWith('{')) {
        try {
          parsed = JSON.parse(extraValue);
          if (parsed?.id) buildingId = parsed.id;
        } catch {
          parsed = null;
        }
      }
      const rb = this.world.facilitiesBundle.relocatables.find((r) => r.id === buildingId);
      if (!rb) {
        this.relocateFeedback = `Building "${buildingId}" not found.`;
      } else {
        const cur = rb.currentTransform;
        let nextX = parsed?.x ?? cur.x;
        let nextZ = parsed?.z ?? cur.z;
        let nextRot = parsed?.rotDeg ?? cur.rotDeg;
        let nextScale = parsed?.scale ?? cur.scale;

        if (action === 'rotate_building' && parsed?.rotDeg === undefined) {
          nextRot = (cur.rotDeg + 90) % 360;
        } else if (action === 'reset_building') {
          nextX = rb.defaultTransform.x;
          nextZ = rb.defaultTransform.z;
          nextRot = rb.defaultTransform.rotDeg;
          nextScale = rb.defaultTransform.scale;
        }

        const res = validateAndApplyRelocation(
          this.world.facilitiesBundle.relocatables,
          this.world.facilitiesBundle.records,
          rb.id,
          nextX,
          nextZ,
          nextRot,
          nextScale,
          this.world.getTerrainHeight
        );

        if (res.ok) {
          if (rb.id === 'prim_garage') {
            this.syncPrimaryGarageBayAnchors(rb);
          }
          this.facilitiesCacheDirty = true;
          this.relocatablesCacheDirty = true;
          this.relocateFeedback = `${rb.name} moved to X:${Math.round(nextX)} Z:${Math.round(nextZ)} (${Math.round(nextRot)}°, ${nextScale.toFixed(2)}x)`;
          this.sound.playPointChime();
          this.showAlert(this.relocateFeedback);
        } else {
          this.relocateFeedback = res.reason ?? 'Relocation blocked by no-build clearance!';
          this.sound.playRadioBleep();
          this.showAlert(this.relocateFeedback);
        }
      }
    } else if (action === 'trigger_voraxis_ability' && typeof extraValue === 'string') {
      this.triggerVoraxisAbility(extraValue as VoraxisAbilityId);
    } else if (action === 'toggle_voraxis_tracker') {
      this.toggleVoraxisTracker();
      return;
    } else if (action === 'ecosystem_scan_species' && typeof extraValue === 'string') {
      const ok = this.primordialEcosystem.scanSpecies(extraValue);
      if (ok) {
        this.sound.playSonarPing();
        this.showAlert('SPECIES RECORD LOGGED IN VORAXIS ECOSYSTEM ARCHIVE');
      }
    } else if (action === 'ecosystem_survey_habitat' && typeof extraValue === 'string') {
      const count = this.primordialEcosystem.surveyHabitat(extraValue as EcosystemHabitatId, 5);
      this.sound.playSonarPing();
      this.showAlert(
        count > 0
          ? `HABITAT PULSE SURVEY: ${count} NEW SPECIES CATALOGUED`
          : 'HABITAT TELEMETRY REFRESHED'
      );
    } else if (action === 'ecosystem_disturbance' && typeof extraValue === 'string') {
      const [habId, kind] = extraValue.split(':') as [
        EcosystemHabitatId,
        'geothermal_surge' | 'oxygen_drop' | 'water_contamination' | 'calm_stabilize',
      ];
      if (habId && kind) {
        this.primordialEcosystem.triggerHabitatDisturbance(habId, kind);
        this.sound.playRadioBleep();
        this.showAlert(
          kind === 'calm_stabilize'
            ? `ECOSYSTEM STABILIZED: ${habId.replace(/_/g, ' ').toUpperCase()}`
            : `ENVIRONMENTAL TEST ACTIVE: ${kind.replace(/_/g, ' ').toUpperCase()}`
        );
      }
    }
    this.emitTelemetry();
  }

  private syncPrimaryGarageBayAnchors(rb: DamWorld['facilitiesBundle']['relocatables'][number]): void {
    const t = rb.currentTransform;
    const rad = (t.rotDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const toWorldXZ = (lx: number, lz: number) => ({
      x: t.x + lx * t.scale * cos + lz * t.scale * sin,
      z: t.z - lx * t.scale * sin + lz * t.scale * cos,
    });
    const bayLocalXs = [-2.8, 2.8];
    for (let i = 0; i < 2; i++) {
      const id = `prim_garage_bay_${i + 1}`;
      const gd = this.world.facilitiesBundle.garageDoors.find((g) => g.id === id);
      const c = toWorldXZ(bayLocalXs[i], 10.25);
      const ip = toWorldXZ(bayLocalXs[i], 11.4);
      const halfSpan = 2.1 * t.scale;
      if (gd) {
        gd.closedBounds.minX = c.x - halfSpan;
        gd.closedBounds.maxX = c.x + halfSpan;
        gd.closedBounds.minY = rb.baseY;
        gd.closedBounds.maxY = rb.baseY + 4.4 * t.scale;
        gd.closedBounds.minZ = c.z - halfSpan;
        gd.closedBounds.maxZ = c.z + halfSpan;
        if (!gd.isOpen) {
          Object.assign(gd.wallBox, gd.closedBounds);
        }
      }
      const inter = this.world.interactives.find((it) => it.id === `toggle_${id}`);
      if (inter) {
        inter.position.set(ip.x, rb.baseY + 1.0 * t.scale, ip.z);
      }
    }
  }

  private evaluateUniqueHazardImpact(impact: ImpactEvent, pushZ = 20): void {
    this.botManager.evaluateImpact(this.impactManager, impact, this.world.getGroundHeight);
    if (this.respawnManager.isPlayerDowned('local_player')) return;
    const res = this.impactManager.evaluatePlayerImpact(this.getLocalPlayerSnapshot(), impact);
    if (res.killed) {
      this.health = 0;
      this.recordUniqueDeath(res, impact);
      this.triggerPlayerDeathIntoWater(res.reason, pushZ);
    } else if (res.damageApplied > 0) {
      this.health = res.remainingHealth;
      this.showAlert(`${res.deathCauseTitle}: -${res.damageApplied} HP (${res.gearBypassHint})`);
    }
  }

  private recordUniqueDeath(res: PlayerImpactResult, impact: ImpactEvent): void {
    this.lastUniqueDeath = {
      causeId: impact.kind,
      title: res.deathCauseTitle,
      criteriaMet: res.criteriaMet,
      fatalRadiusM: impact.lethalRadius,
      actualDistanceM: Math.round(res.distance3D * 10) / 10,
      altitudeDeltaM: Math.round((this.playerPos.y - impact.epicenter.y) * 10) / 10,
      gearBypassHint: res.gearBypassHint,
      timestampSec: Math.round(this.clock.getElapsedTime()),
    };
  }

  private getDisasterCallbacks(): DisasterCallbacks {
    return {
      onAlert: (msg) => this.showAlert(msg),
      onEarthquakePulse: (intensity) => {
        if (this.seismicShake < 0.15) this.sound.playExplosion();
        this.seismicShake = Math.max(this.seismicShake, intensity * 0.42);
      },
      onTriggerAircraftCrash: () => {
        this.aircraftProgress = 0.01;
        this.world.expansion.aircraftGroup.visible = true;
        this.world.expansion.crashDebrisGroup.visible = false;
        this.cinematicDirector.trigger('aircraft_crash');
        this.evaluateUniqueHazardImpact(
          {
            id: `aircraft_${++this.breakEventSeq}`,
            kind: 'aircraft_impact',
            epicenter: { x: 34, y: 10, z: 6 },
            lethalRadius: 18,
            maxRadius: 34,
            maxHazardHeight: 20,
            severity: 1.05,
          },
          18
        );
      },
      onTriggerLandslide: () => {
        this.world.expansion.landslideGroup.visible = true;
        this.cinematicDirector.trigger('landslide_surge');
        this.evaluateUniqueHazardImpact(
          {
            id: `landslide_${++this.breakEventSeq}`,
            kind: 'landslide_crush',
            epicenter: { x: 2, y: 14, z: -185 },
            lethalRadius: 20,
            maxRadius: 36,
            maxHazardHeight: 28,
            severity: 1.0,
          },
          12
        );
      },
      onTriggerPipeRupture: () => {
        const emv = this.hydro.level330.valves[2];
        if (emv) {
          emv.ruptured = true;
          emv.leaking = true;
        }
        this.world.expansion.pipeRuptureGroup.visible = true;
        this.cinematicDirector.trigger('pipe_rupture');
        this.evaluateUniqueHazardImpact(
          {
            id: `penstock_${++this.breakEventSeq}`,
            kind: 'penstock_flood',
            epicenter: { x: -16, y: 2.5, z: -20 },
            lethalRadius: 18,
            maxRadius: 30,
            maxHazardHeight: 4.8,
            severity: 1.05,
          },
          16
        );
      },
      onTriggerTransformerFire: () => {
        const txIdx = Math.random() > 0.5 ? 1 : 0;
        const tx = this.hydro.grid.transformers[txIdx];
        if (tx) {
          tx.onFire = true;
          tx.tripped = true;
          tx.tempC = 148;
        }
        const fire = this.world.expansion.fireClusters[txIdx];
        if (fire) {
          fire.active = true;
          fire.intensity = 1.0;
          fire.group.visible = true;
        }
        this.sound.playElectricalTrip();
        this.cinematicDirector.trigger('transformer_blackout');
        this.evaluateUniqueHazardImpact(
          {
            id: `arc_flash_${++this.breakEventSeq}`,
            kind: 'arc_flash',
            epicenter: { x: 30, y: 8.5, z: 4 },
            lethalRadius: 14,
            maxRadius: 24,
            severity: 1.1,
          },
          16
        );
      },
      onTriggerUnderwaterLeak: () => {
        const leak = this.world.expansion.underwaterLeaks.find((l) => !l.active);
        if (leak) {
          leak.active = true;
          leak.group.visible = true;
        }
        this.cinematicDirector.trigger('underwater_vortex');
        this.evaluateUniqueHazardImpact(
          {
            id: `intake_vortex_${++this.breakEventSeq}`,
            kind: 'intake_vortex',
            epicenter: { x: -12, y: 28, z: -56 },
            lethalRadius: 16,
            maxRadius: 32,
            severity: 1.0,
          },
          14
        );
      },
      onTriggerTurbineFault: () => {
        const running = this.turbines.filter((t) => t.active);
        const pick = running.length > 0 ? running[Math.floor(Math.random() * running.length)] : this.turbines[0];
        if (pick) {
          pick.health = Math.max(15, pick.health - 65);
          pick.active = false;
        }
        this.cinematicDirector.trigger('turbine_sabotage');
        const tx = -35 + ((pick?.id || 3) - 1) * 10;
        this.evaluateUniqueHazardImpact(
          {
            id: `turbine_shrapnel_${++this.breakEventSeq}`,
            kind: 'turbine_shrapnel',
            epicenter: { x: tx, y: 8.0, z: -8 },
            lethalRadius: 12,
            maxRadius: 22,
            severity: 1.05,
          },
          22
        );
      },
      onTriggerGateMalfunction: () => {
        if (this.hydro.primaryDam.gates.length > 0) {
          const g = this.hydro.primaryDam.gates[Math.floor(Math.random() * this.hydro.primaryDam.gates.length)];
          if (g) {
            g.jammed = true;
            g.health = Math.max(30, g.health - 45);
          }
        } else {
          const activeIdx = this.hydro.primaryDam.turbines.findIndex((t) => t.active);
          if (activeIdx >= 0) {
            this.hydro.primaryDam.turbines[activeIdx].active = false;
            this.showAlert(`PRIMARY TURBINE PT-${activeIdx + 1} TRIPPED OFF BY SURGE!`);
          }
        }
        this.cinematicDirector.trigger('primary_blowout');
      },
      onTriggerLightning: () => {
        this.lightningFlash = Math.max(this.lightningFlash, 1.35);
      },
      onTriggerBlackout: () => {
        this.hydro.grid.switchgearTripped = true;
        this.hydro.grid.blackoutActive = true;
        this.sound.playElectricalTrip();
        this.cinematicDirector.trigger('transformer_blackout', 'pip');
      },
      onTriggerSpawnFracture: () => {
        this.spawnProceduralFracture(0.58);
      },
      getConditionSnapshot: () => ({
        integrityPct: this.damIntegrity,
        reservoirLevelPct: THREE.MathUtils.clamp(((this.waterLevel - 150) / (this.criticalLevel - 150)) * 100, 0, 120),
        activeLeaks: this.world.expansion.underwaterLeaks.filter((leak) => leak.active).length,
        powerAvailablePct: this.hydro.grid.blackoutActive ? 0 : this.hydro.grid.switchgearTripped ? 35 : 100,
      }),
    };
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.set(x, y);
  }

  /** Mobile DIVE/SURFACE toggle; only affects the player while actually swimming. */
  public toggleDive(): void {
    if (!this.isSwimming) {
      this.showAlert('Move into a reservoir or water basin to dive.');
      return;
    }
    this.touchDiveActive = !this.touchDiveActive;
    this.showAlert(this.touchDiveActive ? 'DIVE MODE: descend below the surface.' : 'SURFACE MODE: return to the water surface.');
  }

  public setVerticalControl(dir: 'up' | 'down', active: boolean): void {
    if (dir === 'up') {
      this.verticalControlUp = active;
      if (active) this.touchDiveActive = false;
    } else {
      this.verticalControlDown = active;
    }
  }

  public setSprintActive(active: boolean): void {
    this.touchSprintActive = active;
  }

  public setCrouchActive(active: boolean): void {
    this.touchCrouchActive = active;
  }

  public toggleCrouch(): void {
    if (this.isSwimming || this.inVehicle) return;
    this.touchCrouchActive = !this.touchCrouchActive;
  }

  public setSwimBoostActive(active: boolean): void {
    this.touchSwimBoostActive = active;
    if (active && this.isSwimming) {
      this.turboPulsePending = true;
    }
  }

  public setTurboActive(active: boolean): void {
    this.touchTurboActive = active;
    if (active) {
      this.turboPulsePending = true;
    }
  }

  public triggerTurbo(): void {
    this.sound.resume();
    this.turboPulsePending = true;
  }

  public setVehicleControl(
    control: 'accelerate' | 'reverse' | 'left' | 'right' | 'ascend' | 'descend',
    active: boolean
  ): void {
    this.vehicleUiControls[control] = active;
    if (control === 'ascend') {
      this.verticalControlUp = active;
      if (active) this.touchDiveActive = false;
    } else if (control === 'descend') {
      this.verticalControlDown = active;
    }
  }

  private resetVehicleUiControls(): void {
    this.vehicleUiControls.accelerate = false;
    this.vehicleUiControls.reverse = false;
    this.vehicleUiControls.left = false;
    this.vehicleUiControls.right = false;
    this.vehicleUiControls.ascend = false;
    this.vehicleUiControls.descend = false;
    this.verticalControlUp = false;
    this.verticalControlDown = false;
    this.touchTurboActive = false;
    this.turboPulsePending = false;
  }

  public addTouchLook(dx: number, dy: number): void {
    this.cameraYaw -= dx * 0.0055;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0045, -0.45, 1.15);
  }

  public requestPointerLock(): void {
    this.sound.resume();
    if (document.pointerLockElement !== this.renderer.domElement && this.renderer.domElement.requestPointerLock) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Ignore on unsupported mobile browsers
      }
    }
  }

  private showAlert(msg: string): void {
    this.activeAlert = msg;
    this.alertTimer = 4.2;
    const upper = msg.toUpperCase();
    const isCritical =
      upper.includes('BREACH') ||
      upper.includes('RUPTURE') ||
      upper.includes('BLACKOUT') ||
      upper.includes('LOCKED') ||
      upper.includes('CRITICAL');
    const isTitan = upper.includes('VORAXIS') || upper.includes('CHERNOBOG') || upper.includes('TITAN');
    const isIntrusion = upper.includes('SCADA') || upper.includes('RAIDER') || upper.includes('HACK');
    this.tabletManager.pushNotification({
      category: isCritical ? 'emergency' : isTitan ? 'titan' : isIntrusion ? 'intrusion' : 'system',
      severity: isCritical ? 'critical' : 'info',
      title: isCritical ? 'Critical Alert' : 'Facility Notice',
      message: msg,
    });
  }

  // =========================================================
  // INPUT & POINTER LOCK BINDINGS
  // =========================================================
  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    this.inputManager.recordKeyDown(e.code, e.timeStamp || performance.now());
    if (this.inVehicle && this.activeVehicle) {
      if (!e.repeat) {
        const fb = this.vehicleSim.handleVehicleKeyDown(this.activeVehicle, e.code);
        if (fb) this.applyVehicleActionFeedback(this.activeVehicle, fb);
      }
      if (e.code === 'KeyE') {
        if (this.activeVehicle !== 'excavator') this.triggerInteract();
      }
      if (e.code === 'KeyQ' && this.isHelicopterVehicle(this.activeVehicle)) {
        this.triggerHelicopterAction('toggle_weapon');
      }
      if (e.code === 'KeyO' && this.isHelicopterVehicle(this.activeVehicle)) {
        this.triggerHelicopterAction('toggle_canopy');
      }
      if (e.code === 'KeyX' && this.activeVehicle !== 'forklift') {
        this.triggerTurbo();
      }
      if (e.code === 'KeyV' && this.activeVehicle !== 'atv') {
        this.cycleCameraMode();
      }
      if (e.code === 'KeyB' && this.activeVehicle !== 'atv') {
        this.toggleCinematicPip();
      }
      return;
    }
    if (e.code === 'Space') {
      if (this.cinematicDirector.isFlyoverBlockingCamera()) {
        this.skipCinematic();
      } else {
        this.triggerJump();
      }
    }
    if (e.code === 'KeyB') this.toggleCinematicPip();
    if (e.code === 'KeyR') this.triggerReload();
    if (e.code === 'KeyY' && !e.repeat) this.triggerWeaponInspect();
    if (e.code === 'KeyE') this.triggerInteract();
    if (e.code === 'KeyV') this.cycleCameraMode();
    if (e.code === 'KeyN') this.toggleAquaticVisionMode();
    if (e.code === 'KeyT') this.toggleVoraxisTracker();
    if (e.code === 'KeyX') {
      this.triggerTurbo();
    }
    if (e.code === 'KeyC' && !this.isSwimming && !this.inVehicle && !this.rovPiloting && !e.repeat) {
      this.toggleCrouch();
    }
    if (e.code === 'KeyF' && this.inventory.includes('flashlight')) {
      this.setFlashlightEnabled(!this.flashlightOn);
    }
    if (e.code.startsWith('Digit')) {
      const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
      if (idx >= 0 && idx < this.inventory.length) this.equipTool(this.inventory[idx]);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
    this.inputManager.recordKeyUp(e.code, e.timeStamp || performance.now());
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.pointerLocked || e.buttons === 2) {
      this.inputManager.recordPointerOrTouch(e.timeStamp || performance.now());
      // Clamp browser pointer-lock acquisition jumps so camera look remains silky smooth
      const mx = THREE.MathUtils.clamp(e.movementX, -150, 150);
      const my = THREE.MathUtils.clamp(e.movementY, -150, 150);
      this.cameraYaw -= mx * 0.003;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + my * 0.0025, -0.45, 1.15);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.target !== this.renderer.domElement) return;
    this.sound.resume();
    if (e.button === 0) {
      this.isFiring = true;
      this.performToolUse();
    } else if (e.button === 2) {
      if (this.inVehicle && this.isHelicopterVehicle(this.activeVehicle)) {
        this.fireCobraRpg(this.activeVehicle);
      } else {
        this.isAiming = true;
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.isFiring = false;
    if (e.button === 2) this.isAiming = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) e.preventDefault();
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitTelemetry();
  };

  private disposeCharacterRig(rig: CharacterRig): void {
    rig.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          for (let i = 0; i < mesh.material.length; i++) mesh.material[i]?.dispose();
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.performanceCoordinator.recordContextLost(this.clock.getElapsedTime());
  };

  private onContextRestored = () => {
    this.contextLost = false;
    this.postProcessFailed = false;
    this.lastAppliedDpr = 0;
    this.clock.getDelta();
    this.physicsStability.reset();
    this.performanceCoordinator.recordContextRestored(this.clock.getElapsedTime());
    if (!this.isSoftwareGl) {
      try {
        this.bakeOutdoorEnvironment();
      } catch {
        // Ignore transient restore environment bake failures
      }
    }
    if (this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    this.rebuildPostProcessing();
    this.applyPixelRatio();
    this.onResize();
  };

  private onVisibilityChange = () => {
    this.inputManager.clearAllKeys();
    this.verticalControlUp = false;
    this.verticalControlDown = false;
    if (!document.hidden) {
      // Discard accumulated tab-background delta so physics never spikes or tunnels
      this.clock.getDelta();
      this.physicsStability.reset();
    }
  };

  private onResize = () => {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.lastAppliedDpr = 0;
    this.applyPixelRatio();
    this.renderer.setSize(w, h);
    if (this.composer) this.composer.setSize(w, h);
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(256, Math.round(w * 0.5)), Math.max(144, Math.round(h * 0.5)));
    }
    if (this.scene && this.camera && !this.contextLost) {
      if (this.composer && !this.isSoftwareGl && !this.postProcessFailed) {
        try {
          this.composer.render();
        } catch {
          this.renderer.render(this.scene, this.camera);
        }
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  // =========================================================
  // COMBAT, WRENCH REPAIR & C4 SABOTAGE
  // =========================================================
  private performToolUse(): void {
    if (this.inVehicle && this.isHelicopterVehicle(this.activeVehicle)) {
      if (this.cobraWeaponMode === 'rpg') {
        this.fireCobraRpg(this.activeVehicle);
      } else {
        this.fireCobraGuns(this.activeVehicle);
      }
      return;
    }

    if (this.fireCooldown > 0) return;

    if (this.equippedTool === 'grapple') {
      if (this.grappleActive) {
        this.grappleActive = false;
        this.showAlert('Grappling Hook detached.');
        return;
      }
      this.fireCooldown = 0.45;
      this.camera.getWorldDirection(_v4);
      const maxRange = 92;
      let hitDist = 0;
      // Step along camera ray against walls/floors/dam face
      for (let dist = 4; dist <= maxRange; dist += 1.6) {
        _v5.copy(this.playerPos);
        _v5.y += 1.6;
        _v5.addScaledVector(_v4, dist);
        const gy = this.world.getGroundHeight(_v5.x, _v5.y + 0.5, _v5.z);
        const inDamWall =
          _v5.x >= -96 && _v5.x <= 72 && _v5.z <= -29 && _v5.z >= -44 && _v5.y <= 70.5 && _v5.y >= 0;
        if (this.hitsWall(_v5.x, _v5.y, _v5.z) || _v5.y <= gy + 0.35 || inDamWall) {
          hitDist = dist;
          break;
        }
      }
      if (hitDist > 0) {
        this.grappleTarget.copy(_v5);
        this.grappleActive = true;
        this.onZipline = false;
        this.sound.playValveGear();
        this.showAlert(`Grapple latched (${Math.round(hitDist)}m) — Reeling in! Press [Space] to release.`);
      } else {
        this.showAlert('Grapple missed — Aim at dam concrete, roof, or terrain within 92m.');
      }
      return;
    }

    if (this.equippedTool === 'wrench') {
      this.swingTimer = 0.28;
      this.fireCooldown = 0.35;
      this.sound.playWrenchClang();
      this.triggerInteract();
      return;
    }

    if (this.equippedTool === 'c4') {
      this.swingTimer = 0.3;
      this.fireCooldown = 0.65;
      this.triggerInteract();
      return;
    }

    if (this.equippedTool === 'tablet') {
      document.exitPointerLock?.();
      this.onOpenTabletCb?.();
      return;
    }

    if (this.equippedTool === 'extinguisher') {
      this.fireCooldown = 0.25;
      this.swingTimer = 0.22;
      this.sound.playExtinguisherSpray();
      let hitAny = false;
      for (let i = 0; i < this.world.expansion.fireClusters.length; i++) {
        const fire = this.world.expansion.fireClusters[i];
        if (fire.active && this.playerPos.distanceTo(fire.pos) < 8.5) {
          fire.intensity = Math.max(0, fire.intensity - 0.36);
          hitAny = true;
          if (fire.intensity <= 0.05) {
            fire.active = false;
            fire.group.visible = false;
            this.hydro.grid.transformers.forEach((tx, idx) => {
              if (idx === i) tx.onFire = false;
            });
            this.points += 25;
            this.careerProfile.stats.repairsCompleted++;
            this.persistCareer();
            this.showAlert('Fire extinguished cleanly! (+25 pts)');
          }
        }
      }
      if (hitAny) this.emitSplash(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z, 4, 3, 2, 1.2, 2.5);
      return;
    }

    if (this.equippedTool === 'rov_ctrl') {
      this.fireCooldown = 0.4;
      this.rovDeployed = true;
      this.rovSonarTimer = 2.0;
      this.sound.playSonarPing();
      this.triggerInteract();
      return;
    }

    if (this.equippedTool === 'shield' || this.equippedTool === 'flashlight') {
      return;
    }

    // Firearms: Unified FPS + TPS combat powered by weapon profiles (no duplication)
    if (this.reloadTimer > 0) return;
    if (this.weaponSwitchTimer > 0.08) return;
    if (this.ammo <= 0) {
      this.triggerReload();
      return;
    }
    const profile = getWeaponCombatProfile(this.equippedTool);
    const ammoSpec = AMMO_CATEGORIES[profile.ammoCategory];
    const fbMult = getFeedbackMultiplier(this.feedbackIntensity);
    const isRocket = profile.id === 'rpg';
    const isHeavy = isRocket || profile.id === 'minigun';
    this.weaponInspectTimer = 0;
    this.ammo--;
    this.fireCooldown = profile.fireRateSec;

    this.weaponRecoil = Math.min(1.0, this.weaponRecoil + profile.recoil.amount * fbMult);
    this.recoilCameraKick = Math.min(
      0.095,
      this.recoilCameraKick + profile.recoil.cameraPitchRad * fbMult
    );
    this.recoilYawKick += (Math.random() - 0.5) * profile.recoil.yawJitterRad * fbMult;
    this.seismicShake = Math.max(this.seismicShake, (isRocket ? 0.34 : isHeavy ? 0.08 : 0.04) * fbMult);
    this.muzzleFlashTimer = isRocket ? 0.085 : 0.055;
    this.syncFpViewmodelAppearance();
    this.sound.playGunshot(isHeavy, profile.id);

    // Direction from camera look (shared between FPS and TPS for consistent hit detection)
    this.camera.getWorldDirection(_v4);
    _v5.copy(this.playerPos);
    _v5.y += this.cameraMode === 'first_person' ? 1.8 : 1.5;
    _v5.addScaledVector(_v4, 0.9);

    if (ammoSpec.casingEject) {
      this.spawnShellCasing(_v5, _v4);
      this.sound.playShellClink();
    }
    this.spawnSparkBurst(_v5.x, _v5.y, _v5.z, isRocket ? 10 : 5, isRocket);

    this.acquireTracer(
      _v5,
      _v4,
      profile.muzzleSpeed,
      1.8,
      true,
      this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider',
      profile.damage,
      isRocket
    );
  }

  private acquireTracer(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    life: number,
    fromPlayer: boolean,
    fromRaider: boolean,
    damage: number,
    isRocket: boolean
  ): void {
    let slot: TracerBolt | undefined;
    for (let i = 0; i < this.tracerPool.length; i++) {
      if (!this.tracerPool[i].active) {
        slot = this.tracerPool[i];
        break;
      }
    }
    if (!slot) return;

    slot.active = true;
    slot.life = life;
    slot.maxLife = life;
    slot.fromPlayer = fromPlayer;
    slot.fromRaider = fromRaider;
    slot.damage = damage;
    slot.isRocket = isRocket;
    slot.vel.copy(dir).multiplyScalar(speed);

    slot.coreMesh.geometry = isRocket ? this.rocketBodyGeo : this.boltCoreGeo;
    slot.coreMesh.material = isRocket
      ? this.rocketMat
      : fromPlayer
      ? this.playerBoltMat
      : this.securityBoltMat;
    slot.trailMesh.material = isRocket
      ? this.rocketMat
      : fromPlayer
      ? this.playerTrailMat
      : this.securityTrailMat;
    slot.trailMesh.scale.set(isRocket ? 1.55 : 1, isRocket ? 1.55 : 1, isRocket ? 1.15 : 1);
    slot.finsGroup.visible = isRocket;
    slot.mesh.position.copy(origin);
    _v6.copy(origin).add(dir);
    slot.mesh.lookAt(_v6);
    slot.mesh.visible = true;
  }

  private findNearestInteractive(): InteractPrompt | null {
    if (this.inVehicle && this.activeVehicle) {
      return {
        id: 'exit_active_vehicle',
        label: this.activeVehicle.replace(/_/g, ' ').toUpperCase(),
        actionText: `Exit ${this.activeVehicle.replace(/_/g, ' ').toUpperCase()}`,
        type: 'vehicle',
        extraId: this.activeVehicle,
      };
    }

    if (this.boardedBoatId !== null) {
      const b = this.evacBoatStates[this.boardedBoatId - 1];
      if (b && b.state === 'waiting') {
        return {
          id: `evac_boat_${b.id}`,
          label: `Evacuation Boat #${b.id}`,
          actionText: `Depart Early to Evac Center (${Math.ceil(b.timer)}s left)`,
          type: 'evac_boat',
          targetIndex: b.id - 1,
        };
      }
      return null;
    }

    if (this.evacuationActive) {
      for (let i = 0; i < this.evacBoatStates.length; i++) {
        const b = this.evacBoatStates[i];
        if (b.state !== 'waiting' && b.state !== 'arriving') continue;
        if (this.playerPos.distanceTo(b.pos) < 14.5) {
          return {
            id: `evac_boat_${b.id}`,
            label: `Evacuation Boat #${b.id}`,
            actionText: `Board Evac Boat #${b.id} (${Math.ceil(b.timer)}s)`,
            type: 'evac_boat',
            targetIndex: i,
          };
        }
      }
    }

    let best: InteractPrompt | null = null;
    let bestDist = Infinity;
    for (const item of this.world.interactives) {
      const d = this.playerPos.distanceTo(item.position);
      if (d < item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }

    // ROV Drone or Swimming underwater leak proximity detection
    const scannerPos = this.rovPiloting ? this.rovPos : this.playerPos;
    for (let i = 0; i < this.world.expansion.underwaterLeaks.length; i++) {
      const leak = this.world.expansion.underwaterLeaks[i];
      if (!leak.active) continue;
      const d = scannerPos.distanceTo(leak.pos);
      if (d < 7.5 && d < bestDist) {
        bestDist = d;
        best = {
          id: `underwater_leak_${leak.id}`,
          label: `Underwater Foundation Leak #${leak.id}`,
          actionText: this.rovPiloting
            ? `ROV Robotic Arm: Seal Deep Leak #${leak.id} (+45 pts)`
            : `Dive Repair: Seal Underwater Leak #${leak.id} (+45 pts)`,
          type: 'underwater_repair',
          targetIndex: i,
        };
      }
    }

    if (this.rovPiloting && (!best || best.type !== 'underwater_repair')) {
      return {
        id: 'rov_exit_pilot',
        label: 'Underwater ROV Submersible',
        actionText: 'Return to Operator Camera (Exit ROV)',
        type: 'rov_console',
      };
    }

    // Check active procedural stress fractures on dam wall (reachable from roof, wings, crest, or jetpack)
    const isRaider = this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider';
    for (let i = 0; i < this.fractures.length; i++) {
      const f = this.fractures[i];
      if (!f.active) continue;
      const horizD = Math.hypot(this.playerPos.x - f.x, this.playerPos.z - f.z);
      const vertD = Math.abs(this.playerPos.y - f.y);
      const effDist = Math.hypot(this.playerPos.x - f.x, this.playerPos.z - f.z, (this.playerPos.y - f.y) * 0.32);
      if (horizD < 15.5 && vertD < 46 && effDist < bestDist) {
        bestDist = effDist;
        best = {
          id: `fracture_${i}`,
          label: `Structural Stress Fracture #${i + 1}`,
          actionText: isRaider
            ? 'Widen Stress Fracture (+15 pts)'
            : 'Seal Stress Fracture Leak (+20 pts)',
          type: 'fracture',
          targetIndex: i,
        };
      }
    }

    // Active AI-planted C4 charges nearby (defenders can defuse with [E])
    if (!isRaider) {
      const c4s = this.botManager.getC4Charges();
      for (let i = 0; i < c4s.length; i++) {
        const c4 = c4s[i];
        if (!c4.active) continue;
        const d = this.playerPos.distanceTo(c4.pos);
        if (d < 5.5 && d < bestDist) {
          bestDist = d;
          best = {
            id: c4.id,
            label: `Armed Raider C4 (${Math.ceil(c4.timeRemaining)}s)`,
            actionText: `DEFUSE Armed C4 Charge (${Math.ceil(c4.timeRemaining)}s left) (+55 pts)`,
            type: 'npc_c4',
            targetIndex: i,
          };
        }
      }
    }

    // Refine SCADA terminal prompt text based on role & active breach state
    if (best && best.type === 'scada_hack') {
      if (this.scadaHackActive && !isRaider) {
        best = {
          ...best,
          type: 'counter_hack',
          actionText: `ABORT RAIDER SCADA HACK (${Math.ceil(this.scadaHackRemaining)}s left) (+65 pts)`,
        };
      } else if (isRaider && !this.scadaHackActive) {
        best = {
          ...best,
          actionText: `Initiate 15s SCADA Breach (${best.extraId})`,
        };
      }
    }
    return best;
  }

  // =========================================================
  // MAIN SIMULATION & ADAPTIVE RENDER TICK
  // =========================================================
  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    if (this.contextLost || (typeof document !== 'undefined' && document.hidden)) {
      if (this.isSoftwareGl) {
        this.frameId = window.setTimeout(this.tick, 120);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
      return;
    }

    const nowMs = performance.now();
    const targetCapMs = getTargetFrameMs(this.graphics.fpsTarget);
    // Honor numeric FPS limiter cleanly so devices don't waste CPU/GPU overheating above chosen cap
    if (targetCapMs > 0 && !this.isSoftwareGl) {
      const sinceLastMs = nowMs - this.lastTickAcceptedAtMs;
      if (this.lastTickAcceptedAtMs > 0 && sinceLastMs < targetCapMs * 0.94) {
        this.frameId = requestAnimationFrame(this.tick);
        return;
      }
    }
    this.lastTickAcceptedAtMs = nowMs;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    const elapsed = this.clock.getElapsedTime();
    this.frameCount++;

    // Zero-allocation rolling frame-time & 1% low FPS telemetry + Adaptive Governor
    const rawFrameMs = rawDt * 1000;
    if (rawFrameMs > 0.1 && rawFrameMs < 250) {
      const clampedMs = Math.min(rawFrameMs, 100);
      this.frameTimeEma = this.frameTimeEma * 0.9 + clampedMs * 0.1;
      this.fps = Math.round(1000 / Math.max(0.5, this.frameTimeEma));

      this.frameTimesRing[this.frameTimesIdx] = clampedMs;
      this.frameTimesIdx = (this.frameTimesIdx + 1) % this.frameTimesRing.length;
      if (this.frameTimesFilled < this.frameTimesRing.length) this.frameTimesFilled++;

      // Compute 1% low every 15 frames via zero-alloc scan (worst frame in 60-sample window)
      if (this.frameCount % 15 === 0 && this.frameTimesFilled >= 8) {
        let worst = 0;
        let secondWorst = 0;
        for (let i = 0; i < this.frameTimesFilled; i++) {
          const v = this.frameTimesRing[i];
          if (v >= worst) {
            secondWorst = worst;
            worst = v;
          } else if (v > secondWorst) {
            secondWorst = v;
          }
        }
        const pctMs = this.frameTimesFilled >= 20 ? secondWorst : worst;
        this.onePctLowFps = Math.max(1, Math.round(1000 / Math.max(0.5, pctMs)));
      }

      // Unified Central Performance Coordinator (replaces conflicting dual optimizer loops!)
      const inputLatencyMs = this.inputManager.consumeFrameLatency(nowMs);
      const netStats = this.mpClient.getNetworkStats();
      const streamStats = this.worldStreaming.getStats();
      const activeSpeciesCount = this.primordialEcosystem.speciesStates
        ? Object.keys(this.primordialEcosystem.speciesStates).length || 210
        : 210;
      const coordDecision = this.performanceCoordinator.stepFrame({
        elapsedSec: elapsed,
        rawFrameMs: clampedMs,
        cpuFrameMs: this.lastCpuFrameMs,
        drawCalls: this.lastMainDrawCalls || this.renderer.info.render.calls,
        triangles: this.lastMainTriangles || this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        currentRenderScale: this.renderScale,
        preset: this.graphics.preset,
        realisticMode: this.graphics.realisticMode,
        adaptiveResolutionEnabled: this.graphics.adaptiveResolution,
        isMobileDevice: this.isMobileDevice,
        isSoftwareGl: this.isSoftwareGl,
        predictive: {
          bloodMoonActive: this.lastBloodMoonOutput?.telemetry.phase === 'BLOOD_MOON',
          titanDuelActive:
            this.voraxis.state.duelPhase === 'inbound' ||
            this.voraxis.state.duelPhase === 'clashing' ||
            this.voraxis.state.duelPhase === 'finisher',
          activeDisasters: this.disasterDirector.activeDisasters.length,
          stormActive: this.weatherState.telemetry.stormActive,
          inVehicle: this.inVehicle,
          inHelicopter: this.isHelicopterVehicle(this.activeVehicle),
          underwater: this.isSwimming || this.camera.position.y < -1,
          peerCount: this.mpClient.getPeers().length,
          activeCreatures: activeSpeciesCount,
          heavyParticlesActive:
            this.weatherState.condition === 'rain' || this.weatherState.telemetry.stormActive,
        },
        networkRttMs: netStats.rttMs,
        networkJitterMs: netStats.jitterMs,
        activeZones: this.visibilityScratch.activeZones,
        culledZones: this.visibilityScratch.culledZones,
        streamingPending: streamStats.pending + streamStats.inFlight,
        streamingCompleted: streamStats.completed,
        streamingFailed: streamStats.failed,
        inputLatencyMs,
      });

      this.gpuGuardActive = coordDecision.gpuGuardActive;

      if (coordDecision.budget.engineTier !== this.qualityTier) {
        this.qualityTier = coordDecision.budget.engineTier;
      }

      if (this.smartOptimizer.mode === 'full_auto') {
        const targetFps = toEngineFpsTarget(coordDecision.fpsTarget);
        if (this.graphics.fpsTarget !== targetFps) {
          this.graphics.fpsTarget = targetFps;
        }
      }

      if (
        this.graphics.adaptiveResolution &&
        !this.isSoftwareGl &&
        Math.abs(coordDecision.renderScale - this.renderScale) >= 0.03
      ) {
        this.renderScale = coordDecision.renderScale;
        this.applyPixelRatio();
      }

      if (this.bloomPass) {
        const wantBloom = coordDecision.budget.bloomEnabled;
        if (wantBloom !== this.lastManagedBloomEnabled) {
          this.lastManagedBloomEnabled = wantBloom;
          this.bloomPass.enabled = wantBloom;
          if (!wantBloom) this.bloomPass.strength = 0;
        }
      }

      if (this.frameCount % 60 === 0) {
        this.sound.setVoiceBudget(coordDecision.budget.audioVoiceLimit);
      }

      if (coordDecision.shouldCleanupMemory) {
        this.triggerMemoryCleanup();
      }

      if (
        this.composer &&
        this.frameTimeEma > 34.0 &&
        (this.isMobileDevice || this.graphics.preset === 'mobile_60fps')
      ) {
        this.composer.dispose();
        this.composer = null;
        this.bloomPass = null;
        this.rtPass = null;
        this.performanceCoordinator.recordPostProcessFallback(elapsed);
      }
    }

    try {
      const activeBudget = this.performanceCoordinator.getBudget();
      const ecoBudget = this.ecosystemOptimizer.compute({
        waterDetailScale: activeBudget.waterDetailScale,
        foliageDistanceScale: activeBudget.foliageDistanceScale,
        cloudStepScale: activeBudget.cloudStepScale,
        shadowUpdateIntervalFrames: activeBudget.shadowUpdateIntervalFrames,
        farCreatureLodInterval: activeBudget.farCreatureLodInterval,
        particleDensityScale: activeBudget.particleDensityScale,
        underwater: this.isSwimming || this.camera.position.y < -1,
        inHelicopter: this.isHelicopterVehicle(this.activeVehicle),
      });
      if (this.renderer.shadowMap.enabled) {
        const deepUnderground = this.camera.position.y < -100;
        if (deepUnderground) {
          // Sun shadows never reach subterranean caverns — skip shadow pass completely
          this.renderer.shadowMap.autoUpdate = false;
        } else if (this.gpuGuardActive || this.frameTimeEma > 26.0) {
          this.renderer.shadowMap.autoUpdate = false;
          if (this.frameCount % 4 === 0) {
            this.renderer.shadowMap.needsUpdate = true;
          }
        } else if (ecoBudget.terrestrialShadowInterval > 1) {
          this.renderer.shadowMap.autoUpdate = false;
          if (this.frameCount % ecoBudget.terrestrialShadowInterval === 0) {
            this.renderer.shadowMap.needsUpdate = true;
          }
        } else {
          this.renderer.shadowMap.autoUpdate = true;
        }
      }

      if (this.previewStage === 'intro') {
        this.introElapsed += dt;
      }

      this.updatePlayer(dt);
      this.updateCamera(dt, elapsed);
      this.updateDamSimulation(dt, elapsed);
      this.updateBotsAndMultiplayer(dt, elapsed);

      const cineStep = this.cinematicDirector.update(
        dt,
        this.playerPos,
        this.boardedBoatId !== null,
        this.isHelicopterVehicle(this.activeVehicle) && this.playerPos.y >= 24,
        this.onZipline
      );
      if (cineStep.escapeJustCompleted) {
        this.points += cineStep.escapeJustCompleted.bonusPoints;
        this.careerProfile.stats.escapesCompleted++;
        this.persistCareer();
        this.sound.playPointChime();
        this.showAlert(
          `UNIQUE ESCAPE COMPLETE: ${cineStep.escapeJustCompleted.title}! (+${cineStep.escapeJustCompleted.bonusPoints} pts)`
        );
      }

      // Animate 3D Escape Extraction Beacon & Mechanical Handwheels
      const activeEsc = this.cinematicDirector.getTelemetry().activeEscape;
      if (activeEsc && !activeEsc.completed && this.previewStage === 'playing') {
        this.world.outpost.escapeBeaconGroup.visible = true;
        this.world.outpost.escapeBeaconGroup.position.set(
          activeEsc.targetPos.x,
          activeEsc.targetPos.y,
          activeEsc.targetPos.z
        );
        this.world.outpost.escapeBeaconGroup.rotation.y += dt * 1.8;
      } else {
        this.world.outpost.escapeBeaconGroup.visible = false;
      }
      for (let wi = 0; wi < 2; wi++) {
        if (this.manualWheelAnimTimers[wi] > 0) {
          this.manualWheelAnimTimers[wi] = Math.max(0, this.manualWheelAnimTimers[wi] - dt);
          const wh = this.world.outpost.mechanicalWheels[wi];
          if (wh) wh.rotation.y += dt * 7.5;
        }
      }

      if (this.previewStage === 'playing') {
        this.updateTurrets(dt);
        this.updateTracers(dt);
      }
      this.updateEnvironmentVisuals(dt, elapsed);
      this.updatePlanarReflection();

      // Render Main Viewport with safe direct-renderer fallback if a post-processing pass fails
      if (this.composer && !this.isSoftwareGl && !this.postProcessFailed) {
        try {
          this.composer.render();
        } catch {
          this.postProcessFailed = true;
          this.composer.dispose();
          this.composer = null;
          this.bloomPass = null;
          this.rtPass = null;
          this.performanceCoordinator.recordPostProcessFallback(elapsed);
          this.renderer.render(this.scene, this.camera);
        }
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      this.lastMainDrawCalls = this.renderer.info.render.calls;
      this.lastMainTriangles = this.renderer.info.render.triangles;

      // Live Director Cam Picture-in-Picture Pass (GPU only, zero-overhead scissor pass)
      if (
        this.previewStage === 'playing' &&
        this.cinematicDirector.isPipActive() &&
        !this.isSoftwareGl &&
        !this.gpuGuardActive &&
        this.cinematicDirector.sampleCamera(dt, this.pipCamPos, this.pipCamLook)
      ) {
        const cw = this.container.clientWidth || window.innerWidth;
        const ch = this.container.clientHeight || window.innerHeight;
        const pipW = Math.min(300, Math.round(cw * 0.25));
        const pipH = Math.round((pipW * 9) / 16);
        const padX = 16;
        const padY = 92;
        if (cw > 520 && pipW > 120) {
          this.pipCamera.aspect = pipW / pipH;
          this.pipCamera.updateProjectionMatrix();
          this.pipCamera.position.copy(this.pipCamPos);
          this.pipCamera.lookAt(this.pipCamLook);

          this.renderer.setScissorTest(true);
          this.renderer.setViewport(cw - pipW - padX, padY, pipW, pipH);
          this.renderer.setScissor(cw - pipW - padX, padY, pipW, pipH);
          this.renderer.clearDepth();
          this.renderer.render(this.scene, this.pipCamera);
          this.renderer.setScissorTest(false);
          this.renderer.setViewport(0, 0, cw, ch);
        }
      }

      this.consecutiveTickErrors = 0;
    } catch (err) {
      this.consecutiveTickErrors++;
      if (this.consecutiveTickErrors === 1) {
        console.warn('[DamEngine] Frame recovered after transient error:', err);
        this.performanceCoordinator.recordFrameError(elapsed);
      }
      // Degrade heavy optional passes immediately to recover stability
      this.gpuGuardActive = true;
      if (this.bloomPass) this.bloomPass.strength = 0;
      this.waterUniforms.uHasPlanarRefl.value = 0.0;
      if (this.consecutiveTickErrors >= 10) {
        console.error('[DamEngine] Halting loop after repeated fatal frame errors.');
        return;
      }
    }

    this.lastCpuFrameMs = performance.now() - nowMs;

    const telemetryInterval =
      this.previewStage !== 'playing'
        ? 0.5
        : this.frameTimeEma > 24.0
        ? 0.36
        : 0.2;
    if (elapsed - this.lastUiEmit > telemetryInterval) {
      this.lastUiEmit = elapsed;
      this.emitTelemetry();
    }

    this.scheduleNextFrame();
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private getLocalPlayerSnapshot(): EvaluablePlayer {
    return {
      id: 'local_player',
      position: { x: this.playerPos.x, y: this.playerPos.y, z: this.playerPos.z },
      health: this.health,
      maxHealth: this.maxHealth,
      isAlive: this.health > 0 && !this.respawnManager.isPlayerDowned('local_player'),
      isEvacuated: this.boardedBoatId !== null,
      inBlastShelter:
        !this.shelterDoorOpen &&
        this.playerPos.x >= 4 &&
        this.playerPos.x <= 23 &&
        this.playerPos.z >= 14 &&
        this.playerPos.z <= 33,
      inProtectedVehicle:
        (this.isHelicopterVehicle(this.activeVehicle) && this.playerPos.y >= 26) ||
        (this.isSubmarineVehicle(this.activeVehicle) && (this.playerPos.z < -48 || this.playerPos.z > 36)),
      shieldActive: this.equippedTool === 'shield',
      hasScuba: this.equippedTool === 'scuba' || this.inventory.includes('scuba'),
      hasGrapple: this.equippedTool === 'grapple' || this.inventory.includes('grapple'),
      inExcavator: this.inVehicle && this.activeVehicle === 'excavator',
      terrainGroundY: this.world.getGroundHeight(this.playerPos.x, this.playerPos.y, this.playerPos.z),
      barrierProtected: this.world.facilities.barrierSlots.some(
        (b) => b.built && this.playerPos.z > b.closedBounds.maxZ - 2
      ),
    };
  }

  private triggerPlayerDeathIntoWater(reason: string, pushOutZ = 18): void {
    if (this.respawnManager.isPlayerDowned('local_player')) return;
    this.respawnManager.handlePlayerDeath('local_player', reason, 2.2);
    this.downedInWaterTimer = 2.2;
    this.health = 0;
    this.isSwimming = true;
    this.playerRig.root.visible = false;
    this.sound.playExplosion();

    // Launch player outward into reservoir water and burst into 8 physical tumbling pieces!
    const originX = THREE.MathUtils.clamp(this.playerPos.x, -64, 54);
    const originY = Math.max(2.5, this.playerPos.y);
    const originZ = Math.max(-4.5, Math.min(28, this.playerPos.z));

    this.shatterChunks.forEach((chunk, idx) => {
      chunk.pos.set(
        originX + (Math.random() - 0.5) * 0.9,
        originY + 0.5 + (idx % 3) * 0.45,
        originZ + (Math.random() - 0.5) * 0.6
      );
      chunk.vel.set(
        (Math.random() - 0.5) * 14,
        5 + Math.random() * 9,
        pushOutZ * (0.65 + Math.random() * 0.65)
      );
      chunk.angVel.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14
      );
      chunk.mesh.position.copy(chunk.pos);
      chunk.mesh.visible = true;
    });

    this.emitSplash(originX, 0.3, Math.max(4, originZ + 4), 28, 10, 12);

    this.playerPos.x = originX;
    this.playerPos.y = -0.8;
    this.playerPos.z = Math.max(6.5, originZ + 8);
    this.playerVel.set(0, 2, pushOutZ);
    this.showAlert(reason);
  }

  private applyAquaticCreatureStrikes(
    strikes: CreatureStrikeEvent[],
    elapsed: number,
    dt: number
  ): void {
    if (strikes.length === 0) return;
    const inSub = this.isSubmarineVehicle(this.activeVehicle);
    const inBoat = this.isBoatVehicle(this.activeVehicle);
    const hasShield = this.equippedTool === 'shield';
    const protection = inSub ? 0.25 : inBoat ? 0.35 : hasShield ? 0.42 : 1.0;

    for (let i = 0; i < strikes.length; i++) {
      const ev = strikes[i];
      if (elapsed - this.lastCreatureStrikeSoundElapsed > 0.45) {
        this.lastCreatureStrikeSoundElapsed = elapsed;
        this.sound.playCreatureStrikeVfx(ev.vfxType);
      }

      if (this.rovPiloting) {
        this.showAlert(`ROV SONAR CONTACT — ${ev.displayName}: ${ev.techniqueName}`);
        continue;
      }

      this.seismicShake = Math.max(this.seismicShake, 0.38);
      this.showAlert(`${ev.displayName} [${ev.killingStyle}] — ${ev.techniqueName}!`);

      const pushMag = ev.statusEffect === 'vortex_pull' ? -6.5 : 8.5;
      if (inSub && this.activeVehicle) {
        this.vehicleStates[this.activeVehicle].pos.addScaledVector(ev.knockbackDir, pushMag * dt * 2.4);
      } else if (!this.inVehicle) {
        this.playerVel.addScaledVector(ev.knockbackDir, pushMag * 0.65);
      }

      if (ev.statusEffect !== 'none') {
        const labelMap: Record<string, [string, string]> = {
          silt_blind: ['SILT / INK BLINDNESS', '#a8a29e'],
          electro_stun: ['BIO-ELECTRIC SHOCK', '#22d3ee'],
          vortex_pull: ['SUCTION VORTEX PULL', '#38bdf8'],
          knockback: ['HYDROSTATIC CONCUSSION', '#f59e0b'],
          crush_bleed: ['LACERATING BITE IMPACT', '#ef4444'],
          disorient: ['SONAR / HYPNO DISORIENT', '#c084fc'],
        };
        const pair = labelMap[ev.statusEffect] ?? ['AQUATIC STRIKE', '#f87171'];
        this.creatureStatusEffect = {
          effect: ev.statusEffect,
          label: `${ev.displayName}: ${pair[0]}`,
          colorHex: pair[1],
          remainingSec: 2.6,
        };
      }

      if (this.previewStage === 'playing') {
        const dmg = ev.damage * protection * 0.55;
        this.health = Math.max(0, this.health - dmg);
        if (this.health <= 0) {
          this.lastUniqueDeath = {
            causeId: ev.creatureKey,
            title: ev.deathCauseTitle,
            killingStyle: ev.killingStyle,
            techniqueName: ev.techniqueName,
            criteriaMet: `${ev.techniqueName} (${ev.killingStyle}) struck at ${ev.distanceM}m`,
            fatalRadiusM: ev.distanceM + 2,
            actualDistanceM: ev.distanceM,
            altitudeDeltaM: Math.round(Math.abs(this.playerPos.y - ev.pos.y)),
            gearBypassHint: ev.gearBypassHint,
            timestampSec: Math.round(elapsed),
          };
          this.triggerPlayerDeathIntoWater(ev.deathCauseTitle, 20);
          break;
        }
      }
    }
  }

  private updatePlayer(dt: number): void {
    this.tabletValveCooldown = Math.max(0, this.tabletValveCooldown - dt);
    this.tabletTurbineCooldown = Math.max(0, this.tabletTurbineCooldown - dt);
    this.tabletTurretCooldown = Math.max(0, this.tabletTurretCooldown - dt);
    this.adminStrikeCooldown = Math.max(0, this.adminStrikeCooldown - dt);

    // Continuous gameplay: NEVER pause during dam reconstruction or disaster events
    if (this.previewStage !== 'playing') {
      return;
    }

    if (this.boardedBoatId !== null) {
      const boat = this.evacBoatStates[this.boardedBoatId - 1];
      if (boat) {
        this.playerPos.set(boat.pos.x, 1.45, boat.pos.z);
        this.playerYaw = boat.yaw;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerYaw;
        this.playerRig.root.visible = this.cameraMode !== 'first_person';
        animateCharacterRig(this.playerRig, 0, dt, false, 0, false);
        return;
      }
    }

    if (this.respawnManager.isPlayerDowned('local_player')) {
      this.downedInWaterTimer = this.respawnManager.getRemainingRespawnTime('local_player');
      // Animate shattered character pieces flying into reservoir & splashing
      for (let i = 0; i < this.shatterChunks.length; i++) {
        const ch = this.shatterChunks[i];
        ch.vel.y -= 22 * dt;
        ch.pos.addScaledVector(ch.vel, dt);
        if (ch.pos.y <= 0.1) {
          if (ch.vel.y < -3) {
            this.emitSplash(ch.pos.x, 0.2, ch.pos.z, 5, 4.5, 5.5);
          }
          ch.pos.y = 0.05;
          ch.vel.y *= -0.25;
          ch.vel.x *= 0.85;
          ch.vel.z *= 0.85;
        }
        ch.mesh.position.copy(ch.pos);
        ch.mesh.rotation.x += ch.angVel.x * dt;
        ch.mesh.rotation.y += ch.angVel.y * dt;
        ch.mesh.rotation.z += ch.angVel.z * dt;
      }

      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + this.playerVel.x * dt, -72, 62);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + this.playerVel.z * dt, 4, 48);
      this.playerVel.z *= Math.exp(-2.8 * dt);
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, -1.05, 6, dt);
      this.playerRig.root.position.copy(this.playerPos);

      this.respawnManager.update(dt, () => {
        this.downedInWaterTimer = 0;
        this.shatterChunks.forEach((ch) => {
          ch.mesh.visible = false;
        });
        this.playerRig.root.visible = this.cameraMode !== 'first_person';
        this.playerRig.root.rotation.x = 0;
        this.health = this.maxHealth;
        this.isSwimming = false;
        this.spawnPlayerForRole(this.role);
        this.showAlert('Respawned at team base!');
      });
      return;
    }
    this.downedInWaterTimer = 0;

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.weaponInspectTimer = Math.max(0, this.weaponInspectTimer - dt);
    this.weaponSwitchTimer = Math.max(0, this.weaponSwitchTimer - dt);
    this.playerHitReaction = Math.max(0, this.playerHitReaction - dt * 3.2);
    this.damageFlashIntensity = Math.max(0, this.damageFlashIntensity - dt * 2.4);
    if (this.hitFeedbackClearTimer > 0) {
      this.hitFeedbackClearTimer = Math.max(0, this.hitFeedbackClearTimer - dt);
      if (this.hitFeedbackClearTimer <= 0) {
        this.lastHitFeedback = null;
      }
    }
    const activeWepProfile = getWeaponCombatProfile(this.equippedTool);
    this.weaponRecoil = THREE.MathUtils.damp(this.weaponRecoil, 0, activeWepProfile.recoil.weaponRecoverRate, dt);
    this.recoilCameraKick = THREE.MathUtils.damp(this.recoilCameraKick, 0, activeWepProfile.recoil.cameraRecoverRate, dt);
    this.recoilYawKick = THREE.MathUtils.damp(this.recoilYawKick, 0, activeWepProfile.recoil.cameraRecoverRate, dt);
    this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    const spinTarget =
      this.equippedTool === 'minigun' && (this.isFiring || this.isAiming) && this.reloadTimer <= 0 ? 1 : 0;
    this.minigunSpinRatio = THREE.MathUtils.damp(
      this.minigunSpinRatio,
      spinTarget,
      spinTarget > this.minigunSpinRatio ? 4.4 : 2.1,
      dt
    );
    this.minigunRotorAngle += dt * (2.5 + 44 * this.minigunSpinRatio);

    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      const prog01 = this.reloadDuration > 0 ? Math.min(1, 1 - this.reloadTimer / this.reloadDuration) : 1;
      const nextPhase = getReloadPhase(prog01);
      if (nextPhase !== this.lastReloadPhase && nextPhase !== 'ready') {
        this.lastReloadPhase = nextPhase;
        const rTool = this.reloadTargetTool ?? this.equippedTool;
        if (isFirearmId(rTool)) {
          this.sound.playReloadStageSound(nextPhase, rTool);
        }
      }
      if (this.reloadTimer <= 0) {
        const tool = this.reloadTargetTool ?? this.equippedTool;
        const rProfile = getWeaponCombatProfile(tool);
        const cap = rProfile.magCapacity;
        const needed = Math.max(0, cap - this.ammo);
        const take = Math.min(needed, this.reserveAmmo);
        this.ammo += take;
        this.reserveAmmo -= take;
        this.reloadTargetTool = null;
        this.reloadDuration = 0;
        this.reloadIsEmpty = false;
        this.lastReloadPhase = 'ready';
        this.syncFpViewmodelAppearance();
        this.emitTelemetry();
      }
    }

    this.cobraGunCooldown = Math.max(0, this.cobraGunCooldown - dt);
    this.cobraRpgCooldown = Math.max(0, this.cobraRpgCooldown - dt);
    this.cobraMuzzleFlashTimer.helicopter = Math.max(0, this.cobraMuzzleFlashTimer.helicopter - dt);
    this.cobraMuzzleFlashTimer.cobra_primary = Math.max(0, this.cobraMuzzleFlashTimer.cobra_primary - dt);

    if (this.isFiring && (this.equippedTool === 'm4a1' || this.equippedTool === 'minigun' || (this.inVehicle && this.isHelicopterVehicle(this.activeVehicle)))) {
      this.performToolUse();
    }

    // Handle active Grappling Hook or Canyon Zipline traversal
    if (this.onZipline) {
      const dirSign = this.ziplineDirToOutpost ? 1 : -1;
      this.ziplineProgress = THREE.MathUtils.clamp(this.ziplineProgress + dirSign * dt * 0.24, 0, 1);
      const start = this.world.outpost.ziplineStart;
      const end = this.world.outpost.ziplineEnd;
      this.world.outpost.ziplinePulley.position.lerpVectors(start, end, this.ziplineProgress);
      this.playerPos.copy(this.world.outpost.ziplinePulley.position);
      this.playerPos.y -= 1.9;
      this.playerYaw = this.ziplineDirToOutpost ? 0.3 : Math.PI + 0.3;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      animateCharacterRig(this.playerRig, 0, dt, false, 0, false);

      if (this.keys['Space'] || (this.ziplineDirToOutpost && this.ziplineProgress >= 1) || (!this.ziplineDirToOutpost && this.ziplineProgress <= 0)) {
        this.onZipline = false;
        this.playerVel.set(0, 2, 0);
        this.showAlert('Dismounted Canyon Zipline!');
      }
      return;
    }

    if (this.grappleActive) {
      _v1.subVectors(this.grappleTarget, this.playerPos);
      const dist = _v1.length();
      if (this.keys['Space'] || dist < 2.2) {
        this.grappleActive = false;
        this.playerVel.set(0, Math.min(8, Math.max(2, _v1.y * 0.5)), 0);
      } else {
        _v1.normalize();
        this.playerPos.addScaledVector(_v1, 34.0 * dt);
        this.playerRig.root.position.copy(this.playerPos);
        this.playerYaw = Math.atan2(_v1.x, _v1.z);
        this.playerRig.root.rotation.y = this.playerYaw;
        animateCharacterRig(this.playerRig, 0.3, dt, true, 0, false);
        return;
      }
    }

    // Movement Input (Keyboard + Mobile Virtual Stick + Vehicle UI Controls + Zero-GC Gamepad Controller)
    this.pollGamepadInput(dt);
    let moveX = this.touchMove.x + this.gamepadMoveScratch.x;
    let moveZ = this.touchMove.y + this.gamepadMoveScratch.y;
    if (this.keys['KeyW'] || this.keys['ArrowUp'] || (this.inVehicle && this.vehicleUiControls.accelerate)) moveZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown'] || (this.inVehicle && this.vehicleUiControls.reverse)) moveZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft'] || (this.inVehicle && this.vehicleUiControls.left)) moveX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight'] || (this.inVehicle && this.vehicleUiControls.right)) moveX += 1;

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    const sinY = Math.sin(this.cameraYaw);
    const cosY = Math.cos(this.cameraYaw);
    const worldDx = moveX * cosY + moveZ * sinY;
    const worldDz = -moveX * sinY + moveZ * cosY;

    this.conduitPortalCooldown = Math.max(0, this.conduitPortalCooldown - dt);

    const isVehicleSteered = Boolean(this.inVehicle && this.activeVehicle);
    const wantAscend = Boolean(
      this.keys['Space'] || this.verticalControlUp || this.vehicleUiControls.ascend || this.prevGamepadJump
    );
    const wantDescend = Boolean(
      this.keys['KeyC'] ||
        this.keys['ControlLeft'] ||
        this.keys['ControlRight'] ||
        this.verticalControlDown ||
        this.vehicleUiControls.descend ||
        (this.rovPiloting && (this.keys['ShiftLeft'] || this.keys['ShiftRight']))
    );
    const verticalSteer = wantAscend ? 1 : wantDescend ? -1 : 0;
    const wantTurboKey = Boolean(
      this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.keys['KeyX'] || this.touchTurboActive || this.turboPulsePending
    );
    const turboPulse = this.turboPulsePending;
    this.turboPulsePending = false;
    if (!isVehicleSteered) {
      this.sound.updateVehiclePropulsion('none', 0, false);
    }

    // 1. Submersible Underwater ROV Drone Piloting Mode (Supports Deep Lake, Primary, Secondary & both 29m Conduit Pipes)
    if (this.rovPiloting) {
      this.rovDeployed = true;
      this.rovSonarTimer = Math.max(0, this.rovSonarTimer - dt);
      const rovSpeed = 19.5;
      const ascend = verticalSteer;
      const moveGuide = { dx: worldDx, dy: ascend, dz: worldDz, ascend: wantAscend, descend: wantDescend };
      const rovPipeBefore = this.stepConduitContainment(this.rovPos, dt, false, moveGuide);
      if (rovPipeBefore) {
        this.rovPos.x += worldDx * rovSpeed * dt;
        this.rovPos.z += worldDz * rovSpeed * dt;
        this.rovPos.y += ascend * 14.0 * dt;
        this.inConduitPipe = this.stepConduitContainment(this.rovPos, 0, false, moveGuide) ?? rovPipeBefore;
      } else {
        this.inConduitPipe = null;
        if (this.rovPos.z <= -340) {
          // Deep Lake, 900-ft Sunken Plain, Descending Shaft & 150,000-ft Hadal Cavern Dome
          const tierBounds = getSubterraneanFloorAndBounds(this.rovPos.x, this.rovPos.y, this.rovPos.z);
          this.rovPos.x = THREE.MathUtils.clamp(this.rovPos.x + worldDx * rovSpeed * dt, tierBounds.minX, tierBounds.maxX);
          this.rovPos.z = THREE.MathUtils.clamp(this.rovPos.z + worldDz * rovSpeed * dt, tierBounds.minZ, tierBounds.maxZ);
          const refreshedBounds = getSubterraneanFloorAndBounds(this.rovPos.x, this.rovPos.y, this.rovPos.z);
          const minRovBed = refreshedBounds.floorY + 2.2;
          const maxRovCeil = refreshedBounds.ceilingY - 1.2;
          const vertSpd = this.rovPos.y < -40 ? 24.0 : 14.0;
          this.rovPos.y = THREE.MathUtils.clamp(this.rovPos.y + ascend * vertSpd * dt, minRovBed, maxRovCeil);
        } else if (this.rovPos.z >= 34) {
          const secMaxY = this.world.secondaryWaterMesh.position.y - 0.35;
          this.rovPos.x = THREE.MathUtils.clamp(this.rovPos.x + worldDx * rovSpeed * dt, -116, 98);
          this.rovPos.z = THREE.MathUtils.clamp(this.rovPos.z + worldDz * rovSpeed * dt, 34, 210);
          const minSecBed = this.world.getTerrainHeight(this.rovPos.x, this.rovPos.z) + 1.0;
          this.rovPos.y = THREE.MathUtils.clamp(this.rovPos.y + ascend * 10.5 * dt, minSecBed, secMaxY);
        } else {
          const upperMaxY = Math.max(38, this.world.upperWaterMesh.position.y - 0.6);
          this.rovPos.x = THREE.MathUtils.clamp(this.rovPos.x + worldDx * rovSpeed * dt, -120, 220);
          this.rovPos.z = THREE.MathUtils.clamp(this.rovPos.z + worldDz * rovSpeed * dt, -242, -48);
          this.rovPos.y = THREE.MathUtils.clamp(this.rovPos.y + ascend * 11.5 * dt, 8.5, upperMaxY);
        }
        this.inConduitPipe = this.stepConduitContainment(this.rovPos, 0, false, moveGuide);
      }
      if (this.inConduitPipe) {
        this.notifyConduitTransit(this.inConduitPipe, this.clock.getElapsedTime());
      }
      if (len > 0.08) {
        const targetYaw = Math.atan2(worldDx, worldDz);
        let diff = targetYaw - this.rovYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.rovYaw += diff * Math.min(1, dt * 8);
      }
      this.rovBattery = Math.max(12, this.rovBattery - dt * 0.45);
      this.currentLocomotionMode = 'rov';
      this.currentDisplaySpeedMs = len * rovSpeed;
      this.currentMaxSpeedKmh = Math.round(rovSpeed * 3.6);
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      this.playerRig.root.visible = true;
      animateCharacterRig(this.playerRig, 0, dt, false, 0, false);
      return;
    }

    // 2. Full Vehicle Fleet Piloting Mode (ATV, Truck, Forklift, Excavator, Helicopter, 3-Zone Submarines, Rescue Boat)
    if (this.inVehicle && this.activeVehicle) {
      const vType = this.activeVehicle;
      const vs = this.vehicleStates[vType];
      const sprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
      const ascend = verticalSteer;
      const moveGuide = { dx: worldDx, dy: ascend, dz: worldDz, ascend: wantAscend, descend: wantDescend };

      if (this.isHelicopterVehicle(vType)) {
        this.inConduitPipe = null;
        const hCfg = MOVEMENT_CONFIG.helicopter;
        const turboStep = stepTurboState(
          this.heliTurboState,
          dt,
          wantTurboKey || turboPulse,
          hCfg.boostDurationSec,
          hCfg.boostCooldownSec,
          true
        );
        if (turboStep.started) {
          this.sound.playTurboEngage('helicopter');
          this.showAlert('HELICOPTER TURBO ENGAGED — Afterburners Online!');
        } else if (turboStep.ended) {
          this.sound.playTurboEnd();
        }
        const effectiveMax = hCfg.maxSpeed * (1 + (hCfg.turboMultiplier - 1) * this.heliTurboState.blend);
        const targetSpeed = len > 0.02 ? (this.heliTurboState.active ? effectiveMax : hCfg.normalSpeed + len * (hCfg.maxSpeed - hCfg.normalSpeed)) : 0;
        const targetVx = len > 0.02 ? worldDx * targetSpeed : 0;
        const targetVz = len > 0.02 ? worldDz * targetSpeed : 0;
        const dampRate = len > 0.02 ? hCfg.accel * (this.heliTurboState.active ? 1.35 : 1.0) : hCfg.decel;
        this.vehicleHorizVel.x = dampScalar(this.vehicleHorizVel.x, targetVx, dampRate, dt);
        this.vehicleHorizVel.y = dampScalar(this.vehicleHorizVel.y, targetVz, dampRate, dt);

        const maxSideX = 560;
        vs.pos.x = THREE.MathUtils.clamp(vs.pos.x + this.vehicleHorizVel.x * dt, -maxSideX, maxSideX);
        vs.pos.z = THREE.MathUtils.clamp(vs.pos.z + this.vehicleHorizVel.y * dt, PRIMORDIAL_EXPANSE_BOUNDS.minZ + 40, 960);
        const inPrimordialFlight = vs.pos.z <= -1090;
        const inRiftPassage = vs.pos.z <= -860 && vs.pos.z > -1090 && vs.pos.y <= 142;
        const minH = inPrimordialFlight
          ? Math.max(PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY + 2.2, this.world.getTerrainHeight(vs.pos.x, vs.pos.z) + 1.4)
          : inRiftPassage
          ? Math.max(-210, getSubterraneanFloorAndBounds(vs.pos.x, vs.pos.y, vs.pos.z).floorY + 2.0)
          : Math.max(8.0, this.world.getGroundHeight(vs.pos.x, vs.pos.y + 4, vs.pos.z));
        const maxHeliY = inPrimordialFlight
          ? PRIMORDIAL_EXPANSE_BOUNDS.ceilingY - 14
          : inRiftPassage
          ? getSubterraneanFloorAndBounds(vs.pos.x, vs.pos.y, vs.pos.z).ceilingY - 4.0
          : 215;
        const vertRate = ascend > 0 ? hCfg.climbSpeed : hCfg.descendSpeed;
        vs.pos.y = THREE.MathUtils.clamp(vs.pos.y + ascend * vertRate * (this.heliTurboState.active ? 1.25 : 1.0) * dt, minH, maxHeliY);

        const curHeliSpeed = Math.hypot(this.vehicleHorizVel.x, this.vehicleHorizVel.y);
        vs.speedKmh = Math.round(curHeliSpeed * 3.6);
        this.currentDisplaySpeedMs = curHeliSpeed;
        this.currentMaxSpeedKmh = Math.round(hCfg.maxSpeed * hCfg.turboMultiplier * 3.6);
        this.currentLocomotionMode = this.heliTurboState.active ? 'helicopter_turbo' : 'helicopter';
        const speedNorm = Math.min(1.4, curHeliSpeed / hCfg.maxSpeed);
        const targetPitch = len > 0.06 ? hCfg.pitchMaxRad * Math.min(1.25, speedNorm + (this.heliTurboState.active ? 0.25 : 0)) : 0;
        const targetBank = len > 0.06 ? -moveX * hCfg.bankMaxRad * (this.heliTurboState.active ? 1.15 : 1.0) : 0;
        this.cobraFlightDyn[vType].pitchRad = THREE.MathUtils.damp(this.cobraFlightDyn[vType].pitchRad, targetPitch, hCfg.stabilityDamp, dt);
        this.cobraFlightDyn[vType].bankRad = THREE.MathUtils.damp(this.cobraFlightDyn[vType].bankRad, targetBank, hCfg.stabilityDamp, dt);
        this.sound.updateVehiclePropulsion('helicopter', speedNorm, this.heliTurboState.active);
      } else if (this.isSubmarineVehicle(vType)) {
        const sCfg = MOVEMENT_CONFIG.submarine;
        const turboStep = stepTurboState(
          this.subTurboState,
          dt,
          wantTurboKey || turboPulse,
          sCfg.boostDurationSec,
          sCfg.boostCooldownSec,
          true
        );
        if (turboStep.started) {
          this.sound.playTurboEngage('submarine');
          this.showAlert('SUBMARINE TURBO ENGAGED — Cavitation Thrusters Online!');
        } else if (turboStep.ended) {
          this.sound.playTurboEnd();
        }
        const pipeBefore = this.stepConduitContainment(vs.pos, dt, false, moveGuide);
        const inOceanSub = !pipeBefore && (this.oceanExpeditionActive || vs.pos.z >= OCEAN_Z_MIN - 15);
        const inDeepLakeSub = !pipeBefore && !inOceanSub && vs.pos.z <= -420;
        const inSecondarySub = !pipeBefore && !inOceanSub && vs.pos.z >= 34;
        const zoneMult = pipeBefore
          ? sCfg.zoneSpeedMultipliers.conduit
          : vs.pos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ
          ? sCfg.zoneSpeedMultipliers.primordial
          : inOceanSub
          ? sCfg.zoneSpeedMultipliers.ocean
          : inDeepLakeSub
          ? sCfg.zoneSpeedMultipliers.deepLake
          : inSecondarySub
          ? sCfg.zoneSpeedMultipliers.secondary
          : sCfg.zoneSpeedMultipliers.primary;
        const isReversing = moveZ > 0.25 && Math.abs(moveX) < 0.7;
        const baseTarget = isReversing ? sCfg.reverseSpeed * zoneMult : (sCfg.cruisingSpeed + len * (sCfg.maxSpeed - sCfg.cruisingSpeed)) * zoneMult;
        const sSpeedTarget = baseTarget * (1 + (sCfg.turboMultiplier - 1) * this.subTurboState.blend);
        const targetVx = len > 0.02 ? worldDx * sSpeedTarget : 0;
        const targetVz = len > 0.02 ? worldDz * sSpeedTarget : 0;
        const dampRate = len > 0.02 ? sCfg.accel * (this.subTurboState.active ? 1.4 : 1.0) : sCfg.decel;
        this.vehicleHorizVel.x = dampScalar(this.vehicleHorizVel.x, targetVx, dampRate, dt);
        this.vehicleHorizVel.y = dampScalar(this.vehicleHorizVel.y, targetVz, dampRate, dt);
        const stepDx = this.vehicleHorizVel.x * dt;
        const stepDz = this.vehicleHorizVel.y * dt;
        const vertBoostMult = this.subTurboState.active ? 1.32 : 1.0;

        if (pipeBefore) {
          vs.pos.x += stepDx;
          vs.pos.z += stepDz;
          vs.pos.y += ascend * sCfg.ascendSpeed * vertBoostMult * dt;
          this.inConduitPipe = this.stepConduitContainment(vs.pos, 0, false, moveGuide) ?? pipeBefore;
        } else if (inOceanSub) {
          this.inConduitPipe = null;
          vs.pos.x = THREE.MathUtils.clamp(vs.pos.x + stepDx, -310, 310);
          vs.pos.z = THREE.MathUtils.clamp(vs.pos.z + stepDz, OCEAN_Z_MIN, 995);
          const seabedY = this.world.getTerrainHeight(vs.pos.x, vs.pos.z) + 1.4;
          const vSpd = ascend > 0 ? sCfg.ascendSpeed : sCfg.descendSpeed;
          vs.pos.y = THREE.MathUtils.clamp(vs.pos.y + ascend * vSpd * vertBoostMult * dt, seabedY, OCEAN_WATER_SURFACE_Y - 0.6);
        } else if (inDeepLakeSub) {
          const tierBounds = getSubterraneanFloorAndBounds(vs.pos.x, vs.pos.y, vs.pos.z);
          vs.pos.x = THREE.MathUtils.clamp(vs.pos.x + stepDx, tierBounds.minX, tierBounds.maxX);
          vs.pos.z = THREE.MathUtils.clamp(vs.pos.z + stepDz, tierBounds.minZ, tierBounds.maxZ);
          const refreshedBounds = getSubterraneanFloorAndBounds(vs.pos.x, vs.pos.y, vs.pos.z);
          const inRiftSub =
            vs.pos.z <= -905 &&
            vs.pos.z > PRIMORDIAL_EXPANSE_BOUNDS.maxZ &&
            Math.abs(vs.pos.x - PRIMORDIAL_TUNNEL_BOUNDS.centerX) <= PRIMORDIAL_TUNNEL_BOUNDS.halfWidth + 4 &&
            vs.pos.y <= 96;
          const riftSurfaceSubY = THREE.MathUtils.lerp(
            this.world.expansion.upperCatchmentWater.position.y,
            PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY,
            THREE.MathUtils.clamp((-905 - vs.pos.z) / 175.0, 0, 1)
          );
          const maxLakeSubY =
            vs.pos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ
              ? PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - 0.8
              : inRiftSub
              ? riftSurfaceSubY - 0.8
              : vs.pos.y > 4.0
              ? Math.max(44, this.world.expansion.upperCatchmentWater.position.y - 0.8)
              : refreshedBounds.ceilingY - 1.5;
          const bedY = refreshedBounds.floorY + 2.4;
          const vertSpd = vs.pos.y < -36 ? sCfg.deepVerticalSpeed : ascend > 0 ? sCfg.ascendSpeed : sCfg.descendSpeed;
          vs.pos.y = THREE.MathUtils.clamp(vs.pos.y + ascend * vertSpd * vertBoostMult * dt, bedY, maxLakeSubY);
          this.inConduitPipe = this.stepConduitContainment(vs.pos, 0, false, moveGuide);
        } else if (inSecondarySub) {
          const maxSecX = vs.pos.z < 205 ? 10.5 : 140;
          const minSecX = vs.pos.z < 205 ? -114 : -150;
          vs.pos.x = THREE.MathUtils.clamp(vs.pos.x + stepDx, minSecX, maxSecX);
          vs.pos.z = THREE.MathUtils.clamp(vs.pos.z + stepDz, 34, 995);
          const secSurfY = vs.pos.z >= OCEAN_Z_MIN ? OCEAN_WATER_SURFACE_Y : this.world.secondaryWaterMesh.position.y;
          const secBedY = this.world.getTerrainHeight(vs.pos.x, vs.pos.z) + 1.35;
          const vSpd = ascend > 0 ? sCfg.ascendSpeed * 0.9 : sCfg.descendSpeed * 0.9;
          vs.pos.y = THREE.MathUtils.clamp(vs.pos.y + ascend * vSpd * vertBoostMult * dt, secBedY, secSurfY - 0.45);
          this.inConduitPipe = this.stepConduitContainment(vs.pos, 0, false, moveGuide);
        } else {
          const maxSubY = Math.max(40, this.world.upperWaterMesh.position.y - 0.7);
          vs.pos.x = THREE.MathUtils.clamp(vs.pos.x + stepDx, -120, 220);
          vs.pos.z = THREE.MathUtils.clamp(vs.pos.z + stepDz, -242, -48);
          const primBedY = Math.max(8.5, this.world.getTerrainHeight(vs.pos.x, vs.pos.z) + 1.8);
          const vSpd = ascend > 0 ? sCfg.ascendSpeed : sCfg.descendSpeed;
          vs.pos.y = THREE.MathUtils.clamp(vs.pos.y + ascend * vSpd * vertBoostMult * dt, primBedY, maxSubY);
          // Apply Primary Reservoir hydrodynamic vortex / current drift to submarine
          vs.pos.addScaledVector(this.lastPrimaryHazardResult.currentPush, dt * 0.45);
          this.inConduitPipe = this.stepConduitContainment(vs.pos, 0, false, moveGuide);
        }
        if (this.inConduitPipe) {
          this.notifyConduitTransit(this.inConduitPipe, this.clock.getElapsedTime());
        }
        const curSubSpeed = Math.hypot(this.vehicleHorizVel.x, this.vehicleHorizVel.y);
        vs.speedKmh = Math.round(curSubSpeed * 3.6);
        this.currentDisplaySpeedMs = curSubSpeed;
        this.currentMaxSpeedKmh = Math.round(sCfg.maxSpeed * zoneMult * sCfg.turboMultiplier * 3.6);
        this.currentLocomotionMode = this.subTurboState.active ? 'submarine_turbo' : 'submarine';
        const subSpeedNorm = Math.min(1.4, curSubSpeed / Math.max(1, sCfg.maxSpeed * zoneMult));
        this.sound.updateVehiclePropulsion('submarine', subSpeedNorm, this.subTurboState.active);
        if (this.subTurboState.active && this.frameCount % 3 === 0) {
          const aftX = vs.pos.x - Math.sin(vs.yaw) * 4.5;
          const aftZ = vs.pos.z - Math.cos(vs.yaw) * 4.5;
          this.emitSplash(aftX, vs.pos.y, aftZ, 2, 2.2, 1.5, 0.8, 0, vs.pos.y - 3.5);
        }
      } else if (this.isBoatVehicle(vType)) {
        const boatCfg = MOVEMENT_CONFIG.boat;
        const boatPipeBefore = this.stepConduitContainment(vs.pos, dt, false, moveGuide);
        const dyn = this.boatDynamics[vType];
        const throttleInput = -moveZ; // W (+1) / S (-1)
        const steerInput = -moveX;    // A (+1 left) / D (-1 right)
        stepTurboState(this.boatTurboState, dt, wantTurboKey && Math.abs(throttleInput) > 0.1, boatCfg.boostDurationSec, boatCfg.boostCooldownSec, true);
        if (boatPipeBefore) {
          const pipeSpd = 24.0;
          vs.pos.x += worldDx * pipeSpd * dt;
          vs.pos.z += worldDz * pipeSpd * dt;
          vs.pos.y += ascend * 14.0 * dt;
          this.inConduitPipe = this.stepConduitContainment(vs.pos, 0, false, moveGuide) ?? boatPipeBefore;
          this.notifyConduitTransit(this.inConduitPipe, this.clock.getElapsedTime());
          dyn.speedMs = pipeSpd * len;
          dyn.rollRad = THREE.MathUtils.damp(dyn.rollRad, 0, 8, dt);
          dyn.pitchRad = THREE.MathUtils.damp(dyn.pitchRad, 0, 8, dt);
        } else {
          this.inConduitPipe = null;
          const maxFwd = boatCfg.normalSpeed + (boatCfg.maxSpeed - boatCfg.normalSpeed) * (this.boatTurboState.active ? 1.0 : 0.45);
          const maxRev = -boatCfg.reverseSpeed;
          const targetSpd =
            throttleInput > 0.05
              ? throttleInput * maxFwd
              : throttleInput < -0.05
              ? throttleInput * Math.abs(maxRev)
              : 0;
          const accelRate = Math.abs(targetSpd) > Math.abs(dyn.speedMs) ? boatCfg.accel : boatCfg.decel;
          dyn.speedMs = THREE.MathUtils.damp(dyn.speedMs, targetSpd, accelRate, dt);
          if (Math.abs(dyn.speedMs) < 0.08 && Math.abs(throttleInput) < 0.05) dyn.speedMs = 0;

          // Proportional rudder turn rate (keeps crisp dock turning even at low throttle)
          const speedFactor = THREE.MathUtils.clamp(Math.abs(dyn.speedMs) / 8.0, 0.45, 1.2);
          const turnDir = dyn.speedMs < -0.4 ? -1 : 1;
          const turnRate = boatCfg.turnSpeed * speedFactor;
          vs.yaw += steerInput * turnRate * turnDir * dt;

          // Banking roll & planing pitch
          const targetRoll = -steerInput * THREE.MathUtils.clamp(Math.abs(dyn.speedMs) / 22.0, 0.0, 1.0) * 0.24;
          const targetPitch = -THREE.MathUtils.clamp(dyn.speedMs / 28.0, -0.3, 1.0) * 0.095;
          dyn.rollRad = THREE.MathUtils.damp(dyn.rollRad, targetRoll, 7, dt);
          dyn.pitchRad = THREE.MathUtils.damp(dyn.pitchRad, targetPitch, 6, dt);
          this.sound.updateVehiclePropulsion('boat', Math.abs(dyn.speedMs) / boatCfg.maxSpeed, this.boatTurboState.active);

          const fwdX = Math.sin(vs.yaw);
          const fwdZ = Math.cos(vs.yaw);
          const stepX = fwdX * dyn.speedMs * dt;
          const stepZ = fwdZ * dyn.speedMs * dt;

          const getZoneBounds = (zCoord: number) => {
            if (vType === 'boat_deep_lake') {
              return {
                minX: DEEP_LAKE_BOUNDS.minX + 6,
                maxX: DEEP_LAKE_BOUNDS.maxX - 6,
                minZ: DEEP_LAKE_BOUNDS.minZ + 6,
                maxZ: DEEP_LAKE_BOUNDS.maxZ - 3,
              };
            }
            if (vType === 'boat_primary') {
              return { minX: -120, maxX: 256, minZ: -242, maxZ: -48 };
            }
            if (vType === 'boat_ocean') {
              return { minX: -305, maxX: 305, minZ: OCEAN_Z_MIN + 2, maxZ: 995 };
            }
            return {
              minX: zCoord < 205 ? -125 : -152,
              maxX: zCoord < 205 ? 10.5 : 265,
              minZ: -5.2,
              maxZ: 426,
            };
          };

          const bounds = getZoneBounds(vs.pos.z);
          const candX = THREE.MathUtils.clamp(vs.pos.x + stepX, bounds.minX, bounds.maxX);
          const candZ = THREE.MathUtils.clamp(vs.pos.z + stepZ, bounds.minZ, bounds.maxZ);
          const surfY = this.getLocalWaterSurfaceY(vs.pos.x, vs.pos.y, vs.pos.z);

          const isNavigableWater = (tx: number, tz: number) => {
            const localSurf = this.getLocalWaterSurfaceY(tx, surfY, tz);
            const terrainY = this.world.getTerrainHeight(tx, tz);
            if (terrainY >= localSurf - 0.35) return false;
            const checkY = localSurf + 0.55;
            return (
              !this.hitsWall(tx, checkY, tz) &&
              !this.hitsWall(tx + 1.2, checkY, tz) &&
              !this.hitsWall(tx - 1.2, checkY, tz) &&
              !this.hitsWall(tx, checkY, tz + 1.2) &&
              !this.hitsWall(tx, checkY, tz - 1.2)
            );
          };

          if (isNavigableWater(candX, vs.pos.z)) {
            vs.pos.x = candX;
          } else {
            dyn.speedMs *= 0.85;
          }
          if (isNavigableWater(vs.pos.x, candZ)) {
            vs.pos.z = candZ;
          } else {
            dyn.speedMs *= 0.85;
          }

          const finalSurfY = this.getLocalWaterSurfaceY(vs.pos.x, vs.pos.y, vs.pos.z);
          const waveBob =
            Math.sin(vs.pos.x * 0.14 + vs.pos.z * 0.11 + this.clock.getElapsedTime() * 2.6) * 0.08 +
            Math.min(0.18, Math.abs(dyn.speedMs) * 0.006);
          vs.pos.y = finalSurfY + 0.08 + waveBob;
          this.inConduitPipe = this.stepConduitContainment(vs.pos, 0, false, moveGuide);

          // Bow spray & stern rooster-tail droplets (pre-allocated pool, zero-GC)
          const absSpd = Math.abs(dyn.speedMs);
          if (absSpd > 4.2 && this.frameCount % (this.graphics.realisticMode ? 2 : 4) === 0) {
            const sternX = vs.pos.x - fwdX * 3.3;
            const sternZ = vs.pos.z - fwdZ * 3.3;
            this.emitSplash(
              sternX,
              finalSurfY + 0.25,
              sternZ,
              sprinting ? 4 : 2,
              2.6,
              3.2 + absSpd * 0.14,
              0.9,
              -fwdZ * (absSpd * 0.25),
              finalSurfY - 0.05
            );
            if (absSpd > 11.0) {
              const bowX = vs.pos.x + fwdX * 2.8;
              const bowZ = vs.pos.z + fwdZ * 2.8;
              this.emitSplash(
                bowX,
                finalSurfY + 0.22,
                bowZ,
                2,
                4.2,
                2.8,
                1.4,
                0,
                finalSurfY - 0.05
              );
            }
          }
        }
        vs.speedKmh = Math.round(Math.abs(dyn.speedMs) * 3.6);
        this.currentDisplaySpeedMs = Math.abs(dyn.speedMs);
        this.currentMaxSpeedKmh = Math.round(MOVEMENT_CONFIG.boat.maxSpeed * 3.6);
        this.currentLocomotionMode = 'boat';
      } else {
        this.inConduitPipe = null;
        const gvCfg =
          vType === 'atv'
            ? MOVEMENT_CONFIG.groundVehicles.atv
            : vType === 'truck'
            ? MOVEMENT_CONFIG.groundVehicles.truck
            : vType === 'excavator'
            ? MOVEMENT_CONFIG.groundVehicles.excavator
            : MOVEMENT_CONFIG.groundVehicles.forklift;
        const baseSpd = sprinting ? gvCfg.maxSpeed : gvCfg.normalSpeed;
        const gvVxTarget = len > 0.02 ? worldDx * baseSpd : 0;
        const gvVzTarget = len > 0.02 ? worldDz * baseSpd : 0;
        const gvDamp = len > 0.02 ? gvCfg.accel : gvCfg.decel;
        this.vehicleHorizVel.x = dampScalar(this.vehicleHorizVel.x, gvVxTarget, gvDamp, dt);
        this.vehicleHorizVel.y = dampScalar(this.vehicleHorizVel.y, gvVzTarget, gvDamp, dt);
        const nx = THREE.MathUtils.clamp(vs.pos.x + this.vehicleHorizVel.x * dt, -135, 132);
        const nz = THREE.MathUtils.clamp(vs.pos.z + this.vehicleHorizVel.y * dt, -430, 260);
        const blockedBySlide =
          vType !== 'excavator' &&
          this.disasterDirector.landslideBlocked &&
          nx > 55 && nx < 73 && nz > -354 && nz < -336 && vs.pos.y < 84;
        if (!blockedBySlide && !this.hitsWall(nx, vs.pos.y + 0.6, vs.pos.z)) vs.pos.x = nx;
        if (!blockedBySlide && !this.hitsWall(vs.pos.x, vs.pos.y + 0.6, nz)) vs.pos.z = nz;
        const gy = this.world.getGroundHeight(vs.pos.x, vs.pos.y + 1.5, vs.pos.z);
        vs.pos.y = THREE.MathUtils.damp(vs.pos.y, Math.max(0.2, gy), 14, dt);
        const gvSpd = Math.hypot(this.vehicleHorizVel.x, this.vehicleHorizVel.y);
        vs.speedKmh = Math.round(gvSpd * 3.6);
        this.currentDisplaySpeedMs = gvSpd;
        this.currentMaxSpeedKmh = Math.round(gvCfg.maxSpeed * 3.6);
        this.currentLocomotionMode = 'ground_vehicle';
      }

      // Step modular per-vehicle simulation subsystem (13 independent controllers)
      const simSurfY = this.getLocalWaterSurfaceY(vs.pos.x, vs.pos.y, vs.pos.z);
      const simDepthM = Math.max(0, simSurfY - vs.pos.y);
      const simTerrain: VehicleSurfaceTerrain = this.isHelicopterVehicle(vType)
        ? 'air'
        : this.isSubmarineVehicle(vType) || this.isBoatVehicle(vType)
        ? 'water'
        : vs.pos.z < -300
        ? 'rock'
        : vs.pos.y < 2.5
        ? 'mud'
        : 'concrete';
      const simOut = this.vehicleSim.stepVehicle(
        vType,
        {
          dt,
          throttleInput: -moveZ,
          steerInput: moveX,
          verticalInput: verticalSteer,
          handbrake: Boolean(this.keys['Space']),
          turbo: wantTurboKey,
          slopeDeg: 0,
          terrain: simTerrain,
          waterDepthM: simDepthM,
          altitudeM: Math.max(0, vs.pos.y - this.world.getGroundHeight(vs.pos.x, vs.pos.y + 4, vs.pos.z)),
          windSpeedMs: this.weatherState?.windSpeedMs ?? 3.8,
          waveHeightM:
            vType === 'boat_ocean'
              ? 0.95 + (this.weatherState?.rainIntensity ?? 0) * 0.85
              : (this.weatherState?.rainIntensity ?? 0) > 0.35
              ? 1.4
              : 0.42,
          roughWeather: Boolean((this.weatherState?.rainIntensity ?? 0) > 0.35 || (this.weatherState?.windSpeedMs ?? 0) > 9),
          operatingLevel: this.vehicleSim.operatingLevel,
          extraKeys: {
            r: Boolean(this.keys['KeyR']),
            f: Boolean(this.keys['KeyF']),
            t: Boolean(this.keys['KeyT']),
            g: Boolean(this.keys['KeyG']),
            y: Boolean(this.keys['KeyY']),
            h: Boolean(this.keys['KeyH']),
            q: Boolean(this.keys['KeyQ']),
            e: Boolean(this.keys['KeyE']),
            z: Boolean(this.keys['KeyZ']),
            x: Boolean(this.keys['KeyX']),
          },
        },
        vType === 'cobra_primary' ? this.gatherNearbyCreaturesForCobra(vs.pos) : [],
        this.world.getLocationName(vs.pos.x, vs.pos.y, vs.pos.z)
      );
      this.vehicleSim.syncKinematics(vType, this.currentDisplaySpeedMs);
      if (vType === 'atv') {
        this.atvVisualPitchRad = simOut.pitchRad;
        this.atvVisualOffsetY = simOut.offsetY;
      } else if (vType === 'truck') {
        this.truckVisualSagM = simOut.offsetY;
      } else if (vType === 'boat_primary' && simOut.sampleCompleted) {
        this.points += 35;
        this.sound.playVehicleEventSound('chime');
        this.showAlert('Water Quality Sample logged! (+35 pts)');
      } else if (vType === 'boat_ocean') {
        this.boatDynamics.boat_ocean.pitchRad = THREE.MathUtils.damp(
          this.boatDynamics.boat_ocean.pitchRad,
          simOut.pitchRad,
          6,
          dt
        );
      }

      if (len > 0.08 && !this.isBoatVehicle(vType)) {
        const turnRate = this.isHelicopterVehicle(vType)
          ? MOVEMENT_CONFIG.helicopter.turnSpeed * 3.2
          : this.isSubmarineVehicle(vType)
          ? MOVEMENT_CONFIG.submarine.turnSpeed * 3.1
          : 9.0;
        const targetYaw = Math.atan2(worldDx, worldDz);
        let diff = targetYaw - vs.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        vs.yaw += diff * Math.min(1, dt * turnRate);
      }

      if (vType === 'atv') {
        this.atvPos.copy(vs.pos);
        this.atvYaw = vs.yaw;
      }

      const isSub = this.isSubmarineVehicle(vType);
      this.playerPos.set(vs.pos.x, vs.pos.y + (isSub ? 0.4 : 1.0), vs.pos.z);
      this.playerYaw = vs.yaw;
      this.onGround = !this.isHelicopterVehicle(vType) && !isSub && !this.inConduitPipe;
      this.isSwimming = isSub || Boolean(this.inConduitPipe);
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerYaw;
      this.playerRig.root.visible = false;
      return;
    }

    // 3. Player On-Foot, Surface Swimming & Underwater Diving (Centralized Config + Smooth Accel/Decel + Stamina & Swim Boost)
    const landCfg = MOVEMENT_CONFIG.playerLand;
    const swimCfg = MOVEMENT_CONFIG.playerSwim;
    const diveCfg = MOVEMENT_CONFIG.playerDive;
    const canMoveNow = this.previewStage === 'playing' && this.downedInWaterTimer <= 0 && !this.onZipline && !this.grappleActive;
    const wantSprintInput = Boolean(
      this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touchSprintActive
    );
    const wantSwimBoostInput = Boolean(
      this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.keys['KeyX'] || this.touchSwimBoostActive || this.touchSprintActive || turboPulse
    );
    const isMoving = len > 0.05;
    const crouchActive = !this.isSwimming && Boolean(this.touchCrouchActive || this.keys['ControlLeft'] || this.keys['ControlRight']);
    this.isCrouchingNow = crouchActive;

    const activeSwimBoost = this.isSwimming
      ? stepTurboState(
          this.swimTurboState,
          dt,
          wantSwimBoostInput && isMoving,
          this.isDiving ? diveCfg.boostDurationSec : swimCfg.boostDurationSec,
          this.isDiving ? diveCfg.boostCooldownSec : swimCfg.boostCooldownSec,
          canMoveNow
        )
      : (() => {
          stepTurboState(this.swimTurboState, dt, false, swimCfg.boostDurationSec, swimCfg.boostCooldownSec, false);
          return { started: false, ended: false, speedMultiplier: 0 };
        })();
    if (activeSwimBoost.started) {
      this.sound.playTurboEngage('swim');
    }

    const sprintActive = stepSprintStamina(
      this.staminaState,
      dt,
      this.isSwimming ? wantSwimBoostInput : wantSprintInput && !crouchActive,
      isMoving,
      canMoveNow,
      landCfg,
      this.isSwimming ? swimCfg.boostStaminaDrainPerSec : landCfg.sprintStaminaDrainPerSec
    );
    this.isSprintingNow = !this.isSwimming && sprintActive;
    this.isSwimBoostingNow = this.isSwimming && (this.swimTurboState.active || sprintActive);

    let targetSpeed = 0;
    let accelRate = landCfg.accel;
    let decelRate = landCfg.decel;
    let turnRate = landCfg.turnSpeed;
    if (this.isSwimming) {
      const cfgMove = this.isDiving ? diveCfg : swimCfg;
      accelRate = cfgMove.accel;
      decelRate = cfgMove.decel;
      turnRate = cfgMove.turnSpeed;
      const baseSwim = this.isDiving ? diveCfg.normalSpeed : swimCfg.normalSpeed;
      const fastSwim = this.isDiving ? diveCfg.maxSpeed : swimCfg.fastSpeed;
      const boostMult = this.isDiving ? diveCfg.turboMultiplier : swimCfg.boostMultiplier;
      targetSpeed = this.swimTurboState.active
        ? baseSwim * boostMult
        : this.isSwimBoostingNow
        ? fastSwim
        : baseSwim;
      this.currentMaxSpeedKmh = Math.round(fastSwim * boostMult * 3.6);
      this.currentLocomotionMode = this.isDiving
        ? this.isSwimBoostingNow
          ? 'dive_boost'
          : 'dive'
        : this.isSwimBoostingNow
        ? 'swim_boost'
        : 'swim';
    } else {
      accelRate = landCfg.accel;
      decelRate = landCfg.decel;
      turnRate = landCfg.turnSpeed;
      if (!isMoving) {
        targetSpeed = 0;
        this.currentLocomotionMode = crouchActive ? 'crouch' : 'idle';
      } else if (crouchActive) {
        targetSpeed = landCfg.crouchSpeed;
        this.currentLocomotionMode = 'crouch';
      } else if (this.isSprintingNow) {
        targetSpeed = landCfg.sprintSpeed;
        this.currentLocomotionMode = 'sprint';
      } else if (len < 0.55) {
        targetSpeed = landCfg.walkSpeed;
        this.currentLocomotionMode = 'walk';
      } else {
        targetSpeed = landCfg.runSpeed;
        this.currentLocomotionMode = 'run';
      }
      this.currentMaxSpeedKmh = Math.round(landCfg.sprintSpeed * 3.6);
    }

    const equippedMult = this.equippedTool === 'shield' ? landCfg.shieldSpeedMultiplier : 1.0;
    const goalVx = isMoving ? worldDx * targetSpeed * len * equippedMult : 0;
    const goalVz = isMoving ? worldDz * targetSpeed * len * equippedMult : 0;
    const velDamp = isMoving ? accelRate : decelRate;
    this.playerHorizVel.x = dampScalar(this.playerHorizVel.x, goalVx, velDamp, dt);
    this.playerHorizVel.y = dampScalar(this.playerHorizVel.y, goalVz, velDamp, dt);
    if (!isMoving && this.playerHorizVel.lengthSq() < 0.01) {
      this.playerHorizVel.set(0, 0);
    }
    const speed = Math.hypot(this.playerHorizVel.x, this.playerHorizVel.y);
    this.currentPlayerMoveSpeed = speed;
    this.currentDisplaySpeedMs = speed;

    const playerMoveGuide = { dx: worldDx, dy: verticalSteer, dz: worldDz, ascend: wantAscend, descend: wantDescend };
    const activePipeBefore = this.stepConduitContainment(this.playerPos, dt, true, playerMoveGuide);

    const inPrimordialArea = this.playerPos.z <= -870;
    const subTierBounds = inPrimordialArea
      ? getSubterraneanFloorAndBounds(this.playerPos.x, this.playerPos.y, this.playerPos.z)
      : null;
    const minBoundX =
      this.playerPos.z >= OCEAN_Z_MIN - 20
        ? -310
        : subTierBounds
        ? subTierBounds.minX
        : this.playerPos.z < -420
        ? DEEP_LAKE_BOUNDS.minX - 2
        : -154;
    const maxBoundX =
      this.playerPos.z >= OCEAN_Z_MIN - 20
        ? 310
        : subTierBounds
        ? subTierBounds.maxX
        : 228;
    const minBoundZ = subTierBounds ? subTierBounds.minZ : DEEP_LAKE_BOUNDS.minZ + 2;
    const maxBoundZ = this.playerPos.z >= OCEAN_Z_MIN - 20 ? 995 : 430;
    const nextX = THREE.MathUtils.clamp(this.playerPos.x + this.playerHorizVel.x * dt, minBoundX, maxBoundX);
    const nextZ = THREE.MathUtils.clamp(this.playerPos.z + this.playerHorizVel.y * dt, minBoundZ, maxBoundZ);

    // Check Gorge Landslide Road Blockage
    const slideBlockX =
      this.disasterDirector.landslideBlocked &&
      nextX > 56 &&
      nextX < 72 &&
      this.playerPos.z > -354 &&
      this.playerPos.z < -336 &&
      this.playerPos.y < 84;
    const slideBlockZ =
      this.disasterDirector.landslideBlocked &&
      this.playerPos.x > 56 &&
      this.playerPos.x < 72 &&
      nextZ > -354 &&
      nextZ < -336 &&
      this.playerPos.y < 84;

    // Horizontal wall collision check (bypassed inside cylindrical pipe bore where stepConduitContainment enforces the wall cleanly)
    if (activePipeBefore) {
      this.playerPos.x = nextX;
      this.playerPos.z = nextZ;
    } else {
      if (!slideBlockX && !this.hitsWall(nextX, this.playerPos.y, this.playerPos.z)) {
        this.playerPos.x = nextX;
      }
      if (!slideBlockZ && !this.hitsWall(this.playerPos.x, this.playerPos.y, nextZ)) {
        this.playerPos.z = nextZ;
      }
    }

    // Steel Ladder Vertical Climb Volume Check
    const nearLadder = this.world.expansion.ladders.find(
      (l) =>
        Math.hypot(this.playerPos.x - l.x, this.playerPos.z - l.z) < l.radius &&
        this.playerPos.y >= l.minY - 0.5 &&
        this.playerPos.y <= l.maxY + 0.8
    );
    const climbingUp = Boolean(nearLadder && (this.keys['Space'] || this.keys['KeyW']));
    const climbingDown = Boolean(
      nearLadder &&
        (this.keys['KeyS'] || this.keys['ShiftLeft'] || this.keys['ShiftRight']) &&
        this.playerPos.y > nearLadder.minY + 0.15
    );
    this.onLadder = Boolean(nearLadder && (climbingUp || climbingDown || this.playerPos.y > nearLadder.minY + 0.35));

    // Check Ground Height & Water Swimming Buoyancy across Lower Basin, Primary Reservoir, Lake, Primordial Expanse, Conduit Pipes & Flooded EMV Tunnel
    const groundY = this.world.getGroundHeight(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    const lakeSurfaceY =
      this.playerPos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ
        ? PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY
        : this.playerPos.z <= -905 &&
          Math.abs(this.playerPos.x - PRIMORDIAL_TUNNEL_BOUNDS.centerX) <= PRIMORDIAL_TUNNEL_BOUNDS.halfWidth + 4 &&
          this.playerPos.y <= 99.5
        ? THREE.MathUtils.lerp(
            this.world.expansion.upperCatchmentWater.position.y,
            PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY,
            THREE.MathUtils.clamp((-905 - this.playerPos.z) / 175.0, 0, 1)
          )
        : this.world.expansion.upperCatchmentWater.position.y;
    const primaryReservoirSurfaceY = this.world.upperWaterMesh.position.y;
    const secondaryReservoirSurfaceY = this.world.secondaryWaterMesh.position.y;
    const inTunnelFlood =
      this.playerPos.x >= 43 &&
      this.playerPos.x <= 66 &&
      this.playerPos.z >= -28 &&
      this.playerPos.z <= 8 &&
      this.hydro.level330.tunnelFloodDepth > 0.7 &&
      this.playerPos.y <= 2.0 + this.hydro.level330.tunnelFloodDepth;
    const inLakeSwim =
      ((this.playerPos.z <= DEEP_LAKE_BOUNDS.maxZ &&
        this.playerPos.z >= DEEP_LAKE_BOUNDS.minZ &&
        this.playerPos.x > DEEP_LAKE_BOUNDS.minX &&
        this.playerPos.x < DEEP_LAKE_BOUNDS.maxX &&
        (this.playerPos.y < 6.0 || groundY < lakeSurfaceY - 0.35)) ||
        (this.playerPos.z <= -340 && this.playerPos.y < 6.0) ||
        (this.playerPos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ && groundY < lakeSurfaceY - 0.35)) &&
      this.playerPos.y <= lakeSurfaceY + 0.35;
    const inPrimaryReservoirSwim =
      this.playerPos.z < -49 &&
      this.playerPos.z > -245 &&
      this.playerPos.x > -125 &&
      this.playerPos.x < 228 &&
      groundY < primaryReservoirSurfaceY - 0.35 &&
      this.playerPos.y <= primaryReservoirSurfaceY + 0.35;
    const inSecondaryReservoirSwim =
      this.playerPos.z >= -5.8 &&
      this.playerPos.z < 205 &&
      this.playerPos.x > -130 &&
      this.playerPos.x < 12 &&
      groundY < secondaryReservoirSurfaceY - 0.35 &&
      this.playerPos.y <= secondaryReservoirSurfaceY + 0.35;
    const inOceanSwim =
      this.playerPos.z >= OCEAN_Z_MIN &&
      groundY < OCEAN_WATER_SURFACE_Y - 0.35 &&
      this.playerPos.y <= OCEAN_WATER_SURFACE_Y + 0.35;
    const inLowerBasin =
      (((this.playerPos.z >= 205 && this.playerPos.z < 430) || (this.playerPos.z >= -5.8 && this.playerPos.z < 36 && this.playerPos.x < 12)) &&
        groundY < -0.5 &&
        this.playerPos.y <= Math.max(0.35, this.floodSurgeY + 0.35)) ||
      (this.floodSurgeY > 0.8 && this.playerPos.y <= this.floodSurgeY + 0.25 && this.playerPos.z > -32 && this.playerPos.z < 120);

    const activePipeAfter = this.stepConduitContainment(this.playerPos, 0, true, playerMoveGuide);
    this.inConduitPipe = activePipeAfter ?? activePipeBefore;
    if (this.inConduitPipe) {
      this.notifyConduitTransit(this.inConduitPipe, this.clock.getElapsedTime());
    }

    const localWaterSurfaceY = this.inConduitPipe
      ? this.inConduitPipe.crestY + 2.0
      : inLakeSwim
      ? lakeSurfaceY
      : inPrimaryReservoirSwim
      ? primaryReservoirSurfaceY
      : inSecondaryReservoirSwim
      ? secondaryReservoirSurfaceY
      : inOceanSwim
      ? OCEAN_WATER_SURFACE_Y
      : inTunnelFlood
      ? 2.0 + this.hydro.level330.tunnelFloodDepth
      : this.floodSurgeY;

    const inWaterBasin =
      Boolean(this.inConduitPipe) ||
      inLowerBasin ||
      inLakeSwim ||
      inPrimaryReservoirSwim ||
      inSecondaryReservoirSwim ||
      inOceanSwim ||
      inTunnelFlood;
    if (inWaterBasin && !this.isSwimming && this.playerVel.y < -4) {
      this.emitSplash(this.playerPos.x, localWaterSurfaceY + 0.2, this.playerPos.z, 18, 6.5, 7.5);
    } else if (!this.inConduitPipe && inWaterBasin && len > 0.2 && this.frameCount % 6 === 0) {
      this.emitSplash(this.playerPos.x, localWaterSurfaceY + 0.15, this.playerPos.z, 3, 2.5, 3.2);
    }
    this.isSwimming = inWaterBasin;
    if (!inWaterBasin) {
      this.touchDiveActive = false;
      this.isDiving = false;
    } else {
      this.isDiving = Boolean(
        this.inConduitPipe || this.touchDiveActive || wantDescend || this.playerPos.y < localWaterSurfaceY - 1.35
      );
    }

    if (nearLadder && (climbingUp || climbingDown)) {
      const climbSpeed = climbingUp ? 7.6 : -6.6;
      this.playerPos.y = THREE.MathUtils.clamp(
        this.playerPos.y + climbSpeed * dt,
        nearLadder.minY,
        nearLadder.maxY
      );
      this.playerVel.y = 0;
      this.onGround = true;
    } else if (nearLadder && this.onLadder) {
      this.playerVel.y = 0;
      this.onGround = true;
    } else if (this.inConduitPipe) {
      // Zero-damage smooth 3D swim/dive inside the colossal 26m–29m dual-movement spillway conduit
      const pipeVert = diveCfg.conduitVerticalSpeed * (this.isSwimBoostingNow ? 1.3 : 1.0);
      if (wantAscend) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, pipeVert, 10.0, dt);
      } else if (wantDescend || this.touchDiveActive) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, -pipeVert, 10.0, dt);
      } else {
        this.playerVel.y *= Math.exp(-6.5 * dt);
      }
      this.playerPos.y += this.playerVel.y * dt;
      this.stepConduitContainment(this.playerPos, 0, true, playerMoveGuide);
      this.onGround = false;
      this.jetpackFuel = Math.min(100, this.jetpackFuel + 15 * dt);
    } else if (inWaterBasin) {
      // Full 3D Underwater Dive & Neutral-Buoyancy Depth Control (Space/Up ascends, C/Ctrl/Down dives to seabed)
      const subTier = inLakeSwim
        ? getSubterraneanFloorAndBounds(this.playerPos.x, this.playerPos.y, this.playerPos.z)
        : null;
      const diveBedY = subTier
        ? subTier.floorY + 0.85
        : inPrimaryReservoirSwim || inSecondaryReservoirSwim || inOceanSwim
        ? this.world.getTerrainHeight(this.playerPos.x, this.playerPos.z) + 0.45
        : groundY;
      const minSwimY = Math.min(localWaterSurfaceY - 0.5, diveBedY);
      const diveSpd = (subTier && this.playerPos.y < -36 ? diveCfg.deepVerticalSpeed : diveCfg.verticalSpeed) * (this.isSwimBoostingNow ? 1.28 : 1.0);
      if (wantAscend) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, diveSpd + 0.6, 10.0, dt);
      } else if (wantDescend || this.touchDiveActive) {
        this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, -diveSpd, 10.0, dt);
      } else {
        this.playerVel.y *= Math.exp(-6.8 * dt);
        if (this.playerPos.y > localWaterSurfaceY - 0.9) {
          const surfaceBuoyancy = (localWaterSurfaceY - 0.65 - this.playerPos.y) * 10.0;
          this.playerVel.y += surfaceBuoyancy * dt;
        }
      }
      if (subTier && this.playerPos.y < 4.0) {
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, subTier.minX, subTier.maxX);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, subTier.minZ, subTier.maxZ);
      }
      this.playerPos.y += this.playerVel.y * dt;
      const maxSwimY = wantAscend ? localWaterSurfaceY + 0.25 : localWaterSurfaceY - 0.2;
      if (this.playerPos.y > maxSwimY) {
        this.playerPos.y = maxSwimY;
        this.playerVel.y = Math.min(0, this.playerVel.y);
      }
      if (inPrimaryReservoirSwim) {
        this.playerPos.addScaledVector(this.lastPrimaryHazardResult.currentPush, dt);
      }
      if (this.playerPos.y < minSwimY) {
        this.playerPos.y = minSwimY;
        this.playerVel.y = Math.max(0, this.playerVel.y);
      }
      this.onGround = false;
      this.jetpackFuel = Math.min(100, this.jetpackFuel + 15 * dt);
    } else {
      // Parachute / Jetpack descent glide when falling from Dam Crest (Y > 24) while holding Space
      const holdingSpace = Boolean(this.keys['Space']);
      const grav = this.playerPos.y > 22 && holdingSpace && this.playerVel.y < -4 ? 4.5 : 24;
      this.playerVel.y -= grav * dt;
      if (this.playerPos.y > 22 && holdingSpace && this.playerVel.y < -9) {
        this.playerVel.y = -9;
      }
      this.playerPos.y += this.playerVel.y * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.playerVel.y = 0;
        this.onGround = true;
        this.jetpackFuel = Math.min(100, this.jetpackFuel + 28 * dt);
      } else {
        this.onGround = false;
      }
    }

    // Dam Throat Gushing Torrent & Water Drain ΔP Hazards (never damages player inside zero-damage Cup Spillway pipes)
    if (!this.inConduitPipe) {
      this.applyHydroTorrentHazards(dt);
    }

    // Character Facing & Animation (uses dynamic turn speed + sprint/crouch/fast-swim/dive animations)
    if (len > 0.08) {
      const targetYaw = Math.atan2(worldDx, worldDz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * turnRate);
    } else if (this.isAiming || this.isFiring) {
      this.playerYaw = this.cameraYaw + Math.PI;
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.x = 0;
    this.playerRig.root.rotation.y = this.playerYaw;
    this.playerRig.root.visible = this.cameraMode !== 'first_person';
    const reloadProgress =
      this.reloadTimer > 0 && this.reloadDuration > 0
        ? 1 - this.reloadTimer / this.reloadDuration
        : 0;
    const inspectProgress =
      this.weaponInspectTimer > 0 && this.weaponInspectDuration > 0
        ? 1 - this.weaponInspectTimer / this.weaponInspectDuration
        : 0;
    const switchProgress =
      this.weaponSwitchTimer > 0 && this.weaponSwitchDuration > 0
        ? 1 - this.weaponSwitchTimer / this.weaponSwitchDuration
        : 1;
    const wepProf = getWeaponCombatProfile(this.equippedTool);
    const animSpeedRatio = this.onLadder
      ? climbingUp || climbingDown
        ? 1.0
        : 0.05
      : THREE.MathUtils.clamp(speed / Math.max(1, landCfg.runSpeed), 0, 1.35);
    animateCharacterRig(
      this.playerRig,
      animSpeedRatio,
      dt,
      this.isAiming || this.isFiring,
      this.swingTimer,
      this.isSwimming,
      this.onLadder,
      {
        recoil: this.weaponRecoil,
        reloadProgress,
        reloadStyle: wepProf.reloadStyle,
        barrelSpin: this.minigunRotorAngle,
        muzzleFlash: this.muzzleFlashTimer > 0,
        inspectProgress,
        switchProgress,
      },
      {
        isSprinting: this.isSprintingNow,
        isCrouching: this.isCrouchingNow,
        isDiving: this.isDiving,
        isSwimBoosting: this.isSwimBoostingNow,
        hitReaction: this.playerHitReaction,
        hitReactionDir: this.playerHitReactionDir,
      }
    );

    // First-person animated viewmodel with per-weapon profiles, ADS, sprint cant, reload stages, inspect & draw blend
    const showFp =
      this.cameraMode === 'first_person' &&
      !this.inVehicle &&
      !this.rovPiloting &&
      isFirearmId(this.equippedTool);
    this.fpWeaponGroup.visible = showFp;
    if (showFp) {
      const sprintBlend = this.isSprintingNow && speed > 1.5 && !this.isAiming && reloadProgress <= 0 ? 1 : 0;
      const moveBobFreq = this.isSprintingNow ? 13.5 : 9.2;
      const moveBobAmp = this.isSprintingNow ? 0.022 : this.isAiming ? 0.003 : 0.011;
      const bobY = Math.min(1, len) * Math.sin(this.clock.elapsedTime * moveBobFreq) * moveBobAmp;
      const bobX = Math.min(1, len) * Math.cos(this.clock.elapsedTime * moveBobFreq * 0.5) * moveBobAmp * 0.7;

      const baseOff = this.isAiming ? wepProf.adsOffset : sprintBlend > 0.5 ? wepProf.sprintOffset : wepProf.hipOffset;
      const drawDip = switchProgress < 1 ? (1 - switchProgress) * 0.16 : 0;
      this.fpWeaponGroup.position.x = THREE.MathUtils.damp(this.fpWeaponGroup.position.x, baseOff.x + bobX, 15, dt);
      this.fpWeaponGroup.position.y = THREE.MathUtils.damp(this.fpWeaponGroup.position.y, baseOff.y + bobY - drawDip, 15, dt);
      this.fpWeaponGroup.position.z = THREE.MathUtils.damp(this.fpWeaponGroup.position.z, baseOff.z, 15, dt);

      const reloadDip = reloadProgress > 0 ? Math.sin(reloadProgress * Math.PI) : 0;
      const magOutCurve =
        reloadProgress > 0 && reloadProgress < 0.36
          ? reloadProgress / 0.36
          : reloadProgress >= 0.36 && reloadProgress < 0.74
          ? 1 - (reloadProgress - 0.36) / 0.38
          : 0;
      const boltKick =
        reloadProgress >= 0.74 && reloadProgress < 1
          ? Math.sin(((reloadProgress - 0.74) / 0.26) * Math.PI)
          : 0;
      const inspectSin = inspectProgress > 0 ? Math.sin(inspectProgress * Math.PI) : 0;

      const targetSprintRotX = sprintBlend > 0.5 ? wepProf.sprintOffset.rotX : 0;
      const targetSprintRotY = sprintBlend > 0.5 ? wepProf.sprintOffset.rotY : 0;
      const targetSprintRotZ = sprintBlend > 0.5 ? wepProf.sprintOffset.rotZ : 0;

      const rPitch = wepProf.reloadStyle === 'slide_rack' ? 0.36 : wepProf.reloadStyle === 'warhead_tube' ? 0.65 : 0.52;
      const rRoll = wepProf.reloadStyle === 'drum_latch' ? -0.34 : wepProf.reloadStyle === 'warhead_tube' ? 0.42 : 0.32;

      this.fpWeaponRecoilGroup.position.z =
        this.weaponRecoil * wepProf.recoil.kickZ + boltKick * 0.032;
      this.fpWeaponRecoilGroup.position.y =
        -reloadDip * 0.088 + inspectSin * 0.045 - drawDip * 0.4;
      this.fpWeaponRecoilGroup.rotation.x = THREE.MathUtils.damp(
        this.fpWeaponRecoilGroup.rotation.x,
        this.weaponRecoil * wepProf.recoil.pitchRad -
          reloadDip * rPitch +
          boltKick * 0.14 +
          inspectSin * 0.26 +
          targetSprintRotX -
          drawDip * 1.6,
        18,
        dt
      );
      this.fpWeaponRecoilGroup.rotation.y = THREE.MathUtils.damp(
        this.fpWeaponRecoilGroup.rotation.y,
        targetSprintRotY + inspectSin * 0.42,
        14,
        dt
      );
      this.fpWeaponRecoilGroup.rotation.z = THREE.MathUtils.damp(
        this.fpWeaponRecoilGroup.rotation.z,
        reloadDip * rRoll +
          this.weaponRecoil * wepProf.recoil.rollRad +
          inspectSin * 0.52 +
          targetSprintRotZ,
        16,
        dt
      );

      // Synchronized magazine removal / insertion travel
      this.fpMagMesh.position.y = -0.11 - magOutCurve * 0.22;
      this.fpMagMesh.rotation.z = magOutCurve * 0.25;
      this.fpMinigunRotor.rotation.z = this.minigunRotorAngle + (inspectSin > 0 && wepProf.inspectStyle === 'rotor_spin' ? inspectProgress * Math.PI * 4 : 0);

      const flashOn = this.muzzleFlashTimer > 0;
      this.fpMuzzleFlash.visible = flashOn;
      if (flashOn) {
        const fs = 0.85 + Math.random() * 0.55;
        this.fpMuzzleFlash.scale.set(fs, fs, fs * 1.4);
        this.fpMuzzleFlash.rotation.z += dt * 32;
      }
      this.fpMuzzleLight.intensity = flashOn ? 4.8 : 0;
    }
  }

  private getLocalWaterSurfaceY(x: number, y: number, z: number): number {
    if (
      z <= DEEP_LAKE_BOUNDS.maxZ &&
      z >= DEEP_LAKE_BOUNDS.minZ &&
      x > DEEP_LAKE_BOUNDS.minX &&
      x < DEEP_LAKE_BOUNDS.maxX
    ) {
      return this.world.expansion.upperCatchmentWater.position.y;
    }
    if (z < -48 && z > -245 && x > -125 && x < 228) {
      return this.world.upperWaterMesh.position.y;
    }
    if (z >= -5.8 && z < 205 && x > -130 && x < 12) {
      return this.world.secondaryWaterMesh.position.y;
    }
    if (z >= OCEAN_Z_MIN) {
      return OCEAN_WATER_SURFACE_Y;
    }
    if (
      x >= 43 &&
      x <= 66 &&
      z >= -28 &&
      z <= 8 &&
      this.hydro.level330.tunnelFloodDepth > 0.7 &&
      y <= 2.0 + this.hydro.level330.tunnelFloodDepth
    ) {
      return 2.0 + this.hydro.level330.tunnelFloodDepth;
    }
    return this.floodSurgeY;
  }

  private applyHydroTorrentHazards(dt: number): void {
    // 0. Active Turbine Runner Blades & High-Pressure Ejection Plunge (Catwalk deck below Y=4 stays cleanly passable!)
    for (let i = 0; i < this.world.turbineXs.length; i++) {
      const tb = this.turbines[i];
      if (!tb || !tb.active) continue;
      const tx = this.world.turbineXs[i];
      const inRunnerOrArc =
        Math.abs(this.playerPos.x - tx) < 2.8 &&
        this.playerPos.z >= -4.8 &&
        this.playerPos.z <= 2.4 &&
        this.playerPos.y >= 4.4 &&
        this.playerPos.y <= 9.6;
      const inPlungeBoil =
        Math.abs(this.playerPos.x - tx) < 3.0 &&
        this.playerPos.z >= 1.8 &&
        this.playerPos.z <= 6.8 &&
        this.playerPos.y < 4.4;
      if (inRunnerOrArc || inPlungeBoil) {
        this.lastUniqueDeath = {
          causeId: 'turbine_shrapnel',
          title: `TURBINE #${tb.id} HYDRO-BLADE EJECTION`,
          criteriaMet: `Entered active Turbine #${tb.id} high-pressure discharge zone (active RPM: ${tb.rpm})`,
          fatalRadiusM: 3.0,
          actualDistanceM: Math.round(Math.abs(this.playerPos.x - tx) * 10) / 10,
          altitudeDeltaM: Math.round((this.playerPos.y - 7.6) * 10) / 10,
          gearBypassHint: 'Shut down Turbine via Control Room/Tablet before entering bay',
          timestampSec: Math.round(this.clock.getElapsedTime()),
        };
        this.triggerPlayerDeathIntoWater(`Blasted into pieces & thrown into water by active Turbine ${tb.id}!`, 26);
        return;
      }
    }

    // 1. Exterior Release Valves remain dry downstream (water discharges strictly through active turbines)

    // 2. Dam Throat Breach Gushing Water Jet
    if (
      (this.breachActive || this.damIntegrity < 75) &&
      this.playerPos.x >= -23 &&
      this.playerPos.x <= -7 &&
      this.playerPos.z >= -32 &&
      this.playerPos.z <= 8 &&
      this.playerPos.y < 38
    ) {
      this.playerPos.z += 24 * dt;
      this.playerVel.y -= 18 * dt;
      this.health = Math.max(0, this.health - 65 * dt);
      if (!this.activeAlert) this.showAlert('DANGER: Dam throat breach jet!');
      if (this.health <= 0) {
        this.lastUniqueDeath = {
          causeId: 'breach_jet',
          title: 'THROAT BREACH HIGH-PRESSURE WATER JET',
          criteriaMet: 'Entered breached center dam throat (X:-23..-7, Y<38m) during structural fracture',
          fatalRadiusM: 16,
          actualDistanceM: Math.round(Math.abs(this.playerPos.x + 15) * 10) / 10,
          altitudeDeltaM: Math.round((this.playerPos.y - 12) * 10) / 10,
          gearBypassHint: 'Equip Aegis Shield or deploy Hard-Light Flood Barriers before crossing breach',
          timestampSec: Math.round(this.clock.getElapsedTime()),
        };
        this.triggerPlayerDeathIntoWater('Shattered by dam throat breach blast and swept into water!', 28);
        return;
      }
    }

    // 3. Water Drain - ΔP Intake Suction (past yellow safety buoys)
    if (
      this.isSwimming &&
      this.playerPos.x >= -104 &&
      this.playerPos.x <= -68 &&
      this.playerPos.z >= -9 &&
      this.playerPos.z <= 4.8
    ) {
      this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, -85, 1.8, dt);
      this.playerPos.z -= 6.5 * dt;
      this.health = Math.max(0, this.health - 48 * dt);
      if (!this.activeAlert) this.showAlert('DANGER: WATER DRAIN ΔP SUCTION — SWIM AWAY!');
      if (this.health <= 0) {
        this.lastUniqueDeath = {
          causeId: 'intake_vortex',
          title: 'DELTA-P DRAINAGE INTAKE ENTRAPMENT',
          criteriaMet: 'Swam past yellow hazard buoys into active Delta-P intake suction (-104<=X<=-68)',
          fatalRadiusM: 16,
          actualDistanceM: Math.round(Math.abs(this.playerPos.x + 85) * 10) / 10,
          altitudeDeltaM: 0,
          gearBypassHint: 'Never cross yellow ΔP safety buoys; use Grapple tether if pulled',
          timestampSec: Math.round(this.clock.getElapsedTime()),
        };
        this.triggerPlayerDeathIntoWater('Pulled into Water Drain ΔP!', 14);
      }
    }
  }

  private pollGamepadInput(dt: number): void {
    this.gamepadMoveScratch.x = 0;
    this.gamepadMoveScratch.y = 0;
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    let pad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      const candidate = pads[i];
      if (candidate && candidate.connected) {
        pad = candidate;
        break;
      }
    }
    if (!pad) {
      this.prevGamepadJump = false;
      this.prevGamepadInteract = false;
      this.prevGamepadReload = false;
      this.prevGamepadCam = false;
      if (this.prevGamepadTrigger) {
        this.prevGamepadTrigger = false;
        this.triggerPrimaryAction(false);
      }
      return;
    }

    const deadzone = 0.16;
    const lx = pad.axes[0] ?? 0;
    const ly = pad.axes[1] ?? 0;
    if (Math.abs(lx) > deadzone) this.gamepadMoveScratch.x = lx;
    if (Math.abs(ly) > deadzone) this.gamepadMoveScratch.y = ly;

    const rx = pad.axes[2] ?? 0;
    const ry = pad.axes[3] ?? 0;
    if (Math.abs(rx) > deadzone) {
      this.cameraYaw -= rx * 2.4 * dt;
    }
    if (Math.abs(ry) > deadzone) {
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + ry * 1.8 * dt, -0.45, 1.15);
    }

    const btns = pad.buttons;
    const jumpDown = Boolean(btns[0]?.pressed);
    if (jumpDown && !this.prevGamepadJump) this.triggerJump();
    this.prevGamepadJump = jumpDown;

    const interactDown = Boolean(btns[2]?.pressed);
    if (interactDown && !this.prevGamepadInteract) this.triggerInteract();
    this.prevGamepadInteract = interactDown;

    const reloadDown = Boolean(btns[3]?.pressed);
    if (reloadDown && !this.prevGamepadReload) this.triggerReload();
    this.prevGamepadReload = reloadDown;

    const camDown = Boolean(btns[1]?.pressed);
    if (camDown && !this.prevGamepadCam) this.cycleCameraMode();
    this.prevGamepadCam = camDown;

    const trigDown = Boolean(btns[7]?.pressed || (btns[7]?.value ?? 0) > 0.35);
    if (trigDown !== this.prevGamepadTrigger) {
      this.prevGamepadTrigger = trigDown;
      this.triggerPrimaryAction(trigDown);
    }
  }

  private hitsWall(x: number, y: number, z: number): boolean {
    return this.world.spatialIndex.hitsWall(x, y, z, 0.45);
  }

  private notifyConduitTransit(conduit: SpillwayConduitDescriptor, elapsed: number): void {
    if (elapsed - this.lastConduitNotifySec < 9.0) return;
    this.lastConduitNotifySec = elapsed;
    const isForward = this.conduitTravelDir === 1;
    const dest = isForward
      ? conduit.targetZone === 'primary_reservoir'
        ? 'Primary Reservoir'
        : 'Secondary Reservoir'
      : conduit.id === 'lake_to_primary'
      ? 'Deep Lake Opening'
      : 'Primary Reservoir Cup Opening';
    const dirLabel = isForward ? 'Opening → Exit' : 'Exit → Opening';
    this.showAlert(`${conduit.label} 29m Conduit (${dirLabel}) — Suction Transit to ${dest}`);
  }

  private stepConduitContainment(
    pos: THREE.Vector3,
    dt: number,
    allowGalleryDeckExclusion: boolean,
    moveGuide?: { dx: number; dy: number; dz: number; ascend?: boolean; descend?: boolean }
  ): SpillwayConduitDescriptor | null {
    if (allowGalleryDeckExclusion) {
      // Do not pull player off the walkable side inspection catwalks unless they step into the giant water bore
      const onPrimaryGallery =
        pos.x >= -135.2 &&
        pos.x <= -131.8 &&
        pos.z >= -80.0 &&
        pos.z <= 40.0 &&
        pos.y >= 6.0 &&
        pos.y <= 11.2;
      const onLakeGallery =
        pos.x >= -101.2 &&
        pos.x <= -97.8 &&
        pos.z >= -402.0 &&
        pos.z <= -244.0 &&
        pos.y >= 54.5 &&
        pos.y <= 60.5;
      if (onPrimaryGallery || onLakeGallery) {
        return null;
      }
    }

    const conduits = this.world.morningGlory.conduits;
    for (let cIdx = 0; cIdx < conduits.length; cIdx++) {
      const c = conduits[cIdx];

      // 1. Check Cup-Shaped Overflow Funnel Intake Mouth (Opening <-> Exit bidirectional suction)
      const dx = pos.x - c.funnelCenter.x;
      const dz = pos.z - c.funnelCenter.z;
      const distH = Math.hypot(dx, dz);

      if (
        this.conduitPortalCooldown <= 0 &&
        dt > 0 &&
        distH >= c.funnelRadius - 1.0 &&
        distH <= c.funnelRadius + 28.0 &&
        pos.y <= c.crestY + 3.0 &&
        pos.y >= c.throatY - 22.0
      ) {
        // Strong radial suction draw toward the 44m Cup Mouth (skip if player is walking above rim walkway)
        if (!(allowGalleryDeckExclusion && pos.y >= c.crestY + 1.8)) {
          const suctionFactor = 1.0 - (distH - (c.funnelRadius - 1.0)) / 29.0;
          const pullSpeed = 4.6 + Math.max(0, suctionFactor) * 8.8;
          if (distH > 0.2) {
            pos.x -= (dx / distH) * pullSpeed * dt;
            pos.z -= (dz / distH) * pullSpeed * dt;
          }
          pos.y = THREE.MathUtils.damp(pos.y, c.crestY - 0.8, 2.2, dt);
        }
      }

      if (distH <= c.funnelRadius + 2.5 && pos.y >= c.throatY - 1.5 && pos.y <= c.crestY + 2.5) {
        if (distH < c.funnelRadius - 0.7 && pos.y <= c.crestY + 1.8) {
          if (this.conduitPortalCooldown > 0) continue;

          // If riding Exit -> Opening and reaching/ascending past the crest, eject cleanly into upstream water body!
          if (
            this.conduitTravelDir === -1 &&
            (pos.y >= c.crestY + 0.45 || (moveGuide?.ascend && pos.y >= c.crestY - 0.8))
          ) {
            this.conduitPortalCooldown = 2.6;
            const outAng = distH > 0.4 ? Math.atan2(dz, dx) : 0.4;
            pos.x = c.funnelCenter.x + Math.cos(outAng) * (c.funnelRadius + 3.5);
            pos.z = c.funnelCenter.z + Math.sin(outAng) * (c.funnelRadius + 3.5);
            pos.y = c.crestY + 0.6;
            this.emitSplash(pos.x, c.crestY + 0.2, pos.z, 18, 7.0, 8.0);
            this.showAlert(`${c.label} — Emerged at Cup Opening (Exit → Opening)`);
            return null;
          }

          if (dt > 0) {
            if (!this.inConduitPipe) {
              this.conduitTravelDir = 1;
            }
            if (moveGuide?.ascend || (moveGuide && moveGuide.dy > 0.3)) {
              this.conduitTravelDir = -1;
            } else if (moveGuide?.descend || (moveGuide && moveGuide.dy < -0.3)) {
              this.conduitTravelDir = 1;
            }
            const funnelT = THREE.MathUtils.clamp((pos.y - c.throatY) / Math.max(1, c.crestY - c.throatY), 0, 1);
            const maxFunnelR = THREE.MathUtils.lerp(c.shaftRadius - 1.4, c.funnelRadius - 1.4, funnelT);
            if (distH > maxFunnelR && distH > 0.05) {
              const s = maxFunnelR / distH;
              pos.x = c.funnelCenter.x + dx * s;
              pos.z = c.funnelCenter.z + dz * s;
            }
            pos.x = THREE.MathUtils.damp(pos.x, c.funnelCenter.x, 1.5, dt);
            pos.z = THREE.MathUtils.damp(pos.z, c.funnelCenter.z, 1.5, dt);
            pos.y += (this.conduitTravelDir === 1 ? -8.4 : 11.8) * dt;
          }
          return c;
        }
      }

      // 2. Exit Portal Bidirectional Suction Field (pulls nearby water entities into Exit -> Opening)
      const distOutlet = pos.distanceTo(c.outletPos);
      if (
        this.conduitPortalCooldown <= 0 &&
        dt > 0 &&
        !this.inConduitPipe &&
        distOutlet <= c.tunnelRadius + 28.0
      ) {
        const pullPct = 1.0 - distOutlet / (c.tunnelRadius + 28.0);
        const exitPull = (4.8 + pullPct * 9.0) * dt;
        _conduitRad.copy(c.outletPos).sub(pos);
        const lenOut = _conduitRad.length();
        if (lenOut > 0.2) {
          pos.addScaledVector(_conduitRad, exitPull / lenOut);
        }
        if (distOutlet <= c.tunnelRadius + 1.8 && pos.y <= c.outletPos.y + c.tunnelRadius + 1.0) {
          this.conduitTravelDir = -1;
          c.curve.getPointAt(0.985, _conduitSamplePt);
          pos.lerp(_conduitSamplePt, 0.55);
          this.notifyConduitTransit(c, this.clock.getElapsedTime());
          return c;
        }
      }

      // 3. Sample nearest point along the 26m shaft -> circular bottom bend -> 29m middle outlet tunnel
      let bestT = 0;
      let bestDistSq = Infinity;
      const coarseSteps = 32;
      for (let i = 0; i <= coarseSteps; i++) {
        const t = i / coarseSteps;
        c.curve.getPointAt(t, _conduitSamplePt);
        const d2 = pos.distanceToSquared(_conduitSamplePt);
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestT = t;
        }
      }
      const span = 1 / coarseSteps;
      let refinedT = bestT;
      for (let j = -3; j <= 3; j++) {
        const t = THREE.MathUtils.clamp(bestT + (j / 3) * span, 0, 1);
        c.curve.getPointAt(t, _conduitSamplePt);
        const d2 = pos.distanceToSquared(_conduitSamplePt);
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          refinedT = t;
        }
      }

      c.curve.getPointAt(refinedT, _conduitSamplePt);
      c.curve.getTangentAt(refinedT, _conduitSampleTan);
      const junctionMix = THREE.MathUtils.smoothstep(refinedT, 0.43, 0.52);
      const innerR = THREE.MathUtils.lerp(c.shaftRadius, c.tunnelRadius, junctionMix);
      const pastOutlet =
        refinedT >= 0.99 &&
        _conduitRad.copy(pos).sub(_conduitSamplePt).dot(_conduitSampleTan) > 2.2;
      const radialDist = Math.hypot(
        pos.x - _conduitSamplePt.x,
        pos.y - _conduitSamplePt.y,
        pos.z - _conduitSamplePt.z
      );

      if (!pastOutlet && radialDist <= innerR + 1.8) {
        if (this.conduitPortalCooldown > 0 && refinedT >= 0.96) continue;

        if (this.conduitTravelDir === 1 && refinedT >= 0.985 && dt > 0) {
          // Cleanly eject at exit portal into destination reservoir
          this.conduitPortalCooldown = 2.6;
          pos.copy(c.outletPos).addScaledVector(_conduitSampleTan, 5.5);
          this.emitSplash(pos.x, pos.y + 0.2, pos.z, 20, 7.5, 8.5);
          return null;
        }

        const maxWallR = innerR - 1.4;
        if (radialDist > maxWallR && radialDist > 0.001) {
          _conduitRad
            .copy(pos)
            .sub(_conduitSamplePt)
            .multiplyScalar(maxWallR / radialDist);
          pos.copy(_conduitSamplePt).add(_conduitRad);
        }

        if (dt > 0) {
          let steerAlign = 0;
          if (moveGuide) {
            _conduitMoveVec.set(moveGuide.dx, moveGuide.dy, moveGuide.dz);
            steerAlign = _conduitMoveVec.dot(_conduitSampleTan);
            if (steerAlign > 0.22) {
              this.conduitTravelDir = 1;
            } else if (steerAlign < -0.22 || (refinedT < 0.35 && moveGuide.ascend)) {
              this.conduitTravelDir = -1;
            }
          }
          const baseDrift = refinedT < 0.44 ? 11.2 : 13.6;
          const steerBoost = Math.abs(steerAlign) * 11.5;
          pos.addScaledVector(_conduitSampleTan, this.conduitTravelDir * (baseDrift + steerBoost) * dt);
        }
        return c;
      }
    }
    return null;
  }

  private updateCamera(dt: number, elapsed: number): void {
    if (this.previewStage === 'intro') {
      // Exact 3-stage cinematic startup tour using existing dam world geometry
      const pose = evaluateStartupTourCamera(this.introElapsed);
      if (pose.stage === 'title_reveal' && !this.startupTitleAudioPlayed) {
        this.startupTitleAudioPlayed = true;
        this.sound.playCinematicTitleImpact();
      }
      _v1.set(pose.camPos[0], pose.camPos[1], pose.camPos[2]);
      _v2.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      if (this.snapCameraNextFrame) {
        this.camera.position.copy(_v1);
        this.snapCameraNextFrame = false;
      } else {
        this.camera.position.lerp(_v1, 1 - Math.exp(-5.0 * dt));
      }
      if (Math.abs(this.camera.fov - pose.fov) > 0.08) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, pose.fov, 6.0, dt);
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(_v2);
      return;
    }

    // Optional, player-initiated Blood Moon & Titan Encounter cinematic shot (never pauses world or forces control)
    const activeBmShot = this.titanEncounterDirector.activeCinematicShot;
    const activeConclusion = this.titanEncounterDirector.activeConclusionCinematic;
    if (this.previewStage === 'playing' && (activeBmShot || activeConclusion)) {
      const chCoords: [number, number, number] = [
        this.aetherChernobog.state.x,
        this.aetherChernobog.state.y,
        this.aetherChernobog.state.z,
      ];
      const vxCoords: [number, number, number] = [
        this.voraxis.state.x,
        this.voraxis.state.y,
        this.voraxis.state.z,
      ];
      const frame = activeConclusion
        ? computeConclusionCinematicFrame(
            activeConclusion,
            chCoords,
            vxCoords,
            this.lastBloodMoonOutput.lighting.moonDir,
            elapsed
          )
        : computeCinematicShotFrame(
            activeBmShot!,
            chCoords,
            vxCoords,
            this.lastBloodMoonOutput.lighting.moonDir,
            elapsed
          );
      _v1.set(frame.position[0], frame.position[1], frame.position[2]);
      _v2.set(frame.lookAt[0], frame.lookAt[1], frame.lookAt[2]);
      this.camera.position.lerp(_v1, 1 - Math.exp(-2.8 * dt));
      if (Math.abs(this.camera.fov - frame.fov) > 0.12) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, frame.fov, 3.2, dt);
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(_v2);
      return;
    }

    if (
      (this.previewStage === 'overview' ||
        this.previewStage === 'vehicle_garage' ||
        this.previewStage === 'ecosystem_select') &&
      this.overviewTarget
    ) {
      const orbit = computeOrbitCameraPose({
        target: this.overviewTarget.target,
        distance: this.overviewDist,
        yawRad: this.overviewYaw,
        pitchRad: this.overviewPitch,
      });
      _v1.set(orbit.camPos[0], orbit.camPos[1], orbit.camPos[2]);
      _v2.set(orbit.lookAt[0], orbit.lookAt[1], orbit.lookAt[2]);
      if (this.snapCameraNextFrame) {
        this.camera.position.copy(_v1);
        this.snapCameraNextFrame = false;
      } else {
        this.camera.position.lerp(_v1, 1 - Math.exp(-5.5 * dt));
      }
      if (Math.abs(this.camera.fov - this.overviewTarget.fov) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.overviewTarget.fov, 6.0, dt);
        this.camera.updateProjectionMatrix();
      }
      this.camera.lookAt(_v2);
      return;
    }

    if (this.previewStage !== 'playing') {
      // Scenic alpine & dam panoramic orbit matching the Main Page screenshot
      _v1.set(-48 + Math.sin(elapsed * 0.18) * 14, 34 + Math.cos(elapsed * 0.15) * 3, 72);
      _v2.set(-12, 24, -18);
      if (this.snapCameraNextFrame) {
        this.camera.position.copy(_v1);
        this.snapCameraNextFrame = false;
      } else {
        this.camera.position.lerp(_v1, 1 - Math.exp(-3 * dt));
      }
      this.camera.lookAt(_v2);
      return;
    }

    // Continuous camera control for players — optional Director Flyover transitions cleanly with [Space]/[B]
    if (this.cinematicDirector.isFlyoverBlockingCamera()) {
      if (this.cinematicDirector.sampleCamera(dt, _v1, _v2)) {
        this.camera.position.lerp(_v1, 1 - Math.exp(-7 * dt));
        this.camera.lookAt(_v2);
        return;
      }
    }

    const shakeMag = this.seismicShake * 0.55;
    const shakeX = shakeMag > 0.005 ? Math.sin(elapsed * 37.0) * shakeMag : 0;
    const shakeY = shakeMag > 0.005 ? Math.cos(elapsed * 43.0) * shakeMag * 0.7 : 0;

    // Morning Glory Spillway Interactive Inspection Camera Modes
    if (this.spillwayInspectionMode === 'overhead') {
      const orb = elapsed * 0.22;
      _v1.set(
        MORNING_GLORY_CENTER_X + Math.sin(orb) * 26 + shakeX,
        96 + shakeY,
        MORNING_GLORY_CENTER_Z - 34 + Math.cos(orb) * 16
      );
      _v2.set(MORNING_GLORY_CENTER_X, 55, MORNING_GLORY_CENTER_Z);
      this.camera.position.lerp(_v1, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(_v2);
      return;
    }

    if (this.spillwayInspectionMode === 'cutaway') {
      const sway = Math.sin(elapsed * 0.16) * 18;
      _v1.set(-206 + shakeX, 46 + shakeY, -30 + sway);
      _v2.set(-102, 22, -36);
      this.camera.position.lerp(_v1, 1 - Math.exp(-7 * dt));
      this.camera.lookAt(_v2);
      return;
    }

    // CCTV Live Feed Camera Override
    if (this.activeCctvId !== null) {
      const camNode = this.world.facilities.cctvCameraNodes[this.activeCctvId - 1];
      if (camNode) {
        this.camera.position.lerp(camNode.pos, 1 - Math.exp(-9 * dt));
        this.camera.lookAt(camNode.lookAt);
        return;
      }
    }

    if (this.rovPiloting) {
      const camDist = this.inConduitPipe ? 5.6 : 7.4;
      const targetX = this.rovPos.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist + shakeX;
      const targetY = this.rovPos.y + 1.4 + Math.sin(this.cameraPitch) * camDist + shakeY;
      const targetZ = this.rovPos.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist;
      const minRovCamY = this.inConduitPipe
        ? this.rovPos.y - 4.0
        : this.rovPos.y < 6.0 && this.rovPos.z <= -340
        ? getSubterraneanFloorAndBounds(targetX, this.rovPos.y, targetZ).floorY + 1.1
        : Math.max(1.2, this.world.getTerrainHeight(targetX, targetZ) + 0.9);
      _v1.set(targetX, Math.max(minRovCamY, targetY), targetZ);
      this.camera.position.lerp(_v1, 1 - Math.exp(-12 * dt));
      this.camera.lookAt(this.rovPos);
      return;
    }

    if (this.cameraMode === 'cinematic') {
      const ang = elapsed * 0.22;
      _v1.set(Math.cos(ang) * 95 + shakeX, 58 + Math.sin(ang * 0.7) * 14 + shakeY, -160 + Math.sin(ang) * 195);
      _v2.set(-12, 34, -220);
      this.camera.position.lerp(_v1, 1 - Math.exp(-3.5 * dt));
      this.camera.lookAt(_v2);
      return;
    }

    if (this.cameraMode === 'overview') {
      _v1.set(-15 + shakeX, 38 + shakeY, 54);
      _v2.set(-15, 11, -18);
      this.camera.position.lerp(_v1, 1 - Math.exp(-6 * dt));
      this.camera.lookAt(_v2);
      return;
    }

    if (this.cameraMode === 'first_person' && !this.inVehicle) {
      _v1.set(this.playerPos.x + shakeX * 0.4, this.playerPos.y + 1.95 + shakeY * 0.4, this.playerPos.z);
      this.camera.position.copy(_v1);
      const lookDist = 12;
      const effPitch = THREE.MathUtils.clamp(this.cameraPitch + this.recoilCameraKick, -1.25, 1.25);
      const effYaw = this.cameraYaw + this.recoilYawKick;
      _v2.set(
        _v1.x - Math.sin(effYaw) * Math.cos(effPitch) * lookDist,
        _v1.y - Math.sin(effPitch) * lookDist,
        _v1.z - Math.cos(effYaw) * Math.cos(effPitch) * lookDist
      );
      this.camera.lookAt(_v2);
      return;
    }

    // Smooth 3rd-Person Follow Orbit Camera (scales distance seamlessly per vehicle type & inside underground pipe galleries)
    const inUndergroundTunnelGallery =
      !this.inVehicle &&
      ((this.playerPos.x >= -136.5 && this.playerPos.x <= -131.0 && this.playerPos.z >= -82 && this.playerPos.z <= 42 && this.playerPos.y < 14) ||
        (this.playerPos.x >= -102.5 && this.playerPos.x <= -96.5 && this.playerPos.z >= -404 && this.playerPos.z <= -242 && this.playerPos.y >= 52 && this.playerPos.y < 66));

    let camDist =
      this.isHelicopterVehicle(this.activeVehicle)
        ? 15.8
        : this.activeVehicle === 'truck' || this.isSubmarineVehicle(this.activeVehicle)
        ? 13.5
        : this.inVehicle
        ? 11.2
        : this.isAiming
        ? 4.8
        : 8.5;
    if (this.inConduitPipe) {
      camDist = Math.min(camDist, 6.2);
    } else if (inUndergroundTunnelGallery) {
      camDist = Math.min(camDist, 4.8);
    }
    const focusY = this.isHelicopterVehicle(this.activeVehicle) ? this.playerPos.y + 2.35 : this.playerPos.y + 1.8;
    const targetX = this.playerPos.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist + shakeX;
    const targetY = focusY + Math.sin(this.cameraPitch) * camDist + shakeY;
    const targetZ = this.playerPos.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist;

    const minCamY = this.inConduitPipe
      ? this.playerPos.y - 4.2
      : inUndergroundTunnelGallery
      ? this.playerPos.y + 0.35
      : this.isHelicopterVehicle(this.activeVehicle)
      ? Math.max(1.2 + this.floodSurgeY, this.playerPos.y + 0.95)
      : this.playerPos.y < 6.0 && this.playerPos.z <= -340
      ? getSubterraneanFloorAndBounds(targetX, this.playerPos.y, targetZ).floorY + 1.1
      : this.isBoatVehicle(this.activeVehicle)
      ? Math.max(
          this.getLocalWaterSurfaceY(targetX, this.playerPos.y, targetZ) + 0.55,
          this.world.getTerrainHeight(targetX, targetZ) + 0.75
        )
      : this.isSwimming || this.isSubmarineVehicle(this.activeVehicle)
      ? Math.max(-48, this.world.getTerrainHeight(targetX, targetZ) + 0.75)
      : 1.2 + this.floodSurgeY;
    _v1.set(targetX, Math.max(minCamY, targetY), targetZ);
    if (this.snapCameraNextFrame || this.camera.position.distanceToSquared(_v1) > 4225) {
      this.camera.position.copy(_v1);
      this.snapCameraNextFrame = false;
    } else {
      const camDamp = this.isDiving ? MOVEMENT_CONFIG.playerDive.cameraDamp : 14;
      this.camera.position.lerp(_v1, 1 - Math.exp(-camDamp * dt));
    }
    const fovCfg = MOVEMENT_CONFIG.cameraFov;
    const targetFov =
      fovCfg.baseDeg +
      (this.isHelicopterVehicle(this.activeVehicle)
        ? fovCfg.helicopterTurboDeg * this.heliTurboState.blend
        : this.isSubmarineVehicle(this.activeVehicle)
        ? fovCfg.submarineTurboDeg * this.subTurboState.blend
        : this.isSwimBoostingNow
        ? fovCfg.swimBoostDeg * Math.max(0.55, this.swimTurboState.blend)
        : this.isSprintingNow && this.currentDisplaySpeedMs > 12
        ? fovCfg.sprintBoostDeg
        : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = dampScalar(this.camera.fov, targetFov, fovCfg.dampRate, dt);
      this.camera.updateProjectionMatrix();
    }
    _v2.set(this.playerPos.x, this.playerPos.y + (this.isCrouchingNow ? 1.25 : 1.65), this.playerPos.z);
    this.camera.lookAt(_v2);
  }

  private drawEvacBoatTimer(boatIdx: number, boat: EvacBoatRuntime): void {
    const view = this.world.evacBoats[boatIdx];
    if (!view) return;
    const ctx = view.timerCanvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
    ctx.fillRect(6, 6, 244, 84);
    ctx.strokeStyle = boat.state === 'waiting' && boat.timer <= 3 ? '#ef4444' : '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 84);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`EVAC BOAT #${boat.id}`, 128, 36);

    ctx.font = 'bold 26px monospace';
    if (boat.state === 'arriving') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('ARRIVING...', 128, 72);
    } else if (boat.state === 'waiting') {
      ctx.fillStyle = boat.timer <= 3 ? '#f87171' : '#fde047';
      ctx.fillText(`${Math.max(0, Math.ceil(boat.timer))}s · [E] BOARD`, 128, 72);
    } else if (boat.state === 'to_tunnel' || boat.state === 'in_tunnel') {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('IN TUNNEL →', 128, 72);
    } else {
      ctx.fillStyle = '#4ade80';
      ctx.fillText('AT EVAC CENTER', 128, 72);
    }
    view.timerTex.needsUpdate = true;
  }

  private updateEvacBoats(dt: number, elapsed: number): void {
    for (let i = 0; i < this.evacBoatStates.length; i++) {
      const b = this.evacBoatStates[i];
      const view = this.world.evacBoats[i];
      if (!view) continue;

      if (!this.evacuationActive || b.state === 'hidden') {
        view.group.visible = false;
        continue;
      }

      if (b.state === 'arriving') {
        if (b.arriveDelay > 0) {
          b.arriveDelay -= dt;
          view.group.visible = false;
          continue;
        }
        view.group.visible = true;
        // Cruise quickly north into Rescue Dock Berth (Z=15.5) so players can board before 20s departure
        b.pos.x = THREE.MathUtils.damp(b.pos.x, b.berthX, 4.5, dt);
        b.pos.z = THREE.MathUtils.damp(b.pos.z, 15.5, 4.2, dt);
        b.yaw = Math.PI;
        if (Math.abs(b.pos.z - 15.5) < 1.2) {
          b.pos.z = 15.5;
          b.state = 'waiting';
          b.timer = this.manualDestruction.active
            ? Math.max(0, this.manualDestruction.countdownSec - 20.0)
            : 6.0;
          b.lastDrawnSec = -1;
        }
      } else if (b.state === 'waiting') {
        view.group.visible = true;
        if (this.manualDestruction.active && this.manualDestruction.phase === 'countdown') {
          b.timer = Math.max(0, this.manualDestruction.countdownSec - 20.0);
        } else {
          b.timer -= dt;
        }
        if (b.timer <= 0) {
          b.timer = 0;
          b.state = 'to_tunnel';
          b.lastDrawnSec = -1;
          if (this.boardedBoatId === b.id) {
            this.showAlert(`Evac Boat #${b.id} departing through Mountain Tunnel to Emergency Evacuation Center!`);
          }
        }
      } else if (b.state === 'to_tunnel') {
        view.group.visible = true;
        const tx = 56;
        const tz = 138;
        const dx = tx - b.pos.x;
        const dz = tz - b.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 2.2) {
          b.pos.x += (dx / dist) * 32 * dt;
          b.pos.z += (dz / dist) * 32 * dt;
          b.yaw = Math.atan2(dx, dz);
        } else {
          b.state = 'in_tunnel';
          b.lastDrawnSec = -1;
        }
      } else if (b.state === 'in_tunnel') {
        view.group.visible = true;
        const tx = 56;
        const tz = 216;
        const dx = tx - b.pos.x;
        const dz = tz - b.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 2.0) {
          b.pos.x += (dx / dist) * 34 * dt;
          b.pos.z += (dz / dist) * 34 * dt;
          b.yaw = Math.atan2(dx, dz);
        } else {
          b.state = 'at_tower';
          b.pos.set(50 + (b.id - 1) * 4.0, 0.15, 220);
          b.yaw = Math.PI;
          b.lastDrawnSec = -1;
          // Safely disembark boarded player onto 3rd Floor Observation Deck overlooking the dams!
          if (this.boardedBoatId === b.id) {
            this.boardedBoatId = null;
            this.playerPos.set(56, 34.4, 234);
            this.playerVel.set(0, 0, 0);
            this.playerYaw = Math.PI;
            this.cameraYaw = Math.PI;
            this.cameraPitch = 0.06;
            this.sound.playPointChime();
            this.showAlert('Arrived safely at 3-Floor Emergency Evacuation Center! Watch the dam collapse from 3F Deck!');
          }
        }
      } else if (b.state === 'at_tower') {
        view.group.visible = true;
      }

      // Sync 3D boat transform + wake splash
      view.group.position.set(b.pos.x, 0.12 + Math.sin(elapsed * 2.8 + i) * 0.1, b.pos.z);
      view.group.rotation.y = b.yaw;
      (view.beacon.material as THREE.MeshBasicMaterial).color.setHex(
        b.state === 'waiting' && b.timer <= 3 && Math.sin(elapsed * 14) > 0 ? 0xef4444 : 0xfacc15
      );

      if ((b.state === 'to_tunnel' || b.state === 'in_tunnel' || b.state === 'arriving') && this.frameCount % 4 === 0) {
        this.emitSplash(b.pos.x, 0.2, b.pos.z, 2, 3.2, 3.6);
      }

      // Redraw overhead timer sign ONLY when integer second or state changes (zero per-frame GC!)
      const secKey = b.state === 'waiting' ? Math.ceil(b.timer) : b.state.length * -100;
      if (secKey !== b.lastDrawnSec) {
        b.lastDrawnSec = secKey;
        this.drawEvacBoatTimer(i, b);
      }
    }
  }

  private updateDamSimulation(dt: number, elapsed: number): void {
    let activeCount = 0;
    for (let i = 0; i < this.turbines.length; i++) {
      if (this.turbines[i].active) activeCount++;
    }

    // Hydrostatic Head Pressure Ratio H/H0 and Torricelli Orifice Velocity sqrt(H/H0)
    const headHeight = Math.max(20, this.waterLevel - 110);
    const headRatio = THREE.MathUtils.clamp(headHeight / 140, 0.25, 1.85);
    const torricelliSqrt = Math.sqrt(headRatio);
    this.headFactor = torricelliSqrt;

    let totalMW = 0;
    for (let i = 0; i < this.turbines.length; i++) {
      const tb = this.turbines[i];
      if (tb.health <= 20) {
        tb.jammed = true;
      } else if (!tb.jammed) {
        tb.jammed = false;
      }
    }

    // Accumulate active leak seepage & structural integrity loss across active procedural fractures + underwater leaks
    let activeUnderwaterLeaks = 0;
    const uLeaks = this.world.expansion.underwaterLeaks;
    for (let i = 0; i < uLeaks.length; i++) {
      if (uLeaks[i].active) activeUnderwaterLeaks++;
    }
    let activeFireCount = 0;
    const fClusters = this.world.expansion.fireClusters;
    for (let i = 0; i < fClusters.length; i++) {
      if (fClusters[i].active) activeFireCount++;
    }

    let activeLeakCount = activeUnderwaterLeaks;
    let activeFractureCount = 0;
    let fractureDrain = 0;
    let integrityDrain = activeUnderwaterLeaks * 0.22 + this.disasterDirector.earthquakeIntensity * 0.55;
    for (let i = 0; i < this.fractures.length; i++) {
      const f = this.fractures[i];
      if (!f.active) continue;
      activeLeakCount++;
      activeFractureCount++;
      f.severity = Math.min(1.0, f.severity + dt * (0.012 + Math.max(0, headRatio - 0.75) * 0.022));
      fractureDrain += (0.28 + f.severity * 0.75) * torricelliSqrt;
      integrityDrain += 0.36 + f.severity * 0.72;
    }

    // Step Two-Dam Hydro Simulation & Dynamic Disaster Director
    const prevEmvAuto = this.hydro.level330.autoTriggered;
    const hydroRes = this.hydro.step({
      dt,
      waterLevel: this.waterLevel,
      safetyLevel: this.safetyLevel,
      criticalLevel: this.criticalLevel,
      breachActive: this.breachActive,
      damIntegrity: this.damIntegrity,
      fractureDrain: fractureDrain + activeUnderwaterLeaks * 0.45,
      rainEnabled: this.weatherState.effectiveRainEnabled,
      isStorm: this.weatherState.effectiveTimeOfDay === 'storm',
      landslideBlocked: this.disasterDirector.landslideBlocked,
      earthquakeActive: this.disasterDirector.earthquakeIntensity > 0,
      floodSurgeMultiplier: this.disasterDirector.floodSurgeMultiplier,
      extremeInflowMultiplier: this.disasterDirector.extremeInflowMultiplier,
      activeFires: activeFireCount,
      turbines: this.turbines,
    });

    totalMW = hydroRes.totalMw;
    this.headFactor = hydroRes.headFactor;
    this.flowRate = hydroRes.netFlowRate;

    if (!prevEmvAuto && this.hydro.level330.autoTriggered) {
      this.sound.playValveGear();
      this.showAlert('LEVEL-330 AUTO OVERFLOW TRIGGERED! Emergency Pipe Valves opening automatically!');
    }

    // Step Structural Health Manager (Part 13)
    let builtBarriers = 0;
    const bSlots = this.world.facilities.barrierSlots;
    for (let i = 0; i < bSlots.length; i++) {
      if (bSlots[i].built) builtBarriers++;
    }
    const structRes = this.structural.step({
      dt,
      elapsed,
      waterLevel: this.waterLevel,
      safetyLevel: this.safetyLevel,
      upperReservoirLevel: this.hydro.primaryDam.upperReservoirLevel,
      tunnelFloodDepth: this.hydro.level330.tunnelFloodDepth,
      downstreamHeightM: hydroRes.downstreamRiverHeightM,
      earthquakeIntensity: this.disasterDirector.earthquakeIntensity,
      rupturedPipeActive: this.disasterDirector.rupturedPipeActive,
      landslideBlocked: this.disasterDirector.landslideBlocked,
      activeFires: activeFireCount,
      blackoutActive: this.hydro.grid.blackoutActive,
      underwaterLeaks: activeUnderwaterLeaks,
      activeFractures: activeFractureCount,
      constructedBarriers: builtBarriers,
    });

    // Update Oxygen while swimming underwater (scuba triples stamina; zero-damage inside Cup Spillway pipes!)
    if (this.inConduitPipe) {
      this.oxygenPct = Math.min(100, this.oxygenPct + 25 * dt);
    } else if (this.isSwimming && !this.isSubmarineVehicle(this.activeVehicle)) {
      const localWaterSurfaceY = this.getLocalWaterSurfaceY(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const subSurface = this.playerPos.y < localWaterSurfaceY - 1.2;
      if (subSurface) {
        const baseDrain = this.inventory.includes('scuba') ? 1.8 : 6.5;
        const drain = baseDrain * this.lastPrimaryHazardResult.oxygenDrainMultiplier;
        this.oxygenPct = Math.max(0, this.oxygenPct - drain * dt);
        if (this.oxygenPct <= 0) {
          this.health = Math.max(0, this.health - 12 * dt);
        }
      } else {
        this.oxygenPct = Math.min(100, this.oxygenPct + 25 * dt);
      }
      if (this.lastPrimaryHazardResult.healthDamagePerSec > 0 && this.previewStage === 'playing') {
        this.health = Math.max(0, this.health - this.lastPrimaryHazardResult.healthDamagePerSec * dt);
        if (this.health <= 0) {
          this.triggerPlayerDeathIntoWater('Overwhelmed by Primary Reservoir aquatic hazard!', 18);
        }
      }
    } else {
      this.oxygenPct = Math.min(100, this.oxygenPct + 35 * dt);
    }

    // Periodic Emergency Siren audio pulse when active
    if (this.sirenActive && elapsed >= this.nextSirenPulse) {
      this.nextSirenPulse = elapsed + 2.6;
      this.sound.playSirenWail();
    }

    if (this.previewStage === 'playing') {
      this.disasterDirector.update(dt, true, this.getDisasterCallbacks());

      // Automatic firefighting pump suppresses active fires when running
      const firePump = this.hydro.pumps.find((p) => p.role === 'firefighting');
      if (firePump && firePump.running && !firePump.fault) {
        this.world.expansion.fireClusters.forEach((f, idx) => {
          if (f.active) {
            f.intensity = Math.max(0, f.intensity - dt * 0.08);
            if (f.intensity <= 0.05) {
              f.active = false;
              f.group.visible = false;
              const tx = this.hydro.grid.transformers[idx];
              if (tx) tx.onFire = false;
            }
          }
        });
      }

      // Crashing cargo aircraft ballistic sequence -> Switchyard / Plaza impact
      if (this.aircraftProgress > 0 && this.aircraftProgress < 1.0) {
        this.aircraftProgress += dt * 0.24;
        const p = Math.min(1, this.aircraftProgress);
        const ac = this.world.expansion.aircraftGroup;
        ac.visible = true;
        ac.position.set(
          THREE.MathUtils.lerp(-145, 78, p),
          THREE.MathUtils.lerp(130, 9.2, p),
          THREE.MathUtils.lerp(-160, 4, p)
        );
        ac.rotation.set(-0.32, Math.PI * 0.35, Math.sin(elapsed * 5.2) * 0.65);
        this.world.expansion.aircraftProps.forEach((pr) => {
          pr.rotation.z += dt * 36;
        });
        if (this.aircraftProgress >= 1.0) {
          ac.visible = false;
          this.world.expansion.crashDebrisGroup.visible = true;
          const crashFire = this.world.expansion.fireClusters[2];
          if (crashFire) {
            crashFire.active = true;
            crashFire.intensity = 1.0;
            crashFire.group.visible = true;
          }
          this.emitSplash(78, 9.5, 4, 24, 14, 16, 2.0, 10);
          this.sound.playExplosion();
          this.seismicShake = Math.max(this.seismicShake, 1.15);
          this.showAlert('IMPACT! Cargo Aircraft crashed by East Switchyard! Use CO₂ Extinguisher immediately!');
        }
      }

      // Manual Destruction Sequence Choreography (Zero natural/random auto-destruction!)
      const mdEvents = this.manualDestruction.step(
        dt,
        this.waterLevel,
        this.hydro.primaryDam.upperReservoirLevel
      );

      if (this.manualDestruction.active && this.manualDestruction.phase === 'countdown') {
        // Keep Primary Dam turbines jammed by raiders throughout the countdown (smooth spin-down to JAMMED stop)
        this.hydro.primaryDam.turbines.forEach((pt) => {
          pt.active = false;
          pt.jammed = true;
          pt.health = Math.min(pt.health, 15);
        });

        this.waterLevel = Math.max(this.waterLevel, mdEvents.targetWaterLevel);
        this.hydro.primaryDam.upperReservoirLevel = Math.max(
          this.hydro.primaryDam.upperReservoirLevel,
          mdEvents.targetPrimaryReservoirLevel
        );
        this.damIntegrity = Math.max(12, 100 - (1 - this.manualDestruction.countdownSec / 30.0) * 78);
        this.seismicShake = Math.max(this.seismicShake, 0.15 + (1 - this.manualDestruction.countdownSec / 30.0) * 0.45);

        if (mdEvents.spawnHoleAtIndex !== null) {
          this.spawnProceduralFracture(0.74 + Math.random() * 0.24);
          this.sound.playExplosion();
          this.showAlert('DAM WALLS CRACKING! Holes opening under extreme reservoir pressure!');
        }

        if (mdEvents.spawnBoatsNow) {
          this.evacuationActive = true;
          this.disasterStage = 'evacuating';
          this.sound.playSirenWail();
          this.cinematicDirector.trigger('breach_imminent', 'pip');
          this.showAlert('4 EVACUATION BOATS ARRIVING AT DOCK! BOARD NOW — DEPARTING AT 20s!');
          this.evacBoatStates.forEach((b, idx) => {
            b.state = 'arriving';
            b.pos.set(b.berthX, 0.15, 48);
            b.arriveDelay = idx * 0.18;
            b.timer = 6.0;
            b.lastDrawnSec = -1;
            b.passengers = 0;
          });
        }

        if (mdEvents.departBoatsNow) {
          this.evacBoatStates.forEach((b) => {
            if (b.state === 'arriving' || b.state === 'waiting') {
              b.state = 'to_tunnel';
              b.timer = 0;
              b.lastDrawnSec = -1;
            }
          });
          this.showAlert('20s MARK: 4 EVACUATION BOATS ENTERING TUNNEL TO EMERGENCY EVACUATION CENTER!');
        }
      }

      if (integrityDrain > 0 && this.manualDestruction.active && (this.disasterStage === 'normal' || this.disasterStage === 'evacuating')) {
        this.damIntegrity = Math.max(8, this.damIntegrity - integrityDrain * dt);
      }
      this.structural.applyOverallIntegritySync(
        this.manualDestruction.active
          ? Math.min(this.damIntegrity, structRes.overallIntegrityPct * 0.35 + this.damIntegrity * 0.65)
          : 100
      );

      if (!this.manualDestruction.active && this.disasterStage === 'normal') {
        // Natural destruction disabled: normal operations safely hold water below safety crest
        this.waterLevel = Math.min(294, hydroRes.waterLevel);
        this.damIntegrity = Math.max(this.damIntegrity, 96);
      } else if (!this.manualDestruction.active && (this.disasterStage === 'normal' || this.disasterStage === 'evacuating')) {
        this.waterLevel = hydroRes.waterLevel;
      }

      // Sync downstream river surge height outside breaking stage
      if (this.disasterStage !== 'breaking' && this.disasterStage !== 'reconstructing') {
        this.floodSurgeY = THREE.MathUtils.damp(this.floodSurgeY, Math.min(3.5, hydroRes.downstreamRiverHeightM), 1.8, dt);
        this.world.waterMesh.position.y = this.floodSurgeY;
        this.world.secondaryWaterMesh.position.y = this.floodSurgeY;
      }

      // Energy Quota progression proportional to real generated Megawatts (+30 Points when 100%)
      if (totalMW > 0 && this.disasterStage === 'normal') {
        this.energyQuota += (totalMW / 210) * 7.25 * dt;
        this.quotaTimeLeft = Math.max(0, this.quotaTimeLeft - dt);
        if (this.energyQuota >= 100) {
          this.energyQuota = 0;
          this.quotaTimeLeft = 60;
          if (this.role === 'engineer' || this.role === 'operator' || this.role === 'security') {
            this.points += 30;
            this.sound.playPointChime();
            this.showAlert('Energy Production Quota Complete! +30 Points');
          }
        } else if (this.quotaTimeLeft <= 0) {
          this.energyQuota = 0;
          this.quotaTimeLeft = 60;
        }
      }

      // Trigger catastrophic collapse strictly when Manual Destruction Countdown reaches 0s!
      if (
        mdEvents.triggerCollapseNow &&
        (this.disasterStage === 'normal' || this.disasterStage === 'evacuating')
      ) {
        this.disasterStage = 'breaking';
        this.disasterTimer = 9.0;
        this.breakElapsed = 0;
        this.breakEventSeq++;
        this.playerImpactedByBreak = false;
        this.peripheralWaveHitApplied = false;
        this.seismicShake = 1.65;
        this.floodSurgeY = 0;
        this.world.waterMesh.position.y = 0;
        this.world.secondaryWaterMesh.position.y = 0;
        this.breachActive = true;
        this.damIntegrity = 0;
        this.lightningFlash = Math.max(this.lightningFlash, 1.05);
        this.sound.playDamRupture();
        this.sound.playExplosion();
        this.cinematicDirector.trigger('dam_collapse');

        // Launch 38 concrete slabs, road sections & steel rebar girders outward from the breach face
        for (let idx = 0; idx < this.world.breachDebrisPool.length; idx++) {
          const d = this.world.breachDebrisPool[idx];
          d.pos.copy(d.homePos);
          d.vel.set(
            (Math.random() - 0.5) * 18,
            2.5 + Math.random() * 14,
            16 + Math.random() * 24
          );
          d.angVel.set(
            (Math.random() - 0.5) * 6.5,
            (Math.random() - 0.5) * 6.5,
            (Math.random() - 0.5) * 6.5
          );
          d.delay = (idx % 6) * 0.08 + Math.random() * 0.05;
          d.splashed = false;
          d.settled = false;
          d.mesh.position.copy(d.pos);
          d.mesh.rotation.set(0, 0, 0);
          d.mesh.visible = true;
        }
        for (let m = 0; m < this.world.breachMistSprites.length; m++) {
          this.world.breachMistSprites[m].visible = true;
        }
        for (let w = 0; w < this.world.waveCrestSprites.length; w++) {
          this.world.waveCrestSprites[w].visible = true;
        }

        // Individual 3D impact-radius calculation at dam collapse epicenter (Local Player + AI Bots + Remote Players)
        const collapseImpact = {
          id: `dam_collapse_${this.breakEventSeq}`,
          kind: 'dam_collapse' as const,
          epicenter: { x: -12, y: 34, z: -38 },
          lethalRadius: 36,
          maxRadius: 70,
          severity: 1.25,
          safeZoneMinZ: 216,
          safeUpstreamMaxZ: -120,
        };
        const collapseRes = this.impactManager.evaluatePlayerImpact(this.getLocalPlayerSnapshot(), collapseImpact);
        this.botManager.evaluateImpact(this.impactManager, collapseImpact, this.world.getGroundHeight);
        if (collapseRes.killed) {
          this.health = 0;
          this.playerImpactedByBreak = true;
          this.impactStatusText = collapseRes.reason;
          this.recordUniqueDeath(collapseRes, collapseImpact);
          this.triggerPlayerDeathIntoWater(collapseRes.reason, 28);
        } else if (collapseRes.damageApplied > 0) {
          this.health = collapseRes.remainingHealth;
          this.impactStatusText = `Collapse Shockwave (${Math.round(collapseRes.distance3D)}m) — -${collapseRes.damageApplied} HP`;
          this.showAlert(this.impactStatusText);
        } else {
          this.impactStatusText = `Outside Collapse Impact Radius (${Math.round(collapseRes.distance3D)}m) — Continuing live!`;
          this.showAlert('CATASTROPHIC DAM WALL BREAK! You are outside the blast core — Watch out for the tidal wave!');
        }
      }

      if (this.disasterStage === 'breaking') {
        this.disasterTimer -= dt;
        this.breakElapsed += dt;
        this.seismicShake = Math.max(0, this.seismicShake - dt * 0.36);
        const prog = THREE.MathUtils.clamp(1 - this.disasterTimer / 9.0, 0, 1);

        // Open jagged sculpted concrete chasm & expose fractured parabolic nappe waterfall
        this.world.damCenterBreakGroup.visible = false;
        this.world.damCenterWallBox.minY = 999;
        this.world.damCenterWallBox.maxY = 999;
        for (const pw of this.world.damCenterParapetWallBoxes) {
          pw.minY = 999;
          pw.maxY = 999;
        }
        this.world.bigHoleGroup.visible = true;
        this.world.bigHoleGroup.scale.set(1, 1, 1);
        this.world.tidalWaveMesh.visible = true;

        // Swell downstream valley flood level physically behind the advancing bore
        const floodTarget = THREE.MathUtils.clamp((prog - 0.06) / 0.85, 0, 1) * 4.8;
        this.floodSurgeY = THREE.MathUtils.damp(this.floodSurgeY, floodTarget, 1.8, dt);
        this.world.waterMesh.position.y = this.floodSurgeY;
        this.world.secondaryWaterMesh.position.y = this.floodSurgeY;

        // Update 38 exploding concrete monoliths & steel girders with ballistic water impacts
        for (let idx = 0; idx < this.world.breachDebrisPool.length; idx++) {
          const d = this.world.breachDebrisPool[idx];
          if (d.settled) continue;
          if (d.delay > 0) {
            d.delay -= dt;
            d.mesh.position.set(
              d.homePos.x + Math.sin(elapsed * 55 + idx) * 0.25,
              d.homePos.y + Math.cos(elapsed * 49 + idx) * 0.2,
              d.homePos.z
            );
            continue;
          }
          d.vel.y -= 24 * dt;
          d.pos.addScaledVector(d.vel, dt);
          d.mesh.rotation.x += d.angVel.x * dt;
          d.mesh.rotation.y += d.angVel.y * dt;
          d.mesh.rotation.z += d.angVel.z * dt;

          if (!d.splashed && d.pos.y <= this.floodSurgeY + 0.3) {
            d.splashed = true;
            this.emitSplash(d.pos.x, this.floodSurgeY + 0.4, d.pos.z, 12, 8.5, 13.0, 1.6, 8.0);
          }
          if (d.pos.y <= -1.2) {
            d.pos.y = -1.2;
            d.settled = true;
            d.vel.set(0, 0, 0);
          }
          d.mesh.position.copy(d.pos);
        }

        // Volumetric billowing spray plumes rising out of the spillway plunge zone
        for (let m = 0; m < this.world.breachMistSprites.length; m++) {
          const sp = this.world.breachMistSprites[m];
          const phase = (this.breakElapsed * 0.55 + m * 0.173) % 1;
          const xBias = ((m % 7) - 3) * 5.2 + Math.sin(m * 2.1 + elapsed * 1.3) * 3.5;
          sp.position.set(
            -12 + xBias,
            this.floodSurgeY + 2.5 + phase * 34.0,
            -16 + Math.pow(phase, 0.8) * 40.0 + ((m % 3) - 1) * 4.0
          );
          const sc = 13.0 + phase * 22.0;
          sp.scale.set(sc, sc * 0.82, 1);
          (sp.material as THREE.SpriteMaterial).opacity = Math.sin(phase * Math.PI) * 0.5;
        }

        // Advance true 3D breaking tsunami bore down the valley & lock 24 crest spray plumes to its lip
        const waveZ = THREE.MathUtils.lerp(-24, 185, prog);
        const waveScaleY = 1.05 + Math.sin(prog * Math.PI) * 0.72;
        const waveScaleZ = 1.0 + prog * 0.45;
        this.world.tidalWaveMesh.position.set(-12, this.floodSurgeY * 0.45, waveZ);
        this.world.tidalWaveMesh.scale.set(1.0, waveScaleY, waveScaleZ);

        for (let w = 0; w < this.world.waveCrestSprites.length; w++) {
          const sp = this.world.waveCrestSprites[w];
          const xNorm = (w / (this.world.waveCrestSprites.length - 1)) * 2 - 1;
          const archEnv = 1.0 - 0.32 * xNorm * xNorm;
          const leadBow = (1.0 - xNorm * xNorm) * 8.5 * waveScaleZ;
          const jitter = Math.sin(elapsed * 9.0 + w * 1.7);
          sp.position.set(
            -12 + xNorm * 82.0,
            this.floodSurgeY * 0.45 + 21.5 * archEnv * waveScaleY + jitter * 1.8,
            waveZ + (5.8 + leadBow) * waveScaleZ + Math.cos(elapsed * 7.0 + w) * 1.4
          );
          const sc = 15.0 + (1.0 - Math.abs(xNorm) * 0.45) * 12.0 + jitter * 2.2;
          sp.scale.set(sc, sc * 0.85, 1);
          (sp.material as THREE.SpriteMaterial).opacity = 0.44 + (1.0 - Math.abs(xNorm) * 0.5) * 0.24;
        }

        // Dense 3D water droplet bursts from overturning wave lip & plunge boil
        if (this.frameCount % 2 === 0) {
          for (let sx = -76; sx <= 52; sx += 32) {
            const xNorm = THREE.MathUtils.clamp((sx + 12) / 88, -1, 1);
            const bowZ = waveZ + (6.5 + (1 - xNorm * xNorm) * 8.5) * waveScaleZ;
            this.emitSplash(
              sx + (Math.random() - 0.5) * 16,
              this.floodSurgeY + (14.5 + (1 - xNorm * xNorm) * 6.5) * waveScaleY,
              bowZ,
              8,
              14,
              18,
              5.5,
              18
            );
          }
          this.emitSplash(-12 + (Math.random() - 0.5) * 26, this.floodSurgeY + 4.5, 10, 18, 16, 16, 5.0, 18);
        }

        // Per-player localized impact check against sweeping tidal wave front
        const waveImpact = {
          id: `tidal_wave_${this.breakEventSeq}`,
          kind: 'tidal_wave' as const,
          epicenter: { x: -12, y: 2, z: waveZ },
          lethalRadius: 24,
          maxRadius: 88,
          waveHalfWidthX: 85,
          waveHalfDepthZ: 26,
          maxHazardHeight: 26,
          safeZoneMinZ: 216,
          severity: 1.15,
        };
        this.botManager.evaluateImpact(this.impactManager, waveImpact, this.world.getGroundHeight);
        if (!this.respawnManager.isPlayerDowned('local_player')) {
          const waveRes = this.impactManager.evaluatePlayerImpact(this.getLocalPlayerSnapshot(), waveImpact);
          if (waveRes.killed) {
            this.health = 0;
            this.playerImpactedByBreak = true;
            this.impactStatusText = waveRes.reason;
            this.recordUniqueDeath(waveRes, waveImpact);
            this.triggerPlayerDeathIntoWater(waveRes.reason, 34);
          } else if (waveRes.damageApplied > 0 && !this.peripheralWaveHitApplied) {
            this.peripheralWaveHitApplied = true;
            this.health = waveRes.remainingHealth;
            this.impactStatusText = `Tidal Surge Fringe Hit (-${waveRes.damageApplied} HP) — Still alive!`;
            this.showAlert(this.impactStatusText);
          }
        }

        if (this.disasterTimer <= 0) {
          this.disasterStage = 'survived';
          this.disasterTimer = 3.2;
          this.world.tidalWaveMesh.visible = false;
          for (let w = 0; w < this.world.waveCrestSprites.length; w++) {
            this.world.waveCrestSprites[w].visible = false;
          }
          this.survivedDisaster =
            !this.playerImpactedByBreak && !this.respawnManager.isPlayerDowned('local_player');
          if (this.survivedDisaster) {
            this.points += 250;
            this.careerProfile.stats.disastersSurvived++;
            this.persistCareer();
            this.sound.playPointChime();
          }
        }
      } else if (this.disasterStage === 'survived') {
        this.disasterTimer -= dt;
        this.breakElapsed += dt;
        // Keep spillway plunge mist flowing out of the breached chasm while floodwaters stand high
        for (let m = 0; m < this.world.breachMistSprites.length; m++) {
          const sp = this.world.breachMistSprites[m];
          const phase = (this.breakElapsed * 0.45 + m * 0.173) % 1;
          const xBias = ((m % 7) - 3) * 5.0;
          sp.position.set(
            -12 + xBias,
            this.floodSurgeY + 2.5 + phase * 30.0,
            -16 + Math.pow(phase, 0.8) * 36.0
          );
          const sc = 12.0 + phase * 18.0;
          sp.scale.set(sc, sc * 0.8, 1);
          (sp.material as THREE.SpriteMaterial).opacity = Math.sin(phase * Math.PI) * 0.4;
        }
        if (this.disasterTimer <= 0) {
          this.disasterStage = 'reconstructing';
          this.manualDestruction.setPhase('reconstructing');
          this.reconstructionProgress = 0;
          this.reconstructionManager.startReconstruction('complete_collapse', this.damIntegrity);
        }
      }

      // POST-SEQUENCE DAM RECONSTRUCTION (runs ONLY after the destruction sequence completes)
      // Strictly never auto-constructs during normal operation, countdown, or active collapse wave.
      const recon = this.reconstructionManager.step({
        dt,
        damIntegrity: this.damIntegrity,
        breachActive: this.breachActive,
        collapsed: this.disasterStage === 'reconstructing' || this.damIntegrity <= 0,
        activeCollapseInProgress:
          this.disasterStage !== 'reconstructing' && !this.reconstructionManager.isReconstructing(),
        fractures: this.fractures,
        structuralSections: this.structural.sections,
        turbines: this.turbines,
        rupturedPipeActive: this.disasterDirector.rupturedPipeActive,
        underwaterLeaksActive: activeUnderwaterLeaks,
      });

      if (recon.isReconstructing) {
        this.reconstructionProgress = recon.progressPct;
        this.reconstructionPhaseLabel = recon.phase;
        this.damIntegrity = Math.max(this.damIntegrity, recon.targetDamIntegrity);

        if (recon.severity === 'complete_collapse' || this.disasterStage === 'reconstructing') {
          this.disasterStage = 'reconstructing';
          // Smoothly drain valley flood surge back to normal basin elevation
          this.floodSurgeY = THREE.MathUtils.damp(this.floodSurgeY, 0, 1.5, dt);
          this.world.waterMesh.position.y = this.floodSurgeY;
          this.world.secondaryWaterMesh.position.y = this.floodSurgeY;

          // Progressive 3D concrete monolith reconstruction animation (crane swing + rising wall + shrinking chasm)
          this.world.craneGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.85;
          this.world.bigHoleGroup.visible = recon.breachHoleScale > 0.04;
          this.world.bigHoleGroup.scale.setScalar(Math.max(0.01, recon.breachHoleScale));

          const showMonolith = recon.monolithBuildRatio > 0.04;
          this.world.damCenterBreakGroup.visible = showMonolith;
          this.world.damCenterBreakGroup.scale.set(1, Math.max(0.06, recon.monolithBuildRatio), 1);

          const wallTopY = 70 * recon.monolithBuildRatio;
          this.world.damCenterWallBox.minY = 0;
          this.world.damCenterWallBox.maxY = wallTopY;
          for (const pw of this.world.damCenterParapetWallBoxes) {
            pw.minY = recon.monolithBuildRatio > 0.95 ? 70.2 : 999;
            pw.maxY = recon.monolithBuildRatio > 0.95 ? 71.8 : 999;
          }

          // Keep any player inside the rebuilding monolith footprint gently atop the rising crest without teleporting
          if (
            !this.respawnManager.isPlayerDowned('local_player') &&
            this.playerPos.x >= -28.5 &&
            this.playerPos.x <= 4.5 &&
            this.playerPos.z >= -44.5 &&
            this.playerPos.z <= -31.5 &&
            this.playerPos.y < wallTopY
          ) {
            this.playerPos.y = wallTopY;
            this.playerVel.y = Math.max(0, this.playerVel.y);
          }

          // Clear settled concrete debris progressively during debris-clearing phase
          if (recon.progressPct >= 22) {
            const debrisScale = THREE.MathUtils.clamp(1 - (recon.progressPct - 22) / 30, 0, 1);
            for (let idx = 0; idx < this.world.breachDebrisPool.length; idx++) {
              const dm = this.world.breachDebrisPool[idx].mesh;
              if (debrisScale <= 0.05) {
                dm.visible = false;
                dm.scale.setScalar(1);
              } else {
                dm.scale.setScalar(debrisScale);
              }
            }
          }

          const mistScale = THREE.MathUtils.clamp(1 - recon.progressPct / 70, 0, 1);
          for (let m = 0; m < this.world.breachMistSprites.length; m++) {
            const sp = this.world.breachMistSprites[m];
            sp.visible = mistScale > 0.05;
            if (sp.visible) {
              (sp.material as THREE.SpriteMaterial).opacity = 0.36 * mistScale;
            }
          }
        } else {
          // Cracks or partial breaks healing automatically in real-time
          if (this.damIntegrity >= 60) {
            this.breachActive = false;
          }
        }
      } else if (recon.completedThisTick) {
        const wasCollapseCycle =
          this.disasterStage === 'reconstructing' || this.evacuationActive;
        this.disasterStage = 'normal';
        this.breachActive = false;
        this.nukeUsed = false;
        this.selfDestructUsed = false;
        this.damIntegrity = 100;
        this.reconstructionProgress = 0;
        this.reconstructionPhaseLabel = 'IDLE';
        this.impactStatusText = null;
        this.clearAllFractures();
        this.structural.reset();
        this.turbines.forEach((t) => {
          t.health = 100;
          t.active = true;
          t.jammed = false;
          t.underAttack = false;
        });

        this.world.craneGroup.rotation.y = 0;
        this.world.damCenterBreakGroup.visible = true;
        this.world.damCenterBreakGroup.scale.set(1, 1, 1);
        this.world.damCenterWallBox.minY = 0;
        this.world.damCenterWallBox.maxY = 70;
        for (const pw of this.world.damCenterParapetWallBoxes) {
          pw.minY = 70.2;
          pw.maxY = 71.8;
        }
        if (wasCollapseCycle) {
          this.cinematicDirector.trigger('emergency_seal');
        }
        this.world.bigHoleGroup.visible = false;
        this.world.bigHoleGroup.scale.set(1, 1, 1);
        this.world.tidalWaveMesh.visible = false;
        for (let idx = 0; idx < this.world.breachDebrisPool.length; idx++) {
          this.world.breachDebrisPool[idx].mesh.visible = false;
          this.world.breachDebrisPool[idx].mesh.scale.setScalar(1);
        }
        for (let m = 0; m < this.world.breachMistSprites.length; m++) {
          this.world.breachMistSprites[m].visible = false;
        }
        for (let w = 0; w < this.world.waveCrestSprites.length; w++) {
          this.world.waveCrestSprites[w].visible = false;
        }

        if (wasCollapseCycle) {
          this.manualDestruction.reset();
          this.evacuationActive = false;
          this.sirenActive = false;
          this.lockdownGatesClosed = false;
          this.applyLockdownGatePhysics(false);
          this.quotaTimeLeft = 60;
          this.waterLevel = 215;
          this.survivedDisaster = false;
          this.floodSurgeY = 0;
          this.seismicShake = 0;
          this.world.waterMesh.position.y = 0;
          this.world.secondaryWaterMesh.position.y = 0;
          this.fractureSpawnTimer = 7.5;
          this.evacBoatStates.forEach((b) => {
            if (this.boardedBoatId !== b.id) {
              b.state = 'hidden';
            }
          });
          this.hydro.reset();
          this.disasterDirector.reset(this.hydro.difficulty);
          this.aircraftProgress = 0;
          this.world.expansion.aircraftGroup.visible = false;
          this.world.expansion.crashDebrisGroup.visible = false;
          this.world.expansion.landslideGroup.visible = false;
          this.world.expansion.pipeRuptureGroup.visible = false;
          this.world.expansion.fireClusters.forEach((f) => {
            f.active = false;
            f.group.visible = false;
          });
          this.world.expansion.underwaterLeaks.forEach((l) => {
            l.active = false;
            l.group.visible = false;
          });
        }
        // NOTE: NEVER call spawnPlayerForRole or PlayerRespawnManager here!
        // Surviving players remain at their exact 3D coordinates and continue playing uninterrupted.
        this.sound.playPointChime();
        this.showAlert('Dam Reconstruction Complete — Structure Restored to 100% Integrity!');
      } else {
        this.reconstructionProgress = 0;
        this.reconstructionPhaseLabel = recon.phase;
      }
    }

    // Update Primary Reservoir Height before the Secondary Dam
    const upperRatio = THREE.MathUtils.clamp((this.waterLevel - 150) / (this.criticalLevel - 150), 0, 1.12);
    const targetUpperY =
      this.disasterStage === 'breaking'
        ? 46 + (Math.max(0, this.disasterTimer) / 9.0) * 20
        : 52.0 + upperRatio * 14.5;
    this.world.upperWaterMesh.position.y = THREE.MathUtils.damp(
      this.world.upperWaterMesh.position.y,
      targetUpperY,
      2.5,
      dt
    );

    // Update 5 Independent Evacuation Rescue Boats
    this.updateEvacBoats(dt, elapsed);

    // Update breach & gushing valve throat visuals
    const breachVis = this.breachActive || this.damIntegrity < 75;
    this.world.breachGroup.visible = breachVis && this.disasterStage !== 'breaking';
    if (this.world.breachGroup.visible) {
      this.world.breachSpray.scale.x = 0.85 + Math.sin(elapsed * 18) * 0.16;
      this.world.breachSpray.scale.z = 0.85 + Math.cos(elapsed * 16) * 0.16;
    }

    // Smoothly slide Quantum Blast Airlock Doors & update holographic status strips
    for (let d = 0; d < this.world.specialDoors.length; d++) {
      const door = this.world.specialDoors[d];
      const target = door.isOpen ? door.openPos : door.closedPos;
      door.mesh.position.lerp(target, 1 - Math.exp(-9 * dt));
      if (door.statusMat) {
        door.statusMat.color.setHex(door.isOpen ? 0x00f0ff : 0xf43f5e);
      }
    }

    // Update Turbines (5-state physics: RUNNING, SHUTTING_DOWN, STOPPED, JAMMED, RESTARTING)
    // Stopped/Jammed rotors remain strictly stationary; jets/boils/wakes/splashes smoothly decay to zero.
    const turbineFlowArr = this.waterUniforms.uTurbineFlow.value;
    let totalDischargeFlow = 0;
    this.world.turbines.forEach((tv, idx) => {
      const st = this.turbines[idx];
      const jet = this.world.turbineJets[idx];
      const jetUniList = this.world.turbineJetUniforms[idx];
      const boilRing = this.world.secondaryBoilRings[idx] ?? jet?.children[2];
      const wakeFan = this.world.secondaryWakeFans[idx];

      const spinRatio = st.rpmRatio ?? (st.active && st.health > 20 ? 1 : 0);
      const flowRatio = st.flowRatio ?? spinRatio;
      const fxRatio = st.effectIntensity ?? flowRatio;
      const status =
        st.status ??
        (st.jammed || st.health <= 20 ? 'JAMMED' : st.active ? 'RUNNING' : 'STOPPED');
      const eff = Math.max(0.25, st.health / 100);
      const baseFlowMag = (0.58 + 0.52 * torricelliSqrt) * eff;
      const flowMag = baseFlowMag * flowRatio;
      const fxFlowMag = baseFlowMag * fxRatio;
      totalDischargeFlow += flowMag;

      if (spinRatio > 0.001) {
        tv.blades.rotation.z += dt * (4.2 + torricelliSqrt * 2.8) * (0.35 + 0.65 * eff) * spinRatio;
      }

      const coreHex =
        status === 'RUNNING'
          ? 0x38bdf8
          : status === 'RESTARTING'
          ? 0x34d399
          : status === 'SHUTTING_DOWN'
          ? 0xf59e0b
          : status === 'JAMMED'
          ? 0xef4444
          : 0x475569;
      const spriteOp =
        status === 'RUNNING'
          ? 0.72 + Math.min(0.24, flowMag * 0.16)
          : status === 'RESTARTING' || status === 'SHUTTING_DOWN'
          ? 0.28 + spinRatio * 0.45
          : status === 'JAMMED'
          ? 0.36
          : 0.14;
      tv.coreLight?.color.setHex(coreHex);
      if (tv.coreLight) {
        tv.coreLight.intensity = spinRatio > 0.001 ? 1.0 + spinRatio * (2.2 + flowMag * 1.4) : status === 'JAMMED' ? 1.4 : 0.45;
      }
      (tv.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(coreHex);
      (tv.coreSprite.material as THREE.SpriteMaterial).color.setHex(coreHex);
      (tv.coreSprite.material as THREE.SpriteMaterial).opacity = spriteOp;

      if (jet) {
        const showEffects = fxRatio > 0.015;
        jet.visible = showEffects;
        if (boilRing) boilRing.visible = showEffects;
        if (wakeFan) wakeFan.visible = showEffects;
        if (showEffects) {
          const jRad = (0.42 + 0.58 * fxRatio) * (0.94 + 0.16 * fxFlowMag + Math.sin(elapsed * 18 + idx * 1.3) * 0.03 * fxRatio);
          jet.scale.set(jRad, 0.55 + 0.45 * fxRatio, 0.6 + 0.4 * fxRatio + 0.06 * fxFlowMag);
          if (boilRing) {
            boilRing.position.y = this.floodSurgeY + 0.28;
            const bScale = (0.38 + 0.62 * fxRatio) * (0.85 + 0.32 * fxFlowMag + Math.sin(elapsed * 9.5 + idx * 1.1) * 0.05 * fxRatio);
            boilRing.scale.set(bScale, bScale, 1);
          }
          if (wakeFan) {
            wakeFan.position.y = this.floodSurgeY + 0.26;
            wakeFan.scale.set((0.4 + 0.6 * fxRatio) * (0.85 + 0.25 * fxFlowMag), 1, (0.35 + 0.65 * fxRatio) * (0.78 + 0.34 * fxFlowMag));
          }
          if (fxRatio > 0.12 && this.frameCount % 4 === idx % 4) {
            const burstA = Math.max(1, Math.round((this.graphics.realisticMode ? 2 : 1) * fxRatio));
            const burstB = Math.max(1, Math.round((this.graphics.realisticMode ? 3 : 2) * fxRatio));
            this.emitSplash(
              this.world.turbineXs[idx],
              7.2,
              -1.6,
              burstA,
              2.4 * (0.4 + 0.6 * fxRatio),
              1.9,
              1.2,
              3.6 * fxFlowMag,
              this.floodSurgeY - 0.35
            );
            this.emitSplash(
              this.world.turbineXs[idx],
              this.floodSurgeY + 0.24,
              5.0,
              burstB,
              3.6 * (0.4 + 0.6 * fxRatio),
              4.2 * (0.45 + 0.65 * fxFlowMag),
              1.2,
              3.4 * fxFlowMag
            );
          }
        }
      }
      if (jetUniList) {
        for (const u of jetUniList) {
          u.uTime.value = elapsed;
          u.uFlowIntensity.value = fxRatio > 0.015 ? fxFlowMag : 0;
          u.uLightningFlash.value = this.lightningFlash;
        }
      }
      turbineFlowArr[idx] = flowMag;
    });
    this.waterUniforms.uDischargeGlow.value = totalDischargeFlow / 5;
    this.world.dischargeLight.intensity = 2.0 + (totalDischargeFlow / 5) * 26.0;

    // Update Colossal Dual Cup-Shaped Overflow Spillways, Middle Outlet Tunnels & Reservoir Plunge Jets
    updateMorningGlorySpillway(
      this.world.morningGlory,
      this.hydro.morningGlory,
      this.spillwayInspectionMode,
      this.world.upperWaterMesh.position.y,
      this.world.secondaryWaterMesh.position.y,
      elapsed,
      this.world.expansion.upperCatchmentWater.position.y,
      this.hydro.primaryDam.lakeCupFlowM3s,
      this.hydro.primaryDam.lakeCupHeadM
    );
    updateCompositeDamFeatures(
      this.world.compositeDam,
      this.hydro.compositeDam,
      elapsed,
      this.visualizationMode,
      this.world.upperWaterMesh.position.y,
      this.floodSurgeY
    );
    updateLargeDamWaterSystem(
      this.world.largeDamWater,
      this.hydro.largeDamWater,
      this.world.upperWaterMesh.position.y,
      this.floodSurgeY,
      this.world.secondaryWaterMesh.position.y,
      this.visualizationMode,
      elapsed
    );
    if (this.hydro.morningGlory.flowRateM3s > 1.0 && this.frameCount % 3 === 0) {
      const mgNorm = Math.min(1, this.hydro.morningGlory.flowRateM3s / this.hydro.morningGlory.maxCapacityM3s);
      this.emitSplash(
        THREE.MathUtils.lerp(-103.5, MORNING_GLORY_PLUNGE_POS.x, mgNorm),
        this.world.secondaryWaterMesh.position.y + 0.25,
        MORNING_GLORY_PLUNGE_POS.z,
        mgNorm > 0.4 ? 4 : 2,
        6.5,
        5.5 + mgNorm * 4.0,
        2.2
      );
    }
    if (this.hydro.primaryDam.lakeCupFlowM3s > 1.0 && this.frameCount % 3 === 0) {
      const lakeNorm = Math.min(1, this.hydro.primaryDam.lakeCupFlowM3s / 48.0);
      this.emitSplash(
        LAKE_MORNING_GLORY_PLUNGE_POS.x,
        this.world.upperWaterMesh.position.y + 0.3,
        THREE.MathUtils.lerp(-231.0, LAKE_MORNING_GLORY_PLUNGE_POS.z, lakeNorm),
        lakeNorm > 0.35 ? 4 : 2,
        6.5,
        5.5 + lakeNorm * 4.0,
        2.4,
        0,
        this.world.upperWaterMesh.position.y - 0.5
      );
    }
    // Emit 3D splash droplets at active Secondary Dam Spillway Gates (SD-SG1..5), Vertical Lift Gates (VLG-1..3), Sluices (SL-1..3) & Conduit
    if (this.frameCount % 4 === 0) {
      for (let i = 0; i < this.hydro.compositeDam.spillwayGates.length; i++) {
        const sg = this.hydro.compositeDam.spillwayGates[i];
        const vis = this.world.compositeDam.spillwayGates[i];
        if (sg && vis && sg.flowM3s > 0.25) {
          this.emitSplash(vis.baseX, this.floodSurgeY + 0.3, 11.5, 2, 3.8, 5.2, 1.4, 3.2);
        }
      }
      if (this.hydro.compositeDam.conduit.flowM3s > 0.2) {
        this.emitSplash(192.0, 12.6, 4.5, 2, 2.6, 4.4, 1.2, 2.8, 11.5);
        this.emitSplash(192.0, this.floodSurgeY + 0.25, 96.5, 2, 3.8, 4.8, 1.4, 2.6);
      }
      for (let i = 0; i < this.hydro.largeDamWater.sluiceOutlets.length; i++) {
        const sl = this.hydro.largeDamWater.sluiceOutlets[i];
        if (sl && sl.flowM3s > 0.2) {
          this.emitSplash(126.0 + i * 13.0, this.floodSurgeY + 0.3, 20.5, 2, 3.2, 4.4, 1.2, 2.8);
        }
      }
      for (let i = 0; i < this.hydro.largeDamWater.verticalLiftGates.length; i++) {
        const vg = this.hydro.largeDamWater.verticalLiftGates[i];
        if (vg && vg.flowM3s > 0.2) {
          this.emitSplash(245.1 + i * 8.2, this.floodSurgeY + 0.3, 20.0, 2, 3.8, 5.0, 1.4, 3.2);
        }
      }
      if (this.hydro.largeDamWater.outletWorks.secondaryFeedFlowM3s > 0.2) {
        this.emitSplash(
          172.0,
          this.world.secondaryWaterMesh.position.y + 0.25,
          22.0,
          2,
          3.0,
          4.0,
          1.2,
          2.6,
          this.world.secondaryWaterMesh.position.y - 0.35
        );
      }
    }

    // Rotating Red Emergency Alarm Lights in Control Room + Crimson Spill Pulse + Upper Dam Cracks + Storm Lightning
    const isCrit =
      this.evacuationActive || this.waterLevel > this.safetyLevel - 20 || this.breachActive;
    const alarmPulse = isCrit ? (Math.sin(elapsed * 8) * 0.5 + 0.5) * 28 : 0;
    this.world.alarmBeacons.forEach((b) => {
      b.rotation.y += dt * 7;
    });
    this.world.alarmLights.forEach((l) => {
      l.intensity = alarmPulse;
    });

    const crimsonPulse = 0.22 + (isCrit ? (Math.sin(elapsed * 7.5) * 0.5 + 0.5) * 0.16 : 0.04);
    for (let c = 0; c < this.world.crimsonSpillMats.length; c++) {
      this.world.crimsonSpillMats[c].opacity = crimsonPulse;
    }
    for (let c = 0; c < this.world.expansion.primaryCrimsonSpillMats.length; c++) {
      this.world.expansion.primaryCrimsonSpillMats[c].opacity = crimsonPulse;
    }

    const crackRatio = THREE.MathUtils.clamp((this.waterLevel - 245) / 90, 0.16, 0.94);
    for (let c = 0; c < this.world.damCracks.length; c++) {
      const cm = this.world.damCracks[c];
      (cm.material as THREE.MeshBasicMaterial).opacity = crackRatio;
      if (this.waterLevel >= 285 && this.frameCount % 9 === c * 3) {
        this.emitSplash(cm.position.x, cm.position.y - 1.5, cm.position.z + 1.5, 1, 1.4, -1.0);
      }
    }

    // Animate active procedural stress fracture leaks & falling splash droplets
    for (let i = 0; i < this.fractures.length; i++) {
      const f = this.fractures[i];
      const vis = this.world.proceduralFractures[i];
      if (!vis) continue;
      const inBrokenGap = (this.disasterStage === 'breaking' || this.disasterStage === 'survived') && f.x > -29 && f.x < 5;
      vis.group.visible = f.active && !inBrokenGap;
      if (!vis.group.visible) continue;

      vis.crackMat.opacity = THREE.MathUtils.clamp(0.58 + f.severity * 0.4, 0, 0.98);
      const jetScale = 0.42 + f.severity * 0.72;
      vis.leakJetMesh.scale.set(jetScale, 0.48 + f.severity * 0.65, jetScale);
      vis.leakUniforms.uTime.value = elapsed + i * 0.7;
      vis.leakUniforms.uSeverity.value = f.severity;
      vis.leakUniforms.uLightningFlash.value = this.lightningFlash;

      if (this.frameCount % 6 === i % 6) {
        this.emitSplash(
          f.x,
          f.y - 4.2,
          f.z + 1.8,
          f.severity > 0.7 ? 2 : 1,
          2.2,
          -1.8,
          0.9,
          2.8 + f.severity * 2.5
        );
      }
    }

    // Animate dam break waterfall cascade & tidal wave GLSL shader uniforms
    for (let i = 0; i < this.world.breakWaveUniforms.length; i++) {
      this.world.breakWaveUniforms[i].uTime.value = elapsed;
      this.world.breakWaveUniforms[i].uLightningFlash.value = this.lightningFlash;
    }

    // Step Telemetry-Driven WeatherSystemManager (auto triggers rain/fog/storm on critical disasters)
    const liveStatus: DamTelemetry['status'] = this.breachActive
      ? 'BREACHED'
      : this.waterLevel >= this.criticalLevel - 22 || this.damIntegrity <= 20
      ? 'CRITICAL'
      : this.waterLevel >= this.criticalLevel - 65 ||
        this.turbines.some((t) => !t.active) ||
        activeCount >= 2
      ? 'UNSTABLE'
      : this.flowRate > 0.5
      ? 'RISING'
      : 'STABLE';
    const prevAutoCrit = this.weatherState.autoTriggeredCritical;
    this._weatherDisastersScratch.length = 0;
    for (let i = 0; i < this.disasterDirector.activeDisasters.length; i++) {
      const d = this.disasterDirector.activeDisasters[i];
      this._weatherDisastersScratch.push({ type: d.type, stage: d.stage, severity: d.severity });
    }
    // Authoritative Blood Moon World Director (exact 288-min 5-cycle schedule)
    const bmOut = this.bloodMoonDirector.step(dt);
    this.lastBloodMoonOutput = bmOut;
    const bmLight = bmOut.lighting;
    const bmEco = bmOut.ecosystem;

    // Central Three-Ecosystem Director (Part 2 of 3: terrestrial + aquatic + aerial + 15 phenomena)
    const ecoOut = this.ecosystemDirector.step({
      dt,
      bloodMoon: bmOut,
      activeDisasterCount: this.disasterDirector.activeDisasters.length,
      rainIntensity: this.weatherState.rainIntensity,
      windSpeedMs: this.weatherState.telemetry.windSpeedMs,
      facilityGridBlackout: this.hydro.grid.blackoutActive,
      playerPos: this.playerPos,
      chernobog: {
        x: this.aetherChernobog.state.x,
        y: this.aetherChernobog.state.y,
        z: this.aetherChernobog.state.z,
        awakened: this.aetherChernobog.state.awakened,
        beamFiring: this.aetherChernobog.state.beamFiring,
      },
      voraxis: {
        x: this.voraxis.state.x,
        y: this.voraxis.state.y,
        z: this.voraxis.state.z,
        awakened: this.voraxis.state.awakened,
        duelPhase: this.voraxis.state.duelPhase,
      },
      farLodMode: this.isMobileDevice || this.graphics.preset === 'mobile_60fps',
    });
    this.lastEcosystemOutput = ecoOut;
    const ecoMods = ecoOut.modifiers;

    // Periodic save (every 12s) and on moonset without interrupting active titan combat or resetting at 24h
    if (elapsed - this.lastBloodMoonSaveSec >= 12 || bmEco.shouldSaveTitanSnapshot) {
      this.lastBloodMoonSaveSec = elapsed;
      this.bloodMoonDirector.saveToStorage();
      this.ecosystemDirector.saveToStorage();
      this.titanEncounterDirector.saveToStorage(this.aetherChernobog.state, this.voraxis.state);
    }

    // Autonomous Blood Moon facility monitoring signal (pure environmental telemetry — zero missions/quests)
    if (
      bmEco.sirenRequested &&
      this.bloodMoonSirenTriggeredCycle !== bmOut.telemetry.cycleNumber
    ) {
      this.bloodMoonSirenTriggeredCycle = bmOut.telemetry.cycleNumber;
      this.sound.playSonarPing();
      this.pushRadio(
        'OPS',
        'ATMO-MON',
        `Atmospheric crimson disturbance detected during Blood Moon Cycle ${bmOut.telemetry.cycleNumber}. Radar anomaly ${Math.round(bmEco.radarAnomalyStrength * 100)}%.`
      );
    }

    // Autonomous Chernobog awakening during Blood Moon 45–60m window ONLY when currently dormant and not defeated/dead
    if (
      bmOut.telemetry.phase === 'BLOOD_MOON' &&
      bmEco.chernobogSignal === 'awaken' &&
      this.bloodMoonChernobogTriggeredCycle !== bmOut.telemetry.cycleNumber &&
      !this.aetherChernobog.state.awakened &&
      !this.aetherChernobog.state.voraxisSuppressedRetreat &&
      !this.titanEncounterDirector.isChernobogPermanentlyDead() &&
      !this.titanEncounterDirector.isChernobogDefeated() &&
      !this.titanEncounterDirector.isBothDead()
    ) {
      this.bloodMoonChernobogTriggeredCycle = bmOut.telemetry.cycleNumber;
      this.aetherChernobog.triggerManualAwakenAndBeam();
    }

    const effectiveRainForWeather =
      this.graphics.rainEnabled ||
      bmOut.rainIntensity > 0.25 ||
      bmOut.weatherKind === 'crimson_storm' ||
      bmOut.weatherKind === 'thunderstorm' ||
      bmOut.weatherKind === 'heavy_rain';
    this.weatherState = this.weatherManager.step({
      dt,
      elapsed,
      status: liveStatus,
      disasterStage: this.disasterStage,
      activeDisasters: this._weatherDisastersScratch,
      waterLevel: this.waterLevel,
      criticalLevel: this.criticalLevel,
      userRainEnabled: effectiveRainForWeather,
      userTimeOfDay:
        bmOut.telemetry.phase === 'BLOOD_MOON'
          ? 'night'
          : bmOut.telemetry.phase === 'SUNSET' || bmOut.telemetry.phase === 'SUNRISE'
          ? 'dusk'
          : this.graphics.timeOfDay,
    });
    if (this.weatherState.effectiveTimeOfDay !== this.lastAppliedEffectiveTod) {
      this.lastAppliedEffectiveTod = this.weatherState.effectiveTimeOfDay;
      this.applyTimeOfDay(this.weatherState.effectiveTimeOfDay);
    }
    if (!prevAutoCrit && this.weatherState.autoTriggeredCritical) {
      this.showAlert(`CRITICAL WEATHER ESCALATION: ${this.weatherState.condition.toUpperCase()} active!`);
    }

    // Combine Blood Moon dynamic weather cloud cover, lightning & wind smoothly
    const combinedCloudTarget = THREE.MathUtils.clamp(
      Math.max(this.weatherState.cloudCover, bmLight.cloudCover),
      0.2,
      0.98
    );
    this.skyUniforms.uCloudCover.value = THREE.MathUtils.damp(
      this.skyUniforms.uCloudCover.value,
      combinedCloudTarget,
      1.8,
      dt
    );

    const combinedLightningFreq = Math.max(
      this.weatherState.lightningFrequency,
      bmLight.lightningFrequencyBoost
    );
    if (
      combinedLightningFreq > 0.01 &&
      Math.random() < dt * combinedLightningFreq &&
      this.lightningFlash <= 0.1
    ) {
      this.lightningFlash = 1.0 + Math.random() * 0.6;
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
    }

    const camPos = this.camera.position;
    let camSurfY: number | null = null;
    if (camPos.z < -42 && camPos.z > -248 && camPos.x > -125 && camPos.x < 228) {
      camSurfY = this.world.upperWaterMesh.position.y;
    } else if (camPos.z >= -5.8 && camPos.z < 205 && camPos.x > -130 && camPos.x < 12) {
      camSurfY = this.world.secondaryWaterMesh.position.y;
    } else if (camPos.z >= 205 && camPos.z < 430 && camPos.x > -180 && camPos.x < 170) {
      camSurfY = this.floodSurgeY;
    } else if (camPos.z >= OCEAN_Z_MIN) {
      camSurfY = OCEAN_WATER_SURFACE_Y;
    } else if (camPos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ) {
      camSurfY = PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY;
    } else if (
      camPos.z <= -905 &&
      camPos.z > PRIMORDIAL_EXPANSE_BOUNDS.maxZ &&
      Math.abs(camPos.x - PRIMORDIAL_TUNNEL_BOUNDS.centerX) <= PRIMORDIAL_TUNNEL_BOUNDS.halfWidth + 4 &&
      camPos.y <= 94
    ) {
      camSurfY = THREE.MathUtils.lerp(
        this.world.expansion.upperCatchmentWater.position.y,
        PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY,
        THREE.MathUtils.clamp((-905 - camPos.z) / 175.0, 0, 1)
      );
    } else if (
      camPos.z <= DEEP_LAKE_BOUNDS.maxZ &&
      camPos.z >= DEEP_LAKE_BOUNDS.minZ &&
      camPos.x > DEEP_LAKE_BOUNDS.minX &&
      camPos.x < DEEP_LAKE_BOUNDS.maxX
    ) {
      camSurfY = this.world.expansion.upperCatchmentWater.position.y;
    }
    const rawSubmerged = Boolean(this.inConduitPipe) || (camSurfY !== null && camPos.y < camSurfY - 0.14);
    const subDepthM = this.inConduitPipe
      ? 4.0
      : rawSubmerged
      ? Math.max(0, (camSurfY ?? 0) - camPos.y)
      : 0;
    this.cameraSubmergeBlend = THREE.MathUtils.damp(
      this.cameraSubmergeBlend,
      this.inConduitPipe ? 0.32 : rawSubmerged ? 1 : 0,
      12,
      dt
    );
    this.sound.setSubmerged(rawSubmerged, subDepthM);

    const inPrimordialDome =
      camPos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ &&
      camPos.y <= PRIMORDIAL_EXPANSE_BOUNDS.ceilingY + 25;
    const inRiftCavern =
      camPos.z <= -880 &&
      camPos.z > PRIMORDIAL_EXPANSE_BOUNDS.maxZ &&
      Math.abs(camPos.x - PRIMORDIAL_TUNNEL_BOUNDS.centerX) <= PRIMORDIAL_TUNNEL_BOUNDS.halfWidth + 6 &&
      camPos.y <= 142;
    const inHadalCavern = camPos.z <= -340 && camPos.y < 5.0;
    const isSubterraneanView = inPrimordialDome || inRiftCavern || inHadalCavern;

    if (isSubterraneanView) {
      this.skyDome.visible = false;
      this.scene.background = inHadalCavern ? this._hadalBgColor : this._primordialBgColor;
    } else {
      this.skyDome.visible = true;
      this.skyDome.position.set(camPos.x, 0, camPos.z);
      this.scene.background = null;
    }

    // Apply authoritative Dynamic Lighting Director (Sun + Blood Moon + Sky + Fog + Water — ZERO flat red overlay!)
    this._bmSunDir.set(bmLight.sunDir[0], bmLight.sunDir[1], bmLight.sunDir[2]).normalize();
    this._bmMoonDir.set(bmLight.moonDir[0], bmLight.moonDir[1], bmLight.moonDir[2]).normalize();
    this._bmSkyTop.set(bmLight.skyTopColor);
    this._bmSkyHorizon.set(bmLight.skyHorizonColor);
    this._bmFog.set(bmLight.fogColor);
    this._bmSunCol.set(bmLight.sunColor);
    this._bmMoonCol.set(bmLight.moonColor);
    this._bmHemiSky.set(bmLight.hemiSkyColor);
    this._bmHemiGround.set(bmLight.hemiGroundColor);
    this._bmRimCol.set(bmLight.rimColor);
    this._bmWaterSky.set(bmLight.waterSkyColor);
    this._bmWaterDeep.set(bmLight.waterDeepColor);
    this._bmCloudEdge.set(bmLight.cloudCrimsonEdge);
    this._bmCloudShadow.set(bmLight.cloudShadowColor);

    const flashMix = THREE.MathUtils.clamp(this.lightningFlash * 0.55, 0, 0.85);
    const outdoorSunAtten = inHadalCavern ? 0.04 : inPrimordialDome ? 0.14 : inRiftCavern ? 0.25 : 1.0;

    // Position sun & moon directional lights around active focus for stable shadows & falloff
    this.sunLight.position.copy(this.sunFocus).addScaledVector(this._bmSunDir, 120);
    this.sunLight.target.position.copy(this.sunFocus);
    this.sunLight.color.copy(this._bmSunCol);
    // Apply authoritative Dynamic Lighting & Ecosystem Phenomenon Modifiers (ZERO flat red overlay)
    const eclipseDim = 1 - ecoMods.eclipseDimming * 0.42;
    const blackoutDim = 1 - ecoMods.facilityBlackoutFactor * 0.32;
    this.sunLight.intensity =
      (bmLight.sunIntensity + this.lightningFlash * 3.0) * outdoorSunAtten * eclipseDim;

    this.moonLight.position.copy(this.sunFocus).addScaledVector(this._bmMoonDir, 120);
    this.moonLight.target.position.copy(this.sunFocus);
    this.moonLight.color.copy(this._bmMoonCol);
    this.moonLight.intensity =
      (bmLight.moonIntensity + ecoMods.skyfallGlow * 0.35) * outdoorSunAtten * eclipseDim;

    this.hemiLight.color.copy(this._bmHemiSky);
    this.hemiLight.groundColor.copy(this._bmHemiGround);
    this.hemiLight.intensity = isSubterraneanView
      ? (inHadalCavern ? 0.28 + ecoMods.cavernResonanceGlow * 0.22 : 0.42) * blackoutDim
      : (bmLight.hemiIntensity + this.lightningFlash * 1.45) * eclipseDim * blackoutDim;
    this.rimLight.color.copy(this._bmRimCol);
    this.rimLight.intensity =
      (bmLight.rimIntensity * (0.76 + (totalDischargeFlow / 5) * 0.38) + this.lightningFlash * 1.1) *
      outdoorSunAtten;
    this.renderer.toneMappingExposure = bmLight.exposure * (1 - ecoMods.eclipseDimming * 0.08);

    this.skyUniforms.uSunDir.value.copy(this._bmSunDir);
    this.skyUniforms.uSunColor.value.copy(this._bmSunCol);
    this.skyUniforms.uTopColor.value.copy(this._bmSkyTop).lerp(this._flashColor, flashMix * 0.5);
    this.skyUniforms.uHorizonColor.value.copy(this._bmSkyHorizon).lerp(this._flashColor, flashMix * 0.72);
    this.skyUniforms.uLightningFlash.value = this.lightningFlash;
    this.skyUniforms.uMoonDir.value.copy(this._bmMoonDir);
    this.skyUniforms.uMoonColor.value.copy(this._bmMoonCol);
    const bmEncReact = this.lastTitanEncounterOutput?.reactions;
    this.skyUniforms.uMoonIntensity.value =
      bmLight.moonIntensity +
      (bmEncReact?.cloudCrimsonBoost ?? 0) * 0.5 +
      ecoMods.skyfallGlow * 0.45;
    this.skyUniforms.uMoonHaloIntensity.value =
      bmLight.moonHaloIntensity +
      (bmEncReact?.crimsonScatterBoost ?? 0) * 0.4 +
      ecoMods.skyDistortion * 0.42;
    this.skyUniforms.uCrimsonFactor.value = Math.min(
      1,
      bmLight.crimsonFactor +
        (bmEncReact?.crimsonScatterBoost ?? 0) +
        ecoMods.cloudCrimsonBoost * 0.25
    );
    this.skyUniforms.uCloudCrimsonEdge.value.copy(this._bmCloudEdge);
    this.skyUniforms.uCloudShadowColor.value.copy(this._bmCloudShadow);
    this.skyUniforms.uAuroraIntensity.value = Math.min(
      1,
      bmLight.auroraIntensity + ecoMods.auroraBoost * 0.65
    );
    this.skyUniforms.uAuroraCrimsonMix.value = Math.min(
      1,
      bmLight.auroraCrimsonMix + ecoMods.auroraBoost * 0.25
    );
    this.skyUniforms.uStarVisibility.value = bmLight.starVisibility;
    this.skyUniforms.uStarDimNearMoon.value = bmLight.starMoonDimRadius;
    this.skyUniforms.uFalseDawn.value = Math.min(1, bmLight.falseDawnGlow + ecoMods.falseDawnBoost * 0.55);

    this.waterUniforms.uSunDir.value.copy(this._bmSunDir);
    this.waterUniforms.uSunColor.value.copy(this._bmSunCol);
    this.waterUniforms.uSkyColor.value.copy(this._bmWaterSky);
    this.waterUniforms.uDeepColor.value.copy(this._bmWaterDeep);
    this.waterUniforms.uMoonDir.value.copy(this._bmMoonDir);
    this.waterUniforms.uMoonColor.value.copy(this._bmMoonCol);
    this.waterUniforms.uMoonIntensity.value = Math.min(
      1.6,
      bmLight.waterMoonReflStrength + ecoMods.waterMirrorFactor * 0.55 + ecoMods.waterCrimsonReflBoost * 0.35
    );
    this.waterUniforms.uCrimsonFactor.value = Math.min(
      1,
      bmLight.crimsonFactor + ecoMods.waterCrimsonReflBoost * 0.3
    );
    this.puddleUniforms.uSkyColor.value.copy(this._bmWaterSky);

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(this._bmFog).lerp(this._flashColor, flashMix * 0.65);
    const turbNorm = this.ecoMetrics.reefBioState.turbidityNormalized;
    const baseSurfaceFog =
      Math.max(this.weatherState.fogDensity, bmLight.fogDensity) + ecoMods.groundMistBoost * 0.0022;
    const surfaceFogDensity = inPrimordialDome ? 0.00058 : inRiftCavern ? 0.0011 : baseSurfaceFog;
    if (this.cameraSubmergeBlend > 0.01) {
      const inHadalSubterranean = camPos.y < 6.0 && camPos.z <= -340;
      const inDeepLakeCaveRoute = camPos.z <= -420 && camPos.y >= 6.0;
      this._tmpSubFogColor
        .copy(this._underwaterFogColor)
        .lerp(this._turbidFogColor, inHadalSubterranean || inPrimordialDome ? 0.06 : turbNorm);
      // Subtle crimson moon reflection near surface only — never tint entire deep ocean red
      const shallowReflWeight =
        !inHadalSubterranean && !inPrimordialDome
          ? bmLight.underwaterCrimsonRefl * THREE.MathUtils.clamp(1.0 - subDepthM / 22.0, 0, 1) * 0.28
          : 0;
      if (shallowReflWeight > 0.01) {
        this._tmpSubFogColor.lerp(this._bmMoonCol, shallowReflWeight);
      }
      fog.color.lerp(this._tmpSubFogColor, this.cameraSubmergeBlend * 0.92);
      const depthVisibilityScale = THREE.MathUtils.lerp(1.22, 1.0, bmLight.underwaterLightScale);
      const baseUnderDensity = inPrimordialDome
        ? 0.00125
        : inHadalSubterranean
        ? 0.0021
        : inDeepLakeCaveRoute
        ? 0.0068
        : (0.022 + turbNorm * 0.032) * depthVisibilityScale;
      const targetDensity = THREE.MathUtils.lerp(
        surfaceFogDensity,
        baseUnderDensity,
        this.cameraSubmergeBlend
      );
      fog.density = targetDensity;
    } else {
      fog.density = surfaceFogDensity;
      if (inPrimordialDome || inRiftCavern) {
        fog.color.setHex(0x070d1a);
      }
    }

    this.visionModeBlend = THREE.MathUtils.damp(
      this.visionModeBlend,
      this.aquaticVisionMode ? 1.0 : 0.0,
      9,
      dt
    );
    if (this.rtPass) {
      this.rtPass.uniforms.uSubmerged.value = this.cameraSubmergeBlend;
      this.rtPass.uniforms.uSubDepth.value = subDepthM;
      this.rtPass.uniforms.uTurbidity.value = turbNorm;
      this.rtPass.uniforms.uTime.value = elapsed;
      this.rtPass.uniforms.uVisionMode.value = this.visionModeBlend;
      this.rtPass.uniforms.uInfrasoundPulse.value = Math.max(
        this.lastTiamatResult.shaderDistortion,
        ecoMods.skyDistortion * 0.32 + ecoMods.groundVibration * 0.24
      );
      if (this.rtPass.uniforms.uCrimsonGrade) {
        this.rtPass.uniforms.uCrimsonGrade.value = Math.min(1, bmLight.crimsonFactor);
      }

      // Project celestial light direction (Sun by day/sunset, Blood Moon by night) onto screen space for volumetric light shafts
      this.camera.getWorldDirection(_camFwdScratch);
      const isMoonShaft = bmLight.moonIntensity > 0.15 && bmLight.sunIntensity < 0.08;
      const activeCelestialDir = isMoonShaft ? this._bmMoonDir : this.skyUniforms.uSunDir.value;
      const sunFacing = activeCelestialDir.dot(_camFwdScratch);
      if (!isSubterraneanView && sunFacing > 0.12 && activeCelestialDir.y > -0.05) {
        this._sunPosWorldScratch.copy(camPos).addScaledVector(activeCelestialDir, 900);
        this._sunScreenScratch.copy(this._sunPosWorldScratch).project(this.camera);
        this.rtPass.uniforms.uSunScreenPos.value.set(
          this._sunScreenScratch.x * 0.5 + 0.5,
          this._sunScreenScratch.y * 0.5 + 0.5
        );
        const rayScale = isMoonShaft
          ? 0.42 + bmLight.redLightShaftStrength * 0.48
          : this.weatherState.effectiveTimeOfDay === 'storm'
          ? 0.22
          : 1.0;
        const rayBoost = this.graphics.realisticMode ? 1.18 : 0.72;
        this.rtPass.uniforms.uSunRayStrength.value =
          THREE.MathUtils.smoothstep(sunFacing, 0.12, 0.65) * rayScale * rayBoost * (1.0 - this.cameraSubmergeBlend * 0.7);
        this.rtPass.uniforms.uSunRayColor.value.copy(
          isMoonShaft ? this._bmMoonCol : this.skyUniforms.uSunColor.value
        );
      } else {
        this.rtPass.uniforms.uSunRayStrength.value = 0.0;
      }
    }

    // Dynamic HDR bloom calibration: crisp threshold in bright daylight (zero concrete washout),
    // deeper cinematic glow at night / Blood Moon / lightning storms without blinding flashes.
    if (this.bloomPass && this.bloomPass.enabled && !this.gpuGuardActive) {
      const nightOrBlood = THREE.MathUtils.clamp(
        1.0 - bmLight.sunIntensity * 0.85 + bmLight.crimsonFactor * 0.45 + (inHadalCavern ? 0.55 : 0),
        0,
        1
      );
      const targetThresh = THREE.MathUtils.lerp(0.94, 0.72, nightOrBlood);
      const targetRadius = THREE.MathUtils.lerp(0.46, 0.58, nightOrBlood);
      this.bloomPass.threshold = THREE.MathUtils.damp(this.bloomPass.threshold, targetThresh, 3.2, dt);
      this.bloomPass.radius = THREE.MathUtils.damp(this.bloomPass.radius, targetRadius, 3.2, dt);
      const baseBloomStr = this.frameTimeEma > 21.5
        ? 0.16
        : this.graphics.realisticMode
        ? THREE.MathUtils.lerp(0.30, 0.44, nightOrBlood)
        : THREE.MathUtils.lerp(0.20, 0.30, nightOrBlood);
      this.bloomPass.strength = Math.min(0.56, baseBloomStr + this.lightningFlash * 0.14);
    }

    // Throttled live PMREM IBL sync so PBR concrete, steel & glass reflections track continuous Blood Moon shifts
    if (
      !this.isSoftwareGl &&
      !this.gpuGuardActive &&
      !this.contextLost &&
      !isSubterraneanView &&
      elapsed - this.lastEnvBakeElapsed >= 12.0
    ) {
      const curCrimson = this.skyUniforms.uCrimsonFactor.value;
      const curSunY = this.skyUniforms.uSunDir.value.y;
      const curCloud = this.skyUniforms.uCloudCover.value;
      if (
        Math.abs(curCrimson - this.lastEnvBakeCrimson) > 0.14 ||
        Math.abs(curSunY - this.lastEnvBakeSunY) > 0.18 ||
        Math.abs(curCloud - this.lastEnvBakeCloud) > 0.22
      ) {
        this.lastEnvBakeElapsed = elapsed;
        this.lastEnvBakeCrimson = curCrimson;
        this.lastEnvBakeSunY = curSunY;
        this.lastEnvBakeCloud = curCloud;
        this.bakeOutdoorEnvironment();
      }
    }

    // Dynamic environment lighting relies on applyTimeOfDay() cubemap bake + live planarReflRT,
    // avoiding periodic 6-face full-scene CubeCamera render spikes every 8-20 frames.
    this.waterUniforms.uLightningFlash.value = this.lightningFlash;

    // Update 3D Live Monitors cleanly only when visible, texture redraw interval expires, and GPU has headroom
    const monitorInterval = this.isMobileDevice || this.graphics.preset === 'mobile_60fps' ? 0.65 : 0.35;
    if (
      !this.gpuGuardActive &&
      this.camera.position.y > -95 &&
      elapsed - this.lastMonitorUpdate >= monitorInterval
    ) {
      this.lastMonitorUpdate = elapsed;
      this.monitors.update(this.latestTelemetry ?? this.buildTelemetrySnapshot(), elapsed);
    }

    // Update Ambience Audio continuously from live turbine spin ratios (zero per-frame closures)
    let secSpinSum = 0;
    for (let i = 0; i < this.turbines.length; i++) {
      const t = this.turbines[i];
      secSpinSum += t.rpmRatio ?? (t.active && t.health > 20 ? 1 : 0);
    }
    let primSpinSum = 0;
    const pTurbsAmb = this.hydro.primaryDam.turbines;
    for (let i = 0; i < pTurbsAmb.length; i++) {
      const t = pTurbsAmb[i];
      primSpinSum += t.rpmRatio ?? (t.active && t.health > 20 ? 1 : 0);
    }
    this.sound.updateAmbience(secSpinSum, this.weatherState.effectiveRainEnabled, isCrit, primSpinSum);
    const chDistSound = Math.hypot(
      this.camera.position.x - this.aetherChernobog.state.x,
      this.camera.position.y - this.aetherChernobog.state.y,
      this.camera.position.z - this.aetherChernobog.state.z
    );
    const vxDistSound = Math.hypot(
      this.camera.position.x - this.voraxis.state.x,
      this.camera.position.y - this.voraxis.state.y,
      this.camera.position.z - this.voraxis.state.z
    );
    this.sound.updateBloodMoonAudio({
      phase: this.lastBloodMoonOutput.telemetry.phase,
      crimsonFactor: this.lastBloodMoonOutput.lighting.crimsonFactor,
      windSpeedMs: Math.max(this.weatherState.telemetry.windSpeedMs, this.lastBloodMoonOutput.windSpeedMs),
      playerAltitudeM: this.playerPos.y,
      submerged: this.cameraSubmergeBlend > 0.35,
      musicIntensity: this.lastTitanEncounterOutput?.reactions.musicIntensity ?? 0,
      audioSilenceDip: Math.max(
        this.lastTitanEncounterOutput?.reactions.audioSilenceDip ?? 0,
        ecoMods.audioSilenceFactor
      ),
      soundtrackCue: this.lastTitanEncounterOutput?.reactions.soundtrackCue ?? 'idle',
      nearestTitanDistanceM: Math.min(chDistSound, vxDistSound),
      silentForestFactor: ecoMods.silentForestFactor,
      abyssalSignalStrength: ecoMods.abyssalSignalGlow,
      earthResonanceStrength: ecoMods.groundVibration,
      ancientResonanceStrength: ecoMods.ancientResonanceGlow,
      skyDistortionStrength: ecoMods.skyDistortion,
      auroraStrength: ecoMods.auroraBoost,
    });
    if (ecoMods.groundVibration > 0.32 && ecoOut.regionalInfluenceAtPlayer > 0.2) {
      this.seismicShake = Math.max(
        this.seismicShake,
        ecoMods.groundVibration * ecoOut.regionalInfluenceAtPlayer * 0.14
      );
    }

    // Timers
    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) this.activeAlert = null;
    }
    if (this.missionTimer > 0) {
      this.missionTimer -= dt;
      if (this.missionTimer <= 0) this.roleMissionText = null;
    }
  }

  private spawnProceduralFracture(initialSeverity = 0.42, customX?: number, customY?: number): boolean {
    let slotIdx = -1;
    for (let i = 0; i < this.fractures.length; i++) {
      if (!this.fractures[i].active) {
        slotIdx = i;
        break;
      }
    }
    if (slotIdx === -1) return false;

    let x = customX ?? 0;
    let y = customY ?? 45;
    if (customX === undefined || customY === undefined) {
      // Pick non-overlapping random position across upper Left, Center, and Right dam concrete faces
      for (let attempt = 0; attempt < 8; attempt++) {
        const zoneRoll = Math.random();
        const cx =
          zoneRoll < 0.42
            ? -86 + Math.random() * 52
            : zoneRoll < 0.78
            ? 9 + Math.random() * 54
            : -24 + Math.random() * 22;
        const minY = cx > -44 && cx < 14 ? 30 : 27;
        const cy = minY + Math.random() * (62 - minY);
        const overlaps = this.fractures.some(
          (f) => f.active && Math.hypot(f.x - cx, f.y - cy) < 11
        );
        if (!overlaps) {
          x = cx;
          y = cy;
          break;
        }
      }
    } else {
      x = THREE.MathUtils.clamp(customX, -88, 65);
      y = THREE.MathUtils.clamp(customY, 27, 62);
    }

    const z = -29.8 - ((y - 24) / 46) * 2.2 + 0.08;
    const size = 5.6 + Math.random() * 5.0;
    const rotZ = (Math.random() - 0.5) * 1.5;

    const f = this.fractures[slotIdx];
    f.active = true;
    f.x = x;
    f.y = y;
    f.z = z;
    f.size = size;
    f.rotZ = rotZ;
    f.severity = initialSeverity;

    const vis = this.world.proceduralFractures[slotIdx];
    if (vis) {
      vis.group.position.set(x, y, z);
      vis.crackMesh.scale.set(size, size, 1);
      vis.crackMesh.rotation.z = rotZ;
      vis.crackMat.map = this.texLib.crackVariants[this.nextFractureVariant++ % this.texLib.crackVariants.length];
      vis.crackMat.needsUpdate = true;
      vis.crackMat.opacity = 0.72 + initialSeverity * 0.25;
      vis.leakUniforms.uSeverity.value = initialSeverity;
      vis.group.visible = true;
    }

    if (this.previewStage === 'playing' && !this.activeAlert) {
      this.showAlert('STRUCTURAL STRESS FRACTURE on dam face! Seal leaks before wall failure!');
    }
    return true;
  }

  private clearAllFractures(): void {
    for (let i = 0; i < this.fractures.length; i++) {
      this.fractures[i].active = false;
      const vis = this.world.proceduralFractures[i];
      if (vis) vis.group.visible = false;
    }
  }

  private updateTurrets(dt: number): void {
    const playerIsRaider =
      this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider';

    // Automated Defense Turrets target hostile Raider player if within range, otherwise patrol sweep
    this.world.turrets.forEach((tv, idx) => {
      const st = this.turrets[idx];
      if (!st.active) {
        tv.muzzleFlash.visible = false;
        return;
      }
      if (playerIsRaider && this.playerPos.distanceTo(tv.position) < 38) {
        tv.head.lookAt(this.playerPos.x, this.playerPos.y + 1.2, this.playerPos.z);
        if (this.frameCount % 32 === idx * 7) {
          tv.muzzleFlash.visible = true;
          _v5.copy(this.playerPos);
          _v5.y += 1.2;
          _v5.sub(tv.position).normalize();
          _v4.copy(tv.position).addScaledVector(_v5, 1.6);
          this.acquireTracer(_v4, _v5, 64, 1.4, false, false, 14, false);
        } else {
          tv.muzzleFlash.visible = false;
        }
      } else {
        tv.head.rotation.y += dt * 0.45;
        tv.muzzleFlash.visible = false;
      }
    });
  }

  private updateTracers(dt: number): void {
    const playerIsRaider =
      this.role === 'raider' || this.role === 'special_raider' || this.role === 'oil_raider';

    for (let i = 0; i < this.tracerPool.length; i++) {
      const tr = this.tracerPool[i];
      if (!tr.active) continue;

      tr.life -= dt;
      tr.mesh.position.addScaledVector(tr.vel, dt);

      let hit = false;

      // Hit hostile raider player from automated facility defense turrets / AI bots
      if (!hit && !tr.fromPlayer) {
        const canHitPlayer = (tr.fromRaider && !playerIsRaider) || (!tr.fromRaider && playerIsRaider);
        if (canHitPlayer) {
          _v1.copy(this.playerPos);
          _v1.y += 1.2;
          if (tr.mesh.position.distanceToSquared(_v1) < 1.32) {
            this.applyLocalIncomingDamage(
              tr.damage,
              'Eliminated and swept into the dam reservoir!',
              tr.isRocket ? 'rocket_he' : 'ball_556'
            );
            hit = true;
          }
        }
      }

      // Player ordnance hits opposing AI Bots, Remote Players & Voraxis
      if (!hit && tr.fromPlayer) {
        const hitRadius = tr.isRocket ? 6.5 : 2.2;
        const hitBot = this.botManager.damageBotAtPoint(tr.mesh.position, hitRadius, tr.damage);
        if (hitBot) {
          hit = true;
          if (!hitBot.isAlive) {
            this.registerOutgoingHitFeedback('kill', tr.damage, 'metal');
            this.points += 40;
            if (hitBot.faction === 'raider') this.careerProfile.stats.raidsNeutralized++;
            this.persistCareer();
            this.sound.playPointChime();
            this.showAlert(`Neutralized ${hitBot.label}! (+40 pts)`);
          } else {
            this.registerOutgoingHitFeedback('armor', tr.damage, 'metal');
          }
        } else if (tr.mesh.position.distanceToSquared(this.voraxis.rig.root.position) < 68 * 68) {
          hit = true;
          this.voraxis.registerIncomingDamage(tr.damage);
          this.registerOutgoingHitFeedback('armor', tr.damage, 'concrete');
          if (tr.isRocket) {
            this.points += 15;
          }
        } else {
          for (const [rid, entry] of this.remoteRigs.entries()) {
            if (!entry.packet.isAlive) continue;
            _v1.copy(entry.curPos);
            _v1.y += 1.2;
            if (tr.mesh.position.distanceToSquared(_v1) < 1.8) {
              hit = true;
              this.mpClient.sendCombatHit(rid, tr.damage);
              this.registerOutgoingHitFeedback('normal', tr.damage, 'metal');
              break;
            }
          }
        }
      }

      if (tr.isRocket) {
        tr.mesh.rotation.z += dt * 10;
        if (this.frameCount % 2 === 0) {
          this.spawnSparkBurst(tr.mesh.position.x, tr.mesh.position.y, tr.mesh.position.z, 1, false);
        }
      }
      const trailFade = Math.max(0.15, tr.life / Math.max(0.01, tr.maxLife));
      tr.trailMesh.scale.z = (tr.isRocket ? 1.2 : 1.0) * trailFade;

      let impactMat: ImpactMaterial | null = null;
      const localSurfY = this.getLocalWaterSurfaceY(
        tr.mesh.position.x,
        tr.mesh.position.y,
        tr.mesh.position.z
      );
      if (tr.mesh.position.y <= localSurfY && tr.mesh.position.y >= localSurfY - 2.5) {
        hit = true;
        impactMat = 'water';
        this.emitSplash(tr.mesh.position.x, localSurfY + 0.15, tr.mesh.position.z, tr.isRocket ? 14 : 6, 4.5, 6.5);
      }

      if (!hit) {
        const groundY = this.world.getGroundHeight(tr.mesh.position.x, tr.mesh.position.y + 1.0, tr.mesh.position.z);
        if (tr.mesh.position.y <= groundY + 0.35) {
          hit = true;
          impactMat = 'ground';
          if (tr.isRocket && tr.fromPlayer) {
            this.botManager.damageBotAtPoint(tr.mesh.position, 8.5, tr.damage * 0.85);
          }
        } else if (this.hitsWall(tr.mesh.position.x, tr.mesh.position.y, tr.mesh.position.z)) {
          hit = true;
          // Classify surface material cleanly using known dam world coordinates
          const wx = tr.mesh.position.x;
          const wy = tr.mesh.position.y;
          const wz = tr.mesh.position.z;
          impactMat =
            wy > 16 && wy < 22 && Math.abs(wx) < 35 && wz > -20
              ? 'glass'
              : wx > 10 && wx < 42 && wz > -12 && wz < 18
              ? 'metal'
              : Math.abs(wx) > 65
              ? 'wood'
              : 'concrete';
          if (tr.isRocket && tr.fromPlayer) {
            this.botManager.damageBotAtPoint(tr.mesh.position, 8.5, tr.damage * 0.85);
          }
        }
      }

      if (tr.isRocket && tr.mesh.position.z <= -29.2 && tr.mesh.position.z >= -44 && tr.mesh.position.y >= 24 && tr.mesh.position.y <= 68) {
        hit = true;
        impactMat = 'concrete';
        this.spawnProceduralFracture(0.75, tr.mesh.position.x, tr.mesh.position.y);
        this.damIntegrity = Math.max(0, this.damIntegrity - 12);
        this.emitSplash(tr.mesh.position.x, tr.mesh.position.y - 1.5, tr.mesh.position.z + 1.5, 10, 6, 8);
      }

      if (hit || tr.life <= 0) {
        if (hit) {
          if (impactMat) {
            this.spawnMaterialImpact(
              impactMat,
              tr.mesh.position.x,
              tr.mesh.position.y,
              tr.mesh.position.z,
              tr.isRocket ? 1.85 : 1.0
            );
          } else {
            this.spawnSparkBurst(
              tr.mesh.position.x,
              tr.mesh.position.y,
              tr.mesh.position.z,
              tr.isRocket ? 24 : 9,
              tr.isRocket
            );
          }
          if (tr.isRocket) this.sound.playExplosion();
        }
        tr.active = false;
        tr.mesh.visible = false;
      }
    }
  }

  private updateBotsAndMultiplayer(dt: number, elapsed: number): void {
    this.heliFireDropCooldown = Math.max(0, this.heliFireDropCooldown - dt);
    this.scadaHackCooldown = Math.max(0, this.scadaHackCooldown - dt);
    this.scadaGatesJammedRemaining = Math.max(0, this.scadaGatesJammedRemaining - dt);

    // Step SCADA Hack Countdown
    if (this.scadaHackActive) {
      this.scadaHackRemaining -= dt;
      if (this.scadaHackRemaining <= 0) {
        this.scadaHackActive = false;
        this.scadaHackRemaining = 0;
        this.scadaHackCooldown = 30;
        this.applyScadaBreachLockout();
      }
    }

    // Peak MW Career Stat Tracking
    if (this.hydro.grid.totalGenerationMw > this.careerProfile.stats.peakGenerationMw) {
      this.careerProfile.stats.peakGenerationMw = this.hydro.grid.totalGenerationMw;
      if (this.frameCount % 60 === 0) this.persistCareer();
    }

    // Helicopter Rescue Winch Auto-Hoist when active and hovering low
    if (this.inVehicle && this.isHelicopterVehicle(this.activeVehicle) && this.heliWinchActive) {
      const hp = this.vehicleStates[this.activeVehicle].pos;
      this.heliWinchPositions[0] = hp.x;
      this.heliWinchPositions[1] = hp.y - 0.5;
      this.heliWinchPositions[2] = hp.z;
      this.heliWinchPositions[3] = hp.x;
      this.heliWinchPositions[4] = Math.max(0.2, hp.y - 16);
      this.heliWinchPositions[5] = hp.z;
      this.heliWinchLine.geometry.attributes.position.needsUpdate = true;
      this.heliWinchLine.visible = true;

      if (hp.y < 24 && this.frameCount % 20 === 0) {
        // Rescue nearby bots swept into floodwater or refill oxygen/health
        const nearbyPing = this.botManager
          .getRadarPings()
          .find((b) => b.isAlive && Math.hypot(b.x - hp.x, b.z - hp.z) < 12 && b.y <= this.floodSurgeY + 2.5);
        if (nearbyPing) {
          this.heliRescuedCount++;
          this.points += 35;
          this.persistCareer();
          this.sound.playPointChime();
          this.showAlert(`HELI WINCH: Extracted ${nearbyPing.label} from floodwater! (+35 pts)`);
        }
      }
    } else {
      this.heliWinchLine.visible = false;
    }

    // Update Grapple Hook Tether Mesh
    if (this.grappleActive) {
      this.grappleLinePositions[0] = this.playerPos.x;
      this.grappleLinePositions[1] = this.playerPos.y + 1.4;
      this.grappleLinePositions[2] = this.playerPos.z;
      this.grappleLinePositions[3] = this.grappleTarget.x;
      this.grappleLinePositions[4] = this.grappleTarget.y;
      this.grappleLinePositions[5] = this.grappleTarget.z;
      this.grappleLine.geometry.attributes.position.needsUpdate = true;
      this.grappleLine.visible = true;
      this.grappleHookMesh.position.copy(this.grappleTarget);
      this.grappleHookMesh.visible = true;
    } else {
      this.grappleLine.visible = false;
      this.grappleHookMesh.visible = false;
    }

    // Step Autonomous AI Bot Squads
    this.botManager.update({
      dt,
      elapsed,
      playing: this.previewStage === 'playing',
      playerPos: this.playerPos,
      cameraPos: this.camera.position,
      playerRole: this.role,
      playerAlive: !this.respawnManager.isPlayerDowned('local_player'),
      floodSurgeY: this.floodSurgeY,
      turbines: this.turbines,
      fractures: this.fractures,
      getGroundHeight: this.world.getGroundHeight,
      onFireTracer: (origin, dir, speed, damage, fromRaider) => {
        this.acquireTracer(origin, dir, speed, 1.4, false, fromRaider, damage, false);
      },
      onDamageTurbine: (idx, dmg) => {
        const tb = this.turbines[idx];
        if (tb) {
          tb.health = Math.max(0, tb.health - dmg);
          tb.active = tb.health > 20;
          if (tb.health <= 20) tb.jammed = true;
          tb.underAttack = true;
        }
      },
      onRepairFracture: (idx) => {
        const f = this.fractures[idx];
        const vis = this.world.proceduralFractures[idx];
        if (f && f.active) {
          f.active = false;
          if (vis) vis.group.visible = false;
          this.damIntegrity = Math.min(100, this.damIntegrity + 6);
        }
      },
      onRepairTurbine: (idx, amount) => {
        const tb = this.turbines[idx];
        if (tb) {
          tb.health = Math.min(100, tb.health + amount);
          tb.active = tb.health > 20;
          if (tb.health > 20) tb.jammed = false;
          tb.underAttack = false;
        }
      },
      onPlantC4Alert: (msg) => {
        this.pushRadio('SEC', 'PLANT-SENSOR', msg);
        this.showAlert(msg);
      },
      onC4Detonate: (pos, turbineIdx) => {
        this.sound.playExplosion();
        const tb = this.turbines[turbineIdx];
        if (tb) {
          tb.health = Math.max(0, tb.health - 55);
          tb.active = tb.health > 20;
          if (tb.health <= 20) tb.jammed = true;
          tb.underAttack = true;
        }
        this.damIntegrity = Math.max(0, this.damIntegrity - 6);
        const c4Impact = {
          id: `npc_c4_${++this.breakEventSeq}`,
          kind: 'explosion' as const,
          epicenter: { x: pos.x, y: pos.y, z: pos.z },
          lethalRadius: 6,
          maxRadius: 15,
          severity: 1.0,
        };
        const res = this.impactManager.evaluatePlayerImpact(this.getLocalPlayerSnapshot(), c4Impact);
        this.botManager.evaluateImpact(this.impactManager, c4Impact, this.world.getGroundHeight);
        if (res.killed) {
          this.health = 0;
          this.triggerPlayerDeathIntoWater('Killed by Raider C4 blast!', 18);
        } else if (res.damageApplied > 0) {
          this.health = res.remainingHealth;
          this.showAlert(`Raider C4 detonated! (-${res.damageApplied} HP)`);
        } else {
          this.showAlert(`Raider C4 detonated on Turbine ${turbineIdx + 1}!`);
        }
      },
    });

    // Smoothly interpolate Remote Multiplayer Players & transmit local transform (~15Hz)
    for (const entry of this.remoteRigs.values()) {
      const prevX = entry.curPos.x;
      const prevZ = entry.curPos.z;
      entry.curPos.lerp(entry.targetPos, 1 - Math.exp(-12 * dt));
      const spd = Math.hypot(entry.curPos.x - prevX, entry.curPos.z - prevZ) / Math.max(0.001, dt);
      entry.rig.root.position.copy(entry.curPos);
      entry.rig.root.rotation.y = entry.targetYaw;
      animateCharacterRig(entry.rig, Math.min(1, spd / 8), dt, false, 0, entry.packet.isSwimming);
    }

    if (this.mpConnected && this.previewStage === 'playing' && elapsed - this.lastMpMoveSent >= 0.065) {
      this.lastMpMoveSent = elapsed;
      this.mpClient.sendMove({
        role: this.role,
        x: Number(this.playerPos.x.toFixed(2)),
        y: Number(this.playerPos.y.toFixed(2)),
        z: Number(this.playerPos.z.toFixed(2)),
        yaw: Number(this.playerYaw.toFixed(3)),
        tool: this.equippedTool,
        health: Math.round(this.health),
        maxHealth: this.maxHealth,
        isAlive: !this.respawnManager.isPlayerDowned('local_player'),
        isSwimming: this.isSwimming,
      });
    }
  }

  private updateEnvironmentVisuals(dt: number, elapsed: number): void {
    const mobileMode =
      this.graphics.preset === 'mobile_60fps' ||
      (this.isMobileDevice && this.graphics.preset !== 'pc_ultra_rt');
    this.waterUniforms.uTime.value = elapsed;
    this.waterUniforms.uValvesOpen.value = 0.0;
    this.waterUniforms.uBreachActive.value = this.breachActive || this.damIntegrity < 75 ? 1.0 : 0.0;
    this.waterUniforms.uRainIntensity.value = this.weatherState.rainIntensity;
    this.waterUniforms.uRayTracedReflections.value =
      this.graphics.rayTracedReflections && !this.isSoftwareGl && !mobileMode ? 1.0 : 0.0;
    this.waterUniforms.uRealisticMode.value = this.graphics.realisticMode ? 1.0 : 0.0;
    this.waterUniforms.uMobileMode.value = mobileMode ? 1.0 : 0.0;
    this.puddleUniforms.uTime.value = elapsed;
    this.skyUniforms.uTime.value = elapsed;

    // Synchronize real-time rain wetness & capillary waterlines across terrain, concrete & roads
    const ecoWetBoost = this.lastEcosystemOutput?.modifiers.wetnessTarget ?? 0;
    const targetWet = this.weatherState.effectiveRainEnabled
      ? Math.max(0.68, this.weatherState.rainIntensity, ecoWetBoost)
      : this.graphics.realisticMode
      ? Math.max(0.25, ecoWetBoost * 0.65)
      : ecoWetBoost * 0.5;
    this.world.weatherUniforms.uRainWetness.value = THREE.MathUtils.damp(
      this.world.weatherUniforms.uRainWetness.value,
      targetWet,
      1.6,
      dt
    );
    this.world.weatherUniforms.uWaterLineY.value = this.world.waterMesh.position.y;
    this.world.weatherUniforms.uUpperWaterY.value = this.world.upperWaterMesh.position.y;
    if (this.world.weatherUniforms.uDeepLakeWaterY) {
      this.world.weatherUniforms.uDeepLakeWaterY.value = this.world.expansion.upperCatchmentWater.position.y;
    }
    this.world.weatherUniforms.uTime.value = elapsed;

    // Texel-snapped directional shadow frustum (zero edge shimmer) focused on Primary or Secondary Dam
    const inPrimaryZone = this.playerPos.z < -250 || this.camera.position.z < -265;
    _v1.set(inPrimaryZone ? -10 : 0, inPrimaryZone ? 86 : 12, inPrimaryZone ? -414 : -10);
    this.sunFocus.lerp(_v1, 1 - Math.exp(-3.5 * dt));
    const shadowMapRes = this.sunLight.shadow.mapSize.x || 1024;
    const snappedX = snapCoordToTexelGrid(this.sunFocus.x, 192, shadowMapRes);
    const snappedY = snapCoordToTexelGrid(this.sunFocus.y, 192, shadowMapRes);
    const snappedZ = snapCoordToTexelGrid(this.sunFocus.z, 192, shadowMapRes);
    this.sunLight.target.position.set(snappedX, snappedY, snappedZ);
    this.sunLight.position.set(
      snappedX + this.baseSunOffset.x,
      snappedY + this.baseSunOffset.y,
      snappedZ + this.baseSunOffset.z
    );

    for (let h = 0; h < this.world.hologramMaterials.length; h++) {
      const hm = this.world.hologramMaterials[h];
      if (hm.uniforms?.uTime) hm.uniforms.uTime.value = elapsed;
    }

    const camZ = this.camera.position.z;
    const camY = this.camera.position.y;
    const pipActive = this.previewStage === 'playing' && this.cinematicDirector.isPipActive();
    const pipObs = pipActive ? this.pipCamPos : null;
    const tierBudget = getQualityTierBudget(this.qualityTier, this.graphics.preset, this.isMobileDevice);
    evaluateBiomeVisibility(
      {
        cameraPos: this.camera.position,
        pipActive,
        pipCameraPos: pipObs,
        chernobogPos: {
          x: this.aetherChernobog.state.x,
          y: this.aetherChernobog.state.y,
          z: this.aetherChernobog.state.z,
        },
        chernobogAwakened: this.aetherChernobog.state.awakened,
        voraxisPos: {
          x: this.voraxis.state.x,
          y: this.voraxis.state.y,
          z: this.voraxis.state.z,
        },
        voraxisAwakened: this.voraxis.state.awakened,
        voraxisDuelPhase: this.voraxis.state.duelPhase,
      },
      this.visibilityScratch
    );
    const showcaseFocus =
      (this.previewStage === 'overview' ||
        this.previewStage === 'vehicle_garage' ||
        this.previewStage === 'ecosystem_select') &&
      this.overviewTarget
        ? this.overviewTarget.biomeFocus
        : null;
    this.world.hadalCavern.root.visible =
      showcaseFocus === 'hadal' || showcaseFocus === 'deep_lake'
        ? true
        : this.visibilityScratch.hadalCavernVisible;
    this.world.primordialExpanse.root.visible =
      showcaseFocus === 'primordial'
        ? true
        : this.visibilityScratch.primordialExpanseVisible;
    this.world.vortarixIsland.root.visible =
      showcaseFocus === 'ocean' ? true : this.visibilityScratch.vortarixIslandVisible;
    this.aetherChernobog.rig.root.visible =
      showcaseFocus === 'hadal' || showcaseFocus === 'deep_lake'
        ? true
        : this.visibilityScratch.chernobogRigVisible;
    this.voraxis.rig.root.visible =
      showcaseFocus === 'primordial' ? true : this.visibilityScratch.voraxisRigVisible;

    const inSurfaceDamView = (camY >= -35 && camZ > -1060 && camZ < 620) || pipActive;
    const inPrimarySightline = (camY >= -35 && camZ > -1060 && camZ < 240) || pipActive;
    const inFacilityInteriorRange = this.visibilityScratch.secondaryFacilityLightsVisible;

    // Emit realistic 3D water splashes proportional to live turbine effectIntensity (stops completely at zero)
    const splashStep =
      this.qualityTier === 'performance'
        ? 6
        : this.qualityTier === 'balanced'
        ? 4
        : this.graphics.realisticMode
        ? 2
        : 5;
    if (inSurfaceDamView) {
      if (this.frameCount % splashStep === 0) {
        const dropBatch = this.graphics.realisticMode ? 4 : 1;
        for (let i = 0; i < this.world.turbineXs.length; i++) {
          const tb = this.turbines[i];
          const fx = tb ? (tb.effectIntensity ?? (tb.active && tb.health > 20 ? 1 : 0)) : 0;
          if (fx > 0.06) {
            this.emitSplash(
              this.world.turbineXs[i],
              this.floodSurgeY + 0.28,
              5.0,
              Math.max(1, Math.round(dropBatch * fx)),
              2.6 * (0.4 + 0.6 * fx),
              (this.graphics.realisticMode ? 6.2 : 4.4) * (0.35 + 0.7 * fx) * (0.75 + 0.3 * this.headFactor),
              0.75,
              3.2 * this.headFactor * fx
            );
          }
        }
      }
      if ((this.breachActive || this.damIntegrity < 75) && this.frameCount % 2 === 0) {
        this.emitSplash(-15, this.floodSurgeY + 0.3, 4.0, this.graphics.realisticMode ? 9 : 5, 8.5, 10.0);
      }
      if (this.graphics.realisticMode && this.weatherState.effectiveRainEnabled && this.frameCount % 2 === 0) {
        const rx = this.playerPos.x + (Math.random() - 0.5) * 32;
        const rz = this.playerPos.z + (Math.random() - 0.5) * 32;
        const ry = this.playerPos.z < -265
          ? (this.playerPos.y > 99 ? 104.12 : this.playerPos.y > 83 ? 88.12 : 80.12)
          : (this.playerPos.y > 4 ? 8.15 : this.floodSurgeY + 0.18);
        this.emitSplash(rx, ry, rz, 4, 2.6, 3.6, 1.4, 0, ry - 0.35);
      }

      // Subtle breathing motion & gradual flow-reactive scaling on Secondary turbine plunge & nozzle mist sprites
      for (let i = 0; i < this.world.mistSprites.length; i++) {
        const sp = this.world.mistSprites[i];
        if (i < 5) {
          const tb = this.turbines[i];
          const fx = tb ? (tb.effectIntensity ?? (tb.active && tb.health > 20 ? 1 : 0)) : 0;
          const eff = tb ? Math.max(0.25, tb.health / 100) : 0;
          const flowMag = (0.58 + 0.52 * this.headFactor) * eff * fx;
          const showMist = fx > 0.015;
          sp.visible = showMist;
          const nsp = this.world.secondaryNozzleMistSprites[i];
          if (nsp) {
            nsp.visible = showMist;
            if (showMist) {
              nsp.position.y = 6.4 + Math.sin(elapsed * 2.2 + i * 1.3) * 0.24 * fx;
              const ns = 2.8 + 2.8 * fx + flowMag * 2.4 + Math.sin(elapsed * 3.5 + i) * 0.35 * fx;
              nsp.scale.set(ns * 1.25, ns * 0.85, 1);
              (nsp.material as THREE.SpriteMaterial).opacity =
                ((this.graphics.realisticMode ? 0.30 : 0.14) + flowMag * 0.08) * fx;
            }
          }
          if (!sp.visible) continue;
          sp.position.y = this.floodSurgeY + 1.9 + Math.sin(elapsed * 1.4 + i) * 0.25 * fx;
          const mScale = 6.0 + 6.0 * fx + flowMag * 6.5;
          sp.scale.set(mScale * 1.4, mScale * 0.78, 1);
          const baseOp = (this.graphics.realisticMode ? 0.36 : 0.14) * fx;
          (sp.material as THREE.SpriteMaterial).opacity = baseOp + Math.sin(elapsed * 2.0 + i * 0.8) * 0.04 * fx;
          continue;
        }
        sp.position.y = this.floodSurgeY + (i === 5 ? 2.0 : 1.9) + Math.sin(elapsed * 1.4 + i) * 0.25;
        const baseOp = this.graphics.realisticMode ? 0.36 : 0.14;
        (sp.material as THREE.SpriteMaterial).opacity = baseOp + Math.sin(elapsed * 2.0 + i * 0.8) * 0.04;
      }

      // Gentle canyon valley mist drift
      for (let v = 0; v < this.world.valleyMistSprites.length; v++) {
        const vm = this.world.valleyMistSprites[v];
        const baseOp = this.graphics.timeOfDay === 'storm' ? 0.2 : 0.13;
        (vm.material as THREE.SpriteMaterial).opacity = baseOp + Math.sin(elapsed * 0.5 + v * 1.3) * 0.035;
      }
    }

    // Update Zero-GC Water Splash InstancedMesh
    let anySplashDirty = false;
    const minDropY = this.floodSurgeY - 0.5;
    for (let i = 0; i < this.splashDrops.length; i++) {
      const d = this.splashDrops[i];
      if (!d.active) continue;
      anySplashDirty = true;
      d.life -= dt;
      d.vel.y -= 18 * dt;
      d.pos.addScaledVector(d.vel, dt);
      const dropFloorY = Number.isNaN(d.minY) ? minDropY : d.minY;
      if (d.life <= 0 || d.pos.y < dropFloorY) {
        d.active = false;
        this.splashDummy.scale.set(0, 0, 0);
      } else {
        const s = Math.min(this.graphics.realisticMode ? 1.35 : 1.0, d.life * 2.0);
        const speed = d.vel.length();
        this.splashDummy.position.copy(d.pos);
        this._splashLookScratch.copy(d.pos).add(d.vel);
        this.splashDummy.lookAt(this._splashLookScratch);
        this.splashDummy.scale.set(s * 0.85, s * 0.85, s * (1.0 + Math.min(2.2, speed * 0.14)));
      }
      this.splashDummy.updateMatrix();
      this.splashInst.setMatrixAt(i, this.splashDummy.matrix);
    }
    if (anySplashDirty) {
      this.splashInst.instanceMatrix.needsUpdate = true;
    }

    // Update Zero-GC Brass Shell Casings InstancedMesh
    let anyCasingDirty = false;
    for (let i = 0; i < this.casings.length; i++) {
      const c = this.casings[i];
      if (!c.active) continue;
      anyCasingDirty = true;
      c.life -= dt;
      c.vel.y -= 16 * dt;
      c.pos.addScaledVector(c.vel, dt);
      c.rot.x += c.rotVel.x * dt;
      c.rot.y += c.rotVel.y * dt;
      c.rot.z += c.rotVel.z * dt;
      const groundFloor = this.world.getGroundHeight(c.pos.x, c.pos.y + 1, c.pos.z) + 0.03;
      if (c.pos.y < groundFloor) {
        c.pos.y = groundFloor;
        c.vel.y = Math.abs(c.vel.y) * 0.34;
        c.vel.x *= 0.65;
        c.vel.z *= 0.65;
      }
      if (c.life <= 0) {
        c.active = false;
        this.casingDummy.scale.set(0, 0, 0);
      } else {
        this.casingDummy.position.copy(c.pos);
        this.casingDummy.rotation.set(c.rot.x, c.rot.y, c.rot.z);
        this.casingDummy.scale.set(1, 1, 1);
      }
      this.casingDummy.updateMatrix();
      this.casingInst.setMatrixAt(i, this.casingDummy.matrix);
    }
    if (anyCasingDirty) {
      this.casingInst.instanceMatrix.needsUpdate = true;
    }

    // Update Zero-GC Muzzle & Impact Sparks InstancedMesh
    let anySparkDirty = false;
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      anySparkDirty = true;
      s.life -= dt;
      s.vel.y -= (s.gravity ?? 6.5) * dt;
      s.pos.addScaledVector(s.vel, dt);
      if (s.life <= 0) {
        s.active = false;
        this.sparkDummy.scale.set(0, 0, 0);
      } else {
        const sc = (s.life / s.maxLife) * 1.15 * (s.scale ?? 1.0);
        this.sparkDummy.position.copy(s.pos);
        this.sparkDummy.scale.set(sc, sc, sc);
      }
      this.sparkDummy.updateMatrix();
      this.sparkInst.setMatrixAt(i, this.sparkDummy.matrix);
    }
    if (anySparkDirty) {
      this.sparkInst.instanceMatrix.needsUpdate = true;
    }

    // Gentle boat bobbing on real local water surface
    for (let idx = 0; idx < this.world.boats.length; idx++) {
      const boat = this.world.boats[idx];
      const surf = this.getLocalWaterSurfaceY(boat.position.x, 0, boat.position.z);
      boat.position.y = surf + 0.08 + Math.sin(elapsed * 2.2 + idx * 1.4) * 0.09;
      boat.rotation.z = Math.sin(elapsed * 1.8 + idx) * 0.03;
    }

    // Crane hook subtle wind sway & Evacuation Center Radar / 2F Dance Floor Animation (distance-culled)
    if ((camZ > -160 && camY > -30) || pipActive) {
      this.world.craneHook.rotation.z = Math.sin(elapsed * 0.9) * 0.06;
      this.world.radarDish.rotation.y = elapsed * 0.85;
    }
    if ((camZ > 115 && camY > -30) || pipActive) {
      const ec = this.world.evacCenter;
      ec.discoBall.rotation.y = elapsed * 1.4;
      ec.watchBeacon.scale.setScalar(1.0 + Math.sin(elapsed * 5.0) * 0.14);
      const tileMats = ec.danceFloorMats;
      for (let t = 0; t < tileMats.length; t++) {
        const gx = Math.floor(t / 6);
        const gz = t % 6;
        const hue = ((elapsed * 0.24 + (gx + gz) * 0.12) % 1 + 1) % 1;
        const pulse = 0.85 + Math.sin(elapsed * 5.2 + gx * 0.9 + gz * 1.1) * 0.55;
        tileMats[t].emissive.setHSL(hue, 0.92, 0.52);
        tileMats[t].emissiveIntensity = pulse;
      }
      const spotMats = ec.partySpotLights;
      for (let s = 0; s < spotMats.length; s++) {
        const hue = ((elapsed * 0.31 + s * 0.25) % 1 + 1) % 1;
        spotMats[s].color.setHSL(hue, 0.95, 0.58);
      }
    }

    // ---------------------------------------------------------
    // TWO-DAM EXPANSION VISUALS & ANIMATIONS (Zero-GC, Zone-Culled)
    // ---------------------------------------------------------
    const exp = this.world.expansion;
    exp.upperCatchmentWater.position.y = THREE.MathUtils.damp(
      exp.upperCatchmentWater.position.y,
      90.0 + (this.hydro.primaryDam.upperReservoirLevel - 80.0) * 0.34,
      2.2,
      dt
    );

    const pGates = this.hydro.primaryDam.gates;
    const pTurbs = this.hydro.primaryDam.turbines;
    const fBundle = this.world.facilitiesBundle;
    const primTailraceY = exp.connectingRiverMeshes[0]?.position.y ?? 80.0;
    const resSurfaceY = this.world.upperWaterMesh.position.y;

    if (inPrimarySightline) {
      for (let j = 0; j < exp.primarySpillwayGates.length; j++) {
        const gate = pGates[j];
        const leaf = exp.primarySpillwayGates[j];
        if (!gate || !leaf) continue;
        const frac = THREE.MathUtils.clamp(gate.opening / 100, 0, 1);
        leaf.position.y = THREE.MathUtils.damp(leaf.position.y, 96.1 + frac * 4.1, 6.0, dt);
        leaf.rotation.x = THREE.MathUtils.damp(leaf.rotation.x, -frac * 0.45, 6.0, dt);
      }
      let activePrimarySpillFlow = 0;
      for (let j = 0; j < exp.primarySpillwayJets.length; j++) {
        const gate = pGates[j];
        const jet = exp.primarySpillwayJets[j];
        if (!jet || !gate) continue;
        const openFrac = THREE.MathUtils.clamp(gate.opening / 100, 0, 1);
        const flowing = gate.opening > 3;
        jet.visible = flowing;
        const fMag = flowing ? 0.52 + 0.72 * openFrac : 0.0;
        activePrimarySpillFlow += fMag;

        const spUnis = exp.primarySpillwayJetUniforms[j];
        if (spUnis) {
          for (let u = 0; u < spUnis.length; u++) {
            spUnis[u].uTime.value = elapsed;
            spUnis[u].uFlowIntensity.value = fMag;
            spUnis[u].uLightningFlash.value = this.lightningFlash;
          }
        }

        const spMist = exp.primarySpillwayMistSprites[j];
        if (spMist) {
          spMist.visible = flowing;
          if (flowing) {
            spMist.position.y = 77.0 + Math.sin(elapsed * 1.6 + j) * 0.28;
            const mScale = 11.5 + fMag * 5.2;
            spMist.scale.set(mScale * 1.4, mScale * 0.8, 1);
            (spMist.material as THREE.SpriteMaterial).opacity =
              (this.graphics.realisticMode ? 0.36 : 0.16) + Math.sin(elapsed * 2.0 + j) * 0.04;
          }
        }

        if (flowing) {
          const wPulse = 0.88 + 0.18 * fMag + Math.sin(elapsed * 16 + j * 1.1) * 0.025;
          jet.scale.set(wPulse, 1, 1);
          const boilRing = exp.primarySpillwayBoilRings[j];
          if (boilRing) {
            const bScale = 0.85 + 0.32 * fMag + Math.sin(elapsed * 9.5 + j * 1.1) * 0.05;
            boilRing.scale.set(bScale, bScale, 1);
          }
          const wakeFan = exp.primarySpillwayWakeFans[j];
          if (wakeFan) {
            wakeFan.scale.set(0.85 + 0.25 * fMag, 1, 0.78 + 0.34 * fMag);
          }
          if (this.frameCount % splashStep === j % splashStep) {
            const gx = 94 + j * 8;
            this.emitSplash(gx, 75.0, -380.0, this.graphics.realisticMode ? 3 : 1, 3.6, 5.0 * fMag, 1.3, 3.0 * fMag, 74.2);
          }
        }
      }
      const primSpillLight = exp.primarySpillwayDischargeLights[0];
      if (primSpillLight) {
        primSpillLight.intensity = activePrimarySpillFlow > 0.05 ? 6.0 + (activePrimarySpillFlow / 5) * 24.0 : 0.0;
      }
    }

    // Facilities: Animated Garage Roll-Up Doors, Fans, Drainage Flow Strips & 3-Light Interior Pool
    if (inFacilityInteriorRange) {
      for (let i = 0; i < fBundle.garageDoors.length; i++) {
        const gd = fBundle.garageDoors[i];
        const targetY = gd.isOpen ? gd.openY : gd.closedY;
        const targetScaleY = gd.isOpen ? 0.14 : 1.0;
        gd.shutterMesh.position.y = THREE.MathUtils.damp(gd.shutterMesh.position.y, targetY, 7.0, dt);
        gd.shutterMesh.scale.y = THREE.MathUtils.damp(gd.shutterMesh.scale.y, targetScaleY, 7.0, dt);
      }
      for (let i = 0; i < fBundle.animatedFans.length; i++) {
        fBundle.animatedFans[i].rotation.y += dt * 6.5;
      }
      for (let i = 0; i < fBundle.animatedFlowStrips.length; i++) {
        const fs = fBundle.animatedFlowStrips[i];
        fs.mat.opacity = 0.58 + Math.sin(elapsed * 4.6 + i * 1.3) * 0.22;
      }
    }
    if (this.interiorPointLights.length > 0) {
      let best0 = -1, best1 = -1, best2 = -1;
      let d0 = Infinity, d1 = Infinity, d2 = Infinity;
      const activeLights = fBundle.lights;
      if (inFacilityInteriorRange) {
        for (let i = 0; i < activeLights.length; i++) {
          const lz = activeLights[i];
          if (!lz.lightsOn) continue;
          const dSq = lz.position.distanceToSquared(this.playerPos);
          if (dSq > 1600) continue;
          if (dSq < d0) {
            d2 = d1; best2 = best1;
            d1 = d0; best1 = best0;
            d0 = dSq; best0 = i;
          } else if (dSq < d1) {
            d2 = d1; best2 = best1;
            d1 = dSq; best1 = i;
          } else if (dSq < d2) {
            d2 = dSq; best2 = i;
          }
        }
      }
      const picks = [best0, best1, best2];
      for (let k = 0; k < this.interiorPointLights.length; k++) {
        const pl = this.interiorPointLights[k];
        const idx = picks[k];
        if (idx >= 0) {
          const lz = activeLights[idx];
          pl.position.copy(lz.position);
          pl.color.setHex(lz.lightColor);
          pl.distance = Math.max(14, lz.radius * 1.4);
          pl.intensity = 10.5;
        } else {
          pl.intensity = 0;
        }
      }
    }

    if (inPrimarySightline) {
      // Primary Dam Overhead Traveling Crest Gantry Crane smooth patrol
      exp.primaryGantryCrane.position.x = -10 + Math.sin(elapsed * 0.075) * 32;
      exp.primaryGantryTrolley.position.x = Math.cos(elapsed * 0.16) * 1.4;

      // 3 Deep-Lake Cylindrical Intake Towers isolation wheels & status beacons
      for (let i = 0; i < 3; i++) {
        const intakeOpen = this.hydro.primaryDam.lakeIntakeValvesOpen[i] !== false;
        const wheel = exp.lakeIntakeValves[i];
        if (wheel) {
          wheel.rotation.y = THREE.MathUtils.damp(wheel.rotation.y, intakeOpen ? Math.PI * 3 : 0, 5.0, dt);
        }
        const bMat = exp.lakeIntakeBeacons[i];
        if (bMat) {
          bMat.color.setHex(intakeOpen ? 0x22c55e : 0xef4444);
        }
      }

      exp.primaryAlarmBeacon.rotation.y += dt * (this.hydro.primaryDam.alarmActive ? 9.5 : 1.5);

      // Primary Dam 5 Front-Mounted Secondary-Dam Style Hydro Turbines (PT-1..PT-5) — 5-State Continuous Physics
      const primaryXs = [-29, -19, -9, 1, 11];
      const primFlowArr = this.waterUniforms.uPrimaryTurbineFlow.value;
      const primDropBatch = this.graphics.realisticMode ? 4 : 1;
      let totalPrimDischargeFlow = 0;
      for (let i = 0; i < pTurbs.length; i++) {
        const pt = pTurbs[i];
        const tv = exp.primaryTurbines[i];
        const rotor = exp.primaryTurbineRotors[i];
        const jet = exp.primaryTurbineJets[i];
        const core = exp.primaryTurbineCores[i];
        const ptFlowU = exp.primaryTurbineFlowUniforms[i];
        const ptJetUnis = exp.primaryTurbineJetUniforms[i];
        const boilRing = exp.primaryBoilRings[i];
        const wakeFan = exp.primaryWakeFans[i];

        const spinRatio = pt?.rpmRatio ?? (pt && pt.active && pt.health > 20 && pt.flowM3s > 0.15 ? 1 : 0);
        const flowRatio = pt?.flowRatio ?? spinRatio;
        const fxRatio = pt?.effectIntensity ?? flowRatio;
        const status =
          pt?.status ??
          (pt?.jammed || (pt?.health ?? 0) <= 20 ? 'JAMMED' : pt?.active ? 'RUNNING' : 'STOPPED');
        const flowMag = flowRatio > 0.01 ? THREE.MathUtils.clamp((pt.flowM3s || 2.8 * flowRatio) / 2.6, 0.05, 1.25) : 0.0;
        const fxFlowMag = fxRatio > 0.015 ? Math.max(flowMag, 0.35 * fxRatio) : 0.0;
        totalPrimDischargeFlow += flowMag;
        primFlowArr[i] = flowMag;
        if (ptFlowU) {
          ptFlowU.uTime.value = elapsed;
          ptFlowU.uFlow.value = flowRatio > 0.01 ? THREE.MathUtils.clamp(flowRatio * 0.95, 0.02, 1.0) : 0.0;
        }
        if (rotor && spinRatio > 0.001) {
          rotor.rotation.z += dt * (2.6 + (pt.rpm / 60) * 1.15) * spinRatio;
        }
        const coreHex =
          status === 'RUNNING'
            ? 0x38bdf8
            : status === 'RESTARTING'
            ? 0x34d399
            : status === 'SHUTTING_DOWN'
            ? 0xf59e0b
            : status === 'JAMMED'
            ? 0xef4444
            : 0x475569;
        if (core) {
          (core.material as THREE.MeshBasicMaterial).color.setHex(coreHex);
        }
        if (tv?.coreSprite) {
          (tv.coreSprite.material as THREE.SpriteMaterial).color.setHex(coreHex);
          (tv.coreSprite.material as THREE.SpriteMaterial).opacity =
            status === 'RUNNING'
              ? 0.72 + Math.min(0.24, flowMag * 0.16)
              : status === 'RESTARTING' || status === 'SHUTTING_DOWN'
              ? 0.28 + spinRatio * 0.45
              : status === 'JAMMED'
              ? 0.36
              : 0.14;
        }
        const showFx = fxRatio > 0.015;
        if (boilRing) boilRing.visible = showFx;
        if (wakeFan) wakeFan.visible = showFx;
        if (jet) {
          jet.visible = showFx;
          if (showFx) {
            const jRad = (0.42 + 0.58 * fxRatio) * (0.94 + 0.16 * fxFlowMag + Math.sin(elapsed * 18 + i * 1.3) * 0.03 * fxRatio);
            jet.scale.set(jRad, 0.55 + 0.45 * fxRatio, 0.6 + 0.4 * fxRatio + 0.08 * fxFlowMag);
            if (boilRing) {
              boilRing.position.y = primTailraceY + 0.28;
              const bScale = (0.38 + 0.62 * fxRatio) * (0.85 + 0.32 * fxFlowMag + Math.sin(elapsed * 9.5 + i * 1.1) * 0.05 * fxRatio);
              boilRing.scale.set(bScale, bScale, 1);
            }
            if (wakeFan) {
              wakeFan.position.y = primTailraceY + 0.26;
              wakeFan.scale.set((0.4 + 0.6 * fxRatio) * (0.85 + 0.25 * fxFlowMag), 1, (0.35 + 0.65 * fxRatio) * (0.78 + 0.34 * fxFlowMag));
            }
            if (fxRatio > 0.12 && this.frameCount % splashStep === 0) {
              this.emitSplash(
                primaryXs[i],
                86.4,
                -376.4,
                Math.max(1, Math.round((this.graphics.realisticMode ? 2 : 1) * fxRatio)),
                2.4 * (0.4 + 0.6 * fxRatio),
                1.9,
                1.2,
                3.8 * fxFlowMag,
                primTailraceY - 0.35
              );
              this.emitSplash(
                primaryXs[i],
                primTailraceY + 0.28,
                -373.3,
                Math.max(1, Math.round(primDropBatch * fxRatio)),
                3.4 * (0.4 + 0.6 * fxRatio),
                (this.graphics.realisticMode ? 6.8 : 4.8) * (0.38 + 0.65 * fxRatio),
                1.1,
                3.4 * fxFlowMag,
                primTailraceY - 0.45
              );
            } else if (fxRatio > 0.18 && this.frameCount % 5 === i) {
              this.emitSplash(
                primaryXs[i],
                primTailraceY + 0.18,
                -368.5,
                1,
                3.8 * (0.4 + 0.6 * fxRatio),
                3.4 * fxRatio,
                1.4,
                2.6 * fxFlowMag,
                primTailraceY - 0.45
              );
            }
          }
        }
        if (ptJetUnis) {
          for (const u of ptJetUnis) {
            u.uTime.value = elapsed;
            u.uFlowIntensity.value = showFx ? fxFlowMag : 0;
            u.uLightningFlash.value = this.lightningFlash;
          }
        }
      }
      this.waterUniforms.uPrimaryDischargeGlow.value = totalPrimDischargeFlow / 5;
      exp.primaryDischargeLight.intensity = 2.0 + (totalPrimDischargeFlow / 5) * 26.0;

      const riverFlowNorm = THREE.MathUtils.clamp(this.hydro.connectingRiverBuffer / 22, 0.2, 1.5);
      for (let wi = 0; wi < this.world.waterfallBoilRings.length; wi++) {
        this.world.waterfallBoilRings[wi].position.y = resSurfaceY + 0.14;
        const wUni = this.world.waterfallBoilUniforms[wi];
        if (wUni) {
          wUni.uTime.value = elapsed;
          wUni.uFlowIntensity.value = 0.65 + riverFlowNorm * 0.25;
          wUni.uLightningFlash.value = this.lightningFlash;
        }
      }
      const riverPitch = -Math.PI / 2 + Math.atan2(80.0 - resSurfaceY, 116.5);
      for (let s = 0; s < exp.connectingRiverMeshes.length; s++) {
        const rm = exp.connectingRiverMeshes[s];
        if (s === 0) {
          // Index 0 is flat Primary Tailrace Plunge Basin (Y=80.0) directly beneath PT-1..PT-5
          rm.rotation.x = -Math.PI / 2;
          rm.position.y = 80.0 + Math.sin(elapsed * 2.4) * 0.04 * riverFlowNorm;
        } else {
          const segIdx = s - 1;
          rm.rotation.x = riverPitch;
          rm.position.y =
            THREE.MathUtils.lerp(80.0, resSurfaceY, (segIdx + 0.5) / 6) +
            Math.sin(elapsed * 3.0 + segIdx) * 0.04 * riverFlowNorm;
        }
      }

      // Primary Tailrace Overflow Weir Cascade Nappe & lip splash droplets
      const weirActive = totalPrimDischargeFlow > 0.05 || riverFlowNorm > 0.28;
      for (let w = 0; w < exp.primaryTailraceNappeMeshes.length; w++) {
        const wm = exp.primaryTailraceNappeMeshes[w];
        wm.visible = weirActive;
        if (weirActive) {
          wm.position.y = (w === 1 ? 0.22 : 0.0) + (primTailraceY - 80.0);
        }
      }
      if (weirActive && this.frameCount % (splashStep * 2) === 0) {
        this.emitSplash(
          -9 + (Math.random() - 0.5) * 38,
          76.4,
          -351.2,
          this.graphics.realisticMode ? 3 : 1,
          4.2,
          3.6,
          2.4,
          3.0,
          75.5
        );
      }

      // Dynamic breathing motion & gradual flow-reactive scaling on Primary turbine plunge & nozzle mist sprites
      for (let i = 0; i < exp.primaryMistSprites.length; i++) {
        const sp = exp.primaryMistSprites[i];
        if (i < 5) {
          const pt = pTurbs[i];
          const fx = pt ? (pt.effectIntensity ?? (pt.active && pt.health > 20 ? 1 : 0)) : 0;
          const flowMag = fx > 0.015 ? THREE.MathUtils.clamp((pt.flowM3s || 2.8 * fx) / 2.6, 0.2, 1.25) * fx : 0.0;
          const showMist = fx > 0.015;
          sp.visible = showMist;
          const nsp = exp.primaryNozzleMistSprites[i];
          if (nsp) {
            nsp.visible = showMist;
            if (showMist) {
              nsp.position.y = 86.4 + Math.sin(elapsed * 2.2 + i * 1.3) * 0.24 * fx;
              const ns = 2.8 + 2.8 * fx + flowMag * 2.4 + Math.sin(elapsed * 3.5 + i) * 0.35 * fx;
              nsp.scale.set(ns * 1.25, ns * 0.85, 1);
              (nsp.material as THREE.SpriteMaterial).opacity =
                ((this.graphics.realisticMode ? 0.3 : 0.14) + flowMag * 0.08) * fx;
            }
          }
          if (!sp.visible) continue;
          sp.position.y = primTailraceY + 1.9 + Math.sin(elapsed * 1.4 + i) * 0.28 * fx;
          const mScale = 6.0 + 6.0 * fx + flowMag * 6.5;
          sp.scale.set(mScale * 1.4, mScale * 0.78, 1);
          const baseOp = (this.graphics.realisticMode ? 0.38 : 0.15) * fx;
          (sp.material as THREE.SpriteMaterial).opacity = baseOp + Math.sin(elapsed * 2.0 + i * 0.8) * 0.04 * fx;
          continue;
        } else {
          sp.visible = this.hydro.primaryDam.gorgeBypassFlowM3s > 0.15;
          if (!sp.visible) continue;
          sp.position.y = resSurfaceY + 1.9 + Math.sin(elapsed * 1.4 + i) * 0.28;
        }
        const baseOp = this.graphics.realisticMode ? 0.38 : 0.15;
        (sp.material as THREE.SpriteMaterial).opacity = baseOp + Math.sin(elapsed * 2.0 + i * 0.8) * 0.04;
      }

      // Twin Gorge Siphon Pipeline sight-glasses, bypass wheels, Surge Diffuser Jet & Boil
      const gorgeFrac = THREE.MathUtils.clamp(this.hydro.primaryDam.gorgeBypassFlowM3s / 8.0, 0.0, 1.0);
      exp.gorgePipeFlowUniform.uTime.value = elapsed;
      exp.gorgePipeFlowUniform.uFlow.value = gorgeFrac;
      for (let w = 0; w < exp.gorgeBypassWheels.length; w++) {
        exp.gorgeBypassWheels[w].rotation.y = (this.hydro.primaryDam.gorgeBypassOpening / 100) * Math.PI * 5;
      }
      const gorgeActive = this.hydro.primaryDam.gorgeBypassFlowM3s > 0.15;
      exp.gorgeDiffuserFoam.visible = gorgeActive;
      exp.gorgeDiffuserFoam.position.y = resSurfaceY + 0.14;
      exp.gorgeDiffuserJetMesh.visible = gorgeActive;
      exp.gorgeDiffuserJetMesh.position.y = resSurfaceY + 0.05;
      if (gorgeActive) {
        const dScale = 0.72 + gorgeFrac * 0.68 + Math.sin(elapsed * 4.5) * 0.06;
        exp.gorgeDiffuserFoam.scale.set(dScale, dScale, 1);
        const djScale = 0.8 + gorgeFrac * 0.45 + Math.sin(elapsed * 10.0) * 0.04;
        exp.gorgeDiffuserJetMesh.scale.set(djScale, djScale, 0.85 + gorgeFrac * 0.35);
        if (this.frameCount % (splashStep * 2) === 1) {
          this.emitSplash(
            -39.4,
            resSurfaceY + 0.25,
            -238.5,
            this.graphics.realisticMode ? 3 : 1,
            3.6,
            4.4 * (0.6 + gorgeFrac),
            1.6,
            2.2,
            resSurfaceY - 0.3
          );
        }
      }
      for (let uIdx = 0; uIdx < exp.gorgeDiffuserJetUniforms.length; uIdx++) {
        const u = exp.gorgeDiffuserJetUniforms[uIdx];
        u.uTime.value = elapsed;
        u.uFlowIntensity.value = gorgeActive ? 0.45 + gorgeFrac * 0.8 : 0.0;
        u.uLightningFlash.value = this.lightningFlash;
      }
    }

    if (inFacilityInteriorRange) {
      // Secondary Dam Penstock & Generator Pipe Hall acrylic sight-glass uniforms (gradual decay to 0)
      let secFlowSum = 0;
      for (let i = 0; i < this.world.penstockFlowUniforms.length; i++) {
        const tb = this.turbines[i];
        const u = this.world.penstockFlowUniforms[i];
        const flowRatio = tb ? (tb.flowRatio ?? (tb.active && tb.health > 20 ? 1 : 0)) : 0;
        secFlowSum += flowRatio;
        u.uTime.value = elapsed;
        u.uFlow.value = flowRatio > 0.01 ? THREE.MathUtils.clamp((tb.flowM3s || 9.0) / 12.0 * flowRatio, 0.02, 1.0) : 0.0;
      }
      for (let i = 0; i < this.world.pipeHallFlowUniforms.length; i++) {
        const u = this.world.pipeHallFlowUniforms[i];
        u.uTime.value = elapsed;
        u.uFlow.value = THREE.MathUtils.clamp((secFlowSum / 5) * 0.65 + this.hydro.level330.totalDischargeM3s / 12, 0.0, 1.0);
      }

      // Level-330 EMV Handwheels, Rising Threaded Stems, Pipe Vibration, Sight-Glasses & Downstream Outlet Jets
      const emvs = this.hydro.level330.valves;
      for (let i = 0; i < 4; i++) {
        const emv = emvs[i];
        if (!emv) continue;
        const openFrac = emv.opening / 100;
        if (exp.emvPipeFlowUniforms[i]) {
          exp.emvPipeFlowUniforms[i].uTime.value = elapsed;
          exp.emvPipeFlowUniforms[i].uFlow.value = THREE.MathUtils.clamp(emv.flowM3s / 3.2, 0.0, 1.0);
        }
        if (exp.emvHandwheels[i]) {
          exp.emvHandwheels[i].rotation.y = openFrac * Math.PI * 6;
          exp.emvHandwheels[i].position.y = 6.08 + openFrac * 0.42;
        }
        if (exp.emvStems[i]) {
          exp.emvStems[i].position.y = 5.72 + openFrac * 0.42;
        }
        if (exp.emvPipeMeshes[i]) {
          const vib = emv.vibration > 0.15 ? Math.sin(elapsed * 42 + i) * 0.03 * emv.vibration : 0;
          exp.emvPipeMeshes[i].position.y = 3.45 + vib;
        }
        if (exp.emvOutletJets[i]) {
          exp.emvOutletJets[i].visible = openFrac > 0.04;
          if (exp.emvOutletJets[i].visible) {
            exp.emvOutletJets[i].scale.set(0.65 + openFrac * 0.55, 0.7 + openFrac * 0.5, 0.65 + openFrac * 0.55);
            if (this.frameCount % 6 === i) {
              this.emitSplash(69 + i * 3.2, this.floodSurgeY + 0.4, 34, 2, 4.5, 5.5);
            }
          }
        }
      }

      exp.tunnelFloodMesh.visible = this.hydro.level330.tunnelFloodDepth > 0.05;
      if (exp.tunnelFloodMesh.visible) {
        exp.tunnelFloodMesh.position.y = 1.98 + this.hydro.level330.tunnelFloodDepth;
      }
      exp.pipeRuptureGroup.visible = this.disasterDirector.rupturedPipeActive;

      if (this.hydro.treatment.active && !this.hydro.grid.blackoutActive) {
        for (let c = 0; c < exp.clarifierArms.length; c++) {
          exp.clarifierArms[c].rotation.y += dt * 0.35;
        }
      }
      for (let p = 0; p < exp.pumpCouplings.length; p++) {
        const pump = this.hydro.pumps[p];
        if (pump && pump.running && !pump.fault && !this.hydro.grid.blackoutActive) {
          exp.pumpCouplings[p].rotation.x += dt * (pump.rpm / 95);
        }
      }
    }

    // 4x4 ATV & Submersible ROV transforms
    exp.atvGroup.position.set(this.atvPos.x, this.atvPos.y + this.atvVisualOffsetY, this.atvPos.z);
    exp.atvGroup.rotation.order = 'YXZ';
    exp.atvGroup.rotation.y = this.atvYaw;
    exp.atvGroup.rotation.x = this.activeVehicle === 'atv' ? this.atvVisualPitchRad : 0;
    if (this.inVehicle && (Math.abs(this.touchMove.x) > 0.1 || Math.abs(this.touchMove.y) > 0.1 || this.keys['KeyW'] || this.keys['KeyS'])) {
      for (let wi = 0; wi < exp.atvWheels.length; wi++) {
        exp.atvWheels[wi].rotation.x += dt * 14;
      }
    }

    exp.rovGroup.visible = this.rovDeployed;
    if (this.rovDeployed) {
      exp.rovGroup.position.copy(this.rovPos);
      exp.rovGroup.rotation.y = this.rovYaw;
      exp.rovLight.intensity = this.rovPiloting && this.rovLightsOn ? 28 : 0;
    }

    exp.landslideGroup.visible = this.disasterDirector.landslideBlocked;

    // Fires flicker + Underwater leaks bubble animation
    for (let i = 0; i < exp.fireClusters.length; i++) {
      const fc = exp.fireClusters[i];
      fc.group.visible = fc.active;
      if (!fc.active) continue;
      for (let f = 0; f < fc.flames.length; f++) {
        const fl = fc.flames[f];
        const flicker = (0.75 + Math.sin(elapsed * 18 + f * 1.9) * 0.25) * Math.max(0.25, fc.intensity);
        fl.scale.set(flicker, flicker * 1.15, flicker);
      }
    }

    for (let i = 0; i < exp.underwaterLeaks.length; i++) {
      const ul = exp.underwaterLeaks[i];
      ul.group.visible = ul.active;
      if (!ul.active) continue;
      ul.ring.rotation.z += dt * 1.4;
      for (let b = 0; b < ul.bubbles.length; b++) {
        const bub = ul.bubbles[b];
        bub.position.y = ((elapsed * 2.2 + b * 1.1) % 4.5);
      }
    }

    // Sync Vehicle Fleet 3D Transforms, Speed Boat Wakes/Props, Helicopter Rotors & Doors
    const fac = this.world.facilities;
    for (let fi = 0; fi < DamEngine.FLEET_VEHICLE_KEYS.length; fi++) {
      const vt = DamEngine.FLEET_VEHICLE_KEYS[fi];
      const grp = fac.fleetGroups[vt];
      const st = this.vehicleStates[vt];
      if (grp && st) {
        if (this.isBoatVehicle(vt)) {
          const dyn = this.boatDynamics[vt];
          const surf = this.getLocalWaterSurfaceY(st.pos.x, st.pos.y, st.pos.z);
          if (this.activeVehicle !== vt) {
            st.speedKmh = 0;
            dyn.speedMs = 0;
            dyn.rollRad = THREE.MathUtils.damp(dyn.rollRad, Math.sin(elapsed * 1.7 + st.pos.x) * 0.03, 5, dt);
            dyn.pitchRad = THREE.MathUtils.damp(dyn.pitchRad, Math.cos(elapsed * 1.4 + st.pos.z) * 0.02, 5, dt);
            st.pos.y = surf + 0.08 + Math.sin(elapsed * 2.1 + st.pos.x * 0.15) * 0.07;
          }
          grp.position.copy(st.pos);
          grp.rotation.order = 'YXZ';
          grp.rotation.y = st.yaw;
          grp.rotation.x = dyn.pitchRad;
          grp.rotation.z = dyn.rollRad;
          const props = grp.userData.props as THREE.Group[] | undefined;
          if (props) {
            const propSpin = (0.8 + st.speedKmh * 0.65) * dt;
            for (let pi = 0; pi < props.length; pi++) {
              props[pi].rotation.z += propSpin * (pi === 0 ? 1 : -1);
            }
          }
          const wakeGroup = grp.userData.wakeGroup as THREE.Group | undefined;
          const wakeMat = grp.userData.wakeMat as THREE.MeshBasicMaterial | undefined;
          if (wakeGroup && wakeMat) {
            const activeWake = st.speedKmh > 2;
            wakeGroup.visible = activeWake;
            if (activeWake) {
              const wScale = THREE.MathUtils.clamp(st.speedKmh / 65, 0.3, 1.85);
              wakeGroup.scale.set(0.75 + wScale * 0.55, 1, 0.6 + wScale * 1.25 + Math.sin(elapsed * 14) * 0.08);
              wakeMat.opacity = THREE.MathUtils.clamp(0.18 + wScale * 0.42, 0.15, 0.72);
            }
          }
        } else if (this.isHelicopterVehicle(vt)) {
          if (this.activeVehicle !== vt) {
            this.cobraFlightDyn[vt].pitchRad = THREE.MathUtils.damp(this.cobraFlightDyn[vt].pitchRad, 0, 5, dt);
            this.cobraFlightDyn[vt].bankRad = THREE.MathUtils.damp(this.cobraFlightDyn[vt].bankRad, 0, 5, dt);
          }
          grp.position.copy(st.pos);
          grp.rotation.order = 'YXZ';
          grp.rotation.y = st.yaw;
          grp.rotation.x = this.cobraFlightDyn[vt].pitchRad;
          grp.rotation.z = this.cobraFlightDyn[vt].bankRad;
        } else {
          const yOff = vt === 'truck' ? this.truckVisualSagM : 0;
          grp.position.set(st.pos.x, st.pos.y + yOff, st.pos.z);
          grp.rotation.y = st.yaw;
          // Live hydraulic animations on Forklift tines & Excavator boom/cabin
          if (vt === 'forklift' && grp.children.length >= 5) {
            const h = 0.35 + (this.vehicleSim.forklift.forkHeightM - 0.15) * 0.65;
            const halfSpread = this.vehicleSim.forklift.tineSpacingM * 0.5;
            const tineL = grp.children[3];
            const tineR = grp.children[4];
            if (tineL && tineR) {
              tineL.position.y = h;
              tineR.position.y = h;
              tineL.position.x = -halfSpread;
              tineR.position.x = halfSpread;
              tineL.rotation.x = (this.vehicleSim.forklift.forkTiltDeg * Math.PI) / 180;
              tineR.rotation.x = (this.vehicleSim.forklift.forkTiltDeg * Math.PI) / 180;
            }
          } else if (vt === 'excavator' && grp.children.length >= 8) {
            const cabYawRad = (this.vehicleSim.excavator.cabinYawDeg * Math.PI) / 180;
            const boomPitchRad = -0.25 - (this.vehicleSim.excavator.boomAngleDeg * Math.PI) / 180 * 0.45;
            grp.children[5].rotation.y = cabYawRad;
            grp.children[6].rotation.x = boomPitchRad;
          }
        }
      }
    }
    for (let hi = 0; hi < DamEngine.HELI_KEYS.length; hi++) {
      const heliId = DamEngine.HELI_KEYS[hi];
      const rig = fac.cobraRigs[heliId];
      if (!rig) continue;
      const st = this.vehicleStates[heliId];
      const padBaseY = heliId === 'cobra_primary' ? 94.4 : 8.0;
      const spinningFast = this.activeVehicle === heliId || st.pos.y > padBaseY + 0.6;
      const spinSpd = spinningFast ? 26 : 0.85;
      rig.mainRotor.rotation.y += dt * spinSpd;
      rig.tailRotor.rotation.x += dt * spinSpd * 1.35;

      const targetCanopy = this.cobraCanopyOpen[heliId] ? -1.16 : 0;
      this.cobraCanopyAngle[heliId] = THREE.MathUtils.damp(this.cobraCanopyAngle[heliId], targetCanopy, 7, dt);
      rig.canopyGroup.rotation.z = this.cobraCanopyAngle[heliId];

      const flashActive = this.cobraMuzzleFlashTimer[heliId] > 0;
      rig.muzzleFlash.visible = flashActive;
      if (flashActive) {
        rig.gunBarrels.rotation.z += dt * 42;
        rig.muzzleFlash.rotation.z += dt * 32;
      }
      if (this.activeVehicle === heliId) {
        rig.chinTurret.rotation.x = THREE.MathUtils.clamp(-this.cameraPitch * 0.65, -0.45, 0.35);
      } else {
        rig.chinTurret.rotation.x = THREE.MathUtils.damp(rig.chinTurret.rotation.x, 0, 6, dt);
      }
      const flameOn = this.activeVehicle === heliId && this.heliTurboState.blend > 0.04;
      for (let tf = 0; tf < rig.turboFlames.length; tf++) {
        const flame = rig.turboFlames[tf];
        flame.visible = flameOn;
        if (flameOn) {
          const pulse = 0.85 + Math.sin(elapsed * 38 + tf * 2.1) * 0.22;
          flame.scale.set(0.85 + 0.3 * this.heliTurboState.blend, 0.85 + 0.3 * this.heliTurboState.blend, (0.65 + 1.15 * this.heliTurboState.blend) * pulse);
        }
      }
    }
    for (const subId of ['submarine', 'submarine_deep', 'submarine_secondary'] as const) {
      const subGrp = fac.fleetGroups[subId];
      if (!subGrp) continue;
      const turboJet = subGrp.userData.turboJet as THREE.Mesh | undefined;
      const isActiveSub = this.activeVehicle === subId;
      const jetOn = isActiveSub && (this.subTurboState.blend > 0.04 || this.vehicleStates[subId].speedKmh > 65);
      if (turboJet) {
        turboJet.visible = jetOn;
        if (jetOn) {
          const pulse = 0.86 + Math.sin(elapsed * 26) * 0.16;
          const b = Math.max(0.28, this.subTurboState.blend);
          turboJet.scale.set(0.75 + 0.4 * b, 0.75 + 0.4 * b, (0.55 + 1.25 * b) * pulse);
        }
      }
    }

    // Security Barrier Arm & Shelter Door sliding animation
    fac.securityGateMesh.rotation.z = THREE.MathUtils.damp(
      fac.securityGateMesh.rotation.z,
      this.lockdownGatesClosed ? 0 : Math.PI / 3.2,
      8,
      dt
    );
    fac.shelterDoorMesh.position.z = THREE.MathUtils.damp(
      fac.shelterDoorMesh.position.z,
      this.shelterDoorOpen ? 19.2 : 23.5,
      8,
      dt
    );

    // Crane Manual Sweep (yields automatically during active collapse reconstruction)
    if (!this.reconstructionManager.isReconstructing()) {
      if (this.craneSweepTimer > 0) {
        this.craneSweepTimer = Math.max(0, this.craneSweepTimer - dt);
      }
      this.world.craneGroup.rotation.y = THREE.MathUtils.damp(
        this.world.craneGroup.rotation.y,
        this.craneManualAngle,
        3.5,
        dt
      );
    }

    // AI-Driven Fish Schooling Boids + Bio-Luminescent Reef + Volumetric Sun Rays & Caustics
    if (this.reefOverpressureCineCooldown > 0) {
      this.reefOverpressureCineCooldown = Math.max(0, this.reefOverpressureCineCooldown - dt);
    }
    let activeUnderwaterLeaksCount = 0;
    for (let i = 0; i < exp.underwaterLeaks.length; i++) {
      if (exp.underwaterLeaks[i].active) activeUnderwaterLeaksCount++;
    }
    this._ecoDisasterTypesScratch.length = 0;
    for (let i = 0; i < this.disasterDirector.activeDisasters.length; i++) {
      this._ecoDisasterTypesScratch.push(this.disasterDirector.activeDisasters[i].type);
    }
    const chAwakeNow = this.aetherChernobog.state.awakened;
    const chPosNow = {
      x: this.aetherChernobog.state.x,
      y: this.aetherChernobog.state.y,
      z: this.aetherChernobog.state.z,
    };
    this.ecoMetrics = this.underwaterEco.update({
      dt,
      elapsed,
      upperWaterY: this.world.secondaryWaterMesh.position.y,
      primaryWaterY: this.world.upperWaterMesh.position.y,
      downstreamWaterY: this.floodSurgeY,
      waterLevel: this.waterLevel,
      turbidityNtu: this.hydro.treatment.turbidityNtu,
      activeUnderwaterLeaks: activeUnderwaterLeaksCount,
      turbines: this.turbines,
      submarinePos: this.getActiveSubmarinePos(),
      rovPos: this.rovPos,
      rovActive: this.rovDeployed,
      playerPos: this.playerPos,
      playerSwimming: this.isSwimming && !this.isSubmarineVehicle(this.activeVehicle),
      realisticMode: this.graphics.realisticMode,
      cameraSubmerged: this.cameraSubmergeBlend > 0.25,
      sunDir: this.skyUniforms.uSunDir.value,
      rainIntensity: this.weatherState.rainIntensity,
      windSpeedMs: this.weatherState.windSpeedMs,
      activeDisasterTypes: this._ecoDisasterTypesScratch,
      cameraPos: this.camera.position,
      chernobogAwakened: chAwakeNow,
      chernobogPos: chPosNow,
    });

    // Step Primary Reservoir Giant Wildlife + 21-Hazard Director, Secondary Ecology Layer, and Independent Ocean Biome
    const activeProbePos = this.rovPiloting
      ? this.rovPos
      : this.isSubmarineVehicle(this.activeVehicle)
      ? this.getActiveSubmarinePos()
      : this.playerPos;
    const inPrimaryBounds =
      activeProbePos.z < -43 &&
      activeProbePos.z > -245 &&
      activeProbePos.x > -125 &&
      activeProbePos.x < 228;
    const deepLakeSurfaceY = this.world.expansion.upperCatchmentWater.position.y;
    const primaryStepInput = {
      dt,
      elapsed,
      waterSurfaceY: this.world.upperWaterMesh.position.y,
      playerPos: this.playerPos,
      activePos: activeProbePos,
      inPrimaryReservoir: inPrimaryBounds,
      inSubmarine: this.isSubmarineVehicle(this.activeVehicle),
      inRov: this.rovPiloting,
      hasScuba: this.inventory.includes('scuba'),
      hasShield: this.equippedTool === 'shield',
      morningGloryFlowM3s: this.hydro.morningGlory.flowRateM3s,
      flashlightOn: this.flashlightOn,
      chernobogAwakened: chAwakeNow,
      chernobogPos: chPosNow,
      conduitTransfer: {
        enabled: true,
        lakeCupFlowM3s: this.hydro.primaryDam.lakeCupFlowM3s,
        primaryCupFlowM3s: this.hydro.morningGlory.flowRateM3s,
        deepLakeWaterY: deepLakeSurfaceY,
        secondaryWaterY: this.world.secondaryWaterMesh.position.y,
        lakeCupCenter: this.world.morningGlory.conduits[0].funnelCenter,
        lakeOutletPos: this.world.morningGlory.conduits[0].outletPos,
        lakeCurve: this.world.morningGlory.lakeConduitCurve,
        primaryCupCenter: this.world.morningGlory.conduits[1].funnelCenter,
        primaryOutletPos: this.world.morningGlory.conduits[1].outletPos,
        primaryCurve: this.world.morningGlory.primaryConduitCurve,
      },
    };
    this.primaryEco.update(primaryStepInput);
    this.lastPrimaryHazardResult = this.primaryHazardDirector.evaluate(primaryStepInput);
    if (
      this.lastPrimaryHazardResult.newlyTriggeredSound &&
      elapsed - this.lastHazardBeepSec > 4.0
    ) {
      this.lastHazardBeepSec = elapsed;
      if (this.lastPrimaryHazardResult.newlyTriggeredSound === 'sonar') {
        this.sound.playSonarPing();
      } else {
        this.sound.playAlarmPulse();
      }
    }
    this.secondaryEco.update(elapsed, this.world.secondaryWaterMesh.position.y, chAwakeNow);
    this.oceanEco.update(
      dt,
      elapsed,
      activeProbePos,
      mobileMode,
      chAwakeNow,
      chPosNow,
      pipObs,
      tierBudget.creatureFarLodInterval
    );
    this.benthicEco.update(
      dt,
      elapsed,
      activeProbePos,
      mobileMode,
      chAwakeNow,
      this.visibilityScratch.benthicEcosystemVisible,
      tierBudget.creatureFarLodInterval
    );

    if (this.creatureStatusEffect) {
      this.creatureStatusEffect.remainingSec -= dt;
      if (this.creatureStatusEffect.remainingSec <= 0) {
        this.creatureStatusEffect = null;
      }
    }

    this.world.deepLake.update(elapsed, this.camera.position, deepLakeSurfaceY, pipObs);
    if (this.visibilityScratch.vortarixIslandVisible) {
      this.world.vortarixIsland.update(elapsed);
    }
    const chernobogFear = this.aetherChernobog.getFearSource();
    let primaryEffSum = 0;
    const pTurbList = this.hydro.primaryDam.turbines;
    for (let i = 0; i < pTurbList.length; i++) {
      const t = pTurbList[i];
      const val = t.effectIntensity ?? (t.active && t.health > 10 ? 1 : 0);
      primaryEffSum += val < 0 ? 0 : val > 1 ? 1 : val;
    }
    const activePrimaryTurbineRatio = primaryEffSum / Math.max(1, pTurbList.length);
    const acousticEvents = this.fortyCreatures.update({
      dt,
      elapsed,
      cameraPos: this.camera.position,
      secondaryObserverPos: pipObs,
      farLodInterval: tierBudget.creatureFarLodInterval,
      activeProbePos,
      playerPos: this.playerPos,
      playerMovingSpeed: this.currentPlayerMoveSpeed,
      boatActive:
        this.isBoatVehicle(this.activeVehicle) ||
        this.vehicleStates.boat.speedKmh > 1 ||
        this.vehicleStates.boat_primary.speedKmh > 1 ||
        this.vehicleStates.boat_deep_lake.speedKmh > 1 ||
        (inPrimaryBounds && activeProbePos.y >= this.world.upperWaterMesh.position.y - 2.5 && this.currentPlayerMoveSpeed > 5),
      boatSpeedKmh: Math.max(
        this.vehicleStates.boat.speedKmh,
        this.vehicleStates.boat_primary.speedKmh,
        this.vehicleStates.boat_deep_lake.speedKmh
      ),
      deepLakeWaterY: deepLakeSurfaceY,
      primaryWaterY: this.world.upperWaterMesh.position.y,
      secondaryWaterY: this.world.secondaryWaterMesh.position.y,
      primaryTurbineActivity: activePrimaryTurbineRatio,
      primarySpillwayFlowM3s: this.hydro.morningGlory.flowRateM3s + this.hydro.primaryDam.outflowM3s,
      secondarySpillwayFlowM3s:
        this.hydro.largeDamWater.totalMainSpillwayFlowM3s + this.hydro.largeDamWater.totalSluiceFlowM3s,
      waterTemperatureC: this.ecoMetrics.primaryReservoir.temperatureC,
      turbidityNorm: this.ecoMetrics.reefBioState.turbidityNormalized,
      isStorm: this.weatherState.telemetry.stormActive || this.weatherState.condition === 'rain',
      adaptiveScale: this.renderScale,
      mobileMode,
      chernobog: chernobogFear,
      conduitTransfer: {
        enabled: true,
        lakeCupFlowM3s: this.hydro.primaryDam.lakeCupFlowM3s,
        primaryCupFlowM3s: this.hydro.morningGlory.flowRateM3s,
        lakeCupCenter: this.world.morningGlory.conduits[0].funnelCenter,
        lakeOutletPos: this.world.morningGlory.conduits[0].outletPos,
        primaryCupCenter: this.world.morningGlory.conduits[1].funnelCenter,
        primaryOutletPos: this.world.morningGlory.conduits[1].outletPos,
        lakeCurve: this.world.morningGlory.lakeConduitCurve,
        primaryCurve: this.world.morningGlory.primaryConduitCurve,
        onCreatureTransited: (creature, fromZone, toZone) => {
          const zoneName = (z: 'deep_lake' | 'primary_reservoir' | 'secondary_reservoir') =>
            z === 'deep_lake' ? 'Deep Lake' : z === 'primary_reservoir' ? 'Primary Reservoir' : 'Secondary Reservoir';
          const fromLabel = zoneName(fromZone);
          const toLabel = zoneName(toZone);
          this.showAlert(`${creature.codeName} (${creature.lengthMeters}m) suction-transited 29m Cup Spillway: ${fromLabel} → ${toLabel}`);
          this.pushRadio('OPS', 'HYDRO-ECO', `${creature.displayName} rode the bidirectional 29m Morning Glory suction conduit from ${fromLabel} to ${toLabel}.`);
        },
      },
    });
    if (acousticEvents.length > 0 && elapsed - this.lastCreatureVocalElapsed > 1.8) {
      this.lastCreatureVocalElapsed = elapsed;
      const ev = acousticEvents[0];
      this.sound.playCreatureVocalization(ev.signature, ev.gainScale);
    }
    this.applyAquaticCreatureStrikes(this.fortyCreatures.lastStrikeEvents, elapsed, dt);
    this.applyAquaticCreatureStrikes(this.primaryEco.lastStrikeEvents, elapsed, dt);
    this.applyAquaticCreatureStrikes(this.oceanEco.lastStrikeEvents, elapsed, dt);

    // Step Tiamat-Prime (SPECIMEN-00 · The Abyssal Monarch) with Bidirectional Colossal Conduit Support
    const tZone = this.tiamatPrime.state.currentZone;
    const probeInTiamatZone =
      tZone === 'deep_lake'
        ? activeProbePos.z <= DEEP_LAKE_BOUNDS.maxZ &&
          activeProbePos.z >= DEEP_LAKE_BOUNDS.minZ &&
          activeProbePos.x >= DEEP_LAKE_BOUNDS.minX &&
          activeProbePos.x <= DEEP_LAKE_BOUNDS.maxX
        : tZone === 'primary_reservoir'
        ? inPrimaryBounds
        : activeProbePos.z >= 36 && activeProbePos.z < 205;
    let totalPTurbFlow = 0;
    this._primaryTurbineActiveScratch.length = pTurbs.length;
    for (let i = 0; i < pTurbs.length; i++) {
      totalPTurbFlow += pTurbs[i].flowM3s;
      this._primaryTurbineActiveScratch[i] = pTurbs[i].active;
    }
    this.lastTiamatResult = this.tiamatPrime.update(
      {
        dt,
        elapsed,
        deepLakeWaterY: deepLakeSurfaceY,
        primaryWaterY: this.world.upperWaterMesh.position.y,
        secondaryWaterY: this.world.secondaryWaterMesh.position.y,
        primaryTurbinesActive: this._primaryTurbineActiveScratch,
        primaryTurbineTotalFlowM3s: totalPTurbFlow,
        probePos: activeProbePos,
        probeInDeepLake: probeInTiamatZone,
        visionModeActive: this.aquaticVisionMode,
        acousticTestBoost: this.tiamatAcousticBoost,
        chernobog: chernobogFear,
        conduitTransfer: {
          enabled: true,
          lakeCupFlowM3s: this.hydro.primaryDam.lakeCupFlowM3s,
          primaryCupFlowM3s: this.hydro.morningGlory.flowRateM3s,
          lakeCupCenter: this.world.morningGlory.conduits[0].funnelCenter,
          lakeOutletPos: this.world.morningGlory.conduits[0].outletPos,
          lakeCurve: this.world.morningGlory.lakeConduitCurve,
          primaryCupCenter: this.world.morningGlory.conduits[1].funnelCenter,
          primaryOutletPos: this.world.morningGlory.conduits[1].outletPos,
          primaryCurve: this.world.morningGlory.primaryConduitCurve,
          onTiamatTransited: (fromZone, toZone, dir) => {
            const zName = (z: 'deep_lake' | 'primary_reservoir' | 'secondary_reservoir') =>
              z === 'deep_lake' ? 'Deep Lake' : z === 'primary_reservoir' ? 'Primary Reservoir' : 'Secondary Reservoir';
            const modeStr = dir === 1 ? 'Opening → Exit' : 'Exit → Opening';
            this.showAlert(`TIAMAT-PRIME (240m) SUCKED THROUGH 29M CONDUIT (${modeStr}): ${zName(fromZone)} → ${zName(toZone)}!`);
            this.pushRadio('OPS', 'SEISMIC-WARN', `Apex Monarch SPECIMEN-00 completed ${modeStr} suction transit into ${zName(toZone)}.`);
          },
        },
      },
      this.fortyCreatures.deepLakeManager.creatures
    );
    this.tiamatAcousticBoost = false;

    const prevChernDiscovered = this.lastChernobogResult.discovered;
    const prevChernAwake = this.lastChernobogResult.awakened;
    const prevDuelPhase = this.lastVoraxisResult.duelPhase;
    const duelEngagedForChernobog =
      this.voraxis.state.duelPhase === 'inbound' ||
      this.voraxis.state.duelPhase === 'clashing' ||
      this.voraxis.state.duelPhase === 'finisher';
    this.lastChernobogResult = this.aetherChernobog.update(
      {
        dt,
        elapsed,
        probePos: activeProbePos,
        deepLakeWaterY: deepLakeSurfaceY,
        primaryWaterY: this.world.upperWaterMesh.position.y,
        secondaryWaterY: this.world.secondaryWaterMesh.position.y,
        visionModeActive: this.aquaticVisionMode,
        primaryDamDuelTarget: duelEngagedForChernobog ? CHERNOBOG_PRIMARY_DAM_DUEL_POS : null,
        voraxisPos: {
          x: this.voraxis.state.x,
          y: this.voraxis.state.y,
          z: this.voraxis.state.z,
        },
        conduitTransfer: {
          enabled: true,
          lakeCupFlowM3s: this.hydro.primaryDam.lakeCupFlowM3s,
          primaryCupFlowM3s: this.hydro.morningGlory.flowRateM3s,
          lakeCupCenter: this.world.morningGlory.conduits[0].funnelCenter,
          lakeOutletPos: this.world.morningGlory.conduits[0].outletPos,
          lakeCurve: this.world.morningGlory.lakeConduitCurve,
          primaryCupCenter: this.world.morningGlory.conduits[1].funnelCenter,
          primaryOutletPos: this.world.morningGlory.conduits[1].outletPos,
          primaryCurve: this.world.morningGlory.primaryConduitCurve,
          onChernobogTransited: (fromZone, toZone, dir) => {
            const zName = (z: 'deep_lake' | 'primary_reservoir' | 'secondary_reservoir') =>
              z === 'deep_lake' ? 'Deep Lake' : z === 'primary_reservoir' ? 'Primary Reservoir' : 'Secondary Reservoir';
            this.showAlert(`AETHER-CHERNOBOG SHRANK & TRANSITED 29m CUP CONDUIT (${dir === 1 ? 'OPEN→EXIT' : 'EXIT→OPEN'}) → ${zName(toZone)}!`);
          },
        },
      },
      this.fortyCreatures.deepLakeManager.creatures
    );
    if (!prevChernDiscovered && this.lastChernobogResult.discovered && !this.lastChernobogResult.awakened) {
      this.sound.playSonarPing();
      this.showAlert('COLOSSAL UNKNOWN TITAN DISCOVERED AT 150,000 FT — TABLET DOSSIER UNLOCKED!');
      this.pushRadio('OPS', 'HADAL-DISCOVERY', 'Manual deep dive confirmed a colossal dormant thermonuclear titan in the 150,000-ft cavern. Dossier Screen 23 unlocked.');
    }
    if (!prevChernAwake && this.lastChernobogResult.awakened) {
      this.lastVoraxisWarnBucket = -1;
      this.sound.playTiamatInfrasound(5.0, 0.95);
      this.seismicShake = Math.max(this.seismicShake, 0.72);
      this.showAlert('AETHER-CHERNOBOG AWAKENED! EVERY AQUATIC CREATURE FLEEING IN TERROR — VORAXIS ETA 5 MINUTES!');
      this.pushRadio('OPS', 'HADAL-ALERT', 'Aether-Chernobog awakened! All creatures across every lake & ocean zone are fleeing in panic. Seismic telemetry detects Voraxis stirring — aerial interception ETA 5m 00s.');
    }
    this.world.hadalCavern.update(
      elapsed,
      this.camera.position,
      Math.min(
        1,
        this.lastChernobogResult.cherenkovOutputPct / 100 +
          (this.lastEcosystemOutput?.modifiers.cavernResonanceGlow ?? 0) * 0.45
      ),
      pipObs
    );
    this.world.primordialExpanse.update(
      elapsed,
      this.camera.position,
      pipObs,
      this.voraxis.state,
      this.primordialEcosystem
    );

    // Step VORAXIS — THE CATACLYSMIC APEX (5-min intercept countdown -> Primary Dam mid-air clash -> null-energy defeat -> ecosystem retreat)
    const prevVoraxisDiscovered = this.lastVoraxisResult.discovered;
    const prevVoraxisAwake = this.lastVoraxisResult.awakened;
    this.lastVoraxisResult = this.voraxis.update(
      {
        dt,
        elapsed,
        probePos: activeProbePos,
        probeSpeed: this.currentPlayerMoveSpeed,
        visionModeActive: this.aquaticVisionMode,
        chernobogAwakened: this.aetherChernobog.state.awakened,
        chernobogInRetreat: Boolean(this.aetherChernobog.state.voraxisSuppressedRetreat),
        chernobogAwakenedDurationSec: this.aetherChernobog.state.awakenedElapsedSec,
        chernobogPos: {
          x: this.aetherChernobog.state.x,
          y: this.aetherChernobog.state.y,
          z: this.aetherChernobog.state.z,
        },
      },
      this.camera.position
    );

    // Step persistent 210-species Living Ecosystem simulation coupled to live Voraxis & Chernobog state
    this.primordialEcosystem.step({
      dt,
      elapsed,
      probePos: activeProbePos,
      visionModeActive: this.aquaticVisionMode,
      voraxisPos: {
        x: this.voraxis.state.x,
        y: this.voraxis.state.y,
        z: this.voraxis.state.z,
      },
      voraxisAwakened: this.voraxis.state.awakened,
      voraxisEvolutionTier: this.voraxis.state.evolutionTier,
      voraxisBehaviorState: this.voraxis.state.behaviorState,
      voraxisActiveAbilityIds: this.lastVoraxisResult.activeAbilityIds ?? [],
      chernobogAwakened: this.aetherChernobog.state.awakened,
    });

    if (this.lastVoraxisResult.duelPhase === 'countdown') {
      const rem = this.lastVoraxisResult.duelCountdownRemainingSec;
      const warnBucket = rem <= 10.5 ? 10 : rem <= 60.5 ? 60 : -1;
      if (warnBucket !== -1 && warnBucket !== this.lastVoraxisWarnBucket) {
        this.lastVoraxisWarnBucket = warnBucket;
        this.sound.playSonarPing();
        this.showAlert(`SEISMIC INTERCEPT ALERT: VORAXIS ARRIVING ABOVE PRIMARY DAM IN ${warnBucket} SECONDS!`);
        this.pushRadio('OPS', 'APEX-TRACK', `Voraxis thermal signature surging north-to-south through the Rift — interception above Primary Dam in ${warnBucket}s.`);
      }
    }

    if (prevDuelPhase !== 'inbound' && this.lastVoraxisResult.duelPhase === 'inbound') {
      this.sound.playVoraxisSoundEvent('seismic_roar');
      this.showAlert('VORAXIS HAS ARRIVED! INBOUND TO INTERCEPT AETHER-CHERNOBOG ABOVE PRIMARY DAM!');
      this.pushRadio('OPS', 'APEX-INTERCEPT', 'Voraxis breached the northern ridges! Both winged titans are converging in mid-air above Primary Dam!');
    }
    if (prevDuelPhase !== 'clashing' && this.lastVoraxisResult.duelPhase === 'clashing') {
      this.showAlert('MID-AIR TITAN BATTLE ABOVE PRIMARY DAM! LIGHTNING, EXPLOSIONS & MASSIVE ENERGY WAVES!');
      this.pushRadio('OPS', 'APEX-COMBAT', 'Cataclysmic battle in progress directly over Primary Dam crest! Take cover from atmospheric shockwaves!');
    }
    if (this.lastVoraxisResult.duelBurstEvent) {
      const ev = this.lastVoraxisResult.duelBurstEvent;
      this.aerialDuelVfx.triggerBurst(ev, this.voraxis.state, this.aetherChernobog.state);
      this.lightningFlash = Math.max(
        this.lightningFlash,
        ev.kind === 'cataclysm_overpower' ? 1.85 : ev.kind === 'clash_lightning' ? 1.45 : 0.95
      );
      if (ev.kind === 'clash_lightning' || ev.kind === 'cataclysm_overpower') {
        this.sound.playThunderCrack();
      }
      if (ev.kind === 'explosion' || ev.kind === 'cataclysm_overpower') {
        this.sound.playExplosion();
      }
    }
    this.aerialDuelVfx.update(dt);

    if (this.lastVoraxisResult.drainChernobogNow) {
      this.aetherChernobog.forceDrainAndRetreat();
      this.showAlert('CHERNOBOG OVERPOWERED! ENERGY DRAINED TO NULL (0%) — FORCED BACK UNDERGROUND!');
      this.pushRadio(
        'OPS',
        'APEX-VICTORY',
        'Voraxis unleashed overpowering Cataclysm & Null-Core attacks! Chernobog energy dropped to 0% and plunged back underground.'
      );
    }

    // One-time safe restore of persisted titan positions/AI states after reload (never teleports active play)
    if (!this.titanSnapshotRestored) {
      this.titanSnapshotRestored = true;
      const pending = this.titanEncounterDirector.consumePendingRestoreSnapshots();
      if (pending.chernobog) {
        this.aetherChernobog.state.x = pending.chernobog.x;
        this.aetherChernobog.state.y = pending.chernobog.y;
        this.aetherChernobog.state.z = pending.chernobog.z;
        this.aetherChernobog.state.yaw = pending.chernobog.yaw;
        this.aetherChernobog.state.awakened =
          this.titanEncounterDirector.isChernobogPermanentlyDead() ||
          this.titanEncounterDirector.isChernobogDefeated()
            ? false
            : pending.chernobog.awakened;
        this.aetherChernobog.state.cherenkovOutputPct = pending.chernobog.cherenkovOutputPct;
      }
      if (pending.voraxis) {
        this.voraxis.state.x = pending.voraxis.x;
        this.voraxis.state.y = pending.voraxis.y;
        this.voraxis.state.z = pending.voraxis.z;
        this.voraxis.state.yaw = pending.voraxis.yaw;
        this.voraxis.state.awakened =
          this.titanEncounterDirector.isBothDead() ||
          this.titanEncounterDirector.isVoraxisDefeated()
            ? false
            : pending.voraxis.awakened;
        this.voraxis.state.health = pending.voraxis.health;
        this.voraxis.state.energy = pending.voraxis.energy;
      }
    }

    // Centralized Titan Encounter Director step (coordinates existing autonomous Chernobog & Voraxis AI)
    const encOut = this.titanEncounterDirector.step({
      dt,
      bloodMoon: this.lastBloodMoonOutput,
      chernobog: this.aetherChernobog.state,
      voraxis: this.voraxis.state,
      apocalypseIntensityLevel: this.lastEcosystemOutput?.telemetry.intensityLevel,
      ecosystemStability: this.lastEcosystemOutput?.telemetry.globalStability,
    });
    this.lastTitanEncounterOutput = encOut;

    if (encOut.reactions.cavernVibration > 0.2 && this.playerPos.y < 10 && this.playerPos.z < -300) {
      this.seismicShake = Math.max(this.seismicShake, encOut.reactions.cavernVibration * 0.24);
    }
    if (this.aetherChernobog.state.awakened && elapsed - this.lastChernobogAudioPulseSec >= 4.2) {
      this.lastChernobogAudioPulseSec = elapsed;
      const chDist = Math.hypot(
        this.camera.position.x - this.aetherChernobog.state.x,
        this.camera.position.y - this.aetherChernobog.state.y,
        this.camera.position.z - this.aetherChernobog.state.z
      );
      this.sound.playChernobogSoundEvent(
        this.aetherChernobog.state.beamFiring
          ? 'gamma_beam'
          : this.aetherChernobog.state.barrierActive
          ? 'barrier'
          : 'presence',
        chDist
      );
    }
    if (encOut.shouldPersistSnapshot) {
      this.titanEncounterDirector.saveToStorage(this.aetherChernobog.state, this.voraxis.state);
    }
    if (prevDuelPhase !== 'retreating' && this.lastVoraxisResult.duelPhase === 'retreating') {
      const label = this.lastTitanEncounterOutput?.telemetry.outcomeLabel ?? 'ENCOUNTER UPDATE';
      const reason =
        this.lastTitanEncounterOutput?.telemetry.conclusionReason ||
        'Voraxis is returning to its subterranean Primordial Expanse ecosystem.';
      this.showAlert(`${label} — ${reason.toUpperCase()}`);
      this.pushRadio('OPS', 'TITAN-END', `${label}: ${reason}`);
    }
    if (prevDuelPhase === 'retreating' && this.lastVoraxisResult.duelPhase === 'idle') {
      this.showAlert('VORAXIS HAS RETURNED TO ITS ECOSYSTEM — RESERVOIR CREATURES RECOVERING');
    }
    if (!prevVoraxisDiscovered && this.lastVoraxisResult.discovered) {
      this.sound.playVoraxisSoundEvent('predator_sonar');
      this.showAlert('COLOSSAL UNKNOWN TITAN VORAXIS DISCOVERED IN PRIMORDIAL EXPANSE!');
    }
    if (!prevVoraxisAwake && this.lastVoraxisResult.awakened && !this.lastVoraxisResult.drainChernobogNow && this.lastVoraxisResult.duelPhase !== 'inbound') {
      this.showAlert('VORAXIS — THE CATACLYSMIC APEX HAS AWAKENED!');
    }
    for (let s = 0; s < this.lastVoraxisResult.triggeredSounds.length; s++) {
      this.sound.playVoraxisSoundEvent(this.lastVoraxisResult.triggeredSounds[s]);
    }
    if (this.lastVoraxisResult.cameraShake > 0) {
      this.seismicShake = Math.max(this.seismicShake, this.lastVoraxisResult.cameraShake);
    }
    if (activeProbePos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ) {
      const pv = this.lastVoraxisResult.pushVector;
      if (this.isSubmarineVehicle(this.activeVehicle) && this.activeVehicle) {
        this.vehicleStates[this.activeVehicle].pos.x += pv.x * dt;
        this.vehicleStates[this.activeVehicle].pos.y += pv.y * dt;
        this.vehicleStates[this.activeVehicle].pos.z += pv.z * dt;
      } else if (!this.inVehicle) {
        this.playerPos.x += pv.x * dt;
        this.playerPos.z += pv.z * dt;
      }
      if (this.lastVoraxisResult.playerDamageDelta > 0 && this.previewStage === 'playing') {
        this.health = Math.max(10, this.health - this.lastVoraxisResult.playerDamageDelta * 0.45);
      }
    }

    if (this.lastTiamatResult.intakeStrikeDelta > 0 && this.previewStage === 'playing') {
      this.damIntegrity = Math.max(12, this.damIntegrity - this.lastTiamatResult.intakeStrikeDelta * 0.45);
      this.seismicShake = Math.max(this.seismicShake, 0.55);
      if (this.lastTiamatResult.activeAlert) this.showAlert(this.lastTiamatResult.activeAlert);
    }
    this.tiamatAudioCooldown = Math.max(0, this.tiamatAudioCooldown - dt);
    if (
      (this.lastTiamatResult.pulseActive || this.lastTiamatResult.exclusionBreached) &&
      this.tiamatAudioCooldown <= 0
    ) {
      this.tiamatAudioCooldown = this.lastTiamatResult.exclusionBreached ? 2.4 : 4.6;
      this.sound.playTiamatInfrasound(
        this.lastTiamatResult.seismicPulseHz,
        this.lastTiamatResult.exclusionBreached ? 0.9 : 0.48
      );
    }

    if (this.aquaticVisionMode) {
      this.computeVisionBlips(deepLakeSurfaceY, activeProbePos);
    } else if (this.visionBlipsScratch.length > 0) {
      this.visionBlipsScratch.length = 0;
    }
    if (elapsed - this.lastAquaticSaveElapsed > 8.0 && this.previewStage === 'playing') {
      this.lastAquaticSaveElapsed = elapsed;
      const saved = this.fortyCreatures.serialize();
      saveAquaticEcosystemState(saved);
      this.lastAquaticSaveIso = saved.savedAtIso;
    }

    // Live freshwater optics: tie shader turbidity & micro-algae tint directly to dual-reservoir ecology
    this.waterUniforms.uTurbidity.value = this.ecoMetrics.reefBioState.turbidityNormalized;
    const meanAlgae =
      (this.ecoMetrics.primaryReservoir.algaeConcMgL + this.ecoMetrics.secondaryReservoir.algaeConcMgL) * 0.5;
    this.waterUniforms.uAlgaeTint.value = THREE.MathUtils.clamp((meanAlgae - 0.8) / 5.5, 0, 1);
    if (
      this.previewStage === 'playing' &&
      this.ecoMetrics.reefBioState.statusLabel === 'CRITICAL OVERPRESSURE' &&
      activeUnderwaterLeaksCount >= 2 &&
      this.reefOverpressureCineCooldown <= 0
    ) {
      this.reefOverpressureCineCooldown = 75;
      this.cinematicDirector.trigger('reef_overpressure', 'pip');
    }

    // Update Structural Section X-Ray Colors
    if (fac.xraySkeletonGroup.visible) {
      for (const sec of this.structural.sections) {
        const mesh = fac.sectionHealthMeshes[sec.id];
        if (!mesh) continue;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        if (sec.structuralIntegrity > 75) mat.color.setHex(0x22c55e);
        else if (sec.structuralIntegrity > 45) mat.color.setHex(0xf59e0b);
        else mat.color.setHex(0xef4444);
      }
    }

    // Downstream Valley Outpost Lamps (Grid Blackout sync) + Bridge Flood Sensors + SCADA Terminal Beacons
    const villagePowered = !this.hydro.grid.blackoutActive;
    for (let i = 0; i < this.world.outpost.villageLampMats.length; i++) {
      this.world.outpost.villageLampMats[i].color.setHex(villagePowered ? 0xfef08a : 0x1e293b);
    }
    const bridgeFlooded = this.floodSurgeY >= this.world.outpost.bridgeDeckY - 0.35;
    for (let i = 0; i < this.world.outpost.bridgeWarningMats.length; i++) {
      this.world.outpost.bridgeWarningMats[i].color.setHex(
        bridgeFlooded ? (Math.sin(elapsed * 10) > 0 ? 0xef4444 : 0x7f1d1d) : 0x22c55e
      );
    }
    for (let i = 0; i < this.world.outpost.scadaBeaconMats.length; i++) {
      this.world.outpost.scadaBeaconMats[i].color.setHex(
        this.scadaHackActive
          ? Math.sin(elapsed * 14) > 0
            ? 0xef4444
            : 0xf97316
          : this.scadaGatesJammedRemaining > 0
          ? 0xf59e0b
          : 0x0ea5e9
      );
    }

    // GPU-driven rain streaks (wind-driven + crimson moonlight tint during Blood Moon storms)
    const bmNow = this.lastBloodMoonOutput;
    this.rainPoints.visible =
      (this.weatherState.effectiveRainEnabled || bmNow.rainIntensity > 0.18) &&
      this.cameraSubmergeBlend < 0.7;
    if (this.rainPoints.visible) {
      const windGain = Math.max(1.0, bmNow.windSpeedMs / 8.0);
      this.rainUniforms.uTime.value = elapsed;
      this.rainUniforms.uPlayerPos.value.copy(this.playerPos);
      this.rainUniforms.uWindVec.value.set(
        (3.5 + Math.sin(elapsed * 0.25) * 2.2) * windGain,
        (1.4 + Math.cos(elapsed * 0.19) * 1.1) * windGain
      );
      this.rainUniforms.uSunColor.value.copy(
        bmNow.lighting.crimsonFactor > 0.35 ? this.moonLight.color : this.sunLight.color
      );
      this.rainUniforms.uLightningFlash.value = this.lightningFlash;
      this.rainUniforms.uRainIntensity.value = Math.max(
        this.weatherState.rainIntensity,
        bmNow.rainIntensity
      );
    }

    // GPU-driven pooled atmospheric dust/spores/crimson ash/mist & underwater marine snow
    const envCamPos = this.camera.position;
    const showMarineSnow = this.cameraSubmergeBlend > 0.05 || (envCamPos.z <= -340 && envCamPos.y < 12.0);
    const showAtmoParticles =
      !showMarineSnow &&
      (!this.weatherState.effectiveRainEnabled || bmNow.ecosystem.particleIntensity > 0.38 || bmNow.lighting.groundMistDensity > 0.28);
    this.dustPoints.visible = showAtmoParticles;
    if (this.dustPoints.visible) {
      this.dustUniforms.uTime.value = elapsed;
      this.dustUniforms.uAnchorPos.value.copy(envCamPos);
      this.dustUniforms.uColor.value
        .copy(this.sunLight.color)
        .lerp(this.moonLight.color, THREE.MathUtils.clamp(bmNow.lighting.crimsonFactor * 1.15, 0, 1));
      const baseDust = this.graphics.realisticMode ? 0.36 : 0.22;
      const bmBoost = bmNow.ecosystem.particleIntensity * 0.42 + bmNow.lighting.groundMistDensity * 0.28;
      const ecoDustBoost = (this.lastEcosystemOutput?.modifiers.groundDustBoost ?? 0) * 0.32;
      this.dustUniforms.uIntensity.value = Math.min(0.92, baseDust + bmBoost + ecoDustBoost);
    }
    this.marineSnowPoints.visible = showMarineSnow;
    if (this.marineSnowPoints.visible) {
      this.marineSnowUniforms.uTime.value = elapsed;
      this.marineSnowUniforms.uAnchorPos.value.copy(envCamPos);
      this.marineSnowUniforms.uIntensity.value =
        this.aquaticVisionMode ? 0.72 : this.graphics.realisticMode ? 0.56 : 0.38;
    }

    // Update 3D Volumetric Sun Shafts & Dam Searchlight Cones
    const isDarkTod =
      this.weatherState.effectiveTimeOfDay === 'night' ||
      this.weatherState.effectiveTimeOfDay === 'dusk' ||
      this.weatherState.effectiveTimeOfDay === 'storm';
    for (let i = 0; i < this.volumetricShafts.length; i++) {
      const sh = this.volumetricShafts[i];
      sh.uniforms.uTime.value = elapsed;
      if (sh.kind === 'sun_water') {
        const sunVis = this.skyUniforms.uSunDir.value.y > 0.05 && this.weatherState.effectiveTimeOfDay !== 'night';
        sh.mesh.visible = sunVis && (this.graphics.realisticMode || this.cameraSubmergeBlend > 0.1);
        if (sh.mesh.visible) {
          sh.uniforms.uColor.value.copy(this.skyUniforms.uSunColor.value).lerp(this._underwaterFogColor, 0.35);
          sh.uniforms.uOpacity.value = sh.baseOp * (this.graphics.realisticMode ? 1.25 : 0.85) * (0.65 + this.cameraSubmergeBlend * 0.55);
        }
      } else {
        sh.mesh.visible = isDarkTod || this.graphics.realisticMode;
        if (sh.mesh.visible) {
          sh.mesh.rotation.y = sh.baseYaw + Math.sin(elapsed * 0.42 + sh.sweepPhase) * 0.45;
          sh.uniforms.uOpacity.value = sh.baseOp * (isDarkTod ? 1.15 : 0.42);
        }
      }
    }
  }

  private buildTelemetrySnapshot(): DamTelemetry {
    let activeLeaks = 0;
    for (let i = 0; i < this.fractures.length; i++) {
      if (this.fractures[i].active) activeLeaks++;
    }
    const status: DamTelemetry['status'] = this.breachActive
      ? 'BREACHED'
      : this.waterLevel >= this.criticalLevel - 22 || this.damIntegrity <= 20
      ? 'CRITICAL'
      : this.waterLevel >= this.criticalLevel - 65 ||
        this.turbines.some((t) => !t.active) ||
        activeLeaks >= 2
      ? 'UNSTABLE'
      : this.flowRate > 0.5
      ? 'RISING'
      : 'STABLE';

    const w = Math.round((this.container.clientWidth || window.innerWidth) * this.renderer.getPixelRatio());
    const h = Math.round((this.container.clientHeight || window.innerHeight) * this.renderer.getPixelRatio());

    const scannerPos = this.rovPiloting ? this.rovPos : this.playerPos;
    let nearestLeakDist: number | null = null;
    let underwaterLeaksCount = 0;
    const allUnderwaterLeaks = this.world.expansion.underwaterLeaks;
    for (let i = 0; i < allUnderwaterLeaks.length; i++) {
      const ul = allUnderwaterLeaks[i];
      if (!ul.active) continue;
      underwaterLeaksCount++;
      const d = scannerPos.distanceTo(ul.pos);
      if (nearestLeakDist === null || d < nearestLeakDist) nearestLeakDist = Math.round(d);
    }

    let builtBarriersCount = 0;
    const barriers = this.world.facilities.barrierSlots;
    for (let i = 0; i < barriers.length; i++) {
      if (barriers[i].built) builtBarriersCount++;
    }
    let activeFireCount = 0;
    const fires = this.world.expansion.fireClusters;
    for (let i = 0; i < fires.length; i++) {
      if (fires[i].active) activeFireCount++;
    }
    const activeEmerg =
      this.evacuationActive ||
      this.sirenActive ||
      this.disasterDirector.activeDisasters.length > 0;
    const waterSurfY = this.getLocalWaterSurfaceY(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    const underDepth = Math.max(0, waterSurfY - this.playerPos.y);
    const fleet: VehicleFleetItem[] = [
      {
        id: 'atv',
        name: 'Hydro Utility 4×4 ATV',
        status: this.activeVehicle === 'atv' ? 'OPERATING' : this.disasterDirector.landslideBlocked ? 'RESTRICTED' : 'PARKED',
        location: this.world.getLocationName(this.vehicleStates.atv.pos.x, this.vehicleStates.atv.pos.y, this.vehicleStates.atv.pos.z),
        speedKmh: this.vehicleStates.atv.speedKmh,
      },
      {
        id: 'truck',
        name: 'Heavy Maintenance Truck',
        status: this.activeVehicle === 'truck' ? 'OPERATING' : this.disasterDirector.landslideBlocked ? 'RESTRICTED' : 'PARKED',
        location: this.world.getLocationName(this.vehicleStates.truck.pos.x, this.vehicleStates.truck.pos.y, this.vehicleStates.truck.pos.z),
        speedKmh: this.vehicleStates.truck.speedKmh,
      },
      {
        id: 'excavator',
        name: 'Canyon Landslide Excavator',
        status: this.activeVehicle === 'excavator' ? 'OPERATING' : 'PARKED',
        location: 'Connecting Gorge Hwy',
        speedKmh: this.vehicleStates.excavator.speedKmh,
      },
      {
        id: 'forklift',
        name: 'Workshop Electric Forklift',
        status: this.activeVehicle === 'forklift' ? 'OPERATING' : 'PARKED',
        location: 'Maintenance Workshop',
        speedKmh: this.vehicleStates.forklift.speedKmh,
      },
      {
        id: 'helicopter',
        name: 'Secondary Dam AH-1Z Cobra Gunship',
        status: this.activeVehicle === 'helicopter' ? 'OPERATING' : 'PARKED',
        location: this.world.getLocationName(this.vehicleStates.helicopter.pos.x, this.vehicleStates.helicopter.pos.y, this.vehicleStates.helicopter.pos.z),
        speedKmh: this.vehicleStates.helicopter.speedKmh,
      },
      {
        id: 'cobra_primary',
        name: 'Primary Dam AH-1Z Cobra Gunship',
        status: this.activeVehicle === 'cobra_primary' ? 'OPERATING' : 'PARKED',
        location: this.world.getLocationName(this.vehicleStates.cobra_primary.pos.x, this.vehicleStates.cobra_primary.pos.y, this.vehicleStates.cobra_primary.pos.z),
        speedKmh: this.vehicleStates.cobra_primary.speedKmh,
      },
      {
        id: 'submarine_deep',
        name: 'Deep Lake Bathyscaphe (Zone 1)',
        status: this.activeVehicle === 'submarine_deep' ? 'OPERATING' : 'PARKED',
        location: 'Deep Lake Abyssal Chasm',
        speedKmh: this.vehicleStates.submarine_deep.speedKmh,
      },
      {
        id: 'submarine',
        name: 'Primary Research Submarine (Zone 2)',
        status: this.activeVehicle === 'submarine' ? 'OPERATING' : 'PARKED',
        location: 'Primary Reservoir',
        speedKmh: this.vehicleStates.submarine.speedKmh,
      },
      {
        id: 'submarine_secondary',
        name: 'Secondary Micro-Submarine (Zone 3)',
        status: this.activeVehicle === 'submarine_secondary' ? 'OPERATING' : 'PARKED',
        location: this.vehicleStates.submarine_secondary.pos.z >= OCEAN_Z_MIN ? 'Giant Ocean' : 'Secondary Reservoir',
        speedKmh: this.vehicleStates.submarine_secondary.speedKmh,
      },
      {
        id: 'boat',
        name: 'Secondary / Downstream Speed Boat',
        status: this.activeVehicle === 'boat' ? 'OPERATING' : 'PARKED',
        location: 'Secondary Reservoir & Downstream Basin',
        speedKmh: this.vehicleStates.boat.speedKmh,
      },
      {
        id: 'boat_primary',
        name: 'Primary Reservoir Speed Boat',
        status: this.activeVehicle === 'boat_primary' ? 'OPERATING' : 'PARKED',
        location: 'Primary Reservoir Jetty',
        speedKmh: this.vehicleStates.boat_primary.speedKmh,
      },
      {
        id: 'boat_deep_lake',
        name: 'Deep Lake Speed Boat',
        status: this.activeVehicle === 'boat_deep_lake' ? 'OPERATING' : 'PARKED',
        location: 'Deep Lake North Crest Jetty',
        speedKmh: this.vehicleStates.boat_deep_lake.speedKmh,
      },
      {
        id: 'boat_ocean',
        name: 'Marine Ocean Interceptor Boat',
        status: this.activeVehicle === 'boat_ocean' ? 'OPERATING' : 'PARKED',
        location: 'Marine Ocean Coastal Pier',
        speedKmh: this.vehicleStates.boat_ocean.speedKmh,
      },
    ];

    return {
      waterLevel: this.waterLevel,
      safetyLevel: this.safetyLevel,
      criticalLevel: this.criticalLevel,
      flowRate: this.flowRate,
      energyQuota: this.energyQuota,
      quotaTimeLeft: this.quotaTimeLeft,
      nukeUsed: this.nukeUsed,
      selfDestructUsed: this.selfDestructUsed,
      damIntegrity: this.damIntegrity,
      activeLeaks,
      breachActive: this.breachActive,
      breachCountdown: Math.max(0, this.breachCountdown),
      evacuationActive: this.evacuationActive,
      evacBoats: this.evacBoatStates.map((b) => ({
        id: b.id,
        timer: Math.max(0, b.timer),
        state: b.state,
        passengers: b.passengers,
      })),
      boardedBoatId: this.boardedBoatId,
      manualDestruction: this.manualDestruction.getTelemetry(
        this.evacBoatStates.some((b) => b.state === 'waiting'),
        this.evacBoatStates.some((b) => b.state === 'to_tunnel' || b.state === 'in_tunnel'),
        this.evacBoatStates.some((b) => b.state === 'at_tower')
      ),
      disasterStage: this.disasterStage,
      reconstructionProgress: this.reconstructionProgress,
      reconstructionPhase: this.reconstructionPhaseLabel,
      survivedDisaster: this.survivedDisaster,
      impactStatusText: this.impactStatusText,
      status,
      gameMode: this.gameMode,
      difficulty: this.hydro.difficulty,
      visualizationMode: this.visualizationMode,
      activeCctvId: this.activeCctvId,
      cctvCameras: this.world.facilities.cctvCameras,
      primaryDam: {
        ...this.hydro.primaryDam,
        gates: this.hydro.primaryDam.gates.map((g) => ({ ...g })),
        turbines: this.hydro.primaryDam.turbines.map((t) => ({ ...t })),
      },
      level330: {
        ...this.hydro.level330,
        valves: this.hydro.level330.valves.map((v) => ({ ...v })),
      },
      connectingRiverFlowM3s: Number(this.hydro.connectingRiverBuffer.toFixed(1)),
      downstreamRiverHeightM: Number(this.hydro.downstreamRiverHeightM.toFixed(2)),
      pumps: this.hydro.pumps.map((p) => ({ ...p })),
      treatment: { ...this.hydro.treatment },
      grid: {
        ...this.hydro.grid,
        transformers: this.hydro.grid.transformers.map((tx) => ({ ...tx })),
      },
      structuralSections: this.structural.sections.map((s) => ({ ...s })),
      emergencyResponse: {
        sirenActive: this.sirenActive || this.evacuationActive,
        lockdownGatesClosed: this.lockdownGatesClosed,
        shelterOccupancy: 0,
        shelterCapacity: 80,
        medicalTeamReady: true,
        fireSquadDispatched: activeFireCount > 0,
        rescueSquadDispatched: activeEmerg,
        lastAnnouncement: this.lastAnnouncement,
        radioFeed: this.radioFeed,
      },
      underwater: (() => {
        const probePos = this.rovPiloting
          ? this.rovPos
          : this.isSubmarineVehicle(this.activeVehicle)
          ? this.getActiveSubmarinePos()
          : this.playerPos;
        const inDeepZone = probePos.z <= -340;
        const lakeSurf = this.world.expansion.upperCatchmentWater.position.y;
        const deepProf = inDeepZone ? getDeepLakeDepthProfile(probePos.y, lakeSurf, probePos.z) : null;
        return {
          oxygenPct: Math.round(this.oxygenPct),
          waterPressureBar: Number((1.0 + (deepProf ? deepProf.depthM : underDepth) * 0.1).toFixed(2)),
          depthM: deepProf ? deepProf.depthM : Number(underDepth.toFixed(1)),
          depthFt: deepProf ? deepProf.depthFt : Math.round(underDepth * 3.28084),
          depthTierLabel: deepProf?.tierLabel,
        visibilityM: Math.round(
          this.lastPrimaryHazardResult.visibilityOverrideM !== null
            ? this.lastPrimaryHazardResult.visibilityOverrideM
            : this.playerPos.z >= OCEAN_Z_MIN
            ? Math.max(4, Math.round(this.oceanEco.getTelemetry(this.playerPos).lightPct * 0.32))
            : this.playerPos.z < -42
            ? this.ecoMetrics.primaryReservoir.clarityM
            : this.ecoMetrics.secondaryReservoir.clarityM
        ),
        samplesCollected: this.samplesCollected,
        lastSampleTurbidityNtu: this.lastSampleTurbidityNtu,
        aquaticWildlifeCount: this.ecoMetrics.simulatedPopulation,
        speciesCount: this.ecoMetrics.speciesCount,
        nearFieldFishCount: this.ecoMetrics.activeFishCount,
        submarinePiloting: this.isSubmarineVehicle(this.activeVehicle),
        reefLuminancePct: this.ecoMetrics.reefBioState.luminancePct,
        reefStatus: this.ecoMetrics.reefBioState.statusLabel,
        fishNearIntakes: this.ecoMetrics.fishNearIntakes,
        turbidityNtu: Number(this.hydro.treatment.turbidityNtu.toFixed(2)),
        primaryReservoir: this.ecoMetrics.primaryReservoir,
        secondaryReservoir: this.ecoMetrics.secondaryReservoir,
        foodWeb: this.ecoMetrics.foodWeb,
        };
      })(),
      vehicles: fleet,
      activeVehicle: this.activeVehicle,
      constructedBarriers: builtBarriersCount,
      eventHistory: this.structural.eventHistory,
      damageReplay: this.structural.damageReplay,
      activeDisasters: this.disasterDirector.activeDisasters.map((d) => ({
        id: d.id,
        type: d.type,
        title: d.title,
        stage: d.stage,
        severity: d.severity,
        timeRemaining: Math.ceil(d.timeRemaining),
        description: d.description,
        locationHint: d.locationHint,
        cascadedFrom: d.cascadedFrom,
        category: d.category,
        progressPct: d.progressPct,
        collapseRiskPct: d.collapseRiskPct,
        mechanism: d.mechanism,
        animation: d.animation,
        cause: d.cause,
        impact: d.impact,
        function: d.function,
        damage: d.damage,
        effects: d.effects,
        aftermath: d.aftermath,
        structuralDamage: d.structuralDamage,
      })),
      activeFires: activeFireCount,
      landslideBlocked: this.disasterDirector.landslideBlocked,
      rupturedPipeActive: this.disasterDirector.rupturedPipeActive,
      underwaterLeaksRemaining: underwaterLeaksCount,
      rov: {
        deployed: this.rovDeployed,
        piloting: this.rovPiloting,
        x: Math.round(this.rovPos.x),
        y: Math.round(this.rovPos.y),
        z: Math.round(this.rovPos.z),
        batteryPct: Math.round(this.rovBattery),
        lightsOn: this.rovLightsOn,
        sonarPulseTimer: this.rovSonarTimer,
        nearestLeakDist,
      },
      inVehicle: this.inVehicle,
      onLadder: this.onLadder,
      turbines: this.turbines.map((t) => ({ ...t })),
      turrets: this.turrets.map((t) => ({ ...t })),
      points: this.points,
      health: this.health,
      maxHealth: this.maxHealth,
      armor: Math.round(this.armor),
      maxArmor: this.maxArmor,
      ammo: this.ammo,
      reserveAmmo: this.reserveAmmo,
      hitFeedback: this.lastHitFeedback ? { ...this.lastHitFeedback } : null,
      damageFlashSeq: this.damageFlashSeq,
      damageFlashIntensity: Number(this.damageFlashIntensity.toFixed(2)),
      startupPhase: (() => {
        const sp = evaluateStartupTourCamera(this.introElapsed);
        return {
          stage: sp.stage,
          elapsedSec: Number(this.introElapsed.toFixed(2)),
          totalSec: STARTUP_TIMELINE.totalTourSec,
          progressPct: Math.round(sp.progress01 * 100),
          label: sp.label,
        };
      })(),
      role: this.role,
      selectedSpawnDam: this.selectedSpawnDam,
      equippedTool: this.equippedTool,
      inventory: [...this.inventory],
      unlockedRoles: [...this.unlockedRoles],
      ownedPasses: [...this.ownedPasses],
      activeAlert: this.activeAlert,
      roleMissionText: this.roleMissionText,
      interactPrompt: this.findNearestInteractive(),
      fps: this.fps,
      renderScale: this.renderScale,
      renderResolution: `${w}×${h}`,
      locationName: this.rovPiloting
        ? `Underwater ROV (${Math.round(this.rovPos.x)}, ${Math.round(this.rovPos.y)}, ${Math.round(this.rovPos.z)})`
        : this.world.getLocationName(this.playerPos.x, this.playerPos.y, this.playerPos.z),
      isPointerLocked: this.pointerLocked,
      cameraMode: this.cameraMode,
      shieldActive: this.equippedTool === 'shield',
      flashlightOn: this.flashlightOn,
      jetpackFuel: this.jetpackFuel,
      isSwimming: this.isSwimming,
      vehicleSim: this.inVehicle && this.activeVehicle ? this.vehicleSim.getSnapshot(this.activeVehicle) : null,
      smartOptimizer: this.smartOptimizer.getSnapshot(),
      downedInWater: this.downedInWaterTimer > 0,
      tabletValveCooldown: this.tabletValveCooldown,
      tabletTurbineCooldown: this.tabletTurbineCooldown,
      tabletTurretCooldown: this.tabletTurretCooldown,
      adminStrikeCooldown: this.adminStrikeCooldown,
      playerCoords: {
        x: Math.round(this.playerPos.x * 10) / 10,
        y: Math.round(this.playerPos.y * 10) / 10,
        z: Math.round(this.playerPos.z * 10) / 10,
        yaw: this.playerYaw,
      },
      bots: this.botManager.getRadarPings(),
      remotePlayers: Array.from(this.remoteRigs.values()).map((r) => ({
        id: r.packet.id,
        name: r.packet.name,
        role: r.packet.role,
        x: Math.round(r.curPos.x),
        y: Math.round(r.curPos.y),
        z: Math.round(r.curPos.z),
        health: Math.round(r.packet.health),
        isAlive: r.packet.isAlive,
      })),
      multiplayer: {
        connected: this.mpConnected,
        reconnecting: this.mpReconnecting,
        roomId: this.mpRoomId,
        serverName: this.mpServerInfo?.name || (this.mpConnected ? this.mpRoomId : 'Offline Solo'),
        playerId: this.mpPlayerId,
        playerName: this.mpClient.getPlayerName(),
        peerCount: this.mpPeerCount,
        maxPlayers: MAX_SERVER_PLAYERS,
        pingMs: this.mpPingMs,
        isHost: Boolean(this.mpServerInfo && this.mpServerInfo.hostPlayerId === this.mpPlayerId),
        matchStatus: this.mpServerInfo ? this.mpServerInfo.status : 'offline',
        countdownRemainingSec: this.mpServerInfo?.countdownRemainingSec ?? null,
        roster: this.mpServerInfo?.playersPreview || [],
      },
      scadaHack: {
        active: this.scadaHackActive,
        progressPct: this.scadaHackActive
          ? Math.round(((15 - this.scadaHackRemaining) / 15) * 100)
          : 0,
        timeRemaining: Math.max(0, Math.ceil(this.scadaHackRemaining)),
        location: this.scadaHackLocation,
        cooldown: Math.max(0, Math.ceil(this.scadaHackCooldown)),
        gatesJammedUntil: Math.max(0, Math.ceil(this.scadaGatesJammedRemaining)),
      },
      helicopterOps: (() => {
        const activeHeli = this.isHelicopterVehicle(this.activeVehicle) ? this.activeVehicle : null;
        const ammoKey: 'helicopter' | 'cobra_primary' = activeHeli ?? 'helicopter';
        return {
          active: activeHeli !== null,
          vehicleId: activeHeli,
          damLabel: activeHeli === 'cobra_primary' ? 'PRIMARY DAM COBRA' : activeHeli === 'helicopter' ? 'SECONDARY DAM COBRA' : 'STANDBY',
          altitudeM: activeHeli ? Math.round(this.vehicleStates[activeHeli].pos.y) : 0,
          weaponMode: this.cobraWeaponMode,
          gunAmmo: this.cobraGunAmmo[ammoKey],
          gunMaxAmmo: 400,
          rpgAmmo: this.cobraRpgAmmo[ammoKey],
          rpgMaxAmmo: 14,
          gunCooldown: Number(this.cobraGunCooldown.toFixed(2)),
          rpgCooldown: Number(this.cobraRpgCooldown.toFixed(2)),
          canopyOpen: this.cobraCanopyOpen[ammoKey],
          winchActive: this.heliWinchActive,
          fireDropCooldown: Math.max(0, Math.ceil(this.heliFireDropCooldown)),
          rescuedCount: this.heliRescuedCount,
        };
      })(),
      downstreamVillage: (() => {
        let inundated = 0;
        const anchors = this.world.outpost.buildingAnchors;
        for (let i = 0; i < anchors.length; i++) {
          if (this.floodSurgeY >= anchors[i].floorY + 0.1) inundated++;
        }
        return {
          bridgeFlooded: this.floodSurgeY >= this.world.outpost.bridgeDeckY - 0.35,
          powerOnline: !this.hydro.grid.blackoutActive,
          buildingsInundated: inundated,
        };
      })(),
      hazardMapZones: {
        collapseCenter: { x: -12, z: -38, radius: 70 },
        waveZ:
          this.disasterStage === 'breaking' && this.world.tidalWaveMesh.visible
            ? Math.round(this.world.tidalWaveMesh.position.z)
            : null,
        active: this.disasterStage === 'breaking' || this.evacuationActive,
      },
      careerStats: {
        ...this.careerProfile.stats,
        escapesCompleted: Math.max(
          this.careerProfile.stats.escapesCompleted || 0,
          this.cinematicDirector.escapesCompleted
        ),
      },
      activeC4Count: (() => {
        let count = 0;
        const charges = this.botManager.getC4Charges();
        for (let i = 0; i < charges.length; i++) {
          if (charges[i].active) count++;
        }
        return count;
      })(),
      onZipline: this.onZipline,
      grappleActive: this.grappleActive,
      cinematic: this.cinematicDirector.getTelemetry().cinematic,
      cinematicPreference: this.cinematicDirector.preference,
      activeEscape: this.cinematicDirector.getTelemetry().activeEscape,
      lastUniqueDeath: this.lastUniqueDeath,
      bloodMoon: this.lastBloodMoonOutput.telemetry,
      bloodMoonEcosystem: this.lastEcosystemOutput?.telemetry,
      titanEncounter: this.lastTitanEncounterOutput?.telemetry,
      weather: {
        ...this.weatherState.telemetry,
        windSpeedMs: Number(Math.max(this.weatherState.telemetry.windSpeedMs, this.lastBloodMoonOutput.windSpeedMs).toFixed(1)),
      },
      morningGlory: { ...this.hydro.morningGlory },
      spillwayInspectionMode: this.spillwayInspectionMode,
      compositeDam: {
        ...this.hydro.compositeDam,
        spillwayGates: this.hydro.compositeDam.spillwayGates.map((g) => ({ ...g })),
        auxiliarySpillway: { ...this.hydro.compositeDam.auxiliarySpillway },
        conduit: { ...this.hydro.compositeDam.conduit },
        riprapZones: this.hydro.compositeDam.riprapZones.map((z) => ({ ...z })),
      },
      primaryGiants: this.primaryEco.getTelemetry(),
      primaryHazards: {
        totalCatalogCount: PRIMARY_RESERVOIR_HAZARDS.length,
        wildlifeCount: PRIMARY_WILDLIFE_HAZARD_COUNT,
        environmentalCount: PRIMARY_ENV_HAZARD_COUNT,
        activeAlerts: this.lastPrimaryHazardResult.activeAlerts,
        mostUrgentWarning: this.lastPrimaryHazardResult.mostUrgentWarning,
      },
      oceanEcosystem: this.oceanEco.getTelemetry(
        this.isSubmarineVehicle(this.activeVehicle) ? this.getActiveSubmarinePos() : this.playerPos
      ),
      adaptivePerf: {
        enabled: this.graphics.adaptiveResolution,
        targetFps:
          !this.graphics.fpsTarget || this.graphics.fpsTarget === 'unlimited'
            ? 240
            : this.graphics.fpsTarget,
        fpsTarget: this.graphics.fpsTarget ?? 240,
        onePctLowFps: this.onePctLowFps,
        mobileShaderActive:
          this.graphics.preset === 'mobile_60fps' ||
          (this.isMobileDevice && this.graphics.preset !== 'pc_ultra_rt'),
        currentScale: Number(this.renderScale.toFixed(2)),
        frameTimeMs: Number(this.frameTimeEma.toFixed(1)),
      },
      largeDamWater: {
        ...this.hydro.largeDamWater,
        verticalLiftGates: this.hydro.largeDamWater.verticalLiftGates.map((g) => ({ ...g })),
        sluiceOutlets: this.hydro.largeDamWater.sluiceOutlets.map((s) => ({ ...s })),
        outletWorks: { ...this.hydro.largeDamWater.outletWorks },
        stillingBasin: { ...this.hydro.largeDamWater.stillingBasin },
      },
      fortyCreatures: {
        ...this.fortyCreatures.getTelemetry(
          this.world.expansion.upperCatchmentWater.position.y,
          this.world.upperWaterMesh.position.y,
          this.world.secondaryWaterMesh.position.y,
          this.rovPiloting
            ? this.rovPos
            : this.isSubmarineVehicle(this.activeVehicle)
            ? this.getActiveSubmarinePos()
            : this.playerPos
        ),
        lastSavedIso: this.lastAquaticSaveIso,
      },
      tiamatPrime: this.tiamatPrime.getTelemetry(
        this.rovPiloting
          ? this.rovPos
          : this.isSubmarineVehicle(this.activeVehicle)
          ? this.getActiveSubmarinePos()
          : this.playerPos
      ),
      aetherChernobog: this.aetherChernobog.getTelemetry(
        this.rovPiloting
          ? this.rovPos
          : this.isSubmarineVehicle(this.activeVehicle)
          ? this.getActiveSubmarinePos()
          : this.playerPos,
        this.world.expansion.upperCatchmentWater.position.y
      ),
      voraxis: this.voraxis.getTelemetry(
        this.rovPiloting
          ? this.rovPos
          : this.isSubmarineVehicle(this.activeVehicle)
          ? this.getActiveSubmarinePos()
          : this.playerPos
      ),
      voraxisTracker: this.computeVoraxisTrackerTelemetry(
        this.rovPiloting
          ? this.rovPos
          : this.isSubmarineVehicle(this.activeVehicle)
          ? this.getActiveSubmarinePos()
          : this.playerPos
      ),
      ecosystem: this.primordialEcosystem.getSnapshot(),
      visionMode: (() => {
        const probePosV = this.rovPiloting
          ? this.rovPos
          : this.isSubmarineVehicle(this.activeVehicle)
          ? this.getActiveSubmarinePos()
          : this.playerPos;
        const senseUnknownInDeepLake =
          this.aquaticVisionMode && probePosV.z <= -340 && probePosV.y <= 105;
        const chernTracked = this.aetherChernobog.state.discovered || senseUnknownInDeepLake ? 1 : 0;
        const voraxisTracked =
          this.voraxis.state.discovered || (this.aquaticVisionMode && probePosV.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ)
            ? 1
            : 0;
        let alertCount = 0;
        for (let i = 0; i < this.visionBlipsScratch.length; i++) {
          if (this.visionBlipsScratch[i].severity !== 'info') alertCount++;
        }
        return {
          enabled: this.aquaticVisionMode,
          trackedCount: this.fortyCreatures.getAllCreatures().length + 1 + chernTracked + voraxisTracked,
          alertCount,
          nearestTargetLabel:
            this.visionBlipsScratch.length > 0
              ? `${this.visionBlipsScratch[0].name} · ${this.visionBlipsScratch[0].distanceM}m`
              : null,
          blips: this.visionBlipsScratch.map((b) => ({ ...b })),
        };
      })(),
      movement: ((): MovementTelemetry => {
        const activeVehCat: MovementTelemetry['activeVehicleCategory'] = this.rovPiloting
          ? 'rov'
          : !(this.inVehicle && this.activeVehicle)
          ? 'none'
          : this.isHelicopterVehicle(this.activeVehicle)
          ? 'helicopter'
          : this.isSubmarineVehicle(this.activeVehicle)
          ? 'submarine'
          : this.isBoatVehicle(this.activeVehicle)
          ? 'boat'
          : 'ground';
        const tState =
          activeVehCat === 'helicopter'
            ? this.heliTurboState
            : activeVehCat === 'submarine'
            ? this.subTurboState
            : activeVehCat === 'boat'
            ? this.boatTurboState
            : this.swimTurboState;
        const spdMs = Number(this.currentDisplaySpeedMs.toFixed(1));
        const spdKmh = Math.round(spdMs * 3.6);
        const maxKmh = Math.max(1, this.currentMaxSpeedKmh);
        return {
          mode: this.currentLocomotionMode,
          speedMs: spdMs,
          speedKmh: spdKmh,
          maxSpeedKmh: maxKmh,
          speedRatio: Number(Math.min(1, spdKmh / maxKmh).toFixed(2)),
          staminaPct: Math.round(this.staminaState.value),
          isSprinting: this.isSprintingNow,
          isCrouching: this.isCrouchingNow,
          isDiving: this.isDiving,
          isSwimBoosting: this.isSwimBoostingNow,
          turboActive: tState.active,
          turboEnergyPct: Math.round(tState.energyPct),
          turboTimeRemainingSec: Number(tState.timeRemainingSec.toFixed(1)),
          turboCooldownRemainingSec: Number(tState.cooldownRemainingSec.toFixed(1)),
          turboReady: !tState.active && tState.cooldownRemainingSec <= 0.05,
          turboKeyLabel: activeVehCat === 'helicopter' || activeVehCat === 'submarine' ? 'SHIFT / X' : 'SHIFT',
          canMove: this.previewStage === 'playing' && this.downedInWaterTimer <= 0 && !this.onZipline && !this.grappleActive,
          activeVehicleCategory: activeVehCat,
        };
      })(),
      creatureStatusEffect: this.creatureStatusEffect ? { ...this.creatureStatusEffect } : null,
      weaponAnim: (() => {
        const wp = getWeaponCombatProfile(this.equippedTool);
        const rProg =
          this.reloadTimer > 0 && this.reloadDuration > 0
            ? Math.min(1, 1 - this.reloadTimer / this.reloadDuration)
            : 0;
        const iProg =
          this.weaponInspectTimer > 0 && this.weaponInspectDuration > 0
            ? Math.min(1, 1 - this.weaponInspectTimer / this.weaponInspectDuration)
            : 0;
        const dProg =
          this.weaponSwitchTimer > 0 && this.weaponSwitchDuration > 0
            ? Math.min(1, 1 - this.weaponSwitchTimer / this.weaponSwitchDuration)
            : 1;
        return {
          reloading: this.reloadTimer > 0,
          reloadProgressPct: Math.round(rProg * 100),
          reloadPhase: this.reloadTimer > 0 ? getReloadPhase(rProg) : 'ready',
          isEmptyReload: this.reloadTimer > 0 && this.reloadIsEmpty,
          inspecting: this.weaponInspectTimer > 0,
          inspectProgressPct: Math.round(iProg * 100),
          switching: this.weaponSwitchTimer > 0,
          drawProgressPct: Math.round(dProg * 100),
          spinRatio: Number(this.minigunSpinRatio.toFixed(2)),
          caliberLabel: wp.caliberLabel,
          ammoCategory: wp.ammoCategory,
          ammoLabel: AMMO_CATEGORIES[wp.ammoCategory].shortLabel,
          chamberReady: this.reloadTimer <= 0 && this.ammo > 0,
          cameraPerspective: this.cameraMode,
          feedbackIntensity: this.feedbackIntensity,
        };
      })(),
      facilitiesOverview: (() => {
        if (this.facilitiesCacheDirty || this.cachedFacilitiesOverview.length === 0) {
          this.cachedFacilitiesOverview = this.world.facilitiesBundle.records.map((rec) => {
            const lz = rec.lightZoneId ? this.facilityLightById.get(rec.lightZoneId) : undefined;
            const gd = rec.garageDoorId ? this.facilityGarageById.get(rec.garageDoorId) : undefined;
            const sd = rec.doorId ? this.specialDoorById.get(rec.doorId) : undefined;
            return {
              id: rec.id,
              categoryId: rec.categoryId,
              dam: rec.dam,
              name: rec.name,
              sector: rec.sector,
              lightsOn: lz ? lz.lightsOn : true,
              lightZoneId: rec.lightZoneId ?? null,
              doorOpen: gd ? gd.isOpen : sd ? sd.isOpen : null,
              doorId: rec.doorId ?? null,
              garageDoorId: rec.garageDoorId ?? null,
              relocatableId: rec.relocatableId ?? null,
              teleportPos: { ...rec.teleportPos },
            };
          });
          this.facilitiesCacheDirty = false;
        }
        return this.cachedFacilitiesOverview;
      })(),
      relocatableBuildings: (() => {
        if (this.relocatablesCacheDirty || this.cachedRelocatableBuildings.length === 0) {
          this.cachedRelocatableBuildings = this.world.facilitiesBundle.relocatables.map((rb) => ({
            id: rb.id,
            name: rb.name,
            dam: rb.dam,
            categoryId: rb.categoryId,
            x: Math.round(rb.currentTransform.x * 10) / 10,
            z: Math.round(rb.currentTransform.z * 10) / 10,
            rotDeg: Math.round(rb.currentTransform.rotDeg),
            scale: Number(rb.currentTransform.scale.toFixed(2)),
            footprintW: rb.footprintW,
            footprintD: rb.footprintD,
            baseY: rb.baseY,
          }));
          this.relocatablesCacheDirty = false;
        }
        return this.cachedRelocatableBuildings;
      })(),
      relocateFeedback: this.relocateFeedback,
      perfStats: (() => {
        const vis = this.visibilityScratch;
        this.activeZoneNamesScratch.length = 0;
        this.culledZoneNamesScratch.length = 0;
        const zonePairs: ReadonlyArray<[string, boolean]> = [
          ['Hadal Cavern', vis.hadalCavernVisible],
          ['Primordial Expanse', vis.primordialExpanseVisible],
          ['Deep Lake', vis.deepLakeSurfaceVisible],
          ['Ocean Biome', vis.oceanEcosystemVisible],
          ['Benthic Fauna', vis.benthicEcosystemVisible],
          ['Vortarix Island', vis.vortarixIslandVisible],
          ['Facility Lights', vis.secondaryFacilityLightsVisible],
          ['Aether-Chernobog', vis.chernobogRigVisible],
          ['Voraxis Apex', vis.voraxisRigVisible],
        ];
        for (let i = 0; i < zonePairs.length; i++) {
          if (zonePairs[i][1]) this.activeZoneNamesScratch.push(zonePairs[i][0]);
          else this.culledZoneNamesScratch.push(zonePairs[i][0]);
        }
        const memInfo = (performance as unknown as { memory?: { usedJSHeapSize?: number } }).memory;
        const opt = this.world.optimizationReport;
        return {
          fps: this.fps,
          onePctLowFps: this.onePctLowFps,
          frameTimeMs: Number(this.frameTimeEma.toFixed(1)),
          cpuFrameMs: Number(this.lastCpuFrameMs.toFixed(2)),
          gpuGuardActive: this.gpuGuardActive,
          qualityTier: this.qualityTier,
          drawCalls: this.lastMainDrawCalls || this.renderer.info.render.calls,
          triangles: this.lastMainTriangles || this.renderer.info.render.triangles,
          geometries: this.renderer.info.memory.geometries,
          textures: this.renderer.info.memory.textures,
          activeZones: this.activeZoneNamesScratch.slice(),
          culledZones: this.culledZoneNamesScratch.slice(),
          drawCallsSaved: opt.drawCallsSaved,
          culledShadowCasters: opt.culledShadowCasters,
          planarReflectionMs: this.lastPlanarReflMs,
          memoryMb: memInfo?.usedJSHeapSize ? Math.round(memInfo.usedJSHeapSize / (1024 * 1024)) : null,
          coordinator: this.performanceCoordinator.getSnapshot(),
        };
      })(),
    };
  }

  private computeVisionBlips(deepLakeWaterY: number, probePos: THREE.Vector3): void {
    this.visionBlipsScratch.length = 0;
    this.camera.updateMatrixWorld();
    this.camera.getWorldDirection(_camFwdScratch);

    const pushBlip = (
      id: string,
      name: string,
      zoneLabel: string,
      worldPos: THREE.Vector3 | { x: number; y: number; z: number },
      depthM: number,
      behaviorState: string,
      alertLabel: string | null,
      severity: 'info' | 'warn' | 'critical',
      isSovereign: boolean,
      killingStyle?: string,
      techniqueName?: string,
      combatState?: string
    ) => {
      const distLore = Math.round(
        Math.hypot(worldPos.x - probePos.x, worldPos.y - probePos.y, worldPos.z - probePos.z) *
          TIAMAT_WORLD_TO_LORE_SCALE
      );
      _projVec.set(worldPos.x, worldPos.y, worldPos.z);
      _v6.copy(_projVec).sub(this.camera.position);
      const inFront = _v6.dot(_camFwdScratch) > 0;
      _projVec.project(this.camera);
      let sx = _projVec.x * 0.5 + 0.5;
      let sy = -_projVec.y * 0.5 + 0.5;
      if (!inFront) {
        sx = 1 - sx;
        sy = sy < 0.5 ? 0.94 : 0.06;
      }
      const onScreen = inFront && sx >= 0.04 && sx <= 0.96 && sy >= 0.06 && sy <= 0.92;
      sx = THREE.MathUtils.clamp(sx, 0.035, 0.965);
      sy = THREE.MathUtils.clamp(sy, 0.075, 0.925);
      this.visionBlipsScratch.push({
        id,
        name,
        zoneLabel,
        behaviorState,
        killingStyle,
        techniqueName,
        combatState,
        distanceM: distLore,
        depthM,
        alertLabel,
        severity,
        screenX: Number(sx.toFixed(3)),
        screenY: Number(sy.toFixed(3)),
        inFront,
        onScreen,
        isSovereign,
      });
    };

    const tTel = this.tiamatPrime.getTelemetry(probePos);
    const tiamatZoneLabel =
      tTel.currentZone === 'primary_reservoir'
        ? 'Primary Reservoir'
        : tTel.currentZone === 'secondary_reservoir'
        ? 'Secondary Reservoir'
        : 'Deep Tectonic Gorge';
    const tiamatAlert = tTel.behaviorState.startsWith('CONDUIT')
      ? `29M CONDUIT SUCTION (${tTel.behaviorState === 'CONDUIT_SUCTION_TRANSIT' ? 'OPEN→EXIT' : 'EXIT→OPEN'})`
      : tTel.exclusionBreached
      ? `EXCLUSION <150M (${tTel.seismicPulseHz.toFixed(1)}Hz)`
      : tTel.turbineIrritationPct >= 52
      ? `TURBINE IRRITATED ${tTel.turbineIrritationPct}%`
      : tTel.behaviorState === 'TERRITORIAL_PULSE'
      ? `${tTel.seismicPulseHz.toFixed(1)}Hz PULSE`
      : null;
    pushBlip(
      'specimen-00',
      'TIAMAT-PRIME [SPECIMEN-00]',
      tiamatZoneLabel,
      this.tiamatPrime.rig.root.position,
      tTel.simulatedDepthM,
      tTel.behaviorState.replace(/_/g, ' '),
      tiamatAlert,
      tTel.exclusionBreached || tTel.turbineIrritationPct >= 52
        ? 'critical'
        : tTel.behaviorState === 'ABYSSAL_DORMANCY'
        ? 'warn'
        : 'critical',
      true,
      APEX_TITAN_COMBAT_PROFILES.tiamat_prime.killingStyle,
      APEX_TITAN_COMBAT_PROFILES.tiamat_prime.techniqueName,
      tTel.exclusionBreached ? 'strike' : 'patrol'
    );

    const cTel = this.aetherChernobog.getTelemetry(
      probePos,
      this.world.expansion.upperCatchmentWater.position.y
    );
    const senseUnknownInDeep =
      this.aquaticVisionMode && probePos.z <= -340 && probePos.y <= 105;
    if (cTel.discovered) {
      pushBlip(
        'aether-chernobog',
        'AETHER-CHERNOBOG [150,000-FT SOVEREIGN]',
        cTel.currentZone === 'primary_reservoir'
          ? 'Primary Reservoir'
          : cTel.currentZone === 'secondary_reservoir'
          ? 'Secondary Reservoir'
          : '150,000-ft Hadal Cavern',
        this.aetherChernobog.rig.root.position,
        cTel.depthM,
        cTel.behaviorState.replace(/_/g, ' '),
        cTel.beamFiring
          ? 'GAMMA-PLASMA BEAM FIRING'
          : cTel.barrierActive
          ? 'HEXAGONAL BARRIER ACTIVE'
          : 'HADAL DORMANCY',
        cTel.awakened ? 'critical' : 'warn',
        true,
        APEX_TITAN_COMBAT_PROFILES.aether_chernobog.killingStyle,
        APEX_TITAN_COMBAT_PROFILES.aether_chernobog.techniqueName,
        cTel.beamFiring ? 'strike' : cTel.awakened ? 'stalk' : 'patrol'
      );
    } else if (senseUnknownInDeep) {
      pushBlip(
        'unknown-abyssal-signature',
        'UNKNOWN ABYSSAL BIO-SIGNATURE',
        '150,000-ft Subterranean Trench',
        this.aetherChernobog.rig.root.position,
        cTel.depthM,
        'DEEP BIO-RESONANCE',
        'ANOMALOUS MASS DETECTED — DESCEND TO INVESTIGATE',
        'warn',
        true
      );
    }

    const vTel = this.voraxis.getTelemetry(probePos);
    if (
      this.voraxisTrackerEnabled ||
      vTel.discovered ||
      (this.aquaticVisionMode && probePos.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ)
    ) {
      pushBlip(
        'voraxis-apex',
        'VORAXIS [THE CATACLYSMIC APEX]',
        'The Primordial Expanse (N Rift)',
        this.voraxis.rig.root.position,
        vTel.depthM,
        vTel.behaviorState.replace(/_/g, ' '),
        vTel.activeAbilityIds.length > 0
          ? vTel.activeAbilityIds[0].replace(/_/g, ' ')
          : `${vTel.realm.toUpperCase()} REALM · ${vTel.energyPct}% EN`,
        vTel.awakened ? 'critical' : 'warn',
        true,
        APEX_TITAN_COMBAT_PROFILES.voraxis.killingStyle,
        APEX_TITAN_COMBAT_PROFILES.voraxis.techniqueName,
        vTel.awakened ? 'strike' : 'patrol'
      );
    }

    const all = this.fortyCreatures.getAllCreatures();
    for (let i = 0; i < all.length; i++) {
      const c = all[i];
      const zone = c.currentZone;
      const zoneLabel =
        zone === 'deep_lake'
          ? 'Deep Lake'
          : zone === 'primary_reservoir'
          ? 'Primary Reservoir'
          : 'Secondary Reservoir';
      const waterY =
        zone === 'deep_lake'
          ? deepLakeWaterY
          : zone === 'primary_reservoir'
          ? this.world.upperWaterMesh.position.y
          : this.world.secondaryWaterMesh.position.y;
      const depthM = Math.max(4, Math.round((waterY - c.pos.y) * 4.5));
      const isCombating = c.combatState === 'telegraph' || c.combatState === 'strike';
      const sev: 'info' | 'warn' | 'critical' =
        isCombating || c.alertLevel >= 0.7 ? 'critical' : c.alertLevel >= 0.4 ? 'warn' : 'info';
      const techniqueName = c.combatProfile?.techniqueName ?? 'Apex Strike';
      const killingStyle = c.combatProfile?.killingStyle;
      const alertText =
        c.combatState === 'strike'
          ? `STRIKE: ${techniqueName}`
          : c.combatState === 'telegraph'
          ? `TELEGRAPH: ${techniqueName}`
          : c.alertLevel >= 0.72
          ? `ALERT ${Math.round(c.alertLevel * 100)}%`
          : c.conduitTransit
          ? 'CONDUIT TRANSIT'
          : null;
      pushBlip(
        `creature-${c.spec.id}`,
        `${c.spec.displayName} (${c.spec.lengthMeters}m)`,
        zoneLabel,
        c.pos,
        depthM,
        c.behaviorState.replace(/_/g, ' '),
        alertText,
        sev,
        false,
        killingStyle,
        killingStyle ? techniqueName : undefined,
        c.combatState ?? 'patrol'
      );
    }

    const sevRank: Record<'critical' | 'warn' | 'info', number> = { critical: 0, warn: 1, info: 2 };
    this.visionBlipsScratch.sort((a, b) => {
      if (Boolean(a.isSovereign) !== Boolean(b.isSovereign)) return a.isSovereign ? -1 : 1;
      if (a.severity !== b.severity) {
        return sevRank[a.severity] - sevRank[b.severity];
      }
      return a.distanceM - b.distanceM;
    });
    if (this.visionBlipsScratch.length > 16) {
      this.visionBlipsScratch.length = 16;
    }
  }

  private computeVoraxisTrackerTelemetry(probePos: THREE.Vector3): VoraxisTrackerTelemetry {
    const vState = this.voraxis.state;
    const dx = vState.x - probePos.x;
    const dy = vState.y - probePos.y;
    const dz = vState.z - probePos.z;
    const distWorld = Math.hypot(dx, dy, dz);
    const bearingDeg = Math.round((((Math.atan2(dx, -dz) * 180) / Math.PI) + 360) % 360);
    const cardinals = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const compassCardinal = cardinals[Math.round(bearingDeg / 22.5) % 16];

    this.camera.getWorldDirection(_camFwdScratch);
    const camFacingDeg = (((Math.atan2(_camFwdScratch.x, -_camFwdScratch.z) * 180) / Math.PI) + 360) % 360;
    const relativeBearingDeg = Math.round(((bearingDeg - camFacingDeg + 540) % 360) - 180);

    const vx = Math.round(vState.x);
    const vy = Math.round(vState.y);
    const vz = Math.round(vState.z);
    const zoneLabel =
      vz <= -1080
        ? Math.hypot(vState.x + 12, vState.z + 2060) < 185
          ? 'Primordial Expanse · Voraxis Sanctuary'
          : this.world.getLocationName(vState.x, vState.y, vState.z)
        : this.world.getLocationName(vState.x, vState.y, vState.z);

    let routeSummary =
      'In Primordial Expanse — follow bearing to Voraxis Sanctuary (X:-12, Y:-156, Z:-2060)';
    if (probePos.z > -426) {
      routeSummary =
        'Head N past Primary Dam → follow the glowing buoy channel across Deep Lake straight into the lit Northern Cave Tunnel (Z=-858..-1100)';
    } else if (probePos.z > -860) {
      routeSummary =
        'Follow the glowing channel buoys N straight into the towering Voraxis Cave Tunnel Entrance (Z=-858)';
    } else if (probePos.z > -1100) {
      routeSummary =
        'Continue N through the glowing underground cave tunnel (Z=-858..-1100) into The Primordial Expanse';
    }

    return {
      enabled: this.voraxisTrackerEnabled,
      distanceM: Math.round(distWorld * 2.4),
      depthM: Math.max(0, Math.round((PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - vState.y) * 3.1)),
      bearingDeg,
      relativeBearingDeg,
      compassCardinal,
      coords: [vx, vy, vz],
      nestCoords: [VORAXIS_NEST_POS.x, VORAXIS_NEST_POS.y, VORAXIS_NEST_POS.z],
      zoneLabel,
      routeSummary,
      discovered: vState.discovered,
      awakened: vState.awakened,
      behaviorState: vState.behaviorState,
    };
  }

  private emitTelemetry(): void {
    const snap = this.buildTelemetrySnapshot();
    this.latestTelemetry = snap;
    this.onTelemetry(snap);
  }

  public triggerVoraxisAbility(abilityId: VoraxisAbilityId): boolean {
    const ok = this.voraxis.triggerAbility(abilityId);
    if (ok) {
      if (abilityId === 'SEISMIC_ROAR') this.sound.playVoraxisSoundEvent('seismic_roar');
      else if (abilityId === 'PREDATOR_SONAR') this.sound.playVoraxisSoundEvent('predator_sonar');
      else if (abilityId === 'CATACLYSM_PULSE') this.sound.playVoraxisSoundEvent('cataclysm_pulse');
      else if (abilityId === 'STORM_WINGS' || abilityId === 'THERMAL_FLIGHT') this.sound.playVoraxisSoundEvent('storm_wings');
      else if (abilityId === 'NULL_CORE_SHIELD') this.sound.playVoraxisSoundEvent('null_shield');
      else if (abilityId === 'HYDROKINETIC_SURGE' || abilityId === 'ABYSSAL_PRESSURE_CONTROL') this.sound.playVoraxisSoundEvent('hydro_surge');
      else this.sound.playVoraxisSoundEvent('titan_strike');
      this.seismicShake = Math.max(this.seismicShake, abilityId === 'CATACLYSM_PULSE' ? 0.9 : 0.42);
      this.showAlert(`VORAXIS ACTIVATED: ${abilityId.replace(/_/g, ' ')}`);
      this.emitTelemetry();
    }
    return ok;
  }

  public dispose(): void {
    this.bloodMoonDirector.saveToStorage();
    this.ecosystemDirector.saveToStorage();
    this.titanEncounterDirector.saveToStorage(this.aetherChernobog.state, this.voraxis.state);
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.mpClient?.dispose();
    this.grappleLine?.geometry.dispose();
    (this.grappleLine?.material as THREE.Material)?.dispose();
    this.grappleHookMesh?.geometry.dispose();
    (this.grappleHookMesh?.material as THREE.Material)?.dispose();
    this.heliWinchLine?.geometry.dispose();
    (this.heliWinchLine?.material as THREE.Material)?.dispose();
    this.rainPoints.geometry.dispose();
    (this.rainPoints.material as THREE.Material).dispose();
    this.dustPoints?.geometry.dispose();
    (this.dustPoints?.material as THREE.Material)?.dispose();
    this.marineSnowPoints?.geometry.dispose();
    (this.marineSnowPoints?.material as THREE.Material)?.dispose();
    const disposedVolGeos = new Set<THREE.BufferGeometry>();
    for (let i = 0; i < this.volumetricShafts.length; i++) {
      const sh = this.volumetricShafts[i];
      if (!disposedVolGeos.has(sh.mesh.geometry)) {
        sh.mesh.geometry.dispose();
        disposedVolGeos.add(sh.mesh.geometry);
      }
      (sh.mesh.material as THREE.Material).dispose();
    }
    this.volumetricShafts = [];
    this.disposeCharacterRig(this.playerRig);
    if (this.fpWeaponGroup) {
      this.fpWeaponGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt?.dispose());
          else m.material?.dispose();
        }
      });
    }

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.sound.dispose();
    this.underwaterEco.dispose();
    this.primaryEco.dispose();
    this.primaryHazardDirector.dispose();
    this.secondaryEco.dispose();
    this.oceanEco.dispose();
    this.benthicEco.dispose();
    this.fortyCreatures.dispose();
    this.tiamatPrime.dispose();
    this.aetherChernobog.dispose();
    this.voraxis.dispose();
    this.aerialDuelVfx.dispose();
    this.world.deepLake.dispose();
    this.world.vortarixIsland.dispose();
    this.world.hadalCavern.dispose();
    this.world.primordialExpanse.dispose();
    this.world.optimizationReport.dispose();
    this.texLib.dispose();
    this.monitors.dispose();
    this.boltCoreGeo.dispose();
    this.boltTrailGeo.dispose();
    this.rocketBodyGeo.dispose();
    this.rocketFinGeo.dispose();
    this.playerBoltMat.dispose();
    this.playerTrailMat.dispose();
    this.securityBoltMat.dispose();
    this.securityTrailMat.dispose();
    this.rocketMat.dispose();
    this.rocketFinMat.dispose();
    if (this.splashInst) {
      this.splashInst.geometry.dispose();
      (this.splashInst.material as THREE.Material).dispose();
    }
    if (this.casingInst) {
      this.casingInst.geometry.dispose();
      (this.casingInst.material as THREE.Material).dispose();
    }
    if (this.sparkInst) {
      this.sparkInst.geometry.dispose();
      (this.sparkInst.material as THREE.Material).dispose();
    }
    this.shatterChunks.forEach((ch) => {
      ch.mesh.geometry.dispose();
      (ch.mesh.material as THREE.Material).dispose();
    });
    this.envScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    this.pmremGenerator.dispose();
    if (this.envRT) this.envRT.dispose();
    if (this.cubeRT) this.cubeRT.dispose();
    if (this.planarReflRT) this.planarReflRT.dispose();
    if (this.flashlight.shadow.map) this.flashlight.shadow.map.dispose();
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
