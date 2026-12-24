import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BloodMoonWorldDirector,
  CYCLE_TOTAL_MINUTES,
  MORNING_DURATION_MIN,
  SUNSET_DURATION_MIN,
} from '../bloodMoonDirector';
import { createInitialChernobogState } from '../aetherChernobog';
import { createInitialVoraxisState } from '../voraxisTitan';
import {
  TITAN_CONCLUSIONS,
  TITAN_CONCLUSION_LABELS,
  TitanEncounterDirector,
  computeCinematicShotFrame,
  computeConclusionCinematicFrame,
  evaluateDynamicConclusion,
  type BloodMoonCinematicShotId,
  type TitanEncounterConclusion,
} from '../titanEncounterDirector';

const BM_START = MORNING_DURATION_MIN + SUNSET_DURATION_MIN; // 144m (2:24 AM in Cycle 1)

test('TitanEncounterDirector progresses autonomously through awakening, detection, approach, contact, standoff, clash, and VORAXIS_WIN', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 46 });
  const enc = new TitanEncounterDirector({ autoLoad: false });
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
  assert.equal(out.telemetry.outcome, 'CONTINUE_FIGHT');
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
  assert.equal(out.telemetry.outcome, 'VORAXIS_WIN');
  assert.equal(out.telemetry.outcomeLabel, 'VORAXIS WIN');
  assert.equal(out.telemetry.chernobogCondition, 'defeated');
  assert.equal(out.telemetry.voraxisCondition, 'active');
  assert.equal(out.telemetry.permanentlyDead, false);
});

test('Exactly NINE dynamic conclusions are reachable deterministically with distinct titan conditions', () => {
  assert.equal(TITAN_CONCLUSIONS.length, 9);
  const expectedSet = new Set<TitanEncounterConclusion>([
    'STALEMATE',
    'WITHDRAW',
    'VORAXIS_WIN',
    'VORAXIS_RETREAT',
    'CHERNOBOG_WIN',
    'CHERNOBOG_RETREAT',
    'CONTINUE_FIGHT',
    'BOTH_DIE',
    'BOTH_RETREAT',
  ]);
  for (const c of TITAN_CONCLUSIONS) {
    assert.ok(expectedSet.has(c), `Unexpected conclusion: ${c}`);
    assert.ok(TITAN_CONCLUSION_LABELS[c].length > 0);
  }

  const base = {
    chEnergyPct: 0.8,
    vxHealthPct: 0.8,
    vxEnergyPct: 0.8,
    chAwakened: true,
    vxAwakened: true,
    chSuppressed: false,
    chRetreating: false,
    vxRetreating: false,
    isClashing: true,
    distM: 120,
    encounterElapsedSec: 60,
    momentumBalance: 0.05,
  };

  // 1. STALEMATE
  const stalemate = evaluateDynamicConclusion({
    ...base,
    encounterElapsedSec: 210,
    momentumBalance: 0.04,
  });
  assert.equal(stalemate.conclusion, 'STALEMATE');
  assert.equal(stalemate.chernobogCondition, 'active');
  assert.equal(stalemate.voraxisCondition, 'active');
  assert.equal(stalemate.permanentlyDead, false);

  // 2. WITHDRAW
  const withdraw = evaluateDynamicConclusion({
    ...base,
    isClashing: false,
    distM: 520,
    encounterElapsedSec: 75,
  });
  assert.equal(withdraw.conclusion, 'WITHDRAW');
  assert.equal(withdraw.chernobogCondition, 'active');
  assert.equal(withdraw.voraxisCondition, 'active');

  // 3. VORAXIS_WIN
  const vxWin = evaluateDynamicConclusion({ ...base, chEnergyPct: 0.02, vxHealthPct: 0.6 });
  assert.equal(vxWin.conclusion, 'VORAXIS_WIN');
  assert.equal(vxWin.chernobogCondition, 'defeated');
  assert.equal(vxWin.voraxisCondition, 'active');
  assert.equal(vxWin.permanentlyDead, false);

  // 4. VORAXIS_RETREAT
  const vxRetreat = evaluateDynamicConclusion({ ...base, vxRetreating: true });
  assert.equal(vxRetreat.conclusion, 'VORAXIS_RETREAT');
  assert.equal(vxRetreat.chernobogCondition, 'active');
  assert.equal(vxRetreat.voraxisCondition, 'retreating');

  // 5. CHERNOBOG_WIN
  const chWin = evaluateDynamicConclusion({ ...base, vxHealthPct: 0.02, chEnergyPct: 0.72 });
  assert.equal(chWin.conclusion, 'CHERNOBOG_WIN');
  assert.equal(chWin.chernobogCondition, 'active');
  assert.equal(chWin.voraxisCondition, 'defeated');
  assert.equal(chWin.permanentlyDead, false);

  // 6. CHERNOBOG_RETREAT
  const chRetreat = evaluateDynamicConclusion({ ...base, chRetreating: true });
  assert.equal(chRetreat.conclusion, 'CHERNOBOG_RETREAT');
  assert.equal(chRetreat.chernobogCondition, 'retreating');
  assert.equal(chRetreat.voraxisCondition, 'active');

  // 7. CONTINUE_FIGHT
  const cont = evaluateDynamicConclusion({ ...base, encounterElapsedSec: 45 });
  assert.equal(cont.conclusion, 'CONTINUE_FIGHT');
  assert.equal(cont.terminal, false);
  assert.equal(cont.chernobogCondition, 'active');
  assert.equal(cont.voraxisCondition, 'active');

  // 8. BOTH_DIE
  const bothDie = evaluateDynamicConclusion({ ...base, chEnergyPct: 0.01, vxHealthPct: 0.01 });
  assert.equal(bothDie.conclusion, 'BOTH_DIE');
  assert.equal(bothDie.chernobogCondition, 'dead');
  assert.equal(bothDie.voraxisCondition, 'dead');
  assert.equal(bothDie.permanentlyDead, true);

  // 9. BOTH_RETREAT
  const bothRetreat = evaluateDynamicConclusion({
    ...base,
    chRetreating: true,
    vxRetreating: true,
  });
  assert.equal(bothRetreat.conclusion, 'BOTH_RETREAT');
  assert.equal(bothRetreat.chernobogCondition, 'retreating');
  assert.equal(bothRetreat.voraxisCondition, 'retreating');

  // Determinism check: identical inputs produce identical results
  const checkA = evaluateDynamicConclusion({ ...base, chEnergyPct: 0.5, vxHealthPct: 0.03 });
  const checkB = evaluateDynamicConclusion({ ...base, chEnergyPct: 0.5, vxHealthPct: 0.03 });
  assert.deepEqual(checkA, checkB);
});

