/**
 * DAM DISASTER 2 — THE BLOOD MOON APOCALYPSE (PART 2A & 2B)
 * Centralized Titan Encounter Director:
 * - Single authoritative coordinator for the existing Aether-Chernobog and Voraxis entities.
 * - Does NOT duplicate titan models, rigs, animations, or AI controllers.
 * - Coordinates progression, environmental reactions, facility radar telemetry,
 *   optional non-intrusive cinematic camera shots, adaptive soundtrack cues,
 *   persistence, and multiplayer synchronization.
 * - ZERO missions, quests, research objectives, collectibles, or forced player participation.
 * - Encounters are NEVER forcibly ended at moonset or reset by the next Blood Moon or 24h milestone.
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

export type TitanEncounterOutcome =
  | 'none'
  | 'continuing'
  | 'chernobog_prevails'
  | 'voraxis_prevails'
  | 'both_disengage'
  | 'stalemate';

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

export interface TitanEncounterTelemetry {
  stage: TitanEncounterStage;
  fightStage: TitanFightStage;
  outcome: TitanEncounterOutcome;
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
  recommendedCinematicShot: BloodMoonCinematicShotId | null;
  activeCinematicShot: BloodMoonCinematicShotId | null;
  soundtrackCue: EncounterSoundtrackCue;
}

export interface TitanEncounterSerializedState {
  version: 1;
  stage: TitanEncounterStage;
  fightStage: TitanFightStage;
  outcome: TitanEncounterOutcome;
  intensity: number;
  momentumBalance: number;
  encounterNumber: number;
  encounterElapsedSec: number;
  persistedBeyondMoonset: boolean;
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

export class TitanEncounterDirector {
  public stage: TitanEncounterStage = 'dormant';
  public fightStage: TitanFightStage = 'none';
  public outcome: TitanEncounterOutcome = 'none';
  public intensity = 0;
  public momentumBalance = 0; // -1 Chernobog favored .. +1 Voraxis favored
  public encounterNumber = 0;
  public encounterElapsedSec = 0;
  public persistedBeyondMoonset = false;
  public activeCinematicShot: BloodMoonCinematicShotId | null = null;
  public activeCinematicRemainingSec = 0;

  private lastPhase: BloodMoonPhase = 'SUNSET';
  private recommendedShot: BloodMoonCinematicShotId | null = null;
  private lastBroadcastRecommendedShot: BloodMoonCinematicShotId | null = null;
  private lastPersistedStage: TitanEncounterStage = 'dormant';
  private dynamicOutcomeSeed = 0.5;
  private lastChernobogPos: [number, number, number] = [-12, -408, -568];
  private lastVoraxisPos: [number, number, number] = [0, 30, -1080];
  private pendingRestoreSnapshots: {
    chernobog?: TitanEncounterSerializedState['chernobogSnapshot'];
    voraxis?: TitanEncounterSerializedState['voraxisSnapshot'];
  } = {};

  constructor(options?: { autoLoad?: boolean; outcomeSeed?: number }) {
    if (typeof options?.outcomeSeed === 'number' && Number.isFinite(options.outcomeSeed)) {
      this.dynamicOutcomeSeed = clamp01(options.outcomeSeed);
    } else {
      // Deterministic-per-session pseudo-random bias so encounters never have a fixed forced winner
      this.dynamicOutcomeSeed = Math.random();
    }
    if (options?.autoLoad !== false) {
      this.loadFromStorage();
    }
  }

  public setActiveCinematicShot(shotId: BloodMoonCinematicShotId | null, durationSec = 7.5): void {
    this.activeCinematicShot = shotId;
    this.activeCinematicRemainingSec = shotId ? Math.max(2, durationSec) : 0;
  }

  public dismissCinematicShot(): void {
    this.activeCinematicShot = null;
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

  /** Authoritative multiplayer sync — idempotent, never spawns duplicates or resets active encounters. */
  public applyServerSync(sync: TitanEncounterSyncPayload): void {
    if (!sync || typeof sync.stage !== 'string') return;
    this.stage = sync.stage;
    this.fightStage = sync.fightStage;
    this.outcome = sync.outcome;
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

    if (this.activeCinematicShot) {
      this.activeCinematicRemainingSec = Math.max(0, this.activeCinematicRemainingSec - dt);
      if (this.activeCinematicRemainingSec <= 0) {
        this.activeCinematicShot = null;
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

    // Update independent encounter momentum balance from REAL state (no predetermined winner!)
    const energyEdge = (vxEnergy * 0.55 + vxHealth * 0.45) - chEnergy;
    const targetMomentum = Math.max(
      -1,
      Math.min(1, energyEdge * 0.85 + (this.dynamicOutcomeSeed - 0.5) * 0.55)
    );
    this.momentumBalance = lerp(this.momentumBalance, targetMomentum, Math.min(1, dt * 0.35));

    const chActive = chernobog.awakened;
    const vxActive = voraxis.awakened;
    const bothActive = chActive && vxActive;
    const isRetreating = Boolean(chernobog.voraxisSuppressedRetreat) || voraxis.duelPhase === 'retreating';
    const isClashing = voraxis.duelPhase === 'clashing' || voraxis.duelPhase === 'finisher';

    // Track persistence beyond moonset (NEVER forcibly end an active encounter at moonset or next Blood Moon)
    if (
      prevPhase === 'BLOOD_MOON' &&
      (bmPhase === 'SUNRISE' || bmPhase === 'MORNING') &&
      this.stage !== 'dormant' &&
      this.stage !== 'resolved'
    ) {
      this.persistedBeyondMoonset = true;
      this.outcome = 'continuing';
    }

    if (this.stage !== 'dormant' && this.stage !== 'resolved') {
      this.encounterElapsedSec += dt;
    }

    // State-driven progression anchored to REAL titan states + soft Blood Moon progression windows
    if (isRetreating) {
      this.stage = 'resolved';
      this.fightStage = 'stage_12_dynamic_resolution';
      if (this.outcome === 'none' || this.outcome === 'continuing') {
        this.outcome = chernobog.voraxisSuppressedRetreat
          ? 'voraxis_prevails'
          : this.momentumBalance < -0.35
          ? 'chernobog_prevails'
          : Math.abs(this.momentumBalance) < 0.14
          ? 'stalemate'
          : 'both_disengage';
      }
    } else if (!chActive && !vxActive) {
      if (this.stage === 'resolved') {
        // Stay resolved until a new Blood Moon awakening or manual titan awakening begins
        if (bmPhase === 'BLOOD_MOON' && bmMin >= 45 && bmMin < 60 && this.persistedBeyondMoonset) {
          this.persistedBeyondMoonset = false;
        }
      } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'environmental_disturbance') {
        // Subtle pre-awakening cavern buildup without prematurely spawning/teleporting titans
        this.intensity = Math.max(this.intensity, 0.18);
      } else {
        this.stage = 'dormant';
        this.fightStage = 'none';
      }
    } else if (chActive && !vxActive) {
      if (prevStage === 'dormant' || prevStage === 'resolved') {
        this.encounterNumber += 1;
        this.encounterElapsedSec = 0;
        this.outcome = 'none';
        this.persistedBeyondMoonset = false;
      }
      this.stage =
        bmPhase === 'BLOOD_MOON' && bmMin >= 60 ? 'voraxis_detection' : 'chernobog_awakening';
      this.fightStage = 'none';
    } else if (bothActive) {
      if (prevStage === 'dormant' || prevStage === 'resolved') {
        this.encounterNumber += 1;
        this.encounterElapsedSec = 0;
        this.outcome = 'none';
        this.persistedBeyondMoonset = false;
      }
      if (isClashing) {
        if (voraxis.duelPhase === 'finisher' || (bmPhase === 'BLOOD_MOON' && bmMin >= 110 && bmMin < 115)) {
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
      } else if (voraxis.duelPhase === 'inbound' || voraxis.behaviorState === 'HUNTING' || voraxis.behaviorState === 'COMBAT') {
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
        targetIntensity = isRetreating ? 0.5 : 0.12;
        break;
    }
    this.intensity = lerp(this.intensity, targetIntensity, Math.min(1, dt * 0.9));

    // Determine optional non-intrusive cinematic recommendation
    let nextShot: BloodMoonCinematicShotId | null = null;
    if (this.stage === 'major_confrontation' || (bmPhase === 'BLOOD_MOON' && bmSub === 'blood_moon_climax')) {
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
    } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'moonset') {
      nextShot = 'moonset';
    } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'blood_moon_rise') {
      nextShot = 'blood_moon_rise';
    } else if (bmPhase === 'MORNING' && bmSub === 'titan_aftermath') {
      nextShot = 'morning_aftermath';
    }
    this.recommendedShot = nextShot;

    const newlyRecommendedShot =
      nextShot && nextShot !== this.lastBroadcastRecommendedShot ? nextShot : null;
    if (newlyRecommendedShot) {
      this.lastBroadcastRecommendedShot = newlyRecommendedShot;
    }

    const newlyEnteredStage = this.stage !== prevStage ? this.stage : null;
    const shouldPersistSnapshot =
      this.stage !== this.lastPersistedStage || bloodMoon.ecosystem.shouldSaveTitanSnapshot;
    if (shouldPersistSnapshot) {
      this.lastPersistedStage = this.stage;
    }

    // Soundtrack cue mapping (Part 2B Section 06)
    let soundtrackCue: EncounterSoundtrackCue = 'idle';
    if (bmPhase === 'BLOOD_MOON' && bmSub === 'moonset' && !isClashing) {
      soundtrackCue = 'moonset_fade';
    } else if (this.stage === 'major_confrontation') {
      soundtrackCue = 'climax';
    } else if (this.stage === 'escalation' || this.stage === 'adaptive_combat' || this.stage === 'final_phase') {
      soundtrackCue = 'major_confrontation';
    } else if (this.stage === 'territorial_confrontation' || this.stage === 'initial_separation') {
      soundtrackCue = 'escalation';
    } else if (this.stage === 'opening_clash') {
      soundtrackCue = 'opening_clash';
    } else if (this.stage === 'first_contact' || this.stage === 'standoff') {
      soundtrackCue = 'first_contact';
    } else if (bmPhase === 'BLOOD_MOON' && bmSub === 'moonset') {
      soundtrackCue = 'moonset_fade';
    }

    const inCavernWakeWindow =
      this.stage === 'chernobog_awakening' ||
      (bmPhase === 'BLOOD_MOON' && bmSub === 'environmental_disturbance');

    const reactions: TitanEnvironmentalReactions = {
      cavernVibration: inCavernWakeWindow ? Math.max(0.32, this.intensity * 0.85) : this.intensity * 0.25,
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

    const telemetry: TitanEncounterTelemetry = {
      stage: this.stage,
      fightStage: this.fightStage,
      outcome: this.outcome,
      intensity: Number(this.intensity.toFixed(3)),
      momentumBalance: Number(this.momentumBalance.toFixed(3)),
      interTitanDistanceM: Math.round(distM),
      chernobogPos: [Math.round(chPos[0]), Math.round(chPos[1]), Math.round(chPos[2])],
      chernobogAwakened: chActive,
      chernobogState: chernobog.behaviorState,
      chernobogEnergyPct: Math.round(chernobog.cherenkovOutputPct),
      voraxisPos: [Math.round(vxPos[0]), Math.round(vxPos[1]), Math.round(vxPos[2])],
      voraxisAwakened: vxActive,
      voraxisState: voraxis.behaviorState,
      voraxisHealthPct: Math.round(vxHealth * 100),
      voraxisEnergyPct: Math.round(vxEnergy * 100),
      disturbanceLevel: Number(
        clamp01(Math.max(bloodMoon.ecosystem.radarAnomalyStrength, this.intensity)).toFixed(2)
      ),
      persistedBeyondMoonset: this.persistedBeyondMoonset,
      encounterNumber: this.encounterNumber,
      encounterElapsedSec: Math.round(this.encounterElapsedSec),
      recommendedCinematicShot: this.recommendedShot,
      activeCinematicShot: this.activeCinematicShot,
      soundtrackCue,
    };

    return {
      telemetry,
      reactions,
      newlyEnteredStage,
      newlyRecommendedShot,
      shouldPersistSnapshot,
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
      intensity: this.intensity,
      momentumBalance: this.momentumBalance,
      encounterNumber: this.encounterNumber,
      encounterElapsedSec: this.encounterElapsedSec,
      persistedBeyondMoonset: this.persistedBeyondMoonset,
      lastSavedAt: new Date().toISOString(),
      chernobogSnapshot: chernobog
        ? {
            x: chernobog.x,
            y: chernobog.y,
            z: chernobog.z,
            yaw: chernobog.yaw,
            awakened: chernobog.awakened,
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
            awakened: voraxis.awakened,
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
    if (typeof raw.outcome === 'string') this.outcome = raw.outcome as TitanEncounterOutcome;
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
    if (raw.chernobogSnapshot || raw.voraxisSnapshot) {
      this.pendingRestoreSnapshots = {
        chernobog: raw.chernobogSnapshot,
        voraxis: raw.voraxisSnapshot,
      };
    }
    this.lastPersistedStage = this.stage;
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
      intensity: Number(this.intensity.toFixed(3)),
      momentumBalance: Number(this.momentumBalance.toFixed(3)),
      encounterNumber: this.encounterNumber,
      chernobogAwakened: this.stage !== 'dormant' && this.stage !== 'resolved',
      voraxisAwakened:
        this.stage !== 'dormant' &&
        this.stage !== 'resolved' &&
        this.stage !== 'chernobog_awakening',
      chernobogPos: [...this.lastChernobogPos],
      voraxisPos: [...this.lastVoraxisPos],
      lastTickMs: Date.now(),
    };
  }
}
