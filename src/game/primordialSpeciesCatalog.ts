export type EcosystemHabitatId =
  | 'abyssal_ocean'
  | 'bioluminescent_forest'
  | 'mountain_highlands'
  | 'geothermal_zone'
  | 'crystalline_depths'
  | 'sunken_rift_network'
  | 'voraxis_sanctuary';

export type SpeciesCategory =
  | 'producer'
  | 'decomposer'
  | 'herbivore'
  | 'omnivore'
  | 'small_predator'
  | 'large_predator'
  | 'aquatic_giant'
  | 'aerial'
  | 'cave_dweller'
  | 'rare_undiscovered';

export type TrophicLevel =
  | 'producer'
  | 'primary_consumer'
  | 'secondary_consumer'
  | 'tertiary_consumer'
  | 'decomposer';

export type ActivityCycle = 'diurnal' | 'nocturnal' | 'crepuscular' | 'continuous';

export type BehaviorProfile =
  | 'grazing'
  | 'schooling'
  | 'ambush_hunting'
  | 'filter_feeding'
  | 'soaring_patrol'
  | 'burrowing'
  | 'thermal_basking'
  | 'decomposing'
  | 'symbiotic_nesting'
  | 'migrating';

export type SpeciesTemperament =
  | 'calm'
  | 'cautious'
  | 'territorial'
  | 'apex_aligned'
  | 'evasive';

export type VoraxisAffinity =
  | 'sanctuary_calm'
  | 'cautious_respect'
  | 'disturbance_flee'
  | 'neutral_deep'
  | 'guardian_symbiote';

export type SpeciesRarity = 'common' | 'uncommon' | 'rare' | 'mythic_undiscovered';

export type SpeciesModelArchetype =
  | 'flora_tree'
  | 'flora_fungus'
  | 'flora_algae'
  | 'flora_crystal'
  | 'microbe_colony'
  | 'fish_school'
  | 'jelly_drifter'
  | 'leviathan_filter'
  | 'deep_hunter'
  | 'cave_blind'
  | 'quadruped_grazer'
  | 'quadruped_predator'
  | 'insect_swarm'
  | 'aerial_glider'
  | 'aerial_raptor'
  | 'thermal_crawler'
  | 'crystal_drifter'
  | 'sanctuary_symbiote';

export interface EnvironmentalTolerance {
  tempMinC: number;
  tempMaxC: number;
  oxygenMinPct: number;
  waterQualityMinPct: number;
  lightPref: 'dark' | 'biolum' | 'dim' | 'thermal';
  geothermalAffinity: number; // 0..1
}

export interface HabitatDefinition {
  id: EcosystemHabitatId;
  code: string;
  name: string;
  shortName: string;
  description: string;
  features: string[];
  center: [number, number, number];
  radius: number;
  isAquatic: boolean;
  accentColor: string;
  depthRangeM: [number, number];
  baseEnv: {
    temperatureC: number;
    waterQualityPct: number;
    waterDepthM: number;
    oxygenPct: number;
    humidityPct: number;
    atmosphericStabilityPct: number;
    geothermalActivityPct: number;
    lightIntensityPct: number;
    vegetationHealthPct: number;
  };
}

export interface SpeciesDefinition {
  id: string;
  index: number;
  commonName: string;
  scientificName: string;
  classification: string;
  category: SpeciesCategory;
  trophicLevel: TrophicLevel;
  habitatId: EcosystemHabitatId;
  secondaryHabitatIds: EcosystemHabitatId[];
  modelArchetype: SpeciesModelArchetype;
  visualPalette: {
    primaryHex: string;
    accentHex: string;
    emissiveHex: string;
    scaleRange: [number, number];
  };
  diet: string;
  preyCategories: SpeciesCategory[];
  activityCycle: ActivityCycle;
  behaviorProfile: BehaviorProfile;
  temperament: SpeciesTemperament;
  voraxisAffinity: VoraxisAffinity;
  initialPopulation: number;
  carryingCapacity: number;
  reproductionRate: number; // annual/cycle scalar
  lifespanDays: number;
  environmentalTolerance: EnvironmentalTolerance;
  rarity: SpeciesRarity;
  ecologicalRole: string;
  nestingNotes: string;
  discoveryHint: string;
  sizeM: number;
}