test('Director produces CHERNOBOG_WIN, STALEMATE, and VORAXIS_RETREAT from live state without randomness', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 100 });

  // CHERNOBOG_WIN via Voraxis collapse
  const chWin = createInitialChernobogState();
  chWin.awakened = true;
  chWin.cherenkovOutputPct = 90;
  const vxDefeated = createInitialVoraxisState();
  vxDefeated.awakened = true;
  vxDefeated.health = 200; // 2%
  const encChWin = new TitanEncounterDirector({ autoLoad: false });
  const resChWin = encChWin.step({
    dt: 0.1,
    bloodMoon: bm.step(0),
    chernobog: chWin,
    voraxis: vxDefeated,
  });
  assert.equal(resChWin.telemetry.outcome, 'CHERNOBOG_WIN');
  assert.equal(resChWin.telemetry.voraxisCondition, 'defeated');
  assert.equal(resChWin.telemetry.chernobogCondition, 'active');

  // VORAXIS_RETREAT when Voraxis disengages while Chernobog stays active
  const vxRet = createInitialVoraxisState();
  vxRet.awakened = true;
  vxRet.health = 4200;
  vxRet.energy = 250;
  vxRet.duelPhase = 'retreating';
  const encVxRet = new TitanEncounterDirector({ autoLoad: false });
  const resVxRet = encVxRet.step({
    dt: 0.1,
    bloodMoon: bm.step(0),
    chernobog: chWin,
    voraxis: vxRet,
  });
  assert.equal(resVxRet.telemetry.outcome, 'VORAXIS_RETREAT');
  assert.equal(resVxRet.telemetry.voraxisCondition, 'retreating');
  assert.equal(resVxRet.telemetry.chernobogCondition, 'active');

  // STALEMATE after prolonged balanced confrontation
  const chBal = createInitialChernobogState();
  chBal.awakened = true;
  chBal.cherenkovOutputPct = 80;
  const vxBal = createInitialVoraxisState();
  vxBal.awakened = true;
  vxBal.health = 8000;
  vxBal.energy = 800;
  vxBal.duelPhase = 'clashing';
  const encStale = new TitanEncounterDirector({ autoLoad: false });
  encStale.stage = 'escalation';
  encStale.encounterElapsedSec = 220;
  encStale.momentumBalance = 0.02;
  const resStale = encStale.step({
    dt: 0.1,
    bloodMoon: bm.step(0),
    chernobog: chBal,
    voraxis: vxBal,
  });
  assert.equal(resStale.telemetry.outcome, 'STALEMATE');
  assert.equal(resStale.telemetry.chernobogCondition, 'active');
  assert.equal(resStale.telemetry.voraxisCondition, 'active');
});

