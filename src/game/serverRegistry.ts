import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import type { EcosystemSyncPayload } from './ecosystemDirector';
import type { TitanEncounterSyncPayload } from './titanEncounterDirector';
import {
  MAX_SERVER_PLAYERS,
  SERVER_MAPS,
  type CreateServerPayload,
  type PublicServerInfo,
  type QuickJoinRequest,
  type ServerInfrastructureInfo,
  type ServerMapId,
  type ServerMatchSettings,
  type ServerPlayerRosterEntry,
  type ServerRegion,
  type ServerStatus,
  type VerifyJoinPayload,
  type VerifyJoinResponse,
} from './multiplayerTypes.ts';
import type { DamSpawnTarget, GameModeId, TeamRole } from './types.ts';
import {
  TABLET_SYSTEM_VERSION,
  getRoleTabletProfile,
  hasPermission,
  validateTabletCommand,
  type CommandValidationResult,
} from './tabletPermissions.ts';

export interface ServerTabletAuditEntry {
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

export interface PlayerNetState {
  id: string;
  sessionToken: string;
  roleSessionId: string;
  roleAssignedAt: number;
  name: string;
  role: TeamRole;
  spawnDam: DamSpawnTarget;
  ready: boolean;
  joinedAt: number;
  pingMs: number;
  spawned: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tool: string;
  health: number;
  maxHealth: number;
  isAlive: boolean;
  isSwimming: boolean;
  lastSeen: number;
}

export interface ScadaHackState {
  active: boolean;
  endsAt: number;
  location: string;
  attackerId: string | null;
  cooldownUntil: number;
  gatesJammedUntil: number;
}

export interface RoomSharedDamState {
  waterLevel: number;
  damIntegrity: number;
  turbinesActive: boolean[];
  primaryTurbinesActive: boolean[];
  emvOpenings: number[];
  primaryGateOpenings: number[];
  scadaHack: ScadaHackState;
  bloodMoon: {
    totalElapsedMinutes: number;
    timeScale: number;
    lastTickMs: number;
  };
  titanEncounter: TitanEncounterSyncPayload;
  ecosystem: EcosystemSyncPayload;
}

export interface GameServerInstance {
  id: string;
  name: string;
  region: ServerRegion;
  mapId: ServerMapId;
  mapName: string;
  gameMode: GameModeId;
  maxPlayers: typeof MAX_SERVER_PLAYERS;
  isPrivate: boolean;
  passwordHash: string | null;
  passwordSalt: string | null;
  official: boolean;
  createdAt: number;
  lastActiveAt: number;
  hostPlayerId: string | null;
  hostName: string;
  matchPhase: 'waiting' | 'starting' | 'in_progress';
  countdownEndsAt: number | null;
  matchStartedAt: number | null;
  matchSettings: ServerMatchSettings;
  players: Map<string, PlayerNetState>;
  clients: Map<string, WebSocket>;
  shared: RoomSharedDamState;
  auditLog: ServerTabletAuditEntry[];
  revokedRoleSessions: Set<string>;
}

interface AccessTicketRecord {
  serverId: string;
  playerId: string;
  expiresAt: number;
}

const VALID_ROLES = new Set<TeamRole>([
  'engineer',
  'operator',
  'security',
  'raider',
  'special_raider',
  'oil_raider',
  'admin_dam',
  'admin_security',
]);

const VALID_MODES = new Set<GameModeId>([
  'free_operation',
  'disaster_survival',
  'underwater_exploration',
  'realistic_engineer',
  'construction_mode',
  'emergency_response',
  'dam_failure_survival',
  'extreme_weather',
]);

const VALID_REGIONS = new Set<ServerRegion>(['NA-East', 'US-West', 'EU-West', 'AP-South']);

export function sanitizeServerId(raw: string | null | undefined): string {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned;
}

export function sanitizePlayerId(raw: string | null | undefined): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 32);
  return cleaned || `op-${crypto.randomBytes(3).toString('hex')}`;
}

export function sanitizePlayerName(raw: string | null | undefined, fallbackId: string): string {
  const cleaned = String(raw || '')
    .replace(/[\r\n\t<>]/g, '')
    .trim()
    .slice(0, 24);
  return cleaned || `Unit-${fallbackId.slice(-4).toUpperCase()}`;
}

