import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WorldSpatialIndex } from '../worldSpatialIndex';
import { optimizeStaticWorldRendering } from '../sceneOptimizer';
import { evaluateBiomeVisibility } from '../visibilityDirector';
import {
  computeAdaptive1080pPixelRatio,
  getQualityTierBudget,
  getTargetFrameMs,
  resolveAdaptiveTargetMs,
  shouldStepAdaptiveResolution,
  stepAdaptiveScale,
  stepQualityTier,
} from '../adaptiveScaling';
import { PrimordialEcosystemSim } from '../primordialEcosystemSim';
import { MonitorScreenRenderer, TextureLibrary } from '../textures';
import { createReservoirWaterMaterial } from '../materials';
import type { FloorZone, RampZone, WallBox } from '../worldBuilder';

function referenceHitsWall(walls: readonly WallBox[], x: number, y: number, z: number, r = 0.45): boolean {
  for (const w of walls) {
    if (y + 1.6 > w.minY && y + 0.3 < w.maxY) {
      if (x + r > w.minX && x - r < w.maxX && z + r > w.minZ && z - r < w.maxZ) {
        return true;
      }
    }
  }
  return false;
}

function referenceGetGroundHeight(
  floors: readonly FloorZone[],
  ramps: readonly RampZone[],
  x: number,
  currentY: number,
  z: number,
  terrainHeightFn: (px: number, pz: number) => number
): number {
  for (const r of ramps) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      const t =
        r.axis === 'x'
          ? THREE.MathUtils.clamp((x - r.minX) / (r.maxX - r.minX), 0, 1)
          : THREE.MathUtils.clamp((z - r.minZ) / (r.maxZ - r.minZ), 0, 1);
      const ry = THREE.MathUtils.lerp(r.startY, r.endY, t);
      if (Math.abs(currentY - ry) < 3.4) return ry;
    }
  }
  let bestY = -2.2;
  let found = false;
  for (const f of floors) {
    if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
      if (f.y <= currentY + 2.4 && (!found || f.y > bestY)) {
        bestY = f.y;
        found = true;
      }
    }
  }
  if (found) return bestY;
  return Math.max(-2.2, Math.min(140, terrainHeightFn(x, z)));
}

test('WorldSpatialIndex matches reference linear hitsWall & getGroundHeight and supports live dynamic mutations', () => {
  const walls: WallBox[] = [
    { minX: -40, maxX: -20, minY: 0, maxY: 10, minZ: -12, maxZ: -6 },
    { minX: 15, maxX: 25, minY: 80, maxY: 104, minZ: -420, maxZ: -410 },
    { minX: -900, maxX: 900, minY: 0, maxY: 4, minZ: -60, maxZ: -20 }, // oversized wall spanning > 64 cells
  ];
  const dynamicDoorWall: WallBox = { minX: 4, maxX: 8, minY: 0, maxY: 4, minZ: 2, maxZ: 5 };
  walls.push(dynamicDoorWall);

  const floors: FloorZone[] = [
    { minX: -50, maxX: 50, minZ: 0, maxZ: 20, y: 12, name: 'Test Floor A' },
    { minX: -120, maxX: 120, minZ: -440, maxZ: -380, y: 92, name: 'Test Floor B' },
  ];
  const relocatableFloor: FloorZone = { minX: -80, maxX: -70, minZ: 0, maxZ: 60, y: 4.5, name: 'Relocatable Pad' };
  floors.push(relocatableFloor);

  const ramps: RampZone[] = [
    { minX: 10, maxX: 22, minZ: 10, maxZ: 16, startY: 0, endY: 8, axis: 'x', name: 'Test Ramp' },
  ];

  const terrainFn = (x: number, z: number) => Math.sin(x * 0.05) * 2 + Math.cos(z * 0.05) * 2;
  const spatial = new WorldSpatialIndex(walls, floors, ramps, {
    cellSize: 24,
    dynamicWalls: new Set([dynamicDoorWall]),
    dynamicFloors: new Set([relocatableFloor]),
  });

  const stats = spatial.getStats();
  assert.equal(stats.dynamicWallCount, 1);
  assert.equal(stats.dynamicFloorCount, 1);
  assert.ok(stats.oversizedWallCount >= 1);

  // Verify parity across 250 deterministic points spanning surface, ramps, multi-story floors, & boundary edges
  for (let i = 0; i < 250; i++) {
    const x = -140 + ((i * 37) % 280);
    const y = ((i * 19) % 110) - 5;
    const z = -430 + ((i * 53) % 520);
    assert.equal(
      spatial.hitsWall(x, y, z, 0.45),
      referenceHitsWall(walls, x, y, z, 0.45),
      `hitsWall mismatch at (${x}, ${y}, ${z})`
    );
    if (z > -340) {
      assert.equal(
        spatial.getGroundHeight(x, y, z, terrainFn),
        referenceGetGroundHeight(floors, ramps, x, y, z, terrainFn),
        `getGroundHeight mismatch at (${x}, ${y}, ${z})`
      );
    }
  }

  // Verify live mutation on dynamic door wall (simulating opening & closing a security door)
  assert.equal(spatial.hitsWall(6, 1, 3.5), true);
  Object.assign(dynamicDoorWall, { minX: 0, maxX: 0, minY: 999, maxY: 999, minZ: 0, maxZ: 0 });
  assert.equal(spatial.hitsWall(6, 1, 3.5), false);

  // Verify live mutation on relocatable floor (simulating relocating a modular building)
  assert.equal(spatial.getGroundHeight(-75, 5, 30, terrainFn), 4.5);
  relocatableFloor.minX = 70;
  relocatableFloor.maxX = 80;
  assert.equal(spatial.getGroundHeight(75, 5, 30, terrainFn), 4.5);
});

