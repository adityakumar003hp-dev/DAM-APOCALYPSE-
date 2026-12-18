import type { DamSpawnTarget, GameModeId, TeamRole } from './types';

export const MAX_SERVER_PLAYERS = 14 as const;

export type ServerRegion = 'NA-East' | 'US-West' | 'EU-West' | 'AP-South';

export type ServerStatus = 'waiting' | 'starting' | 'in_progress' | 'full';

export type ServerMapId =
  | 'twin_dam_valley'
  | 'primary_dam_gorge'
  | 'secondary_dam_powerhouse'
  | 'deep_lake_hadal'
  | 'marine_ocean_barrier';

export interface ServerMapDef {
  id: ServerMapId;
  name: string;
  summary: string;
  defaultMode: GameModeId;
  spawnOverride?: { x: number; y: number; z: number; yaw: number };
}

export const SERVER_MAPS: readonly ServerMapDef[] = [
  {
    id: 'twin_dam_valley',
    name: 'Twin-Dam Valley (Full Complex)',
    summary: 'Complete Primary & Secondary Dam corridor, Powerhouse, Gorge & Deep Lake.',
    defaultMode: 'free_operation',
  },
  {
    id: 'primary_dam_gorge',
    name: 'Primary Dam & Tectonic Gorge',
    summary: 'High-elevation Primary Dam crest, Morning Glory spillway & upper reservoir.',
    defaultMode: 'disaster_survival',
    spawnOverride: { x: -12, y: 105.2, z: -412, yaw: 0 },
  },
  {
    id: 'secondary_dam_powerhouse',
    name: 'Secondary Dam & Level-330 Galleries',
    summary: 'Main 5-turbine Powerhouse, Control Room, EMV galleries & downstream spillway.',
    defaultMode: 'realistic_engineer',
    spawnOverride: { x: -18, y: 8.5, z: -14, yaw: Math.PI },
  },
  {
    id: 'deep_lake_hadal',
    name: 'Deep Lake & 150,000-ft Cavern',
    summary: '3x expanded Deep Lake research dock, bathyscaphe subs & subterranean shafts.',
    defaultMode: 'underwater_exploration',
    spawnOverride: { x: -16, y: 105.4, z: -468, yaw: Math.PI },
  },
  {
    id: 'marine_ocean_barrier',
    name: 'Marine Ocean & Coastal Barrier',
    summary: 'Ocean interceptor pier, coastal flood barrier & off-shore surge basin.',
    defaultMode: 'extreme_weather',
    spawnOverride: { x: -14, y: 8.4, z: 312, yaw: Math.PI },
  },
];

export const SERVER_REGIONS: readonly ServerRegion[] = [
  'NA-East',
  'US-West',
  'EU-West',
  'AP-South',
];

export type DisasterIntensity = 'normal' | 'high' | 'extreme';

export interface ServerMatchSettings {
  minPlayersToStart: number;
  countdownSec: number;
  disasterIntensity: DisasterIntensity;
  friendlyFire: boolean;
  roleSwapAllowed: boolean;
}

export interface ServerPlayerRosterEntry {
  id: string;
  name: string;
  role: TeamRole;
  spawnDam: DamSpawnTarget;
  ready: boolean;
  isHost: boolean;
  pingMs: number;
  joinedAt: number;
  spawned: boolean;
  isAlive: boolean;
}

export interface PublicServerInfo {
  id: string;
  name: string;
  region: ServerRegion;
  mapId: ServerMapId;
  mapName: string;
  gameMode: GameModeId;
  playerCount: number;
  maxPlayers: typeof MAX_SERVER_PLAYERS;
  status: ServerStatus;
  isPrivate: boolean;
  hostName: string;
  hostPlayerId: string | null;
  createdAt: number;
  official: boolean;
  matchSettings: ServerMatchSettings;
  playersPreview: ServerPlayerRosterEntry[];
  countdownRemainingSec: number | null;
}

export interface CreateServerPayload {
  name: string;
  region: ServerRegion;
  mapId: ServerMapId;
  gameMode: GameModeId;
  isPrivate: boolean;
  password?: string;
  hostPlayerId: string;
  hostName: string;
  matchSettings?: Partial<ServerMatchSettings>;
}

export interface VerifyJoinPayload {
  playerId: string;
  password?: string;
  sessionToken?: string;
}

export interface VerifyJoinResponse {
  ok: boolean;
  errorCode?:
    | 'SERVER_NOT_FOUND'
    | 'SERVER_FULL'
    | 'INVALID_PASSWORD'
    | 'DUPLICATE_IDENTITY'
    | 'VALIDATION_ERROR';
  message?: string;
  server?: PublicServerInfo;
  accessTicket?: string;
}

export interface QuickJoinRequest {
  playerId: string;
  preferredRegion?: ServerRegion | 'ALL';
}

export interface ServerInfrastructureInfo {
  mode: 'single_node_ws_cluster';
  authoritativeBackend: boolean;
  maxPlayersPerServer: typeof MAX_SERVER_PLAYERS;
  multiRegionRoutingSimulated: false;
  deploymentNote: string;
}

export interface ServerListResponse {
  ok: boolean;
  servers: PublicServerInfo[];
  serverTime: number;
  totalOnlinePlayers: number;
  infrastructure: ServerInfrastructureInfo;
}
