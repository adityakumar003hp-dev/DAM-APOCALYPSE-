/**
 * DAM DISASTER 2 — Authoritative Role-Based Tablet Permissions & Profile Registry
 * Single source of truth shared between the Express/WebSocket server and the React client.
 * - Uses ONLY the 8 real existing TeamRole identifiers from the project.
 * - Client-side checks are UX protection only; the server enforces these exact rules
 *   against its stored authoritative player role and roleSessionId.
 */

import type { TeamRole } from './types';

export const TABLET_SYSTEM_VERSION = '2.0.0' as const;
export const TABLET_SCHEMA_VERSION = 2 as const;

export type TabletPermission =
  | 'dam.read'
  | 'dam.control'
  | 'primary_dam.control'
  | 'secondary_dam.control'
  | 'turbines.control'
  | 'emv.control'
  | 'pumps.control'
  | 'treatment.control'
  | 'grid.control'
  | 'maintenance.repair'
  | 'barriers.build'
  | 'security.cctv'
  | 'security.lockdown'
  | 'security.turrets'
  | 'emergency.siren'
  | 'emergency.pa'
  | 'emergency.seal'
  | 'raider.sabotage'
  | 'raider.scada'
  | 'fleet.dispatch'
  | 'rov.operate'
  | 'vision.sonar'
  | 'intel.dossiers'
  | 'world.monitor'
  | 'weather.control'
  | 'disasters.control'
  | 'facilities.view'
  | 'facilities.relocate'
  | 'career.manage'
  | 'audit.read'
  | 'audit.all'
  | 'admin.god';

export type TabletScreenId =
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

export type TabletThemeId =
  | 'amber_industrial'
  | 'crimson_dispatch'
  | 'cobalt_security'
  | 'oxide_raider'
  | 'emerald_airborne'
  | 'ochre_assault'
  | 'cyan_command'
  | 'violet_defense';

export type TabletCommandPriority = 'critical' | 'high' | 'normal' | 'low';

export interface RoleControlPreset {
  id: string;
  label: string;
  layoutDensity: 'compact' | 'balanced' | 'spacious';
  defaultShortcuts: Record<string, string>;
  preferredWidgets: string[];
}

export interface RoleThemeConfig {
  id: TabletThemeId;
  label: string;
  accentHex: string;
  accentTextClass: string;
  accentBorderClass: string;
  accentBgClass: string;
  accentSoftBgClass: string;
  surfaceBgClass: string;
  panelBgClass: string;
}

export interface RoleWorkflowStep {
  id: string;
  label: string;
  description: string;
  screenId: TabletScreenId;
}

export interface RoleQuickAction {
  id: string;
  label: string;
  action: string;
  targetIdx?: number;
  extraValue?: number | string;
  priority: TabletCommandPriority;
  description: string;
}

export interface RoleTabletProfile {
  role: TeamRole;
  title: string;
  shortLabel: string;
  division: string;
  summary: string;
  clearanceLevel: number;
  permissions: readonly TabletPermission[];
  allowedScreens: readonly TabletScreenId[];
  allowedActions: readonly string[];
  defaultTabs: readonly TabletScreenId[];
  defaultWidgets: readonly string[];
  workflow: readonly RoleWorkflowStep[];
  quickActions: readonly RoleQuickAction[];
  theme: RoleThemeConfig;
  controlPreset: RoleControlPreset;
  notificationCategories: readonly string[];
  transitionStyle: 'mechanical' | 'tactical' | 'stealth' | 'command';
}

export const ALL_VALID_ROLES: readonly TeamRole[] = [
  'engineer',
  'operator',
  'security',
  'raider',
  'special_raider',
  'oil_raider',
  'admin_dam',
  'admin_security',
] as const;

const COMMON_SAFE_ACTIONS = [
  'toggle_vision_mode',
  'toggle_voraxis_tracker',
  'join_room',
] as const;

