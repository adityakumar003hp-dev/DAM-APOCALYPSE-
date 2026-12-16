import * as THREE from 'three';
import {
  getDeepLakeBedHeight,
  getPrimordialExpanseGroundY,
  HADAL_CAVERN_BOUNDS,
  PRIMORDIAL_EXPANSE_BOUNDS,
  SUNKEN_PLAIN_BOUNDS,
} from './deepLakeExpansion';
import type { TextureLibrary } from './textures';

/**
 * Helper to merge simple indexed/non-indexed BufferGeometries into one multi-part geometry
 * without needing external addons or allocating runtime objects during update().
 */
export function mergeSimpleGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  const nonIndexedParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const g = parts[i].index ? parts[i].toNonIndexed() : parts[i];
    if (!g.attributes.normal) g.computeVertexNormals();
    nonIndexedParts.push(g);
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (let i = 0; i < nonIndexedParts.length; i++) {
    const pos = nonIndexedParts[i].attributes.position;
    const norm = nonIndexedParts[i].attributes.normal;
    positions.set(pos.array as Float32Array, offset * 3);
    if (norm) normals.set(norm.array as Float32Array, offset * 3);
    offset += pos.count;
    if (nonIndexedParts[i] !== parts[i]) nonIndexedParts[i].dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

export function buildSeagrassTuftGeometry(): THREE.BufferGeometry {
  const blades: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.PlaneGeometry(0.24, 2.2, 1, 4);
    const pos = blade.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v) + 1.1; // 0..2.2
      const t = y / 2.2;
      const taper = 1.0 - t * 0.85;
      pos.setX(v, pos.getX(v) * taper);
      pos.setY(v, y);
      pos.setZ(v, Math.sin(t * Math.PI * 0.85) * 0.24);
    }
    blade.rotateY((b / 4) * Math.PI * 2 + 0.3);
    blade.translate(Math.cos(b * 1.5) * 0.14, 0, Math.sin(b * 1.5) * 0.14);
    blade.computeVertexNormals();
    blades.push(blade);
  }
  const res = mergeSimpleGeometries(blades);
  blades.forEach((g) => g.dispose());
  return res;
}

export function buildKelpFrondGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stalk = new THREE.CylinderGeometry(0.06, 0.12, 6.2, 5);
  stalk.translate(0, 3.1, 0);
  parts.push(stalk);

  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.PlaneGeometry(0.62, 1.55, 1, 3);
    const pos = leaf.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const ly = pos.getY(v) + 0.775;
      const lt = ly / 1.55;
      pos.setX(v, pos.getX(v) * Math.sin(lt * Math.PI));
      pos.setY(v, ly);
    }
    leaf.rotateX(0.45);
    leaf.rotateY(i * 1.25);
    leaf.translate(0, 1.0 + i * 0.85, 0);
    leaf.computeVertexNormals();
    parts.push(leaf);
  }
  const res = mergeSimpleGeometries(parts);
  parts.forEach((g) => g.dispose());
  return res;
}

export function buildBranchingCoralGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const base = new THREE.CylinderGeometry(0.18, 0.28, 0.7, 6);
  base.translate(0, 0.35, 0);
  parts.push(base);

  const dirs: Array<[number, number, number, number]> = [
    [0.45, 0.3, 0.85, 0.2],
    [-0.4, -0.45, 0.8, 0.5],
    [0.2, 0.55, 0.75, 1.9],
    [-0.5, 0.25, 0.7, 2.7],
    [0.15, -0.3, 0.95, 4.1],
  ];
  for (const [rx, rz, len, ry] of dirs) {
    const br = new THREE.CylinderGeometry(0.06, 0.14, len, 5);
    br.translate(0, len * 0.5, 0);
    br.rotateZ(rz);
    br.rotateX(rx);
    br.rotateY(ry);
    br.translate(0, 0.45, 0);
    parts.push(br);
  }
  const res = mergeSimpleGeometries(parts);
  parts.forEach((g) => g.dispose());
  return res;
}

export function buildTubeSpongeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const h = 0.85 + i * 0.32;
    const t = new THREE.CylinderGeometry(0.16, 0.22, h, 7);
    t.translate(Math.cos(i * 2.1) * 0.22, h * 0.5, Math.sin(i * 2.1) * 0.22);
    t.rotateZ((i - 1) * 0.14);
    parts.push(t);
  }
  const res = mergeSimpleGeometries(parts);
  parts.forEach((g) => g.dispose());
  return res;
}

