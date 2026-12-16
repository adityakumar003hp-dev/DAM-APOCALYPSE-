import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ABYSSAL_SHAFT_CENTER,
  PRIMORDIAL_EXPANSE_BOUNDS,
  VORAXIS_NEST_POS,
} from '../deepLakeExpansion';
import {
  CHERNOBOG_CAVERN_SLEEP_POS,
  CHERNOBOG_PRIMARY_DAM_DUEL_POS,
  createInitialChernobogState,
  stepChernobogSimulation,
  triggerChernobogEnergyDrainAndRetreat,
} from '../aetherChernobog';
import {
  AerialTitanDuelVfx,
  VORAXIS_CHERNOBOG_INTERCEPT_DELAY_SEC,
  VORAXIS_PRIMARY_DAM_DUEL_POS,
  createInitialVoraxisState,
  stepVoraxisSimulation,
} from '../voraxisTitan';
import { FortyCreatureEcosystemCoordinator } from '../aquaticCreatureManagers';
import { TiamatPrimeManager } from '../tiamatPrime';
import { PrimaryReservoirEcosystem } from '../primaryReservoirHazards';
import { OceanEcosystem } from '../oceanEcosystem';
import { stepFishSchoolingBoids, type FishBoid } from '../UnderwaterEcosystem';

