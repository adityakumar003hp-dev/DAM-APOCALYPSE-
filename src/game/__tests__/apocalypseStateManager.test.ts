import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BloodMoonWorldDirector,
  CYCLES_PER_DAY,
  CYCLE_TOTAL_MINUTES,
  MORNING_DURATION_MIN,
  SUNSET_DURATION_MIN,
} from '../bloodMoonDirector';
import { EcosystemDirector } from '../ecosystemDirector';
import {
  TITAN_ENCOUNTER_13_STAGE_LABELS,
  TitanEncounterDirector,
} from '../titanEncounterDirector';
import { GlobalApocalypseStateManager } from '../apocalypseStateManager';
import { createInitialChernobogState } from '../aetherChernobog';
import { createInitialVoraxisState } from '../voraxisTitan';

test('GlobalApocalypseStateManager unifies Parts 1, 2, and 3 with single authoritative state', () => {
  const bm = new BloodMoonWorldDirector({
    autoLoad: false,
    initialElapsedMinutes: MORNING_DURATION_MIN + SUNSET_DURATION_MIN + 50,
    timeScale: 0.5,
  });
  const eco = new EcosystemDirector({ autoLoad: false });
  const enc = new TitanEncounterDirector({ autoLoad: false });
  const mgr = new GlobalApocalypseStateManager(bm, eco, enc);

  const ch = createInitialChernobogState();
  const vx = createInitialVoraxisState();
  ch.awakened = true;
  vx.awakened = true;
  vx.duelPhase = 'clashing';

  const bmOut = bm.step(0.1);
  const ecoOut = eco.step({
    dt: 0.1,
    bloodMoon: bmOut,
    chernobog: { x: ch.x, y: ch.y, z: ch.z, awakened: ch.awakened },
    voraxis: { x: vx.x, y: vx.y, z: vx.z, awakened: vx.awakened, duelPhase: vx.duelPhase },
  });
  const encOut = enc.step({
    dt: 0.1,
    bloodMoon: bmOut,
    chernobog: ch,
    voraxis: vx,
    apocalypseIntensityLevel: ecoOut.telemetry.intensityLevel,
    ecosystemStability: ecoOut.telemetry.globalStability,
  });

  assert.equal(CYCLE_TOTAL_MINUTES * CYCLES_PER_DAY, 1440);
  assert.ok(encOut.telemetry.encounterStageIndex >= 1 && encOut.telemetry.encounterStageIndex <= 13);
  assert.equal(
    encOut.telemetry.encounterStageLabel,
    TITAN_ENCOUNTER_13_STAGE_LABELS[encOut.telemetry.encounterStageIndex]
  );

  // Sync envelope round-trip is idempotent and never duplicates or resets active events
  const env = mgr.buildSyncEnvelope();
  const bm2 = new BloodMoonWorldDirector({ autoLoad: false });
  const eco2 = new EcosystemDirector({ autoLoad: false });
  const enc2 = new TitanEncounterDirector({ autoLoad: false });
  const mgr2 = new GlobalApocalypseStateManager(bm2, eco2, enc2);

  mgr2.applySyncEnvelope(env);
  mgr2.applySyncEnvelope(env);
  assert.equal(enc2.encounterNumber, enc.encounterNumber);
  assert.equal(enc2.stage, enc.stage);
  assert.equal(eco2.activePhenomena.length, eco.activePhenomena.length);
  assert.ok(Math.abs(bm2.totalElapsedMinutes - bm.totalElapsedMinutes) < 1e-6);

  // Persistence bundle round-trip preserves clock, ecosystems, and resolved encounter history
  ch.voraxisSuppressedRetreat = true;
  const resolvedOut = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(resolvedOut.telemetry.encounterStageIndex, 13);
  assert.equal(resolvedOut.telemetry.encounterHistory.length, 1);

  // Second tick while resolved must NOT duplicate the history entry
  const resolvedAgain = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(resolvedAgain.telemetry.encounterHistory.length, 1);

  const bundle = mgr.serializeAll(ch, vx);
  const bm3 = new BloodMoonWorldDirector({ autoLoad: false });
  const eco3 = new EcosystemDirector({ autoLoad: false });
  const enc3 = new TitanEncounterDirector({ autoLoad: false });
  const mgr3 = new GlobalApocalypseStateManager(bm3, eco3, enc3);
  assert.equal(mgr3.deserializeAll(bundle), true);
  assert.equal(enc3.stage, 'resolved');
  const postRestore = enc3.step({ dt: 0.1, bloodMoon: bm3.step(0), chernobog: ch, voraxis: vx });
  assert.equal(postRestore.telemetry.encounterHistory.length, 1);
  assert.equal(postRestore.telemetry.encounterStageLabel, 'Stage 13 — Dynamic Resolution');
});

test('All 13 encounter stage labels are defined cleanly', () => {
  for (let i = 0; i <= 13; i++) {
    assert.ok(
      typeof TITAN_ENCOUNTER_13_STAGE_LABELS[i] === 'string' &&
        TITAN_ENCOUNTER_13_STAGE_LABELS[i].length > 3,
      `Missing label for stage ${i}`
    );
  }
});
