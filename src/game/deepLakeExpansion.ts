import * as THREE from 'three';

export const DEEP_LAKE_BOUNDS = {
  minX: -145,
  maxX: 120,
  minZ: -658,
  maxZ: -424,
  waterSurfaceY: 98.0,
  /**
   * Maps world elevation Y (4..98m) to simulated abyssal habitat depth (400..820m)
   * while maintaining exact 1:1 world clearance for creatures and player/ROV/sub.
   */
  simulatedMinDepthM: 400,
  simulatedMaxDepthM: 820,
} as const;

export const DEEP_LAKE_FEATURES = {
  centralChasm: { x: -12, y: 10, z: -542 },
  intakeShelf: { x: -10, y: 62, z: -446 },
  easternCanyon: { x: 64, y: 28, z: -526 },
  siltMudBasin: { x: -4, y: 14, z: -558 },
  submergedSteelBridge: { x: -12, y: 38, z: -505, spanWidth: 72 },
  thermoclineLayer: { x: -24, y: 72, z: -486 },
  rockslideChute: { x: 42, y: 26, z: -566 },
  northernFissures: { x: -6, y: 34, z: -616 },
  westernBasin: { x: -94, y: 18, z: -552 },
} as const;

/**
 * Deterministic bathymetric elevation for the Deep Lake behind the Primary Dam.
 * Keeps bedrock at Z = -426..-432 firmly supporting the dam wall before plunging
 * into the deep central chasm, canyons, mud flats, and northern fissure gorge.
 */
export function getDeepLakeBedHeight(worldX: number, worldZ: number): number {
  const edgeDist = Math.min(
    worldX - DEEP_LAKE_BOUNDS.minX,
    DEEP_LAKE_BOUNDS.maxX - worldX,
    worldZ - DEEP_LAKE_BOUNDS.minZ,
    DEEP_LAKE_BOUNDS.maxZ - worldZ
  );
  const bank = THREE.MathUtils.clamp(1.0 - edgeDist / 22.0, 0, 1);

  // Dam upstream abutment shelf (Z = -424..-442): seats dam toe solidly, slopes down to intake shelf (~58m)
  if (worldZ > -444) {
    const damDropT = THREE.MathUtils.clamp((-424 - worldZ) / 20.0, 0, 1);
    const shelfY = THREE.MathUtils.lerp(74.0, 56.0, damDropT);
    return shelfY + bank * bank * 28.0;
  }

  // Slope transition into abyssal lake (Z = -444..-492)
  const abyssT = THREE.MathUtils.clamp((-444 - worldZ) / 48.0, 0, 1);
  let baseDepth = THREE.MathUtils.lerp(56.0, 26.0, abyssT * abyssT * (3 - 2 * abyssT));

  // Deep Central Chasm (X = -46..+22, Z = -496..-584) plunging to Y ~ 7..11m (820m sim zone)
  const chasmDist = Math.hypot((worldX + 12) * 0.78, (worldZ + 542) * 0.85);
  const chasmFactor = THREE.MathUtils.clamp(1.0 - chasmDist / 48.0, 0, 1);
  baseDepth -= chasmFactor * chasmFactor * 18.5;

  // Deepest Western Basin (X = -124..-58, Z = -515..-596) at Y ~ 15..20m
  const westDist = Math.hypot((worldX + 94) * 0.9, (worldZ + 552) * 0.85);
  const westFactor = THREE.MathUtils.clamp(1.0 - westDist / 38.0, 0, 1);
  baseDepth -= westFactor * 9.5;

  // Eastern Submerged Canyon & Rockslide Shelf (X = +30..+96, Z = -490..-584) at Y ~ 22..32m
  const eastCanyonDist = Math.hypot((worldX - 64) * 0.95, (worldZ + 526) * 0.8);
  if (eastCanyonDist < 34) {
    baseDepth += (1.0 - eastCanyonDist / 34) * 4.5;
  }

  // Northern Gorge & Vertical Rock Fissures (Z = -592..-648)
  if (worldZ < -588) {
    const northT = THREE.MathUtils.clamp((-588 - worldZ) / 60.0, 0, 1);
    baseDepth = THREE.MathUtils.lerp(baseDepth, 32.0, northT * 0.68);
    // Deep center cleft cutting through the northern gorge
    const cleft = Math.exp(-Math.pow((worldX + 6) / 14.0, 2));
    baseDepth -= cleft * 12.0;
  }

  // Natural rocky relief & canyon ridges
  const relief =
    Math.sin(worldX * 0.075) * Math.cos(worldZ * 0.068) * 2.4 +
    Math.sin(worldX * 0.16 + worldZ * 0.12) * 0.95;

  return THREE.MathUtils.clamp(baseDepth + relief * (1 - bank * 0.7) + bank * bank * 34.0, 6.0, 108.0);
}

