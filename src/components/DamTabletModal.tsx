import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BloodMoonMonitorPanel } from './BloodMoonMonitorPanel';
import { VoraxisEcosystemDossier } from './VoraxisEcosystemDossier';
import { RoleDashboard } from './RoleDashboards';
import { TabletSubPanels, type TabletUtilityTab } from './TabletSubPanels';
import {
  ROLE_TABLET_PROFILES,
  getRoleTabletProfile,
  isActionAuthorized,
  isScreenAuthorized,
  type TabletScreenId,
} from '../game/tabletPermissions';
import { TabletManager, type TabletSnapshot } from '../game/tabletManager';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Bell,
  Building2,
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  Columns2,
  Compass,
  Crown,
  Droplets,
  Eye,
  Film,
  Flame,
  FlaskConical,
  Gauge,
  HardHat,
  HelpCircle,
  History,
  Home,
  LayoutGrid,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Mountain,
  Move,
  Navigation,
  Power,
  Radar,
  Radio,
  RefreshCw,
  Rewind,
  RotateCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sun,
  Tablet,
  Truck,
  Users,
  Waves,
  Wifi,
  WifiOff,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CinematicEventKind,
  CinematicPreference,
  DamTelemetry,
  DifficultyMode,
  GameModeId,
  StructuralSectionId,
  TimeOfDay,
  VehicleType,
  VisualizationMode,
} from '../game/types';
import { CINEMATIC_EVENT_CATALOG } from '../game/CinematicDirector';
import {
  OCEAN_HABITATS,
  OCEAN_SPECIES_CATALOG,
  SECONDARY_RESERVOIR_EXTRA_LIFE,
} from '../game/marineCatalog';

export type TabletAction =
  | 'pulse_turbine'
  | 'toggle_turbine'
  | 'reboot_turret'
  | 'admin_repair_all'
  | 'admin_water_up'
  | 'admin_water_down'
  | 'primary_gate_set'
  | 'primary_toggle_auto'
  | 'primary_turbine_toggle'
  | 'emv_set'
  | 'emv_auto_toggle'
  | 'emv_ack_alarm'
  | 'emv_threshold'
  | 'pump_toggle'
  | 'treatment_toggle'
  | 'treatment_repair'
  | 'grid_reset_breaker'
  | 'grid_toggle_diesel'
  | 'set_difficulty'
  | 'trigger_disaster'
  | 'rov_toggle'
  | 'rov_sonar'
  | 'teleport_sector'
  | 'set_game_mode'
  | 'set_viz_mode'
  | 'set_cctv'
  | 'repair_section'
  | 'toggle_siren'
  | 'toggle_lockdown'
  | 'broadcast_pa'
  | 'set_time_of_day'
  | 'toggle_rain'
  | 'build_barrier'
  | 'board_vehicle'
  | 'clear_all_disasters'
  | 'reset_career_stats'
  | 'join_room'
  | 'trigger_cinematic_event'
  | 'set_cinematic_pref'
  | 'emergency_seal_dam'
  | 'set_spillway_inspection'
  | 'open_primary_inflow_test'
  | 'composite_gate_set'
  | 'composite_gate_toggle_auto'
  | 'composite_conduit_set'
  | 'composite_repair_all'
  | 'composite_repair_target'
  | 'dispatch_ocean_habitat'
  | 'exit_ocean_expedition'
  | 'vertical_gate_set'
  | 'sluice_gate_set'
  | 'sluice_flush_toggle'
  | 'outlet_irrigation_set'
  | 'outlet_secondary_set'
  | 'outlet_clean_screens'
  | 'large_dam_repair_all'
  | 'save_aquatic_eco'
  | 'reset_aquatic_eco'
  | 'dive_deep_lake'
  | 'dive_primary_pods'
  | 'dive_secondary_pack'
  | 'toggle_vision_mode'
  | 'tiamat_acoustic_test'
  | 'toggle_facility_light'
  | 'toggle_garage_door'
  | 'teleport_facility'
  | 'relocate_building'
  | 'rotate_building'
  | 'scale_building'
  | 'reset_building'
  | 'trigger_manual_destruction'
  | 'trigger_voraxis_ability'
  | 'toggle_voraxis_tracker'
  | 'ecosystem_scan_species'
  | 'ecosystem_survey_habitat'
  | 'ecosystem_disturbance';

interface DamTabletModalProps {
  open: boolean;
  telemetry: DamTelemetry;
  onAction: (action: TabletAction, targetIdx?: number, extraValue?: number | string) => void;
  onClose: () => void;
  tabletManager?: TabletManager;
  mpConnected?: boolean;
  mpReconnecting?: boolean;
  onRequestSync?: () => void;
}

export type CommandScreenId =
  | 'role_dashboard'
  | 'dam_map'
  | 'primary_dam'
  | 'main_dam'
  | 'water_system'
  | 'turbine_control'
  | 'emergency_valves'
  | 'pipe_network'
  | 'electricity'
  | 'structural_health'
  | 'disaster_control'
  | 'cctv'
  | 'weather'
  | 'maintenance'
  | 'water_treatment'
  | 'security'
  | 'pumping_stations'
  | 'emergency_response'
  | 'event_history'
  | 'damage_replay'
  | 'event_cinema'
  | 'tiamat_dossier'
  | 'facilities'
  | 'chernobog_dossier'
  | 'voraxis_dossier'
  | 'blood_moon_monitor';

const SCREENS: Array<{ id: CommandScreenId; code: string; label: string }> = [
  { id: 'role_dashboard', code: '00', label: 'ROLE DASHBOARD' },
  { id: 'dam_map', code: '01', label: 'DAM MAP' },
  { id: 'primary_dam', code: '02', label: 'PRIMARY DAM CONTROL' },
  { id: 'main_dam', code: '03', label: 'SECONDARY DAM CONTROL' },
  { id: 'water_system', code: '04', label: 'WATER SYSTEM' },
  { id: 'turbine_control', code: '05', label: 'TURBINE CONTROL' },
  { id: 'emergency_valves', code: '06', label: 'EMERGENCY VALVES' },
  { id: 'pipe_network', code: '07', label: 'PIPE NETWORK' },
  { id: 'electricity', code: '08', label: 'ELECTRICITY' },
  { id: 'structural_health', code: '09', label: 'STRUCTURAL HEALTH' },
  { id: 'disaster_control', code: '10', label: 'DISASTER CONTROL' },
  { id: 'cctv', code: '11', label: 'CCTV' },
  { id: 'weather', code: '12', label: 'WEATHER' },
  { id: 'maintenance', code: '13', label: 'MAINTENANCE' },
  { id: 'water_treatment', code: '14', label: 'WATER TREATMENT' },
  { id: 'security', code: '15', label: 'SECURITY' },
  { id: 'pumping_stations', code: '16', label: 'PUMPING STATIONS' },
  { id: 'emergency_response', code: '17', label: 'EMERGENCY RESPONSE' },
  { id: 'event_history', code: '18', label: 'EVENT HISTORY' },
  { id: 'damage_replay', code: '19', label: 'DAMAGE REPLAY' },
  { id: 'event_cinema', code: '20', label: 'EVENT CINEMA & ESCAPES' },
  { id: 'tiamat_dossier', code: '21', label: 'TIAMAT-PRIME DOSSIER' },
  { id: 'facilities', code: '22', label: 'FACILITIES & RELOCATION' },
  { id: 'chernobog_dossier', code: '23', label: 'AETHER-CHERNOBOG DOSSIER' },
  { id: 'voraxis_dossier', code: '24', label: 'VORAXIS APEX DOSSIER' },
  { id: 'blood_moon_monitor', code: '25', label: 'BLOOD MOON & TITAN MONITOR' },
];

const DIFFICULTIES: DifficultyMode[] = ['free', 'easy', 'normal', 'hard', 'extreme', 'survival'];

const VIZ_MODES: Array<{ id: VisualizationMode; label: string; desc: string }> = [
  { id: 'normal', label: 'Normal PBR', desc: 'Full realistic daylight/storm materials' },
  { id: 'xray_dam', label: 'X-Ray Dam', desc: 'Translucent concrete + internal rebar & penstocks' },
  { id: 'concrete_cutaway', label: 'Concrete Cutaway', desc: 'Reveals 9 color-coded structural stress blocks' },
  { id: 'blueprint_3d', label: '3D Blueprint', desc: 'Engineering CAD wireframe inspect view' },
  { id: 'water_flow_map', label: 'Water Flow Map', desc: 'Illuminates reservoir, gorge & penstock trajectories' },
  { id: 'construction', label: 'Construction Mode', desc: 'Reveals flood barrier & cofferdam placement zones' },
];

const GAME_MODES: Array<{ id: GameModeId; label: string }> = [
  { id: 'free_operation', label: 'Free Operation' },
  { id: 'disaster_survival', label: 'Disaster Survival' },
  { id: 'underwater_exploration', label: 'Underwater Dive' },
  { id: 'realistic_engineer', label: 'Realistic Engineer' },
  { id: 'construction_mode', label: 'Construction Mode' },
  { id: 'emergency_response', label: 'Emergency Response' },
  { id: 'dam_failure_survival', label: 'Dam Failure Survival' },
  { id: 'extreme_weather', label: 'Extreme Weather' },
];

const BARRIER_SLOTS: Array<{ id: string; label: string; zone: string }> = [
  { id: 'barrier_plaza_east', label: 'Plaza East Flood Wall', zone: 'Main Courtyard' },
  { id: 'barrier_tunnel_mouth', label: 'EMV Tunnel Cofferdam', zone: 'Tunnel Exit' },
  { id: 'barrier_switchyard', label: 'Switchyard Perimeter Curb', zone: '230kV Substation' },
  { id: 'barrier_treatment', label: 'Treatment River Retaining Wall', zone: 'Water Plant' },
];