export const MEGA_HABITATS: readonly HabitatDefinition[] = [
  {
    id: 'abyssal_ocean',
    code: 'H-01',
    name: 'Enormous Abyssal Underground Ocean',
    shortName: 'Abyssal Ocean',
    description:
      'A vast multi-layered subterranean sea beneath the vaulted cavern dome hosting kelp reefs, bioluminescent pelagic shoals, hydrothermal blooms, and colossal filter-feeding giants.',
    features: [
      'Multi-layer pelagic & benthic depth zones',
      'Submerged basalt arches & currents',
      'Giant filter-feeders & migration lanes',
      'Hydrothermal mineral oasis blooms',
    ],
    center: [0, -240, -1620],
    radius: 360,
    isAquatic: true,
    accentColor: '#38bdf8',
    depthRangeM: [0, 740],
    baseEnv: {
      temperatureC: 7.4,
      waterQualityPct: 92,
      waterDepthM: 580,
      oxygenPct: 84,
      humidityPct: 96,
      atmosphericStabilityPct: 88,
      geothermalActivityPct: 26,
      lightIntensityPct: 24,
      vegetationHealthPct: 88,
    },
  },
  {
    id: 'bioluminescent_forest',
    code: 'H-02',
    name: 'Ancient Bioluminescent Forest',
    shortName: 'Biolum Forest',
    description:
      'Sprawling subterranean woodlands of giant glowing cedar-like canopy trees, luminous fungal carpets, canopy gliders, nocturnal stalkers, and rich decomposer beds.',
    features: [
      '150+ giant bioluminescent canopy trees',
      'Mycelial nutrient-recycling floor networks',
      'Canopy browsers & gliding insectivores',
      'Protected root-hollow nesting grounds',
    ],
    center: [-350, -108, -1430],
    radius: 260,
    isAquatic: false,
    accentColor: '#2dd4bf',
    depthRangeM: [0, 45],
    baseEnv: {
      temperatureC: 16.5,
      waterQualityPct: 89,
      waterDepthM: 12,
      oxygenPct: 94,
      humidityPct: 86,
      atmosphericStabilityPct: 91,
      geothermalActivityPct: 18,
      lightIntensityPct: 48,
      vegetationHealthPct: 93,
    },
  },
  {
    id: 'mountain_highlands',
    code: 'H-03',
    name: 'Colossal Mountain Highlands',
    shortName: 'Highlands',
    description:
      'Towering inner mountain ridges, glacial mist valleys, and mineral-rich cliff ledges carved beneath the 650m-span vaulted cavern ceiling, ruled by soaring aerial species.',
    features: [
      'High-altitude cliff roosts & ledges',
      'Deep glacial valley corridors',
      'Soaring raptors & thermal gliders',
      'Ore-vein geological formations',
    ],
    center: [-260, 42, -1980],
    radius: 300,
    isAquatic: false,
    accentColor: '#94a3b8',
    depthRangeM: [0, 20],
    baseEnv: {
      temperatureC: 5.2,
      waterQualityPct: 94,
      waterDepthM: 6,
      oxygenPct: 79,
      humidityPct: 62,
      atmosphericStabilityPct: 82,
      geothermalActivityPct: 14,
      lightIntensityPct: 31,
      vegetationHealthPct: 72,
    },
  },
  {
    id: 'geothermal_zone',
    code: 'H-04',
    name: 'Infernal Geothermal Zone',
    shortName: 'Geothermal Zone',
    description:
      'Dual volcanic magma chambers ringed by mineral chimneys, superheated steam plumes, thermal updrafts, and extremophile life thriving off volcanic chemosynthesis.',
    features: [
      'Active dual magma caldera pools',
      'Sulfur chimney & vent colonies',
      'Heat-tolerant extremophile food web',
      'High-lift thermal updraft columns',
    ],
    center: [260, -162, -1820],
    radius: 230,
    isAquatic: false,
    accentColor: '#f97316',
    depthRangeM: [0, 90],
    baseEnv: {
      temperatureC: 46.8,
      waterQualityPct: 68,
      waterDepthM: 42,
      oxygenPct: 66,
      humidityPct: 78,
      atmosphericStabilityPct: 64,
      geothermalActivityPct: 84,
      lightIntensityPct: 58,
      vegetationHealthPct: 54,
    },
  },
  {
    id: 'crystalline_depths',
    code: 'H-05',
    name: 'Crystalline Depths',
    shortName: 'Crystal Depths',
    description:
      'A shimmering subterranean cathedral of towering natural quartz and sapphire spires framing tranquil mineral pools, rare prism organisms, and piezo-luminescent flora.',
    features: [
      'Colossal faceted quartz & sapphire spires',
      'Mirror-calm mineral cave pools',
      'Unique crystal-symbiotic fauna',
      'Resonant harmonic acoustics',
    ],
    center: [390, -138, -1960],
    radius: 220,
    isAquatic: true,
    accentColor: '#a78bfa',
    depthRangeM: [0, 165],
    baseEnv: {
      temperatureC: 11.4,
      waterQualityPct: 97,
      waterDepthM: 120,
      oxygenPct: 86,
      humidityPct: 82,
      atmosphericStabilityPct: 95,
      geothermalActivityPct: 22,
      lightIntensityPct: 44,
      vegetationHealthPct: 79,
    },
  },
  {
    id: 'sunken_rift_network',
    code: 'H-06',
    name: 'Sunken Rift Network',
    shortName: 'Rift Network',
    description:
      'The glowing underwater cave tunnel and side-grotto labyrinth connecting Deep Lake straight down the cascading waterfall into the Primordial Ocean, sheltering blind troglobites.',
    features: [
      'Visible high-arch cave tunnel portal (Z=-858)',
      'Sloped cascade & glowing crystal guide strips',
      'Blind cave swimmers & crevice hunters',
      'Primary inter-zone migration corridor',
    ],
    center: [-10, -28, -985],
    radius: 170,
    isAquatic: true,
    accentColor: '#22d3ee',
    depthRangeM: [0, 420],
    baseEnv: {
      temperatureC: 9.2,
      waterQualityPct: 87,
      waterDepthM: 310,
      oxygenPct: 81,
      humidityPct: 98,
      atmosphericStabilityPct: 79,
      geothermalActivityPct: 30,
      lightIntensityPct: 19,
      vegetationHealthPct: 68,
    },
  },
  {
    id: 'voraxis_sanctuary',
    code: 'H-07',
    name: 'Voraxis Sanctuary',
    shortName: 'Apex Sanctuary',
    description:
      'The ancient obsidian megalith caldera encircling Voraxis’s nesting ground—guarded by rare apex-aligned symbiotes, fossilized leviathan ribs, and protected breeding chambers.',
    features: [
      'Obsidian megalith caldera & fissure ring',
      'Ancient nesting & breeding vaults',
      'Guardian-aligned rare symbiote species',
      'Balanced Apex territorial aura',
    ],
    center: [-12, -156, -2060],
    radius: 220,
    isAquatic: false,
    accentColor: '#f43f5e',
    depthRangeM: [0, 110],
    baseEnv: {
      temperatureC: 21.8,
      waterQualityPct: 91,
      waterDepthM: 48,
      oxygenPct: 90,
      humidityPct: 74,
      atmosphericStabilityPct: 94,
      geothermalActivityPct: 56,
      lightIntensityPct: 36,
      vegetationHealthPct: 84,
    },
  },
];

export const HABITAT_BY_ID: Record<EcosystemHabitatId, HabitatDefinition> = MEGA_HABITATS.reduce(
  (acc, h) => {
    acc[h.id] = h;
    return acc;
  },
  {} as Record<EcosystemHabitatId, HabitatDefinition>
);

