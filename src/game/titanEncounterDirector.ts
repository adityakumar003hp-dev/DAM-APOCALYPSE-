/**
 * DAM DISASTER 2 — THE BLOOD MOON APOCALYPSE (PART 2A, 2B & DYNAMIC CONCLUSION SYSTEM)
 * Centralized Titan Encounter Director:
 * - Single authoritative coordinator for the existing Aether-Chernobog and Voraxis entities.
 * - Does NOT duplicate titan models, rigs, animations, or AI controllers.
 * - Coordinates progression, environmental reactions, facility radar telemetry,
 *   optional non-intrusive cinematic camera shots, adaptive soundtrack cues,
 *   persistence, multiplayer synchronization, and EXACTLY NINE dynamic conclusions.
 * - ZERO random ending selection, ZERO predetermined winners, ZERO missions/quests/objectives.
 * - Encounters are NEVER forcibly ended at moonset or reset by the next Blood Moon or 24h milestone.
 * - BOTH_DIE is a permanent terminal state that NEVER auto-respawns.
 */

import type { BloodMoonPhase, BloodMoonStepOutput } from './bloodMoonDirector';
import type { ChernobogStateSnapshot } from './aetherChernobog';
import type { VoraxisStateSnapshot } from './voraxisTitan';

export const TITAN_ENCOUNTER_SAVE_KEY = 'dd2_titan_encounter_v1';

export type TitanEncounterStage =
  | 'dormant'
  | 'chernobog_awakening'
  | 'voraxis_detection'
  | 'titan_approach'
  | 'first_contact'
  | 'standoff'
  | 'opening_clash'
  | 'initial_separation'
  | 'territorial_confrontation'
  | 'escalation'
  | 'adaptive_combat'
  | 'major_confrontation'
  | 'final_phase'
  | 'resolved';

export type TitanFightStage =
  | 'none'
  | 'stage_01_opening_clash'
  | 'stage_02_initial_separation'
  | 'stage_03_territorial_confrontation'
  | 'stage_04_escalation'
  | 'stage_05_adaptive_combat'
  | 'stage_06_environmental_confrontation'
  | 'stage_07_blood_moon_intensification'
  | 'stage_08_voraxis_guardian_response'
  | 'stage_09_chernobog_primordial_response'
  | 'stage_10_major_confrontation'
  | 'stage_11_final_encounter_phase'
  | 'stage_12_dynamic_resolution';

export type TitanEncounterConclusion =
  | 'STALEMATE'
  | 'WITHDRAW'
  | 'VORAXIS_WIN'
  | 'VORAXIS_RETREAT'
  | 'CHERNOBOG_WIN'
  | 'CHERNOBOG_RETREAT'
  | 'CONTINUE_FIGHT'
  | 'BOTH_DIE'
  | 'BOTH_RETREAT';

export type TitanEncounterOutcome = 'none' | TitanEncounterConclusion;

export type TitanEntityCondition = 'dormant' | 'active' | 'retreating' | 'defeated' | 'dead';

export const TITAN_CONCLUSIONS: readonly TitanEncounterConclusion[] = [
  'STALEMATE',
  'WITHDRAW',
  'VORAXIS_WIN',
  'VORAXIS_RETREAT',
  'CHERNOBOG_WIN',
  'CHERNOBOG_RETREAT',
  'CONTINUE_FIGHT',
  'BOTH_DIE',
  'BOTH_RETREAT',
] as const;

export const TITAN_CONCLUSION_LABELS: Record<TitanEncounterConclusion, string> = {
  STALEMATE: 'STALEMATE',
  WITHDRAW: 'WITHDRAW',
  VORAXIS_WIN: 'VORAXIS WIN',
  VORAXIS_RETREAT: 'VORAXIS RETREAT',
  CHERNOBOG_WIN: 'CHERNOBOG WIN',
  CHERNOBOG_RETREAT: 'CHERNOBOG RETREAT',
  CONTINUE_FIGHT: 'CONTINUE FIGHT',
  BOTH_DIE: 'BOTH DIE',
  BOTH_RETREAT: 'BOTH RETREAT',
};

export type BloodMoonCinematicShotId =
  | 'blood_moon_rise'
  | 'chernobog_awakening'
  | 'voraxis_detection'
  | 'titan_approach'
  | 'first_contact'
  | 'opening_clash'
  | 'fight_escalation'
  | 'blood_moon_climax'
  | 'moonset'
  | 'morning_aftermath';

export const CONCLUSION_CINEMATIC_SHOTS: Record<TitanEncounterConclusion, BloodMoonCinematicShotId> = {
  STALEMATE: 'first_contact',
  WITHDRAW: 'moonset',
  VORAXIS_WIN: 'blood_moon_climax',
  VORAXIS_RETREAT: 'voraxis_detection',
  CHERNOBOG_WIN: 'chernobog_awakening',
  CHERNOBOG_RETREAT: 'titan_approach',
  CONTINUE_FIGHT: 'fight_escalation',
  BOTH_DIE: 'morning_aftermath',
  BOTH_RETREAT: 'moonset',
};

export type EncounterSoundtrackCue =
  | 'idle'
  | 'first_contact'
  | 'opening_clash'
  | 'escalation'
  | 'major_confrontation'
  | 'climax'
  | 'moonset_fade';

export interface CinematicShotFrame {
  id: BloodMoonCinematicShotId;
  conclusion?: TitanEncounterConclusion;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  suggestedDurationSec: number;
}

export interface TitanEnvironmentalReactions {
  cavernVibration: number; // 0..1
  cavernCrimsonGlow: number; // 0..1
  groundDustIntensity: number; // 0..1
  foliageWindBoost: number; // 0..2.2
  waterWaveBoost: number; // 0..1.5
  cloudCrimsonBoost: number; // 0..0.6
  crimsonScatterBoost: number; // 0..0.55
  wildlifeFleeRadiusM: number; // 0..420
  aerialScatterIntensity: number; // 0..1
  audioSilenceDip: number; // 0..0.65 (brief hush on first visual contact)
  musicIntensity: number; // 0..1
  soundtrackCue: EncounterSoundtrackCue;
}

export interface EncounterHistoryEntry {
  encounterNumber: number;
  outcome: TitanEncounterOutcome;
  outcomeLabel: string;
  chernobogCondition: TitanEntityCondition;
  voraxisCondition: TitanEntityCondition;
  chernobogFinalPos: [number, number, number];
  voraxisFinalPos: [number, number, number];
  reason: string;
  peakStage: string;
  cycleNumber: number;
  durationSec: number;
}

export const TITAN_ENCOUNTER_13_STAGE_LABELS: Record<number, string> = {
  0: 'Dormant',
  1: 'Stage 1 — First Contact',
  2: 'Stage 2 — Recognition',
  3: 'Stage 3 — Initial Confrontation',
  4: 'Stage 4 — Territorial Conflict',
  5: 'Stage 5 — Guardian Response',
  6: 'Stage 6 — Crimson Escalation',
  7: 'Stage 7 — Ecosystem Crisis',
  8: 'Stage 8 — Adaptive Encounter',
  9: 'Stage 9 — Blood Moon Surge',
  10: 'Stage 10 — Guardian Overload',
  11: 'Stage 11 — Primordial Awakening',
  12: 'Stage 12 — Final Confrontation',
  13: 'Stage 13 — Dynamic Resolution',
};

export interface ConclusionEvaluationInput {
  chEnergyPct: number; // 0..1
  vxHealthPct: number; // 0..1
  vxEnergyPct: number; // 0..1
  chAwakened: boolean;
  vxAwakened: boolean;
  chSuppressed: boolean;
  chRetreating: boolean;
  vxRetreating: boolean;
  isClashing: boolean;
  distM: number;
  encounterElapsedSec: number;
  momentumBalance: number; // -1 (Chernobog favored) .. +1 (Voraxis favored)
}

