import * as THREE from 'three';
import { TeamRole } from './types';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  toolMesh: THREE.Group;
  toolRecoilGroup: THREE.Group;
  minigunRotorGroup: THREE.Group;
  muzzleFlashMesh: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  walkPhase: number;
}

const ROLE_PALETTE: Record<
  TeamRole,
  { shirt: number; pants: number; armor: number; glowColor: number; hatType: 'helmet' | 'cap' | 'tactical' | 'beanie' | 'pilot' }
> = {
  engineer: { shirt: 0x334155, pants: 0x1e293b, armor: 0x64748b, glowColor: 0xf59e0b, hatType: 'helmet' },
  operator: { shirt: 0x1e293b, pants: 0x0f172a, armor: 0x475569, glowColor: 0x00f0ff, hatType: 'cap' },
  security: { shirt: 0x0f172a, pants: 0x090d16, armor: 0x1e293b, glowColor: 0x3b82f6, hatType: 'tactical' },
  raider: { shirt: 0x18181b, pants: 0x09090b, armor: 0x27272a, glowColor: 0xf43f5e, hatType: 'beanie' },
  special_raider: { shirt: 0x064e3b, pants: 0x090d16, armor: 0x065f46, glowColor: 0x10b981, hatType: 'pilot' },
  oil_raider: { shirt: 0x451a03, pants: 0x1c1917, armor: 0x78350f, glowColor: 0xfacc15, hatType: 'tactical' },
  admin_dam: { shirt: 0x082f49, pants: 0x090d16, armor: 0x0284c7, glowColor: 0x00f0ff, hatType: 'cap' },
  admin_security: { shirt: 0x2e1065, pants: 0x09090b, armor: 0x581c87, glowColor: 0xc084fc, hatType: 'tactical' },
};

