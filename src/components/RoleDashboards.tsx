import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Biohazard,
  Box,
  Camera,
  CheckCircle2,
  Compass,
  Droplets,
  Flame,
  Fuel,
  Gauge,
  Globe,
  HardHat,
  Home,
  Info,
  Lock,
  Megaphone,
  Minus,
  Navigation,
  Plus,
  Power,
  Radar,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Truck,
  Unlock,
  UserRound,
  Waves,
  Wrench,
  Zap,
  FlaskConical,
  Plane,
} from 'lucide-react';
import type { DamTelemetry, TeamRole } from '../game/types';
import {
  getRoleTabletProfile,
  isActionAuthorized,
  isScreenAuthorized,
  type TabletScreenId,
} from '../game/tabletPermissions';
import type { TabletAuditEntry, TabletNotification } from '../game/tabletManager';

import tabletHeroDamUrl from '../assets/images/tablet_hero_dam_1798553804193.jpg';
import tabletWorldMapUrl from '../assets/images/tablet_world_map_1798553803450.jpg';
import tabletInfraDamUrl from '../assets/images/tablet_infra_dam_1798553803653.jpg';
import tabletResearchCoreUrl from '../assets/images/tablet_research_core_1798553804583.jpg';
import tabletFleetTruckUrl from '../assets/images/tablet_fleet_truck_1798553806152.jpg';
import tabletFleetHeliUrl from '../assets/images/tablet_fleet_heli_1798553804814.jpg';

export interface RoleDashboardProps {
  role: TeamRole;
  telemetry: DamTelemetry;
  accentTextClass: string;
  accentBorderClass: string;
  accentSoftBgClass: string;
  accentBgClass: string;
  accentHex?: string;
  simplifiedLayout?: boolean;
  notifications?: TabletNotification[];
  onAction: (action: string, targetIdx?: number, extraValue?: unknown) => void;
  onNavigate: (screenId: TabletScreenId) => void;
  onOpenUtility?: (tab: 'workspaces' | 'abilities' | 'notifications' | 'queue' | 'audit' | 'settings') => void;
  auditPreview?: TabletAuditEntry[];
}

interface ResourceGaugeSpec {
  id: string;
  label: string;
  pct: number;
  icon: React.ReactNode;
  iconColor: string;
  barGradient: string;
  detail?: string;
}

interface QuickActionSpec {
  id: string;
  label: string;
  icon: React.ReactNode;
  action?: string;
  targetIdx?: number;
  extraValue?: unknown;
  navigateTo?: TabletScreenId;
  tone?: 'default' | 'danger' | 'good';
}

interface FeedAlertItem {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  severity: 'critical' | 'warn' | 'info' | 'ok';
  screenHint?: TabletScreenId;
}

interface RoleVisualConfig {
  tagline: string;
  resourcesTitle: string;
  infraLabel: string;
  progressTitle: string;
  progressLabel: string;
  progressPct: (t: DamTelemetry) => number;
  progressColor: string;
  toolsLabel: string;
  toolsScreen: TabletScreenId;
  getResources: (t: DamTelemetry) => ResourceGaugeSpec[];
  getQuickActions: (t: DamTelemetry) => QuickActionSpec[];
  vehicleHintScreen: TabletScreenId;
}

const clampPct = (v: number): number => Math.max(0, Math.min(100, Math.round(Number.isFinite(v) ? v : 0)));

const waterHeadroomPct = (t: DamTelemetry): number => {
  if (t.criticalLevel <= 0) return 0;
  return clampPct((t.waterLevel / t.criticalLevel) * 100);
};

const gridOutputPct = (t: DamTelemetry): number => {
  if (t.grid.blackoutActive) return 0;
  const load = t.grid.gridLoadPct;
  if (load > 0) return clampPct(load);
  return clampPct((t.grid.totalGenerationMw / 450) * 100);
};

const ammoPct = (t: DamTelemetry): number => {
  const maxRef = Math.max(60, t.ammo + Math.min(120, t.reserveAmmo));
  return clampPct(((t.ammo + Math.min(120, t.reserveAmmo)) / maxRef) * 100);
};

const turretOnlinePct = (t: DamTelemetry): number => {
  if (t.turrets.length === 0) return 0;
  return clampPct((t.turrets.filter((tr) => tr.active).length / t.turrets.length) * 100);
};

const shelterAvailPct = (t: DamTelemetry): number => {
  if (t.emergencyResponse.shelterCapacity <= 0) return 0;
  return clampPct((t.emergencyResponse.shelterOccupancy / t.emergencyResponse.shelterCapacity) * 100);
};

const avgSectionPct = (t: DamTelemetry): number => {
  if (t.structuralSections.length === 0) return clampPct(t.damIntegrity);
  const total = t.structuralSections.reduce((sum, s) => sum + s.structuralIntegrity, 0);
  return clampPct(total / t.structuralSections.length);
};

const formatSecClock = (sec: number): string => {
  const safe = Math.max(0, Math.floor(sec));
  const mm = Math.floor((safe % 3600) / 60);
  const ss = safe % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};

