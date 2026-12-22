import type { ToolId } from './types';

export type FirearmId = 'm4a1' | 'pistol' | 'minigun' | 'rpg';

export type AmmoCategory = 'ball_556' | 'pistol_9mm' | 'heavy_762' | 'rocket_he';

export type ImpactMaterial = 'concrete' | 'metal' | 'glass' | 'wood' | 'ground' | 'water';

export type ReloadPhase = 'ready' | 'mag_out' | 'mag_insert' | 'bolt_rack';

export type StartupStagePhase =
  | 'title_reveal'
  | 'aerial_flyover'
  | 'dam_tour'
  | 'final_transition'
  | 'complete';

export type FeedbackIntensity = 'subtle' | 'standard' | 'cinematic';

export interface AmmoCategorySpec {
  id: AmmoCategory;
  label: string;
  shortLabel: string;
  armorPenetration: number; // 0..1 fraction of damage bypassing armor mitigation
  velocityScale: number;
  tracerColorHex: number;
  casingEject: boolean;
}

export const AMMO_CATEGORIES: Record<AmmoCategory, AmmoCategorySpec> = {
  ball_556: {
    id: 'ball_556',
    label: '5.56mm Ball (SIM)',
    shortLabel: '5.56 SIM',
    armorPenetration: 0.62,
    velocityScale: 1.0,
    tracerColorHex: 0xfde047,
    casingEject: true,
  },
  pistol_9mm: {
    id: 'pistol_9mm',
    label: '9mm Tactical (SIM)',
    shortLabel: '9MM SIM',
    armorPenetration: 0.38,
    velocityScale: 0.85,
    tracerColorHex: 0xfef08a,
    casingEject: true,
  },
  heavy_762: {
    id: 'heavy_762',
    label: '7.62mm Link Belt (SIM)',
    shortLabel: '7.62 BELT',
    armorPenetration: 0.78,
    velocityScale: 1.08,
    tracerColorHex: 0xfbbf24,
    casingEject: true,
  },
  rocket_he: {
    id: 'rocket_he',
    label: 'HE Anti-Armor Fin (SIM)',
    shortLabel: 'HE-AT',
    armorPenetration: 1.0,
    velocityScale: 0.45,
    tracerColorHex: 0xf97316,
    casingEject: false,
  },
};

export interface WeaponCombatProfile {
  id: FirearmId;
  displayName: string;
  caliberLabel: string;
  ammoCategory: AmmoCategory;
  magCapacity: number;
  damage: number;
  fireRateSec: number;
  muzzleSpeed: number;
  reloadDurationSec: number;
  emptyReloadDurationSec: number;
  drawDurationSec: number;
  inspectDurationSec: number;
  reloadStyle: 'mag_drop_bolt' | 'slide_rack' | 'drum_latch' | 'warhead_tube';
  inspectStyle: 'tilt_check' | 'press_check' | 'rotor_spin' | 'tube_level';
  recoil: {
    amount: number;
    kickZ: number;
    pitchRad: number;
    yawJitterRad: number;
    rollRad: number;
    cameraPitchRad: number;
    weaponRecoverRate: number;
    cameraRecoverRate: number;
  };
  hipOffset: { x: number; y: number; z: number };
  adsOffset: { x: number; y: number; z: number };
  sprintOffset: { x: number; y: number; z: number; rotX: number; rotY: number; rotZ: number };
  audio: {
    bodyFreqHz: number;
    bodyEndHz: number;
    crackFreqHz: number;
    decaySec: number;
    volume: number;
    boltFreqHz: number;
  };
}

