import type { VehicleType } from './types';
import { VEHICLE_SPECS } from './vehicleControllers';

export type OverviewSectionId =
  | 'explore_world'
  | 'ecosystems'
  | 'vehicles'
  | 'wildlife'
  | 'movement'
  | 'activities'
  | 'special_features'
  | 'technology';

export type OverviewBiomeFocus = 'surface' | 'deep_lake' | 'hadal' | 'primordial' | 'ocean';

export interface OverviewCameraTarget {
  target: [number, number, number];
  defaultDistance: number;
  defaultYaw: number;
  defaultPitch: number;
  minDistance: number;
  maxDistance: number;
  fov: number;
  biomeFocus: OverviewBiomeFocus;
}

export interface OverviewSlideItem {
  id: string;
  sectionId: OverviewSectionId;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  controlsHint?: string;
  vehicleId?: VehicleType;
  ecosystemId?: 'reservoirs' | 'deep_lake' | 'marine_ocean';
  camera: OverviewCameraTarget;
}

export interface OverviewSectionMeta {
  id: OverviewSectionId;
  number: string;
  title: string;
  shortLabel: string;
  summary: string;
}

export const OVERVIEW_SECTIONS: readonly OverviewSectionMeta[] = [
  {
    id: 'explore_world',
    number: '01',
    title: 'Explore the World',
    shortLabel: 'World',
    summary: 'Twin interconnected hydroelectric dams spanning reservoirs, valleys, and subterranean basins.',
  },
  {
    id: 'ecosystems',
    number: '02',
    title: 'Discover Ecosystems',
    shortLabel: 'Ecosystems',
    summary: 'Three connected ecosystems linking freshwater reservoirs, abyssal trenches, and the coastal ocean.',
  },
  {
    id: 'vehicles',
    number: '03',
    title: 'Vehicle Collection',
    shortLabel: 'Vehicles (13)',
    summary: 'All 13 drivable, flyable, submersible, and marine vessels stationed across the complex.',
  },
  {
    id: 'wildlife',
    number: '04',
    title: 'Wildlife & Creatures',
    shortLabel: 'Wildlife',
    summary: 'Schooling aquatic species, abyssal sovereigns, and subterranean titan habitats.',
  },
  {
    id: 'movement',
    number: '05',
    title: 'Character Movement',
    shortLabel: 'Movement',
    summary: 'Responsive walking, sprinting, crouching, swimming, diving, and ladder/zipline traversal.',
  },
  {
    id: 'activities',
    number: '06',
    title: 'Exploration & Activities',
    shortLabel: 'Activities',
    summary: 'Turbine management, spillway gates, water sampling, rescue ops, and breach survival.',
  },
  {
    id: 'special_features',
    number: '07',
    title: 'Special Features',
    shortLabel: 'Features',
    summary: '14-player multiplayer rooms, Bio-Sonar Vision, X-Ray inspection, and dynamic weather.',
  },
  {
    id: 'technology',
    number: '08',
    title: 'Game Technology',
    shortLabel: 'Tech',
    summary: 'Three.js WebGL2 shaders, real-time hydro simulation, and automatic Dam Smart Optimizer.',
  },
];

