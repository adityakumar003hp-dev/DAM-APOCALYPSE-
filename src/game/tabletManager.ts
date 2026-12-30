/**
 * DAM DISASTER 2 — Role-Based Intelligent Tablet Manager
 * Isomorphic client-side state, workspace, queue, notification, audit, accessibility,
 * input, help, compatibility, and emergency-mode manager.
 *
 * Security note: All local checks & workspace validations exist purely for UX and
 * clean state transitions. Authoritative RBAC enforcement always lives on the server.
 */

import type { TeamRole } from './types';
import {
  TABLET_SCHEMA_VERSION,
  TABLET_SYSTEM_VERSION,
  computePermissionHash,
  getRoleTabletProfile,
  hasPermission,
  isActionAuthorized,
  isScreenAuthorized,
  isVersionCompatible,
  sanitizeWorkspaceTabs,
  validateTabletCommand,
  type TabletCommandPriority,
  type TabletScreenId,
  type TabletThemeId,
} from './tabletPermissions';

export type InputDeviceKind = 'keyboard_mouse' | 'touch' | 'gamepad';
export type TabletPerfMode = 'auto' | 'quality' | 'balanced' | 'low';
export type NotificationSeverity = 'info' | 'warning' | 'critical' | 'emergency';
export type NotificationCategory =
  | 'structural'
  | 'hydro'
  | 'security'
  | 'intrusion'
  | 'emergency'
  | 'titan'
  | 'command'
  | 'system';
export type NotificationChannel = 'tablet' | 'hud' | 'emergency_banner';

export interface TabletRoleSession {
  sessionId: string;
  role: TeamRole;
  assignedAt: number;
  permissionHash: string;
  source: 'local' | 'server';
}

export interface TabletPanelLayout {
  screenId: TabletScreenId;
  pinned: boolean;
  hidden: boolean;
  order: number;
  widthPercent: number; // 30..100 used for split view sizing
}

export interface TabletWorkspace {
  id: string;
  name: string;
  role: TeamRole;
  tabs: TabletScreenId[];
  activeScreen: TabletScreenId;
  splitScreen: TabletScreenId | null;
  splitRatio: number; // 0.3..0.7
  dockSide: 'left' | 'right';
  panels: TabletPanelLayout[];
  updatedAt: number;
}

export interface TabletWorkspaceStore {
  schemaVersion: number;
  systemVersion: string;
  role: TeamRole;
  activeWorkspaceId: string;
  workspaces: TabletWorkspace[];
  checksum: string;
}

export interface TabletLayoutSuggestion {
  id: string;
  title: string;
  reason: string;
  tabs: TabletScreenId[];
  splitScreen: TabletScreenId | null;
  priority: 'high' | 'normal';
}

export type QueuedCommandStatus =
  | 'queued_offline'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'conflict'
  | 'duplicate';

export interface TabletQueuedCommand {
  commandId: string;
  action: string;
  targetIdx?: number;
  extraValue?: number | string | boolean;
  priority: TabletCommandPriority;
  role: TeamRole;
  sessionId: string;
  createdAt: number;
  status: QueuedCommandStatus;
  reason?: string;
  conflictWithId?: string;
}

export interface TabletNotification {
  id: string;
  dedupKey: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  dismissed: boolean;
  persistent: boolean;
  channels: NotificationChannel[];
  screenHint?: TabletScreenId;
}

export interface TabletAuditEntry {
  id: string;
  timestamp: number;
  role: TeamRole;
  sessionId: string;
  actorId: string;
  action: string;
  category: 'command' | 'session' | 'workspace' | 'emergency' | 'security' | 'system';
  outcome: 'allowed' | 'denied' | 'queued' | 'info';
  detail: string;
  source: 'local' | 'server';
}

export interface TabletPreferences {
  themeOverride: TabletThemeId | null;
  accentOverride: string | null;
  textScale: number; // 0.9 .. 1.3
  uiScale: number; // 0.9 .. 1.2
  iconScale: number; // 0.9 .. 1.25
  highContrast: boolean;
  reducedMotion: boolean;
  simplifiedLayout: boolean;
  audioAssist: boolean;
  hapticsEnabled: boolean;
  notificationsVolume: number; // 0 .. 1
  notificationsMuted: boolean;
  emergencyAudioEnabled: boolean;
  perfMode: TabletPerfMode;
  animationsEnabled: boolean;
  shortcuts: Record<string, string>;
}

export interface TabletEmergencyContext {
  active: boolean;
  triggers: string[];
  severity: 'none' | 'elevated' | 'critical';
  recommendedScreen: TabletScreenId;
  summary: string;
}

export interface RoleHelpDoc {
  id: string;
  title: string;
  section: 'overview' | 'controls' | 'emergency' | 'shortcuts';
  content: string;
}

export interface VersionCompatibilityReport {
  compatible: boolean;
  localVersion: string;
  remoteVersion: string;
  schemaVersion: number;
  rollbackRecommended: boolean;
  message: string;
}

export interface TabletSnapshot {
  session: TabletRoleSession;
  workspace: TabletWorkspace;
  workspaces: TabletWorkspace[];
  preferences: TabletPreferences;
  notifications: TabletNotification[];
  unreadCount: number;
  unreadCriticalCount: number;
  commands: TabletQueuedCommand[];
  auditLog: TabletAuditEntry[];
  emergency: TabletEmergencyContext;
  preEmergencyWorkspaceId: string | null;
  inputDevice: InputDeviceKind;
  detectedDevices: InputDeviceKind[];
  lastSyncAt: number | null;
  compatibility: VersionCompatibilityReport;
  suggestions: TabletLayoutSuggestion[];
}

export interface FeedbackHooks {
  onAudio?: (kind: 'tap' | 'confirm' | 'deny' | 'alert' | 'emergency' | 'switch') => void;
  onHaptic?: (pattern: number | number[]) => void;
}

export interface EmergencyTelemetryInput {
  breachActive?: boolean;
  evacuationActive?: boolean;
  damIntegrity?: number;
  activeFires?: number;
  manualDestruction?: { active?: boolean } | null;
  scadaHack?: { active?: boolean } | null;
  grid?: { blackoutActive?: boolean } | null;
  bloodMoon?: { phase?: string } | null;
}

const WS_STORAGE_PREFIX = 'dd2_tablet_ws_v2_';
const PREF_STORAGE_KEY = 'dd2_tablet_prefs_v2';
const MAX_AUDIT_ENTRIES = 220;
const MAX_NOTIFICATIONS = 120;
const MAX_COMMANDS = 80;
const DEDUP_WINDOW_MS = 900;

const PRIORITY_RANK: Record<TabletCommandPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
};

