import * as THREE from 'three';
import {
  ABYSSAL_SHAFT_CENTER,
  HADAL_CAVERN_BOUNDS,
  SUNKEN_PLAIN_BOUNDS,
} from './deepLakeExpansion';

export interface HadalCavernExpansionRefs {
  root: THREE.Group;
  sunkenShipsCount: number;
  sunkenAircraftCount: number;
  sunkenStructuresCount: number;
  update: (
    elapsed: number,
    cameraPos: THREE.Vector3,
    cherenkovBoost?: number,
    secondaryObserverPos?: THREE.Vector3 | null
  ) => void;
  dispose: () => void;
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  return (
    (hash2D(ix, iy) * (1 - ux) + hash2D(ix + 1, iy) * ux) * (1 - uy) +
    (hash2D(ix, iy + 1) * (1 - ux) + hash2D(ix + 1, iy + 1) * ux) * uy
  );
}

function createSubterraneanPBRSet(
  mode: 'sand' | 'basalt',
  repeatX: number,
  repeatY: number
): { map: THREE.DataTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } {
  const size = 192;
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 8.0;
      const ny = (y / size) * 8.0;
      let h = 0.5;
      if (mode === 'sand') {
        const ripple = Math.sin(nx * 2.4 + Math.cos(ny * 1.1) * 1.3) * 0.5 + 0.5;
        const grain = smoothNoise2D(nx * 5.0, ny * 5.0);
        const pebble = Math.pow(smoothNoise2D(nx * 3.1, ny * 3.1), 2.2);
        h = THREE.MathUtils.clamp(ripple * 0.52 + grain * 0.28 + pebble * 0.2, 0, 1);
        const v = 96 + h * 88;
        const i = (y * size + x) * 4;
        albedo[i] = Math.min(240, Math.round(v * 1.05));
        albedo[i + 1] = Math.min(230, Math.round(v * 0.96));
        albedo[i + 2] = Math.min(210, Math.round(v * 0.8));
        albedo[i + 3] = 255;
        const rv = Math.round(THREE.MathUtils.clamp(0.92 - h * 0.14, 0.72, 0.96) * 255);
        rough[i] = rv;
        rough[i + 1] = rv;
        rough[i + 2] = rv;
        rough[i + 3] = 255;
      } else {
        const strata = Math.sin(ny * 3.5 + smoothNoise2D(nx, ny) * 2.8) * 0.5 + 0.5;
        const fracture = Math.abs(smoothNoise2D(nx * 2.4, ny * 2.4) - 0.5) * 2.0;
        h = THREE.MathUtils.clamp(strata * 0.45 + fracture * 0.4 + smoothNoise2D(nx * 6, ny * 6) * 0.15, 0, 1);
        const shade = 0.48 + h * 0.52;
        const i = (y * size + x) * 4;
        albedo[i] = Math.min(255, Math.round(62 * shade));
        albedo[i + 1] = Math.min(255, Math.round(70 * shade));
        albedo[i + 2] = Math.min(255, Math.round(86 * shade));
        albedo[i + 3] = 255;
        const rv = Math.round(THREE.MathUtils.clamp(0.94 - h * 0.2, 0.6, 0.98) * 255);
        rough[i] = rv;
        rough[i + 1] = rv;
        rough[i + 2] = rv;
        rough[i + 3] = 255;
      }
      height[y * size + x] = h;
    }
  }

  const strength = mode === 'sand' ? 2.2 : 3.4;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (height[y * size + xm] - height[y * size + xp]) * strength;
      const dy = (height[ym * size + x] - height[yp * size + x]) * strength;
      const len = Math.hypot(dx, dy, 1.0);
      const i = (y * size + x) * 4;
      normal[i] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      normal[i + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      normal[i + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
      normal[i + 3] = 255;
    }
  }

  const wrap = (tex: THREE.DataTexture, isColor: boolean) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrap(new THREE.DataTexture(albedo, size, size, THREE.RGBAFormat), true),
    normalMap: wrap(new THREE.DataTexture(normal, size, size, THREE.RGBAFormat), false),
    roughnessMap: wrap(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false),
  };
}

function getSunkenPlainSeabedY(wx: number, wz: number, sx: number, sz: number, rShaft: number): number {
  const dist = Math.hypot(wx - sx, wz - sz);
  const rimSlope = THREE.MathUtils.clamp((dist - (rShaft + 8)) / 145, 0, 1);
  const ripples =
    Math.sin(wx * 0.055) * Math.cos(wz * 0.055) * 1.15 +
    Math.sin(wx * 0.14 - wz * 0.11) * 0.45;
  return SUNKEN_PLAIN_BOUNDS.floorY + rimSlope * rimSlope * 4.5 + ripples * Math.min(1, (dist - rShaft) / 14);
}

/**
 * Builds the watertight, sculpted 3-tier Cave Dive Tunnel & Hadal Cavern:
 *  1) 900-ft Open-Space Sunken Plain (Y = -42..+4m): contoured annular sand/gravel floor,
 *     sculpted basalt ceiling vault with circular 76m skylight shaft cutout, & grounded wrecks.
 *  2) Descending Abyssal Shaft (Y = -42..-255m): radially displaced basalt shaft wall cleanly
 *     welded from the Sunken Plain collar down into the Hadal Cavern roof cutout.
 *  3) 150,000-ft (45.7 km) Hadal Cavern Cathedral Dome (Y = -420..-245m): true elliptical
 *     cavern dome with open shaft portal hole cut cleanly (zero backface BoxGeometry ceiling lid!).
 *  4) Crisp Cave-Diving Guidance Trail & Flare Beacons.
 */
