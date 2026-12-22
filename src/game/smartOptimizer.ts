import type { FpsTarget } from './types';

export type SmartOptimizerMode = 'full_auto' | 'manual_override';

export type SmartGraphicsProfileId =
  | 'ultra_performance'
  | 'performance'
  | 'balanced'
  | 'quality'
  | 'ultra_quality';

export type OptimizerBottleneck =
  | 'balanced'
  | 'gpu_fill'
  | 'shadow_pass'
  | 'cpu_sim'
  | 'draw_calls';

export type OptimizerStatus =
  | 'assessing'
  | 'optimal'
  | 'optimizing'
  | 'recovering'
  | 'manual';

export type AdaptiveFpsTarget = 30 | 60 | 120 | 144 | 240 | 360 | 500 | 'unlimited';

export interface CapabilityAssessment {
  deviceClass: 'mobile' | 'desktop_standard' | 'desktop_high';
  hardwareConcurrency: number | null; // measured browser API or null if unavailable
  deviceMemoryGb: number | null; // browser estimate or null if unavailable
  webglVersion: 'webgl2' | 'webgl1' | 'unavailable';
  maxTextureSize: number | null;
  rendererLabel: string | null;
  isSoftwareRenderer: boolean;
  displayRefreshEstimateHz: number | null; // estimated from rAF deltas, never fabricated
  assessmentSource: 'measured' | 'estimated';
  assessedAtMs: number;
}

export interface SmartProfileBudget {
  id: SmartGraphicsProfileId;
  label: string;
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
  engineTier: 'performance' | 'balanced' | 'high' | 'ultra';
}

export const SMART_GRAPHICS_PROFILES: Record<SmartGraphicsProfileId, SmartProfileBudget> = {
  ultra_performance: {
    id: 'ultra_performance',
    label: 'Ultra Performance',
    targetRenderScale: 0.65,
    shadowUpdateIntervalFrames: 4,
    shadowQualityScale: 0.5,
    reflectionIntervalFrames: 6,
    reflectionResScale: 0.25,
    bloomEnabled: false,
    particleDensityScale: 0.45,
    foliageDistanceScale: 0.55,
    waterDetailScale: 0.55,
    farCreatureLodInterval: 8,
    engineTier: 'performance',
  },
  performance: {
    id: 'performance',
    label: 'Performance',
    targetRenderScale: 0.78,
    shadowUpdateIntervalFrames: 3,
    shadowQualityScale: 0.7,
    reflectionIntervalFrames: 4,
    reflectionResScale: 0.32,
    bloomEnabled: false,
    particleDensityScale: 0.62,
    foliageDistanceScale: 0.72,
    waterDetailScale: 0.72,
    farCreatureLodInterval: 6,
    engineTier: 'performance',
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    targetRenderScale: 0.9,
    shadowUpdateIntervalFrames: 2,
    shadowQualityScale: 0.85,
    reflectionIntervalFrames: 3,
    reflectionResScale: 0.38,
    bloomEnabled: true,
    particleDensityScale: 0.8,
    foliageDistanceScale: 0.86,
    waterDetailScale: 0.85,
    farCreatureLodInterval: 4,
    engineTier: 'balanced',
  },
  quality: {
    id: 'quality',
    label: 'Quality',
    targetRenderScale: 1.0,
    shadowUpdateIntervalFrames: 1,
    shadowQualityScale: 1.0,
    reflectionIntervalFrames: 2,
    reflectionResScale: 0.45,
    bloomEnabled: true,
    particleDensityScale: 0.92,
    foliageDistanceScale: 0.95,
    waterDetailScale: 0.95,
    farCreatureLodInterval: 3,
    engineTier: 'high',
  },
  ultra_quality: {
    id: 'ultra_quality',
    label: 'Ultra Quality',
    targetRenderScale: 1.0,
    shadowUpdateIntervalFrames: 1,
    shadowQualityScale: 1.0,
    reflectionIntervalFrames: 1,
    reflectionResScale: 0.5,
    bloomEnabled: true,
    particleDensityScale: 1.0,
    foliageDistanceScale: 1.0,
    waterDetailScale: 1.0,
    farCreatureLodInterval: 2,
    engineTier: 'ultra',
  },
};

