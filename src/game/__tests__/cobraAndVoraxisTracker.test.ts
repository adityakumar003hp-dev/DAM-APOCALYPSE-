import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCobraHelicopter } from '../entities';
import { buildDamWorld, DamWorld } from '../worldBuilder';
import { MonitorScreenRenderer, TextureLibrary } from '../textures';
import { createRealisticPuddleMaterial, createReservoirWaterMaterial } from '../materials';
import { runStructuralAudit } from '../structuralAudit';
import { getModFractionSpawn, MOD_FRACTION_CATEGORIES } from '../types';
import { VoraxisManager } from '../voraxisTitan';
import { PRIMORDIAL_EXPANSE_BOUNDS, VORAXIS_NEST_POS } from '../deepLakeExpansion';

function createMockCanvas2dContext() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    font: '12px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    imageSmoothingEnabled: true,
    save: noop,
    restore: noop,
    scale: noop,
    rotate: noop,
    translate: noop,
    transform: noop,
    setTransform: noop,
    resetTransform: noop,
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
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
  };
}

describe('Dual Dam Armed Cobra Helicopters, Helipads & Voraxis Live Tracker', () => {
  const prevDocument = (globalThis as { document?: unknown }).document;
  let scene: THREE.Scene;
  let world: DamWorld;

  before(() => {
    (globalThis as { document?: unknown }).document = {
      createElement: () => ({
        width: 512,
        height: 512,
        style: {},
        getContext: () => createMockCanvas2dContext(),
      }),
    };
    scene = new THREE.Scene();
    const water = createReservoirWaterMaterial();
    const puddle = createRealisticPuddleMaterial();
    world = buildDamWorld(
      scene,
      new TextureLibrary(1, false),
      new MonitorScreenRenderer(1),
      water.material,
      puddle.material
    );
  });

  after(() => {
    (globalThis as { document?: unknown }).document = prevDocument;
  });

  it('builds detailed AH-1Z Cobra rigs for both primary and secondary variants with tandem cockpit, canopy, 20mm Gatling, and dual 7-tube RPG pods', () => {
    for (const variant of ['primary', 'secondary'] as const) {
      const rig = createCobraHelicopter(variant);
      assert.ok(rig.group.children.length >= 12, `${variant} Cobra must have full fuselage, skids, rotors, wings, pods & turret`);
      assert.ok(rig.canopyGroup && rig.canopyGroup.children[0] && rig.canopyGroup.children[0].children.length >= 6, `${variant} must include hinged canopyGroup with glazing & frames`);
      assert.ok(rig.chinTurret, `${variant} must include chin turret`);
      assert.ok(rig.gunBarrels, `${variant} must include 3-barrel Gatling gunBarrels`);
      assert.equal(rig.gunBarrels.children.length, 4, `${variant} gun must have 3 rotating barrels + barrel clamp collar`);
      assert.ok(rig.muzzleFlash, `${variant} must include muzzleFlash mesh`);
      assert.ok(rig.leftRocketPod && rig.rightRocketPod, `${variant} must include dual 7-tube RPG pods`);
      assert.equal(rig.leftRocketPod.children.length, 17, `${variant} left pod must include canister, pylon, nose ring, 7 tubes & 7 warheads`);
      assert.equal(rig.rightRocketPod.children.length, 17, `${variant} right pod must include canister, pylon, nose ring, 7 tubes & 7 warheads`);
      assert.ok(rig.mainRotor.children.length >= 6, `${variant} must include 4-blade main rotor + mast + hub`);
      assert.ok(rig.tailRotor.children.length >= 5, `${variant} must include 4-blade tail rotor + hub`);
      assert.ok(rig.mfdScreens.length >= 4, `${variant} must include front & rear cockpit illuminated MFD screens`);
      assert.equal(rig.rotorNavLights.length, 3, `${variant} must include port, starboard, and tail navigation beacons`);
    }
  });

  it('places dedicated helipads, interactives, and armed Cobra helicopters on BOTH Primary Dam and Secondary Dam cleanly', () => {
    const primGroup = world.facilities.fleetGroups.cobra_primary;
    const secGroup = world.facilities.fleetGroups.helicopter;
    assert.ok(primGroup, 'Primary Dam Cobra must be mounted in world.facilities.fleetGroups');
    assert.ok(secGroup, 'Secondary Dam Cobra must be mounted in world.facilities.fleetGroups');

    assert.ok(primGroup.position.z < -350, `Primary Cobra should be at Primary Dam (z < -350), got z=${primGroup.position.z}`);
    assert.ok(secGroup.position.z > -45 && secGroup.position.z < 10, `Secondary Cobra should be at Secondary Dam, got z=${secGroup.position.z}`);

    assert.ok(Math.abs(world.getGroundHeight(38.0, 95.0, -384.25) - 94.4) < 0.25, 'Primary Dam Helipad floor must support player/Cobra at Y=94.4');
    assert.ok(Math.abs(world.getGroundHeight(104.0, 9.0, -18.0) - 8.0) < 0.25, 'Secondary Dam Helipad floor must support player/Cobra at Y=8.0');

    const primStairDeck = world.floors.find((f) => f.name === 'Primary Helipad Stairway Deck');
    const primStairLanding = world.floors.find((f) => f.name === 'Primary Helipad Stair Landing');
    const primStair = world.ramps.find((s) => s.name === 'Primary Helipad Access Stairs');
    assert.ok(primStairDeck && primStairLanding, 'Primary Helipad Stairway Deck & Landing must exist');
    assert.ok(primStair, 'Primary Helipad Access Stairs must exist for on-foot access');

    const primBoard = world.interactives.find((i) => i.id === 'board_cobra_primary');
    const secBoard = world.interactives.find((i) => i.id === 'board_helicopter');
    const primCanopy = world.interactives.find((i) => i.id === 'inspect_cobra_primary');
    const secCanopy = world.interactives.find((i) => i.id === 'inspect_cobra_secondary');
    assert.ok(primBoard && primBoard.type === 'vehicle' && primBoard.extraId === 'cobra_primary');
    assert.ok(secBoard && secBoard.type === 'vehicle' && secBoard.extraId === 'helicopter');
    assert.ok(primCanopy && primCanopy.type === 'cobra_canopy' && primCanopy.extraId === 'cobra_primary');
    assert.ok(secCanopy && secCanopy.type === 'cobra_canopy' && secCanopy.extraId === 'helicopter');

    // Structural audit passes cleanly with new Primary Dam Helipad, stairway, and Cobra fleet
    const spawns = MOD_FRACTION_CATEGORIES.flatMap((cat) =>
      cat.entries.map((entry) => {
        const sp = getModFractionSpawn(entry.role, entry.spawnDam);
        return { label: entry.label, x: sp.x, y: sp.y, z: sp.z };
      })
    );
    const report = runStructuralAudit(world, scene, spawns);
    assert.equal(report.wallOverlaps.length, 0);
    assert.equal(report.teleportIssues.length, 0);
    assert.equal(report.waterOverlaps.length, 0);
    assert.equal(report.fakeWaterMeshes.length, 0);
    assert.equal(report.spawnClearanceIssues.length, 0);
  });

  it('tracks Voraxis nest coordinates inside The Primordial Expanse and accepts incoming Cobra cannon/RPG damage', () => {
    assert.ok(VORAXIS_NEST_POS.x >= PRIMORDIAL_EXPANSE_BOUNDS.minX && VORAXIS_NEST_POS.x <= PRIMORDIAL_EXPANSE_BOUNDS.maxX);
    assert.ok(VORAXIS_NEST_POS.z >= PRIMORDIAL_EXPANSE_BOUNDS.minZ && VORAXIS_NEST_POS.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ);

    const mgr = new VoraxisManager(scene);
    const beforeHp = mgr.state.health;
    mgr.registerIncomingDamage(240);
    const res = mgr.update(
      {
        dt: 0.05,
        elapsed: 1.0,
        probePos: { x: VORAXIS_NEST_POS.x, y: VORAXIS_NEST_POS.y, z: VORAXIS_NEST_POS.z },
        visionModeActive: true,
        chernobogAwakened: false,
      },
      new THREE.Vector3(VORAXIS_NEST_POS.x, VORAXIS_NEST_POS.y + 20, VORAXIS_NEST_POS.z + 120)
    );
    assert.equal(res.discovered, true);
    assert.ok(res.awakened, 'Direct Cobra gunfire/RPG impact must awaken Voraxis');
    assert.ok(mgr.state.health < beforeHp, 'Incoming Cobra damage must reduce Voraxis health');
    mgr.dispose();
  });
});
