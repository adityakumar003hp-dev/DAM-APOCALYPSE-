import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Cpu,
  Globe,
  Monitor,
  Play,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  UserCheck,
  Users,
  Waves,
  X,
} from 'lucide-react';
import {
  DamSpawnTarget,
  DamTelemetry,
  GameModeId,
  GraphicsSettings,
  MOD_FRACTION_CATEGORIES,
  ROLE_CONFIG,
  TeamRole,
} from '../game/types';
import type { MultiplayerClient } from '../game/multiplayerClient';
import type { PublicServerInfo } from '../game/multiplayerTypes';
import { MultiplayerHub, type MultiplayerViewMode } from './MultiplayerHub';
import { MoreLikeThisSection } from './MoreLikeThisSection';
import { GameFooterAndModals } from './GameFooterAndModals';

export type AppStage =
  | 'intro'
  | 'role_select'
  | 'menu'
  | 'mode_select'
  | 'multiplayer_menu'
  | 'server_browser'
  | 'waiting_room'
  | 'playing';

const GAME_MODES: Array<{ id: GameModeId; label: string; desc: string }> = [
  { id: 'free_operation', label: 'Free Operation', desc: 'Open twin-dam control & exploration' },
  { id: 'disaster_survival', label: 'Disaster Survival', desc: 'Escalating multi-hazard events' },
  { id: 'underwater_exploration', label: 'Underwater Dive', desc: 'Submarine, Scuba & ROV reservoir dive' },
  { id: 'realistic_engineer', label: 'Realistic Engineer', desc: 'X-Ray inspection & manual maintenance' },
  { id: 'construction_mode', label: 'Construction', desc: 'Build cofferdams & flood fortifications' },
  { id: 'emergency_response', label: 'Emergency Ops', desc: 'Sirens, Medical Bay & firefighting' },
  { id: 'dam_failure_survival', label: 'Breach Survival', desc: 'Critical water level breach defense' },
  { id: 'extreme_weather', label: 'Extreme Weather', desc: 'Cyclone storm surge & lightning' },
];

interface MainMenuOverlayProps {
  stage: AppStage;
  graphics: GraphicsSettings;
  telemetry: DamTelemetry;
  mpClient: MultiplayerClient | null;
  callsign: string;
  selectedRole: TeamRole;
  selectedSpawnDam: DamSpawnTarget;
  selectedGameMode: GameModeId;
  unlockedRoles: TeamRole[];
  points: number;
  joinErrorBanner: string | null;
  onClearJoinError: () => void;
  onChangeCallsign: (name: string) => void;
  onSkipIntro: () => void;
  onProceedToServerSelect: () => void;
  onPlaySoloFromMenu: () => void;
  onOpenMultiplayerMenu: () => void;
  onOpenRoleSelect: () => void;
  onSetStage: (stage: AppStage) => void;
  onGraphicsChange: (next: GraphicsSettings) => void;
  onSelectRole: (role: TeamRole, spawnDam: DamSpawnTarget) => void;
  onSelectGameMode: (mode: GameModeId) => void;
  onStartSoloGame: () => void;
  onServerJoined: (server: PublicServerInfo, accessTicket?: string) => void;
  onLeaveServer: () => void;
  onEnterMultiplayerMatch: () => void;
  onBackToMenu: () => void;
}