test('optimizeStaticWorldRendering batches static chunks, culls deep shadows, respects dynamicRoots & disposes safely', () => {
  const scene = new THREE.Scene();
  const sharedGeo = new THREE.BoxGeometry(2, 2, 2);
  const sharedMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
  const dynamicGroup = new THREE.Group();
  const hadalRoot = new THREE.Group();
  scene.add(dynamicGroup);
  scene.add(hadalRoot);

  // Add 6 static surface meshes in one spatial chunk -> should batch into 1 merged mesh
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(sharedGeo, sharedMat);
    m.position.set(i * 4, 4, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    scene.add(m);
  }

  // Add 3 deep subterranean static meshes below Y=-5.5 inside hadalRoot -> castShadow must become false, batched under hadalRoot
  const deepMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const dm = new THREE.Mesh(sharedGeo, sharedMat);
    dm.position.set(i * 4, -180, -450);
    dm.castShadow = true;
    dm.matrixAutoUpdate = false;
    dm.updateMatrix();
    hadalRoot.add(dm);
    deepMeshes.push(dm);
  }

  // Add 2 dynamic meshes inside dynamicGroup -> must NOT be removed or merged
  const dynMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const dyn = new THREE.Mesh(sharedGeo, sharedMat);
    dyn.position.set(i * 5, 5, 10);
    dyn.matrixAutoUpdate = false;
    dyn.updateMatrix();
    dynamicGroup.add(dyn);
    dynMeshes.push(dyn);
  }

  const report = optimizeStaticWorldRendering(scene, {
    dynamicRoots: new Set([dynamicGroup]),
    worldSpaceMaterials: new Set([sharedMat]),
    biomeRoots: [hadalRoot],
    chunkSize: 85,
  });

  assert.equal(report.meshesBatched, 9);
  assert.equal(report.batchesCreated, 2); // 1 surface batch + 1 hadalRoot batch
  assert.equal(report.drawCallsSaved, 7);
  assert.equal(report.culledShadowCasters, 3);
  assert.equal(dynamicGroup.children.length, 2);
  // Batched hadal mesh inherits castShadow=false
  const hadalBatchGrp = hadalRoot.children.find((c) => c.name === 'StaticBiomeBatches');
  assert.ok(hadalBatchGrp && hadalBatchGrp.children.length === 1);
  assert.equal((hadalBatchGrp.children[0] as THREE.Mesh).castShadow, false);

  report.dispose();
  assert.equal(report.mergedMeshes.length, 0);
  sharedMat.dispose();
  sharedGeo.dispose();
});

