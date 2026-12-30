/**
 * Specialized Gameplay Smoothness & Subsystem Performance Managers
 * Orchestrated by CentralPerformanceCoordinator without duplicating existing systems.
 */

export interface InputSampleStats {
  eventsProcessed: number;
  lastEventAtMs: number;
  inputLatencyMs: number;
  deduplicatedEvents: number;
}

/** Measures input-to-frame responsiveness and prevents duplicate key repeats from flooding simulation. */
export class InputResponseManager {
  private eventsProcessed = 0;
  private deduplicatedEvents = 0;
  private lastEventAtMs = 0;
  private pendingEventAtMs = 0;
  private latencyEmaMs = 0;
  private readonly activeKeys = new Set<string>();

  public recordKeyDown(code: string, timestampMs: number): boolean {
    if (this.activeKeys.has(code)) {
      this.deduplicatedEvents++;
      return false;
    }
    this.activeKeys.add(code);
    this.stampEvent(timestampMs);
    return true;
  }

  public recordKeyUp(code: string, timestampMs: number): void {
    this.activeKeys.delete(code);
    this.stampEvent(timestampMs);
  }

  public recordPointerOrTouch(timestampMs: number): void {
    this.stampEvent(timestampMs);
  }

  private stampEvent(ts: number): void {
    const safeTs = Number.isFinite(ts) && ts > 0 ? ts : 0;
    this.eventsProcessed++;
    this.lastEventAtMs = safeTs;
    if (this.pendingEventAtMs === 0) {
      this.pendingEventAtMs = safeTs;
    }
  }

  public consumeFrameLatency(frameStartMs: number): number {
    if (this.pendingEventAtMs > 0 && frameStartMs >= this.pendingEventAtMs) {
      const sample = Math.min(200, frameStartMs - this.pendingEventAtMs);
      this.latencyEmaMs = this.latencyEmaMs === 0 ? sample : this.latencyEmaMs * 0.85 + sample * 0.15;
    }
    this.pendingEventAtMs = 0;
    return Number(this.latencyEmaMs.toFixed(1));
  }

  public clearAllKeys(): void {
    this.activeKeys.clear();
    this.pendingEventAtMs = 0;
  }

  public getStats(): InputSampleStats {
    return {
      eventsProcessed: this.eventsProcessed,
      lastEventAtMs: this.lastEventAtMs,
      inputLatencyMs: Number(this.latencyEmaMs.toFixed(1)),
      deduplicatedEvents: this.deduplicatedEvents,
    };
  }
}

/** Frame-rate-independent damping helpers for smooth movement, rotation, and camera motion. */
export class MotionStabilityManager {
  public damp(current: number, target: number, lambda: number, dt: number): number {
    if (dt <= 0) return current;
    const t = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
    return current + (target - current) * t;
  }

  public dampAngle(current: number, target: number, lambda: number, dt: number): number {
    if (dt <= 0) return current;
    let delta = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (delta < -Math.PI) delta += Math.PI * 2;
    const t = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
    return current + delta * t;
  }

  public dampVec3Into(
    current: { x: number; y: number; z: number },
    target: { x: number; y: number; z: number },
    lambda: number,
    dt: number
  ): void {
    if (dt <= 0) return;
    const t = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
    current.x += (target.x - current.x) * t;
    current.y += (target.y - current.y) * t;
    current.z += (target.z - current.z) * t;
  }
}

/** Fixed-timestep accumulator preventing physics tunneling or speed drift across 30-500+ FPS. */
export class PhysicsStabilityManager {
  public readonly fixedStepSec: number;
  public readonly maxSubSteps: number;
  private accumulatorSec = 0;
  private totalSubSteps = 0;
  private droppedOverflowSteps = 0;

  constructor(fixedHz = 60, maxSubSteps = 4) {
    this.fixedStepSec = 1 / Math.max(20, Math.min(240, fixedHz));
    this.maxSubSteps = Math.max(1, Math.min(8, maxSubSteps));
  }

