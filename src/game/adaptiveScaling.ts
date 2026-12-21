import { FpsTarget, GraphicsPreset } from './types';

export function getTargetFrameMs(fpsTarget?: FpsTarget): number {
  if (!fpsTarget || fpsTarget === 'unlimited') return 0;
  return 1000 / fpsTarget;
}

export function resolveAdaptiveTargetMs(fpsTarget: FpsTarget | undefined, isMobileDevice: boolean): number {
  if (isMobileDevice) return 1000 / 60;
  if (!fpsTarget || fpsTarget === 'unlimited') return 1000 / 240;
  // Cap aggressive downscale target at 240Hz budget (4.17ms) while still scaling smoothly
  return 1000 / Math.min(240, fpsTarget);
}

export const TARGET_1080P_MAX_PIXELS = 1920 * 1080; // 2,073,600 px
export const TARGET_1440P_MAX_PIXELS = 2560 * 1440; // 3,686,400 px

export interface AdaptivePixelRatioInput {
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  renderScale: number;
  preset: GraphicsPreset;
  realisticMode: boolean;
  isSoftwareGl: boolean;
  isMobileDevice: boolean;
}

export interface AdaptivePixelRatioResult {
  dpr: number;
  targetWidth: number;
  targetHeight: number;
}

export function computeAdaptive1080pPixelRatio(
  input: AdaptivePixelRatioInput
): AdaptivePixelRatioResult {
  const w = Math.max(1, input.viewportWidth);
  const h = Math.max(1, input.viewportHeight);

  if (input.isSoftwareGl) {
    return {
      dpr: 1,
      targetWidth: Math.round(w),
      targetHeight: Math.round(h),
    };
  }

  const isUltra1440 =
    input.preset === 'pc_ultra_rt' && input.realisticMode && !input.isMobileDevice;
  const maxPixels = isUltra1440 ? TARGET_1440P_MAX_PIXELS : TARGET_1080P_MAX_PIXELS;
  const area = w * h;
  const pixelBudgetMaxDpr = Math.sqrt(maxPixels / area);

  const tierDprCap = isUltra1440
    ? 2.0
    : input.isMobileDevice || input.preset === 'mobile_60fps'
    ? 1.5
    : 1.5;

  const nativeDpr = Math.max(0.75, input.devicePixelRatio || 1);
  const baseDpr = Math.min(nativeDpr, tierDprCap, pixelBudgetMaxDpr);
  const minDpr = input.isMobileDevice || input.preset === 'mobile_60fps' ? 0.65 : 0.7;
  const rawDpr = Math.max(minDpr, baseDpr * input.renderScale);

  // Quantize to 0.05 increments so WebGL render targets only reallocate on meaningful steps
  const quantizedDpr = Math.max(minDpr, Math.round(rawDpr * 20) / 20);

  return {
    dpr: Number(quantizedDpr.toFixed(2)),
    targetWidth: Math.max(1, Math.round(w * quantizedDpr)),
    targetHeight: Math.max(1, Math.round(h * quantizedDpr)),
  };
}

export interface AdaptiveScaleStepInput {
  currentScale: number;
  frameTimeMs: number;
  preset: GraphicsPreset;
  realisticMode: boolean;
  isMobileDevice: boolean;
  targetFrameMs?: number;
}

export function stepAdaptiveScale(input: AdaptiveScaleStepInput): number {
  const minScale =
    input.isMobileDevice || input.preset === 'mobile_60fps' ? 0.62 : 0.68;
  const maxScale = input.realisticMode && !input.isMobileDevice ? 1.15 : 1.0;

  const targetMs = input.targetFrameMs && input.targetFrameMs > 0 ? input.targetFrameMs : 16.67;
  const highThreshold = targetMs * 1.07;
  const severeThreshold = targetMs * 1.38;
  const lowThreshold = targetMs * 0.85;

  if (input.frameTimeMs > highThreshold && input.currentScale > minScale) {
    const drop = input.frameTimeMs > severeThreshold ? 0.08 : 0.05;
    return Number(Math.max(minScale, input.currentScale - drop).toFixed(2));
  }

  if (input.frameTimeMs < lowThreshold && input.currentScale < maxScale) {
    return Number(Math.min(maxScale, input.currentScale + 0.03).toFixed(2));
  }

  return input.currentScale;
}

export function detectConstrainedMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const lowMem = typeof mem === 'number' && mem > 0 && mem <= 4;
  const hasTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  return mobileUa || lowMem || (hasTouch && (typeof window !== 'undefined' ? window.innerWidth <= 1024 : false));
}

export function shouldStepAdaptiveResolution(params: {
  elapsedSec: number;
  lastStepElapsedSec: number;
  warmupSec?: number;
  cooldownSec?: number;
}): boolean {
  const warmup = params.warmupSec ?? 2.0;
  const cooldown = params.cooldownSec ?? 2.0;
  if (params.elapsedSec < warmup) return false;
  return params.elapsedSec - params.lastStepElapsedSec >= cooldown;
}