/**
 * Converts a world Y coordinate inside the Deep Lake into the calibrated
 * simulated abyssal depth reading (400–820m for deep basin, 0–400m upper layer).
 */
export function getDeepLakeSimulatedDepthM(
  worldY: number,
  waterSurfaceY: number = DEEP_LAKE_BOUNDS.waterSurfaceY
): number {
  const worldDepth = Math.max(0, waterSurfaceY - worldY);
  // 0..92m world depth smoothly maps to 0..820m abyssal profile
  return Math.round(THREE.MathUtils.clamp((worldDepth / 90.0) * 820.0, 0, 840));
}

export interface DeepLakeExpansionRefs {
  root: THREE.Group;
  update: (elapsed: number, cameraPos: THREE.Vector3, waterSurfaceY: number) => void;
  dispose: () => void;
}

export function buildDeepLakeExpansion(
  scene: THREE.Scene,
  getTerrainHeight: (x: number, z: number) => number
): DeepLakeExpansionRefs {
  const root = new THREE.Group();
  root.name = 'DeepLakeExpansionRoot';
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared materials
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x1a222d,
    roughness: 0.92,
    metalness: 0.08,
  });
  const slateRockMat = new THREE.MeshStandardMaterial({
    color: 0x26313f,
    roughness: 0.88,
    metalness: 0.1,
  });
  const siltMat = new THREE.MeshStandardMaterial({
    color: 0x3b382f,
    roughness: 0.97,
    metalness: 0.02,
  });
  const rustedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x5c3624,
    roughness: 0.68,
    metalness: 0.62,
  });
  const concretePierMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.88,
    metalness: 0.08,
  });
  const bioCrystalMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.68,
  });
  disposables.push(basaltMat, slateRockMat, siltMat, rustedSteelMat, concretePierMat, bioCrystalMat);

  // 1. Solid Underwater Dam Foundation Skirt (ensures zero floating underside gaps at Z=-426..-410.5)
  const damSkirtGeo = new THREE.BoxGeometry(304, 34, 18);
  const damSkirt = new THREE.Mesh(damSkirtGeo, concretePierMat);
  damSkirt.position.set(-8, 17, -418.25);
  damSkirt.receiveShadow = true;
  root.add(damSkirt);
  disposables.push(damSkirtGeo);

  // 2. Ancient Submerged Pre-Dam Steel Bridge spanning canyon at Z=-505, Y=38 (Thalor's Lair)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(DEEP_LAKE_FEATURES.submergedSteelBridge.x, 38, DEEP_LAKE_FEATURES.submergedSteelBridge.z);
  const girderGeo = new THREE.BoxGeometry(32, 0.95, 1.15);
  const crossBraceGeo = new THREE.BoxGeometry(0.45, 0.45, 6.2);
  const diagGeo = new THREE.BoxGeometry(4.8, 0.42, 0.42);
  const deckGeo = new THREE.BoxGeometry(28, 0.45, 6.6);
  const pierGeo = new THREE.BoxGeometry(3.8, 32, 7.6);
  disposables.push(girderGeo, crossBraceGeo, diagGeo, deckGeo, pierGeo);

  // West & East broken truss sections leaving a dramatic collapsed center gap
  for (const side of [-1, 1]) {
    const spanX = side * 20;
    const spanTilt = side * 0.06;
    const spanGrp = new THREE.Group();
    spanGrp.position.set(spanX, 0, 0);
    spanGrp.rotation.z = spanTilt;

    const deck = new THREE.Mesh(deckGeo, concretePierMat);
    deck.position.set(0, -0.4, 0);
    spanGrp.add(deck);

    for (const tz of [-3.1, 3.1]) {
      const botChord = new THREE.Mesh(girderGeo, rustedSteelMat);
      botChord.position.set(0, 0.1, tz);
      const topChord = new THREE.Mesh(girderGeo, rustedSteelMat);
      topChord.position.set(0, 4.4, tz);
      spanGrp.add(botChord, topChord);

      for (let b = -14; b <= 14; b += 4.6) {
        const vert = new THREE.Mesh(diagGeo, rustedSteelMat);
        vert.position.set(b, 2.25, tz);
        vert.rotation.z = Math.PI / 2;
        const diag = new THREE.Mesh(diagGeo, rustedSteelMat);
        diag.position.set(b + 2.2, 2.25, tz);
        diag.rotation.z = b % 2 === 0 ? 0.72 : -0.72;
        spanGrp.add(vert, diag);
      }
    }
    for (let cx = -13; cx <= 13; cx += 6.5) {
      const cross = new THREE.Mesh(crossBraceGeo, rustedSteelMat);
      cross.position.set(cx, 4.4, 0);
      spanGrp.add(cross);
    }

    const pier = new THREE.Mesh(pierGeo, concretePierMat);
    pier.position.set(side * 10, -16, 0);
    spanGrp.add(pier);
    bridgeGroup.add(spanGrp);
  }
  root.add(bridgeGroup);

  // 3. Underwater Canyon Cliffs, Steep Slopes & Northern Gorge Vertical Rock Fissures
  const cliffGeo = new THREE.BoxGeometry(1, 1, 1);
  const boulderGeo = new THREE.DodecahedronGeometry(1, 1);
  const crystalGeo = new THREE.OctahedronGeometry(0.95, 0);
  disposables.push(cliffGeo, boulderGeo, crystalGeo);

  // Twin vertical rock fissure walls & submerged caves in Northern Gorge (Z = -592..-644, Ophira's zone)
  const fissureWalls: Array<[number, number, number, number, number, number]> = [
    [-26, 48, -606, 12, 46, 26],
    [14, 48, -608, 12, 48, 28],
    [-22, 50, -634, 11, 44, 22],
    [12, 50, -636, 11, 44, 22],
    [-68, 42, -526, 18, 48, 28],
    [76, 46, -504, 16, 42, 24],
  ];
  for (const [cx, cy, cz, w, h, d] of fissureWalls) {
    const cliff = new THREE.Mesh(cliffGeo, basaltMat);
    cliff.position.set(cx, cy, cz);
    cliff.scale.set(w, h, d);
    cliff.rotation.y = (cx + cz) * 0.015;
    root.add(cliff);
  }

  // Submerged Canyon Cave Arches in Northern Gorge & Western Basin
  const archGeo = new THREE.TorusGeometry(9.5, 2.8, 7, 14, Math.PI);
  disposables.push(archGeo);
  for (const [ax, ay, az, ry] of [
    [-6, 36, -616, 0.08],
    [-6, 34, -635, -0.12],
    [-86, 20, -548, 0.55],
  ] as Array<[number, number, number, number]>) {
    const arch = new THREE.Mesh(archGeo, basaltMat);
    arch.position.set(ax, ay, az);
    arch.rotation.y = ry;
    root.add(arch);
  }

  // 4. Underwater Rockslide & Debris Chute (East Slope X = +24..+58, Z = -552..-582 — Durnak's Lair)
  for (let i = 0; i < 18; i++) {
    const rx = 25 + (i % 5) * 7.2 + Math.sin(i * 1.7) * 2.2;
    const rz = -552 - Math.floor(i / 5) * 8.5 + Math.cos(i * 2.1) * 2.0;
    const ry = getTerrainHeight(rx, rz);
    const rock = new THREE.Mesh(boulderGeo, slateRockMat);
    const sc = 2.6 + (i % 4) * 1.4;
    rock.position.set(rx, ry + sc * 0.45, rz);
    rock.scale.set(sc * 1.3, sc * 0.85, sc * 1.1);
    rock.rotation.set(i * 0.4, i * 0.9, i * 0.3);
    root.add(rock);
  }

  // 5. Soft Abyssal Mud Flats & Subtle Deep Bio-Mineral Seams (Chasm floor & Eastern Canyon)
  const mudFlatGeo = new THREE.CylinderGeometry(28, 32, 0.8, 18);
  const mudFlat = new THREE.Mesh(mudFlatGeo, siltMat);
  mudFlat.position.set(DEEP_LAKE_FEATURES.siltMudBasin.x, getTerrainHeight(-4, -558) + 0.1, DEEP_LAKE_FEATURES.siltMudBasin.z);
  root.add(mudFlat);
  disposables.push(mudFlatGeo);

  for (let c = 0; c < 12; c++) {
    const ang = (c / 12) * Math.PI * 2;
    const cx = -12 + Math.cos(ang) * (24 + (c % 3) * 8);
    const cz = -542 + Math.sin(ang) * (26 + (c % 2) * 8);
    const crys = new THREE.Mesh(crystalGeo, bioCrystalMat);
    crys.position.set(cx, getTerrainHeight(cx, cz) + 0.8, cz);
    crys.rotation.set(0.2 * c, ang, 0.25);
    crys.scale.setScalar(0.85 + (c % 3) * 0.35);
    root.add(crys);
  }

  // 6. Abyssal Suspended Particulate / Bioluminescent Detritus (Single draw call THREE.Points)
  const pCount = 260;
  const pPos = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount * 2);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = -132 + ((i * 37) % 240);
    pPos[i * 3 + 1] = 14 + ((i * 19) % 78);
    pPos[i * 3 + 2] = -645 + ((i * 29) % 205);
    pSeed[i * 2] = (i % 64) * 0.1;
    pSeed[i * 2 + 1] = i % 6 === 0 ? 1.0 : 0.0; // 1/6 subtle deep bioluminescent specks
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 2));
  const snowUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0.7 },
  };
  const snowMat = new THREE.ShaderMaterial({
    uniforms: snowUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec2 aSeed;
      uniform float uTime;
      varying float vIsBio;
      varying float vFade;
      void main() {
        vIsBio = aSeed.y;
        vec3 pos = position;
        pos.x += sin(uTime * 0.35 + aSeed.x * 6.28) * 1.4;
        pos.y += cos(uTime * 0.28 + aSeed.x * 4.1) * 0.9;
        pos.z += sin(uTime * 0.22 + aSeed.x * 3.7) * 1.2;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        float dist = max(2.0, -mv.z);
        gl_PointSize = clamp((vIsBio > 0.5 ? 24.0 : 14.0) / dist, 1.4, 7.0);
        vFade = 1.0 - smoothstep(28.0, 145.0, dist);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      varying float vIsBio;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = 1.0 - d * 2.0;
        vec3 col = vIsBio > 0.5 ? vec3(0.22, 0.88, 0.96) : vec3(0.55, 0.72, 0.78);
        float alpha = core * vFade * uIntensity * (vIsBio > 0.5 ? 0.65 : 0.28);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const abyssalPoints = new THREE.Points(snowGeo, snowMat);
  abyssalPoints.frustumCulled = false;
  root.add(abyssalPoints);
  disposables.push(snowGeo, snowMat);

  // Subtle ambient deep-chasm point light (visible when player/ROV/sub enters abyss)
  const chasmGlow = new THREE.PointLight(0x0ea5e9, 1.4, 95, 1.5);
  chasmGlow.position.set(-12, 34, -532);
  root.add(chasmGlow);

  scene.add(root);

  return {
    root,
    update: (elapsed: number, cameraPos: THREE.Vector3, waterSurfaceY: number) => {
      const inDeepLakeView =
        cameraPos.z <= -420 && cameraPos.z >= -665 && cameraPos.x >= -165 && cameraPos.x <= 140;
      abyssalPoints.visible = inDeepLakeView;
      if (inDeepLakeView) {
        snowUniforms.uTime.value = elapsed;
        const depth = Math.max(0, waterSurfaceY - cameraPos.y);
        snowUniforms.uIntensity.value = THREE.MathUtils.clamp(0.35 + depth / 75.0, 0.35, 1.0);
        bioCrystalMat.opacity = 0.48 + Math.sin(elapsed * 2.1) * 0.22;
      }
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