// Actions safe to hold in the offline queue and re-validate on reconnect.
// Destructive, emergency-override, or admin-god commands are blocked offline.
const OFFLINE_QUEUE_SAFE_ACTIONS = new Set<string>([
  'primary_gate_set',
  'primary_toggle_auto',
  'composite_gate_set',
  'composite_gate_toggle_auto',
  'composite_conduit_set',
  'vertical_gate_set',
  'sluice_gate_set',
  'sluice_flush_toggle',
  'outlet_irrigation_set',
  'outlet_secondary_set',
  'outlet_clean_screens',
  'emv_set',
  'emv_auto_toggle',
  'emv_ack_alarm',
  'emv_threshold',
  'pump_toggle',
  'treatment_toggle',
  'treatment_repair',
  'grid_reset_breaker',
  'grid_toggle_diesel',
  'repair_section',
  'composite_repair_all',
  'composite_repair_target',
  'large_dam_repair_all',
  'build_barrier',
  'toggle_facility_light',
  'toggle_garage_door',
  'set_cctv',
  'reboot_turret',
  'toggle_vision_mode',
  'toggle_voraxis_tracker',
]);

// Opposing action pairs that conflict when queued concurrently on the same target.
const CONFLICT_PAIRS: ReadonlyArray<[string, string]> = [
  ['admin_water_up', 'admin_water_down'],
  ['primary_gate_set', 'emergency_seal_dam'],
  ['composite_gate_set', 'emergency_seal_dam'],
  ['open_primary_inflow_test', 'emergency_seal_dam'],
  ['trigger_disaster', 'clear_all_disasters'],
];

const SHORTCUT_ACTION_PERMISSION_MAP: Record<string, string | null> = {
  tab1: null,
  tab2: null,
  tab3: null,
  emergency: null,
  help: null,
  refresh: null,
  toggle_lockdown: 'toggle_lockdown',
  toggle_siren: 'toggle_siren',
  emergency_seal_dam: 'emergency_seal_dam',
  admin_repair_all: 'admin_repair_all',
  rov_sonar: 'rov_sonar',
  toggle_vision_mode: 'toggle_vision_mode',
  toggle_voraxis_tracker: 'toggle_voraxis_tracker',
  composite_repair_all: 'composite_repair_all',
  emv_ack_alarm: 'emv_ack_alarm',
};

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, value);
  } catch {
    // Storage full or unavailable; fail gracefully without crashing gameplay.
  }
}

function computeChecksum(raw: string): string {
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function defaultPreferences(role: TeamRole): TabletPreferences {
  const profile = getRoleTabletProfile(role);
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    themeOverride: null,
    accentOverride: null,
    textScale: 1,
    uiScale: 1,
    iconScale: 1,
    highContrast: false,
    reducedMotion: prefersReduced,
    simplifiedLayout: false,
    audioAssist: false,
    hapticsEnabled: true,
    notificationsVolume: 0.7,
    notificationsMuted: false,
    emergencyAudioEnabled: true,
    perfMode: 'auto',
    animationsEnabled: !prefersReduced,
    shortcuts: { ...profile.controlPreset.defaultShortcuts },
  };
}

function buildDefaultPanels(tabs: readonly TabletScreenId[]): TabletPanelLayout[] {
  return tabs.map((screenId, idx) => ({
    screenId,
    pinned: idx < 3,
    hidden: false,
    order: idx,
    widthPercent: 50,
  }));
}

function createDefaultWorkspace(
  role: TeamRole,
  options?: { chernobogDiscovered?: boolean }
): TabletWorkspace {
  const profile = getRoleTabletProfile(role);
  const tabs = sanitizeWorkspaceTabs(role, profile.defaultTabs, options);
  const activeScreen = tabs.includes('role_dashboard') ? 'role_dashboard' : tabs[0];
  return {
    id: `${role}_primary`,
    name: `${profile.shortLabel} Default`,
    role,
    tabs,
    activeScreen,
    splitScreen: null,
    splitRatio: 0.52,
    dockSide: 'left',
    panels: buildDefaultPanels(tabs),
    updatedAt: Date.now(),
  };
}

function sanitizeWorkspace(
  ws: TabletWorkspace,
  role: TeamRole,
  options?: { chernobogDiscovered?: boolean }
): TabletWorkspace {
  const safeTabs = sanitizeWorkspaceTabs(role, ws.tabs ?? [], options);
  const activeScreen = isScreenAuthorized(role, ws.activeScreen, options)
    ? ws.activeScreen
    : safeTabs.includes('role_dashboard')
      ? 'role_dashboard'
      : safeTabs[0];
  const splitScreen =
    ws.splitScreen &&
    ws.splitScreen !== activeScreen &&
    isScreenAuthorized(role, ws.splitScreen, options)
      ? ws.splitScreen
      : null;

  const knownPanels = (ws.panels ?? []).filter((p) =>
    isScreenAuthorized(role, p.screenId, options)
  );
  const panelMap = new Map(knownPanels.map((p) => [p.screenId, p]));
  const mergedPanels: TabletPanelLayout[] = safeTabs.map((screenId, idx) => {
    const existing = panelMap.get(screenId);
    if (existing) {
      return {
        screenId,
        pinned: Boolean(existing.pinned),
        hidden: Boolean(existing.hidden),
        order: Number.isFinite(existing.order) ? existing.order : idx,
        widthPercent: clamp(existing.widthPercent, 30, 100),
      };
    }
    return {
      screenId,
      pinned: idx < 3,
      hidden: false,
      order: idx,
      widthPercent: 50,
    };
  });
  mergedPanels.sort((a, b) => a.order - b.order);

  return {
    id: typeof ws.id === 'string' && ws.id.length > 0 ? ws.id.slice(0, 64) : `${role}_primary`,
    name: typeof ws.name === 'string' && ws.name.trim().length > 0 ? ws.name.trim().slice(0, 40) : 'Workspace',
    role,
    tabs: safeTabs,
    activeScreen,
    splitScreen,
    splitRatio: clamp(ws.splitRatio ?? 0.52, 0.3, 0.7),
    dockSide: ws.dockSide === 'right' ? 'right' : 'left',
    panels: mergedPanels,
    updatedAt: Number.isFinite(ws.updatedAt) ? ws.updatedAt : Date.now(),
  };
}

