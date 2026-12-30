import React from 'react';
import { Monitor, RotateCcw, Smartphone, Sparkles, Trash2, X } from 'lucide-react';
import { FpsTarget, GraphicsPreset, GraphicsSettings, PerfStatsTelemetry, TimeOfDay } from '../game/types';
import type { SmartOptimizerMode, SmartOptimizerSnapshot } from '../game/smartOptimizer';
import { MASTER_PROFILE_LABELS, type MasterPerformanceProfile } from '../game/performanceCoordinator';

const MASTER_PROFILE_OPTIONS: ReadonlyArray<{
  value: MasterPerformanceProfile;
  hint: string;
}> = [
  { value: 'smart_adaptive', hint: 'Auto-tuned (Default)' },
  { value: 'ultra_realism', hint: 'Max visual fidelity' },
  { value: 'balanced', hint: 'Quality & smoothness' },
  { value: 'high_performance', hint: 'High FPS priority' },
];

const FPS_TARGET_OPTIONS: ReadonlyArray<{ value: FpsTarget; label: string }> = [
  { value: 60, label: '60' },
  { value: 120, label: '120' },
  { value: 144, label: '144' },
  { value: 240, label: '240' },
  { value: 360, label: '360' },
  { value: 500, label: '500+' },
  { value: 'unlimited', label: 'UNL' },
];

interface GraphicsModalProps {
  open: boolean;
  settings: GraphicsSettings;
  fps: number;
  renderResolution: string;
  renderScale: number;
  perfStats?: PerfStatsTelemetry;
  smartOptimizer?: SmartOptimizerSnapshot;
  showOptimizerOverlay?: boolean;
  onToggleOptimizerOverlay?: (show: boolean) => void;
  onSetOptimizerMode?: (mode: SmartOptimizerMode) => void;
  onSetPerformanceProfile?: (profile: MasterPerformanceProfile) => void;
  onResetPerformanceDefaults?: () => void;
  onCleanupMemory?: () => void;
  onOpenPrivacyPolicy?: () => void;
  onChange: (next: GraphicsSettings) => void;
  onClose: () => void;
}