export interface ConclusionEvaluationResult {
  conclusion: TitanEncounterConclusion;
  terminal: boolean;
  chernobogCondition: TitanEntityCondition;
  voraxisCondition: TitanEntityCondition;
  permanentlyDead: boolean;
  reason: string;
}

/**
 * Pure deterministic conclusion evaluator — ZERO randomness, ZERO predetermined winner.
 * Derives exactly one of the NINE conclusions strictly from live simulation state.
 */
export function evaluateDynamicConclusion(
  input: ConclusionEvaluationInput
): ConclusionEvaluationResult {
  const chEnergy = clamp01(input.chEnergyPct);
  const vxHealth = clamp01(input.vxHealthPct);
  const bothActive = input.chAwakened && input.vxAwakened;

  // 1. BOTH_DIE — permanent terminal state, never auto-respawns
  if (vxHealth <= 0.05 && chEnergy <= 0.05) {
    return {
      conclusion: 'BOTH_DIE',
      terminal: true,
      chernobogCondition: 'dead',
      voraxisCondition: 'dead',
      permanentlyDead: true,
      reason: 'Both titans exhausted all vital reserves simultaneously.',
    };
  }

  // 2. VORAXIS_WIN — decisive Voraxis victory; Chernobog enters defeated state
  if ((chEnergy <= 0.05 || (input.chSuppressed && vxHealth > 0.2)) && vxHealth > 0.05) {
    return {
      conclusion: 'VORAXIS_WIN',
      terminal: true,
      chernobogCondition: 'defeated',
      voraxisCondition: input.vxRetreating ? 'retreating' : 'active',
      permanentlyDead: false,
      reason: input.chSuppressed
        ? 'Voraxis suppressed Chernobog into a defeated state.'
        : 'Chernobog Cherenkov reserves collapsed while Voraxis endured.',
    };
  }

  // 3. CHERNOBOG_WIN — decisive Chernobog victory; Voraxis enters defeated state
  if (vxHealth <= 0.05 && chEnergy > 0.05) {
    return {
      conclusion: 'CHERNOBOG_WIN',
      terminal: true,
      chernobogCondition: input.chRetreating ? 'retreating' : 'active',
      voraxisCondition: 'defeated',
      permanentlyDead: false,
      reason: 'Voraxis vitality collapsed while Chernobog maintained active output.',
    };
  }

  // 4. BOTH_RETREAT — both independently disengage to separate locations
  if (input.chRetreating && input.vxRetreating) {
    return {
      conclusion: 'BOTH_RETREAT',
      terminal: true,
      chernobogCondition: 'retreating',
      voraxisCondition: 'retreating',
      permanentlyDead: false,
      reason: 'Both titans independently disengaged toward separate territories.',
    };
  }

  // 5. VORAXIS_RETREAT — Voraxis disengages while Chernobog remains active
  if (input.vxRetreating && !input.chRetreating) {
    return {
      conclusion: 'VORAXIS_RETREAT',
      terminal: true,
      chernobogCondition: input.chAwakened ? 'active' : 'dormant',
      voraxisCondition: 'retreating',
      permanentlyDead: false,
      reason: 'Voraxis independently disengaged while Chernobog remained active.',
    };
  }

  // 6. CHERNOBOG_RETREAT — Chernobog disengages while Voraxis remains active
  if (input.chRetreating && !input.vxRetreating) {
    return {
      conclusion: 'CHERNOBOG_RETREAT',
      terminal: true,
      chernobogCondition: 'retreating',
      voraxisCondition: input.vxAwakened ? 'active' : 'dormant',
      permanentlyDead: false,
      reason: 'Chernobog independently disengaged while Voraxis remained active.',
    };
  }

  // 7. WITHDRAW — clean non-winning separation preserving both active states & positions
  if (!input.isClashing && bothActive && input.distM >= 460 && input.encounterElapsedSec >= 45) {
    return {
      conclusion: 'WITHDRAW',
      terminal: true,
      chernobogCondition: 'active',
      voraxisCondition: 'active',
      permanentlyDead: false,
      reason: 'Encounter ended without a winner as both titans separated beyond engagement range.',
    };
  }

  // 8. STALEMATE — prolonged balanced deadlock where neither holds decisive advantage
  if (
    bothActive &&
    input.encounterElapsedSec >= 180 &&
    Math.abs(input.momentumBalance) <= 0.14 &&
    vxHealth >= 0.35 &&
    chEnergy >= 0.35
  ) {
    return {
      conclusion: 'STALEMATE',
      terminal: true,
      chernobogCondition: 'active',
      voraxisCondition: 'active',
      permanentlyDead: false,
      reason: 'Neither titan achieved a decisive advantage; confrontation stabilized temporarily.',
    };
  }

  // 9. CONTINUE_FIGHT — active encounter continues across moonset & future cycles
  return {
    conclusion: 'CONTINUE_FIGHT',
    terminal: false,
    chernobogCondition: input.chAwakened ? 'active' : 'dormant',
    voraxisCondition: input.vxAwakened ? 'active' : 'dormant',
    permanentlyDead: false,
    reason: 'Encounter remains actively contested with no decisive conclusion yet.',
  };
}

export interface TitanEncounterTelemetry {
  stage: TitanEncounterStage;
  fightStage: TitanFightStage;
  encounterStageIndex: number; // 0..13
  encounterStageLabel: string;
  outcome: TitanEncounterOutcome;
  outcomeLabel: string;
  chernobogCondition: TitanEntityCondition;
  voraxisCondition: TitanEntityCondition;
  permanentlyDead: boolean;
  conclusionReason: string;
  intensity: number; // 0..1
  momentumBalance: number; // -1 (Chernobog favored) .. +1 (Voraxis favored)
  interTitanDistanceM: number;
  chernobogPos: [number, number, number];
  chernobogAwakened: boolean;
  chernobogState: string;
  chernobogEnergyPct: number;
  voraxisPos: [number, number, number];
  voraxisAwakened: boolean;
  voraxisState: string;
  voraxisHealthPct: number;
  voraxisEnergyPct: number;
  disturbanceLevel: number; // 0..1
  persistedBeyondMoonset: boolean;
  encounterNumber: number;
  encounterElapsedSec: number;
  encounterHistory: EncounterHistoryEntry[];
  recommendedCinematicShot: BloodMoonCinematicShotId | null;
  recommendedConclusionShot: TitanEncounterConclusion | null;
  activeCinematicShot: BloodMoonCinematicShotId | null;
  soundtrackCue: EncounterSoundtrackCue;
}

export interface TitanEncounterSerializedState {
  version: 1;
  stage: TitanEncounterStage;
  fightStage: TitanFightStage;
  outcome: TitanEncounterOutcome;
  chernobogCondition?: TitanEntityCondition;
  voraxisCondition?: TitanEntityCondition;
  permanentlyDead?: boolean;
  conclusionReason?: string;
  intensity: number;
  momentumBalance: number;
  encounterNumber: number;
  encounterElapsedSec: number;
  persistedBeyondMoonset: boolean;
  encounterHistory?: EncounterHistoryEntry[];
  lastRecordedEncounterNumber?: number;
  lastSavedAt: string;
  chernobogSnapshot?: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    awakened: boolean;
    behaviorState: string;
    cherenkovOutputPct: number;
  };
  voraxisSnapshot?: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    awakened: boolean;
    behaviorState: string;
    health: number;
    energy: number;
    duelPhase: string;
  };
}

