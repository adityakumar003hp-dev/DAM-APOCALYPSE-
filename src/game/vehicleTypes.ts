import type { VehicleType } from './types';

export type VehicleCategory = 'ground' | 'aircraft' | 'submarine' | 'boat';

export type VehicleOperatingLevel = 'basic' | 'advanced' | 'master';

export type VehicleSurfaceTerrain =
  | 'asphalt'
  | 'concrete'
  | 'mud'
  | 'sand'
  | 'rock'
  | 'water'
  | 'air';

export type AtvTerrainMode = 'road' | 'mud' | 'sand' | 'rock';
export type AtvSuspensionMode = 'soft' | 'sport' | 'offroad';
export type TruckTransmissionMode = 'auto' | 'manual';
export type TruckDriveMode = '2wd' | '4wd';
export type BoatPowerMode = 'eco' | 'cruise' | 'sport';
export type OceanHandlingMode = 'normal' | 'sport';
export type CreatureRecoveryClass = 'SMALL' | 'MEDIUM' | 'LARGE' | 'SPECIAL';
export type CobraEquipmentPreset = 'balanced' | 'recon' | 'rescue_heavy' | 'heavy_display';
export type CobraDashboardPanel =
  | 'flight'
  | 'equipment'
  | 'ammo'
  | 'targeting'
  | 'scanner'
  | 'rescue'
  | 'condition';
export type VehicleCameraView = 'third_person' | 'cockpit' | 'chase_close' | 'cinematic';

export interface VehicleControlBindings {
  accelerate: string;
  reverse: string;
  left: string;
  right: string;
  turbo: string;
  handbrake: string;
  ascend: string;
  descend: string;
  camera: string;
  lights: string;
  actionA: string;
  actionB: string;
  actionC: string;
  actionD: string;
  actionE: string;
  actionF: string;
  actionG: string;
  actionH: string;
  exit: string;
}

export interface VehicleInputSettings {
  deadzone: number; // 0..0.35
  steeringSensitivity: number; // 0.4..2.0
  lookSensitivity: number; // 0.4..2.0
  analogEnabled: boolean;
  bindings: VehicleControlBindings;
}

export interface MobileVehicleLayoutSettings {
  handLayout: 'right' | 'left';
  buttonScale: number; // 0.75..1.35
  joystickSensitivity: number; // 0.5..2.0
  buttonMode: 'hold' | 'toggle';
  offsetY: number; // -20..40 px
  presetName: 'standard' | 'compact' | 'pro';
}

export interface VehicleSpec {
  id: VehicleType;
  displayName: string;
  shortName: string;
  category: VehicleCategory;
  passengerSeats: number;
  usesBattery: boolean; // false = fuel, true = battery
  maxSpeedMs: number;
  cruiseSpeedMs: number;
  reverseSpeedMs: number;
  accel: number;
  decel: number;
  turnSpeed: number;
  maxRpm: number;
  idleRpm: number;
  dryMassKg: number;
  maxPayloadKg: number;
  maxDepthOrAltM: number;
  controlsHint: string;
  supportsCockpit: boolean;
}

export interface UniversalVehicleState {
  id: VehicleType;
  engineRunning: boolean;
  fuelPct: number; // 0..100
  batteryPct: number; // 0..100
  engineTempC: number; // 20..125
  conditionPct: number; // 0..100
  rpm: number;
  speedMs: number;
  speedKmh: number;
  throttle: number; // -1..1
  steering: number; // -1..1
  terrain: VehicleSurfaceTerrain;
  lightsOn: boolean;
  suspensionCompression: number; // 0..1
  passengers: number;
  cameraView: VehicleCameraView;
  entryAnimTimer: number; // 0..1
  exitAnimTimer: number; // 0..1
  recoveryCooldownSec: number;
  warnings: string[];
  odometerM: number;
  lastUpdatedAt: number;
}

export interface AtvSubsystemState {
  terrainMode: AtvTerrainMode;
  suspensionMode: AtvSuspensionMode;
  wheelSpinRad: number;
  steerAngleRad: number;
  suspensionTravel: number; // -0.25..0.25
  wheelieActive: boolean;
  wheelieAngleRad: number;
  driftActive: boolean;
  driftSlipAngle: number;
  tractionPct: number; // 0..100
  airborne: boolean;
  verticalVelMs: number;
  heightOffsetM: number;
  slopeDeg: number;
}

export interface TruckSubsystemState {
  transmission: TruckTransmissionMode;
  gear: number; // -1 = R, 0 = N, 1..6
  driveMode: TruckDriveMode;
  diffLock: boolean;
  parkingBrake: boolean;
  cruiseControl: boolean;
  cruiseTargetMs: number;
  cargoWeightKg: number; // 0..14000
  cargoUnits: number; // 0..8
  trailerAttached: boolean;
  suspensionSagM: number;
  wheelSpinRad: number;
  engineStalled: boolean;
}

