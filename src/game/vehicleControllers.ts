import type { VehicleType } from './types';
import type {
  AtvSubsystemState,
  BathyscapheSubsystemState,
  CobraAmmoInventoryItem,
  CobraCreatureScanEntry,
  CobraEquipmentMount,
  CobraEquipmentPreset,
  CobraSubsystemState,
  CyberSubSubsystemState,
  DeepLakeBoatSubsystemState,
  ExcavatorSubsystemState,
  ForkliftSubsystemState,
  HelicopterSubsystemState,
  MicroSubSubsystemState,
  MobileVehicleLayoutSettings,
  OceanInterceptorSubsystemState,
  PrimaryBoatSubsystemState,
  SecondaryBoatSubsystemState,
  TruckSubsystemState,
  UniversalVehicleState,
  VehicleControlBindings,
  VehicleInputSettings,
  VehicleSpec,
  VehicleStepContext,
} from './vehicleTypes';

export const ALL_VEHICLE_IDS: readonly VehicleType[] = [
  'atv',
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

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  atv: {
    id: 'atv',
    displayName: 'Hydro Utility 4×4 ATV',
    shortName: 'ATV 4×4',
    category: 'ground',
    passengerSeats: 1,
    usesBattery: false,
    maxSpeedMs: 34,
    cruiseSpeedMs: 24,
    reverseSpeedMs: 11,
    accel: 9.2,
    decel: 9.5,
    turnSpeed: 3.25,
    maxRpm: 8800,
    idleRpm: 1100,
    dryMassKg: 340,
    maxPayloadKg: 220,
    maxDepthOrAltM: 0,
    controlsHint: 'WASD Drive · Shift Turbo · Space Handbrake · V Wheelie · G Drift · B Suspension · C Cam',
    supportsCockpit: true,
  },
  truck: {
    id: 'truck',
    displayName: 'Mag-Hauler Heavy Truck',
    shortName: 'TRUCK',
    category: 'ground',
    passengerSeats: 3,
    usesBattery: false,
    maxSpeedMs: 29,
    cruiseSpeedMs: 20,
    reverseSpeedMs: 9,
    accel: 6.2,
    decel: 6.8,
    turnSpeed: 2.3,
    maxRpm: 4200,
    idleRpm: 680,
    dryMassKg: 8400,
    maxPayloadKg: 14000,
    maxDepthOrAltM: 0,
    controlsHint: 'WASD Drive · Shift Boost · Space P-Brake · E/Q Gear · G 4WD · H Diff · I Engine · C Cruise',
    supportsCockpit: true,
  },
  forklift: {
    id: 'forklift',
    displayName: 'Anti-Grav Cargo Forklift',
    shortName: 'FORKLIFT',
    category: 'ground',
    passengerSeats: 0,
    usesBattery: true,
    maxSpeedMs: 20,
    cruiseSpeedMs: 13.5,
    reverseSpeedMs: 10,
    accel: 7.4,
    decel: 8.6,
    turnSpeed: 2.9,
    maxRpm: 3600,
    idleRpm: 320,
    dryMassKg: 3200,
    maxPayloadKg: 2500,
    maxDepthOrAltM: 0,
    controlsHint: 'WASD Move · R/F Fork Height · T/Y Tilt · Z/X Spacing · G Precision · E Pickup/Drop',
    supportsCockpit: true,
  },
  excavator: {
    id: 'excavator',
    displayName: 'Plasma Gorge Excavator',
    shortName: 'EXCAVATOR',
    category: 'ground',
    passengerSeats: 0,
    usesBattery: false,
    maxSpeedMs: 17,
    cruiseSpeedMs: 11.5,
    reverseSpeedMs: 9,
    accel: 5.2,
    decel: 6.5,
    turnSpeed: 2.0,
    maxRpm: 2800,
    idleRpm: 620,
    dryMassKg: 19500,
    maxPayloadKg: 6000,
    maxDepthOrAltM: 0,
    controlsHint: 'WASD Tracks · R/F Boom · T/G Arm · Y/H Bucket · Q/E Cabin · Shift Hydraulic Boost',
    supportsCockpit: true,
  },
  helicopter: {
    id: 'helicopter',
    displayName: 'Utility / Rescue Helicopter',
    shortName: 'HELI',
    category: 'aircraft',
    passengerSeats: 4,
    usesBattery: false,
    maxSpeedMs: 62,
    cruiseSpeedMs: 46,
    reverseSpeedMs: 18,
    accel: 6.6,
    decel: 5.6,
    turnSpeed: 2.75,
    maxRpm: 420,
    idleRpm: 180,
    dryMassKg: 4800,
    maxPayloadKg: 2400,
    maxDepthOrAltM: 220,
    controlsHint: 'WASD Cyclic · R/F Collective · Q/E Yaw · H Hover · G Alt-Hold · L Land Assist · V Gear · C Cam',
    supportsCockpit: true,
  },
  cobra_primary: {
    id: 'cobra_primary',
    displayName: 'AH-1Z Cobra Rescue & Recon',
    shortName: 'COBRA',
    category: 'aircraft',
    passengerSeats: 1,
    usesBattery: false,
    maxSpeedMs: 68,
    cruiseSpeedMs: 50,
    reverseSpeedMs: 20,
    accel: 7.4,
    decel: 6.0,
    turnSpeed: 3.1,
    maxRpm: 460,
    idleRpm: 195,
    dryMassKg: 5580,
    maxPayloadKg: 2650,
    maxDepthOrAltM: 260,
    controlsHint: 'WASD Cyclic · R/F Alt · Shift Turbo · Q Swap · O Canopy · 7-Panel Cockpit HUD',
    supportsCockpit: true,
  },
  submarine: {
    id: 'submarine',
    displayName: 'Primary Cyber-Submarine',
    shortName: 'CYBER-SUB',
    category: 'submarine',
    passengerSeats: 2,
    usesBattery: true,
    maxSpeedMs: 38,
    cruiseSpeedMs: 28,
    reverseSpeedMs: 18,
    accel: 6.2,
    decel: 5.2,
    turnSpeed: 2.45,
    maxRpm: 1850,
    idleRpm: 240,
    dryMassKg: 12400,
    maxPayloadKg: 1800,
    maxDepthOrAltM: 220,
    controlsHint: 'WASD Dir · Shift Turbo · Space Ascend · C Descend · H Depth Lock · N Sonar · L Lights · V Cam',
    supportsCockpit: true,
  },
  submarine_deep: {
    id: 'submarine_deep',
    displayName: 'Deep Lake Bathyscaphe',
    shortName: 'BATHY',
    category: 'submarine',
    passengerSeats: 1,
    usesBattery: true,
    maxSpeedMs: 28,
    cruiseSpeedMs: 19,
    reverseSpeedMs: 12,
    accel: 4.8,
    decel: 4.5,
    turnSpeed: 2.0,
    maxRpm: 1400,
    idleRpm: 180,
    dryMassKg: 16800,
    maxPayloadKg: 950,
    maxDepthOrAltM: 650,
    controlsHint: 'WASD Dir · Space/C Depth · H Stabilize · N Bio-Scan · L Lights · V Sci Cam',
    supportsCockpit: true,
  },
  submarine_secondary: {
    id: 'submarine_secondary',
    displayName: 'Littoral Micro-Sub',
    shortName: 'MICRO-SUB',
    category: 'submarine',
    passengerSeats: 0,
    usesBattery: true,
    maxSpeedMs: 34,
    cruiseSpeedMs: 24,
    reverseSpeedMs: 19,
    accel: 8.6,
    decel: 7.4,
    turnSpeed: 3.4,
    maxRpm: 2600,
    idleRpm: 300,
    dryMassKg: 2900,
    maxPayloadKg: 420,
    maxDepthOrAltM: 140,
    controlsHint: 'WASD Precision · Shift Burst · Space/C Trim · H Silent · N Sonar · G Dock Assist',
    supportsCockpit: true,
  },
  boat: {
    id: 'boat',
    displayName: 'Secondary Rescue Boat',
    shortName: 'SEC BOAT',
    category: 'boat',
    passengerSeats: 4,
    usesBattery: false,
    maxSpeedMs: 34,
    cruiseSpeedMs: 23,
    reverseSpeedMs: 12,
    accel: 4.2,
    decel: 2.8,
    turnSpeed: 2.25,
    maxRpm: 5400,
    idleRpm: 720,
    dryMassKg: 2200,
    maxPayloadKg: 900,
    maxDepthOrAltM: 0,
    controlsHint: 'W/S Throttle/Rev · A/D Steer · Shift Boost · Space Anchor · C Cruise · G Dock',
    supportsCockpit: true,
  },
  boat_primary: {
    id: 'boat_primary',
    displayName: 'Primary Reservoir Research Boat',
    shortName: 'PRIM BOAT',
    category: 'boat',
    passengerSeats: 3,
    usesBattery: false,
    maxSpeedMs: 31,
    cruiseSpeedMs: 21,
    reverseSpeedMs: 11,
    accel: 3.9,
    decel: 3.1,
    turnSpeed: 2.15,
    maxRpm: 4800,
    idleRpm: 680,
    dryMassKg: 3100,
    maxPayloadKg: 1400,
    maxDepthOrAltM: 0,
    controlsHint: 'W/S Throttle · A/D Steer · G Water Sample · L Searchlight · Space Anchor',
    supportsCockpit: true,
  },
  boat_deep_lake: {
    id: 'boat_deep_lake',
    displayName: 'Deep Lake Patrol Boat',
    shortName: 'LAKE BOAT',
    category: 'boat',
    passengerSeats: 3,
    usesBattery: false,
    maxSpeedMs: 36,
    cruiseSpeedMs: 25,
    reverseSpeedMs: 12.5,
    accel: 4.5,
    decel: 3.0,
    turnSpeed: 2.35,
    maxRpm: 6200,
    idleRpm: 760,
    dryMassKg: 2700,
    maxPayloadKg: 1050,
    maxDepthOrAltM: 0,
    controlsHint: 'W/S Throttle · A/D Steer · G Power Mode · C Cruise · L Nav Lights · H Return',
    supportsCockpit: true,
  },
  boat_ocean: {
    id: 'boat_ocean',
    displayName: 'Ocean Interceptor',
    shortName: 'INTERCEPTOR',
    category: 'boat',
    passengerSeats: 2,
    usesBattery: false,
    maxSpeedMs: 48,
    cruiseSpeedMs: 33,
    reverseSpeedMs: 14,
    accel: 5.8,
    decel: 3.4,
    turnSpeed: 2.6,
    maxRpm: 7600,
    idleRpm: 880,
    dryMassKg: 3400,
    maxPayloadKg: 750,
    maxDepthOrAltM: 0,
    controlsHint: 'W/S Throttle · A/D Steer · Shift Turbo · G Sport Mode · R/F Water Trim',
    supportsCockpit: true,
  },
};