test('evaluateBiomeVisibility culls distant biomes accurately and honors active PiP observer', () => {
  // Surface observer on Secondary Dam: deep subterranean cavern, primordial expanse, and sleeping Voraxis/Chernobog culled
  const surfaceVis = evaluateBiomeVisibility({
    cameraPos: new THREE.Vector3(0, 18, 45),
    pipActive: false,
    pipCameraPos: null,
    chernobogPos: { x: 0, y: -380, z: -460 },
    chernobogAwakened: false,
    voraxisPos: { x: -12, y: -156, z: -2060 },
    voraxisAwakened: false,
    voraxisDuelPhase: 'idle',
  });
  assert.equal(surfaceVis.hadalCavernVisible, false);
  assert.equal(surfaceVis.primordialExpanseVisible, false);
  assert.equal(surfaceVis.chernobogRigVisible, false);
  assert.equal(surfaceVis.voraxisRigVisible, false);
  assert.equal(surfaceVis.secondaryFacilityLightsVisible, true);
  assert.equal(surfaceVis.vortarixIslandVisible, true);

  // Active PiP looking inside 150,000-ft Hadal Cavern forces Hadal + Chernobog visible even while player is on surface
  const pipHadalVis = evaluateBiomeVisibility({
    cameraPos: new THREE.Vector3(0, 18, 45),
    pipActive: true,
    pipCameraPos: new THREE.Vector3(10, -240, -450),
    chernobogPos: { x: 0, y: -380, z: -460 },
    chernobogAwakened: false,
    voraxisPos: { x: -12, y: -156, z: -2060 },
    voraxisAwakened: false,
    voraxisDuelPhase: 'idle',
  });
  assert.equal(pipHadalVis.hadalCavernVisible, true);
  assert.equal(pipHadalVis.chernobogRigVisible, true);

  // Deep underground in Primordial Expanse: Primordial & Voraxis active, Vortarix surface island & secondary lights culled
  const primVis = evaluateBiomeVisibility({
    cameraPos: new THREE.Vector3(-12, -150, -1980),
    pipActive: false,
    pipCameraPos: null,
    chernobogPos: { x: 0, y: -380, z: -460 },
    chernobogAwakened: false,
    voraxisPos: { x: -12, y: -156, z: -2060 },
    voraxisAwakened: true,
    voraxisDuelPhase: 'idle',
  });
  assert.equal(primVis.primordialExpanseVisible, true);
  assert.equal(primVis.voraxisRigVisible, true);
  assert.equal(primVis.vortarixIslandVisible, false);
  assert.equal(primVis.secondaryFacilityLightsVisible, false);
});

test('stepQualityTier & getQualityTierBudget enforce hysteresis and hardware caps', () => {
  // Stable 60 FPS (16.2ms) remains in 'high'
  assert.equal(
    stepQualityTier({
      currentTier: 'high',
      frameTimeMs: 16.2,
      preset: 'pc_ultra_rt',
      realisticMode: true,
      isMobileDevice: false,
    }),
    'high'
  );

  // Sustained slow frames (> 25ms) drop two tiers cleanly
  const dropped = stepQualityTier({
    currentTier: 'ultra',
    frameTimeMs: 28.0,
    preset: 'pc_ultra_rt',
    realisticMode: true,
    isMobileDevice: false,
  });
  assert.equal(dropped, 'balanced');

  // Strong headroom (< 13.8ms) upgrades one tier at a time
  const upgraded = stepQualityTier({
    currentTier: 'balanced',
    frameTimeMs: 11.2,
    preset: 'pc_ultra_rt',
    realisticMode: true,
    isMobileDevice: false,
  });
  assert.equal(upgraded, 'high');

  const mobileBudget = getQualityTierBudget('ultra', 'mobile_60fps', true);
  assert.equal(mobileBudget.tier, 'balanced');
  assert.ok(mobileBudget.planarReflectionIntervalFrames >= 4);
  assert.ok(mobileBudget.shadowUpdateIntervalFrames >= 2);
});

test('TextureLibrary & MonitorScreenRenderer enforce smooth trilinear filtering and POT zero-stutter dynamic monitors', () => {
  const prevDoc = (globalThis as { document?: unknown }).document;
  const noop = () => undefined;
  const grad = { addColorStop: noop };
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 512,
      height: 512,
      getContext: () => ({
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        lineCap: 'butt',
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        fillRect: noop,
        strokeRect: noop,
        clearRect: noop,
        save: noop,
        restore: noop,
        translate: noop,
        rotate: noop,
        scale: noop,
        beginPath: noop,
        closePath: noop,
        moveTo: noop,
        lineTo: noop,
        quadraticCurveTo: noop,
        bezierCurveTo: noop,
        arc: noop,
        arcTo: noop,
        ellipse: noop,
        rect: noop,
        roundRect: noop,
        fill: noop,
        stroke: noop,
        clip: noop,
        fillText: noop,
        strokeText: noop,
        measureText: (text: string) => ({ width: text.length * 7 }),
        setLineDash: noop,
        getLineDash: () => [],
        createLinearGradient: () => grad,
        createRadialGradient: () => grad,
        createPattern: () => ({}),
        drawImage: noop,
        createImageData: (w: number, h: number) => ({
          width: w,
          height: h,
          data: new Uint8ClampedArray(w * h * 4),
        }),
        getImageData: (_x: number, _y: number, w: number, h: number) => ({
          width: w,
          height: h,
          data: new Uint8ClampedArray(w * h * 4),
        }),
        putImageData: noop,
      }),
    }),
  };

  try {
    const tex = new TextureLibrary(8, true);
    try {
      assert.equal(tex.concreteDam.map.minFilter, THREE.LinearMipmapLinearFilter);
      assert.equal(tex.concreteDam.map.magFilter, THREE.LinearFilter);
      assert.equal(tex.concreteDam.normalMap.minFilter, THREE.LinearMipmapLinearFilter);
      assert.equal(tex.concreteDam.aoMap?.minFilter, THREE.LinearMipmapLinearFilter);
      assert.equal(tex.vaultDoorTex.minFilter, THREE.LinearMipmapLinearFilter);
      assert.equal(tex.vaultDoorTex.generateMipmaps, true);
      assert.equal(tex.pcScreenTex.minFilter, THREE.LinearMipmapLinearFilter);
    } finally {
      tex.dispose();
    }

    const monitors = new MonitorScreenRenderer(8);
    try {
      const monitorTexs = [
        monitors.waterScreenTex,
        monitors.statusScreenTex,
        monitors.turbineScreenTex,
        monitors.flowScreenTex,
        monitors.quotaScreenTex,
        monitors.primaryScreenTex,
      ];
      const isPowerOfTwo = (n: number) => n > 0 && (n & (n - 1)) === 0;
      for (const mTex of monitorTexs) {
        const img = mTex.image as { width: number; height: number };
        assert.ok(isPowerOfTwo(img.width) && isPowerOfTwo(img.height), `Expected POT monitor canvas, got ${img.width}x${img.height}`);
        assert.equal(mTex.generateMipmaps, false);
        assert.equal(mTex.minFilter, THREE.LinearFilter);
        assert.equal(mTex.magFilter, THREE.LinearFilter);
      }
    } finally {
      monitors.dispose();
    }
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  }
});

