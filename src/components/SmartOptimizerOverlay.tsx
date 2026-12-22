import React from 'react';
import { Activity, X } from 'lucide-react';
import type { SmartOptimizerSnapshot } from '../game/smartOptimizer';

interface SmartOptimizerOverlayProps {
  visible: boolean;
  snapshot: SmartOptimizerSnapshot | undefined;
  onHide: () => void;
}

export const SmartOptimizerOverlay: React.FC<SmartOptimizerOverlayProps> = ({
  visible,
  snapshot,
  onHide,
}) => {
  if (!visible || !snapshot) return null;

  return (
    <aside
      aria-label="Dam Smart Optimizer Overlay"
      className="fixed top-14 left-3 z-30 pointer-events-auto w-60 bg-slate-950/82 backdrop-blur-sm border border-white/15 rounded-lg p-3 shadow-xl text-xs font-mono-num text-slate-200"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
        <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
          <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Smart Optimizer</span>
        </div>
        <button
          type="button"
          onClick={onHide}
          className="text-slate-400 hover:text-white cursor-pointer"
          aria-label="Hide optimizer overlay"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between">
          <span className="text-slate-400">FPS / Frame</span>
          <span className="text-white font-semibold">
            {snapshot.currentFps} · {snapshot.frameTimeMs.toFixed(1)} ms
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Avg / 1% Low</span>
          <span className="text-white">
            {snapshot.averageFps} / {snapshot.onePctLowFps !== null ? snapshot.onePctLowFps : '—'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Target</span>
          <span className="text-sky-300">
            {snapshot.fpsTarget === 'unlimited' ? 'Unlimited' : `${snapshot.fpsTarget} FPS`}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Res Scale</span>
          <span className="text-white">{Math.round(snapshot.resolutionScale * 100)}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Profile</span>
          <span className="text-amber-300">{snapshot.profileLabel}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Status</span>
          <span className="capitalize text-emerald-300">
            {snapshot.mode === 'full_auto' ? 'Auto' : 'Manual'} · {snapshot.status}
          </span>
        </div>
      </div>

      {snapshot.warnings.length > 0 && (
        <div className="mt-2 pt-2 border-t border-white/10 text-[10px] text-amber-300 leading-snug">
          {snapshot.warnings[0]}
        </div>
      )}
    </aside>
  );
};