export function createCharacterRig(role: TeamRole): CharacterRig {
  const pal = ROLE_PALETTE[role];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const suitMat = new THREE.MeshStandardMaterial({ color: pal.shirt, roughness: 0.42, metalness: 0.55 });
  const armorMat = new THREE.MeshStandardMaterial({ color: pal.armor, roughness: 0.25, metalness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.48, metalness: 0.48 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.3, metalness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b111c, roughness: 0.25, metalness: 0.85 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: pal.glowColor,
    emissive: pal.glowColor,
    emissiveIntensity: 2.0,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Exosuit Torso + Composite Chest Plate & Glowing Spine Reactor Core
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.94, 0.46), suitMat);
  torso.position.y = 1.32;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.58, 0.52), armorMat);
  vest.position.y = 1.38;
  vest.castShadow = true;
  body.add(vest);

  const coreBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 8), glowMat);
  coreBadge.rotation.x = Math.PI / 2;
  coreBadge.position.set(0, 1.44, 0.02);
  body.add(coreBadge);

  // Servo Exosuit Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.21, 0.86, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.38), pantsMat);
  lLegMesh.position.y = -0.36;
  lLegMesh.castShadow = true;
  const lKnee = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.14, 0.42), armorMat);
  lKnee.position.set(0, -0.34, 0.02);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.46), bootMat);
  lBoot.position.set(0, -0.77, 0.04);
  leftLeg.add(lLegMesh, lKnee, lBoot);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.21, 0.86, 0);
  const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.38), pantsMat);
  rLegMesh.position.y = -0.36;
  rLegMesh.castShadow = true;
  const rKnee = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.14, 0.42), armorMat);
  rKnee.position.set(0, -0.34, 0.02);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.46), bootMat);
  rBoot.position.set(0, -0.77, 0.04);
  rightLeg.add(rLegMesh, rKnee, rBoot);
  body.add(rightLeg);

  // Cybernetic Helmet + Glowing Panoramic HUD Visor
  const head = new THREE.Group();
  head.position.set(0, 1.82, 0);
  const headMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.46, 14), armorMat);
  headMesh.position.y = 0.24;
  headMesh.castShadow = true;
  head.add(headMesh);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.2), glowMat);
  visor.position.set(0, 0.28, 0.21);
  head.add(visor);

  const crestFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.46), darkMat);
  crestFin.position.set(0, 0.5, -0.02);
  head.add(crestFin);
  body.add(head);

  // Left Arm + Hard-Light Energy Aegis Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 1.72, 0);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.28), suitMat);
  lSleeve.position.y = -0.28;
  lSleeve.castShadow = true;
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), armorMat);
  lPauldron.position.y = -0.02;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), bootMat);
  lHand.position.y = -0.66;
  leftArm.add(lSleeve, lPauldron, lHand);

  const shieldMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 1.32, 0.07),
    new THREE.MeshPhysicalMaterial({
      color: 0x00f0ff,
      emissive: 0x0284c7,
      emissiveIntensity: 1.45,
      roughness: 0.1,
      metalness: 0.3,
      transparent: true,
      opacity: 0.62,
    })
  );
  shieldMesh.position.set(-0.18, -0.35, 0.36);
  shieldMesh.visible = false;
  leftArm.add(shieldMesh);
  body.add(leftArm);

  // Right Arm + Gauss/Plasma Tool Mount
  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 1.72, 0);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.28), suitMat);
  rSleeve.position.y = -0.28;
  rSleeve.castShadow = true;
  const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), armorMat);
  rPauldron.position.y = -0.02;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), bootMat);
  rHand.position.y = -0.66;
  rightArm.add(rSleeve, rPauldron, rHand);

  const toolMesh = new THREE.Group();
  toolMesh.position.set(0, -0.64, 0.24);
  rightArm.add(toolMesh);

  const toolRecoilGroup = new THREE.Group();
  toolMesh.add(toolRecoilGroup);

  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.82), darkMat);
  gunBody.position.z = 0.24;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), darkMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.03, 0.74);
  const plasmaRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.72), glowMat);
  plasmaRail.position.set(0, 0.1, 0.42);
  toolRecoilGroup.add(gunBody, barrel, plasmaRail);

  const minigunRotorGroup = new THREE.Group();
  minigunRotorGroup.position.set(0, 0.03, 0.72);
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2;
    const subBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 6), armorMat);
    subBarrel.rotation.x = Math.PI / 2;
    subBarrel.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0);
    minigunRotorGroup.add(subBarrel);
  }
  toolRecoilGroup.add(minigunRotorGroup);

  const muzzleFlashMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.42, 6),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  muzzleFlashMesh.rotation.x = -Math.PI / 2;
  muzzleFlashMesh.position.set(0, 0.03, 1.15);
  muzzleFlashMesh.visible = false;
  toolRecoilGroup.add(muzzleFlashMesh);

  body.add(rightArm);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    toolMesh,
    toolRecoilGroup,
    minigunRotorGroup,
    muzzleFlashMesh,
    shieldMesh,
    walkPhase: Math.random() * Math.PI * 2,
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  speedRatio: number,
  dt: number,
  isAiming: boolean,
  swingTimer: number,
  isSwimming = false,
  isClimbingLadder = false,
  weaponState?: {
    recoil?: number;
    reloadProgress?: number;
    reloadStyle?: 'mag_drop_bolt' | 'slide_rack' | 'drum_latch' | 'warhead_tube';
    barrelSpin?: number;
    muzzleFlash?: boolean;
    inspectProgress?: number;
    switchProgress?: number;
  },
  locomotionState?: {
    isSprinting?: boolean;
    isCrouching?: boolean;
    isDiving?: boolean;
    isSwimBoosting?: boolean;
    hitReaction?: number;
    hitReactionDir?: number;
  }
): void {
  // Update weapon recoil, reload tilt, rotary spin, inspect, switch draw, and muzzle flash cleanly
  const recoil = weaponState?.recoil ?? 0;
  const reloadProg = weaponState?.reloadProgress ?? 0;
  const reloadStyle = weaponState?.reloadStyle ?? 'mag_drop_bolt';
  const spin = weaponState?.barrelSpin ?? 0;
  const flash = Boolean(weaponState?.muzzleFlash);
  const inspectProg = weaponState?.inspectProgress ?? 0;
  const switchProg = weaponState?.switchProgress ?? 0;
  const isSprinting = Boolean(locomotionState?.isSprinting);
  const isCrouching = Boolean(locomotionState?.isCrouching);
  const isDiving = Boolean(locomotionState?.isDiving);
  const isSwimBoosting = Boolean(locomotionState?.isSwimBoosting);
  const hitReact = Math.max(0, Math.min(1, locomotionState?.hitReaction ?? 0));
  const hitDir = locomotionState?.hitReactionDir ?? 1;

  const reloadSin = Math.sin(reloadProg * Math.PI);
  const inspectSin = inspectProg > 0 ? Math.sin(inspectProg * Math.PI) : 0;
  const drawDip = switchProg > 0 && switchProg < 1 ? (1 - switchProg) : 0;

  const stylePitch =
    reloadStyle === 'slide_rack' ? 0.36 : reloadStyle === 'drum_latch' ? 0.68 : reloadStyle === 'warhead_tube' ? 0.78 : 0.52;
  const styleRoll =
    reloadStyle === 'slide_rack' ? 0.22 : reloadStyle === 'drum_latch' ? -0.32 : reloadStyle === 'warhead_tube' ? 0.44 : 0.35;

  rig.toolRecoilGroup.position.z = -recoil * (reloadStyle === 'warhead_tube' ? 0.26 : 0.18);
  rig.toolRecoilGroup.position.y = -reloadSin * 0.16 - drawDip * 0.22 + inspectSin * 0.05;
  rig.toolRecoilGroup.rotation.x =
    -recoil * 0.22 + reloadSin * stylePitch - drawDip * 0.55 + inspectSin * 0.28;
  rig.toolRecoilGroup.rotation.z =
    reloadSin * styleRoll + inspectSin * 0.48 + hitReact * 0.18 * hitDir;
  if (spin > 0.01) {
    rig.minigunRotorGroup.rotation.z += dt * spin * 28.0;
  }
  rig.muzzleFlashMesh.visible = flash;
  if (flash) {
    rig.muzzleFlashMesh.rotation.z += dt * 45.0;
  }

  // Apply subtle upper-body stagger reaction when taking hits (never snaps or freezes)
  if (hitReact > 0.02) {
    rig.body.rotation.z = THREE.MathUtils.damp(rig.body.rotation.z, hitReact * 0.24 * hitDir, 18, dt);
    rig.body.rotation.x = THREE.MathUtils.damp(rig.body.rotation.x, -hitReact * 0.28, 18, dt);
  } else {
    rig.body.rotation.z = THREE.MathUtils.damp(rig.body.rotation.z, 0, 10, dt);
  }

  if (isClimbingLadder) {
    rig.body.rotation.x = THREE.MathUtils.damp(rig.body.rotation.x, -0.06, 12, dt);
    rig.body.position.y = THREE.MathUtils.damp(rig.body.position.y, 0.05, 12, dt);
    rig.walkPhase += dt * (2.5 + speedRatio * 7.5);
    const climb = Math.sin(rig.walkPhase);
    rig.leftArm.rotation.x = -2.05 + climb * 0.68;
    rig.rightArm.rotation.x = -2.05 - climb * 0.68;
    rig.leftLeg.rotation.x = -0.35 - climb * 0.52;
    rig.rightLeg.rotation.x = -0.35 + climb * 0.52;
    return;
  }

  if (isSwimming) {
    const targetPitch = isDiving ? (isSwimBoosting ? 1.24 : 1.1) : isSwimBoosting ? 1.02 : 0.85;
    const targetBodyY = isDiving ? -0.45 : -0.35;
    rig.body.rotation.x = THREE.MathUtils.damp(rig.body.rotation.x, targetPitch, 10, dt);
    rig.body.position.y = THREE.MathUtils.damp(rig.body.position.y, targetBodyY, 10, dt);
    const swimFreq = isSwimBoosting ? 9.5 + speedRatio * 9.5 : 4.8 + speedRatio * 6.2;
    rig.walkPhase += dt * swimFreq;
    const stroke = Math.sin(rig.walkPhase);
    const cosStroke = Math.cos(rig.walkPhase);
    const armAmp = isSwimBoosting ? 1.08 : 0.85;
    const kickAmp = isSwimBoosting ? 0.72 : 0.55;
    if (isDiving && isSwimBoosting) {
      // Streamlined hydro-glide dolphin kick
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -2.55, 12, dt);
      rig.rightArm.rotation.x = isAiming ? -1.45 : THREE.MathUtils.damp(rig.rightArm.rotation.x, -2.55, 12, dt);
      rig.leftLeg.rotation.x = cosStroke * kickAmp;
      rig.rightLeg.rotation.x = cosStroke * kickAmp * 0.92;
    } else {
      rig.leftArm.rotation.x = -2.1 + stroke * armAmp;
      rig.rightArm.rotation.x = isAiming ? -1.45 : -2.1 - stroke * armAmp;
      rig.leftLeg.rotation.x = cosStroke * kickAmp;
      rig.rightLeg.rotation.x = -cosStroke * kickAmp;
    }
    return;
  }

  const targetLean = isCrouching ? 0.28 : isSprinting && speedRatio > 0.2 ? 0.24 : 0;
  const baseBodyY = isCrouching ? -0.34 : 0;
  const sprintBob =
    isSprinting && speedRatio > 0.2
      ? Math.abs(Math.sin(rig.walkPhase)) * 0.08
      : speedRatio > 0.2
      ? Math.abs(Math.sin(rig.walkPhase)) * 0.03
      : 0;
  rig.body.rotation.x = THREE.MathUtils.damp(rig.body.rotation.x, targetLean, 12, dt);
  rig.body.position.y = THREE.MathUtils.damp(rig.body.position.y, baseBodyY + sprintBob, 14, dt);

  if (speedRatio > 0.05) {
    const strideFreq = isCrouching ? 5.6 + speedRatio * 3.8 : isSprinting ? 11.8 + speedRatio * 6.8 : 7.8 + speedRatio * 5.2;
    const strideAmp = isCrouching ? 0.42 : isSprinting ? 0.96 : 0.65;
    const armAmp = isCrouching ? 0.4 : isSprinting ? 1.05 : 0.72;
    rig.walkPhase += dt * strideFreq;
    const s = Math.sin(rig.walkPhase) * strideAmp * Math.min(1.15, speedRatio);
    rig.leftLeg.rotation.x = s + (isCrouching ? -0.25 : 0);
    rig.rightLeg.rotation.x = -s + (isCrouching ? -0.25 : 0);
    rig.leftArm.rotation.x = -Math.sin(rig.walkPhase) * armAmp * Math.min(1.15, speedRatio);
    if (!isAiming && swingTimer <= 0 && reloadProg <= 0) {
      rig.rightArm.rotation.x = Math.sin(rig.walkPhase) * armAmp * Math.min(1.15, speedRatio);
    }
  } else {
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, isCrouching ? -0.26 : 0, 12, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, isCrouching ? -0.26 : 0, 12, dt);
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 12, dt);
    if (!isAiming && swingTimer <= 0 && reloadProg <= 0) {
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0, 12, dt);
    }
  }

  if (reloadProg > 0) {
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.95 - Math.sin(reloadProg * Math.PI) * 0.45, 14, dt);
  } else if (swingTimer > 0) {
    rig.rightArm.rotation.x = -1.2 + Math.sin(swingTimer * 18) * 0.9;
  } else if (isAiming) {
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -1.45 - recoil * 0.14, 16, dt);
  }
}