const formatEpochClock = (ms: number): string => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function getRoleConfig(role: TeamRole): RoleVisualConfig {
  switch (role) {
    case 'engineer':
      return {
        tagline: 'Build · Repair · Survive',
        resourcesTitle: 'Resources',
        infraLabel: 'Dam Integrity',
        progressTitle: 'System Progress',
        progressLabel: 'Structural Health Average',
        progressPct: avgSectionPct,
        progressColor: 'from-violet-500 to-fuchsia-500',
        toolsLabel: 'Role Tools',
        toolsScreen: 'structural_health',
        vehicleHintScreen: 'facilities',
        getResources: (t) => [
          {
            id: 'water',
            label: 'Water',
            pct: waterHeadroomPct(t),
            icon: <Droplets className="w-6 h-6" />,
            iconColor: 'text-sky-400',
            barGradient: 'from-sky-500 to-cyan-300',
            detail: `${t.waterLevel.toFixed(0)}/${t.criticalLevel}`,
          },
          {
            id: 'power',
            label: 'Power',
            pct: gridOutputPct(t),
            icon: <Zap className="w-6 h-6" />,
            iconColor: 'text-yellow-400',
            barGradient: 'from-lime-500 to-emerald-400',
            detail: `${Math.round(t.grid.totalGenerationMw)} MW`,
          },
          {
            id: 'fuel',
            label: 'Fuel',
            pct: clampPct(t.grid.dieselFuelPct),
            icon: <Fuel className="w-6 h-6" />,
            iconColor: 'text-amber-400',
            barGradient: 'from-orange-500 to-amber-300',
            detail: `ROV ${Math.round(t.rov.batteryPct)}%`,
          },
          {
            id: 'supplies',
            label: 'Quality',
            pct: clampPct(t.treatment.waterQualityIndex),
            icon: <Box className="w-6 h-6" />,
            iconColor: 'text-purple-400',
            barGradient: 'from-violet-500 to-fuchsia-400',
            detail: `${t.activeLeaks} leaks`,
          },
        ],
        getQuickActions: (t) => [
          {
            id: 'build_barrier',
            label: 'Build Structure',
            icon: <HardHat className="w-5 h-5" />,
            action: 'build_barrier',
          },
          {
            id: 'repair_dam',
            label: 'Repair Dam',
            icon: <Wrench className="w-5 h-5" />,
            action: 'composite_repair_all',
          },
          {
            id: 'deploy_rov',
            label: t.rov.deployed ? 'Recall ROV' : 'Deploy ROV',
            icon: <Radar className="w-5 h-5" />,
            action: 'rov_toggle',
          },
          {
            id: 'clean_screens',
            label: 'Clean Screens',
            icon: <Droplets className="w-5 h-5" />,
            action: 'outlet_clean_screens',
          },
        ],
      };

    case 'operator':
      return {
        tagline: 'Regulate · Power · Stabilize',
        resourcesTitle: 'Grid Resources',
        infraLabel: 'Dam Integrity',
        progressTitle: 'Turbine Output',
        progressLabel: 'Active Hydro Generators',
        progressPct: (t) =>
          t.turbines.length > 0 ? clampPct((t.turbines.filter((x) => x.active).length / t.turbines.length) * 100) : 0,
        progressColor: 'from-rose-500 to-amber-400',
        toolsLabel: 'Valve Console',
        toolsScreen: 'emergency_valves',
        vehicleHintScreen: 'facilities',
        getResources: (t) => [
          {
            id: 'water',
            label: 'Primary',
            pct: clampPct((t.primaryDam.upperReservoirLevel / t.primaryDam.maxSafeLevel) * 100),
            icon: <Droplets className="w-6 h-6" />,
            iconColor: 'text-sky-400',
            barGradient: 'from-sky-500 to-cyan-300',
          },
          {
            id: 'power',
            label: 'Power',
            pct: gridOutputPct(t),
            icon: <Zap className="w-6 h-6" />,
            iconColor: 'text-yellow-400',
            barGradient: 'from-lime-500 to-emerald-400',
          },
          {
            id: 'fuel',
            label: 'Diesel',
            pct: clampPct(t.grid.dieselFuelPct),
            icon: <Fuel className="w-6 h-6" />,
            iconColor: 'text-amber-400',
            barGradient: 'from-orange-500 to-amber-300',
          },
          {
            id: 'emv',
            label: 'Treatment',
            pct: clampPct(t.treatment.waterQualityIndex),
            icon: <Gauge className="w-6 h-6" />,
            iconColor: 'text-rose-400',
            barGradient: 'from-rose-500 to-pink-400',
          },
        ],
        getQuickActions: (t) => [
          {
            id: 'auto_spill',
            label: t.primaryDam.autoSpillway ? 'Auto-Spill: ON' : 'Auto-Spill: OFF',
            icon: <Droplets className="w-5 h-5" />,
            action: 'primary_toggle_auto',
          },
          {
            id: 'ack_emv',
            label: 'Ack EMV Alarm',
            icon: <AlertTriangle className="w-5 h-5" />,
            action: 'emv_ack_alarm',
          },
          {
            id: 'diesel',
            label: t.grid.dieselBackupActive ? 'Diesel: ON' : 'Diesel Backup',
            icon: <Zap className="w-5 h-5" />,
            action: 'grid_toggle_diesel',
          },
          {
            id: 'seal',
            label: 'Seal Dam Gates',
            icon: <Lock className="w-5 h-5" />,
            action: 'emergency_seal_dam',
            tone: 'danger',
          },
        ],
      };

    case 'security':
      return {
        tagline: 'Guard · Monitor · Lockdown',
        resourcesTitle: 'Defense Status',
        infraLabel: 'Dam Integrity',
        progressTitle: 'Perimeter Readiness',
        progressLabel: 'Automated Turret Grid',
        progressPct: turretOnlinePct,
        progressColor: 'from-blue-500 to-cyan-400',
        toolsLabel: 'CCTV Matrix',
        toolsScreen: 'cctv',
        vehicleHintScreen: 'security',
        getResources: (t) => [
          {
            id: 'turrets',
            label: 'Turrets',
            pct: turretOnlinePct(t),
            icon: <ShieldCheck className="w-6 h-6" />,
            iconColor: 'text-blue-400',
            barGradient: 'from-blue-500 to-sky-300',
          },
          {
            id: 'power',
            label: 'Power',
            pct: gridOutputPct(t),
            icon: <Zap className="w-6 h-6" />,
            iconColor: 'text-yellow-400',
            barGradient: 'from-lime-500 to-emerald-400',
          },
          {
            id: 'shelter',
            label: 'Shelter',
            pct: shelterAvailPct(t),
            icon: <Home className="w-6 h-6" />,
            iconColor: 'text-emerald-400',
            barGradient: 'from-emerald-500 to-teal-300',
          },
          {
            id: 'hull',
            label: 'Dam Hull',
            pct: clampPct(t.damIntegrity),
            icon: <Shield className="w-6 h-6" />,
            iconColor: 'text-indigo-400',
            barGradient: 'from-indigo-500 to-violet-400',
          },
        ],
        getQuickActions: (t) => [
          {
            id: 'lockdown',
            label: t.emergencyResponse.lockdownGatesClosed ? 'Open Gates' : 'Lock Perimeter',
            icon: t.emergencyResponse.lockdownGatesClosed ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />,
            action: 'toggle_lockdown',
            tone: 'danger',
          },
          {
            id: 'siren',
            label: t.emergencyResponse.sirenActive ? 'Silence Siren' : 'Sound Siren',
            icon: <Siren className="w-5 h-5" />,
            action: 'toggle_siren',
          },
          {
            id: 'pa',
            label: 'Broadcast PA',
            icon: <Radio className="w-5 h-5" />,
            action: 'broadcast_pa',
            targetIdx: 0,
            extraValue: 'Security sweep active. Remain in shelter zones.',
          },
          {
            id: 'turret',
            label: 'Reboot Turret 1',
            icon: <ShieldAlert className="w-5 h-5" />,
            action: 'reboot_turret',
            targetIdx: 0,
          },
        ],
      };

    case 'raider':
      return {
        tagline: 'Infiltrate · Breach · Extract',
        resourcesTitle: 'Strike Assets',
        infraLabel: 'Target Dam Hull',
        progressTitle: 'Breach Progress',
        progressLabel: 'SCADA Intrusion Telemetry',
        progressPct: (t) => (t.scadaHack.active ? clampPct(t.scadaHack.progressPct) : clampPct(100 - t.damIntegrity)),
        progressColor: 'from-red-600 to-orange-500',
        toolsLabel: 'Sector Map',
        toolsScreen: 'dam_map',
        vehicleHintScreen: 'dam_map',
        getResources: (t) => [
          {
            id: 'health',
            label: 'Vitality',
            pct: clampPct((t.health / Math.max(1, t.maxHealth)) * 100),
            icon: <Shield className="w-6 h-6" />,
            iconColor: 'text-rose-400',
            barGradient: 'from-rose-600 to-red-400',
          },
          {
            id: 'ammo',
            label: 'Ammo',
            pct: ammoPct(t),
            icon: <Flame className="w-6 h-6" />,
            iconColor: 'text-amber-400',
            barGradient: 'from-amber-500 to-yellow-300',
          },
          {
            id: 'c4',
            label: 'Charges',
            pct: clampPct(t.activeC4Count > 0 ? Math.min(100, t.activeC4Count * 25) : 100),
            icon: <Box className="w-6 h-6" />,
            iconColor: 'text-orange-400',
            barGradient: 'from-orange-500 to-red-400',
          },
          {
            id: 'scada',
            label: 'Target',
            pct: clampPct(t.damIntegrity),
            icon: <Biohazard className="w-6 h-6" />,
            iconColor: 'text-red-400',
            barGradient: 'from-red-600 to-rose-400',
          },
        ],
        getQuickActions: () => [
          {
            id: 'boat_dock',
            label: 'Boat Dock Route',
            icon: <Waves className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'boat',
          },
          {
            id: 'emv_tunnel',
            label: 'EMV Pipe Tunnel',
            icon: <Navigation className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'emv_tunnel',
            tone: 'danger',
          },
          {
            id: 'gorge',
            label: 'Lower Gorge',
            icon: <Compass className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'gorge',
          },
          {
            id: 'tracker',
            label: 'Apex Tracker',
            icon: <Radar className="w-5 h-5" />,
            action: 'toggle_voraxis_tracker',
          },
        ],
      };

    case 'special_raider':
      return {
        tagline: 'Airborne · Recon · Breach',
        resourcesTitle: 'Flight Systems',
        infraLabel: 'Target Dam Hull',
        progressTitle: 'Bio-Recon Status',
        progressLabel: 'Jetpack & Air Readiness',
        progressPct: (t) => clampPct(t.jetpackFuel),
        progressColor: 'from-emerald-500 to-teal-300',
        toolsLabel: 'Apex Dossier',
        toolsScreen: 'voraxis_dossier',
        vehicleHintScreen: 'dam_map',
        getResources: (t) => [
          {
            id: 'jetpack',
            label: 'Jetpack',
            pct: clampPct(t.jetpackFuel),
            icon: <Plane className="w-6 h-6" />,
            iconColor: 'text-emerald-400',
            barGradient: 'from-emerald-500 to-teal-300',
          },
          {
            id: 'health',
            label: 'Vitality',
            pct: clampPct((t.health / Math.max(1, t.maxHealth)) * 100),
            icon: <Shield className="w-6 h-6" />,
            iconColor: 'text-sky-400',
            barGradient: 'from-sky-500 to-cyan-300',
          },
          {
            id: 'ammo',
            label: 'Ordnance',
            pct: t.helicopterOps.active
              ? clampPct((t.helicopterOps.rpgAmmo / Math.max(1, t.helicopterOps.rpgMaxAmmo)) * 100)
              : ammoPct(t),
            icon: <Flame className="w-6 h-6" />,
            iconColor: 'text-amber-400',
            barGradient: 'from-amber-500 to-lime-300',
          },
          {
            id: 'vis',
            label: 'Visibility',
            pct: clampPct((1 - t.weather.fogDensity) * 100),
            icon: <Radar className="w-6 h-6" />,
            iconColor: 'text-teal-400',
            barGradient: 'from-teal-500 to-emerald-300',
          },
        ],
        getQuickActions: () => [
          {
            id: 'heli_east',
            label: 'East Gunship',
            icon: <Navigation className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'helicopter',
          },
          {
            id: 'cobra_prim',
            label: 'Primary Wing',
            icon: <Plane className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'cobra_primary',
          },
          {
            id: 'vision',
            label: 'Toggle Bio-Vision',
            icon: <Radar className="w-5 h-5" />,
            action: 'toggle_vision_mode',
          },
          {
            id: 'apex',
            label: 'Apex Tracker',
            icon: <Activity className="w-5 h-5" />,
            action: 'toggle_voraxis_tracker',
          },
        ],
      };

    case 'oil_raider':
      return {
        tagline: 'Assault · Pressure · Hold',
        resourcesTitle: 'Assault Rig',
        infraLabel: 'Primary Crest',
        progressTitle: 'Crest Pressure',
        progressLabel: 'Primary Structure Integrity',
        progressPct: (t) => clampPct(t.primaryDam.integrity),
        progressColor: 'from-yellow-500 to-amber-300',
        toolsLabel: 'Primary Sector',
        toolsScreen: 'dam_map',
        vehicleHintScreen: 'dam_map',
        getResources: (t) => [
          {
            id: 'armor',
            label: 'Armor',
            pct: clampPct((t.health / Math.max(1, t.maxHealth)) * 100),
            icon: <Shield className="w-6 h-6" />,
            iconColor: 'text-yellow-400',
            barGradient: 'from-yellow-500 to-amber-300',
          },
          {
            id: 'ammo',
            label: 'Ammo',
            pct: ammoPct(t),
            icon: <Flame className="w-6 h-6" />,
            iconColor: 'text-orange-400',
            barGradient: 'from-orange-500 to-yellow-300',
          },
          {
            id: 'fuel',
            label: 'Fuel',
            pct: clampPct(t.grid.dieselFuelPct),
            icon: <Fuel className="w-6 h-6" />,
            iconColor: 'text-amber-400',
            barGradient: 'from-amber-600 to-amber-300',
          },
          {
            id: 'crest',
            label: 'Crest',
            pct: clampPct(t.primaryDam.integrity),
            icon: <Gauge className="w-6 h-6" />,
            iconColor: 'text-lime-400',
            barGradient: 'from-lime-500 to-emerald-400',
          },
        ],
        getQuickActions: () => [
          {
            id: 'prim_crest',
            label: 'Primary Crest',
            icon: <Navigation className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'primary_dam',
          },
          {
            id: 'atv',
            label: 'Board 4x4 ATV',
            icon: <Truck className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'atv',
          },
          {
            id: 'sec_crest',
            label: 'Secondary Crest',
            icon: <Compass className="w-5 h-5" />,
            action: 'teleport_sector',
            targetIdx: 0,
            extraValue: 'crest',
          },
          {
            id: 'tracker',
            label: 'Apex Tracker',
            icon: <Radar className="w-5 h-5" />,
            action: 'toggle_voraxis_tracker',
          },
        ],
      };

    case 'admin_dam':
      return {
        tagline: 'Command · Balance · Oversee',
        resourcesTitle: 'Resources',
        infraLabel: 'Twin-Dam Integrity',
        progressTitle: 'System Progress',
        progressLabel: 'Complex Structural Average',
        progressPct: (t) => clampPct((t.damIntegrity + t.primaryDam.integrity) / 2),
        progressColor: 'from-sky-400 to-indigo-400',
        toolsLabel: 'Role Tools',
        toolsScreen: 'disaster_control',
        vehicleHintScreen: 'facilities',
        getResources: (t) => [
          {
            id: 'water',
            label: 'Water',
            pct: waterHeadroomPct(t),
            icon: <Droplets className="w-6 h-6" />,
            iconColor: 'text-sky-400',
            barGradient: 'from-sky-500 to-cyan-300',
          },
          {
            id: 'power',
            label: 'Power',
            pct: gridOutputPct(t),
            icon: <Zap className="w-6 h-6" />,
            iconColor: 'text-yellow-400',
            barGradient: 'from-lime-500 to-emerald-400',
          },
          {
            id: 'fuel',
            label: 'Fuel',
            pct: clampPct(t.grid.dieselFuelPct),
            icon: <Fuel className="w-6 h-6" />,
            iconColor: 'text-amber-400',
            barGradient: 'from-orange-500 to-amber-300',
          },
          {
            id: 'twin',
            label: 'Twin Dam',
            pct: clampPct((t.damIntegrity + t.primaryDam.integrity) / 2),
            icon: <Box className="w-6 h-6" />,
            iconColor: 'text-purple-400',
            barGradient: 'from-violet-500 to-fuchsia-400',
          },
        ],
        getQuickActions: (t) => [
          {
            id: 'repair_all',
            label: 'Repair All Dams',
            icon: <Wrench className="w-5 h-5" />,
            action: 'admin_repair_all',
          },
          {
            id: 'drain',
            label: 'Drain Water (-40)',
            icon: <Droplets className="w-5 h-5" />,
            action: 'admin_water_down',
          },
          {
            id: 'clear_dis',
            label: 'Clear Disasters',
            icon: <CheckCircle2 className="w-5 h-5" />,
            action: 'clear_all_disasters',
          },
          {
            id: 'lockdown',
            label: t.emergencyResponse.lockdownGatesClosed ? 'Open Gates' : 'Lock Complex',
            icon: t.emergencyResponse.lockdownGatesClosed ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />,
            action: 'toggle_lockdown',
          },
        ],
      };

    case 'admin_security':
      return {
        tagline: 'Defend · Audit · Seal',
        resourcesTitle: 'Command Status',
        infraLabel: 'Dam Integrity',
        progressTitle: 'Defense Readiness',
        progressLabel: 'Turret & Perimeter Grid',
        progressPct: turretOnlinePct,
        progressColor: 'from-purple-500 to-fuchsia-400',
        toolsLabel: 'Defense Console',
        toolsScreen: 'security',
        vehicleHintScreen: 'security',
        getResources: (t) => [
          {
            id: 'turrets',
            label: 'Turrets',
            pct: turretOnlinePct(t),
            icon: <ShieldCheck className="w-6 h-6" />,
            iconColor: 'text-purple-400',
            barGradient: 'from-purple-500 to-fuchsia-400',
          },
          {
            id: 'power',
            label: 'Power',
            pct: gridOutputPct(t),
            icon: <Zap className="w-6 h-6" />,
            iconColor: 'text-yellow-400',
            barGradient: 'from-lime-500 to-emerald-400',
          },
          {
            id: 'shelter',
            label: 'Shelter',
            pct: shelterAvailPct(t),
            icon: <Home className="w-6 h-6" />,
            iconColor: 'text-emerald-400',
            barGradient: 'from-emerald-500 to-teal-300',
          },
          {
            id: 'integrity',
            label: 'Hull',
            pct: clampPct(t.damIntegrity),
            icon: <Shield className="w-6 h-6" />,
            iconColor: 'text-sky-400',
            barGradient: 'from-sky-500 to-indigo-400',
          },
        ],
        getQuickActions: (t) => [
          {
            id: 'lock_all',
            label: t.emergencyResponse.lockdownGatesClosed ? 'Release Lockdown' : 'Lock Complex',
            icon: <Lock className="w-5 h-5" />,
            action: 'toggle_lockdown',
            tone: 'danger',
          },
          {
            id: 'seal',
            label: 'Emergency Seal',
            icon: <ShieldAlert className="w-5 h-5" />,
            action: 'emergency_seal_dam',
            tone: 'danger',
          },
          {
            id: 'siren',
            label: t.emergencyResponse.sirenActive ? 'Silence Siren' : 'Sound Siren',
            icon: <Siren className="w-5 h-5" />,
            action: 'toggle_siren',
          },
          {
            id: 'pa_order',
            label: 'PA Lockdown',
            icon: <Radio className="w-5 h-5" />,
            action: 'broadcast_pa',
            targetIdx: 0,
            extraValue: 'Command Security: Move to reinforced shelters immediately.',
          },
        ],
      };
  }
}

