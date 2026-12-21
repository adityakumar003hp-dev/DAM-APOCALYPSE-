/**
 * Centralized movement, swimming, diving, helicopter & submarine speed and turbo configuration.
 * All balancing values live here so movement modes and vehicles can be tuned without rewriting controllers.
 */

export interface LandMovementConfig {
  walkSpeed: number;
  runSpeed: number;
  sprintSpeed: number;
  crouchSpeed: number;
  shieldSpeedMultiplier: number;
  accel: number;
  decel: number;
  turnSpeed: number;
  jumpVelocity: number;
  sprintStaminaMax: number;
  sprintStaminaDrainPerSec: number;
  sprintStaminaRegenPerSec: number;
  sprintStaminaRegenDelaySec: number;
  minStaminaToStartSprint: number;
  sprintKeyCodes: readonly string[];
  crouchKeyCodes: readonly string[];
}

export interface SwimMovementConfig {
  normalSpeed: number;
  fastSpeed: number;
  boostMultiplier: number;
  accel: number;
  decel: number;
  turnSpeed: number;
  surfaceAscendSpeed: number;
  boostDurationSec: number;
  boostCooldownSec: number;
  boostStaminaDrainPerSec: number;
  boostKeyCodes: readonly string[];
}

export interface DiveMovementConfig {
  normalSpeed: number;
  maxSpeed: number;
  verticalSpeed: number;
  deepVerticalSpeed: number;
  conduitVerticalSpeed: number;
  accel: number;
  decel: number;
  turnSpeed: number;
  cameraDamp: number;
  turboMultiplier: number;
  boostDurationSec: number;
  boostCooldownSec: number;
  ascendKeyCodes: readonly string[];
  descendKeyCodes: readonly string[];
}

export interface HelicopterMovementConfig {
  normalSpeed: number;
  maxSpeed: number;
  accel: number;
  decel: number;
  climbSpeed: number;
  descendSpeed: number;
  turnSpeed: number;
  turboMultiplier: number;
  boostDurationSec: number;
  boostCooldownSec: number;
  stabilityDamp: number;
  pitchMaxRad: number;
  bankMaxRad: number;
  turboKeyCodes: readonly string[];
}

export interface SubmarineMovementConfig {
  cruisingSpeed: number;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  decel: number;
  turnSpeed: number;
  ascendSpeed: number;
  descendSpeed: number;
  deepVerticalSpeed: number;
  turboMultiplier: number;
  boostDurationSec: number;
  boostCooldownSec: number;
  turboKeyCodes: readonly string[];
  zoneSpeedMultipliers: {
    primordial: number;
    ocean: number;
    deepLake: number;
    primary: number;
    secondary: number;
    conduit: number;
  };
}

export interface BoatMovementConfig {
  normalSpeed: number;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  decel: number;
  turnSpeed: number;
  turboMultiplier: number;
  boostDurationSec: number;
  boostCooldownSec: number;
}

export interface GroundVehicleMovementConfig {
  normalSpeed: number;
  maxSpeed: number;
  accel: number;
  decel: number;
  turnSpeed: number;
}

export interface MovementConfigBundle {
  playerLand: LandMovementConfig;
  playerSwim: SwimMovementConfig;
  playerDive: DiveMovementConfig;
  helicopter: HelicopterMovementConfig;
  submarine: SubmarineMovementConfig;
  boat: BoatMovementConfig;
  groundVehicles: Record<'atv' | 'truck' | 'forklift' | 'excavator', GroundVehicleMovementConfig>;
  cameraFov: {
    baseDeg: number;
    sprintBoostDeg: number;
    swimBoostDeg: number;
    helicopterTurboDeg: number;
    submarineTurboDeg: number;
    dampRate: number;
  };
}