interface SpeciesBlueprint {
  prefix: string;
  latinGenus: string;
  noun: string;
  latinSpecies: string;
  classification: string;
  category: SpeciesCategory;
  trophicLevel: TrophicLevel;
  archetype: SpeciesModelArchetype;
  behavior: BehaviorProfile;
  cycle: ActivityCycle;
  temperament: SpeciesTemperament;
  affinity: VoraxisAffinity;
  diet: string;
  prey: SpeciesCategory[];
  basePop: number;
  cap: number;
  repro: number;
  lifespan: number;
  sizeM: number;
  rarity: SpeciesRarity;
  primaryHex: string;
  accentHex: string;
  emissiveHex: string;
  role: string;
  nesting: string;
  hint: string;
}

const HABITAT_PREFIX: Record<EcosystemHabitatId, { adj: string[]; latin: string }> = {
  abyssal_ocean: { adj: ['Abyssal', 'Pelagic', 'Hadal', 'Trench'], latin: 'abyssalis' },
  bioluminescent_forest: { adj: ['Glowwood', 'Canopy', 'Lumen', 'Sylvan'], latin: 'lucens' },
  mountain_highlands: { adj: ['Glacial', 'Crag', 'Summit', 'Basalt'], latin: 'montis' },
  geothermal_zone: { adj: ['Pyro', 'Caldera', 'Sulfur', 'Cinder'], latin: 'thermus' },
  crystalline_depths: { adj: ['Prism', 'Quartz', 'Sapphire', 'Chime'], latin: 'crystallus' },
  sunken_rift_network: { adj: ['Rift', 'Grotto', 'Cascade', 'Blind'], latin: 'cavernae' },
  voraxis_sanctuary: { adj: ['Apex', 'Sanctum', 'Obsidian', 'Sovereign'], latin: 'voraxis' },
};