export const GraphicsModal: React.FC<GraphicsModalProps> = ({
  open,
  settings,
  fps,
  renderResolution,
  renderScale,
  perfStats,
  smartOptimizer,
  showOptimizerOverlay = false,
  onToggleOptimizerOverlay,
  onSetOptimizerMode,
  onSetPerformanceProfile,
  onResetPerformanceDefaults,
  onCleanupMemory,
  onOpenPrivacyPolicy,
  onChange,
  onClose,
}) => {
  if (!open) return null;

  const selectPreset = (preset: GraphicsPreset) => {
    if (preset === 'pc_ultra_rt') {
      onChange({
        ...settings,
        preset,
        rayTracedReflections: true,
        bloomEnabled: true,
        shadowsEnabled: true,
        adaptiveResolution: false,
      });
    } else if (preset === 'high_performance') {
      onChange({
        ...settings,
        preset,
        rayTracedReflections: false,
        bloomEnabled: false,
        shadowsEnabled: true,
        adaptiveResolution: true,
      });
    } else {
      onChange({
        ...settings,
        preset,
        rayTracedReflections: false,
        bloomEnabled: false,
        shadowsEnabled: true,
        adaptiveResolution: true,
      });
    }
  };

  const toggleRealistic = () => {
    const next = !settings.realisticMode;
    onChange({
      ...settings,
      realisticMode: next,
      rayTracedReflections: next,
      bloomEnabled: next,
      shadowsEnabled: true,
      rainEnabled: next ? true : settings.rainEnabled,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-white/15 rounded-lg p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              GRAPHICS & PERFORMANCE ENGINE
            </h2>
            <p className="text-xs text-zinc-400 font-mono-num">
              Live Output: {renderResolution} · {fps} FPS · Scale {Math.round(renderScale * 100)}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-md bg-zinc-900 hover:bg-red-700 border border-white/15 text-zinc-200 hover:text-white cursor-pointer flex items-center gap-1 text-xs font-bold"
            aria-label="Close graphics settings"
          >
            <X className="w-4 h-4" />
            <span>EXIT</span>
          </button>
        </div>

        <div className="space-y-4">
          {/* CENTRAL PERFORMANCE COORDINATOR (Default: Smart Adaptive) */}
          {smartOptimizer && (
            <div className="rounded-lg bg-slate-900/90 border border-sky-400/30 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-xs font-bold tracking-wide text-sky-300">
                    PERFORMANCE COORDINATOR (
                    {perfStats?.coordinator?.masterProfileLabel ??
                      (smartOptimizer.mode === 'full_auto' ? 'Smart Adaptive' : 'Manual')}
                    )
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-300 mt-0.5">
                    Avg {perfStats?.coordinator?.averageFps ?? smartOptimizer.averageFps} FPS · 1% Low{' '}
                    {perfStats?.coordinator?.onePctLowFps ?? smartOptimizer.onePctLowFps ?? '—'} ·{' '}
                    {(perfStats?.coordinator?.frameTimeMs ?? smartOptimizer.frameTimeMs).toFixed(1)} ms
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetOptimizerMode?.('full_auto')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      smartOptimizer.mode === 'full_auto'
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    Full Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetOptimizerMode?.('manual_override')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      smartOptimizer.mode === 'manual_override'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    Manual
                  </button>
                </div>
              </div>

              {/* 4 Master Performance Profiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {MASTER_PROFILE_OPTIONS.map((opt) => {
                  const active =
                    (perfStats?.coordinator?.masterProfile ?? 'smart_adaptive') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onSetPerformanceProfile?.(opt.value)}
                      className={`px-2 py-2 rounded border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <div className="text-[11px] font-bold leading-tight">
                        {MASTER_PROFILE_LABELS[opt.value]}
                      </div>
                      <div className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Honest Hardware & Bottleneck Readout */}
              {perfStats?.coordinator && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-[10.5px] font-mono-num text-slate-300 bg-slate-950/60 border border-white/10 rounded p-2">
                  <div>
                    <span className="text-slate-500">Device: </span>
                    <span className="uppercase text-slate-100">
                      {perfStats.coordinator.capabilities.deviceClass.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Cores: </span>
                    <span className="text-slate-100">
                      {perfStats.coordinator.capabilities.hardwareConcurrency ?? 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">RAM: </span>
                    <span className="text-slate-100">
                      {perfStats.coordinator.capabilities.deviceMemoryGb !== null
                        ? `${perfStats.coordinator.capabilities.deviceMemoryGb} GB`
                        : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Bottleneck: </span>
                    <span className="text-emerald-300 capitalize">
                      {perfStats.coordinator.bottleneck.replace('_', ' ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Load: </span>
                    <span className="text-sky-300 capitalize">
                      {perfStats.coordinator.predictive.level} ({perfStats.coordinator.predictive.score})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">Stability: </span>
                    <span className="text-emerald-300 capitalize">
                      {perfStats.coordinator.stability.health}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={showOptimizerOverlay}
                    onChange={(e) => onToggleOptimizerOverlay?.(e.target.checked)}
                    className="accent-sky-400"
                  />
                  <span>Show Performance Monitor</span>
                </label>
                <div className="flex items-center gap-2">
                  {onCleanupMemory && (
                    <button
                      type="button"
                      onClick={onCleanupMemory}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Cleanup Cache</span>
                    </button>
                  )}
                  {onResetPerformanceDefaults && (
                    <button
                      type="button"
                      onClick={onResetPerformanceDefaults}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Defaults</span>
                    </button>
                  )}
                  {onOpenPrivacyPolicy && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPrivacyPolicy();
                      }}
                      className="text-sky-300 hover:underline cursor-pointer text-[11px]"
                    >
                      Privacy Policy
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Master Realistic Mode Toggle */}
          <button
            onClick={toggleRealistic}
            className={`w-full p-3.5 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
              settings.realisticMode
                ? 'bg-sky-500/20 border-sky-400 shadow-lg'
                : 'bg-zinc-900 border-white/15 hover:border-white/35'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                <Sparkles
                  className={`w-4 h-4 ${settings.realisticMode ? 'text-sky-300' : 'text-zinc-400'}`}
                />
                REALISTIC MODE (5× ULTRA WATER, UNDERWATER OPTICS & RT)
              </div>
              <div className="text-xs text-zinc-300 mt-1">
                Upgrades resolution up to 2.0× DPR, crystal alpine water with Snell&apos;s Window &amp; caustics, volumetric sun shafts, bio-luminescent foundation reef, AI intake schooling, wet dam reflections, 5× splashes &amp; ACES RT bloom.
              </div>
            </div>
            <div
              className={`px-3 py-1.5 rounded font-display text-xs font-bold shrink-0 ${
                settings.realisticMode
                  ? 'bg-sky-400 text-zinc-950'
                  : 'bg-zinc-800 text-zinc-300 border border-white/15'
              }`}
            >
              {settings.realisticMode ? 'ON' : 'OFF'}
            </div>
          </button>

          <div>
            <div className="text-xs font-semibold text-zinc-300 mb-2">
              Rendering Target Profile
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                onClick={() => selectPreset('high_performance')}
                className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  settings.preset === 'high_performance'
                    ? 'bg-sky-500/15 border-sky-400 text-white'
                    : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display font-bold text-xs">
                  <Monitor className="w-3.5 h-3.5 text-sky-400" />
                  High Performance (240+ FPS)
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  240–500+ FPS capable · crisp 1080p single-pass PBR &amp; static-frozen world
                </div>
              </button>

              <button
                onClick={() => selectPreset('pc_ultra_rt')}
                className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  settings.preset === 'pc_ultra_rt'
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display font-bold text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  PC Ultra RT
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  Physics-based IBL, planar/cube reflections, volumetric shafts &amp; 4096px soft shadows
                </div>
              </button>

              <button
                onClick={() => selectPreset('mobile_60fps')}
                className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                  settings.preset === 'mobile_60fps'
                    ? 'bg-emerald-500/15 border-emerald-400 text-white'
                    : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-white/30'
                }`}
              >
                <div className="flex items-center gap-1.5 font-display font-bold text-xs">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  Mobile 60 FPS Adaptive
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  Analytic mobile water shaders + crisp 1080p pixel-budget 60 FPS scaling
                </div>
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-zinc-300">
                FPS Target &amp; Frame Limiter
              </span>
              <span className="text-[11px] font-mono-num text-zinc-400">
                {settings.fpsTarget === 'unlimited'
                  ? 'Unlimited (display refresh pace)'
                  : `${settings.fpsTarget ?? 240} FPS cap`}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {FPS_TARGET_OPTIONS.map((opt) => {
                const active = (settings.fpsTarget ?? 240) === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => onChange({ ...settings, fpsTarget: opt.value })}
                    className={`py-1.5 rounded text-[11px] font-mono-num font-bold border cursor-pointer transition-colors ${
                      active
                        ? opt.value === 'unlimited'
                          ? 'bg-amber-400 text-zinc-950 border-amber-300'
                          : 'bg-emerald-400 text-zinc-950 border-emerald-300'
                        : 'bg-zinc-900 text-zinc-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between p-2.5 rounded bg-zinc-900 border border-white/10 text-xs cursor-pointer">
              <span>1080p Adaptive Scaling</span>
              <input
                type="checkbox"
                checked={settings.adaptiveResolution}
                onChange={(e) => onChange({ ...settings, adaptiveResolution: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded bg-zinc-900 border border-white/10 text-xs cursor-pointer">
              <span>RT Reflections</span>
              <input
                type="checkbox"
                checked={settings.rayTracedReflections}
                onChange={(e) => onChange({ ...settings, rayTracedReflections: e.target.checked })}
                className="accent-amber-500"
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded bg-zinc-900 border border-white/10 text-xs cursor-pointer">
              <span>HDR Bloom</span>
              <input
                type="checkbox"
                checked={settings.bloomEnabled}
                onChange={(e) => onChange({ ...settings, bloomEnabled: e.target.checked })}
                className="accent-amber-500"
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded bg-zinc-900 border border-white/10 text-xs cursor-pointer">
              <span>Storm Rain FX</span>
              <input
                type="checkbox"
                checked={settings.rainEnabled}
                onChange={(e) => onChange({ ...settings, rainEnabled: e.target.checked })}
                className="accent-sky-500"
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded bg-zinc-900 border border-white/10 text-xs cursor-pointer col-span-2">
              <span>Real-Time FPS &amp; Frame-Time Counter</span>
              <input
                type="checkbox"
                checked={settings.showFpsCounter !== false}
                onChange={(e) => onChange({ ...settings, showFpsCounter: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-semibold text-zinc-300 mb-1.5">Atmosphere & Weather</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['dusk', 'storm', 'daylight', 'night'] as TimeOfDay[]).map((tod) => (
                  <button
                    key={tod}
                    onClick={() => onChange({ ...settings, timeOfDay: tod })}
                    className={`py-1.5 rounded text-xs font-medium capitalize border cursor-pointer ${
                      settings.timeOfDay === tod
                        ? 'bg-white text-zinc-950 border-white'
                        : 'bg-zinc-900 text-zinc-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    {tod}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-zinc-300 mb-1.5">Touch Controls</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['auto', 'on', 'off'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onChange({ ...settings, touchControlsMode: mode })}
                    className={`py-1.5 rounded text-xs font-medium uppercase border cursor-pointer ${
                      settings.touchControlsMode === mode
                        ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-bold'
                        : 'bg-zinc-900 text-zinc-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {perfStats && (
            <div className="rounded-lg bg-zinc-900/90 border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-bold tracking-wide text-zinc-200">
                  RENDERING DIAGNOSTICS &amp; PIPELINE TELEMETRY
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-mono-num uppercase font-bold ${
                    perfStats.qualityTier === 'ultra'
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                      : perfStats.qualityTier === 'high'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : perfStats.qualityTier === 'balanced'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                  }`}
                >
                  TIER: {perfStats.qualityTier}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
                <div className="rounded bg-zinc-950/80 border border-white/5 px-2.5 py-1.5">
                  <div className="text-[10px] text-zinc-400">FRAME PACE</div>
                  <div className="text-white font-semibold">
                    {perfStats.fps} FPS · {perfStats.frameTimeMs.toFixed(1)} ms
                  </div>
                </div>
                <div className="rounded bg-zinc-950/80 border border-white/5 px-2.5 py-1.5">
                  <div className="text-[10px] text-zinc-400">DRAW CALLS</div>
                  <div className="text-white font-semibold">
                    {perfStats.drawCalls}{' '}
                    <span className="text-emerald-400">(-{perfStats.drawCallsSaved})</span>
                  </div>
                </div>
                <div className="rounded bg-zinc-950/80 border border-white/5 px-2.5 py-1.5">
                  <div className="text-[10px] text-zinc-400">TRIANGLES</div>
                  <div className="text-white font-semibold">
                    {(perfStats.triangles / 1000).toFixed(1)}k
                  </div>
                </div>
                <div className="rounded bg-zinc-950/80 border border-white/5 px-2.5 py-1.5">
                  <div className="text-[10px] text-zinc-400">PLANAR REFL</div>
                  <div className="text-white font-semibold">
                    {perfStats.planarReflectionMs.toFixed(2)} ms
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num text-zinc-300">
                <div>
                  1% Low:{' '}
                  <span className="text-sky-300 font-semibold">
                    {perfStats.onePctLowFps ?? perfStats.fps} FPS
                  </span>
                </div>
                <div>
                  CPU Frame:{' '}
                  <span className="text-white">
                    {typeof perfStats.cpuFrameMs === 'number'
                      ? `${perfStats.cpuFrameMs.toFixed(2)} ms`
                      : 'N/A'}
                  </span>
                </div>
                <div>
                  Geo/Tex:{' '}
                  <span className="text-white">
                    {perfStats.geometries} / {perfStats.textures}
                  </span>
                </div>
                <div>
                  Guard:{' '}
                  <span className={perfStats.gpuGuardActive ? 'text-amber-300 font-bold' : 'text-emerald-400'}>
                    {perfStats.gpuGuardActive ? 'ACTIVE' : 'OK'}
                  </span>
                </div>
                <div>
                  Shadow Culled: <span className="text-emerald-400">{perfStats.culledShadowCasters}</span>
                </div>
                <div>
                  Heap:{' '}
                  <span className="text-white">
                    {perfStats.memoryMb !== null ? `${perfStats.memoryMb} MB` : 'N/A'}
                  </span>
                </div>
              </div>

              <div className="text-[11px] font-mono-num text-zinc-400 pt-1 border-t border-white/10 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Active:{' '}
                  <span className="text-sky-300">
                    {perfStats.activeZones.length > 0 ? perfStats.activeZones.join(', ') : 'none'}
                  </span>
                </span>
                <span>
                  Culled:{' '}
                  <span className="text-zinc-300">
                    {perfStats.culledZones.length > 0 ? perfStats.culledZones.join(', ') : 'none'}
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