export const DEFAULT_VEHICLE_BINDINGS: VehicleControlBindings = {
  accelerate: 'KeyW',
  reverse: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  turbo: 'ShiftLeft',
  handbrake: 'Space',
  ascend: 'Space',
  descend: 'KeyC',
  camera: 'KeyV',
  lights: 'KeyL',
  actionA: 'KeyG',
  actionB: 'KeyH',
  actionC: 'KeyR',
  actionD: 'KeyF',
  actionE: 'KeyT',
  actionF: 'KeyY',
  actionG: 'KeyQ',
  actionH: 'KeyI',
  exit: 'KeyE',
};

export const DEFAULT_VEHICLE_INPUT_SETTINGS: VehicleInputSettings = {
  deadzone: 0.14,
  steeringSensitivity: 1.0,
  lookSensitivity: 1.0,
  analogEnabled: true,
  bindings: { ...DEFAULT_VEHICLE_BINDINGS },
};

export const DEFAULT_MOBILE_LAYOUT: MobileVehicleLayoutSettings = {
  handLayout: 'right',
  buttonScale: 1.0,
  joystickSensitivity: 1.0,
  buttonMode: 'hold',
  offsetY: 0,
  presetName: 'standard',
};

export function applyAnalogDeadzone(value: number, deadzone: number, sensitivity = 1.0): number {
  const dz = clamp(deadzone, 0, 0.4);
  const abs = Math.abs(value);
  if (abs <= dz) return 0;
  const normalized = (abs - dz) / (1 - dz);
  return clamp(Math.sign(value) * normalized * sensitivity, -1, 1);
}

export function resetVehicleInputSettings(): VehicleInputSettings {
  return {
    ...DEFAULT_VEHICLE_INPUT_SETTINGS,
    bindings: { ...DEFAULT_VEHICLE_BINDINGS },
  };
}

export function applyMobileLayoutPreset(
  preset: 'standard' | 'compact' | 'pro',
  handLayout: 'left' | 'right'
): MobileVehicleLayoutSettings {
  if (preset === 'compact') {
    return { handLayout, buttonScale: 0.85, joystickSensitivity: 1.05, buttonMode: 'hold', offsetY: 6, presetName: 'compact' };
  }
  if (preset === 'pro') {
    return { handLayout, buttonScale: 1.15, joystickSensitivity: 1.35, buttonMode: 'toggle', offsetY: 10, presetName: 'pro' };
  }
  return { handLayout, buttonScale: 1.0, joystickSensitivity: 1.0, buttonMode: 'hold', offsetY: 0, presetName: 'standard' };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * Math.max(0, dt)));
}

export function createInitialUniversalState(id: VehicleType): UniversalVehicleState {
  const spec = VEHICLE_SPECS[id];
  return {
    id,
    engineRunning: true,
    fuelPct: 100,
    batteryPct: 100,
    engineTempC: 36,
    conditionPct: 100,
    rpm: spec.idleRpm,
    speedMs: 0,
    speedKmh: 0,
    throttle: 0,
    steering: 0,
    terrain: spec.category === 'aircraft' ? 'air' : spec.category === 'ground' ? 'concrete' : 'water',
    lightsOn: false,
    suspensionCompression: 0,
    passengers: 0,
    cameraView: 'third_person',
    entryAnimTimer: 0,
    exitAnimTimer: 0,
    recoveryCooldownSec: 0,
    warnings: [],
    odometerM: 0,
    lastUpdatedAt: 0,
  };
}

export function createInitialAtvState(): AtvSubsystemState {
  return {
    terrainMode: 'road',
    suspensionMode: 'offroad',
    wheelSpinRad: 0,
    steerAngleRad: 0,
    suspensionTravel: 0,
    wheelieActive: false,
    wheelieAngleRad: 0,
    driftActive: false,
    driftSlipAngle: 0,
    tractionPct: 96,
    airborne: false,
    verticalVelMs: 0,
    heightOffsetM: 0,
    slopeDeg: 0,
  };
}

export function createInitialTruckState(): TruckSubsystemState {
  return {
    transmission: 'auto',
    gear: 1,
    driveMode: '2wd',
    diffLock: false,
    parkingBrake: false,
    cruiseControl: false,
    cruiseTargetMs: 0,
    cargoWeightKg: 2400,
    cargoUnits: 2,
    trailerAttached: false,
    suspensionSagM: 0.05,
    wheelSpinRad: 0,
    engineStalled: false,
  };
}