  public advance(rawDtSec: number, onStep: (stepDt: number) => void): {
    stepsRun: number;
    alpha: number;
  } {
    const safeDt = Math.max(0, Math.min(0.1, rawDtSec));
    this.accumulatorSec += safeDt;

    let stepsRun = 0;
    while (this.accumulatorSec >= this.fixedStepSec && stepsRun < this.maxSubSteps) {
      onStep(this.fixedStepSec);
      this.accumulatorSec -= this.fixedStepSec;
      stepsRun++;
      this.totalSubSteps++;
    }

    // Drop excessive backlog gracefully to avoid spiral-of-death stalls
    if (this.accumulatorSec >= this.fixedStepSec * 2) {
      this.accumulatorSec = this.accumulatorSec % this.fixedStepSec;
      this.droppedOverflowSteps++;
    }

    return {
      stepsRun,
      alpha: Math.max(0, Math.min(1, this.accumulatorSec / this.fixedStepSec)),
    };
  }

  public reset(): void {
    this.accumulatorSec = 0;
  }

  public getStats(): { totalSubSteps: number; droppedOverflowSteps: number; fixedStepSec: number } {
    return {
      totalSubSteps: this.totalSubSteps,
      droppedOverflowSteps: this.droppedOverflowSteps,
      fixedStepSec: this.fixedStepSec,
    };
  }
}

export type CreatureAiTier = 0 | 1 | 2;

export interface CreatureAiScheduleStats {
  totalSpeciesScheduled: number;
  tier0Near: number;
  tier1Mid: number;
  tier2Far: number;
}

/**
 * Distance-tiered AI scheduler covering all 210 existing species without deleting any creature.
 * - Tier 0 (near): full update every frame
 * - Tier 1 (mid): staggered every 2nd frame
 * - Tier 2 (far): staggered by `farInterval` frames while preserving ecosystem continuity
 */
export class CreatureAIScheduler {
  private readonly nearDistSq: number;
  private readonly midDistSq: number;
  private stats: CreatureAiScheduleStats = {
    totalSpeciesScheduled: 0,
    tier0Near: 0,
    tier1Mid: 0,
    tier2Far: 0,
  };

  constructor(nearDistM = 115, midDistM = 340) {
    this.nearDistSq = nearDistM * nearDistM;
    this.midDistSq = midDistM * midDistM;
  }

  private readonly scratchResult: { update: boolean; tier: CreatureAiTier; dtMultiplier: number } = {
    update: true,
    tier: 0,
    dtMultiplier: 1,
  };

  public classifyDistanceSq(distSq: number): CreatureAiTier {
    if (distSq <= this.nearDistSq) return 0;
    if (distSq <= this.midDistSq) return 1;
    return 2;
  }

  /** Zero-allocation fast predicate for tight 210-species loops. */
  public shouldUpdate(
    entityIndex: number,
    distSq: number,
    frameCount: number,
    farInterval: number
  ): boolean {
    if (distSq <= this.nearDistSq) return true;
    if (distSq <= this.midDistSq) return ((frameCount + entityIndex) & 1) === 0;
    const stride = farInterval > 2 ? farInterval | 0 : 2;
    return (frameCount + entityIndex) % stride === 0;
  }

  public shouldUpdateThisFrame(
    entityIndex: number,
    distSq: number,
    frameCount: number,
    farInterval: number
  ): { update: boolean; tier: CreatureAiTier; dtMultiplier: number } {
    const out = this.scratchResult;
    if (distSq <= this.nearDistSq) {
      out.update = true;
      out.tier = 0;
      out.dtMultiplier = 1;
      return out;
    }
    if (distSq <= this.midDistSq) {
      out.update = ((frameCount + entityIndex) & 1) === 0;
      out.tier = 1;
      out.dtMultiplier = 2;
      return out;
    }
    const stride = farInterval > 2 ? farInterval | 0 : 2;
    out.update = (frameCount + entityIndex) % stride === 0;
    out.tier = 2;
    out.dtMultiplier = stride;
    return out;
  }

