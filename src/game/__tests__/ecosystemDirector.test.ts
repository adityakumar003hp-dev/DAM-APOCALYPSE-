import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BloodMoonWorldDirector,
  MORNING_DURATION_MIN,
  SUNSET_DURATION_MIN,
} from '../bloodMoonDirector';
import {
  APOCALYPSE_INTENSITY_LABELS,
  ENVIRONMENTAL_PHENOMENA_CATALOG,
  EcosystemDirector,
  computeApocalypseIntensity,
  type EnvironmentalPhenomenonId,
} from '../ecosystemDirector';

test('Catalog defines all 15 environmental phenomena and 5 apocalypse intensity labels', () => {
  const expectedIds: EnvironmentalPhenomenonId[] = [
    'crimson_eclipse',
    'crimson_fog',
    'blood_aurora',
    'earth_resonance',
    'abyssal_signal',
    'crimson_storm',
    'facility_blackout',
    'shadow_movement',
    'skyfall_anomaly',
    'ancient_resonance',
    'bioluminescent_awakening',
    'mirror_waters',
    'aerial_migration',
    'deep_cavern_resonance',
    'false_dawn',
  ];

  assert.equal(ENVIRONMENTAL_PHENOMENA_CATALOG.length, 15);
  const catalogIds = new Set(ENVIRONMENTAL_PHENOMENA_CATALOG.map((p) => p.id));
  for (const id of expectedIds) {
    assert.ok(catalogIds.has(id), `Missing phenomenon: ${id}`);
  }

  assert.equal(APOCALYPSE_INTENSITY_LABELS[1], 'Disturbance');
  assert.equal(APOCALYPSE_INTENSITY_LABELS[2], 'Escalation');
  assert.equal(APOCALYPSE_INTENSITY_LABELS[3], 'Instability');
  assert.equal(APOCALYPSE_INTENSITY_LABELS[4], 'Critical');
  assert.equal(APOCALYPSE_INTENSITY_LABELS[5], 'Cataclysm');
});

test('Apocalypse intensity spans all 5 levels and recovers naturally in daylight', () => {
  const l1 = computeApocalypseIntensity({
    phase: 'MORNING',
    subPhase: 'normal_exploration',
    phaseMinute: 60,
    crimsonFactor: 0,
    rainIntensity: 0,
    windSpeedMs: 4,
    activeDisasterCount: 0,
    chernobogAwakened: false,
    voraxisAwakened: false,
    voraxisClashing: false,
    activePhenomenaCount: 0,
  });
  assert.equal(l1.level, 1);

  const l2 = computeApocalypseIntensity({
    phase: 'SUNSET',
    subPhase: 'final_sunset',
    phaseMinute: 20,
    crimsonFactor: 0.25,
    rainIntensity: 0.1,
    windSpeedMs: 7,
    activeDisasterCount: 0,
    chernobogAwakened: false,
    voraxisAwakened: false,
    voraxisClashing: false,
    activePhenomenaCount: 0,
  });
  assert.equal(l2.level, 2);

  const l3 = computeApocalypseIntensity({
    phase: 'BLOOD_MOON',
    subPhase: 'three_ecosystem_transformation',
    phaseMinute: 30,
    crimsonFactor: 0.65,
    rainIntensity: 0.2,
    windSpeedMs: 12,
    activeDisasterCount: 0,
    chernobogAwakened: false,
    voraxisAwakened: false,
    voraxisClashing: false,
    activePhenomenaCount: 1,
  });
  assert.ok(l3.level >= 3);

  const l4 = computeApocalypseIntensity({
    phase: 'BLOOD_MOON',
    subPhase: 'world_instability',
    phaseMinute: 82,
    crimsonFactor: 0.78,
    rainIntensity: 0.65,
    windSpeedMs: 18,
    activeDisasterCount: 1,
    chernobogAwakened: false,
    voraxisAwakened: false,
    voraxisClashing: false,
    activePhenomenaCount: 2,
  });
  assert.ok(l4.level >= 4);

  const l5 = computeApocalypseIntensity({
    phase: 'BLOOD_MOON',
    subPhase: 'blood_moon_cataclysm',
    phaseMinute: 110,
    crimsonFactor: 0.96,
    rainIntensity: 0.88,
    windSpeedMs: 24,
    activeDisasterCount: 2,
    chernobogAwakened: true,
    voraxisAwakened: true,
    voraxisClashing: true,
    activePhenomenaCount: 4,
  });
  assert.equal(l5.level, 5);

  // Recovery: daylight after cataclysm drops cleanly back to Level 1
  const recovered = computeApocalypseIntensity({
    phase: 'MORNING',
    subPhase: 'ecosystem_recovery',
    phaseMinute: 55,
    crimsonFactor: 0,
    rainIntensity: 0,
    windSpeedMs: 3.8,
    activeDisasterCount: 0,
    chernobogAwakened: false,
    voraxisAwakened: false,
    voraxisClashing: false,
    activePhenomenaCount: 0,
  });
  assert.equal(recovered.level, 1);
  assert.ok(recovered.score < l5.score);
});