export function createInitialForkliftState(): ForkliftSubsystemState {
  return {
    forkHeightM: 0.35,
    forkTiltDeg: 0,
    tineSpacingM: 0.72,
    hydraulicPressureBar: 62,
    precisionMode: false,
    carryingCargo: false,
    loadWeightKg: 0,
    cargoLabel: 'EMPTY',
    stabilityMarginPct: 100,
    tipWarning: false,
  };
}

export function createInitialExcavatorState(): ExcavatorSubsystemState {
  return {
    boomAngleDeg: 28,
    armAngleDeg: 62,
    bucketAngleDeg: 10,
    cabinYawDeg: 0,
    hydraulicPowerBoost: false,
    hydraulicPressureBar: 118,
    diggingDepthM: 0,
    bucketLoadPct: 0,
    bucketSoilKg: 0,
    precisionDig: false,
    trackSpinRad: 0,
    totalDebrisClearedM3: 0,
  };
}

export function createInitialHelicopterState(): HelicopterSubsystemState {
  return {
    collective: 0.35,
    cyclicPitch: 0,
    cyclicRoll: 0,
    yawInput: 0,
    rotorRpmPct: 94,
    hoverStabilization: true,
    altitudeHold: false,
    targetAltitudeM: 12,
    landingAssist: false,
    landingGearDown: true,
    windSpeedMs: 4.5,
    windDirDeg: 42,
    verticalSpeedMs: 0,
    winchDeployed: false,
    winchLengthM: 0,
  };
}

export function buildCobraEquipmentMounts(preset: CobraEquipmentPreset): CobraEquipmentMount[] {
  if (preset === 'recon') {
    return [
      { id: 'pylon_l1', label: 'Outer Port', moduleName: 'Thermal Optic Pod (Visual)', weightKg: 95, status: 'ACTIVE', kind: 'sensor_pod' },
      { id: 'pylon_l2', label: 'Inner Port', moduleName: 'Bio-Sonar Relay', weightKg: 110, status: 'READY', kind: 'sensor_pod' },
      { id: 'pylon_r1', label: 'Outer Stbd', moduleName: 'SAR Strobe Array', weightKg: 65, status: 'READY', kind: 'strobe_beacon' },
      { id: 'pylon_r2', label: 'Inner Stbd', moduleName: 'Drop Marker Canister', weightKg: 85, status: 'READY', kind: 'pod_visual' },
      { id: 'chin_bay', label: 'Chin Bay', moduleName: 'Optical Stabilizer', weightKg: 140, status: 'ACTIVE', kind: 'sensor_pod' },
    ];
  }
  if (preset === 'rescue_heavy') {
    return [
      { id: 'pylon_l1', label: 'Outer Port', moduleName: 'Soft Capture Net Rig', weightKg: 180, status: 'READY', kind: 'rescue_net' },
      { id: 'pylon_l2', label: 'Inner Port', moduleName: 'Reinforced Winch Drum', weightKg: 260, status: 'READY', kind: 'cargo_sling' },
      { id: 'pylon_r1', label: 'Outer Stbd', moduleName: 'Heavy Stabilizer Pod', weightKg: 145, status: 'ACTIVE', kind: 'sensor_pod' },
      { id: 'pylon_r2', label: 'Inner Stbd', moduleName: 'Medical Recovery Sling', weightKg: 190, status: 'READY', kind: 'cargo_sling' },
      { id: 'chin_bay', label: 'Chin Bay', moduleName: 'Creature Bio-Scanner', weightKg: 115, status: 'ACTIVE', kind: 'sensor_pod' },
    ];
  }
  if (preset === 'heavy_display') {
    return [
      { id: 'pylon_l1', label: 'Outer Port', moduleName: '7-Tube Display Pod (SIM)', weightKg: 245, status: 'READY', kind: 'pod_visual' },
      { id: 'pylon_l2', label: 'Inner Port', moduleName: 'Dual Canister Rail (SIM)', weightKg: 290, status: 'READY', kind: 'pod_visual' },
      { id: 'pylon_r1', label: 'Outer Stbd', moduleName: '7-Tube Display Pod (SIM)', weightKg: 245, status: 'READY', kind: 'pod_visual' },
      { id: 'pylon_r2', label: 'Inner Stbd', moduleName: 'Aux Countermeasure Pod', weightKg: 170, status: 'READY', kind: 'strobe_beacon' },
      { id: 'chin_bay', label: 'Chin Bay', moduleName: '20mm Turret Presentation', weightKg: 260, status: 'READY', kind: 'pod_visual' },
    ];
  }
  return [
    { id: 'pylon_l1', label: 'Outer Port', moduleName: '7-Tube Pod (SIM)', weightKg: 210, status: 'READY', kind: 'pod_visual' },
    { id: 'pylon_l2', label: 'Inner Port', moduleName: 'Soft Capture Net', weightKg: 165, status: 'READY', kind: 'rescue_net' },
    { id: 'pylon_r1', label: 'Outer Stbd', moduleName: 'SAR Beacon Pod', weightKg: 115, status: 'ACTIVE', kind: 'strobe_beacon' },
    { id: 'pylon_r2', label: 'Inner Stbd', moduleName: 'Rescue Sling Kit', weightKg: 155, status: 'READY', kind: 'cargo_sling' },
    { id: 'chin_bay', label: 'Chin Bay', moduleName: 'Chin Camera + SIM Bay', weightKg: 190, status: 'ACTIVE', kind: 'sensor_pod' },
  ];
}

export function createInitialCobraAmmoInventory(): CobraAmmoInventoryItem[] {
  return [
    { id: 'chin_sim', label: 'Chin Pod (SIM)', count: 400, maxCount: 400, reloading: false, reloadProgressPct: 0, status: 'AVAILABLE' },
    { id: 'pod_sim_l', label: 'Port Tube Pod (SIM)', count: 7, maxCount: 7, reloading: false, reloadProgressPct: 0, status: 'AVAILABLE' },
    { id: 'pod_sim_r', label: 'Stbd Tube Pod (SIM)', count: 7, maxCount: 7, reloading: false, reloadProgressPct: 0, status: 'AVAILABLE' },
    { id: 'flare_sim', label: 'SAR Flare Cartridges', count: 16, maxCount: 16, reloading: false, reloadProgressPct: 0, status: 'AVAILABLE' },
  ];
}

export function createInitialCobraState(): CobraSubsystemState {
  const mounts = buildCobraEquipmentMounts('balanced');
  const payloadWeightKg = mounts.reduce((sum, m) => sum + m.weightKg, 0);
  return {
    flight: createInitialHelicopterState(),
    equipmentPreset: 'balanced',
    mounts,
    payloadWeightKg,
    centerOfBalanceOffset: 0.02,
    ammoInventory: createInitialCobraAmmoInventory(),
    targeting: {
      active: true,
      mode: 'SIM_RETICLE',
      targetId: null,
      targetName: null,
      targetRangeM: 0,
      lockStatus: 'NO_TARGET',
      lockProgressPct: 0,
      visualOnlyNotice: 'VISUAL SIMULATION DISPLAY ONLY',
    },
    rescue: {
      equipmentMode: 'soft_net',
      cableDeployed: false,
      cableLengthM: 0,
      scannedCreature: null,
      carriedCreature: null,
      loadWeightKg: 0,
      maxLiftCapacityKg: 1850,
      stabilityCheckOk: true,
      titanPrimeProtocolActive: false,
      titanPrimeProtocolText: null,
      totalRescues: 0,
      releasesLog: [],
    },
    activePanel: 'flight',
    canopyOpen: false,
    cinematicSeqActive: false,
    cinematicSeqTimer: 0,
    nearbyCreatures: [],
  };
}