export function detectEmergencyContext(
  telemetry: EmergencyTelemetryInput | null | undefined,
  role: TeamRole
): TabletEmergencyContext {
  if (!telemetry) {
    return {
      active: false,
      triggers: [],
      severity: 'none',
      recommendedScreen: 'role_dashboard',
      summary: 'All monitored systems nominal.',
    };
  }
  const triggers: string[] = [];
  if (telemetry.breachActive) triggers.push('Structural Breach');
  if (telemetry.manualDestruction?.active) triggers.push('Critical Dam Rupture');
  if (telemetry.scadaHack?.active) triggers.push('SCADA Intrusion');
  if (telemetry.evacuationActive) triggers.push('Evacuation Active');
  if ((telemetry.activeFires ?? 0) > 0) triggers.push(`${telemetry.activeFires} Active Fire${(telemetry.activeFires ?? 0) > 1 ? 's' : ''}`);
  if (typeof telemetry.damIntegrity === 'number' && telemetry.damIntegrity < 55) {
    triggers.push(`Integrity ${Math.round(telemetry.damIntegrity)}%`);
  }
  if (telemetry.grid?.blackoutActive) triggers.push('Grid Blackout');

  if (triggers.length === 0) {
    return {
      active: false,
      triggers: [],
      severity: 'none',
      recommendedScreen: 'role_dashboard',
      summary: 'All monitored systems nominal.',
    };
  }

  const critical =
    Boolean(telemetry.breachActive) ||
    Boolean(telemetry.manualDestruction?.active) ||
    Boolean(telemetry.evacuationActive) ||
    (typeof telemetry.damIntegrity === 'number' && telemetry.damIntegrity < 40);

  // Recommend ONLY a screen the active role is actually authorized to open.
  let recommendedScreen: TabletScreenId = 'role_dashboard';
  const candidates: TabletScreenId[] =
    role === 'security' || role === 'admin_security'
      ? ['emergency_response', 'security', 'cctv', 'role_dashboard']
      : role === 'engineer'
        ? ['structural_health', 'maintenance', 'pipe_network', 'role_dashboard']
        : role === 'operator' || role === 'admin_dam'
          ? ['emergency_response', 'emergency_valves', 'structural_health', 'role_dashboard']
          : ['dam_map', 'blood_moon_monitor', 'role_dashboard'];

  for (const c of candidates) {
    if (isScreenAuthorized(role, c)) {
      recommendedScreen = c;
      break;
    }
  }

  return {
    active: true,
    triggers,
    severity: critical ? 'critical' : 'elevated',
    recommendedScreen,
    summary: triggers.join(' · '),
  };
}

export function getRoleHelpDocs(role: TeamRole): RoleHelpDoc[] {
  const profile = getRoleTabletProfile(role);
  const docs: RoleHelpDoc[] = [
    {
      id: `${role}_overview`,
      title: `${profile.shortLabel} Workspace Overview`,
      section: 'overview',
      content: `${profile.summary} Your tablet only displays screens, controls, and notifications authorized for ${profile.title} (Clearance ${profile.clearanceLevel}).`,
    },
    {
      id: `${role}_workflow`,
      title: 'Standard Operating Flow',
      section: 'controls',
      content: profile.workflow.map((w, i) => `${i + 1}. ${w.label}: ${w.description}`).join(' '),
    },
    {
      id: `${role}_emergency`,
      title: 'Emergency Mode Behavior',
      section: 'emergency',
      content:
        'When a breach, rupture, fire, blackout, or SCADA intrusion occurs, Emergency Mode highlights critical alerts and offers quick access to authorized response screens. Your previous workspace is restored once the emergency clears. Emergency Mode never grants extra permissions.',
    },
    {
      id: `${role}_shortcuts`,
      title: 'Keyboard, Touch & Gamepad Controls',
      section: 'shortcuts',
      content:
        'Press Escape or Gamepad B to close. Use LB/RB or number keys (1–3) to switch workspace tabs, E for emergency view, H for help, and R to sync with the server. All shortcuts can be customized safely under Settings.',
    },
  ];

  if (hasPermission(role, 'audit.all')) {
    docs.push({
      id: `${role}_audit`,
      title: 'Complex Audit History',
      section: 'controls',
      content:
        'Your clearance grants visibility into cross-role command and session events. Use the Audit panel search box to filter actions, denials, or role transitions.',
    });
  } else if (hasPermission(role, 'raider.scada')) {
    docs.push({
      id: `${role}_field`,
      title: 'Field Intel & Extraction',
      section: 'controls',
      content:
        'Use the Sector Map and Blood Moon Monitor to time approaches and extraction windows. Commands submitted offline are held only if safe and re-validated on reconnect.',
    });
  }
  return docs;
}

export class TabletManager {
  private session: TabletRoleSession;
  private revokedSessions = new Set<string>();
  private workspaces: TabletWorkspace[] = [];
  private activeWorkspaceId: string;
  private preEmergencyWorkspaceId: string | null = null;
  private preferences: TabletPreferences;
  private notifications: TabletNotification[] = [];
  private commands: TabletQueuedCommand[] = [];
  private auditLog: TabletAuditEntry[] = [];
  private emergency: TabletEmergencyContext = {
    active: false,
    triggers: [],
    severity: 'none',
    recommendedScreen: 'role_dashboard',
    summary: 'All monitored systems nominal.',
  };
  private inputDevice: InputDeviceKind = 'keyboard_mouse';
  private detectedDevices = new Set<InputDeviceKind>(['keyboard_mouse']);
  private lastSyncAt: number | null = null;
  private compatibility: VersionCompatibilityReport = {
    compatible: true,
    localVersion: TABLET_SYSTEM_VERSION,
    remoteVersion: TABLET_SYSTEM_VERSION,
    schemaVersion: TABLET_SCHEMA_VERSION,
    rollbackRecommended: false,
    message: `Tablet v${TABLET_SYSTEM_VERSION} up to date.`,
  };
  private chernobogDiscovered = false;
  private listeners = new Set<() => void>();
  private feedback: FeedbackHooks = {};

  constructor(initialRole: TeamRole = 'engineer', hooks?: FeedbackHooks) {
    if (hooks) this.feedback = hooks;
    this.session = {
      sessionId: makeId('rs'),
      role: initialRole,
      assignedAt: Date.now(),
      permissionHash: computePermissionHash(initialRole),
      source: 'local',
    };
    this.preferences = this.loadPreferences(initialRole);
    const loaded = this.loadWorkspaces(initialRole);
    this.workspaces = loaded.workspaces;
    this.activeWorkspaceId = loaded.activeWorkspaceId;
    this.recordAudit({
      action: 'session_init',
      category: 'session',
      outcome: 'info',
      detail: `Initialized ${initialRole} tablet session (${TABLET_SYSTEM_VERSION}).`,
      source: 'local',
    });
  }