export function buildHadalCavernExpansion(scene: THREE.Scene): HadalCavernExpansionRefs {
  const root = new THREE.Group();
  root.name = 'HadalCavern150kFtRoot';
  const disposables: Array<{ dispose: () => void }> = [];

  const sandPbr = createSubterraneanPBRSet('sand', 14, 14);
  const basaltPbr = createSubterraneanPBRSet('basalt', 12, 16);
  const domePbr = createSubterraneanPBRSet('basalt', 18, 12);
  disposables.push(
    sandPbr.map,
    sandPbr.normalMap,
    sandPbr.roughnessMap,
    basaltPbr.map,
    basaltPbr.normalMap,
    basaltPbr.roughnessMap,
    domePbr.map,
    domePbr.normalMap,
    domePbr.roughnessMap
  );

  const obsidianRockMat = new THREE.MeshStandardMaterial({
    color: 0x3b4450,
    map: basaltPbr.map,
    normalMap: basaltPbr.normalMap,
    normalScale: new THREE.Vector2(1.75, 1.75),
    roughnessMap: basaltPbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.08,
  });
  const plainBedMat = new THREE.MeshStandardMaterial({
    color: 0x948468,
    map: sandPbr.map,
    normalMap: sandPbr.normalMap,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughnessMap: sandPbr.roughnessMap,
    roughness: 0.92,
    metalness: 0.04,
  });
  const cavernWallMat = new THREE.MeshStandardMaterial({
    color: 0x26313e,
    map: domePbr.map,
    normalMap: domePbr.normalMap,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: domePbr.roughnessMap,
    roughness: 0.91,
    metalness: 0.08,
  });
  const wreckedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e30,
    roughness: 0.72,
    metalness: 0.56,
  });
  const hullPaintMat = new THREE.MeshStandardMaterial({
    color: 0x2c4257,
    roughness: 0.62,
    metalness: 0.48,
  });
  const aircraftMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.52,
    metalness: 0.64,
  });
  const concreteRuinMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    metalness: 0.08,
  });
  const cherenkovCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x2563eb,
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0.9,
  });
  const violetCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7c3aed,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const magmaGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.85,
    roughness: 0.35,
  });
  const ringBeaconMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.68,
  });
  disposables.push(
    obsidianRockMat,
    plainBedMat,
    cavernWallMat,
    wreckedSteelMat,
    hullPaintMat,
    aircraftMat,
    concreteRuinMat,
    cherenkovCrystalMat,
    violetCrystalMat,
    magmaGlowMat,
    ringBeaconMat
  );

  const sx = ABYSSAL_SHAFT_CENTER.x; // -12
  const sz = ABYSSAL_SHAFT_CENTER.z; // -568
  const rShaft = ABYSSAL_SHAFT_CENTER.radius; // 38
  const plainFloorY = SUNKEN_PLAIN_BOUNDS.floorY; // -42

  // =========================================================================
  // TIER 1: 900-FT SUNKEN PLAIN (Watertight Contoured Annular Seabed + Vaulted Ceiling)
  // =========================================================================
  const plainGroup = new THREE.Group();
  plainGroup.name = 'SunkenPlain900ft';

  const outerPlainRadiusX = 212;
  const outerPlainRadiusZ = 185;
  const radialSegs = 64;
  const ringSegs = 22;

  // A. Continuous Annular Seabed Floor (r = rShaft .. outerRadius, ZERO overlapping box seams!)
  const floorPos: number[] = [];
  const floorUvs: number[] = [];
  const floorIdx: number[] = [];
  for (let ir = 0; ir <= ringSegs; ir++) {
    const rt = ir / ringSegs;
    const smoothT = rt * rt * (3 - 2 * rt);
    for (let ia = 0; ia <= radialSegs; ia++) {
      const u = ia / radialSegs;
      const ang = u * Math.PI * 2;
      const rx = THREE.MathUtils.lerp(rShaft, outerPlainRadiusX, rt);
      const rz = THREE.MathUtils.lerp(rShaft, outerPlainRadiusZ, rt);
      const wx = sx + Math.cos(ang) * rx;
      const wz = sz + Math.sin(ang) * rz;
      const wy =
        ir === 0
          ? plainFloorY
          : getSunkenPlainSeabedY(wx, wz, sx, sz, rShaft) + smoothT * 3.0;
      floorPos.push(wx, wy, wz);
      floorUvs.push(Math.cos(ang) * rt * 6, Math.sin(ang) * rt * 6);
    }
  }
  const ringStride = radialSegs + 1;
  for (let ir = 0; ir < ringSegs; ir++) {
    for (let ia = 0; ia < radialSegs; ia++) {
      const a = ir * ringStride + ia;
      const b = a + 1;
      const c = a + ringStride;
      const d = c + 1;
      // Upward-facing winding (+Y)
      floorIdx.push(a, b, d);
      floorIdx.push(a, d, c);
    }
  }
  const plainFloorGeo = new THREE.BufferGeometry();
  plainFloorGeo.setAttribute('position', new THREE.Float32BufferAttribute(floorPos, 3));
  plainFloorGeo.setAttribute('uv', new THREE.Float32BufferAttribute(floorUvs, 2));
  plainFloorGeo.setIndex(floorIdx);
  plainFloorGeo.computeVertexNormals();
  const plainFloorMesh = new THREE.Mesh(plainFloorGeo, plainBedMat);
  plainGroup.add(plainFloorMesh);

  // B. Contoured Perimeter Basalt Canyon Wall + Sculpted Annular Cave Ceiling (r = rShaft .. outerRadius)
  const ceilPos: number[] = [];
  const ceilUvs: number[] = [];
  const ceilIdx: number[] = [];
  const cRings = 24;
  for (let ir = 0; ir <= cRings; ir++) {
    const rt = ir / cRings;
    for (let ia = 0; ia <= radialSegs; ia++) {
      const u = ia / radialSegs;
      const ang = u * Math.PI * 2;
      let wx: number;
      let wy: number;
      let wz: number;
      if (rt < 0.72) {
        // Vaulted cave roof rising from shaft rim collar (Y=+4m at r=38m) out to perimeter canyon wall (Y=-6m)
        const roofT = rt / 0.72;
        const rx = THREE.MathUtils.lerp(rShaft - 1.5, outerPlainRadiusX - 8, roofT);
        const rz = THREE.MathUtils.lerp(rShaft - 1.5, outerPlainRadiusZ - 8, roofT);
        wx = sx + Math.cos(ang) * rx;
        wz = sz + Math.sin(ang) * rz;
        const rockArch = Math.sin(roofT * Math.PI) * 5.2 + Math.sin(ang * 7 + roofT * 6) * 1.4;
        wy = THREE.MathUtils.lerp(SUNKEN_PLAIN_BOUNDS.ceilingY + 2.5, -6.5, roofT * roofT) + rockArch;
      } else {
        // Vertical perimeter basalt canyon wall curving cleanly down into the seabed at r = outerRadius
        const wallT = (rt - 0.72) / 0.28;
        const rx = THREE.MathUtils.lerp(outerPlainRadiusX - 8, outerPlainRadiusX + 6, Math.sin(wallT * Math.PI * 0.5));
        const rz = THREE.MathUtils.lerp(outerPlainRadiusZ - 8, outerPlainRadiusZ + 6, Math.sin(wallT * Math.PI * 0.5));
        wx = sx + Math.cos(ang) * rx;
        wz = sz + Math.sin(ang) * rz;
        wy = THREE.MathUtils.lerp(-6.5, plainFloorY - 2.0, wallT);
      }
      ceilPos.push(wx, wy, wz);
      ceilUvs.push(u * 10, rt * 4);
    }
  }
  for (let ir = 0; ir < cRings; ir++) {
    for (let ia = 0; ia < radialSegs; ia++) {
      const a = ir * ringStride + ia;
      const b = a + 1;
      const c = a + ringStride;
      const d = c + 1;
      // Downward / inward winding (-Y & inward radial)
      ceilIdx.push(a, b, d);
      ceilIdx.push(a, d, c);
    }
  }
  const plainVaultGeo = new THREE.BufferGeometry();
  plainVaultGeo.setAttribute('position', new THREE.Float32BufferAttribute(ceilPos, 3));
  plainVaultGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ceilUvs, 2));
  plainVaultGeo.setIndex(ceilIdx);
  plainVaultGeo.computeVertexNormals();
  const plainVaultMesh = new THREE.Mesh(plainVaultGeo, cavernWallMat);
  plainGroup.add(plainVaultMesh);

  // Basalt Collar Lip connecting Upper Deep Lake seabed cutout (Y=+2..+8) smoothly down to Sunken Plain Floor (Y=-42)
  const collarLipGeo = new THREE.CylinderGeometry(rShaft + 3.5, rShaft, 48, 42, 6, true);
  // Flip faces inward cleanly using BackSide rock material clone so shaft upper sleeve is solid from inside
  const collarSleeveMat = cavernWallMat.clone();
  collarSleeveMat.side = THREE.BackSide;
  const collarLipMesh = new THREE.Mesh(collarLipGeo, collarSleeveMat);
  collarLipMesh.position.set(sx, -18, sz);
  plainGroup.add(collarLipMesh);

  const collarGeo = new THREE.TorusGeometry(rShaft + 1.8, 3.0, 10, 44);
  const collarMesh = new THREE.Mesh(collarGeo, obsidianRockMat);
  collarMesh.position.set(sx, plainFloorY - 0.5, sz);
  collarMesh.rotation.x = Math.PI / 2;
  plainGroup.add(collarMesh);

  const collarRingGeo = new THREE.TorusGeometry(rShaft + 0.6, 0.42, 6, 44);
  const collarRing = new THREE.Mesh(collarRingGeo, ringBeaconMat);
  collarRing.position.set(sx, plainFloorY + 0.9, sz);
  collarRing.rotation.x = Math.PI / 2;
  plainGroup.add(collarRing);
  disposables.push(plainFloorGeo, plainVaultGeo, collarLipGeo, collarSleeveMat, collarGeo, collarRingGeo);

  // Sunken Ship #1: 46m Broken Hydro-Research Cargo Ship wreck at (-96, seabedY, -592)
  const buildSunkenShip = (x: number, y: number, z: number, yaw: number) => {
    const ship = new THREE.Group();
    ship.position.set(x, y, z);
    ship.rotation.set(0.08, yaw, -0.14);

    const hullGeo = new THREE.BoxGeometry(42, 7.5, 10.5);
    const bowGeo = new THREE.ConeGeometry(6.2, 14, 4);
    const bridgeGeo = new THREE.BoxGeometry(9.5, 8.2, 8.2);
    const mastGeo = new THREE.CylinderGeometry(0.28, 0.42, 14, 8);
    const funnelGeo = new THREE.CylinderGeometry(1.4, 1.8, 6.2, 10);
    disposables.push(hullGeo, bowGeo, bridgeGeo, mastGeo, funnelGeo);

    const hull = new THREE.Mesh(hullGeo, wreckedSteelMat);
    hull.position.set(0, 3.4, 0);
    ship.add(hull);

    const bow = new THREE.Mesh(bowGeo, hullPaintMat);
    bow.position.set(27, 4.0, 0);
    bow.rotation.set(0, Math.PI * 0.25, -Math.PI * 0.5);
    ship.add(bow);

    const bridge = new THREE.Mesh(bridgeGeo, hullPaintMat);
    bridge.position.set(-10, 10.2, 0);
    ship.add(bridge);

    const mast = new THREE.Mesh(mastGeo, wreckedSteelMat);
    mast.position.set(8, 12.8, 0);
    mast.rotation.z = 0.22;
    ship.add(mast);

    const funnel = new THREE.Mesh(funnelGeo, wreckedSteelMat);
    funnel.position.set(-15, 12.0, 0);
    ship.add(funnel);

    plainGroup.add(ship);
  };
  buildSunkenShip(-96, getSunkenPlainSeabedY(-96, -592, sx, sz, rShaft) - 0.5, -592, 0.48);

  // Sunken Ship #2: 22m Sunken Patrol Submarine wreck at (+88, seabedY, -508)
  const buildSunkenSub = (x: number, y: number, z: number, yaw: number) => {
    const sub = new THREE.Group();
    sub.position.set(x, y, z);
    sub.rotation.set(-0.07, yaw, 0.19);

    const bodyGeo = new THREE.CylinderGeometry(2.6, 2.3, 20, 14);
    const noseGeo = new THREE.SphereGeometry(2.55, 12, 10);
    const towerGeo = new THREE.BoxGeometry(2.2, 3.6, 5.2);
    disposables.push(bodyGeo, noseGeo, towerGeo);

    const body = new THREE.Mesh(bodyGeo, hullPaintMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 2.4;
    sub.add(body);

    const nose = new THREE.Mesh(noseGeo, hullPaintMat);
    nose.position.set(0, 2.4, 10.0);
    sub.add(nose);

    const tower = new THREE.Mesh(towerGeo, wreckedSteelMat);
    tower.position.set(0, 5.6, 1.5);
    sub.add(tower);

    plainGroup.add(sub);
  };
  buildSunkenSub(88, getSunkenPlainSeabedY(88, -508, sx, sz, rShaft) - 0.5, -508, -0.68);

  // Sunken Aircraft x2: Twin crashed military/hydro transport aircraft
  const buildSunkenAircraft = (x: number, y: number, z: number, yaw: number, roll: number) => {
    const plane = new THREE.Group();
    plane.position.set(x, y, z);
    plane.rotation.set(0.11, yaw, roll);

    const fuseGeo = new THREE.CylinderGeometry(1.4, 1.0, 19, 10);
    const wingGeo = new THREE.BoxGeometry(22, 0.45, 4.2);
    const tailWingGeo = new THREE.BoxGeometry(7.8, 0.35, 2.2);
    const finGeo = new THREE.BoxGeometry(0.45, 4.4, 3.2);
    disposables.push(fuseGeo, wingGeo, tailWingGeo, finGeo);

    const fuse = new THREE.Mesh(fuseGeo, aircraftMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.position.y = 1.6;
    plane.add(fuse);

    const wing = new THREE.Mesh(wingGeo, aircraftMat);
    wing.position.set(0, 1.9, 1.5);
    wing.rotation.y = 0.08;
    plane.add(wing);

    const tailWing = new THREE.Mesh(tailWingGeo, wreckedSteelMat);
    tailWing.position.set(0, 2.1, -8.2);
    plane.add(tailWing);

    const fin = new THREE.Mesh(finGeo, wreckedSteelMat);
    fin.position.set(0, 4.1, -8.0);
    plane.add(fin);

    plainGroup.add(plane);
  };
  buildSunkenAircraft(86, getSunkenPlainSeabedY(86, -624, sx, sz, rShaft) - 0.4, -624, 2.25, -0.24);
  buildSunkenAircraft(-108, getSunkenPlainSeabedY(-108, -492, sx, sz, rShaft) - 0.4, -492, 0.85, 0.31);

  // Sunken Structures x3
  const buildSunkenStructure = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number) => {
    const ruin = new THREE.Group();
    ruin.position.set(x, y, z);
    ruin.rotation.y = yaw;

    const baseGeo = new THREE.BoxGeometry(w, h * 0.55, d);
    const roofGeo = new THREE.BoxGeometry(w * 0.86, 1.2, d * 0.88);
    const colGeo = new THREE.BoxGeometry(1.6, h, 1.6);
    const pipeGeo = new THREE.CylinderGeometry(1.1, 1.1, w * 1.1, 10);
    disposables.push(baseGeo, roofGeo, colGeo, pipeGeo);

    const base = new THREE.Mesh(baseGeo, concreteRuinMat);
    base.position.y = h * 0.27;
    ruin.add(base);

    const roof = new THREE.Mesh(roofGeo, wreckedSteelMat);
    roof.position.set(0.8, h * 0.92, 0);
    roof.rotation.z = -0.14;
    ruin.add(roof);

    for (const cx of [-w * 0.42, w * 0.42]) {
      for (const cz of [-d * 0.4, d * 0.4]) {
        const col = new THREE.Mesh(colGeo, concreteRuinMat);
        col.position.set(cx, h * 0.5, cz);
        ruin.add(col);
      }
    }

    const pipe = new THREE.Mesh(pipeGeo, hullPaintMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, h * 0.66, d * 0.5 + 1.4);
    ruin.add(pipe);

    plainGroup.add(ruin);
  };
  buildSunkenStructure(-74, getSunkenPlainSeabedY(-74, -654, sx, sz, rShaft) - 0.6, -654, 22, 11, 16, 0.25);
  buildSunkenStructure(66, getSunkenPlainSeabedY(66, -568, sx, sz, rShaft) - 0.6, -568, 18, 9.5, 14, -0.4);
  buildSunkenStructure(-18, getSunkenPlainSeabedY(-18, -668, sx, sz, rShaft) - 0.6, -668, 26, 10.5, 14, 0.08);

  const plainLight = new THREE.PointLight(0x38bdf8, 2.8, 250, 1.15);
  plainLight.position.set(sx, -14, sz);
  plainGroup.add(plainLight);

  root.add(plainGroup);

  // =========================================================================
  // TIER 2: SCULPTED DESCENDING VERTICAL ABYSSAL SHAFT (Y = -42 .. -255m, 76m WIDE)
  // =========================================================================
  const shaftGroup = new THREE.Group();
  shaftGroup.name = 'DescendingShaft900to150k';

  const shaftRadSegs = 44;
  const shaftVertSegs = 24;
  const sPos: number[] = [];
  const sUvs: number[] = [];
  const sIdx: number[] = [];
  for (let iy = 0; iy <= shaftVertSegs; iy++) {
    const vt = iy / shaftVertSegs;
    const wy = THREE.MathUtils.lerp(plainFloorY, HADAL_CAVERN_BOUNDS.ceilingY - 12, vt);
    const baseR = THREE.MathUtils.lerp(rShaft, rShaft + 4.5, vt * vt);
    for (let ir = 0; ir <= shaftRadSegs; ir++) {
      const u = ir / shaftRadSegs;
      const ang = u * Math.PI * 2;
      const wallNoise =
        Math.sin(ang * 6 + vt * 9.0) * 1.65 +
        Math.cos(ang * 11 - vt * 16.0) * 0.85;
      const rad = baseR + wallNoise;
      sPos.push(sx + Math.cos(ang) * rad, wy, sz + Math.sin(ang) * rad);
      sUvs.push(u * 4.0, vt * 6.0);
    }
  }
  const shaftStride = shaftRadSegs + 1;
  for (let iy = 0; iy < shaftVertSegs; iy++) {
    for (let ir = 0; ir < shaftRadSegs; ir++) {
      const a = iy * shaftStride + ir;
      const b = a + 1;
      const c = a + shaftStride;
      const d = c + 1;
      // Inward-facing FrontSide winding
      sIdx.push(a, d, b);
      sIdx.push(a, c, d);
    }
  }
  const shaftWallGeo = new THREE.BufferGeometry();
  shaftWallGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  shaftWallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUvs, 2));
  shaftWallGeo.setIndex(sIdx);
  shaftWallGeo.computeVertexNormals();

  const shaftWall = new THREE.Mesh(shaftWallGeo, cavernWallMat);
  shaftGroup.add(shaftWall);
  disposables.push(shaftWallGeo);

  // Structural basalt ribs & glowing depth marker rings down the vertical shaft
  const ribGeo = new THREE.TorusGeometry(rShaft - 0.5, 1.3, 8, 40);
  const beaconRingGeo = new THREE.TorusGeometry(rShaft - 1.1, 0.34, 6, 40);
  disposables.push(ribGeo, beaconRingGeo);
  for (let i = 0; i < 7; i++) {
    const ry = -62 - i * 29;
    const rib = new THREE.Mesh(ribGeo, obsidianRockMat);
    rib.position.set(sx, ry, sz);
    rib.rotation.x = Math.PI / 2;
    shaftGroup.add(rib);

    const ring = new THREE.Mesh(beaconRingGeo, ringBeaconMat);
    ring.position.set(sx, ry - 1.2, sz);
    ring.rotation.x = Math.PI / 2;
    shaftGroup.add(ring);
  }

  // Central Cherenkov-lit Abyssal Waterfall cascading from the 900-ft collar into the 150,000-ft Cavern
  const waterfallUniforms = {
    uTime: { value: 0 },
    uBoost: { value: 0 },
  };
  const waterfallMat = new THREE.ShaderMaterial({
    uniforms: waterfallUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float streak1 = sin(vUv.x * 38.0 + uTime * 2.1) * 0.5 + 0.5;
        float streak2 = sin(vUv.x * 22.0 - uTime * 3.4 + vUv.y * 12.0) * 0.5 + 0.5;
        float cascade = fract(vUv.y * 5.0 + uTime * 1.45);
        float foam = smoothstep(0.0, 0.35, cascade) * (1.0 - smoothstep(0.6, 1.0, cascade));
        float edgeFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        vec3 baseCol = mix(vec3(0.18, 0.72, 0.98), vec3(0.62, 0.45, 0.98), uBoost * 0.55 + streak2 * 0.25);
        float alpha = (0.14 + streak1 * 0.12 + foam * 0.18) * edgeFade;
        gl_FragColor = vec4(baseCol, alpha);
      }
    `,
  });
  const waterfallGeo = new THREE.CylinderGeometry(8.2, 16.0, 378, 24, 18, true);
  const shaftWaterfall = new THREE.Mesh(waterfallGeo, waterfallMat);
  shaftWaterfall.position.set(sx, -231, sz);
  shaftGroup.add(shaftWaterfall);
  disposables.push(waterfallGeo, waterfallMat);

  root.add(shaftGroup);

  // =========================================================================
  // TIER 3: 150,000-FT HADAL CATHEDRAL CAVERN (Elliptical Dome With Open 76m Shaft Cutout)
  // =========================================================================
  const cavernGroup = new THREE.Group();
  cavernGroup.name = 'HadalCavern150kFt';
  const cavFloorY = HADAL_CAVERN_BOUNDS.floorY; // -420
  const cavWidth = HADAL_CAVERN_BOUNDS.maxX - HADAL_CAVERN_BOUNDS.minX; // 460
  const cavDepth = HADAL_CAVERN_BOUNDS.maxZ - HADAL_CAVERN_BOUNDS.minZ; // 480
  const cavCenterX = (HADAL_CAVERN_BOUNDS.minX + HADAL_CAVERN_BOUNDS.maxX) * 0.5; // -10
  const cavCenterZ = (HADAL_CAVERN_BOUNDS.minZ + HADAL_CAVERN_BOUNDS.maxZ) * 0.5; // -580

  // Contoured sandy/basalt Hadal Cavern Floor
  const cavFloorGeo = new THREE.PlaneGeometry(cavWidth + 40, cavDepth + 40, 48, 48);
  cavFloorGeo.rotateX(-Math.PI / 2);
  const cfPos = cavFloorGeo.attributes.position;
  for (let i = 0; i < cfPos.count; i++) {
    const lx = cfPos.getX(i);
    const lz = cfPos.getZ(i);
    const radial = Math.hypot(lx / (cavWidth * 0.5), lz / (cavDepth * 0.5));
    const shelfLift = Math.pow(THREE.MathUtils.clamp(radial - 0.62, 0, 1), 1.5) * 16.0;
    const ripple = Math.sin(lx * 0.05) * Math.cos(lz * 0.05) * 1.4;
    cfPos.setY(i, cavFloorY + shelfLift + ripple);
  }
  cavFloorGeo.computeVertexNormals();
  const cavFloor = new THREE.Mesh(cavFloorGeo, obsidianRockMat);
  cavFloor.position.set(cavCenterX, 0, cavCenterZ);
  cavernGroup.add(cavFloor);

  // Sculpted Elliptical Basalt Cathedral Vault Shell with REAL r=38m Shaft Skylight Cutout!
  const cRadialSegs = 64;
  const cLatSegs = 26;
  const hadalRx = 242;
  const hadalRz = 252;
  const domeBaseY = cavFloorY - 4;
  const domeRoofY = HADAL_CAVERN_BOUNDS.ceilingY; // -245
  const hPos: number[] = [];
  const hUvs: number[] = [];
  const hIdx: number[] = [];

  for (let il = 0; il <= cLatSegs; il++) {
    const vt = il / cLatSegs;
    const phi = vt * Math.PI * 0.52;
    const ringR = Math.sin(phi);
    const yNorm = Math.cos(phi);
    for (let ia = 0; ia <= cRadialSegs; ia++) {
      const u = ia / cRadialSegs;
      const theta = u * Math.PI * 2;
      const rockDisp =
        1.0 +
        0.04 * Math.sin(theta * 5 + vt * 7.0) +
        0.025 * Math.cos(theta * 9 - vt * 11.0);
      const wx = cavCenterX + Math.cos(theta) * ringR * hadalRx * rockDisp;
      const wz = cavCenterZ + Math.sin(theta) * ringR * hadalRz * rockDisp;
      const yPow = Math.sign(yNorm) * Math.pow(Math.abs(yNorm), 0.72);
      const wy = THREE.MathUtils.lerp(domeBaseY, domeRoofY + 6, yPow);
      hPos.push(wx, wy, wz);
      hUvs.push(u * 8, vt * 5);
    }
  }

  const hStride = cRadialSegs + 1;
  for (let il = 0; il < cLatSegs; il++) {
    for (let ia = 0; ia < cRadialSegs; ia++) {
      const a = il * hStride + ia;
      const b = a + 1;
      const c = a + hStride;
      const d = c + 1;

      const pushIfOutsideShaft = (i0: number, i1: number, i2: number) => {
        const cx = (hPos[i0 * 3] + hPos[i1 * 3] + hPos[i2 * 3]) / 3;
        const cz = (hPos[i0 * 3 + 2] + hPos[i1 * 3 + 2] + hPos[i2 * 3 + 2]) / 3;
        if (Math.hypot(cx - sx, cz - sz) >= rShaft - 1.5) {
          // Inward-facing FrontSide triangles
          hIdx.push(i0, i1, i2);
        }
      };
      pushIfOutsideShaft(a, d, b);
      pushIfOutsideShaft(a, c, d);
    }
  }

  const cavEnclosureGeo = new THREE.BufferGeometry();
  cavEnclosureGeo.setAttribute('position', new THREE.Float32BufferAttribute(hPos, 3));
  cavEnclosureGeo.setAttribute('uv', new THREE.Float32BufferAttribute(hUvs, 2));
  cavEnclosureGeo.setIndex(hIdx);
  cavEnclosureGeo.computeVertexNormals();
  const cavEnclosure = new THREE.Mesh(cavEnclosureGeo, cavernWallMat);
  cavernGroup.add(cavEnclosure);

  disposables.push(cavFloorGeo, cavEnclosureGeo);

  // 16 Giant Perimeter Basalt Pillars, Hanging Stalactites & Magma Geothermal Vents
  const pillarGeo = new THREE.CylinderGeometry(7.5, 11.5, 168, 9);
  const stalactiteGeo = new THREE.ConeGeometry(6.5, 42, 7);
  const crystalClusterGeo = new THREE.OctahedronGeometry(4.2, 0);
  const magmaPoolGeo = new THREE.CircleGeometry(14, 14);
  disposables.push(pillarGeo, stalactiteGeo, crystalClusterGeo, magmaPoolGeo);

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const radX = 184 + (i % 2) * 22;
    const radZ = 192 + ((i + 1) % 2) * 24;
    const px = cavCenterX + Math.cos(ang) * radX;
    const pz = cavCenterZ + Math.sin(ang) * radZ;

    const pillar = new THREE.Mesh(pillarGeo, obsidianRockMat);
    pillar.position.set(px, cavFloorY + 84, pz);
    pillar.rotation.set(Math.sin(i) * 0.04, ang, Math.cos(i) * 0.04);
    cavernGroup.add(pillar);

    const stal = new THREE.Mesh(stalactiteGeo, obsidianRockMat);
    stal.position.set(px * 0.92 + cavCenterX * 0.08, HADAL_CAVERN_BOUNDS.ceilingY + 8, pz * 0.92 + cavCenterZ * 0.08);
    stal.rotation.x = Math.PI;
    cavernGroup.add(stal);

    const crystal = new THREE.Mesh(
      crystalClusterGeo,
      i % 2 === 0 ? cherenkovCrystalMat : violetCrystalMat
    );
    crystal.position.set(px * 0.85 + cavCenterX * 0.15, cavFloorY + 5.5, pz * 0.85 + cavCenterZ * 0.15);
    crystal.scale.set(1.2, 2.4 + (i % 3) * 0.8, 1.2);
    crystal.rotation.set(0.18, ang, 0.22);
    cavernGroup.add(crystal);

    if (i % 2 === 1) {
      const vent = new THREE.Mesh(magmaPoolGeo, magmaGlowMat);
      vent.rotation.x = -Math.PI / 2;
      vent.position.set(px * 0.88 + cavCenterX * 0.12, cavFloorY + 1.2, pz * 0.88 + cavCenterZ * 0.12);
      cavernGroup.add(vent);
    }
  }

  // Cavern Lighting (Cherenkov blue + nuclear violet + perimeter geothermal warmth)
  const hadalCenterLight = new THREE.PointLight(0x38bdf8, 4.2, 420, 1.1);
  hadalCenterLight.position.set(sx, cavFloorY + 75, sz);
  cavernGroup.add(hadalCenterLight);

  const hadalVioletLight = new THREE.PointLight(0x8b5cf6, 3.0, 360, 1.2);
  hadalVioletLight.position.set(sx - 55, cavFloorY + 42, sz + 35);
  cavernGroup.add(hadalVioletLight);

  const magmaLight = new THREE.PointLight(0xf97316, 2.4, 280, 1.3);
  magmaLight.position.set(sx + 130, cavFloorY + 24, sz - 95);
  cavernGroup.add(magmaLight);

  // 420-Particle Cherenkov Ionization Field
  const pCount = 420;
  const pPos = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount * 2);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = cavCenterX - 205 + ((i * 53) % 410);
    pPos[i * 3 + 1] = cavFloorY + 6 + ((i * 31) % 158);
    pPos[i * 3 + 2] = cavCenterZ - 215 + ((i * 47) % 430);
    pSeed[i * 2] = (i % 97) * 0.08;
    pSeed[i * 2 + 1] = i % 3 === 0 ? 1.0 : 0.0;
  }
  const ionGeo = new THREE.BufferGeometry();
  ionGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  ionGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 2));
  const ionUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0.9 },
  };
  const ionMat = new THREE.ShaderMaterial({
    uniforms: ionUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec2 aSeed;
      uniform float uTime;
      varying float vKind;
      varying float vAlpha;
      void main() {
        vKind = aSeed.y;
        vec3 p = position;
        p.x += sin(uTime * 0.55 + aSeed.x * 6.28) * 3.5;
        p.y += cos(uTime * 0.42 + aSeed.x * 5.0) * 2.6;
        p.z += sin(uTime * 0.48 + aSeed.x * 3.9) * 3.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(3.0, -mv.z);
        gl_PointSize = clamp(30.0 / dist, 1.5, 8.0);
        vAlpha = 1.0 - smoothstep(90.0, 420.0, dist);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying float vKind;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = 1.0 - d * 2.0;
        vec3 col = vKind > 0.5 ? vec3(0.68, 0.42, 1.0) : vec3(0.22, 0.85, 1.0);
        gl_FragColor = vec4(col, core * vAlpha * uIntensity * 0.68);
      }
    `,
  });
  const ionPoints = new THREE.Points(ionGeo, ionMat);
  ionPoints.frustumCulled = false;
  cavernGroup.add(ionPoints);
  disposables.push(ionGeo, ionMat);

  root.add(cavernGroup);

  // =========================================================================
  // TIER 4: CRISP CAVE-DIVING TRACK, GUIDE LINE & BEACONS
  // =========================================================================
  const caveTrailGroup = new THREE.Group();
  caveTrailGroup.name = 'CaveDivingGuidanceTrail';

  const guideLineMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  });
  const lanternCyanMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
  });
  const lanternAmberMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
  });
  const lanternHaloMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const amberHaloMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bioFloraMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.82,
  });
  disposables.push(
    guideLineMat,
    lanternCyanMat,
    lanternAmberMat,
    lanternHaloMat,
    amberHaloMat,
    bioFloraMat
  );

  const diveWaypoints: THREE.Vector3[] = [
    new THREE.Vector3(sx - 4, 74, -478),
    new THREE.Vector3(sx - 8, 48, -518),
    new THREE.Vector3(sx - 6, 20, -546),
    new THREE.Vector3(sx + 14, -6, sz + 18),
    new THREE.Vector3(sx + 24, -28, sz + 6),
    new THREE.Vector3(sx + 26, -54, sz - 12),
    new THREE.Vector3(sx + 6, -92, sz - 26),
    new THREE.Vector3(sx - 22, -134, sz - 14),
    new THREE.Vector3(sx - 24, -176, sz + 14),
    new THREE.Vector3(sx + 4, -218, sz + 26),
    new THREE.Vector3(sx + 24, -256, sz + 10),
    new THREE.Vector3(sx + 48, -315, sz + 32),
    new THREE.Vector3(sx + 74, -372, sz + 58),
    new THREE.Vector3(sx + 58, -404, sz + 78),
    new THREE.Vector3(sx + 26, -409, sz + 64),
  ];
  const divePathCurve = new THREE.CatmullRomCurve3(diveWaypoints);
  const guideTubeGeo = new THREE.TubeGeometry(divePathCurve, 130, 0.28, 6, false);
  const guideTubeMesh = new THREE.Mesh(guideTubeGeo, guideLineMat);
  caveTrailGroup.add(guideTubeMesh);
  disposables.push(guideTubeGeo);

  const wreckLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx + 24, -28, sz + 6),
    new THREE.Vector3(sx + 58, -37, -526),
    new THREE.Vector3(82, -37, -514),
    new THREE.Vector3(74, -37, -616),
    new THREE.Vector3(-18, -37, -660),
    new THREE.Vector3(-88, -37, -592),
    new THREE.Vector3(sx - 26, -34, sz - 4),
    new THREE.Vector3(sx + 24, -28, sz + 6),
  ]);
  const wreckTubeGeo = new THREE.TubeGeometry(wreckLoopCurve, 72, 0.2, 5, false);
  const wreckTubeMesh = new THREE.Mesh(wreckTubeGeo, lanternAmberMat);
  caveTrailGroup.add(wreckTubeMesh);
  disposables.push(wreckTubeGeo);

  const bulbGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const haloGeo = new THREE.SphereGeometry(1.75, 10, 8);
  const pylonGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.2, 6);
  const flareRingGeo = new THREE.TorusGeometry(rShaft - 2.4, 0.28, 6, 36);
  disposables.push(bulbGeo, haloGeo, pylonGeo, flareRingGeo);

  const mainSamples = 46;
  const cyanPods: THREE.Vector3[] = [];
  const amberPods: THREE.Vector3[] = [];
  for (let i = 0; i <= mainSamples; i++) {
    const pt = divePathCurve.getPointAt(i / mainSamples);
    if (i % 3 === 0) {
      amberPods.push(pt);
    } else {
      cyanPods.push(pt);
    }
  }
  const wreckSamples = 18;
  for (let i = 0; i < wreckSamples; i++) {
    amberPods.push(wreckLoopCurve.getPointAt(i / wreckSamples));
  }

  const dummyMatrix = new THREE.Object3D();
  const buildPodInstanced = (
    pts: THREE.Vector3[],
    coreMat: THREE.Material,
    haloMat: THREE.Material
  ) => {
    const coreInst = new THREE.InstancedMesh(bulbGeo, coreMat, pts.length);
    const haloInst = new THREE.InstancedMesh(haloGeo, haloMat, pts.length);
    const pylonInst = new THREE.InstancedMesh(pylonGeo, obsidianRockMat, pts.length);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      dummyMatrix.position.set(p.x, p.y, p.z);
      dummyMatrix.rotation.set(0, 0, 0);
      dummyMatrix.scale.setScalar(1);
      dummyMatrix.updateMatrix();
      coreInst.setMatrixAt(i, dummyMatrix.matrix);
      haloInst.setMatrixAt(i, dummyMatrix.matrix);

      dummyMatrix.position.set(p.x, p.y - 1.25, p.z);
      dummyMatrix.updateMatrix();
      pylonInst.setMatrixAt(i, dummyMatrix.matrix);
    }
    coreInst.instanceMatrix.needsUpdate = true;
    haloInst.instanceMatrix.needsUpdate = true;
    pylonInst.instanceMatrix.needsUpdate = true;
    caveTrailGroup.add(pylonInst, coreInst, haloInst);
  };
  buildPodInstanced(cyanPods, lanternCyanMat, lanternHaloMat);
  buildPodInstanced(amberPods, lanternAmberMat, amberHaloMat);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const gx = sx + Math.cos(ang) * (rShaft + 2.0);
    const gz = sz + Math.sin(ang) * (rShaft + 2.0);
    const gBulb = new THREE.Mesh(bulbGeo, i % 2 === 0 ? lanternCyanMat : lanternAmberMat);
    gBulb.position.set(gx, 10.5, gz);
    gBulb.scale.setScalar(1.65);
    const gHalo = new THREE.Mesh(haloGeo, i % 2 === 0 ? lanternHaloMat : amberHaloMat);
    gHalo.position.set(gx, 10.5, gz);
    gHalo.scale.setScalar(1.85);
    caveTrailGroup.add(gBulb, gHalo);
  }

  for (const gateY of [-46, -98, -152, -206, -248]) {
    const gate = new THREE.Mesh(flareRingGeo, lanternCyanMat);
    gate.position.set(sx, gateY, sz);
    gate.rotation.x = Math.PI / 2;
    caveTrailGroup.add(gate);
  }

  const floraGeo = new THREE.ConeGeometry(0.55, 3.8, 5);
  disposables.push(floraGeo);
  for (let i = 0; i < 16; i++) {
    const t = 0.72 + (i / 16) * 0.27;
    const pt = divePathCurve.getPointAt(Math.min(1, t));
    const side = i % 2 === 0 ? 1 : -1;
    const flora = new THREE.Mesh(floraGeo, bioFloraMat);
    flora.position.set(pt.x + side * 6.5, cavFloorY + 2.2, pt.z - side * 5.0);
    flora.rotation.z = side * 0.14;
    caveTrailGroup.add(flora);
  }

  const collarPathLight = new THREE.PointLight(0x38bdf8, 3.2, 160, 1.15);
  collarPathLight.position.set(sx, 8, sz);
  const plainWreckLight = new THREE.PointLight(0xfbbf24, 2.4, 210, 1.2);
  plainWreckLight.position.set(sx - 56, -22, -578);
  const shaftUpperLight = new THREE.PointLight(0x22d3ee, 3.4, 175, 1.15);
  shaftUpperLight.position.set(sx, -110, sz);
  const shaftExitLight = new THREE.PointLight(0x38bdf8, 3.8, 220, 1.1);
  shaftExitLight.position.set(sx, -248, sz);
  const cavernTrailLight = new THREE.PointLight(0x22d3ee, 2.8, 195, 1.2);
  cavernTrailLight.position.set(sx + 58, -378, sz + 58);
  caveTrailGroup.add(
    collarPathLight,
    plainWreckLight,
    shaftUpperLight,
    shaftExitLight,
    cavernTrailLight
  );

  root.add(caveTrailGroup);
  scene.add(root);

  return {
    root,
    sunkenShipsCount: 2,
    sunkenAircraftCount: 2,
    sunkenStructuresCount: 3,
    update: (
      elapsed: number,
      cameraPos: THREE.Vector3,
      cherenkovBoost: number = 0,
      secondaryObserverPos: THREE.Vector3 | null = null
    ) => {
      const camInDeep = cameraPos.z <= -360 && cameraPos.y < 52;
      const pipInDeep =
        secondaryObserverPos !== null &&
        secondaryObserverPos.z <= -360 &&
        secondaryObserverPos.y < 52;
      const inDeepZone = camInDeep || pipInDeep;
      root.visible = inDeepZone;
      if (!inDeepZone) {
        collarPathLight.visible = false;
        plainWreckLight.visible = false;
        shaftUpperLight.visible = false;
        shaftExitLight.visible = false;
        cavernTrailLight.visible = false;
        hadalCenterLight.visible = false;
        hadalVioletLight.visible = false;
        magmaLight.visible = false;
        return;
      }

      const obsY = pipInDeep && (!camInDeep || secondaryObserverPos!.y < cameraPos.y)
        ? secondaryObserverPos!.y
        : cameraPos.y;
      collarPathLight.visible = obsY > -80 && obsY < 52;
      plainWreckLight.visible = obsY > -135 && obsY < 32;
      shaftUpperLight.visible = obsY > -225 && obsY < 5;
      shaftExitLight.visible = obsY > -365 && obsY < -125;
      cavernTrailLight.visible = obsY < -195;
      hadalCenterLight.visible = obsY < -195;
      hadalVioletLight.visible = obsY < -205;
      magmaLight.visible = obsY < -205;

      waterfallUniforms.uTime.value = elapsed;
      waterfallUniforms.uBoost.value = cherenkovBoost;
      ionUniforms.uTime.value = elapsed;
      ionUniforms.uIntensity.value = 0.45 + cherenkovBoost * 0.7;
      cherenkovCrystalMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 2.1) * 0.22 + cherenkovBoost * 1.15;
      violetCrystalMat.emissiveIntensity = 0.65 + Math.cos(elapsed * 1.8) * 0.2 + cherenkovBoost * 1.05;
      hadalCenterLight.intensity = 1.6 + cherenkovBoost * 3.8;

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8);
      guideLineMat.opacity = 0.62 + pulse * 0.26;
      lanternHaloMat.opacity = 0.1 + pulse * 0.08;
      amberHaloMat.opacity = 0.1 + (1 - pulse) * 0.08;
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
