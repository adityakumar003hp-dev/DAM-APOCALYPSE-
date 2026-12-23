import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOOD_MOON_DURATION_MIN,
  BLOOD_MOON_START_MINUTES_OF_DAY,
  CYCLE_TOTAL_MINUTES,
  MORNING_DURATION_MIN,
  SUNSET_DURATION_MIN,
  BloodMoonWorldDirector,
  computeCelestialLighting,
  evaluateDynamicWeather,
  formatInGameClock,
  getCycleScheduleSnapshot,
  resolvePhaseFromCycleMinute,
  type BloodMoonSubPhase,
  type ExtendedWeatherKind,
  type MorningSubPhase,
  type SunsetSubPhase,
} from '../bloodMoonDirector';
import { createReservoirWaterMaterial, createSkyDomeMaterial } from '../materials';

test('Exact 330-minute Blood Moon cycle durations and 5:00 PM start', () => {
  assert.equal(BLOOD_MOON_START_MINUTES_OF_DAY, 1020);
  assert.equal(SUNSET_DURATION_MIN, 30);
  assert.equal(BLOOD_MOON_DURATION_MIN, 120);
  assert.equal(MORNING_DURATION_MIN, 180);
  assert.equal(CYCLE_TOTAL_MINUTES, 330);
  assert.equal(formatInGameClock(BLOOD_MOON_START_MINUTES_OF_DAY), '5:00 PM');
});

test('24-hour milestone never resets cycle, phase, or encounter history', () => {
  const director = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 0 });
  // Trigger moonset on Cycle 01..04 to accumulate encounter history
  for (let c = 0; c < 4; c++) {
    director.totalElapsedMinutes = c * CYCLE_TOTAL_MINUTES + SUNSET_DURATION_MIN + 116;
    director.step(0);
  }
  assert.equal(director.encounterHistoryCount, 4);

  // Advance across the exact 24-hour milestone (1440 in-game minutes -> 5:00 PM Day 2)
  // Cycle 05 starts at 4 * 330 = 1320 (3:00 PM Day 2); Blood Moon starts at 1350 (3:30 PM Day 2).
  // At 1440 min elapsed, we are at Cycle 05, cycleMinute = 120, phaseMinute = 90 (opening_fight / Blood Moon!).
  director.totalElapsedMinutes = 1439;
  const before = director.step(0);
  assert.equal(before.telemetry.cycleNumber, 5);
  assert.equal(before.telemetry.phase, 'BLOOD_MOON');
  assert.equal(before.telemetry.dayNumber, 2);
  assert.equal(before.telemetry.formattedClock, '4:59 PM');

  director.totalElapsedMinutes = 1440;
  const atMilestone = director.step(0);
  assert.equal(atMilestone.telemetry.cycleNumber, 5);
  assert.equal(atMilestone.telemetry.phase, 'BLOOD_MOON');
  assert.equal(atMilestone.telemetry.dayNumber, 2);
  assert.equal(atMilestone.telemetry.formattedClock, '5:00 PM');
  assert.equal(atMilestone.telemetry.encounterHistoryCount, 4);
  assert.equal(atMilestone.lighting.sunIntensity, 0);

  // Verify schedule continuity for Cycles 01..05
  const c1 = getCycleScheduleSnapshot(0);
  assert.equal(c1.cycleNumber, 1);
  assert.equal(c1.formattedClock, '5:00 PM');
  const c2 = getCycleScheduleSnapshot(CYCLE_TOTAL_MINUTES);
  assert.equal(c2.cycleNumber, 2);
  assert.equal(c2.formattedClock, '10:30 PM');
  const c3 = getCycleScheduleSnapshot(CYCLE_TOTAL_MINUTES * 2);
  assert.equal(c3.cycleNumber, 3);
  assert.equal(c3.formattedClock, '4:00 AM');
  const c4 = getCycleScheduleSnapshot(CYCLE_TOTAL_MINUTES * 3);
  assert.equal(c4.cycleNumber, 4);
  assert.equal(c4.formattedClock, '9:30 AM');
  const c5 = getCycleScheduleSnapshot(CYCLE_TOTAL_MINUTES * 4);
  assert.equal(c5.cycleNumber, 5);
  assert.equal(c5.formattedClock, '3:00 PM');
});