export interface TitanEncounterSyncPayload {
  stage: TitanEncounterStage;
  fightStage: TitanFightStage;
  outcome: TitanEncounterOutcome;
  chernobogCondition?: TitanEntityCondition;
  voraxisCondition?: TitanEntityCondition;
  permanentlyDead?: boolean;
  conclusionReason?: string;
  intensity: number;
  momentumBalance: number;
  encounterNumber: number;
  chernobogAwakened: boolean;
  voraxisAwakened: boolean;
  chernobogPos: [number, number, number];
  voraxisPos: [number, number, number];
  lastTickMs?: number;
}

export interface TitanEncounterStepInput {
  dt: number;
  bloodMoon: BloodMoonStepOutput;
  chernobog: ChernobogStateSnapshot;
  voraxis: VoraxisStateSnapshot;
  apocalypseIntensityLevel?: 1 | 2 | 3 | 4 | 5;
  ecosystemStability?: number;
}

export interface TitanEncounterStepOutput {
  telemetry: TitanEncounterTelemetry;
  reactions: TitanEnvironmentalReactions;
  newlyEnteredStage: TitanEncounterStage | null;
  newlyRecommendedShot: BloodMoonCinematicShotId | null;
  shouldPersistSnapshot: boolean;
}

const SHOT_LABELS: Record<BloodMoonCinematicShotId, string> = {
  blood_moon_rise: 'Blood Moon Rise',
  chernobog_awakening: 'Chernobog Awakening',
  voraxis_detection: 'Voraxis Detection',
  titan_approach: 'Titan Approach',
  first_contact: 'First Visual Contact',
  opening_clash: 'Opening Clash',
  fight_escalation: 'Fight Escalation',
  blood_moon_climax: 'Blood Moon Climax',
  moonset: 'Moonset Descent',
  morning_aftermath: 'Morning Aftermath',
};

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function normalizeOutcome(raw: unknown): TitanEncounterOutcome {
  if (typeof raw !== 'string') return 'none';
  if (raw === 'none') return 'none';
  if ((TITAN_CONCLUSIONS as readonly string[]).includes(raw)) {
    return raw as TitanEncounterConclusion;
  }
  return 'none';
}

function normalizeCondition(raw: unknown): TitanEntityCondition | null {
  if (
    raw === 'dormant' ||
    raw === 'active' ||
    raw === 'retreating' ||
    raw === 'defeated' ||
    raw === 'dead'
  ) {
    return raw;
  }
  return null;
}

/**
 * Computes terrain-safe, non-clipping framing for each of the 10 optional cinematic shots.
 * Uses real live entity world positions — never teleports or freezes either titan.
 */
export function computeCinematicShotFrame(
  shotId: BloodMoonCinematicShotId,
  chernobogPos: [number, number, number],
  voraxisPos: [number, number, number],
  moonDir: [number, number, number],
  elapsedSec: number
): CinematicShotFrame {
  const cx = chernobogPos[0];
  const cy = chernobogPos[1];
  const cz = chernobogPos[2];
  const vx = voraxisPos[0];
  const vy = voraxisPos[1];
  const vz = voraxisPos[2];
  const midX = (cx + vx) * 0.5;
  const midY = (cy + vy) * 0.5;
  const midZ = (cz + vz) * 0.5;
  const sep = Math.max(48, Math.hypot(cx - vx, cy - vy, cz - vz));
  const slowPan = Math.sin(elapsedSec * 0.14);

  switch (shotId) {
    case 'blood_moon_rise':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [-48 + slowPan * 22, 118, 96],
        lookAt: [moonDir[0] * 320, Math.max(85, moonDir[1] * 260 + 48), moonDir[2] * 320],
        fov: 52,
        suggestedDurationSec: 8,
      };
    case 'chernobog_awakening':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [cx + 96 + slowPan * 18, Math.max(cy + 26, -372), cz + 112],
        lookAt: [cx, cy + 16, cz],
        fov: 56,
        suggestedDurationSec: 7.5,
      };
    case 'voraxis_detection':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [vx + 135 + slowPan * 24, Math.max(vy + 46, 52), vz + 148],
        lookAt: [vx, vy + 22, vz],
        fov: 54,
        suggestedDurationSec: 7,
      };
    case 'titan_approach': {
      const dist = Math.min(340, Math.max(150, sep * 0.95));
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [midX + dist * 0.65, Math.max(midY + 68, 128), midZ + dist * 0.72],
        lookAt: [midX, Math.max(midY, 45), midZ],
        fov: 55,
        suggestedDurationSec: 8,
      };
    }
    case 'first_contact': {
      const dist = Math.min(280, Math.max(132, sep * 1.15));
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [midX + dist * 0.78, Math.max(midY + 42, 138), midZ + dist * 0.56],
        lookAt: [midX, Math.max(midY + 8, 62), midZ],
        fov: 52,
        suggestedDurationSec: 7.5,
      };
    }
    case 'opening_clash':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [midX - 118 + slowPan * 26, Math.max(midY + 54, 152), midZ + 128],
        lookAt: [midX, Math.max(midY + 12, 85), midZ],
        fov: 58,
        suggestedDurationSec: 6.5,
      };
    case 'fight_escalation':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [midX + 144 + slowPan * 36, Math.max(midY + 76, 178), midZ + 104],
        lookAt: [midX, Math.max(midY + 18, 110), midZ],
        fov: 60,
        suggestedDurationSec: 7,
      };
    case 'blood_moon_climax':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [midX - 172, Math.max(midY + 92, 188), midZ + 168],
        lookAt: [midX + moonDir[0] * 40, Math.max(midY + 26, 128), midZ + moonDir[2] * 40],
        fov: 62,
        suggestedDurationSec: 9,
      };
    case 'moonset':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [44, 132, 112],
        lookAt: [moonDir[0] * 280, Math.max(24, moonDir[1] * 220 + 28), moonDir[2] * 280],
        fov: 52,
        suggestedDurationSec: 7.5,
      };
    case 'morning_aftermath':
      return {
        id: shotId,
        label: SHOT_LABELS[shotId],
        position: [-78 + slowPan * 18, 134, 86],
        lookAt: [midX * 0.4, Math.max(48, Math.min(120, midY * 0.5)), midZ * 0.4],
        fov: 54,
        suggestedDurationSec: 8,
      };
  }
}

/**
 * Computes a distinct, terrain-safe optional cinematic presentation frame for EACH of the 9 conclusions.
 * Uses live titan positions & moon direction — never forces a cutscene or pauses gameplay.
 */
