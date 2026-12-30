/**
 * CENTRAL PERFORMANCE COORDINATOR
 * Single authoritative controller coordinating:
 * - DamSmartOptimizer (hardware probe, FPS auto manager, adaptive quality budgets)
 * - 4 Master Performance Profiles (Ultra Realism, Balanced, High Performance, Smart Adaptive [default])
 * - Frame pacing, fixed-timestep simulation metadata, rolling 1% low & sparkline history
 * - Predictive Workload Engine (Blood Moon, Titan combat, heavy weather, crowds, vehicles, multiplayer)
 * - Bottleneck detection, conflict-free adjustments, automatic regression rollback & gradual recovery
 * - Memory pressure monitoring & stability/WebGL recovery tracking
 *
 * Never fabricates unexposed browser metrics (temperature, GPU %, CPU %).
 */

import {
  DamSmartOptimizer,
  SMART_GRAPHICS_PROFILES,
  type AdaptiveFpsTarget,
  type CapabilityAssessment,
  type OptimizerStatus,
  type SmartGraphicsProfileId,
  type SmartOptimizerMode,
  type SmartOptimizerSnapshot,
  type SmartProfileBudget,
} from './smartOptimizer';
import type { GraphicsPreset } from './types';

export type MasterPerformanceProfile =
  | 'smart_adaptive'
  | 'ultra_realism'
  | 'balanced'
  | 'high_performance';

export type CoordinatorBottleneck =
  | 'balanced'
  | 'gpu_fill'
  | 'shadow_pass'
  | 'cpu_sim'
  | 'draw_calls'
  | 'memory_pressure'
  | 'network_jitter';

export interface OptimizationLogEntry {
  id: number;
  elapsedSec: number;
  action: string;
  reason: string;
  outcome: 'applied' | 'rollback' | 'recovered' | 'warning';
}

export interface PredictiveWorkloadInput {
  bloodMoonActive: boolean;
  titanDuelActive: boolean;
  activeDisasters: number;
  stormActive: boolean;
  inVehicle: boolean;
  inHelicopter: boolean;
  underwater: boolean;
  peerCount: number;
  activeCreatures: number;
  heavyParticlesActive: boolean;
}

export interface PredictiveWorkloadState {
  score: number; // 0..100 predicted demand score
  level: 'low' | 'moderate' | 'high' | 'extreme';
  activeDrivers: string[];
  preemptiveScaleDelta: number; // negative = gentle preemptive headroom reduction
  recommendedShadowInterval: number;
  recommendedFarLodInterval: number;
}

export interface StabilityState {
  webglContextLostCount: number;
  webglContextRestoredCount: number;
  recoveredFrameErrors: number;
  postProcessFallbackActive: boolean;
  rollbacksCount: number;
  health: 'healthy' | 'degraded' | 'recovering';
}

export interface MemoryTelemetry {
  usedHeapMb: number | null;
  heapLimitMb: number | null;
  geometries: number;
  textures: number;
  pressure: 'normal' | 'elevated' | 'high' | 'unknown';
  cleanupsPerformed: number;
}

export interface CoordinatorFrameInput {
  elapsedSec: number;
  rawFrameMs: number;
  cpuFrameMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  currentRenderScale: number;
  preset: GraphicsPreset;
  realisticMode: boolean;
  adaptiveResolutionEnabled: boolean;
  isMobileDevice: boolean;
  isSoftwareGl: boolean;
  predictive: PredictiveWorkloadInput;
  networkRttMs?: number;
  networkJitterMs?: number;
  activeZones?: number;
  culledZones?: number;
  streamingPending?: number;
  streamingCompleted?: number;
  streamingFailed?: number;
  inputLatencyMs?: number;
}

export interface CoordinatorBudget {
  profile: MasterPerformanceProfile;
  smartProfileId: SmartGraphicsProfileId;
  engineTier: SmartProfileBudget['engineTier'];
  targetRenderScale: number;
  shadowUpdateIntervalFrames: number;
  shadowQualityScale: number;
  reflectionIntervalFrames: number;
  reflectionResScale: number;
  bloomEnabled: boolean;
  particleDensityScale: number;
  foliageDistanceScale: number;
  waterDetailScale: number;
  farCreatureLodInterval: number;
  audioVoiceLimit: number;
  cloudStepScale: number;
  underwaterParticleScale: number;
}