export function buildStarfishGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const core = new THREE.CylinderGeometry(0.14, 0.18, 0.08, 5);
  core.translate(0, 0.04, 0);
  parts.push(core);
  for (let a = 0; a < 5; a++) {
    const arm = new THREE.ConeGeometry(0.11, 0.52, 4);
    arm.rotateZ(-Math.PI / 2);
    arm.scale(1.0, 0.45, 0.9);
    arm.translate(0.24, 0.04, 0);
    arm.rotateY((a / 5) * Math.PI * 2);
    parts.push(arm);
  }
  const res = mergeSimpleGeometries(parts);
  parts.forEach((g) => g.dispose());
  return res;
}

export function buildUrchinGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const test = new THREE.SphereGeometry(0.2, 7, 5);
  test.scale(1.0, 0.65, 1.0);
  test.translate(0, 0.12, 0);
  parts.push(test);
  for (let s = 0; s < 10; s++) {
    const spine = new THREE.ConeGeometry(0.032, 0.48, 3);
    spine.translate(0, 0.24, 0);
    spine.rotateZ(((s % 5) - 2) * 0.38);
    spine.rotateY(s * 1.15);
    spine.translate(0, 0.12, 0);
    parts.push(spine);
  }
  const res = mergeSimpleGeometries(parts);
  parts.forEach((g) => g.dispose());
  return res;
}

export function buildBottomRayGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const disc = new THREE.SphereGeometry(0.68, 8, 6);
  disc.scale(1.15, 0.18, 1.45);
  parts.push(disc);
  const tail = new THREE.ConeGeometry(0.06, 1.35, 4);
  tail.rotateZ(Math.PI / 2);
  tail.translate(-1.05, 0, 0);
  parts.push(tail);
  const res = mergeSimpleGeometries(parts);
  parts.forEach((g) => g.dispose());
  return res;
}

interface BenthicRayAgent {
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  speed: number;
  phase: number;
  scale: number;
  zone: 'secondary' | 'primary' | 'deep_lake' | 'primordial';
}

interface BenthicCrabAgent {
  x: number;
  y: number;
  z: number;
  phase: number;
  scale: number;
  zone: 'secondary' | 'primary' | 'deep_lake' | 'hadal' | 'primordial';
}

const _dummy = new THREE.Object3D();
const _col = new THREE.Color();

/**
 * System-wide Benthic Sand & Gravel Substrate + Sea Flora & Fauna Manager
 * Populates Secondary Reservoir, Primary Reservoir, Deep Lake (0–900 ft),
 * 900-ft Sunken Plain & 150,000-ft Hadal Cavern, and Primordial Expanse Underground Ocean.
 */
export class BenthicFloraFaunaManager {
  public readonly root = new THREE.Group();
  private disposables: Array<{ dispose: () => void }> = [];
  private floraUniforms = {
    uTime: { value: 0 },
  };
  private rayInst: THREE.InstancedMesh;
  private rayAgents: BenthicRayAgent[] = [];
  private crabInst: THREE.InstancedMesh;
  private crabAgents: BenthicCrabAgent[] = [];
  private frameTick = 0;

  public readonly counts = {
    sandMounds: 130,
    gravelCobbles: 540,
    seagrassTufts: 360,
    kelpFronds: 220,
    branchingCorals: 170,
    tubeSponges: 130,
    hydrothermalTubeworms: 110,
    starfish: 120,
    seaUrchins: 110,
    clams: 140,
    benthicRays: 28,
    benthicCrabs: 80,
  };