export function computeConclusionCinematicFrame(
  conclusion: TitanEncounterConclusion,
  chernobogPos: [number, number, number],
  voraxisPos: [number, number, number],
  moonDir: [number, number, number],
  elapsedSec: number
): CinematicShotFrame {
  const cx = chernobogPos[0];
  const cy = chernobogPos[1];
  const cz = chernobogPos[2];
  const vx = voraxisPos[0];
  const vy = voraxisPos[1];
  const vz = voraxisPos[2];
  const midX = (cx + vx) * 0.5;
  const midY = (cy + vy) * 0.5;
  const midZ = (cz + vz) * 0.5;
  const sep = Math.max(60, Math.hypot(cx - vx, cy - vy, cz - vz));
  const pan = Math.sin(elapsedSec * 0.12);
  const mappedShot = CONCLUSION_CINEMATIC_SHOTS[conclusion];

  switch (conclusion) {
    case 'STALEMATE':
      return {
        id: mappedShot,
        conclusion,
        label: 'STALEMATE — Balanced Standoff',
        position: [midX + sep * 0.62 + pan * 20, Math.max(midY + 62, 148), midZ + sep * 0.52],
        lookAt: [midX, Math.max(midY + 12, 72), midZ],
        fov: 50,
        suggestedDurationSec: 8.5,
      };
    case 'WITHDRAW':
      return {
        id: mappedShot,
        conclusion,
        label: 'WITHDRAW — Silent Separation',
        position: [midX - 180 + pan * 16, Math.max(midY + 118, 194), midZ + 210],
        lookAt: [midX + moonDir[0] * 30, Math.max(midY + 18, 86), midZ + moonDir[2] * 30],
        fov: 57,
        suggestedDurationSec: 8,
      };
    case 'VORAXIS_WIN':
      return {
        id: mappedShot,
        conclusion,
        label: 'VORAXIS WIN — Guardian Dominance',
        position: [vx + 118 + pan * 22, Math.max(vy + 42, 134), vz + 142],
        lookAt: [lerp(vx, cx, 0.25), Math.max(vy + 16, 88), lerp(vz, cz, 0.25)],
        fov: 54,
        suggestedDurationSec: 9,
      };
    case 'VORAXIS_RETREAT':
      return {
        id: mappedShot,
        conclusion,
        label: 'VORAXIS RETREAT — Deep Withdrawal',
        position: [vx - 146 + pan * 18, Math.max(vy + 74, 156), vz + 164],
        lookAt: [vx, Math.max(vy + 14, 70), vz],
        fov: 55,
        suggestedDurationSec: 7.5,
      };
    case 'CHERNOBOG_WIN':
      return {
        id: mappedShot,
        conclusion,
        label: 'CHERNOBOG WIN — Primordial Supremacy',
        position: [cx - 112 + pan * 20, Math.max(cy + 38, 136), cz + 132],
        lookAt: [lerp(cx, vx, 0.22), Math.max(cy + 20, 92), lerp(cz, vz, 0.22)],
        fov: 53,
        suggestedDurationSec: 9,
      };
    case 'CHERNOBOG_RETREAT':
      return {
        id: mappedShot,
        conclusion,
        label: 'CHERNOBOG RETREAT — Conduit Descent',
        position: [cx + 128 + pan * 16, Math.max(cy + 58, 140), cz + 124],
        lookAt: [cx, Math.max(cy + 8, 56), cz],
        fov: 56,
        suggestedDurationSec: 7.5,
      };
    case 'CONTINUE_FIGHT':
      return {
        id: mappedShot,
        conclusion,
        label: 'CONTINUE FIGHT — Unresolved Fury',
        position: [midX + 152 + pan * 34, Math.max(midY + 84, 182), midZ + 116],
        lookAt: [midX, Math.max(midY + 22, 118), midZ],
        fov: 61,
        suggestedDurationSec: 7,
      };
    case 'BOTH_DIE':
      return {
        id: mappedShot,
        conclusion,
        label: 'BOTH DIE — Monumental Stillness',
        position: [midX - 210 + pan * 10, Math.max(midY + 138, 212), midZ + 220],
        lookAt: [midX, Math.max(midY + 4, 48), midZ],
        fov: 48,
        suggestedDurationSec: 11,
      };
    case 'BOTH_RETREAT':
      return {
        id: mappedShot,
        conclusion,
        label: 'BOTH RETREAT — Divergent Paths',
        position: [midX + 42 + pan * 26, Math.max(midY + 156, 224), midZ + 244],
        lookAt: [midX, Math.max(midY + 14, 74), midZ],
        fov: 64,
        suggestedDurationSec: 8.5,
      };
  }
}

export class TitanEncounterDirector {
  public stage: TitanEncounterStage = 'dormant';
  public fightStage: TitanFightStage = 'none';
  public outcome: TitanEncounterOutcome = 'none';
  public chernobogCondition: TitanEntityCondition = 'dormant';
  public voraxisCondition: TitanEntityCondition = 'dormant';
  public permanentlyDead = false;
  public conclusionReason = '';
  public intensity = 0;
  public momentumBalance = 0; // -1 Chernobog favored .. +1 Voraxis favored
  public encounterNumber = 0;
  public encounterElapsedSec = 0;
  public persistedBeyondMoonset = false;
  public activeCinematicShot: BloodMoonCinematicShotId | null = null;
  public activeConclusionCinematic: TitanEncounterConclusion | null = null;
  public activeCinematicRemainingSec = 0;

  private lastPhase: BloodMoonPhase = 'SUNSET';
  private recommendedShot: BloodMoonCinematicShotId | null = null;
  private recommendedConclusionShot: TitanEncounterConclusion | null = null;
  private lastBroadcastRecommendedShot: BloodMoonCinematicShotId | null = null;
  private lastPersistedStage: TitanEncounterStage = 'dormant';
  private lastPersistedOutcome: TitanEncounterOutcome = 'none';
  private encounterHistory: EncounterHistoryEntry[] = [];
  private lastRecordedEncounterNumber = 0;
  private peakStageForEncounter = 0;
  private lastChernobogPos: [number, number, number] = [-12, -408, -568];
  private lastVoraxisPos: [number, number, number] = [0, 30, -1080];
  private pendingRestoreSnapshots: {
    chernobog?: TitanEncounterSerializedState['chernobogSnapshot'];
    voraxis?: TitanEncounterSerializedState['voraxisSnapshot'];
  } = {};

  constructor(options?: { autoLoad?: boolean }) {
    if (options?.autoLoad !== false) {
      this.loadFromStorage();
    }
  }

  public isBothDead(): boolean {
    return this.permanentlyDead || this.outcome === 'BOTH_DIE';
  }

  public isChernobogPermanentlyDead(): boolean {
    return this.isBothDead() || this.chernobogCondition === 'dead';
  }

  public isChernobogDefeated(): boolean {
    return this.chernobogCondition === 'defeated' || this.outcome === 'VORAXIS_WIN';
  }

  public isVoraxisDefeated(): boolean {
    return this.voraxisCondition === 'defeated' || this.outcome === 'CHERNOBOG_WIN';
  }

  public setActiveCinematicShot(shotId: BloodMoonCinematicShotId | null, durationSec = 7.5): void {
    this.activeConclusionCinematic = null;
    this.activeCinematicShot = shotId;
    this.activeCinematicRemainingSec = shotId ? Math.max(2, durationSec) : 0;
  }

  public setActiveConclusionCinematic(
    conclusion: TitanEncounterConclusion | null,
    durationSec = 8.5
  ): void {
    this.activeConclusionCinematic = conclusion;
    this.activeCinematicShot = conclusion ? CONCLUSION_CINEMATIC_SHOTS[conclusion] : null;
    this.activeCinematicRemainingSec = conclusion ? Math.max(2, durationSec) : 0;
  }

  public dismissCinematicShot(): void {
    this.activeCinematicShot = null;
    this.activeConclusionCinematic = null;
    this.activeCinematicRemainingSec = 0;
  }

  /** Returns saved titan positions once after reload so DamEngine can restore them without teleporting later. */
  public consumePendingRestoreSnapshots(): {
    chernobog?: TitanEncounterSerializedState['chernobogSnapshot'];
    voraxis?: TitanEncounterSerializedState['voraxisSnapshot'];
  } {
    const out = this.pendingRestoreSnapshots;
    this.pendingRestoreSnapshots = {};
    return out;
  }

