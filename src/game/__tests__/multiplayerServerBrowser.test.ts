import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  MAX_SERVER_PLAYERS,
  SERVER_MAPS,
  SERVER_REGIONS,
} from '../multiplayerTypes.ts';
import {
  AuthoritativeServerRegistry,
  hashPassword,
  verifyPassword,
} from '../serverRegistry.ts';
import { BotManager } from '../BotManager.ts';

describe('14-Player Authoritative Multiplayer Server Browser & Registry', () => {
  it('seeds official servers with zero fake players (0/14 real human occupancy)', () => {
    const registry = new AuthoritativeServerRegistry(true);
    const servers = registry.listServers();

    assert.ok(servers.length >= 5, 'Should seed 5 official multiplayer servers');
    assert.equal(registry.getTotalOnlinePlayers(), 0);
    for (const srv of servers) {
      assert.equal(srv.maxPlayers, 14);
      assert.equal(srv.playerCount, 0);
      assert.equal(srv.status, 'waiting');
      assert.equal(srv.playersPreview.length, 0);
      assert.equal(srv.official, true);
      assert.ok(SERVER_REGIONS.includes(srv.region));
      assert.ok(SERVER_MAPS.some((m) => m.id === srv.mapId));
    }

    const infra = registry.getInfrastructureInfo();
    assert.equal(infra.mode, 'single_node_ws_cluster');
    assert.equal(infra.authoritativeBackend, true);
    assert.equal(infra.maxPlayersPerServer, 14);
  });

  it('strictly enforces 14-player maximum capacity per server and sets status to full', () => {
    const registry = new AuthoritativeServerRegistry(true);

    for (let i = 1; i <= MAX_SERVER_PLAYERS; i++) {
      const pid = `player-${String(i).padStart(2, '0')}`;
      const verify = registry.verifyJoin('SRV-001', { playerId: pid });
      assert.equal(verify.ok, true, `Player ${i} verifyJoin should succeed`);

      const joined = registry.joinPlayer('SRV-001', null, {
        playerId: pid,
        sessionToken: `sess-${i}`,
        name: `Op-${i}`,
        role: i % 2 === 0 ? 'engineer' : 'security',
        spawnDam: i % 2 === 0 ? 'dam2' : 'dam1',
      });
      assert.equal(joined.ok, true, `Player ${i} joinPlayer should succeed`);
    }

    const srvInfo = registry.listServers({ search: 'SRV-001' })[0];
    assert.equal(srvInfo.playerCount, 14);
    assert.equal(srvInfo.maxPlayers, 14);
    assert.equal(srvInfo.status, 'full');

    // 15th player must be rejected cleanly by both verifyJoin and joinPlayer
    const verify15 = registry.verifyJoin('SRV-001', { playerId: 'player-15' });
    assert.equal(verify15.ok, false);
    assert.equal(verify15.errorCode, 'SERVER_FULL');

    const join15 = registry.joinPlayer('SRV-001', null, {
      playerId: 'player-15',
      sessionToken: 'sess-15',
      name: 'Op-15',
    });
    assert.equal(join15.ok, false);
    assert.equal(join15.code, 'SERVER_FULL');

    // Removing 1 player re-opens slot #14
    const removed = registry.removePlayer('SRV-001', 'player-01');
    assert.equal(removed.removed, true);
    const afterLeave = registry.listServers({ search: 'SRV-001' })[0];
    assert.equal(afterLeave.playerCount, 13);
    assert.equal(afterLeave.status, 'waiting');
  });

  it('prevents duplicate player identities while permitting authenticated reconnects', () => {
    const registry = new AuthoritativeServerRegistry(true);
    const first = registry.joinPlayer('SRV-002', null, {
      playerId: 'alpha-1',
      sessionToken: 'tok-abc',
      name: 'AlphaOne',
    });
    assert.equal(first.ok, true);

    // Mismatched sessionToken claiming same playerId must be rejected
    const verifyCollision = registry.verifyJoin('SRV-002', {
      playerId: 'alpha-1',
      sessionToken: 'tok-intruder',
    });
    assert.equal(verifyCollision.ok, false);
    assert.equal(verifyCollision.errorCode, 'DUPLICATE_IDENTITY');

    const joinCollision = registry.joinPlayer('SRV-002', null, {
      playerId: 'alpha-1',
      sessionToken: 'tok-intruder',
    });
    assert.equal(joinCollision.ok, false);
    assert.equal(joinCollision.code, 'DUPLICATE_IDENTITY');

    // Matching sessionToken cleanly rebinds without creating a duplicate slot
    const reconnect = registry.joinPlayer('SRV-002', null, {
      playerId: 'alpha-1',
      sessionToken: 'tok-abc',
    });
    assert.equal(reconnect.ok, true);
    assert.equal(reconnect.reconnected, true);
    assert.equal(registry.getServer('SRV-002')?.players.size, 1);
  });

  it('enforces scrypt password hashing and ticket checks for private custom servers', () => {
    const { hash, salt } = hashPassword('HydroShield99');
    assert.equal(verifyPassword('HydroShield99', salt, hash), true);
    assert.equal(verifyPassword('WrongPass', salt, hash), false);

    const registry = new AuthoritativeServerRegistry(true);
    const created = registry.createServer({
      name: 'Private Dam Taskforce',
      region: 'EU-West',
      mapId: 'secondary_dam_powerhouse',
      gameMode: 'realistic_engineer',
      isPrivate: true,
      password: 'SecretPass123',
      hostPlayerId: 'host-99',
      hostName: 'Commander-99',
      matchSettings: {
        minPlayersToStart: 2,
        countdownSec: 4,
        disasterIntensity: 'extreme',
        friendlyFire: true,
        roleSwapAllowed: true,
      },
    });

    assert.equal(created.ok, true);
    assert.ok(created.server);
    assert.ok(created.accessTicket);
    assert.equal(created.server.isPrivate, true);
    assert.equal(created.server.maxPlayers, 14);
    assert.equal((created.server as unknown as Record<string, unknown>).passwordHash, undefined);

    const serverId = created.server.id;

    // Attempting to join without password or access ticket fails
    const noTicketJoin = registry.joinPlayer(serverId, null, {
      playerId: 'guest-1',
      sessionToken: 'guest-sess-1',
    });
    assert.equal(noTicketJoin.ok, false);
    assert.equal(noTicketJoin.code, 'AUTH_REQUIRED');

    const badVerify = registry.verifyJoin(serverId, {
      playerId: 'guest-1',
      password: 'WrongPassword',
    });
    assert.equal(badVerify.ok, false);
    assert.equal(badVerify.errorCode, 'INVALID_PASSWORD');

    const goodVerify = registry.verifyJoin(serverId, {
      playerId: 'guest-1',
      password: 'SecretPass123',
    });
    assert.equal(goodVerify.ok, true);
    assert.ok(goodVerify.accessTicket);

    const guestJoin = registry.joinPlayer(serverId, null, {
      playerId: 'guest-1',
      sessionToken: 'guest-sess-1',
      accessTicket: goodVerify.accessTicket,
    });
    assert.equal(guestJoin.ok, true);
  });

  it('isolates state cleanly across independent servers', () => {
    const registry = new AuthoritativeServerRegistry(true);
    registry.joinPlayer('SRV-001', null, {
      playerId: 'p1',
      sessionToken: 's1',
      name: 'AlphaUnit',
    });
    registry.joinPlayer('SRV-003', null, {
      playerId: 'p2',
      sessionToken: 's2',
      name: 'BravoUnit',
    });

    const srv1 = registry.getServer('SRV-001')!;
    const srv3 = registry.getServer('SRV-003')!;

    srv1.shared.damIntegrity = 42;
    srv1.shared.turbinesActive[0] = false;

    assert.equal(srv1.players.size, 1);
    assert.equal(srv3.players.size, 1);
    assert.equal(srv3.shared.damIntegrity, 100);
    assert.equal(srv3.shared.turbinesActive[0], true);
  });

  it('runs waiting room ready/role updates, host start countdown, and host migration', () => {
    const registry = new AuthoritativeServerRegistry(true);
    registry.joinPlayer('SRV-004', null, {
      playerId: 'host-a',
      sessionToken: 'tok-a',
      name: 'HostAlpha',
      role: 'engineer',
      spawnDam: 'dam1',
    });
    registry.joinPlayer('SRV-004', null, {
      playerId: 'guest-b',
      sessionToken: 'tok-b',
      name: 'GuestBravo',
      role: 'security',
      spawnDam: 'dam2',
    });

    registry.setPlayerReady('SRV-004', 'guest-b', true);
    registry.updatePlayerWaitingRole('SRV-004', 'guest-b', 'raider', 'dam1');

    const srvBefore = registry.toPublicInfo(registry.getServer('SRV-004')!);
    assert.equal(srvBefore.hostPlayerId, 'host-a');
    assert.equal(srvBefore.playersPreview.find((p) => p.id === 'guest-b')?.ready, true);
    assert.equal(srvBefore.playersPreview.find((p) => p.id === 'guest-b')?.role, 'raider');

    // Non-host cannot start match
    const unauthorizedStart = registry.startMatchCountdown('SRV-004', 'guest-b');
    assert.equal(unauthorizedStart.ok, false);

    // Host starts countdown -> tick advances to in_progress
    const hostStart = registry.startMatchCountdown('SRV-004', 'host-a');
    assert.equal(hostStart.ok, true);
    assert.equal(registry.getServer('SRV-004')?.matchPhase, 'starting');

    const futureTick = registry.tick(Date.now() + 10_000);
    assert.equal(futureTick.startedServers.length, 1);
    assert.equal(registry.getServer('SRV-004')?.matchPhase, 'in_progress');

    // Host leaves -> remaining human inherits host
    registry.removePlayer('SRV-004', 'host-a');
    const srvAfterHostLeft = registry.getServer('SRV-004')!;
    assert.equal(srvAfterHostLeft.hostPlayerId, 'guest-b');
  });

  it('quick-joins eligible public server and refuses when all public servers are full', () => {
    const registry = new AuthoritativeServerRegistry(true);
    // Join 1 player on SRV-003 (EU-West) and verify preferred region matching
    registry.joinPlayer('SRV-003', null, {
      playerId: 'eu-seed',
      sessionToken: 'eu-tok',
    });
    const qjEu = registry.quickJoin({ playerId: 'newcomer', preferredRegion: 'EU-West' });
    assert.equal(qjEu.ok, true);
    assert.equal(qjEu.server?.id, 'SRV-003');

    // Fill all 5 official public servers to 14/14
    for (const s of registry.listServers()) {
      const srv = registry.getServer(s.id)!;
      while (srv.players.size < MAX_SERVER_PLAYERS) {
        const idx = srv.players.size + 1;
        registry.joinPlayer(s.id, null, {
          playerId: `${s.id}-p${idx}`,
          sessionToken: `tok-${s.id}-${idx}`,
        });
      }
    }

    const qjFull = registry.quickJoin({ playerId: 'latecomer' });
    assert.equal(qjFull.ok, false);
    assert.equal(qjFull.errorCode, 'SERVER_FULL');
  });

  it('disables BotManager completely in multiplayer matches so zero AI bots fill slots', () => {
    const scene = new THREE.Scene();
    const bots = new BotManager(scene);

    assert.equal(bots.isEnabled(), true);
    assert.ok(bots.getRadarPings().length > 0, 'Solo mode keeps AI squads active');

    bots.setEnabled(false);
    assert.equal(bots.isEnabled(), false);
    assert.deepEqual(bots.getRadarPings(), []);
    assert.equal(bots.damageBotAtPoint(new THREE.Vector3(-26, 70.2, -37), 25, 50), null);

    bots.setEnabled(true);
    assert.equal(bots.isEnabled(), true);
    assert.ok(bots.getRadarPings().length > 0, 'Solo mode restores AI squads cleanly');
  });
});