export const MOVEMENT_CONFIG: MovementConfigBundle = {
  playerLand: {
    walkSpeed: 6.2,
    runSpeed: 11.4,
    sprintSpeed: 18.6,
    crouchSpeed: 5.0,
    shieldSpeedMultiplier: 0.88,
    accel: 14.0,
    decel: 16.5,
    turnSpeed: 15.0,
    jumpVelocity: 11.4,
    sprintStaminaMax: 100,
    sprintStaminaDrainPerSec: 18.0,
    sprintStaminaRegenPerSec: 26.0,
    sprintStaminaRegenDelaySec: 0.55,
    minStaminaToStartSprint: 8.0,
    sprintKeyCodes: ['ShiftLeft', 'ShiftRight'],
    crouchKeyCodes: ['KeyC', 'ControlLeft', 'ControlRight'],
  },
  playerSwim: {
    normalSpeed: 10.6,
    fastSpeed: 15.4,
    boostMultiplier: 1.48,
    accel: 10.5,
    decel: 9.0,
    turnSpeed: 13.5,
    surfaceAscendSpeed: 8.4,
    boostDurationSec: 3.2,
    boostCooldownSec: 3.8,
    boostStaminaDrainPerSec: 14.0,
    boostKeyCodes: ['ShiftLeft', 'ShiftRight', 'KeyX'],
  },
  playerDive: {
    normalSpeed: 12.2,
    maxSpeed: 18.2,
    verticalSpeed: 13.2,
    deepVerticalSpeed: 24.0,
    conduitVerticalSpeed: 14.5,
    accel: 11.5,
    decel: 10.0,
    turnSpeed: 14.5,
    cameraDamp: 16.0,
    turboMultiplier: 1.52,
    boostDurationSec: 3.4,
    boostCooldownSec: 3.6,
    ascendKeyCodes: ['Space'],
    descendKeyCodes: ['KeyC', 'ControlLeft', 'ControlRight'],
  },
  helicopter: {
    normalSpeed: 48.0,
    maxSpeed: 64.0,
    accel: 6.8,
    decel: 5.6,
    climbSpeed: 28.0,
    descendSpeed: 26.0,
    turnSpeed: 2.8,
    turboMultiplier: 1.62,
    boostDurationSec: 4.5,
    boostCooldownSec: 6.0,
    stabilityDamp: 7.5,
    pitchMaxRad: 0.22,
    bankMaxRad: 0.24,
    turboKeyCodes: ['ShiftLeft', 'ShiftRight', 'KeyX'],
  },
  submarine: {
    cruisingSpeed: 28.0,
    maxSpeed: 38.0,
    reverseSpeed: 18.5,
    accel: 6.2,
    decel: 5.2,
    turnSpeed: 2.45,
    ascendSpeed: 19.5,
    descendSpeed: 21.0,
    deepVerticalSpeed: 36.0,
    turboMultiplier: 1.68,
    boostDurationSec: 4.8,
    boostCooldownSec: 6.2,
    turboKeyCodes: ['ShiftLeft', 'ShiftRight', 'KeyX'],
    zoneSpeedMultipliers: {
      primordial: 1.48,
      ocean: 1.22,
      deepLake: 1.15,
      primary: 1.0,
      secondary: 0.96,
      conduit: 1.1,
    },
  },
  boat: {
    normalSpeed: 24.5,
    maxSpeed: 36.0,
    reverseSpeed: 12.5,
    accel: 4.2,
    decel: 2.8,
    turnSpeed: 2.25,
    turboMultiplier: 1.45,
    boostDurationSec: 3.5,
    boostCooldownSec: 5.0,
  },
  groundVehicles: {
    atv: { normalSpeed: 24.0, maxSpeed: 34.0, accel: 8.5, decel: 9.0, turnSpeed: 3.2 },
    truck: { normalSpeed: 21.0, maxSpeed: 29.0, accel: 6.5, decel: 7.0, turnSpeed: 2.4 },
    forklift: { normalSpeed: 16.0, maxSpeed: 22.0, accel: 7.5, decel: 8.0, turnSpeed: 2.8 },
    excavator: { normalSpeed: 14.0, maxSpeed: 19.0, accel: 5.5, decel: 6.5, turnSpeed: 2.1 },
  },
  cameraFov: {
    baseDeg: 60,
    sprintBoostDeg: 4.5,
    swimBoostDeg: 5.5,
    helicopterTurboDeg: 7.5,
    submarineTurboDeg: 6.0,
    dampRate: 6.5,
  },
};

export interface TurboRuntimeState {
  active: boolean;
  timeRemainingSec: number;
  cooldownRemainingSec: number;
  energyPct: number; // 0..100 display meter
  blend: number; // 0..1 smooth activation/deactivation curve
}

export function createTurboState(): TurboRuntimeState {
  return {
    active: false,
    timeRemainingSec: 0,
    cooldownRemainingSec: 0,
    energyPct: 100,
    blend: 0,
  };
}