  /** Authoritative multiplayer sync — idempotent, never spawns duplicates or resurrects permanently dead titans. */
  public applyServerSync(sync: TitanEncounterSyncPayload): void {
    if (!sync || typeof sync.stage !== 'string') return;
    const incomingPermanent = Boolean(sync.permanentlyDead) || sync.outcome === 'BOTH_DIE';
    if (this.permanentlyDead && !incomingPermanent) {
      // Never resurrect permanently dead titans via stale sync packets
      return;
    }
    this.stage = sync.stage;
    this.fightStage = sync.fightStage;
    this.outcome = normalizeOutcome(sync.outcome);
    const chCond = normalizeCondition(sync.chernobogCondition);
    const vxCond = normalizeCondition(sync.voraxisCondition);
    if (chCond) this.chernobogCondition = chCond;
    if (vxCond) this.voraxisCondition = vxCond;
    if (typeof sync.conclusionReason === 'string') this.conclusionReason = sync.conclusionReason;
    if (incomingPermanent) {
      this.permanentlyDead = true;
      this.outcome = 'BOTH_DIE';
      this.stage = 'resolved';
      this.fightStage = 'stage_12_dynamic_resolution';
      this.chernobogCondition = 'dead';
      this.voraxisCondition = 'dead';
    }
    if (Number.isFinite(sync.intensity)) this.intensity = clamp01(sync.intensity);
    if (Number.isFinite(sync.momentumBalance)) {
      this.momentumBalance = Math.max(-1, Math.min(1, sync.momentumBalance));
    }
    if (Number.isFinite(sync.encounterNumber)) {
      this.encounterNumber = Math.max(this.encounterNumber, Math.floor(sync.encounterNumber));
    }
    this.lastChernobogPos = sync.chernobogPos;
    this.lastVoraxisPos = sync.voraxisPos;
  }

  public step(input: TitanEncounterStepInput): TitanEncounterStepOutput {
    const dt = Math.max(0, Math.min(0.25, input.dt));
    const { bloodMoon, chernobog, voraxis } = input;
    const bmPhase = bloodMoon.telemetry.phase;
    const bmSub = bloodMoon.telemetry.subPhase;
    const bmMin = bloodMoon.telemetry.phaseMinute;

    const prevStage = this.stage;
    const prevPhase = this.lastPhase;
    this.lastPhase = bmPhase;

    if (this.activeCinematicShot || this.activeConclusionCinematic) {
      this.activeCinematicRemainingSec = Math.max(0, this.activeCinematicRemainingSec - dt);
      if (this.activeCinematicRemainingSec <= 0) {
        this.activeCinematicShot = null;
        this.activeConclusionCinematic = null;
      }
    }

    const chPos: [number, number, number] = [chernobog.x, chernobog.y, chernobog.z];
    const vxPos: [number, number, number] = [voraxis.x, voraxis.y, voraxis.z];
    this.lastChernobogPos = chPos;
    this.lastVoraxisPos = vxPos;
    const distM = Math.hypot(chPos[0] - vxPos[0], chPos[1] - vxPos[1], chPos[2] - vxPos[2]);

    const chEnergy = clamp01(chernobog.cherenkovOutputPct / 100);
    const vxHealth = clamp01(voraxis.health / 10000);
    const vxEnergy = clamp01(voraxis.energy / 1000);

    // Permanent BOTH_DIE terminal state — never resets, never auto-respawns on future Blood Moons
    if (this.permanentlyDead) {
      this.stage = 'resolved';
      this.fightStage = 'stage_12_dynamic_resolution';
      this.outcome = 'BOTH_DIE';
      this.chernobogCondition = 'dead';
      this.voraxisCondition = 'dead';
      this.intensity = 0;
      this.recommendedShot = 'morning_aftermath';
      this.recommendedConclusionShot = 'BOTH_DIE';
      this.recordHistoryOnce(bloodMoon.telemetry.cycleNumber, chPos, vxPos);
      const shouldPersistSnapshot =
        this.stage !== this.lastPersistedStage || this.outcome !== this.lastPersistedOutcome;
      if (shouldPersistSnapshot) {
        this.lastPersistedStage = this.stage;
        this.lastPersistedOutcome = this.outcome;
      }
      return {
        telemetry: this.buildTelemetry(
          13,
          distM,
          chPos,
          vxPos,
          false,
          chernobog.behaviorState,
          Math.round(chernobog.cherenkovOutputPct),
          false,
          voraxis.behaviorState,
          vxHealth,
          vxEnergy,
          bloodMoon.ecosystem.radarAnomalyStrength,
          input.apocalypseIntensityLevel,
          'idle'
        ),
        reactions: {
          cavernVibration: 0,
          cavernCrimsonGlow: bloodMoon.lighting.crimsonFactor * 0.25,
          groundDustIntensity: 0,
          foliageWindBoost: 0,
          waterWaveBoost: 0,
          cloudCrimsonBoost: 0,
          crimsonScatterBoost: 0,
          wildlifeFleeRadiusM: 0,
          aerialScatterIntensity: 0,
          audioSilenceDip: 0,
          musicIntensity: 0,
          soundtrackCue: 'idle',
        },
        newlyEnteredStage: this.stage !== prevStage ? this.stage : null,
        newlyRecommendedShot: null,
        shouldPersistSnapshot,
      };
    }

    // Pure live-state momentum balance (ZERO randomness, ZERO predetermined winner)
    const targetMomentum = Math.max(-1, Math.min(1, vxEnergy * 0.55 + vxHealth * 0.45 - chEnergy));
    this.momentumBalance = lerp(this.momentumBalance, targetMomentum, Math.min(1, dt * 0.35));

    const chActive = chernobog.awakened;
    const vxActive = voraxis.awakened;
    const bothActive = chActive && vxActive;
    const chSuppressed = Boolean(chernobog.voraxisSuppressedRetreat);
    const vxRetreating =
      voraxis.duelPhase === 'retreating' ||
      voraxis.behaviorState === 'RETREAT' ||
      voraxis.behaviorState === 'RETURNING_TO_HABITAT';
    const isClashing = voraxis.duelPhase === 'clashing' || voraxis.duelPhase === 'finisher';
    const chRetreating =
      !chSuppressed &&
      chActive &&
      (chernobog.behaviorState === 'CONDUIT_SHRUNK_TRANSIT' ||
        (this.encounterElapsedSec >= 20 &&
          !isClashing &&
          chEnergy <= 0.28 &&
          chEnergy > 0.05 &&
          (chernobog.behaviorState === 'CAVERN_PATROL' ||
            chernobog.behaviorState === 'HADAL_DORMANCY')));

    // Track persistence beyond moonset (NEVER forcibly end an active encounter at moonset or next Blood Moon)
    if (
      prevPhase === 'BLOOD_MOON' &&
      (bmPhase === 'SUNRISE' || bmPhase === 'MORNING') &&
      this.stage !== 'dormant' &&
      this.stage !== 'resolved'
    ) {
      this.persistedBeyondMoonset = true;
      this.outcome = 'CONTINUE_FIGHT';
      this.conclusionReason = 'Encounter persisted across moonset with no forced ending.';
    }

    if (this.stage !== 'dormant' && this.stage !== 'resolved') {
      this.encounterElapsedSec += dt;
    }

    // Evaluate dynamic conclusion strictly from real live simulation state
    const evalResult =
      this.stage !== 'dormant' || chActive || vxActive
        ? evaluateDynamicConclusion({
            chEnergyPct: chEnergy,
            vxHealthPct: vxHealth,
            vxEnergyPct: vxEnergy,
            chAwakened: chActive,
            vxAwakened: vxActive,
            chSuppressed,
            chRetreating,
            vxRetreating,
            isClashing,
            distM,
            encounterElapsedSec: this.encounterElapsedSec,
            momentumBalance: this.momentumBalance,
          })
        : null;

    if (evalResult && evalResult.terminal) {
      if (prevStage === 'dormant' && this.encounterNumber === 0) {
        this.encounterNumber = 1;
      } else if (prevStage === 'dormant' && (chActive || vxActive)) {
        this.encounterNumber += 1;
      }
      this.stage = 'resolved';
      this.fightStage = 'stage_12_dynamic_resolution';
      if (this.outcome === 'none' || this.outcome === 'CONTINUE_FIGHT' || evalResult.permanentlyDead) {
        this.outcome = evalResult.conclusion;
        this.chernobogCondition = evalResult.chernobogCondition;
        this.voraxisCondition = evalResult.voraxisCondition;
        this.permanentlyDead = evalResult.permanentlyDead;
        this.conclusionReason = evalResult.reason;
      }
    } else if (!chActive && !vxActive) {
      if (this.stage === 'resolved') {
        if (bmPhase === 'BLOOD_MOON' && bmMin >= 45 && bmMin < 60 && this.persistedBeyondMoonset) {
          this.persistedBeyondMoonset = false;
        }
      } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'global_environmental_disturbance') {
        this.intensity = Math.max(this.intensity, 0.18);
      } else {
        this.stage = 'dormant';
        this.fightStage = 'none';
        if (this.outcome === 'none') {
          this.chernobogCondition = 'dormant';
          this.voraxisCondition = 'dormant';
        }
      }
    } else if (chActive && !vxActive) {
      if (prevStage === 'dormant' || prevStage === 'resolved') {
        this.encounterNumber += 1;
        this.encounterElapsedSec = 0;
        this.outcome = 'CONTINUE_FIGHT';
        this.conclusionReason = 'Chernobog awakened; monitoring world response.';
        this.persistedBeyondMoonset = false;
      }
      this.chernobogCondition = 'active';
      this.voraxisCondition = this.isVoraxisDefeated() ? 'defeated' : 'dormant';
      this.stage =
        bmPhase === 'BLOOD_MOON' && bmMin >= 60 ? 'voraxis_detection' : 'chernobog_awakening';
      this.fightStage = 'none';
    } else if (bothActive) {
      if (prevStage === 'dormant' || prevStage === 'resolved') {
        this.encounterNumber += 1;
        this.encounterElapsedSec = 0;
        this.outcome = 'CONTINUE_FIGHT';
        this.conclusionReason = 'Both titans active and contesting territory.';
        this.persistedBeyondMoonset = false;
      }
      this.chernobogCondition = 'active';
      this.voraxisCondition = 'active';
      if (this.outcome === 'none') {
        this.outcome = 'CONTINUE_FIGHT';
      }
      if (isClashing) {
        if (
          voraxis.duelPhase === 'finisher' ||
          (bmPhase === 'BLOOD_MOON' && bmMin >= 110 && bmMin < 115)
        ) {
          this.stage = 'major_confrontation';
          this.fightStage = 'stage_10_major_confrontation';
        } else if (bmPhase === 'BLOOD_MOON' && bmMin >= 115) {
          this.stage = 'final_phase';
          this.fightStage = 'stage_11_final_encounter_phase';
        } else if (this.encounterElapsedSec > 48 || (bmPhase === 'BLOOD_MOON' && bmMin >= 100)) {
          this.stage = distM > 140 ? 'initial_separation' : 'escalation';
          this.fightStage =
            this.momentumBalance > 0.25
              ? 'stage_08_voraxis_guardian_response'
              : this.momentumBalance < -0.25
              ? 'stage_09_chernobog_primordial_response'
              : 'stage_04_escalation';
        } else if (this.encounterElapsedSec > 26) {
          this.stage = 'adaptive_combat';
          this.fightStage = 'stage_05_adaptive_combat';
        } else if (this.encounterElapsedSec > 16) {
          this.stage = 'territorial_confrontation';
          this.fightStage = 'stage_03_territorial_confrontation';
        } else {
          this.stage = 'opening_clash';
          this.fightStage = 'stage_01_opening_clash';
        }
      } else if (distM <= 220) {
        this.stage = distM <= 135 ? 'standoff' : 'first_contact';
        this.fightStage = 'none';
      } else if (
        voraxis.duelPhase === 'inbound' ||
        voraxis.behaviorState === 'HUNTING' ||
        voraxis.behaviorState === 'COMBAT'
      ) {
        this.stage = 'titan_approach';
        this.fightStage = 'none';
      } else {
        this.stage = 'voraxis_detection';
        this.fightStage = 'none';
      }
    }