// 30 genuinely distinct ecological blueprints × 7 Mega Habitats = 210 unique species!
const BASE_ECOLOGICAL_SLOTS: readonly SpeciesBlueprint[] = [
  // Producers (5)
  {
    prefix: 'Crown', latinGenus: 'Dendrolumen', noun: 'Canopy Fern', latinSpecies: 'frondis',
    classification: 'Vascular Producer', category: 'producer', trophicLevel: 'producer',
    archetype: 'flora_tree', behavior: 'symbiotic_nesting', cycle: 'continuous', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Chemo-phototrophic mineral synthesis', prey: [],
    basePop: 420, cap: 620, repro: 0.16, lifespan: 1800, sizeM: 12.5, rarity: 'common',
    primaryHex: '#0f766e', accentHex: '#2dd4bf', emissiveHex: '#14b8a6',
    role: 'Primary canopy shelter and atmospheric oxygen producer.',
    nesting: 'Forms dense root thickets along elevated damp shelves.',
    hint: 'Scan tall glowing frond clusters across terraces.',
  },
  {
    prefix: 'Veil', latinGenus: 'Thallomare', noun: 'Lumen Kelp', latinSpecies: 'pelagica',
    classification: 'Aquatic Producer', category: 'producer', trophicLevel: 'producer',
    archetype: 'flora_algae', behavior: 'symbiotic_nesting', cycle: 'continuous', temperament: 'calm',
    affinity: 'neutral_deep', diet: 'Dissolved minerals & bioluminescent absorption', prey: [],
    basePop: 680, cap: 950, repro: 0.22, lifespan: 320, sizeM: 8.2, rarity: 'common',
    primaryHex: '#0369a1', accentHex: '#38bdf8', emissiveHex: '#0ea5e9',
    role: 'Base marine meadow feeding grazers and hiding juveniles.',
    nesting: 'Anchored in sandy currents and cool rock basins.',
    hint: 'Follow glowing blue ribbons below the waterline.',
  },
  {
    prefix: 'Spore', latinGenus: 'Mycovallis', noun: 'Lantern Cap', latinSpecies: 'noctua',
    classification: 'Fungal Producer', category: 'producer', trophicLevel: 'producer',
    archetype: 'flora_fungus', behavior: 'decomposing', cycle: 'nocturnal', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Symbiotic mineral & trace organic uptake', prey: [],
    basePop: 510, cap: 760, repro: 0.24, lifespan: 180, sizeM: 2.1, rarity: 'common',
    primaryHex: '#5b21b6', accentHex: '#a78bfa', emissiveHex: '#8b5cf6',
    role: 'Produces ambient cave glow and feeds nocturnal grazers.',
    nesting: 'Clusters around shaded rock overhangs and damp hollows.',
    hint: 'Look for violet glowing clusters along low walls.',
  },
  {
    prefix: 'Shard', latinGenus: 'Lithophyta', noun: 'Refract Moss', latinSpecies: 'vitrea',
    classification: 'Mineral Producer', category: 'producer', trophicLevel: 'producer',
    archetype: 'flora_crystal', behavior: 'thermal_basking', cycle: 'continuous', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Silica ionization & ambient luminescence', prey: [],
    basePop: 340, cap: 510, repro: 0.14, lifespan: 900, sizeM: 3.4, rarity: 'uncommon',
    primaryHex: '#4f46e5', accentHex: '#c4b5fd', emissiveHex: '#818cf8',
    role: 'Stabilizes mineral-rich soil and concentrates trace salts.',
    nesting: 'Grows radially from quartz seams and basalt ledges.',
    hint: 'Inspect sparkling purple-blue fissures with Bio-Sonar.',
  },
  {
    prefix: 'Tidal', latinGenus: 'Chemobacillus', noun: 'Mat Bloom', latinSpecies: 'fontis',
    classification: 'Microbial Producer', category: 'producer', trophicLevel: 'producer',
    archetype: 'microbe_colony', behavior: 'thermal_basking', cycle: 'continuous', temperament: 'calm',
    affinity: 'neutral_deep', diet: 'Hydrogen sulfide & geothermal oxidation', prey: [],
    basePop: 1450, cap: 2200, repro: 0.35, lifespan: 25, sizeM: 0.4, rarity: 'common',
    primaryHex: '#b45309', accentHex: '#fbbf24', emissiveHex: '#f59e0b',
    role: 'Chemosynthetic foundation supporting sunless deep food chains.',
    nesting: 'Carpets wet mineral aprons around vents and seepage beds.',
    hint: 'Visible as shimmering amber-gold sheets near seepage vents.',
  },

  // Decomposers (3)
  {
    prefix: 'Mycelial', latinGenus: 'Necrospora', noun: 'Thread Web', latinSpecies: 'recycla',
    classification: 'Fungal Decomposer', category: 'decomposer', trophicLevel: 'decomposer',
    archetype: 'flora_fungus', behavior: 'decomposing', cycle: 'continuous', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Detritus, fallen flora & carcass nutrients', prey: [],
    basePop: 900, cap: 1350, repro: 0.28, lifespan: 90, sizeM: 0.9, rarity: 'common',
    primaryHex: '#713f12', accentHex: '#eab308', emissiveHex: '#ca8a04',
    role: 'Recycles organic matter straight back into soil nutrients.',
    nesting: 'Spreads across subterranean leaf litter and damp silt.',
    hint: 'Detect subtle warm yellow veins underfoot using Bio-Sonar.',
  },
  {
    prefix: 'Silt', latinGenus: 'Lithobactria', noun: 'Purifier Swarm', latinSpecies: 'pura',
    classification: 'Bacterial Decomposer', category: 'decomposer', trophicLevel: 'decomposer',
    archetype: 'microbe_colony', behavior: 'decomposing', cycle: 'continuous', temperament: 'calm',
    affinity: 'neutral_deep', diet: 'Ammonia, sulfate & decayed biomass', prey: [],
    basePop: 1680, cap: 2600, repro: 0.42, lifespan: 14, sizeM: 0.2, rarity: 'common',
    primaryHex: '#0f766e', accentHex: '#5eead4', emissiveHex: '#2dd4bf',
    role: 'Maintains dissolved oxygen and water quality stability.',
    nesting: 'Suspended clouds over stagnant silt and pool margins.',
    hint: 'Dense turquoise haze near floor sediments indicates high activity.',
  },
  {
    prefix: 'Ash', latinGenus: 'Scavengus', noun: 'Bone Beetle', latinSpecies: 'ossis',
    classification: 'Scavenger Decomposer', category: 'decomposer', trophicLevel: 'decomposer',
    archetype: 'insect_swarm', behavior: 'decomposing', cycle: 'nocturnal', temperament: 'evasive',
    affinity: 'disturbance_flee', diet: 'Organic remains, shed scutes & fungal crust', prey: [],
    basePop: 640, cap: 980, repro: 0.26, lifespan: 110, sizeM: 0.35, rarity: 'common',
    primaryHex: '#44403c', accentHex: '#fb923c', emissiveHex: '#ea580c',
    role: 'Breaks down heavy chitin, bone, and titan shed armor scales.',
    nesting: 'Burrows inside dark stone cracks and fossil rib hollows.',
    hint: 'Swarms scatter briefly when flashlights or engines pass nearby.',
  },

  // Herbivores / Primary Consumers (5)
  {
    prefix: 'Lumen', latinGenus: 'Cervusumbra', noun: 'Moss Stag', latinSpecies: 'silva',
    classification: 'Mammalian Herbivore', category: 'herbivore', trophicLevel: 'primary_consumer',
    archetype: 'quadruped_grazer', behavior: 'grazing', cycle: 'crepuscular', temperament: 'cautious',
    affinity: 'cautious_respect', diet: 'Glowing fronds, moss mats & soft lichen', prey: ['producer'],
    basePop: 88, cap: 145, repro: 0.14, lifespan: 2200, sizeM: 2.6, rarity: 'uncommon',
    primaryHex: '#475569', accentHex: '#5eead4', emissiveHex: '#2dd4bf',
    role: 'Primary terrestrial grazer keeping producer growth balanced.',
    nesting: 'Calves in sheltered fern clearings away from predators.',
    hint: 'Tracks appear near mossy ledges around dawn/dusk cycles.',
  },
  {
    prefix: 'Drift', latinGenus: 'Salpinx', noun: 'Ribbon Shoal', latinSpecies: 'minima',
    classification: 'Pelagic Herbivore', category: 'herbivore', trophicLevel: 'primary_consumer',
    archetype: 'fish_school', behavior: 'schooling', cycle: 'diurnal', temperament: 'evasive',
    affinity: 'disturbance_flee', diet: 'Algal filaments & microbial mats', prey: ['producer'],
    basePop: 540, cap: 860, repro: 0.30, lifespan: 360, sizeM: 0.55, rarity: 'common',
    primaryHex: '#0284c7', accentHex: '#7dd3fc', emissiveHex: '#38bdf8',
    role: 'Forms dense silver-blue baitballs feeding larger hunters.',
    nesting: 'Spawns among shallow kelp blades and tunnel eddies.',
    hint: 'Darting cyan ribbons sweep in unison near lit zones.',
  },
  {
    prefix: 'Chime', latinGenus: 'Vespera', noun: 'Spore Mite', latinSpecies: 'ala',
    classification: 'Arthropod Herbivore', category: 'herbivore', trophicLevel: 'primary_consumer',
    archetype: 'insect_swarm', behavior: 'grazing', cycle: 'nocturnal', temperament: 'evasive',
    affinity: 'disturbance_flee', diet: 'Fungal nectar, pollen & glowing sap', prey: ['producer'],
    basePop: 820, cap: 1300, repro: 0.36, lifespan: 65, sizeM: 0.18, rarity: 'common',
    primaryHex: '#3b0764', accentHex: '#e879f9', emissiveHex: '#d946ef',
    role: 'Pollinates bioluminescent trees and sustains aerial insectivores.',
    nesting: 'Attaches silk cocoons to high bark undersides.',
    hint: 'Follow pulsing magenta sparkles around canopy crowns.',
  },
  {
    prefix: 'Shelf', latinGenus: 'Chelonia', noun: 'Slate Browser', latinSpecies: 'petra',
    classification: 'Armored Herbivore', category: 'herbivore', trophicLevel: 'primary_consumer',
    archetype: 'thermal_crawler', behavior: 'grazing', cycle: 'diurnal', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Mineral moss, crustose lichen & warm algae', prey: ['producer'],
    basePop: 64, cap: 105, repro: 0.11, lifespan: 3800, sizeM: 1.9, rarity: 'uncommon',
    primaryHex: '#57534e', accentHex: '#a3e635', emissiveHex: '#65a30d',
    role: 'Slow, resilient grazer thriving along stony basin margins.',
    nesting: 'Buries leathery eggs in warm mineral gravel pockets.',
    hint: 'Low-profile silhouettes hugging warm rocks near pools.',
  },
  {
    prefix: 'Halo', latinGenus: 'Aureliax', noun: 'Bell Drifter', latinSpecies: 'serena',
    classification: 'Gelatinous Grazer', category: 'herbivore', trophicLevel: 'primary_consumer',
    archetype: 'jelly_drifter', behavior: 'filter_feeding', cycle: 'continuous', temperament: 'calm',
    affinity: 'neutral_deep', diet: 'Planktonic producers & microbial blooms', prey: ['producer'],
    basePop: 210, cap: 340, repro: 0.21, lifespan: 540, sizeM: 1.8, rarity: 'common',
    primaryHex: '#06b6d4', accentHex: '#a5f3fc', emissiveHex: '#22d3ee',
    role: 'Translucent bio-indicator sensitive to water quality shifts.',
    nesting: 'Buds polyp colonies along quiet sheltered cave overhangs.',
    hint: 'Softly pulsing cyan domes drift gently at mid-depths.',
  },

  // Omnivores (3)
  {
    prefix: 'Bristle', latinGenus: 'Omnitherium', noun: 'Crag Forager', latinSpecies: 'rupis',
    classification: 'Terrestrial Omnivore', category: 'omnivore', trophicLevel: 'secondary_consumer',
    archetype: 'quadruped_grazer', behavior: 'migrating', cycle: 'crepuscular', temperament: 'cautious',
    affinity: 'cautious_respect', diet: 'Tubers, fungi, beetles & carrion', prey: ['producer', 'decomposer', 'herbivore'],
    basePop: 52, cap: 88, repro: 0.14, lifespan: 1950, sizeM: 1.6, rarity: 'common',
    primaryHex: '#78350f', accentHex: '#fdba74', emissiveHex: '#f97316',
    role: 'Bridges forest floor litter and mid-tier consumer balance.',
    nesting: 'Dwells inside lined stone burrows beneath giant roots.',
    hint: 'Moves in small family bands between foraging terraces.',
  },
  {
    prefix: 'Opal', latinGenus: 'Cambarus', noun: 'Pool Skimmer', latinSpecies: 'clarus',
    classification: 'Crustacean Omnivore', category: 'omnivore', trophicLevel: 'secondary_consumer',
    archetype: 'thermal_crawler', behavior: 'burrowing', cycle: 'nocturnal', temperament: 'cautious',
    affinity: 'neutral_deep', diet: 'Algae films, detritus & small fry', prey: ['producer', 'decomposer', 'herbivore'],
    basePop: 145, cap: 230, repro: 0.22, lifespan: 720, sizeM: 0.9, rarity: 'uncommon',
    primaryHex: '#0891b2', accentHex: '#f472b6', emissiveHex: '#ec4899',
    role: 'Aerates benthic mud and regulates larval populations.',
    nesting: 'Carves paired silt burrows under submerged boulders.',
    hint: 'Scuttles sideways along lit pool shelves at night.',
  },
  {
    prefix: 'Echo', latinGenus: 'Chiroptera', noun: 'Mist Pipistrelle', latinSpecies: 'sonus',
    classification: 'Aerial Omnivore', category: 'omnivore', trophicLevel: 'secondary_consumer',
    archetype: 'aerial_glider', behavior: 'soaring_patrol', cycle: 'nocturnal', temperament: 'evasive',
    affinity: 'disturbance_flee', diet: 'Glowing spore-mites, fungal fruit & nectar', prey: ['producer', 'herbivore'],
    basePop: 195, cap: 310, repro: 0.20, lifespan: 980, sizeM: 1.1, rarity: 'common',
    primaryHex: '#334155', accentHex: '#38bdf8', emissiveHex: '#0ea5e9',
    role: 'Spreads canopy seeds while keeping insect swarms in check.',
    nesting: 'Roosts in tightly packed stalactite ceiling fissures.',
    hint: 'Faint ultrasonic blips sweep near upper cavern domes.',
  },

  // Small & Medium Predators (3)
  {
    prefix: 'Viper', latinGenus: 'Ichthyovenator', noun: 'Dart Hunter', latinSpecies: 'acutus',
    classification: 'Aquatic Hunter', category: 'small_predator', trophicLevel: 'secondary_consumer',
    archetype: 'fish_school', behavior: 'ambush_hunting', cycle: 'crepuscular', temperament: 'territorial',
    affinity: 'cautious_respect', diet: 'Ribbon shoals, fry & swimming invertebrates', prey: ['herbivore', 'cave_dweller'],
    basePop: 72, cap: 120, repro: 0.16, lifespan: 850, sizeM: 1.4, rarity: 'common',
    primaryHex: '#1e3a8a', accentHex: '#fb7185', emissiveHex: '#f43f5e',
    role: 'Agile pack hunter pruning fast schooling populations.',
    nesting: 'Defends narrow rocky crevices during brooding season.',
    hint: 'Sudden bursts of red eye-glint dart past baitballs.',
  },
  {
    prefix: 'Stalker', latinGenus: 'Felimorpha', noun: 'Shadow Lynx', latinSpecies: 'tenebra',
    classification: 'Terrestrial Predator', category: 'small_predator', trophicLevel: 'secondary_consumer',
    archetype: 'quadruped_predator', behavior: 'ambush_hunting', cycle: 'nocturnal', temperament: 'territorial',
    affinity: 'cautious_respect', diet: 'Grazers, foragers & roosting cave fauna', prey: ['herbivore', 'omnivore'],
    basePop: 34, cap: 58, repro: 0.12, lifespan: 2600, sizeM: 2.2, rarity: 'uncommon',
    primaryHex: '#1f2937', accentHex: '#f59e0b', emissiveHex: '#d97706',
    role: 'Checks herbivore overgrazing across ridges and forest floors.',
    nesting: 'Dens inside dry basalt clefts overlooking game trails.',
    hint: 'Silent crouching posture visible on Bio-Sonar scans.',
  },
  {
    prefix: 'Lance', latinGenus: 'Scolopendra', noun: 'Thermal Fang', latinSpecies: 'ignis',
    classification: 'Arthropod Predator', category: 'small_predator', trophicLevel: 'secondary_consumer',
    archetype: 'thermal_crawler', behavior: 'ambush_hunting', cycle: 'nocturnal', temperament: 'territorial',
    affinity: 'disturbance_flee', diet: 'Beetles, blind crawlers & smaller omnivores', prey: ['decomposer', 'herbivore', 'cave_dweller'],
    basePop: 48, cap: 82, repro: 0.17, lifespan: 680, sizeM: 1.5, rarity: 'uncommon',
    primaryHex: '#7f1d1d', accentHex: '#fb923c', emissiveHex: '#f97316',
    role: 'Fast ambush predator controlling subterranean arthropod swarms.',
    nesting: 'Coils inside heated vent cracks between hunts.',
    hint: 'Faint thermal heat trails radiate across dark volcanic rock.',
  },

  // Large Predators (2)
  {
    prefix: 'Sable', latinGenus: 'Dracotyrannis', noun: 'Ravine Maw', latinSpecies: 'ferox',
    classification: 'Apex Sub-Predator', category: 'large_predator', trophicLevel: 'tertiary_consumer',
    archetype: 'quadruped_predator', behavior: 'ambush_hunting', cycle: 'crepuscular', temperament: 'territorial',
    affinity: 'cautious_respect', diet: 'Stags, armored browsers & smaller carnivores', prey: ['herbivore', 'omnivore', 'small_predator'],
    basePop: 12, cap: 22, repro: 0.08, lifespan: 5400, sizeM: 8.6, rarity: 'rare',
    primaryHex: '#1c1917', accentHex: '#ef4444', emissiveHex: '#dc2626',
    role: 'Tertiary terrestrial predator strictly subordinated to Voraxis.',
    nesting: 'Claims wide canyon loops well outside Voraxis’s core ring.',
    hint: 'Heavy seismic footfalls register near deep valley saddles.',
  },
  {
    prefix: 'Abyss', latinGenus: 'Charcharias', noun: 'Fang Leviathan', latinSpecies: 'profundi',
    classification: 'Marine Tertiary Predator', category: 'large_predator', trophicLevel: 'tertiary_consumer',
    archetype: 'deep_hunter', behavior: 'ambush_hunting', cycle: 'continuous', temperament: 'territorial',
    affinity: 'cautious_respect', diet: 'Aquatic hunters, large fish & weak juveniles', prey: ['herbivore', 'small_predator', 'cave_dweller'],
    basePop: 10, cap: 18, repro: 0.07, lifespan: 7200, sizeM: 14.2, rarity: 'rare',
    primaryHex: '#0f172a', accentHex: '#06b6d4', emissiveHex: '#ef4444',
    role: 'Deep-water apex stalker regulating mid-ocean megafauna.',
    nesting: 'Patrols deep basalt arches below the halocline layer.',
    hint: 'Sharp dorsal echo pulses show up clearly under submarine sonar.',
  },

  // Aquatic Giants (2)
  {
    prefix: 'Grand', latinGenus: 'Balaenumbra', noun: 'Aether Whale', latinSpecies: 'gigans',
    classification: 'Filter-Feeding Giant', category: 'aquatic_giant', trophicLevel: 'primary_consumer',
    archetype: 'leviathan_filter', behavior: 'filter_feeding', cycle: 'continuous', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Dense plankton, microbial blooms & jelly clouds', prey: ['producer', 'herbivore'],
    basePop: 8, cap: 14, repro: 0.06, lifespan: 18000, sizeM: 38.0, rarity: 'rare',
    primaryHex: '#1e293b', accentHex: '#38bdf8', emissiveHex: '#0ea5e9',
    role: 'Moves massive nutrient plumes vertically across ocean layers.',
    nesting: 'Slowly calves along tranquil subterranean cove basins.',
    hint: 'Low harmonic songs carry across the entire underground ocean.',
  },
  {
    prefix: 'Titan', latinGenus: 'Mantaumbra', noun: 'Abyss Manta', latinSpecies: 'regia',
    classification: 'Pelagic Gentle Giant', category: 'aquatic_giant', trophicLevel: 'secondary_consumer',
    archetype: 'leviathan_filter', behavior: 'migrating', cycle: 'diurnal', temperament: 'calm',
    affinity: 'sanctuary_calm', diet: 'Tiny shoals, drifting larvae & nutrient clouds', prey: ['producer', 'herbivore'],
    basePop: 14, cap: 24, repro: 0.09, lifespan: 11000, sizeM: 22.0, rarity: 'uncommon',
    primaryHex: '#1e3a5f', accentHex: '#67e8f9', emissiveHex: '#22d3ee',
    role: 'Migrates between crystal pools and ocean trenches mixing currents.',
    nesting: 'Glides peacefully above mineral shelves in loose pods.',
    hint: 'Graceful wide wingspans cast cyan ripples beneath the surface.',
  },

  // Aerial Creatures (2)
  {
    prefix: 'Vault', latinGenus: 'Pteroarcus', noun: 'Therm Glider', latinSpecies: 'altus',
    classification: 'Cavern Aerial Glider', category: 'aerial', trophicLevel: 'secondary_consumer',
    archetype: 'aerial_glider', behavior: 'soaring_patrol', cycle: 'diurnal', temperament: 'cautious',
    affinity: 'cautious_respect', diet: 'Aerial insects, spores & small gliding fish', prey: ['herbivore', 'omnivore'],
    basePop: 28, cap: 48, repro: 0.14, lifespan: 3200, sizeM: 9.5, rarity: 'uncommon',
    primaryHex: '#334155', accentHex: '#60a5fa', emissiveHex: '#38bdf8',
    role: 'Rides magma thermal updrafts beneath the 650m dome ceiling.',
    nesting: 'Clutches eggs along unreachable highland rock pinnacles.',
    hint: 'Watch for circling silhouettes high above geothermal vents.',
  },
  {
    prefix: 'Gale', latinGenus: 'Falcothrax', noun: 'Dome Raptor', latinSpecies: 'celox',
    classification: 'Aerial Tertiary Hunter', category: 'aerial', trophicLevel: 'tertiary_consumer',
    archetype: 'aerial_raptor', behavior: 'soaring_patrol', cycle: 'crepuscular', temperament: 'territorial',
    affinity: 'disturbance_flee', diet: 'Gliders, cliff grazers & leaping aquatic prey', prey: ['herbivore', 'omnivore', 'aerial'],
    basePop: 11, cap: 20, repro: 0.08, lifespan: 4400, sizeM: 12.8, rarity: 'rare',
    primaryHex: '#27272a', accentHex: '#f59e0b', emissiveHex: '#f97316',
    role: 'Premier aerial hunter beneath Voraxis’s airspace ceiling.',
    nesting: 'Builds braided bone-and-moss eyries inside high vaults.',
    hint: 'Rapid diving shrieks echo before strikes along canyon walls.',
  },

  // Cave-Dwelling Organisms (2)
  {
    prefix: 'Pale', latinGenus: 'Proteus', noun: 'Blind Newt', latinSpecies: 'caecus',
    classification: 'Troglobite Amphibian', category: 'cave_dweller', trophicLevel: 'secondary_consumer',
    archetype: 'cave_blind', behavior: 'burrowing', cycle: 'continuous', temperament: 'evasive',
    affinity: 'neutral_deep', diet: 'Blind crustaceans, larvae & mineral biofilms', prey: ['decomposer', 'herbivore'],
    basePop: 115, cap: 190, repro: 0.16, lifespan: 2900, sizeM: 0.85, rarity: 'uncommon',
    primaryHex: '#e2e8f0', accentHex: '#f472b6', emissiveHex: '#fbcfe8',
    role: 'Ultra-sensitive indicator of subterranean water purity.',
    nesting: 'Lays translucent eggs deep inside dark tunnel alcoves.',
    hint: 'Ghost-white slender forms hover motionlessly beside walls.',
  },
  {
    prefix: 'Echo', latinGenus: 'Astyanax', noun: 'Rift Tetra', latinSpecies: 'silens',
    classification: 'Blind Cave Fish', category: 'cave_dweller', trophicLevel: 'primary_consumer',
    archetype: 'cave_blind', behavior: 'schooling', cycle: 'continuous', temperament: 'evasive',
    affinity: 'disturbance_flee', diet: 'Microbial slimes, shed spores & detritus', prey: ['producer', 'decomposer'],
    basePop: 310, cap: 490, repro: 0.25, lifespan: 480, sizeM: 0.32, rarity: 'common',
    primaryHex: '#cbd5e1', accentHex: '#67e8f9', emissiveHex: '#22d3ee',
    role: 'Primary schooling biomass linking cave tunnels to the ocean.',
    nesting: 'Synchronized spawning driven by waterfall flow surges.',
    hint: 'Shimmers silver in submarine headlights inside the tunnel.',
  },

  // Rare & Undiscovered Species (3)
  {
    prefix: 'Prism', latinGenus: 'Vitreus', noun: 'Aurora Drifter', latinSpecies: 'aetheris',
    classification: 'Rare Bio-Harmonic Entity', category: 'rare_undiscovered', trophicLevel: 'primary_consumer',
    archetype: 'crystal_drifter', behavior: 'soaring_patrol', cycle: 'nocturnal', temperament: 'calm',
    affinity: 'guardian_symbiote', diet: 'Refracted crystal resonance & spore ions', prey: ['producer'],
    basePop: 16, cap: 28, repro: 0.07, lifespan: 6200, sizeM: 4.2, rarity: 'rare',
    primaryHex: '#6366f1', accentHex: '#e0e7ff', emissiveHex: '#a78bfa',
    role: 'Rare crystalline organism amplifying bioluminescent pollination.',
    nesting: 'Hovers silently within pristine quartz resonance arches.',
    hint: 'Requires deep cavern exploration with Bio-Sonar Vision [N].',
  },
  {
    prefix: 'Sovereign', latinGenus: 'Voraximorpha', noun: 'Scute Warden', latinSpecies: 'custos',
    classification: 'Guardian-Aligned Symbiote', category: 'rare_undiscovered', trophicLevel: 'secondary_consumer',
    archetype: 'sanctuary_symbiote', behavior: 'symbiotic_nesting', cycle: 'continuous', temperament: 'apex_aligned',
    affinity: 'guardian_symbiote', diet: 'Voraxis bio-crust parasites & mineral residue', prey: ['decomposer'],
    basePop: 18, cap: 30, repro: 0.08, lifespan: 9600, sizeM: 5.5, rarity: 'rare',
    primaryHex: '#3f1d2e', accentHex: '#fb7185', emissiveHex: '#f43f5e',
    role: 'Symbiotically cleans Voraxis’s osteoderms and guards the nest.',
    nesting: 'Circles peacefully around obsidian megalith rings.',
    hint: 'Rare crimson-haloed escorts orbit Voraxis Sanctuary.',
  },
  {
    prefix: 'Mythic', latinGenus: 'Anomalocaris', noun: 'Chasm Phantom', latinSpecies: 'incognita',
    classification: 'Cryptic Undiscovered Apex-Link', category: 'rare_undiscovered', trophicLevel: 'tertiary_consumer',
    archetype: 'deep_hunter', behavior: 'migrating', cycle: 'nocturnal', temperament: 'cautious',
    affinity: 'guardian_symbiote', diet: 'Bioluminescent specialists & abyssal drifters', prey: ['cave_dweller', 'small_predator', 'rare_undiscovered'],
    basePop: 4, cap: 9, repro: 0.04, lifespan: 22000, sizeM: 26.0, rarity: 'mythic_undiscovered',
    primaryHex: '#090d16', accentHex: '#38bdf8', emissiveHex: '#f43f5e',
    role: 'Elusive keystone relic proving unbroken Primordial evolution.',
    nesting: 'Unknown—suspected deep beneath magma-ocean fault seams.',
    hint: 'Detectable only by scanning directly inside its home sector.',
  },
];

