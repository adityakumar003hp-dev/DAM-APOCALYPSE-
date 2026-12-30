import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_VALID_ROLES,
  TABLET_SYSTEM_VERSION,
  getRoleTabletProfile,
  hasPermission,
  isActionAuthorized,
  isScreenAuthorized,
  isVersionCompatible,
  sanitizeWorkspaceTabs,
  validateTabletCommand,
} from '../tabletPermissions.ts';
import { TabletManager, detectEmergencyContext, getRoleHelpDocs } from '../tabletManager.ts';
import { AuthoritativeServerRegistry } from '../serverRegistry.ts';

test('all 8 real roles have distinct profiles, themes, and authorized default tabs', () => {
  assert.equal(ALL_VALID_ROLES.length, 8);
  const titles = new Set<string>();
  const themes = new Set<string>();
  for (const role of ALL_VALID_ROLES) {
    const profile = getRoleTabletProfile(role);
    assert.equal(profile.role, role);
    assert.ok(profile.defaultTabs.includes('role_dashboard'), `${role} must include role_dashboard`);
    assert.ok(profile.workflow.length >= 3, `${role} must define workflow steps`);
    titles.add(profile.title);
    themes.add(profile.theme.id);
    for (const tab of profile.defaultTabs) {
      assert.equal(
        isScreenAuthorized(role, tab, { chernobogDiscovered: true }),
        true,
        `${role} default tab ${tab} must be authorized`
      );
    }
  }
  assert.equal(titles.size, 8, 'Every role must have a unique tablet title');
  assert.equal(themes.size, 8, 'Every role must have a distinct theme preset');
});

test('strict RBAC hides unauthorized screens and blocks unauthorized actions', () => {
  assert.equal(isScreenAuthorized('raider', 'disaster_control'), false);
  assert.equal(isScreenAuthorized('raider', 'primary_dam'), false);
  assert.equal(isActionAuthorized('raider', 'admin_repair_all'), false);
  assert.equal(isActionAuthorized('engineer', 'trigger_disaster'), false);
  assert.equal(isActionAuthorized('security', 'primary_gate_set'), false);
  assert.equal(isActionAuthorized('admin_dam', 'admin_repair_all'), true);
  assert.equal(isActionAuthorized('admin_security', 'toggle_lockdown'), true);

  // Chernobog discovery gate respected even for admin_dam
  assert.equal(
    isScreenAuthorized('admin_dam', 'chernobog_dossier', { chernobogDiscovered: false }),
    false
  );
  assert.equal(
    isScreenAuthorized('admin_dam', 'chernobog_dossier', { chernobogDiscovered: true }),
    true
  );

  // sanitizeWorkspaceTabs strips unauthorized screens
  const sanitized = sanitizeWorkspaceTabs('raider', ['role_dashboard', 'disaster_control', 'dam_map']);
  assert.deepEqual(sanitized, ['role_dashboard', 'dam_map']);
});

test('validateTabletCommand enforces session validity, bounds, and SCADA jamming', () => {
  assert.equal(
    validateTabletCommand({ role: 'admin_dam', sessionValid: false, action: 'admin_repair_all' }).code,
    'INVALID_SESSION'
  );
  assert.equal(
    validateTabletCommand({ role: 'raider', sessionValid: true, action: 'emv_set', targetIdx: 0 }).code,
    'UNAUTHORIZED_ROLE_ACTION'
  );
  assert.equal(
    validateTabletCommand({ role: 'operator', sessionValid: true, action: 'emv_set', targetIdx: 9999 }).code,
    'INVALID_PAYLOAD'
  );
  assert.equal(
    validateTabletCommand({
      role: 'operator',
      sessionValid: true,
      action: 'emv_set',
      targetIdx: 0,
      scadaJammed: true,
    }).code,
    'SCADA_LOCKED'
  );
  assert.equal(
    validateTabletCommand({
      role: 'admin_dam',
      sessionValid: true,
      action: 'emv_set',
      targetIdx: 0,
      scadaJammed: true,
    }).allowed,
    true
  );
});