    // Dynamic encounter intensity (0..1)
    let targetIntensity = 0;
    switch (this.stage) {
      case 'dormant':
        targetIntensity = bmPhase === 'BLOOD_MOON' ? 0.14 + bloodMoon.lighting.crimsonFactor * 0.12 : 0;
        break;
      case 'chernobog_awakening':
        targetIntensity = 0.34;
        break;
      case 'voraxis_detection':
        targetIntensity = 0.45;
        break;
      case 'titan_approach':
        targetIntensity = 0.56;
        break;
      case 'first_contact':
        targetIntensity = 0.62;
        break;
      case 'standoff':
        targetIntensity = 0.66;
        break;
      case 'opening_clash':
        targetIntensity = 0.74;
        break;
      case 'initial_separation':
        targetIntensity = 0.64;
        break;
      case 'territorial_confrontation':
        targetIntensity = 0.78;
        break;
      case 'escalation':
        targetIntensity = 0.86;
        break;
      case 'adaptive_combat':
        targetIntensity = 0.88;
        break;
      case 'major_confrontation':
        targetIntensity = 1.0;
        break;
      case 'final_phase':
        targetIntensity = 0.84;
        break;
      case 'resolved':
        targetIntensity = this.outcome === 'BOTH_DIE' ? 0 : vxRetreating || chRetreating ? 0.5 : 0.12;
        break;
    }
    this.intensity = lerp(this.intensity, targetIntensity, Math.min(1, dt * 0.9));