// Exact coordinates matched directly to DamEngine.ts vehicleStates (lines 826-840)
export const VEHICLE_SHOWCASE_ANCHORS: Record<VehicleType, { pos: [number, number, number]; distance: number; yaw: number; pitch: number; biomeFocus: OverviewBiomeFocus; purpose: string; environment: string; specialImplemented: string }> = {
  atv: {
    pos: [34, 8.8, -2],
    distance: 9,
    yaw: 0.9,
    pitch: 0.3,
    biomeFocus: 'surface',
    purpose: 'Rapid perimeter patrol across concrete decks, ramps, and mountain roads.',
    environment: 'Secondary Dam Plaza Ramp',
    specialImplemented: 'Turbo boost, handbrake, wheelie pitch, drift toggle, suspension adjustment.',
  },
  truck: {
    pos: [85, 9.6, 17],
    distance: 14,
    yaw: -0.9,
    pitch: 0.28,
    biomeFocus: 'surface',
    purpose: 'Heavy utility hauling and crew transport across dam maintenance corridors.',
    environment: 'Workshop Maintenance Yard',
    specialImplemented: 'Gear shifting, 4WD, differential lock, cruise control, load suspension sag.',
  },
  forklift: {
    pos: [85, 9.2, 27],
    distance: 10,
    yaw: -0.6,
    pitch: 0.32,
    biomeFocus: 'surface',
    purpose: 'Warehouse material handling with animated vertical lift mast and fork tines.',
    environment: 'Workshop Bay',
    specialImplemented: 'Animated tine height, tilt, fork spacing, precision crawl mode.',
  },
  excavator: {
    pos: [59, 76.2, -334],
    distance: 15,
    yaw: 0.75,
    pitch: 0.34,
    biomeFocus: 'surface',
    purpose: 'Heavy earthworks and landslide clearing along the connecting gorge.',
    environment: 'Connecting Gorge',
    specialImplemented: 'Animated cabin yaw, hydraulic boom/arm/bucket control, landslide clearing action.',
  },
  helicopter: {
    pos: [104, 10.2, -18],
    distance: 15,
    yaw: 0.8,
    pitch: 0.28,
    biomeFocus: 'surface',
    purpose: 'Multi-seat utility flight, facility recon, and emergency aerial support.',
    environment: 'Secondary Dam East Helipad',
    specialImplemented: 'Hover stabilization, altitude hold, landing assist, rescue winch, fire drop.',
  },
  cobra_primary: {
    pos: [38, 96.2, -384.25],
    distance: 15,
    yaw: 1.0,
    pitch: 0.26,
    biomeFocus: 'surface',
    purpose: 'Primary dam aerial patrol, recon scanning, and non-harmful creature sanctuary ops.',
    environment: 'Primary Dam East Wing Helipad',
    specialImplemented: '7-panel cockpit dashboard, visual-only targeting display, canopy toggle, wildlife scan.',
  },
  submarine: {
    pos: [-52, 57.2, -68],
    distance: 14,
    yaw: 0.65,
    pitch: 0.24,
    biomeFocus: 'surface',
    purpose: 'Underwater intake inspection, turbine monitoring, and reservoir navigation.',
    environment: 'Primary Reservoir',
    specialImplemented: 'Depth lock, turbo propulsion, sonar pulse, floodlights, ballast trim.',
  },
  submarine_deep: {
    pos: [-18, 96.5, -456],
    distance: 14,
    yaw: -0.7,
    pitch: 0.25,
    biomeFocus: 'deep_lake',
    purpose: 'High-pressure descent into the Deep Lake and Hadal Cavern trenches.',
    environment: 'Deep Lake Behind Primary Dam',
    specialImplemented: 'Bio-scan telemetry, deep-hull pressure monitoring, stabilizer lock, spotlight array.',
  },
  submarine_secondary: {
    pos: [-34, -1.6, 74],
    distance: 11,
    yaw: 0.9,
    pitch: 0.28,
    biomeFocus: 'surface',
    purpose: 'Agile littoral exploration around intake screens and submerged foundations.',
    environment: 'Secondary Reservoir',
    specialImplemented: 'Silent mode, precision burst thrusters, sonar ping, dock assist.',
  },
  boat: {
    pos: [-36, 1.2, 12],
    distance: 13,
    yaw: 0.7,
    pitch: 0.3,
    biomeFocus: 'surface',
    purpose: 'Secondary reservoir patrol and downstream emergency rescue boat.',
    environment: 'Secondary Reservoir Basin',
    specialImplemented: 'Anchor lock, cruise hold, boost throttle, dock assist.',
  },
  boat_primary: {
    pos: [-59, 59.2, -228],
    distance: 13,
    yaw: 0.85,
    pitch: 0.3,
    biomeFocus: 'surface',
    purpose: 'Water quality research and surface patrol across Primary Reservoir.',
    environment: 'Primary Reservoir Jetty',
    specialImplemented: 'Live water sampling console (turbidity, pH/O2 readings), anchor & cruise.',
  },
  boat_deep_lake: {
    pos: [-34, 99.2, -451],
    distance: 13,
    yaw: -0.65,
    pitch: 0.28,
    biomeFocus: 'deep_lake',
    purpose: 'High-altitude lake monitoring with wave-state handling.',
    environment: 'Deep Lake North Crest Jetty',
    specialImplemented: 'Wave stability response, crest patrol radar, anchor hold.',
  },
  boat_ocean: {
    pos: [5.8, -0.8, 504],
    distance: 14,
    yaw: 0.7,
    pitch: 0.28,
    biomeFocus: 'ocean',
    purpose: 'Open-water coastal interception across the Marine Ocean basin.',
    environment: 'Marine Ocean Coastal Pier',
    specialImplemented: 'Pitch trim control, high-speed hydro steering, coastal beacon tracking.',
  },
};

