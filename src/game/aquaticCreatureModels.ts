import * as THREE from 'three';
import { AquaticCreatureSpec } from './aquaticCreatureRegistry';
import type { CreatureAnimationStyle } from './creatureCombatProfiles';

export interface AquaticCreatureRig {
  spec: AquaticCreatureSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  jawPivot?: THREE.Group;
  leftPectoral?: THREE.Object3D;
  rightPectoral?: THREE.Object3D;
  tailSegments: THREE.Object3D[];
  twinTailLeft?: THREE.Object3D;
  twinTailRight?: THREE.Object3D;
  barbels: THREE.Object3D[];
  bioMaterials: THREE.MeshStandardMaterial[];
  siltCloudMesh?: THREE.Mesh;
  pressureRingMesh?: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds realistic multi-part articulated 3D creature rigs tailored to each of the 12 morphologies
 * and individual distinguishing features of all 40 named creatures.
 */
export function buildAquaticCreatureRig(spec: AquaticCreatureSpec): AquaticCreatureRig {
  const root = new THREE.Group();
  root.name = `creature_${spec.id}_${spec.codeName}`;

  const bodyPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  root.add(bodyPivot);
  bodyPivot.add(headPivot);

  const tailSegments: THREE.Object3D[] = [];
  const barbels: THREE.Object3D[] = [];
  const bioMaterials: THREE.MeshStandardMaterial[] = [];
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };

  // Visual world scale tuned carefully per zone so 46-70m Deep Lake lurkers feel colossal,
  // 26-35m Primary Reservoir titans read imposingly, and 2.6-4m Secondary hunters read sleek & compact.
  const worldLength =
    spec.ecosystemZone === 'deep_lake'
      ? spec.lengthMeters * 0.42
      : spec.ecosystemZone === 'primary_reservoir'
      ? spec.lengthMeters * 0.36
      : spec.lengthMeters * 1.0;

  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.primaryColorHex,
      roughness: spec.roughness,
      metalness: spec.metalness,
      transparent: spec.opacity !== undefined && spec.opacity < 0.99,
      opacity: spec.opacity ?? 1.0,
      envMapIntensity: spec.roughness < 0.25 ? 1.55 : 0.95,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.secondaryColorHex,
      roughness: Math.min(0.95, spec.roughness + 0.06),
      metalness: Math.max(0.02, spec.metalness * 0.65),
      transparent: spec.opacity !== undefined && spec.opacity < 0.99,
      opacity: spec.opacity !== undefined ? Math.min(1, spec.opacity + 0.05) : 1.0,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.accentColorHex,
      roughness: Math.max(0.18, spec.roughness - 0.14),
      metalness: Math.min(0.85, spec.metalness + 0.12),
    })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.bioluminescentColorHex ?? 0x0f172a,
      emissive: spec.bioluminescentColorHex ?? 0x1e293b,
      emissiveIntensity: spec.bioluminescentColorHex ? 1.35 : 0.25,
      roughness: 0.12,
      metalness: 0.2,
    })
  );
  if (spec.bioluminescentColorHex) {
    bioMaterials.push(eyeMat);
  }

  let jawPivot: THREE.Group | undefined;
  let leftPectoral: THREE.Object3D | undefined;
  let rightPectoral: THREE.Object3D | undefined;
  let twinTailLeft: THREE.Object3D | undefined;
  let twinTailRight: THREE.Object3D | undefined;
  let siltCloudMesh: THREE.Mesh | undefined;
  let pressureRingMesh: THREE.Mesh | undefined;

  const isRay = spec.morphology === 'silt_ray' || spec.morphology === 'manta_titan';
  const isSerpent =
    spec.morphology === 'bio_serpent' ||
    spec.morphology === 'iron_coiler' ||
    spec.morphology === 'twin_tail_eel';
  const isLittoral = spec.morphology === 'littoral_hunter';

  // Core silhouette dimensions derived from worldLength (creature faces +Z)
  const bodyRadius = isSerpent
    ? worldLength * 0.068
    : isRay
    ? worldLength * 0.055
    : isLittoral
    ? worldLength * 0.13
    : worldLength * 0.125;
  const torsoLen = isSerpent ? worldLength * 0.34 : isRay ? worldLength * 0.42 : worldLength * 0.48;

  // --- MAIN TORSO ---
  const torsoGeo = trackGeo(new THREE.SphereGeometry(bodyRadius, 14, 10));
  if (isRay) {
    torsoGeo.scale(2.8, 0.42, 1.45);
  } else if (isSerpent) {
    torsoGeo.scale(0.88, 0.85, (torsoLen / bodyRadius) * 0.56);
  } else if (spec.morphology === 'trench_behemoth') {
    torsoGeo.scale(1.22, 0.96, (torsoLen / bodyRadius) * 0.58);
  } else {
    torsoGeo.scale(1.02, 0.86, (torsoLen / bodyRadius) * 0.58);
  }
  const torso = new THREE.Mesh(torsoGeo, primaryMat);
  torso.castShadow = !isSerpent;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Ventral pale belly / armored keel
  const bellyGeo = trackGeo(new THREE.SphereGeometry(bodyRadius * 0.88, 12, 8));
  if (isRay) {
    bellyGeo.scale(2.45, 0.3, 1.2);
  } else {
    bellyGeo.scale(0.86, 0.55, (torsoLen / bodyRadius) * 0.5);
  }
  const belly = new THREE.Mesh(bellyGeo, secondaryMat);
  belly.position.set(0, -bodyRadius * 0.36, 0);
  bodyPivot.add(belly);

  // --- HEAD ---
  headPivot.position.set(0, 0, torsoLen * 0.44);
  const snoutLen =
    spec.codeName === 'DART'
      ? bodyRadius * 2.5
      : spec.codeName === 'VAELGOR'
      ? bodyRadius * 1.15
      : isLittoral
      ? bodyRadius * 1.75
      : bodyRadius * 1.45;

  const headGeo = trackGeo(new THREE.SphereGeometry(bodyRadius * 0.86, 12, 10));
  if (spec.codeName === 'VAELGOR') {
    // Blunt battering-ram snout
    headGeo.scale(1.18, 0.88, 1.15);
  } else if (spec.codeName === 'DURNAK') {
    // Disproportionately wide gaping head
    headGeo.scale(1.42, 0.96, 1.25);
  } else if (spec.codeName === 'DART') {
    headGeo.scale(0.62, 0.52, 2.15);
  } else if (isRay) {
    headGeo.scale(1.35, 0.42, 1.0);
  } else {
    headGeo.scale(0.9, 0.72, snoutLen / Math.max(0.1, bodyRadius));
  }
  const headMesh = new THREE.Mesh(headGeo, primaryMat);
  headMesh.position.set(0, bodyRadius * 0.04, snoutLen * 0.35);
  headPivot.add(headMesh);

  // Articulated lower jaw (prominent on Durnak, Grim, Kael, littoral hunters & titans)
  jawPivot = new THREE.Group();
  jawPivot.position.set(0, -bodyRadius * 0.22, snoutLen * 0.1);
  const jawGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * (spec.codeName === 'DURNAK' ? 2.1 : 1.08), bodyRadius * 0.3, snoutLen * 0.95));
  const jawMesh = new THREE.Mesh(jawGeo, secondaryMat);
  jawMesh.position.set(0, -bodyRadius * 0.08, snoutLen * 0.42);
  jawPivot.add(jawMesh);

  if (
    spec.codeName === 'DURNAK' ||
    spec.codeName === 'GRIM' ||
    spec.codeName === 'KAEL' ||
    isLittoral
  ) {
    const toothCount = spec.codeName === 'DURNAK' ? 10 : 6;
    const toothGeo = trackGeo(new THREE.ConeGeometry(bodyRadius * 0.075, bodyRadius * (spec.codeName === 'DURNAK' ? 0.38 : 0.24), 5));
    for (let t = 0; t < toothCount; t++) {
      const side = t % 2 === 0 ? -1 : 1;
      const frac = Math.floor(t / 2) / Math.max(1, toothCount / 2 - 1);
      const tooth = new THREE.Mesh(toothGeo, accentMat);
      tooth.position.set(
        side * bodyRadius * (spec.codeName === 'DURNAK' ? 0.78 : 0.42),
        bodyRadius * 0.12,
        snoutLen * (0.28 + frac * 0.56)
      );
      tooth.rotation.z = side * 0.25;
      jawPivot.add(tooth);
    }
  }
  headPivot.add(jawPivot);

  // Eyes (6 luminous milky-white eyes for Nyxara, right-eye scar for Makoa)
  const eyeGeo = trackGeo(new THREE.SphereGeometry(bodyRadius * (spec.codeName === 'NYXARA' ? 0.2 : 0.13), 8, 8));
  if (spec.codeName === 'NYXARA') {
    const milkyOffsets: Array<[number, number, number]> = [
      [-0.68, 0.24, 0.48], [0.68, 0.24, 0.48],
      [-0.58, 0.34, 0.78], [0.58, 0.34, 0.78],
      [-0.4, 0.2, 1.05], [0.4, 0.2, 1.05],
    ];
    for (const [ex, ey, ez] of milkyOffsets) {
      const e = new THREE.Mesh(eyeGeo, eyeMat);
      e.position.set(ex * bodyRadius, ey * bodyRadius, ez * snoutLen * 0.7);
      headPivot.add(e);
    }
  } else {
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * bodyRadius * 0.62, bodyRadius * 0.22, snoutLen * 0.46);
      headPivot.add(eye);
    }
    if (spec.codeName === 'MAKOA') {
      // Distinctive white right-eye scar
      const scarGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * 0.08, bodyRadius * 0.56, bodyRadius * 0.48));
      const scar = new THREE.Mesh(scarGeo, accentMat);
      scar.position.set(bodyRadius * 0.76, bodyRadius * 0.2, snoutLen * 0.46);
      scar.rotation.x = 0.55;
      headPivot.add(scar);
    }
  }

  // --- PECTORAL FINS / MANTA WINGS / LITTORAL WEBBED LIMBS ---
  const finSpan = isRay ? worldLength * 0.68 : isSerpent ? worldLength * 0.12 : worldLength * 0.28;
  const finGeo = trackGeo(
    isRay
      ? new THREE.BoxGeometry(finSpan, bodyRadius * 0.18, worldLength * 0.28)
      : new THREE.BoxGeometry(finSpan, bodyRadius * 0.14, bodyRadius * 1.15)
  );
  const leftFin = new THREE.Mesh(finGeo, spec.codeName === 'NERA' ? secondaryMat : primaryMat);
  const rightFin = new THREE.Mesh(finGeo, spec.codeName === 'NERA' ? secondaryMat : primaryMat);

  leftPectoral = new THREE.Group();
  leftPectoral.position.set(-bodyRadius * (isRay ? 1.5 : 0.75), -bodyRadius * 0.08, torsoLen * 0.18);
  leftFin.position.x = -finSpan * (spec.codeName === 'FAYE' ? 0.38 : 0.46); // Faye missing left fin tip
  leftFin.rotation.y = isRay ? 0.18 : 0.38;
  leftPectoral.add(leftFin);
  bodyPivot.add(leftPectoral);

  rightPectoral = new THREE.Group();
  rightPectoral.position.set(bodyRadius * (isRay ? 1.5 : 0.75), -bodyRadius * 0.08, torsoLen * 0.18);
  rightFin.position.x = finSpan * 0.46;
  rightFin.rotation.y = isRay ? -0.18 : -0.38;
  rightPectoral.add(rightFin);
  bodyPivot.add(rightPectoral);

  // Rear limbs for Zone 3 littoral quadrupeds / semi-aquatic pack-hunters
  if (isLittoral) {
    const legGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * 0.55, bodyRadius * 0.2, bodyRadius * 0.9));
    for (const side of [-1, 1]) {
      const rearLeg = new THREE.Mesh(legGeo, secondaryMat);
      rearLeg.position.set(side * bodyRadius * 0.92, -bodyRadius * 0.32, -torsoLen * 0.32);
      rearLeg.rotation.y = side * -0.45;
      bodyPivot.add(rearLeg);
    }
    if (spec.codeName === 'VEX') {
      // Visual missing toes notch cue on front-right limb via bright scar pad
      const notch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bodyRadius * 0.18, bodyRadius * 0.16, bodyRadius * 0.24)),
        accentMat
      );
      notch.position.set(finSpan * 0.76, 0, bodyRadius * 0.22);
      rightPectoral.add(notch);
    }
  }

  // --- DORSAL RIDGE / UNIQUE ANATOMICAL MARKERS ---
  const ridgeGeo = trackGeo(new THREE.ConeGeometry(bodyRadius * 0.2, bodyRadius * 0.9, 5));
  if (spec.codeName === 'KORGATH') {
    // Missing left dorsal crest; jagged mineral deposits along right flank
    const mineralGeo = trackGeo(new THREE.DodecahedronGeometry(bodyRadius * 0.34, 0));
    for (let m = 0; m < 4; m++) {
      const crystal = new THREE.Mesh(mineralGeo, accentMat);
      crystal.position.set(bodyRadius * 0.85, bodyRadius * (0.28 + (m % 2) * 0.18), (m - 1.5) * bodyRadius * 1.15);
      crystal.rotation.set(m, m * 0.7, 0.3);
      bodyPivot.add(crystal);
    }
    const rightCrest = new THREE.Mesh(ridgeGeo, secondaryMat);
    rightCrest.position.set(bodyRadius * 0.24, bodyRadius * 0.78, torsoLen * 0.12);
    bodyPivot.add(rightCrest);
  } else if (spec.codeName === 'SKARR') {
    // Bright crimson dorsal stripe on bronze pack alpha
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bodyRadius * 0.36, bodyRadius * 0.24, torsoLen * 0.98)),
      accentMat
    );
    stripe.position.set(0, bodyRadius * 0.72, 0);
    bodyPivot.add(stripe);
  } else if (spec.codeName === 'VAELGOR') {
    // Encrusted deep-water barnacle clusters & thick obsidian armor dorsal plates
    const plateGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * 1.25, bodyRadius * 0.3, bodyRadius * 0.85));
    const barnacleGeo = trackGeo(new THREE.ConeGeometry(bodyRadius * 0.16, bodyRadius * 0.26, 6));
    for (let i = -2; i <= 2; i++) {
      const plate = new THREE.Mesh(plateGeo, secondaryMat);
      plate.position.set(0, bodyRadius * 0.68, i * bodyRadius * 0.92);
      bodyPivot.add(plate);
      const barn = new THREE.Mesh(barnacleGeo, accentMat);
      barn.position.set((i % 2 === 0 ? -1 : 1) * bodyRadius * 0.56, bodyRadius * 0.86, i * bodyRadius * 0.8);
      bodyPivot.add(barn);
    }
    const pRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pressureRingMesh = new THREE.Mesh(trackGeo(new THREE.RingGeometry(bodyRadius * 1.8, bodyRadius * 2.4, 24)), pRingMat);
    pressureRingMesh.rotation.x = -Math.PI / 2;
    pressureRingMesh.position.y = -bodyRadius * 0.4;
    root.add(pressureRingMesh);
  } else if (spec.codeName === 'SYRITH') {
    // Glowing cyan spinal bio-veins running along translucent spine
    const veinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.bioluminescentColorHex ?? 0x22d3ee,
        emissive: spec.bioluminescentColorHex ?? 0x22d3ee,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    );
    bioMaterials.push(veinMat);
    const veinGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * 0.22, bodyRadius * 0.18, bodyRadius * 0.72));
    for (let v = -3; v <= 3; v++) {
      const vein = new THREE.Mesh(veinGeo, veinMat);
      vein.position.set(0, bodyRadius * 0.74, v * bodyRadius * 0.88);
      bodyPivot.add(vein);
    }
  } else if (spec.codeName === 'THALOR') {
    // Rusted iron-mineralized dorsal armor plates
    const ironPlateGeo = trackGeo(new THREE.CylinderGeometry(bodyRadius * 0.6, bodyRadius * 0.8, bodyRadius * 0.45, 6));
    for (let i = -2; i <= 2; i++) {
      const ip = new THREE.Mesh(ironPlateGeo, accentMat);
      ip.position.set(0, bodyRadius * 0.62, i * bodyRadius * 0.9);
      bodyPivot.add(ip);
    }
  } else if (spec.codeName === 'MIRA') {
    // Pale-ringed gill markings
    const gillGeo = trackGeo(new THREE.TorusGeometry(bodyRadius * 0.56, bodyRadius * 0.06, 6, 14));
    for (const gz of [0.16, 0.28]) {
      const ring = new THREE.Mesh(gillGeo, accentMat);
      ring.position.set(0, 0, torsoLen * gz);
      bodyPivot.add(ring);
    }
  } else if (spec.codeName === 'BRONTIS' || spec.codeName === 'VESPER' || spec.codeName === 'ECHO') {
    // Bold signature flank/skull striping
    const markGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * 1.48, bodyRadius * 0.2, bodyRadius * 0.45));
    for (const mz of [-0.22, 0.08, 0.3]) {
      const mark = new THREE.Mesh(markGeo, accentMat);
      mark.position.set(0, bodyRadius * 0.32, torsoLen * mz);
      bodyPivot.add(mark);
    }
  } else if (!isRay) {
    // Standard sculpted dorsal crest fin
    const crest = new THREE.Mesh(ridgeGeo, spec.codeName === 'TALIA' ? accentMat : secondaryMat);
    crest.scale.set(0.65, 1.15, 1.65);
    crest.position.set(0, bodyRadius * 0.82, torsoLen * 0.04);
    crest.rotation.x = -0.35;
    bodyPivot.add(crest);
  }

  // Sensory barbels (prominent on Mirella) & localized silt cloud emitter for Mirella/Zane/Mire
  if (spec.codeName === 'MIRELLA' || spec.codeName === 'ZANE' || spec.codeName === 'MIRE') {
    if (spec.codeName === 'MIRELLA') {
      const barbelGeo = trackGeo(new THREE.CylinderGeometry(bodyRadius * 0.04, bodyRadius * 0.02, bodyRadius * 2.8, 5));
      for (const side of [-1, 1]) {
        const b = new THREE.Mesh(barbelGeo, accentMat);
        b.rotation.x = Math.PI / 2;
        b.position.set(side * bodyRadius * 0.55, -bodyRadius * 0.12, snoutLen * 1.05);
        headPivot.add(b);
        barbels.push(b);
      }
    }
    const cloudMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x7c6f5a,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    siltCloudMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(bodyRadius * 2.5, 10, 8)), cloudMat);
    siltCloudMesh.scale.set(1.6, 0.55, 1.8);
    siltCloudMesh.position.set(0, -bodyRadius * 0.35, -bodyRadius * 0.8);
    root.add(siltCloudMesh);
  }

  // --- ARTICULATED TAIL CHAIN (Twin split tails for Ophira) ---
  const segCount = isSerpent ? 4 : isRay ? 2 : 3;
  let parentTail: THREE.Object3D = bodyPivot;
  let prevZ = -torsoLen * 0.44;
  for (let s = 0; s < segCount; s++) {
    const tFrac = 1 - s / (segCount + 0.6);
    const segLen = (worldLength * 0.42) / segCount;
    const segPivot = new THREE.Group();
    segPivot.position.set(0, 0, s === 0 ? prevZ : -segLen * 0.92);

    const segGeo = trackGeo(new THREE.CylinderGeometry(bodyRadius * tFrac * 0.58, bodyRadius * tFrac * 0.78, segLen, 10));
    segGeo.rotateX(Math.PI / 2);
    const segMesh = new THREE.Mesh(segGeo, s % 2 === 0 ? primaryMat : secondaryMat);
    segMesh.position.z = -segLen * 0.45;
    segPivot.add(segMesh);

    if (s === segCount - 1) {
      if (spec.codeName === 'OPHIRA') {
        // Genetic split twin tail appendages
        const flukeGeo = trackGeo(new THREE.BoxGeometry(bodyRadius * 0.16, bodyRadius * 1.15, segLen * 1.4));
        const leftFork = new THREE.Group();
        leftFork.position.set(-bodyRadius * 0.25, 0, -segLen * 0.8);
        const lm = new THREE.Mesh(flukeGeo, accentMat);
        lm.position.set(-bodyRadius * 0.22, 0, -segLen * 0.5);
        lm.rotation.y = 0.28;
        leftFork.add(lm);
        segPivot.add(leftFork);
        twinTailLeft = leftFork;

        const rightFork = new THREE.Group();
        rightFork.position.set(bodyRadius * 0.25, 0, -segLen * 0.8);
        const rm = new THREE.Mesh(flukeGeo, accentMat);
        rm.position.set(bodyRadius * 0.22, 0, -segLen * 0.5);
        rm.rotation.y = -0.28;
        rightFork.add(rm);
        segPivot.add(rightFork);
        twinTailRight = rightFork;
      } else {
        const flukeGeo = trackGeo(
          spec.codeName === 'SOREN' || spec.codeName === 'GARRICK'
            ? new THREE.BoxGeometry(bodyRadius * 1.9, bodyRadius * 0.16, segLen * 1.35)
            : new THREE.BoxGeometry(bodyRadius * 0.16, bodyRadius * 1.45, segLen * 1.25)
        );
        const fluke = new THREE.Mesh(flukeGeo, spec.codeName === 'RIPTIDE' ? accentMat : secondaryMat);
        fluke.position.z = -segLen * 0.92;
        segPivot.add(fluke);
      }
    }

    parentTail.add(segPivot);
    tailSegments.push(segPivot);
    parentTail = segPivot;
    prevZ = -segLen;
  }

  return {
    spec,
    root,
    bodyPivot,
    headPivot,
    jawPivot,
    leftPectoral,
    rightPectoral,
    tailSegments,
    twinTailLeft,
    twinTailRight,
    barbels,
    bioMaterials,
    siltCloudMesh,
    pressureRingMesh,
    dispose: () => {
      for (const g of disposablesGeo) g.dispose();
      for (const m of disposablesMat) m.dispose();
    },
  };
}