const PROFILE_ORDER: readonly SmartGraphicsProfileId[] = [
  'ultra_performance',
  'performance',
  'balanced',
  'quality',
  'ultra_quality',
];

export interface SmartOptimizerSnapshot {
  mode: SmartOptimizerMode;
  status: OptimizerStatus;
  profileId: SmartGraphicsProfileId;
  profileLabel: string;
  currentFps: number;
  frameTimeMs: number;
  averageFps: number;
  onePctLowFps: number | null; // null until enough real samples are collected
  resolutionScale: number;
  fpsTarget: AdaptiveFpsTarget;
  bottleneck: OptimizerBottleneck;
  budget: SmartProfileBudget;
  warnings: string[];
  capabilities: {
    deviceClass: CapabilityAssessment['deviceClass'];
    webglVersion: CapabilityAssessment['webglVersion'];
    hardwareConcurrency: number | null;
    deviceMemoryGb: number | null;
    maxTextureSize: number | null;
    displayRefreshEstimateHz: number | null;
    isSoftwareRenderer: boolean;
  };
  lastAdjustmentReason: string | null;
  adjustmentsCount: number;
}

export interface OptimizerStepInput {
  elapsedSec: number;
  frameTimeMs: number;
  cpuFrameMs?: number;
  drawCalls?: number;
  currentRenderScale: number;
  isMobileDevice: boolean;
}

export interface OptimizerStepDecision {
  profileChanged: boolean;
  newProfileId: SmartGraphicsProfileId;
  suggestedRenderScale: number;
  budget: SmartProfileBudget;
  status: OptimizerStatus;
  bottleneck: OptimizerBottleneck;
  reason: string | null;
}

export function probeBrowserCapabilities(gl?: WebGLRenderingContext | WebGL2RenderingContext | null): CapabilityAssessment {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const ua = nav?.userAgent || '';
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const cores =
    nav && typeof nav.hardwareConcurrency === 'number' && Number.isFinite(nav.hardwareConcurrency)
      ? nav.hardwareConcurrency
      : null;
  const rawMem = nav ? (nav as Navigator & { deviceMemory?: number }).deviceMemory : undefined;
  const deviceMemoryGb =
    typeof rawMem === 'number' && Number.isFinite(rawMem) && rawMem > 0 ? rawMem : null;

  let webglVersion: CapabilityAssessment['webglVersion'] = 'unavailable';
  let maxTextureSize: number | null = null;
  let rendererLabel: string | null = null;
  let isSoftwareRenderer = false;

  if (gl) {
    webglVersion = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
      ? 'webgl2'
      : 'webgl1';
    try {
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (typeof maxTex === 'number' && Number.isFinite(maxTex)) {
        maxTextureSize = maxTex;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const raw = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
        if (typeof raw === 'string' && raw.trim()) {
          rendererLabel = raw.trim().slice(0, 96);
          isSoftwareRenderer = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererLabel);
        }
      }
    } catch {
      // Some browsers restrict debug renderer info; leave as null honestly
    }
  }

  let deviceClass: CapabilityAssessment['deviceClass'] = 'desktop_standard';
  if (mobileUa || (deviceMemoryGb !== null && deviceMemoryGb <= 4)) {
    deviceClass = 'mobile';
  } else if (
    !isSoftwareRenderer &&
    (cores === null || cores >= 8) &&
    (deviceMemoryGb === null || deviceMemoryGb >= 8)
  ) {
    deviceClass = 'desktop_high';
  }

  return {
    deviceClass,
    hardwareConcurrency: cores,
    deviceMemoryGb,
    webglVersion,
    maxTextureSize,
    rendererLabel,
    isSoftwareRenderer,
    displayRefreshEstimateHz: null,
    assessmentSource: 'estimated',
    assessedAtMs: Date.now(),
  };
}

export function selectInitialProfile(cap: CapabilityAssessment): SmartGraphicsProfileId {
  if (cap.isSoftwareRenderer) return 'ultra_performance';
  if (cap.deviceClass === 'mobile') return 'balanced';
  if (cap.deviceClass === 'desktop_high') return 'quality';
  return 'balanced';
}