  public recordBatchStats(total: number, tier0: number, tier1: number, tier2: number): void {
    this.stats.totalSpeciesScheduled = total;
    this.stats.tier0Near = tier0;
    this.stats.tier1Mid = tier1;
    this.stats.tier2Far = tier2;
  }

  public getStats(): CreatureAiScheduleStats {
    return { ...this.stats };
  }
}

export interface EcosystemBudgetSnapshot {
  aquaticParticleScale: number;
  aquaticLodInterval: number;
  terrestrialFoliageScale: number;
  terrestrialShadowInterval: number;
  aerialCloudStepScale: number;
  aerialLodInterval: number;
}

/** Coordinates balanced workload budgets across Aquatic, Terrestrial, and Aerial ecosystems. */
export class EcosystemBudgetOptimizer {
  public compute(params: {
    waterDetailScale: number;
    foliageDistanceScale: number;
    cloudStepScale: number;
    shadowUpdateIntervalFrames: number;
    farCreatureLodInterval: number;
    particleDensityScale: number;
    underwater: boolean;
    inHelicopter: boolean;
  }): EcosystemBudgetSnapshot {
    // Prioritize fidelity in the ecosystem the player currently occupies
    const aquaBoost = params.underwater ? 0.12 : 0;
    const airBoost = params.inHelicopter ? 0.12 : 0;
    return {
      aquaticParticleScale: Math.min(1, Number((params.particleDensityScale + aquaBoost).toFixed(2))),
      aquaticLodInterval: params.underwater
        ? Math.max(1, params.farCreatureLodInterval - 1)
        : params.farCreatureLodInterval,
      terrestrialFoliageScale: Math.min(1, params.foliageDistanceScale),
      terrestrialShadowInterval: params.shadowUpdateIntervalFrames,
      aerialCloudStepScale: Math.min(1, Number((params.cloudStepScale + airBoost).toFixed(2))),
      aerialLodInterval: params.inHelicopter
        ? Math.max(1, params.farCreatureLodInterval - 1)
        : params.farCreatureLodInterval,
    };
  }
}

export interface StreamingTask {
  key: string;
  priority: number; // higher runs first
  loader: () => Promise<unknown>;
  retriesRemaining?: number;
}

/** Async priority queue for progressive world/ecosystem preloading with failure recovery. */
export class WorldStreamingManager {
  private readonly queue: StreamingTask[] = [];
  private readonly completedKeys = new Set<string>();
  private readonly inFlightKeys = new Set<string>();
  private readonly maxConcurrent: number;
  private failedCount = 0;

  constructor(maxConcurrent = 2) {
    this.maxConcurrent = Math.max(1, maxConcurrent);
  }

  public enqueue(task: StreamingTask): void {
    if (this.completedKeys.has(task.key) || this.inFlightKeys.has(task.key)) return;
    if (this.queue.some((t) => t.key === task.key)) return;
    this.queue.push({ ...task, retriesRemaining: task.retriesRemaining ?? 2 });
    this.queue.sort((a, b) => b.priority - a.priority);
    this.pump();
  }

  private pump(): void {
    while (this.inFlightKeys.size < this.maxConcurrent && this.queue.length > 0) {
      const next = this.queue.shift()!;
      this.inFlightKeys.add(next.key);
      Promise.resolve()
        .then(() => next.loader())
        .then(() => {
          this.inFlightKeys.delete(next.key);
          this.completedKeys.add(next.key);
          this.pump();
        })
        .catch(() => {
          this.inFlightKeys.delete(next.key);
          const left = (next.retriesRemaining ?? 0) - 1;
          if (left > 0) {
            this.queue.push({ ...next, retriesRemaining: left });
          } else {
            this.failedCount++;
          }
          this.pump();
        });
    }
  }