export interface CoordinatorStepResult {
  changed: boolean;
  budget: CoordinatorBudget;
  renderScale: number;
  fpsTarget: AdaptiveFpsTarget;
  status: OptimizerStatus;
  bottleneck: CoordinatorBottleneck;
  gpuGuardActive: boolean;
  shouldCleanupMemory: boolean;
  reason: string | null;
  predictive: PredictiveWorkloadState;
}

export interface PerformanceCoordinatorSnapshot {
  masterProfile: MasterPerformanceProfile;
  masterProfileLabel: string;
  mode: SmartOptimizerMode;
  status: OptimizerStatus;
  smartProfileId: SmartGraphicsProfileId;
  smartProfileLabel: string;
  currentFps: number;
  averageFps: number;
  onePctLowFps: number | null;
  frameTimeMs: number;
  cpuFrameMs: number;
  spikeCount: number;
  fpsTarget: AdaptiveFpsTarget;
  resolutionScale: number;
  drawCalls: number;
  triangles: number;
  activeCreatures: number;
  activeZones: number;
  culledZones: number;
  bottleneck: CoordinatorBottleneck;
  gpuGuardActive: boolean;
  inputLatencyMs: number | null;
  networkRttMs: number | null;
  networkJitterMs: number | null;
  streamingPending: number;
  streamingCompleted: number;
  streamingFailed: number;
  frameHistoryMs: number[]; // compact sparkline samples (<=48 points)
  predictive: PredictiveWorkloadState;
  memory: MemoryTelemetry;
  stability: StabilityState;
  capabilities: CapabilityAssessment;
  budget: CoordinatorBudget;
  recentLogs: OptimizationLogEntry[];
  adjustmentsCount: number;
}

export const MASTER_PROFILE_LABELS: Record<MasterPerformanceProfile, string> = {
  smart_adaptive: 'Smart Adaptive',
  ultra_realism: 'Ultra Realism',
  balanced: 'Balanced',
  high_performance: 'High Performance',
};

const MASTER_TO_SMART_PROFILE: Record<
  Exclude<MasterPerformanceProfile, 'smart_adaptive'>,
  SmartGraphicsProfileId
> = {
  ultra_realism: 'ultra_quality',
  balanced: 'balanced',
  high_performance: 'performance',
};

export function evaluatePredictiveWorkload(
  input: PredictiveWorkloadInput
): PredictiveWorkloadState {
  let score = 0;
  const drivers: string[] = [];

  if (input.bloodMoonActive) {
    score += 22;
    drivers.push('Blood Moon');
  }
  if (input.titanDuelActive) {
    score += 26;
    drivers.push('Titan Duel');
  }
  if (input.activeDisasters > 0) {
    score += Math.min(20, input.activeDisasters * 8);
    drivers.push(`${input.activeDisasters} Disaster${input.activeDisasters > 1 ? 's' : ''}`);
  }
  if (input.stormActive) {
    score += 12;
    drivers.push('Storm');
  }
  if (input.heavyParticlesActive) {
    score += 8;
    drivers.push('Heavy FX');
  }
  if (input.inHelicopter) {
    score += 10;
    drivers.push('Aerial View');
  } else if (input.inVehicle) {
    score += 5;
    drivers.push('Vehicle');
  }
  if (input.underwater) {
    score += 8;
    drivers.push('Underwater');
  }
  if (input.peerCount >= 3) {
    score += Math.min(12, input.peerCount * 2);
    drivers.push(`${input.peerCount} Peers`);
  }
  if (input.activeCreatures >= 160) {
    score += 10;
    drivers.push(`${input.activeCreatures} Creatures`);
  }

  const clamped = Math.max(0, Math.min(100, score));
  const level: PredictiveWorkloadState['level'] =
    clamped >= 70 ? 'extreme' : clamped >= 45 ? 'high' : clamped >= 20 ? 'moderate' : 'low';

  return {
    score: clamped,
    level,
    activeDrivers: drivers,
    preemptiveScaleDelta: clamped >= 70 ? -0.06 : clamped >= 48 ? -0.03 : 0,
    recommendedShadowInterval: clamped >= 70 ? 3 : clamped >= 45 ? 2 : 1,
    recommendedFarLodInterval: clamped >= 70 ? 5 : clamped >= 45 ? 4 : 2,
  };
}