export const WEAPON_COMBAT_PROFILES: Record<FirearmId, WeaponCombatProfile> = {
  m4a1: {
    id: 'm4a1',
    displayName: 'M4A1 Tactical Carbine',
    caliberLabel: '5.56×45MM SIM',
    ammoCategory: 'ball_556',
    magCapacity: 30,
    damage: 32,
    fireRateSec: 0.12,
    muzzleSpeed: 98,
    reloadDurationSec: 1.15,
    emptyReloadDurationSec: 1.52,
    drawDurationSec: 0.34,
    inspectDurationSec: 1.65,
    reloadStyle: 'mag_drop_bolt',
    inspectStyle: 'tilt_check',
    recoil: {
      amount: 0.52,
      kickZ: 0.082,
      pitchRad: 0.13,
      yawJitterRad: 0.024,
      rollRad: 0.04,
      cameraPitchRad: 0.014,
      weaponRecoverRate: 14.5,
      cameraRecoverRate: 11.5,
    },
    hipOffset: { x: 0.27, y: -0.22, z: -0.54 },
    adsOffset: { x: 0.09, y: -0.165, z: -0.44 },
    sprintOffset: { x: 0.19, y: -0.28, z: -0.47, rotX: -0.28, rotY: 0.52, rotZ: 0.24 },
    audio: {
      bodyFreqHz: 195,
      bodyEndHz: 42,
      crackFreqHz: 2100,
      decaySec: 0.11,
      volume: 0.25,
      boltFreqHz: 690,
    },
  },
  pistol: {
    id: 'pistol',
    displayName: 'P-9 Tactical Sidearm',
    caliberLabel: '9×19MM SIM',
    ammoCategory: 'pistol_9mm',
    magCapacity: 18,
    damage: 24,
    fireRateSec: 0.24,
    muzzleSpeed: 84,
    reloadDurationSec: 0.92,
    emptyReloadDurationSec: 1.24,
    drawDurationSec: 0.22,
    inspectDurationSec: 1.35,
    reloadStyle: 'slide_rack',
    inspectStyle: 'press_check',
    recoil: {
      amount: 0.42,
      kickZ: 0.055,
      pitchRad: 0.18,
      yawJitterRad: 0.018,
      rollRad: 0.025,
      cameraPitchRad: 0.01,
      weaponRecoverRate: 18.0,
      cameraRecoverRate: 15.0,
    },
    hipOffset: { x: 0.23, y: -0.2, z: -0.44 },
    adsOffset: { x: 0.0, y: -0.155, z: -0.36 },
    sprintOffset: { x: 0.17, y: -0.25, z: -0.38, rotX: -0.38, rotY: 0.26, rotZ: 0.16 },
    audio: {
      bodyFreqHz: 260,
      bodyEndHz: 68,
      crackFreqHz: 2700,
      decaySec: 0.08,
      volume: 0.2,
      boltFreqHz: 940,
    },
  },
  minigun: {
    id: 'minigun',
    displayName: 'M134 Vulcan Rotary',
    caliberLabel: '7.62×51MM BELT',
    ammoCategory: 'heavy_762',
    magCapacity: 120,
    damage: 22,
    fireRateSec: 0.072,
    muzzleSpeed: 108,
    reloadDurationSec: 1.72,
    emptyReloadDurationSec: 2.08,
    drawDurationSec: 0.56,
    inspectDurationSec: 1.85,
    reloadStyle: 'drum_latch',
    inspectStyle: 'rotor_spin',
    recoil: {
      amount: 0.34,
      kickZ: 0.05,
      pitchRad: 0.075,
      yawJitterRad: 0.036,
      rollRad: 0.055,
      cameraPitchRad: 0.008,
      weaponRecoverRate: 12.0,
      cameraRecoverRate: 10.5,
    },
    hipOffset: { x: 0.3, y: -0.28, z: -0.56 },
    adsOffset: { x: 0.19, y: -0.23, z: -0.5 },
    sprintOffset: { x: 0.24, y: -0.35, z: -0.48, rotX: -0.2, rotY: 0.36, rotZ: 0.12 },
    audio: {
      bodyFreqHz: 148,
      bodyEndHz: 34,
      crackFreqHz: 1650,
      decaySec: 0.095,
      volume: 0.31,
      boltFreqHz: 420,
    },
  },
  rpg: {
    id: 'rpg',
    displayName: 'AT-7 Heavy Launcher',
    caliberLabel: 'HE-AT WARHEAD',
    ammoCategory: 'rocket_he',
    magCapacity: 6,
    damage: 98,
    fireRateSec: 0.88,
    muzzleSpeed: 44,
    reloadDurationSec: 1.55,
    emptyReloadDurationSec: 1.88,
    drawDurationSec: 0.52,
    inspectDurationSec: 1.7,
    reloadStyle: 'warhead_tube',
    inspectStyle: 'tube_level',
    recoil: {
      amount: 0.96,
      kickZ: 0.18,
      pitchRad: 0.28,
      yawJitterRad: 0.02,
      rollRad: 0.07,
      cameraPitchRad: 0.038,
      weaponRecoverRate: 7.5,
      cameraRecoverRate: 6.5,
    },
    hipOffset: { x: 0.31, y: -0.2, z: -0.52 },
    adsOffset: { x: 0.14, y: -0.155, z: -0.46 },
    sprintOffset: { x: 0.25, y: -0.29, z: -0.46, rotX: -0.34, rotY: 0.44, rotZ: 0.22 },
    audio: {
      bodyFreqHz: 96,
      bodyEndHz: 24,
      crackFreqHz: 860,
      decaySec: 0.26,
      volume: 0.4,
      boltFreqHz: 310,
    },
  },
};

