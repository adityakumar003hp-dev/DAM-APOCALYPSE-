import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  OVERVIEW_SECTIONS,
  OVERVIEW_SLIDES,
  type OverviewCameraTarget,
  type OverviewSectionId,
} from '../game/overviewCatalog';

interface Overview360OverlayProps {
  onSelectTarget: (target: OverviewCameraTarget) => void;
  onOrbitDelta: (deltaYaw: number, deltaPitch: number, deltaZoom: number) => void;
  onResetOrbit: () => void;
  onComplete: () => void;
}

export const Overview360Overlay: React.FC<Overview360OverlayProps> = ({
  onSelectTarget,
  onOrbitDelta,
  onResetOrbit,
  onComplete,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const draggingRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const slide = OVERVIEW_SLIDES[slideIdx];
  const progressPct = showCompletion
    ? 100
    : Math.round(((slideIdx + 1) / OVERVIEW_SLIDES.length) * 100);

  // Sync live 3D camera target whenever the slide changes
  useEffect(() => {
    if (showCompletion) {
      onSelectTarget({
        target: [-12, 26, -20],
        defaultDistance: 92,
        defaultYaw: -0.58,
        defaultPitch: 0.3,
        minDistance: 35,
        maxDistance: 210,
        fov: 58,
        biomeFocus: 'surface',
      });
      return;
    }
    onSelectTarget(slide.camera);
  }, [slideIdx, showCompletion, slide.camera, onSelectTarget]);

  // Auto-orbit gently when not paused and not dragging
  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!draggingRef.current.active) {
        onOrbitDelta(dt * 0.16, 0, 0);
      }

      // Gamepad stick navigation support (right or left stick)
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads.find((p) => p && p.connected);
      if (pad) {
        const axX = Math.abs(pad.axes[0] ?? 0) > 0.16 ? pad.axes[0] : Math.abs(pad.axes[2] ?? 0) > 0.16 ? pad.axes[2] : 0;
        const axY = Math.abs(pad.axes[1] ?? 0) > 0.16 ? pad.axes[1] : Math.abs(pad.axes[3] ?? 0) > 0.16 ? pad.axes[3] : 0;
        if (axX !== 0 || axY !== 0) {
          onOrbitDelta(axX * dt * 1.4, -axY * dt * 0.9, 0);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, onOrbitDelta]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.x;
    const dy = e.clientY - draggingRef.current.y;
    draggingRef.current.x = e.clientX;
    draggingRef.current.y = e.clientY;
    onOrbitDelta(-dx * 0.0065, dy * 0.0045, 0);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    onOrbitDelta(0, 0, e.deltaY * 0.045);
  };

  const jumpToSection = (sectionId: OverviewSectionId) => {
    const idx = OVERVIEW_SLIDES.findIndex((s) => s.sectionId === sectionId);
    if (idx >= 0) {
      setShowCompletion(false);
      setSlideIdx(idx);
    }
  };

  const handleNext = () => {
    if (slideIdx < OVERVIEW_SLIDES.length - 1) {
      setSlideIdx((prev) => prev + 1);
    } else {
      setShowCompletion(true);
    }
  };

  const handlePrev = () => {
    if (showCompletion) {
      setShowCompletion(false);
      setSlideIdx(OVERVIEW_SLIDES.length - 1);
      return;
    }
    if (slideIdx > 0) setSlideIdx((prev) => prev - 1);
  };

  const handleReplay = () => {
    setShowCompletion(false);
    setPaused(false);
    setSlideIdx(0);
    onResetOrbit();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const vehicleSlides = OVERVIEW_SLIDES.filter((s) => s.sectionId === 'vehicles');
  const ecosystemSlides = OVERVIEW_SLIDES.filter((s) => s.sectionId === 'ecosystems');

  return (
    <div className="fixed inset-0 z-40 pointer-events-none select-none flex flex-col justify-between">
      {/* Interactive 360° Drag Surface behind HUD controls */}
      <div
        className="fixed inset-0 pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        aria-label="Drag to rotate 360 degree camera"
      />

      {/* Top Navigation Bar: 8 Sections */}
      <header className="relative z-10 pointer-events-auto px-4 sm:px-6 py-3 bg-gradient-to-b from-slate-950/92 via-slate-950/75 to-transparent border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <Compass className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <span className="font-display font-bold text-sm sm:text-base text-white tracking-wide whitespace-nowrap">
              DAM DISASTER 2
            </span>
            <span className="hidden sm:inline text-xs text-slate-400 whitespace-nowrap">
              · 360° Overview
            </span>
          </div>

          <nav
            aria-label="Overview sections"
            className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5"
          >
            {OVERVIEW_SECTIONS.map((sec) => {
              const active = !showCompletion && slide.sectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {sec.number}. {sec.shortLabel}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="px-2.5 py-1.5 rounded bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-xs font-medium text-white flex items-center gap-1 cursor-pointer"
              aria-label={paused ? 'Resume auto-orbit' : 'Pause auto-orbit'}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{paused ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="px-2.5 py-1.5 rounded bg-slate-900/90 hover:bg-slate-800 border border-white/15 text-xs font-medium text-slate-200 flex items-center gap-1 cursor-pointer"
              aria-label="Replay overview"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Replay</span>
            </button>
          </div>
        </div>
      </header>

      {/* Completion Screen Overlay */}
      {showCompletion && (
        <div className="relative z-10 pointer-events-auto flex items-center justify-center px-4">
          <div className="w-full max-w-xl bg-slate-950/88 backdrop-blur-md border border-white/15 rounded-xl p-6 sm:p-8 text-center shadow-2xl">
            <p className="text-xs font-medium text-sky-300 tracking-wide">
              Overview Complete · 8 of 8 Sections
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mt-2 text-balance">
              Welcome to Dam Disaster 2
            </h1>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed max-w-md mx-auto">
              You have explored the twin-dam world, all three interconnected ecosystems, and all 13 vehicles. Continue to review the Privacy Policy and complete onboarding setup.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleReplay}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-sm font-medium text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Overview</span>
              </button>
              <button
                type="button"
                onClick={onComplete}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <span>Continue to Privacy Policy</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Info Card + Sub-scene Picker + Progress */}
      <footer className="relative z-10 pointer-events-auto px-4 sm:px-6 pb-4 pt-6 bg-gradient-to-t from-slate-950/94 via-slate-950/78 to-transparent">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          {!showCompletion && (
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-2xl bg-slate-950/78 backdrop-blur-sm border border-white/12 rounded-lg p-4">
                <div className="text-xs text-sky-300 font-medium">
                  {slide.subtitle}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
                  {slide.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {slide.description}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                  {slide.highlights.map((h, i) => (
                    <span key={i}>• {h}</span>
                  ))}
                </div>
                {slide.controlsHint && (
                  <p className="mt-2 pt-2 border-t border-white/10 text-[11px] font-mono-num text-amber-300/95">
                    {slide.controlsHint}
                  </p>
                )}
              </div>

              {/* Sub-scene Selector for Ecosystems (3) and Vehicles (13) */}
              <div className="flex flex-col gap-2 lg:max-w-md w-full">
                {slide.sectionId === 'ecosystems' && (
                  <div className="flex flex-wrap gap-1.5">
                    {ecosystemSlides.map((es) => {
                      const idx = OVERVIEW_SLIDES.findIndex((s) => s.id === es.id);
                      const active = idx === slideIdx;
                      return (
                        <button
                          key={es.id}
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          className={`px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer border transition-colors ${
                            active
                              ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                              : 'bg-slate-900/85 text-slate-200 border-white/15 hover:border-white/35'
                          }`}
                        >
                          {es.title.split('&')[0].trim()}
                        </button>
                      );
                    })}
                  </div>
                )}
                {slide.sectionId === 'vehicles' && (
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                    {vehicleSlides.map((vs, vi) => {
                      const idx = OVERVIEW_SLIDES.findIndex((s) => s.id === vs.id);
                      const active = idx === slideIdx;
                      return (
                        <button
                          key={vs.id}
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                              : 'bg-slate-900/85 text-slate-300 border-white/10 hover:border-white/30'
                          }`}
                        >
                          {vi + 1}. {vs.title.replace('Primary ', 'P. ').replace('Secondary ', 'S. ')}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={slideIdx === 0}
                    className="px-4 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 disabled:opacity-40 border border-white/15 text-xs font-medium text-white flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <span className="text-xs font-mono-num text-slate-300 tabular-nums">
                    {slideIdx + 1} / {OVERVIEW_SLIDES.length}
                  </span>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <span>{slideIdx === OVERVIEW_SLIDES.length - 1 ? 'Finish Overview' : 'Next'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar + Drag Hint */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-num text-slate-300 tabular-nums whitespace-nowrap">
              {progressPct}%
            </span>
            {!showCompletion && (
              <button
                type="button"
                onClick={() => setShowCompletion(true)}
                className="text-xs text-slate-300 hover:text-white underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Skip to Summary
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