export function createInitialCyberSubState(): CyberSubSubsystemState {
  return {
    buoyancy: 0,
    depthM: 2.0,
    depthLock: false,
    targetDepthM: 2.0,
    pressureAtm: 1.2,
    sonarActive: false,
    sonarPingTimer: 0,
    nearestObstacleM: 48,
    lightsOn: true,
    silentCruise: false,
    emergencySurfacing: false,
  };
}

export function createInitialBathyscapheState(): BathyscapheSubsystemState {
  return {
    depthM: 1.5,
    descentRateMs: 0,
    depthStabilized: true,
    targetDepthM: 1.5,
    pressureAtm: 1.15,
    hullStressPct: 2,
    lightsIntensityPct: 85,
    scientificScanCount: 0,
    lastScanNote: null,
    depthHistoryM: [1.5],
    emergencyAscent: false,
    stabilityPct: 98,
  };
}

export function createInitialMicroSubState(): MicroSubSubsystemState {
  return {
    depthM: 1.8,
    fineDepthTrim: 0,
    reverseThrustActive: false,
    silentCruise: false,
    burstBoostActive: false,
    burstChargePct: 100,
    compactSonarActive: false,
    nearestObstacleM: 24,
    dockingAssist: false,
    dockingDistanceM: 18,
    lightsOn: true,
  };
}

export function createInitialSecondaryBoatState(): SecondaryBoatSubsystemState {
  return {
    throttlePct: 0,
    steeringSensitivity: 1.0,
    anchorDeployed: false,
    cruiseControl: false,
    cruiseSpeedMs: 0,
    dockingAssist: false,
    waterDepthM: 12,
    wakeIntensity: 0,
  };
}

export function createInitialPrimaryBoatState(): PrimaryBoatSubsystemState {
  return {
    navAssist: true,
    anchorDeployed: false,
    dockingAssist: false,
    searchlightOn: false,
    precisionMode: false,
    cargoUnits: 1,
    cargoCapacity: 6,
    waterDepthM: 24,
    samplingActive: false,
    samplingProgressPct: 0,
    samples: [],
  };
}

export function createInitialDeepLakeBoatState(): DeepLakeBoatSubsystemState {
  return {
    powerMode: 'cruise',
    cruiseControl: false,
    cruiseSpeedMs: 0,
    navLightsOn: true,
    waterDepthM: 38,
    waveHeightM: 0.4,
    waterState: 'CALM',
    emergencyReturnActive: false,
    weatherPenaltyPct: 0,
  };
}

export function createInitialOceanInterceptorState(): OceanInterceptorSubsystemState {
  return {
    handlingMode: 'normal',
    steeringAdjust: 1.0,
    waterTrimDeg: 1.5,
    turboActive: false,
    reverseThrust: false,
    waveHeightM: 0.85,
    stabilityPct: 94,
    speedSensitiveSteerFactor: 1.0,
    highSpeedCamActive: false,
  };
}

export function stepUniversalVehicleMetrics(
  u: UniversalVehicleState,
  spec: VehicleSpec,
  ctx: VehicleStepContext,
  loadRatio = 0
): void {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  u.lastUpdatedAt += safeDt;
  u.entryAnimTimer = Math.max(0, u.entryAnimTimer - safeDt * 2.2);
  u.exitAnimTimer = Math.max(0, u.exitAnimTimer - safeDt * 2.5);
  u.recoveryCooldownSec = Math.max(0, u.recoveryCooldownSec - safeDt);
  u.terrain = ctx.terrain;
  u.throttle = ctx.throttleInput;
  u.steering = ctx.steerInput;
  u.warnings.length = 0;

  if (!u.engineRunning) {
    u.rpm = damp(u.rpm, 0, 5.0, safeDt);
    u.engineTempC = damp(u.engineTempC, 28, 0.12, safeDt);
    u.speedMs = damp(u.speedMs, 0, 3.0, safeDt);
    u.speedKmh = Math.round(Math.abs(u.speedMs) * 3.6);
    u.warnings.push('ENGINE OFF');
    return;
  }

  const speedNorm = clamp(Math.abs(u.speedMs) / Math.max(1, spec.maxSpeedMs), 0, 1.45);
  const targetRpm = spec.idleRpm + (spec.maxRpm - spec.idleRpm) * clamp(speedNorm * 0.82 + Math.abs(ctx.throttleInput) * 0.24 + (ctx.turbo ? 0.16 : 0), 0, 1.08);
  u.rpm = damp(u.rpm, targetRpm, 7.5, safeDt);
  u.odometerM += Math.abs(u.speedMs) * safeDt;
  u.speedKmh = Math.round(Math.abs(u.speedMs) * 3.6);

  const consumptionBase = (0.045 + speedNorm * 0.16 + loadRatio * 0.08 + (ctx.turbo ? 0.28 : 0)) * safeDt;
  if (spec.usesBattery) {
    u.batteryPct = clamp(u.batteryPct - consumptionBase * 0.85, 0, 100);
    if (u.batteryPct < 15) u.warnings.push('LOW BATTERY');
    if (u.batteryPct <= 0.1) u.engineRunning = false;
  } else {
    u.fuelPct = clamp(u.fuelPct - consumptionBase * 0.72, 0, 100);
    if (u.fuelPct < 15) u.warnings.push('LOW FUEL');
    if (u.fuelPct <= 0.1) u.engineRunning = false;
  }

  const targetTemp = 68 + speedNorm * 26 + loadRatio * 14 + (ctx.turbo ? 15 : 0);
  u.engineTempC = damp(u.engineTempC, targetTemp, 0.35, safeDt);
  if (u.engineTempC > 106) u.warnings.push('HIGH ENGINE TEMP');

  if (u.conditionPct < 35) u.warnings.push('MAINTENANCE REQUIRED');
  else if (u.conditionPct < 60) u.warnings.push('WEAR DETECTED');

  if (ctx.turbo && speedNorm > 0.6) {
    u.conditionPct = Math.max(5, u.conditionPct - safeDt * 0.09);
  }
}