export function isFirearmId(tool: ToolId): tool is FirearmId {
  return tool === 'm4a1' || tool === 'pistol' || tool === 'minigun' || tool === 'rpg';
}

export function getWeaponCombatProfile(tool: ToolId): WeaponCombatProfile {
  return isFirearmId(tool) ? WEAPON_COMBAT_PROFILES[tool] : WEAPON_COMBAT_PROFILES.m4a1;
}

export function getReloadPhase(progress01: number): ReloadPhase {
  if (progress01 <= 0 || progress01 >= 1) return 'ready';
  if (progress01 < 0.36) return 'mag_out';
  if (progress01 < 0.74) return 'mag_insert';
  return 'bolt_rack';
}

export function getFeedbackMultiplier(intensity: FeedbackIntensity): number {
  if (intensity === 'subtle') return 0.55;
  if (intensity === 'cinematic') return 1.3;
  return 1.0;
}

export interface UnifiedDamageInput {
  rawDamage: number;
  health: number;
  maxHealth: number;
  armor: number;
  shieldActive?: boolean;
  ammoCategory?: AmmoCategory;
}

export interface UnifiedDamageResult {
  healthDamage: number;
  armorDamage: number;
  remainingHealth: number;
  remainingArmor: number;
  armorBroken: boolean;
  hitKind: 'normal' | 'armor' | 'armor_break';
}

export function computeUnifiedCombatDamage(input: UnifiedDamageInput): UnifiedDamageResult {
  const shieldScale = input.shieldActive ? 0.35 : 1.0;
  const effectiveDamage = Math.max(0, input.rawDamage * shieldScale);
  const spec = input.ammoCategory ? AMMO_CATEGORIES[input.ammoCategory] : AMMO_CATEGORIES.ball_556;
  const currentArmor = Math.max(0, input.armor);
  const currentHealth = Math.max(0, input.health);

  if (currentArmor <= 0.01) {
    return {
      healthDamage: effectiveDamage,
      armorDamage: 0,
      remainingHealth: Math.max(0, currentHealth - effectiveDamage),
      remainingArmor: 0,
      armorBroken: false,
      hitKind: 'normal',
    };
  }

  // Armor absorbs a share inversely proportional to armor penetration
  const absorbFraction = Math.max(0.18, 0.75 - spec.armorPenetration * 0.48);
  const requestedArmorDmg = effectiveDamage * absorbFraction;
  const armorDamage = Math.min(currentArmor, requestedArmorDmg);
  const remainingArmor = Math.max(0, currentArmor - armorDamage);
  const overflow = Math.max(0, requestedArmorDmg - armorDamage);
  const healthDamage = Math.max(0, effectiveDamage * (1 - absorbFraction) + overflow);
  const remainingHealth = Math.max(0, Math.min(input.maxHealth, currentHealth - healthDamage));
  const armorBroken = currentArmor > 0.01 && remainingArmor <= 0.01;

  return {
    healthDamage: Number(healthDamage.toFixed(2)),
    armorDamage: Number(armorDamage.toFixed(2)),
    remainingHealth: Number(remainingHealth.toFixed(2)),
    remainingArmor: Number(remainingArmor.toFixed(2)),
    armorBroken,
    hitKind: armorBroken ? 'armor_break' : 'armor',
  };
}