export function selectSustainableFpsTarget(
  cap: CapabilityAssessment,
  averageFps: number | null
): AdaptiveFpsTarget {
  if (cap.isSoftwareRenderer) return 30;
  if (cap.deviceClass === 'mobile') {
    if (averageFps !== null && averageFps >= 105) return 120;
    return 60;
  }
  const hz = cap.displayRefreshEstimateHz ?? 60;
  if (averageFps !== null) {
    if (averageFps >= 330 && hz >= 240) return 360;
    if (averageFps >= 210 && hz >= 144) return 240;
    if (averageFps >= 132) return 144;
    if (averageFps >= 108) return 120;
    if (averageFps >= 52) return 60;
    return 30;
  }
  if (hz >= 200) return 240;
  if (hz >= 130) return 144;
  if (hz >= 100) return 120;
  return 60;
}

export function toEngineFpsTarget(target: AdaptiveFpsTarget): FpsTarget {
  if (target === 30) return 60;
  return target;
}

export class DamSmartOptimizer {
  public mode: SmartOptimizerMode = 'full_auto';
  public profileId: SmartGraphicsProfileId = 'balanced';
  public fpsTarget: AdaptiveFpsTarget = 60;
  public status: OptimizerStatus = 'assessing';
  public bottleneck: OptimizerBottleneck = 'balanced';
  public capabilities: CapabilityAssessment;

  private readonly frameSamplesMs: number[] = [];
  private readonly maxSamples = 180;
  private refreshProbeDeltas: number[] = [];
  private lastAdjustmentElapsedSec = -10;
  private stableHeadroomSec = 0;
  private lastReason: string | null = null;
  private adjustmentsCount = 0;
  private latestFrameMs = 16.67;
  private latestScale = 1.0;

  constructor(gl?: WebGLRenderingContext | WebGL2RenderingContext | null) {
    this.capabilities = probeBrowserCapabilities(gl);
    this.profileId = selectInitialProfile(this.capabilities);
    this.fpsTarget = selectSustainableFpsTarget(this.capabilities, null);
  }