test('createReservoirWaterMaterial includes far-distance wave fast path to cut ocean/lake fragment ALU cost', () => {
  const water = createReservoirWaterMaterial();
  assert.ok(water.material.fragmentShader.includes('distFade <= 0.015'));
  water.material.dispose();
});

test('FPS target pacing, mobile DPR thermal cap, and high-FPS adaptive scaling behave safely', () => {
  assert.equal(getTargetFrameMs('unlimited'), 0);
  assert.equal(getTargetFrameMs(60), 1000 / 60);
  assert.equal(getTargetFrameMs(240), 1000 / 240);
  assert.equal(getTargetFrameMs(500), 2);

  assert.equal(resolveAdaptiveTargetMs('unlimited', false), 1000 / 240);
  assert.equal(resolveAdaptiveTargetMs(240, true), 1000 / 60);

  // Mobile DPR cap protects thermals & memory from 2.5x–3x over-rendering
  const mobileRes = computeAdaptive1080pPixelRatio({
    viewportWidth: 390,
    viewportHeight: 844,
    devicePixelRatio: 3,
    renderScale: 1.0,
    preset: 'mobile_60fps',
    realisticMode: false,
    isSoftwareGl: false,
    isMobileDevice: true,
  });
  assert.ok(mobileRes.dpr <= 1.5, `Expected mobile DPR <= 1.5, got ${mobileRes.dpr}`);

  // 2.0s default cooldown prevents rapid render-target oscillation
  assert.equal(
    shouldStepAdaptiveResolution({ elapsedSec: 3.5, lastStepElapsedSec: 2.0 }),
    false
  );
  assert.equal(
    shouldStepAdaptiveResolution({ elapsedSec: 4.1, lastStepElapsedSec: 2.0 }),
    true
  );

  // At 240 FPS target (4.17ms), a 6.5ms frame smoothly reduces render scale
  const downScale = stepAdaptiveScale({
    currentScale: 1.0,
    frameTimeMs: 6.5,
    preset: 'high_performance',
    realisticMode: false,
    isMobileDevice: false,
    targetFrameMs: resolveAdaptiveTargetMs(240, false),
  });
  assert.ok(downScale < 1.0);
});

test('PrimordialEcosystemSim caches unchanged snapshots and invalidates immediately on mutation', () => {
  const sim = new PrimordialEcosystemSim(false);
  const s1 = sim.getSnapshot();
  const s2 = sim.getSnapshot();
  assert.equal(s1, s2, 'Expected cached snapshot reference when simulation has not mutated');

  // Mutating via scanSpecies invalidates cache immediately
  const unDiscId = Object.keys(s1.speciesStates).find((id) => !s1.speciesStates[id].discovered);
  assert.ok(unDiscId);
  sim.scanSpecies(unDiscId);
  const s3 = sim.getSnapshot();
  assert.notEqual(s1, s3, 'Expected fresh snapshot after scanSpecies mutation');
  assert.equal(s3.discoveredSpecies, s1.discoveredSpecies + 1);
});