const ALL_TABLET_ACTIONS = [
  'pulse_turbine',
  'toggle_turbine',
  'reboot_turret',
  'admin_repair_all',
  'admin_water_up',
  'admin_water_down',
  'primary_gate_set',
  'primary_toggle_auto',
  'primary_turbine_toggle',
  'emv_set',
  'emv_auto_toggle',
  'emv_ack_alarm',
  'emv_threshold',
  'pump_toggle',
  'treatment_toggle',
  'treatment_repair',
  'grid_reset_breaker',
  'grid_toggle_diesel',
  'set_difficulty',
  'trigger_disaster',
  'rov_toggle',
  'rov_sonar',
  'teleport_sector',
  'set_game_mode',
  'set_viz_mode',
  'set_cctv',
  'repair_section',
  'toggle_siren',
  'toggle_lockdown',
  'broadcast_pa',
  'set_time_of_day',
  'toggle_rain',
  'build_barrier',
  'board_vehicle',
  'clear_all_disasters',
  'reset_career_stats',
  'join_room',
  'trigger_cinematic_event',
  'set_cinematic_pref',
  'emergency_seal_dam',
  'set_spillway_inspection',
  'open_primary_inflow_test',
  'composite_gate_set',
  'composite_gate_toggle_auto',
  'composite_conduit_set',
  'composite_repair_all',
  'composite_repair_target',
  'dispatch_ocean_habitat',
  'exit_ocean_expedition',
  'vertical_gate_set',
  'sluice_gate_set',
  'sluice_flush_toggle',
  'outlet_irrigation_set',
  'outlet_secondary_set',
  'outlet_clean_screens',
  'large_dam_repair_all',
  'save_aquatic_eco',
  'reset_aquatic_eco',
  'dive_deep_lake',
  'dive_primary_pods',
  'dive_secondary_pack',
  'toggle_vision_mode',
  'tiamat_acoustic_test',
  'toggle_facility_light',
  'toggle_garage_door',
  'teleport_facility',
  'relocate_building',
  'rotate_building',
  'scale_building',
  'reset_building',
  'trigger_manual_destruction',
  'trigger_voraxis_ability',
  'toggle_voraxis_tracker',
  'ecosystem_scan_species',
  'ecosystem_survey_habitat',
  'ecosystem_disturbance',
] as const;