export function stepAtvController(
  u: UniversalVehicleState,
  s: AtvSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; turnFactor: number; wheeliePitchRad: number; suspensionOffsetY: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  s.slopeDeg = ctx.slopeDeg;
  const modeGrip: Record<AtvSubsystemState['terrainMode'], number> = {
    road: ctx.terrain === 'asphalt' || ctx.terrain === 'concrete' ? 1.0 : 0.76,
    mud: ctx.terrain === 'mud' ? 0.96 : 0.84,
    sand: ctx.terrain === 'sand' ? 0.94 : 0.82,
    rock: ctx.terrain === 'rock' ? 0.98 : 0.78,
  };
  const suspStiffness = s.suspensionMode === 'sport' ? 16 : s.suspensionMode === 'soft' ? 7 : 11;
  const targetComp = clamp(Math.abs(ctx.throttleInput) * 0.16 + Math.abs(ctx.steerInput) * 0.12 + (ctx.slopeDeg > 12 ? 0.2 : 0), 0, 1);
  s.suspensionTravel = damp(s.suspensionTravel, targetComp * (s.suspensionMode === 'soft' ? 0.22 : 0.13), suspStiffness, safeDt);
  u.suspensionCompression = Math.abs(s.suspensionTravel) * 4;

  // Drift & Traction assist
  const canDrift = s.driftActive && Math.abs(u.speedMs) > 6 && !ctx.handbrake;
  const grip = modeGrip[s.terrainMode] * (canDrift ? 0.62 : 1.0);
  s.tractionPct = Math.round(clamp((grip - Math.abs(ctx.steerInput) * 0.18 + (s.suspensionMode === 'offroad' ? 0.06 : 0)) * 100, 32, 100));
  s.driftSlipAngle = damp(s.driftSlipAngle, canDrift ? ctx.steerInput * 0.34 : 0, 8.5, safeDt);

  // Wheelie physics
  const wantWheelie = s.wheelieActive && ctx.throttleInput > 0.25 && u.speedMs > 4 && !s.airborne;
  s.wheelieAngleRad = damp(s.wheelieAngleRad, wantWheelie ? -0.34 : 0, 7.5, safeDt);

  // Jump & Landing physics (triggered on steep crest or sustained speed)
  if (s.airborne) {
    s.verticalVelMs -= 20.5 * safeDt;
    s.heightOffsetM += s.verticalVelMs * safeDt;
    if (s.heightOffsetM <= 0) {
      const impact = Math.abs(s.verticalVelMs);
      s.heightOffsetM = 0;
      s.verticalVelMs = 0;
      s.airborne = false;
      s.suspensionTravel = Math.min(0.24, impact * 0.02);
      if (impact > 11) u.conditionPct = Math.max(10, u.conditionPct - (impact - 10) * 0.5);
    }
  }

  s.wheelSpinRad += u.speedMs * safeDt * 1.9;
  s.steerAngleRad = damp(s.steerAngleRad, -ctx.steerInput * 0.48, 12, safeDt);

  const hillPenalty = ctx.slopeDeg > 5 ? (s.terrainMode === 'rock' ? 0.92 : 0.8) : ctx.slopeDeg < -5 ? 1.1 : 1.0;
  const speedFactor = (ctx.handbrake ? 0.08 : 1.0) * hillPenalty * (0.72 + grip * 0.32) * (ctx.turbo ? 1.32 : 1.0);
  const turnFactor = (canDrift ? 1.38 : 1.0) * (ctx.handbrake ? 1.25 : 1.0);
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.atv, ctx, s.driftActive ? 0.2 : 0.05);
  return {
    speedFactor,
    turnFactor,
    wheeliePitchRad: s.wheelieAngleRad - (ctx.slopeDeg * Math.PI) / 180 * 0.35,
    suspensionOffsetY: s.heightOffsetM - s.suspensionTravel * 0.35,
  };
}

export function stepTruckController(
  u: UniversalVehicleState,
  s: TruckSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; brakeFactor: number; suspensionSagM: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  const totalPayloadKg = s.cargoWeightKg + (s.trailerAttached ? 4200 : 0);
  const loadRatio = clamp(totalPayloadKg / 18200, 0, 1);
  s.suspensionSagM = damp(s.suspensionSagM, 0.04 + loadRatio * 0.22, 6.0, safeDt);
  u.suspensionCompression = clamp(loadRatio * 0.85, 0, 1);

  if (s.parkingBrake || !u.engineRunning) {
    u.speedMs = damp(u.speedMs, 0, 9.0, safeDt);
    if (s.parkingBrake) u.warnings.push('PARKING BRAKE ON');
    stepUniversalVehicleMetrics(u, VEHICLE_SPECS.truck, ctx, loadRatio);
    return { speedFactor: 0, brakeFactor: 1.5, suspensionSagM: s.suspensionSagM };
  }

  // Automatic transmission shifting
  if (s.transmission === 'auto') {
    if (ctx.throttleInput < -0.1 && u.speedMs < 1.2) s.gear = -1;
    else if (Math.abs(u.speedMs) < 0.4 && Math.abs(ctx.throttleInput) < 0.05) s.gear = 0;
    else s.gear = clamp(1 + Math.floor(Math.abs(u.speedMs) / 4.6), 1, 6);
  }

  if (s.cruiseControl && s.cruiseTargetMs > 0 && Math.abs(ctx.throttleInput) < 0.05 && !ctx.handbrake) {
    u.speedMs = damp(u.speedMs, s.cruiseTargetMs, 2.5, safeDt);
  }

  const gearCaps = [0, 0.28, 0.44, 0.62, 0.78, 0.92, 1.0];
  const gearCap = s.gear < 0 ? 0.35 : gearCaps[clamp(s.gear, 0, 6)];
  const tractionBoost = (s.driveMode === '4wd' ? 1.12 : 1.0) * (s.diffLock ? 1.08 : 1.0);
  const weightPenalty = 1.0 - loadRatio * 0.38;
  const speedFactor = gearCap * weightPenalty * tractionBoost * (ctx.turbo ? 1.18 : 1.0);
  const brakeFactor = 1.0 - loadRatio * 0.28;
  s.wheelSpinRad += u.speedMs * safeDt * 1.15;

  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.truck, ctx, loadRatio);
  if (loadRatio > 0.85) u.warnings.push('HEAVY LOAD');
  return { speedFactor, brakeFactor, suspensionSagM: s.suspensionSagM };
}

export function stepForkliftController(
  u: UniversalVehicleState,
  s: ForkliftSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; turnFactor: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  const rateScale = s.precisionMode ? 0.45 : 1.0;

  if (ctx.extraKeys.r) s.forkHeightM = clamp(s.forkHeightM + 1.35 * rateScale * safeDt, 0.15, 3.6);
  if (ctx.extraKeys.f) s.forkHeightM = clamp(s.forkHeightM - 1.35 * rateScale * safeDt, 0.15, 3.6);
  if (ctx.extraKeys.t) s.forkTiltDeg = clamp(s.forkTiltDeg + 18 * rateScale * safeDt, -8, 12);
  if (ctx.extraKeys.y) s.forkTiltDeg = clamp(s.forkTiltDeg - 18 * rateScale * safeDt, -8, 12);
  if (ctx.extraKeys.z) s.tineSpacingM = clamp(s.tineSpacingM - 0.55 * safeDt, 0.45, 1.25);
  if (ctx.extraKeys.x) s.tineSpacingM = clamp(s.tineSpacingM + 0.55 * safeDt, 0.45, 1.25);

  const loadRatio = s.carryingCargo ? clamp(s.loadWeightKg / 2500, 0, 1) : 0;
  const hydraulicWorking = ctx.extraKeys.r || ctx.extraKeys.f || ctx.extraKeys.t || ctx.extraKeys.y;
  s.hydraulicPressureBar = damp(s.hydraulicPressureBar, 60 + loadRatio * 115 + (hydraulicWorking ? 42 : 0), 8, safeDt);

  const heightPenalty = (s.forkHeightM / 3.6) * 44 * (0.25 + loadRatio * 0.75);
  const tiltPenalty = Math.max(0, s.forkTiltDeg) * 1.4 * loadRatio;
  const speedPenalty = Math.abs(u.speedMs) * 1.8 * (s.forkHeightM / 3.6);
  s.stabilityMarginPct = Math.round(clamp(100 - heightPenalty - tiltPenalty - speedPenalty, 8, 100));
  s.tipWarning = s.stabilityMarginPct < 42;

  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.forklift, ctx, loadRatio);
  if (s.tipWarning) u.warnings.push('TIP-OVER STABILITY WARNING');
  if (s.carryingCargo && s.forkHeightM > 2.4 && Math.abs(u.speedMs) > 6) u.warnings.push('LOWER FORKS WHILE MOVING');

  const speedFactor = (s.precisionMode ? 0.52 : 1.0) * (1 - loadRatio * 0.2);
  const turnFactor = s.precisionMode ? 0.65 : 1.0;
  return { speedFactor, turnFactor };
}

