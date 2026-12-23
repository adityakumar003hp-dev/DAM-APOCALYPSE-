import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOOD_MOON_DURATION_MIN,
  BLOOD_MOON_START_MINUTES_OF_DAY,
  CYCLES_PER_DAY,
  CYCLE_TOTAL_MINUTES,
  MORNING_DURATION_MIN,
  SUNRISE_DURATION_MIN,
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

test('Exact 288-minute cycle (5 cycles = 24h) anchored at 12:00 AM', () => {
  assert.equal(BLOOD_MOON_START_MINUTES_OF_DAY, 0);
  assert.equal(MORNING_DURATION_MIN, 120);
  assert.equal(SUNSET_DURATION_MIN, 24);
  assert.equal(BLOOD_MOON_DURATION_MIN, 120);
  assert.equal(SUNRISE_DURATION_MIN, 24);
  assert.equal(CYCLES_PER_DAY, 5);
  assert.equal(CYCLE_TOTAL_MINUTES, 288);
  assert.equal(CYCLE_TOTAL_MINUTES * CYCLES_PER_DAY, 1440);
  assert.equal(formatInGameClock(0), '12:00 AM');
});

test('Exact 5-cycle daily schedule and 10h/10h/2h/2h totals match spec', () => {
  const expectedCycles = [
    { cycle: 1, morning: '12:00 AM', sunset: '2:00 AM', bloodMoon: '2:24 AM', sunrise: '4:24 AM', end: '4:48 AM' },
    { cycle: 2, morning: '4:48 AM', sunset: '6:48 AM', bloodMoon: '7:12 AM', sunrise: '9:12 AM', end: '9:36 AM' },
    { cycle: 3, morning: '9:36 AM', sunset: '11:36 AM', bloodMoon: '12:00 PM', sunrise: '2:00 PM', end: '2:24 PM' },
    { cycle: 4, morning: '2:24 PM', sunset: '4:24 PM', bloodMoon: '4:48 PM', sunrise: '6:48 PM', end: '7:12 PM' },
    { cycle: 5, morning: '7:12 PM', sunset: '9:12 PM', bloodMoon: '9:36 PM', sunrise: '11:36 PM', end: '12:00 AM' },
  ];

  for (const row of expectedCycles) {
    const base = (row.cycle - 1) * CYCLE_TOTAL_MINUTES;
    assert.equal(getCycleScheduleSnapshot(base).cycleNumber, row.cycle);
    assert.equal(getCycleScheduleSnapshot(base).formattedClock, row.morning);
    assert.equal(resolvePhaseFromCycleMinute(base).phase, 'MORNING');

    assert.equal(getCycleScheduleSnapshot(base + 120).formattedClock, row.sunset);
    assert.equal(resolvePhaseFromCycleMinute(base + 120).phase, 'SUNSET');

    assert.equal(getCycleScheduleSnapshot(base + 144).formattedClock, row.bloodMoon);
    assert.equal(resolvePhaseFromCycleMinute(base + 144).phase, 'BLOOD_MOON');

    assert.equal(getCycleScheduleSnapshot(base + 264).formattedClock, row.sunrise);
    assert.equal(resolvePhaseFromCycleMinute(base + 264).phase, 'SUNRISE');

    assert.equal(getCycleScheduleSnapshot(base + 288).formattedClock, row.end);
  }

  // Verify exact 24-hour totals across all 1440 minutes of a day
  const totals = { MORNING: 0, SUNSET: 0, BLOOD_MOON: 0, SUNRISE: 0 };
  for (let m = 0; m < 1440; m++) {
    const info = resolvePhaseFromCycleMinute(m);
    totals[info.phase] += 1;
  }
  assert.equal(totals.BLOOD_MOON, 600); // 10 hours
  assert.equal(totals.MORNING, 600); // 10 hours
  assert.equal(totals.SUNSET, 120); // 2 hours
  assert.equal(totals.SUNRISE, 120); // 2 hours
});

