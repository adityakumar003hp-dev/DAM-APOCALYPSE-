import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp, X } from 'lucide-react';
import type { SmartOptimizerSnapshot } from '../game/smartOptimizer';
import type { PerfStatsTelemetry } from '../game/types';

interface SmartOptimizerOverlayProps {
  visible: boolean;
  snapshot: SmartOptimizerSnapshot | undefined;
  perfStats?: PerfStatsTelemetry;
  onHide: () => void;
}

const BOTTLENECK_LABELS: Record<string, string> = {
  balanced: 'Balanced',
  gpu_fill: 'GPU Fill',
  shadow_pass: 'Shadow Pass',
  cpu_sim: 'CPU Sim',
  draw_calls: 'Draw Calls',
  memory_pressure: 'Memory',
  network_jitter: 'Network Jitter',
};

const FrameSparkline: React.FC<{ samples: number[]; targetMs: number }> = ({
  samples,
  targetMs,
}) => {
  if (samples.length < 2) return null;
  const width = 240;
  const height = 38;
  const maxMs = Math.max(targetMs * 1.4, ...samples, 20);
  const points = samples
    .map((ms, idx) => {
      const x = (idx / Math.max(1, samples.length - 1)) * width;
      const y = height - Math.min(1, ms / maxMs) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const targetY = height - Math.min(1, targetMs / maxMs) * (height - 4) - 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-10 bg-slate-900/90 border border-white/10 rounded"
      aria-label="Frame time sparkline"
    >
      <line
        x1={0}
        y1={targetY}
        x2={width}
        y2={targetY}
        stroke="#38bdf8"
        strokeOpacity="0.45"
        strokeDasharray="3 3"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        stroke="#34d399"
        strokeWidth={1.6}
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

export const SmartOptimizerOverlay: React.FC<SmartOptimizerOverlayProps> = ({
  visible,
  snapshot,
  perfStats,
  onHide,
}) => {
  const [expanded, setExpanded] = useState(true);
  if (!visible || !snapshot) return null;

  const coord = perfStats?.coordinator;
  const currentFps = coord?.currentFps ?? snapshot.currentFps;
  const avgFps = coord?.averageFps ?? snapshot.averageFps;
  const onePctLow = coord?.onePctLowFps ?? snapshot.onePctLowFps;
  const frameMs = coord?.frameTimeMs ?? snapshot.frameTimeMs;
  const cpuMs = coord?.cpuFrameMs ?? null;
  const fpsTarget = coord?.fpsTarget ?? snapshot.fpsTarget;
  const targetMs = fpsTarget === 'unlimited' ? 1000 / 240 : 1000 / Math.min(240, fpsTarget);
  const resScale = coord?.resolutionScale ?? snapshot.resolutionScale;
  const profileLabel = coord?.masterProfileLabel ?? snapshot.profileLabel;
  const bottleneckLabel = coord ? (BOTTLENECK_LABELS[coord.bottleneck] ?? coord.bottleneck) : '—';
  const mem = coord?.memory;
  const stability = coord?.stability;
  const pred = coord?.predictive;
  const logs = coord?.recentLogs.slice(0, 4) ?? [];

  const healthColor =
    stability?.health === 'degraded'
      ? 'text-rose-300'
      : stability?.health === 'recovering'
      ? 'text-amber-300'
      : 'text-emerald-300';

  return (
    <aside
      aria-label="Performance Coordinator Monitor"
      className="fixed top-14 left-3 z-30 pointer-events-auto w-[272px] bg-[#061124]/94 border border-sky-400/25 rounded-lg p-3 shadow-2xl text-[11px] font-mono-num text-slate-200"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
        <div className="flex items-center gap-1.5 text-sky-300 font-semibold">
          <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Perf Monitor</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-slate-400 hover:text-white cursor-pointer p-0.5"
            aria-label={expanded ? 'Collapse performance monitor' : 'Expand performance monitor'}
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onHide}
            className="text-slate-400 hover:text-white cursor-pointer p-0.5"
            aria-label="Hide optimizer overlay"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Headline FPS / Frame / Res Row */}
      <div className="grid grid-cols-3 gap-1.5 text-center mb-2">
        <div className="bg-slate-900/90 border border-white/10 rounded py-1">
          <div className="text-[9px] text-slate-400 uppercase">FPS</div>
          <div className="text-sm font-bold text-white leading-tight">{currentFps}</div>
        </div>
        <div className="bg-slate-900/90 border border-white/10 rounded py-1">
          <div className="text-[9px] text-slate-400 uppercase">1% Low</div>
          <div className="text-sm font-bold text-sky-300 leading-tight">
            {onePctLow !== null ? onePctLow : '—'}
          </div>
        </div>
        <div className="bg-slate-900/90 border border-white/10 rounded py-1">
          <div className="text-[9px] text-slate-400 uppercase">Frame</div>
          <div className="text-sm font-bold text-emerald-300 leading-tight">
            {frameMs.toFixed(1)}<span className="text-[9px] font-normal">ms</span>
          </div>
        </div>
      </div>

      {coord && coord.frameHistoryMs.length >= 2 && (
        <div className="mb-2">
          <FrameSparkline samples={coord.frameHistoryMs} targetMs={targetMs} />
        </div>
      )}

      {expanded && (
        <div className="space-y-1 tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-400">Avg / CPU</span>
            <span className="text-white">
              {avgFps} FPS · {cpuMs !== null ? `${cpuMs.toFixed(2)} ms` : '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Profile</span>
            <span className="text-amber-300 truncate max-w-[140px]">{profileLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Target / Scale</span>
            <span className="text-sky-300">
              {fpsTarget === 'unlimited' ? 'UNL' : `${fpsTarget}`} · {Math.round(resScale * 100)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Bottleneck</span>
            <span className={coord?.gpuGuardActive ? 'text-amber-300' : 'text-emerald-300'}>
              {bottleneckLabel}{coord?.gpuGuardActive ? ' (Guard)' : ''}
            </span>
          </div>
          {coord && (
            <>
              <div className="flex justify-between">
                <span className="text-slate-400">Draws / Tris</span>
                <span className="text-white">
                  {coord.drawCalls} · {(coord.triangles / 1000).toFixed(0)}k
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Zones / Entities</span>
                <span className="text-white">
                  {coord.activeZones}/{coord.activeZones + coord.culledZones} · {coord.activeCreatures}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Memory</span>
                <span className="text-white">
                  {mem?.usedHeapMb !== null && mem?.usedHeapMb !== undefined
                    ? `${mem.usedHeapMb}/${mem.heapLimitMb ?? '?'} MB`
                    : `${mem?.geometries ?? 0}g / ${mem?.textures ?? 0}t`}
                </span>
              </div>
              {(coord.networkRttMs !== null || coord.networkJitterMs !== null) && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Net RTT / Jitter</span>
                  <span className="text-white">
                    {coord.networkRttMs !== null ? `${Math.round(coord.networkRttMs)}ms` : '—'} /{' '}
                    {coord.networkJitterMs !== null ? `${Math.round(coord.networkJitterMs)}ms` : '—'}
                  </span>
                </div>
              )}
              {(coord.streamingPending > 0 || coord.streamingCompleted > 0 || coord.streamingFailed > 0) && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Stream Q/Done/Err</span>
                  <span className="text-white">
                    {coord.streamingPending}/{coord.streamingCompleted}/{coord.streamingFailed}
                  </span>
                </div>
              )}
              {pred && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Predictive Load</span>
                  <span className="capitalize text-sky-200">
                    {pred.level} ({pred.score})
                  </span>
                </div>
              )}
              {pred && pred.activeDrivers.length > 0 && (
                <div className="text-[10px] text-sky-300/90 truncate">
                  {pred.activeDrivers.slice(0, 3).join(' · ')}
                </div>
              )}
              {stability && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Stability / RB</span>
                  <span className={healthColor}>
                    {stability.health} · {stability.rollbacksCount}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {expanded && logs.length > 0 && (
        <div className="mt-2 pt-2 border-t border-white/10 space-y-0.5 text-[9.5px] leading-snug">
          {logs.map((entry) => (
            <div key={entry.id} className="flex justify-between gap-2 text-slate-300">
              <span className="truncate">
                <span
                  className={
                    entry.outcome === 'rollback'
                      ? 'text-rose-300'
                      : entry.outcome === 'warning'
                      ? 'text-amber-300'
                      : entry.outcome === 'recovered'
                      ? 'text-emerald-300'
                      : 'text-sky-300'
                  }
                >
                  {entry.action}
                </span>
              </span>
              <span className="text-slate-500 shrink-0">{entry.elapsedSec.toFixed(0)}s</span>
            </div>
          ))}
        </div>
      )}

      {snapshot.warnings.length > 0 && (
        <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] text-amber-300 leading-snug">
          {snapshot.warnings[0]}
        </div>
      )}
    </aside>
  );
};