export const DamTabletModal: React.FC<DamTabletModalProps> = ({
  open,
  telemetry,
  onAction,
  onClose,
  tabletManager,
  mpConnected = telemetry.multiplayer.connected,
  mpReconnecting = telemetry.multiplayer.reconnecting,
  onRequestSync,
}) => {
  const fallbackManagerRef = useRef<TabletManager | null>(null);
  if (!tabletManager && !fallbackManagerRef.current) {
    fallbackManagerRef.current = new TabletManager(telemetry.role);
  }
  const manager = tabletManager ?? fallbackManagerRef.current!;

  const [snapshot, setSnapshot] = useState<TabletSnapshot>(() => manager.getSnapshot());
  const [activeUtility, setActiveUtility] = useState<TabletUtilityTab | null>(null);
  const [paDraft, setPaDraft] = useState('ATTENTION ALL PERSONNEL: REPORT TO ASSIGNED HYDRO STATIONS.');
  const [confirmManualDestruct, setConfirmManualDestruct] = useState(false);
  const [replayIdx, setReplayIdx] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [roomDraft, setRoomDraft] = useState(telemetry.multiplayer.roomId);
  const [ecoZoneFilter, setEcoZoneFilter] = useState<'all' | 'deep_lake' | 'primary_reservoir' | 'secondary_reservoir'>('all');
  const [facilityDamFilter, setFacilityDamFilter] = useState<'all' | 'primary' | 'secondary'>('all');
  const [facilitySectorFilter, setFacilitySectorFilter] = useState<string>('ALL');
  const [selectedRelocateId, setSelectedRelocateId] = useState<string>('prim_admin');
  const [relocateX, setRelocateX] = useState<string>('82');
  const [relocateZ, setRelocateZ] = useState<string>('-390');
  const [relocateScale, setRelocateScale] = useState<number>(1.0);
  const [showAllScreens, setShowAllScreens] = useState<boolean>(false);
  const [nowDateObj, setNowDateObj] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!open) return;
    setNowDateObj(new Date());
    const id = window.setInterval(() => setNowDateObj(new Date()), 15000);
    return () => window.clearInterval(id);
  }, [open]);

  const selectedRelocatable = telemetry.relocatableBuildings.find((r) => r.id === selectedRelocateId) ?? telemetry.relocatableBuildings[0];
  const relocCurrX = selectedRelocatable?.x;
  const relocCurrZ = selectedRelocatable?.z;
  const relocCurrScale = selectedRelocatable?.scale;

  useEffect(() => {
    if (relocCurrX === undefined || relocCurrZ === undefined || relocCurrScale === undefined) return;
    setRelocateX(String(relocCurrX));
    setRelocateZ(String(relocCurrZ));
    setRelocateScale(relocCurrScale);
  }, [selectedRelocateId, relocCurrX, relocCurrZ, relocCurrScale]);

  useEffect(() => {
    if (!replayPlaying || telemetry.damageReplay.length === 0) return;
    const id = window.setInterval(() => {
      setReplayIdx((prev) => (prev + 1) % telemetry.damageReplay.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [replayPlaying, telemetry.damageReplay.length]);

  useEffect(() => {
    const unsub = manager.subscribe(() => setSnapshot(manager.getSnapshot()));
    setSnapshot(manager.getSnapshot());
    return unsub;
  }, [manager]);

  useEffect(() => {
    manager.setChernobogDiscovered(telemetry.aetherChernobog.discovered);
  }, [manager, telemetry.aetherChernobog.discovered]);

  // Keep fallback manager synced with role if no external manager is passed
  useEffect(() => {
    if (!tabletManager && manager.getRole() !== telemetry.role) {
      manager.transitionRoleSession(telemetry.role, {
        source: 'local',
        chernobogDiscovered: telemetry.aetherChernobog.discovered,
      });
    }
  }, [tabletManager, manager, telemetry.role, telemetry.aetherChernobog.discovered]);

  // Sync live emergency telemetry when tablet is open (or active manager updates)
  useEffect(() => {
    if (!open) return;
    manager.updateEmergencyTelemetry(telemetry);
  }, [
    open,
    manager,
    telemetry.breachActive,
    telemetry.evacuationActive,
    telemetry.damIntegrity,
    telemetry.activeFires,
    telemetry.manualDestruction.active,
    telemetry.scadaHack.active,
    telemetry.grid.blackoutActive,
  ]);

  // Detect active input device & universal keyboard / gamepad navigation while open
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (typing) return;
      manager.setInputDevice('keyboard_mouse');
      const shortcuts = manager.getSnapshot().preferences.shortcuts;
      const k = e.key.toLowerCase();
      const visibleTabs = manager.getActiveWorkspace().tabs.filter((t) =>
        isScreenAuthorized(telemetry.role, t, { chernobogDiscovered: telemetry.aetherChernobog.discovered })
      );
      if (k === (shortcuts.tab1 ?? '1') && visibleTabs[0]) manager.setActiveScreen(visibleTabs[0]);
      else if (k === (shortcuts.tab2 ?? '2') && visibleTabs[1]) manager.setActiveScreen(visibleTabs[1]);
      else if (k === (shortcuts.tab3 ?? '3') && visibleTabs[2]) manager.setActiveScreen(visibleTabs[2]);
      else if (k === (shortcuts.emergency ?? 'e')) {
        const emer = manager.getSnapshot().emergency;
        if (emer.active) manager.setActiveScreen(emer.recommendedScreen);
        else setActiveUtility((cur) => (cur === 'notifications' ? null : 'notifications'));
      } else if (k === (shortcuts.help ?? 'h')) {
        setActiveUtility((cur) => (cur === 'settings' ? null : 'settings'));
      } else if (k === (shortcuts.refresh ?? 'r') && onRequestSync) {
        onRequestSync();
      }
    };
    const onTouch = () => manager.setInputDevice('touch');
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouch, { passive: true });

    let lastLb = false;
    let lastRb = false;
    let lastB = false;
    const gpTimer = window.setInterval(() => {
      if (typeof navigator.getGamepads !== 'function') return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const lb = Boolean(pad.buttons[4]?.pressed);
      const rb = Boolean(pad.buttons[5]?.pressed);
      const b = Boolean(pad.buttons[1]?.pressed);
      if (lb || rb || b) manager.setInputDevice('gamepad');
      const visible = manager.getActiveWorkspace().tabs.filter((t) =>
        isScreenAuthorized(telemetry.role, t, { chernobogDiscovered: telemetry.aetherChernobog.discovered })
      );
      if (visible.length > 0 && ((lb && !lastLb) || (rb && !lastRb))) {
        const curIdx = Math.max(0, visible.indexOf(manager.getActiveWorkspace().activeScreen));
        const nextIdx = (curIdx + (rb ? 1 : -1) + visible.length) % visible.length;
        manager.setActiveScreen(visible[nextIdx]);
      }
      if (b && !lastB) {
        if (activeUtility) setActiveUtility(null);
        else onClose();
      }
      lastLb = lb;
      lastRb = rb;
      lastB = b;
    }, 110);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouch);
      window.clearInterval(gpTimer);
    };
  }, [open, manager, telemetry.role, telemetry.aetherChernobog.discovered, onRequestSync, activeUtility, onClose]);

  const screenLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of SCREENS) map[s.id] = s.label;
    return map;
  }, []);

  if (!open) return null;

  const role = telemetry.role;
  const profile = getRoleTabletProfile(role);
  const prefs = snapshot.preferences;
  const activeThemeProfile = prefs.themeOverride
    ? Object.values(ROLE_TABLET_PROFILES).find((p) => p.theme.id === prefs.themeOverride)?.theme ?? profile.theme
    : profile.theme;

  const authorizedScreens = SCREENS.filter((s) =>
    isScreenAuthorized(role, s.id, { chernobogDiscovered: telemetry.aetherChernobog.discovered })
  );
  const panelMap = new Map(snapshot.workspace.panels.map((p) => [p.screenId, p]));
  const visibleSidebarScreens = authorizedScreens.filter((s) => !panelMap.get(s.id)?.hidden);

  const screen: CommandScreenId = isScreenAuthorized(role, snapshot.workspace.activeScreen, {
    chernobogDiscovered: telemetry.aetherChernobog.discovered,
  })
    ? (snapshot.workspace.activeScreen as CommandScreenId)
    : 'role_dashboard';

  const setScreen = (next: CommandScreenId) => {
    manager.setActiveScreen(next as TabletScreenId);
  };

  const dispatchAction = (action: TabletAction, targetIdx?: number, extraValue?: number | string) => {
    if (!isActionAuthorized(role, action)) {
      manager.recordAudit({
        action,
        category: 'security',
        outcome: 'denied',
        detail: `Blocked unauthorized UI action for ${profile.shortLabel}.`,
        source: 'local',
      });
      manager.dispatchFeedback('deny');
      return;
    }
    onAction(action, targetIdx, extraValue);
  };

  const isDamAdmin = role === 'admin_dam';
  const isSecAdmin = role === 'admin_security';
  const splitActive = Boolean(
    snapshot.workspace.splitScreen &&
      snapshot.workspace.splitScreen !== screen &&
      isScreenAuthorized(role, snapshot.workspace.splitScreen, {
        chernobogDiscovered: telemetry.aetherChernobog.discovered,
      })
  );

  const currentReplay =
    telemetry.damageReplay.length > 0
      ? telemetry.damageReplay[Math.min(replayIdx, telemetry.damageReplay.length - 1)]
      : null;

  const integrityColor = (val: number) =>
    val >= 75 ? 'text-emerald-400' : val >= 45 ? 'text-amber-300' : 'text-red-400';

  const transitionClass =
    prefs.reducedMotion || !prefs.animationsEnabled || prefs.perfMode === 'low'
      ? ''
      : 'transition-all duration-150 ease-out';

  const utilityButtons: Array<{ id: TabletUtilityTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'workspaces', label: 'Desks', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'abilities', label: 'Gear', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'notifications', label: 'Alerts', icon: <Bell className="w-3.5 h-3.5" />, badge: snapshot.unreadCount },
    { id: 'queue', label: 'Sync', icon: <RefreshCw className="w-3.5 h-3.5" /> },
    { id: 'audit', label: 'Audit', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
  ];

  const playerLevel = Math.max(1, Math.floor(Math.max(0, telemetry.points) / 500) + 1);
  const levelProgressPct = Math.min(100, Math.round(((Math.max(0, telemetry.points) % 500) / 500) * 100));
  const displayPlayerName = telemetry.multiplayer.playerName?.trim() || 'Operator';
  const clockHHMM = `${String(nowDateObj.getHours()).padStart(2, '0')}:${String(nowDateObj.getMinutes()).padStart(2, '0')}`;
  const dateLabel = nowDateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const canAuthScreen = (sid: TabletScreenId) =>
    isScreenAuthorized(role, sid, { chernobogDiscovered: telemetry.aetherChernobog.discovered });

  const infraNavScreen: CommandScreenId = canAuthScreen('structural_health')
    ? 'structural_health'
    : canAuthScreen('primary_dam')
      ? 'primary_dam'
      : canAuthScreen('main_dam')
        ? 'main_dam'
        : 'dam_map';

  const dossierNavScreen: CommandScreenId = canAuthScreen('voraxis_dossier')
    ? 'voraxis_dossier'
    : canAuthScreen('blood_moon_monitor')
      ? 'blood_moon_monitor'
      : 'tiamat_dossier';

  const alertBadgeCount = snapshot.unreadCount + telemetry.activeDisasters.length;
  const researchBadgeCount =
    (telemetry.bloodMoon?.phase === 'BLOOD_MOON' ? 1 : 0) + (telemetry.voraxis.awakened ? 1 : 0);

  const primarySidebarItems: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: number;
    onClick: () => void;
    visible: boolean;
  }> = [
    {
      id: 'nav-dashboard',
      label: 'Dashboard',
      icon: <Home className="w-4 h-4 shrink-0" />,
      active: screen === 'role_dashboard' && !activeUtility,
      onClick: () => {
        setActiveUtility(null);
        setScreen('role_dashboard');
      },
      visible: true,
    },
    {
      id: 'nav-map',
      label: 'Map',
      icon: <MapIcon className="w-4 h-4 shrink-0" />,
      active: screen === 'dam_map' && !activeUtility,
      onClick: () => {
        setActiveUtility(null);
        setScreen('dam_map');
      },
      visible: canAuthScreen('dam_map'),
    },
    {
      id: 'nav-infra',
      label: 'Infrastructure',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
      active:
        !activeUtility &&
        (screen === 'structural_health' || screen === 'primary_dam' || screen === 'main_dam'),
      onClick: () => {
        setActiveUtility(null);
        setScreen(infraNavScreen);
      },
      visible: canAuthScreen(infraNavScreen),
    },
    {
      id: 'nav-vehicles',
      label: 'Vehicles',
      icon: <Truck className="w-4 h-4 shrink-0" />,
      active: !activeUtility && screen === 'facilities',
      onClick: () => {
        setActiveUtility(null);
        setScreen('facilities');
      },
      visible: canAuthScreen('facilities'),
    },
    {
      id: 'nav-research',
      label: 'Dossiers',
      icon: <FlaskConical className="w-4 h-4 shrink-0" />,
      active:
        !activeUtility &&
        (screen === 'voraxis_dossier' ||
          screen === 'tiamat_dossier' ||
          screen === 'chernobog_dossier' ||
          screen === 'blood_moon_monitor'),
      badge: researchBadgeCount > 0 ? researchBadgeCount : undefined,
      onClick: () => {
        setActiveUtility(null);
        setScreen(dossierNavScreen);
      },
      visible: canAuthScreen(dossierNavScreen),
    },
    {
      id: 'nav-multiplayer',
      label: 'Multiplayer',
      icon: <Users className="w-4 h-4 shrink-0" />,
      active: activeUtility === 'queue',
      onClick: () => setActiveUtility((cur) => (cur === 'queue' ? null : 'queue')),
      visible: true,
    },
    {
      id: 'nav-notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4 shrink-0" />,
      active: activeUtility === 'notifications',
      badge: alertBadgeCount > 0 ? alertBadgeCount : undefined,
      onClick: () => setActiveUtility((cur) => (cur === 'notifications' ? null : 'notifications')),
      visible: true,
    },
    {
      id: 'nav-settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
      active: activeUtility === 'settings',
      onClick: () => setActiveUtility((cur) => (cur === 'settings' ? null : 'settings')),
      visible: true,
    },
    {
      id: 'nav-help',
      label: 'Workspaces',
      icon: <HelpCircle className="w-4 h-4 shrink-0" />,
      active: activeUtility === 'workspaces',
      onClick: () => setActiveUtility((cur) => (cur === 'workspaces' ? null : 'workspaces')),
      visible: true,
    },
  ];

  const handleEmergencyButton = () => {
    setActiveUtility(null);
    if (canAuthScreen('emergency_response')) {
      setScreen('emergency_response');
    } else if (snapshot.emergency.recommendedScreen && canAuthScreen(snapshot.emergency.recommendedScreen)) {
      setScreen(snapshot.emergency.recommendedScreen as CommandScreenId);
    } else {
      setActiveUtility('notifications');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-1.5 sm:p-3"
      style={{
        fontSize: `${Math.round(prefs.textScale * 100)}%`,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Outer Chamfered Metallic Bezel Frame */}
      <div
        className={`dd-tablet-shell w-full max-w-[1420px] h-[95vh] p-[2px] ${transitionClass}`}
        style={
          {
            '--tablet-accent': prefs.highContrast ? '#ffffff' : activeThemeProfile.accentHex,
            transform: prefs.uiScale !== 1 ? `scale(${Math.min(1.05, prefs.uiScale)})` : undefined,
          } as React.CSSProperties
        }
      >
        <div
          className={`dd-tablet-inner w-full h-full flex flex-col overflow-hidden ${
            prefs.highContrast ? '!bg-black text-white' : 'text-slate-100'
          }`}
        >
          {/* TOP BEZEL HEADER (Matches reference tablet layout) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 bg-[#040c1c]/90 border-b border-white/12 shrink-0">
            {/* Left Logo Lockup */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
                style={{
                  background: `linear-gradient(135deg, color-mix(in srgb, ${activeThemeProfile.accentHex} 32%, #07162e), #050f22)`,
                  borderColor: `color-mix(in srgb, ${activeThemeProfile.accentHex} 68%, #fff)`,
                }}
              >
                <Mountain className="w-5 h-5 text-white" />
              </div>
              <div className="leading-none">
                <div className="font-display italic font-black tracking-tight text-sm sm:text-base text-white whitespace-nowrap">
                  DAM <span className="text-slate-200">DISASTER</span>{' '}
                  <span className="text-rose-500 text-base sm:text-lg">2</span>
                </div>
                <div className="text-[10px] text-slate-400 tracking-wide truncate max-w-[160px]">
                  {profile.title}
                </div>
              </div>
            </div>

            {/* Center Player / Role / Level Cluster */}
            <div className="hidden md:flex items-center gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/12 text-xs font-semibold text-slate-100 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Player: {displayPlayerName}</span>
              </div>

              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold text-white whitespace-nowrap"
                style={{
                  background: `linear-gradient(135deg, color-mix(in srgb, ${activeThemeProfile.accentHex} 36%, #07152a), rgba(7, 19, 39, 0.92))`,
                  borderColor: `color-mix(in srgb, ${activeThemeProfile.accentHex} 82%, #ffffff)`,
                  boxShadow: `0 0 14px color-mix(in srgb, ${activeThemeProfile.accentHex} 34%, transparent)`,
                }}
              >
                <Settings className="w-3.5 h-3.5 shrink-0" style={{ color: activeThemeProfile.accentHex }} />
                <span>Role: {profile.shortLabel}</span>
              </div>

              <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/10">
                <span className="text-xs font-bold font-mono-num text-white whitespace-nowrap">
                  Lv. {playerLevel}
                </span>
                <div className="w-20 h-2.5 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(8, levelProgressPct)}%`,
                      background: `linear-gradient(90deg, ${activeThemeProfile.accentHex}, #7dd3fc)`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right Status / Clock / Close */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                {mpConnected ? (
                  <>
                    <Wifi className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400 hidden sm:inline">Online</span>
                  </>
                ) : mpReconnecting ? (
                  <>
                    <Wifi className="w-4 h-4 text-amber-400 animate-pulse" />
                    <span className="text-amber-300 hidden sm:inline">Syncing</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4 text-sky-400" />
                    <span className="text-sky-300 hidden sm:inline">Local</span>
                  </>
                )}
              </div>

              <div className="hidden sm:flex flex-col items-end leading-tight font-mono-num">
                <span className="text-sm font-bold text-white">{clockHHMM}</span>
                <span className="text-[10px] text-slate-400">{dateLabel}</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-rose-600/80 border border-white/15 text-slate-100 flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Close tablet"
                title="Close Tablet [ESC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Emergency Tablet Mode Banner (never grants extra permissions) */}
          {snapshot.emergency.active && (
            <div
              className={`px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 ${
                snapshot.emergency.severity === 'critical'
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-100'
                  : 'bg-amber-950/75 border-amber-500/45 text-amber-100'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span className="font-semibold">Emergency Mode</span>
                <span className="text-[11px] opacity-90 truncate">{snapshot.emergency.summary}</span>
              </div>
              <button
                type="button"
                onClick={() => setScreen(snapshot.emergency.recommendedScreen as CommandScreenId)}
                className="min-h-[28px] px-2.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
              >
                Open {screenLabels[snapshot.emergency.recommendedScreen] ?? 'Response View'}
              </button>
            </div>
          )}

          {/* Slim Secondary Quick-Tabs + Utility Controls Bar */}
          <div className="px-3 sm:px-5 py-1 bg-[#030b1a]/85 border-b border-white/8 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {snapshot.workspace.tabs
              .filter((t) =>
                isScreenAuthorized(role, t, { chernobogDiscovered: telemetry.aetherChernobog.discovered })
              )
              .map((tabId) => {
                const active = screen === tabId && !activeUtility;
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => {
                      setActiveUtility(null);
                      setScreen(tabId as CommandScreenId);
                    }}
                    className={`min-h-[28px] px-2.5 rounded-md border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                      active
                        ? `${activeThemeProfile.accentSoftBgClass} ${activeThemeProfile.accentBorderClass} ${activeThemeProfile.accentTextClass}`
                        : 'bg-transparent border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
                    }`}
                  >
                    {tabId === 'role_dashboard' ? `${profile.shortLabel} Home` : screenLabels[tabId] ?? tabId}
                  </button>
                );
              })}

            <div className="ml-auto flex items-center gap-1 shrink-0">
              {utilityButtons.map((btn) => {
                const active = activeUtility === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setActiveUtility((cur) => (cur === btn.id ? null : btn.id))}
                    className={`min-h-[26px] px-2 rounded border text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                      active
                        ? `${activeThemeProfile.accentSoftBgClass} ${activeThemeProfile.accentBorderClass} ${activeThemeProfile.accentTextClass}`
                        : 'bg-white/[0.02] hover:bg-white/[0.08] border-white/8 text-slate-300'
                    }`}
                    title={btn.label}
                  >
                    {btn.icon}
                    <span className="hidden lg:inline">{btn.label}</span>
                    {btn.badge !== undefined && btn.badge > 0 && (
                      <span className="font-mono-num text-[9px] text-rose-400 font-bold">
                        {btn.badge > 99 ? '99+' : btn.badge}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => dispatchAction('toggle_vision_mode')}
                className={`min-h-[26px] px-2 rounded border text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  telemetry.visionMode.enabled
                    ? 'bg-sky-600/30 border-sky-400/60 text-sky-100'
                    : 'bg-white/[0.02] hover:bg-white/[0.08] border-white/8 text-slate-300'
                }`}
                title="Toggle Bio-Sonar Vision [N]"
              >
                <Radar className="w-3 h-3" />
                <span className="hidden xl:inline">{telemetry.visionMode.enabled ? 'Vision On' : 'Vision'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (splitActive) manager.setSplitView(null);
                  else {
                    const next = visibleSidebarScreens.find((s) => s.id !== screen);
                    if (next) manager.setSplitView(next.id as TabletScreenId);
                  }
                }}
                title="Toggle Split Pane"
                className="min-h-[26px] px-2 rounded border border-white/8 text-[10px] text-slate-300 hover:bg-white/[0.08] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Columns2 className="w-3 h-3" />
                <span className="hidden xl:inline">{splitActive ? 'Single' : 'Split'}</span>
              </button>
            </div>
          </div>

          {/* Main Workspace Body */}
          <div
            className={`flex-1 min-h-0 flex flex-col md:flex-row ${
              snapshot.workspace.dockSide === 'right' ? 'md:flex-row-reverse' : ''
            }`}
          >
            {/* LEFT NAVIGATION SIDEBAR (Matches reference tablet layout) */}
            <div className="md:w-[205px] shrink-0 bg-[#040c1d]/88 border-b md:border-b-0 md:border-r border-white/10 p-2.5 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto">
              <div className="flex md:flex-col gap-1 flex-1 md:flex-initial">
                {primarySidebarItems
                  .filter((it) => it.visible)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className={`shrink-0 min-h-[38px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs font-semibold transition-all cursor-pointer ${
                        item.active
                          ? 'dd-tablet-nav-active text-white'
                          : 'bg-transparent text-slate-200 hover:bg-white/[0.07] border border-transparent hover:border-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={item.active ? 'text-white' : 'text-slate-300'}>{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-num flex items-center justify-center shrink-0">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    </button>
                  ))}
              </div>

              {/* Expandable Full Authorized Screen Directory (preserves all 26 screens!) */}
              <div className="hidden md:block pt-1.5 mt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowAllScreens((v) => !v)}
                  className="w-full min-h-[30px] px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider text-slate-400 hover:text-white hover:bg-white/[0.05] flex items-center justify-between cursor-pointer"
                >
                  <span>All Systems ({visibleSidebarScreens.length})</span>
                  {showAllScreens ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {showAllScreens && (
                  <div className="mt-1 space-y-0.5 max-h-[180px] overflow-y-auto pr-0.5">
                    {visibleSidebarScreens.map((s) => {
                      const active = screen === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setActiveUtility(null);
                            setScreen(s.id);
                          }}
                          className={`w-full min-h-[28px] flex items-center gap-1.5 px-2 py-1 rounded text-left text-[10px] font-semibold cursor-pointer ${
                            active
                              ? `${activeThemeProfile.accentSoftBgClass} ${activeThemeProfile.accentTextClass}`
                              : 'text-slate-300 hover:bg-white/[0.07]'
                          }`}
                        >
                          <span className="font-mono-num opacity-60">{s.code}</span>
                          <span className="truncate">
                            {s.id === 'role_dashboard' ? `${profile.shortLabel} HOME` : s.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pinned Bottom Glowing Red Emergency Alert Button */}
              <button
                type="button"
                onClick={handleEmergencyButton}
                className="shrink-0 md:mt-auto min-h-[48px] px-3 py-2 rounded-xl flex items-center justify-center md:justify-start gap-2.5 text-left font-display font-bold text-xs sm:text-sm text-white cursor-pointer transition-all hover:brightness-110 border border-rose-300/65"
                style={{
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 55%, #991b1b 100%)',
                  boxShadow: '0 0 22px rgba(239, 68, 68, 0.45), inset 0 1px 0 rgba(255,255,255,0.28)',
                }}
              >
                <AlertTriangle className="w-5 h-5 shrink-0 fill-white/15" />
                <span className="leading-tight">
                  Emergency
                  <br className="hidden md:block" /> Alert
                </span>
              </button>
            </div>

            {/* Active Screen Viewport (+ optional Split Pane) */}
            <div className="flex-1 min-h-0 min-w-0 flex overflow-hidden">
              <div
                className="min-h-0 overflow-y-auto p-3 sm:p-3.5 space-y-3 bg-transparent"
                style={{ width: splitActive ? `${Math.round(snapshot.workspace.splitRatio * 100)}%` : '100%' }}
              >
                {/* SCREEN 00: ROLE-SPECIFIC INTELLIGENT DASHBOARD */}
                {screen === 'role_dashboard' && (
                  <RoleDashboard
                    role={role}
                    telemetry={telemetry}
                    accentTextClass={activeThemeProfile.accentTextClass}
                    accentBorderClass={activeThemeProfile.accentBorderClass}
                    accentSoftBgClass={activeThemeProfile.accentSoftBgClass}
                    accentBgClass={activeThemeProfile.accentBgClass}
                    accentHex={activeThemeProfile.accentHex}
                    simplifiedLayout={prefs.simplifiedLayout}
                    notifications={snapshot.notifications}
                    onAction={(action, targetIdx, extraValue) =>
                      dispatchAction(action as TabletAction, targetIdx, extraValue as number | string | undefined)
                    }
                    onNavigate={(screenId) => setScreen(screenId as CommandScreenId)}
                    onOpenUtility={(tab) => setActiveUtility(tab)}
                    auditPreview={snapshot.auditLog.slice(0, 5)}
                  />
                )}
            {/* SCREEN 01: DAM MAP */}
            {screen === 'dam_map' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-sky-300">
                    <MapIcon className="w-4 h-4" />
                    SCREEN 01 · TWIN-DAM FACILITY MAP &amp; SECTOR DISPATCH
                  </div>
                  <span className="text-xs font-mono-num text-zinc-400">
                    Active Zone: {telemetry.locationName}
                  </span>
                </div>

                {/* Live Cascade Diagram */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div className="p-3 rounded-lg bg-slate-900 border border-cyan-400/40">
                    <div className="text-[10px] text-cyan-300 uppercase">Primary Dam</div>
                    <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                      {telemetry.primaryDam.upperReservoirLevel.toFixed(1)}m
                    </div>
                    <div className="text-[10px] text-zinc-400">Outflow {telemetry.primaryDam.outflowM3s.toFixed(1)} m³/s</div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-sky-400/30">
                    <div className="text-[10px] text-sky-300 uppercase">Gorge Bridge River</div>
                    <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                      {telemetry.connectingRiverFlowM3s.toFixed(1)} m³/s
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {telemetry.landslideBlocked ? 'LANDSLIDE BLOCKED' : 'CLEAR PASSAGE'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-amber-400/40">
                    <div className="text-[10px] text-amber-300 uppercase">Primary Reservoir</div>
                    <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                      {Math.round(telemetry.waterLevel)} / {telemetry.criticalLevel}
                    </div>
                    <div className="text-[10px] text-zinc-400">Integrity {Math.round(telemetry.damIntegrity)}%</div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-red-400/40">
                    <div className="text-[10px] text-red-300 uppercase">EMV-330 Tunnel</div>
                    <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                      {telemetry.level330.totalDischargeM3s.toFixed(1)} m³/s
                    </div>
                    <div className="text-[10px] text-zinc-400">Flood {telemetry.level330.tunnelFloodDepth.toFixed(2)}m</div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-emerald-400/40">
                    <div className="text-[10px] text-emerald-300 uppercase">230kV Grid Output</div>
                    <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                      {telemetry.grid.blackoutActive ? '0 MW' : `${telemetry.grid.totalGenerationMw} MW`}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      {telemetry.grid.gridVoltageKv.toFixed(0)} kV · {telemetry.grid.frequencyHz.toFixed(1)} Hz
                    </div>
                  </div>
                </div>

                {/* Clickable Sector Transit Map Grid */}
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10">
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-amber-300 uppercase mb-2.5">
                    <Navigation className="w-4 h-4" />
                    Direct Sector Dispatch (Instant Operations Transit)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      ['main_control', 'Main Control Desk (Powerhouse)'],
                      ['morning_glory', 'Morning Glory Spillway Crest Overlook'],
                      ['morning_glory_outlet', 'Morning Glory Secondary Outlet Bank'],
                      ['emv_tunnel', 'Underground EMV-330 Tunnel'],
                      ['primary_dam', 'Primary Dam Crest'],
                      ['switchyard', '230kV Electrical Switchyard'],
                      ['treatment', 'Water Treatment & Pump Plant'],
                      ['medical', 'Medical Bay & Blast Shelter'],
                      ['security', 'Security Gatehouse & CCTV Room'],
                      ['workshop', 'Maintenance Workshop & Yard'],
                      ['cobra_primary', 'Board Primary Dam AH-1Z Cobra (East Wing Helipad)'],
                      ['helicopter', 'Board Secondary Dam AH-1Z Cobra (East Helipad)'],
                      ['voraxis_nest_gate', 'Deep Lake North Rift (Voraxis Nest Route)'],
                      ['submarine_deep', 'Submarine: Deep Lake (Zone 1)'],
                      ['submarine', 'Submarine: Primary Reservoir (Zone 2)'],
                      ['submarine_secondary', 'Submarine: Secondary Reservoir (Zone 3)'],
                      ['boat_deep_lake', 'Speed Boat: Deep Lake (Zone 1)'],
                      ['boat_primary', 'Speed Boat: Primary Reservoir (Zone 2)'],
                      ['boat', 'Speed Boat: Secondary & Downstream Basin'],
                      ['boat_ocean', 'Speed Boat: Marine Ocean Pier'],
                      ['excavator', 'Board Gorge Excavator'],
                      ['atv', 'Drive 4×4 Hydro ATV'],
                    ].map(([sector, title]) => (
                      <button
                        key={sector}
                        onClick={() => {
                          onAction('teleport_sector', 0, sector);
                          onClose();
                        }}
                        className="flex items-center gap-2 px-3 py-2 rounded bg-zinc-950 hover:bg-zinc-800 border border-white/15 text-left text-xs font-semibold text-white cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span className="truncate">{title}</span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 p-2.5 rounded bg-rose-950/60 border border-rose-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                    <div className="text-rose-100">
                      <span className="font-bold text-rose-300">VORAXIS LIVE TRACKER:</span>{' '}
                      {telemetry.voraxisTracker.bearingDeg}° {telemetry.voraxisTracker.compassCardinal} · {telemetry.voraxisTracker.distanceM}m · Coords ({telemetry.voraxisTracker.coords.join(', ')}) · Nest ({telemetry.voraxisTracker.nestCoords.join(', ')})
                    </div>
                    <button
                      onClick={() => onAction('toggle_voraxis_tracker')}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                        telemetry.voraxisTracker.enabled
                          ? 'bg-rose-600 text-white'
                          : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                      }`}
                    >
                      {telemetry.voraxisTracker.enabled ? 'HUD TRACKER: ON' : 'ENABLE HUD TRACKER'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 02: PRIMARY DAM CONTROL */}
            {screen === 'primary_dam' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-cyan-400/35 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-cyan-300">
                      SCREEN 02 · PRIMARY DAM (5 SPILLWAY GATES &amp; 5 HYDRO TURBINES)
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Level: {telemetry.primaryDam.upperReservoirLevel.toFixed(1)}m (Max {telemetry.primaryDam.maxSafeLevel}m) · Inflow {telemetry.primaryDam.inflowM3s.toFixed(1)} m³/s → Outflow {telemetry.primaryDam.outflowM3s.toFixed(1)} m³/s · Total Complex Spillway Gates: {telemetry.primaryDam.gates.length + telemetry.compositeDam.spillwayGates.length} (5 Primary + 5 Secondary)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAction('primary_toggle_auto')}
                      className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                        telemetry.primaryDam.autoSpillway
                          ? 'bg-emerald-700 text-white'
                          : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      AUTO-SPILLWAY: {telemetry.primaryDam.autoSpillway ? 'ON' : 'MANUAL'}
                    </button>
                    <div className="px-3 py-1.5 rounded text-xs font-bold bg-cyan-950/70 border border-cyan-500/40 text-cyan-200">
                      TURBINES: {telemetry.primaryDam.turbines.filter((pt) => pt.active).length}/5
                    </div>
                  </div>
                </div>

                {/* Primary Dam 5 Radial Spillway Gates (PG-SG1..PG-SG5) */}
                <div className="p-3.5 rounded-lg bg-slate-900 border border-amber-400/30 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-display font-bold text-amber-300 uppercase">
                      Primary Dam 5 Radial Tainter Spillway Gates (PG-SG1..PG-SG5)
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => [0, 1, 2, 3, 4].forEach((i) => onAction('primary_gate_set', i, 100))}
                        className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-[10px] font-bold text-white cursor-pointer"
                      >
                        OPEN ALL 5 GATES (100%)
                      </button>
                      <button
                        onClick={() => [0, 1, 2, 3, 4].forEach((i) => onAction('primary_gate_set', i, 0))}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-zinc-200 cursor-pointer"
                      >
                        CLOSE ALL 5
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {telemetry.primaryDam.gates.map((pg, idx) => (
                      <div key={pg.id} className="p-2.5 rounded-lg bg-zinc-950 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{pg.label}</span>
                          <span className="font-mono-num text-cyan-300">{Math.round(pg.opening)}%</span>
                        </div>
                        <div className="text-[10px] font-mono-num text-zinc-400">
                          Flow: {pg.flowM3s.toFixed(1)} m³/s · HP: {Math.round(pg.health)}%
                          {pg.jammed && <span className="text-red-400"> · JAM</span>}
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(pg.targetOpening)}
                          onChange={(e) => onAction('primary_gate_set', idx, Number(e.target.value))}
                          className="w-full accent-cyan-400"
                        />
                        <div className="grid grid-cols-3 gap-1">
                          {[0, 50, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => onAction('primary_gate_set', idx, pct)}
                              className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                Math.abs(pg.targetOpening - pct) < 10
                                  ? 'bg-cyan-600 text-white'
                                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-900 border border-cyan-400/30">
                  <div className="text-xs font-display font-bold text-cyan-300 uppercase mb-2.5">
                    Primary Dam 5 Hydro Turbines (Connected to Deep Lake)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {telemetry.primaryDam.turbines.map((pt, idx) => {
                      const st =
                        pt.status ??
                        (pt.jammed || pt.health <= 20 ? 'JAMMED' : pt.active ? 'RUNNING' : 'STOPPED');
                      const badgeCls =
                        st === 'RUNNING'
                          ? 'bg-emerald-700 text-white'
                          : st === 'RESTARTING'
                          ? 'bg-cyan-700 text-white'
                          : st === 'SHUTTING_DOWN'
                          ? 'bg-amber-600 text-black'
                          : st === 'JAMMED'
                          ? 'bg-red-700 text-white'
                          : 'bg-zinc-700 text-zinc-200';
                      return (
                        <div
                          key={pt.id}
                          className={`p-3 rounded-lg border ${
                            st === 'RUNNING' || st === 'RESTARTING'
                              ? 'bg-zinc-950 border-cyan-500/35'
                              : st === 'SHUTTING_DOWN'
                              ? 'bg-amber-950/35 border-amber-500/45'
                              : 'bg-red-950/40 border-red-500/40'
                          }`}
                        >
                          <div className="flex justify-between text-xs font-bold text-white">
                            <span>PT-{pt.id}</span>
                            <span className="font-mono-num text-cyan-300">{Math.round(pt.health)}%</span>
                          </div>
                          <div className="text-[11px] font-mono-num text-zinc-400 my-1.5 space-y-0.5">
                            <div>Output: {pt.powerOutput} MW · {pt.rpm} RPM</div>
                            <div>Flow: {pt.flowM3s.toFixed(1)} m³/s → Gorge</div>
                            <div>Intake: {pt.intakeSubmerged ? 'SUBMERGED' : 'LOW LAKE'}</div>
                          </div>
                          <button
                            onClick={() => onAction('primary_turbine_toggle', idx)}
                            className={`w-full py-1.5 rounded text-[11px] font-bold cursor-pointer ${badgeCls}`}
                          >
                            {st.replace('_', ' ')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Full 23-Category Primary Facility Complex + Tiamat-Prime Intake Acoustic Watch */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-display font-bold text-sky-300 uppercase">
                        Primary Dam 23-Category Facility Complex
                      </div>
                      <button
                        onClick={() => setScreen('facilities')}
                        className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-[10px] font-bold text-white cursor-pointer"
                      >
                        Open Facilities &amp; Relocate (22)
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Complete furnished Primary Dam Campus (East/West Plateaus + Z=-418 Internal Inspection &amp; Drainage Galleries):
                    </p>
                    <div className="grid grid-cols-2 gap-1 text-[10px] font-mono-num text-zinc-200">
                      <div>• Atrium, Admin, Conf., Cafeteria</div>
                      <div>• SCADA, Security, EOC, IT NOC</div>
                      <div>• Turbine, Gen, Switchgear, UPS</div>
                      <div>• Workshop, Inst, Water Lab</div>
                      <div>• Inspection &amp; Drainage Galleries</div>
                      <div>• Fire, Med, Lockers, WH, Garage</div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-violet-950/30 border border-violet-400/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold text-violet-200 uppercase">
                        Tiamat-Prime Acoustic Sensor Link
                      </span>
                      <button
                        onClick={() => setScreen('tiamat_dossier')}
                        className="px-2.5 py-1 rounded bg-violet-700 hover:bg-violet-600 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Open Dossier (21)
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                      <div>State: <span className="text-cyan-300">{telemetry.tiamatPrime.behaviorState.replace(/_/g, ' ')}</span></div>
                      <div>Pulse: <span className="text-violet-200">{telemetry.tiamatPrime.seismicPulseHz.toFixed(1)} Hz</span></div>
                      <div>Irritation: <span className={telemetry.tiamatPrime.turbineIrritationPct >= 52 ? 'text-amber-300 font-bold' : 'text-emerald-300'}>{telemetry.tiamatPrime.turbineIrritationPct}%</span></div>
                      <div>Dist: <span className="text-white">{telemetry.tiamatPrime.distanceM}m</span></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 03: SECONDARY DAM CONTROL */}
            {screen === 'main_dam' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-display font-bold text-white">
                      SCREEN 03 · SECONDARY DAM TURBINE DISCHARGE &amp; INTEGRITY
                    </div>
                    <div className="text-xs text-zinc-400">
                      Primary Reservoir: {Math.round(telemetry.waterLevel)} / {telemetry.criticalLevel} · Active Fractures: {telemetry.activeLeaks} · Active Turbines: {telemetry.turbines.filter((t) => t.active).length}/5 ({telemetry.turbines.reduce((s, t) => s + t.flowM3s, 0).toFixed(1)} m³/s)
                    </div>
                  </div>
                  <button
                    onClick={() => setScreen('turbine_control')}
                    className="px-4 py-2 rounded text-xs font-bold cursor-pointer bg-sky-600 hover:bg-sky-500 text-white"
                  >
                    MANAGE 5 TURBINES
                  </button>
                </div>

                {/* COMPOSITE CONCRETE-EARTHEN DAM FEATURES */}
                <div className="p-3.5 rounded-lg bg-slate-900/90 border border-amber-400/25 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-display font-bold text-amber-300 uppercase">
                        Composite Concrete–Earthen Dam Controls &amp; Erosion Protection
                      </div>
                      <div className="text-[11px] font-mono-num text-zinc-400">
                        Concrete: {Math.round(telemetry.compositeDam.concreteDamHealth)}% · Earthen: {Math.round(telemetry.compositeDam.earthenDamHealth)}% · Seepage: {telemetry.compositeDam.earthenSeepageM3s.toFixed(2)} m³/s · Composite Outflow: {telemetry.compositeDam.totalCompositeOutflowM3s.toFixed(1)} m³/s
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => onAction('composite_gate_toggle_auto')}
                        className="px-3 py-1.5 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Toggle All 5 Spillway Gates
                      </button>
                      <button
                        onClick={() => onAction('composite_repair_all')}
                        className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Repair All Composite Structures
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {telemetry.compositeDam.spillwayGates.map((g, idx) => (
                      <div key={g.id} className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-white">
                          <span>{g.label}</span>
                          <span className="font-mono-num text-sky-300">{Math.round(g.opening)}%</span>
                        </div>
                        <div className="text-[10px] font-mono-num text-zinc-400">
                          Flow: {g.flowM3s.toFixed(1)} m³/s · HP: {Math.round(g.health)}%
                          {g.jammed && <span className="text-red-400"> · JAM</span>}
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {[0, 50, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => onAction('composite_gate_set', idx, pct)}
                              className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                Math.abs(g.targetOpening - pct) < 10
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => onAction('composite_repair_target', idx, 'spillway_gate')}
                          className="w-full py-1 rounded bg-emerald-800/80 hover:bg-emerald-700 text-[10px] font-bold text-emerald-100 cursor-pointer"
                        >
                          Repair Gate
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between font-bold text-cyan-300 text-[11px]">
                        <span>Right-Flank Conduit Valve</span>
                        <span className="font-mono-num">{Math.round(telemetry.compositeDam.conduit.outletValveOpening)}%</span>
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-400">
                        Flow: {telemetry.compositeDam.conduit.flowM3s.toFixed(1)} m³/s · Pipe {Math.round(telemetry.compositeDam.conduit.conduitPipeHealth)}% · Outlet {Math.round(telemetry.compositeDam.conduit.outletHealth)}%
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[0, 50, 100].map((pct) => (
                          <button
                            key={pct}
                            onClick={() => onAction('composite_conduit_set', 0, pct)}
                            className="py-1 rounded bg-zinc-800 hover:bg-sky-600 text-[10px] font-bold text-zinc-200 cursor-pointer"
                          >
                            {pct}%
                          </button>
                        ))}
                        <button
                          onClick={() => onAction('composite_repair_target', 0, 'conduit')}
                          className="py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-[10px] font-bold text-white cursor-pointer"
                        >
                          Fix
                        </button>
                      </div>
                    </div>

                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
                      <div className="flex items-center justify-between font-bold text-amber-300 text-[11px]">
                        <span>Auxiliary Spillway Weir</span>
                        <span className="font-mono-num">
                          {telemetry.compositeDam.auxiliarySpillway.active ? 'OVERFLOW' : 'STANDBY'}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-400">
                        Crest {telemetry.compositeDam.auxiliarySpillway.crestElevationM}m · Flow {telemetry.compositeDam.auxiliarySpillway.flowM3s.toFixed(1)} m³/s · HP {Math.round(telemetry.compositeDam.auxiliarySpillway.health)}%
                      </div>
                      <button
                        onClick={() => onAction('composite_repair_target', 0, 'aux_spillway')}
                        className="w-full py-1 rounded bg-emerald-800/80 hover:bg-emerald-700 text-[10px] font-bold text-emerald-100 cursor-pointer"
                      >
                        Clear &amp; Repair Auxiliary Weir
                      </button>
                    </div>

                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1">
                      <div className="flex items-center justify-between font-bold text-emerald-300 text-[11px]">
                        <span>Riprap &amp; Earthen Embankment</span>
                        <button
                          onClick={() => onAction('composite_repair_target', 0, 'earthen')}
                          className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-[10px] text-white cursor-pointer"
                        >
                          Armour Earthen
                        </button>
                      </div>
                      <div className="space-y-1">
                        {telemetry.compositeDam.riprapZones.map((rz, idx) => (
                          <div key={rz.id} className="flex items-center justify-between text-[10px] font-mono-num text-zinc-300">
                            <span>{rz.label}: {Math.round(rz.health)}%</span>
                            <button
                              onClick={() => onAction('composite_repair_target', idx, 'riprap')}
                              className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-emerald-700 text-[10px] text-zinc-200 cursor-pointer"
                            >
                              Restore
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {isDamAdmin && (
                  <div className="p-3.5 rounded-lg bg-slate-900 border border-sky-400/35">
                    <div className="flex items-center gap-2 text-xs font-display font-bold text-sky-300 uppercase mb-2.5">
                      <ShieldAlert className="w-4 h-4" />
                      God Mode Master Overrides
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => onAction('admin_repair_all')}
                        className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Repair All Systems 100%
                      </button>
                      <button
                        onClick={() => onAction('admin_water_down')}
                        className="px-3 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Drain Reservoir (-40)
                      </button>
                      <button
                        onClick={() => onAction('admin_water_up')}
                        className="px-3 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Raise Reservoir (+35)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SCREEN 04: CENTRAL DAM CONTROL DASHBOARD (WATER SYSTEM) */}
            {screen === 'water_system' && (
              <div className="space-y-4">
                {/* 1. MASTER RESERVOIR, TRANSFER & RIVER TELEMETRY */}
                <div className="p-3.5 rounded-lg bg-slate-900 border border-sky-400/35 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-display font-bold text-sky-300">
                      <Waves className="w-4 h-4" />
                      SCREEN 04 · CENTRAL DAM WATER-MANAGEMENT &amp; SCADA DASHBOARD
                    </div>
                    <button
                      onClick={() => onAction('large_dam_repair_all')}
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Restore All Gates, Sluices &amp; Screens (100%)
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Primary Reservoir</div>
                      <div className="font-mono-num text-base font-bold text-cyan-300">
                        {telemetry.morningGlory.primaryLevelM.toFixed(2)} m
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-500">
                        {telemetry.largeDamWater.primaryVolumeM3.toLocaleString()} m³ · In {telemetry.primaryDam.inflowM3s.toFixed(1)} m³/s
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Secondary Reservoir</div>
                      <div className="font-mono-num text-base font-bold text-sky-300">
                        {telemetry.morningGlory.secondaryCapacityPct.toFixed(1)}% Cap
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-500">
                        {telemetry.morningGlory.secondaryVolumeM3.toFixed(0)} / {telemetry.morningGlory.secondaryMaxCapacityM3} m³ (Safe 85%)
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Downstream River</div>
                      <div className="font-mono-num text-base font-bold text-emerald-300">
                        {telemetry.largeDamWater.downstreamFlowM3s.toFixed(1)} m³/s
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-500">
                        Status: {telemetry.largeDamWater.downstreamStatus} · Stage +{telemetry.downstreamRiverHeightM.toFixed(2)} m
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Conserved Transferred</div>
                      <div className="font-mono-num text-base font-bold text-white">
                        {telemetry.largeDamWater.totalWaterTransferredM3.toLocaleString()} m³
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-500">
                        Gorge {telemetry.connectingRiverFlowM3s.toFixed(1)} · Turb {telemetry.turbines.reduce((s, t) => s + t.flowM3s, 0).toFixed(1)} m³/s
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. MORNING GLORY SPILLWAY */}
                <div className="p-3.5 rounded-lg bg-slate-900 border border-cyan-400/35 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-display font-bold text-cyan-300 uppercase">
                        <Droplets className="w-4 h-4" />
                        Giant Morning Glory (Bell-Mouth) Spillway → Secondary Reservoir
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Crest {telemetry.morningGlory.crestElevationM.toFixed(2)}m · Head {telemetry.morningGlory.overflowHeadM.toFixed(2)}m · Flow {telemetry.morningGlory.flowRateM3s.toFixed(1)} / {telemetry.morningGlory.maxCapacityM3s.toFixed(0)} m³/s · Tunnel {telemetry.morningGlory.tunnelActivePct}% · Transferred {telemetry.morningGlory.totalTransferredM3.toFixed(0)} m³
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono-num font-bold ${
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
                  <div className="flex flex-wrap gap-2 justify-end">
                    <button
                      onClick={() => onAction('open_primary_inflow_test')}
                      className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Activate 5 Primary Turbines (100% Feed)
                    </button>
                    <button
                      onClick={() => {
                        onAction('set_spillway_inspection', 0, 'overhead');
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded bg-cyan-700 hover:bg-cyan-600 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Inspect Bell-Mouth Funnel
                    </button>
                    <button
                      onClick={() => {
                        onAction('set_spillway_inspection', 0, 'cutaway');
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded bg-sky-700 hover:bg-sky-600 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Inspect Underground Cutaway
                    </button>
                    <button
                      onClick={() => onAction('set_viz_mode', 0, telemetry.visualizationMode === 'water_flow_map' ? 'normal' : 'water_flow_map')}
                      className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-white cursor-pointer"
                    >
                      {telemetry.visualizationMode === 'water_flow_map'
                        ? 'Disable 3D Flow Map'
                        : 'Enable 3D Flow Map'}
                    </button>
                  </div>
                </div>

                {/* 3. MAIN SPILLWAY OVERFLOW CREST + VERTICAL LIFT GATES (VLG-1..3) + RADIAL GATES */}
                <div className="p-3.5 rounded-lg bg-slate-900 border border-blue-400/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-display font-bold text-blue-300 uppercase">
                        Main Spillway Crest &amp; Mechanical Gate Bays (5 Radial + 3 Vertical Lift)
                      </div>
                      <div className="text-[11px] font-mono-num text-zinc-400">
                        Overflow Crest {telemetry.largeDamWater.mainOverflowCrestM}m · Head {telemetry.largeDamWater.mainOverflowHeadM.toFixed(2)}m · Crest Overflow {telemetry.largeDamWater.mainOverflowFlowM3s.toFixed(1)} m³/s · Total Spillway {telemetry.largeDamWater.totalMainSpillwayFlowM3s.toFixed(1)} m³/s
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-mono-num font-bold ${
                          telemetry.largeDamWater.mainSpillwayStatus === 'FLOOD DISCHARGE'
                            ? 'bg-red-700 text-white'
                            : telemetry.largeDamWater.mainSpillwayStatus === 'OVERFLOWING'
                            ? 'bg-sky-700 text-white'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {telemetry.largeDamWater.mainSpillwayStatus}
                      </span>
                      <button
                        onClick={() => onAction('composite_gate_toggle_auto')}
                        className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Toggle 5 Radial Gates
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {telemetry.largeDamWater.verticalLiftGates.map((vg, idx) => (
                      <div key={vg.id} className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{vg.label}</span>
                          <span className="font-mono-num text-cyan-300">
                            {Math.round(vg.opening)}% · {vg.status}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono-num text-zinc-400">
                          Flow {vg.flowM3s.toFixed(1)} m³/s · Structural HP {Math.round(vg.health)}%
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {[0, 50, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => onAction('vertical_gate_set', idx, pct)}
                              className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                Math.abs(vg.targetOpening - pct) < 10
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. LOW-LEVEL SLUICE GATE OUTLETS (WITH SEDIMENT FLUSH) */}
                <div className="p-3.5 rounded-lg bg-slate-900 border border-amber-400/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-display font-bold text-amber-300 uppercase">
                      Lower-Level Sluice Gate System &amp; Sediment-Management Flush
                    </div>
                    <div className="text-[11px] font-mono-num text-zinc-300">
                      Total Sluice Discharge: {telemetry.largeDamWater.totalSluiceFlowM3s.toFixed(1)} m³/s
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {telemetry.largeDamWater.sluiceOutlets.map((sl, idx) => (
                      <div key={sl.id} className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{sl.label}</span>
                          <span
                            className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                              sl.status === 'SEDIMENT FLUSH'
                                ? 'bg-amber-600 text-black'
                                : sl.status === 'FAULT'
                                ? 'bg-red-700 text-white'
                                : sl.status === 'REGULATING'
                                ? 'bg-cyan-700 text-white'
                                : 'bg-zinc-800 text-zinc-300'
                            }`}
                          >
                            {sl.status}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono-num text-zinc-400">
                          Open {Math.round(sl.opening)}% · {sl.flowM3s.toFixed(1)} m³/s · Silt {Math.round(sl.sedimentLoadPct)}%
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[0, 50, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => onAction('sluice_gate_set', idx, pct)}
                              className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                Math.abs(sl.targetOpening - pct) < 10
                                  ? 'bg-sky-600 text-white'
                                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                          <button
                            onClick={() => onAction('sluice_flush_toggle', idx)}
                            className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                              sl.sedimentFlushActive
                                ? 'bg-amber-500 text-black'
                                : 'bg-zinc-800 text-amber-300 hover:bg-amber-700 hover:text-white'
                            }`}
                          >
                            Silt
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. OUTLET WORKS (SCREENING + 3 PATHWAYS) & STILLING BASIN */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-slate-900 border border-emerald-400/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-emerald-300 uppercase">
                        Outlet Works · Intake Screening &amp; 3 Pathways
                      </span>
                      <span className="font-mono-num text-[10px] px-2 py-0.5 rounded bg-zinc-950 text-emerald-200 border border-white/10">
                        {telemetry.largeDamWater.outletWorks.status}
                      </span>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10 flex items-center justify-between">
                      <div className="font-mono-num text-[11px] text-zinc-300">
                        Trash-Rack HP {Math.round(telemetry.largeDamWater.outletWorks.intakeScreenHealthPct)}% · Clog {Math.round(telemetry.largeDamWater.outletWorks.screenClogPct)}% · Total {telemetry.largeDamWater.outletWorks.intakeFlowM3s.toFixed(1)} m³/s
                      </div>
                      <button
                        onClick={() => onAction('outlet_clean_screens')}
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-[10px] font-bold text-white cursor-pointer"
                      >
                        Backwash
                      </button>
                    </div>
                    <div className="space-y-2">
                      <div className="p-2 rounded bg-zinc-950 border border-white/10 space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-teal-300">
                          <span>1. Irrigation Aqueduct Canal</span>
                          <span className="font-mono-num">
                            {telemetry.largeDamWater.outletWorks.irrigationFlowM3s.toFixed(1)} m³/s · Total {telemetry.largeDamWater.outletWorks.totalIrrigationDeliveredM3.toFixed(0)} m³
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[0, 25, 50, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => onAction('outlet_irrigation_set', 0, pct)}
                              className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                Math.abs(telemetry.largeDamWater.outletWorks.irrigationValveTarget - pct) < 10
                                  ? 'bg-teal-600 text-white'
                                  : 'bg-zinc-800 text-zinc-300'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-zinc-950 border border-white/10 space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-cyan-300">
                          <span>2. Secondary Reservoir Feed</span>
                          <span className="font-mono-num">
                            {telemetry.largeDamWater.outletWorks.secondaryFeedFlowM3s.toFixed(1)} m³/s ({Math.round(telemetry.largeDamWater.outletWorks.secondaryFeedValveOpening)}%)
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[0, 25, 50, 100].map((pct) => (
                            <button
                              key={pct}
                              onClick={() => onAction('outlet_secondary_set', 0, pct)}
                              className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
                                Math.abs(telemetry.largeDamWater.outletWorks.secondaryFeedValveTarget - pct) < 10
                                  ? 'bg-cyan-600 text-white'
                                  : 'bg-zinc-800 text-zinc-300'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-zinc-950 border border-white/10 flex justify-between text-[11px] font-mono-num text-zinc-300">
                        <span>3. Downstream River Bypass</span>
                        <span className="text-sky-300 font-bold">
                          {telemetry.largeDamWater.outletWorks.downstreamBypassFlowM3s.toFixed(1)} m³/s → River
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-slate-900 border border-sky-400/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sky-300 uppercase">
                        USBR Type-III Stilling Basin &amp; Energy Dissipation
                      </span>
                      <span
                        className={`font-mono-num text-[10px] px-2 py-0.5 rounded font-bold ${
                          telemetry.largeDamWater.stillingBasin.status === 'OVERLOADED'
                            ? 'bg-red-700 text-white'
                            : telemetry.largeDamWater.stillingBasin.status === 'HIGH TURBULENCE'
                            ? 'bg-amber-600 text-black'
                            : 'bg-sky-700 text-white'
                        }`}
                      >
                        {telemetry.largeDamWater.stillingBasin.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Basin Inflow / Outflow</div>
                        <div className="font-mono-num text-sm font-bold text-cyan-300">
                          {telemetry.largeDamWater.stillingBasin.inflowM3s.toFixed(1)} → {telemetry.largeDamWater.stillingBasin.outflowM3s.toFixed(1)} m³/s
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Hydraulic Energy Dissipated</div>
                        <div className="font-mono-num text-sm font-bold text-emerald-300">
                          {telemetry.largeDamWater.stillingBasin.energyDissipatedPct}% (Fr {telemetry.largeDamWater.stillingBasin.froudeNumber.toFixed(2)})
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Tailwater Apron Depth</div>
                        <div className="font-mono-num text-sm font-bold text-white">
                          {telemetry.largeDamWater.stillingBasin.basinDepthM.toFixed(2)} m
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Downstream River Volume</div>
                        <div className="font-mono-num text-sm font-bold text-sky-300">
                          {telemetry.largeDamWater.downstreamVolumeM3.toLocaleString()} m³
                        </div>
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10 text-[11px] text-zinc-400">
                      Chute blocks, USBR baffle piers, and dentated end sill convert high-velocity spillway, vertical lift gate, and deep sluice jets into controlled subcritical river flow.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 05: TURBINE CONTROL */}
            {screen === 'turbine_control' && (
              <div className="space-y-4">
                <div className="text-sm font-display font-bold text-white">
                  SCREEN 05 · MAIN POWERHOUSE TURBINES (UNITS 1–5)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  {telemetry.turbines.map((tb, idx) => {
                    const st =
                      tb.status ??
                      (tb.jammed || tb.health <= 20 ? 'JAMMED' : tb.active ? 'RUNNING' : 'STOPPED');
                    const btnCls =
                      st === 'RUNNING'
                        ? 'bg-emerald-700 text-white'
                        : st === 'RESTARTING'
                        ? 'bg-cyan-700 text-white'
                        : st === 'SHUTTING_DOWN'
                        ? 'bg-amber-600 text-black'
                        : st === 'JAMMED'
                        ? 'bg-red-700 text-white'
                        : 'bg-zinc-700 text-zinc-200';
                    return (
                      <div
                        key={tb.id}
                        className={`p-3 rounded-lg border ${
                          st === 'RUNNING' || st === 'RESTARTING'
                            ? 'bg-zinc-900 border-white/10'
                            : st === 'SHUTTING_DOWN'
                            ? 'bg-amber-950/35 border-amber-500/45'
                            : 'bg-red-950/40 border-red-500/40'
                        }`}
                      >
                        <div className="flex justify-between text-xs font-bold text-white">
                          <span>TURBINE {tb.id}</span>
                          <span className="font-mono-num text-sky-300">{Math.round(tb.health)}%</span>
                        </div>
                        <div className="text-[11px] font-mono-num text-zinc-400 my-1.5 space-y-0.5">
                          <div>Output: {tb.powerOutput} MW</div>
                          <div>Speed: {tb.rpm} RPM</div>
                          <div>Flow: {tb.flowM3s} m³/s</div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <button
                            disabled={(!isDamAdmin && telemetry.tabletTurbineCooldown > 0) || (!isDamAdmin && tb.health >= 75)}
                            onClick={() => onAction('pulse_turbine', idx)}
                            className="w-full py-1.5 rounded bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            {isDamAdmin ? <Zap className="w-3 h-3" /> : <Wrench className="w-3 h-3" />}
                            {isDamAdmin ? 'Restore 100%' : 'Pulse +15%'}
                          </button>
                          <button
                            disabled={!isDamAdmin && telemetry.tabletTurbineCooldown > 0}
                            onClick={() => onAction('toggle_turbine', idx)}
                            className={`w-full py-1.5 rounded text-[11px] font-bold cursor-pointer ${btnCls}`}
                          >
                            {st.replace('_', ' ')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* SYSTEM 1 & 2: Primary Reservoir 10 Compulsory Giant Creatures + 21 Live Hazards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-zinc-950 border border-amber-400/35 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-amber-300 uppercase">
                        Primary Reservoir · 10 Giant Wildlife Trackers
                      </span>
                      <span className="font-mono-num text-[10px] text-zinc-400">
                        Deep Basin &amp; Caves Only
                      </span>
                    </div>
                    <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                      {telemetry.primaryGiants.map((g) => (
                        <div
                          key={g.id}
                          className="p-2 rounded bg-zinc-900/90 border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">
                              {g.commonName}{' '}
                              <span className="text-[10px] font-mono-num text-amber-300">
                                ({g.lengthM}m)
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-400 truncate">
                              {g.habitatZone} · Encounter {g.encounterProbabilityPct}%
                              {g.isCamouflaged ? ' · CAMOUFLAGED' : ''}
                            </div>
                          </div>
                          <div className="text-right shrink-0 font-mono-num">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                g.behaviorState === 'HUNT'
                                  ? 'bg-red-700 text-white'
                                  : g.behaviorState === 'CAMOUFLAGE'
                                  ? 'bg-purple-800 text-purple-100'
                                  : 'bg-zinc-800 text-cyan-300'
                              }`}
                            >
                              {g.behaviorState}
                            </span>
                            <div className="text-[10px] text-zinc-400 mt-0.5">{g.distanceM}m</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-zinc-950 border border-red-400/35 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-red-300 uppercase">
                        Primary Reservoir · {telemetry.primaryHazards.totalCatalogCount} Live Hazards ({telemetry.primaryHazards.wildlifeCount} Wildlife / {telemetry.primaryHazards.environmentalCount} Env)
                      </span>
                      <span className="font-mono-num text-[10px] text-red-200 shrink-0">
                        {telemetry.primaryHazards.activeAlerts.filter((a) => a.active).length} Active
                      </span>
                    </div>
                    <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                      {telemetry.primaryHazards.activeAlerts.map((hz) => (
                        <div
                          key={hz.id}
                          className={`p-2 rounded border flex items-center justify-between gap-2 ${
                            hz.active
                              ? 'bg-red-950/60 border-red-400 text-red-100'
                              : 'bg-zinc-900/70 border-white/10 text-zinc-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">
                              [{hz.category === 'wildlife' ? 'WILD' : 'ENV'}] {hz.name}
                            </div>
                            <div className="text-[10px] text-zinc-400 truncate">
                              {hz.zone} · {hz.mitigationHint}
                            </div>
                          </div>
                          <div className="text-right font-mono-num shrink-0">
                            <div className="text-[10px] uppercase font-bold">{hz.severity}</div>
                            <div className="text-[10px]">{hz.distanceM}m</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* SYSTEM 3: Secondary Reservoir Biodiversity & Strict Zero-Giant Rule */}
                <div className="p-3 rounded-lg bg-zinc-950 border border-emerald-500/30 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-bold text-emerald-300 uppercase">
                      Secondary Reservoir Ecology · Small &amp; Medium Freshwater Biodiversity (Zero Giants)
                    </span>
                    <span className="font-mono-num text-[10px] text-emerald-200">
                      Spawning Reed Beds · Rock Alcoves · Amphibians &amp; Benthos
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {SECONDARY_RESERVOIR_EXTRA_LIFE.map((sp) => (
                      <span
                        key={sp}
                        className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-[10px] text-emerald-100"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>

                {/* SYSTEM 4: Completely Independent Ocean Ecosystem & 11-Habitat Quick-Dive Dispatch */}
                <div className="p-3 rounded-lg bg-slate-950 border border-sky-400/40 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-sky-300 uppercase">
                        Independent Marine Ocean Biome ({telemetry.oceanEcosystem.habitatCount} Habitats · {telemetry.oceanEcosystem.speciesCount} Species · {telemetry.oceanEcosystem.simulatedMarinePop.toLocaleString()} Marine Fauna)
                      </div>
                      <div className="text-[11px] font-mono-num text-zinc-400">
                        Separated by Coastal Headland Barrier · Active: {telemetry.oceanEcosystem.activeHabitatName} · Salinity {telemetry.oceanEcosystem.salinityPsu} PSU · Temp {telemetry.oceanEcosystem.temperatureC}°C · Depth {telemetry.oceanEcosystem.waterDepthM}m · Light {telemetry.oceanEcosystem.lightPct}%
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onAction('exit_ocean_expedition');
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Return to Dam Deck
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {OCEAN_HABITATS.map((hab) => (
                      <button
                        key={hab.id}
                        onClick={() => {
                          onAction('dispatch_ocean_habitat', 0, hab.id);
                          onClose();
                        }}
                        className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                          telemetry.oceanEcosystem.activeHabitat === hab.id
                            ? 'bg-sky-700/40 border-sky-300 text-white'
                            : 'bg-zinc-900 hover:bg-zinc-800 border-white/10 text-zinc-200'
                        }`}
                      >
                        <div className="font-bold text-[11px] truncate">{hab.name}</div>
                        <div className="font-mono-num text-[10px] text-sky-300">
                          {hab.depthRangeM[0]}–{hab.depthRangeM[1]}m · {hab.temperatureC}°C
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded bg-zinc-900 border border-white/10">
                      <div className="font-bold text-sky-200 mb-1">Nearest Tracked Marine Wildlife</div>
                      {telemetry.oceanEcosystem.wildlifeSightings.slice(0, 4).map((w) => (
                        <div key={w.name} className="text-[10px] text-zinc-300 border-b border-white/5 py-0.5 last:border-none">
                          <div className="flex justify-between font-mono-num">
                            <span>{w.name} ({w.category})</span>
                            <span className="text-cyan-300">{w.distanceM}m</span>
                          </div>
                          {w.killingStyle && (
                            <div className="text-[9px] text-rose-300/90 truncate">
                              {w.killingStyle} · {w.techniqueName}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="p-2 rounded bg-zinc-900 border border-white/10">
                      <div className="font-bold text-sky-200 mb-1">Marine Guild Distribution (Zero Monsters)</div>
                      <div className="text-[10px] text-zinc-300 space-y-0.5">
                        <div>Small Fish &amp; Reef Fauna: {OCEAN_SPECIES_CATALOG.filter((s) => s.guild === 'small_fish').length} catalog species</div>
                        <div>Sharks, Rays &amp; Marine Mammals: {OCEAN_SPECIES_CATALOG.filter((s) => s.guild === 'sharks_rays' || s.guild === 'marine_mammals').length} species (Whales, Orcas, Dolphins, Seals, Sharks)</div>
                        <div>Reptiles, Invertebrates &amp; Deep Bioluminescence: {OCEAN_SPECIES_CATALOG.filter((s) => s.guild === 'marine_reptiles' || s.guild === 'invertebrates' || s.guild === 'deep_sea').length} species</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MEGA AQUATIC ECOSYSTEM OVERVIEW (40 ISOLATED CREATURES: 9 / 21 / 10) */}
                <div className="p-3 rounded-lg bg-zinc-950 border border-cyan-400/35 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-cyan-300 uppercase">
                        40-Creature Isolated Aquatic Ecosystem ({telemetry.fortyCreatures.totalCount} Tracked)
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-400">
                        Strictly Isolated Water Bodies · Auto-Save {telemetry.fortyCreatures.lastSavedIso ? new Date(telemetry.fortyCreatures.lastSavedIso).toLocaleTimeString() : 'Active'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => onAction('save_aquatic_eco')}
                        className="px-2.5 py-1 rounded bg-cyan-700 hover:bg-cyan-600 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Save 40 Creatures
                      </button>
                      <button
                        onClick={() => setScreen('water_treatment')}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-white/15 text-[11px] font-bold text-cyan-200 cursor-pointer"
                      >
                        Full Roster &amp; Dive
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {telemetry.fortyCreatures.zones.map((z) => (
                      <div key={z.zoneId} className="p-2 rounded bg-zinc-900 border border-white/10 space-y-1">
                        <div className="flex items-center justify-between font-bold text-white">
                          <span className="truncate">{z.name}</span>
                          <span className="font-mono-num text-cyan-300">{z.population}</span>
                        </div>
                        <div className="font-mono-num text-[10px] text-zinc-400">
                          Size {z.sizeRangeLabel} · Depth {z.depthRangeLabel}
                        </div>
                        <div className="text-[10px] text-emerald-300">{z.podSummary}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 06: EMERGENCY VALVES (EMV-330) */}
            {screen === 'emergency_valves' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-red-500/35">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
                        <Sliders className="w-4 h-4 text-red-400" />
                        SCREEN 06 · SECONDARY DAM LEVEL-330 EMERGENCY VALVES (EMV 1–4)
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Auto-opens at Level {telemetry.level330.triggerLevel}, resets below {telemetry.level330.resetThreshold}. Tunnel Flood: {telemetry.level330.tunnelFloodDepth.toFixed(2)}m · Mechanical Gallery Handwheels stay operable during SCADA blackouts.
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => onAction('emv_auto_toggle')}
                        className={`px-2.5 py-1.5 rounded text-[11px] font-bold cursor-pointer ${
                          telemetry.level330.autoEnabled ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        AUTO: {telemetry.level330.autoEnabled ? 'ON' : 'MANUAL'}
                      </button>
                      <button
                        onClick={() => onAction('emv_ack_alarm')}
                        className="px-2.5 py-1.5 rounded bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        ACK ALARM
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mb-3 text-xs text-zinc-300">
                    <span>Auto-Close Hysteresis Threshold: {telemetry.level330.resetThreshold}</span>
                    <input
                      type="range"
                      min={270}
                      max={325}
                      value={telemetry.level330.resetThreshold}
                      onChange={(e) => onAction('emv_threshold', 0, Number(e.target.value))}
                      className="flex-1 accent-sky-400"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    {telemetry.level330.valves.map((v, idx) => (
                      <div
                        key={v.id}
                        className={`p-2.5 rounded border ${
                          v.ruptured ? 'bg-red-950/60 border-red-400' : 'bg-zinc-950 border-white/10'
                        }`}
                      >
                        <div className="flex justify-between text-xs font-bold text-white mb-1">
                          <span>{v.label}</span>
                          <span className="font-mono-num text-sky-300">{Math.round(v.opening)}%</span>
                        </div>
                        <div className="text-[10px] font-mono-num text-zinc-400 mb-1.5">
                          {v.flowM3s.toFixed(1)} m³/s · {v.pressureBar.toFixed(1)} bar
                          {v.ruptured ? ' · RUPTURED' : ''}
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={Math.round(v.targetOpening)}
                          onChange={(e) => onAction('emv_set', idx, Number(e.target.value))}
                          className="w-full accent-red-500 mb-1.5"
                        />
                        <div className="flex gap-1">
                          <button
                            onClick={() => onAction('emv_set', idx, 0)}
                            className="flex-1 py-1 rounded bg-zinc-800 text-[10px] text-white font-bold cursor-pointer"
                          >
                            CLOSE
                          </button>
                          <button
                            onClick={() => onAction('emv_set', idx, 100)}
                            className="flex-1 py-1 rounded bg-red-600 text-[10px] text-white font-bold cursor-pointer"
                          >
                            OPEN
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 07: PIPE NETWORK & SUBMERSIBLE ROV */}
            {screen === 'pipe_network' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-sky-400/35">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-display font-bold text-sky-300">
                        <Radar className="w-4 h-4" />
                        SCREEN 07 · PENSTOCK PIPE NETWORK &amp; UNDERWATER ROV
                      </div>
                      <div className="text-xs font-mono-num text-zinc-400 mt-0.5">
                        Pipe Pressure: {telemetry.level330.pipePressureBar.toFixed(1)} bar · Ruptured Line: {telemetry.rupturedPipeActive ? 'YES — REPAIR REQUIRED' : 'NOMINAL'} · Deep Leaks: {telemetry.underwaterLeaksRemaining}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          onAction('rov_toggle');
                          onClose();
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                          telemetry.rov.piloting ? 'bg-red-600 text-white' : 'bg-sky-600 text-white'
                        }`}
                      >
                        {telemetry.rov.piloting ? 'EXIT ROV' : 'PILOT ROV'}
                      </button>
                      <button
                        onClick={() => onAction('rov_sonar')}
                        className="px-3 py-1.5 rounded bg-emerald-600 text-xs font-bold text-white cursor-pointer"
                      >
                        SONAR PING
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mt-3">
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Scuba O₂ Supply</div>
                      <div className="font-mono-num text-base font-bold text-cyan-300">{telemetry.underwater.oxygenPct}%</div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Hydrostatic Pressure</div>
                      <div className="font-mono-num text-base font-bold text-white">{telemetry.underwater.waterPressureBar} bar</div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Current Dive Depth</div>
                      <div className="font-mono-num text-base font-bold text-white">{telemetry.underwater.depthM} m</div>
                    </div>
                    <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400">Submarine Status</div>
                      <div className="font-mono-num text-base font-bold text-sky-300">
                        {telemetry.activeVehicle === 'submarine_deep'
                          ? 'DEEP LAKE SUB'
                          : telemetry.activeVehicle === 'submarine_secondary'
                          ? 'SECONDARY SUB'
                          : telemetry.underwater.submarinePiloting
                          ? 'PRIMARY SUB'
                          : 'DOCKED (3 ZONES)'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 08: ELECTRICITY (230kV GRID) */}
            {screen === 'electricity' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
                        <Power className="w-4 h-4 text-emerald-400" />
                        SCREEN 08 · 230kV ELECTRICAL SWITCHYARD &amp; DIESEL BACKUP
                      </div>
                      <div className="text-xs font-mono-num text-zinc-400">
                        Bus {telemetry.grid.gridVoltageKv} kV · {telemetry.grid.frequencyHz.toFixed(2)} Hz · Load {telemetry.grid.gridLoadPct}% · Demand {telemetry.grid.facilityDemandMw} MW · Diesel {Math.round(telemetry.grid.dieselFuelPct)}%
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onAction('grid_toggle_diesel')}
                        className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                          telemetry.grid.dieselBackupActive ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-200'
                        }`}
                      >
                        Diesel: {telemetry.grid.dieselBackupActive ? 'RUNNING' : 'STANDBY'}
                      </button>
                      <button
                        onClick={() => onAction('grid_reset_breaker')}
                        className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Reset Breakers
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {telemetry.grid.transformers.map((tx) => (
                      <div
                        key={tx.id}
                        className={`p-3 rounded border flex items-center justify-between ${
                          tx.onFire
                            ? 'bg-red-950/60 border-red-400'
                            : tx.tripped
                            ? 'bg-amber-950/40 border-amber-400'
                            : 'bg-zinc-950 border-white/10'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{tx.label}</div>
                          <div className="text-[11px] font-mono-num text-zinc-400">
                            {Math.round(tx.tempC)}°C · Health {Math.round(tx.health)}% · {tx.onFire ? 'ON FIRE' : tx.tripped ? 'TRIPPED' : 'ONLINE'}
                          </div>
                        </div>
                        {tx.onFire && <Flame className="w-5 h-5 text-red-400 animate-pulse" />}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 09: STRUCTURAL HEALTH (9 SECTIONS) */}
            {screen === 'structural_health' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300">
                    <Activity className="w-4 h-4" />
                    SCREEN 09 · PROGRESSIVE STRUCTURAL HEALTH (9 SECTIONS)
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => onAction('set_viz_mode', 0, telemetry.visualizationMode === 'xray_dam' ? 'normal' : 'xray_dam')}
                      className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Toggle X-Ray View
                    </button>
                    <button
                      onClick={() => onAction('set_viz_mode', 0, telemetry.visualizationMode === 'concrete_cutaway' ? 'normal' : 'concrete_cutaway')}
                      className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-600 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Toggle Cutaway View
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {telemetry.structuralSections.map((sec) => (
                    <div
                      key={sec.id}
                      className="p-3 rounded-lg bg-zinc-900 border border-white/10 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold text-white mb-1">
                          <span className="truncate">{sec.name}</span>
                          <span className={`font-mono-num ${integrityColor(sec.structuralIntegrity)}`}>
                            {Math.round(sec.structuralIntegrity)}%
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] font-mono-num text-zinc-400">
                          <span>Concrete: {Math.round(sec.concreteCondition)}%</span>
                          <span>Found.: {Math.round(sec.foundationCondition)}%</span>
                          <span>Seepage: {Math.round(sec.seepage)}%</span>
                          <span>Cracks: {sec.cracks}</span>
                          <span>Pipes: {Math.round(sec.pipeIntegrity)}%</span>
                          <span>Gates: {Math.round(sec.gateCondition)}%</span>
                          <span>Elec.: {Math.round(sec.electricalCondition)}%</span>
                          <span>Fire/Quake: {Math.round(sec.fireDamage)}/{Math.round(sec.earthquakeDamage)}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => onAction('repair_section', 0, sec.id as StructuralSectionId)}
                        className="mt-2.5 w-full py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Dispatch Repair Crew (+45%)
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SCREEN 10: MANUAL DESTRUCTION CONTROL */}
            {screen === 'disaster_control' && (
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-zinc-900 border border-white/10">
                  <div className="text-xs font-display font-bold text-zinc-300 uppercase mb-2">
                    SCREEN 10 · SIMULATION DIFFICULTY &amp; MANUAL DESTRUCTION CONTROL
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d}
                        onClick={() => onAction('set_difficulty', 0, d)}
                        className={`py-1.5 rounded text-xs font-bold uppercase cursor-pointer border ${
                          telemetry.difficulty === d
                            ? 'bg-sky-600 border-sky-300 text-white'
                            : 'bg-zinc-950 border-white/10 text-zinc-300'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-red-950/50 border-2 border-red-500/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-display font-black text-red-200 uppercase">
                        SINGLE MANUAL DESTRUCTION SEQUENCE (30s)
                      </div>
                      <p className="text-xs text-zinc-300 mt-0.5">
                        All natural and random disasters are disabled. Dam break occurs only when triggered manually.
                      </p>
                    </div>
                    <div className="font-mono-num text-lg font-black text-amber-300">
                      {telemetry.manualDestruction.active
                        ? `${telemetry.manualDestruction.countdownSec.toFixed(1)}s`
                        : 'READY'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-200 bg-zinc-950/80 p-3 rounded border border-white/10">
                    <div>1. <b>30s Trigger</b>: Raiders jam Primary Dam turbines, water levels rise, wall holes &amp; cracks appear.</div>
                    <div>2. <b>Warning Flashes</b>: EVACUATE DAM · EVACUATE FACILITY · EMERGENCY LOCKDOWN · REACH EVACUATE BOATS.</div>
                    <div>3. <b>26s -&gt; 20s</b>: 4 Evacuation Boats arrive at dock, wait until 20s, then transit Tunnel to 3F Evac Center.</div>
                    <div>4. <b>0s Collapse</b>: Dam breaks with huge wave; Secondary Dam perimeter &amp; 3F Evac Center remain safe.</div>
                  </div>

                  {confirmManualDestruct ? (
                    <div className="p-3 rounded bg-red-950 border border-red-400 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        Confirm launching the 30s Manual Destruction &amp; Evacuation Sequence?
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onAction('trigger_manual_destruction');
                            setConfirmManualDestruct(false);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
                        >
                          CONFIRM LAUNCH (30s)
                        </button>
                        <button
                          onClick={() => setConfirmManualDestruct(false)}
                          className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmManualDestruct(true)}
                      disabled={telemetry.manualDestruction.active || telemetry.disasterStage !== 'normal'}
                      className="w-full py-2.5 rounded bg-red-700 hover:bg-red-600 disabled:bg-zinc-800 disabled:text-zinc-500 text-xs font-display font-black tracking-wider text-white uppercase cursor-pointer"
                    >
                      {telemetry.manualDestruction.active
                        ? `SEQUENCE ACTIVE (${telemetry.manualDestruction.countdownSec.toFixed(1)}s)`
                        : 'TRIGGER MANUAL 30s DESTRUCTION SEQUENCE'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* SCREEN 11: CCTV */}
            {screen === 'cctv' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-sky-300">
                    <Camera className="w-4 h-4" />
                    SCREEN 11 · LIVE 3D CCTV SURVEILLANCE CAMERAS
                  </div>
                  {telemetry.activeCctvId !== null && (
                    <button
                      onClick={() => onAction('set_cctv', 0)}
                      className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
                    >
                      EXIT CCTV VIEW
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {telemetry.cctvCameras.map((cam) => {
                    const active = telemetry.activeCctvId === cam.id;
                    return (
                      <button
                        key={cam.id}
                        onClick={() => {
                          onAction('set_cctv', cam.id);
                          onClose();
                        }}
                        className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-sky-900/70 border-sky-400'
                            : 'bg-zinc-900 border-white/10 hover:border-sky-400/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{cam.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600/30 text-emerald-300 text-[10px]">
                            ONLINE
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-1">
                          Sector: {cam.zone} · Click to view live 3D feed
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SCREEN 12: WEATHER, TIME, GAME MODE & VISUALIZATION */}
            {screen === 'weather' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300">
                    <Sun className="w-4 h-4" />
                    SCREEN 12 · WEATHER, ATMOSPHERE &amp; 3D VISUALIZATION MODES
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['daylight', 'dusk', 'storm', 'night'] as TimeOfDay[]).map((t) => (
                      <button
                        key={t}
                        onClick={() => onAction('set_time_of_day', 0, t)}
                        className="px-3 py-1.5 rounded bg-zinc-950 hover:bg-sky-700 border border-white/15 text-xs font-bold uppercase text-white cursor-pointer"
                      >
                        {t}
                      </button>
                    ))}
                    <button
                      onClick={() => onAction('toggle_rain')}
                      className="px-3 py-1.5 rounded bg-sky-600 text-xs font-bold text-white cursor-pointer"
                    >
                      Toggle Rain &amp; Storm Surge
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10">
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-sky-300 uppercase mb-2">
                    <Eye className="w-4 h-4" />
                    Advanced 3D Visualization Modes
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {VIZ_MODES.map((vm) => (
                      <button
                        key={vm.id}
                        onClick={() => onAction('set_viz_mode', 0, vm.id)}
                        className={`p-2.5 rounded border text-left cursor-pointer ${
                          telemetry.visualizationMode === vm.id
                            ? 'bg-sky-900/70 border-sky-400 text-white'
                            : 'bg-zinc-950 border-white/10 text-zinc-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{vm.label}</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">{vm.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10">
                  <div className="text-xs font-display font-bold text-emerald-300 uppercase mb-2">
                    Switch Active Game Mode
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {GAME_MODES.map((gm) => (
                      <button
                        key={gm.id}
                        onClick={() => onAction('set_game_mode', 0, gm.id)}
                        className={`p-2 rounded border text-xs font-bold cursor-pointer ${
                          telemetry.gameMode === gm.id
                            ? 'bg-amber-600 border-amber-300 text-white'
                            : 'bg-zinc-950 border-white/10 text-zinc-300'
                        }`}
                      >
                        {gm.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 13: MAINTENANCE, CONSTRUCTION & VEHICLE FLEET */}
            {screen === 'maintenance' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-white/10">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300 mb-2">
                    <HardHat className="w-4 h-4" />
                    SCREEN 13 · CONSTRUCTION BARRIERS &amp; FUNCTIONAL VEHICLE FLEET
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                    {BARRIER_SLOTS.map((b) => (
                      <div key={b.id} className="p-2.5 rounded bg-zinc-950 border border-white/10 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-white">{b.label}</div>
                          <div className="text-[10px] text-zinc-400">{b.zone}</div>
                        </div>
                        <button
                          onClick={() => onAction('build_barrier', 0, b.id)}
                          className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white cursor-pointer"
                        >
                          Construct Wall
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="text-xs font-display font-bold text-sky-300 uppercase mb-2">
                    Dispatch / Operate Fleet Vehicles
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {telemetry.vehicles.map((v) => (
                      <div key={v.id} className="p-2.5 rounded bg-zinc-950 border border-white/10 flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                            <Car className="w-3.5 h-3.5 text-sky-400" />
                            {v.name}
                          </div>
                          <div className="text-[10px] text-zinc-400">{v.location} · {v.status}</div>
                        </div>
                        <button
                          onClick={() => {
                            onAction('board_vehicle', 0, v.id as VehicleType);
                            onClose();
                          }}
                          className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                            telemetry.activeVehicle === v.id
                              ? 'bg-red-600 text-white'
                              : 'bg-sky-600 hover:bg-sky-500 text-white'
                          }`}
                        >
                          {telemetry.activeVehicle === v.id ? 'EXIT' : 'BOARD'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 14: WATER TREATMENT & DUAL-RESERVOIR FRESHWATER ECOLOGY LAB */}
            {screen === 'water_treatment' && (
              <div className="p-3.5 rounded-lg bg-zinc-900 border border-sky-400/25 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-display font-bold text-sky-300">
                      SCREEN 14 · WATER TREATMENT &amp; DUAL-RESERVOIR FRESHWATER LAB
                    </div>
                    <div className="text-xs font-mono-num text-zinc-400">
                      Treatment Quality: {Math.round(telemetry.treatment.waterQualityIndex)} · Clean Storage: {Math.round(telemetry.treatment.cleanStoragePct)}% · Weather: {telemetry.weather.condition.toUpperCase()} ({telemetry.weather.windSpeedMs} m/s · Rain {telemetry.weather.rainIntensityPct}%)
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onAction('treatment_toggle')}
                      className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                        telemetry.treatment.active ? 'bg-sky-600 text-white' : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {telemetry.treatment.active ? 'PLANT: ONLINE' : 'PLANT: PAUSED'}
                    </button>
                    <button
                      onClick={() => onAction('treatment_repair')}
                      className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Clean Filters
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                    <div className="text-zinc-400">Total Freshwater Fish</div>
                    <div className="font-mono-num font-bold text-sky-300">
                      {telemetry.underwater.aquaticWildlifeCount.toLocaleString()} ({telemetry.underwater.speciesCount} sp.)
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Near-Field Active: {telemetry.underwater.nearFieldFishCount} · Intake: {telemetry.underwater.fishNearIntakes}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                    <div className="text-zinc-400">Food Web Balance</div>
                    <div className="font-mono-num font-bold text-emerald-300">
                      {telemetry.underwater.foodWeb.foodWebBalancePct}% · Phyto {telemetry.underwater.foodWeb.phytoplanktonIdx} / Zoo {telemetry.underwater.foodWeb.zooplanktonIdx}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Detritus {telemetry.underwater.foodWeb.detritusIdx} · Benthic {telemetry.underwater.foodWeb.benthicInvertebratesIdx}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                    <div className="text-zinc-400">Bio-Film &amp; Probes</div>
                    <div className="font-mono-num font-bold text-cyan-300">
                      {telemetry.underwater.reefLuminancePct}% · {telemetry.underwater.samplesCollected} / 3 Probes
                    </div>
                    <div className="text-[10px] text-zinc-500">{telemetry.underwater.reefStatus}</div>
                  </div>
                  <div className="p-2.5 rounded bg-zinc-950 border border-white/10 flex flex-col justify-between gap-1">
                    <div className="text-zinc-400">Intake Reef Cam</div>
                    <button
                      onClick={() => {
                        onAction('trigger_cinematic_event', 0, 'reef_overpressure');
                        onClose();
                      }}
                      className="px-2 py-1 rounded bg-cyan-700 hover:bg-cyan-600 text-[11px] font-bold text-white cursor-pointer"
                    >
                      RESERVOIR DIVE FLYOVER
                    </button>
                  </div>
                </div>

                {/* Independent Primary vs Secondary Reservoir 10-Variable Ecology Panels */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  {[
                    { title: 'PRIMARY DAM RESERVOIR (UPPER ALPINE)', data: telemetry.underwater.primaryReservoir, accent: 'border-cyan-500/30 text-cyan-300' },
                    { title: 'SECONDARY RESERVOIR (FRESHWATER ECOSYSTEM)', data: telemetry.underwater.secondaryReservoir, accent: 'border-emerald-500/30 text-emerald-300' },
                  ].map((panel) => (
                    <div key={panel.title} className={`p-2.5 rounded bg-zinc-950 border ${panel.accent.split(' ')[0]} space-y-1.5`}>
                      <div className={`font-display font-bold text-[11px] flex items-center justify-between ${panel.accent.split(' ')[1]}`}>
                        <span>{panel.title}</span>
                        <span className="font-mono-num">WQI {panel.data.waterQualityIdx}/100</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono-num text-zinc-300">
                        <span>Temp: {panel.data.temperatureC}°C</span>
                        <span>DO: {panel.data.dissolvedOxygenMgL} mg/L</span>
                        <span>Turbidity: {panel.data.turbidityNtu} NTU</span>
                        <span>Clarity: {panel.data.clarityM} m</span>
                        <span>Depth: {panel.data.depthM} m</span>
                        <span>Current: {panel.data.currentSpeedMs} m/s</span>
                        <span>Sediment: {panel.data.sedimentMgL} mg/L</span>
                        <span>Nutrients: {panel.data.nutrientsMgL} mg/L</span>
                        <span>Algae: {panel.data.algaeConcMgL} mg/L</span>
                        <span>Habitat: {panel.data.habitatHealthPct}%</span>
                      </div>
                      <div className="pt-1 border-t border-white/10 text-[10px] font-mono-num text-zinc-400 flex flex-wrap justify-between gap-2">
                        <span>Fish: {panel.data.fishPopulation.toLocaleString()} (Juv {panel.data.juvenileFishPop.toLocaleString()})</span>
                        <span>Crocs: {panel.data.crocodilianCount} · Turtles: {panel.data.turtleCount}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* SYSTEM 1: PRIMARY RESERVOIR GIANT & DANGEROUS CREATURES (10 COMPULSORY) */}
                <div className="p-3 rounded bg-zinc-950 border border-rose-500/30 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-display font-bold text-rose-300 uppercase">
                      SYSTEM 1 · PRIMARY RESERVOIR DEEP ECOSYSTEM &amp; {telemetry.primaryGiants.length} GIANT CREATURES
                    </div>
                    <div className="text-[10px] font-mono-num text-zinc-400">
                      Deep Central Basin · Underwater Mountains · Caves · Ruins (Strictly Primary Reservoir)
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {telemetry.primaryGiants.map((g) => (
                      <div key={g.id} className="p-2 rounded bg-zinc-900 border border-white/10 space-y-0.5 text-[11px]">
                        <div className="font-bold text-white truncate">{g.commonName}</div>
                        <div className="text-[10px] italic text-zinc-400 truncate">{g.scientificName}</div>
                        <div className="text-[10px] font-mono-num text-cyan-300">
                          {g.lengthM}m · {g.distanceM}m away · {g.encounterProbabilityPct}% odds
                        </div>
                        {g.killingStyle && (
                          <div className="text-[9px] text-rose-300 truncate" title={`${g.killingStyle} — ${g.techniqueName}`}>
                            {g.killingStyle} · {g.techniqueName}
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-amber-300 uppercase font-mono-num">
                            {g.behaviorState}{g.combatState && g.combatState !== 'patrol' ? ` (${g.combatState})` : ''}
                          </span>
                          {g.isCamouflaged && <span className="text-emerald-300">CAMO</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SYSTEM 2: EXACT 21 PRIMARY RESERVOIR HAZARDS (10 WILDLIFE + 11 ENVIRONMENTAL) */}
                <div className="p-3 rounded bg-zinc-950 border border-amber-500/30 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-display font-bold text-amber-300 uppercase">
                      SYSTEM 2 · PRIMARY RESERVOIR HAZARD DIRECTOR ({telemetry.primaryHazards.totalCatalogCount} UNIQUE HAZARDS: {telemetry.primaryHazards.wildlifeCount} WILDLIFE + {telemetry.primaryHazards.environmentalCount} ENV)
                    </div>
                    <div className="text-[10px] font-mono-num text-zinc-400">
                      Active Alerts: {telemetry.primaryHazards.activeAlerts.length}
                    </div>
                  </div>
                  {telemetry.primaryHazards.mostUrgentWarning && (
                    <div className="p-2 rounded bg-red-950/70 border border-red-400/50 text-xs font-bold text-red-200">
                      URGENT: {telemetry.primaryHazards.mostUrgentWarning}
                    </div>
                  )}
                  {telemetry.primaryHazards.activeAlerts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {telemetry.primaryHazards.activeAlerts.slice(0, 6).map((h) => (
                        <div key={h.id} className="p-2 rounded bg-zinc-900 border border-amber-400/30 text-[11px] space-y-0.5">
                          <div className="flex items-center justify-between font-bold text-amber-200">
                            <span>{h.name}</span>
                            <span className="font-mono-num text-[10px] uppercase">{h.category} · {h.distanceM}m</span>
                          </div>
                          <div className="text-zinc-300 text-[10px]">{h.warningText}</div>
                          <div className="text-emerald-300 text-[10px]">Mitigation: {h.mitigationHint}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-zinc-400">
                      All 21 Primary Reservoir hazard sensors armed — dive into deep basin, caves, or Morning Glory funnel to inspect live telemetry.
                    </div>
                  )}
                </div>

                {/* SYSTEM 3: SECONDARY RESERVOIR SMALL/MEDIUM FRESHWATER LIFE (ZERO GIANTS) */}
                <div className="p-3 rounded bg-zinc-950 border border-emerald-500/30 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-display font-bold text-emerald-300 uppercase">
                      SYSTEM 3 · SECONDARY RESERVOIR BIODIVERSITY (SMALL &amp; MEDIUM SPECIES ONLY · ZERO GIANTS)
                    </div>
                    <span className="text-[10px] font-mono-num text-emerald-400">
                      Megalodon / Giant Octopus / Prehistoric Monsters: 0 (Enforced)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SECONDARY_RESERVOIR_EXTRA_LIFE.map((item) => (
                      <span
                        key={item}
                        className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/25 text-[10px] text-emerald-200"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* SYSTEM 4: COMPLETELY INDEPENDENT OCEAN BIOME (11 HABITATS · 48 MARINE SPECIES) */}
                <div className="p-3 rounded bg-zinc-950 border border-sky-400/35 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-display font-bold text-sky-300 uppercase">
                        SYSTEM 4 · INDEPENDENT OCEAN ECOSYSTEM ({telemetry.oceanEcosystem.habitatCount} HABITATS · {OCEAN_SPECIES_CATALOG.length} REAL MARINE SPECIES)
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-400">
                        Separated by Dry Coastal Barrier Headland · Zero Freshwater Mixing · Zero Fictional Monsters
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onAction('exit_ocean_expedition');
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-bold cursor-pointer"
                    >
                      EXIT OCEAN EXPEDITION
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num">
                    <div className="p-2 rounded bg-zinc-900 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Active Habitat</div>
                      <div className="font-bold text-sky-300 truncate">{telemetry.oceanEcosystem.activeHabitatName}</div>
                    </div>
                    <div className="p-2 rounded bg-zinc-900 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Depth &amp; Salinity</div>
                      <div className="font-bold text-cyan-300">
                        {telemetry.oceanEcosystem.waterDepthM}m · {telemetry.oceanEcosystem.salinityPsu} PSU
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-900 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Temp &amp; Light</div>
                      <div className="font-bold text-amber-300">
                        {telemetry.oceanEcosystem.temperatureC}°C · {telemetry.oceanEcosystem.lightPct}%
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-900 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Marine Population</div>
                      <div className="font-bold text-emerald-300">
                        {telemetry.oceanEcosystem.simulatedMarinePop.toLocaleString()} ({telemetry.oceanEcosystem.speciesCount} sp.)
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] font-bold text-zinc-400 uppercase">
                    Quick-Dive Submarine Dispatch — Select Any of 11 Marine Habitats
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                    {OCEAN_HABITATS.map((hab) => (
                      <button
                        key={hab.id}
                        onClick={() => {
                          onAction('dispatch_ocean_habitat', 0, hab.id);
                          onClose();
                        }}
                        className={`p-2 rounded border text-left transition cursor-pointer ${
                          telemetry.oceanEcosystem.activeHabitat === hab.id
                            ? 'bg-sky-700/60 border-sky-400 text-white'
                            : 'bg-zinc-900 border-white/10 hover:border-sky-400/60 text-zinc-200'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{hab.name}</div>
                        <div className="text-[10px] font-mono-num text-zinc-400">
                          {hab.depthRangeM[0]}-{hab.depthRangeM[1]}m · {hab.temperatureC}°C
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* MEGA AQUATIC ECOSYSTEM — 40 UNIQUE CREATURES ACROSS 3 STRICTLY ISOLATED WATER BODIES */}
                <div className="p-3 rounded bg-zinc-950 border border-cyan-400/45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-display font-bold text-cyan-300 uppercase">
                        MEGA AQUATIC ECOSYSTEM · {telemetry.fortyCreatures.totalCount} UNIQUE NAMED CREATURES (9 DEEP LAKE · 21 PRIMARY PODS · 10 SECONDARY PACK)
                      </div>
                      <div className="text-[10px] font-mono-num text-zinc-400">
                        Isolated Population Managers · Never Mixed Across Dams · Persistent State ({telemetry.fortyCreatures.lastSavedIso ? `Saved ${new Date(telemetry.fortyCreatures.lastSavedIso).toLocaleTimeString()}` : 'Ready'})
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => {
                          onAction('dive_deep_lake');
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded bg-indigo-700 hover:bg-indigo-600 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Inspect Deep Lake (9)
                      </button>
                      <button
                        onClick={() => {
                          onAction('dive_primary_pods');
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded bg-cyan-700 hover:bg-cyan-600 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Inspect Primary Pods (21)
                      </button>
                      <button
                        onClick={() => {
                          onAction('dive_secondary_pack');
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Inspect Secondary Pack (10)
                      </button>
                      <button
                        onClick={() => onAction('save_aquatic_eco')}
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-cyan-400/40 text-[11px] font-bold text-cyan-200 cursor-pointer"
                      >
                        Save State
                      </button>
                      <button
                        onClick={() => onAction('reset_aquatic_eco')}
                        className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-white/15 text-[11px] font-bold text-zinc-300 cursor-pointer"
                      >
                        Reset Habitats
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    {telemetry.fortyCreatures.zones.map((z) => (
                      <div key={z.zoneId} className="p-2.5 rounded bg-zinc-900 border border-white/10 space-y-0.5">
                        <div className="flex items-center justify-between font-bold text-white">
                          <span>{z.name}</span>
                          <span className="font-mono-num text-cyan-300">{z.population} Entities</span>
                        </div>
                        <div className="font-mono-num text-[10px] text-amber-300">
                          Lengths: {z.sizeRangeLabel} · Depth: {z.depthRangeLabel}
                        </div>
                        <div className="text-[10px] text-zinc-400">{z.podSummary}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: `All (${telemetry.fortyCreatures.totalCount})` },
                        { id: 'deep_lake', label: 'Deep Lake Behind Dam (9)' },
                        { id: 'primary_reservoir', label: 'Primary Reservoir Pods (21)' },
                        { id: 'secondary_reservoir', label: 'Secondary Reservoir Pack (10)' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setEcoZoneFilter(tab.id)}
                        className={`px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                          ecoZoneFilter === tab.id
                            ? 'bg-cyan-700/60 border-cyan-300 text-white'
                            : 'bg-zinc-900 border-white/10 text-zinc-300 hover:border-cyan-400/50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-72 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pr-1">
                    {telemetry.fortyCreatures.creatures
                      .filter((c) => ecoZoneFilter === 'all' || c.ecosystemZone === ecoZoneFilter)
                      .map((c) => (
                        <div
                          key={c.id}
                          className="p-2 rounded bg-zinc-900/95 border border-white/10 space-y-1 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-white truncate">
                              #{c.id} {c.displayName}
                            </span>
                            <span className="font-mono-num text-[10px] text-cyan-300 shrink-0">
                              {c.lengthMeters}m
                            </span>
                          </div>
                          <div className="text-[10px] text-amber-300/90 truncate">
                            {c.title}
                            {c.podLabel ? ` · ${c.podLabel}${c.podRole === 'leader' ? ' Leader' : ''}` : ''}
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            {c.habitatName} · {c.distinguishingFeatures.join(' · ')}
                          </div>
                          {c.killingStyle && (
                            <div className="text-[10px] text-rose-300/95 truncate" title={c.behaviorPattern}>
                              Style: {c.killingStyle} · {c.techniqueName}
                            </div>
                          )}
                          <div className="flex items-center justify-between font-mono-num text-[10px] pt-0.5 border-t border-white/5">
                            <span className="text-emerald-300 uppercase">
                              {c.behaviorState}{c.combatState && c.combatState !== 'patrol' ? ` [${c.combatState}]` : ''}
                            </span>
                            <span className="text-zinc-400">
                              Depth {c.simulatedDepthM}m · {c.distanceM}m away
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 15: SECURITY */}
            {screen === 'security' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-purple-400/30 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-display font-bold text-purple-300">
                      SCREEN 15 · PERIMETER SECURITY &amp; AUTOMATED TURRETS
                    </div>
                    <div className="text-xs text-zinc-400">
                      Approach Bridge Barrier: {telemetry.emergencyResponse.lockdownGatesClosed ? 'LOCKED DOWN' : 'OPEN'} · Active Turrets: {telemetry.turrets.length}
                    </div>
                  </div>
                  <button
                    onClick={() => onAction('toggle_lockdown')}
                    className={`px-4 py-2 rounded text-xs font-bold cursor-pointer ${
                      telemetry.emergencyResponse.lockdownGatesClosed ? 'bg-red-600 text-white' : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {telemetry.emergencyResponse.lockdownGatesClosed ? 'OPEN LOCKDOWN GATE' : 'ENGAGE GATE LOCKDOWN'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {telemetry.turrets.map((t, idx) => (
                    <div key={t.id} className="p-3 rounded bg-zinc-900 border border-white/10 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-white">{t.label}</div>
                        <div className="text-[11px] font-mono-num text-zinc-400">
                          Health {Math.round(t.health)}% · {t.active ? 'ARMED' : 'OFFLINE'}
                        </div>
                      </div>
                      <button
                        onClick={() => onAction('reboot_turret', idx)}
                        className="px-2.5 py-1 rounded bg-sky-600 text-xs font-bold text-white cursor-pointer"
                      >
                        Reboot
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SCREEN 16: PUMPING STATIONS */}
            {screen === 'pumping_stations' && (
              <div className="space-y-3">
                <div className="text-sm font-display font-bold text-white">
                  SCREEN 16 · 7 DISTRIBUTED PUMPING STATIONS
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {telemetry.pumps.map((p, idx) => (
                    <div
                      key={p.id}
                      className={`p-3 rounded-lg border ${
                        p.fault ? 'bg-red-950/50 border-red-400' : p.running ? 'bg-zinc-900 border-emerald-500/30' : 'bg-zinc-950 border-white/10'
                      }`}
                    >
                      <div className="flex justify-between text-xs font-bold text-white">
                        <span>{p.name}</span>
                        <span className="font-mono-num text-zinc-400">{p.id}</span>
                      </div>
                      <div className="text-[11px] font-mono-num text-zinc-400 my-1.5">
                        {p.rpm} RPM · {p.flowM3s.toFixed(1)} m³/s · {p.pressureBar.toFixed(1)} bar · {Math.round(p.tempC)}°C
                      </div>
                      <button
                        onClick={() => onAction('pump_toggle', idx)}
                        className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer ${
                          p.fault ? 'bg-amber-600 text-white' : p.running ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {p.fault ? 'REPAIR & START' : p.running ? 'RUNNING (STOP)' : 'OFFLINE (START)'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SCREEN 17: EMERGENCY RESPONSE */}
            {screen === 'emergency_response' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-red-400/30">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-sm font-display font-bold text-red-300">
                      <Radio className="w-4 h-4" />
                      SCREEN 17 · SIRENS, PA ANNOUNCEMENTS, SHELTER &amp; RADIO COMMS
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onAction('toggle_siren')}
                        className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                          telemetry.emergencyResponse.sirenActive ? 'bg-red-600 text-white animate-pulse' : 'bg-zinc-800 text-zinc-200'
                        }`}
                      >
                        SIREN: {telemetry.emergencyResponse.sirenActive ? 'ACTIVE' : 'OFF'}
                      </button>
                      <button
                        onClick={() => onAction('toggle_lockdown')}
                        className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                          telemetry.emergencyResponse.lockdownGatesClosed ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-200'
                        }`}
                      >
                        LOCKDOWN: {telemetry.emergencyResponse.lockdownGatesClosed ? 'LOCKED' : 'OPEN'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-3">
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      Shelter: {telemetry.emergencyResponse.shelterOccupancy}/{telemetry.emergencyResponse.shelterCapacity}
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10 text-emerald-300">
                      Medical Bay: READY
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      Fire Squad: {telemetry.emergencyResponse.fireSquadDispatched ? 'ACTIVE' : 'STANDBY'}
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      Rescue Team: {telemetry.emergencyResponse.rescueSquadDispatched ? 'DEPLOYED' : 'STANDBY'}
                    </div>
                  </div>

                  <div className="flex gap-2 mb-3">
                    <input
                      value={paDraft}
                      onChange={(e) => setPaDraft(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded bg-zinc-950 border border-white/15 text-xs text-white"
                      placeholder="Enter Facility PA Announcement..."
                    />
                    <button
                      onClick={() => onAction('broadcast_pa', 0, paDraft)}
                      className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                    >
                      BROADCAST PA
                    </button>
                  </div>

                  <div className="space-y-1 max-h-48 overflow-y-auto bg-zinc-950 p-2.5 rounded border border-white/10 font-mono-num text-[11px]">
                    {telemetry.emergencyResponse.radioFeed.length === 0 ? (
                      <div className="text-zinc-500">All radio channels clear.</div>
                    ) : (
                      telemetry.emergencyResponse.radioFeed.map((msg) => (
                        <div key={msg.id} className="text-zinc-200">
                          <span className="text-zinc-500">[{msg.timeSec}s]</span>{' '}
                          <span className="text-amber-300 font-bold">[{msg.channel}]</span>{' '}
                          <span className="text-sky-300">{msg.sender}:</span> {msg.text}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 18: EVENT HISTORY */}
            {screen === 'event_history' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-display font-bold text-sky-300">
                  <History className="w-4 h-4" />
                  SCREEN 18 · CHRONOLOGICAL FACILITY EVENT LEDGER
                </div>
                <div className="space-y-1.5 max-h-[60vh] overflow-y-auto">
                  {telemetry.eventHistory.length === 0 ? (
                    <div className="p-4 rounded bg-zinc-900 text-xs text-zinc-400">
                      No critical incidents logged yet. Operations telemetry recording continuously.
                    </div>
                  ) : (
                    telemetry.eventHistory.map((ev) => (
                      <div
                        key={ev.id}
                        className={`p-2.5 rounded border text-xs flex items-center justify-between gap-2 ${
                          ev.severity === 'critical'
                            ? 'bg-red-950/50 border-red-400/50 text-red-100'
                            : ev.severity === 'warn'
                            ? 'bg-amber-950/40 border-amber-400/40 text-amber-100'
                            : 'bg-zinc-900 border-white/10 text-zinc-200'
                        }`}
                      >
                        <div>
                          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/50 mr-2">
                            {ev.category}
                          </span>
                          {ev.message}
                        </div>
                        <span className="font-mono-num text-[11px] opacity-75 shrink-0">{ev.timestampSec}s</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* SCREEN 19: DAMAGE REPLAY & PERSISTENT CAREER TELEMETRY */}
            {screen === 'damage_replay' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300">
                    <Rewind className="w-4 h-4" />
                    SCREEN 19 · ROLLING STRUCTURAL DAMAGE REPLAY &amp; CAREER PROFILE
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={roomDraft}
                      onChange={(e) => setRoomDraft(e.target.value.toUpperCase())}
                      className="px-2 py-1 rounded bg-zinc-950 border border-cyan-500/40 text-xs font-mono-num text-white w-28"
                      placeholder="ROOM ID"
                    />
                    <button
                      onClick={() => onAction('join_room', 0, roomDraft)}
                      className="px-2.5 py-1 rounded bg-cyan-700 hover:bg-cyan-600 text-xs font-bold text-white cursor-pointer"
                    >
                      Join Server ({telemetry.multiplayer.connected ? telemetry.multiplayer.peerCount + 1 : 0}/{telemetry.multiplayer.maxPlayers})
                    </button>
                  </div>
                </div>

                {/* Career Stats Panel */}
                <div className="p-3.5 rounded-lg bg-zinc-900 border border-emerald-500/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-display font-bold text-emerald-300 uppercase">
                      Persistent Operator Career Profile
                    </span>
                    <button
                      onClick={() => onAction('reset_career_stats')}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-red-900/60 border border-white/15 text-[11px] font-bold text-zinc-200 cursor-pointer"
                    >
                      Reset Career Stats
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Disasters Survived</div>
                      <div className="font-mono-num text-base font-bold text-emerald-400">
                        {telemetry.careerStats.disastersSurvived}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Unique Escapes</div>
                      <div className="font-mono-num text-base font-bold text-cyan-300">
                        {telemetry.careerStats.escapesCompleted}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Raids Neutralized</div>
                      <div className="font-mono-num text-base font-bold text-sky-400">
                        {telemetry.careerStats.raidsNeutralized}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Repairs &amp; Fires</div>
                      <div className="font-mono-num text-base font-bold text-amber-300">
                        {telemetry.careerStats.repairsCompleted}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Hacks Thwarted</div>
                      <div className="font-mono-num text-base font-bold text-purple-300">
                        {telemetry.careerStats.hacksThwarted}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-zinc-950 border border-white/10">
                      <div className="text-zinc-400 text-[10px]">Peak Output</div>
                      <div className="font-mono-num text-base font-bold text-white">
                        {telemetry.careerStats.peakGenerationMw} MW
                      </div>
                    </div>
                  </div>
                </div>

                {!currentReplay ? (
                  <div className="p-4 rounded bg-zinc-900 text-xs text-zinc-400">
                    Collecting initial damage replay frames... Snapshots record every few seconds of operation.
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setReplayPlaying((p) => !p)}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                          replayPlaying ? 'bg-amber-600 text-white' : 'bg-sky-700 hover:bg-sky-600 text-white'
                        }`}
                      >
                        {replayPlaying ? 'PAUSE' : 'PLAY'}
                      </button>
                      <button
                        onClick={() => {
                          setReplayPlaying(false);
                          let minI = 0;
                          telemetry.damageReplay.forEach((f, idx) => {
                            if (f.overallIntegrity < telemetry.damageReplay[minI].overallIntegrity) minI = idx;
                          });
                          setReplayIdx(minI);
                        }}
                        className="px-2.5 py-1 rounded bg-red-900/70 hover:bg-red-800 border border-red-400/40 text-xs font-bold text-red-100 cursor-pointer"
                      >
                        Jump to Worst Impact
                      </button>
                      <span className="text-xs font-mono-num text-zinc-300 ml-auto">
                        Frame {Math.min(replayIdx, telemetry.damageReplay.length - 1) + 1} / {telemetry.damageReplay.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, telemetry.damageReplay.length - 1)}
                        value={Math.min(replayIdx, Math.max(0, telemetry.damageReplay.length - 1))}
                        onChange={(e) => {
                          setReplayPlaying(false);
                          setReplayIdx(Number(e.target.value));
                        }}
                        className="flex-1 accent-amber-400"
                      />
                      <span className="font-mono-num text-xs text-amber-300">T={currentReplay.timestampSec}s</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Water Level</div>
                        <div className="font-mono-num text-base font-bold text-white">{currentReplay.waterLevel}</div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Overall Integrity</div>
                        <div className="font-mono-num text-base font-bold text-emerald-400">{currentReplay.overallIntegrity}%</div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">Active Fires</div>
                        <div className="font-mono-num text-base font-bold text-orange-400">{currentReplay.activeFires}</div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-zinc-400">EMV Tunnel Flood</div>
                        <div className="font-mono-num text-base font-bold text-cyan-300">{currentReplay.tunnelFloodM}m</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {Object.entries(currentReplay.sectionIntegrities).map(([id, val]) => (
                        <div key={id} className="p-2 rounded bg-zinc-950 border border-white/10">
                          <div className="flex justify-between text-[11px] font-mono-num text-zinc-300 mb-1">
                            <span className="uppercase">{id.replace(/_/g, ' ')}</span>
                            <span>{val}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-zinc-800 rounded overflow-hidden">
                            <div
                              className={`h-full ${val >= 75 ? 'bg-emerald-500' : val >= 45 ? 'bg-amber-400' : 'bg-red-500'}`}
                              style={{ width: `${val}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SCREEN 20: EVENT CINEMA, UNIQUE ESCAPES & DEATH CRITERIA */}
            {screen === 'event_cinema' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300">
                      <Film className="w-4 h-4" />
                      SCREEN 20 · CINEMATIC EVENT DIRECTOR, UNIQUE ESCAPES &amp; DEATH MATRIX
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      High-fidelity spline flyovers never lock survivors out — press [B] anytime for Live PiP or [Space] to skip straight into action.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      onAction('emergency_seal_dam');
                      onClose();
                    }}
                    className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 border border-emerald-300 text-xs font-black text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    EXECUTE EMERGENCY DAM SEALING (+180 pts)
                  </button>
                </div>

                {/* Director Cam Preference Selector */}
                <div className="p-3 rounded-lg bg-zinc-900 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Director Cam Display Mode</div>
                    <div className="text-[11px] text-zinc-400">
                      Mechanical Gallery Handwheels at (-24, -18.5) &amp; (4, -18.5) can always bypass SCADA lockouts to trigger sealing.
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {(
                      [
                        ['auto_flyover', 'Auto Flyover'],
                        ['pip_only', 'Live PiP Only'],
                        ['off', 'HUD Escapes Only'],
                      ] as Array<[CinematicPreference, string]>
                    ).map(([pref, label]) => (
                      <button
                        key={pref}
                        onClick={() => onAction('set_cinematic_pref', 0, pref)}
                        className={`px-3 py-1.5 rounded text-xs font-bold border cursor-pointer ${
                          telemetry.cinematicPreference === pref
                            ? 'bg-sky-600 border-sky-300 text-white'
                            : 'bg-zinc-950 border-white/15 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 12-Event Catalog */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CINEMATIC_EVENT_CATALOG.map((item) => (
                    <div
                      key={item.kind}
                      className="p-3.5 rounded-lg bg-zinc-900 border border-white/10 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display text-xs sm:text-sm font-black text-white leading-tight">
                            {item.title}
                          </h4>
                          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400/50 text-emerald-300 shrink-0">
                            +{item.bonusPoints} pts
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400">{item.subtitle}</p>
                        <div className="p-2 rounded bg-zinc-950 border border-emerald-500/25 text-[11px]">
                          <div className="font-bold text-emerald-300">
                            UNIQUE ESCAPE: {item.escapeTitle}
                          </div>
                          <div className="text-zinc-300">
                            {item.escapeMethod} → {item.escapeTargetLabel}
                          </div>
                        </div>
                        <div className="p-2 rounded bg-red-950/35 border border-red-500/30 text-[11px]">
                          <span className="font-bold text-red-300">DEATH CRITERIA:</span>{' '}
                          <span className="text-zinc-200">{item.deathCauseSummary}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          onAction('trigger_cinematic_event', 0, item.kind as CinematicEventKind);
                          onClose();
                        }}
                        className="w-full py-2 rounded bg-amber-600 hover:bg-amber-500 text-xs font-black text-white cursor-pointer"
                      >
                        LAUNCH FLYOVER &amp; ACTIVE ESCAPE
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SCREEN 21: COMPLETE DOSSIER — TIAMAT-PRIME (THE ABYSSAL MONARCH) */}
            {screen === 'tiamat_dossier' && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-slate-900 border border-violet-400/45 flex flex-col lg:flex-row gap-4 items-start">
                  <div className="w-full lg:w-80 shrink-0 rounded-lg overflow-hidden border border-cyan-400/35 bg-zinc-950">
                    <img
                      src="/assets/aistudio/1797161166493_1d5386eb.webp"
                      alt="Tiamat-Prime (The Abyssal Monarch) alongside deep-lake submersible"
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-2.5 text-[11px] font-mono tabular-nums text-cyan-200/85 bg-zinc-950 border-t border-white/10">
                      SPECIMEN-00 · DEEP TECTONIC GORGE · PRIMARY DAM UPSTREAM FACE
                    </div>
                  </div>

                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="text-[11px] font-mono tabular-nums text-violet-300 uppercase">
                        Complete Dossier · Colossal Abyssal Leviathan (Singular Apex Sovereign)
                      </div>
                      <h3 className="font-display text-xl font-bold text-white">
                        Tiamat-Prime (The Abyssal Monarch)
                      </h3>
                      <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                        Habitat: The Deep Tectonic Gorge &amp; Plunge Pool, Lake Behind the Primary Dam · Operating Depth: 400 to 820+ metres (Pelagic-to-Abyssal Zone) · Estimated Age: Unknown (Predates primary dam construction by centuries).
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">BEHAVIOUR STATE</div>
                        <div className="font-bold text-cyan-300 truncate">{telemetry.tiamatPrime.behaviorState.replace(/_/g, ' ')}</div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">DEPTH / DISTANCE</div>
                        <div className="font-bold text-white">{telemetry.tiamatPrime.simulatedDepthM}m · {telemetry.tiamatPrime.distanceM}m</div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">HEART / INFRASOUND</div>
                        <div className="font-bold text-violet-300">{telemetry.tiamatPrime.heartRateBpm.toFixed(2)} bpm · {telemetry.tiamatPrime.seismicPulseHz.toFixed(1)} Hz</div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">TURBINE IRRITATION</div>
                        <div className={`font-bold ${telemetry.tiamatPrime.turbineIrritationPct >= 52 ? 'text-amber-300' : 'text-emerald-300'}`}>
                          {telemetry.tiamatPrime.turbineIrritationPct}% · Wave +{telemetry.tiamatPrime.displacementWaveCm}cm
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => onAction('toggle_vision_mode')}
                        className={`px-3 py-2 rounded text-xs font-bold border cursor-pointer ${
                          telemetry.visionMode.enabled
                            ? 'bg-violet-700 border-cyan-300 text-white'
                            : 'bg-zinc-950 hover:bg-zinc-800 border-cyan-400/50 text-cyan-200'
                        }`}
                      >
                        {telemetry.visionMode.enabled ? 'Disable Bio-Sonar Vision [N]' : 'Enable Bio-Sonar Vision [N]'}
                      </button>
                      <button
                        onClick={() => {
                          onAction('dive_deep_lake');
                          onClose();
                        }}
                        className="px-3 py-2 rounded bg-sky-700 hover:bg-sky-600 text-xs font-bold text-white cursor-pointer"
                      >
                        Dispatch Bathyscaphe to Deep Gorge
                      </button>
                      <button
                        onClick={() => onAction('tiamat_acoustic_test')}
                        className="px-3 py-2 rounded bg-amber-700 hover:bg-amber-600 text-xs font-bold text-white cursor-pointer"
                      >
                        Test Turbine Acoustic Resonance (4–9 Hz)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sections 1 & 2 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <h4 className="font-display text-sm font-bold text-cyan-300">
                      01. Physical Dimensions &amp; Hydrostatic Scale
                    </h4>
                    <ul className="space-y-1.5">
                      <li><strong className="text-white">Total Length:</strong> 240 metres (787 ft) from snout tip to tail fluke.</li>
                      <li><strong className="text-white">Width &amp; Girth:</strong> 38 metres (125 ft) across its armoured thoracic ridge; 22 metres tall from belly keel to dorsal crest.</li>
                      <li><strong className="text-white">Estimated Mass:</strong> Over 180,000 metric tons — comparable to a modern supercarrier.</li>
                      <li><strong className="text-white">Hydrostatic Displacement:</strong> Shifting along the Deep Lake trench displaces millions of cubic metres of water, generating measurable surface swells and pressure spikes against the Primary Dam upstream face.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <h4 className="font-display text-sm font-bold text-violet-300">
                      02. Anatomy &amp; Abyssal Armour
                    </h4>
                    <ul className="space-y-1.5">
                      <li><strong className="text-white">Dermal Armour:</strong> Overlapping plates of basalt-grey &amp; obsidian-black calcified keratin fused with iron silt and freshwater barnacles — mimicking a submerged canyon ridge.</li>
                      <li><strong className="text-white">Bioluminescence:</strong> Symbiotic bacterial fissures between thoracic plates emit faint violet-blue &amp; pale cyan glow, intensifying during agitation.</li>
                      <li><strong className="text-white">Cranial Ridge:</strong> 40-metre reinforced wedge skull crowned with 6 backward-sweeping horns and 2 downward chin tusks anchoring into the silt floor.</li>
                      <li><strong className="text-white">Sensory &amp; Propulsion:</strong> 8 recessed milky-white eyes (2 rows of 4), 4 sweeping 30m chemical barbels, 6 muscular canyon-gripping paddle-limbs, and a jagged serpentine tail.</li>
                    </ul>
                  </div>
                </div>

                {/* Sections 3 & 4 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <h4 className="font-display text-sm font-bold text-amber-300">
                      03. Biological Characteristics &amp; Sonar Blindness
                    </h4>
                    <ul className="space-y-1.5">
                      <li><strong className="text-white">Abyssal Dormancy:</strong> Heart rate drops to 0.25 bpm to conserve energy for weeks while anchored against the trench floor.</li>
                      <li><strong className="text-white">Territorial Dominance:</strong> Resident 46–70m Deep Lake giants instinctively yield and clear any sector where Tiamat-Prime stirs.</li>
                      <li><strong className="text-white">Acoustic Signature:</strong> Emits low-frequency infrasound pulses (4–9 Hz) detected by dam foundation accelerometers rather than hydrophones ({telemetry.tiamatPrime.seismicSensorStatus}).</li>
                      <li><strong className="text-white">Standard Sonar Status:</strong> {telemetry.tiamatPrime.standardSonarStatus} — armoured keratin scatters pings like granite boulders.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <h4 className="font-display text-sm font-bold text-red-300">
                      04. Dam Interaction &amp; Containment Protocols
                    </h4>
                    <ul className="space-y-1.5">
                      <li><strong className="text-white">Turbine Harmonics:</strong> Rapid PT-1..PT-5 modulation creates acoustic spikes that draw Tiamat-Prime toward the intake grilles, risking deep hull strikes.</li>
                      <li><strong className="text-white">150m Exclusion Zone:</strong> All manned submersibles and ROV probes must hold outside 150m ({telemetry.tiamatPrime.exclusionBreached ? 'BREACHED' : `CLEAR · ${telemetry.tiamatPrime.distanceM}m`}).</li>
                      <li><strong className="text-white">Repellents &amp; Failsafe:</strong> Acoustic dissonance emitters and electromagnetic shock grilles deter direct contact without triggering full-force territorial charges; emergency valves seal intakes automatically on seismic threshold.</li>
                    </ul>
                  </div>
                </div>

                {/* Section 5: Deep Lake Ecosystem Overview Table */}
                <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2">
                  <h4 className="font-display text-sm font-bold text-emerald-300">
                    05. Deep Lake Abyssal Ecosystem Hierarchy
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono tabular-nums border-collapse">
                      <thead>
                        <tr className="border-b border-white/15 text-zinc-400">
                          <th className="py-2 pr-3">Zone</th>
                          <th className="py-2 pr-3">Depth</th>
                          <th className="py-2 pr-3">Tiamat-Prime Presence</th>
                          <th className="py-2">Resident Giants (9 Abyssal Specimens)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 text-zinc-200">
                        <tr>
                          <td className="py-2 pr-3 font-bold text-violet-300">Basin Floor</td>
                          <td className="py-2 pr-3">700–820m+</td>
                          <td className="py-2 pr-3">Primary Resting Lair (Apex Sovereign)</td>
                          <td className="py-2">Vaelgor (70m), Mirella (58m), Baelor (49m)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-3 font-bold text-cyan-300">Plunge Pool</td>
                          <td className="py-2 pr-3">550–700m</td>
                          <td className="py-2 pr-3">Feeding &amp; Turbine Vibration Patrol</td>
                          <td className="py-2">Syrith (64m), Durnak (54m), Ophira (46m)</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-3 font-bold text-sky-300">Open Water</td>
                          <td className="py-2 pr-3">400–550m</td>
                          <td className="py-2 pr-3">Rare Ascension During Thermal Shifts</td>
                          <td className="py-2">Korgath (66m), Thalor (60m), Nyxara (52m)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 22: ALL 23 FACILITIES, INTERIOR SYSTEMS & BUILDING RELOCATION */}
            {screen === 'facilities' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-slate-900 border border-cyan-400/35 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-display font-bold text-cyan-300">
                      <Building2 className="w-4 h-4" />
                      SCREEN 22 · DUAL-DAM 23 FACILITIES, LIGHTING &amp; BUILDING RELOCATION
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {new Set(telemetry.facilitiesOverview.map((f) => f.categoryId)).size}/23 Facility Categories Active across Primary &amp; Secondary Dams · {telemetry.facilitiesOverview.length} Furnished Installations
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => onAction('toggle_facility_light', 0, 'ALL_ON')}
                      className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-[11px] font-bold text-white cursor-pointer flex items-center gap-1"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      All Lights ON
                    </button>
                    <button
                      onClick={() => onAction('toggle_facility_light', 0, 'ALL_OFF')}
                      className="px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-zinc-200 cursor-pointer"
                    >
                      All Lights OFF
                    </button>
                  </div>
                </div>

                {/* Building Relocation Studio */}
                {selectedRelocatable && (
                  <div className="p-3.5 rounded-lg bg-zinc-900 border border-sky-400/35 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-display font-bold text-sky-300 uppercase">
                        <Move className="w-4 h-4" />
                        Relocatable Facility Placement Studio ({telemetry.relocatableBuildings.length} Modular Structures)
                      </div>
                      <span className="text-[11px] font-mono-num text-zinc-400">
                        Footprint {selectedRelocatable.footprintW}×{selectedRelocatable.footprintD}m · Base Y={selectedRelocatable.baseY}m
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 items-end">
                      <div>
                        <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                          Select Facility Building
                        </label>
                        <select
                          value={selectedRelocatable.id}
                          onChange={(e) => setSelectedRelocateId(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-white/15 text-xs text-white"
                        >
                          {telemetry.relocatableBuildings.map((rb) => (
                            <option key={rb.id} value={rb.id}>
                              [{rb.dam.toUpperCase()}] {rb.name} ({rb.x}, {rb.z})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                            World X (m)
                          </label>
                          <div className="flex gap-1">
                            <button
                              onClick={() => {
                                const nx = (Number(relocateX) || 0) - 5;
                                setRelocateX(String(nx));
                                onAction('relocate_building', 0, JSON.stringify({ id: selectedRelocatable.id, x: nx, z: Number(relocateZ) || selectedRelocatable.z, rotDeg: selectedRelocatable.rotDeg, scale: relocateScale }));
                              }}
                              className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                            >
                              -5
                            </button>
                            <input
                              type="number"
                              value={relocateX}
                              onChange={(e) => setRelocateX(e.target.value)}
                              className="w-full px-2 py-1 rounded bg-zinc-950 border border-white/15 text-xs font-mono-num text-white"
                            />
                            <button
                              onClick={() => {
                                const nx = (Number(relocateX) || 0) + 5;
                                setRelocateX(String(nx));
                                onAction('relocate_building', 0, JSON.stringify({ id: selectedRelocatable.id, x: nx, z: Number(relocateZ) || selectedRelocatable.z, rotDeg: selectedRelocatable.rotDeg, scale: relocateScale }));
                              }}
                              className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                            World Z (m)
                          </label>
                          <div className="flex gap-1">
                            <button
                              onClick={() => {
                                const nz = (Number(relocateZ) || 0) - 5;
                                setRelocateZ(String(nz));
                                onAction('relocate_building', 0, JSON.stringify({ id: selectedRelocatable.id, x: Number(relocateX) || selectedRelocatable.x, z: nz, rotDeg: selectedRelocatable.rotDeg, scale: relocateScale }));
                              }}
                              className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                            >
                              -5
                            </button>
                            <input
                              type="number"
                              value={relocateZ}
                              onChange={(e) => setRelocateZ(e.target.value)}
                              className="w-full px-2 py-1 rounded bg-zinc-950 border border-white/15 text-xs font-mono-num text-white"
                            />
                            <button
                              onClick={() => {
                                const nz = (Number(relocateZ) || 0) + 5;
                                setRelocateZ(String(nz));
                                onAction('relocate_building', 0, JSON.stringify({ id: selectedRelocatable.id, x: Number(relocateX) || selectedRelocatable.x, z: nz, rotDeg: selectedRelocatable.rotDeg, scale: relocateScale }));
                              }}
                              className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                          Scale ({relocateScale.toFixed(2)}x) &amp; Orientation ({selectedRelocatable.rotDeg}°)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0.85}
                            max={1.35}
                            step={0.05}
                            value={relocateScale}
                            onChange={(e) => {
                              const sc = Number(e.target.value);
                              setRelocateScale(sc);
                              onAction('scale_building', 0, JSON.stringify({ id: selectedRelocatable.id, scale: sc }));
                            }}
                            className="flex-1 accent-cyan-400"
                          />
                          <button
                            onClick={() => onAction('rotate_building', 0, selectedRelocatable.id)}
                            className="px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-bold text-white cursor-pointer flex items-center gap-1"
                          >
                            <RotateCw className="w-3 h-3" />
                            +90°
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() =>
                            onAction(
                              'relocate_building',
                              0,
                              JSON.stringify({
                                id: selectedRelocatable.id,
                                x: Number(relocateX),
                                z: Number(relocateZ),
                                rotDeg: selectedRelocatable.rotDeg,
                                scale: relocateScale,
                              })
                            )
                          }
                          className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                        >
                          Apply Placement
                        </button>
                        <button
                          onClick={() => onAction('reset_building', 0, selectedRelocatable.id)}
                          className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 cursor-pointer"
                        >
                          Reset Original Position
                        </button>
                      </div>
                      {telemetry.relocateFeedback && (
                        <span
                          className={`text-[11px] font-mono-num px-2.5 py-1 rounded ${
                            telemetry.relocateFeedback.startsWith('Blocked')
                              ? 'bg-red-950/70 border border-red-500/40 text-red-200'
                              : 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-200'
                          }`}
                        >
                          {telemetry.relocateFeedback}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Filter Bar + Complete 23-Category Facility Directory */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'primary', 'secondary'] as const).map((damOpt) => (
                      <button
                        key={damOpt}
                        onClick={() => setFacilityDamFilter(damOpt)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase cursor-pointer ${
                          facilityDamFilter === damOpt
                            ? 'bg-cyan-600 text-white'
                            : 'bg-zinc-900 text-zinc-300 border border-white/10'
                        }`}
                      >
                        {damOpt === 'all' ? 'Both Dams' : `${damOpt} Dam`}
                      </button>
                    ))}
                  </div>
                  <select
                    value={facilitySectorFilter}
                    onChange={(e) => setFacilitySectorFilter(e.target.value)}
                    className="px-2.5 py-1 rounded bg-zinc-900 border border-white/15 text-[11px] text-white"
                  >
                    <option value="ALL">All 6 Facility Sectors</option>
                    <option value="ADMIN & PUBLIC">Admin &amp; Public (1–4)</option>
                    <option value="OPERATIONS & SECURITY">Operations &amp; Security (5–8)</option>
                    <option value="POWER & ELECTRICAL">Power &amp; Electrical (9–12)</option>
                    <option value="ENGINEERING & MAINTENANCE">Engineering &amp; Maintenance (13–17)</option>
                    <option value="SAFETY & EMERGENCY">Safety &amp; Emergency (18–19)</option>
                    <option value="STAFF & LOGISTICS">Staff &amp; Logistics (20–23)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {telemetry.facilitiesOverview
                    .filter(
                      (f) =>
                        (facilityDamFilter === 'all' || f.dam === facilityDamFilter) &&
                        (facilitySectorFilter === 'ALL' || f.sector === facilitySectorFilter)
                    )
                    .sort((a, b) => a.categoryId - b.categoryId || a.dam.localeCompare(b.dam))
                    .map((f) => (
                      <div
                        key={f.id}
                        className="p-3 rounded-lg bg-zinc-900 border border-white/10 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[10px] font-mono-num font-bold text-cyan-300">
                              #{f.categoryId}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                f.dam === 'primary'
                                  ? 'bg-cyan-950 text-cyan-200 border border-cyan-500/35'
                                  : 'bg-amber-950 text-amber-200 border border-amber-500/35'
                              }`}
                            >
                              {f.dam}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white mt-1.5 truncate">{f.name}</div>
                          <div className="text-[10px] text-zinc-400">{f.sector}</div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            onClick={() => {
                              onAction('teleport_facility', 0, f.id);
                              onClose();
                            }}
                            className="flex-1 py-1 px-2 rounded bg-sky-700 hover:bg-sky-600 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Visit
                          </button>
                          {f.lightZoneId && (
                            <button
                              onClick={() => onAction('toggle_facility_light', 0, f.lightZoneId!)}
                              className={`py-1 px-2 rounded text-[10px] font-bold cursor-pointer ${
                                f.lightsOn
                                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                              }`}
                            >
                              {f.lightsOn ? 'Light ON' : 'Light OFF'}
                            </button>
                          )}
                          {f.garageDoorId && (
                            <button
                              onClick={() => onAction('toggle_garage_door', 0, f.garageDoorId!)}
                              className={`py-1 px-2 rounded text-[10px] font-bold cursor-pointer ${
                                f.doorOpen
                                  ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                                  : 'bg-red-700 hover:bg-red-600 text-white'
                              }`}
                            >
                              {f.doorOpen ? 'Bay OPEN' : 'Bay SHUT'}
                            </button>
                          )}
                          {f.relocatableId && (
                            <button
                              onClick={() => setSelectedRelocateId(f.relocatableId!)}
                              className="py-1 px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-cyan-200 cursor-pointer"
                            >
                              Move
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* SCREEN 23: COMPLETE DOSSIER — AETHER-CHERNOBOG (UNLOCKED ONLY AFTER MANUAL DISCOVERY) */}
            {screen === 'chernobog_dossier' && telemetry.aetherChernobog.discovered && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-slate-900 border border-cyan-400/45 flex flex-col lg:flex-row gap-4 items-start">
                  <div className="w-full lg:w-80 shrink-0 rounded-lg overflow-hidden border border-violet-400/40 bg-zinc-950">
                    <img
                      src="/assets/aistudio/1797240861641_0338049f.webp"
                      alt="Aether-Chernobog (The Hadal Cherenkov Sovereign) inside 150,000-ft cavern dome"
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-2.5 text-[11px] font-mono tabular-nums text-cyan-200/85 bg-zinc-950 border-t border-white/10">
                      150,000 FT (45.7 KM) · HADAL CAVERN DOME · SCALE 260M × 650M
                    </div>
                  </div>

                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="text-[11px] font-mono tabular-nums text-cyan-300 uppercase">
                        Field-Logged Dossier · {telemetry.aetherChernobog.classification}
                      </div>
                      <h3 className="font-display text-xl font-bold text-white">
                        Aether-Chernobog ({telemetry.aetherChernobog.title})
                      </h3>
                      <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                        Habitat: 150,000-Foot (45.7 km) Subterranean Water Cavern Dome below the 900-ft Sunken Plain &amp; 76m Vertical Abyssal Shaft · Scale: {telemetry.aetherChernobog.loreHeightM}m tall (full Primary Dam height) × {telemetry.aetherChernobog.loreLengthM}m long.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">STATE / ZONE</div>
                        <div className="font-bold text-cyan-300 truncate">
                          {telemetry.aetherChernobog.behaviorState.replace(/_/g, ' ')}
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">DEPTH / DIST</div>
                        <div className="font-bold text-white">
                          {telemetry.aetherChernobog.depthFt.toLocaleString()} ft · {telemetry.aetherChernobog.distanceM}m
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">CHERENKOV / SCALE</div>
                        <div className="font-bold text-violet-300">
                          {telemetry.aetherChernobog.cherenkovOutputPct}% · {Math.round(telemetry.aetherChernobog.scaleFactor * 100)}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded bg-zinc-950 border border-white/10">
                        <div className="text-[10px] text-zinc-400">BARRIER / BEAM</div>
                        <div className={`font-bold ${telemetry.aetherChernobog.beamFiring ? 'text-red-300' : telemetry.aetherChernobog.barrierActive ? 'text-cyan-300' : 'text-zinc-400'}`}>
                          {telemetry.aetherChernobog.beamFiring
                            ? 'BEAM FIRING'
                            : telemetry.aetherChernobog.barrierActive
                            ? 'HEX BARRIER ON'
                            : 'DORMANT'}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono tabular-nums text-emerald-300/90 bg-emerald-950/40 border border-emerald-500/30 rounded px-3 py-2">
                      MANUAL EXPEDITION DISCOVERY LOGGED · NO REMOTE TELEMETRY OVERRIDES AVAILABLE
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <h4 className="font-display text-sm font-bold text-cyan-300">
                      01. Physical Appearance, Armour &amp; Wings
                    </h4>
                    <ul className="space-y-1.5">
                      <li><strong className="text-white">Monolithic Armour:</strong> Overlapping plates of dense lead-and-obsidian mineral armour shielding internal nuclear organs on a 4-limbed juggernaut frame with serpentine neck &amp; spiked tail.</li>
                      <li><strong className="text-white">Crystalline Reactor Spines:</strong> Towering jagged quartz-like dorsal crystals glowing electric Cherenkov blue &amp; nuclear violet when active.</li>
                      <li><strong className="text-white">Cranial Crown &amp; Throat Lens:</strong> Horn-crowned skull with glowing violet-white eyes, iron-infused teeth, and a biological throat focusing lens.</li>
                      <li><strong className="text-white">Colossal Wings &amp; Suction Shrink:</strong> Articulated wings enable rapid ascent &amp; flight across Deep Lake, Primary &amp; Secondary Reservoirs; compresses smoothly down to 17% scale inside 29m Cup Spillway pipes.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <h4 className="font-display text-sm font-bold text-violet-300">
                      02. Deep-Water Physics, Dormancy &amp; Ecosystem Fear
                    </h4>
                    <ul className="space-y-1.5">
                      <li><strong className="text-white">Hadal Dormancy:</strong> Always sleeps peacefully at 150,000-ft depth until a player, submarine, ROV, or organism interrupts its rest.</li>
                      <li><strong className="text-white">Passive Cherenkov Glow:</strong> Uranium/thorium biological fission illuminates the dark subterranean ocean dome in electric blue.</li>
                      <li><strong className="text-white">Hexagonal Magneto-Plasma Barrier:</strong> Geodesic magnetic containment shell deflecting water pressure and debris.</li>
                      <li><strong className="text-white">Gamma-Plasma Cavitation Beam &amp; Fear:</strong> Superheated violet-white breath beam vaporizes cavern water; all 40 aquatic creatures &amp; Tiamat-Prime instinctively flee when it awakens nearby.</li>
                    </ul>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-2">
                  <h4 className="font-display text-sm font-bold text-emerald-300">
                    03. Subterranean 3-Tier Depth &amp; Dossier Specification Table
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono tabular-nums border-collapse">
                      <thead>
                        <tr className="border-b border-white/15 text-zinc-400">
                          <th className="py-2 pr-3">Subterranean Tier</th>
                          <th className="py-2 pr-3">Calibrated Depth</th>
                          <th className="py-2">Environment &amp; Key Landmarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10 text-zinc-200">
                        <tr>
                          <td className="py-2 pr-3 font-bold text-sky-300">Tier 1 · Sunken Plain</td>
                          <td className="py-2 pr-3">900 – 1,050 ft</td>
                          <td className="py-2">Open plain with 46m broken cargo ship, 22m patrol sub wreck, twin aircraft &amp; 3 sunken ruins</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-3 font-bold text-indigo-300">Tier 2 · Abyssal Shaft</td>
                          <td className="py-2 pr-3">1,050 – 115,000 ft</td>
                          <td className="py-2">76m-wide vertical rock shaft with basalt ribs, depth beacons &amp; central Cherenkov waterfall</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-3 font-bold text-violet-300">Tier 3 · Hadal Cavern</td>
                          <td className="py-2 pr-3">115,000 – 150,000 ft</td>
                          <td className="py-2">460m × 480m × 175m vaulted ocean dome housing sleeping 260m Aether-Chernobog</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 24: VORAXIS APEX DOSSIER — LIVING ECOSYSTEM REDESIGN */}
            {screen === 'voraxis_dossier' && (
              <VoraxisEcosystemDossier
                telemetry={telemetry}
                onAction={onAction}
                onClose={onClose}
              />
            )}

            {/* SCREEN 25: BLOOD MOON, ECOSYSTEM & TITAN MONITORING DASHBOARD */}
            {screen === 'blood_moon_monitor' && (
              <BloodMoonMonitorPanel telemetry={telemetry} />
            )}
            </div>

            {splitActive && snapshot.workspace.splitScreen && (
              <div
                className="min-h-0 overflow-y-auto border-l border-white/10 bg-[#0b0e14] p-4 space-y-3"
                style={{ width: `${Math.round((1 - snapshot.workspace.splitRatio) * 100)}%` }}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="text-xs font-semibold text-slate-200 truncate">
                    Split · {screenLabels[snapshot.workspace.splitScreen] ?? snapshot.workspace.splitScreen}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => manager.setSplitView(snapshot.workspace.splitScreen, Math.max(0.35, snapshot.workspace.splitRatio - 0.08))}
                      className="px-2 py-0.5 rounded border border-white/10 text-[10px] text-slate-300 cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => manager.setSplitView(snapshot.workspace.splitScreen, Math.min(0.7, snapshot.workspace.splitRatio + 0.08))}
                      className="px-2 py-0.5 rounded border border-white/10 text-[10px] text-slate-300 cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen(snapshot.workspace.splitScreen as CommandScreenId)}
                      className="px-2 py-0.5 rounded border border-white/10 text-[10px] text-sky-300 cursor-pointer"
                    >
                      Focus
                    </button>
                    <button
                      type="button"
                      onClick={() => manager.setSplitView(null)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {snapshot.workspace.splitScreen === 'blood_moon_monitor' ? (
                  <BloodMoonMonitorPanel telemetry={telemetry} />
                ) : snapshot.workspace.splitScreen === 'role_dashboard' ? (
                  <RoleDashboard
                    role={role}
                    telemetry={telemetry}
                    accentTextClass={activeThemeProfile.accentTextClass}
                    accentBorderClass={activeThemeProfile.accentBorderClass}
                    accentSoftBgClass={activeThemeProfile.accentSoftBgClass}
                    accentBgClass={activeThemeProfile.accentBgClass}
                    accentHex={activeThemeProfile.accentHex}
                    notifications={snapshot.notifications}
                    simplifiedLayout
                    onAction={(action, targetIdx, extraValue) =>
                      dispatchAction(action as TabletAction, targetIdx, extraValue as number | string | undefined)
                    }
                    onNavigate={(screenId) => setScreen(screenId as CommandScreenId)}
                    onOpenUtility={(tab) => setActiveUtility(tab)}
                  />
                ) : (
                  <div className="space-y-3 text-xs text-slate-300">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white/[0.03] border border-white/10 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">Primary Dam</div>
                        <div className="font-mono-num text-sm font-bold text-slate-100">{Math.round(telemetry.primaryDam.integrity)}%</div>
                      </div>
                      <div className="bg-white/[0.03] border border-white/10 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">Secondary Dam</div>
                        <div className="font-mono-num text-sm font-bold text-slate-100">{Math.round(telemetry.damIntegrity)}%</div>
                      </div>
                      <div className="bg-white/[0.03] border border-white/10 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">Water Level</div>
                        <div className="font-mono-num text-sm font-bold text-slate-100">{telemetry.waterLevel.toFixed(1)}/{telemetry.criticalLevel}</div>
                      </div>
                      <div className="bg-white/[0.03] border border-white/10 rounded-lg p-2.5">
                        <div className="text-[10px] text-slate-400">Grid Output</div>
                        <div className="font-mono-num text-sm font-bold text-slate-100">{Math.round(telemetry.grid.totalGenerationMw)} MW</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setScreen(snapshot.workspace.splitScreen as CommandScreenId)}
                      className="w-full min-h-[38px] rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-semibold text-sky-100 cursor-pointer"
                    >
                      Open Full {screenLabels[snapshot.workspace.splitScreen] ?? snapshot.workspace.splitScreen}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Utility Drawer (Workspaces, Abilities, Alerts, Queue, Audit, Settings & Help) */}
          {activeUtility && (
            <div className="w-full md:w-[340px] shrink-0 max-h-[45vh] md:max-h-none border-t md:border-t-0">
              <TabletSubPanels
                activeUtility={activeUtility}
                manager={manager}
                snapshot={snapshot}
                telemetry={telemetry}
                screenLabels={screenLabels}
                mpConnected={mpConnected}
                mpReconnecting={mpReconnecting}
                onAction={(action, targetIdx, extraValue) =>
                  dispatchAction(action as TabletAction, targetIdx, extraValue as number | string | undefined)
                }
                onNavigate={(screenId) => setScreen(screenId as CommandScreenId)}
                onRequestSync={onRequestSync}
                onClose={() => setActiveUtility(null)}
              />
            </div>
          )}
        </div>

        {/* BOTTOM BEZEL STATUS STRIP (Matches reference tablet frame) */}
        <div className="hidden sm:flex items-center justify-between gap-4 px-6 py-2 bg-[#030916]/95 border-t border-white/12 shrink-0 text-[11px]">
          <div className="flex items-center gap-5 min-w-0 overflow-x-auto">
            <div className="flex items-center gap-2 shrink-0">
              <Tablet className="w-4 h-4 shrink-0" style={{ color: activeThemeProfile.accentHex }} />
              <div className="leading-tight">
                <div className="font-semibold text-white">Adaptive UI</div>
                <div className="text-[10px] text-slate-400">Role-Based ({profile.shortLabel})</div>
              </div>
            </div>

            <div className="h-5 w-px bg-white/15 shrink-0" />

            <div className="flex items-center gap-2 shrink-0">
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${mpConnected ? 'text-emerald-400' : 'text-sky-400'}`}
              />
              <div className="leading-tight">
                <div className="font-semibold text-white">Real-Time Sync</div>
                <div className="text-[10px] text-slate-400">
                  {mpConnected ? 'Multiplayer' : mpReconnecting ? 'Reconnecting' : 'Local'}
                </div>
              </div>
            </div>

            <div className="h-5 w-px bg-white/15 shrink-0" />

            <div className="flex items-center gap-2 shrink-0">
              <Lock className="w-4 h-4 shrink-0" style={{ color: activeThemeProfile.accentHex }} />
              <div className="leading-tight">
                <div className="font-semibold text-white">Secure Access</div>
                <div className="text-[10px] text-slate-400">Clearance L{profile.clearanceLevel}</div>
              </div>
            </div>

            <div className="h-5 w-px bg-white/15 shrink-0" />

            <div className="flex items-center gap-2 shrink-0">
              <Gauge className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="leading-tight">
                <div className="font-semibold text-white">Performance Mode</div>
                <div className="text-[10px] text-emerald-400 font-semibold capitalize">
                  {prefs.perfMode === 'low' ? 'Low Spec' : prefs.perfMode === 'balanced' ? 'Balanced' : 'Optimized'}
                </div>
              </div>
            </div>
          </div>

          <div className="dd-tablet-stripes w-28 h-4 rounded-sm opacity-90 shrink-0" />
        </div>
      </div>
    </div>
    </div>
  );
};