export interface ForkliftSubsystemState {
  forkHeightM: number; // 0.15..3.6
  forkTiltDeg: number; // -8..12
  tineSpacingM: number; // 0.45..1.25
  hydraulicPressureBar: number; // 0..220
  precisionMode: boolean;
  carryingCargo: boolean;
  loadWeightKg: number; // 0..2500
  cargoLabel: string;
  stabilityMarginPct: number; // 0..100
  tipWarning: boolean;
}

export interface ExcavatorSubsystemState {
  boomAngleDeg: number; // -15..68
  armAngleDeg: number; // 15..125
  bucketAngleDeg: number; // -60..90
  cabinYawDeg: number; // -180..180
  hydraulicPowerBoost: boolean;
  hydraulicPressureBar: number;
  diggingDepthM: number;
  bucketLoadPct: number; // 0..100
  bucketSoilKg: number;
  precisionDig: boolean;
  trackSpinRad: number;
  totalDebrisClearedM3: number;
}

export interface HelicopterSubsystemState {
  collective: number; // 0..1
  cyclicPitch: number; // -1..1
  cyclicRoll: number; // -1..1
  yawInput: number; // -1..1
  rotorRpmPct: number; // 0..105
  hoverStabilization: boolean;
  altitudeHold: boolean;
  targetAltitudeM: number;
  landingAssist: boolean;
  landingGearDown: boolean;
  windSpeedMs: number;
  windDirDeg: number;
  verticalSpeedMs: number;
  winchDeployed: boolean;
  winchLengthM: number;
}

export interface CobraEquipmentMount {
  id: 'pylon_l1' | 'pylon_l2' | 'pylon_r1' | 'pylon_r2' | 'chin_bay';
  label: string;
  moduleName: string;
  weightKg: number;
  status: 'READY' | 'ACTIVE' | 'EMPTY' | 'RELOADING';
  kind: 'pod_visual' | 'sensor_pod' | 'rescue_net' | 'cargo_sling' | 'strobe_beacon';
}

export interface CobraVisualTargetDisplay {
  active: boolean;
  mode: 'SIM_RETICLE' | 'SCAN_TRACK' | 'OFF';
  targetId: string | null;
  targetName: string | null;
  targetRangeM: number;
  lockStatus: 'NO_TARGET' | 'ACQUIRING' | 'VISUAL_TRACK' | 'LOCK_LOST';
  lockProgressPct: number;
  visualOnlyNotice: 'VISUAL SIMULATION DISPLAY ONLY';
}

export interface CobraCreatureScanEntry {
  id: string;
  name: string;
  ecosystem: string;
  recoveryClass: CreatureRecoveryClass;
  estimatedMassKg: number;
  distanceM: number;
  position: { x: number; y: number; z: number };
  status: 'NEARBY' | 'SCANNED' | 'SECURED' | 'RELEASED' | 'PROTECTED_SPECIAL';
}

export interface CobraRescueState {
  equipmentMode: 'soft_net' | 'rescue_sling' | 'titan_beacon';
  cableDeployed: boolean;
  cableLengthM: number; // 0..38
  scannedCreature: CobraCreatureScanEntry | null;
  carriedCreature: CobraCreatureScanEntry | null;
  loadWeightKg: number;
  maxLiftCapacityKg: number;
  stabilityCheckOk: boolean;
  titanPrimeProtocolActive: boolean;
  titanPrimeProtocolText: string | null;
  totalRescues: number;
  releasesLog: string[];
}

export interface CobraAmmoInventoryItem {
  id: 'chin_sim' | 'pod_sim_l' | 'pod_sim_r' | 'flare_sim';
  label: string;
  count: number;
  maxCount: number;
  reloading: boolean;
  reloadProgressPct: number;
  status: 'AVAILABLE' | 'LOW' | 'EMPTY' | 'RELOADING';
}

export interface CobraSubsystemState {
  flight: HelicopterSubsystemState;
  equipmentPreset: CobraEquipmentPreset;
  mounts: CobraEquipmentMount[];
  payloadWeightKg: number;
  centerOfBalanceOffset: number; // -1..1
  ammoInventory: CobraAmmoInventoryItem[];
  targeting: CobraVisualTargetDisplay;
  rescue: CobraRescueState;
  activePanel: CobraDashboardPanel;
  canopyOpen: boolean;
  cinematicSeqActive: boolean;
  cinematicSeqTimer: number;
  nearbyCreatures: CobraCreatureScanEntry[];
}