export function snapCoordToTexelGrid(coord: number, frustumSpanWorld: number, shadowMapSize: number): number {
  const texelWorld = frustumSpanWorld / Math.max(256, shadowMapSize);
  return Math.round(coord / texelWorld) * texelWorld;
}

export type PerformanceQualityTier = 'ultra' | 'high' | 'balanced' | 'performance';

export interface QualityTierBudget {
  tier: PerformanceQualityTier;
  planarReflectionIntervalFrames: number;
  planarReflectionResScale: number;
  maxPlanarReflWidth: number;
  bloomPassesEnabled: boolean;
  creatureFarLodInterval: number;
  particleDensityScale: number;
  shadowUpdateIntervalFrames: number;
}

const TIER_ORDER: readonly PerformanceQualityTier[] = [
  'performance',
  'balanced',
  'high',
  'ultra',
];

export function stepQualityTier(params: {
  currentTier: PerformanceQualityTier;
  frameTimeMs: number;
  preset: GraphicsPreset;
  realisticMode: boolean;
  isMobileDevice: boolean;
  targetFrameMs?: number;
}): PerformanceQualityTier {
  const { currentTier, frameTimeMs, preset, realisticMode, isMobileDevice } = params;
  const maxTier: PerformanceQualityTier =
    isMobileDevice || preset === 'mobile_60fps'
      ? 'balanced'
      : preset === 'pc_ultra_rt' && realisticMode
      ? 'ultra'
      : 'high';

  const curIdx = TIER_ORDER.indexOf(currentTier);
  const maxIdx = TIER_ORDER.indexOf(maxTier);

  const targetMs = params.targetFrameMs && params.targetFrameMs > 0 ? params.targetFrameMs : 16.67;
  const dropTwoMs = targetMs * 1.5;
  const dropOneMs = targetMs * 1.15;
  const upgradeMs = targetMs * 0.828;

  // Downgrade quickly if frame time spikes above target budget
  if (frameTimeMs > dropTwoMs && curIdx > 0) {
    return TIER_ORDER[Math.max(0, curIdx - 2)];
  }
  if (frameTimeMs > dropOneMs && curIdx > 0) {
    return TIER_ORDER[curIdx - 1];
  }

  // Upgrade conservatively with hysteresis when headroom exceeds target budget
  if (frameTimeMs < upgradeMs && curIdx < maxIdx) {
    return TIER_ORDER[curIdx + 1];
  }

  if (curIdx > maxIdx) return maxTier;
  return currentTier;
}

export function getQualityTierBudget(
  tier: PerformanceQualityTier,
  preset: GraphicsPreset,
  isMobileDevice: boolean
): QualityTierBudget {
  if (isMobileDevice || preset === 'mobile_60fps') {
    return {
      tier: tier === 'ultra' || tier === 'high' ? 'balanced' : tier,
      planarReflectionIntervalFrames: 4,
      planarReflectionResScale: 0.35,
      maxPlanarReflWidth: 512,
      bloomPassesEnabled: tier === 'balanced',
      creatureFarLodInterval: tier === 'performance' ? 6 : 4,
      particleDensityScale: tier === 'performance' ? 0.55 : 0.78,
      shadowUpdateIntervalFrames: tier === 'performance' ? 3 : 2,
    };
  }

  switch (tier) {
    case 'ultra':
      return {
        tier,
        planarReflectionIntervalFrames: 1,
        planarReflectionResScale: 0.5,
        maxPlanarReflWidth: 1024,
        bloomPassesEnabled: true,
        creatureFarLodInterval: 2,
        particleDensityScale: 1.0,
        shadowUpdateIntervalFrames: 1,
      };
    case 'high':
      return {
        tier,
        planarReflectionIntervalFrames: 2,
        planarReflectionResScale: 0.45,
        maxPlanarReflWidth: 896,
        bloomPassesEnabled: true,
        creatureFarLodInterval: 3,
        particleDensityScale: 0.9,
        shadowUpdateIntervalFrames: 1,
      };
    case 'balanced':
      return {
        tier,
        planarReflectionIntervalFrames: 3,
        planarReflectionResScale: 0.38,
        maxPlanarReflWidth: 640,
        bloomPassesEnabled: true,
        creatureFarLodInterval: 4,
        particleDensityScale: 0.75,
        shadowUpdateIntervalFrames: 2,
      };
    case 'performance':
      return {
        tier,
        planarReflectionIntervalFrames: 4,
        planarReflectionResScale: 0.3,
        maxPlanarReflWidth: 512,
        bloomPassesEnabled: false,
        creatureFarLodInterval: 6,
        particleDensityScale: 0.55,
        shadowUpdateIntervalFrames: 3,
      };
  }
}
