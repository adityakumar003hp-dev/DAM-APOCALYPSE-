import React, { useEffect, useState } from 'react';
import { ArrowLeft, Compass, Play } from 'lucide-react';
import {
  ECOSYSTEM_SHOWCASES,
  type OverviewCameraTarget,
} from '../game/overviewCatalog';

interface EcosystemSelectOverlayProps {
  selectedId: 'reservoirs' | 'deep_lake' | 'marine_ocean';
  onPreviewTarget: (target: OverviewCameraTarget) => void;
  onSelectEcosystem: (id: 'reservoirs' | 'deep_lake' | 'marine_ocean') => void;
  onLaunch: (id: 'reservoirs' | 'deep_lake' | 'marine_ocean') => void;
  onBack: () => void;
}

export const EcosystemSelectOverlay: React.FC<EcosystemSelectOverlayProps> = ({
  selectedId,
  onPreviewTarget,
  onSelectEcosystem,
  onLaunch,
  onBack,
}) => {
  const [activeId, setActiveId] = useState<'reservoirs' | 'deep_lake' | 'marine_ocean'>(selectedId);
  const current = ECOSYSTEM_SHOWCASES.find((e) => e.id === activeId) || ECOSYSTEM_SHOWCASES[0];

  useEffect(() => {
    onPreviewTarget(current.camera);
  }, [activeId, current.camera, onPreviewTarget]);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      <div className="pointer-events-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-lg bg-slate-950/88 hover:bg-slate-900 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Main Menu
        </button>
        <div className="px-3.5 py-1.5 rounded-lg bg-slate-950/88 border border-white/15 text-xs text-sky-300 font-medium inline-flex items-center gap-2">
          <Compass className="w-3.5 h-3.5" /> Ecosystem Selection (3 Connected Worlds)
        </div>
      </div>

      <div className="pointer-events-auto max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-end">
        <div className="bg-slate-950/86 backdrop-blur-sm border border-white/15 rounded-xl p-5">
          <div className="text-xs text-sky-300 font-medium">{current.subtitle}</div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            {current.name}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
            {current.description}
          </p>
          <div className="mt-3 space-y-1 text-xs text-slate-300">
            {current.features.map((f, i) => (
              <div key={i}>• {f}</div>
            ))}
          </div>
          <p className="mt-2.5 pt-2.5 border-t border-white/10 text-xs text-amber-300/95">
            {current.connectionNote}
          </p>
        </div>

        <div className="bg-slate-950/86 backdrop-blur-sm border border-white/15 rounded-xl p-4 space-y-2.5">
          {ECOSYSTEM_SHOWCASES.map((eco) => {
            const active = eco.id === activeId;
            return (
              <button
                key={eco.id}
                type="button"
                onClick={() => {
                  setActiveId(eco.id);
                  onSelectEcosystem(eco.id);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-white'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/30'
                }`}
              >
                <div className="text-sm font-semibold">{eco.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{eco.activities.join(' · ')}</div>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onLaunch(activeId)}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" /> Enter {current.name.split('&')[0].trim()}
          </button>
        </div>
      </div>
    </div>
  );
};