export const ROLE_TABLET_PROFILES: Record<TeamRole, RoleTabletProfile> = {
  engineer: {
    role: 'engineer',
    title: 'Field Engineering Workbench',
    shortLabel: 'Engineer',
    division: 'Maintenance & Structural Ops',
    summary: 'Structural repair, underwater leak sealing, EMV piping, pumps, switchyard recovery, and ROV diagnostics.',
    clearanceLevel: 2,
    permissions: [
      'dam.read',
      'maintenance.repair',
      'barriers.build',
      'pumps.control',
      'treatment.control',
      'grid.control',
      'rov.operate',
      'vision.sonar',
      'fleet.dispatch',
      'intel.dossiers',
      'facilities.view',
      'world.monitor',
      'audit.read',
    ],
    allowedScreens: [
      'role_dashboard',
      'dam_map',
      'structural_health',
      'maintenance',
      'pipe_network',
      'pumping_stations',
      'water_treatment',
      'electricity',
      'facilities',
      'event_history',
      'damage_replay',
      'tiamat_dossier',
      'chernobog_dossier',
      'voraxis_dossier',
      'blood_moon_monitor',
    ],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'pulse_turbine',
      'repair_section',
      'build_barrier',
      'pump_toggle',
      'treatment_toggle',
      'treatment_repair',
      'grid_reset_breaker',
      'grid_toggle_diesel',
      'composite_repair_all',
      'composite_repair_target',
      'outlet_clean_screens',
      'large_dam_repair_all',
      'rov_toggle',
      'rov_sonar',
      'set_viz_mode',
      'set_spillway_inspection',
      'teleport_sector',
      'teleport_facility',
      'board_vehicle',
      'toggle_facility_light',
      'toggle_garage_door',
      'dispatch_ocean_habitat',
      'exit_ocean_expedition',
      'dive_deep_lake',
      'dive_primary_pods',
      'dive_secondary_pack',
      'ecosystem_scan_species',
      'ecosystem_survey_habitat',
    ],
    defaultTabs: ['role_dashboard', 'structural_health', 'maintenance', 'pipe_network', 'blood_moon_monitor'],
    defaultWidgets: ['structural_alerts', 'repair_queue', 'pump_treatment', 'rov_status', 'grid_recovery'],
    workflow: [
      { id: 'eng_1', label: 'Inspect Integrity', description: 'Check weakest structural sections and active fractures.', screenId: 'structural_health' },
      { id: 'eng_2', label: 'Stabilize Pumps & Pipes', description: 'Clear faults on pumps, screens, and EMV conduits.', screenId: 'pipe_network' },
      { id: 'eng_3', label: 'Restore Grid & Barriers', description: 'Reset tripped breakers and erect flood barriers.', screenId: 'maintenance' },
    ],
    quickActions: [
      { id: 'eng_fix_comp', label: 'Repair Composite Dam', action: 'composite_repair_all', priority: 'high', description: 'Reinforce spillway gates, conduit, and riprap.' },
      { id: 'eng_fix_screens', label: 'Clean Intake Screens', action: 'outlet_clean_screens', priority: 'normal', description: 'Backwash clogged trash-rack intake screens.' },
      { id: 'eng_rov', label: 'Toggle ROV', action: 'rov_toggle', priority: 'normal', description: 'Launch or dock the inspection submersible.' },
      { id: 'eng_sonar', label: 'ROV Sonar Ping', action: 'rov_sonar', priority: 'low', description: 'Scan nearby reservoir walls for leaks.' },
    ],
    theme: {
      id: 'amber_industrial',
      label: 'Amber Industrial',
      accentHex: '#f59e0b',
      accentTextClass: 'text-amber-300',
      accentBorderClass: 'border-amber-500/50',
      accentBgClass: 'bg-amber-600',
      accentSoftBgClass: 'bg-amber-500/15',
      surfaceBgClass: 'bg-[#0b0d11]',
      panelBgClass: 'bg-[#12161c]',
    },
    controlPreset: {
      id: 'eng_field',
      label: 'Field Crew Preset',
      layoutDensity: 'balanced',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['structural_alerts', 'repair_queue', 'rov_status'],
    },
    notificationCategories: ['structural', 'hydro', 'emergency', 'titan', 'command', 'system'],
    transitionStyle: 'mechanical',
  },

  operator: {
    role: 'operator',
    title: 'Hydro & Grid Dispatch Console',
    shortLabel: 'Operator',
    division: 'Flow Control & Powerhouse',
    summary: 'Operate Primary and Secondary Dam gates, turbines, Level-330 EMVs, water treatment, and 230kV grid load.',
    clearanceLevel: 3,
    permissions: [
      'dam.read',
      'dam.control',
      'primary_dam.control',
      'secondary_dam.control',
      'turbines.control',
      'emv.control',
      'pumps.control',
      'treatment.control',
      'grid.control',
      'emergency.siren',
      'emergency.pa',
      'emergency.seal',
      'rov.operate',
      'vision.sonar',
      'fleet.dispatch',
      'intel.dossiers',
      'facilities.view',
      'world.monitor',
      'audit.read',
    ],
    allowedScreens: [
      'role_dashboard',
      'dam_map',
      'primary_dam',
      'main_dam',
      'water_system',
      'turbine_control',
      'emergency_valves',
      'pipe_network',
      'electricity',
      'pumping_stations',
      'water_treatment',
      'emergency_response',
      'event_history',
      'damage_replay',
      'blood_moon_monitor',
      'voraxis_dossier',
      'chernobog_dossier',
      'tiamat_dossier',
      'facilities',
    ],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'primary_gate_set',
      'primary_toggle_auto',
      'primary_turbine_toggle',
      'toggle_turbine',
      'pulse_turbine',
      'emv_set',
      'emv_auto_toggle',
      'emv_ack_alarm',
      'emv_threshold',
      'composite_gate_set',
      'composite_gate_toggle_auto',
      'composite_conduit_set',
      'vertical_gate_set',
      'sluice_gate_set',
      'sluice_flush_toggle',
      'outlet_irrigation_set',
      'outlet_secondary_set',
      'outlet_clean_screens',
      'open_primary_inflow_test',
      'pump_toggle',
      'treatment_toggle',
      'treatment_repair',
      'grid_reset_breaker',
      'grid_toggle_diesel',
      'toggle_siren',
      'broadcast_pa',
      'emergency_seal_dam',
      'rov_toggle',
      'rov_sonar',
      'set_viz_mode',
      'set_spillway_inspection',
      'teleport_sector',
      'teleport_facility',
      'board_vehicle',
      'toggle_facility_light',
      'tiamat_acoustic_test',
      'save_aquatic_eco',
    ],
    defaultTabs: ['role_dashboard', 'primary_dam', 'water_system', 'emergency_valves', 'electricity'],
    defaultWidgets: ['cascade_flow', 'emv_panel', 'turbine_bank', 'grid_load', 'alarm_status'],
    workflow: [
      { id: 'op_1', label: 'Balance Reservoirs', description: 'Track Primary-to-Secondary inflow and outflow levels.', screenId: 'water_system' },
      { id: 'op_2', label: 'Regulate Gates & EMVs', description: 'Adjust radial gates, sluices, and Level-330 valves.', screenId: 'emergency_valves' },
      { id: 'op_3', label: 'Dispatch Grid Load', description: 'Monitor turbines, diesel backup, and breakers.', screenId: 'electricity' },
    ],
    quickActions: [
      { id: 'op_auto_prim', label: 'Toggle Auto-Spillway', action: 'primary_toggle_auto', priority: 'high', description: 'Switch Primary Dam spillway regulation.' },
      { id: 'op_ack_emv', label: 'Acknowledge EMV Alarm', action: 'emv_ack_alarm', priority: 'high', description: 'Silence Level-330 valve threshold warning.' },
      { id: 'op_diesel', label: 'Toggle Diesel Backup', action: 'grid_toggle_diesel', priority: 'normal', description: 'Switch emergency 230kV backup generator.' },
      { id: 'op_seal', label: 'Emergency Seal Dam', action: 'emergency_seal_dam', priority: 'critical', description: 'Initiate containment seal during breach.' },
    ],
    theme: {
      id: 'crimson_dispatch',
      label: 'Crimson Dispatch',
      accentHex: '#ef4444',
      accentTextClass: 'text-rose-300',
      accentBorderClass: 'border-rose-500/50',
      accentBgClass: 'bg-rose-600',
      accentSoftBgClass: 'bg-rose-500/15',
      surfaceBgClass: 'bg-[#0c0b0f]',
      panelBgClass: 'bg-[#141319]',
    },
    controlPreset: {
      id: 'op_scada',
      label: 'SCADA Dispatch Preset',
      layoutDensity: 'compact',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['cascade_flow', 'emv_panel', 'grid_load'],
    },
    notificationCategories: ['hydro', 'emergency', 'structural', 'intrusion', 'titan', 'command', 'system'],
    transitionStyle: 'mechanical',
  },

  security: {
    role: 'security',
    title: 'Perimeter Defense & CCTV Desk',
    shortLabel: 'Security',
    division: 'Facility Defense & Surveillance',
    summary: 'Monitor CCTV camera banks, manage lockdown gates, track intrusion alerts, and coordinate facility response.',
    clearanceLevel: 3,
    permissions: [
      'dam.read',
      'security.cctv',
      'security.lockdown',
      'security.turrets',
      'emergency.siren',
      'emergency.pa',
      'fleet.dispatch',
      'vision.sonar',
      'facilities.view',
      'world.monitor',
      'audit.read',
    ],
    allowedScreens: [
      'role_dashboard',
      'dam_map',
      'cctv',
      'security',
      'emergency_response',
      'event_history',
      'facilities',
      'blood_moon_monitor',
    ],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'set_cctv',
      'toggle_lockdown',
      'toggle_siren',
      'broadcast_pa',
      'reboot_turret',
      'teleport_sector',
      'teleport_facility',
      'board_vehicle',
      'toggle_facility_light',
      'toggle_garage_door',
    ],
    defaultTabs: ['role_dashboard', 'cctv', 'security', 'emergency_response', 'dam_map'],
    defaultWidgets: ['intrusion_watch', 'cctv_matrix', 'lockdown_panel', 'turret_health', 'radio_feed'],
    workflow: [
      { id: 'sec_1', label: 'Sweep CCTV Feeds', description: 'Check high-traffic entryways and powerhouse doors.', screenId: 'cctv' },
      { id: 'sec_2', label: 'Manage Perimeter', description: 'Lock gates or sound sirens during breach activity.', screenId: 'security' },
      { id: 'sec_3', label: 'Coordinate Response', description: 'Broadcast PA advisories and track shelter capacity.', screenId: 'emergency_response' },
    ],
    quickActions: [
      { id: 'sec_lockdown', label: 'Toggle Lockdown', action: 'toggle_lockdown', priority: 'critical', description: 'Seal or release perimeter approach barriers.' },
      { id: 'sec_siren', label: 'Toggle Siren', action: 'toggle_siren', priority: 'high', description: 'Activate or silence facility warning sirens.' },
      { id: 'sec_cam1', label: 'View Camera 1', action: 'set_cctv', targetIdx: 1, priority: 'normal', description: 'Switch to live Camera 1 feed.' },
      { id: 'sec_turret1', label: 'Reboot Turret 1', action: 'reboot_turret', targetIdx: 0, priority: 'normal', description: 'Bring primary defense turret back online.' },
    ],
    theme: {
      id: 'cobalt_security',
      label: 'Cobalt Security',
      accentHex: '#3b82f6',
      accentTextClass: 'text-blue-300',
      accentBorderClass: 'border-blue-500/50',
      accentBgClass: 'bg-blue-600',
      accentSoftBgClass: 'bg-blue-500/15',
      surfaceBgClass: 'bg-[#090c14]',
      panelBgClass: 'bg-[#101624]',
    },
    controlPreset: {
      id: 'sec_watch',
      label: 'Surveillance Desk Preset',
      layoutDensity: 'compact',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['intrusion_watch', 'cctv_matrix', 'lockdown_panel'],
    },
    notificationCategories: ['intrusion', 'emergency', 'command', 'titan', 'system'],
    transitionStyle: 'tactical',
  },

  raider: {
    role: 'raider',
    title: 'Infiltration & Sabotage Terminal',
    shortLabel: 'Raider',
    division: 'Field Sabotage Cell',
    summary: 'Field reconnaissance, SCADA intrusion timing, target status, and rapid extraction routing.',
    clearanceLevel: 1,
    permissions: ['raider.sabotage', 'raider.scada', 'fleet.dispatch', 'world.monitor', 'audit.read'],
    allowedScreens: ['role_dashboard', 'dam_map', 'event_history', 'blood_moon_monitor'],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'teleport_sector',
      'board_vehicle',
      'toggle_garage_door',
    ],
    defaultTabs: ['role_dashboard', 'dam_map', 'blood_moon_monitor'],
    defaultWidgets: ['scada_breach', 'sabotage_targets', 'exfil_routes', 'loadout_status'],
    workflow: [
      { id: 'rd_1', label: 'Scout Targets', description: 'Check live turbine and gate health before entry.', screenId: 'role_dashboard' },
      { id: 'rd_2', label: 'Plan Route', description: 'Pick boat, dock, or tunnel infiltration sector.', screenId: 'dam_map' },
      { id: 'rd_3', label: 'Monitor Darkness', description: 'Time approaches around Blood Moon visibility windows.', screenId: 'blood_moon_monitor' },
    ],
    quickActions: [
      { id: 'rd_boat', label: 'Board Boat Dock', action: 'teleport_sector', extraValue: 'boat', priority: 'normal', description: 'Deploy to secondary basin boat access.' },
      { id: 'rd_emv', label: 'Move to EMV Tunnel', action: 'teleport_sector', extraValue: 'emv_tunnel', priority: 'high', description: 'Infiltrate lower pipe corridor.' },
      { id: 'rd_tracker', label: 'Toggle Apex Tracker', action: 'toggle_voraxis_tracker', priority: 'low', description: 'Monitor apex creature proximity.' },
    ],
    theme: {
      id: 'oxide_raider',
      label: 'Oxide Tactical',
      accentHex: '#dc2626',
      accentTextClass: 'text-red-300',
      accentBorderClass: 'border-red-500/50',
      accentBgClass: 'bg-red-700',
      accentSoftBgClass: 'bg-red-500/15',
      surfaceBgClass: 'bg-[#0e090a]',
      panelBgClass: 'bg-[#181012]',
    },
    controlPreset: {
      id: 'raider_stealth',
      label: 'Stealth Infil Preset',
      layoutDensity: 'compact',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['scada_breach', 'sabotage_targets', 'exfil_routes'],
    },
    notificationCategories: ['intrusion', 'emergency', 'titan', 'command', 'system'],
    transitionStyle: 'stealth',
  },

  special_raider: {
    role: 'special_raider',
    title: 'Airborne Strike & Breach Deck',
    shortLabel: 'Special Raider',
    division: 'Aerial Sabotage Unit',
    summary: 'Heavy aerial insertion, jetpack & rocket readiness, high-value turbine disruption, and extraction windows.',
    clearanceLevel: 1,
    permissions: ['raider.sabotage', 'raider.scada', 'fleet.dispatch', 'vision.sonar', 'world.monitor', 'audit.read'],
    allowedScreens: ['role_dashboard', 'dam_map', 'event_history', 'blood_moon_monitor'],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'teleport_sector',
      'board_vehicle',
      'toggle_garage_door',
    ],
    defaultTabs: ['role_dashboard', 'dam_map', 'blood_moon_monitor'],
    defaultWidgets: ['aerial_readiness', 'scada_breach', 'high_value_targets', 'exfil_routes'],
    workflow: [
      { id: 'sr_1', label: 'Check Loadout & Fuel', description: 'Verify jetpack fuel, C4 count, and armor state.', screenId: 'role_dashboard' },
      { id: 'sr_2', label: 'Select Drop Zone', description: 'Choose Primary Dam, Helipad, or Crest entry.', screenId: 'dam_map' },
      { id: 'sr_3', label: 'Track Storms', description: 'Check wind and Blood Moon ceiling before takeoff.', screenId: 'blood_moon_monitor' },
    ],
    quickActions: [
      { id: 'sr_heli', label: 'Board Gunship (Dam 2)', action: 'teleport_sector', extraValue: 'helicopter', priority: 'high', description: 'Deploy to East Helipad gunship.' },
      { id: 'sr_heli1', label: 'Board Gunship (Dam 1)', action: 'teleport_sector', extraValue: 'cobra_primary', priority: 'high', description: 'Deploy to Primary Wing gunship.' },
      { id: 'sr_vision', label: 'Toggle Bio-Vision', action: 'toggle_vision_mode', priority: 'normal', description: 'Enable low-light acoustic vision overlay.' },
    ],
    theme: {
      id: 'emerald_airborne',
      label: 'Emerald Airborne',
      accentHex: '#10b981',
      accentTextClass: 'text-emerald-300',
      accentBorderClass: 'border-emerald-500/50',
      accentBgClass: 'bg-emerald-700',
      accentSoftBgClass: 'bg-emerald-500/15',
      surfaceBgClass: 'bg-[#080f0d]',
      panelBgClass: 'bg-[#101916]',
    },
    controlPreset: {
      id: 'sr_air',
      label: 'Airborne Strike Preset',
      layoutDensity: 'compact',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['aerial_readiness', 'high_value_targets', 'exfil_routes'],
    },
    notificationCategories: ['intrusion', 'emergency', 'titan', 'command', 'system'],
    transitionStyle: 'stealth',
  },

  oil_raider: {
    role: 'oil_raider',
    title: 'Heavy Crest Assault Board',
    shortLabel: 'Oil Raider',
    division: 'Dam Crest Strike Team',
    summary: 'Heavy crest suppression, minigun/RPG readiness, structural pressure targets, and roadway exfiltration.',
    clearanceLevel: 1,
    permissions: ['raider.sabotage', 'raider.scada', 'fleet.dispatch', 'world.monitor', 'audit.read'],
    allowedScreens: ['role_dashboard', 'dam_map', 'event_history', 'blood_moon_monitor'],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'teleport_sector',
      'board_vehicle',
      'toggle_garage_door',
    ],
    defaultTabs: ['role_dashboard', 'dam_map', 'blood_moon_monitor'],
    defaultWidgets: ['heavy_readiness', 'crest_targets', 'scada_breach', 'exfil_routes'],
    workflow: [
      { id: 'or_1', label: 'Verify Heavy Kit', description: 'Track ammo reserve, C4 count, and armor plates.', screenId: 'role_dashboard' },
      { id: 'or_2', label: 'Move to Crest', description: 'Position along Primary Dam Crest or ATV route.', screenId: 'dam_map' },
      { id: 'or_3', label: 'Watch Breach Status', description: 'Track water rise and perimeter lockdown state.', screenId: 'blood_moon_monitor' },
    ],
    quickActions: [
      { id: 'or_crest', label: 'Move to Primary Crest', action: 'teleport_sector', extraValue: 'primary_dam', priority: 'high', description: 'Position on the Primary Dam crest roadway.' },
      { id: 'or_atv', label: 'Board 4x4 ATV', action: 'teleport_sector', extraValue: 'atv', priority: 'normal', description: 'Take rapid roadway transport.' },
      { id: 'or_tracker', label: 'Toggle Apex Tracker', action: 'toggle_voraxis_tracker', priority: 'low', description: 'Monitor apex creature proximity.' },
    ],
    theme: {
      id: 'ochre_assault',
      label: 'Ochre Assault',
      accentHex: '#eab308',
      accentTextClass: 'text-yellow-300',
      accentBorderClass: 'border-yellow-500/50',
      accentBgClass: 'bg-yellow-600',
      accentSoftBgClass: 'bg-yellow-500/15',
      surfaceBgClass: 'bg-[#0e0c08]',
      panelBgClass: 'bg-[#18140d]',
    },
    controlPreset: {
      id: 'or_heavy',
      label: 'Heavy Crest Preset',
      layoutDensity: 'balanced',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['heavy_readiness', 'crest_targets', 'scada_breach'],
    },
    notificationCategories: ['intrusion', 'emergency', 'titan', 'command', 'system'],
    transitionStyle: 'stealth',
  },

  admin_dam: {
    role: 'admin_dam',
    title: 'Master Twin-Dam Operations Deck',
    shortLabel: 'Admin Dam',
    division: 'Executive Complex Command',
    summary: 'Full authorized command over both dams, weather, disasters, fleet, facility relocation, world telemetry, and complete audit logs.',
    clearanceLevel: 5,
    permissions: [
      'dam.read',
      'dam.control',
      'primary_dam.control',
      'secondary_dam.control',
      'turbines.control',
      'emv.control',
      'pumps.control',
      'treatment.control',
      'grid.control',
      'maintenance.repair',
      'barriers.build',
      'security.cctv',
      'security.lockdown',
      'security.turrets',
      'emergency.siren',
      'emergency.pa',
      'emergency.seal',
      'fleet.dispatch',
      'rov.operate',
      'vision.sonar',
      'intel.dossiers',
      'world.monitor',
      'weather.control',
      'disasters.control',
      'facilities.view',
      'facilities.relocate',
      'career.manage',
      'audit.read',
      'audit.all',
      'admin.god',
    ],
    allowedScreens: [
      'role_dashboard',
      'dam_map',
      'primary_dam',
      'main_dam',
      'water_system',
      'turbine_control',
      'emergency_valves',
      'pipe_network',
      'electricity',
      'structural_health',
      'disaster_control',
      'cctv',
      'weather',
      'maintenance',
      'water_treatment',
      'security',
      'pumping_stations',
      'emergency_response',
      'event_history',
      'damage_replay',
      'event_cinema',
      'tiamat_dossier',
      'facilities',
      'chernobog_dossier',
      'voraxis_dossier',
      'blood_moon_monitor',
    ],
    allowedActions: [...ALL_TABLET_ACTIONS],
    defaultTabs: ['role_dashboard', 'dam_map', 'primary_dam', 'disaster_control', 'weather', 'blood_moon_monitor'],
    defaultWidgets: ['executive_status', 'override_bar', 'disaster_watch', 'weather_control', 'audit_preview'],
    workflow: [
      { id: 'ad_1', label: 'Complex Overview', description: 'Review Primary, Secondary, Gorge, and Grid status.', screenId: 'dam_map' },
      { id: 'ad_2', label: 'Disaster & Weather', description: 'Manage active hazards, lighting, and storm states.', screenId: 'disaster_control' },
      { id: 'ad_3', label: 'Campus & Replay', description: 'Relocate facilities or inspect damage replays.', screenId: 'facilities' },
    ],
    quickActions: [
      { id: 'ad_repair', label: 'Repair All Systems', action: 'admin_repair_all', priority: 'critical', description: 'Restore both dams, turbines, and infrastructure to 100%.' },
      { id: 'ad_drain', label: 'Drain Reservoir (-40)', action: 'admin_water_down', priority: 'high', description: 'Lower Secondary Reservoir level by 40 units.' },
      { id: 'ad_clear', label: 'Clear All Disasters', action: 'clear_all_disasters', priority: 'high', description: 'End active natural and mechanical disasters.' },
      { id: 'ad_siren', label: 'Toggle Siren', action: 'toggle_siren', priority: 'normal', description: 'Trigger or silence complex-wide sirens.' },
    ],
    theme: {
      id: 'cyan_command',
      label: 'Slate Cyan Command',
      accentHex: '#38bdf8',
      accentTextClass: 'text-sky-300',
      accentBorderClass: 'border-sky-500/50',
      accentBgClass: 'bg-sky-600',
      accentSoftBgClass: 'bg-sky-500/15',
      surfaceBgClass: 'bg-[#080c12]',
      panelBgClass: 'bg-[#0f1620]',
    },
    controlPreset: {
      id: 'ad_master',
      label: 'Master Operations Preset',
      layoutDensity: 'compact',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['executive_status', 'override_bar', 'disaster_watch'],
    },
    notificationCategories: ['structural', 'hydro', 'security', 'intrusion', 'emergency', 'titan', 'command', 'system'],
    transitionStyle: 'command',
  },

  admin_security: {
    role: 'admin_security',
    title: 'Defense Command & Audit Center',
    shortLabel: 'Admin Security',
    division: 'Supreme Defense & Security Ops',
    summary: 'Command facility defense turrets, full CCTV lockdown, emergency response, PA broadcasts, and full security audit history.',
    clearanceLevel: 4,
    permissions: [
      'dam.read',
      'security.cctv',
      'security.lockdown',
      'security.turrets',
      'emergency.siren',
      'emergency.pa',
      'emergency.seal',
      'fleet.dispatch',
      'vision.sonar',
      'intel.dossiers',
      'facilities.view',
      'world.monitor',
      'audit.read',
      'audit.all',
    ],
    allowedScreens: [
      'role_dashboard',
      'dam_map',
      'security',
      'cctv',
      'emergency_response',
      'event_history',
      'damage_replay',
      'facilities',
      'blood_moon_monitor',
      'voraxis_dossier',
      'chernobog_dossier',
      'tiamat_dossier',
    ],
    allowedActions: [
      ...COMMON_SAFE_ACTIONS,
      'set_cctv',
      'toggle_lockdown',
      'toggle_siren',
      'broadcast_pa',
      'reboot_turret',
      'emergency_seal_dam',
      'set_viz_mode',
      'teleport_sector',
      'teleport_facility',
      'board_vehicle',
      'toggle_facility_light',
      'toggle_garage_door',
    ],
    defaultTabs: ['role_dashboard', 'security', 'cctv', 'emergency_response', 'blood_moon_monitor'],
    defaultWidgets: ['defense_command', 'turret_matrix', 'cctv_matrix', 'scada_defense', 'audit_preview'],
    workflow: [
      { id: 'as_1', label: 'Lockdown & Turrets', description: 'Verify turret readiness and perimeter seals.', screenId: 'security' },
      { id: 'as_2', label: 'Surveillance Sweep', description: 'Switch across live CCTV feeds for intrusions.', screenId: 'cctv' },
      { id: 'as_3', label: 'Emergency Command', description: 'Coordinate PA alerts, sirens, and shelter ops.', screenId: 'emergency_response' },
    ],
    quickActions: [
      { id: 'as_lock', label: 'Toggle Lockdown', action: 'toggle_lockdown', priority: 'critical', description: 'Lock or release every security gate immediately.' },
      { id: 'as_siren', label: 'Toggle Siren', action: 'toggle_siren', priority: 'high', description: 'Activate or silence facility defense sirens.' },
      { id: 'as_seal', label: 'Emergency Seal Dam', action: 'emergency_seal_dam', priority: 'critical', description: 'Engage emergency containment seal.' },
      { id: 'as_cam1', label: 'Inspect CCTV 1', action: 'set_cctv', targetIdx: 1, priority: 'normal', description: 'Jump directly to Camera 1.' },
    ],
    theme: {
      id: 'violet_defense',
      label: 'Violet Defense',
      accentHex: '#a855f7',
      accentTextClass: 'text-purple-300',
      accentBorderClass: 'border-purple-500/50',
      accentBgClass: 'bg-purple-600',
      accentSoftBgClass: 'bg-purple-500/15',
      surfaceBgClass: 'bg-[#0b0912]',
      panelBgClass: 'bg-[#141120]',
    },
    controlPreset: {
      id: 'as_defense',
      label: 'Defense Command Preset',
      layoutDensity: 'compact',
      defaultShortcuts: { tab1: '1', tab2: '2', tab3: '3', emergency: 'e', help: 'h', refresh: 'r' },
      preferredWidgets: ['defense_command', 'turret_matrix', 'scada_defense'],
    },
    notificationCategories: ['security', 'intrusion', 'emergency', 'titan', 'command', 'system'],
    transitionStyle: 'command',
  },
};