test('Activation Director caps concurrent phenomena, respects overlap groups, and varies across Blood Moons', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 0, timeScale: 8 });
  const eco = new EcosystemDirector({ autoLoad: false });
  const bmStart = MORNING_DURATION_MIN + SUNSET_DURATION_MIN;

  const seenGlobal = new Set<EnvironmentalPhenomenonId>();
  let maxConcurrentSeen = 0;

  // Step through 2 full Blood Moon cycles
  for (let c = 0; c < 2; c++) {
    for (let m = 0; m < 120; m += 2) {
      bm.totalElapsedMinutes = c * 288 + bmStart + m;
      const bmOut = bm.step(0);
      const out = eco.step({
        dt: 0.25,
        bloodMoon: bmOut,
        chernobog: { x: -12, y: -408, z: -568, awakened: m >= 45 },
        voraxis: { x: 0, y: 30, z: -1080, awakened: m >= 60, duelPhase: m >= 95 ? 'clashing' : 'inbound' },
      });
      maxConcurrentSeen = Math.max(maxConcurrentSeen, out.telemetry.activePhenomena.length);
      assert.ok(
        out.telemetry.activePhenomena.length <= eco.getMaxConcurrentPhenomena(),
        'Exceeded concurrent phenomena cap'
      );
      assert.ok(out.telemetry.activePhenomena.length < 15, 'Must never activate all 15 at once');
      for (const p of out.telemetry.activePhenomena) {
        seenGlobal.add(p.id);
      }
      // Verify no duplicate IDs active
      assert.equal(
        new Set(out.telemetry.activePhenomena.map((p) => p.id)).size,
        out.telemetry.activePhenomena.length
      );
    }
  }

  assert.ok(maxConcurrentSeen >= 1, 'Expected at least one phenomenon to activate');
  assert.ok(seenGlobal.size >= 3, `Expected variety across cycles, saw: ${[...seenGlobal].join(', ')}`);
});

test('Special event Guardians Warning activates autonomously when Voraxis is awakened', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 200, timeScale: 1 });
  const eco = new EcosystemDirector({ autoLoad: false });
  const bmOut = bm.step(0);
  const out = eco.step({
    dt: 0.1,
    bloodMoon: bmOut,
    chernobog: { x: -12, y: -408, z: -568, awakened: true },
    voraxis: { x: 0, y: 30, z: -1080, awakened: true, duelPhase: 'inbound' },
  });
  assert.ok(
    out.telemetry.activeSpecialEvents.some((e) => e.id === 'guardians_warning'),
    'Expected Guardians Warning special event when Voraxis awakens'
  );
});

test('Titan environmental influence is localized radially rather than blindly global', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 210 });
  const eco = new EcosystemDirector({ autoLoad: false });
  const bmOut = bm.step(0);

  const near = eco.step({
    dt: 0.1,
    bloodMoon: bmOut,
    playerPos: { x: -10, y: -390, z: -560 },
    chernobog: { x: -12, y: -408, z: -568, awakened: true, beamFiring: true },
  });
  const far = eco.step({
    dt: 0.1,
    bloodMoon: bmOut,
    playerPos: { x: 900, y: 40, z: 900 },
    chernobog: { x: -12, y: -408, z: -568, awakened: true, beamFiring: true },
  });

  assert.ok(near.aquaticTitanInfluence > 0.7);
  assert.equal(far.aquaticTitanInfluence, 0);
  assert.equal(far.terrestrialTitanInfluence, 0);
  assert.equal(far.aerialTitanInfluence, 0);
});

test('Persistence round-trip and idempotent multiplayer sync preserve phenomena without duplication', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: 220, timeScale: 2 });
  const eco = new EcosystemDirector({ autoLoad: false });
  eco.applyServerSync({
    intensityLevel: 3,
    intensityScore: 0.56,
    globalStability: 0.62,
    activePhenomena: [
      { id: 'blood_aurora', region: 'sky_dome', intensity: 0.8, remainingMin: 12, durationMin: 16 },
      { id: 'blood_aurora', region: 'sky_dome', intensity: 0.8, remainingMin: 12, durationMin: 16 }, // duplicate ignored
      { id: 'abyssal_signal', region: 'deep_lake', intensity: 0.65, remainingMin: 9, durationMin: 12 },
    ],
    activeSpecialEvents: [
      { id: 'crimson_wave', region: 'ocean_shelf', intensity: 0.7, remainingMin: 5, durationMin: 7 },
      { id: 'crimson_wave', region: 'ocean_shelf', intensity: 0.7, remainingMin: 5, durationMin: 7 },
    ],
    lastTickMs: Date.now(),
  });

  assert.equal(eco.activePhenomena.length, 2);
  assert.equal(eco.activeSpecialEvents.length, 1);

  const saved = eco.serialize();
  const restored = new EcosystemDirector({ autoLoad: false });
  assert.equal(restored.deserialize(saved), true);
  assert.equal(restored.activePhenomena.length, 2);
  assert.equal(restored.activeSpecialEvents.length, 1);
  assert.equal(restored.intensityLevel, 3);

  const stepAfter = restored.step({ dt: 0.1, bloodMoon: bm.step(0) });
  assert.ok(stepAfter.modifiers.auroraBoost > 0.4);
  assert.ok(stepAfter.modifiers.abyssalSignalGlow > 0.3);
});
