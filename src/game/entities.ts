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
    barrelSpin?: number;
    muzzleFlash?: boolean;
  }
): void {
  // Update weapon recoil, reload tilt, rotary spin, and muzzle flash cleanly
  const recoil = weaponState?.recoil ?? 0;
  const reloadProg = weaponState?.reloadProgress ?? 0;
  const spin = weaponState?.barrelSpin ?? 0;
  const flash = Boolean(weaponState?.muzzleFlash);

  rig.toolRecoilGroup.position.z = -recoil * 0.18;
  rig.toolRecoilGroup.position.y = -Math.sin(reloadProg * Math.PI) * 0.16;
  rig.toolRecoilGroup.rotation.x = -recoil * 0.22 + Math.sin(reloadProg * Math.PI) * 0.52;
  rig.toolRecoilGroup.rotation.z = Math.sin(reloadProg * Math.PI) * 0.35;
  if (spin > 0.01) {
    rig.minigunRotorGroup.rotation.z += dt * spin * 28.0;
  }
  rig.muzzleFlashMesh.visible = flash;
  if (flash) {
    rig.muzzleFlashMesh.rotation.z += dt * 45.0;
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
    rig.body.rotation.x = THREE.MathUtils.damp(rig.body.rotation.x, 0.85, 10, dt);
    rig.body.position.y = THREE.MathUtils.damp(rig.body.position.y, -0.35, 10, dt);
    rig.walkPhase += dt * (4.5 + speedRatio * 5.5);
    const stroke = Math.sin(rig.walkPhase);
    const cosStroke = Math.cos(rig.walkPhase);
    rig.leftArm.rotation.x = -2.1 + stroke * 0.85;
    rig.rightArm.rotation.x = isAiming ? -1.45 : -2.1 - stroke * 0.85;
    rig.leftLeg.rotation.x = cosStroke * 0.55;
    rig.rightLeg.rotation.x = -cosStroke * 0.55;
    return;
  }

  rig.body.rotation.x = THREE.MathUtils.damp(rig.body.rotation.x, 0, 12, dt);
  rig.body.position.y = THREE.MathUtils.damp(rig.body.position.y, 0, 12, dt);

  if (speedRatio > 0.05) {
    rig.walkPhase += dt * (7.5 + speedRatio * 5.0);
    const s = Math.sin(rig.walkPhase) * 0.65 * Math.min(1, speedRatio);
    rig.leftLeg.rotation.x = s;
    rig.rightLeg.rotation.x = -s;
    rig.leftArm.rotation.x = -s * 0.7;
    if (!isAiming && swingTimer <= 0 && reloadProg <= 0) {
      rig.rightArm.rotation.x = s * 0.7;
    }
  } else {
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 12, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 12, dt);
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

export function createOutboardBoat(hullColor = 0x1e293b): THREE.Group {
  // Futuristic Hydrofoil Plasma Skimmer
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.28, metalness: 0.75 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.85 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.9,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.68, 5.4), hullMat);
  hull.position.y = 0.24;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.1, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.2, 1, 0.55);
  bow.position.set(0, 0.28, 3.4);
  boat.add(bow);

  // Side Hydrofoil Wings & Neon Rails
  for (const sx of [-1.42, 1.42]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 3.2), trimMat);
    fin.position.set(sx, 0.2, 0.2);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.6), cyanMat);
    rail.position.set(sx * 0.88, 0.62, 0.1);
    boat.add(fin, rail);
  }

  // Twin Ion Hydro-Jet Pods at stern
  for (const jx of [-0.58, 0.58]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.8, 12), trimMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(jx, 0.44, -2.85);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 10), cyanMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(jx, 0.44, -3.26);
    boat.add(pod, core);
  }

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

export function createHelicopter(): { group: THREE.Group; mainRotor: THREE.Group; tailRotor: THREE.Group } {
  // Futuristic Stealth Twin-Fan VTOL Osprey Gunship
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x162030, roughness: 0.28, metalness: 0.8 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.82,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.25, metalness: 0.9 });
  const neonMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 2.0 });

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.95, 5.4), bodyMat);
  cabin.castShadow = true;
  group.add(cabin);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 1.95), glassMat);
  cockpit.position.set(0, -0.08, 2.85);
  cockpit.rotation.x = 0.24;
  group.add(cockpit);

  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 5.2), bodyMat);
  tailBoom.position.set(0, 0.34, -4.7);
  group.add(tailBoom);

  for (const vx of [-0.65, 0.65]) {
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 1.05), bodyMat);
    vFin.position.set(vx, 1.0, -7.1);
    vFin.rotation.z = vx > 0 ? -0.32 : 0.32;
    group.add(vFin);
  }

  // Wing sponsons + glowing ducted lift nacelles
  const wing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.26, 1.45), bodyMat);
  wing.position.set(0, 0.72, 0.15);
  group.add(wing);

  for (const sx of [-2.9, 2.9]) {
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 18), metalMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(sx, 0.85, 0.15);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.05, 6, 16), neonMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, 0.85, 0.15);
    group.add(shroud, ring);
  }

  for (const sx of [-1.25, 1.25]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.8, 8), metalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, -1.5, 0.3);
    group.add(skid);
    for (const sz of [-1.0, 1.2]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), metalMat);
      strut.position.set(sx * 0.85, -1.12, sz);
      strut.rotation.z = sx > 0 ? -0.35 : 0.35;
      group.add(strut);
    }
  }

  // Top Coaxial Rotor + Illuminated Blade Tips
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.38, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.5, 12), metalMat);
  mainRotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 6.2), metalMat);
    blade.rotation.y = (i * Math.PI) / 2;
    blade.position.set(Math.sin(blade.rotation.y) * 3.1, 0.16, Math.cos(blade.rotation.y) * 3.1);
    mainRotor.add(blade);
  }
  group.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.28, 0.95, -7.2);
  for (let i = 0; i < 2; i++) {
    const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.14), neonMat);
    tBlade.rotation.x = (i * Math.PI) / 2;
    tailRotor.add(tBlade);
  }
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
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

