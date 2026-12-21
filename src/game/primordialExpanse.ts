import * as THREE from 'three';
import {
  PRIMORDIAL_EXPANSE_BOUNDS,
  PRIMORDIAL_TUNNEL_BOUNDS,
  VORAXIS_NEST_POS,
  getPrimordialExpanseGroundY,
} from './deepLakeExpansion';

import {
  buildPrimordialEcosystemVisuals,
  type PrimordialEcosystemVisualRefs,
} from './primordialEcosystemVisuals';
import type { PrimordialEcosystemSim } from './primordialEcosystemSim';

export interface PrimordialExpanseRefs {
  root: THREE.Group;
  entranceRoot: THREE.Group;
  oceanSurface: THREE.Mesh;
  ecosystemVisuals: PrimordialEcosystemVisualRefs;
  tunnelBeaconCount: number;
  forestTreeCount: number;
  geothermalVentCount: number;
  underwaterArchCount: number;
  update: (
    elapsed: number,
    cameraPos: THREE.Vector3,
    secondaryObserverPos?: THREE.Vector3 | null,
    voraxisPos?: { x: number; y: number; z: number },
    ecosystemSim?: PrimordialEcosystemSim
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
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
}

function fbmTileable(x: number, y: number): number {
  return (
    smoothNoise2D(x, y) * 0.55 +
    smoothNoise2D(x * 2.03 + 11.3, y * 2.03 + 7.1) * 0.28 +
    smoothNoise2D(x * 4.17 + 23.7, y * 4.17 + 19.4) * 0.17
  );
}

interface PBRTextureTriplet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

/**
 * Generates high-detail 256x256 procedural basalt rock PBR textures (SRGB albedo + Sobel tangent normal + roughness).
 */
function createBasaltPBRTextures(repeatX: number, repeatY: number): PBRTextureTriplet {
  const size = 256;
  const height = new Float32Array(size * size);
  const albedo = new Uint8Array(size * size * 4);
  const normal = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 8.0;
      const ny = (y / size) * 8.0;
      const strata = Math.sin(ny * 3.8 + fbmTileable(nx * 0.8, ny * 0.8) * 3.4) * 0.5 + 0.5;
      const crackA = Math.abs(fbmTileable(nx * 2.2, ny * 2.2) - 0.5) * 2.0;
      const crack = Math.pow(Math.min(1, crackA * 1.45), 0.45);
      const micro = fbmTileable(nx * 5.0, ny * 5.0);
      const h = THREE.MathUtils.clamp(strata * 0.42 + crack * 0.43 + micro * 0.15, 0, 1);
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      const shade = 0.45 + h * 0.55;
      const warmTint = strata > 0.72 ? 1.08 : 0.94;
      albedo[idx] = Math.min(255, Math.round(78 * shade * warmTint));
      albedo[idx + 1] = Math.min(255, Math.round(84 * shade));
      albedo[idx + 2] = Math.min(255, Math.round(96 * shade * (strata < 0.3 ? 1.12 : 1.0)));
      albedo[idx + 3] = 255;

      const rVal = Math.round(THREE.MathUtils.clamp(0.95 - h * 0.24 - crack * 0.08, 0.55, 0.98) * 255);
      rough[idx] = rVal;
      rough[idx + 1] = rVal;
      rough[idx + 2] = rVal;
      rough[idx + 3] = 255;
    }
  }

  // Sobel filter for tangent-space normal map
  const strength = 3.2;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const hL = height[y * size + xm];
      const hR = height[y * size + xp];
      const hU = height[ym * size + x];
      const hD = height[yp * size + x];
      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const len = Math.hypot(dx, dy, 1.0);
      const idx = (y * size + x) * 4;
      normal[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      normal[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      normal[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
      normal[idx + 3] = 255;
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

/**
 * Computes water surface height inside the enclosed Northern Rift Tunnel cascade (Z = -905..-1080).
 */
export function getRiftTunnelWaterY(worldZ: number): number {
  const t = THREE.MathUtils.clamp((-905 - worldZ) / 175.0, 0, 1);
  const s = t * t * (3 - 2 * t);
  return THREE.MathUtils.lerp(98.0, PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY, s);
}

/**
 * Merges an array of indexed/non-indexed BufferGeometries into one single BufferGeometry cleanly
 * (keeps UV + normal + position attributes consistent for InstancedMesh).
 */
function mergePartGeometries(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  let totalVerts = 0;
  for (const g of nonIndexed) totalVerts += g.attributes.position.count;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  let offset = 0;

  for (const g of nonIndexed) {
    const pos = g.attributes.position;
    if (!g.attributes.normal) g.computeVertexNormals();
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const vi = offset + i;
      positions[vi * 3] = pos.getX(i);
      positions[vi * 3 + 1] = pos.getY(i);
      positions[vi * 3 + 2] = pos.getZ(i);
      normals[vi * 3] = norm.getX(i);
      normals[vi * 3 + 1] = norm.getY(i);
      normals[vi * 3 + 2] = norm.getZ(i);
      uvs[vi * 2] = uv ? uv.getX(i) : 0;
      uvs[vi * 2 + 1] = uv ? uv.getY(i) : 0;
    }
    offset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return merged;
}

/**
 * High-contrast industrial steel signboard texture for the Primordial Rift Cave Entrance.
 * Falls back cleanly to a 1x1 DataTexture when executed in headless Node unit tests.
 */
function createPortalSignTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const data = new Uint8Array([16, 48, 64, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#09111a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Hazard diagonal accent strips on edges
    ctx.fillStyle = '#f59e0b';
    for (let x = -40; x < 100; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 14, 0);
      ctx.lineTo(x - 10, canvas.height);
      ctx.lineTo(x - 24, canvas.height);
      ctx.closePath();
      ctx.fill();

      const rx = canvas.width - x;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx - 14, 0);
      ctx.lineTo(rx + 10, canvas.height);
      ctx.lineTo(rx + 24, canvas.height);
      ctx.closePath();
      ctx.fill();
    }

    // Center frame
    ctx.fillStyle = '#07131e';
    ctx.fillRect(72, 10, canvas.width - 144, canvas.height - 20);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(72, 10, canvas.width - 144, canvas.height - 20);

    // Crisp illuminated lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 54px "Segoe UI", Arial, sans-serif';
    ctx.fillText('VORAXIS ECOSYSTEM · CAVE TUNNEL', canvas.width / 2, 74);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText('▼  PRIMORDIAL RIFT ENTRANCE — ENTER NORTH  ▼', canvas.width / 2, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Helper computing the sculpted ceiling elevation of the Northern Rift Cave Tunnel
 * (high open sea-cave arch above water Y=144 at the mouth, tapering smoothly into the dome portal Y=60).
 */
export function getRiftTunnelCeilingY(worldZ: number): number {
  const t = THREE.MathUtils.clamp((-860 - worldZ) / 246, 0, 1);
  // High vaulted opening from Z=-860..-920 so boats, swimmers, & Cobra helicopters fly/sail straight in
  const smoothT = t * t * (3 - 2 * t);
  return THREE.MathUtils.lerp(144, PRIMORDIAL_TUNNEL_BOUNDS.ceilingY + 4, smoothT);
}

/**
 * Builds THE PRIMORDIAL EXPANSE & enclosed NORTHERN RIFT TUNNEL —
 * watertight basalt geology, zero backface illusions, realistic magma calderas & steam,
 * Beer-Lambert shaded underground ocean, multi-part primeval forest, and Voraxis's Sanctuary.
 */
export function buildPrimordialExpanse(scene: THREE.Scene): PrimordialExpanseRefs {
  const root = new THREE.Group();
  root.name = 'PrimordialExpanseRoot';
  const disposables: Array<{ dispose: () => void }> = [];

  const rockTex = createBasaltPBRTextures(24, 24);
  const tunnelRockTex = createBasaltPBRTextures(10, 22);
  const domeRockTex = createBasaltPBRTextures(18, 12);
  disposables.push(
    rockTex.map,
    rockTex.normalMap,
    rockTex.roughnessMap,
    tunnelRockTex.map,
    tunnelRockTex.normalMap,
    tunnelRockTex.roughnessMap,
    domeRockTex.map,
    domeRockTex.normalMap,
    domeRockTex.roughnessMap
  );

  const centerX = (PRIMORDIAL_EXPANSE_BOUNDS.minX + PRIMORDIAL_EXPANSE_BOUNDS.maxX) * 0.5; // 0
  const centerZ = (PRIMORDIAL_EXPANSE_BOUNDS.minZ + PRIMORDIAL_EXPANSE_BOUNDS.maxZ) * 0.5; // -1750
  const spanW = PRIMORDIAL_EXPANSE_BOUNDS.maxX - PRIMORDIAL_EXPANSE_BOUNDS.minX; // 1240
  const spanL = PRIMORDIAL_EXPANSE_BOUNDS.maxZ - PRIMORDIAL_EXPANSE_BOUNDS.minZ; // 1340

  // =========================================================================
  // 1. SCULPTED CONTINUOUS TERRAIN HEIGHTFIELD (Oceans, Mountains, Valleys, Nest Plateau, Calderas)
  // =========================================================================
  const terrainGeo = new THREE.PlaneGeometry(spanW, spanL, 124, 134);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    posAttr.setY(i, getPrimordialExpanseGroundY(wx, wz));
  }
  terrainGeo.computeVertexNormals();
  const normAttr = terrainGeo.attributes.normal;
  const vColors = new Float32Array(posAttr.count * 3);
  const cAbyssSilt = new THREE.Color(0x283238);
  const cSeaSand = new THREE.Color(0x9b8a64);
  const cGravelShoal = new THREE.Color(0x645a4c);
  const cWetBasalt = new THREE.Color(0x3a434d);
  const cForestLoam = new THREE.Color(0x1f4937);
  const cBasaltPeak = new THREE.Color(0x4a4356);
  const cGeoScorch = new THREE.Color(0x7c2d12);
  const cNestObsidian = new THREE.Color(0x312333);
  const tmpC = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wy = posAttr.getY(i);
    const wz = posAttr.getZ(i) + centerZ;
    const slope = 1.0 - THREE.MathUtils.clamp(normAttr.getY(i), 0, 1);

    const geoDistW = Math.hypot((wx + 345) / 88, (wz + 1800) / 98);
    const geoDistE = Math.hypot((wx - 395) / 92, (wz + 1880) / 98);
    const isGeo = Math.min(geoDistW, geoDistE) < 0.92;
    const nestDist = Math.hypot((wx - VORAXIS_NEST_POS.x) / 148, (wz - VORAXIS_NEST_POS.z) / 138);

    if (wy < PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY + 2.8) {
      const shoalT = THREE.MathUtils.clamp((wy + 390) / 215, 0, 1);
      const gravelMix = THREE.MathUtils.clamp(slope * 2.1, 0, 1);
      tmpC.copy(cAbyssSilt).lerp(cSeaSand, shoalT).lerp(cGravelShoal, gravelMix);
    } else if (isGeo) {
      const heatMix = THREE.MathUtils.clamp(1.0 - Math.min(geoDistW, geoDistE) / 0.92, 0, 1);
      tmpC.copy(cWetBasalt).lerp(cGeoScorch, heatMix);
    } else if (nestDist < 0.95) {
      tmpC.copy(cNestObsidian).lerp(cWetBasalt, slope * 0.65);
    } else if (wy < -114 && slope < 0.38) {
      tmpC.copy(cForestLoam).lerp(cWetBasalt, slope * 1.45);
    } else {
      tmpC.copy(cWetBasalt).lerp(cBasaltPeak, THREE.MathUtils.clamp((wy + 165) / 195, 0, 1));
    }
    vColors[i * 3] = tmpC.r;
    vColors[i * 3 + 1] = tmpC.g;
    vColors[i * 3 + 2] = tmpC.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: rockTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.08,
    envMapIntensity: 0.9,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(centerX, 0, centerZ);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // =========================================================================
  // 2. PHYSICALLY INSPIRED UNDERGROUND OCEAN (Depth Absorption, Fresnel, Shoreline Foam)
  // =========================================================================
  const oceanUniforms = {
    uTime: { value: 0 },
  };
  const oceanGeo = new THREE.PlaneGeometry(spanW - 24, spanL - 40, 76, 84);
  oceanGeo.rotateX(-Math.PI / 2);
  const oPos = oceanGeo.attributes.position;
  const oDepth = new Float32Array(oPos.count);
  for (let i = 0; i < oPos.count; i++) {
    const wx = oPos.getX(i) + centerX;
    const wz = oPos.getZ(i) + centerZ;
    const gY = getPrimordialExpanseGroundY(wx, wz);
    oDepth[i] = Math.max(0, PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY - gY);
  }
  oceanGeo.setAttribute('aDepth', new THREE.BufferAttribute(oDepth, 1));

  const oceanMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aDepth;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vDepth;
      varying float vWave;
      void main() {
        vDepth = aDepth;
        vec3 p = position;
        float swell = sin(p.x * 0.022 + uTime * 1.15) * 1.05 + cos(p.z * 0.026 - uTime * 0.95) * 0.95;
        float chop = sin((p.x + p.z) * 0.075 + uTime * 2.1) * 0.34;
        float edgeDamp = clamp(aDepth / 18.0, 0.15, 1.0);
        float w = (swell + chop) * edgeDamp;
        p.y += w;
        vWave = w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vDepth;
      varying float vWave;
      void main() {
        vec2 p = vWorldPos.xz;
        float nx = cos(p.x * 0.048 + uTime * 1.3) * 0.18 + cos(p.x * 0.14 - p.y * 0.09 + uTime * 2.4) * 0.08;
        float nz = sin(p.y * 0.052 - uTime * 1.1) * 0.18 + sin(p.y * 0.13 + p.x * 0.08 - uTime * 2.1) * 0.08;
        vec3 n = normalize(vec3(-nx, 1.0, -nz));
        vec3 v = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(0.0, abs(dot(n, v))), 3.4);

        float depthMix = clamp(1.0 - exp(-vDepth * 0.016), 0.0, 1.0);
        vec3 shoalTeal = vec3(0.11, 0.44, 0.52);
        vec3 midOcean = vec3(0.03, 0.16, 0.31);
        vec3 abyssBlue = vec3(0.015, 0.055, 0.13);
        vec3 waterCol = mix(shoalTeal, mix(midOcean, abyssBlue, depthMix), smoothstep(0.0, 32.0, vDepth));

        // Bioluminescent abyssal plankton & specular highlight from cavern lights
        vec3 lightDir = normalize(vec3(0.15, 0.88, -0.32));
        vec3 halfV = normalize(lightDir + v);
        float spec = pow(max(0.0, dot(n, halfV)), 96.0) * 0.65;
        float bioRipple = pow(max(0.0, sin(p.x * 0.08 + uTime * 1.4) * cos(p.y * 0.09 - uTime * 1.2)), 4.0);
        waterCol += vec3(0.08, 0.52, 0.78) * fresnel * 0.55;
        waterCol += vec3(0.35, 0.78, 0.96) * spec;
        waterCol += vec3(0.08, 0.42, 0.58) * bioRipple * 0.18;

        // Crisp aerated foam along shallow coastline & tunnel cascade splashdown
        float shoreBand = 1.0 - smoothstep(0.4, 7.5, vDepth);
        float foamNoise = sin(p.x * 0.42 + uTime * 2.2) * cos(p.y * 0.39 - uTime * 1.9) * 0.5 + 0.5;
        float foam = shoreBand * smoothstep(0.32, 0.82, foamNoise + shoreBand * 0.45);
        waterCol = mix(waterCol, vec3(0.76, 0.90, 0.96), foam * 0.68);

        float alpha = clamp(0.48 + depthMix * 0.34 + fresnel * 0.24 + foam * 0.32, 0.42, 0.93);
        gl_FragColor = vec4(waterCol, alpha);
      }
    `,
  });
  const oceanSurface = new THREE.Mesh(oceanGeo, oceanMat);
  oceanSurface.position.set(centerX, PRIMORDIAL_EXPANSE_BOUNDS.waterSurfaceY, centerZ);
  oceanSurface.renderOrder = 3;
  root.add(oceanSurface);
  disposables.push(oceanGeo, oceanMat);

  // =========================================================================
  // 3. ENCLOSED VAULTED BASALT CAVERN DOME (With Real South Rift Portal Cutout + Stalactites)
  // =========================================================================
  const domeRadialSegs = 72;
  const domeHeightSegs = 28;
  const domeRx = 665;
  const domeRz = 670; // spans Z = -2420 .. -1080 exact match!
  const domeFloorY = -418;
  const domeCrownY = 486;
  const domePositions: number[] = [];
  const domeUvs: number[] = [];
  const domeIndices: number[] = [];

  for (let iy = 0; iy <= domeHeightSegs; iy++) {
    const v = iy / domeHeightSegs;
    const phi = v * Math.PI * 0.51; // 0 = top crown, pi/2 = base collar
    const ringR = Math.sin(phi);
    const yNorm = Math.cos(phi);
    for (let ix = 0; ix <= domeRadialSegs; ix++) {
      const u = ix / domeRadialSegs;
      const theta = u * Math.PI * 2;
      const noiseDisp =
        1.0 +
        0.032 * Math.sin(theta * 5 + v * 6.5) +
        0.02 * Math.cos(theta * 9 - v * 11.0);
      const wx = centerX + Math.cos(theta) * ringR * domeRx * noiseDisp;
      const wz = centerZ + Math.sin(theta) * ringR * domeRz * noiseDisp;
      const yPow = Math.sign(yNorm) * Math.pow(Math.abs(yNorm), 0.86);
      const wy = THREE.MathUtils.lerp(domeFloorY, domeCrownY, yPow);
      domePositions.push(wx, wy, wz);
      domeUvs.push(u, v);
    }
  }

  const domeRowStride = domeRadialSegs + 1;
  for (let iy = 0; iy < domeHeightSegs; iy++) {
    for (let ix = 0; ix < domeRadialSegs; ix++) {
      const a = iy * domeRowStride + ix;
      const b = a + 1;
      const c = a + domeRowStride;
      const d = c + 1;

      const checkTri = (i0: number, i1: number, i2: number) => {
        const cx = (domePositions[i0 * 3] + domePositions[i1 * 3] + domePositions[i2 * 3]) / 3;
        const cy = (domePositions[i0 * 3 + 1] + domePositions[i1 * 3 + 1] + domePositions[i2 * 3 + 1]) / 3;
        const cz = (domePositions[i0 * 3 + 2] + domePositions[i1 * 3 + 2] + domePositions[i2 * 3 + 2]) / 3;
        // Cut clean open arch in South Wall (Z > -1135) where the Northern Rift Tunnel enters!
        const insideSouthPortal =
          cz > -1135 &&
          Math.abs(cx - PRIMORDIAL_TUNNEL_BOUNDS.centerX) < PRIMORDIAL_TUNNEL_BOUNDS.halfWidth + 4 &&
          cy < 62 &&
          cy > -315;
        if (!insideSouthPortal) {
          domeIndices.push(i0, i1, i2);
        }
      };
      checkTri(a, d, b);
      checkTri(a, c, d);
    }
  }

  const domeGeo = new THREE.BufferGeometry();
  domeGeo.setAttribute('position', new THREE.Float32BufferAttribute(domePositions, 3));
  domeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(domeUvs, 2));
  domeGeo.setIndex(domeIndices);
  domeGeo.computeVertexNormals();

  const domeUniforms = { uTime: { value: 0 } };
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x262d38,
    map: domeRockTex.map,
    normalMap: domeRockTex.normalMap,
    normalScale: new THREE.Vector2(1.85, 1.85),
    roughnessMap: domeRockTex.roughnessMap,
    roughness: 0.9,
    metalness: 0.08,
    side: THREE.FrontSide,
    envMapIntensity: 0.45,
  });
  domeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = domeUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDomeWorld;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvDomeWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nvarying vec3 vDomeWorld;'
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float veinA = smoothstep(0.955, 0.996, sin(vDomeWorld.x * 0.022 + sin(vDomeWorld.z * 0.017) * 2.4));
         float veinB = smoothstep(0.962, 0.997, cos(vDomeWorld.z * 0.019 - vDomeWorld.x * 0.014));
         float pulse = 0.65 + 0.35 * sin(uTime * 1.15 + vDomeWorld.x * 0.01);
         totalEmissiveRadiance += vec3(0.06, 0.32, 0.56) * veinA * pulse * 0.48;
         totalEmissiveRadiance += vec3(0.45, 0.09, 0.14) * veinB * pulse * 0.32;`
      );
  };
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  root.add(domeMesh);
  disposables.push(domeGeo, domeMat);

  // Hanging Cavern Ceiling Stalactites (120 Instanced basalt cones suspended cleanly across vault)
  const stalGeo = new THREE.ConeGeometry(7.2, 54, 7);
  stalGeo.rotateX(Math.PI);
  const stalMat = new THREE.MeshStandardMaterial({
    color: 0x202732,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    roughness: 0.92,
    metalness: 0.06,
  });
  const stalCount = 120;
  const stalInst = new THREE.InstancedMesh(stalGeo, stalMat, stalCount);
  stalInst.frustumCulled = false;
  const sDummy = new THREE.Object3D();
  for (let i = 0; i < stalCount; i++) {
    const ang = i * 2.39996;
    const rad = Math.sqrt((i + 1) / stalCount) * 0.84;
    const sx = centerX + Math.cos(ang) * domeRx * rad;
    const sz = centerZ + Math.sin(ang) * domeRz * rad;
    const ceilNorm = Math.sqrt(Math.max(0.08, 1 - rad * rad));
    const ceilY = THREE.MathUtils.lerp(domeFloorY, domeCrownY, Math.pow(ceilNorm, 0.86));
    const hScale = 0.65 + ((i * 17) % 10) * 0.11;
    sDummy.position.set(sx, ceilY - 22 * hScale, sz);
    sDummy.rotation.set(Math.sin(i) * 0.05, ang, Math.cos(i) * 0.05);
    sDummy.scale.set(0.75 + (i % 3) * 0.25, hScale, 0.75 + ((i + 1) % 3) * 0.25);
    sDummy.updateMatrix();
    stalInst.setMatrixAt(i, sDummy.matrix);
  }
  stalInst.instanceMatrix.needsUpdate = true;
  root.add(stalInst);
  disposables.push(stalGeo, stalMat);

  // =========================================================================
  // 4. ANCIENT UNDERGROUND FOREST (150 Multi-Part Composite Trees with SetColorAt Variation)
  // =========================================================================
  const forestGroup = new THREE.Group();
  forestGroup.name = 'PrimordialAncientForest';
  const treeCount = 150;

  // Composite trunk with 4 splayed buttress roots + main bole + 2 upper boughs
  const rootParts: THREE.BufferGeometry[] = [];
  const mainBole = new THREE.CylinderGeometry(1.05, 2.6, 22, 8);
  mainBole.translate(0, 11, 0);
  rootParts.push(mainBole);
  for (let b = 0; b < 4; b++) {
    const bAng = (b / 4) * Math.PI * 2 + 0.35;
    const buttress = new THREE.ConeGeometry(1.45, 7.5, 5);
    buttress.rotateZ(0.45);
    buttress.rotateY(bAng);
    buttress.translate(Math.cos(bAng) * 1.9, 2.4, Math.sin(bAng) * 1.9);
    rootParts.push(buttress);
  }
  for (const side of [-1, 1]) {
    const branch = new THREE.CylinderGeometry(0.42, 0.85, 8.5, 6);
    branch.rotateZ(side * 0.56);
    branch.translate(side * 2.4, 18.5, side * 0.9);
    rootParts.push(branch);
  }
  const compositeTrunkGeo = mergePartGeometries(rootParts);

  // Multi-tiered lush underground canopy (3 overlapping sculpted leaf domes)
  const tierMain = new THREE.DodecahedronGeometry(6.8, 1);
  tierMain.scale(1.38, 0.52, 1.38);
  tierMain.translate(0, 21.5, 0);
  const tierUpper = new THREE.DodecahedronGeometry(4.6, 1);
  tierUpper.scale(1.25, 0.54, 1.25);
  tierUpper.translate(0.4, 25.0, -0.3);
  const tierSide = new THREE.DodecahedronGeometry(4.1, 1);
  tierSide.scale(1.2, 0.48, 1.2);
  tierSide.translate(-3.4, 19.8, 1.8);
  const compositeCanopyGeo = mergePartGeometries([tierMain, tierUpper, tierSide]);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c26,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.92,
    metalness: 0.04,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x0f766e,
    emissiveIntensity: 0.32,
    roughness: 0.64,
    metalness: 0.04,
  });
  const trunksInst = new THREE.InstancedMesh(compositeTrunkGeo, trunkMat, treeCount);
  const canopiesInst = new THREE.InstancedMesh(compositeCanopyGeo, canopyMat, treeCount);
  trunksInst.frustumCulled = false;
  canopiesInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const cCanopyA = new THREE.Color(0x166556);
  const cCanopyB = new THREE.Color(0x115e59);
  const cCanopyC = new THREE.Color(0x15803d);
  const cTint = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const westSide = i % 2 === 0;
    const tx = (westSide ? -350 : 365) + Math.sin(i * 7.3) * 86;
    const tz = (westSide ? -1430 : -1480) + Math.cos(i * 5.9) * 124;
    const ty = getPrimordialExpanseGroundY(tx, tz);
    const sc = 0.74 + ((i * 19) % 10) * 0.078;

    dummy.position.set(tx, ty - 0.6, tz);
    dummy.rotation.set(Math.sin(i) * 0.05, i * 0.92, Math.cos(i) * 0.05);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(i, dummy.matrix);
    canopiesInst.setMatrixAt(i, dummy.matrix);

    const mix = (i * 0.37) % 1;
    cTint.copy(i % 3 === 0 ? cCanopyC : cCanopyA).lerp(cCanopyB, mix);
    canopiesInst.setColorAt(i, cTint);
  }
  trunksInst.instanceMatrix.needsUpdate = true;
  canopiesInst.instanceMatrix.needsUpdate = true;
  if (canopiesInst.instanceColor) canopiesInst.instanceColor.needsUpdate = true;
  forestGroup.add(trunksInst, canopiesInst);
  root.add(forestGroup);
  disposables.push(compositeTrunkGeo, compositeCanopyGeo, trunkMat, canopyMat);

  // =========================================================================
  // 5. GEOTHERMAL CALDERAS (Animated Crusty Magma Lakes + Vents + GPU Steam/Ember Particles)
  // =========================================================================
  const magmaUniforms = { uTime: { value: 0 } };
  const magmaPoolGeo = new THREE.CircleGeometry(54, 40);
  magmaPoolGeo.rotateX(-Math.PI / 2);
  const magmaMat = new THREE.ShaderMaterial({
    uniforms: magmaUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      void main() {
        vec2 d = vUv * 2.0 - 1.0;
        float rad = length(d);
        vec2 flow = vWorld.xz * 0.08 + vec2(uTime * 0.08, -uTime * 0.06);
        float crustA = noise(flow * 1.4);
        float crustB = noise(flow * 3.1 - uTime * 0.14);
        float lavaCrack = smoothstep(0.32, 0.72, crustA * 0.65 + crustB * 0.45);
        float heatCore = max(0.0, 1.0 - rad * 0.92);
        vec3 basaltCrust = vec3(0.09, 0.06, 0.06);
        vec3 redLava = vec3(0.85, 0.16, 0.04);
        vec3 goldMagma = vec3(1.0, 0.68, 0.16);
        vec3 molten = mix(redLava, goldMagma, smoothstep(0.45, 0.88, crustB + heatCore * 0.45));
        vec3 col = mix(basaltCrust, molten, clamp(lavaCrack * 0.95 + heatCore * 0.35, 0.0, 1.0));
        col *= (1.0 - smoothstep(0.78, 1.0, rad) * 0.7);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // Sculpted black-smoker volcanic chimney stacks with glowing magma crowns
  const chimneyBase = new THREE.CylinderGeometry(4.2, 8.2, 16, 9);
  chimneyBase.translate(0, 8, 0);
  const chimneyTop = new THREE.CylinderGeometry(2.6, 4.4, 5.5, 9);
  chimneyTop.translate(0, 18.2, 0);
  const ventGeo = mergePartGeometries([chimneyBase, chimneyTop]);
  const ventMat = new THREE.MeshStandardMaterial({
    color: 0x1e191c,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    emissive: 0x9a3412,
    emissiveIntensity: 0.45,
    roughness: 0.88,
  });
  const craterRimGeo = new THREE.TorusGeometry(55, 6.5, 8, 36);
  craterRimGeo.rotateX(Math.PI / 2);

  // Soft rising steam & glowing cinder GPU particles (eliminates ghost cylinder cones!)
  const plumeCount = 260;
  const plumePos = new Float32Array(plumeCount * 3);
  const plumeSeed = new Float32Array(plumeCount * 3);
  const geothermalSpots: Array<[number, number]> = [
    [-345, -1800],
    [395, -1880],
  ];
  let pCursor = 0;
  for (let gi = 0; gi < geothermalSpots.length; gi++) {
    const [gx, gz] = geothermalSpots[gi];
    const gy = getPrimordialExpanseGroundY(gx, gz);
    const perSpot = plumeCount / geothermalSpots.length;
    for (let k = 0; k < perSpot; k++) {
      const ang = ((k * 2.3999) % (Math.PI * 2));
      const rad = 6 + ((k * 17) % 38);
      plumePos[pCursor * 3] = gx + Math.cos(ang) * rad;
      plumePos[pCursor * 3 + 1] = gy + 2;
      plumePos[pCursor * 3 + 2] = gz + Math.sin(ang) * rad;
      plumeSeed[pCursor * 3] = (k / perSpot); // phase
      plumeSeed[pCursor * 3 + 1] = k % 4 === 0 ? 1.0 : 0.0; // ember vs warm steam
      plumeSeed[pCursor * 3 + 2] = 0.6 + ((k * 13) % 10) * 0.08; // speed scale
      pCursor++;
    }
  }
  const plumeGeo = new THREE.BufferGeometry();
  plumeGeo.setAttribute('position', new THREE.BufferAttribute(plumePos, 3));
  plumeGeo.setAttribute('aSeed', new THREE.BufferAttribute(plumeSeed, 3));
  const plumeMat = new THREE.ShaderMaterial({
    uniforms: magmaUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      varying float vIsEmber;
      varying float vLife;
      void main() {
        float life = fract(aSeed.x + uTime * 0.075 * aSeed.z);
        vLife = life;
        vIsEmber = aSeed.y;
        vec3 p = position;
        p.y += life * (aSeed.y > 0.5 ? 165.0 : 210.0);
        float drift = life * 18.0;
        p.x += sin(uTime * 0.7 + aSeed.x * 18.0) * drift;
        p.z += cos(uTime * 0.6 + aSeed.x * 14.0) * drift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(5.0, -mv.z);
        float baseSz = aSeed.y > 0.5 ? 24.0 : 88.0;
        gl_PointSize = clamp(baseSz * (1.0 - life * 0.45) / (dist * 0.045), 2.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vIsEmber;
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = pow(1.0 - d * 2.0, vIsEmber > 0.5 ? 1.5 : 2.3);
        float env = smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
        vec3 col = vIsEmber > 0.5 ? vec3(1.0, 0.55, 0.16) : vec3(0.52, 0.24, 0.18);
        gl_FragColor = vec4(col, soft * env * (vIsEmber > 0.5 ? 0.85 : 0.26));
      }
    `,
  });
  const plumePoints = new THREE.Points(plumeGeo, plumeMat);
  plumePoints.frustumCulled = false;
  root.add(plumePoints);
  disposables.push(magmaPoolGeo, magmaMat, ventGeo, ventMat, craterRimGeo, plumeGeo, plumeMat);

  let ventCount = 0;
  const geoLights: THREE.PointLight[] = [];
  for (const [gx, gz] of geothermalSpots) {
    const gy = getPrimordialExpanseGroundY(gx, gz);
    const pool = new THREE.Mesh(magmaPoolGeo, magmaMat);
    pool.position.set(gx, gy + 1.4, gz);
    root.add(pool);

    const rim = new THREE.Mesh(craterRimGeo, ventMat);
    rim.position.set(gx, gy + 1.0, gz);
    root.add(rim);

    const geoLight = new THREE.PointLight(0xf97316, 3.2, 260, 1.25);
    geoLight.position.set(gx, gy + 32, gz);
    root.add(geoLight);
    geoLights.push(geoLight);

    for (let v = 0; v < 5; v++) {
      const ang = (v / 5) * Math.PI * 2;
      const vx = gx + Math.cos(ang) * 46;
      const vz = gz + Math.sin(ang) * 46;
      const vent = new THREE.Mesh(ventGeo, ventMat);
      vent.position.set(vx, getPrimordialExpanseGroundY(vx, vz) - 1.5, vz);
      vent.rotation.y = ang;
      vent.scale.setScalar(0.85 + (v % 2) * 0.25);
      root.add(vent);
      ventCount++;
    }
  }

  // =========================================================================
  // 6. SOLID ENCLOSED NORTHERN RIFT TUNNEL + VISIBLE PORTAL ARCH + SLOPED CASCADE WATER
  // =========================================================================
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'PrimordialRiftTunnel';

  // A. Continuous Watertight Sculpted Horseshoe Cave Tube (Z = -858 .. -1106)
  // High open arch (Y=144) at mouth so surface boats, swimmers, submarines & Cobra helicopters see straight inside!
  const zStations = 44;
  const ringSegs = 30;
  const tunPos: number[] = [];
  const tunUvs: number[] = [];
  const tunCol: number[] = [];
  const tunIdx: number[] = [];
  const tHalfW = PRIMORDIAL_TUNNEL_BOUNDS.halfWidth; // 58

  const cTunBed = new THREE.Color(0x6b5c49);
  const cTunWall = new THREE.Color(0x2f3b49);
  const cTunRim = new THREE.Color(0x3f4e5e);
  const cTunCrown = new THREE.Color(0x1f2835);
  const cTunTmp = new THREE.Color();

  for (let iz = 0; iz <= zStations; iz++) {
    const t = iz / zStations;
    const wz = THREE.MathUtils.lerp(-858, -1106, t);
    const floorY = THREE.MathUtils.lerp(-24, -298, t);
    const ceilY = getRiftTunnelCeilingY(wz);
    const midY = (floorY + ceilY) * 0.5;
    const halfH = (ceilY - floorY) * 0.5;
    // Slight dramatic bell-mouth flare at the cave entrance
    const mouthFlare = Math.pow(Math.max(0, 1 - t * 4.5), 2) * 10.0;

    for (let ir = 0; ir <= ringSegs; ir++) {
      const u = ir / ringSegs;
      const ang = u * Math.PI * 2; // 0 = east wall, PI/2 = ceiling, PI = west wall, 3PI/2 = riverbed
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const wallRough =
        Math.sin(wz * 0.08 + ang * 4.0) * 2.4 +
        Math.cos(wz * 0.19 - ang * 7.0) * 1.3;
      const rx = cosA * (tHalfW + mouthFlare + (Math.abs(cosA) > 0.3 ? wallRough : 0));
      const ry = sinA * halfH + (sinA > 0 ? wallRough * 0.75 : Math.sin(rx * 0.14 + wz * 0.1) * 1.4);

      const wx = PRIMORDIAL_TUNNEL_BOUNDS.centerX + rx;
      const wy = midY + ry;
      tunPos.push(wx, wy, wz);
      tunUvs.push(u * 2.2, t * 7.0);

      if (sinA < -0.35) {
        cTunTmp.copy(cTunBed).lerp(cTunWall, THREE.MathUtils.clamp((sinA + 1.0) * 1.2, 0, 1));
      } else if (sinA > 0.55) {
        cTunTmp.copy(cTunWall).lerp(cTunCrown, (sinA - 0.55) * 2.0);
      } else {
        cTunTmp.copy(cTunWall).lerp(cTunRim, mouthFlare * 0.08);
      }
      tunCol.push(cTunTmp.r, cTunTmp.g, cTunTmp.b);
    }
  }

  const tunStride = ringSegs + 1;
  for (let iz = 0; iz < zStations; iz++) {
    for (let ir = 0; ir < ringSegs; ir++) {
      const a = iz * tunStride + ir;
      const b = a + 1;
      const c = a + tunStride;
      const d = c + 1;
      // Wind inward so FrontSide faces camera traveling inside the tunnel!
      tunIdx.push(a, b, d);
      tunIdx.push(a, d, c);
    }
  }

  const tunnelTubeGeo = new THREE.BufferGeometry();
  tunnelTubeGeo.setAttribute('position', new THREE.Float32BufferAttribute(tunPos, 3));
  tunnelTubeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tunUvs, 2));
  tunnelTubeGeo.setAttribute('color', new THREE.Float32BufferAttribute(tunCol, 3));
  tunnelTubeGeo.setIndex(tunIdx);
  tunnelTubeGeo.computeVertexNormals();

  const tunnelWallMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tunnelRockTex.map,
    normalMap: tunnelRockTex.normalMap,
    normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: tunnelRockTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const tunnelTubeMesh = new THREE.Mesh(tunnelTubeGeo, tunnelWallMat);
  tunnelTubeMesh.receiveShadow = true;
  tunnelGroup.add(tunnelTubeMesh);
  disposables.push(tunnelTubeGeo, tunnelWallMat);

  // Shared rock & emissive materials for cave entrance + interior tunnel details
  const portalCliffMat = new THREE.MeshStandardMaterial({
    color: 0x3b444f,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(2.1, 2.1),
    roughnessMap: rockTex.roughnessMap,
    roughness: 0.9,
    metalness: 0.06,
  });
  const darkBasaltMat = new THREE.MeshStandardMaterial({
    color: 0x202833,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughness: 0.9,
    metalness: 0.08,
  });
  const crystalCyanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });
  const crystalAmberMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.92,
  });
  const archGeo = new THREE.TorusGeometry(54, 6.2, 8, 22, Math.PI);
  const beaconPylonGeo = new THREE.CylinderGeometry(0.42, 0.75, 5.2, 7);
  const beaconGeo = new THREE.OctahedronGeometry(1.85, 0);
  const beaconMat = crystalCyanMat;
  const crystalStripGeo = new THREE.OctahedronGeometry(2.6, 0);
  const tunStalGeo = new THREE.ConeGeometry(3.4, 15.0, 6);
  tunStalGeo.rotateX(Math.PI);
  disposables.push(
    portalCliffMat,
    darkBasaltMat,
    crystalCyanMat,
    crystalAmberMat,
    archGeo,
    beaconPylonGeo,
    beaconGeo,
    crystalStripGeo,
    tunStalGeo
  );

  // B. Sloped Subterranean Cascade Water Surface inside the Tunnel (Z = -905..-1080, Y = +98 -> -175)
  const cascadeGeo = new THREE.PlaneGeometry(tHalfW * 1.92, 178, 22, 48);
  cascadeGeo.rotateX(-Math.PI / 2);
  const cPos = cascadeGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const lz = cPos.getZ(i); // -89 .. +89 relative to Z = -993
    const wz = -993 + lz;
    cPos.setY(i, getRiftTunnelWaterY(wz));
  }
  cascadeGeo.computeVertexNormals();
  const cascadeMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.14 + uTime * 3.2 - p.z * 0.08) * 0.65;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        float flow = fract(vUv.y * 7.0 - uTime * 1.25);
        float streak = sin(vUv.x * 36.0 + sin(vUv.y * 12.0 + uTime) * 1.6) * 0.5 + 0.5;
        float foam = smoothstep(0.42, 0.92, streak * 0.68 + (1.0 - abs(flow - 0.5) * 2.0) * 0.56);
        vec3 deepWater = vec3(0.05, 0.28, 0.48);
        vec3 whiteWater = vec3(0.76, 0.95, 1.0);
        vec3 col = mix(deepWater, whiteWater, foam * 0.72);
        gl_FragColor = vec4(col, 0.66 + foam * 0.24);
      }
    `,
  });
  const cascadeMesh = new THREE.Mesh(cascadeGeo, cascadeMat);
  cascadeMesh.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 0, -993);
  cascadeMesh.renderOrder = 3;
  tunnelGroup.add(cascadeMesh);
  disposables.push(cascadeGeo, cascadeMat);

  // Subtle Halocline Mist Veil Curtain at Z = -905 (kept translucent so you can see cleanly right down the tunnel!)
  const veilGeo = new THREE.PlaneGeometry(tHalfW * 1.9, 138, 16, 20);
  const veilMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float shimmer = sin(vUv.x * 26.0 + uTime * 2.0) * cos(vUv.y * 16.0 - uTime * 2.8) * 0.5 + 0.5;
        float edgeRing = max(
          smoothstep(0.28, 0.0, vUv.x) + smoothstep(0.72, 1.0, vUv.x),
          smoothstep(0.24, 0.0, vUv.y) + smoothstep(0.76, 1.0, vUv.y)
        );
        float alpha = shimmer * (0.04 + edgeRing * 0.14);
        gl_FragColor = vec4(vec3(0.22, 0.80, 0.98), clamp(alpha, 0.0, 0.16));
      }
    `,
  });
  const haloclineVeil = new THREE.Mesh(veilGeo, veilMat);
  haloclineVeil.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 62, -905);
  haloclineVeil.renderOrder = 4;
  tunnelGroup.add(haloclineVeil);
  disposables.push(veilGeo, veilMat);

  // C. Interior Sculpted Basalt Arch Ribs (6 tunnel ribs + 4 submerged Expanse Arches = 10 total!), 12 Dive Beacons,
  //    plus wall-mounted glowing crystal guides & overhead cave stalactites so the route reads cleanly!
  let archCount = 0;
  let beaconCount = 0;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const az = THREE.MathUtils.lerp(-874, -1096, t);
    const floorY = THREE.MathUtils.lerp(-24, -296, t);
    const ceilY = getRiftTunnelCeilingY(az);
    const arch = new THREE.Mesh(archGeo, darkBasaltMat);
    arch.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, ceilY - 52, az);
    arch.scale.set(1.06, 1.0, 1.15);
    tunnelGroup.add(arch);
    archCount++;

    // Upper ceiling stalactites (clear of flight/boat lane)
    for (const sOff of [-30, 0, 30]) {
      const stal = new THREE.Mesh(tunStalGeo, darkBasaltMat);
      stal.position.set(
        PRIMORDIAL_TUNNEL_BOUNDS.centerX + sOff + Math.sin(i * 2.1 + sOff) * 4,
        ceilY - 4.5,
        az + (sOff === 0 ? 10 : -8)
      );
      stal.scale.set(0.8 + (i % 2) * 0.25, 0.7 + ((i + Math.abs(sOff)) % 3) * 0.22, 0.8);
      tunnelGroup.add(stal);
    }

    for (const side of [-1, 1]) {
      // Underwater dive beacons (exact count 12 preserved for tests)
      const bx = PRIMORDIAL_TUNNEL_BOUNDS.centerX + side * 38;
      const pylon = new THREE.Mesh(beaconPylonGeo, portalCliffMat);
      pylon.position.set(bx, floorY + 2.6, az);
      const b = new THREE.Mesh(beaconGeo, beaconMat);
      b.position.set(bx, floorY + 6.4, az);
      tunnelGroup.add(pylon, b);
      beaconCount++;

      // Above-water / mid-wall glowing crystal clusters tracing the slope cleanly toward Primordial Ocean!
      const guideY = getRiftTunnelWaterY(Math.min(-905, az)) + 9.0;
      const crystal = new THREE.Mesh(
        crystalStripGeo,
        i % 2 === 0 ? crystalCyanMat : crystalAmberMat
      );
      crystal.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX + side * (tHalfW - 6.5), guideY, az);
      crystal.scale.set(0.85, 1.85, 1.15);
      crystal.rotation.z = side * 0.28;
      tunnelGroup.add(crystal);
    }
  }

  // Interior Rift Tunnel illumination (4 balanced lights clearly reveal rock walls, stalactites & waterfall!)
  const tunnelLightMouth = new THREE.PointLight(0x38bdf8, 5.2, 260, 1.05);
  tunnelLightMouth.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 114, -876);
  const tunnelLightA = new THREE.PointLight(0x38bdf8, 4.4, 240, 1.1);
  tunnelLightA.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 54, -935);
  const tunnelLightB = new THREE.PointLight(0x0ea5e9, 4.2, 250, 1.1);
  tunnelLightB.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, -62, -1005);
  const tunnelLightC = new THREE.PointLight(0x22d3ee, 4.6, 280, 1.08);
  tunnelLightC.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, -148, -1088);
  tunnelGroup.add(tunnelLightMouth, tunnelLightA, tunnelLightB, tunnelLightC);

  // Large sculpted underwater rock arches in the Primordial Underground Ocean (4 arches -> 10 total)
  for (const [ax, ay, az, rotY] of [
    [-160, -298, -1420, 0.4],
    [185, -312, -1620, -0.35],
    [-110, -282, -1840, 0.72],
    [130, -268, -1960, -0.58],
  ] as Array<[number, number, number, number]>) {
    const caveArch = new THREE.Mesh(archGeo, darkBasaltMat);
    caveArch.position.set(ax, ay, az);
    caveArch.rotation.y = rotY;
    caveArch.scale.setScalar(1.38);
    root.add(caveArch);
    archCount++;
  }
  root.add(tunnelGroup);

  // =========================================================================
  // 6B. VISIBLE EXTERIOR CAVE MOUTH, GANTRY SIGN, BEACONS & CHANNEL BUOYS
  //     Mounted directly on `scene` (`entranceRoot`) so it stays clearly visible
  //     from Primary Dam (Z=-424) & all of Deep Lake even while heavy underground
  //     dome geometry (`root`) remains culled until Z < -680!
  // =========================================================================
  const entranceRoot = new THREE.Group();
  entranceRoot.name = 'PrimordialCaveEntranceRoot';

  // 1) Sculpted Multi-Part Natural Basalt Cliff Arch framing a wide-open hollow cave mouth (Y=98..144)
  const cliffArchGeo = new THREE.TorusGeometry(68, 17, 10, 24, Math.PI);
  const cliffArch = new THREE.Mesh(cliffArchGeo, portalCliffMat);
  cliffArch.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 94, -858);
  cliffArch.scale.set(1.06, 0.84, 1.85);
  cliffArch.receiveShadow = true;
  entranceRoot.add(cliffArch);

  const cliffArchBack = new THREE.Mesh(cliffArchGeo, darkBasaltMat);
  cliffArchBack.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 91, -886);
  cliffArchBack.scale.set(1.02, 0.82, 1.65);
  entranceRoot.add(cliffArchBack);

  // Rugged flanking basalt mountain spurs & craggy brow boulders (anchors cave seamlessly into shoreline)
  const rockMassGeo = new THREE.DodecahedronGeometry(26, 1);
  const spurSpecs: Array<[number, number, number, number, number, number, number]> = [
    // West flank cliffs anchored deep beneath waterline (-28 -> +166)
    [-92, 46, -860, 1.35, 2.55, 1.35, 0.3],
    [-98, 118, -874, 1.45, 1.95, 1.55, -0.4],
    [-74, 146, -882, 1.25, 1.05, 1.45, 0.7],
    [-118, 92, -892, 1.5, 2.1, 1.6, 0.2],
    // East flank cliffs
    [72, 46, -860, 1.35, 2.55, 1.35, -0.3],
    [78, 118, -874, 1.45, 1.95, 1.55, 0.5],
    [54, 146, -882, 1.25, 1.05, 1.45, -0.6],
    [98, 92, -892, 1.5, 2.1, 1.6, -0.2],
    // Towering sculpted cave brow ridge above arch (never drops below Y=144 inside mouth!)
    [-36, 166, -878, 1.45, 0.92, 1.5, 0.15],
    [16, 166, -878, 1.45, 0.92, 1.5, -0.15],
    [-10, 174, -894, 1.85, 0.85, 1.7, 0.45],
  ];
  for (const [rx, ry, rz, sx, sy, sz, rotY] of spurSpecs) {
    const spur = new THREE.Mesh(rockMassGeo, portalCliffMat);
    spur.position.set(rx, ry, rz);
    spur.scale.set(sx, sy, sz);
    spur.rotation.set(rotY * 0.3, rotY, -rotY * 0.2);
    entranceRoot.add(spur);
  }

  // Hanging silhouette stalactites across the open cave mouth brow (high above water, dramatic read!)
  const browStalGeo = new THREE.ConeGeometry(4.2, 20, 6);
  browStalGeo.rotateX(Math.PI);
  for (const [sx, sy, sz, sc] of [
    [-46, 134, -854, 1.05],
    [-28, 143, -852, 0.9],
    [-10, 146, -851, 0.78],
    [8, 143, -852, 0.92],
    [26, 134, -854, 1.05],
  ] as Array<[number, number, number, number]>) {
    const bs = new THREE.Mesh(browStalGeo, darkBasaltMat);
    bs.position.set(sx, sy, sz);
    bs.scale.setScalar(sc);
    entranceRoot.add(bs);
  }

  // 2) Short Hollow Interior Vestibule Sleeve (visible from Primary Dam Z=-424 even when `root` is culled!)
  const vestGeo = new THREE.CylinderGeometry(58, 62, 68, 20, 1, true, 0, Math.PI * 2);
  vestGeo.rotateX(Math.PI / 2);
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x162230,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    roughness: 0.92,
    metalness: 0.06,
    side: THREE.BackSide,
  });
  const vestibule = new THREE.Mesh(vestGeo, vestMat);
  vestibule.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 102, -892);
  vestibule.scale.set(1.06, 0.78, 1.0);
  entranceRoot.add(vestibule);

  // Glowing cyan fissure strips curving around the outer cave mouth rim for unmistakable distance silhouette
  const mouthRimGeo = new THREE.TorusGeometry(60, 1.15, 6, 30, Math.PI);
  const mouthRim = new THREE.Mesh(mouthRimGeo, crystalCyanMat);
  mouthRim.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 95, -844);
  mouthRim.scale.set(1.05, 0.84, 1.0);
  entranceRoot.add(mouthRim);

  // 3) Overhead Industrial Steel Gantry & High-Contrast Illuminated Signboard
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.72,
  });
  const signTex = createPortalSignTexture();
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signBackGeo = new THREE.BoxGeometry(74, 14.5, 1.6);
  const signFaceGeo = new THREE.PlaneGeometry(72, 13.5);
  const trussBeamGeo = new THREE.BoxGeometry(116, 2.2, 2.2);
  const mastGeo = new THREE.CylinderGeometry(1.15, 1.85, 58, 8);
  const lampHeadGeo = new THREE.SphereGeometry(2.8, 10, 8);
  const beamConeGeo = new THREE.ConeGeometry(8, 34, 12, 1, true);
  beamConeGeo.rotateX(Math.PI);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const trussBeam = new THREE.Mesh(trussBeamGeo, steelMat);
  trussBeam.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 138, -843);
  entranceRoot.add(trussBeam);

  const signBack = new THREE.Mesh(signBackGeo, steelMat);
  signBack.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 142, -842.2);
  const signFace = new THREE.Mesh(signFaceGeo, signMat);
  signFace.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 142, -841.3);
  entranceRoot.add(signBack, signFace);

  // Twin flanking cave-entrance lighthouse beacon towers on the cliff shoulders
  const towerBeaconMats: THREE.MeshBasicMaterial[] = [crystalAmberMat];
  for (const side of [-1, 1]) {
    const tx = PRIMORDIAL_TUNNEL_BOUNDS.centerX + side * 68;
    const mast = new THREE.Mesh(mastGeo, steelMat);
    mast.position.set(tx, 126, -844);
    const lantern = new THREE.Mesh(lampHeadGeo, crystalAmberMat);
    lantern.position.set(tx, 156, -844);
    const halo = new THREE.Mesh(beamConeGeo, beamMat);
    halo.position.set(tx, 139, -844);
    entranceRoot.add(mast, lantern, halo);
  }

  // Soft mouth fill light visible from Deep Lake boats & swimmers so the cave interior glows warmly!
  const mouthKeyLight = new THREE.PointLight(0x38bdf8, 6.0, 260, 1.0);
  mouthKeyLight.position.set(PRIMORDIAL_TUNNEL_BOUNDS.centerX, 118, -846);
  entranceRoot.add(mouthKeyLight);

  // 4) 6 Twin Pairs of Floating Deep Lake Channel Marker Buoys (Z=-560..-844) guiding players straight into the cave mouth!
  const buoyHullGeo = new THREE.CylinderGeometry(1.85, 2.35, 2.8, 10);
  const buoyCageGeo = new THREE.CylinderGeometry(0.32, 0.9, 5.2, 6);
  const buoyLampGeo = new THREE.OctahedronGeometry(1.15, 0);
  const buoyHullMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.45,
    metalness: 0.25,
  });
  const buoyZs = [-560, -630, -700, -760, -810, -842];
  for (let i = 0; i < buoyZs.length; i++) {
    const bz = buoyZs[i];
    const halfSpan = i >= 4 ? 26 : 22;
    for (const side of [-1, 1]) {
      const bx = PRIMORDIAL_TUNNEL_BOUNDS.centerX + side * halfSpan;
      const buoyGroup = new THREE.Group();
      buoyGroup.position.set(bx, 98.0, bz);
      const hull = new THREE.Mesh(buoyHullGeo, buoyHullMat);
      hull.position.y = 0.5;
      const cage = new THREE.Mesh(buoyCageGeo, steelMat);
      cage.position.y = 3.8;
      const lamp = new THREE.Mesh(
        buoyLampGeo,
        side === -1 ? crystalAmberMat : crystalCyanMat
      );
      lamp.position.y = 6.9;
      buoyGroup.add(hull, cage, lamp);
      entranceRoot.add(buoyGroup);
    }
  }

  scene.add(entranceRoot);
  disposables.push(
    cliffArchGeo,
    rockMassGeo,
    browStalGeo,
    vestGeo,
    vestMat,
    mouthRimGeo,
    steelMat,
    signTex,
    signMat,
    signBackGeo,
    signFaceGeo,
    trussBeamGeo,
    mastGeo,
    lampHeadGeo,
    beamConeGeo,
    beamMat,
    buoyHullGeo,
    buoyCageGeo,
    buoyLampGeo,
    buoyHullMat
  );

  // =========================================================================
  // 7. VORAXIS OBSIDIAN MEGALITH SANCTUARY & TECTONIC FISSURE RING (VORAXIS_NEST_POS)
  // =========================================================================
  const nestGroup = new THREE.Group();
  const nestRingGeo = new THREE.TorusGeometry(98, 4.5, 8, 40);
  nestRingGeo.rotateX(Math.PI / 2);
  const nestVeinMat = new THREE.MeshStandardMaterial({
    color: 0x261822,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    emissive: 0x991b1b,
    emissiveIntensity: 0.65,
    roughness: 0.78,
  });
  const nestSpireGeo = new THREE.ConeGeometry(8.5, 42, 6);
  const nestSpireMat = new THREE.MeshStandardMaterial({
    color: 0x1a1520,
    map: rockTex.map,
    normalMap: rockTex.normalMap,
    emissive: 0x4c0519,
    emissiveIntensity: 0.38,
    roughness: 0.68,
    metalness: 0.22,
  });
  const nestRing = new THREE.Mesh(nestRingGeo, nestVeinMat);
  nestRing.position.set(VORAXIS_NEST_POS.x, VORAXIS_NEST_POS.y - 1.2, VORAXIS_NEST_POS.z);
  nestGroup.add(nestRing);

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rad = 96 + (i % 2) * 14;
    const mx = VORAXIS_NEST_POS.x + Math.cos(ang) * rad;
    const mz = VORAXIS_NEST_POS.z + Math.sin(ang) * rad;
    const my = getPrimordialExpanseGroundY(mx, mz);
    const spire = new THREE.Mesh(nestSpireGeo, nestSpireMat);
    spire.position.set(mx, my + 16, mz);
    spire.rotation.set(Math.sin(ang) * 0.22, ang, -Math.cos(ang) * 0.22);
    spire.scale.set(0.8 + (i % 3) * 0.25, 0.75 + (i % 4) * 0.22, 0.8 + (i % 3) * 0.25);
    nestGroup.add(spire);
  }
  root.add(nestGroup);
  disposables.push(nestRingGeo, nestVeinMat, nestSpireGeo, nestSpireMat);

  // Ambient subterranean cavern skyfill & key sanctuary lighting
  const expanseHemi = new THREE.HemisphereLight(0x286296, 0x2c141d, 0.98);
  expanseHemi.position.set(centerX, 380, centerZ);
  root.add(expanseHemi);

  const nestGlow = new THREE.PointLight(0xef4444, 3.0, 480, 1.15);
  nestGlow.position.set(VORAXIS_NEST_POS.x, VORAXIS_NEST_POS.y + 48, VORAXIS_NEST_POS.z);
  root.add(nestGlow);

  const oceanGlow = new THREE.PointLight(0x38bdf8, 2.8, 720, 1.05);
  oceanGlow.position.set(0, -65, -1620);
  root.add(oceanGlow);

  const forestWestGlow = new THREE.PointLight(0x2dd4bf, 2.2, 340, 1.2);
  forestWestGlow.position.set(-350, -90, -1430);
  root.add(forestWestGlow);

  const forestEastGlow = new THREE.PointLight(0x2dd4bf, 2.2, 340, 1.2);
  forestEastGlow.position.set(365, -86, -1480);
  root.add(forestEastGlow);

  const ecosystemVisuals = buildPrimordialEcosystemVisuals(root);
  scene.add(root);

  return {
    root,
    entranceRoot,
    oceanSurface,
    ecosystemVisuals,
    tunnelBeaconCount: beaconCount,
    forestTreeCount: treeCount,
    geothermalVentCount: ventCount,
    underwaterArchCount: archCount,
    update: (
      elapsed: number,
      cameraPos: THREE.Vector3,
      secondaryObserverPos: THREE.Vector3 | null = null,
      voraxisPos: { x: number; y: number; z: number } = VORAXIS_NEST_POS,
      ecosystemSim?: PrimordialEcosystemSim
    ) => {
      // Keep the monumental exterior cave entrance & buoy channel clearly visible from Primary Dam & Deep Lake!
      const entranceVis =
        cameraPos.z < -260 ||
        (secondaryObserverPos !== null && secondaryObserverPos.z < -260);
      entranceRoot.visible = entranceVis;
      mouthKeyLight.visible = entranceVis && cameraPos.z > -1060;

      const camVis = cameraPos.z < -660;
      const pipVis = secondaryObserverPos !== null && secondaryObserverPos.z < -660;
      const visible = camVis || pipVis;
      root.visible = visible;
      vestibule.visible = !visible;
      if (!visible) {
        tunnelLightMouth.visible = false;
        tunnelLightA.visible = false;
        tunnelLightB.visible = false;
        tunnelLightC.visible = false;
        nestGlow.visible = false;
        oceanGlow.visible = false;
        forestWestGlow.visible = false;
        forestEastGlow.visible = false;
        for (let i = 0; i < geoLights.length; i++) geoLights[i].visible = false;
        if (entranceVis) {
          crystalCyanMat.opacity = 0.72 + Math.sin(elapsed * 2.4) * 0.22;
          towerBeaconMats[0].opacity = 0.65 + Math.sin(elapsed * 3.1) * 0.28;
        }
        return;
      }

      const activeZ = pipVis && (!camVis || secondaryObserverPos!.z < cameraPos.z)
        ? secondaryObserverPos!.z
        : cameraPos.z;
      const inTunnel = activeZ >= -1180 || cameraPos.z >= -1180;
      const inDeepExpanse = activeZ < -980 || cameraPos.z < -980;
      tunnelLightMouth.visible = inTunnel;
      tunnelLightA.visible = inTunnel;
      tunnelLightB.visible = inTunnel;
      tunnelLightC.visible = inTunnel;
      oceanGlow.visible = inDeepExpanse;
      forestWestGlow.visible = inDeepExpanse;
      forestEastGlow.visible = inDeepExpanse;
      nestGlow.visible = activeZ < -1450 || cameraPos.z < -1450;
      const showGeo = activeZ < -1300 || cameraPos.z < -1300;
      for (let i = 0; i < geoLights.length; i++) geoLights[i].visible = showGeo;

      oceanUniforms.uTime.value = elapsed;
      domeUniforms.uTime.value = elapsed;
      magmaUniforms.uTime.value = elapsed;
      crystalCyanMat.opacity = 0.72 + Math.sin(elapsed * 2.4) * 0.22;
      towerBeaconMats[0].opacity = 0.65 + Math.sin(elapsed * 3.1) * 0.28;
      nestVeinMat.emissiveIntensity = 0.48 + Math.sin(elapsed * 1.7) * 0.22;
      ecosystemVisuals.update(elapsed, cameraPos, voraxisPos, ecosystemSim);
    },
    dispose: () => {
      ecosystemVisuals.dispose();
      root.parent?.remove(root);
      entranceRoot.parent?.remove(entranceRoot);
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
      disposables.length = 0;
    },
  };
}