export function createOutboardBoat(hullColor = 0x1e293b, accentColor = 0x00f0ff): THREE.Group {
  // High-Detail Twin-Outboard V-Hull Speed Boat
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.24, metalness: 0.72 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.25 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.86 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.92 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.72,
  });

  // Lower V-hull keel & deep chine hull
  const lowerKeel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.44, 5.2), hullMat);
  lowerKeel.position.set(0, 0.14, 0.05);
  lowerKeel.castShadow = true;
  lowerKeel.receiveShadow = true;
  boat.add(lowerKeel);

  const upperHull = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.54, 5.5), hullMat);
  upperHull.position.set(0, 0.44, -0.05);
  upperHull.castShadow = true;
  upperHull.receiveShadow = true;
  boat.add(upperHull);

  // Recessed nonslip deck & bow foredeck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.12, 4.9), deckMat);
  deck.position.set(0, 0.68, -0.05);
  deck.receiveShadow = true;
  boat.add(deck);

  // Flared pointed bow & stem cap
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.35, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.28, 1.0, 0.48);
  bow.position.set(0, 0.42, 3.65);
  bow.castShadow = true;
  boat.add(bow);

  const bowCap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.8), deckMat);
  bowCap.position.set(0, 0.69, 3.05);
  boat.add(bowCap);

  // Gunwale rub-rails & accent hull stripes
  for (const sx of [-1.34, 1.34]) {
    const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 4.8), trimMat);
    sponson.position.set(sx, 0.38, -0.1);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 4.95), accentMat);
    stripe.position.set(sx * 0.99, 0.66, 0.02);
    boat.add(sponson, stripe);
  }

  // Curved tinted windshield & helm console + steering wheel
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.72), trimMat);
  consoleBase.position.set(0, 0.95, 1.15);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 0.1), glassMat);
  windshield.position.set(0, 1.38, 1.32);
  windshield.rotation.x = -0.52;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), trimMat);
  wheelRim.position.set(0.45, 1.14, 0.78);
  wheelRim.rotation.x = -0.35;
  boat.add(consoleBase, windshield, wheelRim);

  // Twin bucket helm seats & aft lounge bench
  for (const sx of [-0.52, 0.52]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), seatMat);
    seatBase.position.set(sx, 0.84, 0.18);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.16), seatMat);
    seatBack.position.set(sx, 1.16, -0.05);
    boat.add(seatBase, seatBack);
  }
  const aftBench = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 0.72), seatMat);
  aftBench.position.set(0, 0.88, -1.75);
  const aftBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 0.18), trimMat);
  aftBack.position.set(0, 1.18, -2.08);
  boat.add(aftBench, aftBack);

  // Navigation Lights (Port Red, Starboard Green, Stern Mast White)
  const portLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  portLight.position.set(-1.12, 0.82, 2.25);
  const stbdLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  stbdLight.position.set(1.12, 0.82, 2.25);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.95, 6), trimMat);
  mastPole.position.set(0.88, 1.42, -2.42);
  const mastLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  mastLamp.position.set(0.88, 1.92, -2.42);
  boat.add(portLight, stbdLight, mastPole, mastLamp);

  // Twin Transom Outboard Motors + Spinning 3-Blade Propellers
  const props: THREE.Group[] = [];
  for (const jx of [-0.56, 0.56]) {
    const cowling = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.68), trimMat);
    cowling.position.set(jx, 0.92, -2.95);
    const cowlAccent = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.62), accentMat);
    cowlAccent.position.set(jx, 1.08, -2.95);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.28), hullMat);
    leg.position.set(jx, 0.34, -3.02);
    const propGroup = new THREE.Group();
    propGroup.position.set(jx, 0.04, -3.22);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.18, 8), brassMat);
    hub.rotation.x = Math.PI / 2;
    propGroup.add(hub);
    for (let bi = 0; bi < 3; bi++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.03), brassMat);
      blade.rotation.z = (bi * Math.PI * 2) / 3;
      blade.position.set(Math.sin(-blade.rotation.z) * 0.11, Math.cos(blade.rotation.z) * 0.11, -0.02);
      propGroup.add(blade);
    }
    props.push(propGroup);
    boat.add(cowling, cowlAccent, leg, propGroup);
  }

  // Pre-allocated Animated 3D Stern Wake V-Plume (zero-GC)
  const wakeGroup = new THREE.Group();
  wakeGroup.position.set(0, 0.04, -3.25);
  wakeGroup.visible = false;
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const wakeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 6.2), wakeMat);
  wakeLeft.position.set(-1.35, 0.02, -2.9);
  wakeLeft.rotation.y = 0.38;
  const wakeRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 6.2), wakeMat);
  wakeRight.position.set(1.35, 0.02, -2.9);
  wakeRight.rotation.y = -0.38;
  const wakeCenter = new THREE.Mesh(new THREE.ConeGeometry(0.85, 5.2, 8), wakeMat);
  wakeCenter.rotation.x = -Math.PI / 2;
  wakeCenter.scale.set(1.0, 1.0, 0.18);
  wakeCenter.position.set(0, 0.03, -2.6);
  wakeGroup.add(wakeLeft, wakeRight, wakeCenter);
  boat.add(wakeGroup);

  boat.userData.props = props;
  boat.userData.wakeGroup = wakeGroup;
  boat.userData.wakeMat = wakeMat;
  return boat;
}

