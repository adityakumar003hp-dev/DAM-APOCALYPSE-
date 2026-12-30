import type { EcosystemSyncPayload } from './ecosystemDirector';
import type { TitanEncounterSyncPayload } from './titanEncounterDirector';
import type {
  CreateServerPayload,
  PublicServerInfo,
  QuickJoinRequest,
  ServerInfrastructureInfo,
  ServerListResponse,
  VerifyJoinResponse,
} from './multiplayerTypes';
import type { DamSpawnTarget, TeamRole } from './types';
import { NetworkTelemetryOptimizer, type NetworkStatsSnapshot } from './gameplaySmoothnessManagers';

export interface RoleSessionPacket {
  role: TeamRole;
  roleSessionId: string;
  roleAssignedAt: number;
  tabletVersion?: string;
  permissions?: readonly string[];
  allowedScreens?: readonly string[];
}

export interface TabletAuditPacket {
  id: string;
  timestamp: number;
  role: TeamRole;
  sessionId: string;
  actorId: string;
  action: string;
  category: 'command' | 'session' | 'workspace' | 'emergency' | 'security' | 'system';
  outcome: 'allowed' | 'denied' | 'queued' | 'info';
  detail: string;
  source: 'server';
}

export interface TabletCommandResultPacket {
  commandId: string;
  ok: boolean;
  code: string;
  reason: string;
  action: string;
}

export interface RemotePlayerPacket {
  id: string;
  name: string;
  role: string;
  spawnDam?: DamSpawnTarget;
  ready?: boolean;
  pingMs?: number;
  spawned?: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tool: string;
  health: number;
  maxHealth: number;
  isAlive: boolean;
  isSwimming: boolean;
}

export interface RoomSharedSync {
  waterLevel: number;
  damIntegrity: number;
  turbinesActive: boolean[];
  primaryTurbinesActive: boolean[];
  emvOpenings: number[];
  primaryGateOpenings: number[];
  scadaHack: {
    active: boolean;
    endsAt: number;
    location: string;
    attackerId: string | null;
    cooldownUntil: number;
    gatesJammedUntil: number;
  };
  bloodMoon?: {
    totalElapsedMinutes: number;
    timeScale: number;
    lastTickMs: number;
  };
  titanEncounter?: TitanEncounterSyncPayload;
  ecosystem?: EcosystemSyncPayload;
}