export interface CyberSubSubsystemState {
  buoyancy: number; // -1..1
  depthM: number;
  depthLock: boolean;
  targetDepthM: number;
  pressureAtm: number;
  sonarActive: boolean;
  sonarPingTimer: number;
  nearestObstacleM: number;
  lightsOn: boolean;
  silentCruise: boolean;
  emergencySurfacing: boolean;
}

export interface BathyscapheSubsystemState {
  depthM: number;
  descentRateMs: number;
  depthStabilized: boolean;
  targetDepthM: number;
  pressureAtm: number;
  hullStressPct: number;
  lightsIntensityPct: number; // 0..100
  scientificScanCount: number;
  lastScanNote: string | null;
  depthHistoryM: number[]; // fixed ring buffer max 16
  emergencyAscent: boolean;
  stabilityPct: number;
}

export interface MicroSubSubsystemState {
  depthM: number;
  fineDepthTrim: number; // -1..1
  reverseThrustActive: boolean;
  silentCruise: boolean;
  burstBoostActive: boolean;
  burstChargePct: number; // 0..100
  compactSonarActive: boolean;
  nearestObstacleM: number;
  dockingAssist: boolean;
  dockingDistanceM: number;
  lightsOn: boolean;
}

export interface WaterSampleRecord {
  id: number;
  depthM: number;
  tempC: number;
  ph: number;
  turbidityNtu: number;
  dissolvedOxygenMgL: number;
  locationLabel: string;
}

export interface SecondaryBoatSubsystemState {
  throttlePct: number; // -100..100
  steeringSensitivity: number; // 0.5..1.8
  anchorDeployed: boolean;
  cruiseControl: boolean;
  cruiseSpeedMs: number;
  dockingAssist: boolean;
  waterDepthM: number;
  wakeIntensity: number; // 0..1
}

export interface PrimaryBoatSubsystemState {
  navAssist: boolean;
  anchorDeployed: boolean;
  dockingAssist: boolean;
  searchlightOn: boolean;
  precisionMode: boolean;
  cargoUnits: number;
  cargoCapacity: number;
  waterDepthM: number;
  samplingActive: boolean;
  samplingProgressPct: number;
  samples: WaterSampleRecord[];
}

export interface DeepLakeBoatSubsystemState {
  powerMode: BoatPowerMode;
  cruiseControl: boolean;
  cruiseSpeedMs: number;
  navLightsOn: boolean;
  waterDepthM: number;
  waveHeightM: number;
  waterState: 'CALM' | 'CHOPPY' | 'ROUGH';
  emergencyReturnActive: boolean;
  weatherPenaltyPct: number;
}

export interface OceanInterceptorSubsystemState {
  handlingMode: OceanHandlingMode;
  steeringAdjust: number; // 0.6..1.6
  waterTrimDeg: number; // -6..10
  turboActive: boolean;
  reverseThrust: boolean;
  waveHeightM: number;
  stabilityPct: number;
  speedSensitiveSteerFactor: number;
  highSpeedCamActive: boolean;
}

export interface VehicleTelemetrySnapshot {
  activeVehicleId: VehicleType;
  spec: VehicleSpec;
  operatingLevel: VehicleOperatingLevel;
  universal: UniversalVehicleState;
  atv?: AtvSubsystemState;
  truck?: TruckSubsystemState;
  forklift?: ForkliftSubsystemState;
  excavator?: ExcavatorSubsystemState;
  helicopter?: HelicopterSubsystemState;
  cobra?: CobraSubsystemState;
  cyberSub?: CyberSubSubsystemState;
  bathyscaphe?: BathyscapheSubsystemState;
  microSub?: MicroSubSubsystemState;
  secondaryBoat?: SecondaryBoatSubsystemState;
  primaryBoat?: PrimaryBoatSubsystemState;
  deepLakeBoat?: DeepLakeBoatSubsystemState;
  oceanInterceptor?: OceanInterceptorSubsystemState;
  controls: {
    inputSettings: VehicleInputSettings;
    mobileLayout: MobileVehicleLayoutSettings;
  };
}

export interface VehicleStepContext {
  dt: number;
  throttleInput: number; // -1..1 (W=+1, S=-1)
  steerInput: number; // -1..1 (A=-1, D=+1)
  verticalInput: number; // -1..1 (ascend=+1, descend=-1)
  handbrake: boolean;
  turbo: boolean;
  slopeDeg: number;
  terrain: VehicleSurfaceTerrain;
  waterDepthM: number;
  altitudeM: number;
  windSpeedMs: number;
  waveHeightM: number;
  roughWeather: boolean;
  operatingLevel: VehicleOperatingLevel;
  extraKeys: {
    r: boolean;
    f: boolean;
    t: boolean;
    g: boolean;
    y: boolean;
    h: boolean;
    q: boolean;
    e: boolean;
    z: boolean;
    x: boolean;
  };
}