describe('Aether-Chernobog Awakening Fear & 5-Minute Voraxis Mid-Air Primary Dam Duel', () => {
  it('forces every aquatic creature across all zones, Tiamat-Prime, giants, boids, and ocean fauna to panic and flee when Chernobog awakens', () => {
    const scene = new THREE.Scene();
    const flatBed = (_x: number, _z: number) => 10;

    const forty = new FortyCreatureEcosystemCoordinator(scene, flatBed);
    const tiamat = new TiamatPrimeManager(scene, flatBed);
    const primaryEco = new PrimaryReservoirEcosystem(scene, flatBed);
    const oceanEco = new OceanEcosystem(scene, null);

    // Chernobog awakened far away in deep_lake
    const chPos = { x: -12, y: 120, z: -530 };
    forty.update({
      dt: 0.05,
      elapsed: 10,
      cameraPos: new THREE.Vector3(0, 60, 0),
      activeProbePos: new THREE.Vector3(0, 50, -100),
      playerPos: new THREE.Vector3(0, 50, -100),
      playerMovingSpeed: 0,
      boatActive: false,
      boatSpeedKmh: 0,
      deepLakeWaterY: 98,
      primaryWaterY: 59,
      secondaryWaterY: 0,
      primaryTurbineActivity: 0.4,
      primarySpillwayFlowM3s: 10,
      secondarySpillwayFlowM3s: 10,
      waterTemperatureC: 14,
      turbidityNorm: 0.2,
      isStorm: false,
      adaptiveScale: 1,
      mobileMode: false,
      chernobog: {
        awakened: true,
        zone: 'deep_lake',
        pos: chPos,
      },
    });

    const deepCreatures = forty.deepLakeManager.creatures;
    const primaryCreatures = forty.primaryReservoirManager.creatures;
    const secondaryCreatures = forty.secondaryReservoirManager.creatures;
    assert.ok(deepCreatures.length > 0 && primaryCreatures.length > 0 && secondaryCreatures.length > 0);
    assert.equal(
      deepCreatures.every((c) => c.behaviorState === 'TITAN_TERROR_FLEE'),
      true,
      'Every Deep Lake creature must flee when Chernobog awakens'
    );
    assert.equal(
      primaryCreatures.every((c) => c.behaviorState === 'TITAN_TERROR_FLEE'),
      true,
      'Every Primary Reservoir creature must flee even while Chernobog is in another zone'
    );
    assert.equal(
      secondaryCreatures.every((c) => c.behaviorState === 'TITAN_TERROR_FLEE'),
      true,
      'Every Secondary Reservoir creature must flee when Chernobog awakens'
    );

    const tiamatRes = tiamat.update(
      {
        dt: 0.05,
        elapsed: 10,
        deepLakeWaterY: 98,
        primaryWaterY: 59,
        secondaryWaterY: 0,
        primaryTurbinesActive: [true, true, true, true, true],
        primaryTurbineTotalFlowM3s: 40,
        probePos: new THREE.Vector3(0, 40, -500),
        probeInDeepLake: false,
        visionModeActive: false,
        chernobog: { awakened: true, zone: 'primary_reservoir', pos: chPos },
      },
      deepCreatures
    );
    assert.equal(tiamatRes.behaviorState, 'TITAN_FEAR_RETREAT');

    primaryEco.update({
      dt: 0.05,
      elapsed: 10,
      waterSurfaceY: 59,
      playerPos: new THREE.Vector3(-12, 48, -110),
      activePos: new THREE.Vector3(-12, 48, -110),
      inPrimaryReservoir: true,
      inSubmarine: false,
      inRov: false,
      hasScuba: true,
      hasShield: false,
      morningGloryFlowM3s: 10,
      flashlightOn: false,
      chernobogAwakened: true,
      chernobogPos: chPos,
    });
    const priTelemetry = primaryEco.getTelemetry();
    assert.equal(
      priTelemetry.every((g) => g.behaviorState === 'FLEE'),
      true,
      'All Primary Reservoir giants must flee when Chernobog is awake'
    );

    // Ocean creatures abort combat and move south away from Chernobog
    oceanEco.update(0.1, 10, new THREE.Vector3(0, -10, 620), false, true, chPos);
    assert.equal(oceanEco.lastStrikeEvents.length, 0);

    // Freshwater boids enter full suction/panic stress
    const sampleBoid: FishBoid = {
      id: 1,
      species: 'rohu',
      zone: 'primary',
      x: -10,
      y: 45,
      z: -100,
      vx: 1,
      vy: 0,
      vz: 1,
      baseSpeed: 3.6,
      scale: 1,
      phase: 0,
      suctionStress: 0,
      nearestIntakeIdx: -1,
    };
    stepFishSchoolingBoids([sampleBoid], {
      dt: 0.05,
      upperWaterY: 0,
      primaryWaterY: 59,
      downstreamWaterY: -1,
      turbines: [],
      turbidityNormalized: 0.1,
      oxygenNormalized: 0.9,
      threats: [],
      elapsed: 10,
      chernobogAwakened: true,
      chernobogPos: chPos,
    });
    assert.equal(sampleBoid.suctionStress, 1);

    forty.dispose();
    tiamat.dispose();
    primaryEco.dispose();
    oceanEco.dispose();
  });

  it('waits 5 minutes (300s), intercepts Chernobog mid-air above Primary Dam with lightning/explosions/energy waves, drops Chernobog energy to null underground, then Voraxis retreats home', () => {
    assert.equal(VORAXIS_CHERNOBOG_INTERCEPT_DELAY_SEC, 300);

    const chern = createInitialChernobogState();
    const voraxis = createInitialVoraxisState();
    const scene = new THREE.Scene();
    const duelVfx = new AerialTitanDuelVfx(scene);

    // 1. Awaken Chernobog
    stepChernobogSimulation(chern, {
      dt: 0.1,
      elapsed: 1,
      probePos: { ...CHERNOBOG_CAVERN_SLEEP_POS },
      deepLakeWaterY: 98,
      primaryWaterY: 59,
      secondaryWaterY: 0,
      visionModeActive: true,
    });
    assert.equal(chern.awakened, true);

    // 2. At 120s and 299s (< 5 minutes), Voraxis must NOT intercept or drain yet
    for (const dur of [120, 299.0]) {
      const waitRes = stepVoraxisSimulation(voraxis, {
        dt: 0.1,
        elapsed: dur,
        probePos: { x: 0, y: 80, z: 0 },
        visionModeActive: false,
        chernobogAwakened: true,
        chernobogInRetreat: false,
        chernobogAwakenedDurationSec: dur,
        chernobogPos: { x: chern.x, y: chern.y, z: chern.z },
      });
      assert.equal(waitRes.duelPhase, 'countdown');
      assert.equal(waitRes.drainChernobogNow, false);
      assert.equal(voraxis.awakened, false);
    }

    // 3. At 300s (5 minutes), Voraxis emerges and intercepts Chernobog in mid-air above Primary Dam!
    chern.awakenedElapsedSec = 300.1;
    let sawInbound = false;
    let sawClashAbovePrimaryDam = false;
    let sawLightningBurst = false;
    let sawExplosionBurst = false;
    let sawOverpowerDrain = false;
    let sawRetreatingToEcosystem = false;

    for (let stepIdx = 0; stepIdx < 700; stepIdx++) {
      const dt = 0.1;
      const elapsed = 300.1 + stepIdx * dt;
      const duelEngaged =
        voraxis.duelPhase === 'inbound' ||
        voraxis.duelPhase === 'clashing' ||
        voraxis.duelPhase === 'finisher';

      const cRes = stepChernobogSimulation(chern, {
        dt,
        elapsed,
        probePos: { x: 0, y: 120, z: -380 },
        deepLakeWaterY: 98,
        primaryWaterY: 59,
        secondaryWaterY: 0,
        visionModeActive: false,
        primaryDamDuelTarget: duelEngaged ? CHERNOBOG_PRIMARY_DAM_DUEL_POS : null,
        voraxisPos: { x: voraxis.x, y: voraxis.y, z: voraxis.z },
      });

      const vRes = stepVoraxisSimulation(voraxis, {
        dt,
        elapsed,
        probePos: { x: 0, y: 120, z: -380 },
        visionModeActive: false,
        chernobogAwakened: chern.awakened,
        chernobogInRetreat: Boolean(chern.voraxisSuppressedRetreat),
        chernobogAwakenedDurationSec: cRes.awakenedElapsedSec,
        chernobogPos: { x: chern.x, y: chern.y, z: chern.z },
      });

      if (vRes.duelPhase === 'inbound') sawInbound = true;
      if (vRes.duelPhase === 'clashing') {
        assert.ok(
          voraxis.z > -520 && voraxis.z < -260 && voraxis.y >= 120,
          `Expected Voraxis fighting mid-air above Primary Dam, got y=${voraxis.y}, z=${voraxis.z}`
        );
        assert.ok(
          Math.abs(voraxis.z - VORAXIS_PRIMARY_DAM_DUEL_POS.z) < 85,
          `Expected clash over Primary Dam Z, got z=${voraxis.z}`
        );
        sawClashAbovePrimaryDam = true;
      }

      if (vRes.duelBurstEvent) {
        duelVfx.triggerBurst(vRes.duelBurstEvent, voraxis, chern);
        if (vRes.duelBurstEvent.kind === 'clash_lightning') sawLightningBurst = true;
        if (vRes.duelBurstEvent.kind === 'explosion') sawExplosionBurst = true;
        if (vRes.duelBurstEvent.kind === 'cataclysm_overpower') {
          assert.equal(vRes.drainChernobogNow, true);
          assert.ok(vRes.activeAbilityIds.includes('CATACLYSM_PULSE'));
          assert.ok(vRes.activeAbilityIds.includes('NULL_CORE_SHIELD'));
        }
      }
      duelVfx.update(dt);

      if (vRes.drainChernobogNow) {
        sawOverpowerDrain = true;
        triggerChernobogEnergyDrainAndRetreat(chern);
        assert.equal(chern.cherenkovOutputPct, 0);
        assert.equal(chern.barrierActive, false);
        assert.equal(chern.beamFiring, false);
      }

      if (vRes.duelPhase === 'retreating') {
        sawRetreatingToEcosystem = true;
      }

      // Break once Chernobog settled underground AND Voraxis returned to Primordial Expanse
      if (
        sawOverpowerDrain &&
        !chern.awakened &&
        voraxis.duelPhase === 'idle' &&
        voraxis.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ
      ) {
        break;
      }
    }

    assert.equal(sawInbound, true, 'Voraxis should fly inbound from Primordial Expanse');
    assert.equal(sawClashAbovePrimaryDam, true, 'Titans must clash mid-air above Primary Dam');
    assert.equal(sawLightningBurst, true, 'Mid-air clash should trigger lightning flashes & bolts');
    assert.equal(sawExplosionBurst, true, 'Mid-air clash should trigger explosions');
    assert.equal(sawOverpowerDrain, true, 'Voraxis must overpower and drain Chernobog to 0%');
    assert.equal(sawRetreatingToEcosystem, true, 'Voraxis must retreat back to its ecosystem after defeating Chernobog');

    // Final resting states verified
    assert.equal(chern.awakened, false);
    assert.equal(chern.cherenkovOutputPct, 0);
    assert.equal(chern.behaviorState, 'HADAL_DORMANCY');
    assert.equal(chern.x, CHERNOBOG_CAVERN_SLEEP_POS.x);
    assert.ok(
      Math.abs(chern.y - CHERNOBOG_CAVERN_SLEEP_POS.y) <= 0.5,
      `Expected Chernobog resting at sleep depth, got y=${chern.y}`
    );
    assert.equal(chern.z, CHERNOBOG_CAVERN_SLEEP_POS.z);

    assert.ok(voraxis.z <= PRIMORDIAL_EXPANSE_BOUNDS.maxZ);
    assert.ok(
      Math.hypot(voraxis.x - VORAXIS_NEST_POS.x, voraxis.z - VORAXIS_NEST_POS.z) < 5,
      `Voraxis should return home to nest, got (${voraxis.x}, ${voraxis.z})`
    );
    assert.ok(ABYSSAL_SHAFT_CENTER.z === CHERNOBOG_CAVERN_SLEEP_POS.z);

    duelVfx.dispose();
  });
});