  public attachWebGLContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): void {
    this.capabilities = probeBrowserCapabilities(gl);
    if (this.mode === 'full_auto') {
      this.profileId = selectInitialProfile(this.capabilities);
      this.fpsTarget = selectSustainableFpsTarget(this.capabilities, null);
    }
  }

  public setMode(mode: SmartOptimizerMode): void {
    this.mode = mode;
    this.status = mode === 'manual_override' ? 'manual' : 'optimal';
  }

  public setManualProfile(profileId: SmartGraphicsProfileId): void {
    this.mode = 'manual_override';
    this.profileId = profileId;
    this.status = 'manual';
    this.lastReason = `Manual override: ${SMART_GRAPHICS_PROFILES[profileId].label}`;
  }

  public setManualFpsTarget(target: AdaptiveFpsTarget): void {
    this.fpsTarget = target;
  }

  public getBudget(): SmartProfileBudget {
    return SMART_GRAPHICS_PROFILES[this.profileId];
  }

  private getTargetBudgetMs(): number {
    if (this.fpsTarget === 'unlimited') return 1000 / 240;
    return 1000 / this.fpsTarget;
  }

  public estimateBottleneck(input: OptimizerStepInput): OptimizerBottleneck {
    const targetMs = this.getTargetBudgetMs();
    if (typeof input.cpuFrameMs === 'number' && input.cpuFrameMs > targetMs * 0.72) {
      return 'cpu_sim';
    }
    if (typeof input.drawCalls === 'number' && input.drawCalls > 650) {
      return 'draw_calls';
    }
    if (input.frameTimeMs > targetMs * 1.25 && input.currentRenderScale > 0.8) {
      return 'gpu_fill';
    }
    if (input.frameTimeMs > targetMs * 1.15) {
      return 'shadow_pass';
    }
    return 'balanced';
  }

  public recordFrame(input: OptimizerStepInput): OptimizerStepDecision {
    const ft = Math.max(0.5, Math.min(250, input.frameTimeMs));
    this.latestFrameMs = ft;
    this.latestScale = input.currentRenderScale;
    this.frameSamplesMs.push(ft);
    if (this.frameSamplesMs.length > this.maxSamples) {
      this.frameSamplesMs.shift();
    }

    // Estimate display refresh safely from first 24 frames (non-blocking)
    if (this.capabilities.displayRefreshEstimateHz === null && this.refreshProbeDeltas.length < 24) {
      if (ft >= 2 && ft <= 25) {
        this.refreshProbeDeltas.push(ft);
      }
      if (this.refreshProbeDeltas.length >= 24) {
        const sorted = [...this.refreshProbeDeltas].sort((a, b) => a - b);
        const fastQuartile = sorted[Math.floor(sorted.length * 0.25)];
        const estHz = Math.round(1000 / Math.max(2, fastQuartile));
        const snapped =
          estHz >= 210 ? 240 : estHz >= 132 ? 144 : estHz >= 108 ? 120 : estHz >= 78 ? 90 : 60;
        this.capabilities = {
          ...this.capabilities,
          displayRefreshEstimateHz: snapped,
          assessmentSource: 'measured',
        };
        if (this.mode === 'full_auto') {
          this.fpsTarget = selectSustainableFpsTarget(this.capabilities, this.computeAverageFps());
        }
        this.status = 'optimal';
      }
    }

    this.bottleneck = this.estimateBottleneck(input);
    const currentBudget = SMART_GRAPHICS_PROFILES[this.profileId];

    if (this.mode === 'manual_override') {
      this.status = 'manual';
      return {
        profileChanged: false,
        newProfileId: this.profileId,
        suggestedRenderScale: input.currentRenderScale,
        budget: currentBudget,
        status: this.status,
        bottleneck: this.bottleneck,
        reason: null,
      };
    }

    // Wait for non-blocking startup warmup & adjustment cooldown (hysteresis)
    if (input.elapsedSec < 2.0 || this.frameSamplesMs.length < 20) {
      this.status = 'assessing';
      return {
        profileChanged: false,
        newProfileId: this.profileId,
        suggestedRenderScale: currentBudget.targetRenderScale,
        budget: currentBudget,
        status: this.status,
        bottleneck: this.bottleneck,
        reason: null,
      };
    }

    const avgMs = this.computeAverageFrameMs();
    const targetMs = this.getTargetBudgetMs();
    const idx = PROFILE_ORDER.indexOf(this.profileId);
    const cooldownSec = 2.5;
    const canAdjust = input.elapsedSec - this.lastAdjustmentElapsedSec >= cooldownSec;

    // Frame-time drop detection
    if (avgMs > targetMs * 1.22 && idx > 0 && canAdjust) {
      const step = avgMs > targetMs * 1.65 ? 2 : 1;
      const nextIdx = Math.max(0, idx - step);
      const nextId = PROFILE_ORDER[nextIdx];
      this.profileId = nextId;
      this.lastAdjustmentElapsedSec = input.elapsedSec;
      this.stableHeadroomSec = 0;
      this.status = 'optimizing';
      this.adjustmentsCount++;
      this.lastReason = `Reduced to ${SMART_GRAPHICS_PROFILES[nextId].label} (${this.bottleneck})`;
      return {
        profileChanged: true,
        newProfileId: nextId,
        suggestedRenderScale: SMART_GRAPHICS_PROFILES[nextId].targetRenderScale,
        budget: SMART_GRAPHICS_PROFILES[nextId],
        status: this.status,
        bottleneck: this.bottleneck,
        reason: this.lastReason,
      };
    }

    // Gradual recovery when sustained headroom exists
    const maxIdx =
      this.capabilities.isSoftwareRenderer
        ? 0
        : input.isMobileDevice
        ? PROFILE_ORDER.indexOf('balanced')
        : PROFILE_ORDER.length - 1;

    if (avgMs < targetMs * 0.78 && idx < maxIdx) {
      this.stableHeadroomSec += ft / 1000;
      if (this.stableHeadroomSec >= 4.0 && canAdjust) {
        const nextId = PROFILE_ORDER[idx + 1];
        this.profileId = nextId;
        this.lastAdjustmentElapsedSec = input.elapsedSec;
        this.stableHeadroomSec = 0;
        this.status = 'recovering';
        this.adjustmentsCount++;
        this.lastReason = `Restored quality to ${SMART_GRAPHICS_PROFILES[nextId].label}`;
        return {
          profileChanged: true,
          newProfileId: nextId,
          suggestedRenderScale: SMART_GRAPHICS_PROFILES[nextId].targetRenderScale,
          budget: SMART_GRAPHICS_PROFILES[nextId],
          status: this.status,
          bottleneck: this.bottleneck,
          reason: this.lastReason,
        };
      }
    } else {
      this.stableHeadroomSec = 0;
      this.status = avgMs <= targetMs * 1.12 ? 'optimal' : 'optimizing';
    }

    return {
      profileChanged: false,
      newProfileId: this.profileId,
      suggestedRenderScale: Math.min(currentBudget.targetRenderScale, input.currentRenderScale),
      budget: currentBudget,
      status: this.status,
      bottleneck: this.bottleneck,
      reason: null,
    };
  }

  public computeAverageFrameMs(): number {
    if (this.frameSamplesMs.length === 0) return 16.67;
    let sum = 0;
    for (let i = 0; i < this.frameSamplesMs.length; i++) sum += this.frameSamplesMs[i];
    return sum / this.frameSamplesMs.length;
  }

  public computeAverageFps(): number {
    const avgMs = this.computeAverageFrameMs();
    return Math.max(1, Math.round(1000 / Math.max(0.5, avgMs)));
  }

  public computeOnePctLowFps(): number | null {
    // Only report 1% low once we have at least 60 real samples
    if (this.frameSamplesMs.length < 60) return null;
    const sorted = [...this.frameSamplesMs].sort((a, b) => b - a);
    const worstCount = Math.max(1, Math.floor(sorted.length * 0.01));
    let sum = 0;
    for (let i = 0; i < worstCount; i++) sum += sorted[i];
    const p99Ms = sum / worstCount;
    return Math.max(1, Math.round(1000 / Math.max(0.5, p99Ms)));
  }

  public getSnapshot(): SmartOptimizerSnapshot {
    const currentFps = Math.max(1, Math.round(1000 / Math.max(0.5, this.latestFrameMs)));
    const averageFps = this.computeAverageFps();
    const onePctLowFps = this.computeOnePctLowFps();
    const warnings: string[] = [];

    if (this.capabilities.isSoftwareRenderer) {
      warnings.push('Software WebGL renderer detected — reduced effects active.');
    }
    if (onePctLowFps !== null && onePctLowFps < 28) {
      warnings.push(`1% low dipped to ${onePctLowFps} FPS (bottleneck: ${this.bottleneck.replace('_', ' ')}).`);
    } else if (this.status === 'optimizing' && averageFps < 35) {
      warnings.push('Frame pacing below comfort target — auto-tuning active.');
    }

    return {
      mode: this.mode,
      status: this.status,
      profileId: this.profileId,
      profileLabel: SMART_GRAPHICS_PROFILES[this.profileId].label,
      currentFps,
      frameTimeMs: Number(this.latestFrameMs.toFixed(1)),
      averageFps,
      onePctLowFps,
      resolutionScale: Number(this.latestScale.toFixed(2)),
      fpsTarget: this.fpsTarget,
      bottleneck: this.bottleneck,
      budget: SMART_GRAPHICS_PROFILES[this.profileId],
      warnings,
      capabilities: {
        deviceClass: this.capabilities.deviceClass,
        webglVersion: this.capabilities.webglVersion,
        hardwareConcurrency: this.capabilities.hardwareConcurrency,
        deviceMemoryGb: this.capabilities.deviceMemoryGb,
        maxTextureSize: this.capabilities.maxTextureSize,
        displayRefreshEstimateHz: this.capabilities.displayRefreshEstimateHz,
        isSoftwareRenderer: this.capabilities.isSoftwareRenderer,
      },
      lastAdjustmentReason: this.lastReason,
      adjustmentsCount: this.adjustmentsCount,
    };
  }
}