export function createParachuteCanopy(): THREE.Group {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.7, roughness: 0.25, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  dome.position.y = 4.2;
  g.add(dome);
  const cordMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  for (const [cx, cz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.7, 4), cordMat);
    cord.position.set(cx * 0.55, 3.0, cz * 0.55);
    cord.rotation.z = cx > 0 ? -0.35 : 0.35;
    cord.rotation.x = cz > 0 ? 0.35 : -0.35;
    g.add(cord);
  }
  return g;
}

export interface CobraHelicopterRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  chinTurret: THREE.Group;
  gunBarrels: THREE.Group;
  muzzleFlash: THREE.Mesh;
  canopyGroup: THREE.Group;
  leftRocketPod: THREE.Group;
  rightRocketPod: THREE.Group;
  rotorNavLights: THREE.Mesh[];
  mfdScreens: THREE.Mesh[];
  turboFlames: THREE.Mesh[];
}

export function createCobraHelicopter(variant: 'primary' | 'secondary' = 'secondary'): CobraHelicopterRig {
  const group = new THREE.Group();
  const isPrimary = variant === 'primary';
  const accentHex = isPrimary ? 0x06b6d4 : 0xf59e0b;
  const hullHex = isPrimary ? 0x263242 : 0x2a3038;
  const trimHex = isPrimary ? 0x131d2b : 0x181c23;

  const hullMat = new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.34, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.44, metalness: 0.62 });
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x3f4c5e, roughness: 0.24, metalness: 0.88 });
  const matteCockpitMat = new THREE.MeshStandardMaterial({ color: 0x0b111c, roughness: 0.82, metalness: 0.15 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.78, metalness: 0.08 });
  const intakeDarkMat = new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.88, metalness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    roughness: 0.32,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.22,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.46,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const mfdScreenMat = new THREE.MeshBasicMaterial({ color: isPrimary ? 0x22d3ee : 0x34d399 });
  const rocketPodMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.68 });
  const warheadMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.55,
  });
  const exhaustGlowMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
  const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
  const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x22ff7a });
  const tipYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  // 1. Tubular Titanium Landing Skids & Crew Boarding Steps (bottom flush at y = 0.0)
  for (const sx of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 4.7, 10), gunmetalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx * 1.08, 0.07, 0.35);
    skid.castShadow = true;
    const skidTip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.068, 0.52, 8), gunmetalMat);
    skidTip.rotation.x = Math.PI / 2 - 0.48;
    skidTip.position.set(sx * 1.08, 0.18, 2.86);
    const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.95, 8), gunmetalMat);
    strutF.position.set(sx * 0.88, 0.48, 1.45);
    strutF.rotation.z = sx * 0.42;
    const strutR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.95, 8), gunmetalMat);
    strutR.position.set(sx * 0.88, 0.48, -0.95);
    strutR.rotation.z = sx * 0.42;
    const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.55), accentMat);
    stepBar.position.set(sx * 0.94, 0.52, 1.95);
    group.add(skid, skidTip, strutF, strutR, stepBar);
  }

  // 2. Narrow Tandem Armored Cobra Fuselage & Nose Sensor Fairing
  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.72, 4.55), hullMat);
  lowerHull.position.set(0, 1.12, 0.15);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  group.add(lowerHull);

  // Side cheek sponsons (avionics + ammo bays)
  for (const sx of [-1, 1]) {
    const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 3.65), trimMat);
    sponson.position.set(sx * 0.68, 1.12, 0.3);
    sponson.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 2.8), accentMat);
    stripe.position.set(sx * 0.85, 1.18, 0.25);
    group.add(sponson, stripe);
  }

  // Tapered Forward Nose + FLIR / Target Acquisition Turret Ball
  const noseBody = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.56, 1.58), hullMat);
  noseBody.position.set(0, 1.06, 3.12);
  noseBody.rotation.x = 0.12;
  noseBody.castShadow = true;
  const noseTip = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.72, 10), trimMat);
  noseTip.rotation.x = Math.PI / 2;
  noseTip.position.set(0, 1.02, 4.1);
  const flirBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), gunmetalMat);
  flirBall.position.set(0, 1.18, 4.42);
  const flirLens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), mfdScreenMat);
  flirLens.rotation.x = Math.PI / 2;
  flirLens.position.set(0, 1.18, 4.64);
  group.add(noseBody, noseTip, flirBall, flirLens);

  // 3. Explorable Dual Stepped Tandem Cockpit Interior (Front Gunner + Elevated Rear Pilot)
  const cockpitTub = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 3.15), matteCockpitMat);
  cockpitTub.position.set(0, 1.44, 1.65);
  group.add(cockpitTub);

  const mfdScreens: THREE.Mesh[] = [];
  const seatConfigs: Array<{ z: number; y: number; label: string }> = [
    { z: 2.35, y: 1.56, label: 'gunner' },
    { z: 1.02, y: 1.78, label: 'pilot' },
  ];
  for (const sc of seatConfigs) {
    const seatPan = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.52), cushionMat);
    seatPan.position.set(0, sc.y, sc.z);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.12), cushionMat);
    seatBack.position.set(0, sc.y + 0.34, sc.z - 0.24);
    seatBack.rotation.x = -0.14;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.14), trimMat);
    headrest.position.set(0, sc.y + 0.72, sc.z - 0.28);
    // Cyclic Stick & Side Collective
    const cyclicBase = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 6), gunmetalMat);
    cyclicBase.position.set(0, sc.y + 0.16, sc.z + 0.28);
    cyclicBase.rotation.x = -0.2;
    const collective = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.38), gunmetalMat);
    collective.position.set(-0.34, sc.y + 0.1, sc.z + 0.06);
    collective.rotation.x = 0.28;
    // Glare Shield + Dual Glowing Multi-Function Displays (MFDs)
    const glareDash = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.32), trimMat);
    glareDash.position.set(0, sc.y + 0.26, sc.z + 0.52);
    for (const mx of [-0.18, 0.18]) {
      const mfdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.17, 0.04), gunmetalMat);
      mfdBezel.position.set(mx, sc.y + 0.29, sc.z + 0.36);
      const mfdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.13), mfdScreenMat);
      mfdFace.position.set(mx, sc.y + 0.29, sc.z + 0.335);
      mfdFace.rotation.y = Math.PI;
      group.add(mfdBezel, mfdFace);
      mfdScreens.push(mfdFace);
    }
    const hudGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.02), glassMat);
    hudGlass.position.set(0, sc.y + 0.48, sc.z + 0.48);
    hudGlass.rotation.x = -0.45;
    group.add(seatPan, seatBack, headrest, cyclicBase, collective, glareDash, hudGlass);
  }
  const centerBulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.14), trimMat);
  centerBulkhead.position.set(0, 1.82, 1.66);
  group.add(centerBulkhead);

  // 4. Openable Articulated Gull-Wing Tandem Canopy (hinged on Starboard shoulder)
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0.48, 2.02, 1.85);
  const canopyOffset = new THREE.Group();
  canopyOffset.position.set(-0.48, -2.02, -1.85);

  const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 0.85), glassMat);
  frontWindshield.position.set(0, 2.02, 2.66);
  frontWindshield.rotation.x = 0.55;
  const upperCanopyRoof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 2.15), trimMat);
  upperCanopyRoof.position.set(0, 2.38, 1.48);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 0.65), glassMat);
  rearGlass.position.set(0, 2.12, 0.45);
  rearGlass.rotation.x = -0.42;
  canopyOffset.add(frontWindshield, upperCanopyRoof, rearGlass);
  for (const cx of [-0.46, 0.46]) {
    const sideGlazing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 2.25), glassMat);
    sideGlazing.position.set(cx, 2.08, 1.52);
    const frameStrut = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.52, 0.09), trimMat);
    frameStrut.position.set(cx, 2.08, 1.66);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.3), trimMat);
    topRail.position.set(cx, 2.34, 1.5);
    canopyOffset.add(sideGlazing, frameStrut, topRail);
  }
  canopyGroup.add(canopyOffset);
  group.add(canopyGroup);

  // 5. Twin Turboshaft Engine Nacelles, Doghouse Fairing & IR-Suppressed Exhausts
  const doghouse = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 2.75), hullMat);
  doghouse.position.set(0, 2.02, -0.58);
  doghouse.castShadow = true;
  group.add(doghouse);

  const turboFlames: THREE.Mesh[] = [];
  const turboFlameMat = new THREE.MeshBasicMaterial({
    color: isPrimary ? 0x38bdf8 : 0xfbbf24,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const turboFlameGeo = new THREE.ConeGeometry(0.24, 2.2, 10, 1, true);
  turboFlameGeo.rotateX(-Math.PI / 2);
  for (const sx of [-1, 1]) {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 2.45, 10), trimMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(sx * 0.62, 1.88, -0.75);
    nacelle.castShadow = true;
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10), intakeDarkMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(sx * 0.62, 1.88, 0.52);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.62, 10), gunmetalMat);
    exhaust.rotation.x = Math.PI / 2 - 0.18;
    exhaust.position.set(sx * 0.66, 1.92, -2.18);
    const exhaustInner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8), exhaustGlowMat);
    exhaustInner.rotation.x = Math.PI / 2 - 0.18;
    exhaustInner.position.set(sx * 0.66, 1.95, -2.42);
    const flame = new THREE.Mesh(turboFlameGeo, turboFlameMat);
    flame.position.set(sx * 0.66, 1.98, -3.55);
    flame.visible = false;
    turboFlames.push(flame);
    group.add(nacelle, intake, exhaust, exhaustInner, flame);
  }

  // 6. Articulated M197 20mm 3-Barrel Chin Gatling Turret + Muzzle Flash
  const chinTurret = new THREE.Group();
  chinTurret.position.set(0, 0.66, 3.45);
  const turretMount = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.26, 10), trimMat);
  turretMount.position.set(0, 0.08, 0);
  const turretBreech = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.62), gunmetalMat);
  turretBreech.position.set(0, -0.05, 0.12);
  const gunBarrels = new THREE.Group();
  gunBarrels.position.set(0, -0.06, 0.42);
  for (let b = 0; b < 3; b++) {
    const ang = (b * Math.PI * 2) / 3;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.15, 6), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(Math.cos(ang) * 0.052, Math.sin(ang) * 0.052, 0.55);
    gunBarrels.add(barrel);
  }
  const clampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 8), trimMat);
  clampCollar.rotation.x = Math.PI / 2;
  clampCollar.position.set(0, 0, 0.92);
  gunBarrels.add(clampCollar);

  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), flashMat);
  muzzleFlash.scale.set(0.75, 0.75, 1.9);
  muzzleFlash.position.set(0, -0.06, 1.72);
  muzzleFlash.visible = false;
  chinTurret.add(turretMount, turretBreech, gunBarrels, muzzleFlash);
  group.add(chinTurret);

  // 7. Swept Stub Wings, Navigation Beacons & Twin 7-Tube Hydra-70 RPG Rocket Pods
  const buildRocketPod = (side: -1 | 1): THREE.Group => {
    const pod = new THREE.Group();
    pod.position.set(side * 1.62, 1.02, 0.35);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.92), trimMat);
    pylon.position.set(0, 0.22, 0);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.88, 12), rocketPodMat);
    canister.rotation.x = Math.PI / 2;
    canister.castShadow = true;
    const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 8, 14), accentMat);
    noseRing.position.set(0, 0, 0.94);
    pod.add(pylon, canister, noseRing);

    const tubeOffsets: Array<[number, number]> = [[0, 0]];
    for (let t = 0; t < 6; t++) {
      const ang = (t * Math.PI) / 3;
      tubeOffsets.push([Math.cos(ang) * 0.135, Math.sin(ang) * 0.135]);
    }
    for (const [tx, ty] of tubeOffsets) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 8), intakeDarkMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(tx, ty, 0.92);
      const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.15, 7), warheadMat);
      warhead.rotation.x = Math.PI / 2;
      warhead.position.set(tx, ty, 1.02);
      pod.add(tube, warhead);
    }
    return pod;
  };

  const rotorNavLights: THREE.Mesh[] = [];
  for (const sx of [-1, 1] as const) {
    const stubWing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.12), hullMat);
    stubWing.position.set(sx * 1.48, 1.32, 0.18);
    stubWing.rotation.z = -sx * 0.06;
    stubWing.castShadow = true;
    const wingTipRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 1.75), trimMat);
    wingTipRail.position.set(sx * 2.38, 1.27, 0.18);
    const navLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      sx < 0 ? navRedMat : navGreenMat
    );
    navLight.position.set(sx * 2.42, 1.32, 0.98);
    rotorNavLights.push(navLight);
    group.add(stubWing, wingTipRail, navLight);
  }
  const leftRocketPod = buildRocketPod(-1);
  const rightRocketPod = buildRocketPod(1);
  group.add(leftRocketPod, rightRocketPod);

  // 8. Tapered Cobra Tail Boom, Horizontal Stabilizers & Swept Vertical Fin
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 4.95), hullMat);
  tailBoom.position.set(0, 1.56, -4.35);
  tailBoom.castShadow = true;
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.1, 0.72), trimMat);
  hStab.position.set(0, 1.62, -5.85);
  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.78, 1.05), hullMat);
  vFin.position.set(0, 2.35, -6.95);
  vFin.rotation.x = -0.34;
  vFin.castShadow = true;
  const vFinStripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.92), accentMat);
  vFinStripe.position.set(0, 2.95, -7.12);
  vFinStripe.rotation.x = -0.34;
  const tailBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), navRedMat);
  tailBeacon.position.set(0, 3.24, -7.25);
  rotorNavLights.push(tailBeacon);
  group.add(tailBoom, hStab, vFin, vFinStripe, tailBeacon);

  // 9. Four-Blade Composite Main Rotor & Canted Tail Rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.66, 0.05);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 10), gunmetalMat);
  mast.position.y = -0.14;
  const rotorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 12), trimMat);
  mainRotor.add(mast, rotorHead);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI) / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.042, 4.75), trimMat);
    blade.position.set(0, 0.08, 2.48);
    blade.castShadow = true;
    const tipBand = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.048, 0.28), tipYellowMat);
    tipBand.position.set(0, 0.08, 4.72);
    arm.add(blade, tipBand);
    mainRotor.add(arm);
  }
  group.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(-0.26, 2.52, -7.12);
  const tHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 8), gunmetalMat);
  tHub.rotation.z = Math.PI / 2;
  tailRotor.add(tHub);
  for (let i = 0; i < 4; i++) {
    const tArm = new THREE.Group();
    tArm.rotation.x = (i * Math.PI) / 2;
    const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.84, 0.14), trimMat);
    tBlade.position.set(0, 0.44, 0);
    const tTip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.145), tipYellowMat);
    tTip.position.set(0, 0.8, 0);
    tArm.add(tBlade, tTip);
    tailRotor.add(tArm);
  }
  group.add(tailRotor);

  return {
    group,
    mainRotor,
    tailRotor,
    chinTurret,
    gunBarrels,
    muzzleFlash,
    canopyGroup,
    leftRocketPod,
    rightRocketPod,
    rotorNavLights,
    mfdScreens,
    turboFlames,
  };
}

