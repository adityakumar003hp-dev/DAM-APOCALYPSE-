import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Columns2,
  Eye,
  EyeOff,
  Gamepad2,
  HelpCircle,
  History,
  Keyboard,
  LayoutGrid,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type { DamTelemetry } from '../game/types';
import {
  TABLET_SYSTEM_VERSION,
  getRoleTabletProfile,
  hasPermission,
  isActionAuthorized,
  type TabletScreenId,
  type TabletThemeId,
} from '../game/tabletPermissions';
import {
  getRoleHelpDocs,
  type TabletManager,
  type TabletSnapshot,
} from '../game/tabletManager';

export type TabletUtilityTab =
  | 'workspaces'
  | 'abilities'
  | 'notifications'
  | 'queue'
  | 'audit'
  | 'settings';

export interface TabletSubPanelProps {
  activeUtility: TabletUtilityTab;
  manager: TabletManager;
  snapshot: TabletSnapshot;
  telemetry: DamTelemetry;
  screenLabels: Record<string, string>;
  mpConnected: boolean;
  mpReconnecting: boolean;
  onAction: (action: string, targetIdx?: number, extraValue?: unknown) => void;
  onNavigate: (screenId: TabletScreenId) => void;
  onRequestSync?: () => void;
  onClose: () => void;
}

const THEME_OPTIONS: ReadonlyArray<{ id: TabletThemeId | 'role_default'; label: string; hex: string }> = [
  { id: 'role_default', label: 'Role Default', hex: '#94a3b8' },
  { id: 'amber_industrial', label: 'Amber', hex: '#f59e0b' },
  { id: 'crimson_dispatch', label: 'Crimson', hex: '#ef4444' },
  { id: 'cobalt_security', label: 'Cobalt', hex: '#3b82f6' },
  { id: 'emerald_airborne', label: 'Emerald', hex: '#10b981' },
  { id: 'cyan_command', label: 'Cyan', hex: '#38bdf8' },
  { id: 'violet_defense', label: 'Violet', hex: '#a855f7' },
];

