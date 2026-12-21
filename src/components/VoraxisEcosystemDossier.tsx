import React, { useMemo, useState } from 'react';
import {
  Activity,
  Compass,
  Database,
  Eye,
  Flame,
  GitBranch,
  Layers,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Thermometer,
  TrendingUp,
} from 'lucide-react';
import type { DamTelemetry } from '../game/types';
import type { TabletAction } from './DamTabletModal';
import {
  HABITAT_BY_ID,
  MEGA_HABITATS,
  PRIMORDIAL_SPECIES_CATALOG,
  SPECIES_BY_ID,
  type EcosystemHabitatId,
  type SpeciesCategory,
  type SpeciesDefinition,
  type TrophicLevel,
} from '../game/primordialSpeciesCatalog';
import type {
  EcosystemTelemetrySnapshot,
  WildlifeVoraxisResponse,
} from '../game/primordialEcosystemSim';
import { VORAXIS_ABILITY_CATALOG } from '../game/voraxisTitan';

type DossierTabId =
  | 'overview'
  | 'habitats'
  | 'species'
  | 'food_web'
  | 'territory'
  | 'environment'
  | 'evolution'
  | 'archive';

interface VoraxisEcosystemDossierProps {
  telemetry: DamTelemetry;
  onAction: (action: TabletAction, targetIdx?: number, extraValue?: number | string) => void;
  onClose: () => void;
}

const DOSSIER_TABS: Array<{ id: DossierTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: Layers },
  { id: 'habitats', label: 'Habitats (7)', icon: MapPin },
  { id: 'species', label: 'Species (210)', icon: Database },
  { id: 'food_web', label: 'Food Web', icon: GitBranch },
  { id: 'territory', label: 'Voraxis Territory', icon: Shield },
  { id: 'environment', label: 'Environment', icon: Thermometer },
  { id: 'evolution', label: 'Evolution', icon: TrendingUp },
  { id: 'archive', label: 'Archive', icon: Activity },
];

const CATEGORY_LABELS: Record<SpeciesCategory | 'all', string> = {
  all: 'All Categories',
  producer: 'Producers & Flora',
  decomposer: 'Decomposers & Microbes',
  herbivore: 'Herbivores',
  omnivore: 'Omnivores',
  small_predator: 'Small/Med Predators',
  large_predator: 'Large Predators',
  aquatic_giant: 'Aquatic Giants',
  aerial: 'Aerial Fauna',
  cave_dweller: 'Cave Dwellers',
  rare_undiscovered: 'Rare & Cryptic',
};

const RESPONSE_META: Record<WildlifeVoraxisResponse, { label: string; color: string }> = {
  calm_protected: { label: 'Calm (Protected)', color: 'text-emerald-300' },
  cautious_watch: { label: 'Cautious Watch', color: 'text-amber-300' },
  fleeing_disturbance: { label: 'Fleeing Disturbance', color: 'text-rose-300' },
  dormant_hold: { label: 'Dormant Hold', color: 'text-slate-300' },
  normal_foraging: { label: 'Normal Foraging', color: 'text-sky-300' },
};

const ABILITY_DESC_BY_ID: Record<string, string> = VORAXIS_ABILITY_CATALOG.reduce(
  (acc, a) => {
    acc[a.id] = a.description;
    return acc;
  },
  {} as Record<string, string>
);

const ABILITY_CATEGORY_BY_ID: Record<string, string> = {
  ABYSSAL_PRESSURE_CONTROL: 'Control',
  PREDATOR_SONAR: 'Acoustic',
  HYDROKINETIC_SURGE: 'Mobility',
  ABYSSAL_REGENERATION: 'Defense',
  TITAN_STRENGTH: 'Offense',
  ADAPTIVE_BIO_ARMOUR: 'Defense',
  SEISMIC_ROAR: 'Acoustic',
  PREDATORY_EVOLUTION: 'Evolution',
  NULL_CORE_PULSE: 'Offense',
  THERMAL_OVERLOAD: 'Offense',
  CATACLYSM_MAELSTROM: 'Cataclysm',
  APEX_DOMAIN: 'Territory',
};

function buildFallbackSnapshot(): EcosystemTelemetrySnapshot {
  const habEnvs = MEGA_HABITATS.map((h) => {
    const spList = PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.habitatId === h.id);
    return {
      id: h.id,
      code: h.code,
      name: h.name,
      shortName: h.shortName,
      speciesCount: spList.length,
      discoveredCount: spList.filter((s) => s.habitatId === 'sunken_rift_network' && s.rarity === 'common').length,
      totalPopulation: spList.reduce((acc, s) => acc + s.initialPopulation, 0),
      carryingCapacity: spList.reduce((acc, s) => acc + s.carryingCapacity, 0),
      env: {
        habitatId: h.id,
        ...h.baseEnv,
        biologicalActivityPct: 78,
        nutrientPoolPct: 76,
        voraxisInfluencePct: h.id === 'voraxis_sanctuary' ? 96 : 28,
        wildlifeResponse: (h.id === 'voraxis_sanctuary' ? 'calm_protected' : 'normal_foraging') as WildlifeVoraxisResponse,
        activeDisturbance: null,
        disturbanceTimerSec: 0,
        migrationActivityPct: 18,
        nestingSuccessPct: 84,
      },
    };
  });
  const speciesStates: EcosystemTelemetrySnapshot['speciesStates'] = {};
  for (const sp of PRIMORDIAL_SPECIES_CATALOG) {
    speciesStates[sp.id] = {
      id: sp.id,
      population: sp.initialPopulation,
      growthRatePct: 0,
      healthPct: 92,
      stressPct: 6,
      migrationFlux: 0,
      discovered: sp.habitatId === 'sunken_rift_network' && sp.rarity === 'common' && sp.category !== 'rare_undiscovered',
      discoveredAtSec: null,
      observations: 0,
      voraxisResponse: sp.habitatId === 'voraxis_sanctuary' ? 'calm_protected' : 'normal_foraging',
      lodTier: 'distant_statistical',
      activeBehavior: sp.behaviorProfile,
    };
  }
  const trophicLevels: Array<{ level: TrophicLevel; label: string }> = [
    { level: 'producer', label: 'Producers' },
    { level: 'primary_consumer', label: 'Primary Consumers' },
    { level: 'secondary_consumer', label: 'Secondary Consumers' },
    { level: 'tertiary_consumer', label: 'Tertiary Consumers' },
    { level: 'decomposer', label: 'Decomposers' },
  ];
  return {
    simTimeSec: 0,
    totalSpecies: PRIMORDIAL_SPECIES_CATALOG.length,
    discoveredSpecies: Object.values(speciesStates).filter((s) => s.discovered).length,
    undiscoveredSpecies: PRIMORDIAL_SPECIES_CATALOG.length - Object.values(speciesStates).filter((s) => s.discovered).length,
    totalLivingPopulation: Object.values(speciesStates).reduce((a, s) => a + s.population, 0),
    activeHabitats: 7,
    ecosystemStabilityPct: 86,
    environmentalHealthPct: 84,
    biologicalActivityPct: 78,
    nutrientCyclePct: 76,
    lodCounts: { nearbyFull: 0, midSimplified: 0, distantStatistical: PRIMORDIAL_SPECIES_CATALOG.length },
    voraxisAura: {
      influenceRadiusM: 320,
      sanctuaryCalmPct: 94,
      disturbanceIntensityPct: 0,
      activeAbilityTrigger: null,
      chernobogLinkActive: false,
    },
    habitats: habEnvs,
    trophicSummary: trophicLevels.map(({ level, label }) => {
      const list = PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.trophicLevel === level);
      return {
        level,
        label,
        speciesCount: list.length,
        totalPopulation: list.reduce((a, s) => a + s.initialPopulation, 0),
        avgHealthPct: 92,
        avgStressPct: 6,
        topSpeciesIds: list.slice(0, 4).map((s) => s.id),
      };
    }),
    speciesStates,
    history: [
      {
        timeSec: 0,
        totalPopulation: Object.values(speciesStates).reduce((a, s) => a + s.population, 0),
        producersPop: PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.trophicLevel === 'producer').reduce((a, s) => a + s.initialPopulation, 0),
        primaryPop: PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.trophicLevel === 'primary_consumer').reduce((a, s) => a + s.initialPopulation, 0),
        secondaryPop: PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.trophicLevel === 'secondary_consumer').reduce((a, s) => a + s.initialPopulation, 0),
        tertiaryPop: PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.trophicLevel === 'tertiary_consumer').reduce((a, s) => a + s.initialPopulation, 0),
        decomposersPop: PRIMORDIAL_SPECIES_CATALOG.filter((s) => s.trophicLevel === 'decomposer').reduce((a, s) => a + s.initialPopulation, 0),
        stabilityPct: 86,
        envHealthPct: 84,
        discoveredCount: Object.values(speciesStates).filter((s) => s.discovered).length,
      },
    ],
    logs: [],
  };
}

