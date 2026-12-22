import React, { useState } from 'react';
import {
  Anchor,
  Camera,
  Gauge,
  Lightbulb,
  Power,
  Radar,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';
import type {
  CobraDashboardPanel,
  MobileVehicleLayoutSettings,
  VehicleInputSettings,
  VehicleOperatingLevel,
  VehicleTelemetrySnapshot,
} from '../game/vehicleTypes';
import { applyMobileLayoutPreset } from '../game/vehicleControllers';

interface VehicleCockpitHUDProps {
  sim: VehicleTelemetrySnapshot;
  onAction: (action: string, payload?: string) => void;
  onSetOperatingLevel: (level: VehicleOperatingLevel) => void;
  onUpdateInputSettings: (next: Partial<VehicleInputSettings>) => void;
  onResetControls: () => void;
  onUpdateMobileLayout: (next: Partial<MobileVehicleLayoutSettings>) => void;
  onExitVehicle: () => void;
}

const COBRA_PANELS: Array<{ id: CobraDashboardPanel; label: string }> = [
  { id: 'flight', label: '1. Flight' },
  { id: 'equipment', label: '2. Equip' },
  { id: 'ammo', label: '3. Ammo' },
  { id: 'targeting', label: '4. Target' },
  { id: 'scanner', label: '5. Scan' },
  { id: 'rescue', label: '6. Rescue' },
  { id: 'condition', label: '7. Cond' },
];

export const VehicleCockpitHUD: React.FC<VehicleCockpitHUDProps> = ({
  sim,
  onAction,
  onSetOperatingLevel,
  onUpdateInputSettings,
  onResetControls,
  onUpdateMobileLayout,
  onExitVehicle,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { spec, universal: u, operatingLevel } = sim;
  const energyLabel = spec.usesBattery ? 'BAT' : 'FUEL';
  const energyVal = Math.round(spec.usesBattery ? u.batteryPct : u.fuelPct);
  const condVal = Math.round(u.conditionPct);
  const isAdvanced = operatingLevel !== 'basic';
  const isMaster = operatingLevel === 'master';

  const btnCls = (active?: boolean, tone: 'cyan' | 'amber' | 'emerald' | 'rose' = 'cyan') => {
    const activeMap = {
      cyan: 'bg-cyan-600/90 border-cyan-300 text-white',
      amber: 'bg-amber-600/90 border-amber-300 text-slate-950',
      emerald: 'bg-emerald-600/90 border-emerald-300 text-white',
      rose: 'bg-rose-600/90 border-rose-300 text-white',
    };
    return `px-2 py-1 rounded text-[10px] font-mono-num font-bold uppercase border cursor-pointer transition-colors ${
      active ? activeMap[tone] : 'bg-slate-900/90 border-white/15 text-zinc-200 hover:bg-slate-800'
    }`;
  };

  return (
    <>
      {/* Cobra Visual-Only Targeting Reticle Overlay (Panel 4 active & not a weapon lock system) */}
      {sim.cobra && sim.cobra.targeting.active && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-emerald-400/75" />
            <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-emerald-400/75" />
            <span className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-emerald-400/75" />
            <span className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-emerald-400/75" />
            <div className="text-center font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-slate-950/75 border border-emerald-400/40 text-emerald-300">
              <div className="font-bold">{sim.cobra.targeting.lockStatus.replace('_', ' ')}</div>
              {sim.cobra.targeting.targetName && (
                <div className="text-[8px] text-white">
                  {sim.cobra.targeting.targetName} · {sim.cobra.targeting.targetRangeM}m
                </div>
              )}
              <div className="text-[7px] text-amber-300/90 tracking-wider">VISUAL SIM ONLY</div>
            </div>
          </div>
        </div>
      )}

      {/* Main Vehicle-Specific Interactive Cockpit Bar */}
      <div className="pointer-events-auto fixed bottom-24 left-1/2 -translate-x-1/2 z-20 w-[94vw] max-w-3xl rounded-xl border border-cyan-400/40 bg-slate-950/92 shadow-2xl px-3 py-2 text-zinc-100">
        {/* Universal Vehicle Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-1.5 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <Gauge className="w-4 h-4 text-cyan-300 shrink-0" />
            <div className="leading-tight truncate">
              <div className="font-display text-xs font-black tracking-wide text-white truncate">
                {spec.displayName}
              </div>
              <div className="text-[9px] font-mono-num text-cyan-300/85 uppercase">
                {u.speedKmh} KM/H · {Math.round(u.rpm)} RPM · {energyLabel} {energyVal}% · {Math.round(u.engineTempC)}°C · COND {condVal}%
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(['basic', 'advanced', 'master'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onSetOperatingLevel(lvl)}
                className={btnCls(operatingLevel === lvl, 'amber')}
              >
                {lvl.slice(0, 3)}
              </button>
            ))}
            <button type="button" onClick={() => onAction('toggle_engine')} className={btnCls(u.engineRunning, 'emerald')} title="Start/Stop Engine (I)">
              <Power className="w-3 h-3 inline mr-0.5" />{u.engineRunning ? 'ON' : 'OFF'}
            </button>
            <button type="button" onClick={() => onAction('toggle_lights')} className={btnCls(u.lightsOn, 'amber')} title="Lights (L)">
              <Lightbulb className="w-3 h-3 inline" />
            </button>
            <button type="button" onClick={() => onAction('cycle_camera')} className={btnCls(false)} title="Switch Cockpit/Chase Camera">
              <Camera className="w-3 h-3 inline mr-0.5" />{u.cameraView.replace('_', ' ').slice(0, 4)}
            </button>
            <button type="button" onClick={() => onAction('repair')} className={btnCls(false)} title="Repair & Refuel">
              <Wrench className="w-3 h-3 inline" />
            </button>
            <button type="button" onClick={() => onAction('recover')} className={btnCls(false)} title="Recover / Tow to Bay">
              <RefreshCw className="w-3 h-3 inline" />
            </button>
            <button type="button" onClick={() => setSettingsOpen((v) => !v)} className={btnCls(settingsOpen)} title="Vehicle Input & Mobile Controls">
              <Settings className="w-3 h-3 inline" />
            </button>
            <button type="button" onClick={onExitVehicle} className={btnCls(true, 'rose')}>
              EXIT [E]
            </button>
          </div>
        </div>

        {/* Active Warning Strip */}
        {u.warnings.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1">
            {u.warnings.slice(0, 4).map((w) => (
              <span key={w} className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400/60 text-[9px] font-mono-num font-bold text-rose-200 uppercase">
                ⚠ {w}
              </span>
            ))}
          </div>
        )}

        {/* Vehicle-Specific Interactive Cockpit Body */}
        {/* 1. ATV */}
        {sim.atv && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>TRACTION <b className="text-white">{sim.atv.tractionPct}%</b></span>
              <span>TERRAIN <b className="text-amber-300 uppercase">{sim.atv.terrainMode}</b></span>
              <span>SUSP <b className="text-white uppercase">{sim.atv.suspensionMode}</b></span>
              {sim.atv.airborne && <span className="text-amber-300 font-bold">AIRBORNE</span>}
            </div>
            {isAdvanced && (
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => onAction('atv_cycle_terrain')} className={btnCls(true)}>MODE [M]</button>
                <button type="button" onClick={() => onAction('atv_cycle_suspension')} className={btnCls(false)}>SUSP [B]</button>
                <button type="button" onClick={() => onAction('atv_toggle_wheelie')} className={btnCls(sim.atv.wheelieActive, 'amber')}>WHEELIE [V]</button>
                <button type="button" onClick={() => onAction('atv_toggle_drift')} className={btnCls(sim.atv.driftActive, 'emerald')}>DRIFT [G]</button>
                <button type="button" onClick={() => onAction('atv_jump')} className={btnCls(false)}>JUMP</button>
              </div>
            )}
          </div>
        )}

        {/* 2. TRUCK */}
        {sim.truck && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>GEAR <b className="text-amber-300 text-xs">{sim.truck.gear === -1 ? 'R' : sim.truck.gear === 0 ? 'N' : sim.truck.gear}</b></span>
              <span>{sim.truck.transmission.toUpperCase()} · {sim.truck.driveMode.toUpperCase()}</span>
              <span>CARGO <b className="text-white">{sim.truck.cargoUnits}/8 ({sim.truck.cargoWeightKg}kg)</b></span>
              <span>SAG <b className="text-white">{Math.round(sim.truck.suspensionSagM * 100)}cm</b></span>
            </div>
            {isAdvanced && (
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => onAction('truck_gear_down')} className={btnCls(false)}>G-</button>
                <button type="button" onClick={() => onAction('truck_gear_up')} className={btnCls(false)}>G+</button>
                <button type="button" onClick={() => onAction('truck_toggle_transmission')} className={btnCls(sim.truck.transmission === 'manual')}>A/M</button>
                <button type="button" onClick={() => onAction('truck_toggle_4wd')} className={btnCls(sim.truck.driveMode === '4wd', 'emerald')}>4WD [G]</button>
                <button type="button" onClick={() => onAction('truck_toggle_diff')} className={btnCls(sim.truck.diffLock, 'amber')}>DIFF [H]</button>
                <button type="button" onClick={() => onAction('truck_toggle_parking_brake')} className={btnCls(sim.truck.parkingBrake, 'rose')}>P-BRK</button>
                <button type="button" onClick={() => onAction('truck_toggle_cruise')} className={btnCls(sim.truck.cruiseControl)}>CRUISE</button>
                {isMaster && (
                  <>
                    <button type="button" onClick={() => onAction('truck_load_cargo')} className={btnCls(false)}>+LOAD</button>
                    <button type="button" onClick={() => onAction('truck_unload_cargo')} className={btnCls(false)}>-LOAD</button>
                    <button type="button" onClick={() => onAction('truck_toggle_trailer')} className={btnCls(sim.truck.trailerAttached, 'amber')}>TRAILER</button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. FORKLIFT */}
        {sim.forklift && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>FORK <b className="text-white">{sim.forklift.forkHeightM.toFixed(2)}m</b></span>
              <span>TILT <b className="text-white">{sim.forklift.forkTiltDeg.toFixed(1)}°</b></span>
              <span>GAP <b className="text-white">{sim.forklift.tineSpacingM.toFixed(2)}m</b></span>
              <span className={sim.forklift.tipWarning ? 'text-rose-400 font-bold' : 'text-emerald-300'}>
                STAB {sim.forklift.stabilityMarginPct}%
              </span>
              <span>{sim.forklift.cargoLabel}</span>
            </div>
            {isAdvanced && (
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => onAction('forklift_raise')} className={btnCls(false)}>▲ [R]</button>
                <button type="button" onClick={() => onAction('forklift_lower')} className={btnCls(false)}>▼ [F]</button>
                <button type="button" onClick={() => onAction('forklift_tilt_up')} className={btnCls(false)}>TILT+ [T]</button>
                <button type="button" onClick={() => onAction('forklift_tilt_down')} className={btnCls(false)}>TILT- [Y]</button>
                <button type="button" onClick={() => onAction('forklift_space_wide')} className={btnCls(false)}>WIDE [X]</button>
                <button type="button" onClick={() => onAction('forklift_space_narrow')} className={btnCls(false)}>NARROW [Z]</button>
                <button type="button" onClick={() => onAction('forklift_toggle_precision')} className={btnCls(sim.forklift.precisionMode, 'amber')}>PREC [G]</button>
                <button type="button" onClick={() => onAction('forklift_toggle_cargo')} className={btnCls(sim.forklift.carryingCargo, 'emerald')}>
                  {sim.forklift.carryingCargo ? 'DROP [P]' : 'PICK [P]'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* 4. EXCAVATOR */}
        {sim.excavator && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>BOOM <b className="text-white">{Math.round(sim.excavator.boomAngleDeg)}°</b></span>
              <span>ARM <b className="text-white">{Math.round(sim.excavator.armAngleDeg)}°</b></span>
              <span>BKT <b className="text-amber-300">{Math.round(sim.excavator.bucketLoadPct)}%</b></span>
              <span>CAB <b className="text-white">{Math.round(sim.excavator.cabinYawDeg)}°</b></span>
              <span>DEPTH <b className="text-white">{sim.excavator.diggingDepthM}m</b></span>
              <span>CLR <b className="text-emerald-300">{sim.excavator.totalDebrisClearedM3}m³</b></span>
            </div>
            {isAdvanced && (
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => onAction('excavator_dig')} className={btnCls(false, 'amber')}>DIG</button>
                <button type="button" onClick={() => onAction('excavator_dump')} className={btnCls(sim.excavator.bucketLoadPct > 0, 'emerald')}>DUMP</button>
                <button type="button" onClick={() => onAction('excavator_toggle_precision')} className={btnCls(sim.excavator.precisionDig)}>PREC [P]</button>
                <button type="button" onClick={() => onAction('excavator_toggle_boost')} className={btnCls(sim.excavator.hydraulicPowerBoost, 'amber')}>HYD BOOST</button>
              </div>
            )}
          </div>
        )}

        {/* 5. UTILITY HELICOPTER */}
        {sim.helicopter && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>ROTOR <b className="text-white">{sim.helicopter.rotorRpmPct}%</b></span>
              <span>V/S <b className="text-white">{sim.helicopter.verticalSpeedMs.toFixed(1)}m/s</b></span>
              <span>WIND <b className="text-amber-300">{sim.helicopter.windSpeedMs.toFixed(1)}m/s</b></span>
              <span>COL <b className="text-white">{Math.round(sim.helicopter.collective * 100)}%</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('heli_toggle_hover')} className={btnCls(sim.helicopter.hoverStabilization, 'emerald')}>HOVER [H]</button>
              <button type="button" onClick={() => onAction('heli_toggle_alt_hold')} className={btnCls(sim.helicopter.altitudeHold)}>ALT HOLD [G]</button>
              <button type="button" onClick={() => onAction('heli_toggle_landing_assist')} className={btnCls(sim.helicopter.landingAssist, 'amber')}>LAND [L]</button>
              <button type="button" onClick={() => onAction('heli_toggle_gear')} className={btnCls(sim.helicopter.landingGearDown)}>GEAR [U]</button>
              <button type="button" onClick={() => onAction('heli_toggle_winch')} className={btnCls(sim.helicopter.winchDeployed, 'amber')}>WINCH</button>
            </div>
          </div>
        )}

        {/* 6. COBRA HELICOPTER — 7 INDEPENDENT PANELS */}
        {sim.cobra && (
          <div className="flex flex-col gap-2 text-[10px] font-mono-num">
            <div className="flex flex-wrap gap-1">
              {COBRA_PANELS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onAction('cobra_set_panel', p.id)}
                  className={btnCls(sim.cobra!.activePanel === p.id, 'amber')}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {sim.cobra.activePanel === 'flight' && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 rounded p-1.5 border border-white/10">
                <div className="flex gap-3 text-cyan-200">
                  <span>ROTOR <b className="text-white">{sim.cobra.flight.rotorRpmPct}%</b></span>
                  <span>V/S <b className="text-white">{sim.cobra.flight.verticalSpeedMs.toFixed(1)}m/s</b></span>
                  <span>WIND <b className="text-amber-300">{sim.cobra.flight.windSpeedMs.toFixed(1)}m/s</b></span>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => onAction('heli_toggle_hover')} className={btnCls(sim.cobra.flight.hoverStabilization, 'emerald')}>HOVER</button>
                  <button type="button" onClick={() => onAction('heli_toggle_alt_hold')} className={btnCls(sim.cobra.flight.altitudeHold)}>ALT HOLD</button>
                  <button type="button" onClick={() => onAction('heli_toggle_gear')} className={btnCls(sim.cobra.flight.landingGearDown)}>GEAR</button>
                  <button type="button" onClick={() => onAction('cobra_toggle_canopy')} className={btnCls(sim.cobra.canopyOpen, 'amber')}>CANOPY [O]</button>
                </div>
              </div>
            )}

            {sim.cobra.activePanel === 'equipment' && (
              <div className="flex flex-col gap-1.5 bg-slate-900/70 rounded p-1.5 border border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span>PAYLOAD <b className="text-amber-300">{sim.cobra.payloadWeightKg} kg</b> · BAL <b className="text-white">{sim.cobra.centerOfBalanceOffset.toFixed(2)}</b></span>
                  <div className="flex gap-1">
                    {(['balanced', 'recon', 'rescue_heavy', 'heavy_display'] as const).map((pr) => (
                      <button key={pr} type="button" onClick={() => onAction('cobra_set_preset', pr)} className={btnCls(sim.cobra!.equipmentPreset === pr, 'emerald')}>
                        {pr.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1">
                  {sim.cobra.mounts.map((m) => (
                    <div key={m.id} className="rounded bg-slate-950/90 border border-white/10 px-1.5 py-1 text-[9px]">
                      <div className="text-cyan-300 font-bold">{m.label}</div>
                      <div className="truncate text-white">{m.moduleName}</div>
                      <div className="text-zinc-400">{m.weightKg}kg · {m.status}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sim.cobra.activePanel === 'ammo' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-900/70 rounded p-1.5 border border-white/10">
                {sim.cobra.ammoInventory.map((a) => (
                  <div key={a.id} className="rounded bg-slate-950/90 border border-white/10 px-2 py-1">
                    <div className="text-[9px] text-cyan-300 font-bold truncate">{a.label}</div>
                    <div className="text-xs font-bold text-white">{a.count}/{a.maxCount}</div>
                    <div className="flex gap-1 mt-1">
                      <button type="button" onClick={() => onAction('cobra_cycle_sim_seq', a.id)} className={btnCls(false)}>SIM VFX</button>
                      <button type="button" onClick={() => onAction('cobra_reload_sim_pod', a.id)} className={btnCls(a.reloading, 'amber')}>
                        {a.reloading ? `${Math.round(a.reloadProgressPct)}%` : 'RELOAD'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sim.cobra.activePanel === 'targeting' && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 rounded p-1.5 border border-emerald-400/30">
                <div>
                  <span className="text-amber-300 font-bold">VISUAL SIMULATION DISPLAY ONLY</span>
                  <div className="text-zinc-300 text-[9px]">
                    Status: <b className="text-emerald-300">{sim.cobra.targeting.lockStatus}</b> · Target: {sim.cobra.targeting.targetName || 'NONE'} ({sim.cobra.targeting.targetRangeM}m)
                  </div>
                </div>
                <button type="button" onClick={() => onAction('cobra_toggle_target_display')} className={btnCls(sim.cobra.targeting.active, 'emerald')}>
                  {sim.cobra.targeting.active ? 'DISPLAY ON' : 'DISPLAY OFF'}
                </button>
              </div>
            )}

            {sim.cobra.activePanel === 'scanner' && (
              <div className="flex flex-col gap-1 bg-slate-900/70 rounded p-1.5 border border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-cyan-300 font-bold"><Radar className="w-3 h-3 inline mr-1" />NEARBY ECOSYSTEM CREATURES ({sim.cobra.nearbyCreatures.length})</span>
                  <button type="button" onClick={() => onAction('cobra_scan_creature')} className={btnCls(true)}>SCAN NEAREST</button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {sim.cobra.nearbyCreatures.slice(0, 4).map((c) => (
                    <span key={c.id} className={`px-1.5 py-0.5 rounded border text-[9px] ${c.recoveryClass === 'SPECIAL' ? 'border-violet-400/70 bg-violet-950/70 text-violet-200' : 'border-white/15 bg-slate-950 text-zinc-200'}`}>
                      {c.name} [{c.recoveryClass}] · {c.distanceM}m
                    </span>
                  ))}
                  {sim.cobra.nearbyCreatures.length === 0 && <span className="text-zinc-400 text-[9px]">Fly closer to reservoirs, forests, or oceans to detect wildlife.</span>}
                </div>
              </div>
            )}

            {sim.cobra.activePanel === 'rescue' && (
              <div className="flex flex-col gap-1.5 bg-slate-900/70 rounded p-1.5 border border-emerald-400/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    LOAD <b className={sim.cobra.rescue.stabilityCheckOk ? 'text-emerald-300' : 'text-rose-400'}>{sim.cobra.rescue.loadWeightKg}/{sim.cobra.rescue.maxLiftCapacityKg}kg</b> · CABLE {Math.round(sim.cobra.flight.winchLengthM)}m · RESCUES <b className="text-white">{sim.cobra.rescue.totalRescues}</b>
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(['soft_net', 'rescue_sling', 'titan_beacon'] as const).map((m) => (
                      <button key={m} type="button" onClick={() => onAction('cobra_set_rescue_mode', m)} className={btnCls(sim.cobra!.rescue.equipmentMode === m)}>
                        {m.replace('_', ' ')}
                      </button>
                    ))}
                    <button type="button" onClick={() => onAction('cobra_toggle_cable')} className={btnCls(sim.cobra.rescue.cableDeployed, 'amber')}>CABLE</button>
                    <button type="button" onClick={() => onAction('cobra_recover_creature')} className={btnCls(false, 'emerald')}>RECOVER</button>
                    <button type="button" onClick={() => onAction('cobra_release_creature')} className={btnCls(Boolean(sim.cobra.rescue.carriedCreature), 'rose')}>RELEASE</button>
                  </div>
                </div>
                {sim.cobra.rescue.titanPrimeProtocolText && (
                  <div className="text-[9px] text-violet-200 bg-violet-950/70 border border-violet-400/40 rounded px-2 py-1">
                    <ShieldCheck className="w-3 h-3 inline mr-1" />{sim.cobra.rescue.titanPrimeProtocolText}
                  </div>
                )}
              </div>
            )}

            {sim.cobra.activePanel === 'condition' && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 rounded p-1.5 border border-white/10">
                <span>AIRFRAME <b className="text-emerald-300">{condVal}%</b> · FUEL <b className="text-white">{energyVal}%</b> · TEMP <b className="text-white">{Math.round(u.engineTempC)}°C</b> · BAL <b className="text-white">{sim.cobra.centerOfBalanceOffset.toFixed(2)}</b></span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => onAction('repair')} className={btnCls(false, 'emerald')}>FULL SERVICE</button>
                  <button type="button" onClick={() => onAction('recover')} className={btnCls(false, 'amber')}>TOW TO PAD</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. PRIMARY CYBER-SUBMARINE */}
        {sim.cyberSub && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>DEPTH <b className="text-white">{sim.cyberSub.depthM}m</b></span>
              <span>PRES <b className="text-amber-300">{sim.cyberSub.pressureAtm} atm</b></span>
              <span>OBS <b className="text-white">{sim.cyberSub.nearestObstacleM}m</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('sub_toggle_depth_lock')} className={btnCls(sim.cyberSub.depthLock)}>DEPTH LOCK [H]</button>
              <button type="button" onClick={() => onAction('sub_toggle_sonar')} className={btnCls(sim.cyberSub.sonarActive, 'emerald')}>SONAR [N]</button>
              <button type="button" onClick={() => onAction('sub_toggle_silent')} className={btnCls(sim.cyberSub.silentCruise)}>SILENT [J]</button>
              <button type="button" onClick={() => onAction('sub_emergency_surface')} className={btnCls(sim.cyberSub.emergencySurfacing, 'rose')}>EMERG SURF [U]</button>
            </div>
          </div>
        )}

        {/* 8. DEEP LAKE BATHYSCAPHE */}
        {sim.bathyscaphe && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>DEPTH <b className="text-white">{sim.bathyscaphe.depthM}m</b></span>
              <span>STRESS <b className="text-amber-300">{sim.bathyscaphe.hullStressPct}%</b></span>
              <span>STAB <b className="text-emerald-300">{sim.bathyscaphe.stabilityPct}%</b></span>
              <span>SCANS <b className="text-white">{sim.bathyscaphe.scientificScanCount}</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('bathy_toggle_stabilize')} className={btnCls(sim.bathyscaphe.depthStabilized)}>STABILIZE [H]</button>
              <button type="button" onClick={() => onAction('bathy_scientific_scan')} className={btnCls(false, 'emerald')}>SCI SCAN [G]</button>
              <button type="button" onClick={() => onAction('bathy_emergency_ascent')} className={btnCls(sim.bathyscaphe.emergencyAscent, 'rose')}>EMERG ASCENT [U]</button>
            </div>
          </div>
        )}

        {/* 9. LITTORAL MICRO-SUB */}
        {sim.microSub && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>DEPTH <b className="text-white">{sim.microSub.depthM}m</b></span>
              <span>TRIM <b className="text-white">{sim.microSub.fineDepthTrim.toFixed(2)}</b></span>
              <span>BURST <b className="text-amber-300">{Math.round(sim.microSub.burstChargePct)}%</b></span>
              <span>DOCK <b className="text-white">{sim.microSub.dockingDistanceM}m</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('micro_trim_up')} className={btnCls(false)}>TRIM+</button>
              <button type="button" onClick={() => onAction('micro_trim_down')} className={btnCls(false)}>TRIM-</button>
              <button type="button" onClick={() => onAction('micro_toggle_silent')} className={btnCls(sim.microSub.silentCruise)}>SILENT [H]</button>
              <button type="button" onClick={() => onAction('micro_toggle_sonar')} className={btnCls(sim.microSub.compactSonarActive, 'emerald')}>SONAR [N]</button>
              <button type="button" onClick={() => onAction('micro_toggle_dock')} className={btnCls(sim.microSub.dockingAssist, 'amber')}>DOCK [G]</button>
            </div>
          </div>
        )}

        {/* 10. SECONDARY BOAT */}
        {sim.secondaryBoat && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>THROT <b className="text-white">{sim.secondaryBoat.throttlePct}%</b></span>
              <span>DEPTH <b className="text-white">{sim.secondaryBoat.waterDepthM}m</b></span>
              <span>WAKE <b className="text-amber-300">{Math.round(sim.secondaryBoat.wakeIntensity * 100)}%</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('boat_toggle_anchor')} className={btnCls(sim.secondaryBoat.anchorDeployed, 'amber')}><Anchor className="w-3 h-3 inline mr-0.5" />ANCHOR</button>
              <button type="button" onClick={() => onAction('boat_toggle_cruise')} className={btnCls(sim.secondaryBoat.cruiseControl)}>CRUISE [K]</button>
              <button type="button" onClick={() => onAction('boat_toggle_dock')} className={btnCls(sim.secondaryBoat.dockingAssist, 'emerald')}>DOCK [G]</button>
            </div>
          </div>
        )}

        {/* 11. PRIMARY RESERVOIR BOAT (WORKING WATER SAMPLING) */}
        {sim.primaryBoat && (
          <div className="flex flex-col gap-1 text-[10px] font-mono-num">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-cyan-200">
                <span>DEPTH <b className="text-white">{sim.primaryBoat.waterDepthM}m</b></span>
                <span>CARGO <b className="text-white">{sim.primaryBoat.cargoUnits}/{sim.primaryBoat.cargoCapacity}</b></span>
                <span>SAMPLES <b className="text-emerald-300">{sim.primaryBoat.samples.length}</b></span>
                {sim.primaryBoat.samplingActive && <span className="text-amber-300">SAMPLING {Math.round(sim.primaryBoat.samplingProgressPct)}%</span>}
              </div>
              <div className="flex flex-wrap gap-1">
                <button type="button" onClick={() => onAction('pboat_start_sample')} className={btnCls(sim.primaryBoat.samplingActive, 'emerald')}>SAMPLE [G]</button>
                <button type="button" onClick={() => onAction('pboat_toggle_searchlight')} className={btnCls(sim.primaryBoat.searchlightOn, 'amber')}>SPOTLIGHT</button>
                <button type="button" onClick={() => onAction('pboat_toggle_precision')} className={btnCls(sim.primaryBoat.precisionMode)}>PREC [J]</button>
                <button type="button" onClick={() => onAction('pboat_toggle_anchor')} className={btnCls(sim.primaryBoat.anchorDeployed, 'amber')}>ANCHOR</button>
              </div>
            </div>
            {sim.primaryBoat.samples.length > 0 && (
              <div className="text-[9px] text-emerald-200/90 bg-emerald-950/50 border border-emerald-400/25 rounded px-2 py-0.5 truncate">
                Latest Sample #{sim.primaryBoat.samples[sim.primaryBoat.samples.length - 1].id}: pH {sim.primaryBoat.samples[sim.primaryBoat.samples.length - 1].ph} · {sim.primaryBoat.samples[sim.primaryBoat.samples.length - 1].tempC}°C · DO {sim.primaryBoat.samples[sim.primaryBoat.samples.length - 1].dissolvedOxygenMgL} mg/L
              </div>
            )}
          </div>
        )}

        {/* 12. DEEP LAKE BOAT */}
        {sim.deepLakeBoat && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>WATER <b className={sim.deepLakeBoat.waterState === 'ROUGH' ? 'text-rose-400' : 'text-emerald-300'}>{sim.deepLakeBoat.waterState}</b></span>
              <span>WAVE <b className="text-white">{sim.deepLakeBoat.waveHeightM}m</b></span>
              <span>PWR <b className="text-amber-300 uppercase">{sim.deepLakeBoat.powerMode}</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('dlboat_cycle_power')} className={btnCls(true, 'amber')}>POWER [G]</button>
              <button type="button" onClick={() => onAction('dlboat_toggle_cruise')} className={btnCls(sim.deepLakeBoat.cruiseControl)}>CRUISE [K]</button>
              <button type="button" onClick={() => onAction('dlboat_emergency_return')} className={btnCls(sim.deepLakeBoat.emergencyReturnActive, 'rose')}>EMERG RTN [H]</button>
            </div>
          </div>
        )}

        {/* 13. OCEAN INTERCEPTOR */}
        {sim.oceanInterceptor && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num">
            <div className="flex items-center gap-3 text-cyan-200">
              <span>MODE <b className="text-amber-300 uppercase">{sim.oceanInterceptor.handlingMode}</b></span>
              <span>TRIM <b className="text-white">{sim.oceanInterceptor.waterTrimDeg}°</b></span>
              <span>STAB <b className="text-emerald-300">{sim.oceanInterceptor.stabilityPct}%</b></span>
              <span>STEER <b className="text-white">{sim.oceanInterceptor.speedSensitiveSteerFactor}×</b></span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => onAction('ocean_toggle_mode')} className={btnCls(sim.oceanInterceptor.handlingMode === 'sport', 'amber')}>SPORT [G]</button>
              <button type="button" onClick={() => onAction('ocean_trim_up')} className={btnCls(false)}>TRIM+ [R]</button>
              <button type="button" onClick={() => onAction('ocean_trim_down')} className={btnCls(false)}>TRIM- [F]</button>
            </div>
          </div>
        )}

        {/* Control & Mobile Layout Settings Drawer */}
        {settingsOpen && (
          <div className="mt-2 pt-2 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px] font-mono-num bg-slate-900/90 p-2 rounded">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-cyan-300 font-bold">
                <span><Sliders className="w-3 h-3 inline mr-1" />KEYBOARD & GAMEPAD</span>
                <button type="button" onClick={() => setSettingsOpen(false)} className="cursor-pointer"><X className="w-3 h-3" /></button>
              </div>
              <label className="flex items-center justify-between gap-2">
                <span>Deadzone ({Math.round(sim.controls.inputSettings.deadzone * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={0.35}
                  step={0.02}
                  value={sim.controls.inputSettings.deadzone}
                  onChange={(e) => onUpdateInputSettings({ deadzone: Number(e.target.value) })}
                  className="w-24 accent-cyan-400"
                />
              </label>
              <label className="flex items-center justify-between gap-2">
                <span>Steer Sens ({sim.controls.inputSettings.steeringSensitivity.toFixed(1)}×)</span>
                <input
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.1}
                  value={sim.controls.inputSettings.steeringSensitivity}
                  onChange={(e) => onUpdateInputSettings({ steeringSensitivity: Number(e.target.value) })}
                  className="w-24 accent-cyan-400"
                />
              </label>
              <button type="button" onClick={onResetControls} className={btnCls(false, 'rose')}>
                RESET ALL VEHICLE CONTROLS
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="text-amber-300 font-bold">MOBILE LAYOUT PRESETS</div>
              <div className="flex gap-1">
                {(['right', 'left'] as const).map((hand) => (
                  <button
                    key={hand}
                    type="button"
                    onClick={() => onUpdateMobileLayout({ handLayout: hand })}
                    className={btnCls(sim.controls.mobileLayout.handLayout === hand)}
                  >
                    {hand.toUpperCase()} HAND
                  </button>
                ))}
                {(['hold', 'toggle'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onUpdateMobileLayout({ buttonMode: m })}
                    className={btnCls(sim.controls.mobileLayout.buttonMode === m, 'emerald')}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                {(['standard', 'compact', 'pro'] as const).map((pr) => (
                  <button
                    key={pr}
                    type="button"
                    onClick={() => onUpdateMobileLayout(applyMobileLayoutPreset(pr, sim.controls.mobileLayout.handLayout))}
                    className={btnCls(sim.controls.mobileLayout.presetName === pr, 'amber')}
                  >
                    {pr}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between gap-2">
                <span>Btn Size ({Math.round(sim.controls.mobileLayout.buttonScale * 100)}%)</span>
                <input
                  type="range"
                  min={0.75}
                  max={1.35}
                  step={0.05}
                  value={sim.controls.mobileLayout.buttonScale}
                  onChange={(e) => onUpdateMobileLayout({ buttonScale: Number(e.target.value) })}
                  className="w-24 accent-amber-400"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