    // Determine optional non-intrusive cinematic recommendation
    let nextShot: BloodMoonCinematicShotId | null = null;
    if (this.stage === 'resolved' && this.outcome !== 'none') {
      nextShot = CONCLUSION_CINEMATIC_SHOTS[this.outcome];
      this.recommendedConclusionShot = this.outcome;
    } else {
      this.recommendedConclusionShot =
        this.outcome === 'CONTINUE_FIGHT' ? 'CONTINUE_FIGHT' : null;
      if (
        this.stage === 'major_confrontation' ||
        (bmPhase === 'BLOOD_MOON' && bmSub === 'blood_moon_cataclysm')
      ) {
        nextShot = 'blood_moon_climax';
      } else if (this.stage === 'escalation' || this.stage === 'adaptive_combat') {
        nextShot = 'fight_escalation';
      } else if (this.stage === 'opening_clash') {
        nextShot = 'opening_clash';
      } else if (this.stage === 'first_contact' || this.stage === 'standoff') {
        nextShot = 'first_contact';
      } else if (this.stage === 'titan_approach') {
        nextShot = 'titan_approach';
      } else if (this.stage === 'voraxis_detection') {
        nextShot = 'voraxis_detection';
      } else if (this.stage === 'chernobog_awakening') {
        nextShot = 'chernobog_awakening';
      } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'blood_moon_sets') {
        nextShot = 'moonset';
      } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'blood_moon_rising') {
        nextShot = 'blood_moon_rise';
      } else if (bmPhase === 'MORNING' && bmSub === 'titan_aftermath') {
        nextShot = 'morning_aftermath';
      }
    }
    this.recommendedShot = nextShot;

    const newlyRecommendedShot =
      nextShot && nextShot !== this.lastBroadcastRecommendedShot ? nextShot : null;
    if (newlyRecommendedShot) {
      this.lastBroadcastRecommendedShot = newlyRecommendedShot;
    }

    const newlyEnteredStage = this.stage !== prevStage ? this.stage : null;
    const shouldPersistSnapshot =
      this.stage !== this.lastPersistedStage ||
      this.outcome !== this.lastPersistedOutcome ||
      bloodMoon.ecosystem.shouldSaveTitanSnapshot;
    if (shouldPersistSnapshot) {
      this.lastPersistedStage = this.stage;
      this.lastPersistedOutcome = this.outcome;
    }

    // Soundtrack cue mapping
    let soundtrackCue: EncounterSoundtrackCue = 'idle';
    if (bmPhase === 'BLOOD_MOON' && bmSub === 'blood_moon_sets' && !isClashing) {
      soundtrackCue = 'moonset_fade';
    } else if (this.stage === 'major_confrontation') {
      soundtrackCue = 'climax';
    } else if (
      this.stage === 'escalation' ||
      this.stage === 'adaptive_combat' ||
      this.stage === 'final_phase'
    ) {
      soundtrackCue = 'major_confrontation';
    } else if (this.stage === 'territorial_confrontation' || this.stage === 'initial_separation') {
      soundtrackCue = 'escalation';
    } else if (this.stage === 'opening_clash') {
      soundtrackCue = 'opening_clash';
    } else if (this.stage === 'first_contact' || this.stage === 'standoff') {
      soundtrackCue = 'first_contact';
    } else if (this.stage === 'resolved') {
      soundtrackCue = this.outcome === 'BOTH_DIE' ? 'idle' : 'moonset_fade';
    }

    const inCavernWakeWindow =
      this.stage === 'chernobog_awakening' ||
      (bmPhase === 'BLOOD_MOON' && bmSub === 'global_environmental_disturbance');

    const reactions: TitanEnvironmentalReactions = {
      cavernVibration: inCavernWakeWindow
        ? Math.max(0.32, this.intensity * 0.85)
        : this.intensity * 0.25,
      cavernCrimsonGlow: inCavernWakeWindow
        ? clamp01(0.45 + bloodMoon.lighting.crimsonFactor * 0.55)
        : bloodMoon.lighting.crimsonFactor * 0.35,
      groundDustIntensity: clamp01(this.intensity * 0.85),
      foliageWindBoost: this.intensity * 1.9,
      waterWaveBoost: clamp01(this.intensity * 1.15),
      cloudCrimsonBoost: clamp01(this.intensity * 0.42),
      crimsonScatterBoost: clamp01(this.intensity * 0.38),
      wildlifeFleeRadiusM: this.stage === 'dormant' ? 0 : 120 + this.intensity * 300,
      aerialScatterIntensity: clamp01(this.intensity * 0.95),
      audioSilenceDip: this.stage === 'first_contact' || this.stage === 'standoff' ? 0.52 : 0,
      musicIntensity:
        soundtrackCue === 'idle'
          ? 0
          : soundtrackCue === 'moonset_fade'
          ? this.intensity * 0.32
          : clamp01(0.28 + this.intensity * 0.72),
      soundtrackCue,
    };

    // Map live simulation state to 13-stage progression label
    let encounterStageIndex = 0;
    switch (this.stage) {
      case 'dormant':
        encounterStageIndex = 0;
        break;
      case 'chernobog_awakening':
        encounterStageIndex = 1;
        break;
      case 'voraxis_detection':
        encounterStageIndex = 2;
        break;
      case 'titan_approach':
      case 'first_contact':
        encounterStageIndex = 3;
        break;
      case 'standoff':
      case 'opening_clash':
        encounterStageIndex = 4;
        break;
      case 'territorial_confrontation':
        encounterStageIndex = 5;
        break;
      case 'initial_separation':
        encounterStageIndex = 6;
        break;
      case 'adaptive_combat':
        encounterStageIndex =
          typeof input.ecosystemStability === 'number' && input.ecosystemStability < 0.52 ? 7 : 8;
        break;
      case 'escalation':
        encounterStageIndex = (input.apocalypseIntensityLevel ?? 1) >= 4 ? 9 : 6;
        break;
      case 'major_confrontation':
        encounterStageIndex =
          this.momentumBalance > 0.25 ? 10 : this.momentumBalance < -0.25 ? 11 : 9;
        break;
      case 'final_phase':
        encounterStageIndex = 12;
        break;
      case 'resolved':
        encounterStageIndex = 13;
        break;
    }
    if (encounterStageIndex > this.peakStageForEncounter && encounterStageIndex < 13) {
      this.peakStageForEncounter = encounterStageIndex;
    }
    if (this.stage === 'dormant') {
      this.peakStageForEncounter = 0;
    }

    if (this.stage === 'resolved') {
      this.recordHistoryOnce(bloodMoon.telemetry.cycleNumber, chPos, vxPos);
    }

    return {
      telemetry: this.buildTelemetry(
        encounterStageIndex,
        distM,
        chPos,
        vxPos,
        chActive,
        chernobog.behaviorState,
        Math.round(chernobog.cherenkovOutputPct),
        vxActive,
        voraxis.behaviorState,
        vxHealth,
        vxEnergy,
        bloodMoon.ecosystem.radarAnomalyStrength,
        input.apocalypseIntensityLevel,
        soundtrackCue
      ),
      reactions,
      newlyEnteredStage,
      newlyRecommendedShot,
      shouldPersistSnapshot,
    };
  }

  private recordHistoryOnce(
    cycleNumber: number,
    chPos: [number, number, number],
    vxPos: [number, number, number]
  ): void {
    if (
      this.stage !== 'resolved' ||
      this.encounterNumber <= 0 ||
      this.lastRecordedEncounterNumber === this.encounterNumber
    ) {
      return;
    }
    this.lastRecordedEncounterNumber = this.encounterNumber;
    const outcomeLabel =
      this.outcome === 'none' ? 'NONE' : TITAN_CONCLUSION_LABELS[this.outcome];
    this.encounterHistory.unshift({
      encounterNumber: this.encounterNumber,
      outcome: this.outcome,
      outcomeLabel,
      chernobogCondition: this.chernobogCondition,
      voraxisCondition: this.voraxisCondition,
      chernobogFinalPos: [Math.round(chPos[0]), Math.round(chPos[1]), Math.round(chPos[2])],
      voraxisFinalPos: [Math.round(vxPos[0]), Math.round(vxPos[1]), Math.round(vxPos[2])],
      reason: this.conclusionReason,
      peakStage: TITAN_ENCOUNTER_13_STAGE_LABELS[this.peakStageForEncounter] ?? 'Encounter',
      cycleNumber,
      durationSec: Math.round(this.encounterElapsedSec),
    });
    if (this.encounterHistory.length > 10) {
      this.encounterHistory.length = 10;
    }
    this.peakStageForEncounter = 0;
  }

  private buildTelemetry(
    encounterStageIndex: number,
    distM: number,
    chPos: [number, number, number],
    vxPos: [number, number, number],
    chActive: boolean,
    chState: string,
    chEnergyPct: number,
    vxActive: boolean,
    vxState: string,
    vxHealth: number,
    vxEnergy: number,
    radarAnomalyStrength: number,
    apocalypseIntensityLevel: 1 | 2 | 3 | 4 | 5 | undefined,
    soundtrackCue: EncounterSoundtrackCue
  ): TitanEncounterTelemetry {
    const intensityScale = apocalypseIntensityLevel
      ? 0.92 + apocalypseIntensityLevel * 0.03
      : 1;
    return {
      stage: this.stage,
      fightStage: this.fightStage,
      encounterStageIndex,
      encounterStageLabel: TITAN_ENCOUNTER_13_STAGE_LABELS[encounterStageIndex] ?? 'Dormant',
      outcome: this.outcome,
      outcomeLabel: this.outcome === 'none' ? 'None' : TITAN_CONCLUSION_LABELS[this.outcome],
      chernobogCondition: this.chernobogCondition,
      voraxisCondition: this.voraxisCondition,
      permanentlyDead: this.permanentlyDead,
      conclusionReason: this.conclusionReason,
      intensity: Number(clamp01(this.intensity * intensityScale).toFixed(3)),
      momentumBalance: Number(this.momentumBalance.toFixed(3)),
      interTitanDistanceM: Math.round(distM),
      chernobogPos: [Math.round(chPos[0]), Math.round(chPos[1]), Math.round(chPos[2])],
      chernobogAwakened: chActive,
      chernobogState: chState,
      chernobogEnergyPct: chEnergyPct,
      voraxisPos: [Math.round(vxPos[0]), Math.round(vxPos[1]), Math.round(vxPos[2])],
      voraxisAwakened: vxActive,
      voraxisState: vxState,
      voraxisHealthPct: Math.round(vxHealth * 100),
      voraxisEnergyPct: Math.round(vxEnergy * 100),
      disturbanceLevel: Number(clamp01(Math.max(radarAnomalyStrength, this.intensity)).toFixed(2)),
      persistedBeyondMoonset: this.persistedBeyondMoonset,
      encounterNumber: this.encounterNumber,
      encounterElapsedSec: Math.round(this.encounterElapsedSec),
      encounterHistory: this.encounterHistory.map((h) => ({ ...h })),
      recommendedCinematicShot: this.recommendedShot,
      recommendedConclusionShot: this.recommendedConclusionShot,
      activeCinematicShot: this.activeCinematicShot,
      soundtrackCue,
    };
  }

  public serialize(
    chernobog?: ChernobogStateSnapshot,
    voraxis?: VoraxisStateSnapshot
  ): TitanEncounterSerializedState {
    return {
      version: 1,
      stage: this.stage,
      fightStage: this.fightStage,
      outcome: this.outcome,
      chernobogCondition: this.chernobogCondition,
      voraxisCondition: this.voraxisCondition,
      permanentlyDead: this.permanentlyDead,
      conclusionReason: this.conclusionReason,
      intensity: this.intensity,
      momentumBalance: this.momentumBalance,
      encounterNumber: this.encounterNumber,
      encounterElapsedSec: this.encounterElapsedSec,
      persistedBeyondMoonset: this.persistedBeyondMoonset,
      encounterHistory: this.encounterHistory.map((h) => ({ ...h })),
      lastRecordedEncounterNumber: this.lastRecordedEncounterNumber,
      lastSavedAt: new Date().toISOString(),
      chernobogSnapshot: chernobog
        ? {
            x: chernobog.x,
            y: chernobog.y,
            z: chernobog.z,
            yaw: chernobog.yaw,
            awakened: this.permanentlyDead ? false : chernobog.awakened,
            behaviorState: chernobog.behaviorState,
            cherenkovOutputPct: chernobog.cherenkovOutputPct,
          }
        : undefined,
      voraxisSnapshot: voraxis
        ? {
            x: voraxis.x,
            y: voraxis.y,
            z: voraxis.z,
            yaw: voraxis.yaw,
            awakened: this.permanentlyDead ? false : voraxis.awakened,
            behaviorState: voraxis.behaviorState,
            health: voraxis.health,
            energy: voraxis.energy,
            duelPhase: voraxis.duelPhase,
          }
        : undefined,
    };
  }

  public deserialize(raw: Partial<TitanEncounterSerializedState> | null | undefined): boolean {
    if (!raw || raw.version !== 1) return false;
    if (typeof raw.stage === 'string') this.stage = raw.stage as TitanEncounterStage;
    if (typeof raw.fightStage === 'string') this.fightStage = raw.fightStage as TitanFightStage;
    this.outcome = normalizeOutcome(raw.outcome);
    const chCond = normalizeCondition(raw.chernobogCondition);
    const vxCond = normalizeCondition(raw.voraxisCondition);
    if (chCond) this.chernobogCondition = chCond;
    if (vxCond) this.voraxisCondition = vxCond;
    if (typeof raw.conclusionReason === 'string') this.conclusionReason = raw.conclusionReason;
    if (raw.permanentlyDead === true || this.outcome === 'BOTH_DIE') {
      this.permanentlyDead = true;
      this.outcome = 'BOTH_DIE';
      this.stage = 'resolved';
      this.fightStage = 'stage_12_dynamic_resolution';
      this.chernobogCondition = 'dead';
      this.voraxisCondition = 'dead';
    }
    if (typeof raw.intensity === 'number' && Number.isFinite(raw.intensity)) {
      this.intensity = clamp01(raw.intensity);
    }
    if (typeof raw.momentumBalance === 'number' && Number.isFinite(raw.momentumBalance)) {
      this.momentumBalance = Math.max(-1, Math.min(1, raw.momentumBalance));
    }
    if (typeof raw.encounterNumber === 'number' && Number.isFinite(raw.encounterNumber)) {
      this.encounterNumber = Math.max(0, Math.floor(raw.encounterNumber));
    }
    if (typeof raw.encounterElapsedSec === 'number' && Number.isFinite(raw.encounterElapsedSec)) {
      this.encounterElapsedSec = Math.max(0, raw.encounterElapsedSec);
    }
    if (typeof raw.persistedBeyondMoonset === 'boolean') {
      this.persistedBeyondMoonset = raw.persistedBeyondMoonset;
    }
    if (Array.isArray(raw.encounterHistory)) {
      this.encounterHistory = raw.encounterHistory.slice(0, 10).map((h) => ({ ...h }));
    }
    if (
      typeof raw.lastRecordedEncounterNumber === 'number' &&
      Number.isFinite(raw.lastRecordedEncounterNumber)
    ) {
      this.lastRecordedEncounterNumber = Math.max(0, Math.floor(raw.lastRecordedEncounterNumber));
    }
    if (raw.chernobogSnapshot || raw.voraxisSnapshot) {
      this.pendingRestoreSnapshots = {
        chernobog: raw.chernobogSnapshot,
        voraxis: raw.voraxisSnapshot,
      };
    }
    this.lastPersistedStage = this.stage;
    this.lastPersistedOutcome = this.outcome;
    return true;
  }

  public saveToStorage(
    chernobog?: ChernobogStateSnapshot,
    voraxis?: VoraxisStateSnapshot
  ): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        TITAN_ENCOUNTER_SAVE_KEY,
        JSON.stringify(this.serialize(chernobog, voraxis))
      );
    } catch {
      // Non-fatal in private browsing / quota limits
    }
  }

  public loadFromStorage(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    try {
      const raw = window.localStorage.getItem(TITAN_ENCOUNTER_SAVE_KEY);
      if (!raw) return false;
      return this.deserialize(JSON.parse(raw) as Partial<TitanEncounterSerializedState>);
    } catch {
      return false;
    }
  }

  public toSyncPayload(): TitanEncounterSyncPayload {
    return {
      stage: this.stage,
      fightStage: this.fightStage,
      outcome: this.outcome,
      chernobogCondition: this.chernobogCondition,
      voraxisCondition: this.voraxisCondition,
      permanentlyDead: this.permanentlyDead,
      conclusionReason: this.conclusionReason,
      intensity: Number(this.intensity.toFixed(3)),
      momentumBalance: Number(this.momentumBalance.toFixed(3)),
      encounterNumber: this.encounterNumber,
      chernobogAwakened:
        !this.permanentlyDead && this.stage !== 'dormant' && this.stage !== 'resolved',
      voraxisAwakened:
        !this.permanentlyDead &&
        this.stage !== 'dormant' &&
        this.stage !== 'resolved' &&
        this.stage !== 'chernobog_awakening',
      chernobogPos: [...this.lastChernobogPos],
      voraxisPos: [...this.lastVoraxisPos],
      lastTickMs: Date.now(),
    };
  }
}