export function createHelicopter(): CobraHelicopterRig {
  return createCobraHelicopter('secondary');
}

export function createVehicle(type: 'suv' | 'van' | 'box_truck' | 'humvee' | 'atv' | 'tank'): THREE.Group {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.72, metalness: 0.22 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.5 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x162030, roughness: 0.3, metalness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x082f49, emissiveIntensity: 0.5, roughness: 0.08, metalness: 0.25, clearcoat: 1 });

  if (type === 'tank') {
    // Futuristic Hover-Railgun MBT
    const stealthArmor = new THREE.MeshStandardMaterial({ color: 0x1b2636, roughness: 0.28, metalness: 0.85 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.05, 6.0), stealthArmor);
    hull.position.y = 0.98;
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);

    // Dual Hover Thruster Skirts + glowing grav-pads
    for (const tx of [-1.58, 1.58]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.75, 5.9), darkMetalMat);
      skirt.position.set(tx, 0.62, 0);
      skirt.castShadow = true;
      const glowPod = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 5.4), rimMat);
      glowPod.position.set(tx, 0.24, 0);
      g.add(skirt, glowPod);
    }

    const turret = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 2.9), stealthArmor);
    turret.position.set(0, 1.92, -0.2);
    turret.castShadow = true;
    g.add(turret);

    const railBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 4.4), darkMetalMat);
    railBarrel.position.set(0, 1.96, 2.7);
    const coilStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 4.1), rimMat);
    coilStrip.position.set(0, 2.11, 2.7);
    g.add(railBarrel, coilStrip);
    return g;
  }

  if (type === 'atv') {
    // Mag-Quad Cyber Recon Bike
    const atvMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.8 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 2.2), atvMat);
    body.position.y = 0.72;
    body.castShadow = true;
    g.add(body);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.9), seatMat);
    seat.position.set(0, 1.0, -0.2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), rimMat);
    bar.position.set(0, 1.2, 0.65);
    g.add(seat, bar);
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const glowRimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12);
    glowRimGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.68, 0.68]) {
      for (const wz of [-0.74, 0.74]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(wx, 0.36, wz);
        w.castShadow = true;
        const r = new THREE.Mesh(glowRimGeo, rimMat);
        r.position.set(wx, 0.36, wz);
        g.add(w, r);
      }
    }
    return g;
  }

  const bodyColor =
    type === 'humvee'
      ? 0x1e293b
      : type === 'suv'
      ? 0x0f172a
      : type === 'van'
      ? 0x0c4a6e
      : 0x334155;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.28,
    metalness: 0.78,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.02, 5.1), bodyMat);
  chassis.position.y = 0.88;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, type === 'box_truck' ? 2.1 : 0.88, type === 'box_truck' ? 3.2 : 2.85),
    bodyMat
  );
  cabin.position.set(0, type === 'box_truck' ? 2.1 : 1.78, type === 'box_truck' ? -0.6 : -0.2);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.68, 0.14), glassMat);
  windshield.position.set(0, 1.74, type === 'box_truck' ? 1.85 : 1.22);
  g.add(windshield);

  // Cyan Lightblade Bumper + Roof Lightbar
  const bumperGlow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.14), rimMat);
  bumperGlow.position.set(0, 0.82, 2.58);
  g.add(bumperGlow);

  if (type === 'humvee') {
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.3, 12), darkMetalMat);
    cupola.position.set(0, 2.38, -0.35);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.6, 0.18), darkMetalMat);
    guard.position.set(0, 1.0, 2.58);
    g.add(cupola, guard);
  } else {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.14, 0.28),
      new THREE.MeshStandardMaterial({
        color: type === 'suv' ? 0x00f0ff : 0x38bdf8,
        emissive: type === 'suv' ? 0x00f0ff : 0x0284c7,
        emissiveIntensity: 1.8,
      })
    );
    bar.position.set(0, 2.28, 0.15);
    g.add(bar);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.39, 10);
  rimGeo.rotateZ(Math.PI / 2);
  for (const wx of [-1.2, 1.2]) {
    for (const wz of [-1.52, 1.52]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.46, wz);
      wheel.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(wx, 0.46, wz);
      g.add(wheel, rim);
    }
  }

  return g;
}

