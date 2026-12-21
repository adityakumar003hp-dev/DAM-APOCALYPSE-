import * as THREE from 'three';
import {
  PRIMORDIAL_EXPANSE_BOUNDS,
  VORAXIS_NEST_POS,
  getPrimordialExpanseGroundY,
} from './deepLakeExpansion';
import type { PrimordialEcosystemSim } from './primordialEcosystemSim';

export interface PrimordialEcosystemVisualRefs {
  root: THREE.Group;
  crystalSpireCount: number;
  livingInstanceCount: number;
  update: (
    elapsed: number,
    cameraPos: THREE.Vector3,
    voraxisPos: { x: number; y: number; z: number },
    sim?: PrimordialEcosystemSim
  ) => void;
  dispose: () => void;
}

// Pre-allocated scratch helpers — zero garbage collection in the render loop
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

/**
 * Adds Crystalline Depths (Habitat 05), Voraxis Sanctuary fossil-rib accents (Habitat 07),
 * and high-performance instanced wildlife reacting live to Voraxis & habitat states.
 * Mounted inside `primordialExpanse.root` so surface rendering incurs zero overhead.
 */
export function buildPrimordialEcosystemVisuals(parent: THREE.Group): PrimordialEcosystemVisualRefs {
  const root = new THREE.Group();
  root.name = 'PrimordialLivingEcosystemVisuals';
  const disposables: Array<{ dispose: () => void }> = [];

  // =========================================================================
  // 1. HABITAT 05: CRYSTALLINE DEPTHS (East-North Glittering Spires & Mineral Pool)
  // =========================================================================
  const crystalGroup = new THREE.Group();
  crystalGroup.name = 'Habitat05CrystallineDepths';
  const cX = 390;
  const cZ = -1960;
  const cBaseY = Math.max(PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - 4, getPrimordialExpanseGroundY(cX, cZ));

  const crystalSpireGeo = new THREE.ConeGeometry(7.2, 46, 6);
  const crystalSpireMat = new THREE.MeshPhysicalMaterial({
    color: 0x818cf8,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.86,
  });
  const crystalPoolGeo = new THREE.CircleGeometry(48, 32);
  crystalPoolGeo.rotateX(-Math.PI / 2);
  const crystalPoolMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    emissive: 0x6366f1,
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.32,
    transparent: true,
    opacity: 0.84,
  });

  const pool = new THREE.Mesh(crystalPoolGeo, crystalPoolMat);
  pool.position.set(cX, cBaseY + 1.2, cZ);
  crystalGroup.add(pool);

  const spireCount = 18;
  const crystalInst = new THREE.InstancedMesh(crystalSpireGeo, crystalSpireMat, spireCount);
  for (let i = 0; i < spireCount; i++) {
    const ang = (i / spireCount) * Math.PI * 2 + (i % 3) * 0.18;
    const rad = 28 + (i % 4) * 19;
    const sx = cX + Math.cos(ang) * rad;
    const sz = cZ + Math.sin(ang) * rad;
    const sy = Math.max(PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - 6, getPrimordialExpanseGroundY(sx, sz));
    _dummy.position.set(sx, sy + 16, sz);
    _dummy.rotation.set(Math.sin(ang) * 0.28, ang, -Math.cos(ang) * 0.24);
    const sc = 0.65 + (i % 5) * 0.24;
    _dummy.scale.set(sc * 0.85, sc * 1.15, sc * 0.85);
    _dummy.updateMatrix();
    crystalInst.setMatrixAt(i, _dummy.matrix);
    _tmpColor.setHex(i % 2 === 0 ? 0xa78bfa : 0x38bdf8);
    crystalInst.setColorAt(i, _tmpColor);
  }
  crystalInst.instanceMatrix.needsUpdate = true;
  if (crystalInst.instanceColor) crystalInst.instanceColor.needsUpdate = true;
  crystalInst.computeBoundingSphere();
  crystalGroup.add(crystalInst);

  const crystalLight = new THREE.PointLight(0xa78bfa, 3.4, 340, 1.15);
  crystalLight.position.set(cX, cBaseY + 46, cZ);
  crystalGroup.add(crystalLight);

  root.add(crystalGroup);
  disposables.push(crystalSpireGeo, crystalSpireMat, crystalPoolGeo, crystalPoolMat);

  // =========================================================================
  // 2. HABITAT 07: VORAXIS SANCTUARY ANCIENT FOSSIL RIBS & BIO-FLORA
  // =========================================================================
  const ribGeo = new THREE.TorusGeometry(28, 2.3, 7, 18, Math.PI * 0.92);
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x3b353c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.2,
    roughness: 0.86,
    metalness: 0.08,
  });
  const ribCount = 8;
  const ribInst = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  for (let i = 0; i < ribCount; i++) {
    const ang = (i / ribCount) * Math.PI * 2;
    const rad = 118 + (i % 2) * 14;
    const rx = VORAXIS_NEST_POS.x + Math.cos(ang) * rad;
    const rz = VORAXIS_NEST_POS.z + Math.sin(ang) * rad;
    const ry = getPrimordialExpanseGroundY(rx, rz);
    _dummy.position.set(rx, ry - 2, rz);
    _dummy.rotation.set(0.18, ang + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.14);
    _dummy.scale.setScalar(0.95 + (i % 3) * 0.18);
    _dummy.updateMatrix();
    ribInst.setMatrixAt(i, _dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.computeBoundingSphere();
  root.add(ribInst);
  disposables.push(ribGeo, ribMat);

  // =========================================================================
  // 3. INSTANCED LIVING WILDLIFE (6 distinct archetype flocks + spores)
  // =========================================================================
  // A) Aerial Cavern Gliders & Raptors (36 soaring across the 650m dome ceiling)
  const gliderGeo = new THREE.ConeGeometry(1.8, 7.2, 4);
  gliderGeo.rotateX(Math.PI / 2);
  gliderGeo.scale(2.8, 0.32, 1.0);
  const gliderMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.48,
  });
  const gliderCount = 36;
  const gliderInst = new THREE.InstancedMesh(gliderGeo, gliderMat, gliderCount);
  gliderInst.frustumCulled = false;
  root.add(gliderInst);

  // B) Abyssal Ocean & Rift Network Schooling Fish (48 swimmers)
  const fishGeo = new THREE.ConeGeometry(0.95, 4.4, 5);
  fishGeo.rotateX(Math.PI / 2);
  fishGeo.scale(0.55, 0.9, 1.0);
  const fishMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const fishCount = 48;
  const fishInst = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
  fishInst.frustumCulled = false;
  root.add(fishInst);

  // C) Bioluminescent Jelly Drifters (24 pulsing pelagic & crystal grazers)
  const jellyGeo = new THREE.SphereGeometry(2.6, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65);
  const jellyMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  });
  const jellyCount = 24;
  const jellyInst = new THREE.InstancedMesh(jellyGeo, jellyMat, jellyCount);
  jellyInst.frustumCulled = false;
  root.add(jellyInst);

  // D) Crystalline Depths Prism Drifters (22)
  const prismGeo = new THREE.OctahedronGeometry(2.1, 0);
  const prismMat = new THREE.MeshBasicMaterial({
    color: 0xc4b5fd,
    transparent: true,
    opacity: 0.85,
  });
  const prismCount = 22;
  const prismInst = new THREE.InstancedMesh(prismGeo, prismMat, prismCount);
  prismInst.frustumCulled = false;
  root.add(prismInst);

  // E) Geothermal Vent Armored Crawlers (18)
  const crawlerGeo = new THREE.DodecahedronGeometry(2.0, 0);
  crawlerGeo.scale(1.4, 0.55, 1.0);
  const crawlerMat = new THREE.MeshStandardMaterial({
    color: 0x44403c,
    emissive: 0xf97316,
    emissiveIntensity: 0.72,
    roughness: 0.78,
  });
  const crawlerCount = 18;
  const crawlerInst = new THREE.InstancedMesh(crawlerGeo, crawlerMat, crawlerCount);
  crawlerInst.frustumCulled = false;
  root.add(crawlerInst);

  // F) Voraxis Sanctuary Guardian Symbiotes (18 crimson-cyan orbs orbiting nest peacefully)
  const symbGeo = new THREE.OctahedronGeometry(2.4, 1);
  const symbMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.82,
  });
  const symbCount = 18;
  const symbInst = new THREE.InstancedMesh(symbGeo, symbMat, symbCount);
  symbInst.frustumCulled = false;
  root.add(symbInst);

  // G) Bioluminescent Forest Drifting Spores (160 particles)
  const sporeCount = 160;
  const sporePos = new Float32Array(sporeCount * 3);
  for (let i = 0; i < sporeCount; i++) {
    const eastSide = i % 2 === 0;
    const fx = (eastSide ? 365 : -350) + (Math.sin(i * 19.3) * 140);
    const fz = (eastSide ? -1480 : -1430) + (Math.cos(i * 11.7) * 130);
    sporePos[i * 3] = fx;
    sporePos[i * 3 + 1] = getPrimordialExpanseGroundY(fx, fz) + 12 + (i % 14) * 5.2;
    sporePos[i * 3 + 2] = fz;
  }
  const sporeGeo = new THREE.BufferGeometry();
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const sporeMat = new THREE.PointsMaterial({
    color: 0x5eead4,
    size: 3.4,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sporePoints = new THREE.Points(sporeGeo, sporeMat);
  sporePoints.frustumCulled = false;
  root.add(sporePoints);

  disposables.push(
    gliderGeo,
    gliderMat,
    fishGeo,
    fishMat,
    jellyGeo,
    jellyMat,
    prismGeo,
    prismMat,
    crawlerGeo,
    crawlerMat,
    symbGeo,
    symbMat,
    sporeGeo,
    sporeMat
  );

  // Precompute anchor coordinates for thermal crawlers around dual geothermal magma chambers
  const thermalAnchors: Array<[number, number]> = [
    [-260, -1820],
    [260, -1820],
  ];

  parent.add(root);

  return {
    root,
    crystalSpireCount: spireCount,
    livingInstanceCount: gliderCount + fishCount + jellyCount + prismCount + crawlerCount + symbCount,
    update: (elapsed, cameraPos, voraxisPos, sim) => {
      // Only animate wildlife when camera is near or inside the cave / Primordial Expanse
      const show = cameraPos.z < -720;
      root.visible = show;
      crystalLight.visible = show && cameraPos.z < -1260;
      if (!show) return;

      const disturbActive =
        sim !== undefined &&
        sim.habitatEnv.voraxis_sanctuary.wildlifeResponse === 'fleeing_disturbance';
      const scatterMult = disturbActive ? 1.48 : 1.0;

      // Aerial Gliders (soaring loops inside vaulted cavern dome)
      for (let i = 0; i < gliderCount; i++) {
        const orbitR = (140 + (i % 6) * 48) * scatterMult;
        const speed = 0.08 + (i % 5) * 0.018;
        const ang = elapsed * speed + i * 0.72;
        const gx = Math.cos(ang) * orbitR;
        const gz = -1680 + Math.sin(ang * 0.9) * (orbitR * 1.15);
        const gy = 30 + (i % 7) * 32 + Math.sin(elapsed * 1.4 + i) * 14;
        _dummy.position.set(gx, gy, gz);
        _dummy.rotation.set(Math.sin(elapsed * 2.2 + i) * 0.14, -ang, Math.cos(ang) * 0.24);
        const flap = 0.88 + Math.sin(elapsed * 4.5 + i * 1.3) * 0.22;
        _dummy.scale.set(1.0 + (i % 3) * 0.25, flap, 1.0 + (i % 3) * 0.22);
        _dummy.updateMatrix();
        gliderInst.setMatrixAt(i, _dummy.matrix);
      }
      gliderInst.instanceMatrix.needsUpdate = true;

      // Schooling Fish inside Abyssal Ocean & Rift Network
      for (let i = 0; i < fishCount; i++) {
        const inRift = i < 12;
        const ang = elapsed * (inRift ? 0.52 : 0.34) + i * 0.41;
        const fx = inRift
          ? -10 + Math.cos(ang) * (24 + (i % 4) * 5)
          : Math.cos(ang * 0.6 + Math.floor(i / 8)) * (135 + (i % 8) * 18);
        const fz = inRift
          ? -985 + Math.sin(ang * 0.8) * 58
          : -1620 + Math.sin(ang * 0.7 + Math.floor(i / 8)) * (210 + (i % 6) * 24);
        const fy = inRift
          ? -70 - (i % 6) * 14 + Math.sin(elapsed * 2 + i) * 4
          : -215 - (i % 8) * 18 + Math.sin(elapsed * 1.8 + i) * 6;
        _dummy.position.set(fx, fy, fz);
        _dummy.rotation.set(0, -ang + Math.PI * 0.5, 0);
        _dummy.scale.setScalar(0.85 + (i % 4) * 0.22);
        _dummy.updateMatrix();
        fishInst.setMatrixAt(i, _dummy.matrix);
      }
      fishInst.instanceMatrix.needsUpdate = true;

      // Pulsing Bioluminescent Jelly Drifters
      for (let i = 0; i < jellyCount; i++) {
        const jx = Math.sin(i * 4.3) * 260;
        const jz = -1580 + Math.cos(i * 3.1) * 280;
        const jy = -205 - (i % 5) * 26 + Math.sin(elapsed * 0.7 + i) * 10;
        const pulse = 0.82 + Math.sin(elapsed * 2.2 + i * 0.9) * 0.22;
        _dummy.position.set(jx, jy, jz);
        _dummy.rotation.set(0, i, 0);
        _dummy.scale.set(pulse, 1.15 / pulse, pulse);
        _dummy.updateMatrix();
        jellyInst.setMatrixAt(i, _dummy.matrix);
      }
      jellyInst.instanceMatrix.needsUpdate = true;

      // Crystalline Depths Prism Drifters
      for (let i = 0; i < prismCount; i++) {
        const ang = elapsed * 0.24 + (i / prismCount) * Math.PI * 2;
        const rad = 22 + (i % 5) * 18;
        const px = cX + Math.cos(ang) * rad;
        const pz = cZ + Math.sin(ang) * rad;
        const py = cBaseY + 18 + (i % 6) * 8 + Math.sin(elapsed * 1.5 + i) * 4;
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(elapsed * 0.6 + i, ang, 0);
        _dummy.scale.setScalar(0.75 + (i % 3) * 0.35);
        _dummy.updateMatrix();
        prismInst.setMatrixAt(i, _dummy.matrix);
      }
      prismInst.instanceMatrix.needsUpdate = true;

      // Geothermal Vent Armored Crawlers
      for (let i = 0; i < crawlerCount; i++) {
        const anchor = thermalAnchors[i % 2];
        const ang = elapsed * 0.14 + i * 0.85;
        const rad = 42 + (i % 4) * 14;
        const tx = anchor[0] + Math.cos(ang) * rad;
        const tz = anchor[1] + Math.sin(ang) * rad;
        const ty = getPrimordialExpanseGroundY(tx, tz) + 1.4;
        _dummy.position.set(tx, ty, tz);
        _dummy.rotation.set(0, -ang, 0);
        _dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
        _dummy.updateMatrix();
        crawlerInst.setMatrixAt(i, _dummy.matrix);
      }
      crawlerInst.instanceMatrix.needsUpdate = true;

      // Voraxis Sanctuary Guardian Symbiotes (orbit calmly around Voraxis's live position when near sanctuary!)
      const sxBase = voraxisPos.z <= -1080 ? voraxisPos.x : VORAXIS_NEST_POS.x;
      const syBase = voraxisPos.z <= -1080 ? voraxisPos.y + 18 : VORAXIS_NEST_POS.y + 22;
      const szBase = voraxisPos.z <= -1080 ? voraxisPos.z : VORAXIS_NEST_POS.z;
      for (let i = 0; i < symbCount; i++) {
        const ang = elapsed * (disturbActive ? 0.68 : 0.25) + (i / symbCount) * Math.PI * 2;
        const rad = (disturbActive ? 132 : 84) + (i % 3) * 18;
        _dummy.position.set(
          sxBase + Math.cos(ang) * rad,
          syBase + Math.sin(elapsed * 1.3 + i) * 22,
          szBase + Math.sin(ang) * rad
        );
        _dummy.rotation.set(elapsed + i, ang, 0);
        _dummy.scale.setScalar(0.8 + (i % 3) * 0.25);
        _dummy.updateMatrix();
        symbInst.setMatrixAt(i, _dummy.matrix);
      }
      symbInst.instanceMatrix.needsUpdate = true;

      sporeMat.opacity = 0.5 + Math.sin(elapsed * 1.4) * 0.2;
      sporePoints.position.y = Math.sin(elapsed * 0.5) * 3.5;
      crystalSpireMat.emissiveIntensity = 0.34 + Math.sin(elapsed * 1.6) * 0.14;
    },
    dispose: () => {
      root.parent?.remove(root);
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
      disposables.length = 0;
    },
  };
}