export function stepExcavatorController(
  u: UniversalVehicleState,
  s: ExcavatorSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; isDigging: boolean } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  const power = s.hydraulicPowerBoost ? 1.55 : s.precisionDig ? 0.52 : 1.0;

  if (ctx.extraKeys.r) s.boomAngleDeg = clamp(s.boomAngleDeg + 28 * power * safeDt, -15, 68);
  if (ctx.extraKeys.f) s.boomAngleDeg = clamp(s.boomAngleDeg - 28 * power * safeDt, -15, 68);
  if (ctx.extraKeys.t) s.armAngleDeg = clamp(s.armAngleDeg + 34 * power * safeDt, 15, 125);
  if (ctx.extraKeys.g) s.armAngleDeg = clamp(s.armAngleDeg - 34 * power * safeDt, 15, 125);
  if (ctx.extraKeys.y) s.bucketAngleDeg = clamp(s.bucketAngleDeg + 46 * power * safeDt, -60, 90);
  if (ctx.extraKeys.h) s.bucketAngleDeg = clamp(s.bucketAngleDeg - 46 * power * safeDt, -60, 90);
  if (ctx.extraKeys.q) s.cabinYawDeg = ((s.cabinYawDeg - 52 * power * safeDt + 180) % 360) - 180;
  if (ctx.extraKeys.e) s.cabinYawDeg = ((s.cabinYawDeg + 52 * power * safeDt + 180) % 360) - 180;

  const movingHydro = ctx.extraKeys.r || ctx.extraKeys.f || ctx.extraKeys.t || ctx.extraKeys.g || ctx.extraKeys.y || ctx.extraKeys.h;
  s.hydraulicPressureBar = damp(s.hydraulicPressureBar, (movingHydro ? 185 : 112) * (s.hydraulicPowerBoost ? 1.18 : 1.0), 7, safeDt);

  // Soil interaction depth from boom/arm geometry
  const rawDepth = Math.max(0, (12 - s.boomAngleDeg) * 0.14 + (s.armAngleDeg > 85 ? 0.65 : 0));
  s.diggingDepthM = Number(rawDepth.toFixed(2));
  const isDigging = s.diggingDepthM > 0.35 && s.bucketAngleDeg < 25 && ctx.terrain !== 'water';
  if (isDigging && s.bucketLoadPct < 100) {
    s.bucketLoadPct = clamp(s.bucketLoadPct + 26 * power * safeDt, 0, 100);
    s.bucketSoilKg = Math.round((s.bucketLoadPct / 100) * 3200);
  } else if (s.bucketAngleDeg > 68 && s.bucketLoadPct > 0) {
    const dumped = Math.min(s.bucketLoadPct, 65 * safeDt);
    s.bucketLoadPct = Math.max(0, s.bucketLoadPct - dumped);
    s.totalDebrisClearedM3 = Number((s.totalDebrisClearedM3 + dumped * 0.04).toFixed(2));
    s.bucketSoilKg = Math.round((s.bucketLoadPct / 100) * 3200);
  }

  s.trackSpinRad += u.speedMs * safeDt * 1.4;
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.excavator, ctx, s.bucketLoadPct / 100 * 0.45);
  return { speedFactor: s.precisionDig ? 0.58 : 1.0, isDigging };
}

export function stepHelicopterController(
  u: UniversalVehicleState,
  s: HelicopterSubsystemState,
  ctx: VehicleStepContext,
  extraLoadKg = 0
): { climbBias: number; driftWindX: number; stabilityScale: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  s.windSpeedMs = ctx.windSpeedMs;
  s.cyclicPitch = damp(s.cyclicPitch, ctx.throttleInput, 8, safeDt);
  s.cyclicRoll = damp(s.cyclicRoll, -ctx.steerInput, 8, safeDt);
  s.yawInput = damp(s.yawInput, (ctx.extraKeys.q ? -1 : 0) + (ctx.extraKeys.e ? 1 : 0), 9, safeDt);

  const loadFactor = clamp(extraLoadKg / 2400, 0, 1.1);
  const targetCol = clamp(0.42 + ctx.verticalInput * 0.48 + loadFactor * 0.14, 0, 1);
  s.collective = damp(s.collective, targetCol, 6.5, safeDt);

  const targetRotorRpm = u.engineRunning ? 84 + s.collective * 18 + (ctx.turbo ? 6 : 0) : 0;
  s.rotorRpmPct = Math.round(damp(s.rotorRpmPct, targetRotorRpm, 2.2, safeDt));

  let climbBias = 0;
  if (s.altitudeHold && Math.abs(ctx.verticalInput) < 0.05) {
    climbBias = clamp((s.targetAltitudeM - ctx.altitudeM) * 0.35, -0.65, 0.65);
  } else if (s.hoverStabilization && Math.abs(ctx.verticalInput) < 0.05 && Math.abs(ctx.throttleInput) < 0.08) {
    climbBias = 0;
  } else if (s.altitudeHold) {
    s.targetAltitudeM = ctx.altitudeM;
  }

  if (s.landingAssist && ctx.altitudeM < 12 && ctx.altitudeM > 0.4) {
    s.landingGearDown = true;
    climbBias = Math.min(climbBias, -0.18);
  }

  s.verticalSpeedMs = damp(s.verticalSpeedMs, (ctx.verticalInput + climbBias) * 14, 7, safeDt);
  s.winchLengthM = damp(s.winchLengthM, s.winchDeployed ? 24 : 0, 3.2, safeDt);

  const driftWindX = s.hoverStabilization ? ctx.windSpeedMs * 0.04 : ctx.windSpeedMs * 0.22;
  const stabilityScale = clamp(1.0 - loadFactor * 0.26, 0.62, 1.0);
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.helicopter, ctx, clamp(loadFactor, 0, 1));
  if (loadFactor > 0.85) u.warnings.push('HIGH PAYLOAD WEIGHT');
  return { climbBias, driftWindX, stabilityScale };
}