test('Strict nighttime invariant: sunIntensity is 0 for all 120 minutes of Blood Moon', () => {
  for (let m = 0; m < BLOOD_MOON_DURATION_MIN; m += 0.5) {
    const info = resolvePhaseFromCycleMinute(SUNSET_DURATION_MIN + m);
    assert.equal(info.phase, 'BLOOD_MOON');
    const light = computeCelestialLighting('BLOOD_MOON', m, 'clear');
    assert.equal(light.sunIntensity, 0, `Expected sunIntensity === 0 at Blood Moon minute ${m}`);
    if (m < 118) {
      assert.equal(light.falseDawnGlow, 0, `False dawn appeared too early at minute ${m}`);
    }
  }

  // Subtle false dawn only at 118..120m
  const lateMoonset = computeCelestialLighting('BLOOD_MOON', 119.5, 'clear');
  assert.ok(lateMoonset.falseDawnGlow > 0.5);

  // Sunrise starts in Morning dawn (0..15m)
  const dawnMid = computeCelestialLighting('MORNING', 10, 'morning_mist');
  assert.ok(dawnMid.sunIntensity > 0.5);

  // Climax intensity peaks above moon rise start
  const riseStart = computeCelestialLighting('BLOOD_MOON', 5, 'regional_fog');
  const climax = computeCelestialLighting('BLOOD_MOON', 112, 'crimson_storm');
  const moonsetEnd = computeCelestialLighting('BLOOD_MOON', 119.9, 'regional_fog');
  assert.ok(climax.crimsonFactor > riseStart.crimsonFactor);
  assert.ok(climax.moonIntensity > riseStart.moonIntensity);
  assert.ok(moonsetEnd.moonIntensity < climax.moonIntensity);
});

test('All 6 sunset, 11 Blood Moon, and 8 morning sub-phases resolve cleanly', () => {
  const expectedSunset: SunsetSubPhase[] = [
    'early_sunset',
    'golden_horizon',
    'crimson_horizon',
    'environmental_transition',
    'final_sunset',
    'night_transition',
  ];
  const expectedBloodMoon: BloodMoonSubPhase[] = [
    'first_warning',
    'blood_moon_rise',
    'ecosystem_transformation',
    'environmental_disturbance',
    'chernobog_awakening',
    'voraxis_detection',
    'first_confrontation',
    'opening_fight',
    'fight_escalation',
    'blood_moon_climax',
    'moonset',
  ];
  const expectedMorning: MorningSubPhase[] = [
    'dawn',
    'daylight_establishment',
    'ecosystem_recovery',
    'titan_aftermath',
    'normal_exploration',
    'environmental_stabilization',
    'next_cycle_preparation',
    'final_transition',
  ];

  const seenSunset = new Set<string>();
  const seenBM = new Set<string>();
  const seenMorning = new Set<string>();

  for (let cm = 0; cm < CYCLE_TOTAL_MINUTES; cm += 1) {
    const res = resolvePhaseFromCycleMinute(cm);
    if (res.phase === 'SUNSET') seenSunset.add(res.subPhase);
    else if (res.phase === 'BLOOD_MOON') seenBM.add(res.subPhase);
    else seenMorning.add(res.subPhase);
  }

  for (const s of expectedSunset) assert.ok(seenSunset.has(s), `Missing sunset sub-phase: ${s}`);
  for (const s of expectedBloodMoon) assert.ok(seenBM.has(s), `Missing Blood Moon sub-phase: ${s}`);
  for (const s of expectedMorning) assert.ok(seenMorning.has(s), `Missing morning sub-phase: ${s}`);
});