test('BOTH_DIE is permanent across Blood Moon rollovers, reloads, and stale server syncs', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 110 });
  const enc = new TitanEncounterDirector({ autoLoad: false });
  const ch = createInitialChernobogState();
  const vx = createInitialVoraxisState();
  ch.awakened = true;
  ch.cherenkovOutputPct = 2; // 2%
  vx.awakened = true;
  vx.health = 100; // 1%
  vx.energy = 10;

  const deadOut = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(deadOut.telemetry.outcome, 'BOTH_DIE');
  assert.equal(deadOut.telemetry.permanentlyDead, true);
  assert.equal(deadOut.telemetry.chernobogCondition, 'dead');
  assert.equal(deadOut.telemetry.voraxisCondition, 'dead');
  assert.equal(enc.isBothDead(), true);
  assert.equal(enc.isChernobogPermanentlyDead(), true);

  // Advance to a later Blood Moon cycle with full stats — must NEVER auto-respawn
  bm.totalElapsedMinutes = CYCLE_TOTAL_MINUTES * 3 + BM_START + 55;
  ch.cherenkovOutputPct = 100;
  vx.health = 10000;
  const afterRollover = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(afterRollover.telemetry.outcome, 'BOTH_DIE');
  assert.equal(afterRollover.telemetry.stage, 'resolved');
  assert.equal(afterRollover.telemetry.permanentlyDead, true);
  assert.equal(afterRollover.telemetry.chernobogAwakened, false);
  assert.equal(afterRollover.telemetry.voraxisAwakened, false);

  // Stale multiplayer sync trying to revive must be ignored
  enc.applyServerSync({
    stage: 'major_confrontation',
    fightStage: 'stage_10_major_confrontation',
    outcome: 'CONTINUE_FIGHT',
    permanentlyDead: false,
    intensity: 1,
    momentumBalance: 0,
    encounterNumber: 2,
    chernobogAwakened: true,
    voraxisAwakened: true,
    chernobogPos: [0, 100, -400],
    voraxisPos: [0, 120, -350],
  });
  assert.equal(enc.outcome, 'BOTH_DIE');
  assert.equal(enc.permanentlyDead, true);

  // Persistence round-trip preserves permanent death & forces awakened=false in snapshots
  const saved = enc.serialize(ch, vx);
  assert.equal(saved.permanentlyDead, true);
  assert.equal(saved.chernobogSnapshot?.awakened, false);
  assert.equal(saved.voraxisSnapshot?.awakened, false);
  const restored = new TitanEncounterDirector({ autoLoad: false });
  assert.equal(restored.deserialize(saved), true);
  assert.equal(restored.isBothDead(), true);
  assert.equal(restored.chernobogCondition, 'dead');
  assert.equal(restored.voraxisCondition, 'dead');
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
  assert.equal(morningOut.telemetry.outcome, 'CONTINUE_FIGHT');
  assert.equal(morningOut.telemetry.encounterNumber, encounterIdBefore);

  // Advance into the next cycle's Blood Moon — ongoing encounter must NOT reset
  bm.totalElapsedMinutes = CYCLE_TOTAL_MINUTES + BM_START + 50;
  const nextCycleOut = enc.step({ dt: 0.1, bloodMoon: bm.step(0), chernobog: ch, voraxis: vx });
  assert.equal(nextCycleOut.telemetry.encounterNumber, encounterIdBefore);
  assert.notEqual(nextCycleOut.telemetry.stage, 'dormant');
});

test('All 10 optional Blood Moon shots and all 9 conclusion shots compute distinct finite frames', () => {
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

  const seenLabels = new Set<string>();
  const seenSignatures = new Set<string>();
  for (const conclusion of TITAN_CONCLUSIONS) {
    const frame = computeConclusionCinematicFrame(
      conclusion,
      [-12, 120, -400],
      [14, 155, -360],
      [0.4, 0.35, -0.85],
      12.5
    );
    assert.equal(frame.conclusion, conclusion);
    assert.ok(frame.position.every(Number.isFinite));
    assert.ok(frame.lookAt.every(Number.isFinite));
    assert.ok(frame.fov >= 40 && frame.fov <= 75);
    assert.equal(seenLabels.has(frame.label), false);
    seenLabels.add(frame.label);
    const sig = frame.position.map((n) => n.toFixed(1)).join(',');
    assert.equal(seenSignatures.has(sig), false);
    seenSignatures.add(sig);
  }
});

test('Persistence round-trip and idempotent multiplayer server sync preserve titan state', () => {
  const bm = new BloodMoonWorldDirector({ autoLoad: false, initialElapsedMinutes: BM_START + 92 });
  const enc = new TitanEncounterDirector({ autoLoad: false });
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
  assert.equal(restored.chernobogCondition, 'active');
  assert.equal(restored.voraxisCondition, 'active');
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