export function stepCobraController(
  u: UniversalVehicleState,
  s: CobraSubsystemState,
  ctx: VehicleStepContext,
  nearbyCreatures: CobraCreatureScanEntry[]
): void {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  s.nearbyCreatures = nearbyCreatures;

  const rescueWeight = s.rescue.carriedCreature ? s.rescue.carriedCreature.estimatedMassKg : 0;
  s.rescue.loadWeightKg = rescueWeight;
  s.rescue.stabilityCheckOk = rescueWeight <= s.rescue.maxLiftCapacityKg;

  const totalPayload = s.payloadWeightKg + rescueWeight;
  s.centerOfBalanceOffset = clamp((totalPayload - 900) / 3600, -1, 1);

  stepHelicopterController(u, s.flight, ctx, totalPayload);
  s.flight.winchLengthM = damp(s.flight.winchLengthM, s.rescue.cableDeployed ? 32 : 0, 3.5, safeDt);

  // Visual-only ammunition reload animations
  for (let i = 0; i < s.ammoInventory.length; i++) {
    const item = s.ammoInventory[i];
    if (item.reloading) {
      item.reloadProgressPct = Math.min(100, item.reloadProgressPct + safeDt * 58);
      if (item.reloadProgressPct >= 100) {
        item.reloading = false;
        item.reloadProgressPct = 0;
        item.count = item.maxCount;
      }
    }
    item.status = item.reloading
      ? 'RELOADING'
      : item.count <= 0
      ? 'EMPTY'
      : item.count <= item.maxCount * 0.25
      ? 'LOW'
      : 'AVAILABLE';
  }

  // Cinematic non-operational presentation timer
  if (s.cinematicSeqActive) {
    s.cinematicSeqTimer = Math.max(0, s.cinematicSeqTimer - safeDt);
    if (s.cinematicSeqTimer <= 0) s.cinematicSeqActive = false;
  }

  // Visual-only targeting display (NOT weapon guidance or homing!)
  if (s.targeting.active && s.targeting.mode !== 'OFF') {
    const candidate = s.rescue.scannedCreature ?? nearbyCreatures[0] ?? null;
    if (candidate && candidate.distanceM < 340) {
      if (s.targeting.targetId !== candidate.id) {
        s.targeting.targetId = candidate.id;
        s.targeting.targetName = candidate.name;
        s.targeting.lockProgressPct = 18;
        s.targeting.lockStatus = 'ACQUIRING';
      } else {
        s.targeting.lockProgressPct = Math.min(100, s.targeting.lockProgressPct + safeDt * 65);
        s.targeting.lockStatus = s.targeting.lockProgressPct >= 95 ? 'VISUAL_TRACK' : 'ACQUIRING';
      }
      s.targeting.targetRangeM = Math.round(candidate.distanceM);
    } else if (s.targeting.targetId) {
      s.targeting.lockStatus = 'LOCK_LOST';
      s.targeting.lockProgressPct = Math.max(0, s.targeting.lockProgressPct - safeDt * 75);
      if (s.targeting.lockProgressPct <= 0) {
        s.targeting.targetId = null;
        s.targeting.targetName = null;
        s.targeting.lockStatus = 'NO_TARGET';
      }
    } else {
      s.targeting.lockStatus = 'NO_TARGET';
      s.targeting.lockProgressPct = 0;
    }
  } else {
    s.targeting.lockStatus = 'NO_TARGET';
    s.targeting.lockProgressPct = 0;
  }

  if (!s.rescue.stabilityCheckOk) {
    u.warnings.push('OVERWEIGHT RESCUE LOAD');
  }
}

export function attemptCobraCreatureRecovery(
  s: CobraSubsystemState,
  creature: CobraCreatureScanEntry
): { ok: boolean; message: string; isTitanSpecial?: boolean } {
  s.rescue.scannedCreature = creature;
  if (creature.recoveryClass === 'SPECIAL') {
    s.rescue.titanPrimeProtocolActive = true;
    s.rescue.titanPrimeProtocolText = `SPECIAL PROTOCOL: ${creature.name} exceeds airlift mass (${creature.estimatedMassKg.toLocaleString()} kg). Tagged with acoustic sanctuary beacon for safe guided escort — zero harm applied.`;
    creature.status = 'PROTECTED_SPECIAL';
    return {
      ok: false,
      isTitanSpecial: true,
      message: s.rescue.titanPrimeProtocolText,
    };
  }

  if (creature.recoveryClass === 'LARGE' && s.equipmentPreset !== 'rescue_heavy') {
    return {
      ok: false,
      message: `${creature.name} is LARGE (${creature.estimatedMassKg} kg). Switch to Rescue Heavy equipment preset with Reinforced Winch & Sling.`,
    };
  }

  if (creature.estimatedMassKg > s.rescue.maxLiftCapacityKg) {
    s.rescue.stabilityCheckOk = false;
    return {
      ok: false,
      message: `Cannot airlift ${creature.name} (${creature.estimatedMassKg} kg exceeds ${s.rescue.maxLiftCapacityKg} kg safe lift capacity).`,
    };
  }

  if (s.rescue.carriedCreature) {
    return {
      ok: false,
      message: `Rescue sling occupied by ${s.rescue.carriedCreature.name}. Release safely before recovering another creature.`,
    };
  }

  s.rescue.cableDeployed = true;
  s.rescue.carriedCreature = { ...creature, status: 'SECURED' };
  s.rescue.loadWeightKg = creature.estimatedMassKg;
  s.rescue.stabilityCheckOk = true;
  s.rescue.totalRescues += 1;
  return {
    ok: true,
    message: `Safely secured ${creature.name} (${creature.recoveryClass}, ${creature.estimatedMassKg} kg) in ${s.rescue.equipmentMode.replace('_', ' ')}.`,
  };
}

export function stepCyberSubController(
  u: UniversalVehicleState,
  s: CyberSubSubsystemState,
  ctx: VehicleStepContext
): { verticalBias: number; speedScale: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  s.depthM = Math.max(0, Number(ctx.waterDepthM.toFixed(1)));
  s.pressureAtm = Number((1.0 + s.depthM * 0.1).toFixed(2));
  s.lightsOn = u.lightsOn;

  if (s.sonarActive) {
    s.sonarPingTimer = (s.sonarPingTimer + safeDt) % 2.4;
  }

  let verticalBias = 0;
  if (s.emergencySurfacing) {
    verticalBias = 1.6;
    if (s.depthM <= 1.2) s.emergencySurfacing = false;
  } else if (s.depthLock && Math.abs(ctx.verticalInput) < 0.05) {
    verticalBias = clamp((s.depthM - s.targetDepthM) * 0.35, -0.8, 0.8);
  } else if (Math.abs(ctx.verticalInput) >= 0.05 && s.depthLock) {
    s.targetDepthM = s.depthM;
  }

  s.buoyancy = damp(s.buoyancy, s.emergencySurfacing ? 1 : ctx.verticalInput, 6, safeDt);
  const speedScale = s.silentCruise ? 0.62 : 1.0;
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.submarine, ctx, s.silentCruise ? 0.02 : 0.16);
  if (s.pressureAtm > 18) u.warnings.push('HIGH HULL PRESSURE');
  return { verticalBias, speedScale };
}

export function stepBathyscapheController(
  u: UniversalVehicleState,
  s: BathyscapheSubsystemState,
  ctx: VehicleStepContext
): { verticalBias: number; speedScale: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  const prevDepth = s.depthM;
  s.depthM = Math.max(0, Number(ctx.waterDepthM.toFixed(1)));
  s.descentRateMs = damp(s.descentRateMs, (s.depthM - prevDepth) / Math.max(0.016, safeDt), 6, safeDt);
  s.pressureAtm = Number((1.0 + s.depthM * 0.1).toFixed(2));
  s.hullStressPct = Math.round(clamp((s.depthM / VEHICLE_SPECS.submarine_deep.maxDepthOrAltM) * 100, 0, 100));
  s.stabilityPct = Math.round(clamp(98 - Math.abs(s.descentRateMs) * 2.2 - s.hullStressPct * 0.12, 35, 100));

  if (Math.floor(u.lastUpdatedAt * 10) % 10 === 0 && (s.depthHistoryM.length === 0 || Math.abs(s.depthHistoryM[s.depthHistoryM.length - 1] - s.depthM) >= 0.4)) {
    s.depthHistoryM.push(s.depthM);
    if (s.depthHistoryM.length > 16) s.depthHistoryM.shift();
  }

  let verticalBias = 0;
  if (s.emergencyAscent) {
    verticalBias = 1.8;
    if (s.depthM <= 1.2) s.emergencyAscent = false;
  } else if (s.depthStabilized && Math.abs(ctx.verticalInput) < 0.05) {
    verticalBias = clamp((s.depthM - s.targetDepthM) * 0.4, -0.7, 0.7);
  } else if (Math.abs(ctx.verticalInput) >= 0.05 && s.depthStabilized) {
    s.targetDepthM = s.depthM;
  }

  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.submarine_deep, ctx, s.hullStressPct / 200);
  if (s.hullStressPct > 78) u.warnings.push('DEEP PRESSURE STRESS');
  return { verticalBias, speedScale: s.depthStabilized ? 0.92 : 1.0 };
}

