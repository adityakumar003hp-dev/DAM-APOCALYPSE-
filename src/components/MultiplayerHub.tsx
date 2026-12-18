import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Shield,
  Signal,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  MAX_SERVER_PLAYERS,
  SERVER_MAPS,
  SERVER_REGIONS,
  type PublicServerInfo,
  type ServerInfrastructureInfo,
  type ServerMapId,
  type ServerRegion,
  type ServerStatus,
} from '../game/multiplayerTypes';
import type { MultiplayerClient } from '../game/multiplayerClient';
import {
  DamSpawnTarget,
  DamTelemetry,
  GameModeId,
  ROLE_CONFIG,
  TeamRole,
} from '../game/types';

export type MultiplayerViewMode = 'menu' | 'browser' | 'waiting_room';

type SortOption = 'availability' | 'ping' | 'players_desc' | 'players_asc';

const GAME_MODE_LABELS: Record<GameModeId, string> = {
  free_operation: 'Free Operation',
  disaster_survival: 'Disaster Survival',
  underwater_exploration: 'Underwater Dive',
  realistic_engineer: 'Realistic Engineer',
  construction_mode: 'Construction',
  emergency_response: 'Emergency Ops',
  dam_failure_survival: 'Breach Survival',
  extreme_weather: 'Extreme Weather',
};

const STATUS_META: Record<
  ServerStatus,
  { label: string; textClass: string; icon: 'waiting' | 'starting' | 'active' | 'full' }
> = {
  waiting: { label: 'Waiting', textClass: 'text-sky-300', icon: 'waiting' },
  starting: { label: 'Starting', textClass: 'text-amber-300', icon: 'starting' },
  in_progress: { label: 'In Progress', textClass: 'text-emerald-300', icon: 'active' },
  full: { label: 'Full', textClass: 'text-red-400', icon: 'full' },
};

interface MultiplayerHubProps {
  viewMode: MultiplayerViewMode;
  client: MultiplayerClient | null;
  telemetry: DamTelemetry;
  callsign: string;
  selectedRole: TeamRole;
  selectedSpawnDam: DamSpawnTarget;
  onChangeViewMode: (mode: MultiplayerViewMode) => void;
  onChangeRoleRequest: () => void;
  onBackToMainMenu: () => void;
  onEnterGameMatch: () => void;
  onServerJoined: (server: PublicServerInfo, accessTicket?: string) => void;
  onLeaveServer: () => void;
  joinErrorBanner: string | null;
  onClearJoinError: () => void;
}