function buildLiveAlerts(
  t: DamTelemetry,
  notifications?: TabletNotification[]
): FeedAlertItem[] {
  const items: FeedAlertItem[] = [];

  if (t.scadaHack.active) {
    items.push({
      id: 'scada-active',
      title: 'SCADA Intrusion Detected!',
      subtitle: `${t.scadaHack.location} (${Math.round(t.scadaHack.progressPct)}%)`,
      time: `${Math.ceil(t.scadaHack.timeRemaining)}s`,
      severity: 'critical',
      screenHint: 'security',
    });
  }

  for (const dis of t.activeDisasters.slice(0, 2)) {
    items.push({
      id: `dis-${dis.id}`,
      title: dis.title,
      subtitle: `Stage: ${dis.stage} · ${dis.locationHint}`,
      time: formatSecClock(dis.timeRemaining),
      severity: dis.severity >= 3 ? 'critical' : 'warn',
      screenHint: 'emergency_response',
    });
  }

  if (notifications && notifications.length > 0) {
    for (const n of notifications.slice(0, 4)) {
      if (items.length >= 4) break;
      items.push({
        id: n.id,
        title: n.title,
        subtitle: n.message,
        time: formatEpochClock(n.timestamp),
        severity:
          n.severity === 'critical'
            ? 'critical'
            : n.severity === 'warning'
              ? 'warn'
              : n.category === 'system'
                ? 'ok'
                : 'info',
        screenHint: n.screenHint,
      });
    }
  }

  if (items.length < 4 && t.bloodMoon?.phase === 'BLOOD_MOON') {
    items.push({
      id: 'bm-live',
      title: 'Blood Moon Phase Active',
      subtitle: `Cycle ${t.bloodMoon.dayCycleNumber} · ${t.bloodMoon.subPhaseLabel}`,
      time: t.bloodMoon.formattedClock || 'LIVE',
      severity: 'critical',
      screenHint: 'blood_moon_monitor',
    });
  }

  for (const ev of t.eventHistory.slice(0, 4)) {
    if (items.length >= 4) break;
    items.push({
      id: `ev-${ev.id}`,
      title: ev.category,
      subtitle: ev.message,
      time: formatSecClock(ev.timestampSec),
      severity: ev.severity === 'critical' ? 'critical' : ev.severity === 'warn' ? 'warn' : 'info',
      screenHint: 'event_history',
    });
  }

  if (items.length < 4) {
    items.push({
      id: 'sync-state',
      title: t.multiplayer.connected ? 'Multiplayer Sync Complete' : 'Local Telemetry Active',
      subtitle: t.multiplayer.connected
        ? `Room ${t.multiplayer.roomId} · ${t.multiplayer.peerCount + 1} connected`
        : 'All sensors reporting live locally',
      time: 'LIVE',
      severity: 'ok',
    });
  }

  return items.slice(0, 4);
}