export function applyCreatureStrikeAnimation(
  rig: AquaticCreatureRig,
  style: CreatureAnimationStyle,
  combatState: 'patrol' | 'stalk' | 'telegraph' | 'strike' | 'recover',
  attackT: number,
  elapsed: number,
  phase: number,
  dt: number
): void {
  const isTelegraph = combatState === 'telegraph';
  const isStrike = combatState === 'strike';

  if (!isTelegraph && !isStrike) {
    rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, 0, 7, dt);
    rig.bodyPivot.position.z = THREE.MathUtils.damp(rig.bodyPivot.position.z, 0, 8, dt);
    rig.headPivot.rotation.x = THREE.MathUtils.damp(rig.headPivot.rotation.x, 0, 8, dt);
    rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, 0, 8, dt);
    rig.headPivot.position.z = THREE.MathUtils.damp(rig.headPivot.position.z, 0, 8, dt);
    return;
  }

  const wind = isTelegraph ? attackT : 1.0 - attackT * 0.45;
  const burst = isStrike ? Math.sin(attackT * Math.PI) : 0;

  switch (style) {
    case 'death_roll':
    case 'vortex_spin':
      if (isTelegraph) {
        rig.bodyPivot.rotation.z = THREE.MathUtils.damp(rig.bodyPivot.rotation.z, -0.42 * wind, 10, dt);
        rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.22 * wind, 8, dt);
      } else {
        rig.bodyPivot.rotation.z = attackT * Math.PI * (style === 'death_roll' ? 6 : 4);
        rig.bodyPivot.position.z = burst * 1.4;
      }
      if (rig.jawPivot) rig.jawPivot.rotation.x = isTelegraph ? 0.55 * wind : 0.85 * burst;
      break;

    case 'breach_slam':
    case 'tectonic_slam':
      if (isTelegraph) {
        rig.bodyPivot.rotation.x = THREE.MathUtils.damp(rig.bodyPivot.rotation.x, -0.74 * wind, 9, dt);
        rig.headPivot.rotation.x = -0.24 * wind;
      } else {
        rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(-0.65, 0.78, Math.min(1, attackT * 1.3));
        rig.bodyPivot.position.z = burst * 1.8;
      }
      if (rig.leftPectoral && rig.rightPectoral) {
        const wingAngle = isStrike ? 0.72 * burst : -0.4 * wind;
        rig.leftPectoral.rotation.z = wingAngle;
        rig.rightPectoral.rotation.z = -wingAngle;
      }
      if (rig.pressureRingMesh && isStrike) {
        rig.pressureRingMesh.scale.setScalar(1.2 + attackT * 4.4);
        (rig.pressureRingMesh.material as THREE.MeshBasicMaterial).opacity = (1 - attackT) * 0.65;
      }
      break;

    case 'electro_coil':
    case 'sonar_shock': {
      const freq = style === 'electro_coil' ? 28 : 19;
      const shiver = Math.sin(elapsed * freq + phase) * (isStrike ? 0.42 : 0.16);
      rig.bodyPivot.rotation.y = shiver;
      rig.bodyPivot.rotation.z = shiver * 0.6;
      for (let i = 0; i < rig.tailSegments.length; i++) {
        rig.tailSegments[i].rotation.y = Math.sin(elapsed * freq - i * 1.1) * (isStrike ? 0.65 : 0.32);
      }
      for (let m = 0; m < rig.bioMaterials.length; m++) {
        rig.bioMaterials[m].emissiveIntensity = isStrike ? 3.8 : 1.6 + Math.abs(Math.sin(elapsed * 16)) * 1.6;
      }
      if (rig.pressureRingMesh && isStrike) {
        rig.pressureRingMesh.scale.setScalar(1.0 + attackT * 4.8);
        (rig.pressureRingMesh.material as THREE.MeshBasicMaterial).opacity = (1 - attackT) * 0.7;
      }
      break;
    }

    case 'gullet_swallow':
    case 'suction_inhale':
    case 'tentacle_strangle':
      if (rig.jawPivot) {
        rig.jawPivot.rotation.x = isTelegraph ? 0.45 * wind : 1.18 * burst;
      }
      rig.headPivot.position.z = isStrike ? burst * 1.55 : -0.35 * wind;
      rig.headPivot.rotation.x = isStrike ? -0.18 * burst : 0.12 * wind;
      for (let b = 0; b < rig.barbels.length; b++) {
        rig.barbels[b].rotation.z = (b % 2 === 0 ? 1 : -1) * (isStrike ? 0.95 : 0.45);
      }
      break;

    case 'twin_tail_whirl':
    case 'tail_whip':
      rig.bodyPivot.rotation.y = isTelegraph ? -0.52 * wind : Math.sin(attackT * Math.PI * 2.5) * 0.92;
      for (let i = 0; i < rig.tailSegments.length; i++) {
        rig.tailSegments[i].rotation.y =
          (isStrike ? 1.15 : 0.4) * Math.sin(attackT * Math.PI * 3 - i * 0.7);
      }
      if (rig.twinTailLeft && rig.twinTailRight) {
        rig.twinTailLeft.rotation.y = Math.sin(elapsed * 22) * (isStrike ? 0.98 : 0.45);
        rig.twinTailRight.rotation.y = -Math.sin(elapsed * 22 + 0.5) * (isStrike ? 0.98 : 0.45);
      }
      break;

    case 'silt_smother':
    case 'mucus_envelope':
      rig.bodyPivot.position.z = isStrike ? burst * 1.2 : 0;
      if (rig.leftPectoral && rig.rightPectoral) {
        rig.leftPectoral.rotation.z = isStrike ? -0.55 * burst : 0.42 * wind;
        rig.rightPectoral.rotation.z = isStrike ? 0.55 * burst : -0.42 * wind;
      }
      if (rig.siltCloudMesh && isStrike) {
        const sc = 1.6 + attackT * 2.2;
        rig.siltCloudMesh.scale.set(sc * 1.6, sc * 0.75, sc * 1.7);
        (rig.siltCloudMesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(attackT * Math.PI) * 0.65;
      }
      break;

    case 'crest_gouge':
    case 'scute_ram':
      rig.headPivot.rotation.x = isTelegraph ? -0.25 * wind : 0.46 * burst;
      rig.bodyPivot.position.z = isTelegraph ? -0.6 * wind : burst * 2.1;
      rig.bodyPivot.rotation.z = isStrike ? Math.sin(attackT * Math.PI) * 0.25 : 0;
      break;

    case 'girder_constrict':
      for (let i = 0; i < rig.tailSegments.length; i++) {
        rig.tailSegments[i].rotation.y = (i % 2 === 0 ? 1 : -1) * (isStrike ? 0.85 : 0.45 * wind);
      }
      rig.bodyPivot.rotation.z = isStrike ? Math.sin(attackT * Math.PI * 2) * 0.8 : 0;
      rig.bodyPivot.position.z = isStrike ? burst * 1.1 : 0;
      break;

    case 'hypno_lunge':
      for (let m = 0; m < rig.bioMaterials.length; m++) {
        rig.bioMaterials[m].emissiveIntensity = 1.2 + Math.abs(Math.sin(elapsed * 24)) * 3.2;
      }
      rig.bodyPivot.position.z = isStrike ? burst * 1.9 : -0.45 * wind;
      if (rig.jawPivot) rig.jawPivot.rotation.x = isStrike ? 0.78 * burst : 0.15;
      break;

    case 'fin_slash':
    case 'frenzy_shred':
    case 'barbel_sting':
      rig.bodyPivot.rotation.z = isStrike ? Math.sin(elapsed * 22 + phase) * 0.85 : -0.3 * wind;
      rig.headPivot.rotation.y = isStrike ? Math.cos(elapsed * 18) * 0.38 : 0;
      rig.bodyPivot.position.z = isStrike ? burst * 1.45 : -0.3 * wind;
      if (rig.jawPivot) {
        rig.jawPivot.rotation.x = isStrike ? 0.25 + Math.abs(Math.sin(elapsed * 20)) * 0.65 : 0.2;
      }
      for (let b = 0; b < rig.barbels.length; b++) {
        rig.barbels[b].rotation.z = (b % 2 === 0 ? 1 : -1) * (isStrike ? 0.88 : 0.35);
      }
      break;
  }
}

