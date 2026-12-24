import React from 'react';
import type { DamTelemetry } from '../game/types';
import { PHENOMENON_MAP } from '../game/ecosystemDirector';

interface BloodMoonMonitorPanelProps {
  telemetry: DamTelemetry;
}

/**
 * Screen 25 — Integrated Blood Moon, Ecosystem & Titan Monitoring Dashboard.
 * Lives inside the EXISTING Command Centre (DamTabletModal) — zero duplicate consoles.
 * Displays ONLY real simulation state (no fabricated coordinates, no missions or objectives).
 */
export const BloodMoonMonitorPanel: React.FC<BloodMoonMonitorPanelProps> = ({ telemetry }) => {
  const bm = telemetry.bloodMoon;
  const eco = telemetry.bloodMoonEcosystem;
  const ti = telemetry.titanEncounter;

  // Map real world X/Z bounds into SVG radar box (X: -450..+450, Z: -1200..+650)
  const mapX = (x: number) => Math.max(8, Math.min(252, ((x + 450) / 900) * 244 + 8));
  const mapY = (z: number) => Math.max(8, Math.min(182, ((z + 1200) / 1850) * 174 + 8));

  const activeTurbines = telemetry.turbines.filter((t) => t.active).length;

  return (
    <div className="space-y-3 text-zinc-200 font-mono tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/30 pb-2">
        <div>
          <div className="text-xs font-bold tracking-wider text-rose-300 uppercase">
            SCREEN 25 · Blood Moon, Ecosystem &amp; Titan Monitor
          </div>
          <div className="text-[10px] text-zinc-400">
            Live open-world telemetry · 5 cycles per 24h day · Autonomous simulation
          </div>
        </div>
        {eco && (
          <div
            className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${
              eco.intensityLevel >= 4
                ? 'bg-rose-950/80 border-rose-500/60 text-rose-200'
                : eco.intensityLevel >= 3
                ? 'bg-amber-950/70 border-amber-500/50 text-amber-200'
                : 'bg-zinc-900 border-zinc-700 text-zinc-200'
            }`}
          >
            Level {eco.intensityLevel} · {eco.intensityLabel}
          </div>
        )}
      </div>

      {/* Top Row: World Clock + Facility Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
          <div className="text-[10px] font-bold text-rose-300 uppercase">World Clock Panel</div>
          {bm ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
              <div className="text-zinc-400">Day / Cycle</div>
              <div className="text-right text-zinc-100">
                Day {bm.dayNumber} · C{bm.dayCycleNumber}/5
              </div>
              <div className="text-zinc-400">In-Game Time</div>
              <div className="text-right text-zinc-100">{bm.formattedClock}</div>
              <div className="text-zinc-400">World Phase</div>
              <div className="text-right text-amber-200">{bm.phase.replace(/_/g, ' ')}</div>
              <div className="text-zinc-400">Sub-Phase</div>
              <div className="text-right text-rose-200 truncate" title={bm.subPhaseLabel}>
                {bm.subPhaseLabel}
              </div>
              <div className="text-zinc-400">Phase Remaining</div>
              <div className="text-right text-zinc-100">
                {Math.ceil(
                  bm.phase === 'BLOOD_MOON' ? bm.subPhaseRemainingMin : bm.phaseRemainingMin
                )}
                m ({Math.ceil(bm.phaseRemainingMin)}m total)
              </div>
              <div className="text-zinc-400">Next Blood Moon</div>
              <div className="text-right text-rose-300">
                {bm.phase === 'BLOOD_MOON'
                  ? 'Active Now'
                  : `${Math.max(0, Math.ceil(bm.timeUntilNextBloodMoonMin))}m`}
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-zinc-500">Waiting for world clock…</div>
          )}
        </div>

        <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
          <div className="text-[10px] font-bold text-sky-300 uppercase">Facility Status</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
            <div className="text-zinc-400">Dam Integrity</div>
            <div className="text-right text-zinc-100">{Math.round(telemetry.damIntegrity)}%</div>
            <div className="text-zinc-400">Water Level</div>
            <div className="text-right text-zinc-100">{telemetry.waterLevel.toFixed(1)} ft</div>
            <div className="text-zinc-400">Active Turbines</div>
            <div className="text-right text-zinc-100">
              {activeTurbines} / {telemetry.turbines.length}
            </div>
            <div className="text-zinc-400">Grid Power</div>
            <div
              className={`text-right ${
                telemetry.grid.blackoutActive ? 'text-rose-400 font-bold' : 'text-emerald-300'
              }`}
            >
              {telemetry.grid.blackoutActive ? 'BLACKOUT' : 'NOMINAL'}
            </div>
            <div className="text-zinc-400">Radar Anomaly</div>
            <div className="text-right text-amber-200">
              {bm ? `${Math.round(bm.radarAnomalyStrength * 100)}%` : '0%'}
            </div>
            <div className="text-zinc-400">Active Weather</div>
            <div className="text-right text-zinc-100 capitalize">
              {bm ? bm.weatherKind.replace(/_/g, ' ') : telemetry.weather.condition}
            </div>
          </div>
        </div>
      </div>

      {/* Ecosystem Panel */}
      <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[10px] font-bold text-emerald-300 uppercase">
            Three-Ecosystem Simulation
          </div>
          {eco && (
            <div className="text-[10px] text-zinc-400">
              Global Stability: <span className="text-zinc-100">{Math.round(eco.globalStability * 100)}%</span>
            </div>
          )}
        </div>
        {eco ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[10px]">
              {[
                { name: 'Terrestrial', data: eco.terrestrial, accent: 'border-emerald-500/30 text-emerald-300' },
                { name: 'Aquatic', data: eco.aquatic, accent: 'border-cyan-500/30 text-cyan-300' },
                { name: 'Aerial', data: eco.aerial, accent: 'border-sky-500/30 text-sky-300' },
              ].map((row) => (
                <div key={row.name} className={`p-2 rounded bg-zinc-900/80 border ${row.accent.split(' ')[0]} space-y-1`}>
                  <div className={`font-bold uppercase ${row.accent.split(' ')[1]}`}>{row.name}</div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Stability</span>
                    <span>{Math.round(row.data.stability * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Disturbance</span>
                    <span>{Math.round(row.data.disturbance * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Weather</span>
                    <span className="capitalize">{row.data.weather.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Wildlife</span>
                    <span className="capitalize text-amber-200">
                      {row.data.dominantBehavior.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-[10px] text-zinc-400">
              Active Regional Phenomena ({eco.activePhenomena.length}):{' '}
              {eco.activePhenomena.length > 0 ? (
                <span className="text-rose-200">
                  {eco.activePhenomena
                    .map((p) => `${p.label} [${p.region.replace(/_/g, ' ')}, ${Math.ceil(p.remainingMin)}m]`)
                    .join(' · ')}
                </span>
              ) : (
                <span className="text-zinc-500">None active</span>
              )}
            </div>
            {eco.activeSpecialEvents.length > 0 && (
              <div className="text-[10px] text-amber-300">
                Special Events:{' '}
                {eco.activeSpecialEvents
                  .map((e) => `${e.label} (${Math.ceil(e.remainingMin)}m)`)
                  .join(' · ')}
              </div>
            )}
          </>
        ) : (
          <div className="text-[11px] text-zinc-500">Initializing ecosystem director…</div>
        )}
      </div>

      {/* Bottom Row: Titan Monitoring + Real Global Anomaly Map */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-3 p-2.5 rounded bg-zinc-950 border border-white/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10px] font-bold text-rose-400 uppercase">
              Titan Monitoring Panel
            </div>
            {ti && (
              <div className="text-[10px] text-zinc-300">
                {ti.encounterStageLabel}
                {ti.persistedBeyondMoonset ? ' · Persisted' : ''}
              </div>
            )}
          </div>
          {ti ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                <div className="p-2 rounded bg-zinc-900/80 border border-violet-500/30 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-violet-300">AETHER-CHERNOBOG</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase ${
                        ti.chernobogCondition === 'dead'
                          ? 'bg-zinc-800 text-zinc-400 border border-zinc-600'
                          : ti.chernobogCondition === 'defeated'
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40'
                          : ti.chernobogCondition === 'retreating'
                          ? 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
                          : ti.chernobogCondition === 'active'
                          ? 'bg-violet-950/80 text-violet-200 border border-violet-500/40'
                          : 'bg-zinc-900 text-zinc-400 border border-white/10'
                      }`}
                    >
                      {ti.chernobogCondition}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Status</span>
                    <span>{ti.chernobogAwakened ? ti.chernobogState : ti.chernobogCondition}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Energy</span>
                    <span>{ti.chernobogEnergyPct}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Position</span>
                    <span>{ti.chernobogPos.join(', ')}</span>
                  </div>
                </div>
                <div className="p-2 rounded bg-zinc-900/80 border border-amber-500/30 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-amber-300">VORAXIS</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase ${
                        ti.voraxisCondition === 'dead'
                          ? 'bg-zinc-800 text-zinc-400 border border-zinc-600'
                          : ti.voraxisCondition === 'defeated'
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40'
                          : ti.voraxisCondition === 'retreating'
                          ? 'bg-amber-950/70 text-amber-300 border border-amber-500/40'
                          : ti.voraxisCondition === 'active'
                          ? 'bg-amber-950/80 text-amber-200 border border-amber-500/40'
                          : 'bg-zinc-900 text-zinc-400 border border-white/10'
                      }`}
                    >
                      {ti.voraxisCondition}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Status</span>
                    <span>{ti.voraxisAwakened ? ti.voraxisState : ti.voraxisCondition}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">HP / Energy</span>
                    <span>
                      {ti.voraxisHealthPct}% / {ti.voraxisEnergyPct}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Position</span>
                    <span>{ti.voraxisPos.join(', ')}</span>
                  </div>
                </div>
              </div>
              {ti.permanentlyDead && (
                <div className="px-2 py-1 rounded bg-rose-950/80 border border-rose-500/50 text-[10px] font-bold text-rose-200 uppercase tracking-wide">
                  BOTH DIE — Permanent World State (No Respawn)
                </div>
              )}
              <div className="space-y-1 text-[10px]">
                <div className="flex flex-wrap justify-between gap-1 text-zinc-400">
                  <span>Separation: {ti.interTitanDistanceM}m</span>
                  <span>
                    Conclusion: <span className="font-bold text-zinc-100">{ti.outcomeLabel}</span>
                  </span>
                </div>
                {ti.conclusionReason && (
                  <div className="text-[9.5px] text-zinc-400 leading-snug">
                    {ti.conclusionReason}
                  </div>
                )}
                <div className="h-1.5 rounded bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 via-rose-500 to-amber-400"
                    style={{ width: `${Math.round(((ti.momentumBalance + 1) / 2) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-zinc-500">
                  <span>Chernobog</span>
                  <span>Balanced</span>
                  <span>Voraxis</span>
                </div>
              </div>
              {ti.encounterHistory.length > 0 && (
                <div className="border-t border-white/10 pt-1.5 space-y-0.5 text-[9.5px]">
                  <div className="text-zinc-400 font-semibold uppercase">Encounter History</div>
                  {ti.encounterHistory.slice(0, 4).map((h) => (
                    <div key={`${h.encounterNumber}-${h.cycleNumber}`} className="flex justify-between text-zinc-300">
                      <span>
                        #{h.encounterNumber} · C{h.cycleNumber} · {h.peakStage}
                      </span>
                      <span className="font-semibold text-amber-200">
                        {h.outcomeLabel || h.outcome.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="text-[11px] text-zinc-500">Waiting for titan telemetry…</div>
          )}
        </div>

        <div className="lg:col-span-2 p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
          <div className="text-[10px] font-bold text-rose-300 uppercase">Global Anomaly Map</div>
          <svg
            viewBox="0 0 260 190"
            className="w-full h-[170px] rounded bg-zinc-900 border border-white/10"
            role="img"
            aria-label="Live anomaly and titan positions"
          >
            {/* Reference grid */}
            <line x1="0" y1="95" x2="260" y2="95" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
            <line x1="130" y1="0" x2="130" y2="190" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
            <text x="6" y="12" fill="rgba(255,255,255,0.35)" fontSize="8">N (-1200)</text>
            <text x="6" y="185" fill="rgba(255,255,255,0.35)" fontSize="8">S (+650)</text>

            {/* Real active phenomenon regions */}
            {eco?.activePhenomena.map((p) => {
              const def = PHENOMENON_MAP[p.id];
              if (!def) return null;
              const cx = mapX(def.anchor[0]);
              const cy = mapY(def.anchor[2]);
              return (
                <g key={p.id}>
                  <circle cx={cx} cy={cy} r={11} fill="rgba(244,63,94,0.18)" stroke="rgba(244,63,94,0.65)" strokeWidth="1" />
                  <circle cx={cx} cy={cy} r={2.2} fill="#fb7185" />
                </g>
              );
            })}

            {/* Live titan confrontation vector */}
            {ti && ti.chernobogAwakened && ti.voraxisAwakened && (
              <line
                x1={mapX(ti.chernobogPos[0])}
                y1={mapY(ti.chernobogPos[2])}
                x2={mapX(ti.voraxisPos[0])}
                y2={mapY(ti.voraxisPos[2])}
                stroke="rgba(244,63,94,0.75)"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
            )}

            {/* Chernobog real position */}
            {ti && (
              <g>
                <circle cx={mapX(ti.chernobogPos[0])} cy={mapY(ti.chernobogPos[2])} r={4} fill="#a78bfa" />
                <text x={mapX(ti.chernobogPos[0]) + 6} y={mapY(ti.chernobogPos[2]) + 3} fill="#c4b5fd" fontSize="8">CHB</text>
              </g>
            )}

            {/* Voraxis real position */}
            {ti && (
              <g>
                <circle cx={mapX(ti.voraxisPos[0])} cy={mapY(ti.voraxisPos[2])} r={4} fill="#fbbf24" />
                <text x={mapX(ti.voraxisPos[0]) + 6} y={mapY(ti.voraxisPos[2]) + 3} fill="#fde68a" fontSize="8">VRX</text>
              </g>
            )}

            {/* Player real position */}
            <circle cx={mapX(telemetry.playerCoords.x)} cy={mapY(telemetry.playerCoords.z)} r={3} fill="#38bdf8" />
          </svg>
          <div className="flex flex-wrap gap-2 text-[9px] text-zinc-400">
            <span className="text-sky-300">● Player</span>
            <span className="text-violet-300">● Chernobog</span>
            <span className="text-amber-300">● Voraxis</span>
            <span className="text-rose-300">○ Phenomenon</span>
          </div>
        </div>
      </div>
    </div>
  );
};