/** Deterministic SVG 3D-style hologram preview matching each species archetype & real palette. */
const SpeciesHologramPreview: React.FC<{ species: SpeciesDefinition }> = ({ species }) => {
  const { primaryHex, accentHex, emissiveHex } = species.visualPalette;
  const arch = species.modelArchetype;

  return (
    <div className="relative w-full h-44 rounded-lg bg-[#050b12] border border-cyan-500/30 overflow-hidden flex items-center justify-center">
      <svg viewBox="0 0 260 150" className="w-full h-full" role="img" aria-label={`${species.commonName} morphological preview`}>
        <defs>
          <radialGradient id={`halo_${species.id}`} cx="50%" cy="50%" r="48%">
            <stop offset="0%" stopColor={emissiveHex} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#050b12" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="260" height="150" fill={`url(#halo_${species.id})`} />
        {/* Wireframe telemetry horizon grid */}
        <g stroke="#0ea5e9" strokeOpacity="0.16" strokeWidth="1">
          <ellipse cx="130" cy="116" rx="92" ry="18" fill="none" />
          <ellipse cx="130" cy="116" rx="58" ry="10" fill="none" />
          <line x1="38" y1="116" x2="222" y2="116" />
          <line x1="130" y1="18" x2="130" y2="132" strokeDasharray="3 4" />
        </g>

        {(arch === 'flora_tree' || arch === 'flora_fungus' || arch === 'flora_algae') && (
          <g transform="translate(130, 114)">
            <path d="M-8 0 Q-4 -36 -2 -62 L2 -62 Q5 -36 8 0 Z" fill={primaryHex} stroke={accentHex} strokeWidth="1.2" />
            {arch === 'flora_tree' && (
              <>
                <ellipse cx="0" cy="-64" rx="44" ry="17" fill={primaryHex} fillOpacity="0.88" stroke={accentHex} strokeWidth="1.5" />
                <ellipse cx="-18" cy="-54" rx="22" ry="10" fill={emissiveHex} fillOpacity="0.65" />
                <ellipse cx="22" cy="-52" rx="20" ry="9" fill={emissiveHex} fillOpacity="0.6" />
              </>
            )}
            {arch === 'flora_fungus' && (
              <>
                <path d="M-38 -52 Q0 -96 38 -52 Q0 -40 -38 -52 Z" fill={primaryHex} stroke={accentHex} strokeWidth="1.5" />
                <circle cx="-12" cy="-64" r="3" fill={emissiveHex} />
                <circle cx="14" cy="-60" r="2.6" fill={emissiveHex} />
                <circle cx="2" cy="-72" r="2.2" fill="#ffffff" fillOpacity="0.85" />
              </>
            )}
            {arch === 'flora_algae' && (
              <>
                <path d="M-14 0 Q-28 -36 -10 -74 Q-4 -40 -8 0 Z" fill={accentHex} fillOpacity="0.72" />
                <path d="M12 0 Q28 -44 12 -82 Q6 -42 6 0 Z" fill={emissiveHex} fillOpacity="0.8" />
                <path d="M0 0 Q10 -48 -4 -88 Q-12 -46 -4 0 Z" fill={primaryHex} stroke={accentHex} strokeWidth="1" />
              </>
            )}
          </g>
        )}

        {(arch === 'flora_crystal' || arch === 'crystal_drifter') && (
          <g transform="translate(130, 74)">
            <polygon points="0,-48 16,-8 0,44 -16,-8" fill={primaryHex} stroke={accentHex} strokeWidth="1.6" fillOpacity="0.85" />
            <polygon points="-28,-22 -14,-2 -24,28 -36,4" fill={emissiveHex} stroke="#e0e7ff" strokeWidth="1" fillOpacity="0.7" />
            <polygon points="28,-22 36,4 24,28 14,-2" fill={emissiveHex} stroke="#e0e7ff" strokeWidth="1" fillOpacity="0.7" />
          </g>
        )}

        {(arch === 'microbe_colony' || arch === 'insect_swarm') && (
          <g transform="translate(130, 74)">
            {[-42, -22, -4, 16, 36, -12, 8, -30, 26].map((ox, i) => (
              <circle
                key={i}
                cx={ox}
                cy={Math.sin(i * 1.9) * 24}
                r={arch === 'microbe_colony' ? 6 + (i % 3) * 3 : 3.2 + (i % 2) * 1.4}
                fill={i % 2 === 0 ? accentHex : emissiveHex}
                fillOpacity="0.82"
                stroke={primaryHex}
                strokeWidth="1"
              />
            ))}
          </g>
        )}

        {(arch === 'fish_school' || arch === 'cave_blind' || arch === 'deep_hunter' || arch === 'leviathan_filter') && (
          <g transform="translate(130, 72)">
            <path
              d="M-64 0 Q-28 -26 24 -16 Q54 -8 70 0 Q54 12 24 18 Q-28 24 -64 0 Z"
              fill={primaryHex}
              stroke={accentHex}
              strokeWidth="1.8"
            />
            <polygon points="-58,0 -88,-20 -78,0 -88,20" fill={accentHex} fillOpacity="0.78" />
            <polygon points="-8,-18 14,-36 22,-15" fill={emissiveHex} fillOpacity="0.85" />
            <circle cx="42" cy="-4" r={arch === 'cave_blind' ? 2.2 : 3.2} fill={arch === 'cave_blind' ? '#f8fafc' : emissiveHex} />
            <line x1="-22" y1="2" x2="28" y2="2" stroke={emissiveHex} strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="5 3" />
          </g>
        )}

        {(arch === 'jelly_drifter' || arch === 'sanctuary_symbiote') && (
          <g transform="translate(130, 62)">
            <path d="M-36 0 Q0 -48 36 0 Q0 14 -36 0 Z" fill={primaryHex} stroke={accentHex} strokeWidth="1.8" fillOpacity="0.85" />
            {[-22, -10, 0, 10, 22].map((tx, i) => (
              <path
                key={i}
                d={`M${tx} 6 Q${tx + (i % 2 === 0 ? 8 : -8)} 28 ${tx} 48`}
                stroke={emissiveHex}
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
              />
            ))}
            <circle cx="0" cy="-14" r="7" fill={emissiveHex} fillOpacity="0.85" />
          </g>
        )}

        {(arch === 'aerial_glider' || arch === 'aerial_raptor') && (
          <g transform="translate(130, 72)">
            <path d="M0 -8 L-78 -24 L-36 8 L-10 12 L0 26 L10 12 L36 8 L78 -24 Z" fill={primaryHex} stroke={accentHex} strokeWidth="1.6" />
            <path d="M-12 -14 Q0 -26 12 -14 L6 16 L-6 16 Z" fill={emissiveHex} fillOpacity="0.8" />
          </g>
        )}

        {(arch === 'quadruped_grazer' || arch === 'quadruped_predator' || arch === 'thermal_crawler') && (
          <g transform="translate(130, 76)">
            <ellipse cx="0" cy="0" rx={arch === 'thermal_crawler' ? 42 : 34} ry={arch === 'thermal_crawler' ? 14 : 18} fill={primaryHex} stroke={accentHex} strokeWidth="1.8" />
            <circle cx="38" cy="-10" r="12" fill={primaryHex} stroke={accentHex} strokeWidth="1.6" />
            <circle cx="43" cy="-12" r="2.6" fill={emissiveHex} />
            <line x1="-22" y1="12" x2="-28" y2="36" stroke={accentHex} strokeWidth="4" strokeLinecap="round" />
            <line x1="-6" y1="14" x2="-4" y2="36" stroke={accentHex} strokeWidth="4" strokeLinecap="round" />
            <line x1="12" y1="14" x2="14" y2="36" stroke={accentHex} strokeWidth="4" strokeLinecap="round" />
            <line x1="26" y1="10" x2="32" y2="36" stroke={accentHex} strokeWidth="4" strokeLinecap="round" />
            {arch === 'quadruped_grazer' && (
              <path d="M36 -20 L48 -42 M42 -28 L56 -34" stroke={emissiveHex} strokeWidth="2.4" strokeLinecap="round" />
            )}
          </g>
        )}
      </svg>
      <div className="absolute top-2 left-2.5 text-[10px] font-mono text-cyan-300/90 uppercase tracking-wider">
        {species.modelArchetype.replace(/_/g, ' ')} · ~{species.sizeM}m
      </div>
      <div className="absolute bottom-2 right-2.5 text-[10px] font-mono text-zinc-400">
        {species.rarity.replace(/_/g, ' ').toUpperCase()}
      </div>
    </div>
  );
};