export interface ImpactMaterialProfile {
  material: ImpactMaterial;
  colorHex: number;
  count: number;
  spreadSpeed: number;
  upBias: number;
  gravity: number;
  lifeSec: number;
  scale: number;
  audioFreqHz: number;
  audioDurSec: number;
}

export const IMPACT_MATERIAL_PROFILES: Record<ImpactMaterial, ImpactMaterialProfile> = {
  concrete: {
    material: 'concrete',
    colorHex: 0xcbd5e1,
    count: 10,
    spreadSpeed: 5.8,
    upBias: 2.2,
    gravity: 16.5,
    lifeSec: 0.42,
    scale: 1.15,
    audioFreqHz: 240,
    audioDurSec: 0.12,
  },
  metal: {
    material: 'metal',
    colorHex: 0xfef08a,
    count: 12,
    spreadSpeed: 10.5,
    upBias: 2.8,
    gravity: 14.0,
    lifeSec: 0.34,
    scale: 0.9,
    audioFreqHz: 1950,
    audioDurSec: 0.14,
  },
  glass: {
    material: 'glass',
    colorHex: 0x7dd3fc,
    count: 11,
    spreadSpeed: 7.4,
    upBias: 1.8,
    gravity: 15.0,
    lifeSec: 0.46,
    scale: 0.95,
    audioFreqHz: 3200,
    audioDurSec: 0.18,
  },
  wood: {
    material: 'wood',
    colorHex: 0xb45309,
    count: 9,
    spreadSpeed: 5.5,
    upBias: 2.5,
    gravity: 15.5,
    lifeSec: 0.48,
    scale: 1.05,
    audioFreqHz: 420,
    audioDurSec: 0.1,
  },
  ground: {
    material: 'ground',
    colorHex: 0xa8a29e,
    count: 10,
    spreadSpeed: 5.2,
    upBias: 3.0,
    gravity: 14.5,
    lifeSec: 0.5,
    scale: 1.25,
    audioFreqHz: 165,
    audioDurSec: 0.14,
  },
  water: {
    material: 'water',
    colorHex: 0xbae6fd,
    count: 12,
    spreadSpeed: 4.8,
    upBias: 4.6,
    gravity: 12.0,
    lifeSec: 0.48,
    scale: 1.2,
    audioFreqHz: 520,
    audioDurSec: 0.19,
  },
};

export const STARTUP_TIMELINE = {
  titleRevealEndSec: 0.85,
  aerialFlyoverEndSec: 4.2,
  damTourEndSec: 7.6,
  totalTourSec: 9.6,
} as const;

export interface StartupTourPose {
  stage: StartupStagePhase;
  label: string;
  progress01: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number
): [number, number, number] {
  return [lerpNum(a[0], b[0], t), lerpNum(a[1], b[1], t), lerpNum(a[2], b[2], t)];
}

/**
 * Evaluates the exact 3-stage startup camera tour using EXISTING dam world coordinates:
 * 1) Title Reveal (0.00 - 0.85s): Wide heroic reveal behind the metallic logo
 * 2) Complete Dam Cinematic Tour:
 *    - A. Aerial Flyover (0.85 - 4.20s): Elevated valley -> full twin-dam & reservoir sweep
 *    - B. Detailed Dam Tour (4.20 - 7.60s): Spillway chutes, Primary crest & Powerhouse close-up
 *    - C. Final Transition (7.60 - 9.60s): Smooth pull-back into the exact Main Menu orbit pose
 * 3) Main Menu (>= 9.60s): Seamless handoff with zero camera jump
 */