  constructor(
    scene: THREE.Scene,
    getTerrainHeight: (x: number, z: number) => number,
    textures?: TextureLibrary
  ) {
    this.root.name = 'BenthicFloraFaunaRoot';

    // Helper: zone-aware terrain bed height query
    const sampleBedY = (zone: 'secondary' | 'primary' | 'deep_lake' | 'plain' | 'hadal' | 'primordial', x: number, z: number): number => {
      if (zone === 'deep_lake') return Math.min(96, getDeepLakeBedHeight(x, z));
      if (zone === 'plain') return SUNKEN_PLAIN_BOUNDS.floorY;
      if (zone === 'hadal') return HADAL_CAVERN_BOUNDS.floorY;
      if (zone === 'primordial') return Math.min(PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - 4, getPrimordialExpanseGroundY(x, z));
      if (zone === 'primary') return Math.min(55.5, getTerrainHeight(x, z));
      return Math.min(-0.6, getTerrainHeight(x, z));
    };

    const pickCoords = (idx: number, total: number): {
      zone: 'secondary' | 'primary' | 'deep_lake' | 'plain' | 'hadal' | 'primordial';
      x: number;
      z: number;
      y: number;
    } => {
      const frac = idx / total;
      const h1 = Math.abs(Math.sin(idx * 12.9898 + 7.1) * 43758.5453) % 1;
      const h2 = Math.abs(Math.cos(idx * 78.233 + 3.4) * 29713.1731) % 1;

      if (frac < 0.24) {
        // Secondary Reservoir & Downstream Riverbed
        const inRiver = frac >= 0.17;
        const x = inRiver ? -42 + h1 * 76 : -84 + h1 * 156;
        const z = inRiver ? 222 + h2 * 135 : 44 + h2 * 144;
        return { zone: 'secondary', x, z, y: sampleBedY('secondary', x, z) };
      }
      if (frac < 0.56) {
        // Primary Reservoir
        const x = -96 + h1 * 270;
        const z = -232 + h2 * 170;
        return { zone: 'primary', x, z, y: sampleBedY('primary', x, z) };
      }
      if (frac < 0.76) {
        // Deep Lake Behind Primary Dam
        const x = -102 + h1 * 184;
        const z = -618 + h2 * 172;
        return { zone: 'deep_lake', x, z, y: sampleBedY('deep_lake', x, z) };
      }
      if (frac < 0.86) {
        // 900-ft Sunken Plain & 150,000-ft Hadal Cavern (skip central Abyssal Shaft radius 42m around -10, -560)
        const isHadal = idx % 2 === 0;
        const ang = h1 * Math.PI * 2;
        const rad = 48 + h2 * 118;
        const x = -10 + Math.cos(ang) * rad;
        const z = -565 + Math.sin(ang) * rad;
        return {
          zone: isHadal ? 'hadal' : 'plain',
          x,
          z,
          y: sampleBedY(isHadal ? 'hadal' : 'plain', x, z),
        };
      }
      // Primordial Expanse Underground Ocean Basin & Submerged Shoals (avoid Voraxis Nest island top above -177)
      let x = -380 + h1 * 760;
      let z = -2180 + h2 * 940;
      let py = sampleBedY('primordial', x, z);
      if (py >= PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - 4) {
        // Shift radially toward ocean basin center if sampled on dry ridge
        x *= 0.48;
        z = -1640 + (h2 - 0.5) * 420;
        py = sampleBedY('primordial', x, z);
      }
      return { zone: 'primordial', x, z, y: py };
    };

    // 1. Rippled Sand Bars / Shoal Banks
    const sandMoundGeo = new THREE.SphereGeometry(2.8, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    sandMoundGeo.scale(1.6, 0.24, 1.2);
    const sandMoundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures?.sandGravel.map ?? null,
      normalMap: textures?.sandGravel.normalMap ?? null,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: textures?.sandGravel.roughnessMap ?? null,
      roughness: 0.9,
      metalness: 0.02,
    });
    const sandInst = new THREE.InstancedMesh(sandMoundGeo, sandMoundMat, this.counts.sandMounds);
    const sandTones = [0xc9b07d, 0xb89f6d, 0x9f8a62, 0x796c54];
    for (let i = 0; i < this.counts.sandMounds; i++) {
      const p = pickCoords(i, this.counts.sandMounds);
      _dummy.position.set(p.x, p.y - 0.12, p.z);
      _dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
      const sx = 0.8 + (i % 5) * 0.42;
      _dummy.scale.set(sx, 0.7 + (i % 3) * 0.3, sx * 0.85);
      _dummy.updateMatrix();
      sandInst.setMatrixAt(i, _dummy.matrix);
      const tone = p.zone === 'hadal' || p.zone === 'primordial' ? 0x625a4b : sandTones[i % sandTones.length];
      _col.setHex(tone);
      sandInst.setColorAt(i, _col);
    }
    sandInst.instanceMatrix.needsUpdate = true;
    if (sandInst.instanceColor) sandInst.instanceColor.needsUpdate = true;
    this.root.add(sandInst);
    this.disposables.push(sandMoundGeo, sandMoundMat);