export const MultiplayerHub: React.FC<MultiplayerHubProps> = ({
  viewMode,
  client,
  telemetry,
  callsign,
  selectedRole,
  selectedSpawnDam,
  onChangeViewMode,
  onChangeRoleRequest,
  onBackToMainMenu,
  onEnterGameMatch,
  onServerJoined,
  onLeaveServer,
  joinErrorBanner,
  onClearJoinError,
}) => {
  const [servers, setServers] = useState<PublicServerInfo[]>([]);
  const [totalOnline, setTotalOnline] = useState(0);
  const [infra, setInfra] = useState<ServerInfrastructureInfo | null>(null);
  const [measuredPing, setMeasuredPing] = useState<number>(telemetry.multiplayer.pingMs || 18);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lobbyConnState, setLobbyConnState] = useState<'connected' | 'reconnecting' | 'error'>(
    'connected'
  );

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'ALL' | ServerRegion>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ServerStatus>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('availability');

  // Modals & connection states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [passwordModalServer, setPasswordModalServer] = useState<PublicServerInfo | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [connectingState, setConnectingState] = useState<{
    active: boolean;
    serverId: string;
    serverName: string;
    stepText: string;
    playerCount: number;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Create server form state
  const [newName, setNewName] = useState(`${callsign || 'HydroOps'} · Sector Lobby`);
  const [newRegion, setNewRegion] = useState<ServerRegion>('NA-East');
  const [newMapId, setNewMapId] = useState<ServerMapId>('twin_dam_valley');
  const [newMode, setNewMode] = useState<GameModeId>('free_operation');
  const [newIsPrivate, setNewIsPrivate] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newMinPlayers, setNewMinPlayers] = useState(1);
  const [newCountdownSec, setNewCountdownSec] = useState(5);
  const [newIntensity, setNewIntensity] = useState<'normal' | 'high' | 'extreme'>('normal');
  const [newFriendlyFire, setNewFriendlyFire] = useState(false);
  const [creatingServer, setCreatingServer] = useState(false);

  const loadServers = useCallback(
    async (isManual = false) => {
      if (!client) return;
      if (isManual) setRefreshing(true);
      setFetchError(null);
      try {
        const res = await client.fetchServers();
        setServers(res.servers);
        setTotalOnline(res.totalOnlinePlayers);
        setInfra(res.infrastructure);
        setMeasuredPing(res.pingMs);
      } catch (err) {
        setFetchError(err instanceof Error ? err.message : 'Unable to reach server directory.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [client]
  );

  // Live lobby WebSocket + periodic fallback refresh while in menu/browser
  useEffect(() => {
    if (!client || viewMode === 'waiting_room') return;
    void loadServers(false);

    const unsubscribe = client.subscribeLobby(
      (liveServers, onlinePlayers) => {
        setServers(liveServers);
        setTotalOnline(onlinePlayers);
        setLoading(false);
        setFetchError(null);
      },
      (connState) => {
        setLobbyConnState(connState);
      }
    );

    const pollTimer = window.setInterval(() => {
      void client.measureLatency().then((ms) => setMeasuredPing(ms));
    }, 6000);

    return () => {
      unsubscribe();
      window.clearInterval(pollTimer);
    };
  }, [client, viewMode, loadServers]);

  const filteredServers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = servers.filter((srv) => {
      if (q && !srv.name.toLowerCase().includes(q) && !srv.id.toLowerCase().includes(q)) {
        return false;
      }
      if (regionFilter !== 'ALL' && srv.region !== regionFilter) return false;
      if (statusFilter !== 'ALL' && srv.status !== statusFilter) return false;
      if (onlyAvailable && (srv.status === 'full' || srv.playerCount >= MAX_SERVER_PLAYERS)) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'players_desc') {
        if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
        return a.id.localeCompare(b.id);
      }
      if (sortBy === 'players_asc') {
        if (a.playerCount !== b.playerCount) return a.playerCount - b.playerCount;
        return a.id.localeCompare(b.id);
      }
      if (sortBy === 'ping') {
        const regOrder: Record<ServerRegion, number> = {
          'NA-East': 0,
          'US-West': 1,
          'EU-West': 2,
          'AP-South': 3,
        };
        if (regOrder[a.region] !== regOrder[b.region]) return regOrder[a.region] - regOrder[b.region];
        return b.playerCount - a.playerCount;
      }
      // 'availability': open waiting servers with slots first, full servers at bottom
      const aFull = a.playerCount >= MAX_SERVER_PLAYERS ? 1 : 0;
      const bFull = b.playerCount >= MAX_SERVER_PLAYERS ? 1 : 0;
      if (aFull !== bFull) return aFull - bFull;
      if (a.status !== b.status) {
        const rank: Record<ServerStatus, number> = {
          waiting: 0,
          starting: 1,
          in_progress: 2,
          full: 3,
        };
        return rank[a.status] - rank[b.status];
      }
      return b.playerCount - a.playerCount;
    });

    return list;
  }, [servers, searchQuery, regionFilter, statusFilter, onlyAvailable, sortBy]);

  const executeJoinFlow = async (srv: PublicServerInfo, password?: string) => {
    if (!client) return;
    onClearJoinError();
    setActionError(null);
    setPasswordError(null);

    if (srv.status === 'full' || srv.playerCount >= MAX_SERVER_PLAYERS) {
      setActionError(`Server ${srv.id} is full (${srv.playerCount}/${MAX_SERVER_PLAYERS}).`);
      return;
    }

    setConnectingState({
      active: true,
      serverId: srv.id,
      serverName: srv.name,
      stepText: 'Checking server availability and 14-player slot capacity...',
      playerCount: srv.playerCount,
    });

    try {
      const verify = await client.verifyJoinServer(srv.id, password);
      if (!verify.ok || !verify.server) {
        setConnectingState(null);
        if (verify.errorCode === 'INVALID_PASSWORD') {
          setPasswordError(verify.message || 'Incorrect password.');
        } else {
          setActionError(verify.message || 'Server unavailable or full.');
          setPasswordModalServer(null);
        }
        void loadServers(false);
        return;
      }

      setPasswordModalServer(null);
      setConnectingState({
        active: true,
        serverId: verify.server.id,
        serverName: verify.server.name,
        stepText: `Connecting to ${verify.server.id} (${verify.server.playerCount}/${MAX_SERVER_PLAYERS} active)...`,
        playerCount: verify.server.playerCount,
      });

      onServerJoined(verify.server, verify.accessTicket);
      window.setTimeout(() => {
        setConnectingState(null);
        onChangeViewMode('waiting_room');
      }, 420);
    } catch {
      setConnectingState(null);
      setActionError('Network error while connecting to selected server.');
    }
  };

  const handleJoinClick = (srv: PublicServerInfo) => {
    if (srv.status === 'full' || srv.playerCount >= MAX_SERVER_PLAYERS) return;
    if (srv.isPrivate) {
      setPasswordInput('');
      setPasswordError(null);
      setPasswordModalServer(srv);
      return;
    }
    void executeJoinFlow(srv);
  };

  const handleQuickJoin = async () => {
    if (!client) return;
    onClearJoinError();
    setActionError(null);
    setConnectingState({
      active: true,
      serverId: 'AUTO',
      serverName: 'Quick Join Matchmaking',
      stepText: 'Scanning public 14-player servers for lowest latency & open slots...',
      playerCount: 0,
    });

    try {
      const res = await client.quickJoin(regionFilter);
      if (!res.ok || !res.server) {
        setConnectingState(null);
        setActionError(res.message || 'No available public servers found.');
        return;
      }

      setConnectingState({
        active: true,
        serverId: res.server.id,
        serverName: res.server.name,
        stepText: `Matched ${res.server.id} · ${res.server.region} · ${res.server.playerCount}/${MAX_SERVER_PLAYERS} players`,
        playerCount: res.server.playerCount,
      });

      onServerJoined(res.server, res.accessTicket);
      window.setTimeout(() => {
        setConnectingState(null);
        onChangeViewMode('waiting_room');
      }, 450);
    } catch {
      setConnectingState(null);
      setActionError('Quick Join failed to reach matchmaking backend.');
    }
  };

  const handleCreateServerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setActionError(null);

    if (newName.trim().length < 3) {
      setActionError('Server name must be at least 3 characters.');
      return;
    }
    if (newIsPrivate && newPassword.trim().length < 3) {
      setActionError('Private servers require a password of at least 3 characters.');
      return;
    }

    setCreatingServer(true);
    try {
      const res = await client.createServer({
        name: newName.trim(),
        region: newRegion,
        mapId: newMapId,
        gameMode: newMode,
        isPrivate: newIsPrivate,
        password: newIsPrivate ? newPassword : undefined,
        matchSettings: {
          minPlayersToStart: newMinPlayers,
          countdownSec: newCountdownSec,
          disasterIntensity: newIntensity,
          friendlyFire: newFriendlyFire,
          roleSwapAllowed: true,
        },
      });
      if (!res.ok || !res.server) {
        setActionError(res.error || 'Failed to create server.');
        setCreatingServer(false);
        return;
      }

      setCreatingServer(false);
      setCreateModalOpen(false);
      setConnectingState({
        active: true,
        serverId: res.server.id,
        serverName: res.server.name,
        stepText: `Server ${res.server.id} provisioned (0/${MAX_SERVER_PLAYERS}) · Entering waiting room...`,
        playerCount: 0,
      });
      onServerJoined(res.server, res.accessTicket);
      window.setTimeout(() => {
        setConnectingState(null);
        onChangeViewMode('waiting_room');
      }, 420);
    } catch {
      setCreatingServer(false);
      setActionError('Network error while creating multiplayer server.');
    }
  };

  const activeServer = useMemo(() => {
    const match = servers.find((s) => s.id === telemetry.multiplayer.roomId);
    if (match) return match;
    return client?.getCurrentServerInfo() || null;
  }, [servers, telemetry.multiplayer.roomId, client]);

  const activeRoster = telemetry.multiplayer.roster;
  const localRosterEntry = activeRoster.find((r) => r.id === telemetry.multiplayer.playerId);
  const currentMapName =
    activeServer?.mapName ||
    SERVER_MAPS.find((m) => m.id === (activeServer?.mapId || 'twin_dam_valley'))?.name ||
    'Twin-Dam Valley (Full Complex)';

  // =========================================================
  // WAITING ROOM VIEW (14-HUMAN SLOT LOBBY)
  // =========================================================
  if (viewMode === 'waiting_room') {
    const count = activeRoster.length || telemetry.multiplayer.peerCount + (telemetry.multiplayer.connected ? 1 : 0);
    const status = telemetry.multiplayer.matchStatus === 'offline' ? 'waiting' : telemetry.multiplayer.matchStatus;
    const minNeeded = activeServer?.matchSettings.minPlayersToStart ?? 1;
    const readyCount = activeRoster.filter((r) => r.ready).length;
    const canHostStart =
      telemetry.multiplayer.isHost &&
      status === 'waiting' &&
      count >= minNeeded;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/92">
        <div className="w-full max-w-6xl max-h-[94vh] overflow-y-auto bg-zinc-950/95 border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl space-y-5">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num text-zinc-400">
                <span>{telemetry.multiplayer.roomId || 'SRV-001'}</span>
                <span aria-hidden="true">·</span>
                <span>{activeServer?.region || 'NA-East'}</span>
                <span aria-hidden="true">·</span>
                <span className={STATUS_META[status as ServerStatus]?.textClass || 'text-sky-300'}>
                  {status === 'starting' && telemetry.multiplayer.countdownRemainingSec !== null
                    ? `Starting in ${telemetry.multiplayer.countdownRemainingSec}s`
                    : STATUS_META[status as ServerStatus]?.label || 'Waiting'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{telemetry.multiplayer.pingMs} ms</span>
                {activeServer?.isPrivate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Lock className="w-3 h-3" /> Private
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                {telemetry.multiplayer.serverName || 'Multiplayer Operation Room'}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {currentMapName} · {GAME_MODE_LABELS[activeServer?.gameMode || telemetry.gameMode]} · Human Players Only (Zero AI Bots)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-lg bg-zinc-900 border border-white/10 text-right">
                <div className="text-[11px] text-zinc-400">Connected Players</div>
                <div className="font-mono-num text-lg font-bold text-white">
                  {count} / {MAX_SERVER_PLAYERS}
                </div>
              </div>
              <button
                type="button"
                onClick={onLeaveServer}
                className="px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-red-900/70 border border-white/15 text-sm font-semibold text-zinc-200 hover:text-white flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Leave Server
              </button>
            </div>
          </div>

          {telemetry.multiplayer.reconnecting && (
            <div className="p-3 rounded-lg bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>Connection interrupted. Attempting automatic reconnection to {telemetry.multiplayer.roomId}...</span>
            </div>
          )}

          {(joinErrorBanner || actionError) && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{joinErrorBanner || actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActionError(null);
                  onClearJoinError();
                }}
                className="text-red-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 14-Slot Human Roster */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-bold text-zinc-200 tracking-wide">
                14-Player Server Roster ({readyCount}/{count} Ready)
              </h3>
              <div className="text-xs text-zinc-400">
                Your Role: <span className="text-white font-semibold">{ROLE_CONFIG[selectedRole].name}</span> ·{' '}
                <span>{selectedSpawnDam === 'dam1' ? 'Dam 1 (Primary)' : 'Dam 2 (Secondary)'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {Array.from({ length: MAX_SERVER_PLAYERS }).map((_, slotIdx) => {
                const player = activeRoster[slotIdx];
                if (!player) {
                  return (
                    <div
                      key={`open-${slotIdx}`}
                      className="p-3 rounded-lg bg-zinc-900/40 border border-dashed border-white/10 flex items-center justify-between text-xs text-zinc-500"
                    >
                      <span className="font-mono-num">Slot {String(slotIdx + 1).padStart(2, '0')}</span>
                      <span>Open Human Slot</span>
                    </div>
                  );
                }

                const isSelf = player.id === telemetry.multiplayer.playerId;
                const roleCfg = ROLE_CONFIG[player.role] || ROLE_CONFIG.engineer;

                return (
                  <div
                    key={player.id}
                    className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                      isSelf
                        ? 'bg-sky-950/45 border-sky-400/60'
                        : 'bg-zinc-900/90 border-white/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-sm text-white truncate">
                            {player.name}
                          </span>
                          {isSelf && <span className="text-[11px] text-sky-300 font-semibold">(You)</span>}
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5 truncate">
                          {roleCfg.name} · {player.spawnDam === 'dam1' ? 'Dam 1' : 'Dam 2'}
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] text-zinc-400 shrink-0">
                        {player.pingMs} ms
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1.5 border-t border-white/10">
                      <span className="text-zinc-400">
                        {player.isHost ? 'Host' : `Slot ${String(slotIdx + 1).padStart(2, '0')}`}
                      </span>
                      <span
                        className={`font-semibold flex items-center gap-1 ${
                          player.ready ? 'text-emerald-400' : 'text-zinc-400'
                        }`}
                      >
                        {player.ready ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" /> Waiting
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Waiting Room Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => client?.setReady(!(localRosterEntry?.ready ?? false))}
                className={`px-5 py-2.5 rounded-lg border text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  localRosterEntry?.ready
                    ? 'bg-emerald-900/60 border-emerald-400 text-emerald-100 hover:bg-emerald-800/70'
                    : 'bg-zinc-900 border-white/20 text-white hover:bg-zinc-800'
                }`}
              >
                <Check className="w-4 h-4" />
                {localRosterEntry?.ready ? 'Ready (Click to Unready)' : 'Mark Ready'}
              </button>

              <button
                type="button"
                onClick={onChangeRoleRequest}
                className="px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-sm font-medium text-zinc-200 cursor-pointer transition-colors"
              >
                Change Role &amp; Dam
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {status === 'in_progress' ? (
                <button
                  type="button"
                  onClick={onEnterGameMatch}
                  className="px-7 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Deploy into Active Match
                </button>
              ) : status === 'starting' ? (
                <div className="px-6 py-2.5 rounded-lg bg-amber-950/80 border border-amber-400/60 text-amber-200 font-display font-bold text-base flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Match Starting in {telemetry.multiplayer.countdownRemainingSec ?? 0}s...
                </div>
              ) : telemetry.multiplayer.isHost ? (
                <button
                  type="button"
                  disabled={!canHostStart}
                  onClick={() => client?.requestStartMatch()}
                  className="px-7 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start 14-Player Match
                </button>
              ) : (
                <div className="px-5 py-2.5 rounded-lg bg-zinc-900 border border-white/15 text-xs text-zinc-300">
                  Waiting for Host ({activeServer?.hostName || 'Host'}) to start the match...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // MAIN MULTIPLAYER MENU OR SERVER BROWSER VIEW
  // =========================================================
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/92">
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col bg-zinc-950/95 border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4 shrink-0">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {viewMode === 'menu' ? 'Multiplayer Operations' : '14-Player Server Browser'}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-1">
              <span>Operative: <strong className="text-zinc-200">{callsign}</strong></span>
              <span aria-hidden="true">·</span>
              <span>{ROLE_CONFIG[selectedRole].name} ({selectedSpawnDam === 'dam1' ? 'Dam 1' : 'Dam 2'})</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-zinc-300">{totalOnline} Online</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-zinc-300">{measuredPing} ms RTT</span>
              <span aria-hidden="true">·</span>
              <span className={lobbyConnState === 'connected' ? 'text-emerald-400' : 'text-amber-300'}>
                {lobbyConnState === 'connected' ? 'Live Directory Synced' : 'Reconnecting Directory...'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onChangeRoleRequest}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer transition-colors"
            >
              Change Role
            </button>
            <button
              type="button"
              onClick={onBackToMainMenu}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Main Menu
            </button>
          </div>
        </div>

        {(joinErrorBanner || actionError || fetchError) && (
          <div className="mt-3 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{joinErrorBanner || actionError || fetchError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setFetchError(null);
                onClearJoinError();
              }}
              className="text-red-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Dedicated Multiplayer Main Menu View */}
        {viewMode === 'menu' ? (
          <div className="flex-1 overflow-y-auto py-5 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleQuickJoin}
                className="w-full px-5 py-3.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-display font-bold text-lg flex items-center justify-between shadow-lg cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Zap className="w-5 h-5" />
                  Quick Join
                </span>
                <span className="text-xs font-sans font-normal text-sky-100">Auto-Match</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeViewMode('browser')}
                className="w-full px-5 py-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-white font-display font-bold text-lg flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Server className="w-5 h-5 text-sky-400" />
                  Server Browser
                </span>
                <span className="font-mono-num text-xs text-zinc-400">{servers.length} Active</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActionError(null);
                  setCreateModalOpen(true);
                }}
                className="w-full px-5 py-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-white font-display font-bold text-lg flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <Plus className="w-5 h-5 text-emerald-400" />
                  Create Server
                </span>
                <span className="text-xs font-sans font-normal text-zinc-400">Max 14 Players</span>
              </button>

              <button
                type="button"
                onClick={() => void loadServers(true)}
                className="w-full px-5 py-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-zinc-200 font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh Servers
                </span>
                <span className="font-mono-num text-xs text-zinc-400">{measuredPing} ms</span>
              </button>

              <button
                type="button"
                onClick={onBackToMainMenu}
                className="w-full px-5 py-3 rounded-lg bg-zinc-950 hover:bg-zinc-900 border border-white/10 text-zinc-300 font-semibold text-sm flex items-center gap-2.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Main Menu
              </button>
            </div>

            {/* Right Live Preview Summary */}
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-zinc-900/75 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    Live Active Servers ({servers.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onChangeViewMode('browser')}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    Open Full Browser →
                  </button>
                </div>

                {loading ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-xs text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading live servers...
                  </div>
                ) : (
                  <div className="space-y-2">
                    {servers.slice(0, 5).map((srv) => {
                      const full = srv.status === 'full' || srv.playerCount >= MAX_SERVER_PLAYERS;
                      const st = STATUS_META[srv.status];
                      return (
                        <div
                          key={srv.id}
                          className="p-3 rounded-lg bg-zinc-950/90 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num text-xs text-zinc-400">{srv.id}</span>
                              <span className="font-display font-bold text-sm text-white truncate">
                                {srv.name}
                              </span>
                              {srv.isPrivate && <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                            </div>
                            <div className="text-xs text-zinc-400 mt-0.5">
                              {srv.mapName} · {srv.region} ·{' '}
                              <span className={st.textClass}>{st.label}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono-num text-sm font-bold text-white">
                              {srv.playerCount}/{srv.maxPlayers}
                            </span>
                            <button
                              type="button"
                              disabled={full}
                              onClick={() => handleJoinClick(srv)}
                              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-xs font-semibold text-white cursor-pointer transition-colors"
                            >
                              {full ? 'Full' : 'Join'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {infra && (
                <div className="p-3.5 rounded-lg bg-zinc-900/50 border border-white/10 text-xs text-zinc-400 leading-relaxed">
                  <span className="text-zinc-200 font-semibold">Network Architecture:</span>{' '}
                  {infra.deploymentNote}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* FULL SERVER BROWSER VIEW */
          <div className="flex-1 min-h-0 flex flex-col pt-4 gap-3.5">
            {/* Browser Action & Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleQuickJoin}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Quick Join
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionError(null);
                    setCreateModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Server
                </button>
                <button
                  type="button"
                  onClick={() => void loadServers(true)}
                  className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewMode('menu')}
                  className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-300 cursor-pointer transition-colors"
                >
                  Multiplayer Menu
                </button>
              </div>

              <div className="text-xs text-zinc-400">
                Strict Capacity: <span className="font-mono-num text-white font-semibold">14 Human Players / Server</span>
              </div>
            </div>

            {/* Search, Filter & Sort Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_150px_150px_170px_auto] gap-2.5 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by server name or ID (e.g. SRV-001)..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as 'ALL' | ServerRegion)}
                aria-label="Filter by region"
                className="px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
              >
                <option value="ALL">All Regions</option>
                {SERVER_REGIONS.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ServerStatus)}
                aria-label="Filter by status"
                className="px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
              >
                <option value="ALL">All Statuses</option>
                <option value="waiting">Waiting</option>
                <option value="starting">Starting</option>
                <option value="in_progress">In Progress</option>
                <option value="full">Full (14/14)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort servers"
                className="px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
              >
                <option value="availability">Sort: Availability</option>
                <option value="ping">Sort: Lowest Latency</option>
                <option value="players_desc">Sort: Players (High → Low)</option>
                <option value="players_asc">Sort: Players (Low → High)</option>
              </select>

              <button
                type="button"
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  onlyAvailable
                    ? 'bg-sky-950/70 border-sky-400 text-sky-200'
                    : 'bg-zinc-900 border-white/15 text-zinc-300 hover:border-white/30'
                }`}
              >
                {onlyAvailable ? 'Open Slots Only: On' : 'Open Slots Only'}
              </button>
            </div>

            {/* Scrollable Server List */}
            <div className="flex-1 min-h-[260px] overflow-y-auto space-y-2 pr-1">
              {loading ? (
                <div className="h-48 flex flex-col items-center justify-center gap-2 text-zinc-400 text-sm">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                  <span>Discovering live multiplayer servers...</span>
                </div>
              ) : fetchError ? (
                <div className="h-48 flex flex-col items-center justify-center gap-3 text-center bg-zinc-900/60 border border-white/10 rounded-xl p-6">
                  <WifiOff className="w-7 h-7 text-red-400" />
                  <div>
                    <div className="text-sm font-bold text-white">Unable to Reach Server Directory</div>
                    <p className="text-xs text-zinc-400 mt-1">{fetchError}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadServers(true)}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Retry Connection
                  </button>
                </div>
              ) : filteredServers.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center gap-3 text-center bg-zinc-900/60 border border-white/10 rounded-xl p-6">
                  <Server className="w-7 h-7 text-zinc-500" />
                  <div>
                    <div className="text-sm font-bold text-white">No Matching Servers Found</div>
                    <p className="text-xs text-zinc-400 mt-1">
                      Adjust your search/filters or create a new 14-player server instance.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(true)}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    Create New Server
                  </button>
                </div>
              ) : (
                filteredServers.map((srv) => {
                  const isFull = srv.status === 'full' || srv.playerCount >= MAX_SERVER_PLAYERS;
                  const st = STATUS_META[srv.status];
                  const fillPct = Math.round((srv.playerCount / MAX_SERVER_PLAYERS) * 100);

                  return (
                    <div
                      key={srv.id}
                      className="p-3.5 rounded-xl bg-zinc-900/85 border border-white/10 hover:border-white/25 transition-colors grid grid-cols-1 md:grid-cols-[1.6fr_1.1fr_110px_110px_90px_120px] items-center gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-semibold text-zinc-400">
                            {srv.id}
                          </span>
                          <span className="font-display font-bold text-base text-white truncate">
                            {srv.name}
                          </span>
                          {srv.isPrivate && (
                            <Lock
                              className="w-3.5 h-3.5 text-amber-300 shrink-0"
                              aria-label="Private Password-Protected Server"
                            />
                          )}
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5 truncate">
                          Host: {srv.hostName} · {GAME_MODE_LABELS[srv.gameMode]}
                        </div>
                      </div>

                      <div className="text-xs text-zinc-300 truncate">
                        {srv.mapName}
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                        <Globe className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span>{srv.region}</span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono-num">
                          <span className={isFull ? 'text-red-400 font-bold' : 'text-white font-bold'}>
                            {srv.playerCount}/{srv.maxPlayers}
                          </span>
                          <span className={st.textClass}>{st.label}</span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              isFull ? 'bg-red-500' : srv.playerCount > 0 ? 'bg-sky-400' : 'bg-zinc-600'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono-num text-xs text-zinc-300">
                        <Signal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{measuredPing} ms</span>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={isFull}
                          onClick={() => handleJoinClick(srv)}
                          className="w-full md:w-auto px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-xs font-bold text-white cursor-pointer transition-colors"
                        >
                          {isFull ? 'Full (14/14)' : srv.isPrivate ? 'Join (Locked)' : 'Join Server'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {infra && (
              <div className="pt-2 border-t border-white/10 text-[11px] text-zinc-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span>{infra.deploymentNote}</span>
                <span className="font-mono-num text-zinc-500">Zero Bots / Zero Simulated Players</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CREATE SERVER MODAL */}
      {createModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateModalOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateServerSubmit}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-white/20 rounded-xl p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-white">Create Multiplayer Server</h3>
                <p className="text-xs text-zinc-400">
                  Launches an independent authoritative game session capped at 14 human players.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-red-800 border border-white/15 text-xs font-bold text-zinc-200 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                EXIT
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Server Name</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                  placeholder="Enter server title..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Map Sector</label>
                <select
                  value={newMapId}
                  onChange={(e) => {
                    const nextMap = e.target.value as ServerMapId;
                    setNewMapId(nextMap);
                    const def = SERVER_MAPS.find((m) => m.id === nextMap);
                    if (def) setNewMode(def.defaultMode);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                >
                  {SERVER_MAPS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Operational Mode</label>
                <select
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value as GameModeId)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                >
                  {Object.entries(GAME_MODE_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Region</label>
                <select
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value as ServerRegion)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                >
                  {SERVER_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Maximum Capacity</label>
                <div className="px-3 py-2 rounded-lg bg-zinc-900/60 border border-white/10 text-xs font-mono-num text-zinc-300 flex items-center justify-between">
                  <span>14 Human Players</span>
                  <Shield className="w-3.5 h-3.5 text-sky-400" />
                </div>
              </div>

              {/* Public vs Private */}
              <div className="sm:col-span-2 grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setNewIsPrivate(false)}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                    !newIsPrivate
                      ? 'bg-sky-950/70 border-sky-400 text-white'
                      : 'bg-zinc-900 border-white/15 text-zinc-400'
                  }`}
                >
                  Public Server
                </button>
                <button
                  type="button"
                  onClick={() => setNewIsPrivate(true)}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    newIsPrivate
                      ? 'bg-amber-950/70 border-amber-400 text-white'
                      : 'bg-zinc-900 border-white/15 text-zinc-400'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Private (Password)
                </button>
              </div>

              {newIsPrivate && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Server Password (Min 3 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={3}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="Enter server access password..."
                  />
                </div>
              )}

              {/* Match Settings */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Min Players to Start (1–14)
                </label>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={newMinPlayers}
                  onChange={(e) => setNewMinPlayers(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs font-mono-num text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Disaster Intensity
                </label>
                <select
                  value={newIntensity}
                  onChange={(e) => setNewIntensity(e.target.value as 'normal' | 'high' | 'extreme')}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs text-white"
                >
                  <option value="normal">Standard Operations</option>
                  <option value="high">High Escalation</option>
                  <option value="extreme">Cataclysmic</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Launch Countdown (sec)
                </label>
                <input
                  type="number"
                  min={3}
                  max={15}
                  value={newCountdownSec}
                  onChange={(e) => setNewCountdownSec(Math.max(3, Math.min(15, Number(e.target.value) || 5)))}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs font-mono-num text-white"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setNewFriendlyFire((v) => !v)}
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                    newFriendlyFire
                      ? 'bg-red-950/60 border-red-400 text-red-200'
                      : 'bg-zinc-900 border-white/15 text-zinc-300'
                  }`}
                >
                  Friendly Fire: {newFriendlyFire ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingServer}
                className="px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
              >
                {creatingServer && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Create &amp; Enter Lobby
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PRIVATE SERVER PASSWORD MODAL */}
      {passwordModalServer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasswordModalServer(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executeJoinFlow(passwordModalServer, passwordInput);
            }}
            className="w-full max-w-md bg-zinc-950 border border-white/20 rounded-xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Private Server Access</h3>
                <p className="text-xs text-zinc-400">
                  {passwordModalServer.id} · {passwordModalServer.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalServer(null)}
                className="px-2 py-1 rounded bg-zinc-900 hover:bg-red-800 border border-white/15 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                EXIT
              </button>
            </div>

            {passwordError && (
              <div className="p-2.5 rounded bg-red-950/70 border border-red-500/40 text-xs text-red-200">
                {passwordError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Password</label>
              <input
                type="password"
                autoFocus
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                placeholder="Enter private server password..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasswordModalServer(null)}
                className="px-4 py-2 rounded-lg bg-zinc-900 border border-white/15 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
              >
                Verify &amp; Join ({passwordModalServer.playerCount}/{MAX_SERVER_PLAYERS})
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONNECTING SCREEN OVERLAY */}
      {connectingState?.active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-sky-400/40 rounded-xl p-6 text-center space-y-4 shadow-2xl">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin mx-auto" />
            <div>
              <div className="font-mono-num text-xs text-sky-300">{connectingState.serverId}</div>
              <h3 className="font-display text-xl font-bold text-white mt-1">
                Connecting to Server
              </h3>
              <p className="text-sm text-zinc-300 mt-1">{connectingState.serverName}</p>
            </div>
            <p className="text-xs text-zinc-400">{connectingState.stepText}</p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 font-mono-num text-xs text-zinc-200">
              <Users className="w-3.5 h-3.5 text-sky-400" />
              <span>
                Players: {connectingState.playerCount}/{MAX_SERVER_PLAYERS}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