test('24-hour midnight rollover never resets cycle count or encounter history', () => {
  const director = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 0 });
  const bmStartOffset = MORNING_DURATION_MIN + SUNSET_DURATION_MIN;

  for (let c = 0; c < 5; c++) {
    director.totalElapsedMinutes = c * CYCLE_TOTAL_MINUTES + bmStartOffset + 116;
    director.step(0);
  }
  assert.equal(director.encounterHistoryCount, 5);

  // Roll directly across 24:00 into Day 2 Cycle 6
  director.totalElapsedMinutes = 1440;
  const day2 = director.step(0);
  assert.equal(day2.telemetry.cycleNumber, 6);
  assert.equal(day2.telemetry.dayNumber, 2);
  assert.equal(day2.telemetry.formattedClock, '12:00 AM');
  assert.equal(day2.telemetry.phase, 'MORNING');
  assert.equal(day2.telemetry.encounterHistoryCount, 5);
});

test('Strict nighttime invariant: sunIntensity is 0 for all 120 minutes of Blood Moon', () => {
  const bmStartOffset = MORNING_DURATION_MIN + SUNSET_DURATION_MIN;
  for (let m = 0; m < BLOOD_MOON_DURATION_MIN; m += 0.5) {
    const info = resolvePhaseFromCycleMinute(bmStartOffset + m);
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

  // Actual sunrise happens during SUNRISE phase (24m)
  const dawnMid = computeCelestialLighting('SUNRISE', 10, 'morning_mist');
  assert.ok(dawnMid.sunIntensity > 0.5);

  // Climax intensity peaks above moon rise start
  const riseStart = computeCelestialLighting('BLOOD_MOON', 5, 'regional_fog');
  const climax = computeCelestialLighting('BLOOD_MOON', 112, 'crimson_storm');
  const moonsetEnd = computeCelestialLighting('BLOOD_MOON', 119.9, 'regional_fog');
  assert.ok(climax.crimsonFactor > riseStart.crimsonFactor);
  assert.ok(climax.moonIntensity > riseStart.moonIntensity);
  assert.ok(moonsetEnd.moonIntensity < climax.moonIntensity);
});

test('All 6 sunset, 11 Blood Moon, and 8 morning/sunrise sub-phases resolve cleanly', () => {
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
  const expectedMorningAndSunrise: MorningSubPhase[] = [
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
  const seenDay = new Set<string>();

  for (let cm = 0; cm < CYCLE_TOTAL_MINUTES; cm += 1) {
    const res = resolvePhaseFromCycleMinute(cm);
    if (res.phase === 'SUNSET') seenSunset.add(res.subPhase);
    else if (res.phase === 'BLOOD_MOON') seenBM.add(res.subPhase);
    else seenDay.add(res.subPhase);
  }

  for (const s of expectedSunset) assert.ok(seenSunset.has(s), `Missing sunset sub-phase: ${s}`);
  for (const s of expectedBloodMoon) assert.ok(seenBM.has(s), `Missing Blood Moon sub-phase: ${s}`);
  for (const s of expectedMorningAndSunrise) assert.ok(seenDay.has(s), `Missing morning/sunrise sub-phase: ${s}`);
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
      for (let m = 0; m < SUNSET_DURATION_MIN; m += 4) {
        seen.add(evaluateDynamicWeather('SUNSET', m, cycle, seed).kind);
      }
      for (let m = 0; m < BLOOD_MOON_DURATION_MIN; m += 5) {
        seen.add(evaluateDynamicWeather('BLOOD_MOON', m, cycle, seed).kind);
      }
      for (let m = 0; m < SUNRISE_DURATION_MIN; m += 6) {
        seen.add(evaluateDynamicWeather('SUNRISE', m, cycle, seed).kind);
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
  const bmStartOffset = MORNING_DURATION_MIN + SUNSET_DURATION_MIN;
  const dir = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 0, timeScale: 0.75 });
  dir.totalElapsedMinutes = bmStartOffset + 115.2;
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

  const beforeSync = restored.totalElapsedMinutes;
  restored.applyServerSync({ totalElapsedMinutes: beforeSync + 0.12, cycleNumber: 1, timeScale: 0.5 });
  assert.equal(restored.totalElapsedMinutes, beforeSync);
  assert.equal(restored.timeScale, 0.5);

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