export function getRoleTabletProfile(role: TeamRole): RoleTabletProfile {
  return ROLE_TABLET_PROFILES[role] ?? ROLE_TABLET_PROFILES.engineer;
}

export function isValidRole(role: string): role is TeamRole {
  return (ALL_VALID_ROLES as readonly string[]).includes(role);
}

export function hasPermission(role: TeamRole, permission: TabletPermission): boolean {
  const profile = getRoleTabletProfile(role);
  return profile.permissions.includes(permission) || profile.permissions.includes('admin.god');
}

export function isScreenAuthorized(
  role: TeamRole,
  screenId: TabletScreenId,
  options?: { chernobogDiscovered?: boolean }
): boolean {
  if (screenId === 'chernobog_dossier' && options && !options.chernobogDiscovered) {
    return false;
  }
  const profile = getRoleTabletProfile(role);
  return profile.allowedScreens.includes(screenId);
}

export function isActionAuthorized(role: TeamRole, action: string): boolean {
  const profile = getRoleTabletProfile(role);
  return profile.allowedActions.includes(action);
}

export interface CommandValidationResult {
  allowed: boolean;
  code:
    | 'OK'
    | 'INVALID_SESSION'
    | 'UNAUTHORIZED_ROLE_ACTION'
    | 'SCADA_LOCKED'
    | 'INVALID_PAYLOAD';
  reason: string;
}