function buildCatalog(): SpeciesDefinition[] {
  const out: SpeciesDefinition[] = [];
  let idx = 1;

  for (let hIdx = 0; hIdx < MEGA_HABITATS.length; hIdx++) {
    const hab = MEGA_HABITATS[hIdx];
    const hPref = HABITAT_PREFIX[hab.id];
    const nextHab = MEGA_HABITATS[(hIdx + 1) % MEGA_HABITATS.length].id;
    const prevHab = MEGA_HABITATS[(hIdx + MEGA_HABITATS.length - 1) % MEGA_HABITATS.length].id;

    for (let sIdx = 0; sIdx < BASE_ECOLOGICAL_SLOTS.length; sIdx++) {
      const slot = BASE_ECOLOGICAL_SLOTS[sIdx];
      const adj = hPref.adj[(sIdx + hIdx) % hPref.adj.length];
      // Ensure every species across all 210 entries has a genuinely unique commonName and scientificName
      const commonName = `${adj} ${slot.prefix} ${slot.noun}`;
      const scientificName = `${slot.latinGenus} ${hPref.latin}-${slot.latinSpecies}`;
      const id = `sp_${hab.id}_${String(sIdx + 1).padStart(2, '0')}`;

      // Scale tolerances around the habitat's real baseline so environmental shifts genuinely matter!
      const env = hab.baseEnv;
      const isThermal = hab.id === 'geothermal_zone';
      const isCold = hab.id === 'mountain_highlands' || hab.id === 'abyssal_ocean';
      const tolSpread = slot.rarity === 'mythic_undiscovered' ? 8 : slot.category === 'decomposer' ? 22 : 14;

      const secondaryHabitatIds: EcosystemHabitatId[] =
        slot.behavior === 'migrating' || slot.category === 'aerial' || slot.category === 'aquatic_giant'
          ? [nextHab, prevHab]
          : slot.category === 'cave_dweller'
          ? ['sunken_rift_network']
          : [nextHab];

      const popJitter = 0.84 + (((hIdx * 17 + sIdx * 11) % 35) / 100);
      const cap = Math.max(6, Math.round(slot.cap * (hab.id === 'voraxis_sanctuary' ? 0.85 : 1.0)));
      const initialPopulation = Math.max(2, Math.min(cap, Math.round(slot.basePop * popJitter)));

      out.push({
        id,
        index: idx++,
        commonName,
        scientificName,
        classification: slot.classification,
        category: slot.category,
        trophicLevel: slot.trophicLevel,
        habitatId: hab.id,
        secondaryHabitatIds: Array.from(new Set(secondaryHabitatIds.filter((x) => x !== hab.id))),
        modelArchetype: slot.archetype,
        visualPalette: {
          primaryHex: slot.primaryHex,
          accentHex: hab.accentColor,
          emissiveHex: sIdx % 3 === 0 ? hab.accentColor : slot.emissiveHex,
          scaleRange: [
            Number((slot.sizeM * 0.82).toFixed(2)),
            Number((slot.sizeM * 1.18).toFixed(2)),
          ],
        },
        diet: slot.diet,
        preyCategories: [...slot.prey],
        activityCycle: slot.cycle,
        behaviorProfile: slot.behavior,
        temperament: hab.id === 'voraxis_sanctuary' && slot.temperament !== 'evasive' ? 'apex_aligned' : slot.temperament,
        voraxisAffinity:
          hab.id === 'voraxis_sanctuary'
            ? slot.affinity === 'disturbance_flee'
              ? 'cautious_respect'
              : 'guardian_symbiote'
            : slot.affinity,
        initialPopulation,
        carryingCapacity: cap,
        reproductionRate: slot.repro,
        lifespanDays: slot.lifespan,
        environmentalTolerance: {
          tempMinC: Number((env.temperatureC - tolSpread).toFixed(1)),
          tempMaxC: Number((env.temperatureC + tolSpread + (isThermal ? 8 : 0)).toFixed(1)),
          oxygenMinPct: Math.max(25, Math.round(env.oxygenPct - (isThermal ? 28 : 24))),
          waterQualityMinPct: Math.max(30, Math.round(env.waterQualityPct - (hab.isAquatic ? 24 : 35))),
          lightPref: isThermal ? 'thermal' : isCold ? 'dark' : slot.category === 'producer' ? 'biolum' : 'dim',
          geothermalAffinity: isThermal ? 0.92 : hab.id === 'voraxis_sanctuary' ? 0.62 : 0.24,
        },
        rarity: slot.rarity,
        ecologicalRole: slot.role,
        nestingNotes: slot.nesting,
        discoveryHint: `${hab.shortName}: ${slot.hint}`,
        sizeM: slot.sizeM,
      });
    }
  }

  return out;
}

export const PRIMORDIAL_SPECIES_CATALOG: readonly SpeciesDefinition[] = buildCatalog();

export const SPECIES_BY_ID: Record<string, SpeciesDefinition> = PRIMORDIAL_SPECIES_CATALOG.reduce(
  (acc, sp) => {
    acc[sp.id] = sp;
    return acc;
  },
  {} as Record<string, SpeciesDefinition>
);

export const SPECIES_COUNT_BY_HABITAT: Record<EcosystemHabitatId, number> = MEGA_HABITATS.reduce(
  (acc, h) => {
    acc[h.id] = PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.habitatId === h.id).length;
    return acc;
  },
  {} as Record<EcosystemHabitatId, number>
);
