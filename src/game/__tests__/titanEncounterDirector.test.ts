import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BloodMoonWorldDirector,
  CYCLE_TOTAL_MINUTES,
  MORNING_DURATION_MIN,
  SUNSET_DURATION_MIN,
} from '../bloodMoonDirector';

const BM_START = MORNING_DURATION_MIN + SUNSET_DURATION_MIN; // 144m (2:24 AM in Cycle 1)
import { createInitialChernobogState } from '../aetherChernobog';
import { createInitialVoraxisState } from '../voraxisTitan';
import {
  TitanEncounterDirector,
  computeCinematicShotFrame,
  type BloodMoonCinematicShotId,
} from '../titanEncounterDirector';

test('TitanEncounterDirector progresses autonomously through awakening, detection, approach, contact, standoff, clash, and resolution', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 46 });
  const enc = new TitanEncounterDirector({ autoLoad: false, outcomeSeed: 0.72 });
  const ch = createInitialChernobogState();
  const vx = createInitialVoraxisState();

  // Dormant initially
  let out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'dormant');

  // Chernobog awakens
  ch.awakened = true;
  ch.cherenkovOutputPct = 95;
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'chernobog_awakening');
  assert.equal(out.telemetry.encounterNumber, 1);
  assert.ok(out.reactions.cavernVibration > 0.25);

  // Voraxis detects during Blood Moon 60–75m
  bm.jumpToCycleMinute(BM_START + 65);
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'voraxis_detection');

  // Both awakened & approaching
  vx.awakened = true;
  vx.duelPhase = 'inbound';
  vx.x = 0;
  vx.y = 140;
  vx.z = -700;
  ch.x = -10;
  ch.y = 120;
  ch.z = -380;
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'titan_approach');

  // First visual contact (distance <= 220m) — audio hush active
  vx.z = -560;
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'first_contact');
  assert.ok(out.reactions.audioSilenceDip > 0.4);
  assert.equal(out.reactions.soundtrackCue, 'first_contact');

  // Dynamic standoff (distance <= 135m)
  vx.z = -460;
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'standoff');

  // Opening clash
  vx.duelPhase = 'clashing';
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'opening_clash');
  assert.equal(out.telemetry.fightStage, 'stage_01_opening_clash');
  assert.equal(out.reactions.soundtrackCue, 'opening_clash');

  // Major confrontation / Blood Moon climax (110–115m) — smoothly ramps musicIntensity
  bm.jumpToCycleMinute(BM_START + 112);
  for (let i = 0; i < 12; i++) {
    out = enc.step({ dt: 0.2, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  }
  assert.equal(out.telemetry.stage, 'major_confrontation');
  assert.equal(out.reactions.soundtrackCue, 'climax');
  assert.ok(out.reactions.musicIntensity >= 0.8);

  // Resolution when Voraxis suppresses Chernobog
  ch.voraxisSuppressedRetreat = true;
  out = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(out.telemetry.stage, 'resolved');
  assert.equal(out.telemetry.outcome, 'voraxis_prevails');
});

test('Encounter outcomes are not predetermined and depend on live state & seed', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 100 });
  const chStrong = createInitialChernobogState();
  chStrong.awakened = true;
  chStrong.cherenkovOutputPct = 100;
  const vxWeak = createInitialVoraxisState();
  vxWeak.awakened = true;
  vxWeak.health = 1500;
  vxWeak.energy = 100;
  vxWeak.duelPhase = 'retreating';

  const encChern = new TitanEncounterDirector({ autoLoad: false, outcomeSeed: 0.1 });
  encChern.momentumBalance = -0.6;
  const resChern = encChern.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: chStrong, voraxis: vxWeak });
  assert.equal(resChern.telemetry.outcome, 'chernobog_prevails');

  const encStale = new TitanEncounterDirector({ autoLoad: false, outcomeSeed: 0.5 });
  encStale.momentumBalance = 0.02;
  const resStale = encStale.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: chStrong, voraxis: vxWeak });
  assert.equal(resStale.telemetry.outcome, 'stalemate');
});

test('Active encounter continues past moonset and is never reset by next Blood Moon', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 119 });
  const enc = new TitanEncounterDirector({ autoLoad: false });
  const ch = createInitialChernobogState();
  const vx = createInitialVoraxisState();
  ch.awakened = true;
  vx.awakened = true;
  vx.duelPhase = 'clashing';

  enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  const encounterIdBefore = enc.encounterNumber;

  // Cross into SUNRISE (past moonset)
  bm.totalElapsedMinutes = BM_START + 125;
  const morningOut = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(morningOut.telemetry.persistedBeyondMoonset, true);
  assert.equal(morningOut.telemetry.outcome, 'continuing');
  assert.equal(morningOut.telemetry.encounterNumber, encounterIdBefore);

  // Advance into the next cycle's Blood Moon — ongoing encounter must NOT reset
  bm.totalElapsedMinutes = CYCLE_TOTAL_MINUTES + BM_START + 50;
  const nextCycleOut = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(nextCycleOut.telemetry.encounterNumber, encounterIdBefore);
  assert.notEqual(nextCycleOut.telemetry.stage, 'dormant');
});

test('All 10 optional Blood Moon cinematic shots compute finite terrain-safe camera frames', () => {
  const allShots: BloodMoonCinematicShotId[] = [
    'blood_moon_rise',
    'chernobog_awakening',
    'voraxis_detection',
    'titan_approach',
    'first_contact',
    'opening_clash',
    'fight_escalation',
    'blood_moon_climax',
    'moonset',
    'morning_aftermath',
  ];

  for (const shotId of allShots) {
    const frame = computeCinematicShotFrame(
      shotId,
      [-12, 120, -400],
      [14, 155, -360],
      [0.4, 0.35, -0.85],
      12.5
    );
    assert.equal(frame.id, shotId);
    assert.ok(frame.label.length > 3);
    assert.ok(frame.position.every(Number.isFinite));
    assert.ok(frame.lookAt.every(Number.isFinite));
    assert.ok(frame.fov >= 40 && frame.fov <= 75);
  }
});

test('Persistence round-trip and idempotent multiplayer server sync preserve titan state', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 92 });
  const enc = new TitanEncounterDirector({ autoLoad: false, outcomeSeed: 0.6 });
  const ch = createInitialChernobogState();
  const vx = createInitialVoraxisState();
  ch.awakened = true;
  ch.x = -18;
  ch.y = 142;
  ch.z = -410;
  vx.awakened = true;
  vx.x = 6;
  vx.y = 166;
  vx.z = -372;
  vx.duelPhase = 'clashing';

  enc.step({ dt: 0.2, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  const saved = enc.serialize(ch, vx);

  const restored = new TitanEncounterDirector({ autoLoad: false });
  assert.equal(restored.deserialize(saved), true);
  assert.equal(restored.stage, enc.stage);
  assert.equal(restored.encounterNumber, enc.encounterNumber);
  const snaps = restored.consumePendingRestoreSnapshots();
  assert.equal(snaps.chernobog?.x, -18);
  assert.equal(snaps.voraxis?.y, 166);
  // Consumed once so later updates never re-teleport
  assert.equal(restored.consumePendingRestoreSnapshots().chernobog, undefined);

  // Authoritative sync updates client cleanly
  const payload = enc.toSyncPayload();
  restored.applyServerSync({ ...payload, stage: 'escalation', fightStage: 'stage_04_escalation' });
  assert.equal(restored.stage, 'escalation');
  assert.equal(restored.fightStage, 'stage_04_escalation');
});