  public setFeedbackHooks(hooks: FeedbackHooks): void {
    this.feedback = hooks;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {
        // Guard listener errors so state remains coherent.
      }
    }
  }

  public dispatchFeedback(kind: 'tap' | 'confirm' | 'deny' | 'alert' | 'emergency' | 'switch'): void {
    const canAudio =
      !this.preferences.notificationsMuted &&
      this.preferences.notificationsVolume > 0 &&
      (kind !== 'emergency' || this.preferences.emergencyAudioEnabled);
    if (canAudio && this.feedback.onAudio) {
      this.feedback.onAudio(kind);
    }
    if (this.preferences.hapticsEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern =
        kind === 'emergency' ? [45, 40, 75] : kind === 'deny' ? [35, 30, 35] : kind === 'alert' ? 30 : 12;
      try {
        navigator.vibrate(pattern);
        this.feedback.onHaptic?.(pattern);
      } catch {
        // Ignore vibration permission denial.
      }
    }
  }

  public setChernobogDiscovered(discovered: boolean): void {
    if (this.chernobogDiscovered === discovered) return;
    this.chernobogDiscovered = discovered;
    this.workspaces = this.workspaces.map((ws) =>
      sanitizeWorkspace(ws, this.session.role, { chernobogDiscovered: discovered })
    );
    this.persistWorkspaces();
    this.emit();
  }

  public getSession(): TabletRoleSession {
    return { ...this.session };
  }

  public getRole(): TeamRole {
    return this.session.role;
  }

  public isSessionRevoked(sessionId: string): boolean {
    return this.revokedSessions.has(sessionId);
  }

  /**
   * Perform a clean, session-based role transition:
   * 1. End & revoke previous role session.
   * 2. Clear unauthorized pending commands, notifications, and emergency state references.
   * 3. Start a new role session (using server-assigned sessionId when online).
   * 4. Restore the validated saved workspace for the new role.
   */
  public transitionRoleSession(
    nextRole: TeamRole,
    options?: {
      serverSessionId?: string;
      source?: 'local' | 'server';
      chernobogDiscovered?: boolean;
      force?: boolean;
    }
  ): { previousSessionId: string; newSessionId: string; roleChanged: boolean } {
    const source = options?.source ?? 'local';
    if (typeof options?.chernobogDiscovered === 'boolean') {
      this.chernobogDiscovered = options.chernobogDiscovered;
    }
    const roleChanged = nextRole !== this.session.role;
    const sameServerSession =
      !roleChanged &&
      options?.serverSessionId &&
      options.serverSessionId === this.session.sessionId;

    if (sameServerSession && !options?.force) {
      return {
        previousSessionId: this.session.sessionId,
        newSessionId: this.session.sessionId,
        roleChanged: false,
      };
    }

    const previousSessionId = this.session.sessionId;
    const previousRole = this.session.role;
    if (roleChanged || options?.force || (options?.serverSessionId && options.serverSessionId !== previousSessionId)) {
      this.revokedSessions.add(previousSessionId);
      // Persist current role workspace before leaving it
      if (roleChanged) {
        this.persistWorkspaces();
      }
      const nextSessionId = options?.serverSessionId || makeId('rs');
      this.session = {
        sessionId: nextSessionId,
        role: nextRole,
        assignedAt: Date.now(),
        permissionHash: computePermissionHash(nextRole),
        source,
      };

      // Drop queued/pending commands belonging to the revoked role session
      this.commands = this.commands.map((cmd) =>
        cmd.sessionId === previousSessionId && (cmd.status === 'pending' || cmd.status === 'queued_offline')
          ? { ...cmd, status: 'rejected', reason: 'Previous role session revoked.' }
          : cmd
      );

      // Filter notifications against the new role's authorized categories
      const allowedCats = new Set(getRoleTabletProfile(nextRole).notificationCategories);
      this.notifications = this.notifications.filter((n) => allowedCats.has(n.category));

      // Clear emergency workspace restore pointer so it cannot leak across roles
      this.preEmergencyWorkspaceId = null;

      // Load and permission-validate workspaces for the new role
      const loaded = this.loadWorkspaces(nextRole);
      this.workspaces = loaded.workspaces;
      this.activeWorkspaceId = loaded.activeWorkspaceId;

      // Re-sanitize preferences shortcuts against the new role
      this.preferences = this.sanitizeShortcutsForRole(this.preferences, nextRole);

      this.recordAudit({
        action: 'role_transition',
        category: 'session',
        outcome: 'info',
        detail: `${previousRole} (${previousSessionId.slice(-6)}) -> ${nextRole} (${nextSessionId.slice(-6)}) [${source}]`,
        source,
      });

      this.dispatchFeedback('switch');
      this.emit();
      return { previousSessionId, newSessionId: nextSessionId, roleChanged };
    }

    return {
      previousSessionId,
      newSessionId: this.session.sessionId,
      roleChanged: false,
    };
  }

  public getActiveWorkspace(): TabletWorkspace {
    const found = this.workspaces.find((w) => w.id === this.activeWorkspaceId);
    if (found) return found;
    const fallback = createDefaultWorkspace(this.session.role, {
      chernobogDiscovered: this.chernobogDiscovered,
    });
    this.workspaces = [fallback];
    this.activeWorkspaceId = fallback.id;
    return fallback;
  }

  public setActiveScreen(screenId: TabletScreenId): boolean {
    if (!isScreenAuthorized(this.session.role, screenId, { chernobogDiscovered: this.chernobogDiscovered })) {
      this.recordAudit({
        action: `open_screen:${screenId}`,
        category: 'security',
        outcome: 'denied',
        detail: `Unauthorized screen blocked for ${this.session.role}.`,
        source: 'local',
      });
      this.dispatchFeedback('deny');
      return false;
    }
    const ws = this.getActiveWorkspace();
    const tabs = ws.tabs.includes(screenId) ? ws.tabs : [...ws.tabs, screenId];
    const panels = ws.panels.some((p) => p.screenId === screenId)
      ? ws.panels.map((p) => (p.screenId === screenId ? { ...p, hidden: false } : p))
      : [
          ...ws.panels,
          { screenId, pinned: false, hidden: false, order: ws.panels.length, widthPercent: 50 },
        ];
    this.updateActiveWorkspace({
      ...ws,
      tabs,
      panels,
      activeScreen: screenId,
      splitScreen: ws.splitScreen === screenId ? null : ws.splitScreen,
      updatedAt: Date.now(),
    });
    this.dispatchFeedback('tap');
    return true;
  }

  public togglePinPanel(screenId: TabletScreenId): void {
    const ws = this.getActiveWorkspace();
    const panels = ws.panels.map((p) =>
      p.screenId === screenId ? { ...p, pinned: !p.pinned } : p
    );
    this.updateActiveWorkspace({ ...ws, panels, updatedAt: Date.now() });
  }

  public toggleHidePanel(screenId: TabletScreenId): void {
    const ws = this.getActiveWorkspace();
    if (screenId === 'role_dashboard') return; // Keep role home accessible
    const panels = ws.panels.map((p) =>
      p.screenId === screenId ? { ...p, hidden: !p.hidden } : p
    );
    const activeHidden = panels.find((p) => p.screenId === ws.activeScreen)?.hidden;
    const nextActive = activeHidden
      ? panels.find((p) => !p.hidden)?.screenId ?? 'role_dashboard'
      : ws.activeScreen;
    this.updateActiveWorkspace({
      ...ws,
      panels,
      activeScreen: nextActive,
      splitScreen: ws.splitScreen === screenId ? null : ws.splitScreen,
      updatedAt: Date.now(),
    });
  }

  public movePanelOrder(screenId: TabletScreenId, direction: -1 | 1): void {
    const ws = this.getActiveWorkspace();
    const ordered = [...ws.panels].sort((a, b) => a.order - b.order);
    const idx = ordered.findIndex((p) => p.screenId === screenId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    const panels = ordered.map((p, i) => ({ ...p, order: i }));
    const tabs = panels.map((p) => p.screenId);
    this.updateActiveWorkspace({ ...ws, panels, tabs, updatedAt: Date.now() });
  }

  public setSplitView(screenId: TabletScreenId | null, ratio?: number): boolean {
    if (screenId !== null) {
      if (!isScreenAuthorized(this.session.role, screenId, { chernobogDiscovered: this.chernobogDiscovered })) {
        this.dispatchFeedback('deny');
        return false;
      }
    }
    const ws = this.getActiveWorkspace();
    this.updateActiveWorkspace({
      ...ws,
      splitScreen: screenId === ws.activeScreen ? null : screenId,
      splitRatio: typeof ratio === 'number' ? clamp(ratio, 0.3, 0.7) : ws.splitRatio,
      updatedAt: Date.now(),
    });
    return true;
  }

  public setDockSide(side: 'left' | 'right'): void {
    const ws = this.getActiveWorkspace();
    this.updateActiveWorkspace({ ...ws, dockSide: side, updatedAt: Date.now() });
  }

  public createWorkspace(name: string, baseTabs?: TabletScreenId[]): TabletWorkspace {
    const trimmed = name.trim().slice(0, 32) || `Layout ${this.workspaces.length + 1}`;
    const tabs = sanitizeWorkspaceTabs(
      this.session.role,
      baseTabs ?? this.getActiveWorkspace().tabs,
      { chernobogDiscovered: this.chernobogDiscovered }
    );
    const ws: TabletWorkspace = {
      id: makeId('ws'),
      name: trimmed,
      role: this.session.role,
      tabs,
      activeScreen: tabs[0] ?? 'role_dashboard',
      splitScreen: null,
      splitRatio: 0.52,
      dockSide: this.getActiveWorkspace().dockSide,
      panels: buildDefaultPanels(tabs),
      updatedAt: Date.now(),
    };
    this.workspaces = [...this.workspaces, ws];
    this.activeWorkspaceId = ws.id;
    this.persistWorkspaces();
    this.recordAudit({
      action: 'workspace_create',
      category: 'workspace',
      outcome: 'info',
      detail: `Created workspace "${trimmed}".`,
      source: 'local',
    });
    this.emit();
    return ws;
  }

  public switchWorkspace(workspaceId: string): boolean {
    const found = this.workspaces.find((w) => w.id === workspaceId);
    if (!found) return false;
    this.activeWorkspaceId = found.id;
    this.persistWorkspaces();
    this.emit();
    return true;
  }

  public deleteWorkspace(workspaceId: string): boolean {
    if (this.workspaces.length <= 1) return false;
    const next = this.workspaces.filter((w) => w.id !== workspaceId);
    if (next.length === this.workspaces.length) return false;
    this.workspaces = next;
    if (this.activeWorkspaceId === workspaceId) {
      this.activeWorkspaceId = next[0].id;
    }
    this.persistWorkspaces();
    this.emit();
    return true;
  }

  public resetActiveWorkspace(): void {
    const def = createDefaultWorkspace(this.session.role, {
      chernobogDiscovered: this.chernobogDiscovered,
    });
    const current = this.getActiveWorkspace();
    this.updateActiveWorkspace({
      ...def,
      id: current.id,
      name: current.name,
    });
    this.recordAudit({
      action: 'workspace_reset',
      category: 'workspace',
      outcome: 'info',
      detail: `Reset "${current.name}" to ${this.session.role} default layout.`,
      source: 'local',
    });
  }

  public applySuggestedLayout(suggestionId: string): boolean {
    const suggestion = this.getSuggestions().find((s) => s.id === suggestionId);
    if (!suggestion) return false;
    const tabs = sanitizeWorkspaceTabs(this.session.role, suggestion.tabs, {
      chernobogDiscovered: this.chernobogDiscovered,
    });
    const splitScreen =
      suggestion.splitScreen &&
      isScreenAuthorized(this.session.role, suggestion.splitScreen, {
        chernobogDiscovered: this.chernobogDiscovered,
      })
        ? suggestion.splitScreen
        : null;
    const ws = this.getActiveWorkspace();
    this.updateActiveWorkspace({
      ...ws,
      tabs,
      panels: buildDefaultPanels(tabs),
      activeScreen: tabs[0] ?? 'role_dashboard',
      splitScreen,
      updatedAt: Date.now(),
    });
    this.dispatchFeedback('confirm');
    return true;
  }

  public getSuggestions(): TabletLayoutSuggestion[] {
    const role = this.session.role;
    const list: TabletLayoutSuggestion[] = [];
    const filter = (tabs: TabletScreenId[]) =>
      sanitizeWorkspaceTabs(role, tabs, { chernobogDiscovered: this.chernobogDiscovered });

    if (this.emergency.active) {
      const emerTabs: TabletScreenId[] =
        role === 'security' || role === 'admin_security'
          ? ['emergency_response', 'security', 'cctv', 'role_dashboard']
          : role === 'engineer'
            ? ['structural_health', 'maintenance', 'pipe_network', 'role_dashboard']
            : role === 'operator' || role === 'admin_dam'
              ? ['emergency_response', 'emergency_valves', 'structural_health', 'dam_map']
              : ['dam_map', 'blood_moon_monitor', 'role_dashboard'];
      const valid = filter(emerTabs);
      list.push({
        id: 'sug_emergency',
        title: 'Emergency Response Focus',
        reason: `Active alert: ${this.emergency.summary}`,
        tabs: valid,
        splitScreen: valid[1] ?? null,
        priority: 'high',
      });
    }

    if (this.inputDevice === 'touch') {
      const compactTabs = filter(getRoleTabletProfile(role).defaultTabs.slice(0, 4));
      list.push({
        id: 'sug_touch',
        title: 'Touch Compact Layout',
        reason: 'Streamlined 4-tab view for handheld touch controls.',
        tabs: compactTabs,
        splitScreen: null,
        priority: 'normal',
      });
    } else {
      const profile = getRoleTabletProfile(role);
      const valid = filter([...profile.defaultTabs]);
      list.push({
        id: 'sug_role_split',
        title: `${profile.shortLabel} Dual-Pane Desk`,
        reason: 'Pin your primary operational view alongside live monitoring.',
        tabs: valid,
        splitScreen: valid.length > 1 ? valid[1] : null,
        priority: 'normal',
      });
    }

    return list;
  }

  private updateActiveWorkspace(ws: TabletWorkspace): void {
    const clean = sanitizeWorkspace(ws, this.session.role, {
      chernobogDiscovered: this.chernobogDiscovered,
    });
    this.workspaces = this.workspaces.map((item) => (item.id === clean.id ? clean : item));
    this.activeWorkspaceId = clean.id;
    this.persistWorkspaces();
    this.emit();
  }

  public updateEmergencyTelemetry(telemetry: EmergencyTelemetryInput | null | undefined): TabletEmergencyContext {
    const next = detectEmergencyContext(telemetry, this.session.role);
    const wasActive = this.emergency.active;
    this.emergency = next;

    if (!wasActive && next.active) {
      this.preEmergencyWorkspaceId = this.activeWorkspaceId;
      this.pushNotification({
        dedupKey: `emergency:${next.triggers.join('|')}`,
        category: 'emergency',
        severity: next.severity === 'critical' ? 'emergency' : 'critical',
        title: next.severity === 'critical' ? 'Emergency Alert Active' : 'Elevated Hazard Status',
        message: next.summary,
        persistent: true,
        screenHint: next.recommendedScreen,
      });
      this.recordAudit({
        action: 'emergency_enter',
        category: 'emergency',
        outcome: 'info',
        detail: next.summary,
        source: 'local',
      });
      this.dispatchFeedback('emergency');
      this.emit();
    } else if (wasActive && !next.active) {
      // Restore previous workspace when emergency resolves
      if (this.preEmergencyWorkspaceId && this.workspaces.some((w) => w.id === this.preEmergencyWorkspaceId)) {
        this.activeWorkspaceId = this.preEmergencyWorkspaceId;
      }
      this.preEmergencyWorkspaceId = null;
      this.recordAudit({
        action: 'emergency_clear',
        category: 'emergency',
        outcome: 'info',
        detail: 'Emergency cleared; restored standard workspace.',
        source: 'local',
      });
      this.emit();
    }
    return next;
  }

  public enqueueCommand(params: {
    action: string;
    targetIdx?: number;
    extraValue?: number | string | boolean;
    priority?: TabletCommandPriority;
    online: boolean;
    scadaJammed?: boolean;
  }): {
    accepted: boolean;
    command: TabletQueuedCommand;
  } {
    const now = Date.now();
    const priority = params.priority ?? 'normal';
    const sessionValid = !this.revokedSessions.has(this.session.sessionId);

    const validation = validateTabletCommand({
      role: this.session.role,
      sessionValid,
      action: params.action,
      scadaJammed: params.scadaJammed,
      targetIdx: params.targetIdx,
      extraValue: params.extraValue,
    });

    if (!validation.allowed) {
      const rejected: TabletQueuedCommand = {
        commandId: makeId('cmd'),
        action: params.action,
        targetIdx: params.targetIdx,
        extraValue: params.extraValue,
        priority,
        role: this.session.role,
        sessionId: this.session.sessionId,
        createdAt: now,
        status: 'rejected',
        reason: validation.reason,
      };
      this.pushCommand(rejected);
      this.recordAudit({
        action: params.action,
        category: 'security',
        outcome: 'denied',
        detail: validation.reason,
        source: 'local',
      });
      this.dispatchFeedback('deny');
      this.emit();
      return { accepted: false, command: rejected };
    }

    // Duplicate prevention within short window
    const duplicate = this.commands.find(
      (c) =>
        (c.status === 'pending' || c.status === 'queued_offline') &&
        c.action === params.action &&
        c.targetIdx === params.targetIdx &&
        c.extraValue === params.extraValue &&
        now - c.createdAt < DEDUP_WINDOW_MS
    );
    if (duplicate) {
      const dupCmd: TabletQueuedCommand = {
        commandId: makeId('cmd'),
        action: params.action,
        targetIdx: params.targetIdx,
        extraValue: params.extraValue,
        priority,
        role: this.session.role,
        sessionId: this.session.sessionId,
        createdAt: now,
        status: 'duplicate',
        reason: 'Duplicate rapid command ignored.',
        conflictWithId: duplicate.commandId,
      };
      this.pushCommand(dupCmd);
      this.emit();
      return { accepted: false, command: dupCmd };
    }

    // Conflict detection against active opposing commands
    const conflict = this.commands.find((c) => {
      if (c.status !== 'pending' && c.status !== 'queued_offline') return false;
      return CONFLICT_PAIRS.some(
        ([a, b]) =>
          (params.action === a && c.action === b) || (params.action === b && c.action === a)
      );
    });
    if (conflict) {
      const conflictCmd: TabletQueuedCommand = {
        commandId: makeId('cmd'),
        action: params.action,
        targetIdx: params.targetIdx,
        extraValue: params.extraValue,
        priority,
        role: this.session.role,
        sessionId: this.session.sessionId,
        createdAt: now,
        status: 'conflict',
        reason: `Conflicts with active command "${conflict.action}".`,
        conflictWithId: conflict.commandId,
      };
      this.pushCommand(conflictCmd);
      this.recordAudit({
        action: params.action,
        category: 'command',
        outcome: 'denied',
        detail: conflictCmd.reason ?? 'Command conflict.',
        source: 'local',
      });
      this.dispatchFeedback('deny');
      this.emit();
      return { accepted: false, command: conflictCmd };
    }

    if (!params.online) {
      const safeOffline = OFFLINE_QUEUE_SAFE_ACTIONS.has(params.action);
      if (!safeOffline) {
        const blockedOffline: TabletQueuedCommand = {
          commandId: makeId('cmd'),
          action: params.action,
          targetIdx: params.targetIdx,
          extraValue: params.extraValue,
          priority,
          role: this.session.role,
          sessionId: this.session.sessionId,
          createdAt: now,
          status: 'rejected',
          reason: 'Action requires a live server connection and cannot be queued offline.',
        };
        this.pushCommand(blockedOffline);
        this.recordAudit({
          action: params.action,
          category: 'command',
          outcome: 'denied',
          detail: blockedOffline.reason ?? 'Blocked offline.',
          source: 'local',
        });
        this.dispatchFeedback('deny');
        this.emit();
        return { accepted: false, command: blockedOffline };
      }
      const queued: TabletQueuedCommand = {
        commandId: makeId('cmd'),
        action: params.action,
        targetIdx: params.targetIdx,
        extraValue: params.extraValue,
        priority,
        role: this.session.role,
        sessionId: this.session.sessionId,
        createdAt: now,
        status: 'queued_offline',
        reason: 'Queued offline — will be re-validated on reconnect.',
      };
      this.pushCommand(queued);
      this.recordAudit({
        action: params.action,
        category: 'command',
        outcome: 'queued',
        detail: 'Queued offline pending reconnect re-validation.',
        source: 'local',
      });
      this.emit();
      return { accepted: true, command: queued };
    }

    const pending: TabletQueuedCommand = {
      commandId: makeId('cmd'),
      action: params.action,
      targetIdx: params.targetIdx,
      extraValue: params.extraValue,
      priority,
      role: this.session.role,
      sessionId: this.session.sessionId,
      createdAt: now,
      status: 'pending',
    };
    this.pushCommand(pending);
    this.recordAudit({
      action: params.action,
      category: 'command',
      outcome: 'allowed',
      detail: `Submitted (${priority})`,
      source: 'local',
    });
    this.dispatchFeedback('confirm');
    this.emit();
    return { accepted: true, command: pending };
  }

  public markCommandResult(commandId: string, ok: boolean, reason?: string): void {
    const idx = this.commands.findIndex((c) => c.commandId === commandId);
    if (idx < 0) return;
    const prev = this.commands[idx];
    this.commands[idx] = {
      ...prev,
      status: ok ? 'approved' : 'rejected',
      reason: reason ?? (ok ? 'Confirmed by server.' : 'Rejected by server.'),
    };
    if (!ok) {
      this.recordAudit({
        action: prev.action,
        category: 'security',
        outcome: 'denied',
        detail: reason ?? 'Server rejected command.',
        source: 'server',
      });
      this.pushNotification({
        dedupKey: `cmd_deny:${prev.action}`,
        category: 'command',
        severity: 'warning',
        title: 'Command Rejected',
        message: reason ?? `${prev.action} was denied by server authorization.`,
      });
      this.dispatchFeedback('deny');
    }
    this.emit();
  }

  /**
   * Re-validate and extract all offline-queued commands matching the active session
   * for transmission via tablet:command_batch on reconnect.
   */
  public drainOfflineQueueForReconnect(): TabletQueuedCommand[] {
    const ready: TabletQueuedCommand[] = [];
    const sessionValid = !this.revokedSessions.has(this.session.sessionId);

    this.commands = this.commands.map((cmd) => {
      if (cmd.status !== 'queued_offline') return cmd;
      if (cmd.sessionId !== this.session.sessionId || cmd.role !== this.session.role) {
        return { ...cmd, status: 'rejected', reason: 'Role changed while offline; command dropped.' };
      }
      const check = validateTabletCommand({
        role: this.session.role,
        sessionValid,
        action: cmd.action,
        targetIdx: cmd.targetIdx,
        extraValue: cmd.extraValue,
      });
      if (!check.allowed) {
        return { ...cmd, status: 'rejected', reason: check.reason };
      }
      const updated: TabletQueuedCommand = {
        ...cmd,
        status: 'pending',
        reason: 'Re-validating with server.',
      };
      ready.push(updated);
      return updated;
    });

    ready.sort((a, b) => {
      const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      return p !== 0 ? p : a.createdAt - b.createdAt;
    });

    if (ready.length > 0) {
      this.emit();
    }
    return ready;
  }

  private pushCommand(cmd: TabletQueuedCommand): void {
    this.commands = [cmd, ...this.commands].slice(0, MAX_COMMANDS);
  }

  public pushNotification(input: {
    dedupKey?: string;
    category: NotificationCategory;
    severity: NotificationSeverity;
    title: string;
    message: string;
    persistent?: boolean;
    screenHint?: TabletScreenId;
  }): TabletNotification | null {
    const profile = getRoleTabletProfile(this.session.role);
    if (!profile.notificationCategories.includes(input.category)) {
      return null;
    }
    const dedupKey = input.dedupKey ?? `${input.category}:${input.title}:${input.message}`;
    const now = Date.now();
    const existing = this.notifications.find(
      (n) => !n.dismissed && n.dedupKey === dedupKey && now - n.timestamp < 8000
    );
    if (existing) {
      existing.timestamp = now;
      existing.message = input.message;
      this.emit();
      return existing;
    }

    const channels: NotificationChannel[] = ['tablet'];
    if (input.severity === 'critical' || input.severity === 'emergency') {
      channels.push('hud');
    }
    if (input.severity === 'emergency') {
      channels.push('emergency_banner');
    }

    const screenHint =
      input.screenHint && isScreenAuthorized(this.session.role, input.screenHint)
        ? input.screenHint
        : undefined;

    const note: TabletNotification = {
      id: makeId('ntf'),
      dedupKey,
      category: input.category,
      severity: input.severity,
      title: input.title.slice(0, 80),
      message: input.message.slice(0, 240),
      timestamp: now,
      read: false,
      dismissed: false,
      persistent: Boolean(input.persistent || input.severity === 'emergency'),
      channels,
      screenHint,
    };
    this.notifications = [note, ...this.notifications].slice(0, MAX_NOTIFICATIONS);
    this.emit();
    return note;
  }

  public markNotificationRead(id: string): void {
    this.notifications = this.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    this.emit();
  }

  public markAllNotificationsRead(): void {
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
    this.emit();
  }

  public dismissNotification(id: string): void {
    this.notifications = this.notifications.map((n) =>
      n.id === id ? { ...n, dismissed: true, read: true } : n
    );
    this.emit();
  }

  public clearNonPersistentNotifications(): void {
    this.notifications = this.notifications.filter((n) => n.persistent && !n.dismissed);
    this.emit();
  }

  public getUnreadCriticalCount(): number {
    return this.notifications.filter(
      (n) => !n.dismissed && !n.read && (n.severity === 'critical' || n.severity === 'emergency')
    ).length;
  }

  public recordAudit(entry: {
    action: string;
    category: TabletAuditEntry['category'];
    outcome: TabletAuditEntry['outcome'];
    detail: string;
    source: 'local' | 'server';
    actorId?: string;
    role?: TeamRole;
    sessionId?: string;
    timestamp?: number;
  }): void {
    const clean: TabletAuditEntry = {
      id: makeId('aud'),
      timestamp: entry.timestamp ?? Date.now(),
      role: entry.role ?? this.session.role,
      sessionId: entry.sessionId ?? this.session.sessionId,
      actorId: entry.actorId ?? 'local',
      action: entry.action.slice(0, 64),
      category: entry.category,
      outcome: entry.outcome,
      // Guard against accidentally logging tokens or secrets.
      detail: entry.detail.replace(/token=[^&\s]+/gi, 'token=[redacted]').slice(0, 200),
      source: entry.source,
    };
    this.auditLog = [clean, ...this.auditLog].slice(0, MAX_AUDIT_ENTRIES);
  }

  public mergeServerAuditLog(entries: TabletAuditEntry[]): void {
    const existingIds = new Set(this.auditLog.map((e) => e.id));
    const added = entries.filter((e) => !existingIds.has(e.id));
    if (added.length === 0) return;
    this.auditLog = [...added, ...this.auditLog]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_AUDIT_ENTRIES);
    this.lastSyncAt = Date.now();
    this.emit();
  }

  public getScopedAuditLog(query?: string): TabletAuditEntry[] {
    const canViewAll = hasPermission(this.session.role, 'audit.all');
    const q = (query ?? '').trim().toLowerCase();
    return this.auditLog.filter((entry) => {
      if (!canViewAll && entry.role !== this.session.role && entry.sessionId !== this.session.sessionId) {
        return false;
      }
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q) ||
        entry.role.toLowerCase().includes(q) ||
        entry.outcome.toLowerCase().includes(q)
      );
    });
  }

  public updatePreferences(partial: Partial<TabletPreferences>): void {
    const merged: TabletPreferences = {
      ...this.preferences,
      ...partial,
      textScale: clamp(partial.textScale ?? this.preferences.textScale, 0.9, 1.3),
      uiScale: clamp(partial.uiScale ?? this.preferences.uiScale, 0.9, 1.2),
      iconScale: clamp(partial.iconScale ?? this.preferences.iconScale, 0.9, 1.25),
      notificationsVolume: clamp(
        partial.notificationsVolume ?? this.preferences.notificationsVolume,
        0,
        1
      ),
    };
    this.preferences = this.sanitizeShortcutsForRole(merged, this.session.role);
    this.persistPreferences();
    this.emit();
  }

  public remapShortcut(
    shortcutId: string,
    key: string
  ): { ok: boolean; reason: string } {
    const cleanKey = key.trim().toLowerCase().slice(0, 12);
    if (!cleanKey) {
      return { ok: false, reason: 'Key binding cannot be empty.' };
    }
    if (cleanKey === 'escape') {
      return { ok: false, reason: 'Escape is reserved for closing the tablet.' };
    }
    const mappedAction = SHORTCUT_ACTION_PERMISSION_MAP[shortcutId];
    if (mappedAction && !isActionAuthorized(this.session.role, mappedAction)) {
      return { ok: false, reason: `Action "${mappedAction}" is not authorized for your role.` };
    }
    const conflict = Object.entries(this.preferences.shortcuts).find(
      ([id, existingKey]) => id !== shortcutId && existingKey.toLowerCase() === cleanKey
    );
    if (conflict) {
      return { ok: false, reason: `Key "${cleanKey}" is already bound to ${conflict[0]}.` };
    }
    this.preferences = {
      ...this.preferences,
      shortcuts: { ...this.preferences.shortcuts, [shortcutId]: cleanKey },
    };
    this.persistPreferences();
    this.emit();
    return { ok: true, reason: `Bound ${shortcutId} to "${cleanKey}".` };
  }

  private sanitizeShortcutsForRole(prefs: TabletPreferences, role: TeamRole): TabletPreferences {
    const clean: Record<string, string> = {};
    for (const [id, key] of Object.entries(prefs.shortcuts ?? {})) {
      const action = SHORTCUT_ACTION_PERMISSION_MAP[id];
      if (action && !isActionAuthorized(role, action)) continue;
      if (typeof key === 'string' && key.trim().length > 0 && key.toLowerCase() !== 'escape') {
        clean[id] = key.trim().toLowerCase().slice(0, 12);
      }
    }
    return { ...prefs, shortcuts: clean };
  }

  public setInputDevice(device: InputDeviceKind): void {
    this.detectedDevices.add(device);
    if (this.inputDevice !== device) {
      this.inputDevice = device;
      this.emit();
    }
  }

  public markSynced(): void {
    this.lastSyncAt = Date.now();
    this.emit();
  }

  public checkVersionCompatibility(remoteVersion?: string): VersionCompatibilityReport {
    const remote = remoteVersion || TABLET_SYSTEM_VERSION;
    const compatible = isVersionCompatible(remote);
    this.compatibility = {
      compatible,
      localVersion: TABLET_SYSTEM_VERSION,
      remoteVersion: remote,
      schemaVersion: TABLET_SCHEMA_VERSION,
      rollbackRecommended: !compatible,
      message: compatible
        ? `Compatible (client v${TABLET_SYSTEM_VERSION}, server v${remote}).`
        : `Major version mismatch (client v${TABLET_SYSTEM_VERSION}, server v${remote}). Re-sync or reload recommended.`,
    };
    if (!compatible) {
      this.recordAudit({
        action: 'version_mismatch',
        category: 'system',
        outcome: 'info',
        detail: this.compatibility.message,
        source: 'server',
      });
    }
    this.emit();
    return this.compatibility;
  }

  public getSnapshot(): TabletSnapshot {
    const activeNotes = this.notifications.filter((n) => !n.dismissed);
    return {
      session: { ...this.session },
      workspace: this.getActiveWorkspace(),
      workspaces: [...this.workspaces],
      preferences: { ...this.preferences, shortcuts: { ...this.preferences.shortcuts } },
      notifications: activeNotes,
      unreadCount: activeNotes.filter((n) => !n.read).length,
      unreadCriticalCount: this.getUnreadCriticalCount(),
      commands: [...this.commands],
      auditLog: this.getScopedAuditLog(),
      emergency: { ...this.emergency, triggers: [...this.emergency.triggers] },
      preEmergencyWorkspaceId: this.preEmergencyWorkspaceId,
      inputDevice: this.inputDevice,
      detectedDevices: Array.from(this.detectedDevices),
      lastSyncAt: this.lastSyncAt,
      compatibility: { ...this.compatibility },
      suggestions: this.getSuggestions(),
    };
  }

  private loadWorkspaces(role: TeamRole): { workspaces: TabletWorkspace[]; activeWorkspaceId: string } {
    const raw = safeStorageGet(`${WS_STORAGE_PREFIX}${role}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as TabletWorkspaceStore;
        const { checksum, ...payload } = parsed;
        if (
          parsed.role === role &&
          Array.isArray(parsed.workspaces) &&
          parsed.workspaces.length > 0 &&
          checksum === computeChecksum(JSON.stringify(payload))
        ) {
          const sanitized = parsed.workspaces.map((ws) =>
            sanitizeWorkspace(ws, role, { chernobogDiscovered: this.chernobogDiscovered })
          );
          const activeId = sanitized.some((w) => w.id === parsed.activeWorkspaceId)
            ? parsed.activeWorkspaceId
            : sanitized[0].id;
          return { workspaces: sanitized, activeWorkspaceId: activeId };
        }
      } catch {
        // Tampered or corrupt workspace data; fall back safely to role default.
      }
    }
    const def = createDefaultWorkspace(role, { chernobogDiscovered: this.chernobogDiscovered });
    return { workspaces: [def], activeWorkspaceId: def.id };
  }

  private persistWorkspaces(): void {
    const payload = {
      schemaVersion: TABLET_SCHEMA_VERSION,
      systemVersion: TABLET_SYSTEM_VERSION,
      role: this.session.role,
      activeWorkspaceId: this.activeWorkspaceId,
      workspaces: this.workspaces,
    };
    const store: TabletWorkspaceStore = {
      ...payload,
      checksum: computeChecksum(JSON.stringify(payload)),
    };
    safeStorageSet(`${WS_STORAGE_PREFIX}${this.session.role}`, JSON.stringify(store));
  }

  private loadPreferences(role: TeamRole): TabletPreferences {
    const fallback = defaultPreferences(role);
    const raw = safeStorageGet(PREF_STORAGE_KEY);
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw) as Partial<TabletPreferences>;
      return this.sanitizeShortcutsForRole(
        {
          ...fallback,
          ...parsed,
          textScale: clamp(parsed.textScale ?? fallback.textScale, 0.9, 1.3),
          uiScale: clamp(parsed.uiScale ?? fallback.uiScale, 0.9, 1.2),
          iconScale: clamp(parsed.iconScale ?? fallback.iconScale, 0.9, 1.25),
          notificationsVolume: clamp(parsed.notificationsVolume ?? fallback.notificationsVolume, 0, 1),
        },
        role
      );
    } catch {
      return fallback;
    }
  }

  private persistPreferences(): void {
    safeStorageSet(PREF_STORAGE_KEY, JSON.stringify(this.preferences));
  }
}
