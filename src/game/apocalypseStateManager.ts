/**
 * DAM DISASTER 2 — THE BLOOD MOON APOCALYPSE (PART 3 OF 3)
 * Global Apocalypse State Manager:
 * - Single unifying façade coordinating Part 1 (BloodMoonWorldDirector),
 *   Part 2 (EcosystemDirector), and Part 3 (TitanEncounterDirector).
 * - ZERO duplicate timers, clocks, weather controllers, lighting rigs, or titans.
 * - Provides unified snapshots for the Command Centre Monitoring Dashboard,
 *   atomic persistence save/load, and idempotent multiplayer synchronization envelopes.
 */

import type {
  BloodMoonSerializedState,
  BloodMoonSyncPayload,
  BloodMoonTelemetry,
  BloodMoonWorldDirector,
} from './bloodMoonDirector';
import type {
  EcosystemDirector,
  EcosystemSerializedState,
  EcosystemSyncPayload,
  EcosystemTelemetry,
} from './ecosystemDirector';
import type {
  TitanEncounterDirector,
  TitanEncounterSerializedState,
  TitanEncounterSyncPayload,
  TitanEncounterTelemetry,
} from './titanEncounterDirector';
import type { ChernobogStateSnapshot } from './aetherChernobog';
import type { VoraxisStateSnapshot } from './voraxisTitan';

export interface GlobalApocalypseSyncEnvelope {
  bloodMoon: BloodMoonSyncPayload;
  ecosystem: EcosystemSyncPayload;
  titanEncounter: TitanEncounterSyncPayload;
  serverTime: number;
}

export interface GlobalApocalypseSerializedBundle {
  version: 1;
  savedAt: string;
  bloodMoon: BloodMoonSerializedState;
  ecosystem: EcosystemSerializedState;
  titanEncounter: TitanEncounterSerializedState;
}

export interface GlobalApocalypseSnapshot {
  bloodMoon: BloodMoonTelemetry;
  ecosystem: EcosystemTelemetry | null;
  titanEncounter: TitanEncounterTelemetry | null;
}

export class GlobalApocalypseStateManager {
  constructor(
    private readonly bloodMoonDirector: BloodMoonWorldDirector,
    private readonly ecosystemDirector: EcosystemDirector,
    private readonly titanEncounterDirector: TitanEncounterDirector
  ) {}

  public getSnapshot(): GlobalApocalypseSnapshot {
    return {
      bloodMoon: this.bloodMoonDirector.getLastOutput().telemetry,
      ecosystem: this.ecosystemDirector.getLastOutput()?.telemetry ?? null,
      titanEncounter: null,
    };
  }

  public buildSyncEnvelope(): GlobalApocalypseSyncEnvelope {
    const bm = this.bloodMoonDirector.getLastOutput().telemetry;
    return {
      bloodMoon: {
        totalElapsedMinutes: bm.totalElapsedMinutes,
        cycleNumber: bm.cycleNumber,
        timeScale: bm.timeScale,
        serverTime: Date.now(),
      },
      ecosystem: this.ecosystemDirector.createSyncPayload(),
      titanEncounter: this.titanEncounterDirector.toSyncPayload(),
      serverTime: Date.now(),
    };
  }

  /** Idempotent multiplayer sync — never restarts ongoing encounters or resets clocks on reconnect. */
  public applySyncEnvelope(env: Partial<GlobalApocalypseSyncEnvelope> | null | undefined): void {
    if (!env || typeof env !== 'object') return;
    if (env.bloodMoon) {
      this.bloodMoonDirector.applyServerSync(env.bloodMoon);
    }
    if (env.ecosystem) {
      this.ecosystemDirector.applyServerSync(env.ecosystem);
    }
    if (env.titanEncounter) {
      this.titanEncounterDirector.applyServerSync(env.titanEncounter);
    }
  }

  public serializeAll(
    chernobog?: ChernobogStateSnapshot,
    voraxis?: VoraxisStateSnapshot
  ): GlobalApocalypseSerializedBundle {
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      bloodMoon: this.bloodMoonDirector.serialize(),
      ecosystem: this.ecosystemDirector.serialize(),
      titanEncounter: this.titanEncounterDirector.serialize(chernobog, voraxis),
    };
  }

  public deserializeAll(
    bundle: Partial<GlobalApocalypseSerializedBundle> | null | undefined
  ): boolean {
    if (!bundle || bundle.version !== 1) return false;
    const okBm = this.bloodMoonDirector.deserialize(bundle.bloodMoon);
    const okEco = this.ecosystemDirector.deserialize(bundle.ecosystem);
    const okTi = this.titanEncounterDirector.deserialize(bundle.titanEncounter);
    return okBm && okEco && okTi;
  }

  public saveAllToStorage(
    chernobog?: ChernobogStateSnapshot,
    voraxis?: VoraxisStateSnapshot
  ): void {
    this.bloodMoonDirector.saveToStorage();
    this.ecosystemDirector.saveToStorage();
    this.titanEncounterDirector.saveToStorage(chernobog, voraxis);
  }
}