export function stepMicroSubController(
  u: UniversalVehicleState,
  s: MicroSubSubsystemState,
  ctx: VehicleStepContext
): { verticalBias: number; speedScale: number } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  s.depthM = Math.max(0, Number(ctx.waterDepthM.toFixed(1)));
  s.reverseThrustActive = ctx.throttleInput < -0.1;
  s.lightsOn = u.lightsOn;

  if (ctx.turbo && s.burstChargePct > 18) {
    s.burstBoostActive = true;
    s.burstChargePct = Math.max(0, s.burstChargePct - safeDt * 38);
  } else {
    s.burstBoostActive = false;
    s.burstChargePct = Math.min(100, s.burstChargePct + safeDt * 18);
  }

  const speedScale = (s.silentCruise ? 0.65 : 1.0) * (s.dockingAssist ? 0.55 : 1.0) * (s.burstBoostActive ? 1.45 : 1.0);
  const verticalBias = s.fineDepthTrim * 0.35;
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.submarine_secondary, ctx, s.burstBoostActive ? 0.35 : 0.08);
  return { verticalBias, speedScale };
}

export function stepSecondaryBoatController(
  u: UniversalVehicleState,
  s: SecondaryBoatSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; turnFactor: number } {
  s.waterDepthM = Math.max(0.5, Number(ctx.waterDepthM.toFixed(1)));
  if (s.anchorDeployed) {
    s.throttlePct = 0;
    s.wakeIntensity = 0;
    u.warnings.push('ANCHOR DEPLOYED');
    stepUniversalVehicleMetrics(u, VEHICLE_SPECS.boat, ctx, 0);
    return { speedFactor: 0, turnFactor: 0.25 };
  }
  s.throttlePct = Math.round(clamp(ctx.throttleInput * 100, -100, 100));
  s.wakeIntensity = clamp(Math.abs(u.speedMs) / 28, 0, 1);
  const speedFactor = (s.dockingAssist ? 0.48 : 1.0) * (ctx.turbo ? 1.25 : 1.0);
  const turnFactor = s.steeringSensitivity * (s.dockingAssist ? 1.2 : 1.0);
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.boat, ctx, 0.1);
  return { speedFactor, turnFactor };
}

export function stepPrimaryBoatController(
  u: UniversalVehicleState,
  s: PrimaryBoatSubsystemState,
  ctx: VehicleStepContext,
  locationLabel = 'Primary Reservoir'
): { speedFactor: number; turnFactor: number; sampleCompleted: boolean } {
  const safeDt = Math.max(0, Math.min(ctx.dt, 0.2));
  s.waterDepthM = Math.max(1.0, Number(ctx.waterDepthM.toFixed(1)));
  let sampleCompleted = false;

  if (s.samplingActive) {
    s.samplingProgressPct = Math.min(100, s.samplingProgressPct + safeDt * 45);
    if (s.samplingProgressPct >= 100) {
      s.samplingActive = false;
      s.samplingProgressPct = 0;
      const depth = s.waterDepthM;
      s.samples.push({
        id: s.samples.length + 1,
        depthM: depth,
        tempC: Number((14.2 - Math.min(6, depth * 0.08)).toFixed(1)),
        ph: Number((7.15 + Math.sin(s.samples.length * 1.4) * 0.22).toFixed(2)),
        turbidityNtu: Number((2.8 + Math.abs(Math.cos(depth)) * 2.1).toFixed(1)),
        dissolvedOxygenMgL: Number((8.4 - Math.min(1.5, depth * 0.03)).toFixed(1)),
        locationLabel,
      });
      if (s.samples.length > 8) s.samples.shift();
      sampleCompleted = true;
    }
  }

  if (s.anchorDeployed) {
    u.warnings.push('ANCHOR DEPLOYED');
    stepUniversalVehicleMetrics(u, VEHICLE_SPECS.boat_primary, ctx, s.cargoUnits / s.cargoCapacity * 0.2);
    return { speedFactor: 0, turnFactor: 0.25, sampleCompleted };
  }
  const speedFactor = s.precisionMode || s.dockingAssist || s.samplingActive ? 0.52 : 1.0;
  const turnFactor = s.navAssist ? 1.12 : 1.0;
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.boat_primary, ctx, s.cargoUnits / s.cargoCapacity * 0.2);
  return { speedFactor, turnFactor, sampleCompleted };
}

export function stepDeepLakeBoatController(
  u: UniversalVehicleState,
  s: DeepLakeBoatSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; turnFactor: number; waveBobBoost: number } {
  s.waterDepthM = Math.max(1.0, Number(ctx.waterDepthM.toFixed(1)));
  s.waveHeightM = Number((ctx.waveHeightM + (ctx.roughWeather ? 0.95 : 0)).toFixed(2));
  s.waterState = s.waveHeightM >= 1.35 ? 'ROUGH' : s.waveHeightM >= 0.7 ? 'CHOPPY' : 'CALM';
  s.weatherPenaltyPct = s.waterState === 'ROUGH' ? 22 : s.waterState === 'CHOPPY' ? 10 : 0;

  const powerMult = s.powerMode === 'eco' ? 0.72 : s.powerMode === 'sport' ? 1.24 : 1.0;
  const weatherFactor = 1.0 - s.weatherPenaltyPct / 100;
  const speedFactor = powerMult * weatherFactor * (s.emergencyReturnActive ? 1.08 : 1.0);
  const turnFactor = s.waterState === 'ROUGH' ? 0.84 : 1.0;
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.boat_deep_lake, ctx, s.powerMode === 'sport' ? 0.32 : 0.12);
  if (s.waterState === 'ROUGH') u.warnings.push('ROUGH WATER — REDUCE SPEED');
  return { speedFactor, turnFactor, waveBobBoost: s.waveHeightM * 0.28 };
}

export function stepOceanInterceptorController(
  u: UniversalVehicleState,
  s: OceanInterceptorSubsystemState,
  ctx: VehicleStepContext
): { speedFactor: number; turnFactor: number; pitchTrimRad: number } {
  s.waveHeightM = Number(Math.max(0.45, ctx.waveHeightM).toFixed(2));
  s.turboActive = ctx.turbo && ctx.throttleInput > 0.1;
  s.reverseThrust = ctx.throttleInput < -0.1;
  const speedNorm = clamp(Math.abs(u.speedMs) / VEHICLE_SPECS.boat_ocean.maxSpeedMs, 0, 1.3);
  s.speedSensitiveSteerFactor = Number(clamp(1.18 - speedNorm * 0.42, 0.58, 1.18).toFixed(2));
  const trimIdeal = speedNorm * 4.8;
  const trimError = Math.abs(s.waterTrimDeg - trimIdeal);
  s.stabilityPct = Math.round(clamp(98 - trimError * 4.2 - s.waveHeightM * 8 * speedNorm, 42, 100));
  s.highSpeedCamActive = speedNorm > 0.72;

  const modeMult = s.handlingMode === 'sport' ? 1.22 : 1.0;
  const speedFactor = modeMult * (s.turboActive ? 1.28 : 1.0) * (1 - trimError * 0.02);
  const turnFactor = s.steeringAdjust * s.speedSensitiveSteerFactor * (s.handlingMode === 'sport' ? 1.15 : 1.0);
  const pitchTrimRad = -(s.waterTrimDeg * Math.PI) / 180;
  stepUniversalVehicleMetrics(u, VEHICLE_SPECS.boat_ocean, ctx, s.turboActive ? 0.36 : 0.15);
  if (s.stabilityPct < 60) u.warnings.push('ADJUST WATER TRIM');
  return { speedFactor, turnFactor, pitchTrimRad };
}
