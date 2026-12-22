import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_VEHICLE_IDS,
  VEHICLE_SPECS,
  applyAnalogDeadzone,
  applyMobileLayoutPreset,
  attemptCobraCreatureRecovery,
  resetVehicleInputSettings,
} from '../vehicleControllers';
import { VehicleSystemManager } from '../vehicleManager';
import type { CobraCreatureScanEntry, VehicleStepContext } from '../vehicleTypes';

function makeCtx(overrides: Partial<VehicleStepContext> = {}): VehicleStepContext {
  return {
    dt: 0.1,
    throttleInput: 0,
    steerInput: 0,
    verticalInput: 0,
    handbrake: false,
    turbo: false,
    slopeDeg: 0,
    terrain: 'concrete',
    waterDepthM: 12,
    altitudeM: 18,
    windSpeedMs: 4,
    waveHeightM: 0.4,
    roughWeather: false,
    operatingLevel: 'master',
    extraKeys: {
      r: false,
      f: false,
      t: false,
      g: false,
      y: false,
      h: false,
      q: false,
      e: false,
      z: false,
      x: false,
    },
    ...overrides,
  };
}

describe('Ultimate 13-Vehicle Control, Physics, Cockpit & Interaction System', () => {
  it('configures all 13 existing vehicles with unique specs, categories, and snapshots', () => {
    assert.equal(ALL_VEHICLE_IDS.length, 13);
    const mgr = new VehicleSystemManager();
    const categories = { ground: 0, aircraft: 0, submarine: 0, boat: 0 };

    for (const id of ALL_VEHICLE_IDS) {
      const spec = VEHICLE_SPECS[id];
      assert.ok(spec && spec.displayName.length > 0);
      assert.ok(spec.maxSpeedMs > spec.cruiseSpeedMs);
      assert.ok(spec.maxRpm > spec.idleRpm);
      categories[spec.category] += 1;

      mgr.onEnterVehicle(id);
      const snap = mgr.getSnapshot(id);
      assert.equal(snap.activeVehicleId, id);
      assert.equal(snap.universal.engineRunning, true);
      assert.ok(snap.universal.entryAnimTimer > 0);

      // Step cleanly with zero NaN
      mgr.stepVehicle(id, makeCtx({ throttleInput: 0.8, terrain: spec.category === 'aircraft' ? 'air' : spec.category === 'ground' ? 'concrete' : 'water' }));
      assert.ok(Number.isFinite(mgr.universal[id].rpm));
      assert.ok(Number.isFinite(mgr.universal[id].engineTempC));

      // Repair & recover
      mgr.universal[id].conditionPct = 40;
      const rep = mgr.triggerAction(id, 'repair');
      assert.equal(mgr.universal[id].conditionPct, 100);
      assert.equal(rep.sound, 'chime');

      const rec = mgr.triggerAction(id, 'recover');
      assert.equal(rec.triggerRecovery, true);
      mgr.onExitVehicle(id);
    }

    assert.deepEqual(categories, { ground: 4, aircraft: 2, submarine: 3, boat: 4 });
  });

  it('handles analog deadzone, remappable bindings, reset, operating levels, and mobile layout presets', () => {
    assert.equal(applyAnalogDeadzone(0.08, 0.14, 1.0), 0);
    assert.ok(applyAnalogDeadzone(0.8, 0.14, 1.2) > 0.7);
    assert.equal(resetVehicleInputSettings().deadzone, 0.14);

    const mgr = new VehicleSystemManager();
    mgr.setOperatingLevel('basic');
    assert.equal(mgr.operatingLevel, 'basic');
    mgr.setOperatingLevel('master');
    assert.equal(mgr.operatingLevel, 'master');

    mgr.updateBinding('turbo', 'KeyZ');
    assert.equal(mgr.inputSettings.bindings.turbo, 'KeyZ');
    mgr.resetControls();
    assert.equal(mgr.inputSettings.bindings.turbo, 'ShiftLeft');

    const leftPro = applyMobileLayoutPreset('pro', 'left');
    assert.equal(leftPro.handLayout, 'left');
    assert.equal(leftPro.buttonMode, 'toggle');
    assert.ok(leftPro.buttonScale > 1.0);
  });

  it('simulates ATV off-road modes, suspension, drift, wheelie, and jump landing', () => {
    const mgr = new VehicleSystemManager();
    mgr.triggerAction('atv', 'atv_cycle_terrain');
    assert.equal(mgr.atv.terrainMode, 'mud');
    mgr.triggerAction('atv', 'atv_toggle_wheelie');
    mgr.triggerAction('atv', 'atv_toggle_drift');
    mgr.syncKinematics('atv', 18);

    const res = mgr.stepVehicle('atv', makeCtx({ throttleInput: 1, steerInput: 0.7, terrain: 'mud' }));
    assert.ok(res.pitchRad < -0.05, 'Wheelie should pitch nose upward');
    assert.ok(mgr.atv.driftSlipAngle !== 0);

    mgr.triggerAction('atv', 'atv_jump');
    assert.equal(mgr.atv.airborne, true);
    for (let i = 0; i < 20; i++) {
      mgr.stepVehicle('atv', makeCtx({ dt: 0.1, terrain: 'rock' }));
    }
    assert.equal(mgr.atv.airborne, false);
  });

  it('simulates Truck gears, 4WD, diff-lock, parking brake, cargo weight suspension, and trailer', () => {
    const mgr = new VehicleSystemManager();
    const baseSag = mgr.truck.suspensionSagM;
    mgr.triggerAction('truck', 'truck_load_cargo');
    mgr.triggerAction('truck', 'truck_load_cargo');
    mgr.triggerAction('truck', 'truck_toggle_trailer');
    mgr.triggerAction('truck', 'truck_toggle_4wd');
    mgr.triggerAction('truck', 'truck_toggle_diff');
    mgr.triggerAction('truck', 'truck_gear_up');
    assert.equal(mgr.truck.transmission, 'manual');
    assert.equal(mgr.truck.driveMode, '4wd');
    assert.equal(mgr.truck.diffLock, true);

    for (let i = 0; i < 8; i++) {
      mgr.stepVehicle('truck', makeCtx({ throttleInput: 0.8 }));
    }
    assert.ok(mgr.truck.suspensionSagM > baseSag);

    mgr.triggerAction('truck', 'truck_toggle_parking_brake');
    const brk = mgr.stepVehicle('truck', makeCtx({ throttleInput: 1 }));
    assert.equal(brk.speedFactor, 0);
  });

  it('simulates Forklift hydraulics, tine spacing, cargo pickup, and stability tip-over warning', () => {
    const mgr = new VehicleSystemManager();
    mgr.triggerAction('forklift', 'forklift_toggle_cargo');
    assert.equal(mgr.forklift.carryingCargo, true);
    for (let i = 0; i < 25; i++) {
      mgr.stepVehicle('forklift', makeCtx({ extraKeys: { ...makeCtx().extraKeys, r: true, t: true, x: true } }));
    }
    assert.ok(mgr.forklift.forkHeightM > 3.0);
    assert.ok(mgr.forklift.tineSpacingM > 1.0);
    mgr.syncKinematics('forklift', 16);
    mgr.stepVehicle('forklift', makeCtx({ extraKeys: { ...makeCtx().extraKeys, r: true, t: true } }));
    assert.equal(mgr.forklift.tipWarning, true);
    assert.ok(mgr.universal.forklift.warnings.some((w) => w.includes('STABILITY')));
  });

  it('simulates Excavator independent boom, arm, bucket, cabin rotation, digging, and debris dumping', () => {
    const mgr = new VehicleSystemManager();
    const startBoom = mgr.excavator.boomAngleDeg;
    const startCab = mgr.excavator.cabinYawDeg;
    mgr.stepVehicle('excavator', makeCtx({ extraKeys: { ...makeCtx().extraKeys, f: true, t: true, e: true } }));
    assert.notEqual(mgr.excavator.boomAngleDeg, startBoom);
    assert.notEqual(mgr.excavator.cabinYawDeg, startCab);

    mgr.triggerAction('excavator', 'excavator_dig');
    assert.ok(mgr.excavator.bucketLoadPct > 0);
    mgr.triggerAction('excavator', 'excavator_dump');
    assert.equal(mgr.excavator.bucketLoadPct, 0);
    assert.ok(mgr.excavator.totalDebrisClearedM3 > 0);
  });

  it('simulates Helicopter flight controls, hover/alt-hold, landing gear, and winch', () => {
    const mgr = new VehicleSystemManager();
    mgr.triggerAction('helicopter', 'heli_toggle_alt_hold');
    mgr.triggerAction('helicopter', 'heli_toggle_landing_assist');
    mgr.triggerAction('helicopter', 'heli_toggle_winch');
    mgr.stepVehicle('helicopter', makeCtx({ verticalInput: 0, altitudeM: 6, terrain: 'air', windSpeedMs: 12 }));
    assert.equal(mgr.helicopter.altitudeHold, true);
    assert.equal(mgr.helicopter.landingGearDown, true);
    assert.ok(mgr.helicopter.winchLengthM > 0);
    assert.ok(mgr.helicopter.rotorRpmPct > 60);
  });

  it('simulates Cobra 7-panel presets, reload presentation, visual-only targeting, and non-harmful creature rescue (incl. Titan Prime)', () => {
    const mgr = new VehicleSystemManager();
    const small: CobraCreatureScanEntry = { id: 'c1', name: 'River Otter', ecosystem: 'Primary', recoveryClass: 'SMALL', estimatedMassKg: 26, distanceM: 42, position: { x: 0, y: 0, z: 0 }, status: 'NEARBY' };
    const large: CobraCreatureScanEntry = { id: 'c2', name: 'Bull Elk', ecosystem: 'Deep Lake', recoveryClass: 'LARGE', estimatedMassKg: 980, distanceM: 58, position: { x: 0, y: 0, z: 0 }, status: 'NEARBY' };
    const titan: CobraCreatureScanEntry = { id: 'titan_prime', name: 'Titan Prime (Tiamat)', ecosystem: 'Ocean', recoveryClass: 'SPECIAL', estimatedMassKg: 480000, distanceM: 90, position: { x: 0, y: 0, z: 0 }, status: 'PROTECTED_SPECIAL' };

    // Visual-only targeting tracks then loses target safely
    mgr.stepVehicle('cobra_primary', makeCtx({ terrain: 'air' }), [small]);
    assert.equal(mgr.cobra.targeting.visualOnlyNotice, 'VISUAL SIMULATION DISPLAY ONLY');
    assert.equal(mgr.cobra.targeting.targetId, 'c1');
    mgr.stepVehicle('cobra_primary', makeCtx({ terrain: 'air' }), []);
    assert.equal(mgr.cobra.targeting.lockStatus, 'LOCK_LOST');

    // Reload presentation animation
    mgr.triggerAction('cobra_primary', 'cobra_cycle_sim_seq', 'pod_sim_l');
    mgr.triggerAction('cobra_primary', 'cobra_reload_sim_pod', 'pod_sim_l');
    for (let i = 0; i < 20; i++) {
      mgr.stepVehicle('cobra_primary', makeCtx({ terrain: 'air' }), []);
    }
    const podL = mgr.cobra.ammoInventory.find((x) => x.id === 'pod_sim_l')!;
    assert.equal(podL.count, podL.maxCount);

    // LARGE requires rescue_heavy preset
    const blockedLarge = attemptCobraCreatureRecovery(mgr.cobra, large);
    assert.equal(blockedLarge.ok, false);
    mgr.triggerAction('cobra_primary', 'cobra_set_preset', 'rescue_heavy');
    const okLarge = attemptCobraCreatureRecovery(mgr.cobra, large);
    assert.equal(okLarge.ok, true);
    mgr.triggerAction('cobra_primary', 'cobra_release_creature');
    assert.equal(mgr.cobra.rescue.carriedCreature, null);

    // SPECIAL Titan Prime enforces non-harmful sanctuary protocol (never lifted!)
    const specialRes = attemptCobraCreatureRecovery(mgr.cobra, titan);
    assert.equal(specialRes.ok, false);
    assert.equal(specialRes.isTitanSpecial, true);
    assert.equal(mgr.cobra.rescue.titanPrimeProtocolActive, true);
    assert.equal(mgr.cobra.rescue.carriedCreature, null);
  });

  it('simulates all 3 Submarines: depth lock, sonar, pressure, bathyscaphe depth history, and micro-sub burst', () => {
    const mgr = new VehicleSystemManager();
    mgr.triggerAction('submarine', 'sub_toggle_depth_lock');
    mgr.triggerAction('submarine', 'sub_toggle_sonar');
    mgr.stepVehicle('submarine', makeCtx({ terrain: 'water', waterDepthM: 120 }));
    assert.ok(mgr.cyberSub.pressureAtm > 12);
    assert.equal(mgr.cyberSub.sonarActive, true);

    mgr.triggerAction('submarine_deep', 'bathy_scientific_scan');
    mgr.stepVehicle('submarine_deep', makeCtx({ terrain: 'water', waterDepthM: 320 }));
    assert.equal(mgr.bathyscaphe.scientificScanCount, 1);
    assert.ok(mgr.bathyscaphe.hullStressPct > 40);

    mgr.stepVehicle('submarine_secondary', makeCtx({ terrain: 'water', waterDepthM: 25, turbo: true }));
    assert.equal(mgr.microSub.burstBoostActive, true);
    assert.ok(mgr.microSub.burstChargePct < 100);
  });

  it('simulates all 4 Boats: anchor, Primary Boat working water sampling, Deep Lake rough waves, and Ocean Interceptor trim', () => {
    const mgr = new VehicleSystemManager();
    // Secondary Boat anchor halts throttle
    mgr.triggerAction('boat', 'boat_toggle_anchor');
    const anchored = mgr.stepVehicle('boat', makeCtx({ terrain: 'water', throttleInput: 1 }));
    assert.equal(anchored.speedFactor, 0);

    // Primary Boat completes water quality sample with recorded data
    mgr.triggerAction('boat_primary', 'pboat_start_sample');
    let completed = false;
    for (let i = 0; i < 30; i++) {
      const r = mgr.stepVehicle('boat_primary', makeCtx({ terrain: 'water', waterDepthM: 18 }));
      if (r.sampleCompleted) completed = true;
    }
    assert.equal(completed, true);
    assert.equal(mgr.primaryBoat.samples.length, 1);
    assert.ok(mgr.primaryBoat.samples[0].ph > 6 && mgr.primaryBoat.samples[0].ph < 8.5);

    // Deep Lake Boat differentiates calm vs rough water
    mgr.stepVehicle('boat_deep_lake', makeCtx({ terrain: 'water', waveHeightM: 0.35, roughWeather: false }));
    assert.equal(mgr.deepLakeBoat.waterState, 'CALM');
    mgr.stepVehicle('boat_deep_lake', makeCtx({ terrain: 'water', waveHeightM: 0.9, roughWeather: true }));
    assert.equal(mgr.deepLakeBoat.waterState, 'ROUGH');

    // Ocean Interceptor sport mode, trim pitch, and speed-sensitive steering
    mgr.triggerAction('boat_ocean', 'ocean_toggle_mode');
    mgr.triggerAction('boat_ocean', 'ocean_trim_up');
    mgr.syncKinematics('boat_ocean', 42);
    const oceanRes = mgr.stepVehicle('boat_ocean', makeCtx({ terrain: 'water', throttleInput: 1, turbo: true }));
    assert.equal(mgr.oceanInterceptor.handlingMode, 'sport');
    assert.ok(mgr.oceanInterceptor.speedSensitiveSteerFactor < 1.0);
    assert.ok(oceanRes.pitchRad < 0);
  });
});