export interface MultiplayerCallbacks {
  onStatusChange: (
    connected: boolean,
    roomId: string,
    playerId: string,
    peerCount: number,
    meta?: { reconnecting?: boolean; pingMs?: number; serverInfo?: PublicServerInfo | null }
  ) => void;
  onRoomSync: (
    players: RemotePlayerPacket[],
    shared: RoomSharedSync,
    serverTime: number,
    serverInfo?: PublicServerInfo | null
  ) => void;
  onPlayerJoined: (player: RemotePlayerPacket) => void;
  onPlayerMoved: (player: RemotePlayerPacket) => void;
  onPlayerLeft: (playerId: string) => void;
  onDamAction: (actorId: string, action: string, targetIdx: number, extraValue?: unknown) => void;
  onScadaUpdate: (
    scadaHack: RoomSharedSync['scadaHack'],
    serverTime: number,
    meta?: { thwartedBy?: string; breached?: boolean }
  ) => void;
  onCombatHit: (attackerId: string, damage: number) => void;
  onRoomStateUpdate?: (server: PublicServerInfo, serverTime: number) => void;
  onMatchCountdown?: (server: PublicServerInfo, countdownEndsAt: number, serverTime: number) => void;
  onMatchStarted?: (server: PublicServerInfo, serverTime: number) => void;
  onBloodMoonSync?: (sync: {
    totalElapsedMinutes: number;
    cycleNumber: number;
    timeScale?: number;
    serverTime?: number;
  }) => void;
  onTitanEncounterSync?: (sync: TitanEncounterSyncPayload) => void;
  onEcosystemSync?: (sync: EcosystemSyncPayload) => void;
  onJoinRejected?: (code: string, message: string) => void;
  onMatchError?: (message: string) => void;
  onRoleSession?: (
    session: RoleSessionPacket,
    meta?: { previousSessionId?: string; roleChanged?: boolean; auditLog?: TabletAuditPacket[] }
  ) => void;
  onTabletCommandResult?: (result: TabletCommandResultPacket) => void;
  onTabletBatchResult?: (results: TabletCommandResultPacket[]) => void;
  onTabletSync?: (payload: {
    roleSession?: RoleSessionPacket;
    auditLog?: TabletAuditPacket[];
    tabletVersion?: string;
    serverTime: number;
  }) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private lobbyWs: WebSocket | null = null;
  private lobbyReconnectTimer: number | null = null;
  private roomId = '';
  private playerId: string;
  private sessionToken: string;
  private playerName: string;
  private accessTicket: string | undefined;
  private roleSessionId = '';
  private pingMs = 18;
  private pingIntervalTimer: number | null = null;
  private callbacks: MultiplayerCallbacks;
  private reconnectTimer: number | null = null;
  private reconnectDelayMs = 1500;
  private intentionalLeave = false;
  private disposed = false;
  private connected = false;
  private peers = new Map<string, RemotePlayerPacket>();
  private lastJoinPayload: Record<string, unknown> = {};
  private currentServerInfo: PublicServerInfo | null = null;
  private readonly netOpt = new NetworkTelemetryOptimizer();

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
    this.playerId = `op-${Math.random().toString(36).slice(2, 8)}`;
    this.sessionToken =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tok-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    this.playerName = `Unit-${this.playerId.slice(-4).toUpperCase()}`;
  }

  public getPlayerId(): string {
    return this.playerId;
  }

  public getSessionToken(): string {
    return this.sessionToken;
  }

  public getPlayerName(): string {
    return this.playerName;
  }

  public setPlayerName(name: string): void {
    const clean = name.replace(/[\r\n\t<>]/g, '').trim().slice(0, 24);
    if (clean) {
      this.playerName = clean;
    }
  }

  public getRoomId(): string {
    return this.roomId;
  }

  public getPingMs(): number {
    return this.pingMs;
  }

  public getNetworkStats(): NetworkStatsSnapshot {
    return this.netOpt.getStats();
  }

  public getRoleSessionId(): string {
    return this.roleSessionId;
  }

  public getCurrentServerInfo(): PublicServerInfo | null {
    return this.currentServerInfo;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getPeers(): RemotePlayerPacket[] {
    return Array.from(this.peers.values());
  }

  // =========================================================
  // REST DISCOVERY, MATCHMAKING & SERVER CREATION APIs
  // =========================================================

  public async measureLatency(): Promise<number> {
    if (typeof window === 'undefined') return 18;
    const t0 = performance.now();
    try {
      const res = await fetch('/api/ping', { cache: 'no-store' });
      if (res.ok) {
        this.pingMs = Math.max(1, Math.round(performance.now() - t0));
        this.netOpt.recordRttSample(this.pingMs);
      }
    } catch {
      // keep previous ping
    }
    return this.pingMs;
  }

  public async fetchServers(filters?: {
    search?: string;
    region?: string;
    status?: string;
    hasSlots?: boolean;
  }): Promise<{
    servers: PublicServerInfo[];
    totalOnlinePlayers: number;
    infrastructure: ServerInfrastructureInfo | null;
    pingMs: number;
  }> {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const params = new URLSearchParams();
    if (filters?.search) params.set('search', filters.search);
    if (filters?.region && filters.region !== 'ALL') params.set('region', filters.region);
    if (filters?.status && filters.status !== 'ALL') params.set('status', filters.status);
    if (filters?.hasSlots) params.set('hasSlots', 'true');

    const qs = params.toString();
    const res = await fetch(`/api/servers${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`Server directory returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as ServerListResponse;
    if (typeof performance !== 'undefined') {
      this.pingMs = Math.max(1, Math.round(performance.now() - t0));
    }
    return {
      servers: data.servers || [],
      totalOnlinePlayers: data.totalOnlinePlayers || 0,
      infrastructure: data.infrastructure || null,
      pingMs: this.pingMs,
    };
  }

  public async createServer(
    payload: Omit<CreateServerPayload, 'hostPlayerId' | 'hostName'>
  ): Promise<{ ok: boolean; error?: string; server?: PublicServerInfo; accessTicket?: string }> {
    const res = await fetch('/api/servers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        hostPlayerId: this.playerId,
        hostName: this.playerName,
      }),
    });
    const data = (await res.json()) as {
      ok: boolean;
      error?: string;
      server?: PublicServerInfo;
      accessTicket?: string;
    };
    return data;
  }

  public async verifyJoinServer(serverId: string, password?: string): Promise<VerifyJoinResponse> {
    const res = await fetch(`/api/servers/${encodeURIComponent(serverId)}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: this.playerId,
        sessionToken: this.sessionToken,
        password,
      }),
    });
    return (await res.json()) as VerifyJoinResponse;
  }

  public async quickJoin(preferredRegion?: QuickJoinRequest['preferredRegion']): Promise<VerifyJoinResponse> {
    const res = await fetch('/api/matchmaking/quick-join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: this.playerId,
        preferredRegion: preferredRegion || 'ALL',
      }),
    });
    return (await res.json()) as VerifyJoinResponse;
  }

  // =========================================================
  // LIVE LOBBY BROWSER WEBSOCKET SUBSCRIPTION
  // =========================================================

  public subscribeLobby(
    onServers: (servers: PublicServerInfo[], totalOnlinePlayers: number, serverTime: number) => void,
    onConnectionState?: (state: 'connected' | 'reconnecting' | 'error') => void
  ): () => void {
    if (typeof window === 'undefined') return () => {};
    let closedByCaller = false;

    const connectLobby = () => {
      if (closedByCaller || this.disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws?mode=lobby`;
      try {
        const lws = new WebSocket(url);
        this.lobbyWs = lws;
        lws.onopen = () => {
          onConnectionState?.('connected');
        };
        lws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
            if (msg.type === 'lobby:servers') {
              onServers(
                (msg.servers as PublicServerInfo[]) || [],
                Number(msg.totalOnlinePlayers) || 0,
                Number(msg.serverTime) || Date.now()
              );
            }
          } catch {
            // ignore
          }
        };
        lws.onclose = () => {
          if (closedByCaller || this.disposed) return;
          onConnectionState?.('reconnecting');
          this.lobbyReconnectTimer = window.setTimeout(connectLobby, 2000);
        };
        lws.onerror = () => {
          onConnectionState?.('error');
        };
      } catch {
        onConnectionState?.('error');
        this.lobbyReconnectTimer = window.setTimeout(connectLobby, 2500);
      }
    };

    connectLobby();

    return () => {
      closedByCaller = true;
      if (this.lobbyReconnectTimer !== null) {
        window.clearTimeout(this.lobbyReconnectTimer);
        this.lobbyReconnectTimer = null;
      }
      if (this.lobbyWs) {
        this.lobbyWs.onclose = null;
        this.lobbyWs.close();
        this.lobbyWs = null;
      }
    };
  }

  // =========================================================
  // AUTHORITATIVE GAME SERVER ROOM CONNECTION
  // =========================================================

  public connect(
    roomId: string,
    initialState: Omit<RemotePlayerPacket, 'id' | 'name'>,
    accessTicket?: string
  ): void {
    if (typeof window === 'undefined') return;
    this.intentionalLeave = false;
    this.accessTicket = accessTicket;
    this.roomId = roomId.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20) || 'SRV-001';
    this.lastJoinPayload = {
      type: 'join',
      playerId: this.playerId,
      sessionToken: this.sessionToken,
      accessTicket: this.accessTicket,
      name: this.playerName,
      pingMs: this.pingMs,
      ...initialState,
    };
    this.closeSocketOnly();
    this.openSocket();
  }

  private openSocket(): void {
    if (this.disposed || this.intentionalLeave || typeof window === 'undefined') return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws?room=${encodeURIComponent(this.roomId)}`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this.reconnectDelayMs = 1500;
        ws.send(JSON.stringify(this.lastJoinPayload));
        this.startPingHeartbeat();
        this.emitStatus(false);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
          const type = String(msg.type || '');
          if (type === 'join:rejected') {
            this.intentionalLeave = true;
            this.currentServerInfo = null;
            this.callbacks.onJoinRejected?.(
              String(msg.code || 'JOIN_REJECTED'),
              String(msg.message || 'Server rejected connection.')
            );
            this.closeSocketOnly();
            this.emitStatus(false);
            return;
          }

          if (type === 'room:sync') {
            this.peers.clear();
            const list = (msg.players as RemotePlayerPacket[]) || [];
            for (const p of list) {
              if (p.id !== this.playerId) this.peers.set(p.id, p);
            }
            this.currentServerInfo = (msg.server as PublicServerInfo) || null;
            if (msg.roleSession && typeof msg.roleSession === 'object') {
              const rs = msg.roleSession as RoleSessionPacket;
              if (rs.roleSessionId) this.roleSessionId = rs.roleSessionId;
              this.callbacks.onRoleSession?.(rs, {
                auditLog: Array.isArray(msg.auditLog)
                  ? (msg.auditLog as TabletAuditPacket[])
                  : undefined,
              });
            }
            this.callbacks.onRoomSync(
              Array.from(this.peers.values()),
              msg.shared as RoomSharedSync,
              Number(msg.serverTime) || Date.now(),
              this.currentServerInfo
            );
            this.emitStatus(false);
          } else if (type === 'tablet:role_session') {
            const rs = msg.roleSession as RoleSessionPacket | undefined;
            if (rs && rs.roleSessionId) {
              this.roleSessionId = rs.roleSessionId;
              this.callbacks.onRoleSession?.(rs, {
                previousSessionId:
                  typeof msg.previousSessionId === 'string' ? msg.previousSessionId : undefined,
                roleChanged: Boolean(msg.roleChanged),
                auditLog: Array.isArray(msg.auditLog)
                  ? (msg.auditLog as TabletAuditPacket[])
                  : undefined,
              });
            }
          } else if (type === 'tablet:command_result') {
            this.callbacks.onTabletCommandResult?.({
              commandId: String(msg.commandId || ''),
              ok: Boolean(msg.ok),
              code: String(msg.code || ''),
              reason: String(msg.reason || ''),
              action: String(msg.action || ''),
            });
          } else if (type === 'tablet:batch_result') {
            const results = Array.isArray(msg.results)
              ? (msg.results as TabletCommandResultPacket[])
              : [];
            this.callbacks.onTabletBatchResult?.(results);
          } else if (type === 'tablet:sync') {
            const rs = msg.roleSession as RoleSessionPacket | undefined;
            if (rs && rs.roleSessionId) this.roleSessionId = rs.roleSessionId;
            this.callbacks.onTabletSync?.({
              roleSession: rs,
              auditLog: Array.isArray(msg.auditLog)
                ? (msg.auditLog as TabletAuditPacket[])
                : undefined,
              tabletVersion:
                typeof msg.tabletVersion === 'string' ? msg.tabletVersion : undefined,
              serverTime: Number(msg.serverTime) || Date.now(),
            });
          } else if (type === 'lobby:room_state') {
            const srv = msg.server as PublicServerInfo;
            if (srv) {
              this.currentServerInfo = srv;
              this.callbacks.onRoomStateUpdate?.(srv, Number(msg.serverTime) || Date.now());
              this.emitStatus(false);
            }
          } else if (type === 'match:countdown') {
            const srv = msg.server as PublicServerInfo;
            if (srv) {
              this.currentServerInfo = srv;
              this.callbacks.onMatchCountdown?.(
                srv,
                Number(msg.countdownEndsAt) || Date.now(),
                Number(msg.serverTime) || Date.now()
              );
              this.emitStatus(false);
            }
          } else if (type === 'match:started') {
            const srv = msg.server as PublicServerInfo;
            if (srv) {
              this.currentServerInfo = srv;
              this.callbacks.onMatchStarted?.(srv, Number(msg.serverTime) || Date.now());
              this.emitStatus(false);
            }
          } else if (type === 'match:error') {
            this.callbacks.onMatchError?.(String(msg.message || 'Unable to start match.'));
          } else if (type === 'player:joined') {
            const p = msg.player as RemotePlayerPacket;
            if (p && p.id !== this.playerId) {
              this.peers.set(p.id, p);
              this.callbacks.onPlayerJoined(p);
              this.emitStatus(false);
            }
          } else if (type === 'player:moved') {
            const p = msg.player as RemotePlayerPacket;
            if (p && p.id !== this.playerId) {
              this.peers.set(p.id, p);
              this.callbacks.onPlayerMoved(p);
            }
          } else if (type === 'player:left') {
            const pid = String(msg.playerId || '');
            if (this.peers.delete(pid)) {
              this.callbacks.onPlayerLeft(pid);
              this.emitStatus(false);
            }
          } else if (type === 'dam:action') {
            this.callbacks.onDamAction(
              String(msg.actorId || ''),
              String(msg.action || ''),
              Number(msg.targetIdx) || 0,
              msg.extraValue
            );
          } else if (type === 'scada:update') {
            this.callbacks.onScadaUpdate(
              msg.scadaHack as RoomSharedSync['scadaHack'],
              Number(msg.serverTime) || Date.now(),
              {
                thwartedBy: msg.thwartedBy ? String(msg.thwartedBy) : undefined,
                breached: Boolean(msg.breached),
              }
            );
          } else if (type === 'combat:hit') {
            this.callbacks.onCombatHit(String(msg.attackerId || ''), Number(msg.damage) || 0);
          } else if (type === 'world:bloodmoon') {
            this.callbacks.onBloodMoonSync?.({
              totalElapsedMinutes: Number(msg.totalElapsedMinutes) || 0,
              cycleNumber: Number(msg.cycleNumber) || 1,
              timeScale: typeof msg.timeScale === 'number' ? msg.timeScale : undefined,
              serverTime: Number(msg.serverTime) || Date.now(),
            });
            if (msg.titanEncounter && typeof msg.titanEncounter === 'object') {
              this.callbacks.onTitanEncounterSync?.(msg.titanEncounter as TitanEncounterSyncPayload);
            }
            if (msg.ecosystem && typeof msg.ecosystem === 'object') {
              this.callbacks.onEcosystemSync?.(msg.ecosystem as EcosystemSyncPayload);
            }
          } else if (type === 'pong') {
            const sentAt = Number(msg.clientTime);
            if (Number.isFinite(sentAt) && sentAt > 0) {
              this.pingMs = Math.max(1, Math.min(999, Math.round(Date.now() - sentAt)));
              this.netOpt.recordRttSample(this.pingMs);
              this.emitStatus(false);
            }
          }
          this.netOpt.recordReceivedPacket();
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        this.connected = false;
        this.stopPingHeartbeat();
        const shouldReconnect = !this.disposed && !this.intentionalLeave && Boolean(this.roomId);
        this.emitStatus(shouldReconnect);
        if (shouldReconnect) {
          this.scheduleReconnect();
        }
      };

      ws.onerror = () => {
        // Error handled by onclose reconnect flow
      };
    } catch {
      if (!this.intentionalLeave) {
        this.scheduleReconnect();
      }
    }
  }

  private startPingHeartbeat(): void {
    this.stopPingHeartbeat();
    if (typeof window === 'undefined') return;
    this.pingIntervalTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(
          JSON.stringify({
            type: 'ping',
            clientTime: Date.now(),
            lastPingMs: this.pingMs,
          })
        );
      }
    }, 4000);
  }

  private stopPingHeartbeat(): void {
    if (this.pingIntervalTimer !== null) {
      window.clearInterval(this.pingIntervalTimer);
      this.pingIntervalTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed || this.intentionalLeave || this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectDelayMs = Math.min(8000, Math.round(this.reconnectDelayMs * 1.4));
      this.openSocket();
    }, this.reconnectDelayMs);
  }

  private emitStatus(reconnecting = false): void {
    this.callbacks.onStatusChange(this.connected, this.roomId, this.playerId, this.peers.size, {
      reconnecting,
      pingMs: this.pingMs,
      serverInfo: this.currentServerInfo,
    });
  }

  public setReady(ready: boolean): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player_ready', ready }));
    }
  }

  public updateWaitingRole(role: TeamRole, spawnDam: DamSpawnTarget, name?: string): void {
    if (name) this.setPlayerName(name);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'player_role',
          role,
          spawnDam,
          name: this.playerName,
        })
      );
    }
  }

  public requestStartMatch(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'start_match' }));
    }
  }

  public leaveServer(): void {
    this.intentionalLeave = true;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'leave' }));
      } catch {
        // ignore
      }
    }
    this.closeSocketOnly();
    this.peers.clear();
    this.roomId = '';
    this.currentServerInfo = null;
    this.accessTicket = undefined;
    this.netOpt.reset();
    this.emitStatus(false);
  }

  public sendMove(state: Omit<RemotePlayerPacket, 'id' | 'name'>): void {
    this.lastJoinPayload = {
      type: 'join',
      playerId: this.playerId,
      sessionToken: this.sessionToken,
      accessTicket: this.accessTicket,
      name: this.playerName,
      pingMs: this.pingMs,
      ...state,
    };
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!this.netOpt.shouldSendMove(state, now)) return;
      this.ws.send(
        JSON.stringify({
          type: 'move',
          ...state,
          x: Number(state.x.toFixed(2)),
          y: Number(state.y.toFixed(2)),
          z: Number(state.z.toFixed(2)),
          yaw: Number(state.yaw.toFixed(3)),
        })
      );
    }
  }

  public sendDamAction(action: string, targetIdx: number, extraValue?: unknown): void {
    this.sendTabletCommand({ action, targetIdx, extraValue });
  }

  public sendTabletCommand(params: {
    commandId?: string;
    action: string;
    targetIdx?: number;
    extraValue?: unknown;
    roleSessionId?: string;
  }): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'dam_action',
          commandId: params.commandId,
          action: params.action,
          targetIdx: params.targetIdx ?? 0,
          extraValue: params.extraValue,
          roleSessionId: params.roleSessionId || this.roleSessionId || undefined,
        })
      );
    }
  }

  public sendTabletCommandBatch(
    commands: Array<{
      commandId: string;
      action: string;
      targetIdx?: number;
      extraValue?: unknown;
      roleSessionId?: string;
    }>
  ): void {
    if (commands.length === 0) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'tablet:command_batch',
          commands: commands.map((c) => ({
            ...c,
            roleSessionId: c.roleSessionId || this.roleSessionId || undefined,
          })),
        })
      );
    }
  }

  public requestTabletSync(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'tablet:sync_request' }));
    }
  }

  public sendScadaHackStart(location: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'scada_hack_start', location }));
    }
  }

  public sendScadaHackCounter(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'scada_hack_counter' }));
    }
  }

  public sendCombatHit(targetId: string, damage: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'combat_hit', targetId, damage }));
    }
  }

  private closeSocketOnly(): void {
    this.stopPingHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }

  public dispose(): void {
    this.disposed = true;
    this.intentionalLeave = true;
    if (this.lobbyReconnectTimer !== null) {
      window.clearTimeout(this.lobbyReconnectTimer);
      this.lobbyReconnectTimer = null;
    }
    if (this.lobbyWs) {
      this.lobbyWs.onclose = null;
      this.lobbyWs.close();
      this.lobbyWs = null;
    }
    this.closeSocketOnly();
    this.peers.clear();
  }
}