    // 2. Graded River & Sea Gravel / Pebble / Cobble Clusters
    const pebbleGeo = new THREE.DodecahedronGeometry(0.42, 1);
    pebbleGeo.scale(1.32, 0.56, 1.05);
    const pebbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures?.riverbedSubstrate.map ?? null,
      normalMap: textures?.riverbedSubstrate.normalMap ?? null,
      roughness: 0.72,
      metalness: 0.06,
    });
    const gravelInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, this.counts.gravelCobbles);
    const gravelPalette = [0xa89b84, 0x877c6a, 0x69645b, 0x4f4c46, 0xc2b295, 0x746552];
    for (let i = 0; i < this.counts.gravelCobbles; i++) {
      const p = pickCoords(i, this.counts.gravelCobbles);
      _dummy.position.set(p.x, p.y + 0.04, p.z);
      _dummy.rotation.set((i % 3) * 0.14, i * 0.9, (i % 2) * 0.12);
      const s = 0.55 + (i % 6) * 0.34;
      _dummy.scale.set(s * 1.1, s * 0.78, s * 0.96);
      _dummy.updateMatrix();
      gravelInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(gravelPalette[i % gravelPalette.length]);
      gravelInst.setColorAt(i, _col);
    }
    gravelInst.instanceMatrix.needsUpdate = true;
    if (gravelInst.instanceColor) gravelInst.instanceColor.needsUpdate = true;
    this.root.add(gravelInst);
    this.disposables.push(pebbleGeo, pebbleMat);

    // 3. Multi-Blade Swaying Seagrass / Vallisneria Meadows + Sculpted Kelp Fronds
    const injectCurrentSway = (mat: THREE.MeshStandardMaterial, heightMax: number, key: string) => {
      mat.customProgramCacheKey = () => key;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = this.floraUniforms.uTime;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\nuniform float uTime;`)
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float floraH = clamp(position.y / ${heightMax.toFixed(1)}, 0.0, 1.0);
            transformed.x += sin(uTime * 1.85 + position.y * 0.9) * floraH * floraH * 0.42;
            transformed.z += cos(uTime * 1.45 + position.y * 0.7) * floraH * floraH * 0.28;`
          );
      };
    };

    const grassGeo = buildSeagrassTuftGeometry();
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    injectCurrentSway(grassMat, 2.2, 'benthic-seagrass-sway-v1');
    const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, this.counts.seagrassTufts);
    const grassPalette = [0x2e7d32, 0x3b8c47, 0x4b9440, 0x256d5b, 0x558b2f];
    for (let i = 0; i < this.counts.seagrassTufts; i++) {
      const p = pickCoords(i, this.counts.seagrassTufts);
      _dummy.position.set(p.x, p.y - 0.05, p.z);
      _dummy.rotation.set(0, i * 0.75, 0);
      const sc = 0.75 + (i % 5) * 0.22;
      _dummy.scale.set(sc, sc * (0.85 + (i % 3) * 0.28), sc);
      _dummy.updateMatrix();
      grassInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(
        p.zone === 'hadal' || p.zone === 'primordial'
          ? 0x1e5954
          : grassPalette[i % grassPalette.length]
      );
      grassInst.setColorAt(i, _col);
    }
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    this.root.add(grassInst);
    this.disposables.push(grassGeo, grassMat);

    const kelpGeo = buildKelpFrondGeometry();
    const kelpMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.58,
      side: THREE.DoubleSide,
    });
    injectCurrentSway(kelpMat, 6.2, 'benthic-kelp-sway-v1');
    const kelpInst = new THREE.InstancedMesh(kelpGeo, kelpMat, this.counts.kelpFronds);
    const kelpPalette = [0x365314, 0x3f6212, 0x4d7c0f, 0x166534, 0x115e59];
    for (let i = 0; i < this.counts.kelpFronds; i++) {
      const p = pickCoords(i, this.counts.kelpFronds);
      _dummy.position.set(p.x, p.y - 0.08, p.z);
      _dummy.rotation.set(0, i * 1.15, 0);
      const sc = 0.65 + (i % 5) * 0.24;
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      kelpInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(p.zone === 'hadal' ? 0x0f766e : kelpPalette[i % kelpPalette.length]);
      kelpInst.setColorAt(i, _col);
    }
    kelpInst.instanceMatrix.needsUpdate = true;
    if (kelpInst.instanceColor) kelpInst.instanceColor.needsUpdate = true;
    this.root.add(kelpInst);
    this.disposables.push(kelpGeo, kelpMat);

    // 4. Branching Corals, Tube Sponges & Hydrothermal Sulfide Tubeworms
    const coralGeo = buildBranchingCoralGeometry();
    const coralMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      emissive: new THREE.Color(0x0a2e38),
      emissiveIntensity: 0.28,
    });
    const coralInst = new THREE.InstancedMesh(coralGeo, coralMat, this.counts.branchingCorals);
    const coralPalette = [0xf43f5e, 0xfb923c, 0x2dd4bf, 0xa855f7, 0xfacc15, 0x38bdf8];
    for (let i = 0; i < this.counts.branchingCorals; i++) {
      const p = pickCoords(i, this.counts.branchingCorals);
      _dummy.position.set(p.x, p.y - 0.04, p.z);
      _dummy.rotation.set(0, i * 1.4, 0);
      const sc = 0.75 + (i % 4) * 0.3;
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      coralInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(coralPalette[i % coralPalette.length]);
      coralInst.setColorAt(i, _col);
    }
    coralInst.instanceMatrix.needsUpdate = true;
    if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
    this.root.add(coralInst);
    this.disposables.push(coralGeo, coralMat);

    const spongeGeo = buildTubeSpongeGeometry();
    const spongeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 });
    const spongeInst = new THREE.InstancedMesh(spongeGeo, spongeMat, this.counts.tubeSponges);
    const spongePalette = [0xeab308, 0xf97316, 0xd946ef, 0x06b6d4, 0x84cc16];
    for (let i = 0; i < this.counts.tubeSponges; i++) {
      const p = pickCoords(i, this.counts.tubeSponges);
      _dummy.position.set(p.x, p.y - 0.02, p.z);
      _dummy.rotation.set(0, i * 0.9, 0);
      _dummy.scale.setScalar(0.8 + (i % 4) * 0.25);
      _dummy.updateMatrix();
      spongeInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(spongePalette[i % spongePalette.length]);
      spongeInst.setColorAt(i, _col);
    }
    spongeInst.instanceMatrix.needsUpdate = true;
    if (spongeInst.instanceColor) spongeInst.instanceColor.needsUpdate = true;
    this.root.add(spongeInst);
    this.disposables.push(spongeGeo, spongeMat);

    const wormGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.35, 5);
    wormGeo.translate(0, 0.675, 0);
    const wormMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: new THREE.Color(0x991b1b),
      emissiveIntensity: 0.45,
      roughness: 0.6,
    });
    const wormInst = new THREE.InstancedMesh(wormGeo, wormMat, this.counts.hydrothermalTubeworms);
    for (let i = 0; i < this.counts.hydrothermalTubeworms; i++) {
      // Concentrated in Deep Lake, Hadal Cavern vents, and Primordial Expanse vents
      const targetIdx = Math.floor(0.58 * this.counts.hydrothermalTubeworms) + i;
      const p = pickCoords(targetIdx % this.counts.hydrothermalTubeworms, this.counts.hydrothermalTubeworms);
      const isDeep = p.zone === 'deep_lake' || p.zone === 'hadal' || p.zone === 'primordial' || p.zone === 'primary';
      const wx = isDeep ? p.x : -14 + (i % 12) * 3.5;
      const wz = isDeep ? p.z : -540 + Math.floor(i / 12) * 4.5;
      const wy = isDeep ? p.y : sampleBedY('deep_lake', wx, wz);
      _dummy.position.set(wx, wy - 0.04, wz);
      _dummy.rotation.set(((i % 3) - 1) * 0.16, i * 0.8, ((i % 2) - 0.5) * 0.18);
      _dummy.scale.set(1, 0.7 + (i % 4) * 0.35, 1);
      _dummy.updateMatrix();
      wormInst.setMatrixAt(i, _dummy.matrix);
    }
    wormInst.instanceMatrix.needsUpdate = true;
    this.root.add(wormInst);
    this.disposables.push(wormGeo, wormMat);

    // 5. Benthic Sea Fauna: Starfish, Sea Urchins, Giant Clams, Gliding Bottom Rays, and Sand Crabs
    const starGeo = buildStarfishGeometry();
    const starMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 });
    const starInst = new THREE.InstancedMesh(starGeo, starMat, this.counts.starfish);
    const starPalette = [0xef4444, 0xf97316, 0xec4899, 0x8b5cf6, 0xf59e0b];
    for (let i = 0; i < this.counts.starfish; i++) {
      const p = pickCoords(i, this.counts.starfish);
      _dummy.position.set(p.x, p.y + 0.04, p.z);
      _dummy.rotation.set(0, i * 1.3, 0);
      _dummy.scale.setScalar(0.8 + (i % 4) * 0.25);
      _dummy.updateMatrix();
      starInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(starPalette[i % starPalette.length]);
      starInst.setColorAt(i, _col);
    }
    starInst.instanceMatrix.needsUpdate = true;
    if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
    this.root.add(starInst);
    this.disposables.push(starGeo, starMat);

    const urchinGeo = buildUrchinGeometry();
    const urchinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52 });
    const urchinInst = new THREE.InstancedMesh(urchinGeo, urchinMat, this.counts.seaUrchins);
    const urchinPalette = [0x3b0764, 0x581c87, 0x881337, 0x1e1b4b];
    for (let i = 0; i < this.counts.seaUrchins; i++) {
      const p = pickCoords(i, this.counts.seaUrchins);
      _dummy.position.set(p.x, p.y + 0.03, p.z);
      _dummy.rotation.set(0, i * 0.9, 0);
      _dummy.scale.setScalar(0.85 + (i % 3) * 0.3);
      _dummy.updateMatrix();
      urchinInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(urchinPalette[i % urchinPalette.length]);
      urchinInst.setColorAt(i, _col);
    }
    urchinInst.instanceMatrix.needsUpdate = true;
    if (urchinInst.instanceColor) urchinInst.instanceColor.needsUpdate = true;
    this.root.add(urchinInst);
    this.disposables.push(urchinGeo, urchinMat);

    const clamGeo = new THREE.SphereGeometry(0.42, 7, 5);
    clamGeo.scale(1.35, 0.58, 0.95);
    const clamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
    const clamInst = new THREE.InstancedMesh(clamGeo, clamMat, this.counts.clams);
    const clamPalette = [0x94a3b8, 0xcbd5e1, 0x64748b, 0xd6d3d1];
    for (let i = 0; i < this.counts.clams; i++) {
      const p = pickCoords(i, this.counts.clams);
      _dummy.position.set(p.x, p.y + 0.05, p.z);
      _dummy.rotation.set((i % 2) * 0.12, i * 0.7, 0);
      _dummy.scale.setScalar(0.75 + (i % 4) * 0.28);
      _dummy.updateMatrix();
      clamInst.setMatrixAt(i, _dummy.matrix);
      _col.setHex(clamPalette[i % clamPalette.length]);
      clamInst.setColorAt(i, _col);
    }
    clamInst.instanceMatrix.needsUpdate = true;
    if (clamInst.instanceColor) clamInst.instanceColor.needsUpdate = true;
    this.root.add(clamInst);
    this.disposables.push(clamGeo, clamMat);

    // Benthic Stingrays / Bottom Flatfish gliding over sandy bottoms
    const rayGeo = buildBottomRayGeometry();
    const rayMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48 });
    this.rayInst = new THREE.InstancedMesh(rayGeo, rayMat, this.counts.benthicRays);
    this.rayInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const rayPalette = [0x78716c, 0x57534e, 0x4b5563, 0x85745e];
    for (let i = 0; i < this.counts.benthicRays; i++) {
      const p = pickCoords(i, this.counts.benthicRays);
      const zone: BenthicRayAgent['zone'] =
        p.zone === 'hadal' || p.zone === 'plain' ? 'deep_lake' : p.zone;
      this.rayAgents.push({
        cx: p.x,
        cy: p.y + 1.1 + (i % 3) * 0.4,
        cz: p.z,
        radius: 6 + (i % 5) * 2.2,
        speed: 0.35 + (i % 4) * 0.09,
        phase: i * 1.17,
        scale: 0.85 + (i % 3) * 0.25,
        zone,
      });
      _col.setHex(rayPalette[i % rayPalette.length]);
      this.rayInst.setColorAt(i, _col);
    }
    if (this.rayInst.instanceColor) this.rayInst.instanceColor.needsUpdate = true;
    this.root.add(this.rayInst);
    this.disposables.push(rayGeo, rayMat);

    // Benthic Sand & Gravel Crabs across all lakes, caverns & trenches
    const crabGeo = new THREE.BoxGeometry(0.42, 0.14, 0.32);
    const crabMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 });
    this.crabInst = new THREE.InstancedMesh(crabGeo, crabMat, this.counts.benthicCrabs);
    this.crabInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const crabPalette = [0xc2410c, 0x9a3412, 0xb45309, 0xd4d4d8];
    for (let i = 0; i < this.counts.benthicCrabs; i++) {
      const p = pickCoords(i, this.counts.benthicCrabs);
      this.crabAgents.push({
        x: p.x,
        y: p.y + 0.08,
        z: p.z,
        phase: i * 0.88,
        scale: 0.85 + (i % 3) * 0.22,
        zone: p.zone === 'plain' ? 'hadal' : p.zone,
      });
      _col.setHex(p.zone === 'hadal' ? 0xe2e8f0 : crabPalette[i % crabPalette.length]);
      this.crabInst.setColorAt(i, _col);
    }
    if (this.crabInst.instanceColor) this.crabInst.instanceColor.needsUpdate = true;
    this.root.add(this.crabInst);
    this.disposables.push(crabGeo, crabMat);

    scene.add(this.root);
  }

  public update(
    _dt: number,
    elapsed: number,
    observerPos: THREE.Vector3,
    mobileMode = false,
    chernobogAwakened = false,
    visible = true,
    cadenceScale = 1
  ): void {
    this.root.visible = visible;
    if (!visible) return;
    this.frameTick++;
    this.floraUniforms.uTime.value = elapsed;

    const scale = Math.max(1, Math.round(cadenceScale));
    const rayCadence = (mobileMode ? 4 : 2) * scale;
    const crabCadence = (mobileMode ? 6 : 3) * scale;
    const panicMult = chernobogAwakened ? 2.3 : 1.0;

    // Update moving rays & crabs at throttled cadence, zero heap allocation
    if (this.frameTick % rayCadence === 0) {
      for (let i = 0; i < this.rayAgents.length; i++) {
        const r = this.rayAgents[i];
        const a = elapsed * r.speed * panicMult + r.phase;
        const rx = r.cx + Math.cos(a) * r.radius * (chernobogAwakened ? 1.45 : 1.0);
        const rz = r.cz + Math.sin(a) * r.radius * (chernobogAwakened ? 1.45 : 1.0);
        _dummy.position.set(rx, r.cy + Math.sin(elapsed * 1.4 * panicMult + r.phase) * 0.25, rz);
        _dummy.rotation.set(0, -a + Math.PI * 0.5, Math.sin(elapsed * 2.5 * panicMult + r.phase) * 0.12);
        _dummy.scale.setScalar(r.scale);
        _dummy.updateMatrix();
        this.rayInst.setMatrixAt(i, _dummy.matrix);
      }
      this.rayInst.instanceMatrix.needsUpdate = true;
    }

    if (this.frameTick % crabCadence === 0) {
      for (let i = 0; i < this.crabAgents.length; i++) {
        const c = this.crabAgents[i];
        const distSq = (c.x - observerPos.x) ** 2 + (c.z - observerPos.z) ** 2;
        const scuttle =
          chernobogAwakened || distSq < 9000
            ? Math.sin(elapsed * 1.8 * panicMult + c.phase) * (chernobogAwakened ? 1.3 : 0.65)
            : 0;
        _dummy.position.set(c.x + scuttle, c.y, c.z + Math.cos(elapsed * 1.2 * panicMult + c.phase) * 0.28);
        _dummy.rotation.set(0, c.phase + Math.sin(elapsed * panicMult + c.phase) * 0.28, 0);
        _dummy.scale.setScalar(c.scale);
        _dummy.updateMatrix();
        this.crabInst.setMatrixAt(i, _dummy.matrix);
      }
      this.crabInst.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
    for (let i = 0; i < this.disposables.length; i++) {
      this.disposables[i].dispose();
    }
    this.disposables.length = 0;
  }
}