export const MainMenuOverlay: React.FC<MainMenuOverlayProps> = ({
  stage,
  graphics,
  telemetry,
  mpClient,
  callsign,
  selectedRole,
  selectedSpawnDam,
  selectedGameMode,
  unlockedRoles,
  points,
  joinErrorBanner,
  onClearJoinError,
  onChangeCallsign,
  onSkipIntro,
  onProceedToServerSelect,
  onPlaySoloFromMenu,
  onOpenMultiplayerMenu,
  onOpenRoleSelect,
  onSetStage,
  onGraphicsChange,
  onSelectRole,
  onSelectGameMode,
  onStartSoloGame,
  onServerJoined,
  onLeaveServer,
  onEnterMultiplayerMatch,
  onBackToMenu,
}) => {
  const [subModal, setSubModal] = useState<'credits' | 'licenses' | 'vip' | null>(null);
  const [vipClaimed, setVipClaimed] = useState(false);

  if (stage === 'playing') return null;

  const chooseVisualMode = (mode: 'default_pc' | 'realistic_ultra' | 'mobile_60') => {
    if (mode === 'default_pc') {
      onGraphicsChange({
        ...graphics,
        preset: 'high_performance',
        realisticMode: false,
        rayTracedReflections: false,
        bloomEnabled: false,
        shadowsEnabled: true,
        adaptiveResolution: true,
      });
    } else if (mode === 'realistic_ultra') {
      onGraphicsChange({
        ...graphics,
        preset: 'pc_ultra_rt',
        realisticMode: true,
        rayTracedReflections: true,
        bloomEnabled: true,
        shadowsEnabled: true,
        adaptiveResolution: true,
      });
    } else {
      onGraphicsChange({
        ...graphics,
        preset: 'mobile_60fps',
        realisticMode: false,
        rayTracedReflections: false,
        bloomEnabled: false,
        shadowsEnabled: true,
        adaptiveResolution: true,
      });
    }
  };

  // =========================================================
  // STAGE 1: INITIAL STARTUP ANIMATION (3D Flyover)
  // =========================================================
  if (stage === 'intro') {
    return (
      <div className="fixed inset-0 z-40 flex flex-col items-center justify-between p-8 pointer-events-auto bg-gradient-to-b from-black/55 via-transparent to-black/75">
        <div className="w-full flex justify-between items-center">
          <div className="px-3 py-1 rounded bg-slate-950/85 border border-sky-400/35 text-xs font-mono-num text-sky-300 tracking-widest uppercase">
            Twin-Dam Hydro Complex · Startup Sequence
          </div>
          <button
            type="button"
            onClick={onSkipIntro}
            className="px-4 py-1.5 rounded bg-slate-950/90 hover:bg-slate-800 border border-white/25 text-xs font-semibold text-white cursor-pointer"
          >
            Skip Intro →
          </button>
        </div>

        <div className="text-center select-none animate-pulse">
          <h1
            className="font-display font-black text-5xl sm:text-7xl tracking-tight text-white uppercase"
            style={{
              transform: 'perspective(500px) rotateX(8deg) rotateZ(-2deg)',
              textShadow:
                '0 3px 0 #94a3b8, 0 6px 0 #475569, 0 10px 24px rgba(0,0,0,0.95)',
            }}
          >
            Dam
            <br />
            Disaster 2
          </h1>
          <p className="mt-3 text-sm sm:text-base italic font-semibold text-cyan-300 tracking-wide drop-shadow">
            AEGIS Hydro-Core MK.IX · Initializing Twin Reservoirs, 14-Player Network &amp; Crisis Response...
          </p>
        </div>

        <div className="w-full max-w-md flex flex-col items-center gap-2">
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/15">
            <div className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-white w-full animate-[pulse_1.4s_ease-in-out_infinite]" />
          </div>
          <span className="text-[11px] font-mono-num text-zinc-300 tracking-wider uppercase">
            Proceeding to Operative Role Selection
          </span>
        </div>
      </div>
    );
  }

  // =========================================================
  // STAGE 2: ROLE SELECTION (Startup -> Role -> Server Selection)
  // =========================================================
  if (stage === 'role_select') {
    const returnToWaiting = telemetry.multiplayer.connected;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
        <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-zinc-950/95 border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5 mb-4">
            <div>
              <div className="text-xs font-mono-num text-sky-300 uppercase">
                Step 1 of 2 · Operative Identity &amp; Division
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-wide mt-0.5">
                ROLE SELECTION
              </h2>
              <p className="text-xs text-zinc-400">
                Choose your operative callsign, MOD FRACTION role, and Dam 1 / Dam 2 deployment before entering server selection.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {returnToWaiting ? (
                <button
                  type="button"
                  onClick={() => onSetStage('waiting_room')}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                >
                  Return to Waiting Room →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
                >
                  Main Menu
                </button>
              )}
            </div>
          </div>

          {/* Callsign & Active Points */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 mb-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Operative Callsign (Shown to Players in 14-Player Servers)
              </label>
              <input
                type="text"
                maxLength={24}
                value={callsign}
                onChange={(e) => onChangeCallsign(e.target.value)}
                placeholder="Enter callsign..."
                className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="px-4 py-2 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] text-zinc-400 uppercase">Selected Role</div>
                <div className="font-display text-sm font-bold text-white">
                  {ROLE_CONFIG[selectedRole].name} ({selectedSpawnDam === 'dam1' ? 'Dam 1' : 'Dam 2'})
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-zinc-400 uppercase">Career Points</div>
                <div className="font-mono-num text-sm font-bold text-emerald-400">{points}</div>
              </div>
            </div>
          </div>

          {/* Role & Dam 1 / Dam 2 Selection */}
          <div className="mb-4">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-emerald-300 mb-2">
              <Users className="w-4 h-4" />
              MOD FRACTION Divisions (Dam 1 Primary · Dam 2 Secondary)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {MOD_FRACTION_CATEGORIES.map((group) => (
                <div
                  key={group.category}
                  className="p-2.5 rounded-lg bg-zinc-900/90 border border-white/10 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="font-display font-extrabold text-[11px] tracking-wider"
                      style={{ color: group.accentColor }}
                    >
                      {group.category}
                    </span>
                    {(group.category === 'ADMIN GOD MODE' || group.category === 'ADMIN SECURITY') && (
                      <Shield className="w-3.5 h-3.5 text-sky-300" />
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {group.entries.map((entry) => {
                      const cfg = ROLE_CONFIG[entry.role];
                      const unlocked = unlockedRoles.includes(entry.role);
                      const active =
                        selectedRole === entry.role && selectedSpawnDam === entry.spawnDam;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          disabled={!unlocked && points < cfg.unlockCost}
                          onClick={() => onSelectRole(entry.role, entry.spawnDam)}
                          className={`px-2.5 py-1.5 rounded border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            active
                              ? 'bg-zinc-800 border-sky-400 ring-1 ring-sky-400'
                              : 'bg-zinc-950/90 border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display font-bold text-xs text-white">
                              {entry.label}
                            </span>
                            <span className="text-[10px] font-mono-num text-zinc-400">
                              {!unlocked ? `${cfg.unlockCost} pts` : entry.spawnDam === 'dam1' ? 'D1' : 'D2'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Graphics Quick Preset */}
          <div className="mb-5">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-sky-300 mb-2">
              <Waves className="w-4 h-4" />
              Rendering Quality Preset
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => chooseVisualMode('default_pc')}
                className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                  !graphics.realisticMode && graphics.preset === 'high_performance'
                    ? 'bg-sky-950/70 border-sky-400'
                    : 'bg-zinc-900 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="font-display font-bold text-xs text-white">Default Realism (High FPS)</div>
              </button>
              <button
                type="button"
                onClick={() => chooseVisualMode('realistic_ultra')}
                className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                  graphics.realisticMode
                    ? 'bg-amber-950/60 border-amber-400'
                    : 'bg-zinc-900 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="font-display font-bold text-xs text-white">Realistic 5× Ultra RT</div>
              </button>
              <button
                type="button"
                onClick={() => chooseVisualMode('mobile_60')}
                className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                  !graphics.realisticMode && graphics.preset === 'mobile_60fps'
                    ? 'bg-emerald-950/60 border-emerald-400'
                    : 'bg-zinc-900 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="font-display font-bold text-xs text-white">Android / Mobile 60–120 FPS</div>
              </button>
            </div>
          </div>

          {/* Actions: Proceed to Server Selection or Solo */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onPlaySoloFromMenu}
              className="px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              Solo Offline Ops (With AI Squads)
            </button>

            <button
              type="button"
              onClick={returnToWaiting ? () => onSetStage('waiting_room') : onProceedToServerSelect}
              className="px-7 py-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-display font-extrabold text-base tracking-wide flex items-center justify-center gap-2 shadow-xl cursor-pointer transition-colors"
            >
              <Server className="w-4 h-4" />
              <span>{returnToWaiting ? 'Confirm Role & Return to Lobby' : 'Continue to Server Selection'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // STAGE 3: MULTIPLAYER MENU / SERVER BROWSER / WAITING ROOM
  // =========================================================
  if (
    stage === 'multiplayer_menu' ||
    stage === 'server_browser' ||
    stage === 'waiting_room'
  ) {
    const viewMode: MultiplayerViewMode =
      stage === 'waiting_room'
        ? 'waiting_room'
        : stage === 'server_browser'
        ? 'browser'
        : 'menu';

    return (
      <MultiplayerHub
        viewMode={viewMode}
        client={mpClient}
        telemetry={telemetry}
        callsign={callsign}
        selectedRole={selectedRole}
        selectedSpawnDam={selectedSpawnDam}
        onChangeViewMode={(nextView) => {
          if (nextView === 'waiting_room') onSetStage('waiting_room');
          else if (nextView === 'browser') onSetStage('server_browser');
          else onSetStage('multiplayer_menu');
        }}
        onChangeRoleRequest={onOpenRoleSelect}
        onBackToMainMenu={onBackToMenu}
        onEnterGameMatch={onEnterMultiplayerMatch}
        onServerJoined={onServerJoined}
        onLeaveServer={onLeaveServer}
        joinErrorBanner={joinErrorBanner}
        onClearJoinError={onClearJoinError}
      />
    );
  }

  // =========================================================
  // STAGE 4: MAIN PAGE
  // =========================================================
  if (stage === 'menu') {
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto bg-gradient-to-b from-black/55 via-black/45 to-black/80">
        <div className="min-h-full flex flex-col items-center justify-start sm:justify-center px-4 sm:px-8 pt-14 pb-12">
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded bg-black/75 border border-white/15 text-sm font-bold flex items-center gap-3">
            <span className="text-zinc-300 text-xs">{callsign} · {ROLE_CONFIG[selectedRole].name}</span>
            <span className="text-white">Points: <span className="font-mono-num text-[#22ff22]">{points}</span></span>
          </div>

        <div className="text-center select-none mb-6 sm:mb-8">
          <h1
            className="font-display font-black text-5xl sm:text-7xl leading-[0.95] text-white tracking-tight"
            style={{
              transform: 'perspective(600px) rotateX(10deg) rotateZ(-1.5deg)',
              textShadow:
                '0 2px 0 #cbd5e1, 0 4px 0 #64748b, 0 7px 0 #1e293b, 0 12px 26px rgba(0,0,0,0.9)',
            }}
          >
            Dam
            <br />
            Disaster 2
          </h1>
          <p className="mt-3 text-sm sm:text-base italic font-bold text-cyan-200 drop-shadow">
            AEGIS Hydro-Core MK.IX: Indestructible Dam · 14-Player Networked Operations
          </p>
        </div>

        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-[240px_300px_130px] items-center justify-center gap-6 sm:gap-10">
          <div className="bg-[#040a16]/90 border border-cyan-400/35 rounded-sm p-3.5 text-left shadow-xl">
            <h2 className="text-base font-bold text-cyan-300 mb-2">Hyper-Tech Architecture</h2>
            <ul className="space-y-1.5 text-xs text-zinc-200 leading-snug">
              <li className="flex gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span>14-Player Authoritative Multiplayer Servers (Human-Only Matches)</span>
              </li>
              <li className="flex gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span>Graphene-Concrete Twin Dams, EM Stabilizer Fins &amp; Level-330 Galleries</span>
              </li>
              <li className="flex gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span>Stealth VTOL Gunship, Abyss Cyber-Sub, Hover Mag-Hauler &amp; Cyber-ROV</span>
              </li>
              <li className="flex gap-1.5">
                <span className="text-cyan-400 font-bold">•</span>
                <span>Autonomous Facility Telemetry, 19-Screen SCADA &amp; 8 Operational Modes</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2.5 w-full">
            <button
              onClick={onOpenMultiplayerMenu}
              className="w-full py-3 px-4 bg-[#040d4a] hover:bg-[#091878] active:scale-[0.99] border border-sky-400/60 text-white font-display font-extrabold text-2xl tracking-wide shadow-lg cursor-pointer transition-all flex items-center justify-center gap-2.5"
            >
              <Globe className="w-5 h-5 text-sky-300" />
              Multiplayer
            </button>
            <button
              onClick={onPlaySoloFromMenu}
              className="w-full py-2.5 bg-[#040d4a] hover:bg-[#091878] border border-blue-900/70 text-white font-display font-bold text-xl tracking-wide shadow-lg cursor-pointer transition-all"
            >
              Solo Operation
            </button>
            <button
              onClick={onOpenRoleSelect}
              className="w-full py-2 bg-[#040d4a] hover:bg-[#091878] border border-blue-900/70 text-white font-display font-bold text-base tracking-wide shadow-lg cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4 text-emerald-300" />
              Role Selection
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSubModal('credits')}
                className="py-2 bg-[#040d4a] hover:bg-[#091878] border border-blue-900/70 text-white font-display font-bold text-base tracking-wide shadow-lg cursor-pointer transition-all"
              >
                Credits
              </button>
              <button
                onClick={() => setSubModal('licenses')}
                className="py-2 bg-[#040d4a] hover:bg-[#091878] border border-blue-900/70 text-white font-display font-bold text-base tracking-wide shadow-lg cursor-pointer transition-all"
              >
                Licenses
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              onClick={() => setSubModal('vip')}
              className="relative w-28 h-28 rounded-sm border-2 border-white/40 bg-gradient-to-br from-fuchsia-500 via-pink-400 to-sky-400 hover:brightness-110 shadow-2xl flex items-center justify-center cursor-pointer transition-all"
            >
              <Sparkles className="w-6 h-6 text-white absolute top-2 left-2 drop-shadow" />
              <span
                className="font-display font-black text-4xl tracking-tight text-yellow-300"
                style={{
                  textShadow: '0 2px 0 #b45309, 0 4px 10px rgba(0,0,0,0.45)',
                }}
              >
                VIP
              </span>
            </button>
          </div>
        </div>

        <MoreLikeThisSection />

        <GameFooterAndModals
          onOpenMultiplayer={onOpenMultiplayerMenu}
          onPlaySolo={onPlaySoloFromMenu}
          onOpenRoleSelect={onOpenRoleSelect}
          onOpenSubModal={(tab) => setSubModal(tab)}
        />
        </div>

        {subModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSubModal(null);
            }}
          >
            <div className="w-full max-w-md bg-zinc-950 border border-white/20 rounded-xl p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                <h3 className="font-display text-lg font-bold text-white uppercase">
                  {subModal === 'credits'
                    ? 'Game Credits'
                    : subModal === 'licenses'
                    ? 'Engine & Licenses'
                    : 'VIP Dam Clearance'}
                </h3>
                <button
                  type="button"
                  onClick={() => setSubModal(null)}
                  className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-red-700/80 border border-white/15 text-zinc-200 hover:text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>EXIT</span>
                </button>
              </div>

              {subModal === 'credits' && (
                <div className="space-y-2 text-sm text-zinc-300">
                  <p className="font-semibold text-white">Dam Disaster 2: Indestructible Dam Hydro Operations</p>
                  <p>Real-time 3D WebGL twin-dam hydro-simulation, 14-player authoritative server architecture, structural fracture &amp; damage replay engine, and multi-vehicle fleet.</p>
                </div>
              )}

              {subModal === 'licenses' && (
                <div className="space-y-2 text-xs text-zinc-300">
                  <p>• Three.js WebGL2 Rendering Pipeline (MIT License)</p>
                  <p>• Express + WebSocket Authoritative 14-Player Server Engine</p>
                  <p>• Procedural PBR Normal, Roughness &amp; Caustic Water Shaders</p>
                  <p>• Synthesized WebAudio Hydro, Siren &amp; Turbine Sound Engine</p>
                  <p>• Lucide Icons &amp; Tailwind CSS UI System</p>
                </div>
              )}

              {subModal === 'vip' && (
                <div className="space-y-3 text-sm text-zinc-200">
                  <p>
                    Unlock VIP status for instant access to Admin God Mode &amp; Security Command, full fleet access, and Ultra 5× Realism!
                  </p>
                  <button
                    onClick={() => {
                      setVipClaimed(true);
                      onOpenMultiplayerMenu();
                    }}
                    className="w-full py-2.5 rounded bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-display font-bold text-sm cursor-pointer"
                  >
                    {vipClaimed ? 'VIP Active — Proceed to Multiplayer →' : 'Activate VIP Pass & Open Multiplayer →'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================
  // STAGE 5: SOLO OPERATION DEPLOYMENT (Preserved Existing Single-Player)
  // =========================================================
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-zinc-950 border border-white/20 rounded-xl p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white tracking-wide">
              SOLO MISSION &amp; WORLD DEPLOYMENT
            </h2>
            <p className="text-xs text-zinc-400">
              Select rendering realism, operational scenario mode, and starting division (Offline Solo Ops).
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToMenu}
            className="px-3 py-1.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            ← Back to Menu
          </button>
        </div>

        {/* Step 1: Graphics Mode Picker */}
        <div className="mb-4">
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-sky-300 mb-2">
            <Waves className="w-4 h-4" />
            Step 1 · Graphics &amp; Realism Quality
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              onClick={() => chooseVisualMode('default_pc')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                !graphics.realisticMode && graphics.preset === 'high_performance'
                  ? 'bg-sky-950/70 border-sky-400 ring-1 ring-sky-400'
                  : 'bg-zinc-900 border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Cpu className="w-4 h-4 text-sky-400" />
                {!graphics.realisticMode && graphics.preset === 'high_performance' && (
                  <Check className="w-4 h-4 text-sky-300" />
                )}
              </div>
              <div className="font-display font-bold text-xs sm:text-sm text-white">Default Realism (Up to 160 FPS)</div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Physics-based PBR concrete, alpine water shader &amp; high-FPS static draw pipeline.
              </p>
            </button>

            <button
              onClick={() => chooseVisualMode('realistic_ultra')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                graphics.realisticMode
                  ? 'bg-amber-950/60 border-amber-400 ring-1 ring-amber-400'
                  : 'bg-zinc-900 border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Monitor className="w-4 h-4 text-amber-400" />
                {graphics.realisticMode && <Check className="w-4 h-4 text-amber-300" />}
              </div>
              <div className="font-display font-bold text-xs sm:text-sm text-white">Realistic 5× Ultra RT</div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                IBL cube reflections, 2048px soft shadows, water caustics &amp; wet-floor spill.
              </p>
            </button>

            <button
              onClick={() => chooseVisualMode('mobile_60')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                !graphics.realisticMode && graphics.preset === 'mobile_60fps'
                  ? 'bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-400'
                  : 'bg-zinc-900 border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                {!graphics.realisticMode && graphics.preset === 'mobile_60fps' && (
                  <Check className="w-4 h-4 text-emerald-300" />
                )}
              </div>
              <div className="font-display font-bold text-xs sm:text-sm text-white">Android / Mobile 60–120 FPS</div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Adaptive 1080p scaling &amp; touch stick controls locked for smooth Android play.
              </p>
            </button>
          </div>
        </div>

        {/* Step 2: 8 Integrated Game Modes */}
        <div className="mb-4">
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-amber-300 mb-2">
            <Compass className="w-4 h-4" />
            Step 2 · Select Operational Game Mode
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {GAME_MODES.map((gm) => {
              const active = selectedGameMode === gm.id;
              return (
                <button
                  key={gm.id}
                  onClick={() => onSelectGameMode(gm.id)}
                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-950/60 border-amber-400 ring-1 ring-amber-400'
                      : 'bg-zinc-900/90 border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="font-display font-bold text-xs text-white">{gm.label}</div>
                  <p className="text-[10px] text-zinc-400 mt-0.5 line-clamp-2">{gm.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: MOD FRACTION Selection (Dam 1 / Dam 2 Spawn Deployment) */}
        <div className="mb-5">
          <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider text-emerald-300 mb-2">
            <Users className="w-4 h-4" />
            Step 3 · MOD FRACTION (Select Division &amp; Dam 1 / Dam 2 Spawn)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {MOD_FRACTION_CATEGORIES.map((group) => (
              <div
                key={group.category}
                className="p-2 rounded-lg bg-zinc-900/90 border border-white/10 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-display font-extrabold text-[11px] tracking-wider"
                    style={{ color: group.accentColor }}
                  >
                    {group.category}
                  </span>
                  {(group.category === 'ADMIN GOD MODE' || group.category === 'ADMIN SECURITY') && (
                    <Shield className="w-3.5 h-3.5 text-sky-300" />
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  {group.entries.map((entry) => {
                    const cfg = ROLE_CONFIG[entry.role];
                    const unlocked = unlockedRoles.includes(entry.role);
                    const active =
                      selectedRole === entry.role && selectedSpawnDam === entry.spawnDam;
                    return (
                      <button
                        key={entry.id}
                        disabled={!unlocked && points < cfg.unlockCost}
                        onClick={() => onSelectRole(entry.role, entry.spawnDam)}
                        className={`px-2.5 py-1.5 rounded border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-zinc-800 border-sky-400 ring-1 ring-sky-400'
                            : 'bg-zinc-950/90 border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display font-bold text-xs text-white">
                            {entry.label}
                          </span>
                          <span className="text-[10px] font-mono-num text-zinc-400">
                            {!unlocked ? `${cfg.unlockCost} pts` : entry.spawnDam === 'dam1' ? 'D1' : 'D2'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Launch Game CTA */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <button
            onClick={onStartSoloGame}
            className="w-full sm:w-auto px-8 py-3 rounded-lg bg-[#040d4a] hover:bg-[#091878] border border-sky-400/50 text-white font-display font-extrabold text-lg tracking-wider flex items-center justify-center gap-2 shadow-xl cursor-pointer transition-all"
          >
            <Play className="w-5 h-5 fill-current" />
            DEPLOY TO FACILITY (SOLO)
          </button>
        </div>
      </div>
    </div>
  );
};
