import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  Camera,
  CheckCircle2,
  Compass,
  Droplets,
  Eye,
  Film,
  Flame,
  FlameKindling,
  Flashlight,
  Gift,
  Hammer,
  HardHat,
  Lock,
  Maximize2,
  Minimize2,
  Radar,
  Radio,
  Rocket,
  Shield,
  ShoppingCart,
  SkipForward,
  SlidersHorizontal,
  Tablet,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
  Crosshair,
  Users,
} from 'lucide-react';
import { DamTelemetry, GraphicsSettings, SpillwayInspectionMode, ToolId } from '../game/types';
import { TacticalMinimap } from './TacticalMinimap';
import { GameFooterAndModals } from './GameFooterAndModals';
import { VehicleCockpitHUD } from './VehicleCockpitHUD';
import { MobileVehicleControls } from './MobileVehicleControls';
import type {
  MobileVehicleLayoutSettings,
  VehicleInputSettings,
  VehicleOperatingLevel,
} from '../game/vehicleTypes';

interface GameHUDProps {
  telemetry: DamTelemetry;
  graphics: GraphicsSettings;
  muted: boolean;
  isTouchDevice: boolean;
  onOpenTeam: () => void;
  onOpenShop: () => void;
  onOpenGraphics: () => void;
  onOpenTablet: () => void;
  unreadTabletCriticalCount?: number;
  onToggleMute: () => void;
  onClaimGift: () => void;
  onEquipTool: (tool: ToolId) => void;
  onCycleCamera: () => void;
  onCycleVizMode: () => void;
  onExitCctv: () => void;
  onExitVehicle: () => void;
  onExitRov: () => void;
  onExitOcean: () => void;
  onExitBoat: () => void;
  onExitToMenu: () => void;
  onInteract: () => void;
  onReload: () => void;
  onJump: () => void;
  onToggleDive: () => void;
  onPrimaryStart: () => void;
  onPrimaryEnd: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchLook: (dx: number, dy: number) => void;
  onRequestPointerLock: () => void;
  onJoinRoom: (roomId: string) => void;
  onHeliAction: (kind: 'winch' | 'fire_drop' | 'guns' | 'rpg' | 'toggle_weapon' | 'toggle_canopy') => void;
  onSkipCinematic: () => void;
  onToggleCinematicPip: () => void;
  onDismissCinematic: () => void;
  onSetSpillwayInspection: (mode: SpillwayInspectionMode) => void;
  onVerticalControl: (dir: 'up' | 'down', active: boolean) => void;
  onSprintActive: (active: boolean) => void;
  onToggleCrouch: () => void;
  onSwimBoostActive: (active: boolean) => void;
  onTurboActive: (active: boolean) => void;
  onTriggerTurbo: () => void;
  onVehicleControl: (
    control: 'accelerate' | 'reverse' | 'left' | 'right' | 'ascend' | 'descend',
    active: boolean
  ) => void;
  onToggleVisionMode: () => void;
  onToggleVoraxisTracker: () => void;
  onTriggerManualDestruction: () => void;
  onVehicleSimAction?: (action: string, payload?: string) => void;
  onSetVehicleOperatingLevel?: (level: VehicleOperatingLevel) => void;
  onUpdateVehicleInputSettings?: (next: Partial<VehicleInputSettings>) => void;
  onResetVehicleControls?: () => void;
  onUpdateMobileVehicleLayout?: (next: Partial<MobileVehicleLayoutSettings>) => void;
  onTriggerBloodMoonCinematic?: (shotId: string) => void;
  onDismissBloodMoonCinematic?: () => void;
}

const TOOL_LABELS: Record<ToolId, string> = {
  wrench: 'Nano-Wrench',
  m4a1: 'Gauss Rifle',
  pistol: 'Pulse Pistol',
  tablet: 'Holo-SCADA',
  shield: 'Aegis Field',
  c4: 'Plasma Breach',
  minigun: 'Rotary Plasma',
  rpg: 'Micro-Missile',
  flashlight: 'Photon Beam',
  jetpack: 'Ion Jetpack',
  extinguisher: 'Cryo-Foam',
  rov_ctrl: 'Cyber-ROV',
  scuba: 'Rebreather',
  builder: 'Holo-Fabricator',
  grapple: 'Grapple',
};

function ToolIcon({ tool }: { tool: ToolId }) {
  switch (tool) {
    case 'grapple':
      return <Crosshair className="w-6 h-6 text-amber-300" />;
    case 'wrench':
      return <Wrench className="w-6 h-6 text-white" />;
    case 'm4a1':
    case 'pistol':
    case 'minigun':
      return <Zap className="w-6 h-6 text-zinc-200" />;
    case 'rpg':
      return <Rocket className="w-6 h-6 text-orange-400" />;
    case 'shield':
      return <Shield className="w-6 h-6 text-sky-300" />;
    case 'c4':
      return <Flame className="w-6 h-6 text-red-400" />;
    case 'flashlight':
      return <Flashlight className="w-6 h-6 text-yellow-300" />;
    case 'jetpack':
      return <Hammer className="w-6 h-6 text-emerald-300" />;
    case 'extinguisher':
      return <FlameKindling className="w-6 h-6 text-cyan-300" />;
    case 'rov_ctrl':
      return <Compass className="w-6 h-6 text-sky-400" />;
    case 'scuba':
      return <Droplets className="w-6 h-6 text-cyan-300" />;
    case 'builder':
      return <HardHat className="w-6 h-6 text-amber-300" />;
    default:
      return <Tablet className="w-6 h-6 text-zinc-200" />;
  }
}