interface PendingAdjustmentCheck {
  prevProfileId: SmartGraphicsProfileId;
  appliedProfileId: SmartGraphicsProfileId;
  prevScale: number;
  appliedAtSec: number;
  baselineAvgMs: number;
}

export class CentralPerformanceCoordinator {
  public readonly smartOptimizer: DamSmartOptimizer;
  private masterProfile: MasterPerformanceProfile = 'smart_adaptive';

  // Rolling frame ring buffer (zero allocations per frame)
  private readonly ringMs = new Float32Array(120);
  private ringIdx = 0;
  private ringFilled = 0;
  private readonly sparkHistory: number[] = [];
  private sparkSampleCounter = 0;

  private frameTimeEma = 16.67;
  private cpuTimeEma = 4.0;
  private latestRawMs = 16.67;
  private latestScale = 1.0;
  private latestDrawCalls = 0;
  private latestTriangles = 0;
  private latestCreatures = 0;
  private latestActiveZones = 0;
  private latestCulledZones = 0;
  private latestNetworkRttMs: number | null = null;
  private latestNetworkJitterMs: number | null = null;
  private latestStreamingPending = 0;
  private latestStreamingCompleted = 0;
  private latestStreamingFailed = 0;
  private latestInputLatencyMs: number | null = null;
  private spikeCount = 0;
  private cachedOnePctLow: number | null = null;
  private cachedAvgFps = 60;
  private statsTick = 0;

  private gpuGuardActive = false;
  private lastDecisionElapsedSec = -10;
  private lastScaleStepElapsedSec = -10;
  private lastCleanupElapsedSec = -60;
  private pendingCheck: PendingAdjustmentCheck | null = null;
  private lastBottleneck: CoordinatorBottleneck = 'balanced';
  private lastPredictive: PredictiveWorkloadState = {
    score: 0,
    level: 'low',
    activeDrivers: [],
    preemptiveScaleDelta: 0,
    recommendedShadowInterval: 1,
    recommendedFarLodInterval: 2,
  };

  private memoryState: MemoryTelemetry = {
    usedHeapMb: null,
    heapLimitMb: null,
    geometries: 0,
    textures: 0,
    pressure: 'unknown',
    cleanupsPerformed: 0,
  };

  private stabilityState: StabilityState = {
    webglContextLostCount: 0,
    webglContextRestoredCount: 0,
    recoveredFrameErrors: 0,
    postProcessFallbackActive: false,
    rollbacksCount: 0,
    health: 'healthy',
  };

  private readonly logs: OptimizationLogEntry[] = [];
  private logSeq = 1;
  private adjustmentsCount = 0;

  constructor(gl?: WebGLRenderingContext | WebGL2RenderingContext | null) {
    this.smartOptimizer = new DamSmartOptimizer(gl);
    this.masterProfile = 'smart_adaptive';
    this.pushLog(0, 'Initialized', 'Smart Adaptive coordinator active', 'applied');
  }