test('All 11 weather kinds are reachable and modulate lighting/fog/lightning', () => {
  const allKinds: ExtendedWeatherKind[] = [
    'clear',
    'light_rain',
    'heavy_rain',
    'thunderstorm',
    'crimson_storm',
    'regional_fog',
    'ground_mist',
    'strong_wind',
    'dust_storm',
    'atmospheric_haze',
    'morning_mist',
  ];
  const seen = new Set<ExtendedWeatherKind>();

  for (let cycle = 1; cycle <= 16; cycle++) {
    for (let seed = 1; seed <= 12; seed++) {
      for (let m = 0; m < SUNSET_DURATION_MIN; m += 5) {
        seen.add(evaluateDynamicWeather('SUNSET', m, cycle, seed).kind);
      }
      for (let m = 0; m < BLOOD_MOON_DURATION_MIN; m += 5) {
        seen.add(evaluateDynamicWeather('BLOOD_MOON', m, cycle, seed).kind);
      }
      for (let m = 0; m < MORNING_DURATION_MIN; m += 10) {
        seen.add(evaluateDynamicWeather('MORNING', m, cycle, seed).kind);
      }
    }
  }

  for (const kind of allKinds) {
    assert.ok(seen.has(kind), `Weather kind never reached: ${kind}`);
  }

  const clearBM = computeCelestialLighting('BLOOD_MOON', 50, 'clear');
  const fogBM = computeCelestialLighting('BLOOD_MOON', 50, 'regional_fog');
  const stormBM = computeCelestialLighting('BLOOD_MOON', 50, 'crimson_storm');
  assert.ok(fogBM.fogDensity > clearBM.fogDensity);
  assert.ok(stormBM.cloudCover > clearBM.cloudCover);
  assert.ok(stormBM.lightningFrequencyBoost > clearBM.lightningFrequencyBoost);
});

test('Director serialize/deserialize, idempotent server sync, and single-fire moonset save', () => {
  const dir = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 0, timeScale: 0.75 });
  dir.totalElapsedMinutes = SUNSET_DURATION_MIN + 115.2;
  const firstMoonset = dir.step(0);
  assert.equal(firstMoonset.ecosystem.shouldSaveTitanSnapshot, true);
  assert.equal(dir.encounterHistoryCount, 1);

  const secondMoonset = dir.step(0.1);
  assert.equal(secondMoonset.ecosystem.shouldSaveTitanSnapshot, false);
  assert.equal(dir.encounterHistoryCount, 1);

  const saved = dir.serialize();
  const restored = new BloodMoonWorldDirector({ autoLoad: false });
  assert.equal(restored.deserialize(saved), true);
  assert.equal(restored.encounterHistoryCount, 1);
  assert.equal(restored.timeScale, 0.75);
  assert.ok(Math.abs(restored.totalElapsedMinutes - dir.totalElapsedMinutes) < 1e-6);

  // Small drift ignored to avoid jitter
  const beforeSync = restored.totalElapsedMinutes;
  restored.applyServerSync({ totalElapsedMinutes: beforeSync + 0.12, cycleNumber: 1, timeScale: 0.5 });
  assert.equal(restored.totalElapsedMinutes, beforeSync);
  assert.equal(restored.timeScale, 0.5);

  // Large drift snaps cleanly on reconnect/join
  restored.applyServerSync({ totalElapsedMinutes: 500, cycleNumber: 2, timeScale: 0.5 });
  assert.equal(restored.totalElapsedMinutes, 500);
});

test('Sky dome and reservoir water shaders expose Blood Moon uniforms with safe defaults', () => {
  const sky = createSkyDomeMaterial();
  const skyKeys = [
    'uMoonDir',
    'uMoonColor',
    'uMoonIntensity',
    'uMoonHaloIntensity',
    'uCrimsonFactor',
    'uCloudCrimsonEdge',
    'uCloudShadowColor',
    'uAuroraIntensity',
    'uAuroraCrimsonMix',
    'uStarVisibility',
    'uStarDimNearMoon',
    'uFalseDawn',
  ];
  for (const key of skyKeys) {
    assert.ok(key in sky.uniforms, `Sky shader missing uniform: ${key}`);
  }

  const water = createReservoirWaterMaterial();
  const waterKeys = ['uMoonDir', 'uMoonColor', 'uMoonIntensity', 'uCrimsonFactor'];
  for (const key of waterKeys) {
    assert.ok(key in water.uniforms, `Water shader missing uniform: ${key}`);
  }

  sky.material.dispose();
  water.material.dispose();
});