export const TabletSubPanels: React.FC<TabletSubPanelProps> = ({
  activeUtility,
  manager,
  snapshot,
  telemetry,
  screenLabels,
  mpConnected,
  mpReconnecting,
  onAction,
  onNavigate,
  onRequestSync,
  onClose,
}) => {
  const [newWsName, setNewWsName] = useState('');
  const [auditQuery, setAuditQuery] = useState('');
  const [noteSeverityFilter, setNoteSeverityFilter] = useState<string>('all');
  const [shortcutFeedback, setShortcutFeedback] = useState<string | null>(null);
  const [editingShortcut, setEditingShortcut] = useState<string | null>(null);
  const [settingsSubTab, setSettingsSubTab] = useState<'appearance' | 'accessibility' | 'input' | 'help'>('appearance');

  const role = snapshot.session.role;
  const profile = getRoleTabletProfile(role);
  const ws = snapshot.workspace;
  const prefs = snapshot.preferences;
  const helpDocs = getRoleHelpDocs(role);

  const labelFor = (id: TabletScreenId) => screenLabels[id] ?? id.replace(/_/g, ' ');

  return (
    <div className="h-full flex flex-col bg-[#0c1017] border-l border-white/10 overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {activeUtility === 'workspaces' && <LayoutGrid size={15} className="text-sky-300 shrink-0" />}
          {activeUtility === 'abilities' && <Zap size={15} className="text-amber-300 shrink-0" />}
          {activeUtility === 'notifications' && <Bell size={15} className="text-rose-300 shrink-0" />}
          {activeUtility === 'queue' && <RefreshCw size={15} className="text-emerald-300 shrink-0" />}
          {activeUtility === 'audit' && <History size={15} className="text-purple-300 shrink-0" />}
          {activeUtility === 'settings' && <Shield size={15} className="text-slate-200 shrink-0" />}
          <span className="text-xs font-semibold text-slate-100 truncate capitalize">
            {activeUtility === 'queue' ? 'Commands & Sync' : activeUtility === 'settings' ? 'Settings & Help' : activeUtility}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="w-8 h-8 rounded-lg border border-white/10 hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
        >
          <X size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* ================= WORKSPACES & MULTITASKING ================= */}
        {activeUtility === 'workspaces' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-400">Saved {profile.shortLabel} Workspaces</div>
              <div className="space-y-1.5">
                {snapshot.workspaces.map((item) => {
                  const active = item.id === ws.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                        active ? 'bg-sky-500/15 border-sky-400/50' : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => manager.switchWorkspace(item.id)}
                        className="flex-1 text-left text-xs font-semibold text-slate-100 truncate cursor-pointer"
                      >
                        {item.name}
                        <span className="ml-2 text-[11px] font-normal text-slate-400 font-mono-num">
                          {item.tabs.length} tabs
                        </span>
                      </button>
                      {snapshot.workspaces.length > 1 && (
                        <button
                          type="button"
                          onClick={() => manager.deleteWorkspace(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="New workspace name..."
                  maxLength={32}
                  className="flex-1 min-h-[38px] px-3 rounded-lg bg-black/40 border border-white/12 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/60"
                />
                <button
                  type="button"
                  onClick={() => {
                    manager.createWorkspace(newWsName || `Desk ${snapshot.workspaces.length + 1}`);
                    setNewWsName('');
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-sky-500/20 border border-sky-400/40 text-xs font-semibold text-sky-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Save</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold text-slate-400">Intelligent Suggestions</div>
                <button
                  type="button"
                  onClick={() => manager.resetActiveWorkspace()}
                  className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={11} />
                  Reset
                </button>
              </div>
              <div className="space-y-2">
                {snapshot.suggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <Sparkles size={14} className={sug.priority === 'high' ? 'text-amber-300 mt-0.5' : 'text-sky-300 mt-0.5'} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100">{sug.title}</div>
                        <div className="text-[11px] text-slate-400">{sug.reason}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => manager.applySuggestedLayout(sug.id)}
                      className="w-full min-h-[36px] rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-100 cursor-pointer"
                    >
                      Apply Layout
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-400">Split-Pane & Dock Position</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => manager.setDockSide(ws.dockSide === 'left' ? 'right' : 'left')}
                  className="flex-1 min-h-[38px] rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  Sidebar: {ws.dockSide === 'left' ? 'Left' : 'Right'}
                </button>
                <button
                  type="button"
                  disabled={!ws.splitScreen}
                  onClick={() => manager.setSplitView(null)}
                  className="flex-1 min-h-[38px] rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/10 text-xs text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Close Split View
                </button>
              </div>
              <div className="space-y-1.5">
                {ws.panels.map((p, idx) => (
                  <div
                    key={p.screenId}
                    className="bg-black/25 border border-white/8 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(p.screenId)}
                      className={`text-xs truncate cursor-pointer flex-1 text-left ${p.hidden ? 'text-slate-500 line-through' : 'text-slate-200'}`}
                    >
                      {labelFor(p.screenId)}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => manager.setSplitView(p.screenId)}
                        title="Open in Split Pane"
                        className={`p-1.5 rounded hover:bg-white/10 cursor-pointer ${ws.splitScreen === p.screenId ? 'text-sky-300' : 'text-slate-400'}`}
                      >
                        <Columns2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => manager.togglePinPanel(p.screenId)}
                        title={p.pinned ? 'Unpin' : 'Pin'}
                        className={`p-1.5 rounded hover:bg-white/10 cursor-pointer ${p.pinned ? 'text-amber-300' : 'text-slate-400'}`}
                      >
                        {p.pinned ? <Pin size={12} /> : <PinOff size={12} />}
                      </button>
                      {p.screenId !== 'role_dashboard' && (
                        <button
                          type="button"
                          onClick={() => manager.toggleHidePanel(p.screenId)}
                          title={p.hidden ? 'Show' : 'Hide'}
                          className="p-1.5 rounded hover:bg-white/10 text-slate-400 cursor-pointer"
                        >
                          {p.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => manager.movePanelOrder(p.screenId, -1)}
                        className="p-1 rounded hover:bg-white/10 text-slate-400 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === ws.panels.length - 1}
                        onClick={() => manager.movePanelOrder(p.screenId, 1)}
                        className="p-1 rounded hover:bg-white/10 text-slate-400 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ================= ABILITIES & REAL COOLDOWNS ================= */}
        {activeUtility === 'abilities' && (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-400">
              Live status for your real equipped systems and role-authorized abilities.
            </div>
            <div className="space-y-2">
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">Bio-Vision Overlay</div>
                  <div className="text-[11px] text-slate-400">
                    {telemetry.visionMode.enabled
                      ? `Active (${telemetry.visionMode.trackedCount} tracked)`
                      : 'Standby'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isActionAuthorized(role, 'toggle_vision_mode')}
                  onClick={() => onAction('toggle_vision_mode')}
                  className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/10 text-xs font-semibold text-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  Toggle
                </button>
              </div>

              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">Apex Tracker (Voraxis)</div>
                  <div className="text-[11px] text-slate-400">
                    {telemetry.voraxisTracker.enabled ? 'Tracking active' : 'Standby'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isActionAuthorized(role, 'toggle_voraxis_tracker')}
                  onClick={() => onAction('toggle_voraxis_tracker')}
                  className="min-h-[38px] px-3 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/10 text-xs font-semibold text-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  Toggle
                </button>
              </div>

              {isActionAuthorized(role, 'rov_toggle') && (
                <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between">
                    <div className="text-xs font-semibold text-slate-100">Inspection ROV</div>
                    <div className="text-[11px] font-mono-num text-amber-300">
                      {Math.round(telemetry.rov.batteryPct)}% batt
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onAction('rov_toggle')}
                      className="flex-1 min-h-[36px] rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/10 text-xs text-slate-100 cursor-pointer"
                    >
                      {telemetry.rov.deployed ? 'Dock / Toggle' : 'Deploy'}
                    </button>
                    <button
                      type="button"
                      disabled={!telemetry.rov.deployed}
                      onClick={() => onAction('rov_sonar')}
                      className="flex-1 min-h-[36px] rounded-lg border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-xs text-sky-100 disabled:opacity-40 cursor-pointer"
                    >
                      Sonar Ping
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-slate-100">Suit & Hardware Readiness</div>
                <div className="flex justify-between text-slate-300">
                  <span>Jetpack Fuel</span>
                  <span className="font-mono-num">{Math.round(telemetry.jetpackFuel)}%</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Energy Shield</span>
                  <span>{telemetry.shieldActive ? 'Active' : 'Off'}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Flashlight</span>
                  <span>{telemetry.flashlightOn ? 'On' : 'Off'}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Active C4 Charges</span>
                  <span className="font-mono-num">{telemetry.activeC4Count}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Scuba Oxygen</span>
                  <span className="font-mono-num">{Math.round(telemetry.underwater.oxygenPct)}%</span>
                </div>
              </div>

              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-slate-100">Remote Cooldowns</div>
                <div className="flex justify-between text-slate-300">
                  <span>Valve Override</span>
                  <span className="font-mono-num">
                    {telemetry.tabletValveCooldown > 0 ? `${Math.ceil(telemetry.tabletValveCooldown)}s` : 'Ready'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Turbine Pulse</span>
                  <span className="font-mono-num">
                    {telemetry.tabletTurbineCooldown > 0 ? `${Math.ceil(telemetry.tabletTurbineCooldown)}s` : 'Ready'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Turret Reboot</span>
                  <span className="font-mono-num">
                    {telemetry.tabletTurretCooldown > 0 ? `${Math.ceil(telemetry.tabletTurretCooldown)}s` : 'Ready'}
                  </span>
                </div>
                {hasPermission(role, 'admin.god') && (
                  <div className="flex justify-between text-slate-300">
                    <span>Admin Strike</span>
                    <span className="font-mono-num">
                      {telemetry.adminStrikeCooldown > 0 ? `${Math.ceil(telemetry.adminStrikeCooldown)}s` : 'Ready'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= NOTIFICATIONS ================= */}
        {activeUtility === 'notifications' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold text-slate-400">
                {snapshot.unreadCount} unread · {snapshot.unreadCriticalCount} critical
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => manager.markAllNotificationsRead()}
                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/10 text-[11px] text-slate-200 cursor-pointer"
                >
                  Read All
                </button>
                <button
                  type="button"
                  onClick={() => manager.clearNonPersistentNotifications()}
                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/10 text-[11px] text-slate-200 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {['all', 'emergency', 'critical', 'warning', 'info'].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setNoteSeverityFilter(sev)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] capitalize whitespace-nowrap cursor-pointer ${
                    noteSeverityFilter === sev
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                      : 'bg-white/[0.03] border-white/10 text-slate-400'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {snapshot.notifications
                .filter((n) => noteSeverityFilter === 'all' || n.severity === noteSeverityFilter)
                .map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-3 space-y-1.5 ${
                      n.severity === 'emergency'
                        ? 'bg-rose-500/15 border-rose-400/50'
                        : n.severity === 'critical'
                          ? 'bg-amber-500/12 border-amber-400/40'
                          : 'bg-white/[0.03] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-100">{n.title}</div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => manager.markNotificationRead(n.id)}
                            aria-label="Mark read"
                            className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer"
                          >
                            <Check size={12} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => manager.dismissNotification(n.id)}
                          aria-label="Dismiss notification"
                          className="p-1 rounded hover:bg-white/10 text-slate-400 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-300">{n.message}</div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="capitalize">
                        {n.category} · {new Date(n.timestamp).toLocaleTimeString()}
                      </span>
                      {n.screenHint && (
                        <button
                          type="button"
                          onClick={() => onNavigate(n.screenHint!)}
                          className="text-sky-300 hover:underline font-semibold cursor-pointer"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              {snapshot.notifications.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-6">No notifications for {profile.shortLabel}.</div>
              )}
            </div>
          </div>
        )}

        {/* ================= COMMAND QUEUE & SYNC ================= */}
        {activeUtility === 'queue' && (
          <div className="space-y-3">
            <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                  {mpConnected ? (
                    <Wifi size={14} className="text-emerald-300" />
                  ) : (
                    <WifiOff size={14} className="text-amber-300" />
                  )}
                  <span>
                    {mpConnected ? 'Connected' : mpReconnecting ? 'Reconnecting...' : 'Local / Offline'}
                  </span>
                </div>
                {onRequestSync && (
                  <button
                    type="button"
                    onClick={onRequestSync}
                    className="px-2.5 py-1.5 rounded-lg border border-white/12 bg-white/[0.05] hover:bg-white/10 text-[11px] font-semibold text-slate-100 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw size={11} />
                    Sync
                  </button>
                )}
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                Session: {snapshot.session.sessionId.slice(-8)} · Last sync:{' '}
                {snapshot.lastSyncAt ? new Date(snapshot.lastSyncAt).toLocaleTimeString() : 'Local'}
              </div>
              <div className={`text-[11px] ${snapshot.compatibility.compatible ? 'text-emerald-300' : 'text-amber-300'}`}>
                {snapshot.compatibility.message}
              </div>
            </div>

            <div className="space-y-1.5">
              {snapshot.commands.slice(0, 25).map((cmd) => (
                <div
                  key={cmd.commandId}
                  className="bg-black/25 border border-white/8 rounded-lg px-3 py-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-slate-100 truncate">{cmd.action}</span>
                    <span
                      className={`text-[11px] font-semibold capitalize shrink-0 ${
                        cmd.status === 'approved'
                          ? 'text-emerald-300'
                          : cmd.status === 'rejected' || cmd.status === 'conflict'
                            ? 'text-rose-300'
                            : cmd.status === 'queued_offline'
                              ? 'text-amber-300'
                              : 'text-sky-300'
                      }`}
                    >
                      {cmd.status.replace('_', ' ')}
                    </span>
                  </div>
                  {cmd.reason && <div className="text-[11px] text-slate-400">{cmd.reason}</div>}
                </div>
              ))}
              {snapshot.commands.length === 0 && (
                <div className="text-xs text-slate-400 text-center py-6">No tablet commands queued yet.</div>
              )}
            </div>
          </div>
        )}

        {/* ================= AUDIT LOG ================= */}
        {activeUtility === 'audit' && (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-400">
              Scope:{' '}
              <span className="text-slate-200 font-semibold">
                {hasPermission(role, 'audit.all') ? 'Full Complex Audit' : `${profile.shortLabel} Session Only`}
              </span>
            </div>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Search actions, roles, outcomes..."
                className="w-full min-h-[38px] pl-8 pr-3 rounded-lg bg-black/40 border border-white/12 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/60"
              />
            </div>
            <div className="space-y-1.5">
              {manager.getScopedAuditLog(auditQuery).slice(0, 60).map((entry) => (
                <div key={entry.id} className="bg-black/25 border border-white/8 rounded-lg p-2.5 text-[11px] space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-slate-100 truncate">{entry.action}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        entry.outcome === 'denied'
                          ? 'text-rose-300'
                          : entry.outcome === 'allowed'
                            ? 'text-emerald-300'
                            : entry.outcome === 'queued'
                              ? 'text-amber-300'
                              : 'text-slate-400'
                      }`}
                    >
                      {entry.outcome}
                    </span>
                  </div>
                  <div className="text-slate-300">{entry.detail}</div>
                  <div className="text-slate-500 font-mono-num">
                    {entry.role} · {entry.source} · {new Date(entry.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= SETTINGS, ACCESSIBILITY, INPUT & HELP ================= */}
        {activeUtility === 'settings' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-1 bg-black/30 p-1 rounded-lg border border-white/10">
              {(['appearance', 'accessibility', 'input', 'help'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSettingsSubTab(st)}
                  className={`min-h-[34px] rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                    settingsSubTab === st ? 'bg-white/12 text-slate-100' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {settingsSubTab === 'appearance' && (
              <div className="space-y-3">
                <div className="text-[11px] font-semibold text-slate-400">Theme Preset</div>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_OPTIONS.map((th) => {
                    const selected =
                      th.id === 'role_default'
                        ? prefs.themeOverride === null
                        : prefs.themeOverride === th.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() =>
                          manager.updatePreferences({
                            themeOverride: th.id === 'role_default' ? null : th.id,
                          })
                        }
                        className={`min-h-[38px] px-3 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                          selected ? 'bg-white/10 border-white/35 text-white' : 'bg-white/[0.02] border-white/10 text-slate-300'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: th.hex }} />
                        <span className="truncate">{th.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="text-[11px] font-semibold text-slate-400">Performance Mode</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['auto', 'quality', 'balanced', 'low'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => manager.updatePreferences({ perfMode: mode })}
                        className={`min-h-[36px] rounded-lg border text-xs capitalize cursor-pointer ${
                          prefs.perfMode === mode
                            ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                            : 'bg-white/[0.03] border-white/10 text-slate-300'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 font-mono-num pt-2 border-t border-white/10">
                  Version v{TABLET_SYSTEM_VERSION} · Schema v{snapshot.compatibility.schemaVersion}
                </div>
              </div>
            )}

            {settingsSubTab === 'accessibility' && (
              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>Text Scale</span>
                    <span className="font-mono-num">{Math.round(prefs.textScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={1.3}
                    step={0.05}
                    value={prefs.textScale}
                    onChange={(e) => manager.updatePreferences({ textScale: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>UI Scale</span>
                    <span className="font-mono-num">{Math.round(prefs.uiScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.9}
                    max={1.2}
                    step={0.05}
                    value={prefs.uiScale}
                    onChange={(e) => manager.updatePreferences({ uiScale: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>Alert Audio Volume</span>
                    <span className="font-mono-num">{Math.round(prefs.notificationsVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={prefs.notificationsVolume}
                    onChange={(e) => manager.updatePreferences({ notificationsVolume: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>

                <div className="grid grid-cols-1 gap-2 pt-1">
                  {[
                    { key: 'highContrast', label: 'High Contrast Mode', val: prefs.highContrast },
                    { key: 'reducedMotion', label: 'Reduced Motion', val: prefs.reducedMotion },
                    { key: 'simplifiedLayout', label: 'Simplified Dashboard Layout', val: prefs.simplifiedLayout },
                    { key: 'audioAssist', label: 'Audio Feedback Assistance', val: prefs.audioAssist },
                    { key: 'hapticsEnabled', label: 'Touch Haptics (if supported)', val: prefs.hapticsEnabled },
                    { key: 'notificationsMuted', label: 'Mute Alert Sounds', val: prefs.notificationsMuted },
                    { key: 'emergencyAudioEnabled', label: 'Emergency Alert Audio', val: prefs.emergencyAudioEnabled },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => manager.updatePreferences({ [item.key]: !item.val })}
                      className={`min-h-[38px] px-3 rounded-lg border flex items-center justify-between cursor-pointer ${
                        item.val ? 'bg-sky-500/15 border-sky-400/45 text-sky-100' : 'bg-white/[0.03] border-white/10 text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {item.key === 'notificationsMuted' && (item.val ? <VolumeX size={13} /> : <Volume2 size={13} />)}
                        {item.key === 'emergencyAudioEnabled' && (item.val ? <Bell size={13} /> : <BellOff size={13} />)}
                        <span>{item.label}</span>
                      </span>
                      {item.val && <CheckCircle2 size={14} />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {settingsSubTab === 'input' && (
              <div className="space-y-3 text-xs">
                <div className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-400">Active Input Mode</div>
                  <div className="flex items-center gap-2 text-slate-100">
                    {snapshot.inputDevice === 'touch' && <Smartphone size={14} className="text-sky-300" />}
                    {snapshot.inputDevice === 'keyboard_mouse' && <Keyboard size={14} className="text-sky-300" />}
                    {snapshot.inputDevice === 'gamepad' && <Gamepad2 size={14} className="text-sky-300" />}
                    <span className="capitalize">{snapshot.inputDevice.replace('_', ' / ')}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Detected: {snapshot.detectedDevices.map((d) => d.replace('_', '/')).join(' · ')}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400">Safe Shortcut Remapping</div>
                  {Object.entries(prefs.shortcuts).map(([id, key]) => (
                    <div key={id} className="bg-black/25 border border-white/8 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-slate-200 capitalize">{id.replace(/_/g, ' ')}</span>
                      {editingShortcut === id ? (
                        <input
                          autoFocus
                          placeholder="Press key..."
                          onKeyDown={(e) => {
                            e.preventDefault();
                            const res = manager.remapShortcut(id, e.key);
                            setShortcutFeedback(res.reason);
                            if (res.ok) setEditingShortcut(null);
                          }}
                          onBlur={() => setEditingShortcut(null)}
                          className="w-24 px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-xs text-sky-100 text-center focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingShortcut(id)}
                          className="min-w-[44px] px-2.5 py-1 rounded border border-white/15 bg-white/[0.05] text-xs font-mono-num uppercase text-slate-100 cursor-pointer"
                        >
                          {key}
                        </button>
                      )}
                    </div>
                  ))}
                  {shortcutFeedback && (
                    <div className="text-[11px] text-amber-300">{shortcutFeedback}</div>
                  )}
                </div>
              </div>
            )}

            {settingsSubTab === 'help' && (
              <div className="space-y-2.5">
                {helpDocs.map((doc) => (
                  <div key={doc.id} className="bg-white/[0.03] border border-white/10 rounded-lg p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                      <HelpCircle size={13} className="text-sky-300 shrink-0" />
                      <span>{doc.title}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 leading-relaxed">{doc.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