export interface EcosystemOverviewDef {
  id: 'reservoirs' | 'deep_lake' | 'marine_ocean';
  name: string;
  subtitle: string;
  description: string;
  features: string[];
  activities: string[];
  connectionNote: string;
  camera: OverviewCameraTarget;
}

export const ECOSYSTEM_SHOWCASES: readonly EcosystemOverviewDef[] = [
  {
    id: 'reservoirs',
    name: 'Twin Hydroelectric Reservoirs',
    subtitle: 'Ecosystem 01 · Freshwater Basins & Spillways',
    description:
      'Primary and Secondary mountain reservoirs connected by the gorge channel, the 29m Morning Glory bell-mouth spillway, and Level-330 relief galleries.',
    features: [
      'Live head-pressure water flow & turbidity simulation',
      '21+ Primary Reservoir & 10+ Secondary littoral species',
      'Submerged concrete foundations, intakes & bio-luminescent reef',
    ],
    activities: ['Water sampling', 'Submarine intake inspection', 'Spillway & turbine control'],
    connectionNote: 'Feeds directly downstream into the Coastal Marine Ocean via the outlet channel.',
    camera: {
      target: [-14, 34, -135],
      defaultDistance: 135,
      defaultYaw: 0.52,
      defaultPitch: 0.34,
      minDistance: 40,
      maxDistance: 240,
      fov: 58,
      biomeFocus: 'surface',
    },
  },
  {
    id: 'deep_lake',
    name: 'Deep Lake & Hadal Abyss Trench',
    subtitle: 'Ecosystem 02 · High-Altitude Catchment & Subterranean Rift',
    description:
      'Seated behind the Primary Dam crest, this deep alpine basin descends into the Hadal Cavern where extreme pressure shields ancient abyssal wildlife.',
    features: [
      '9 Abyssal Dam-Lurkers (46–70m class) & Tiamat-Prime',
      'Hadal Cavern sanctuary of Aether-Chernobog',
      'Northern Rift Tunnel entrance leading deeper underground',
    ],
    activities: ['Bathyscaphe trench dives', 'Bio-Sonar Vision [V]', 'Acoustic tracking'],
    connectionNote: 'Connects north via the cave rift tunnel into the Primordial Expanse.',
    camera: {
      target: [-18, 96, -465],
      defaultDistance: 95,
      defaultYaw: -0.58,
      defaultPitch: 0.32,
      minDistance: 28,
      maxDistance: 190,
      fov: 58,
      biomeFocus: 'deep_lake',
    },
  },
  {
    id: 'marine_ocean',
    name: 'Coastal Marine Ocean & Primordial Expanse',
    subtitle: 'Ecosystem 03 · 11 Marine Habitats & Subterranean Sanctuary',
    description:
      'Expansive coastal ocean spanning reefs, kelp forests, open ocean, abyssal plains, and trenches, linked to the subterranean Primordial Expanse ecosystem.',
    features: [
      '11 cataloged marine habitats with salinity & oxygen simulation',
      '200+ unique species catalog across underground biomes',
      'Voraxis subterranean sanctuary & Vortarix Island horizon',
    ],
    activities: ['Ocean Interceptor patrols', 'Underwater habitat cataloging', 'Apex dossier research'],
    connectionNote: 'Receives regulated outflow from the dam complex and links into the underground biome.',
    camera: {
      target: [6, 2, 504],
      defaultDistance: 90,
      defaultYaw: 0.45,
      defaultPitch: 0.3,
      minDistance: 24,
      maxDistance: 185,
      fov: 60,
      biomeFocus: 'ocean',
    },
  },
];

export const VEHICLE_ORDER: readonly VehicleType[] = [
  'atv',
  'truck',
  'forklift',
  'excavator',
  'helicopter',
  'cobra_primary',
  'submarine',
  'submarine_deep',
  'submarine_secondary',
  'boat',
  'boat_primary',
  'boat_deep_lake',
  'boat_ocean',
];