  public attachWebGLContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): void {
    this.smartOptimizer.attachWebGLContext(gl);
    if (this.smartOptimizer.capabilities.isSoftwareRenderer) {
      this.pushLog(
        0,
        'Software WebGL Detected',
        'Safe low-cost baseline enabled to prevent stalls',
        'warning'
      );
    }
  }

  public getMasterProfile(): MasterPerformanceProfile {
    return this.masterProfile;
  }

  public setMasterProfile(profile: MasterPerformanceProfile, elapsedSec = 0): CoordinatorBudget {
    this.masterProfile = profile;
    this.pendingCheck = null;

    if (profile === 'smart_adaptive') {
      this.smartOptimizer.setMode('full_auto');
      this.pushLog(elapsedSec, 'Profile: Smart Adaptive', 'Autonomous hardware-aware scaling enabled', 'applied');
    } else {
      const smartId = MASTER_TO_SMART_PROFILE[profile];
      this.smartOptimizer.setManualProfile(smartId);
      this.pushLog(
        elapsedSec,
        `Profile: ${MASTER_PROFILE_LABELS[profile]}`,
        `Manual profile set to ${SMART_GRAPHICS_PROFILES[smartId].label}`,
        'applied'
      );
    }
    this.adjustmentsCount++;
    return this.buildBudget(this.smartOptimizer.getBudget());
  }

  public setSmartMode(mode: SmartOptimizerMode, elapsedSec = 0): void {
    this.smartOptimizer.setMode(mode);
    if (mode === 'full_auto') {
      this.masterProfile = 'smart_adaptive';
    }
    this.pushLog(
      elapsedSec,
      mode === 'full_auto' ? 'Auto Mode Enabled' : 'Manual Mode Enabled',
      'Coordinator ownership updated',
      'applied'
    );
  }

  public setManualSmartProfile(profileId: SmartGraphicsProfileId, elapsedSec = 0): CoordinatorBudget {
    this.smartOptimizer.setManualProfile(profileId);
    if (profileId === 'ultra_quality') this.masterProfile = 'ultra_realism';
    else if (profileId === 'balanced') this.masterProfile = 'balanced';
    else if (profileId === 'performance' || profileId === 'ultra_performance') {
      this.masterProfile = 'high_performance';
    }
    this.adjustmentsCount++;
    this.pushLog(
      elapsedSec,
      `Budget: ${SMART_GRAPHICS_PROFILES[profileId].label}`,
      'Manual graphics budget override applied',
      'applied'
    );
    return this.buildBudget(this.smartOptimizer.getBudget());
  }

  public setManualFpsTarget(target: AdaptiveFpsTarget, elapsedSec = 0): void {
    this.smartOptimizer.setManualFpsTarget(target);
    this.pushLog(
      elapsedSec,
      `FPS Target: ${target === 'unlimited' ? 'Unlimited' : target}`,
      'Target pacing budget updated',
      'applied'
    );
  }

  public resetDefaults(elapsedSec = 0): CoordinatorBudget {
    this.pendingCheck = null;
    this.gpuGuardActive = false;
    this.masterProfile = 'smart_adaptive';
    this.smartOptimizer.setMode('full_auto');
    const budget = this.buildBudget(this.smartOptimizer.getBudget());
    this.pushLog(elapsedSec, 'Defaults Restored', 'Returned to Smart Adaptive profile', 'recovered');
    return budget;
  }

  public recordContextLost(elapsedSec: number): void {
    this.stabilityState.webglContextLostCount++;
    this.stabilityState.health = 'degraded';
    this.pushLog(elapsedSec, 'WebGL Context Lost', 'Paused rendering awaiting safe restoration', 'warning');
  }

  public recordContextRestored(elapsedSec: number): void {
    this.stabilityState.webglContextRestoredCount++;
    this.stabilityState.health = 'recovering';
    this.pushLog(elapsedSec, 'WebGL Context Restored', 'Resuming rendering safely', 'recovered');
  }

  public recordFrameError(elapsedSec: number): void {
    this.stabilityState.recoveredFrameErrors++;
    this.stabilityState.health = 'degraded';
    this.gpuGuardActive = true;
    this.pushLog(elapsedSec, 'Frame Error Recovered', 'Degraded heavy optional passes for stability', 'warning');
  }

  public recordPostProcessFallback(elapsedSec: number): void {
    if (!this.stabilityState.postProcessFallbackActive) {
      this.stabilityState.postProcessFallbackActive = true;
      this.stabilityState.health = 'degraded';
      this.pushLog(
        elapsedSec,
        'Direct Render Fallback',
        'Disabled failing post-process pass cleanly',
        'warning'
      );
    }
  }

  public recordMemoryCleanup(elapsedSec: number, freedCount: number): void {
    this.memoryState.cleanupsPerformed++;
    this.lastCleanupElapsedSec = elapsedSec;
    this.pushLog(
      elapsedSec,
      'Memory Cleanup',
      `Released ${freedCount} unused unpinned resource${freedCount === 1 ? '' : 's'}`,
      'recovered'
    );
  }

  public getBudget(): CoordinatorBudget {
    return this.buildBudget(this.smartOptimizer.getBudget());
  }

  private buildBudget(base: SmartProfileBudget): CoordinatorBudget {
    const pred = this.lastPredictive;
    const isAuto = this.smartOptimizer.mode === 'full_auto';
    const shadowInterval = this.gpuGuardActive
      ? Math.max(4, base.shadowUpdateIntervalFrames)
      : isAuto
      ? Math.max(base.shadowUpdateIntervalFrames, pred.recommendedShadowInterval)
      : base.shadowUpdateIntervalFrames;
    const farLod = isAuto
      ? Math.max(base.farCreatureLodInterval, pred.recommendedFarLodInterval)
      : base.farCreatureLodInterval;
    const audioLimit =
      base.id === 'ultra_performance'
        ? 10
        : base.id === 'performance'
        ? 14
        : base.id === 'balanced'
        ? 20
        : 28;
    const cloudScale =
      base.id === 'ultra_performance'
        ? 0.45
        : base.id === 'performance'
        ? 0.65
        : base.id === 'balanced'
        ? 0.85
        : 1.0;

    return {
      profile: this.masterProfile,
      smartProfileId: base.id,
      engineTier: base.engineTier,
      targetRenderScale: Math.max(
        0.62,
        Math.min(1.15, Number((base.targetRenderScale + (isAuto ? pred.preemptiveScaleDelta : 0)).toFixed(2)))
      ),
      shadowUpdateIntervalFrames: shadowInterval,
      shadowQualityScale: base.shadowQualityScale,
      reflectionIntervalFrames: this.gpuGuardActive
        ? Math.max(6, base.reflectionIntervalFrames)
        : base.reflectionIntervalFrames,
      reflectionResScale: base.reflectionResScale,
      bloomEnabled: !this.gpuGuardActive && !this.stabilityState.postProcessFallbackActive && base.bloomEnabled,
      particleDensityScale: this.gpuGuardActive
        ? Math.min(base.particleDensityScale, 0.5)
        : base.particleDensityScale,
      foliageDistanceScale: base.foliageDistanceScale,
      waterDetailScale: base.waterDetailScale,
      farCreatureLodInterval: farLod,
      audioVoiceLimit: audioLimit,
      cloudStepScale: cloudScale,
      underwaterParticleScale: Math.max(0.45, base.particleDensityScale * 0.95),
    };
  }

  public stepFrame(input: CoordinatorFrameInput): CoordinatorStepResult {
    const clampedMs = Math.max(0.5, Math.min(250, input.rawFrameMs));
    this.latestRawMs = clampedMs;
    this.latestScale = input.currentRenderScale;
    this.latestDrawCalls = input.drawCalls;
    this.latestTriangles = input.triangles;
    this.latestCreatures = input.predictive.activeCreatures;
    this.latestActiveZones = input.activeZones ?? this.latestActiveZones;
    this.latestCulledZones = input.culledZones ?? this.latestCulledZones;
    if (typeof input.networkRttMs === 'number') this.latestNetworkRttMs = input.networkRttMs;
    if (typeof input.networkJitterMs === 'number') this.latestNetworkJitterMs = input.networkJitterMs;
    this.latestStreamingPending = input.streamingPending ?? 0;
    this.latestStreamingCompleted = input.streamingCompleted ?? 0;
    this.latestStreamingFailed = input.streamingFailed ?? 0;
    if (typeof input.inputLatencyMs === 'number') this.latestInputLatencyMs = input.inputLatencyMs;

    this.frameTimeEma = this.frameTimeEma * 0.9 + clampedMs * 0.1;
    this.cpuTimeEma = this.cpuTimeEma * 0.88 + Math.max(0, Math.min(200, input.cpuFrameMs)) * 0.12;

    this.ringMs[this.ringIdx] = clampedMs;
    this.ringIdx = (this.ringIdx + 1) % this.ringMs.length;
    if (this.ringFilled < this.ringMs.length) this.ringFilled++;

    // Detect micro-stutter spikes relative to smoothed frame time
    if (this.ringFilled >= 20 && clampedMs > Math.max(24, this.frameTimeEma * 1.9)) {
      this.spikeCount++;
    }

    this.statsTick++;
    if (this.statsTick % 8 === 0) {
      this.sparkHistory.push(Number(this.frameTimeEma.toFixed(1)));
      if (this.sparkHistory.length > 48) {
        this.sparkHistory.shift();
      }
    }

    if (this.statsTick % 15 === 0 && this.ringFilled >= 12) {
      this.recomputeFrameStats();
    }

    // Update memory state honestly (never fabricate heap metrics when unexposed)
    const memApi =
      typeof performance !== 'undefined'
        ? (
            performance as unknown as {
              memory?: { usedJSHeapSize?: number; jsHeapSizeLimit?: number };
            }
          ).memory
        : undefined;
    const usedMb =
      memApi?.usedJSHeapSize && Number.isFinite(memApi.usedJSHeapSize)
        ? Math.round(memApi.usedJSHeapSize / (1024 * 1024))
        : null;
    const limitMb =
      memApi?.jsHeapSizeLimit && Number.isFinite(memApi.jsHeapSizeLimit)
        ? Math.round(memApi.jsHeapSizeLimit / (1024 * 1024))
        : null;

    let pressure: MemoryTelemetry['pressure'] = 'unknown';
    if (usedMb !== null && limitMb !== null && limitMb > 0) {
      const ratio = usedMb / limitMb;
      pressure = ratio >= 0.82 ? 'high' : ratio >= 0.65 ? 'elevated' : 'normal';
    } else if (input.geometries > 2200 || input.textures > 260) {
      pressure = 'elevated';
    } else {
      pressure = 'normal';
    }
    this.memoryState = {
      usedHeapMb: usedMb,
      heapLimitMb: limitMb,
      geometries: input.geometries,
      textures: input.textures,
      pressure,
      cleanupsPerformed: this.memoryState.cleanupsPerformed,
    };

    const shouldCleanupMemory =
      pressure === 'high' && input.elapsedSec - this.lastCleanupElapsedSec >= 20;

    // Predictive workload evaluation (anticipates Blood Moon, Titan duel, storms, crowds)
    this.lastPredictive = evaluatePredictiveWorkload(input.predictive);

    // Reversible thermal / GPU safety guard (hysteresis prevents flapping)
    if (this.frameTimeEma > 28.0 && !this.gpuGuardActive) {
      this.gpuGuardActive = true;
      this.pushLog(
        input.elapsedSec,
        'GPU Guard Active',
        `Smoothed frame time ${this.frameTimeEma.toFixed(1)} ms exceeded 28 ms threshold`,
        'warning'
      );
    } else if (this.frameTimeEma < 18.0 && this.gpuGuardActive) {
      this.gpuGuardActive = false;
      if (this.stabilityState.health === 'recovering') {
        this.stabilityState.health = 'healthy';
      }
      this.pushLog(
        input.elapsedSec,
        'GPU Guard Released',
        `Headroom restored (${this.frameTimeEma.toFixed(1)} ms)`,
        'recovered'
      );
    }

    // Delegate profile decision to DamSmartOptimizer (ONE unified owner!)
    const prevProfileId = this.smartOptimizer.profileId;
    const prevScale = input.currentRenderScale;
    const decision = this.smartOptimizer.recordFrame({
      elapsedSec: input.elapsedSec,
      frameTimeMs: this.frameTimeEma,
      cpuFrameMs: this.cpuTimeEma,
      drawCalls: input.drawCalls,
      currentRenderScale: input.currentRenderScale,
      isMobileDevice: input.isMobileDevice,
    });

    // Refine bottleneck with memory & network awareness
    if (pressure === 'high') {
      this.lastBottleneck = 'memory_pressure';
    } else if (typeof input.networkJitterMs === 'number' && input.networkJitterMs > 45) {
      this.lastBottleneck = 'network_jitter';
    } else {
      this.lastBottleneck = decision.bottleneck;
    }

    let nextScale = input.currentRenderScale;
    let changed = decision.profileChanged;
    let reason: string | null = decision.reason;

    // Automatic rollback check: if a quality UPGRADE caused severe frame-time regression, roll back!
    if (
      this.smartOptimizer.mode === 'full_auto' &&
      this.pendingCheck &&
      input.elapsedSec - this.pendingCheck.appliedAtSec >= 3.0
    ) {
      const check = this.pendingCheck;
      this.pendingCheck = null;
      if (this.frameTimeEma > check.baselineAvgMs * 1.28 && this.frameTimeEma > 20.0) {
        this.smartOptimizer.setMode('full_auto');
        // Revert to prior safe budget via private-safe override then back to auto
        const revertedBudget = SMART_GRAPHICS_PROFILES[check.prevProfileId];
        this.stabilityState.rollbacksCount++;
        this.adjustmentsCount++;
        this.lastDecisionElapsedSec = input.elapsedSec;
        nextScale = Math.min(check.prevScale, revertedBudget.targetRenderScale);
        changed = true;
        reason = `Rolled back upgrade after regression (${this.frameTimeEma.toFixed(1)} ms)`;
        this.pushLog(input.elapsedSec, 'Auto Rollback', reason, 'rollback');
        return {
          changed,
          budget: this.buildBudget(revertedBudget),
          renderScale: nextScale,
          fpsTarget: this.smartOptimizer.fpsTarget,
          status: 'recovering',
          bottleneck: this.lastBottleneck,
          gpuGuardActive: this.gpuGuardActive,
          shouldCleanupMemory,
          reason,
          predictive: this.lastPredictive,
        };
      }
    }

    if (this.smartOptimizer.mode === 'full_auto' && decision.profileChanged) {
      this.adjustmentsCount++;
      this.lastDecisionElapsedSec = input.elapsedSec;
      const isUpgrade =
        decision.status === 'recovering' && prevProfileId !== decision.newProfileId;
      if (isUpgrade) {
        this.pendingCheck = {
          prevProfileId,
          appliedProfileId: decision.newProfileId,
          prevScale,
          appliedAtSec: input.elapsedSec,
          baselineAvgMs: this.frameTimeEma,
        };
      }
      if (reason) {
        this.pushLog(
          input.elapsedSec,
          isUpgrade ? 'Quality Restored' : 'Quality Tuned',
          reason,
          isUpgrade ? 'recovered' : 'applied'
        );
      }
    }

    // Coordinated adaptive resolution scaling (no conflicting secondary loop!)
    if (
      input.adaptiveResolutionEnabled &&
      !input.isSoftwareGl &&
      this.smartOptimizer.mode === 'full_auto' &&
      input.elapsedSec >= 2.0 &&
      input.elapsedSec - this.lastScaleStepElapsedSec >= 2.2
    ) {
      const targetBudget = this.buildBudget(decision.budget);
      const minScale = input.isMobileDevice || input.preset === 'mobile_60fps' ? 0.62 : 0.68;
      const maxScale = Math.min(
        input.realisticMode && !input.isMobileDevice ? 1.15 : 1.0,
        targetBudget.targetRenderScale
      );
      const fpsTarget = this.smartOptimizer.fpsTarget;
      const targetMs =
        fpsTarget === 'unlimited' ? 1000 / 240 : 1000 / Math.min(240, fpsTarget);

      if (this.frameTimeEma > targetMs * 1.12 && nextScale > minScale) {
        const drop = this.frameTimeEma > targetMs * 1.45 ? 0.08 : 0.05;
        nextScale = Number(Math.max(minScale, nextScale - drop).toFixed(2));
        this.lastScaleStepElapsedSec = input.elapsedSec;
        changed = true;
      } else if (
        this.frameTimeEma < targetMs * 0.82 &&
        nextScale < maxScale &&
        input.elapsedSec - this.lastDecisionElapsedSec >= 1.5
      ) {
        nextScale = Number(Math.min(maxScale, nextScale + 0.03).toFixed(2));
        this.lastScaleStepElapsedSec = input.elapsedSec;
        changed = true;
      } else if (Math.abs(targetBudget.targetRenderScale - nextScale) >= 0.05 && decision.profileChanged) {
        nextScale = Math.max(minScale, Math.min(1.15, targetBudget.targetRenderScale));
        this.lastScaleStepElapsedSec = input.elapsedSec;
      }
    }

    if (
      this.stabilityState.health === 'recovering' &&
      !this.gpuGuardActive &&
      this.frameTimeEma < 18.5
    ) {
      this.stabilityState.health = 'healthy';
    }

    return {
      changed,
      budget: this.buildBudget(decision.budget),
      renderScale: nextScale,
      fpsTarget: this.smartOptimizer.fpsTarget,
      status: decision.status,
      bottleneck: this.lastBottleneck,
      gpuGuardActive: this.gpuGuardActive,
      shouldCleanupMemory,
      reason,
      predictive: this.lastPredictive,
    };
  }

  private recomputeFrameStats(): void {
    let sum = 0;
    let worst = 0;
    let secondWorst = 0;
    for (let i = 0; i < this.ringFilled; i++) {
      const v = this.ringMs[i];
      sum += v;
      if (v >= worst) {
        secondWorst = worst;
        worst = v;
      } else if (v > secondWorst) {
        secondWorst = v;
      }
    }
    const avgMs = sum / Math.max(1, this.ringFilled);
    this.cachedAvgFps = Math.max(1, Math.round(1000 / Math.max(0.5, avgMs)));
    if (this.ringFilled >= 60) {
      const pctMs = secondWorst > 0 ? secondWorst : worst;
      this.cachedOnePctLow = Math.max(1, Math.round(1000 / Math.max(0.5, pctMs)));
    }
  }

  private pushLog(
    elapsedSec: number,
    action: string,
    reason: string,
    outcome: OptimizationLogEntry['outcome']
  ): void {
    this.logs.unshift({
      id: this.logSeq++,
      elapsedSec: Number(elapsedSec.toFixed(1)),
      action,
      reason,
      outcome,
    });
    if (this.logs.length > 16) {
      this.logs.length = 16;
    }
  }

  public getSmartSnapshot(): SmartOptimizerSnapshot {
    return this.smartOptimizer.getSnapshot();
  }

  public getSnapshot(): PerformanceCoordinatorSnapshot {
    const base = this.smartOptimizer.getSnapshot();
    return {
      masterProfile: this.masterProfile,
      masterProfileLabel: MASTER_PROFILE_LABELS[this.masterProfile],
      mode: base.mode,
      status: base.status,
      smartProfileId: base.profileId,
      smartProfileLabel: base.profileLabel,
      currentFps: Math.max(1, Math.round(1000 / Math.max(0.5, this.frameTimeEma))),
      averageFps: this.ringFilled >= 12 ? this.cachedAvgFps : base.averageFps,
      onePctLowFps: this.cachedOnePctLow ?? base.onePctLowFps,
      frameTimeMs: Number(this.frameTimeEma.toFixed(1)),
      cpuFrameMs: Number(this.cpuTimeEma.toFixed(2)),
      spikeCount: this.spikeCount,
      fpsTarget: base.fpsTarget,
      resolutionScale: Number(this.latestScale.toFixed(2)),
      drawCalls: this.latestDrawCalls,
      triangles: this.latestTriangles,
      activeCreatures: this.latestCreatures,
      activeZones: this.latestActiveZones,
      culledZones: this.latestCulledZones,
      bottleneck: this.lastBottleneck,
      gpuGuardActive: this.gpuGuardActive,
      inputLatencyMs: this.latestInputLatencyMs,
      networkRttMs: this.latestNetworkRttMs,
      networkJitterMs: this.latestNetworkJitterMs,
      streamingPending: this.latestStreamingPending,
      streamingCompleted: this.latestStreamingCompleted,
      streamingFailed: this.latestStreamingFailed,
      frameHistoryMs: this.sparkHistory.slice(),
      predictive: this.lastPredictive,
      memory: { ...this.memoryState },
      stability: { ...this.stabilityState },
      capabilities: this.smartOptimizer.capabilities,
      budget: this.buildBudget(base.budget),
      recentLogs: this.logs.slice(0, 8),
      adjustmentsCount: this.adjustmentsCount,
    };
  }
}