export function evaluateStartupTourCamera(elapsedSec: number): StartupTourPose {
  const t = Math.max(0, elapsedSec);
  const progress01 = Math.min(1, t / STARTUP_TIMELINE.totalTourSec);

  const p0: [number, number, number] = [-92, 96, -158];
  const l0: [number, number, number] = [-14, 42, -32];

  const p1: [number, number, number] = [56, 78, -96];
  const l1: [number, number, number] = [-12, 34, -26];

  const p2: [number, number, number] = [18, 28, 32];
  const l2: [number, number, number] = [-18, 19, -24];

  const p3: [number, number, number] = [-62, 26, 16];
  const l3: [number, number, number] = [-16, 20, -24];

  const pMenu: [number, number, number] = [-48, 34, 72];
  const lMenu: [number, number, number] = [-12, 24, -18];

  if (t < STARTUP_TIMELINE.titleRevealEndSec) {
    const k = easeInOutCubic(t / STARTUP_TIMELINE.titleRevealEndSec);
    return {
      stage: 'title_reveal',
      label: 'DAM DISASTER 2',
      progress01,
      camPos: lerpVec3([-102, 102, -172], p0, k),
      lookAt: l0,
      fov: lerpNum(62, 58, k),
    };
  }

  if (t < STARTUP_TIMELINE.aerialFlyoverEndSec) {
    const k = easeInOutCubic(
      (t - STARTUP_TIMELINE.titleRevealEndSec) /
        (STARTUP_TIMELINE.aerialFlyoverEndSec - STARTUP_TIMELINE.titleRevealEndSec)
    );
    return {
      stage: 'aerial_flyover',
      label: 'AERIAL FLYOVER · TWIN RESERVOIRS',
      progress01,
      camPos: lerpVec3(p0, p1, k),
      lookAt: lerpVec3(l0, l1, k),
      fov: lerpNum(58, 54, k),
    };
  }

  if (t < STARTUP_TIMELINE.damTourEndSec) {
    const sub =
      (t - STARTUP_TIMELINE.aerialFlyoverEndSec) /
      (STARTUP_TIMELINE.damTourEndSec - STARTUP_TIMELINE.aerialFlyoverEndSec);
    if (sub < 0.5) {
      const k = easeInOutCubic(sub * 2);
      return {
        stage: 'dam_tour',
        label: 'SPILLWAY CHUTES & POWERHOUSE',
        progress01,
        camPos: lerpVec3(p1, p2, k),
        lookAt: lerpVec3(l1, l2, k),
        fov: lerpNum(54, 48, k),
      };
    }
    const k = easeInOutCubic((sub - 0.5) * 2);
    return {
      stage: 'dam_tour',
      label: 'PRIMARY DAM CREST & INFRASTRUCTURE',
      progress01,
      camPos: lerpVec3(p2, p3, k),
      lookAt: lerpVec3(l2, l3, k),
      fov: lerpNum(48, 52, k),
    };
  }

  if (t < STARTUP_TIMELINE.totalTourSec) {
    const k = easeInOutCubic(
      (t - STARTUP_TIMELINE.damTourEndSec) /
        (STARTUP_TIMELINE.totalTourSec - STARTUP_TIMELINE.damTourEndSec)
    );
    return {
      stage: 'final_transition',
      label: 'APPROACHING COMMAND OVERVIEW',
      progress01,
      camPos: lerpVec3(p3, pMenu, k),
      lookAt: lerpVec3(l3, lMenu, k),
      fov: lerpNum(52, 60, k),
    };
  }

  return {
    stage: 'complete',
    label: 'READY',
    progress01: 1,
    camPos: pMenu,
    lookAt: lMenu,
    fov: 60,
  };
}
