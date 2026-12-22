import React from 'react';
import type { VehicleTelemetrySnapshot } from '../game/vehicleTypes';

interface MobileVehicleControlsProps {
  sim: VehicleTelemetrySnapshot;
  onControl: (control: 'accelerate' | 'reverse' | 'left' | 'right' | 'ascend' | 'descend', active: boolean) => void;
  onAction: (action: string, payload?: string) => void;
  onTurbo: (active: boolean) => void;
}

export const MobileVehicleControls: React.FC<MobileVehicleControlsProps> = ({
  sim,
  onControl,
  onAction,
  onTurbo,
}) => {
  const { category } = sim.spec;
  const layout = sim.controls.mobileLayout;
  const leftHanded = layout.handLayout === 'left';
  const scale = Math.max(0.75, Math.min(1.35, layout.buttonScale));
  const bottomPx = Math.max(12, 24 + layout.offsetY);

  const btnStyle = { transform: `scale(${scale})`, transformOrigin: leftHanded ? 'bottom left' : 'bottom right' };
  const sideCls = leftHanded ? 'left-3 items-start' : 'right-3 items-end';

  const padBtn = (label: string, onDown: () => void, onUp: () => void, tone = 'bg-slate-900/92 border-cyan-400/50 text-white') => (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onDown();
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        if (layout.buttonMode === 'hold') onUp();
      }}
      onPointerCancel={() => {
        if (layout.buttonMode === 'hold') onUp();
      }}
      className={`min-w-[46px] min-h-[44px] px-2 rounded-lg border text-[10px] font-mono-num font-black uppercase shadow-lg select-none active:scale-95 ${tone}`}
    >
      {label}
    </button>
  );

  return (
    <div
      className={`pointer-events-auto fixed z-20 flex flex-col gap-1.5 ${sideCls}`}
      style={{ bottom: `${bottomPx}px`, ...btnStyle }}
    >
      {/* Category-Specific Secondary Mechanical Row */}
      {category === 'ground' && (
        <div className="flex gap-1">
          {sim.activeVehicleId === 'atv' && padBtn('WHL', () => onAction('atv_toggle_wheelie'), () => {}, 'bg-amber-900/90 border-amber-300 text-amber-100')}
          {sim.activeVehicleId === 'truck' && padBtn('P-BRK', () => onAction('truck_toggle_parking_brake'), () => {}, 'bg-rose-900/90 border-rose-300 text-rose-100')}
          {sim.activeVehicleId === 'forklift' && padBtn('▲FORK', () => onAction('forklift_raise'), () => {}, 'bg-amber-900/90 border-amber-300 text-amber-100')}
          {sim.activeVehicleId === 'forklift' && padBtn('▼FORK', () => onAction('forklift_lower'), () => {}, 'bg-slate-900/90 border-white/25 text-white')}
          {sim.activeVehicleId === 'excavator' && padBtn('DIG', () => onAction('excavator_dig'), () => {}, 'bg-amber-900/90 border-amber-300 text-amber-100')}
          {sim.activeVehicleId === 'excavator' && padBtn('DUMP', () => onAction('excavator_dump'), () => {}, 'bg-emerald-900/90 border-emerald-300 text-emerald-100')}
          {padBtn('BRK', () => onControl('reverse', true), () => onControl('reverse', false), 'bg-rose-950/90 border-rose-400/70 text-rose-100')}
        </div>
      )}

      {category === 'aircraft' && (
        <div className="flex gap-1">
          {padBtn('HVR', () => onAction('heli_toggle_hover'), () => {}, 'bg-emerald-900/90 border-emerald-300 text-emerald-100')}
          {padBtn('GEAR', () => onAction('heli_toggle_gear'), () => {}, 'bg-slate-900/90 border-white/25 text-white')}
          {padBtn('CAM', () => onAction('cycle_camera'), () => {}, 'bg-sky-900/90 border-sky-300 text-sky-100')}
          {padBtn('TRB', () => onTurbo(true), () => onTurbo(false), 'bg-amber-700/95 border-amber-300 text-white')}
        </div>
      )}

      {category === 'submarine' && (
        <div className="flex gap-1">
          {padBtn('SNR', () => onAction(sim.activeVehicleId === 'submarine_secondary' ? 'micro_toggle_sonar' : sim.activeVehicleId === 'submarine_deep' ? 'bathy_scientific_scan' : 'sub_toggle_sonar'), () => {}, 'bg-emerald-900/90 border-emerald-300 text-emerald-100')}
          {padBtn('LOCK', () => onAction(sim.activeVehicleId === 'submarine_deep' ? 'bathy_toggle_stabilize' : sim.activeVehicleId === 'submarine_secondary' ? 'micro_toggle_silent' : 'sub_toggle_depth_lock'), () => {}, 'bg-sky-900/90 border-sky-300 text-sky-100')}
          {padBtn('LGT', () => onAction('toggle_lights'), () => {}, 'bg-amber-900/90 border-amber-300 text-amber-100')}
          {padBtn('TRB', () => onTurbo(true), () => onTurbo(false), 'bg-cyan-700/95 border-cyan-300 text-white')}
        </div>
      )}

      {category === 'boat' && (
        <div className="flex gap-1">
          {padBtn(sim.activeVehicleId === 'boat_primary' ? 'SMPL' : 'ANCH', () => onAction(sim.activeVehicleId === 'boat_primary' ? 'pboat_start_sample' : sim.activeVehicleId === 'boat_ocean' ? 'ocean_toggle_mode' : sim.activeVehicleId === 'boat_deep_lake' ? 'dlboat_cycle_power' : 'boat_toggle_anchor'), () => {}, 'bg-amber-900/90 border-amber-300 text-amber-100')}
          {padBtn('DOCK', () => onAction(sim.activeVehicleId === 'boat_primary' ? 'pboat_toggle_precision' : 'boat_toggle_dock'), () => {}, 'bg-sky-900/90 border-sky-300 text-sky-100')}
          {padBtn('TRB', () => onTurbo(true), () => onTurbo(false), 'bg-emerald-700/95 border-emerald-300 text-white')}
        </div>
      )}

      {/* Primary Steering + Throttle / Vertical Row */}
      <div className="flex gap-1">
        {padBtn('◄', () => onControl('left', true), () => onControl('left', false))}
        {padBtn(category === 'aircraft' || category === 'submarine' ? '▲' : 'GAS', () => onControl(category === 'aircraft' || category === 'submarine' ? 'ascend' : 'accelerate', true), () => onControl(category === 'aircraft' || category === 'submarine' ? 'ascend' : 'accelerate', false), 'bg-emerald-900/92 border-emerald-300 text-emerald-100')}
        {padBtn(category === 'aircraft' || category === 'submarine' ? '▼' : 'REV', () => onControl(category === 'aircraft' || category === 'submarine' ? 'descend' : 'reverse', true), () => onControl(category === 'aircraft' || category === 'submarine' ? 'descend' : 'reverse', false), 'bg-slate-800/95 border-white/30 text-white')}
        {padBtn('►', () => onControl('right', true), () => onControl('right', false))}
      </div>
    </div>
  );
};