test('AuthoritativeServerRegistry rotates roleSessionId, rejects stale sessions, and scopes audit logs', () => {
  const reg = new AuthoritativeServerRegistry(true);
  const joinEng = reg.joinPlayer('SRV-001', null, {
    playerId: 'eng-1',
    sessionToken: 'tok-eng',
    name: 'EngOne',
    role: 'engineer',
  });
  const joinRd = reg.joinPlayer('SRV-001', null, {
    playerId: 'rd-1',
    sessionToken: 'tok-rd',
    name: 'RaiderOne',
    role: 'raider',
  });
  const joinAdmin = reg.joinPlayer('SRV-001', null, {
    playerId: 'adm-1',
    sessionToken: 'tok-adm',
    name: 'AdminOne',
    role: 'admin_dam',
  });
  assert.equal(joinEng.ok && joinRd.ok && joinAdmin.ok, true);

  const oldEngSession = joinEng.player!.roleSessionId;

  // Raider denied admin command and recorded in audit log
  const denied = reg.validateAndAuthorizeCommand('SRV-001', 'rd-1', 'admin_repair_all');
  assert.equal(denied.allowed, false);
  assert.equal(denied.code, 'UNAUTHORIZED_ROLE_ACTION');

  // Engineer allowed repair
  const allowed = reg.validateAndAuthorizeCommand('SRV-001', 'eng-1', 'repair_section', 0, 'main_crest', oldEngSession);
  assert.equal(allowed.allowed, true);

  // Scoped audit log: raider cannot see engineer or admin events
  const raiderAudit = reg.getScopedAuditLog('SRV-001', 'rd-1');
  assert.equal(raiderAudit.every((e) => e.role === 'raider' || e.actorId === 'rd-1'), true);
  assert.equal(raiderAudit.some((e) => e.action === 'admin_repair_all' && e.outcome === 'denied'), true);

  // Admin can view all roles' audit events
  const adminAudit = reg.getScopedAuditLog('SRV-001', 'adm-1');
  assert.equal(adminAudit.some((e) => e.actorId === 'eng-1'), true);
  assert.equal(adminAudit.some((e) => e.actorId === 'rd-1'), true);

  // Role transition rotates session and revokes previous session ID
  const switchRes = reg.updatePlayerWaitingRole('SRV-001', 'eng-1', 'operator', 'dam2');
  assert.equal(switchRes.roleChanged, true);
  assert.notEqual(switchRes.player!.roleSessionId, oldEngSession);

  const staleCheck = reg.validateAndAuthorizeCommand(
    'SRV-001',
    'eng-1',
    'emv_set',
    0,
    50,
    oldEngSession
  );
  assert.equal(staleCheck.allowed, false);
  assert.equal(staleCheck.code, 'INVALID_SESSION');
});

test('TabletManager handles role transitions, offline queue re-validation, duplicates, conflicts, and emergency mode', () => {
  const tm = new TabletManager('operator');
  assert.equal(tm.setActiveScreen('emergency_valves'), true);

  // Duplicate detection & conflict detection
  const first = tm.enqueueCommand({ action: 'primary_gate_set', targetIdx: 0, extraValue: 40, online: true });
  assert.equal(first.accepted, true);
  const dup = tm.enqueueCommand({ action: 'primary_gate_set', targetIdx: 0, extraValue: 40, online: true });
  assert.equal(dup.accepted, false);
  assert.equal(dup.command.status, 'duplicate');
  const conflict = tm.enqueueCommand({ action: 'emergency_seal_dam', online: true });
  assert.equal(conflict.accepted, false);
  assert.equal(conflict.command.status, 'conflict');

  // Offline queue: safe action queued, unsafe blocked
  tm.markCommandResult(first.command.commandId, true, 'Confirmed.');
  const safeOff = tm.enqueueCommand({ action: 'emv_set', targetIdx: 1, extraValue: 25, online: false });
  assert.equal(safeOff.accepted, true);
  assert.equal(safeOff.command.status, 'queued_offline');
  const unsafeOff = tm.enqueueCommand({ action: 'emergency_seal_dam', online: false });
  assert.equal(unsafeOff.accepted, false);
  assert.equal(unsafeOff.command.status, 'rejected');

  // Reconnect drain keeps safe offline command
  const drained = tm.drainOfflineQueueForReconnect();
  assert.equal(drained.length, 1);
  assert.equal(drained[0].commandId, safeOff.command.commandId);

  // Role transition revokes prior session, drops unauthorized screen & pending commands
  const opSession = tm.getSession().sessionId;
  const queuedBeforeSwitch = tm.enqueueCommand({ action: 'pump_toggle', targetIdx: 0, online: false });
  assert.equal(queuedBeforeSwitch.accepted, true);
  tm.transitionRoleSession('raider');
  assert.equal(tm.isSessionRevoked(opSession), true);
  assert.equal(isScreenAuthorized(tm.getRole(), tm.getActiveWorkspace().activeScreen), true);
  assert.equal(tm.drainOfflineQueueForReconnect().length, 0, 'Queued commands from previous role must be dropped');

  // Emergency mode recommends authorized screen only & never grants extra permissions
  const emer = detectEmergencyContext({ breachActive: true, damIntegrity: 32 }, 'raider');
  assert.equal(emer.active, true);
  assert.equal(emer.severity, 'critical');
  assert.equal(isScreenAuthorized('raider', emer.recommendedScreen), true);
  assert.equal(hasPermission('raider', 'admin.god'), false);

  // Safe shortcut remap blocks unauthorized action binds and duplicate keys
  assert.equal(tm.remapShortcut('admin_repair_all', 'k').ok, false);
  assert.equal(tm.remapShortcut('help', '1').ok, false);
  assert.equal(tm.remapShortcut('help', 'j').ok, true);

  // Notifications filtered by role category
  assert.equal(tm.pushNotification({ category: 'structural', severity: 'info', title: 'X', message: 'Y' }), null);
  assert.ok(tm.pushNotification({ category: 'intrusion', severity: 'critical', title: 'Breach', message: 'Alarm' }));
  assert.equal(tm.getUnreadCriticalCount(), 1);

  // Version compatibility & strictly role-scoped help docs
  assert.equal(isVersionCompatible(TABLET_SYSTEM_VERSION), true);
  assert.equal(isVersionCompatible('1.9.0'), false);
  const docs = getRoleHelpDocs('raider');
  assert.ok(docs.length >= 4);
  assert.equal(docs.some((d) => d.title.includes('Complex Audit')), false);
});