export const RoleDashboard: React.FC<RoleDashboardProps> = (props) => {
  const { role, telemetry: t, onAction, onNavigate, onOpenUtility, notifications, simplifiedLayout } = props;
  const profile = getRoleTabletProfile(role);
  const cfg = useMemo(() => getRoleConfig(role), [role]);
  const accentHex = props.accentHex ?? profile.theme.accentHex;

  const [mapZoom, setMapZoom] = useState(1);
  const [heroOk, setHeroOk] = useState(true);
  const [mapOk, setMapOk] = useState(true);
  const [infraOk, setInfraOk] = useState(true);
  const [techOk, setTechOk] = useState(true);
  const [truckOk, setTruckOk] = useState(true);
  const [heliOk, setHeliOk] = useState(true);

  const resources = cfg.getResources(t);
  const quickActions = cfg.getQuickActions(t);
  const alerts = useMemo(() => buildLiveAlerts(t, notifications), [t, notifications]);

  const infraPct = role === 'oil_raider' ? clampPct(t.primaryDam.integrity) : role === 'admin_dam' ? clampPct((t.damIntegrity + t.primaryDam.integrity) / 2) : clampPct(t.damIntegrity);
  const infraBarColor = infraPct >= 75 ? 'from-lime-500 to-emerald-400' : infraPct >= 45 ? 'from-amber-500 to-yellow-300' : 'from-rose-600 to-red-400';
  const progressPct = cfg.progressPct(t);

  const operatingVehicles = t.vehicles.filter((v) => v.status === 'OPERATING').length;
  const availableVehicles = t.vehicles.filter((v) => v.status !== 'RESTRICTED').length;

  const canOpenScreen = (s: TabletScreenId) =>
    isScreenAuthorized(role, s, { chernobogDiscovered: t.aetherChernobog.discovered });

  const handleQuickAction = (qa: QuickActionSpec) => {
    if (qa.action && isActionAuthorized(role, qa.action)) {
      onAction(qa.action, qa.targetIdx, qa.extraValue);
      return;
    }
    if (qa.navigateTo && canOpenScreen(qa.navigateTo)) {
      onNavigate(qa.navigateTo);
    }
  };

  const handlePinClick = (pin: 'dam' | 'complex' | 'helipad' | 'wild') => {
    if (pin === 'dam') {
      if (canOpenScreen('primary_dam')) onNavigate('primary_dam');
      else if (canOpenScreen('dam_map')) onNavigate('dam_map');
    } else if (pin === 'complex') {
      if (canOpenScreen('facilities')) onNavigate('facilities');
      else if (canOpenScreen('electricity')) onNavigate('electricity');
      else if (canOpenScreen('dam_map')) onNavigate('dam_map');
    } else if (pin === 'helipad') {
      if (isActionAuthorized(role, 'teleport_sector')) onAction('teleport_sector', 0, 'helicopter');
      else if (canOpenScreen('dam_map')) onNavigate('dam_map');
    } else {
      if (canOpenScreen('blood_moon_monitor')) onNavigate('blood_moon_monitor');
      else if (canOpenScreen('voraxis_dossier')) onNavigate('voraxis_dossier');
      else if (canOpenScreen('dam_map')) onNavigate('dam_map');
    }
  };

  const damPinStatus =
    infraPct >= 75 ? 'Stable' : infraPct >= 45 ? 'Warning' : 'Critical';
  const wildDangerActive =
    t.bloodMoon?.phase === 'BLOOD_MOON' || t.activeDisasters.length > 0 || t.voraxis.awakened;

  const toolsScreen = canOpenScreen(cfg.toolsScreen) ? cfg.toolsScreen : 'dam_map';

  return (
    <div className="space-y-3 h-full">
      {/* ROW 1: HERO BANNER + RESOURCES */}
      <div className={`grid gap-3 ${simplifiedLayout ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'}`}>
        {/* Hero Dam Banner */}
        <div
          className={`relative rounded-xl overflow-hidden dd-tablet-panel ${
            simplifiedLayout ? 'h-[126px]' : 'xl:col-span-7 min-h-[138px] sm:min-h-[154px]'
          }`}
        >
          {heroOk ? (
            <img
              src={tabletHeroDamUrl}
              alt="Hydroelectric dam spillway hero banner"
              referrerPolicy="no-referrer"
              onError={() => setHeroOk(false)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-sky-900 via-slate-900 to-cyan-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#040d1d]/92 via-[#040d1d]/30 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040d1d]/78 via-transparent to-transparent" />

          {/* Role Accent Corner Tag */}
          <div className="relative z-10 h-full p-4 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-slate-200/90 drop-shadow">
                {profile.division}
              </div>
              {t.bloodMoon?.phase === 'BLOOD_MOON' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600/85 border border-rose-300/70 text-[10px] font-bold tracking-wider text-white uppercase">
                  Blood Moon
                </span>
              ) : (
                <span
                  className="px-2 py-0.5 rounded border text-[10px] font-semibold tracking-wider text-white uppercase"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accentHex} 28%, rgba(5,12,26,0.75))`,
                    borderColor: `color-mix(in srgb, ${accentHex} 72%, #fff)`,
                  }}
                >
                  {profile.shortLabel} · L{profile.clearanceLevel}
                </span>
              )}
            </div>

            <div>
              <h1 className="font-display italic font-black tracking-tight text-white text-2xl sm:text-3xl leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                DAM DISASTER <span className="text-rose-500">2</span>
              </h1>
              <p className="text-xs sm:text-[13px] font-semibold text-slate-100/95 tracking-wide mt-1 drop-shadow">
                {cfg.tagline}
              </p>
            </div>
          </div>
        </div>

        {/* Resources 4-Gauge Card */}
        <div
          className={`rounded-xl p-3.5 dd-tablet-panel flex flex-col justify-between ${
            simplifiedLayout ? '' : 'xl:col-span-5'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-display font-bold text-sm tracking-wide text-white">
              {cfg.resourcesTitle}
            </h3>
            <span className="text-[10px] font-mono-num text-slate-400 uppercase tracking-wider">
              Live Telemetry
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2.5 flex-1 items-end">
            {resources.map((res) => (
              <div key={res.id} className="flex flex-col items-center text-center gap-1 min-w-0">
                <div className={`${res.iconColor} drop-shadow-[0_0_8px_rgba(56,189,248,0.3)] mb-0.5`}>
                  {res.icon}
                </div>
                <div className="text-[11px] font-medium text-slate-200 truncate w-full">{res.label}</div>
                <div className="font-display font-bold font-mono-num text-base sm:text-lg text-white leading-none">
                  {res.pct}%
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900/90 border border-white/10 overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${res.barGradient} transition-all duration-300`}
                    style={{ width: `${Math.max(4, res.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ROW 2: WORLD MAP + ALERTS & EVENTS + QUICK ACTIONS */}
      <div className={`grid gap-3 ${simplifiedLayout ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'}`}>
        {/* Interactive World Map Card */}
        <div
          className={`relative rounded-xl overflow-hidden dd-tablet-panel flex flex-col ${
            simplifiedLayout ? 'h-[230px]' : 'xl:col-span-5 min-h-[258px]'
          }`}
        >
          {/* Map Viewport */}
          <div className="relative flex-1 overflow-hidden bg-[#061529]">
            <div
              className="absolute inset-0 transition-transform duration-200 ease-out"
              style={{ transform: `scale(${mapZoom})`, transformOrigin: 'center center' }}
            >
              {mapOk ? (
                <img
                  src={tabletWorldMapUrl}
                  alt="Aerial hydroelectric valley tactical map"
                  referrerPolicy="no-referrer"
                  onError={() => setMapOk(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-sky-950 to-slate-950" />
              )}

              {/* Clickable Map Pins anchored to real generated terrain features */}
              <button
                type="button"
                onClick={() => handlePinClick('dam')}
                className="absolute left-[26%] top-[39%] -translate-x-1/2 -translate-y-1/2 group flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#061731]/88 border border-sky-400/80 hover:scale-105 transition-transform cursor-pointer shadow-lg"
                title="Open Dam Telemetry"
              >
                <span className="w-5 h-5 rounded-full bg-sky-500 flex items-center justify-center text-white shrink-0">
                  <Shield className="w-3 h-3" />
                </span>
                <span className="text-left leading-tight pr-1">
                  <span className="block text-[10px] font-bold text-white whitespace-nowrap">Dam</span>
                  <span className="block text-[9px] text-sky-300 whitespace-nowrap">({damPinStatus})</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePinClick('complex')}
                className="absolute left-[63%] top-[29%] -translate-x-1/2 -translate-y-1/2 group flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#062417]/88 border border-emerald-400/80 hover:scale-105 transition-transform cursor-pointer shadow-lg"
                title="Open Facility & Complex View"
              >
                <span className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0">
                  <Home className="w-3 h-3" />
                </span>
                <span className="text-left leading-tight pr-1">
                  <span className="block text-[10px] font-bold text-white whitespace-nowrap">Complex</span>
                  <span className="block text-[9px] text-emerald-300 whitespace-nowrap">
                    ({t.grid.blackoutActive ? 'Outage' : 'Safe'})
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePinClick('helipad')}
                className="absolute left-[50%] top-[74%] -translate-x-1/2 -translate-y-1/2 group flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#1a103a]/90 border border-violet-400/80 hover:scale-105 transition-transform cursor-pointer shadow-lg"
                title="Helipad Dispatch / View"
              >
                <span className="w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center text-white shrink-0">
                  <Plane className="w-3 h-3" />
                </span>
                <span className="text-left leading-tight pr-1">
                  <span className="block text-[10px] font-bold text-white whitespace-nowrap">Helipad</span>
                  <span className="block text-[9px] text-violet-300 whitespace-nowrap">
                    ({t.helicopterOps.active ? 'Airborne' : 'Active'})
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => handlePinClick('wild')}
                className="absolute left-[84%] top-[49%] -translate-x-1/2 -translate-y-1/2 group flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#2e0b10]/90 border border-rose-500/85 hover:scale-105 transition-transform cursor-pointer shadow-lg"
                title="Open Hazard & Titan Zone"
              >
                <span className="w-5 h-5 rounded-full bg-rose-600 flex items-center justify-center text-white shrink-0">
                  <Biohazard className="w-3 h-3" />
                </span>
                <span className="text-left leading-tight pr-1">
                  <span className="block text-[10px] font-bold text-white whitespace-nowrap">Wild Zone</span>
                  <span className="block text-[9px] text-rose-300 whitespace-nowrap">
                    ({wildDangerActive ? 'Danger' : 'Watch'})
                  </span>
                </span>
              </button>
            </div>

            {/* Subtle top scrim for header legibility */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-11 bg-gradient-to-b from-[#040e21]/85 to-transparent" />

            {/* Top Overlay Header + Compass */}
            <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none">
              <div className="flex items-center gap-1.5 text-white font-display font-bold text-sm drop-shadow">
                <Globe className="w-4 h-4 text-sky-300" />
                <span>World Map</span>
              </div>
              <div className="flex flex-col items-center leading-none text-white drop-shadow">
                <span className="text-[10px] font-bold tracking-wider">N</span>
                <Navigation className="w-4 h-4 fill-white text-white" />
              </div>
            </div>

            {/* Zoom Controls */}
            <div className="absolute left-2.5 bottom-9 flex flex-col rounded-lg overflow-hidden border border-white/25 bg-[#061327]/85">
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                className="w-7 h-7 flex items-center justify-center text-white hover:bg-white/15 cursor-pointer border-b border-white/15"
                aria-label="Zoom in map"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.max(1, +(z - 0.15).toFixed(2)))}
                className="w-7 h-7 flex items-center justify-center text-white hover:bg-white/15 cursor-pointer"
                aria-label="Zoom out map"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bottom Location Readout */}
            <div className="absolute inset-x-0 bottom-0 px-3 py-1.5 bg-[#040d1f]/85 border-t border-white/10 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-100 truncate">
                Sector: {t.locationName}
              </span>
              <span className="font-mono-num text-[10px] text-sky-300 shrink-0 ml-2">
                {Math.round(mapZoom * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Alerts & Events Feed */}
        <div
          className={`rounded-xl p-3.5 dd-tablet-panel flex flex-col ${
            simplifiedLayout ? '' : 'xl:col-span-4'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-rose-500" />
              <h3 className="font-display font-bold text-sm text-white">Alerts & Events</h3>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onOpenUtility) onOpenUtility('notifications');
                else if (canOpenScreen('event_history')) onNavigate('event_history');
              }}
              className="text-[11px] font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {alerts.map((al) => {
              const sevColor =
                al.severity === 'critical'
                  ? 'text-rose-400'
                  : al.severity === 'warn'
                    ? 'text-amber-300'
                    : al.severity === 'ok'
                      ? 'text-emerald-400'
                      : 'text-sky-400';
              const iconBg =
                al.severity === 'critical'
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                  : al.severity === 'warn'
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                    : al.severity === 'ok'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-sky-500/20 border-sky-500/50 text-sky-300';
              return (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => {
                    if (al.screenHint && canOpenScreen(al.screenHint)) onNavigate(al.screenHint);
                    else if (onOpenUtility) onOpenUtility('notifications');
                  }}
                  className="w-full text-left flex items-start gap-2.5 py-1.5 px-1.5 rounded-lg hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <span
                    className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${iconBg}`}
                  >
                    {al.severity === 'critical' ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : al.severity === 'warn' ? (
                      <Info className="w-3.5 h-3.5" />
                    ) : al.severity === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Info className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-xs font-semibold truncate ${sevColor}`}>{al.title}</span>
                      <span className="font-mono-num text-[10px] text-slate-400 shrink-0">{al.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 truncate">{al.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Actions + Role Tools Column */}
        <div
          className={`rounded-xl p-3.5 dd-tablet-panel flex flex-col gap-2.5 ${
            simplifiedLayout ? '' : 'xl:col-span-3'
          }`}
        >
          <div className="flex items-center gap-1.5 pb-1">
            <Zap className="w-4 h-4 text-sky-400" />
            <h3 className="font-display font-bold text-sm text-white">Quick Actions</h3>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-1 gap-2 flex-1">
            {quickActions.map((qa) => {
              const allowed = qa.action
                ? isActionAuthorized(role, qa.action)
                : qa.navigateTo
                  ? canOpenScreen(qa.navigateTo)
                  : false;
              return (
                <button
                  key={qa.id}
                  type="button"
                  disabled={!allowed}
                  onClick={() => handleQuickAction(qa)}
                  className={`dd-tablet-action-btn min-h-[46px] px-3 py-2 rounded-lg flex items-center gap-2.5 text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    qa.tone === 'danger' ? '!border-rose-500/55 hover:!border-rose-400' : ''
                  }`}
                >
                  <span
                    className={
                      qa.tone === 'danger' ? 'text-rose-400 shrink-0' : 'text-sky-300 shrink-0'
                    }
                    style={qa.tone === 'danger' ? undefined : { color: accentHex }}
                  >
                    {qa.icon}
                  </span>
                  <span className="text-xs font-semibold text-white leading-tight">{qa.label}</span>
                </button>
              );
            })}
          </div>

          {/* Signature Role Tools CTA Button */}
          <button
            type="button"
            onClick={() => onNavigate(toolsScreen)}
            className="mt-0.5 rounded-xl px-3.5 py-2.5 text-center transition-all cursor-pointer border border-fuchsia-400/65 hover:brightness-110"
            style={{
              background:
                'linear-gradient(135deg, rgba(88, 28, 135, 0.85) 0%, rgba(126, 34, 206, 0.72) 55%, rgba(56, 189, 248, 0.35) 100%)',
              boxShadow: '0 0 18px rgba(168, 85, 247, 0.32)',
            }}
          >
            <div className="flex items-center justify-center gap-2 text-white font-display font-bold text-sm">
              <UserRound className="w-4 h-4 text-fuchsia-200" />
              <span>{cfg.toolsLabel}</span>
            </div>
            <div className="text-[11px] font-semibold text-fuchsia-100/90 mt-0.5 flex items-center justify-center gap-1">
              <span>Open Tools</span>
              <ArrowRight className="w-3 h-3" />
            </div>
          </button>
        </div>
      </div>

      {/* ROW 3: INFRASTRUCTURE STATUS + SYSTEM PROGRESS + VEHICLE FLEET */}
      <div className={`grid gap-3 ${simplifiedLayout ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
        {/* Infrastructure Status */}
        <button
          type="button"
          onClick={() => {
            if (canOpenScreen('structural_health')) onNavigate('structural_health');
            else if (canOpenScreen('dam_map')) onNavigate('dam_map');
          }}
          className="text-left rounded-xl p-3 dd-tablet-panel hover:brightness-110 transition-all cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
            <HardHat className="w-3.5 h-3.5 text-sky-400" />
            <span>Infrastructure Status</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-24 h-16 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-slate-900">
              {infraOk ? (
                <img
                  src={tabletInfraDamUrl}
                  alt="Hydroelectric dam spillway structure"
                  referrerPolicy="no-referrer"
                  onError={() => setInfraOk(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-sky-900 to-slate-950" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[11px] text-slate-300 truncate">{cfg.infraLabel}</div>
              <div className="font-display font-bold font-mono-num text-lg text-white leading-none">
                {infraPct}%
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900/90 border border-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${infraBarColor} transition-all duration-300`}
                  style={{ width: `${Math.max(4, infraPct)}%` }}
                />
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-200">
                <CheckCircle2
                  className={`w-3 h-3 shrink-0 ${
                    infraPct >= 75 ? 'text-emerald-400' : infraPct >= 45 ? 'text-amber-300' : 'text-rose-400'
                  }`}
                />
                <span className="truncate">Status: {t.status}</span>
              </div>
            </div>
          </div>
        </button>

        {/* System / Research Progress */}
        <button
          type="button"
          onClick={() => {
            if (canOpenScreen('voraxis_dossier')) onNavigate('voraxis_dossier');
            else if (canOpenScreen('blood_moon_monitor')) onNavigate('blood_moon_monitor');
            else onNavigate(toolsScreen);
          }}
          className="text-left rounded-xl p-3 dd-tablet-panel hover:brightness-110 transition-all cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
            <FlaskConical className="w-3.5 h-3.5 text-sky-400" />
            <span>{cfg.progressTitle}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-24 h-16 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-slate-900">
              {techOk ? (
                <img
                  src={tabletResearchCoreUrl}
                  alt="Hydroelectric engineering hologram core"
                  referrerPolicy="no-referrer"
                  onError={() => setTechOk(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-violet-950 to-slate-950" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-[11px] text-slate-300 truncate">{cfg.progressLabel}</div>
              <div className="font-display font-bold font-mono-num text-lg text-white leading-none">
                {progressPct}%
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900/90 border border-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${cfg.progressColor} transition-all duration-300`}
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>
          </div>
        </button>

        {/* Vehicle Fleet */}
        <div className="rounded-xl p-3 dd-tablet-panel flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white">
              <Truck className="w-3.5 h-3.5 text-sky-400" />
              <span>Vehicle Fleet</span>
            </div>
            <span className="font-mono-num text-[10px] text-sky-300">
              {operatingVehicles} Active · {availableVehicles}/{t.vehicles.length} Ready
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 flex-1">
            <button
              type="button"
              onClick={() => {
                if (isActionAuthorized(role, 'board_vehicle')) onAction('board_vehicle', 0, 'truck');
                else if (canOpenScreen(cfg.vehicleHintScreen)) onNavigate(cfg.vehicleHintScreen);
              }}
              className="rounded-lg overflow-hidden border border-white/15 hover:border-sky-400/70 bg-[#071226] relative h-14 cursor-pointer transition-colors"
              title="Heavy Utility Truck"
            >
              {truckOk ? (
                <img
                  src={tabletFleetTruckUrl}
                  alt="Heavy yellow industrial dump truck"
                  referrerPolicy="no-referrer"
                  onError={() => setTruckOk(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-amber-300">
                  <Truck className="w-6 h-6" />
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (canOpenScreen(cfg.vehicleHintScreen)) onNavigate(cfg.vehicleHintScreen);
                else if (isActionAuthorized(role, 'teleport_sector')) onAction('teleport_sector', 0, 'boat');
              }}
              className="rounded-lg overflow-hidden border border-white/15 hover:border-rose-400/70 bg-gradient-to-br from-[#1d1120] via-[#0c1830] to-[#060f20] flex flex-col items-center justify-center h-14 cursor-pointer transition-colors gap-0.5"
              title="Emergency & Marine Units"
            >
              <Waves className="w-5 h-5 text-cyan-300" />
              <span className="text-[9px] font-semibold text-slate-200 uppercase tracking-wide">
                Fleet ({availableVehicles})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isActionAuthorized(role, 'teleport_sector')) onAction('teleport_sector', 0, 'helicopter');
                else if (canOpenScreen(cfg.vehicleHintScreen)) onNavigate(cfg.vehicleHintScreen);
              }}
              className="rounded-lg overflow-hidden border border-white/15 hover:border-sky-400/70 bg-[#071226] relative h-14 cursor-pointer transition-colors"
              title="Rescue Helicopter"
            >
              {heliOk ? (
                <img
                  src={tabletFleetHeliUrl}
                  alt="Blue and white tactical rescue helicopter"
                  referrerPolicy="no-referrer"
                  onError={() => setHeliOk(false)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sky-300">
                  <Plane className="w-6 h-6" />
                </div>
              )}
            </button>
          </div>
          <div className="text-center text-[11px] font-semibold text-slate-200 font-mono-num">
            {operatingVehicles > 0
              ? `${operatingVehicles} / ${t.vehicles.length} Active`
              : `${availableVehicles} / ${t.vehicles.length} Standby`}
          </div>
        </div>
      </div>

      {/* Authorized screen shortcut strip for non-compact view (Camera / Live Audio quick jump) */}
      {!simplifiedLayout && role === 'security' && t.emergencyResponse.radioFeed.length > 0 && (
        <div className="dd-tablet-panel rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="text-slate-300 truncate">
              <strong className="text-blue-300">{t.emergencyResponse.radioFeed[0].sender}:</strong>{' '}
              {t.emergencyResponse.radioFeed[0].text}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cctv')}
            className="text-sky-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open CCTV
          </button>
        </div>
      )}
    </div>
  );
};