/**
 * Pure turbo state transition helper used for Swim Boost, Underwater Boost, Helicopter Turbo & Submarine Turbo.
 */
export function stepTurboState(
  state: TurboRuntimeState,
  dt: number,
  wantActivate: boolean,
  durationSec: number,
  cooldownSec: number,
  canOperate = true
): { started: boolean; ended: boolean; speedMultiplier: number } {
  let started = false;
  let ended = false;
  const safeDt = Math.max(0, Math.min(dt, 0.25));

  if (!canOperate) {
    if (state.active) {
      state.active = false;
      state.timeRemainingSec = 0;
      state.cooldownRemainingSec = Math.max(state.cooldownRemainingSec, cooldownSec * 0.4);
      ended = true;
    }
  } else if (state.active) {
    state.timeRemainingSec = Math.max(0, state.timeRemainingSec - safeDt);
    state.energyPct = durationSec > 0 ? Math.max(0, (state.timeRemainingSec / durationSec) * 100) : 0;
    if (state.timeRemainingSec <= 0) {
      state.active = false;
      state.cooldownRemainingSec = cooldownSec;
      state.energyPct = 0;
      ended = true;
    }
  } else if (state.cooldownRemainingSec > 0) {
    state.cooldownRemainingSec = Math.max(0, state.cooldownRemainingSec - safeDt);
    state.energyPct = cooldownSec > 0 ? Math.min(100, (1 - state.cooldownRemainingSec / cooldownSec) * 100) : 100;
  } else {
    state.energyPct = 100;
    if (wantActivate) {
      state.active = true;
      state.timeRemainingSec = durationSec;
      state.energyPct = 100;
      started = true;
    }
  }

  const targetBlend = state.active ? 1 : 0;
  const rate = state.active ? 9.5 : 5.5;
  state.blend += (targetBlend - state.blend) * (1 - Math.exp(-rate * safeDt));
  if (Math.abs(state.blend - targetBlend) < 0.002) state.blend = targetBlend;

  return { started, ended, speedMultiplier: state.blend };
}

export interface StaminaRuntimeState {
  value: number;
  regenDelayTimer: number;
  exhausted: boolean;
}

export function createStaminaState(max = MOVEMENT_CONFIG.playerLand.sprintStaminaMax): StaminaRuntimeState {
  return {
    value: max,
    regenDelayTimer: 0,
    exhausted: false,
  };
}

export function stepSprintStamina(
  stamina: StaminaRuntimeState,
  dt: number,
  wantSprint: boolean,
  isMoving: boolean,
  canMove: boolean,
  cfg: LandMovementConfig = MOVEMENT_CONFIG.playerLand,
  drainOverride?: number
): boolean {
  const safeDt = Math.max(0, Math.min(dt, 0.25));
  if (!canMove) {
    stamina.regenDelayTimer = Math.max(0, stamina.regenDelayTimer - safeDt);
    return false;
  }

  const canStart = !stamina.exhausted && stamina.value >= cfg.minStaminaToStartSprint;
  const canContinue = !stamina.exhausted && stamina.value > 0.25;
  const activeSprint = wantSprint && isMoving && (stamina.regenDelayTimer > 0 ? canContinue : canStart);

  if (activeSprint) {
    const drain = drainOverride ?? cfg.sprintStaminaDrainPerSec;
    stamina.value = Math.max(0, stamina.value - drain * safeDt);
    stamina.regenDelayTimer = cfg.sprintStaminaRegenDelaySec;
    if (stamina.value <= 0.1) {
      stamina.exhausted = true;
      return false;
    }
    return true;
  }

  if (stamina.regenDelayTimer > 0) {
    stamina.regenDelayTimer = Math.max(0, stamina.regenDelayTimer - safeDt);
  } else {
    stamina.value = Math.min(cfg.sprintStaminaMax, stamina.value + cfg.sprintStaminaRegenPerSec * safeDt);
    if (stamina.exhausted && stamina.value >= Math.max(cfg.minStaminaToStartSprint * 2.2, 18)) {
      stamina.exhausted = false;
    }
  }
  return false;
}

export function getSubmarineZoneSpeedMultiplier(zone: keyof SubmarineMovementConfig['zoneSpeedMultipliers']): number {
  return MOVEMENT_CONFIG.submarine.zoneSpeedMultipliers[zone];
}

export function dampScalar(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}