/** Procedural biome cutaway card artwork for each of the 7 Mega Habitats. */
const HabitatCutawaySvg: React.FC<{ habitatId: EcosystemHabitatId; accent: string }> = ({
  habitatId,
  accent,
}) => (
  <svg viewBox="0 0 240 68" className="w-full h-16 rounded bg-[#050b12] border border-white/10" aria-hidden="true">
    <defs>
      <linearGradient id={`bg_${habitatId}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
        <stop offset="100%" stopColor="#050b12" stopOpacity="1" />
      </linearGradient>
    </defs>
    <rect width="240" height="68" fill={`url(#bg_${habitatId})`} />
    {habitatId === 'abyssal_ocean' && (
      <>
        <path d="M0 24 Q60 16 120 26 T240 22 L240 68 L0 68 Z" fill="#0c4a6e" fillOpacity="0.65" />
        <path d="M0 48 Q80 34 150 54 T240 42 L240 68 L0 68 Z" fill="#082f49" />
        <ellipse cx="145" cy="36" rx="18" ry="5" fill="#38bdf8" fillOpacity="0.55" />
      </>
    )}
    {habitatId === 'bioluminescent_forest' && (
      <>
        <path d="M0 54 Q60 44 120 52 T240 48 L240 68 L0 68 Z" fill="#064e3b" />
        {[34, 78, 126, 174, 208].map((x, i) => (
          <g key={x}>
            <rect x={x - 2} y={24 + (i % 2) * 8} width="4" height="30" fill="#0f766e" />
            <ellipse cx={x} cy={22 + (i % 2) * 8} rx={18 - (i % 2) * 3} ry="7" fill="#2dd4bf" fillOpacity="0.72" />
          </g>
        ))}
      </>
    )}
    {habitatId === 'mountain_highlands' && (
      <>
        <polygon points="0,68 48,14 96,46 144,8 198,42 240,18 240,68" fill="#334155" />
        <polygon points="144,8 130,26 158,26" fill="#e2e8f0" fillOpacity="0.82" />
        <path d="M56 18 L66 15 L74 20" stroke="#94a3b8" strokeWidth="1.5" fill="none" />
      </>
    )}
    {habitatId === 'geothermal_zone' && (
      <>
        <path d="M0 56 Q70 28 120 52 Q170 26 240 54 L240 68 L0 68 Z" fill="#431407" />
        <ellipse cx="78" cy="48" rx="22" ry="6" fill="#f97316" fillOpacity="0.85" />
        <ellipse cx="176" cy="49" rx="18" ry="5" fill="#fbbf24" fillOpacity="0.85" />
        <line x1="78" y1="44" x2="78" y2="10" stroke="#fb923c" strokeOpacity="0.45" strokeWidth="5" strokeDasharray="4 4" />
      </>
    )}
    {habitatId === 'crystalline_depths' && (
      <>
        <ellipse cx="120" cy="56" rx="88" ry="9" fill="#312e81" fillOpacity="0.7" />
        {[46, 86, 122, 162, 198].map((x, i) => (
          <polygon
            key={x}
            points={`${x},${12 + (i % 2) * 12} ${x + 10},56 ${x - 10},56`}
            fill={i % 2 === 0 ? '#a78bfa' : '#38bdf8'}
            fillOpacity="0.8"
          />
        ))}
      </>
    )}
    {habitatId === 'sunken_rift_network' && (
      <>
        <path d="M0 0 L240 0 L240 68 L0 68 Z" fill="#082f49" fillOpacity="0.35" />
        <path d="M22 68 Q62 12 122 14 Q182 14 218 68" fill="#020617" stroke="#22d3ee" strokeWidth="2.2" />
        <path d="M52 54 L188 54" stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 6" />
      </>
    )}
    {habitatId === 'voraxis_sanctuary' && (
      <>
        <ellipse cx="120" cy="52" rx="84" ry="12" fill="#4c0519" stroke="#f43f5e" strokeWidth="2" />
        <path d="M54 52 Q72 8 102 30" stroke="#fb7185" strokeWidth="3" fill="none" />
        <path d="M186 52 Q168 8 138 30" stroke="#fb7185" strokeWidth="3" fill="none" />
        <circle cx="120" cy="36" r="7" fill="#f43f5e" />
      </>
    )}
  </svg>
);

export const VoraxisEcosystemDossier: React.FC<VoraxisEcosystemDossierProps> = ({
  telemetry,
  onAction,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DossierTabId>('overview');
  const [selectedHabitatId, setSelectedHabitatId] = useState<EcosystemHabitatId>('voraxis_sanctuary');
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [speciesHabitatFilter, setSpeciesHabitatFilter] = useState<EcosystemHabitatId | 'all'>('all');
  const [speciesCategoryFilter, setSpeciesCategoryFilter] = useState<SpeciesCategory | 'all'>('all');
  const [speciesDiscFilter, setSpeciesDiscFilter] = useState<'all' | 'discovered' | 'undiscovered' | 'rare'>('all');
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('sp_voraxis_sanctuary_29');
  const [selectedTrophicNode, setSelectedTrophicNode] = useState<TrophicLevel>('producer');
  const [archiveFilter, setArchiveFilter] = useState<'all' | 'discovered' | 'rare' | 'logs'>('all');

  const eco = useMemo<EcosystemTelemetrySnapshot>(
    () => telemetry.ecosystem ?? buildFallbackSnapshot(),
    [telemetry.ecosystem]
  );

  const filteredSpecies = useMemo(() => {
    const q = speciesQuery.trim().toLowerCase();
    return PRIMORDIAL_SPECIES_CATALOG.filter((sp) => {
      if (speciesHabitatFilter !== 'all' && sp.habitatId !== speciesHabitatFilter) return false;
      if (speciesCategoryFilter !== 'all' && sp.category !== speciesCategoryFilter) return false;
      const st = eco.speciesStates[sp.id];
      if (speciesDiscFilter === 'discovered' && !st?.discovered) return false;
      if (speciesDiscFilter === 'undiscovered' && st?.discovered) return false;
      if (speciesDiscFilter === 'rare' && sp.rarity !== 'rare' && sp.rarity !== 'mythic_undiscovered') return false;
      if (q) {
        return (
          sp.commonName.toLowerCase().includes(q) ||
          sp.scientificName.toLowerCase().includes(q) ||
          sp.classification.toLowerCase().includes(q) ||
          sp.diet.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [speciesQuery, speciesHabitatFilter, speciesCategoryFilter, speciesDiscFilter, eco.speciesStates]);

  const activeSpecies = SPECIES_BY_ID[selectedSpeciesId] ?? filteredSpecies[0] ?? PRIMORDIAL_SPECIES_CATALOG[0];
  const activeSpeciesState = eco.speciesStates[activeSpecies.id];
  const activeTrophic = eco.trophicSummary.find((t) => t.level === selectedTrophicNode) ?? eco.trophicSummary[0];

  const openSpeciesInDb = (id: string) => {
    setSelectedSpeciesId(id);
    setActiveTab('species');
  };

  return (
    <div className="space-y-4">
      {/* Persistent Voraxis Apex Command Header */}
      <div className="p-4 rounded-xl bg-gradient-to-br from-rose-950/90 via-slate-950 to-sky-950/90 border border-rose-500/40">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-300">
              <span className="text-rose-300 font-bold">{telemetry.voraxis.classification.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-300">2.0× Chernobog Scale</span>
              <span aria-hidden="true">·</span>
              <span className={telemetry.voraxis.awakened ? 'text-red-300 font-bold' : 'text-emerald-300'}>
                {telemetry.voraxis.behaviorState.replace(/_/g, ' ')} ({telemetry.voraxis.realm})
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-white leading-tight">
              {telemetry.voraxis.codeName} — Living Ecosystem Intelligence
            </h3>
            <p className="text-xs text-zinc-300">
              {telemetry.voraxis.loreHeightM}m tall · {telemetry.voraxis.loreLengthM}m long · {telemetry.voraxis.loreWingspanM}m wingspan · {eco.totalSpecies} unique species across 7 mega habitats
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onAction('toggle_voraxis_tracker')}
              className={`px-3 py-1.5 rounded text-[11px] font-bold font-mono cursor-pointer transition-colors ${
                telemetry.voraxisTracker.enabled
                  ? 'bg-rose-600 text-white'
                  : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
              }`}
            >
              {telemetry.voraxisTracker.enabled ? 'HUD Tracker [T]: ON' : 'HUD Tracker [T]: OFF'}
            </button>
            <button
              onClick={() => onAction('toggle_vision_mode')}
              className="px-3 py-1.5 rounded bg-indigo-700 hover:bg-indigo-600 text-white text-[11px] font-bold font-mono cursor-pointer transition-colors"
            >
              Bio-Sonar [N]
            </button>
            <button
              onClick={() => {
                onAction('teleport_sector', 0, 'voraxis_nest_gate');
                onClose();
              }}
              className="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold font-mono cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              Cave Entrance Pier
            </button>
          </div>
        </div>

        {/* Segmented Apex Vital Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mt-3 font-mono tabular-nums text-xs">
          {[
            { label: 'Health', value: `${telemetry.voraxis.healthPct}%`, pct: telemetry.voraxis.healthPct, bar: 'bg-emerald-400', text: 'text-emerald-300' },
            { label: 'Core Energy', value: `${telemetry.voraxis.energyPct}%`, pct: telemetry.voraxis.energyPct, bar: 'bg-cyan-400', text: 'text-cyan-300' },
            { label: 'Bio-Armour', value: `${telemetry.voraxis.bioArmorPct}% · L${telemetry.voraxis.adaptiveArmorLevel}`, pct: telemetry.voraxis.bioArmorPct, bar: 'bg-rose-400', text: 'text-rose-300' },
            { label: 'Evolution Tier', value: `Tier ${telemetry.voraxis.evolutionTier} / 3`, pct: (telemetry.voraxis.evolutionTier / 3) * 100, bar: 'bg-amber-400', text: 'text-amber-300' },
            { label: 'Chernobog Drained', value: `${telemetry.voraxis.chernobogSuppressedCount}×`, pct: Math.min(100, telemetry.voraxis.chernobogSuppressedCount * 25), bar: 'bg-sky-400', text: 'text-sky-300' },
            { label: 'Bearing / Range', value: `${telemetry.voraxisTracker.compassCardinal} ${telemetry.voraxisTracker.distanceM}m`, pct: Math.min(100, 100 - telemetry.voraxisTracker.distanceM / 60), bar: 'bg-violet-400', text: 'text-violet-200' },
          ].map((stat) => (
            <div key={stat.label} className="p-2.5 rounded bg-zinc-950/90 border border-white/10">
              <div className="text-[10px] text-zinc-400 uppercase">{stat.label}</div>
              <div className={`font-bold mt-0.5 ${stat.text}`}>{stat.value}</div>
              <div className="h-1 mt-1.5 rounded bg-zinc-800 overflow-hidden">
                <div className={`h-full ${stat.bar}`} style={{ width: `${Math.max(4, Math.min(100, stat.pct))}%` }} />
              </div>
            </div>
          ))}
        </div>

        {telemetry.voraxis.activeAlert && (
          <div className="mt-3 px-3 py-2 rounded bg-rose-950/90 border border-rose-400/50 text-xs font-mono text-rose-100">
            {telemetry.voraxis.activeAlert}
          </div>
        )}
      </div>

      {/* 8-Section Interactive Console Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-zinc-950 border border-white/10">
        {DOSSIER_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-3 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === id
                ? 'bg-cyan-600/90 text-white'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* A. ECOSYSTEM OVERVIEW                                                 */}
      {/* ===================================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
            {[
              { label: 'Total Registered Species', val: eco.totalSpecies.toString(), sub: '7 mega habitats', accent: 'text-white' },
              { label: 'Discovered / Undiscovered', val: `${eco.discoveredSpecies} / ${eco.undiscoveredSpecies}`, sub: `${Math.round((eco.discoveredSpecies / eco.totalSpecies) * 100)}% catalogued`, accent: 'text-cyan-300' },
              { label: 'Living Population Total', val: eco.totalLivingPopulation.toLocaleString(), sub: `${eco.activeHabitats} active habitats`, accent: 'text-emerald-300' },
              { label: 'Ecosystem Stability', val: `${eco.ecosystemStabilityPct}%`, sub: `Env health ${eco.environmentalHealthPct}%`, accent: 'text-amber-300' },
              { label: 'Biological Activity', val: `${eco.biologicalActivityPct}%`, sub: 'Real trophic cadence', accent: 'text-sky-300' },
              { label: 'Nutrient Cycle Pool', val: `${eco.nutrientCyclePct}%`, sub: 'Decomposer recycling', accent: 'text-teal-300' },
              { label: 'Voraxis Aura Radius', val: `${eco.voraxisAura.influenceRadiusM}m`, sub: `Calm ${Math.round(eco.voraxisAura.sanctuaryCalmPct)}%`, accent: 'text-rose-300' },
              { label: 'Simulation Time', val: `${eco.simTimeSec}s`, sub: `LOD: ${eco.lodCounts.nearbyFull} full · ${eco.lodCounts.midSimplified} mid`, accent: 'text-violet-300' },
            ].map((k) => (
              <div key={k.label} className="p-3 rounded-lg bg-zinc-900/90 border border-white/10">
                <div className="text-[10px] text-zinc-400 uppercase">{k.label}</div>
                <div className={`text-lg font-bold mt-1 ${k.accent}`}>{k.val}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5">{k.sub}</div>
              </div>
            ))}
          </div>

          {/* 3-Tier Distance LOD Summary */}
          <div className="p-3.5 rounded-lg bg-zinc-900/90 border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <div className="text-zinc-200">
              <strong className="text-cyan-300">Active Simulation Tiers:</strong>{' '}
              Nearby Full AI ({eco.lodCounts.nearbyFull}) · Mid-Distance Simplified ({eco.lodCounts.midSimplified}) · Distant Statistical ({eco.lodCounts.distantStatistical})
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('species')}
                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer"
              >
                Browse 210 Species
              </button>
              <button
                onClick={() => setActiveTab('food_web')}
                className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-cyan-200 font-semibold cursor-pointer"
              >
                Open Food Web
              </button>
            </div>
          </div>

          {/* Preserved 12 Functional Voraxis Abilities Matrix (with real descriptions & cooldown bars) */}
          <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-rose-300">
                Twelve Functional Apex Abilities
              </h4>
              <span className="text-[11px] font-mono text-zinc-400">
                Triggering Seismic Roar or Pressure Control ripples live through wildlife responses
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {telemetry.voraxis.abilities.map((ab) => {
                const cdPct = ab.maxCooldownSec > 0 ? Math.min(100, (ab.cooldownSec / ab.maxCooldownSec) * 100) : 0;
                return (
                  <div
                    key={ab.id}
                    className={`p-3 rounded-lg border transition-colors flex flex-col justify-between gap-2 ${
                      ab.active
                        ? 'bg-rose-950/70 border-rose-400 text-white'
                        : 'bg-zinc-950 border-white/10 text-zinc-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
                        <span>{ABILITY_CATEGORY_BY_ID[ab.id] ?? 'Apex'}</span>
                        <span className="text-cyan-300">{ab.energyCost} EN</span>
                      </div>
                      <div className="text-xs font-bold text-white mt-0.5">{ab.label}</div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                        {ABILITY_DESC_BY_ID[ab.id] ?? 'Apex titan biological ability.'}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-1 rounded bg-zinc-800 overflow-hidden">
                        <div
                          className={`h-full ${ab.active ? 'bg-rose-400' : 'bg-amber-400'}`}
                          style={{ width: `${ab.active ? 100 : cdPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                        <span className={ab.active ? 'text-rose-300 font-bold' : ab.cooldownSec > 0 ? 'text-amber-300' : 'text-emerald-400'}>
                          {ab.active
                            ? `ACTIVE ${ab.activeRemainingSec.toFixed(1)}s`
                            : ab.cooldownSec > 0
                            ? `CD ${ab.cooldownSec.toFixed(1)}s`
                            : 'READY'}
                        </span>
                        <button
                          onClick={() => onAction('trigger_voraxis_ability', 0, ab.id)}
                          disabled={ab.active || ab.cooldownSec > 0}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            ab.active || ab.cooldownSec > 0
                              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                              : 'bg-rose-600 hover:bg-rose-500 text-white'
                          }`}
                        >
                          Trigger
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* B. HABITAT INTELLIGENCE (7 MEGA HABITATS)                             */}
      {/* ===================================================================== */}
      {activeTab === 'habitats' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {MEGA_HABITATS.map((hab) => {
            const snap = eco.habitats.find((h) => h.id === hab.id);
            const env = snap?.env;
            const respMeta = env ? RESPONSE_META[env.wildlifeResponse] : RESPONSE_META.normal_foraging;
            const discPct = snap && snap.speciesCount > 0 ? Math.round((snap.discoveredCount / snap.speciesCount) * 100) : 0;
            return (
              <div
                key={hab.id}
                className="p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      {hab.code} · {hab.isAquatic ? 'Aquatic Biome' : 'Terrestrial / Cavern'} · ({hab.center.join(', ')})
                    </div>
                    <h4 className="font-display text-sm font-bold text-white mt-0.5">{hab.name}</h4>
                  </div>
                  <span className={`text-[11px] font-mono font-semibold shrink-0 ${respMeta.color}`}>
                    {respMeta.label}
                  </span>
                </div>

                <HabitatCutawaySvg habitatId={hab.id} accent={hab.accentColor} />
                <p className="text-xs text-zinc-300 leading-relaxed">{hab.description}</p>

                <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                  <div className="p-2 rounded bg-zinc-950 border border-white/10">
                    <div className="text-[10px] text-zinc-400">Species</div>
                    <div className="text-white font-bold">{snap?.discoveredCount ?? 0} / {snap?.speciesCount ?? 30}</div>
                  </div>
                  <div className="p-2 rounded bg-zinc-950 border border-white/10">
                    <div className="text-[10px] text-zinc-400">Population</div>
                    <div className="text-emerald-300 font-bold">{(snap?.totalPopulation ?? 0).toLocaleString()}</div>
                  </div>
                  <div className="p-2 rounded bg-zinc-950 border border-white/10">
                    <div className="text-[10px] text-zinc-400">Bio Activity</div>
                    <div className="text-cyan-300 font-bold">{env?.biologicalActivityPct ?? 0}%</div>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-zinc-400">
                  {env?.temperatureC}°C · O₂ {env?.oxygenPct}% · Water {env?.waterQualityPct}% · Veg {env?.vegetationHealthPct}% · Depth {hab.depthRangeM[0]}–{hab.depthRangeM[1]}m
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                    <span>Discovery Progress</span>
                    <span>{discPct}%</span>
                  </div>
                  <div className="h-1.5 rounded bg-zinc-800 overflow-hidden">
                    <div className="h-full" style={{ width: `${discPct}%`, backgroundColor: hab.accentColor }} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => onAction('ecosystem_survey_habitat', 0, hab.id)}
                    className="px-3 py-1.5 rounded bg-cyan-700 hover:bg-cyan-600 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Pulse Survey
                  </button>
                  <button
                    onClick={() => {
                      setSpeciesHabitatFilter(hab.id);
                      setActiveTab('species');
                    }}
                    className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-[11px] font-semibold cursor-pointer"
                  >
                    View Species
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* C. SPECIES DATABASE (210 UNIQUE SPECIES, SEARCH & FILTERS)            */}
      {/* ===================================================================== */}
      {activeTab === 'species' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-3 rounded-lg bg-zinc-900 border border-white/10">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={speciesQuery}
                onChange={(e) => setSpeciesQuery(e.target.value)}
                placeholder="Search 210 species, diet, Latin…"
                className="w-full pl-8 pr-2.5 py-2 rounded bg-zinc-950 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <select
              value={speciesHabitatFilter}
              onChange={(e) => setSpeciesHabitatFilter(e.target.value as EcosystemHabitatId | 'all')}
              className="px-2.5 py-2 rounded bg-zinc-950 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="all">All 7 Mega Habitats</option>
              {MEGA_HABITATS.map((h) => (
                <option key={h.id} value={h.id}>{h.code} · {h.shortName}</option>
              ))}
            </select>
            <select
              value={speciesCategoryFilter}
              onChange={(e) => setSpeciesCategoryFilter(e.target.value as SpeciesCategory | 'all')}
              className="px-2.5 py-2 rounded bg-zinc-950 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
            >
              {(Object.keys(CATEGORY_LABELS) as Array<SpeciesCategory | 'all'>).map((cat) => (
                <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
              ))}
            </select>
            <select
              value={speciesDiscFilter}
              onChange={(e) => setSpeciesDiscFilter(e.target.value as 'all' | 'discovered' | 'undiscovered' | 'rare')}
              className="px-2.5 py-2 rounded bg-zinc-950 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="all">All Statuses ({filteredSpecies.length})</option>
              <option value="discovered">Discovered Only</option>
              <option value="undiscovered">Undiscovered Only</option>
              <option value="rare">Rare &amp; Mythic Only</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Scrollable Master Species Index */}
            <div className="lg:col-span-5 max-h-[500px] overflow-y-auto rounded-lg bg-zinc-900 border border-white/10 divide-y divide-white/5">
              {filteredSpecies.length === 0 ? (
                <div className="p-6 text-center text-xs text-zinc-400">
                  No species match the active filters.
                </div>
              ) : (
                filteredSpecies.map((sp) => {
                  const st = eco.speciesStates[sp.id];
                  const selected = sp.id === activeSpecies.id;
                  return (
                    <button
                      key={sp.id}
                      onClick={() => setSelectedSpeciesId(sp.id)}
                      className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selected ? 'bg-cyan-950/70 border-l-2 border-cyan-400' : 'hover:bg-zinc-800/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{sp.commonName}</div>
                        <div className="text-[10px] font-mono text-zinc-400 truncate">
                          {HABITAT_BY_ID[sp.habitatId].shortName} · {sp.classification}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className={`text-[11px] font-bold ${st?.discovered ? 'text-emerald-300' : 'text-amber-300'}`}>
                          {st?.discovered ? Math.round(st.population).toLocaleString() : 'Undisc.'}
                        </div>
                        <div className="text-[10px] text-zinc-500">{sp.rarity === 'mythic_undiscovered' ? 'MYTHIC' : sp.rarity.toUpperCase()}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Rich Species Profile Inspector */}
            <div className="lg:col-span-7 p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-cyan-300">
                    #{String(activeSpecies.index).padStart(3, '0')} · {activeSpecies.classification} · {HABITAT_BY_ID[activeSpecies.habitatId].name}
                  </div>
                  <h4 className="font-display text-base font-bold text-white mt-0.5">
                    {activeSpecies.commonName}
                  </h4>
                  <div className="text-xs italic text-zinc-400">{activeSpecies.scientificName}</div>
                </div>
                <button
                  onClick={() => onAction('ecosystem_scan_species', 0, activeSpecies.id)}
                  className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {activeSpeciesState?.discovered ? 'Log Observation' : 'Scan & Catalogue'}
                </button>
              </div>

              <SpeciesHologramPreview species={activeSpecies} />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                <div className="p-2 rounded bg-zinc-950 border border-white/10">
                  <div className="text-[10px] text-zinc-400">Population</div>
                  <div className="font-bold text-emerald-300">
                    {Math.round(activeSpeciesState?.population ?? activeSpecies.initialPopulation).toLocaleString()} / {activeSpecies.carryingCapacity.toLocaleString()}
                  </div>
                </div>
                <div className="p-2 rounded bg-zinc-950 border border-white/10">
                  <div className="text-[10px] text-zinc-400">Health / Stress</div>
                  <div className="font-bold text-cyan-300">
                    {activeSpeciesState?.healthPct ?? 92}% / {activeSpeciesState?.stressPct ?? 6}%
                  </div>
                </div>
                <div className="p-2 rounded bg-zinc-950 border border-white/10">
                  <div className="text-[10px] text-zinc-400">Activity / Behavior</div>
                  <div className="font-bold text-white capitalize">
                    {activeSpecies.activityCycle} · {(activeSpeciesState?.activeBehavior ?? activeSpecies.behaviorProfile).replace(/_/g, ' ')}
                  </div>
                </div>
                <div className="p-2 rounded bg-zinc-950 border border-white/10">
                  <div className="text-[10px] text-zinc-400">Voraxis Response</div>
                  <div className={`font-bold ${RESPONSE_META[activeSpeciesState?.voraxisResponse ?? 'normal_foraging'].color}`}>
                    {RESPONSE_META[activeSpeciesState?.voraxisResponse ?? 'normal_foraging'].label}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase">Diet &amp; Trophic Role</div>
                  <div className="text-zinc-200">{activeSpecies.diet}</div>
                  <div className="text-[11px] text-zinc-400">Role: {activeSpecies.ecologicalRole}</div>
                </div>
                <div className="p-2.5 rounded bg-zinc-950 border border-white/10 space-y-1">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase">Reproduction &amp; Habitat</div>
                  <div className="text-zinc-200">
                    Rate {(activeSpecies.reproductionRate * 100).toFixed(0)}% · Lifespan {activeSpecies.lifespanDays.toLocaleString()} d
                  </div>
                  <div className="text-[11px] text-zinc-400">{activeSpecies.nestingNotes}</div>
                </div>
              </div>

              <div className="p-2.5 rounded bg-zinc-950 border border-white/10 text-[11px] font-mono text-zinc-300 flex flex-wrap justify-between gap-2">
                <span>
                  Tolerance: {activeSpecies.environmentalTolerance.tempMinC}°C to {activeSpecies.environmentalTolerance.tempMaxC}°C · O₂ ≥ {activeSpecies.environmentalTolerance.oxygenMinPct}% · Water ≥ {activeSpecies.environmentalTolerance.waterQualityMinPct}%
                </span>
                <span className="text-amber-300">
                  {activeSpeciesState?.discovered ? `Logged ${activeSpeciesState.observations}×` : activeSpecies.discoveryHint}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* D. INTERACTIVE FOOD WEB VISUALIZER                                    */}
      {/* ===================================================================== */}
      {activeTab === 'food_web' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-7 p-4 rounded-xl bg-zinc-900 border border-white/10">
            <h4 className="font-display text-sm font-bold text-cyan-300 mb-2">
              Interconnected Trophic Food Web &amp; Apex Guardian Influence
            </h4>
            <svg viewBox="0 0 560 320" className="w-full rounded-lg bg-[#050b12] border border-white/10">
              {/* Voraxis Apex Aura Ring */}
              <ellipse cx="280" cy="42" rx="230" ry="28" fill="#f43f5e" fillOpacity="0.1" stroke="#f43f5e" strokeOpacity="0.55" strokeDasharray="6 5" />
              {/* Trophic energy arrows */}
              <g stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="2" fill="none">
                <line x1="120" y1="248" x2="210" y2="178" />
                <line x1="210" y1="178" x2="345" y2="178" />
                <line x1="345" y1="178" x2="280" y2="112" />
                <line x1="440" y1="248" x2="120" y2="248" stroke="#2dd4bf" strokeDasharray="6 4" />
                <line x1="280" y1="112" x2="440" y2="248" stroke="#eab308" strokeDasharray="5 4" />
                <line x1="280" y1="62" x2="280" y2="92" stroke="#f43f5e" />
                <line x1="240" y1="60" x2="120" y2="226" stroke="#f43f5e" strokeOpacity="0.28" strokeDasharray="4 4" />
                <line x1="320" y1="60" x2="440" y2="226" stroke="#f43f5e" strokeOpacity="0.28" strokeDasharray="4 4" />
              </g>

              {/* Voraxis apex crown node */}
              <g>
                <rect x="172" y="20" width="216" height="40" rx="8" fill="#4c0519" stroke="#fb7185" strokeWidth="2" />
                <text x="280" y="38" textAnchor="middle" fill="#fecdd3" fontSize="11" fontWeight="bold">VORAXIS — APEX GUARDIAN</text>
                <text x="280" y="52" textAnchor="middle" fill="#fda4af" fontSize="9">Territorial Balance · Radius {eco.voraxisAura.influenceRadiusM}m</text>
              </g>

              {/* Clickable Trophic Nodes */}
              {(
                [
                  { level: 'tertiary_consumer', x: 280, y: 112, label: 'Tertiary Predators', color: '#f97316' },
                  { level: 'primary_consumer', x: 190, y: 178, label: 'Primary Consumers', color: '#38bdf8' },
                  { level: 'secondary_consumer', x: 370, y: 178, label: 'Secondary Consumers', color: '#a78bfa' },
                  { level: 'producer', x: 120, y: 256, label: 'Producers & Flora', color: '#2dd4bf' },
                  { level: 'decomposer', x: 440, y: 256, label: 'Decomposers / Cycle', color: '#eab308' },
                ] as Array<{ level: TrophicLevel; x: number; y: number; label: string; color: string }>
              ).map((node) => {
                const summary = eco.trophicSummary.find((t) => t.level === node.level);
                const selected = selectedTrophicNode === node.level;
                return (
                  <g
                    key={node.level}
                    className="cursor-pointer"
                    onClick={() => setSelectedTrophicNode(node.level)}
                  >
                    <rect
                      x={node.x - 76}
                      y={node.y - 24}
                      width="152"
                      height="48"
                      rx="8"
                      fill={selected ? '#0f172a' : '#090f18'}
                      stroke={node.color}
                      strokeWidth={selected ? 2.8 : 1.4}
                    />
                    <text x={node.x} y={node.y - 4} textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold">
                      {node.label}
                    </text>
                    <text x={node.x} y={node.y + 12} textAnchor="middle" fill={node.color} fontSize="10">
                      {summary?.speciesCount ?? 0} spp · {(summary?.totalPopulation ?? 0).toLocaleString()} pop
                    </text>
                  </g>
                );
              })}

              <text x="280" y="302" textAnchor="middle" fill="#94a3b8" fontSize="10">
                Click any trophic tier node to inspect species biomass &amp; ecological feedback
              </text>
            </svg>
          </div>

          <div className="lg:col-span-5 p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-3">
            <h4 className="font-display text-sm font-bold text-white">{activeTrophic.label}</h4>
            <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
              <div className="p-2 rounded bg-zinc-950 border border-white/10">
                <div className="text-[10px] text-zinc-400">Species</div>
                <div className="font-bold text-white">{activeTrophic.speciesCount}</div>
              </div>
              <div className="p-2 rounded bg-zinc-950 border border-white/10">
                <div className="text-[10px] text-zinc-400">Avg Health</div>
                <div className="font-bold text-emerald-300">{activeTrophic.avgHealthPct}%</div>
              </div>
              <div className="p-2 rounded bg-zinc-950 border border-white/10">
                <div className="text-[10px] text-zinc-400">Avg Stress</div>
                <div className="font-bold text-amber-300">{activeTrophic.avgStressPct}%</div>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-zinc-400 uppercase">Dominant Representative Species</div>
              {activeTrophic.topSpeciesIds.map((sid) => {
                const sp = SPECIES_BY_ID[sid];
                if (!sp) return null;
                return (
                  <button
                    key={sid}
                    onClick={() => openSpeciesInDb(sid)}
                    className="w-full p-2.5 rounded bg-zinc-950 hover:bg-zinc-800 border border-white/10 text-left flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{sp.commonName}</div>
                      <div className="text-[10px] text-zinc-400">{HABITAT_BY_ID[sp.habitatId].shortName} · {sp.diet}</div>
                    </div>
                    <span className="text-xs font-mono text-emerald-300">
                      {Math.round(eco.speciesStates[sid]?.population ?? sp.initialPopulation).toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="p-2.5 rounded bg-rose-950/50 border border-rose-500/30 text-[11px] text-rose-100">
              Nutrient Cycle Pool: <strong>{eco.nutrientCyclePct}%</strong> · Voraxis exists above ordinary predation, dampening rogue spikes and protecting sanctuary breeding lines.
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* E. VORAXIS TERRITORY & LIVE INTERACTIVE 2D RADAR MAP                  */}
      {/* ===================================================================== */}
      {activeTab === 'territory' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6 p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-rose-300">
                Primordial Expanse Live Spatial Map
              </h4>
              <span className="text-[10px] font-mono text-zinc-400">Z: -800 (Cave) → -2420 (North)</span>
            </div>
            <svg viewBox="0 0 360 360" className="w-full rounded-lg bg-[#040910] border border-white/10">
              {/* Coordinate projection: X -620..620 -> 20..340, Z -2420..-800 -> 20..340 */}
              <rect x="20" y="68" width="320" height="240" rx="18" fill="#081421" stroke="#1e293b" strokeWidth="1.5" />
              {/* Northern Rift Cave Tunnel */}
              <rect x="164" y="294" width="32" height="44" fill="#0c4a6e" stroke="#22d3ee" strokeWidth="1.5" />
              <text x="180" y="349" textAnchor="middle" fill="#67e8f9" fontSize="9">Cave Mouth (Z=-858)</text>

              {/* Voraxis live aura circle */}
              {(() => {
                const vx = 20 + ((telemetry.voraxis.coords[0] + 620) / 1240) * 320;
                const vz = 20 + ((telemetry.voraxis.coords[2] + 2420) / 1620) * 320;
                return (
                  <>
                    <circle cx={vx} cy={vz} r={Math.min(110, eco.voraxisAura.influenceRadiusM / 8)} fill="#f43f5e" fillOpacity="0.12" stroke="#f43f5e" strokeDasharray="5 4" />
                    <circle cx={vx} cy={vz} r="6.5" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.5" />
                    <text x={vx} y={vz - 11} textAnchor="middle" fill="#fda4af" fontSize="9" fontWeight="bold">VORAXIS</text>
                  </>
                );
              })()}

              {/* 7 Mega Habitat Markers */}
              {MEGA_HABITATS.map((h) => {
                const hx = 20 + ((h.center[0] + 620) / 1240) * 320;
                const hz = 20 + ((h.center[2] + 2420) / 1620) * 320;
                const active = selectedHabitatId === h.id;
                return (
                  <g key={h.id} className="cursor-pointer" onClick={() => setSelectedHabitatId(h.id)}>
                    <circle cx={hx} cy={hz} r={active ? 10 : 7} fill={h.accentColor} fillOpacity="0.72" stroke="#ffffff" strokeWidth={active ? 2 : 0.8} />
                    <text x={hx} y={hz + 18} textAnchor="middle" fill="#e2e8f0" fontSize="8.5">
                      {h.code} {h.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="lg:col-span-6 p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-rose-400" />
                Wildlife Response Matrix
              </h4>
              <span className="text-[11px] font-mono text-amber-300">
                {eco.voraxisAura.activeAbilityTrigger ?? 'Steady Patrol'}
              </span>
            </div>
            <div className="text-xs font-mono text-cyan-200 bg-zinc-950 p-2.5 rounded border border-white/10">
              Route: {telemetry.voraxisTracker.routeSummary}
            </div>
            <div className="space-y-1.5">
              {eco.habitats.map((h) => {
                const meta = RESPONSE_META[h.env.wildlifeResponse];
                return (
                  <div
                    key={h.id}
                    className={`p-2.5 rounded border flex items-center justify-between gap-2 text-xs font-mono ${
                      selectedHabitatId === h.id ? 'bg-zinc-800/90 border-cyan-400/60' : 'bg-zinc-950 border-white/10'
                    }`}
                  >
                    <div>
                      <span className="text-white font-bold">{h.code} {h.shortName}</span>
                      <div className="text-[10px] text-zinc-400">
                        Aura {h.env.voraxisInfluencePct}% · Migration {h.env.migrationActivityPct}% · Nesting {h.env.nestingSuccessPct}%
                      </div>
                    </div>
                    <span className={`font-semibold text-[11px] ${meta.color}`}>{meta.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* F. ENVIRONMENTAL MONITOR (LIVE + INTERACTIVE STRESS/RESTORE TESTS)    */}
      {/* ===================================================================== */}
      {activeTab === 'environment' && (
        <div className="space-y-3">
          <div className="p-3 rounded-lg bg-zinc-900 border border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-zinc-300">
              Target habitat: <strong className="text-white">{HABITAT_BY_ID[selectedHabitatId].name}</strong>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => onAction('ecosystem_disturbance', 0, `${selectedHabitatId}:geothermal_surge`)}
                className="px-2.5 py-1.5 rounded bg-orange-700 hover:bg-orange-600 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <Flame className="w-3 h-3" /> Geothermal Surge
              </button>
              <button
                onClick={() => onAction('ecosystem_disturbance', 0, `${selectedHabitatId}:oxygen_drop`)}
                className="px-2.5 py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
              >
                Oxygen Drop
              </button>
              <button
                onClick={() => onAction('ecosystem_disturbance', 0, `${selectedHabitatId}:water_contamination`)}
                className="px-2.5 py-1.5 rounded bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
              >
                Water Plume
              </button>
              <button
                onClick={() => onAction('ecosystem_disturbance', 0, `${selectedHabitatId}:calm_stabilize`)}
                className="px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Stabilize
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl bg-zinc-900 border border-white/10">
            <table className="w-full text-left text-[11px] font-mono tabular-nums">
              <thead className="bg-zinc-950 text-zinc-400 uppercase">
                <tr>
                  <th className="px-3 py-2">Habitat</th>
                  <th className="px-2 py-2">Temp</th>
                  <th className="px-2 py-2">Water Q</th>
                  <th className="px-2 py-2">O₂</th>
                  <th className="px-2 py-2">Humid</th>
                  <th className="px-2 py-2">Atmos</th>
                  <th className="px-2 py-2">Geothrm</th>
                  <th className="px-2 py-2">Light</th>
                  <th className="px-2 py-2">Veg</th>
                  <th className="px-2 py-2">Nutr</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {eco.habitats.map((h) => {
                  const selected = selectedHabitatId === h.id;
                  return (
                    <tr
                      key={h.id}
                      onClick={() => setSelectedHabitatId(h.id)}
                      className={`cursor-pointer ${selected ? 'bg-cyan-950/50' : 'hover:bg-zinc-800/50'}`}
                    >
                      <td className="px-3 py-2.5 font-bold text-white whitespace-nowrap">{h.code} · {h.shortName}</td>
                      <td className="px-2 py-2.5">{h.env.temperatureC}°C</td>
                      <td className="px-2 py-2.5 text-cyan-300">{h.env.waterQualityPct}%</td>
                      <td className="px-2 py-2.5 text-emerald-300">{h.env.oxygenPct}%</td>
                      <td className="px-2 py-2.5">{h.env.humidityPct}%</td>
                      <td className="px-2 py-2.5">{h.env.atmosphericStabilityPct}%</td>
                      <td className="px-2 py-2.5 text-orange-300">{h.env.geothermalActivityPct}%</td>
                      <td className="px-2 py-2.5">{h.env.lightIntensityPct}%</td>
                      <td className="px-2 py-2.5 text-teal-300">{h.env.vegetationHealthPct}%</td>
                      <td className="px-2 py-2.5 text-amber-300">{h.env.nutrientPoolPct}%</td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <span className={h.env.activeDisturbance ? 'text-rose-300 font-bold' : 'text-emerald-400'}>
                          {h.env.activeDisturbance ?? 'Stable'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* G. ECOSYSTEM EVOLUTION (REAL ROLLING HISTORY CHARTS)                  */}
      {/* ===================================================================== */}
      {activeTab === 'evolution' && (
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-2">
            <h4 className="font-display text-sm font-bold text-cyan-300">
              Live Population &amp; Stability History
            </h4>
            {(() => {
              const pts = eco.history;
              const maxPop = Math.max(100, ...pts.map((p) => p.totalPopulation));
              const line = (vals: number[], maxV: number) =>
                vals
                  .map((v, i) => {
                    const x = pts.length <= 1 ? 260 : 30 + (i / (pts.length - 1)) * 500;
                    const y = 148 - (v / maxV) * 120;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
              return (
                <svg viewBox="0 0 560 175" className="w-full rounded-lg bg-[#050b12] border border-white/10">
                  <g stroke="#1e293b" strokeWidth="1">
                    <line x1="30" y1="28" x2="530" y2="28" />
                    <line x1="30" y1="88" x2="530" y2="88" />
                    <line x1="30" y1="148" x2="530" y2="148" />
                  </g>
                  <polyline fill="none" stroke="#38bdf8" strokeWidth="2.5" points={line(pts.map((p) => p.totalPopulation), maxPop)} />
                  <polyline fill="none" stroke="#2dd4bf" strokeWidth="2" points={line(pts.map((p) => p.producersPop), maxPop)} />
                  <polyline fill="none" stroke="#eab308" strokeWidth="1.8" points={line(pts.map((p) => p.stabilityPct), 100)} />
                  <polyline fill="none" stroke="#f43f5e" strokeWidth="1.6" strokeDasharray="4 3" points={line(pts.map((p) => p.envHealthPct), 100)} />
                  <text x="34" y="166" fill="#38bdf8" fontSize="9.5">Total Pop</text>
                  <text x="108" y="166" fill="#2dd4bf" fontSize="9.5">Producers</text>
                  <text x="184" y="166" fill="#eab308" fontSize="9.5">Stability %</text>
                  <text x="266" y="166" fill="#f43f5e" fontSize="9.5">Env Health %</text>
                </svg>
              );
            })()}
            <div className="text-[11px] font-mono text-zinc-400">
              Snapshots collected: {eco.history.length} · Current discovered total: {eco.discoveredSpecies} / {eco.totalSpecies}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-2">
            <h4 className="font-display text-sm font-bold text-white">Recent Migration, Disturbance &amp; Recovery Feed</h4>
            <div className="max-h-56 overflow-y-auto space-y-1.5 text-xs font-mono">
              {eco.logs.length === 0 ? (
                <div className="text-zinc-400">Awaiting ecosystem events…</div>
              ) : (
                eco.logs.map((entry) => (
                  <div key={entry.id} className="p-2 rounded bg-zinc-950 border border-white/10 flex items-start justify-between gap-3">
                    <span className="text-zinc-200">{entry.message}</span>
                    <span className="text-zinc-500 shrink-0">T+{entry.timeSec}s</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* H. RESEARCH ARCHIVE                                                   */}
      {/* ===================================================================== */}
      {activeTab === 'archive' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'discovered', 'rare', 'logs'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setArchiveFilter(mode)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  archiveFilter === mode ? 'bg-cyan-600 text-white' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {mode === 'all' ? 'All Records' : mode === 'discovered' ? 'Discovered Entries' : mode === 'rare' ? 'Rare & Cryptic' : 'Field Logs'}
              </button>
            ))}
          </div>

          {archiveFilter === 'logs' ? (
            <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 space-y-1.5 text-xs font-mono max-h-96 overflow-y-auto">
              {eco.logs.map((entry) => (
                <div key={entry.id} className="p-2.5 rounded bg-zinc-950 border border-white/10 flex justify-between gap-3">
                  <div>
                    <span className="text-cyan-300 uppercase mr-2">[{entry.kind}]</span>
                    <span className="text-zinc-200">{entry.message}</span>
                  </div>
                  <span className="text-zinc-500 shrink-0">T+{entry.timeSec}s</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto">
              {PRIMORDIAL_SPECIES_CATALOG.filter((sp) => {
                const st = eco.speciesStates[sp.id];
                if (archiveFilter === 'discovered') return st?.discovered;
                if (archiveFilter === 'rare') return sp.rarity === 'rare' || sp.rarity === 'mythic_undiscovered';
                return st?.discovered || sp.rarity === 'mythic_undiscovered';
              }).map((sp) => {
                const st = eco.speciesStates[sp.id];
                return (
                  <button
                    key={sp.id}
                    onClick={() => openSpeciesInDb(sp.id)}
                    className="p-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-left space-y-1 cursor-pointer"
                  >
                    <div className="flex justify-between gap-2 text-[10px] font-mono">
                      <span className="text-cyan-300">{HABITAT_BY_ID[sp.habitatId].code} · {sp.classification}</span>
                      <span className={st?.discovered ? 'text-emerald-300' : 'text-amber-300'}>
                        {st?.discovered ? `CATALOGUED (${st.observations}×)` : 'UNKNOWN'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white">{sp.commonName}</div>
                    <div className="text-[11px] text-zinc-400">
                      {st?.discovered ? sp.ecologicalRole : sp.discoveryHint}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
