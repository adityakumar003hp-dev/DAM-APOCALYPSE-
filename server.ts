import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  AuthoritativeServerRegistry,
  sanitizeServerId,
  type GameServerInstance,
} from './src/game/serverRegistry.ts';
import {
  TABLET_SCHEMA_VERSION,
  TABLET_SYSTEM_VERSION,
  hasPermission,
} from './src/game/tabletPermissions.ts';
import { DamAuthStore } from './server/authStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const registry = new AuthoritativeServerRegistry(true);
const authStore = new DamAuthStore({ persistToDisk: true });
const lobbyWatchers = new Set<WebSocket>();

const AUTH_COOKIE_NAME = 'dd2_session';

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  const parts = header.split(';');
  for (let i = 0; i < parts.length; i++) {
    const idx = parts[i].indexOf('=');
    if (idx <= 0) continue;
    const key = parts[i].slice(0, idx).trim();
    const val = parts[i].slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function extractAuthToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[AUTH_COOKIE_NAME] || null;
}

function setSessionCookie(res: express.Response, token: string, expiresAtIso: string): void {
  const maxAgeSec = Math.max(60, Math.floor((Date.parse(expiresAtIso) - Date.now()) / 1000));
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`
  );
}

function clearSessionCookie(res: express.Response): void {
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE_NAME}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`
  );
}

function isTrustedAuthRequest(req: express.Request): boolean {
  if (req.headers['x-requested-with'] === 'DamDisaster2Client') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return true;
    } catch {
      return false;
    }
  }
  // Requests without cookies (e.g. non-browser API tests) are permitted if Bearer token is used
  return !req.headers.cookie;
}

function broadcastToRoom(
  srv: GameServerInstance,
  payload: unknown,
  exceptPlayerId?: string
): void {
  const raw = JSON.stringify(payload);
  for (const [pid, ws] of srv.clients.entries()) {
    if (exceptPlayerId && pid === exceptPlayerId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    }
  }
}

function broadcastRoomRoster(srv: GameServerInstance): void {
  const info = registry.toPublicInfo(srv);
  broadcastToRoom(srv, {
    type: 'lobby:room_state',
    server: info,
    serverTime: Date.now(),
  });
}