export function sanitizeServerName(raw: string | null | undefined): string {
  const cleaned = String(raw || '')
    .replace(/[\r\n\t<>]/g, '')
    .trim()
    .slice(0, 40);
  return cleaned;
}

export function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createInitialSharedState(): RoomSharedDamState {
  return {
    waterLevel: 221,
    damIntegrity: 100,
    turbinesActive: [true, true, true, true, true],
    primaryTurbinesActive: [true, true, true, true, true],
    emvOpenings: [0, 0, 0, 0],
    primaryGateOpenings: [0, 0, 0, 0, 0],
    scadaHack: {
      active: false,
      endsAt: 0,
      location: 'Main Control Room',
      attackerId: null,
      cooldownUntil: 0,
      gatesJammedUntil: 0,
    },
    bloodMoon: {
      totalElapsedMinutes: 0,
      timeScale: 0.5,
      lastTickMs: Date.now(),
    },
    titanEncounter: {
      stage: 'dormant',
      fightStage: 'none',
      outcome: 'none',
      chernobogCondition: 'dormant',
      voraxisCondition: 'dormant',
      permanentlyDead: false,
      intensity: 0,
      momentumBalance: 0,
      encounterNumber: 0,
      chernobogAwakened: false,
      voraxisAwakened: false,
      chernobogPos: [-12, -408, -568],
      voraxisPos: [0, 30, -1080],
      lastTickMs: Date.now(),
    },
    ecosystem: {
      intensityLevel: 1,
      intensityScore: 0.08,
      globalStability: 0.96,
      activePhenomena: [],
      activeSpecialEvents: [],
      lastTickMs: Date.now(),
    },
  };
}

export class AuthoritativeServerRegistry {
  private servers = new Map<string, GameServerInstance>();
  private accessTickets = new Map<string, AccessTicketRecord>();
  private customSeq = 100;

  constructor(seedOfficialServers = true) {
    if (seedOfficialServers) {
      this.seedOfficialNodes();
    }
  }

  private seedOfficialNodes(): void {
    const seeds: Array<{
      id: string;
      name: string;
      region: ServerRegion;
      mapId: ServerMapId;
      gameMode: GameModeId;
      disasterIntensity: ServerMatchSettings['disasterIntensity'];
    }> = [
      {
        id: 'SRV-001',
        name: 'Twin-Dam Operations · Alpha',
        region: 'NA-East',
        mapId: 'twin_dam_valley',
        gameMode: 'free_operation',
        disasterIntensity: 'normal',
      },
      {
        id: 'SRV-002',
        name: 'Primary Gorge · Crisis Response',
        region: 'NA-East',
        mapId: 'primary_dam_gorge',
        gameMode: 'disaster_survival',
        disasterIntensity: 'high',
      },
      {
        id: 'SRV-003',
        name: 'Powerhouse & Level-330 · Bravo',
        region: 'EU-West',
        mapId: 'secondary_dam_powerhouse',
        gameMode: 'realistic_engineer',
        disasterIntensity: 'normal',
      },
      {
        id: 'SRV-004',
        name: 'Deep Lake & Hadal Expedition',
        region: 'US-West',
        mapId: 'deep_lake_hadal',
        gameMode: 'underwater_exploration',
        disasterIntensity: 'high',
      },
      {
        id: 'SRV-005',
        name: 'Coastal Surge · Cyclone Defense',
        region: 'AP-South',
        mapId: 'marine_ocean_barrier',
        gameMode: 'extreme_weather',
        disasterIntensity: 'extreme',
      },
    ];

    const now = Date.now();
    for (const s of seeds) {
      const mapDef = SERVER_MAPS.find((m) => m.id === s.mapId) || SERVER_MAPS[0];
      this.servers.set(s.id, {
        id: s.id,
        name: s.name,
        region: s.region,
        mapId: mapDef.id,
        mapName: mapDef.name,
        gameMode: s.gameMode,
        maxPlayers: MAX_SERVER_PLAYERS,
        isPrivate: false,
        passwordHash: null,
        passwordSalt: null,
        official: true,
        createdAt: now,
        lastActiveAt: now,
        hostPlayerId: null,
        hostName: 'Dedicated Match Host',
        matchPhase: 'waiting',
        countdownEndsAt: null,
        matchStartedAt: null,
        matchSettings: {
          minPlayersToStart: 1,
          countdownSec: 5,
          disasterIntensity: s.disasterIntensity,
          friendlyFire: false,
          roleSwapAllowed: true,
        },
        players: new Map(),
        clients: new Map(),
        shared: createInitialSharedState(),
        auditLog: [],
        revokedRoleSessions: new Set(),
      });
    }
  }

