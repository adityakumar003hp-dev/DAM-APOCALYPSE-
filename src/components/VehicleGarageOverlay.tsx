import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Car } from 'lucide-react';
import { VEHICLE_ORDER, VEHICLE_SHOWCASE_ANCHORS, type OverviewCameraTarget } from '../game/overviewCatalog';
import { VEHICLE_SPECS } from '../game/vehicleControllers';
import type { VehicleType } from '../game/types';

interface VehicleGarageOverlayProps {
  onPreviewTarget: (target: OverviewCameraTarget) => void;
  onOrbitDelta: (deltaYaw: number, deltaPitch: number, deltaZoom: number) => void;
  onBack: () => void;
}

export const VehicleGarageOverlay: React.FC<VehicleGarageOverlayProps> = ({
  onPreviewTarget,
  onOrbitDelta,
  onBack,
}) => {
  const [selectedId, setSelectedId] = useState<VehicleType>('atv');
  const [category, setCategory] = useState<'all' | 'ground' | 'aircraft' | 'submarine' | 'boat'>('all');
  const dragRef = useRef({ active: false, x: 0, y: 0 });

  const spec = VEHICLE_SPECS[selectedId];
  const anchor = VEHICLE_SHOWCASE_ANCHORS[selectedId];
  const filteredIds =
    category === 'all'
      ? VEHICLE_ORDER
      : VEHICLE_ORDER.filter((id) => VEHICLE_SPECS[id].category === category);

  useEffect(() => {
    onPreviewTarget({
      target: anchor.pos,
      defaultDistance: anchor.distance,
      defaultYaw: anchor.yaw,
      defaultPitch: anchor.pitch,
      minDistance: Math.max(4, anchor.distance * 0.45),
      maxDistance: anchor.distance * 2.4,
      fov: 50,
      biomeFocus: anchor.biomeFocus,
    });
  }, [selectedId, anchor, onPreviewTarget]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragRef.current.active) onOrbitDelta(dt * 0.22, 0, 0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onOrbitDelta]);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      <div
        className="fixed inset-0 pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
        onPointerDown={(e) => {
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
          onOrbitDelta(-dx * 0.007, dy * 0.005, 0);
        }}
        onPointerUp={(e) => {
          dragRef.current.active = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onWheel={(e) => onOrbitDelta(0, 0, e.deltaY * 0.03)}
      />

      <div className="relative z-10 pointer-events-auto flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-lg bg-slate-950/88 hover:bg-slate-900 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Main Menu
        </button>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950/88 border border-white/15">
          {(['all', 'ground', 'aircraft', 'submarine', 'boat'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                category === cat ? 'bg-amber-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/88 border border-white/15 text-xs text-slate-300">
          <Car className="w-3.5 h-3.5 text-amber-300" /> 13 Vehicles · Live 3D Showcase
        </div>
      </div>

      <div className="relative z-10 pointer-events-auto max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-end">
        <div className="bg-slate-950/86 backdrop-blur-sm border border-white/15 rounded-xl p-5">
          <div className="text-xs text-amber-300 font-medium capitalize">
            {spec.category} · {anchor.environment}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {spec.displayName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5">{anchor.purpose}</p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num">
            <div>
              <div className="text-slate-400">Top Speed</div>
              <div className="text-white font-semibold">{Math.round(spec.maxSpeedMs * 3.6)} km/h</div>
            </div>
            <div>
              <div className="text-slate-400">Seats</div>
              <div className="text-white font-semibold">{1 + spec.passengerSeats}</div>
            </div>
            <div>
              <div className="text-slate-400">Power</div>
              <div className="text-white font-semibold">{spec.usesBattery ? 'Electric' : 'Fuel'}</div>
            </div>
            <div>
              <div className="text-slate-400">Dry Mass</div>
              <div className="text-white font-semibold">{spec.dryMassKg.toLocaleString()} kg</div>
            </div>
          </div>
          <p className="mt-3 pt-2.5 border-t border-white/10 text-xs text-slate-300">
            <strong className="text-white">Implemented:</strong> {anchor.specialImplemented}
          </p>
          <p className="mt-1 text-[11px] font-mono-num text-sky-300">{spec.controlsHint}</p>
        </div>

        <div className="bg-slate-950/86 backdrop-blur-sm border border-white/15 rounded-xl p-3 max-h-60 overflow-y-auto space-y-1">
          {filteredIds.map((vid, idx) => {
            const s = VEHICLE_SPECS[vid];
            const active = vid === selectedId;
            return (
              <button
                key={vid}
                type="button"
                onClick={() => setSelectedId(vid)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                    : 'bg-slate-900/80 text-slate-200 border-white/10 hover:border-white/30'
                }`}
              >
                <span className="truncate">
                  {idx + 1}. {s.displayName}
                </span>
                <span className={`capitalize text-[10px] ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                  {s.category}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