const SCADA_LOCKABLE_ACTIONS = new Set([
  'primary_turbine_toggle',
  'emv_set',
  'primary_gate_set',
  'composite_gate_set',
  'vertical_gate_set',
  'sluice_gate_set',
]);

export function validateTabletCommand(params: {
  role: TeamRole;
  sessionValid: boolean;
  action: string;
  scadaJammed?: boolean;
  targetIdx?: number;
  extraValue?: unknown;
}): CommandValidationResult {
  if (!params.sessionValid) {
    return {
      allowed: false,
      code: 'INVALID_SESSION',
      reason: 'Role session is invalid or expired. Re-sync required.',
    };
  }
  if (!params.action || typeof params.action !== 'string' || params.action.length > 64) {
    return {
      allowed: false,
      code: 'INVALID_PAYLOAD',
      reason: 'Malformed command identifier.',
    };
  }
  if (
    params.targetIdx !== undefined &&
    (!Number.isFinite(params.targetIdx) || params.targetIdx < 0 || params.targetIdx > 1000)
  ) {
    return {
      allowed: false,
      code: 'INVALID_PAYLOAD',
      reason: 'Command target index out of bounds.',
    };
  }
  if (
    params.extraValue !== undefined &&
    typeof params.extraValue !== 'number' &&
    typeof params.extraValue !== 'string' &&
    typeof params.extraValue !== 'boolean'
  ) {
    return {
      allowed: false,
      code: 'INVALID_PAYLOAD',
      reason: 'Unsupported command argument type.',
    };
  }
  if (!isActionAuthorized(params.role, params.action)) {
    return {
      allowed: false,
      code: 'UNAUTHORIZED_ROLE_ACTION',
      reason: `Action "${params.action}" is not authorized for ${getRoleTabletProfile(params.role).shortLabel}.`,
    };
  }
  if (
    params.scadaJammed &&
    params.role !== 'admin_dam' &&
    SCADA_LOCKABLE_ACTIONS.has(params.action)
  ) {
    return {
      allowed: false,
      code: 'SCADA_LOCKED',
      reason: 'Digital SCADA controls are temporarily jammed by an active breach.',
    };
  }
  return {
    allowed: true,
    code: 'OK',
    reason: 'Authorized.',
  };
}

export function computePermissionHash(role: TeamRole): string {
  const profile = getRoleTabletProfile(role);
  const raw = `${TABLET_SYSTEM_VERSION}|${role}|${profile.permissions.join(',')}|${profile.allowedScreens.join(',')}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function sanitizeWorkspaceTabs(
  role: TeamRole,
  tabs: readonly TabletScreenId[],
  options?: { chernobogDiscovered?: boolean }
): TabletScreenId[] {
  const valid = tabs.filter((t) => isScreenAuthorized(role, t, options));
  if (valid.length === 0) {
    return [...getRoleTabletProfile(role).defaultTabs].filter((t) =>
      isScreenAuthorized(role, t, options)
    );
  }
  return Array.from(new Set(valid));
}

export function isVersionCompatible(remoteVersion: string | undefined): boolean {
  if (!remoteVersion) return true;
  const localMajor = TABLET_SYSTEM_VERSION.split('.')[0];
  const remoteMajor = String(remoteVersion).split('.')[0];
  return localMajor === remoteMajor;
}