  public getStats(): { pending: number; inFlight: number; completed: number; failed: number } {
    return {
      pending: this.queue.length,
      inFlight: this.inFlightKeys.size,
      completed: this.completedKeys.size,
      failed: this.failedCount,
    };
  }

  public clear(): void {
    this.queue.length = 0;
  }
}

export interface NetworkStatsSnapshot {
  rttMs: number;
  jitterMs: number;
  sentPackets: number;
  suppressedRedundantPackets: number;
  receivedPackets: number;
  bandwidthSavedPct: number;
}

/** Tracks WebSocket RTT/jitter and suppresses redundant movement packets via dirty-delta + heartbeat. */
export class NetworkTelemetryOptimizer {
  private rttEmaMs = 18;
  private lastRttSampleMs = 18;
  private jitterEmaMs = 0;
  private sentPackets = 0;
  private suppressedPackets = 0;
  private receivedPackets = 0;
  private lastSentAtMs = 0;
  private lastSentState: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    tool: string;
    health: number;
    isAlive: boolean;
    isSwimming: boolean;
  } | null = null;

  public recordRttSample(rttMs: number): void {
    if (!Number.isFinite(rttMs) || rttMs <= 0) return;
    const clamped = Math.max(1, Math.min(999, rttMs));
    const delta = Math.abs(clamped - this.lastRttSampleMs);
    this.lastRttSampleMs = clamped;
    this.rttEmaMs = this.rttEmaMs * 0.8 + clamped * 0.2;
    this.jitterEmaMs = this.jitterEmaMs * 0.8 + delta * 0.2;
  }

  public recordReceivedPacket(): void {
    this.receivedPackets++;
  }

  public shouldSendMove(
    state: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      tool: string;
      health: number;
      isAlive: boolean;
      isSwimming: boolean;
    },
    nowMs: number,
    heartbeatIntervalMs = 500
  ): boolean {
    if (!this.lastSentState || nowMs - this.lastSentAtMs >= heartbeatIntervalMs) {
      this.commitSent(state, nowMs);
      return true;
    }
    const prev = this.lastSentState;
    const distSq =
      (state.x - prev.x) * (state.x - prev.x) +
      (state.y - prev.y) * (state.y - prev.y) +
      (state.z - prev.z) * (state.z - prev.z);
    const yawDiff = Math.abs(state.yaw - prev.yaw);
    const changedDiscrete =
      state.tool !== prev.tool ||
      state.isAlive !== prev.isAlive ||
      state.isSwimming !== prev.isSwimming ||
      Math.abs(state.health - prev.health) >= 1;

    if (changedDiscrete || distSq >= 0.0025 || yawDiff >= 0.015) {
      this.commitSent(state, nowMs);
      return true;
    }
    this.suppressedPackets++;
    return false;
  }

  private commitSent(
    state: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      tool: string;
      health: number;
      isAlive: boolean;
      isSwimming: boolean;
    },
    nowMs: number
  ): void {
    this.lastSentAtMs = nowMs;
    this.sentPackets++;
    this.lastSentState = {
      x: Number(state.x.toFixed(2)),
      y: Number(state.y.toFixed(2)),
      z: Number(state.z.toFixed(2)),
      yaw: Number(state.yaw.toFixed(3)),
      tool: state.tool,
      health: state.health,
      isAlive: state.isAlive,
      isSwimming: state.isSwimming,
    };
  }

  public getStats(): NetworkStatsSnapshot {
    const total = this.sentPackets + this.suppressedPackets;
    return {
      rttMs: Math.round(this.rttEmaMs),
      jitterMs: Number(this.jitterEmaMs.toFixed(1)),
      sentPackets: this.sentPackets,
      suppressedRedundantPackets: this.suppressedPackets,
      receivedPackets: this.receivedPackets,
      bandwidthSavedPct: total > 0 ? Math.round((this.suppressedPackets / total) * 100) : 0,
    };
  }

  public reset(): void {
    this.lastSentState = null;
    this.lastSentAtMs = 0;
  }
}