export function buildOverviewSlides(): OverviewSlideItem[] {
  const slides: OverviewSlideItem[] = [
    // Section 01: Explore the World
    {
      id: 'world_panoramic',
      sectionId: 'explore_world',
      title: 'Twin-Dam Mountain Complex',
      subtitle: 'Interactive 360° World Overview',
      description:
        'Drag with your mouse, swipe on touch, or use a controller stick to orbit 360° around the Primary Dam, Secondary Dam, powerhouse, and surrounding valley.',
      highlights: [
        'Primary Dam crest, spillway gates & East Wing helipad',
        'Secondary Dam powerhouse, plaza & control rooms',
        'Live animated water flow, turbines & weather',
      ],
      controlsHint: 'Drag to rotate 360° · Scroll to zoom · Next/Prev to explore',
      camera: {
        target: [-12, 28, -22],
        defaultDistance: 96,
        defaultYaw: -0.56,
        defaultPitch: 0.28,
        minDistance: 30,
        maxDistance: 220,
        fov: 58,
        biomeFocus: 'surface',
      },
    },
    // Section 02: Discover Ecosystems (all 3)
    ...ECOSYSTEM_SHOWCASES.map((eco) => ({
      id: `eco_${eco.id}`,
      sectionId: 'ecosystems' as OverviewSectionId,
      ecosystemId: eco.id,
      title: eco.name,
      subtitle: eco.subtitle,
      description: eco.description,
      highlights: [...eco.features, `Linkage: ${eco.connectionNote}`],
      controlsHint: eco.activities.join(' · '),
      camera: eco.camera,
    })),
    // Section 03: Vehicle Collection (all 13 actual 3D models)
    ...VEHICLE_ORDER.map((vid) => {
      const spec = VEHICLE_SPECS[vid];
      const anchor = VEHICLE_SHOWCASE_ANCHORS[vid];
      return {
        id: `veh_${vid}`,
        sectionId: 'vehicles' as OverviewSectionId,
        vehicleId: vid,
        title: spec.displayName,
        subtitle: `${spec.category.toUpperCase()} · ${anchor.environment}`,
        description: anchor.purpose,
        highlights: [
          `Max speed: ${Math.round(spec.maxSpeedMs * 3.6)} km/h · Seats: ${1 + spec.passengerSeats}`,
          `Implemented: ${anchor.specialImplemented}`,
        ],
        controlsHint: spec.controlsHint,
        camera: {
          target: anchor.pos,
          defaultDistance: anchor.distance,
          defaultYaw: anchor.yaw,
          defaultPitch: anchor.pitch,
          minDistance: Math.max(4, anchor.distance * 0.45),
          maxDistance: anchor.distance * 2.4,
          fov: 50,
          biomeFocus: anchor.biomeFocus,
        },
      };
    }),
    // Section 04: Wildlife & Creatures
    {
      id: 'wildlife_overview',
      sectionId: 'wildlife',
      title: 'Aquatic Wildlife & Apex Titans',
      subtitle: '40+ Tracked Aquatic Species & 200+ Underground Catalog',
      description:
        'Patrol living reservoirs filled with schooling fish, abyssal dam-lurkers, Tiamat-Prime, hidden Hadal sovereign Aether-Chernobog, and Voraxis in the Primordial Expanse.',
      highlights: [
        'Deep Lake, Primary Reservoir & Secondary littoral pods',
        'Bio-Sonar Vision [V] tracks wildlife across depths',
        'Non-harmful wildlife scan & sanctuary dossier logging',
      ],
      camera: {
        target: [-12, -156, -2060],
        defaultDistance: 120,
        defaultYaw: 0.42,
        defaultPitch: 0.2,
        minDistance: 45,
        maxDistance: 240,
        fov: 60,
        biomeFocus: 'primordial',
      },
    },
    // Section 05: Character Movement
    {
      id: 'movement_showcase',
      sectionId: 'movement',
      title: 'On-Foot, Swimming & Diving Control',
      subtitle: 'Responsive Traversal Across Land & Water',
      description:
        'Switch smoothly between walking, running, sprinting, crouching, jumping, surface swimming, deep diving, ladders, and ziplines with independent land and underwater tuning.',
      highlights: [
        'Shift sprint on desktop + dedicated mobile Sprint & Swim Boost',
        'Independent diving ascent/descent controls underwater',
        'Unified FPS & TPS camera perspective switching [V]',
      ],
      controlsHint: 'WASD Move · Shift Sprint · Space Jump/Ascend · C Crouch/Dive',
      camera: {
        target: [-18, 14, -14],
        defaultDistance: 34,
        defaultYaw: 0.85,
        defaultPitch: 0.26,
        minDistance: 12,
        maxDistance: 95,
        fov: 56,
        biomeFocus: 'surface',
      },
    },
    // Section 06: Exploration & Activities
    {
      id: 'activities_showcase',
      sectionId: 'activities',
      title: 'Operations, Rescue & Crisis Survival',
      subtitle: '8 Playable Modes & Interactive Facilities',
      description:
        'Operate Primary and Secondary turbines, adjust spillway gates, sample reservoir water, fight fires, repair structural fractures, and evacuate when alarms sound.',
      highlights: [
        'Interactive Dam Tablet SCADA console [T / Tab]',
        'Repair leaks, extinguish fires, clear landslides with Excavator',
        '8 operational modes from Free Operation to Breach Survival',
      ],
      camera: {
        target: [-12, 22, -26],
        defaultDistance: 58,
        defaultYaw: -1.15,
        defaultPitch: 0.36,
        minDistance: 22,
        maxDistance: 130,
        fov: 56,
        biomeFocus: 'surface',
      },
    },
    // Section 07: Special Features
    {
      id: 'features_showcase',
      sectionId: 'special_features',
      title: 'Multiplayer, Weather & Visualization',
      subtitle: 'Built-In Tactical Tools',
      description:
        'Play solo with AI squads or join 14-player multiplayer rooms. Switch live rendering views between Normal, X-Ray Dam, Concrete Cutaway, Blueprint 3D, and Flow Map.',
      highlights: [
        '14-player Express + WebSocket authoritative rooms',
        'Dynamic Dusk, Daylight, Night & Storm weather cycles',
        'Cyber-ROV underwater drone & CCTV security camera feeds',
      ],
      camera: {
        target: [-18, 56, -240],
        defaultDistance: 125,
        defaultYaw: 0.3,
        defaultPitch: 0.42,
        minDistance: 45,
        maxDistance: 230,
        fov: 58,
        biomeFocus: 'surface',
      },
    },
    // Section 08: Game Technology
    {
      id: 'tech_showcase',
      sectionId: 'technology',
      title: 'WebGL2 Engine & Dam Smart Optimizer',
      subtitle: 'Automatic Full-Auto Performance Management',
      description:
        'Powered by Three.js WebGL2, static geometry chunk batching, biome visibility culling, and the automatic Dam Smart Optimizer balancing quality and frame pacing from startup to gameplay.',
      highlights: [
        'Non-blocking startup capability probe & adaptive resolution',
        'Continuous bottleneck tracking with hysteresis & recovery',
        'Optional live overlay displaying measured FPS & frame time',
      ],
      camera: {
        target: [-12, 26, -20],
        defaultDistance: 84,
        defaultYaw: 0.65,
        defaultPitch: 0.25,
        minDistance: 28,
        maxDistance: 185,
        fov: 58,
        biomeFocus: 'surface',
      },
    },
  ];

  return slides;
}

export const OVERVIEW_SLIDES: readonly OverviewSlideItem[] = buildOverviewSlides();

export function computeOrbitCameraPose(params: {
  target: readonly [number, number, number];
  distance: number;
  yawRad: number;
  pitchRad: number;
}): { camPos: [number, number, number]; lookAt: [number, number, number] } {
  const clampedPitch = Math.max(-0.22, Math.min(1.22, params.pitchRad));
  const cosP = Math.cos(clampedPitch);
  const x = params.target[0] + Math.sin(params.yawRad) * cosP * params.distance;
  const y = params.target[1] + Math.sin(clampedPitch) * params.distance;
  const z = params.target[2] + Math.cos(params.yawRad) * cosP * params.distance;
  return {
    camPos: [x, y, z],
    lookAt: [params.target[0], params.target[1], params.target[2]],
  };
}