  public getInfrastructureInfo(): ServerInfrastructureInfo {
    return {
      mode: 'single_node_ws_cluster',
      authoritativeBackend: true,
      maxPlayersPerServer: MAX_SERVER_PLAYERS,
      multiRegionRoutingSimulated: false,
      deploymentNote:
        'Live authoritative Express + WebSocket host running on port 3000. Independent 14-player server sessions run in server memory; multi-region cloud scaling requires regional game hosts behind a shared Redis/SQL directory.',
    };
  }

  public computeStatus(srv: GameServerInstance): ServerStatus {
    if (srv.players.size >= MAX_SERVER_PLAYERS) return 'full';
    return srv.matchPhase;
  }

  public toPublicInfo(srv: GameServerInstance, now = Date.now()): PublicServerInfo {
    const playersPreview: ServerPlayerRosterEntry[] = Array.from(srv.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      spawnDam: p.spawnDam,
      ready: p.ready,
      isHost: srv.hostPlayerId === p.id,
      pingMs: p.pingMs,
      joinedAt: p.joinedAt,
      spawned: p.spawned,
      isAlive: p.isAlive,
    }));

    const countdownRemainingSec =
      srv.matchPhase === 'starting' && srv.countdownEndsAt
        ? Math.max(0, Math.ceil((srv.countdownEndsAt - now) / 1000))
        : null;

    return {
      id: srv.id,
      name: srv.name,
      region: srv.region,
      mapId: srv.mapId,
      mapName: srv.mapName,
      gameMode: srv.gameMode,
      playerCount: srv.players.size,
      maxPlayers: MAX_SERVER_PLAYERS,
      status: this.computeStatus(srv),
      isPrivate: srv.isPrivate,
      hostName: srv.hostName,
      hostPlayerId: srv.hostPlayerId,
      createdAt: srv.createdAt,
      official: srv.official,
      matchSettings: { ...srv.matchSettings },
      playersPreview,
      countdownRemainingSec,
    };
  }

  public listServers(filters?: {
    search?: string;
    region?: string;
    status?: string;
    hasSlots?: boolean;
  }): PublicServerInfo[] {
    const now = Date.now();
    const q = (filters?.search || '').trim().toLowerCase();
    const region = filters?.region && filters.region !== 'ALL' ? filters.region : null;
    const status = filters?.status && filters.status !== 'ALL' ? filters.status : null;
    const hasSlots = Boolean(filters?.hasSlots);

    const out: PublicServerInfo[] = [];
    for (const srv of this.servers.values()) {
      const info = this.toPublicInfo(srv, now);
      if (q && !info.id.toLowerCase().includes(q) && !info.name.toLowerCase().includes(q)) {
        continue;
      }
      if (region && info.region !== region) continue;
      if (status && info.status !== status) continue;
      if (hasSlots && info.playerCount >= MAX_SERVER_PLAYERS) continue;
      out.push(info);
    }

    // Official rooms first, then newest custom servers
    out.sort((a, b) => {
      if (a.official !== b.official) return a.official ? -1 : 1;
      return a.id.localeCompare(b.id);
    });
    return out;
  }

  public getTotalOnlinePlayers(): number {
    let total = 0;
    for (const srv of this.servers.values()) {
      total += srv.players.size;
    }
    return total;
  }

  public getServer(serverId: string): GameServerInstance | undefined {
    const clean = sanitizeServerId(serverId);
    return this.servers.get(clean);
  }

  public listRawServers(): GameServerInstance[] {
    return Array.from(this.servers.values());
  }

  public createServer(payload: CreateServerPayload): {
    ok: boolean;
    error?: string;
    server?: PublicServerInfo;
    accessTicket?: string;
  } {
    const cleanName = sanitizeServerName(payload.name);
    if (cleanName.length < 3) {
      return { ok: false, error: 'Server name must be at least 3 characters.' };
    }

    const isPrivate = Boolean(payload.isPrivate);
    const password = String(payload.password || '');
    if (isPrivate && password.trim().length < 3) {
      return { ok: false, error: 'Private servers require a password of at least 3 characters.' };
    }

    const region: ServerRegion = VALID_REGIONS.has(payload.region) ? payload.region : 'NA-East';
    const mapDef = SERVER_MAPS.find((m) => m.id === payload.mapId) || SERVER_MAPS[0];
    const gameMode: GameModeId = VALID_MODES.has(payload.gameMode)
      ? payload.gameMode
      : mapDef.defaultMode;
    const hostPlayerId = sanitizePlayerId(payload.hostPlayerId);
    const hostName = sanitizePlayerName(payload.hostName, hostPlayerId);

    const rawSettings = payload.matchSettings || {};
    const minPlayersToStart = Math.max(
      1,
      Math.min(MAX_SERVER_PLAYERS, Math.round(Number(rawSettings.minPlayersToStart) || 1))
    );
    const countdownSec = Math.max(
      3,
      Math.min(15, Math.round(Number(rawSettings.countdownSec) || 5))
    );
    const disasterIntensity =
      rawSettings.disasterIntensity === 'high' || rawSettings.disasterIntensity === 'extreme'
        ? rawSettings.disasterIntensity
        : 'normal';

    this.customSeq += 1;
    const id = `SRV-${String(this.customSeq).padStart(3, '0')}`;
    const now = Date.now();
    let passwordHash: string | null = null;
    let passwordSalt: string | null = null;
    if (isPrivate) {
      const hashed = hashPassword(password);
      passwordHash = hashed.hash;
      passwordSalt = hashed.salt;
    }

    const srv: GameServerInstance = {
      id,
      name: cleanName,
      region,
      mapId: mapDef.id,
      mapName: mapDef.name,
      gameMode,
      maxPlayers: MAX_SERVER_PLAYERS,
      isPrivate,
      passwordHash,
      passwordSalt,
      official: false,
      createdAt: now,
      lastActiveAt: now,
      hostPlayerId,
      hostName,
      matchPhase: 'waiting',
      countdownEndsAt: null,
      matchStartedAt: null,
      matchSettings: {
        minPlayersToStart,
        countdownSec,
        disasterIntensity,
        friendlyFire: Boolean(rawSettings.friendlyFire),
        roleSwapAllowed: rawSettings.roleSwapAllowed !== false,
      },
      players: new Map(),
      clients: new Map(),
      shared: createInitialSharedState(),
      auditLog: [],
      revokedRoleSessions: new Set(),
    };

    this.servers.set(id, srv);
    const accessTicket = this.issueAccessTicket(id, hostPlayerId);
    return { ok: true, server: this.toPublicInfo(srv, now), accessTicket };
  }

  public issueAccessTicket(serverId: string, playerId: string): string {
    const token = crypto.randomBytes(20).toString('hex');
    this.accessTickets.set(token, {
      serverId: sanitizeServerId(serverId),
      playerId: sanitizePlayerId(playerId),
      expiresAt: Date.now() + 120_000,
    });
    return token;
  }

  public validateAccessTicket(ticket: string | undefined, serverId: string, playerId: string): boolean {
    if (!ticket) return false;
    const rec = this.accessTickets.get(ticket);
    if (!rec) return false;
    if (Date.now() > rec.expiresAt) {
      this.accessTickets.delete(ticket);
      return false;
    }
    if (rec.serverId !== sanitizeServerId(serverId) || rec.playerId !== sanitizePlayerId(playerId)) {
      return false;
    }
    return true;
  }

  public verifyJoin(serverId: string, payload: VerifyJoinPayload): VerifyJoinResponse {
    const srv = this.getServer(serverId);
    if (!srv) {
      return {
        ok: false,
        errorCode: 'SERVER_NOT_FOUND',
        message: 'Server is offline or no longer exists.',
      };
    }

    const pid = sanitizePlayerId(payload.playerId);
    const existing = srv.players.get(pid);
    if (existing) {
      if (!payload.sessionToken || payload.sessionToken !== existing.sessionToken) {
        return {
          ok: false,
          errorCode: 'DUPLICATE_IDENTITY',
          message: 'A player with this identity is already connected to the server.',
        };
      }
    } else if (srv.players.size >= MAX_SERVER_PLAYERS) {
      return {
        ok: false,
        errorCode: 'SERVER_FULL',
        message: `Server ${srv.id} is full (${srv.players.size}/${MAX_SERVER_PLAYERS}).`,
        server: this.toPublicInfo(srv),
      };
    }

    if (srv.isPrivate && !existing) {
      const pw = String(payload.password || '');
      if (
        !pw ||
        !srv.passwordSalt ||
        !srv.passwordHash ||
        !verifyPassword(pw, srv.passwordSalt, srv.passwordHash)
      ) {
        return {
          ok: false,
          errorCode: 'INVALID_PASSWORD',
          message: 'Incorrect password for this private server.',
        };
      }
    }

    const accessTicket = this.issueAccessTicket(srv.id, pid);
    return {
      ok: true,
      server: this.toPublicInfo(srv),
      accessTicket,
    };
  }

  public quickJoin(req: QuickJoinRequest): VerifyJoinResponse {
    const pid = sanitizePlayerId(req.playerId);
    const preferredRegion =
      req.preferredRegion && req.preferredRegion !== 'ALL' && VALID_REGIONS.has(req.preferredRegion)
        ? req.preferredRegion
        : null;

    const candidates = Array.from(this.servers.values()).filter(
      (srv) => !srv.isPrivate && srv.players.size < MAX_SERVER_PLAYERS
    );

    if (candidates.length === 0) {
      return {
        ok: false,
        errorCode: 'SERVER_FULL',
        message: 'All public servers are currently full (14/14). Create a new server or try again shortly.',
      };
    }

    candidates.sort((a, b) => {
      // 1. Prefer matching region if requested
      if (preferredRegion) {
        const aReg = a.region === preferredRegion ? 0 : 1;
        const bReg = b.region === preferredRegion ? 0 : 1;
        if (aReg !== bReg) return aReg - bReg;
      }
      // 2. Prefer waiting/starting servers with at least 1 active human player (to populate lobbies)
      const aActiveWaiting = a.matchPhase !== 'in_progress' && a.players.size > 0 ? 0 : 1;
      const bActiveWaiting = b.matchPhase !== 'in_progress' && b.players.size > 0 ? 0 : 1;
      if (aActiveWaiting !== bActiveWaiting) return aActiveWaiting - bActiveWaiting;
      // 3. Prefer waiting over in_progress
      const phaseRank = (p: GameServerInstance['matchPhase']) =>
        p === 'waiting' ? 0 : p === 'starting' ? 1 : 2;
      const pr = phaseRank(a.matchPhase) - phaseRank(b.matchPhase);
      if (pr !== 0) return pr;
      // 4. Prefer servers with more open human activity without hitting full
      if (a.players.size !== b.players.size) return b.players.size - a.players.size;
      return a.id.localeCompare(b.id);
    });

    const chosen = candidates[0];
    const accessTicket = this.issueAccessTicket(chosen.id, pid);
    return {
      ok: true,
      server: this.toPublicInfo(chosen),
      accessTicket,
    };
  }

  public joinPlayer(
    serverId: string,
    ws: WebSocket | null,
    input: {
      playerId: string;
      sessionToken: string;
      accessTicket?: string;
      name?: string;
      role?: string;
      spawnDam?: string;
      x?: number;
      y?: number;
      z?: number;
      yaw?: number;
      tool?: string;
      health?: number;
      maxHealth?: number;
      isAlive?: boolean;
      isSwimming?: boolean;
      pingMs?: number;
    }
  ): {
    ok: boolean;
    code?: string;
    message?: string;
    server?: GameServerInstance;
    player?: PlayerNetState;
    reconnected?: boolean;
    previousSocket?: WebSocket;
  } {
    const srv = this.getServer(serverId);
    if (!srv) {
      return { ok: false, code: 'SERVER_NOT_FOUND', message: 'Selected server is offline or unavailable.' };
    }

    const pid = sanitizePlayerId(input.playerId);
    const sessionToken = String(input.sessionToken || '').slice(0, 80);
    if (!sessionToken) {
      return { ok: false, code: 'INVALID_SESSION', message: 'Missing client session identity.' };
    }

    const existing = srv.players.get(pid);
    if (existing) {
      if (existing.sessionToken !== sessionToken) {
        return {
          ok: false,
          code: 'DUPLICATE_IDENTITY',
          message: 'Duplicate player identity detected on this server.',
        };
      }
      // Clean rebind of same authenticated session
      const previousSocket = srv.clients.get(pid);
      existing.lastSeen = Date.now();
      if (ws) srv.clients.set(pid, ws);
      srv.lastActiveAt = Date.now();
      return { ok: true, server: srv, player: existing, reconnected: true, previousSocket };
    }

    // Strict 14-player human capacity gate
    if (srv.players.size >= MAX_SERVER_PLAYERS) {
      return {
        ok: false,
        code: 'SERVER_FULL',
        message: `Server ${srv.id} is at maximum capacity (${MAX_SERVER_PLAYERS}/${MAX_SERVER_PLAYERS}).`,
      };
    }

    // Private server enforcement: require valid server-issued access ticket
    if (srv.isPrivate && !this.validateAccessTicket(input.accessTicket, srv.id, pid)) {
      return {
        ok: false,
        code: 'AUTH_REQUIRED',
        message: 'Private server password verification required before joining.',
      };
    }

    const role: TeamRole = VALID_ROLES.has(input.role as TeamRole)
      ? (input.role as TeamRole)
      : 'engineer';
    const spawnDam: DamSpawnTarget = input.spawnDam === 'dam1' ? 'dam1' : 'dam2';
    const now = Date.now();

    const roleSessionId = `rs_${crypto.randomBytes(10).toString('hex')}`;
    const player: PlayerNetState = {
      id: pid,
      sessionToken,
      roleSessionId,
      roleAssignedAt: now,
      name: sanitizePlayerName(input.name, pid),
      role,
      spawnDam,
      ready: false,
      joinedAt: now,
      pingMs: Math.max(1, Math.min(999, Math.round(Number(input.pingMs) || 18))),
      spawned: srv.matchPhase === 'in_progress',
      x: Number.isFinite(Number(input.x)) ? Number(input.x) : -18,
      y: Number.isFinite(Number(input.y)) ? Number(input.y) : 8,
      z: Number.isFinite(Number(input.z)) ? Number(input.z) : -14,
      yaw: Number.isFinite(Number(input.yaw)) ? Number(input.yaw) : 0,
      tool: String(input.tool || 'wrench').slice(0, 24),
      health: Number.isFinite(Number(input.health)) ? Number(input.health) : 100,
      maxHealth: Number.isFinite(Number(input.maxHealth)) ? Number(input.maxHealth) : 100,
      isAlive: input.isAlive !== false,
      isSwimming: Boolean(input.isSwimming),
      lastSeen: now,
    };

    // Ensure player is not registered in another active room simultaneously
    for (const other of this.servers.values()) {
      if (other.id !== srv.id && other.players.has(pid)) {
        this.removePlayer(other.id, pid);
      }
    }

    srv.players.set(pid, player);
    if (ws) srv.clients.set(pid, ws);
    srv.lastActiveAt = now;

    if (!srv.hostPlayerId || !srv.players.has(srv.hostPlayerId)) {
      srv.hostPlayerId = pid;
      srv.hostName = player.name;
    }

    this.recordAuditEvent(srv.id, {
      actorId: pid,
      role: player.role,
      sessionId: player.roleSessionId,
      action: 'session_join',
      category: 'session',
      outcome: 'info',
      detail: `${player.name} joined as ${player.role} (tablet v${TABLET_SYSTEM_VERSION}).`,
    });

    return { ok: true, server: srv, player, reconnected: false };
  }

  public removePlayer(serverId: string, playerId: string): { removed: boolean; server?: GameServerInstance } {
    const srv = this.getServer(serverId);
    if (!srv) return { removed: false };
    const existed = srv.players.delete(playerId);
    srv.clients.delete(playerId);
    if (!existed) return { removed: false, server: srv };

    srv.lastActiveAt = Date.now();
    if (srv.hostPlayerId === playerId) {
      const nextHost = srv.players.values().next().value as PlayerNetState | undefined;
      if (nextHost) {
        srv.hostPlayerId = nextHost.id;
        srv.hostName = nextHost.name;
      } else {
        srv.hostPlayerId = srv.official ? null : srv.hostPlayerId;
        srv.hostName = srv.official ? 'Dedicated Match Host' : srv.hostName;
      }
    }

    // If all humans left an in-progress/starting official server, reset it back to clean waiting state
    if (srv.players.size === 0) {
      srv.matchPhase = 'waiting';
      srv.countdownEndsAt = null;
      srv.matchStartedAt = null;
      srv.shared = createInitialSharedState();
    }

    return { removed: true, server: srv };
  }

  public setPlayerReady(serverId: string, playerId: string, ready: boolean): GameServerInstance | undefined {
    const srv = this.getServer(serverId);
    if (!srv) return undefined;
    const p = srv.players.get(playerId);
    if (!p) return undefined;
    p.ready = ready;
    p.lastSeen = Date.now();
    return srv;
  }

  public updatePlayerWaitingRole(
    serverId: string,
    playerId: string,
    role: string,
    spawnDam: string,
    name?: string
  ): {
    server?: GameServerInstance;
    player?: PlayerNetState;
    previousSessionId?: string;
    roleChanged: boolean;
  } {
    const srv = this.getServer(serverId);
    if (!srv) return { roleChanged: false };
    const p = srv.players.get(playerId);
    if (!p) return { server: srv, roleChanged: false };

    let roleChanged = false;
    let previousSessionId: string | undefined;
    if (srv.matchSettings.roleSwapAllowed || srv.matchPhase === 'waiting') {
      if (VALID_ROLES.has(role as TeamRole) && role !== p.role) {
        previousSessionId = p.roleSessionId;
        srv.revokedRoleSessions.add(previousSessionId);
        const prevRole = p.role;
        p.role = role as TeamRole;
        p.roleSessionId = `rs_${crypto.randomBytes(10).toString('hex')}`;
        p.roleAssignedAt = Date.now();
        roleChanged = true;
        this.recordAuditEvent(srv.id, {
          actorId: p.id,
          role: p.role,
          sessionId: p.roleSessionId,
          action: 'role_transition',
          category: 'session',
          outcome: 'info',
          detail: `${prevRole} -> ${p.role} (previous session revoked).`,
        });
      }
      p.spawnDam = spawnDam === 'dam1' ? 'dam1' : 'dam2';
    }
    if (name) {
      p.name = sanitizePlayerName(name, p.id);
      if (srv.hostPlayerId === p.id) srv.hostName = p.name;
    }
    p.lastSeen = Date.now();
    return { server: srv, player: p, previousSessionId, roleChanged };
  }

  public recordAuditEvent(
    serverId: string,
    entry: Omit<ServerTabletAuditEntry, 'id' | 'timestamp' | 'source'>
  ): ServerTabletAuditEntry | null {
    const srv = this.getServer(serverId);
    if (!srv) return null;
    const record: ServerTabletAuditEntry = {
      id: `saud_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      timestamp: Date.now(),
      role: entry.role,
      sessionId: entry.sessionId.slice(0, 64),
      actorId: entry.actorId.slice(0, 32),
      action: entry.action.slice(0, 64),
      category: entry.category,
      outcome: entry.outcome,
      detail: entry.detail.replace(/token=[^&\s]+/gi, 'token=[redacted]').slice(0, 200),
      source: 'server',
    };
    srv.auditLog.unshift(record);
    if (srv.auditLog.length > 200) {
      srv.auditLog.length = 200;
    }
    return record;
  }

  public getScopedAuditLog(serverId: string, requesterId: string): ServerTabletAuditEntry[] {
    const srv = this.getServer(serverId);
    if (!srv) return [];
    const player = srv.players.get(requesterId);
    if (!player) return [];
    if (hasPermission(player.role, 'audit.all')) {
      return srv.auditLog.slice(0, 120);
    }
    return srv.auditLog
      .filter((e) => e.actorId === player.id || e.role === player.role)
      .slice(0, 80);
  }

  public validateAndAuthorizeCommand(
    serverId: string,
    playerId: string,
    action: string,
    targetIdx?: number,
    extraValue?: unknown,
    clientRoleSessionId?: string
  ): CommandValidationResult & { role?: TeamRole; roleSessionId?: string } {
    const srv = this.getServer(serverId);
    if (!srv) {
      return { allowed: false, code: 'INVALID_SESSION', reason: 'Server room not found.' };
    }
    const player = srv.players.get(playerId);
    if (!player) {
      return { allowed: false, code: 'INVALID_SESSION', reason: 'Player session not found.' };
    }
    const sessionValid =
      !srv.revokedRoleSessions.has(player.roleSessionId) &&
      (!clientRoleSessionId ||
        (clientRoleSessionId === player.roleSessionId &&
          !srv.revokedRoleSessions.has(clientRoleSessionId)));
    const scadaJammed = Date.now() < srv.shared.scadaHack.gatesJammedUntil;

    const result = validateTabletCommand({
      role: player.role,
      sessionValid,
      action,
      scadaJammed,
      targetIdx,
      extraValue,
    });

    this.recordAuditEvent(srv.id, {
      actorId: player.id,
      role: player.role,
      sessionId: player.roleSessionId,
      action: String(action || 'unknown'),
      category: result.allowed ? 'command' : 'security',
      outcome: result.allowed ? 'allowed' : 'denied',
      detail: result.allowed
        ? `Authorized ${action} for ${getRoleTabletProfile(player.role).shortLabel}.`
        : result.reason,
    });

    return { ...result, role: player.role, roleSessionId: player.roleSessionId };
  }

  public buildRoleSessionPayload(player: PlayerNetState) {
    const profile = getRoleTabletProfile(player.role);
    return {
      role: player.role,
      roleSessionId: player.roleSessionId,
      roleAssignedAt: player.roleAssignedAt,
      tabletVersion: TABLET_SYSTEM_VERSION,
      permissions: profile.permissions,
      allowedScreens: profile.allowedScreens,
    };
  }

  public startMatchCountdown(
    serverId: string,
    requesterId: string
  ): { ok: boolean; error?: string; server?: GameServerInstance } {
    const srv = this.getServer(serverId);
    if (!srv) return { ok: false, error: 'Server not found.' };
    if (srv.hostPlayerId !== requesterId) {
      return { ok: false, error: 'Only the server host can start the match.' };
    }
    if (srv.players.size < srv.matchSettings.minPlayersToStart) {
      return {
        ok: false,
        error: `Need at least ${srv.matchSettings.minPlayersToStart} connected player(s) to start.`,
      };
    }
    if (srv.matchPhase === 'waiting') {
      srv.matchPhase = 'starting';
      srv.countdownEndsAt = Date.now() + srv.matchSettings.countdownSec * 1000;
    }
    return { ok: true, server: srv };
  }

  public tick(now = Date.now()): {
    startedServers: GameServerInstance[];
    timedOutPlayers: Array<{ serverId: string; playerId: string }>;
    removedCustomServers: string[];
    scadaBreachedServers: GameServerInstance[];
  } {
    const startedServers: GameServerInstance[] = [];
    const timedOutPlayers: Array<{ serverId: string; playerId: string }> = [];
    const removedCustomServers: string[] = [];
    const scadaBreachedServers: GameServerInstance[] = [];

    // Purge expired access tickets
    for (const [token, rec] of this.accessTickets.entries()) {
      if (now > rec.expiresAt) this.accessTickets.delete(token);
    }

    for (const srv of this.servers.values()) {
      // Starting countdown completion -> transition to in_progress & spawn all connected humans
      if (srv.matchPhase === 'starting' && srv.countdownEndsAt && now >= srv.countdownEndsAt) {
        srv.matchPhase = 'in_progress';
        srv.countdownEndsAt = null;
        srv.matchStartedAt = now;
        for (const p of srv.players.values()) {
          p.spawned = true;
        }
        startedServers.push(srv);
      }

      // Authoritative SCADA breach timer per room
      if (srv.shared.scadaHack.active && now >= srv.shared.scadaHack.endsAt) {
        srv.shared.scadaHack.active = false;
        srv.shared.scadaHack.attackerId = null;
        srv.shared.scadaHack.gatesJammedUntil = now + 22000;
        srv.shared.scadaHack.cooldownUntil = now + 30000;
        scadaBreachedServers.push(srv);
      }

      // Authoritative Blood Moon world clock (never resets at 24-hour milestone)
      const bm = srv.shared.bloodMoon;
      if (bm) {
        const dtSec = Math.max(0, Math.min(5, (now - bm.lastTickMs) / 1000));
        bm.totalElapsedMinutes += dtSec * bm.timeScale;
        bm.lastTickMs = now;
      }

      // Stale connection sweep (25s)
      for (const [pid, pl] of srv.players.entries()) {
        if (now - pl.lastSeen > 25000) {
          this.removePlayer(srv.id, pid);
          timedOutPlayers.push({ serverId: srv.id, playerId: pid });
        }
      }

      // Expire empty custom servers after 10 minutes idle
      if (!srv.official && srv.players.size === 0 && now - srv.lastActiveAt > 600_000) {
        this.servers.delete(srv.id);
        removedCustomServers.push(srv.id);
      }
    }

    return { startedServers, timedOutPlayers, removedCustomServers, scadaBreachedServers };
  }
}