function broadcastLobbyServers(): void {
  if (lobbyWatchers.size === 0) return;
  const payload = JSON.stringify({
    type: 'lobby:servers',
    servers: registry.listServers(),
    totalOnlinePlayers: registry.getTotalOnlinePlayers(),
    serverTime: Date.now(),
  });
  for (const ws of lobbyWatchers) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const servers = registry.listServers();
    res.json({
      ok: true,
      serverCount: servers.length,
      totalOnlinePlayers: registry.getTotalOnlinePlayers(),
      infrastructure: registry.getInfrastructureInfo(),
      rooms: servers.map((s) => ({
        roomId: s.id,
        name: s.name,
        players: s.playerCount,
        maxPlayers: s.maxPlayers,
        status: s.status,
      })),
    });
  });

  app.get('/api/ping', (_req, res) => {
    res.json({ ok: true, serverTime: Date.now() });
  });

  app.get('/api/servers', (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const hasSlots = req.query.hasSlots === 'true' || req.query.hasSlots === '1';

    res.json({
      ok: true,
      servers: registry.listServers({ search, region, status, hasSlots }),
      totalOnlinePlayers: registry.getTotalOnlinePlayers(),
      serverTime: Date.now(),
      infrastructure: registry.getInfrastructureInfo(),
    });
  });

  app.get('/api/servers/:id', (req, res) => {
    const srv = registry.getServer(req.params.id);
    if (!srv) {
      res.status(404).json({ ok: false, error: 'Server not found.' });
      return;
    }
    res.json({
      ok: true,
      server: registry.toPublicInfo(srv),
      serverTime: Date.now(),
    });
  });

  app.post('/api/servers', (req, res) => {
    const result = registry.createServer(req.body || {});
    if (!result.ok || !result.server) {
      res.status(400).json({ ok: false, error: result.error || 'Failed to create server.' });
      return;
    }
    broadcastLobbyServers();
    res.status(201).json({
      ok: true,
      server: result.server,
      accessTicket: result.accessTicket,
    });
  });

  app.post('/api/servers/:id/verify', (req, res) => {
    const body = (req.body || {}) as {
      playerId?: string;
      password?: string;
      sessionToken?: string;
    };
    const result = registry.verifyJoin(req.params.id, {
      playerId: String(body.playerId || ''),
      password: typeof body.password === 'string' ? body.password : undefined,
      sessionToken: typeof body.sessionToken === 'string' ? body.sessionToken : undefined,
    });
    if (!result.ok) {
      const statusCode =
        result.errorCode === 'SERVER_NOT_FOUND'
          ? 404
          : result.errorCode === 'INVALID_PASSWORD'
          ? 403
          : 409;
      res.status(statusCode).json(result);
      return;
    }
    res.json(result);
  });

  app.post('/api/matchmaking/quick-join', (req, res) => {
    const body = (req.body || {}) as { playerId?: string; preferredRegion?: string };
    const result = registry.quickJoin({
      playerId: String(body.playerId || ''),
      preferredRegion: body.preferredRegion as never,
    });
    if (!result.ok) {
      res.status(409).json(result);
      return;
    }
    res.json(result);
  });

  // =========================================================
  // AUTHENTICATION & ISOLATED PLAYER PROFILE ROUTES
  // =========================================================
  app.get('/api/auth/session', (req, res) => {
    const token = extractAuthToken(req);
    const account = authStore.getAccountByToken(token);
    if (!account) {
      res.status(401).json({ ok: false, error: 'No active session.' });
      return;
    }
    res.json({ ok: true, account });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const result = authStore.register(req.body || {});
    if (!result.ok || !result.account || !result.token || !result.expiresAt) {
      res.status(400).json({ ok: false, error: result.error || 'Registration failed.' });
      return;
    }
    setSessionCookie(res, result.token, result.expiresAt);
    res.status(201).json({
      ok: true,
      account: result.account,
      token: result.token,
      expiresAt: result.expiresAt,
      recoveryCode: result.recoveryCode,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const result = authStore.login(req.body || {});
    if (!result.ok || !result.account || !result.token || !result.expiresAt) {
      res.status(401).json({ ok: false, error: result.error || 'Invalid credentials.' });
      return;
    }
    setSessionCookie(res, result.token, result.expiresAt);
    res.json({
      ok: true,
      account: result.account,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.post('/api/auth/guest', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const result = authStore.createGuestSession(req.body || {});
    setSessionCookie(res, result.token, result.expiresAt);
    res.status(201).json({
      ok: true,
      account: result.account,
      token: result.token,
      expiresAt: result.expiresAt,
    });
  });

  app.post('/api/auth/upgrade-guest', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const token = extractAuthToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    const result = authStore.upgradeGuest(token, req.body || {});
    if (!result.ok || !result.account || !result.token || !result.expiresAt) {
      res.status(400).json({ ok: false, error: result.error || 'Guest upgrade failed.' });
      return;
    }
    setSessionCookie(res, result.token, result.expiresAt);
    res.json({
      ok: true,
      account: result.account,
      token: result.token,
      expiresAt: result.expiresAt,
      recoveryCode: result.recoveryCode,
    });
  });

  app.post('/api/auth/recover/reset', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const result = authStore.resetPasswordWithRecoveryCode(req.body || {});
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error || 'Password reset failed.' });
      return;
    }
    clearSessionCookie(res);
    res.json({ ok: true, newRecoveryCode: result.newRecoveryCode });
  });

  app.post('/api/auth/recovery-code/regenerate', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const token = extractAuthToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    const result = authStore.regenerateRecoveryCode(token);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error || 'Failed to rotate recovery code.' });
      return;
    }
    res.json({ ok: true, recoveryCode: result.recoveryCode });
  });

  app.put('/api/auth/profile', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const token = extractAuthToken(req);
    if (!token) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    const result = authStore.updateProfile(token, req.body || {});
    if (!result.ok || !result.account) {
      res.status(401).json({ ok: false, error: result.error || 'Unable to update profile.' });
      return;
    }
    res.json({ ok: true, account: result.account });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isTrustedAuthRequest(req)) {
      res.status(403).json({ ok: false, error: 'Untrusted request origin.' });
      return;
    }
    const token = extractAuthToken(req);
    authStore.revokeSession(token);
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/tablet/manifest', (_req, res) => {
    res.json({
      ok: true,
      tabletVersion: TABLET_SYSTEM_VERSION,
      schemaVersion: TABLET_SCHEMA_VERSION,
      compatibleMinMajor: 2,
      serverTime: Date.now(),
    });
  });

  app.get('/api/tablet/audit', (req, res) => {
    const roomId = sanitizeServerId(String(req.query.room || ''));
    const playerId = String(req.query.playerId || '').trim();
    const sessionToken = String(req.headers['x-session-token'] || '').trim();
    if (!roomId || !playerId || !sessionToken) {
      res.status(401).json({ ok: false, error: 'Missing room, player identity, or session token.' });
      return;
    }
    const srv = registry.getServer(roomId);
    const player = srv?.players.get(playerId);
    if (!srv || !player || player.sessionToken !== sessionToken) {
      res.status(403).json({ ok: false, error: 'Unauthorized audit request.' });
      return;
    }
    const entries = registry.getScopedAuditLog(roomId, playerId);
    res.json({
      ok: true,
      role: player.role,
      scope: hasPermission(player.role, 'audit.all') ? 'all' : 'role',
      entries,
      serverTime: Date.now(),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request, url);
    });
  });

  wss.on('connection', (ws: WebSocket, _request: http.IncomingMessage, url: URL) => {
    const mode = url.searchParams.get('mode');
    if (mode === 'lobby') {
      lobbyWatchers.add(ws);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'lobby:servers',
            servers: registry.listServers(),
            totalOnlinePlayers: registry.getTotalOnlinePlayers(),
            serverTime: Date.now(),
          })
        );
      }
      ws.on('message', (data) => {
        try {
          const msg = JSON.parse(String(data)) as Record<string, unknown>;
          if (msg.type === 'ping' && ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'pong',
                clientTime: Number(msg.clientTime) || Date.now(),
                serverTime: Date.now(),
              })
            );
          } else if (msg.type === 'refresh' && ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'lobby:servers',
                servers: registry.listServers(),
                totalOnlinePlayers: registry.getTotalOnlinePlayers(),
                serverTime: Date.now(),
              })
            );
          }
        } catch {
          // ignore malformed frame
        }
      });
      ws.on('close', () => {
        lobbyWatchers.delete(ws);
      });
      return;
    }

    const roomId = sanitizeServerId(url.searchParams.get('room'));
    let currentPlayerId = '';
    let joinedServerId = '';

    ws.on('message', (data) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      const now = Date.now();

      if (type === 'join') {
        if (currentPlayerId) {
          // Prevent duplicate join/spawn from same socket
          return;
        }
        const res = registry.joinPlayer(roomId, ws, {
          playerId: String(msg.playerId || ''),
          sessionToken: String(msg.sessionToken || ''),
          accessTicket: typeof msg.accessTicket === 'string' ? msg.accessTicket : undefined,
          name: typeof msg.name === 'string' ? msg.name : undefined,
          role: typeof msg.role === 'string' ? msg.role : undefined,
          spawnDam: typeof msg.spawnDam === 'string' ? msg.spawnDam : undefined,
          x: Number(msg.x),
          y: Number(msg.y),
          z: Number(msg.z),
          yaw: Number(msg.yaw),
          tool: typeof msg.tool === 'string' ? msg.tool : undefined,
          health: Number(msg.health),
          maxHealth: Number(msg.maxHealth),
          isAlive: msg.isAlive !== false,
          isSwimming: Boolean(msg.isSwimming),
          pingMs: Number(msg.pingMs),
        });

        if (!res.ok || !res.server || !res.player) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'join:rejected',
                code: res.code || 'JOIN_REJECTED',
                message: res.message || 'Unable to join server.',
              })
            );
          }
          ws.close(4000, res.code || 'JOIN_REJECTED');
          return;
        }

        if (res.previousSocket && res.previousSocket !== ws) {
          try {
            res.previousSocket.close(4001, 'REPLACED_BY_RECONNECT');
          } catch {
            // ignore
          }
        }

        currentPlayerId = res.player.id;
        joinedServerId = res.server.id;
        const srv = res.server;
        const publicInfo = registry.toPublicInfo(srv, now);

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'room:sync',
              roomId: srv.id,
              playerId: currentPlayerId,
              players: Array.from(srv.players.values()).map((p) => ({
                id: p.id,
                name: p.name,
                role: p.role,
                spawnDam: p.spawnDam,
                ready: p.ready,
                pingMs: p.pingMs,
                spawned: p.spawned,
                x: p.x,
                y: p.y,
                z: p.z,
                yaw: p.yaw,
                tool: p.tool,
                health: p.health,
                maxHealth: p.maxHealth,
                isAlive: p.isAlive,
                isSwimming: p.isSwimming,
              })),
              shared: srv.shared,
              server: publicInfo,
              roleSession: registry.buildRoleSessionPayload(res.player),
              auditLog: registry.getScopedAuditLog(srv.id, currentPlayerId),
              serverTime: now,
            })
          );
        }

        broadcastToRoom(
          srv,
          {
            type: 'player:joined',
            player: {
              id: res.player.id,
              name: res.player.name,
              role: res.player.role,
              spawnDam: res.player.spawnDam,
              ready: res.player.ready,
              pingMs: res.player.pingMs,
              spawned: res.player.spawned,
              x: res.player.x,
              y: res.player.y,
              z: res.player.z,
              yaw: res.player.yaw,
              tool: res.player.tool,
              health: res.player.health,
              maxHealth: res.player.maxHealth,
              isAlive: res.player.isAlive,
              isSwimming: res.player.isSwimming,
            },
          },
          currentPlayerId
        );
        broadcastRoomRoster(srv);
        broadcastLobbyServers();
        return;
      }

      if (!currentPlayerId || !joinedServerId) return;
      const srv = registry.getServer(joinedServerId);
      if (!srv) return;
      const existing = srv.players.get(currentPlayerId);
      if (!existing) return;
      existing.lastSeen = now;
      srv.lastActiveAt = now;

      if (type === 'leave') {
        registry.removePlayer(srv.id, currentPlayerId);
        currentPlayerId = '';
        broadcastToRoom(srv, { type: 'player:left', playerId: existing.id });
        broadcastRoomRoster(srv);
        broadcastLobbyServers();
        ws.close(1000, 'LEFT_SERVER');
        return;
      }

      if (type === 'player_ready') {
        registry.setPlayerReady(srv.id, currentPlayerId, Boolean(msg.ready));
        broadcastRoomRoster(srv);
        broadcastLobbyServers();
        return;
      }

      if (type === 'player_role') {
        const res = registry.updatePlayerWaitingRole(
          srv.id,
          currentPlayerId,
          String(msg.role || existing.role),
          String(msg.spawnDam || existing.spawnDam),
          typeof msg.name === 'string' ? msg.name : undefined
        );
        if (res.player && ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'tablet:role_session',
              roleSession: registry.buildRoleSessionPayload(res.player),
              previousSessionId: res.previousSessionId,
              roleChanged: res.roleChanged,
              auditLog: registry.getScopedAuditLog(srv.id, currentPlayerId),
              serverTime: now,
            })
          );
        }
        broadcastRoomRoster(srv);
        broadcastLobbyServers();
        return;
      }

      if (type === 'tablet:sync_request') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'tablet:sync',
              roleSession: registry.buildRoleSessionPayload(existing),
              shared: srv.shared,
              auditLog: registry.getScopedAuditLog(srv.id, currentPlayerId),
              tabletVersion: TABLET_SYSTEM_VERSION,
              serverTime: now,
            })
          );
        }
        return;
      }

      if (type === 'start_match') {
        const res = registry.startMatchCountdown(srv.id, currentPlayerId);
        if (!res.ok) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'match:error', message: res.error || 'Cannot start match.' }));
          }
          return;
        }
        broadcastToRoom(srv, {
          type: 'match:countdown',
          server: registry.toPublicInfo(srv, now),
          countdownEndsAt: srv.countdownEndsAt,
          serverTime: now,
        });
        broadcastLobbyServers();
        return;
      }

      if (type === 'move') {
        existing.x = Number.isFinite(Number(msg.x)) ? Number(msg.x) : existing.x;
        existing.y = Number.isFinite(Number(msg.y)) ? Number(msg.y) : existing.y;
        existing.z = Number.isFinite(Number(msg.z)) ? Number(msg.z) : existing.z;
        existing.yaw = Number.isFinite(Number(msg.yaw)) ? Number(msg.yaw) : existing.yaw;
        // Security: Never trust client-supplied role on movement packets.
        existing.tool = String(msg.tool || existing.tool).slice(0, 24);
        existing.health = Number.isFinite(Number(msg.health)) ? Number(msg.health) : existing.health;
        existing.maxHealth = Number.isFinite(Number(msg.maxHealth))
          ? Number(msg.maxHealth)
          : existing.maxHealth;
        existing.isAlive = msg.isAlive !== false;
        existing.isSwimming = Boolean(msg.isSwimming);
        existing.spawned = true;

        broadcastToRoom(
          srv,
          {
            type: 'player:moved',
            player: {
              id: existing.id,
              name: existing.name,
              role: existing.role,
              x: existing.x,
              y: existing.y,
              z: existing.z,
              yaw: existing.yaw,
              tool: existing.tool,
              health: existing.health,
              maxHealth: existing.maxHealth,
              isAlive: existing.isAlive,
              isSwimming: existing.isSwimming,
            },
          },
          currentPlayerId
        );
      } else if (type === 'dam_action') {
        const commandId = typeof msg.commandId === 'string' ? msg.commandId.slice(0, 64) : '';
        const action = String(msg.action || '');
        const idx = msg.targetIdx !== undefined ? Number(msg.targetIdx) : 0;
        const val = msg.extraValue;
        const clientRoleSessionId =
          typeof msg.roleSessionId === 'string' ? msg.roleSessionId.slice(0, 64) : undefined;

        const auth = registry.validateAndAuthorizeCommand(
          srv.id,
          currentPlayerId,
          action,
          idx,
          val,
          clientRoleSessionId
        );

        if (!auth.allowed) {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'tablet:command_result',
                commandId,
                ok: false,
                code: auth.code,
                reason: auth.reason,
                action,
                serverTime: now,
              })
            );
          }
          return;
        }

        if (action === 'toggle_turbine' && idx >= 0 && idx < 5) {
          srv.shared.turbinesActive[idx] = Boolean(val ?? !srv.shared.turbinesActive[idx]);
        } else if (action === 'primary_turbine_toggle' && idx >= 0 && idx < 5) {
          srv.shared.primaryTurbinesActive[idx] = Boolean(
            val ?? !srv.shared.primaryTurbinesActive[idx]
          );
        } else if (action === 'emv_set' && idx >= 0 && idx < 4) {
          srv.shared.emvOpenings[idx] = Math.max(0, Math.min(100, Number(val) || 0));
        } else if (action === 'primary_gate_set' && idx >= 0 && idx < 5) {
          srv.shared.primaryGateOpenings[idx] = Math.max(0, Math.min(100, Number(val) || 0));
        }

        if (ws.readyState === WebSocket.OPEN && commandId) {
          ws.send(
            JSON.stringify({
              type: 'tablet:command_result',
              commandId,
              ok: true,
              code: 'OK',
              reason: 'Authorized.',
              action,
              serverTime: now,
            })
          );
        }

        broadcastToRoom(
          srv,
          {
            type: 'dam:action',
            actorId: currentPlayerId,
            action,
            targetIdx: idx,
            extraValue: val,
            shared: srv.shared,
          },
          currentPlayerId
        );
      } else if (type === 'tablet:command_batch') {
        const commands = Array.isArray(msg.commands) ? msg.commands.slice(0, 25) : [];
        const results: Array<{
          commandId: string;
          ok: boolean;
          code: string;
          reason: string;
          action: string;
        }> = [];
        for (const raw of commands) {
          if (!raw || typeof raw !== 'object') continue;
          const item = raw as Record<string, unknown>;
          const commandId = typeof item.commandId === 'string' ? item.commandId.slice(0, 64) : '';
          const action = String(item.action || '');
          const idx = item.targetIdx !== undefined ? Number(item.targetIdx) : 0;
          const val = item.extraValue;
          const clientRoleSessionId =
            typeof item.roleSessionId === 'string' ? item.roleSessionId.slice(0, 64) : undefined;
          const auth = registry.validateAndAuthorizeCommand(
            srv.id,
            currentPlayerId,
            action,
            idx,
            val,
            clientRoleSessionId
          );
          if (auth.allowed) {
            if (action === 'toggle_turbine' && idx >= 0 && idx < 5) {
              srv.shared.turbinesActive[idx] = Boolean(val ?? !srv.shared.turbinesActive[idx]);
            } else if (action === 'primary_turbine_toggle' && idx >= 0 && idx < 5) {
              srv.shared.primaryTurbinesActive[idx] = Boolean(
                val ?? !srv.shared.primaryTurbinesActive[idx]
              );
            } else if (action === 'emv_set' && idx >= 0 && idx < 4) {
              srv.shared.emvOpenings[idx] = Math.max(0, Math.min(100, Number(val) || 0));
            } else if (action === 'primary_gate_set' && idx >= 0 && idx < 5) {
              srv.shared.primaryGateOpenings[idx] = Math.max(0, Math.min(100, Number(val) || 0));
            }
            broadcastToRoom(
              srv,
              {
                type: 'dam:action',
                actorId: currentPlayerId,
                action,
                targetIdx: idx,
                extraValue: val,
                shared: srv.shared,
              },
              currentPlayerId
            );
          }
          results.push({
            commandId,
            ok: auth.allowed,
            code: auth.code,
            reason: auth.reason,
            action,
          });
        }
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'tablet:batch_result',
              results,
              shared: srv.shared,
              serverTime: now,
            })
          );
        }
      } else if (type === 'scada_hack_start') {
        if (!hasPermission(existing.role, 'raider.scada')) {
          registry.recordAuditEvent(srv.id, {
            actorId: currentPlayerId,
            role: existing.role,
            sessionId: existing.roleSessionId,
            action: 'scada_hack_start',
            category: 'security',
            outcome: 'denied',
            detail: `Non-raider role ${existing.role} blocked from starting SCADA breach.`,
          });
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'tablet:command_result',
                commandId: '',
                ok: false,
                code: 'UNAUTHORIZED_ROLE_ACTION',
                reason: 'SCADA breach requires raider authorization.',
                action: 'scada_hack_start',
                serverTime: now,
              })
            );
          }
          return;
        }
        if (!srv.shared.scadaHack.active && now >= srv.shared.scadaHack.cooldownUntil) {
          srv.shared.scadaHack.active = true;
          srv.shared.scadaHack.endsAt = now + 15000;
          srv.shared.scadaHack.location = String(msg.location || 'Main Control Room').slice(0, 60);
          srv.shared.scadaHack.attackerId = currentPlayerId;
          registry.recordAuditEvent(srv.id, {
            actorId: currentPlayerId,
            role: existing.role,
            sessionId: existing.roleSessionId,
            action: 'scada_hack_start',
            category: 'security',
            outcome: 'allowed',
            detail: `SCADA intrusion initiated at ${srv.shared.scadaHack.location}.`,
          });
          broadcastToRoom(srv, {
            type: 'scada:update',
            scadaHack: srv.shared.scadaHack,
            serverTime: now,
          });
        }
      } else if (type === 'scada_hack_counter') {
        if (hasPermission(existing.role, 'raider.scada')) {
          registry.recordAuditEvent(srv.id, {
            actorId: currentPlayerId,
            role: existing.role,
            sessionId: existing.roleSessionId,
            action: 'scada_hack_counter',
            category: 'security',
            outcome: 'denied',
            detail: 'Raider role cannot counter active SCADA intrusion.',
          });
          return;
        }
        if (srv.shared.scadaHack.active) {
          srv.shared.scadaHack.active = false;
          srv.shared.scadaHack.attackerId = null;
          srv.shared.scadaHack.cooldownUntil = now + 20000;
          registry.recordAuditEvent(srv.id, {
            actorId: currentPlayerId,
            role: existing.role,
            sessionId: existing.roleSessionId,
            action: 'scada_hack_counter',
            category: 'security',
            outcome: 'allowed',
            detail: 'SCADA intrusion countered.',
          });
          broadcastToRoom(srv, {
            type: 'scada:update',
            scadaHack: srv.shared.scadaHack,
            thwartedBy: currentPlayerId,
            serverTime: now,
          });
        }
      } else if (type === 'combat_hit') {
        const targetId = String(msg.targetId || '');
        const dmg = Math.max(0, Math.min(150, Number(msg.damage) || 0));
        const targetWs = srv.clients.get(targetId);
        if (targetWs && targetWs.readyState === WebSocket.OPEN) {
          targetWs.send(
            JSON.stringify({
              type: 'combat:hit',
              attackerId: currentPlayerId,
              damage: dmg,
            })
          );
        }
      } else if (type === 'ping') {
        if (Number.isFinite(Number(msg.lastPingMs))) {
          existing.pingMs = Math.max(1, Math.min(999, Math.round(Number(msg.lastPingMs))));
        }
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'pong',
              clientTime: Number(msg.clientTime) || now,
              serverTime: now,
            })
          );
        }
      }
    });

    ws.on('close', () => {
      if (!currentPlayerId || !joinedServerId) return;
      const srv = registry.getServer(joinedServerId);
      if (!srv) return;
      // Only remove if this closing socket is still the active socket for currentPlayerId
      const activeWs = srv.clients.get(currentPlayerId);
      if (activeWs && activeWs !== ws) return;

      const removed = registry.removePlayer(joinedServerId, currentPlayerId);
      if (removed.removed && removed.server) {
        broadcastToRoom(removed.server, { type: 'player:left', playerId: currentPlayerId });
        broadcastRoomRoster(removed.server);
        broadcastLobbyServers();
      }
    });
  });

  // Authoritative server tick: match countdowns, SCADA hacks, Blood Moon clock sync, stale connection sweeps & custom room TTL
  let bloodMoonBroadcastTick = 0;
  setInterval(() => {
    const now = Date.now();
    const tickRes = registry.tick(now);
    let lobbyDirty = false;
    bloodMoonBroadcastTick++;

    for (const srv of tickRes.startedServers) {
      broadcastToRoom(srv, {
        type: 'match:started',
        server: registry.toPublicInfo(srv, now),
        serverTime: now,
      });
      broadcastRoomRoster(srv);
      lobbyDirty = true;
    }

    for (const srv of tickRes.scadaBreachedServers) {
      broadcastToRoom(srv, {
        type: 'scada:update',
        scadaHack: srv.shared.scadaHack,
        breached: true,
        serverTime: now,
      });
    }

    if (bloodMoonBroadcastTick % 4 === 0) {
      for (const srv of registry.listRawServers()) {
        if (srv.clients.size > 0 && srv.shared.bloodMoon) {
          broadcastToRoom(srv, {
            type: 'world:bloodmoon',
            totalElapsedMinutes: srv.shared.bloodMoon.totalElapsedMinutes,
            cycleNumber: Math.floor(srv.shared.bloodMoon.totalElapsedMinutes / 288) + 1,
            timeScale: srv.shared.bloodMoon.timeScale,
            titanEncounter: srv.shared.titanEncounter,
            ecosystem: srv.shared.ecosystem,
            serverTime: now,
          });
        }
      }
    }

    for (const t of tickRes.timedOutPlayers) {
      const srv = registry.getServer(t.serverId);
      if (srv) {
        broadcastToRoom(srv, { type: 'player:left', playerId: t.playerId });
        broadcastRoomRoster(srv);
      }
      lobbyDirty = true;
    }

    if (tickRes.removedCustomServers.length > 0) {
      lobbyDirty = true;
    }

    if (lobbyDirty) {
      broadcastLobbyServers();
    }
  }, 500);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[HydroOps] Authoritative 14-Player Express + WebSocket server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HydroOps server:', err);
  process.exit(1);
});