export const GameHUD: React.FC<GameHUDProps> = ({
  telemetry,
  graphics,
  muted,
  isTouchDevice,
  onOpenTeam,
  onOpenShop,
  onOpenGraphics,
  onOpenTablet,
  unreadTabletCriticalCount = 0,
  onToggleMute,
  onClaimGift,
  onEquipTool,
  onCycleCamera,
  onCycleVizMode,
  onExitCctv,
  onExitVehicle,
  onExitRov,
  onExitOcean,
  onExitBoat,
  onExitToMenu,
  onInteract,
  onReload,
  onJump,
  onToggleDive,
  onPrimaryStart,
  onPrimaryEnd,
  onTouchMove,
  onTouchLook,
  onRequestPointerLock,
  onJoinRoom,
  onHeliAction,
  onSkipCinematic,
  onToggleCinematicPip,
  onDismissCinematic,
  onSetSpillwayInspection,
  onVerticalControl,
  onSprintActive,
  onToggleCrouch,
  onSwimBoostActive,
  onTurboActive,
  onTriggerTurbo,
  onVehicleControl,
  onToggleVisionMode,
  onToggleVoraxisTracker,
  onTriggerManualDestruction,
  onVehicleSimAction,
  onSetVehicleOperatingLevel,
  onUpdateVehicleInputSettings,
  onResetVehicleControls,
  onUpdateMobileVehicleLayout,
  onTriggerBloodMoonCinematic,
  onDismissBloodMoonCinematic,
}) => {
  const showTouch =
    graphics.touchControlsMode === 'on' ||
    (graphics.touchControlsMode === 'auto' && isTouchDevice);
  const isSubmarineActive =
    telemetry.activeVehicle === 'submarine' ||
    telemetry.activeVehicle === 'submarine_deep' ||
    telemetry.activeVehicle === 'submarine_secondary';
  const isCobraActive =
    telemetry.activeVehicle === 'helicopter' || telemetry.activeVehicle === 'cobra_primary';
  const showVerticalPad =
    !telemetry.downedInWater &&
    (telemetry.isSwimming || isSubmarineActive || telemetry.rov.piloting || isCobraActive);

  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const [roomDraft, setRoomDraft] = useState(telemetry.multiplayer.roomId);
  const [showRoomJoin, setShowRoomJoin] = useState(false);
  const [confirmManualTrigger, setConfirmManualTrigger] = useState(false);
  const stickOrigin = useRef<{ x: number; y: number } | null>(null);
  const lookOrigin = useRef<{ x: number; y: number } | null>(null);

  const isGun =
    telemetry.equippedTool === 'm4a1' ||
    telemetry.equippedTool === 'pistol' ||
    telemetry.equippedTool === 'minigun' ||
    telemetry.equippedTool === 'rpg';

  const waterCrit = telemetry.waterLevel >= telemetry.criticalLevel - 30;
  const hpPct = Math.max(0, Math.min(100, (telemetry.health / telemetry.maxHealth) * 100));
  const armorVal = Math.max(0, telemetry.armor ?? 0);
  const maxArmorVal = Math.max(1, telemetry.maxArmor ?? 100);
  const armorPct = Math.max(0, Math.min(100, (armorVal / maxArmorVal) * 100));
  const showRedEvac =
    telemetry.manualDestruction.active ||
    (telemetry.evacuationActive &&
      (telemetry.disasterStage === 'evacuating' || telemetry.disasterStage === 'breaking'));

  // Transient hit marker & incoming damage flash triggers
  const [activeHitMarker, setActiveHitMarker] = useState<'normal' | 'armor' | 'armor_break' | 'kill' | null>(null);
  const lastHitSeqRef = useRef<number>(0);
  useEffect(() => {
    const hf = telemetry.hitFeedback;
    if (!hf || hf.seq <= lastHitSeqRef.current) return;
    lastHitSeqRef.current = hf.seq;
    setActiveHitMarker(hf.kind);
    const t = window.setTimeout(() => setActiveHitMarker(null), hf.kind === 'kill' ? 240 : 150);
    return () => window.clearTimeout(t);
  }, [telemetry.hitFeedback]);

  const [dmgFlashAlpha, setDmgFlashAlpha] = useState<number>(0);
  const lastDmgSeqRef = useRef<number>(0);
  useEffect(() => {
    const seq = telemetry.damageFlashSeq ?? 0;
    if (seq <= lastDmgSeqRef.current) return;
    lastDmgSeqRef.current = seq;
    setDmgFlashAlpha(Math.max(0.25, Math.min(0.85, telemetry.damageFlashIntensity ?? 0.55)));
    const t = window.setTimeout(() => setDmgFlashAlpha(0), 220);
    return () => window.clearTimeout(t);
  }, [telemetry.damageFlashSeq, telemetry.damageFlashIntensity]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* AQUATIC BIO-SONAR VISION OVERLAY (Projected Creature Distance, Depth, Behaviour & Alerts) */}
      {telemetry.visionMode.enabled && (
        <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
          <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-slate-950/90 border border-cyan-400/70 text-[10px] font-mono tabular-nums text-cyan-200 flex items-center gap-2.5">
            <Radar className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>BIO-SONAR VISION ACTIVE</span>
            <span className="text-zinc-400">·</span>
            <span>{telemetry.visionMode.trackedCount} TRACKED</span>
            {telemetry.visionMode.nearestTargetLabel && (
              <>
                <span className="text-zinc-400">·</span>
                <span className="text-amber-300 font-bold">
                  {telemetry.visionMode.nearestTargetLabel}
                </span>
              </>
            )}
            <button
              type="button"
              onClick={onToggleVisionMode}
              className="px-2 py-0.5 rounded bg-red-700 hover:bg-red-600 text-white text-[10px] font-bold cursor-pointer"
              title="Exit Bio-Sonar Vision [N]"
            >
              EXIT [N]
            </button>
          </div>

          {telemetry.visionMode.blips.map((b) => {
            const borderTone = b.isSovereign
              ? 'border-violet-400 bg-slate-950/92 text-violet-100'
              : b.severity === 'critical'
              ? 'border-red-400 bg-red-950/90 text-red-100'
              : b.severity === 'warn'
              ? 'border-amber-400 bg-amber-950/88 text-amber-100'
              : 'border-cyan-400/80 bg-slate-950/86 text-cyan-100';
            const ringTone = b.isSovereign
              ? 'border-violet-400'
              : b.severity === 'critical'
              ? 'border-red-400'
              : b.severity === 'warn'
              ? 'border-amber-400'
              : 'border-cyan-300';
            const pctX = b.screenX * 100;
            const pctY = b.screenY * 100;
            const dirArrow = !b.onScreen
              ? b.screenX <= 0.05
                ? '◀'
                : b.screenX >= 0.95
                ? '▶'
                : b.screenY <= 0.1
                ? '▲'
                : '▼'
              : null;

            return (
              <div
                key={b.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                style={{ left: `${pctX}%`, top: `${pctY}%` }}
              >
                <div
                  className={`w-6 h-6 rounded-sm border-2 flex items-center justify-center ${ringTone} ${
                    b.isSovereign ? 'w-8 h-8 rotate-45' : ''
                  }`}
                >
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      b.isSovereign ? '-rotate-45 text-violet-200' : 'text-cyan-200'
                    }`}
                  >
                    {dirArrow ?? '+'}
                  </span>
                </div>
                <div className={`px-2 py-1 rounded border text-[10px] font-mono tabular-nums whitespace-nowrap shadow-md ${borderTone}`}>
                  <div className="font-bold leading-tight flex items-center gap-1.5">
                    <span>{b.name}</span>
                    <span className="text-white">{b.distanceM}m</span>
                  </div>
                  <div className="text-[9px] opacity-85 flex items-center gap-1.5">
                    <span>{b.depthM}m DEPTH</span>
                    <span>·</span>
                    <span>{b.behaviorState}</span>
                    {b.combatState && b.combatState !== 'patrol' && (
                      <>
                        <span>·</span>
                        <span className="uppercase text-cyan-300 font-bold">{b.combatState}</span>
                      </>
                    )}
                  </div>
                  {b.killingStyle && (
                    <div className="text-[9px] text-rose-200/90 truncate max-w-[230px]">
                      {b.killingStyle}{b.techniqueName ? ` · ${b.techniqueName}` : ''}
                    </div>
                  )}
                  {b.alertLabel && (
                    <div className="text-[9px] font-bold text-amber-300 mt-0.5">
                      {b.alertLabel}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ACTIVE AQUATIC CREATURE STATUS VIGNETTE (SILT BLINDNESS / BIO-ELECTRIC SHOCK / VORTEX PULL) */}
      {telemetry.creatureStatusEffect && (
        <div
          className="fixed inset-0 z-0 pointer-events-none flex items-start justify-center pt-16"
          style={{
            boxShadow: `inset 0 0 110px ${telemetry.creatureStatusEffect.colorHex}88`,
          }}
        >
          <div
            className="px-3 py-1 rounded bg-zinc-950/90 border text-[11px] font-mono font-bold tracking-wider uppercase shadow-lg"
            style={{
              borderColor: telemetry.creatureStatusEffect.colorHex,
              color: telemetry.creatureStatusEffect.colorHex,
            }}
          >
            {telemetry.creatureStatusEffect.label} ({telemetry.creatureStatusEffect.remainingSec.toFixed(1)}s)
          </div>
        </div>
      )}

      {/* RED SCREEN EVACUATE PERIMETER OVERLAY */}
      {showRedEvac && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(220,38,38,0.06) 42%, rgba(220,38,38,0.48) 100%)',
            boxShadow: 'inset 0 0 90px rgba(239,68,68,0.85)',
          }}
        />
      )}

      {/* CINEMATIC FLYOVER LETTERBOX OVERLAY (NON-BLOCKING — CAN SWITCH TO PiP OR SKIP) */}
      {telemetry.cinematic.active && telemetry.cinematic.mode === 'flyover' && (
        <>
          <div className="fixed inset-x-0 top-0 h-14 sm:h-16 bg-zinc-950/95 border-b border-amber-400/50 z-30 pointer-events-auto flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <Film className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-mono-num font-bold tracking-widest text-amber-300 uppercase">
                  LIVE EVENT FLYOVER · {telemetry.cinematic.timeRemaining.toFixed(1)}s
                </div>
                <h2 className="font-display text-sm sm:text-base font-black text-white tracking-wide truncate">
                  {telemetry.cinematic.title}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleCinematicPip}
                className="px-2.5 py-1.5 rounded bg-sky-700 hover:bg-sky-600 border border-sky-400/60 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                title="Switch to Live Picture-in-Picture (B) & Regain Camera"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>[B] Live PiP</span>
              </button>
              <button
                type="button"
                onClick={onSkipCinematic}
                className="px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-red-700 border border-white/25 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
                title="Exit Fullscreen Flyover (Space / Esc)"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>EXIT FLYOVER</span>
              </button>
            </div>
          </div>

          <div className="fixed inset-x-0 bottom-0 h-16 sm:h-20 bg-zinc-950/95 border-t border-cyan-400/40 z-30 pointer-events-none flex flex-col justify-center px-4 sm:px-8">
            <div className="max-w-4xl mx-auto w-full flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <p className="text-xs text-zinc-200 truncate">{telemetry.cinematic.subtitle}</p>
              <span className="text-[11px] font-mono-num font-bold text-emerald-300 shrink-0">
                ESCAPE: {telemetry.cinematic.escapeHint}
              </span>
            </div>
            <div className="max-w-4xl mx-auto w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400 transition-all duration-100"
                style={{ width: `${Math.round(telemetry.cinematic.progress * 100)}%` }}
              />
            </div>
          </div>
        </>
      )}

      {/* LIVE DIRECTOR CAM PICTURE-IN-PICTURE FRAME (ALIGNED TO GPU SCISSOR VIEWPORT) */}
      {telemetry.cinematic.active && telemetry.cinematic.mode === 'pip' && !showTouch && (
        <div
          className="fixed z-20 pointer-events-none hidden sm:flex flex-col"
          style={{
            right: '16px',
            bottom: '92px',
            width: 'min(300px, 25vw)',
          }}
        >
          <div className="pointer-events-auto flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-t bg-zinc-950/95 border border-b-0 border-cyan-400/70">
            <div className="flex items-center gap-1.5 min-w-0">
              <Film className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-[10px] font-mono-num font-bold text-cyan-200 truncate">
                DIRECTOR PiP · {telemetry.cinematic.timeRemaining.toFixed(1)}s
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onToggleCinematicPip}
                className="p-1 rounded bg-zinc-800 hover:bg-sky-700 text-zinc-200 cursor-pointer"
                title="Expand Full Flyover (B)"
                aria-label="Expand Full Flyover"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onDismissCinematic}
                className="p-1 rounded bg-zinc-800 hover:bg-red-700 text-zinc-200 cursor-pointer"
                title="Dismiss Director Cam"
                aria-label="Dismiss Director Cam"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="w-full aspect-video border-2 border-cyan-400/80 shadow-[0_0_24px_rgba(34,211,238,0.28)] bg-transparent relative">
            <div className="absolute inset-x-0 bottom-0 px-2 py-0.5 bg-zinc-950/85 border-t border-white/10 text-[10px] font-bold text-white truncate">
              {telemetry.cinematic.title}
            </div>
          </div>
        </div>
      )}

      {/* NON-BLOCKING SURVIVAL / IMPACT STATUS BANNER */}
      {telemetry.disasterStage === 'survived' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 max-w-md w-[92vw] pointer-events-none">
          <div className="bg-zinc-950/92 border border-emerald-400/80 rounded-lg px-4 py-2.5 text-center shadow-xl">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <h2 className="font-display font-black text-sm sm:text-base text-white tracking-wide">
                {telemetry.survivedDisaster
                  ? 'OUTSIDE LETHAL RADIUS — SURVIVED DAM BREAK!'
                  : 'IMPACTED BY DAM-BREAK SHOCKWAVE'}
              </h2>
            </div>
            <p className="text-[11px] text-zinc-300 mt-1">
              {telemetry.impactStatusText ??
                (telemetry.survivedDisaster
                  ? 'Gameplay continues live from your current position (+250 pts).'
                  : 'Automatic dam reconstruction initializing without interrupting survivors.')}
            </p>
          </div>
        </div>
      )}

      {/* NON-BLOCKING LIVE DAM RECONSTRUCTION PROGRESS WIDGET */}
      {(telemetry.disasterStage === 'reconstructing' ||
        (telemetry.reconstructionProgress > 0 && telemetry.reconstructionProgress < 100)) && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 max-w-sm w-[90vw] pointer-events-none">
          <div className="bg-zinc-950/92 border border-amber-400/75 rounded-lg px-4 py-2.5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardHat className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display font-bold text-xs sm:text-sm text-white tracking-wide">
                  AUTO-RECONSTRUCTING DAM
                </span>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-300">
                {Math.round(telemetry.reconstructionProgress)}%
              </span>
            </div>
            <div className="text-[10px] font-mono-num text-zinc-300 mt-0.5 uppercase tracking-wider">
              {telemetry.reconstructionPhase.replace(/_/g, ' ')}
            </div>
            <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-white/15 mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${Math.round(telemetry.reconstructionProgress)}%` }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Touch Look Zone across right side when touch enabled */}
      {showTouch && (
        <div
          className="pointer-events-auto fixed inset-y-0 right-0 left-1/3 z-0"
          onTouchStart={(e) => {
            if (e.touches.length > 0) {
              lookOrigin.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
          }}
          onTouchMove={(e) => {
            if (!lookOrigin.current || e.touches.length === 0) return;
            const t = e.touches[0];
            onTouchLook(t.clientX - lookOrigin.current.x, t.clientY - lookOrigin.current.y);
            lookOrigin.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={() => {
            lookOrigin.current = null;
          }}
        />
      )}

      {/* Incoming Combat Damage Edge Vignette */}
      {dmgFlashAlpha > 0 && (
        <div
          className="fixed inset-0 z-10 pointer-events-none transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at center, transparent 52%, rgba(220,38,38,${(dmgFlashAlpha * 0.65).toFixed(2)}) 100%)`,
            boxShadow: `inset 0 0 85px rgba(239,68,68,${(dmgFlashAlpha * 0.85).toFixed(2)})`,
          }}
        />
      )}

      {/* Center Tactical Green Crosshair + Dynamic Hit Marker when holding firearm or piloting Cobra Gunship */}
      {(isGun || isCobraActive) && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
          <div className={`relative ${isCobraActive ? 'w-8 h-8' : 'w-6 h-6'}`}>
            <span className={`absolute left-1/2 top-0 w-0.5 h-2 -translate-x-1/2 ${isCobraActive ? 'bg-cyan-300' : 'bg-green-400'}`} />
            <span className={`absolute left-1/2 bottom-0 w-0.5 h-2 -translate-x-1/2 ${isCobraActive ? 'bg-cyan-300' : 'bg-green-400'}`} />
            <span className={`absolute top-1/2 left-0 h-0.5 w-2 -translate-y-1/2 ${isCobraActive ? 'bg-cyan-300' : 'bg-green-400'}`} />
            <span className={`absolute top-1/2 right-0 h-0.5 w-2 -translate-y-1/2 ${isCobraActive ? 'bg-cyan-300' : 'bg-green-400'}`} />
            {activeHitMarker && (
              <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                {(() => {
                  const tone =
                    activeHitMarker === 'kill'
                      ? 'bg-red-500'
                      : activeHitMarker === 'armor_break'
                      ? 'bg-amber-400'
                      : activeHitMarker === 'armor'
                      ? 'bg-sky-300'
                      : 'bg-white';
                  const sz = activeHitMarker === 'kill' ? 'w-3 h-[2px]' : 'w-2 h-[2px]';
                  return (
                    <>
                      <span className={`absolute -top-1 -left-1 rotate-45 ${sz} ${tone}`} />
                      <span className={`absolute -top-1 -right-1 -rotate-45 ${sz} ${tone}`} />
                      <span className={`absolute -bottom-1 -left-1 -rotate-45 ${sz} ${tone}`} />
                      <span className={`absolute -bottom-1 -right-1 rotate-45 ${sz} ${tone}`} />
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        {/* TOP LEFT: WATER LVL + SHOPS + GRAPHICS */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div
            className={`w-16 min-h-16 py-1 flex flex-col items-center justify-center rounded-sm border ${
              waterCrit
                ? 'bg-red-950/90 border-red-400/70 text-red-100'
                : 'bg-slate-900/90 border-white/20 text-white'
            }`}
          >
            <span className="text-[10px] font-bold tracking-wider text-zinc-300">
              WATER LVL
            </span>
            <span className="font-mono-num text-xl font-bold leading-tight">
              {Math.round(telemetry.waterLevel)}
            </span>
            {telemetry.level330.autoTriggered && (
              <span className="px-1 rounded bg-red-600 text-[9px] font-mono-num font-bold text-white animate-pulse">
                EMV-330
              </span>
            )}
          </div>

          <button
            onClick={onOpenShop}
            className="w-16 h-14 flex items-center justify-center rounded-sm bg-[#00e600] hover:bg-[#19f019] border-2 border-black text-black transition-colors cursor-pointer"
            title="Armory & Points Shop"
            aria-label="Open Points Shop"
          >
            <ShoppingCart className="w-7 h-7 stroke-[2.4]" />
          </button>

          <button
            onClick={onOpenShop}
            className="w-16 h-14 flex items-center justify-center rounded-sm bg-white hover:bg-zinc-200 border-2 border-black text-black transition-colors cursor-pointer"
            title="Loadout & Passes"
            aria-label="Open Loadout Passes"
          >
            <ShoppingCart className="w-7 h-7 stroke-[2.4]" />
          </button>

          <button
            onClick={onOpenGraphics}
            className="w-16 py-1.5 px-1 flex flex-col items-center justify-center rounded-sm bg-zinc-900/90 hover:bg-zinc-800 border border-white/20 text-white transition-colors cursor-pointer"
            title="Graphics & Performance Settings"
            aria-label="Graphics Settings"
          >
            <SlidersHorizontal className={`w-4 h-4 ${graphics.realisticMode ? 'text-amber-300' : 'text-sky-400'}`} />
            <span className="text-[10px] font-mono-num font-bold mt-0.5">
              {graphics.realisticMode
                ? 'REAL'
                : graphics.preset === 'pc_ultra_rt'
                ? 'PC RT'
                : graphics.preset === 'high_performance'
                ? 'PERF'
                : '60FPS'}
            </span>
          </button>

        </div>

        {/* TOP CENTER: OWNER TAG + POINTS + LIVE ALERTS + SUBTLE STATUS LINE */}
        <div className="flex flex-col items-center text-center max-w-xl px-2 gap-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-zinc-950/85 border border-amber-400/35 shadow-sm">
            <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="font-mono-num text-[10px] font-bold tracking-[0.16em] text-amber-400 uppercase whitespace-nowrap">
              OWNER-ADITYA, MADE IN INDIA
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm sm:text-base font-bold bg-black/55 px-3 py-1 rounded">
            <span className="text-white">Points:</span>
            <span className="font-mono-num text-[#22ff22]">{telemetry.points}</span>
          </div>

          <div className="mt-1 text-[11px] font-mono-num text-zinc-300/90 bg-black/55 px-2.5 py-0.5 rounded flex flex-wrap items-center justify-center gap-1.5">
            <span>{telemetry.locationName}</span>
            {graphics.showFpsCounter !== false && (
              <span
                className={`font-bold ${
                  telemetry.fps >= 120
                    ? 'text-emerald-400'
                    : telemetry.fps >= 55
                    ? 'text-sky-300'
                    : telemetry.fps >= 30
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
                title="Live FPS · Frame Time · 1% Low"
              >
                · {telemetry.fps} FPS ({telemetry.adaptivePerf.frameTimeMs.toFixed(1)}ms
                {telemetry.perfStats?.onePctLowFps
                  ? ` · 1%:${telemetry.perfStats.onePctLowFps}`
                  : ''}
                {' · '}
                {graphics.fpsTarget === 'unlimited' ? 'UNL' : `${graphics.fpsTarget ?? 240}`})
              </span>
            )}
            <span>· {telemetry.grid.blackoutActive ? 'GRID BLACKOUT' : `${telemetry.grid.totalGenerationMw} MW`}</span>
            <span className={telemetry.weather.stormActive ? 'text-amber-300 font-bold' : 'text-sky-200'}>
              · {telemetry.weather.condition.toUpperCase()}
              {telemetry.weather.autoTriggeredCritical ? ' (AUTO CRIT)' : ''}
            </span>
            {telemetry.activeLeaks > 0 && (
              <span className="text-amber-300 font-bold">
                · {telemetry.activeLeaks} Fracture{telemetry.activeLeaks > 1 ? 's' : ''}
              </span>
            )}
            {telemetry.underwaterLeaksRemaining > 0 && (
              <span className="text-sky-300 font-bold">
                · {telemetry.underwaterLeaksRemaining} Deep Leak{telemetry.underwaterLeaksRemaining > 1 ? 's' : ''}
              </span>
            )}
            {telemetry.activeFires > 0 && (
              <span className="text-orange-400 font-bold">· {telemetry.activeFires} Fire</span>
            )}
            <button
              onClick={() => setShowRoomJoin((s) => !s)}
              className="pointer-events-auto inline-flex items-center gap-1 text-cyan-300 hover:text-white cursor-pointer"
              title="Multiplayer Server Status"
            >
              <Users className="w-3 h-3" />
              <span>
                {telemetry.multiplayer.connected
                  ? `${telemetry.multiplayer.roomId} · ${telemetry.multiplayer.peerCount + 1}/${telemetry.multiplayer.maxPlayers} · ${telemetry.multiplayer.pingMs}ms`
                  : 'SOLO OFFLINE'}
              </span>
            </button>
          </div>

          {showRoomJoin && (
            <div className="pointer-events-auto mt-1 flex items-center gap-1.5 bg-zinc-950/95 border border-cyan-400/50 px-2 py-1 rounded text-xs">
              <input
                value={roomDraft}
                onChange={(e) => setRoomDraft(e.target.value.toUpperCase())}
                className="w-28 bg-zinc-900 border border-white/15 px-2 py-0.5 rounded text-white font-mono-num text-xs"
                placeholder="ROOM ID"
              />
              <button
                onClick={() => {
                  onJoinRoom(roomDraft);
                  setShowRoomJoin(false);
                }}
                className="px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer"
              >
                Join
              </button>
            </div>
          )}

          {telemetry.scadaHack.active && (
            <div className="mt-1.5 px-3 py-1 rounded bg-red-950/95 border border-red-400 text-xs font-bold text-red-100">
              SCADA BREACH ACTIVE at {telemetry.scadaHack.location}: {telemetry.scadaHack.timeRemaining}s — Defend &amp; Counter-Override!
            </div>
          )}
          {telemetry.scadaHack.gatesJammedUntil > 0 && !telemetry.scadaHack.active && (
            <div className="mt-1.5 px-3 py-1 rounded bg-amber-950/95 border border-amber-400 text-xs font-bold text-amber-200">
              SCADA GATES JAMMED ({telemetry.scadaHack.gatesJammedUntil}s remaining)
            </div>
          )}
          {telemetry.primaryHazards.mostUrgentWarning && (
            <div className="mt-1.5 px-3 py-1.5 rounded bg-red-950/95 border border-red-400 text-xs font-bold text-red-100 flex items-center gap-2 shadow-lg">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{telemetry.primaryHazards.mostUrgentWarning}</span>
            </div>
          )}
          {(telemetry.tiamatPrime.exclusionBreached ||
            telemetry.tiamatPrime.turbineIrritationPct >= 52 ||
            telemetry.tiamatPrime.activeAlert) && (
            <div className="mt-1.5 px-3 py-1.5 rounded bg-violet-950/95 border border-violet-400 text-xs font-mono tabular-nums font-bold text-violet-100 flex items-center gap-2 shadow-lg">
              <AlertTriangle className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>
                TIAMAT-PRIME: {telemetry.tiamatPrime.activeAlert ?? telemetry.tiamatPrime.behaviorState.replace(/_/g, ' ')} · {telemetry.tiamatPrime.seismicPulseHz.toFixed(1)}Hz · {telemetry.tiamatPrime.distanceM}m
              </span>
            </div>
          )}
          {telemetry.aetherChernobog.discovered &&
            (telemetry.aetherChernobog.awakened || telemetry.aetherChernobog.activeAlert) && (
            <div className="mt-1.5 px-3 py-1.5 rounded bg-sky-950/95 border border-cyan-400 text-xs font-mono tabular-nums font-bold text-cyan-100 flex items-center gap-2 shadow-lg">
              <AlertTriangle className="w-4 h-4 text-violet-300 shrink-0" />
              <span>
                AETHER-CHERNOBOG: {telemetry.aetherChernobog.activeAlert ?? telemetry.aetherChernobog.behaviorState.replace(/_/g, ' ')} · {telemetry.aetherChernobog.depthFt.toLocaleString()} ft · {telemetry.aetherChernobog.cherenkovOutputPct}% Cherenkov
              </span>
            </div>
          )}
          {telemetry.voraxis.discovered &&
            (telemetry.voraxis.awakened || telemetry.voraxis.activeAlert) && (
            <div className="mt-1.5 px-3 py-1.5 rounded bg-rose-950/95 border border-rose-400 text-xs font-mono tabular-nums font-bold text-rose-100 flex items-center gap-2 shadow-lg">
              <AlertTriangle className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>
                VORAXIS [{telemetry.voraxis.realm.toUpperCase()}]: {telemetry.voraxis.activeAlert ?? telemetry.voraxis.behaviorState.replace(/_/g, ' ')} · HP {telemetry.voraxis.healthPct}% · EN {telemetry.voraxis.energyPct}%{telemetry.voraxis.activeAbilityIds.length > 0 ? ` · ${telemetry.voraxis.activeAbilityIds.slice(0, 2).map((a) => a.replace(/_/g, ' ')).join(' + ')}` : ''}
              </span>
            </div>
          )}
          {telemetry.locationName.startsWith('Ocean') && (
            <div className="pointer-events-auto mt-1 px-3 py-1 rounded bg-sky-950/95 border border-sky-400/70 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono tabular-nums text-sky-100">
              <span>
                OCEAN EXPEDITION · {telemetry.oceanEcosystem.activeHabitatName} · {telemetry.oceanEcosystem.salinityPsu} PSU · {telemetry.oceanEcosystem.temperatureC}°C · Light {telemetry.oceanEcosystem.lightPct}%
              </span>
              <button
                type="button"
                onClick={onExitOcean}
                className="px-2 py-0.5 rounded bg-red-700 hover:bg-red-600 text-white text-[10px] font-bold cursor-pointer"
              >
                EXIT OCEAN
              </button>
            </div>
          )}

          {telemetry.spillwayInspectionMode !== 'off' && (
            <div className="pointer-events-auto mt-1.5 px-3.5 py-2 rounded bg-zinc-950/95 border border-cyan-400/75 text-left shadow-xl max-w-xl w-full">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span className="font-display text-xs font-bold tracking-wide text-white uppercase">
                    Morning Glory Spillway Inspection
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold ${
                      telemetry.morningGlory.status === 'ACTIVE'
                        ? 'bg-cyan-700 text-cyan-100'
                        : telemetry.morningGlory.status === 'CAPACITY LIMITED'
                        ? 'bg-amber-700 text-amber-100'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {telemetry.morningGlory.status}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onSetSpillwayInspection('overhead')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      telemetry.spillwayInspectionMode === 'overhead'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    OVERHEAD
                  </button>
                  <button
                    onClick={() => onSetSpillwayInspection('cutaway')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      telemetry.spillwayInspectionMode === 'cutaway'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    CUTAWAY
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetSpillwayInspection('off')}
                    className="px-2 py-0.5 rounded bg-red-700 hover:bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                  >
                    EXIT
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1.5 text-[11px] font-mono-num">
                <div>
                  <div className="text-zinc-400 text-[10px]">Primary Level</div>
                  <div className="font-bold text-cyan-200">
                    {telemetry.morningGlory.primaryLevelM.toFixed(2)}m{' '}
                    <span className="text-[10px] text-zinc-400">
                      (Lip {telemetry.morningGlory.crestElevationM.toFixed(1)}m)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-zinc-400 text-[10px]">Secondary Level</div>
                  <div className="font-bold text-sky-200">
                    +{telemetry.morningGlory.secondaryLevelM.toFixed(2)}m{' '}
                    <span className="text-[10px] text-zinc-400">
                      ({telemetry.morningGlory.secondaryCapacityPct}% cap)
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-zinc-400 text-[10px]">Transfer Rate</div>
                  <div className="font-bold text-emerald-300">
                    {telemetry.morningGlory.flowRateM3s.toFixed(1)} m³/s
                  </div>
                </div>
                <div>
                  <div className="text-zinc-400 text-[10px]">Total Transferred</div>
                  <div className="font-bold text-white">
                    {telemetry.morningGlory.totalTransferredM3.toFixed(0)} m³
                  </div>
                </div>
              </div>
              <div className="mt-1.5 pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num text-zinc-300">
                <span>Main Spillway: {telemetry.largeDamWater.mainSpillwayStatus} ({telemetry.largeDamWater.totalMainSpillwayFlowM3s.toFixed(1)} m³/s)</span>
                <span>Sluices: {telemetry.largeDamWater.totalSluiceFlowM3s.toFixed(1)} m³/s</span>
                <span>Irrig: {telemetry.largeDamWater.outletWorks.irrigationFlowM3s.toFixed(1)} m³/s</span>
                <span>Stilling Basin: {telemetry.largeDamWater.stillingBasin.status} ({telemetry.largeDamWater.stillingBasin.energyDissipatedPct}% Dissip.)</span>
              </div>
            </div>
          )}

          {telemetry.activeCctvId !== null && (
            <div className="pointer-events-auto mt-1.5 px-3 py-1 rounded bg-sky-950/95 border border-sky-400 flex items-center gap-2 text-xs font-bold text-sky-200">
              <Camera className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
              <span>
                LIVE CCTV FEED · CAM-0{telemetry.activeCctvId}
              </span>
              <button
                type="button"
                onClick={onExitCctv}
                className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] cursor-pointer"
              >
                EXIT FEED
              </button>
            </div>
          )}

          {telemetry.rov.piloting && (
            <div className="pointer-events-auto mt-1.5 px-3 py-1 rounded bg-sky-950/90 border border-sky-400 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-sky-200">
              <span>
                ROV SUBMERSIBLE ACTIVE · WASD Dive/Steer · Space Up · Shift Down · [E] Seal Leak
                {telemetry.rov.nearestLeakDist !== null && ` · Nearest Leak ${telemetry.rov.nearestLeakDist}m`}
              </span>
              <button
                type="button"
                onClick={onExitRov}
                className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold cursor-pointer"
              >
                EXIT ROV
              </button>
            </div>
          )}

          {telemetry.inVehicle && telemetry.activeVehicle && (
            <div className="pointer-events-auto mt-1.5 px-3 py-1.5 rounded bg-cyan-950/92 border border-cyan-400 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-cyan-200 max-w-2xl">
              <span>
                {isCobraActive
                  ? `${telemetry.helicopterOps.damLabel} · ALT ${telemetry.helicopterOps.altitudeM}m · WASD Fly · Shift/X Turbo · Space/C Alt · LMB ${telemetry.helicopterOps.weaponMode === 'rpg' ? 'Hydra RPG' : '20mm Gatling'} · RMB RPG · [Q] Swap · [O] Canopy`
                  : telemetry.activeVehicle === 'submarine_deep'
                  ? 'DEEP LAKE BATHYSCAPHE · WASD Steer · Shift/X Turbo · Space Ascend · C/Down Dive'
                  : telemetry.activeVehicle === 'submarine_secondary'
                  ? 'LITTORAL MICRO-SUB · WASD Steer · Shift/X Turbo · Space Ascend · C/Down Dive'
                  : telemetry.activeVehicle === 'submarine'
                  ? 'PRIMARY CYBER-SUBMARINE · WASD Dive · Shift/X Turbo · Space Ascend · C/Down Dive'
                  : telemetry.activeVehicle === 'boat_deep_lake'
                  ? 'DEEP LAKE SPEED BOAT · W/S Throttle · A/D Steer · Shift Boost'
                  : telemetry.activeVehicle === 'boat_primary'
                  ? 'PRIMARY RESERVOIR SPEED BOAT · W/S Throttle · A/D Steer · Shift Boost'
                  : telemetry.activeVehicle === 'boat_ocean'
                  ? 'MARINE OCEAN INTERCEPTOR · W/S Throttle · A/D Steer · Shift Boost'
                  : telemetry.activeVehicle === 'boat'
                  ? 'SECONDARY / DOWNSTREAM SPEED BOAT · W/S Throttle · A/D Steer · Shift Boost'
                  : `${telemetry.activeVehicle.toUpperCase()} CYBER-UNIT · WASD Drive`}
              </span>
              {isCobraActive && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 font-mono tabular-nums text-[10px]">
                  <button
                    type="button"
                    onClick={() => onHeliAction('guns')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      telemetry.helicopterOps.weaponMode === 'guns'
                        ? 'bg-emerald-700 border-emerald-300 text-white'
                        : 'bg-zinc-900 border-white/25 text-zinc-200'
                    }`}
                  >
                    20MM {telemetry.helicopterOps.gunAmmo}/{telemetry.helicopterOps.gunMaxAmmo}
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeliAction('rpg')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      telemetry.helicopterOps.weaponMode === 'rpg'
                        ? 'bg-orange-700 border-orange-300 text-white'
                        : 'bg-zinc-900 border-white/25 text-zinc-200'
                    }`}
                  >
                    RPG {telemetry.helicopterOps.rpgAmmo}/{telemetry.helicopterOps.rpgMaxAmmo}
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeliAction('toggle_weapon')}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-200 cursor-pointer"
                  >
                    [Q] SWAP
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeliAction('toggle_canopy')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      telemetry.helicopterOps.canopyOpen
                        ? 'bg-sky-700 border-sky-300 text-white'
                        : 'bg-zinc-900 border-white/20 text-zinc-200'
                    }`}
                  >
                    [O] {telemetry.helicopterOps.canopyOpen ? 'CLOSE CANOPY' : 'OPEN CANOPY'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeliAction('winch')}
                    className={`px-2 py-0.5 rounded cursor-pointer border ${
                      telemetry.helicopterOps.winchActive
                        ? 'bg-amber-600 border-amber-300 text-white'
                        : 'bg-zinc-900 border-white/20 text-zinc-200'
                    }`}
                  >
                    {telemetry.helicopterOps.winchActive ? 'WINCH: DOWN' : 'WINCH'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeliAction('fire_drop')}
                    className="px-2 py-0.5 rounded bg-sky-700 hover:bg-sky-600 border border-sky-300 text-white cursor-pointer"
                  >
                    {telemetry.helicopterOps.fireDropCooldown > 0
                      ? `FOAM (${telemetry.helicopterOps.fireDropCooldown}s)`
                      : 'CRYO-FOAM'}
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={onExitVehicle}
                className="px-2.5 py-0.5 rounded bg-red-600 hover:bg-red-500 border border-red-300/60 text-white text-[10px] font-bold cursor-pointer"
              >
                [E] EXIT VEHICLE
              </button>
            </div>
          )}

          {(telemetry.isSwimming || isSubmarineActive) && !telemetry.downedInWater && (
            <div className="mt-1.5 px-3 py-1 rounded bg-cyan-950/90 border border-cyan-400/60 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono-num font-bold text-cyan-200">
              <Droplets className="w-3.5 h-3.5 text-cyan-300" />
              <span>O₂: {telemetry.underwater.oxygenPct}%</span>
              <span>
                · Depth: {telemetry.underwater.depthFt ? `${telemetry.underwater.depthFt.toLocaleString()} ft (${telemetry.underwater.depthM.toLocaleString()}m)` : `${telemetry.underwater.depthM}m`}
              </span>
              {telemetry.underwater.depthTierLabel && (
                <span className="text-sky-300">· {telemetry.underwater.depthTierLabel}</span>
              )}
              <span>· {telemetry.underwater.waterPressureBar} bar</span>
              <span>· Vis: {telemetry.underwater.visibilityM}m</span>
              <span>· Reef: {telemetry.underwater.reefLuminancePct}% ({telemetry.underwater.reefStatus})</span>
              <span>· Fish Pop: {telemetry.underwater.aquaticWildlifeCount.toLocaleString()} ({telemetry.underwater.speciesCount} sp.)</span>
              <span>· Intake School: {telemetry.underwater.fishNearIntakes}</span>
              <span>· Probes: {telemetry.underwater.samplesCollected}/3</span>
            </div>
          )}

          {telemetry.emergencyResponse.sirenActive && !telemetry.evacuationActive && (
            <div className="mt-1.5 px-3 py-1 rounded bg-red-950/90 border border-red-400/70 flex items-center gap-1.5 text-xs font-bold text-red-200">
              <Radio className="w-3.5 h-3.5 text-red-400 animate-pulse" />
              <span>PA ALERT: {telemetry.emergencyResponse.lastAnnouncement}</span>
            </div>
          )}

          {telemetry.activeDisasters.length > 0 && telemetry.disasterStage === 'normal' && (
            <div className="mt-1.5 px-3 py-1 rounded bg-red-950/90 border border-red-400/70 flex items-center gap-1.5 text-xs font-bold text-red-200">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>
                {telemetry.activeDisasters[0].title} ({telemetry.activeDisasters[0].locationHint})
              </span>
            </div>
          )}

          {telemetry.activeEscape && !telemetry.activeEscape.completed && !telemetry.downedInWater && (
            <div className="mt-1.5 px-3 py-1.5 rounded bg-zinc-950/92 border border-emerald-400/75 flex flex-wrap items-center justify-center gap-2 text-xs shadow-lg">
              <span className="font-display font-black text-emerald-300 tracking-wide">
                ESCAPE ROUTE: {telemetry.activeEscape.title}
              </span>
              <span className="text-zinc-200 font-semibold">
                {telemetry.activeEscape.method} → {telemetry.activeEscape.targetLabel}
              </span>
              <span className="font-mono-num px-1.5 py-0.5 rounded bg-emerald-900/70 text-emerald-200 font-bold">
                {telemetry.activeEscape.distanceM}m · +{telemetry.activeEscape.bonusPoints} pts
              </span>
            </div>
          )}

          {telemetry.downedInWater && (
            <div className="mt-2 px-4 py-2.5 rounded-lg bg-zinc-950/95 border-2 border-red-500 max-w-lg text-left shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-black text-sm text-red-300 tracking-wide">
                  {telemetry.lastUniqueDeath
                    ? telemetry.lastUniqueDeath.title
                    : 'INCAPACITATED — RESPAWNING AT BASE...'}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-zinc-300 shrink-0">
                  RESPAWNING...
                </span>
              </div>
              {telemetry.lastUniqueDeath && (
                <div className="mt-1.5 space-y-1 text-[11px]">
                  {telemetry.lastUniqueDeath.killingStyle && (
                    <div className="text-rose-200 font-semibold">
                      STYLE: {telemetry.lastUniqueDeath.killingStyle}
                      {telemetry.lastUniqueDeath.techniqueName ? ` · ${telemetry.lastUniqueDeath.techniqueName}` : ''}
                    </div>
                  )}
                  <div className="text-red-100">
                    <span className="font-bold text-red-300">CRITERIA MET:</span>{' '}
                    {telemetry.lastUniqueDeath.criteriaMet}
                  </div>
                  <div className="font-mono-num text-zinc-300">
                    Distance: {telemetry.lastUniqueDeath.actualDistanceM}m (Lethal ≤ {telemetry.lastUniqueDeath.fatalRadiusM}m) · Elevation Δ: {telemetry.lastUniqueDeath.altitudeDeltaM}m
                  </div>
                  <div className="text-amber-300 font-semibold">
                    BYPASS / SURVIVAL GEAR: {telemetry.lastUniqueDeath.gearBypassHint}
                  </div>
                </div>
              )}
            </div>
          )}

          {telemetry.manualDestruction.active && (
            <div className="mt-2 w-[92vw] max-w-xl bg-red-950/95 border-2 border-red-400 rounded-sm px-4 py-2.5 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0" />
                  <div className="text-left min-w-0">
                    <div className="text-[10px] font-mono tabular-nums font-bold text-amber-300 tracking-widest uppercase">
                      EMERGENCY LOCKDOWN · MANUAL DESTRUCTION SEQUENCE
                    </div>
                    <div className="font-display font-black text-base sm:text-xl text-white tracking-wider truncate">
                      {telemetry.manualDestruction.warningFlash ?? 'EVACUATE DAM'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 border-l border-red-400/40 pl-3">
                  <div className="text-[10px] font-mono uppercase text-red-200">COLLAPSE IN</div>
                  <div className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-amber-300 leading-none">
                    {telemetry.manualDestruction.countdownSec.toFixed(1)}s
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-1.5 border-t border-red-400/35 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums font-bold">
                <span className="text-red-200">
                  {telemetry.manualDestruction.primaryTurbinesJammed ? 'PRIMARY TURBINES JAMMED (RAIDERS)' : 'TURBINES OFFLINE'}
                </span>
                <span className="text-sky-200">
                  WATER RISING · WALL HOLES: {telemetry.manualDestruction.holesCount}
                </span>
                <span className="text-amber-200">
                  {telemetry.manualDestruction.boatsAtCenter
                    ? '4 EVAC BOATS DOCKED AT 3F CENTER'
                    : telemetry.manualDestruction.boatsEvacuating
                    ? '4 BOATS IN TUNNEL -> EVAC CENTER'
                    : telemetry.manualDestruction.boatsWaiting
                    ? `4 BOATS AT DOCK — LEAVE IN ${Math.ceil(telemetry.manualDestruction.boatWindowRemainingSec)}s`
                    : telemetry.manualDestruction.boatsSpawned
                    ? '4 EVAC BOATS ARRIVING'
                    : '4 BOATS DEPLOY AT 26s'}
                </span>
              </div>
            </div>
          )}

          {telemetry.evacuationActive && telemetry.disasterStage === 'evacuating' && (
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
              {telemetry.evacBoats.map((b) => (
                <div
                  key={b.id}
                  className={`px-2 py-1 rounded-sm border text-[11px] font-mono tabular-nums font-bold flex items-center gap-1 ${
                    telemetry.boardedBoatId === b.id
                      ? 'bg-emerald-700/95 border-emerald-300 text-white'
                      : b.state === 'waiting'
                      ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                      : 'bg-slate-900/90 border-sky-400/50 text-sky-200'
                  }`}
                >
                  <Anchor className="w-3 h-3" />
                  <span>
                    BOAT #{b.id}:{' '}
                    {b.state === 'arriving'
                      ? 'INBOUND'
                      : b.state === 'waiting'
                      ? `BOARD (${Math.ceil(b.timer)}s)`
                      : b.state === 'at_tower'
                      ? '3F CENTER'
                      : 'TUNNEL'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {telemetry.disasterStage === 'breaking' && (
            <div className="mt-2 px-5 py-2 rounded-sm bg-red-700/95 border-2 border-yellow-300 font-display font-black text-base sm:text-xl text-white shadow-xl">
              DAM BREAK! HUGE WAVE WASHING OUT DAM — SAFE BEYOND IMPACT RADIUS!
            </div>
          )}

          {telemetry.boardedBoatId !== null && (
            <div className="pointer-events-auto mt-1.5 px-3 py-1 rounded-sm bg-emerald-800/90 border border-emerald-300 flex items-center gap-2 text-xs font-bold text-white">
              <span>
                ABOARD EVAC BOAT #{telemetry.boardedBoatId} · Transiting Tunnel to 3-Floor Emergency Evacuation Center
              </span>
              <button
                type="button"
                onClick={onExitBoat}
                className="px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold cursor-pointer"
              >
                EXIT BOAT
              </button>
            </div>
          )}

          {telemetry.breachActive && telemetry.disasterStage === 'normal' && (
            <div className="mt-2 px-4 py-1.5 rounded bg-red-600/95 border border-red-300 font-display font-bold text-sm sm:text-base text-white shadow-lg">
              DAM BREACHED! EVACUATE! RESET IN {Math.ceil(telemetry.breachCountdown)}s
            </div>
          )}

          {telemetry.activeAlert &&
            !telemetry.breachActive &&
            !telemetry.downedInWater &&
            telemetry.disasterStage === 'normal' && (
              <div className="mt-2 px-4 py-1.5 rounded bg-black/80 border border-amber-400/50 text-sm sm:text-base font-semibold text-white">
                {telemetry.activeAlert}
              </div>
            )}
        </div>

        {/* TOP RIGHT: HEALTH + EXIT MENU + CHOOSE TEAM + AUDIO + GIFT + CAMERA */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-start gap-1.5">
            <div className="flex flex-col gap-1">
              <div className="w-28 sm:w-36 h-4 bg-zinc-900/90 border border-white/25 rounded-full overflow-hidden p-0.5">
                <div
                  className={`h-full rounded-full transition-all ${
                    hpPct > 55 ? 'bg-[#3be827]' : hpPct > 25 ? 'bg-amber-400' : 'bg-red-500'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <div className="flex items-center gap-1" title={`Armor ${Math.round(armorVal)}/${Math.round(maxArmorVal)}`}>
                <Shield className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
                <div className="flex-1 h-2 bg-zinc-900/90 border border-sky-400/35 rounded-full overflow-hidden p-[1px]">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all"
                    style={{ width: `${armorPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-[9px] font-bold text-sky-300 w-6 text-right">
                  {Math.round(armorVal)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitToMenu}
              className="px-2 py-1 rounded-sm bg-zinc-900/90 hover:bg-red-700 border border-white/25 text-[10px] font-display font-bold text-zinc-100 cursor-pointer transition-colors"
              title="Exit to Main Menu"
            >
              MENU
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTeam}
            className="w-16 h-16 flex flex-col items-center justify-center rounded-sm bg-zinc-700/85 hover:bg-zinc-600 border border-white/25 text-white text-xs font-semibold leading-tight cursor-pointer"
          >
            <span>Choose</span>
            <span>team</span>
          </button>

          <button
            onClick={onToggleMute}
            className="w-14 h-14 flex items-center justify-center rounded-sm bg-white hover:bg-zinc-200 border-2 border-black text-black cursor-pointer"
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label="Toggle Sound"
          >
            {muted ? <VolumeX className="w-7 h-7" /> : <Volume2 className="w-7 h-7" />}
          </button>

          <button
            onClick={onClaimGift}
            className="w-14 h-14 flex items-center justify-center rounded-sm bg-[#facc15] hover:bg-[#fde047] border-2 border-black text-black cursor-pointer"
            title="Claim Supply Bonus (+150 Points)"
            aria-label="Claim Gift"
          >
            <Gift className="w-7 h-7" />
          </button>

          <button
            onClick={onCycleCamera}
            className="w-14 py-1.5 flex flex-col items-center justify-center rounded-sm bg-zinc-900/90 hover:bg-zinc-800 border border-white/20 text-white cursor-pointer"
            title="Switch Camera (V)"
            aria-label="Switch Camera"
          >
            <Camera className="w-4 h-4 text-sky-400" />
            <span className="text-[10px] font-mono-num uppercase">
              {telemetry.cameraMode === 'third_person'
                ? '3RD'
                : telemetry.cameraMode === 'first_person'
                ? '1ST'
                : telemetry.cameraMode === 'overview'
                ? 'OVW'
                : 'CINE'}
            </span>
          </button>

          <button
            onClick={onCycleVizMode}
            className={`w-14 py-1.5 flex flex-col items-center justify-center rounded-sm border text-white cursor-pointer ${
              telemetry.visualizationMode !== 'normal'
                ? 'bg-sky-700/95 border-sky-300'
                : 'bg-zinc-900/90 hover:bg-zinc-800 border-white/20'
            }`}
            title="Cycle 3D Visualization Mode (X-Ray / Cutaway / Blueprint / Water Flow / Construction)"
            aria-label="Cycle Visualization Mode"
          >
            <Eye className="w-4 h-4 text-cyan-300" />
            <span className="text-[9px] font-mono-num uppercase truncate max-w-[50px]">
              {telemetry.visualizationMode === 'normal'
                ? 'PBR'
                : telemetry.visualizationMode === 'xray_dam'
                ? 'XRAY'
                : telemetry.visualizationMode === 'concrete_cutaway'
                ? 'CUT'
                : telemetry.visualizationMode === 'blueprint_3d'
                ? 'CAD'
                : telemetry.visualizationMode === 'water_flow_map'
                ? 'FLOW'
                : 'BUILD'}
            </span>
          </button>

          <button
            onClick={() => {
              const next: SpillwayInspectionMode =
                telemetry.spillwayInspectionMode === 'off'
                  ? 'overhead'
                  : telemetry.spillwayInspectionMode === 'overhead'
                  ? 'cutaway'
                  : 'off';
              onSetSpillwayInspection(next);
            }}
            className={`w-14 py-1.5 flex flex-col items-center justify-center rounded-sm border text-white cursor-pointer ${
              telemetry.spillwayInspectionMode !== 'off'
                ? 'bg-cyan-700/95 border-cyan-300'
                : 'bg-zinc-900/90 hover:bg-zinc-800 border-white/20'
            }`}
            title="Inspect Morning Glory Spillway (Overhead Funnel / Underground Cutaway)"
            aria-label="Inspect Morning Glory Spillway"
          >
            <Droplets className="w-4 h-4 text-cyan-300" />
            <span className="text-[9px] font-mono-num uppercase">
              {telemetry.spillwayInspectionMode === 'off'
                ? 'GLORY'
                : telemetry.spillwayInspectionMode === 'overhead'
                ? 'FUNNEL'
                : 'SHAFT'}
            </span>
          </button>

          <button
            onClick={onToggleVisionMode}
            className={`w-14 py-1.5 flex flex-col items-center justify-center rounded-sm border text-white cursor-pointer ${
              telemetry.visionMode.enabled
                ? 'bg-violet-700/95 border-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                : 'bg-zinc-900/90 hover:bg-zinc-800 border-white/20'
            }`}
            title="Toggle Aquatic Bio-Sonar Vision (N) — Shows Underwater Creatures, Distance, Depth, Behaviour & Alerts"
            aria-label="Toggle Bio-Sonar Vision Mode"
          >
            <Radar className="w-4 h-4 text-cyan-300" />
            <span className="text-[9px] font-mono-num uppercase">
              {telemetry.visionMode.enabled ? 'SONAR ON' : 'VISION'}
            </span>
          </button>

          <button
            onClick={onToggleVoraxisTracker}
            className={`w-14 py-1.5 flex flex-col items-center justify-center rounded-sm border text-white cursor-pointer ${
              telemetry.voraxisTracker.enabled
                ? 'bg-rose-800/95 border-rose-400'
                : 'bg-zinc-900/90 hover:bg-zinc-800 border-white/20'
            }`}
            title="Toggle Live Voraxis Tracker [T] — Primordial Expanse Bearing, Distance & Rift Route"
            aria-label="Toggle Voraxis Tracker"
          >
            <Compass className="w-4 h-4 text-rose-300" />
            <span className="text-[8px] font-mono-num uppercase">
              {telemetry.voraxisTracker.enabled ? 'VRX ON' : 'TRACK'}
            </span>
          </button>

          {confirmManualTrigger && !telemetry.manualDestruction.active ? (
            <div className="flex flex-col gap-1 w-24 p-1.5 rounded-sm bg-red-950/95 border border-red-400 text-center">
              <span className="text-[9px] font-mono font-bold text-amber-200 leading-tight">
                START 30s SEQUENCE?
              </span>
              <button
                onClick={() => {
                  setConfirmManualTrigger(false);
                  onTriggerManualDestruction();
                }}
                className="py-1 rounded-sm bg-red-600 hover:bg-red-500 text-[10px] font-bold text-white cursor-pointer"
              >
                CONFIRM
              </button>
              <button
                onClick={() => setConfirmManualTrigger(false)}
                className="py-0.5 rounded-sm bg-zinc-800 hover:bg-zinc-700 text-[9px] font-bold text-zinc-200 cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                if (!telemetry.manualDestruction.active && telemetry.disasterStage === 'normal') {
                  setConfirmManualTrigger(true);
                }
              }}
              disabled={telemetry.manualDestruction.active || telemetry.disasterStage !== 'normal'}
              className={`w-14 py-1.5 flex flex-col items-center justify-center rounded-sm border text-white cursor-pointer ${
                telemetry.manualDestruction.active
                  ? 'bg-red-700 border-amber-300 opacity-95'
                  : 'bg-red-950/90 hover:bg-red-800 border-red-400/75'
              }`}
              title="Trigger Manual 30s Dam Destruction & 4-Boat Evacuation Sequence"
              aria-label="Manual Destruction Sequence"
            >
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span className="text-[8px] font-mono-num font-bold uppercase mt-0.5 leading-tight text-center">
                {telemetry.manualDestruction.active
                  ? `${Math.ceil(telemetry.manualDestruction.countdownSec)}s`
                  : 'BREACH'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM SECTION */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        {!showTouch && (
          <div className="hidden md:flex fixed bottom-4 left-4 z-10 flex-col gap-1.5 items-start">
            {telemetry.voraxisTracker.enabled && (
              <div className="pointer-events-auto w-[238px] rounded bg-zinc-950/92 border border-rose-500/60 px-2.5 py-2 text-[10px] font-mono tabular-nums shadow-lg">
                <div className="flex items-center justify-between gap-2 text-rose-300 font-bold">
                  <span className="flex items-center gap-1">
                    <Compass className="w-3 h-3 shrink-0" />
                    VORAXIS TRACKER [T]
                  </span>
                  <span>
                    {telemetry.voraxisTracker.bearingDeg}° {telemetry.voraxisTracker.compassCardinal} · {telemetry.voraxisTracker.distanceM}m
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[9px] text-zinc-200">
                  <span>{telemetry.voraxisTracker.zoneLabel}</span>
                  <span className="text-amber-300">
                    REL {telemetry.voraxisTracker.relativeBearingDeg > 0 ? `+${telemetry.voraxisTracker.relativeBearingDeg}` : telemetry.voraxisTracker.relativeBearingDeg}°
                  </span>
                </div>
                <div className="mt-0.5 text-[9px] text-zinc-400">
                  POS ({telemetry.voraxisTracker.coords.join(', ')}) · NEST ({telemetry.voraxisTracker.nestCoords.join(', ')})
                </div>
                <div className="mt-1 pt-1 border-t border-white/10 text-[9px] text-cyan-200 leading-snug">
                  {telemetry.voraxisTracker.routeSummary}
                </div>
              </div>
            )}
            {telemetry.bloodMoon && (
              <div className="pointer-events-auto bg-zinc-950/88 border border-rose-500/35 rounded px-2 py-1 text-[9px] font-mono-num text-zinc-200 shadow w-[164px]">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={
                      telemetry.bloodMoon.phase === 'BLOOD_MOON'
                        ? 'text-rose-400 font-bold'
                        : telemetry.bloodMoon.phase === 'SUNSET' || telemetry.bloodMoon.phase === 'SUNRISE'
                        ? 'text-amber-300 font-bold'
                        : 'text-sky-300 font-bold'
                    }
                  >
                    {telemetry.bloodMoon.phase === 'BLOOD_MOON'
                      ? 'BLOOD MOON'
                      : telemetry.bloodMoon.phase}
                  </span>
                  <span className="text-zinc-100">{telemetry.bloodMoon.formattedClock}</span>
                </div>
                {telemetry.bloodMoon.phase === 'BLOOD_MOON' && (
                  <div className="text-[8px] text-rose-200/90 truncate mt-0.5">
                    {telemetry.bloodMoon.subPhaseLabel}
                  </div>
                )}
                <div className="flex items-center justify-between text-[8.5px] text-zinc-400 mt-0.5">
                  <span>
                    {Math.ceil(
                      telemetry.bloodMoon.phase === 'BLOOD_MOON'
                        ? telemetry.bloodMoon.subPhaseRemainingMin
                        : telemetry.bloodMoon.phaseRemainingMin
                    )}
                    m left
                  </span>
                  <span>
                    {telemetry.bloodMoon.phase === 'BLOOD_MOON'
                      ? 'BM: Active'
                      : `BM: ${Math.max(0, Math.ceil(telemetry.bloodMoon.timeUntilNextBloodMoonMin))}m`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[8.5px] text-zinc-400">
                  <span className="truncate capitalize">
                    {telemetry.bloodMoon.weatherKind.replace(/_/g, ' ')}
                  </span>
                  <span>
                    Day {telemetry.bloodMoon.dayNumber} · C{telemetry.bloodMoon.dayCycleNumber}/5
                  </span>
                </div>
                {telemetry.bloodMoonEcosystem && (
                  <div className="flex items-center justify-between text-[8px] text-zinc-400 mt-0.5 border-t border-white/10 pt-0.5 gap-1">
                    <span
                      className={
                        telemetry.bloodMoonEcosystem.intensityLevel >= 4
                          ? 'text-rose-400 font-semibold'
                          : telemetry.bloodMoonEcosystem.intensityLevel >= 3
                          ? 'text-amber-300 font-semibold'
                          : 'text-zinc-300'
                      }
                    >
                      L{telemetry.bloodMoonEcosystem.intensityLevel} {telemetry.bloodMoonEcosystem.intensityLabel}
                    </span>
                    <span className="truncate text-right text-zinc-400">
                      {telemetry.bloodMoonEcosystem.activePhenomena.length > 0
                        ? telemetry.bloodMoonEcosystem.activePhenomena[0].label
                        : `Stab ${Math.round(telemetry.bloodMoonEcosystem.globalStability * 100)}%`}
                    </span>
                  </div>
                )}
                {telemetry.titanEncounter?.activeCinematicShot ? (
                  <button
                    onClick={() => onDismissBloodMoonCinematic?.()}
                    className="mt-1 w-full py-0.5 rounded bg-rose-900/70 hover:bg-rose-800 border border-rose-400/50 text-[8.5px] font-semibold text-rose-100 cursor-pointer"
                  >
                    Exit View
                  </button>
                ) : telemetry.titanEncounter?.recommendedCinematicShot ? (
                  <button
                    onClick={() =>
                      onTriggerBloodMoonCinematic?.(
                        telemetry.titanEncounter!.recommendedCinematicShot!
                      )
                    }
                    className="mt-1 w-full py-0.5 rounded bg-zinc-900/90 hover:bg-rose-950/80 border border-rose-500/40 text-[8.5px] font-semibold text-rose-200 cursor-pointer truncate"
                  >
                    View: {telemetry.titanEncounter.recommendedCinematicShot.replace(/_/g, ' ')}
                  </button>
                ) : null}
              </div>
            )}
            <TacticalMinimap telemetry={telemetry} />
          </div>
        )}

        {/* Role Mission Banner */}
        {telemetry.roleMissionText && (
          <div className="max-w-2xl px-5 py-2.5 bg-black/75 border border-white/15 rounded text-center text-sm sm:text-base font-medium text-white">
            {telemetry.roleMissionText}
          </div>
        )}

        {/* Interactive Prompt */}
        {telemetry.interactPrompt && (
          <button
            onClick={onInteract}
            className="pointer-events-auto px-4 py-2 rounded bg-zinc-950/90 hover:bg-zinc-900 border border-amber-400 text-xs sm:text-sm font-semibold text-amber-300 cursor-pointer"
          >
            [E] {telemetry.interactPrompt.actionText}
          </button>
        )}

        {/* Desktop Pointer Lock Hint */}
        {!showTouch && !telemetry.isPointerLocked && (
          <button
            onClick={onRequestPointerLock}
            className="pointer-events-auto text-[11px] text-zinc-300 bg-black/65 hover:bg-black/85 border border-white/15 px-3 py-1 rounded cursor-pointer"
          >
            Click Viewport to Lock Aim · WASD Move · LMB Use/Fire · E Interact · V Camera
          </button>
        )}

        {/* Hotbar + Ammo Counter */}
        <div className="w-full flex items-end justify-center relative px-1">
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
            {telemetry.inventory.map((tool, index) => {
              const active = telemetry.equippedTool === tool;
              return (
                <button
                  key={tool}
                  onClick={() => {
                    onEquipTool(tool);
                    if (tool === 'tablet') onOpenTablet();
                  }}
                  className={`relative w-11 h-12 sm:w-16 sm:h-16 flex flex-col items-center justify-center rounded-sm border transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-950/95 border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                      : 'bg-slate-950/85 border-cyan-500/25 hover:bg-slate-900/95'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[9px] sm:text-[10px] font-mono-num text-zinc-400">
                    {index + 1}
                  </span>
                  {tool === 'tablet' && unreadTabletCriticalCount > 0 && (
                    <span
                      aria-label={`${unreadTabletCriticalCount} critical tablet alerts`}
                      className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono-num font-bold flex items-center justify-center border border-black"
                    >
                      {unreadTabletCriticalCount > 9 ? '9+' : unreadTabletCriticalCount}
                    </span>
                  )}
                  <ToolIcon tool={tool} />
                  <span className="text-[8px] sm:text-[10px] font-medium text-zinc-200 mt-0.5 truncate max-w-[40px] sm:max-w-[54px]">
                    {TOOL_LABELS[tool]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-1 hidden sm:block">
            <GameFooterAndModals
              variant="hud"
              onBeforeOpenModal={() => document.exitPointerLock?.()}
              onOpenRoleSelect={() => {
                document.exitPointerLock?.();
                onOpenTeam();
              }}
            />
          </div>
          <div className="mt-0.5 sm:hidden text-center text-[9px] font-mono-num font-bold tracking-[0.12em] text-amber-400/90 uppercase bg-zinc-950/60 px-2 py-0.5 rounded">
            OWNER-ADITYA, MADE IN INDIA
          </div>

          {isGun && (
            <div className="hidden sm:flex flex-col gap-1 absolute right-4 bottom-2 bg-slate-950/92 px-3.5 py-2 rounded border border-cyan-400/35 min-w-[200px] shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono tabular-nums tracking-wider text-cyan-300 uppercase">
                  {telemetry.weaponAnim.ammoLabel || telemetry.weaponAnim.caliberLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  {telemetry.equippedTool === 'minigun' && (
                    <span className="text-[9px] font-mono tabular-nums text-amber-300">
                      SPIN {Math.round(telemetry.weaponAnim.spinRatio * 100)}%
                    </span>
                  )}
                  <span className="px-1 py-0.5 rounded bg-slate-800 border border-white/15 text-[9px] font-mono-num text-zinc-300 uppercase">
                    {telemetry.cameraMode === 'first_person' ? 'FPS' : telemetry.cameraMode === 'third_person' ? 'TPS' : 'CAM'}
                  </span>
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span
                  className={`font-display text-[11px] tracking-wider uppercase font-bold ${
                    telemetry.weaponAnim.reloading
                      ? 'text-amber-300'
                      : telemetry.weaponAnim.inspecting
                      ? 'text-cyan-300'
                      : telemetry.weaponAnim.switching
                      ? 'text-sky-300'
                      : telemetry.ammo === 0
                      ? 'text-red-400'
                      : 'text-zinc-300'
                  }`}
                >
                  {telemetry.weaponAnim.reloading
                    ? telemetry.weaponAnim.reloadPhase === 'mag_out'
                      ? 'MAG OUT'
                      : telemetry.weaponAnim.reloadPhase === 'mag_insert'
                      ? 'MAG IN'
                      : telemetry.weaponAnim.reloadPhase === 'bolt_rack'
                      ? 'CHAMBER'
                      : telemetry.weaponAnim.isEmptyReload
                      ? 'EMPTY RLD'
                      : 'RELOADING'
                    : telemetry.weaponAnim.inspecting
                    ? 'INSPECTING'
                    : telemetry.weaponAnim.switching
                    ? 'DRAWING'
                    : telemetry.ammo === 0
                    ? 'EMPTY'
                    : 'AMMO'}
                </span>
                <span className={`font-mono tabular-nums text-xl font-bold ${telemetry.ammo === 0 ? 'text-red-400' : 'text-white'}`}>
                  {telemetry.ammo}
                  <span className="text-zinc-400 text-sm font-normal">|{telemetry.reserveAmmo}</span>
                </span>
              </div>
              {telemetry.weaponAnim.reloading && (
                <div className="w-full h-1.5 bg-zinc-800 rounded overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-75"
                    style={{ width: `${telemetry.weaponAnim.reloadProgressPct}%` }}
                  />
                </div>
              )}
              <div className="flex items-center justify-between text-[9px] font-mono-num text-zinc-400 border-t border-white/10 pt-1">
                <span>R Reload</span>
                <span>Y Inspect</span>
                <span>V View</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LIVE SPEED, STAMINA & TURBO READOUT (Desktop & Mobile) */}
      {!telemetry.downedInWater && telemetry.movement && (
        <div
          className={`pointer-events-none fixed z-20 flex flex-col gap-1.5 rounded-lg border border-slate-700/70 bg-slate-950/88 px-3 py-2 shadow-xl ${
            showTouch ? 'bottom-36 left-4' : 'bottom-6 left-5'
          } min-w-[168px]`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono-num text-xl font-black tracking-tight text-white">
              {telemetry.movement.speedKmh}
              <span className="ml-1 text-[10px] font-bold uppercase text-slate-400">km/h</span>
            </span>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                telemetry.movement.turboActive
                  ? 'text-amber-300'
                  : telemetry.movement.isSprinting || telemetry.movement.isSwimBoosting
                  ? 'text-cyan-300'
                  : telemetry.movement.isCrouching
                  ? 'text-slate-300'
                  : 'text-emerald-300'
              }`}
            >
              {telemetry.movement.mode.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-75 ${
                telemetry.movement.turboActive
                  ? 'bg-amber-400'
                  : telemetry.movement.isSprinting || telemetry.movement.isSwimBoosting
                  ? 'bg-cyan-400'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, Math.round(telemetry.movement.speedRatio * 100))}%` }}
            />
          </div>

          {!telemetry.inVehicle && !telemetry.rov.piloting && (
            <div className="flex items-center gap-2 text-[10px] text-slate-300">
              <span className="w-11 font-bold uppercase tracking-wider text-slate-400">Stamina</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-75 ${
                    telemetry.movement.staminaPct < 20 ? 'bg-rose-400' : 'bg-sky-400'
                  }`}
                  style={{ width: `${telemetry.movement.staminaPct}%` }}
                />
              </div>
              <span className="w-7 text-right font-mono-num text-[10px] text-white">
                {telemetry.movement.staminaPct}%
              </span>
            </div>
          )}

          {(isCobraActive || isSubmarineActive || telemetry.isSwimming) && (
            <div className="flex items-center gap-2 text-[10px] text-slate-300">
              <span className="w-11 font-bold uppercase tracking-wider text-amber-300">
                {isCobraActive || isSubmarineActive ? 'Turbo' : 'Boost'}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-75 ${
                    telemetry.movement.turboActive
                      ? 'bg-amber-400'
                      : telemetry.movement.turboReady
                      ? 'bg-cyan-400'
                      : 'bg-slate-500'
                  }`}
                  style={{ width: `${telemetry.movement.turboEnergyPct}%` }}
                />
              </div>
              <span className="w-10 text-right font-mono-num text-[10px] text-white">
                {telemetry.movement.turboActive
                  ? `${telemetry.movement.turboTimeRemainingSec}s`
                  : telemetry.movement.turboReady
                  ? 'RDY'
                  : `${telemetry.movement.turboCooldownRemainingSec}s`}
              </span>
            </div>
          )}
        </div>
      )}

      {/* VEHICLE-SPECIFIC CONTROL CLUSTER (Desktop Helicopter/Submarine quick controls when touch layout inactive) */}
      {!showTouch && (isCobraActive || isSubmarineActive) && !telemetry.downedInWater && (
        <div
          className={`pointer-events-auto fixed z-20 flex flex-col gap-2 rounded-xl border border-slate-700/80 bg-slate-950/90 p-2.5 shadow-2xl ${
            showTouch ? 'bottom-6 right-4' : 'bottom-6 right-5'
          }`}
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-1 text-[10px] font-bold uppercase tracking-wider">
            <span className={isCobraActive ? 'text-amber-300' : 'text-cyan-300'}>
              {isCobraActive ? 'Helicopter Flight Controls' : 'Submarine Helm Controls'}
            </span>
            <span className="font-mono-num text-slate-400">{telemetry.movement?.turboKeyLabel ?? 'SHIFT / X'} Turbo</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); onVehicleControl('left', true); }}
              onPointerUp={() => onVehicleControl('left', false)}
              onPointerLeave={() => onVehicleControl('left', false)}
              onPointerCancel={() => onVehicleControl('left', false)}
              className="min-h-[44px] min-w-[52px] rounded-lg border border-slate-600 bg-slate-900 px-2 text-xs font-bold text-slate-100 active:bg-cyan-700 select-none cursor-pointer"
            >
              ◄ L
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); onVehicleControl('accelerate', true); }}
              onPointerUp={() => onVehicleControl('accelerate', false)}
              onPointerLeave={() => onVehicleControl('accelerate', false)}
              onPointerCancel={() => onVehicleControl('accelerate', false)}
              className="min-h-[44px] min-w-[60px] rounded-lg border border-emerald-500/70 bg-emerald-950/90 px-2 text-[11px] font-bold text-emerald-100 active:bg-emerald-600 select-none cursor-pointer"
            >
              {isCobraActive ? 'ACCEL' : 'THRUST'}
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); onVehicleControl('reverse', true); }}
              onPointerUp={() => onVehicleControl('reverse', false)}
              onPointerLeave={() => onVehicleControl('reverse', false)}
              onPointerCancel={() => onVehicleControl('reverse', false)}
              className="min-h-[44px] min-w-[60px] rounded-lg border border-slate-600 bg-slate-900 px-2 text-[11px] font-bold text-slate-100 active:bg-slate-600 select-none cursor-pointer"
            >
              {isCobraActive ? 'DECEL' : 'REV'}
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); onVehicleControl('right', true); }}
              onPointerUp={() => onVehicleControl('right', false)}
              onPointerLeave={() => onVehicleControl('right', false)}
              onPointerCancel={() => onVehicleControl('right', false)}
              className="min-h-[44px] min-w-[52px] rounded-lg border border-slate-600 bg-slate-900 px-2 text-xs font-bold text-slate-100 active:bg-cyan-700 select-none cursor-pointer"
            >
              R ►
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); onVehicleControl('ascend', true); }}
              onPointerUp={() => onVehicleControl('ascend', false)}
              onPointerLeave={() => onVehicleControl('ascend', false)}
              onPointerCancel={() => onVehicleControl('ascend', false)}
              className="min-h-[44px] rounded-lg border border-cyan-500/70 bg-cyan-950/90 px-2.5 text-[11px] font-bold text-cyan-100 active:bg-cyan-600 select-none cursor-pointer"
            >
              ▲ ASCEND
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.preventDefault(); onVehicleControl('descend', true); }}
              onPointerUp={() => onVehicleControl('descend', false)}
              onPointerLeave={() => onVehicleControl('descend', false)}
              onPointerCancel={() => onVehicleControl('descend', false)}
              className="min-h-[44px] rounded-lg border border-slate-600 bg-slate-900 px-2.5 text-[11px] font-bold text-slate-100 active:bg-cyan-700 select-none cursor-pointer"
            >
              ▼ DESCEND
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTriggerTurbo();
                onTurboActive(true);
              }}
              onPointerUp={() => onTurboActive(false)}
              onPointerLeave={() => onTurboActive(false)}
              onPointerCancel={() => onTurboActive(false)}
              className={`min-h-[44px] rounded-lg border px-2.5 text-[11px] font-black uppercase tracking-wider select-none cursor-pointer transition-colors ${
                telemetry.movement?.turboActive
                  ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-lg'
                  : telemetry.movement?.turboReady
                  ? isCobraActive
                    ? 'border-amber-400/90 bg-amber-950/90 text-amber-100 hover:bg-amber-800'
                    : 'border-cyan-300/90 bg-cyan-900/90 text-cyan-50 hover:bg-cyan-700'
                  : 'border-slate-700 bg-slate-900/80 text-slate-500'
              }`}
            >
              {telemetry.movement?.turboActive
                ? `ACTIVE ${telemetry.movement.turboTimeRemainingSec}s`
                : telemetry.movement?.turboReady
                ? isCobraActive
                  ? 'TURBO'
                  : 'SUB TURBO'
                : `${telemetry.movement?.turboCooldownRemainingSec ?? 0}s`}
            </button>
          </div>
        </div>
      )}

      {/* DEPTH / ALTITUDE UP & DOWN CONTROLS (On-Foot Swimming/Diving & ROV only — Vehicles have full clusters above) */}
      {showVerticalPad && !isCobraActive && !isSubmarineActive && (
        <div
          className={`pointer-events-auto fixed z-20 flex flex-col gap-1.5 ${
            showTouch ? 'bottom-28 right-5' : 'bottom-6 right-5'
          }`}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onVerticalControl('up', true);
            }}
            onPointerUp={() => onVerticalControl('up', false)}
            onPointerLeave={() => onVerticalControl('up', false)}
            onPointerCancel={() => onVerticalControl('up', false)}
            className="min-h-[44px] px-3.5 py-2 rounded bg-cyan-950/90 hover:bg-cyan-800/95 active:bg-cyan-600 border border-cyan-400/80 text-xs font-display font-bold text-cyan-100 shadow-lg select-none cursor-pointer"
            title="Ascend / Surface (Space)"
          >
            ▲ ASCEND <span className="text-[10px] text-cyan-300 font-mono-num ml-1">SPACE</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onVerticalControl('down', true);
            }}
            onPointerUp={() => onVerticalControl('down', false)}
            onPointerLeave={() => onVerticalControl('down', false)}
            onPointerCancel={() => onVerticalControl('down', false)}
            className="min-h-[44px] px-3.5 py-2 rounded bg-slate-950/90 hover:bg-cyan-900/95 active:bg-cyan-700 border border-cyan-500/70 text-xs font-display font-bold text-cyan-100 shadow-lg select-none cursor-pointer"
            title="Dive Down (C / Ctrl)"
          >
            ▼ DIVE <span className="text-[10px] text-cyan-300 font-mono-num ml-1">C / CTRL</span>
          </button>
          {telemetry.isSwimming && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSwimBoostActive(true);
              }}
              onPointerUp={() => onSwimBoostActive(false)}
              onPointerLeave={() => onSwimBoostActive(false)}
              onPointerCancel={() => onSwimBoostActive(false)}
              className={`min-h-[44px] px-3.5 py-2 rounded border text-xs font-display font-bold shadow-lg select-none cursor-pointer ${
                telemetry.movement?.isSwimBoosting
                  ? 'bg-amber-500 border-amber-200 text-slate-950'
                  : 'bg-sky-950/90 border-sky-400/80 text-sky-100 hover:bg-sky-800'
              }`}
              title="Swim / Underwater Boost (Shift or X)"
            >
              {telemetry.movement?.isDiving ? 'UW BOOST' : 'SWIM BOOST'}{' '}
              <span className="text-[10px] font-mono-num ml-1">SHIFT</span>
            </button>
          )}
        </div>
      )}

      {/* MOBILE TOUCH CONTROLS (Virtual Stick + Sprint/Crouch/Swim Boost/Shoot/Reload/Jump/Use) */}
      {showTouch && (
        <>
          {/* Left Virtual Thumbstick */}
          <div
            className="pointer-events-auto fixed bottom-6 left-5 z-20 w-28 h-28 rounded-full bg-black/45 border-2 border-white/25 flex items-center justify-center touch-none"
            onTouchStart={(e) => {
              if (e.touches.length > 0) {
                const r = e.currentTarget.getBoundingClientRect();
                stickOrigin.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
              }
            }}
            onTouchMove={(e) => {
              if (!stickOrigin.current || e.touches.length === 0) return;
              const t = e.touches[0];
              const maxR = 40;
              let dx = t.clientX - stickOrigin.current.x;
              let dy = t.clientY - stickOrigin.current.y;
              const d = Math.hypot(dx, dy);
              if (d > maxR) {
                dx = (dx / d) * maxR;
                dy = (dy / d) * maxR;
              }
              setStickOffset({ x: dx, y: dy });
              onTouchMove(dx / maxR, dy / maxR);
            }}
            onTouchEnd={() => {
              stickOrigin.current = null;
              setStickOffset({ x: 0, y: 0 });
              onTouchMove(0, 0);
            }}
          >
            <div
              className="w-12 h-12 rounded-full bg-white/75 border border-black/30"
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            />
          </div>

          {/* Right Action Buttons (On-Foot & Swimming; Vehicles use their dedicated cluster above) */}
          {!isCobraActive && !isSubmarineActive && (
            <div className="pointer-events-auto fixed bottom-6 right-5 z-20 flex flex-wrap items-end justify-end gap-2.5 max-w-[320px]">
              {!telemetry.inVehicle && !telemetry.isSwimming && !telemetry.rov.piloting && (
                <>
                  <button
                    type="button"
                    onClick={onToggleCrouch}
                    className={`w-14 h-14 rounded-full border-2 text-[10px] font-bold shadow-lg flex items-center justify-center select-none ${
                      telemetry.movement?.isCrouching
                        ? 'bg-amber-600/90 border-amber-200 text-white'
                        : 'bg-slate-950/75 border-white/35 text-slate-100'
                    }`}
                  >
                    {telemetry.movement?.isCrouching ? 'STAND' : 'CROUCH'}
                  </button>
                  <button
                    type="button"
                    disabled={telemetry.movement ? !telemetry.movement.canMove : false}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onSprintActive(true);
                    }}
                    onPointerUp={() => onSprintActive(false)}
                    onPointerLeave={() => onSprintActive(false)}
                    onPointerCancel={() => onSprintActive(false)}
                    className={`w-16 h-16 rounded-full border-2 text-[11px] font-black shadow-lg flex flex-col items-center justify-center select-none ${
                      telemetry.movement?.isSprinting
                        ? 'bg-cyan-500 border-white text-slate-950'
                        : 'bg-slate-950/80 border-cyan-400/80 text-cyan-100'
                    } disabled:opacity-40`}
                  >
                    <span>SPRINT</span>
                    <span className="text-[9px] font-mono-num opacity-80">
                      {telemetry.movement?.staminaPct ?? 100}%
                    </span>
                  </button>
                </>
              )}
              {telemetry.isSwimming && !telemetry.downedInWater && (
                <>
                  <button
                    type="button"
                    onTouchStart={(e) => { e.preventDefault(); onToggleDive(); }}
                    onClick={onToggleDive}
                    className="w-16 h-16 rounded-full bg-cyan-900/90 border-2 border-cyan-200 text-[10px] font-black text-white shadow-lg flex items-center justify-center text-center leading-tight"
                  >
                    DIVE / SURF
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onSwimBoostActive(true);
                    }}
                    onPointerUp={() => onSwimBoostActive(false)}
                    onPointerLeave={() => onSwimBoostActive(false)}
                    onPointerCancel={() => onSwimBoostActive(false)}
                    className={`w-16 h-16 rounded-full border-2 text-[10px] font-black shadow-lg flex items-center justify-center text-center leading-tight select-none ${
                      telemetry.movement?.isSwimBoosting
                        ? 'bg-amber-400 border-white text-slate-950'
                        : 'bg-sky-900/90 border-sky-300 text-sky-50'
                    }`}
                  >
                    {telemetry.movement?.isDiving ? 'UW BOOST' : 'SWIM BOOST'}
                  </button>
                </>
              )}
              {isGun && (
                <button
                  onTouchStart={(e) => {
                    e.preventDefault();
                    onReload();
                  }}
                  onClick={onReload}
                  className="w-14 h-14 rounded-full bg-black/55 border-2 border-white/35 text-xs font-bold text-white flex items-center justify-center"
                >
                  Reload
                </button>
              )}

              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  onPrimaryStart();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  onPrimaryEnd();
                }}
                onMouseDown={onPrimaryStart}
                onMouseUp={onPrimaryEnd}
                className="w-16 h-16 rounded-full bg-black/60 border-2 border-white/45 text-xs font-bold text-white flex items-center justify-center"
              >
                {isGun ? 'Shoot' : 'Use'}
              </button>

              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  onJump();
                }}
                onClick={onJump}
                className="w-16 h-16 rounded-full bg-black/60 border-2 border-white/45 text-sm font-bold text-white flex items-center justify-center"
              >
                ▲
              </button>
            </div>
          )}

          {/* Cobra Helicopter Weapon Buttons on Touch (only inside a helicopter) */}
          {isCobraActive && (
            <div className="pointer-events-auto fixed bottom-44 right-4 z-20 flex items-center gap-2">
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  onHeliAction('rpg');
                }}
                onClick={() => onHeliAction('rpg')}
                className="min-h-[44px] rounded-lg bg-orange-700/90 border border-orange-300 px-3 text-[11px] font-black text-white shadow-lg"
              >
                RPG
              </button>
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  onReload();
                }}
                onClick={onReload}
                className="min-h-[44px] rounded-lg bg-slate-900/90 border border-white/35 px-3 text-[11px] font-bold text-white shadow-lg"
              >
                REARM
              </button>
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  onPrimaryStart();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  onPrimaryEnd();
                }}
                onMouseDown={onPrimaryStart}
                onMouseUp={onPrimaryEnd}
                className="min-h-[44px] rounded-lg bg-amber-700/90 border border-amber-300 px-3 text-[11px] font-black text-white shadow-lg"
              >
                20MM
              </button>
            </div>
          )}
        </>
      )}

      {/* INDIVIDUAL INTERACTIVE VEHICLE COCKPIT (ALL 13 VEHICLES + COBRA 7-PANEL DASHBOARD) */}
      {telemetry.inVehicle && telemetry.vehicleSim && !telemetry.downedInWater && (
        <VehicleCockpitHUD
          sim={telemetry.vehicleSim}
          onAction={(action, payload) => onVehicleSimAction?.(action, payload)}
          onSetOperatingLevel={(lvl) => onSetVehicleOperatingLevel?.(lvl)}
          onUpdateInputSettings={(next) => onUpdateVehicleInputSettings?.(next)}
          onResetControls={() => onResetVehicleControls?.()}
          onUpdateMobileLayout={(next) => onUpdateMobileVehicleLayout?.(next)}
          onExitVehicle={onExitVehicle}
        />
      )}

      {/* CATEGORY-SPECIFIC NON-OVERLAPPING MOBILE VEHICLE CONTROLS */}
      {showTouch && telemetry.inVehicle && telemetry.vehicleSim && !telemetry.downedInWater && (
        <MobileVehicleControls
          sim={telemetry.vehicleSim}
          onControl={onVehicleControl}
          onAction={(action, payload) => onVehicleSimAction?.(action, payload)}
          onTurbo={(active) => {
            if (active) onTriggerTurbo();
            onTurboActive(active);
          }}
        />
      )}
    </div>
  );
};
