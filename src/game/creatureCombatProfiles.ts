import * as THREE from 'three';
import type { GiantCreatureId } from './marineCatalog';

export type CreatureAnimationStyle =
  | 'tectonic_slam'
  | 'electro_coil'
  | 'crest_gouge'
  | 'silt_smother'
  | 'girder_constrict'
  | 'hypno_lunge'
  | 'gullet_swallow'
  | 'twin_tail_whirl'
  | 'mucus_envelope'
  | 'death_roll'
  | 'breach_slam'
  | 'frenzy_shred'
  | 'tentacle_strangle'
  | 'suction_inhale'
  | 'scute_ram'
  | 'fin_slash'
  | 'tail_whip'
  | 'barbel_sting'
  | 'vortex_spin'
  | 'sonar_shock';

export type CreatureVfxType =
  | 'pressure_ring'
  | 'electro_arcs'
  | 'silt_cloud'
  | 'ink_burst'
  | 'suction_vortex'
  | 'slash_arc'
  | 'breach_splash'
  | 'hypno_flare'
  | 'mucus_veil'
  | 'sonic_ripple';

export type CreatureStatusEffect =
  | 'none'
  | 'silt_blind'
  | 'electro_stun'
  | 'vortex_pull'
  | 'knockback'
  | 'crush_bleed'
  | 'disorient';

export interface CreatureCombatProfile {
  creatureKey: string;
  displayName: string;
  killingStyle: string;
  techniqueName: string;
  behaviorPattern: string;
  animationStyle: CreatureAnimationStyle;
  vfxType: CreatureVfxType;
  vfxColorHex: number;
  strikeRangeM: number;
  telegraphSec: number;
  cooldownSec: number;
  baseDamage: number;
  statusEffect: CreatureStatusEffect;
  deathCauseTitle: string;
  gearBypassHint: string;
}

export interface CreatureStrikeEvent {
  creatureKey: string;
  displayName: string;
  killingStyle: string;
  techniqueName: string;
  animationStyle: CreatureAnimationStyle;
  vfxType: CreatureVfxType;
  vfxColorHex: number;
  damage: number;
  statusEffect: CreatureStatusEffect;
  deathCauseTitle: string;
  gearBypassHint: string;
  pos: THREE.Vector3;
  knockbackDir: THREE.Vector3;
  distanceM: number;
}

/**
 * Strictly unique killing styles, named techniques, predatory behaviors,
 * animations & 3D VFX for every one of the 40 named aquatic creatures (#1..#40).
 */
export const FORTY_CREATURE_COMBAT_PROFILES: Record<number, CreatureCombatProfile> = {
  // === ZONE 1: DEEP LAKE ABYSSAL LURKERS (#1..#9) ===
  1: {
    creatureKey: 'creature_1',
    displayName: 'VAELGOR – The Trench-Anchor',
    killingStyle: 'Hydrostatic Tectonic Crush',
    techniqueName: 'Trench-Anchor Pressure Slam',
    behaviorPattern: 'Anchors low in central chasm, compresses ballast lungs, then slams downward with an implosive shockwave.',
    animationStyle: 'tectonic_slam',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 28,
    telegraphSec: 1.35,
    cooldownSec: 7.5,
    baseDamage: 28,
    statusEffect: 'knockback',
    deathCauseTitle: 'CRUSHED BY VAELGOR HYDROSTATIC BODY-SLAM',
    gearBypassHint: 'Pilot Submersible with Reinforced Hull or stay >30m clear of trench floor',
  },
  2: {
    creatureKey: 'creature_2',
    displayName: 'SYRITH – The Pale-Veined',
    killingStyle: 'Bioluminescent Bio-Voltaic Overload',
    techniqueName: 'Cyan Vein Arc-Garrote',
    behaviorPattern: 'Coils symmetrically beside noisy turbines and discharges high-voltage pulses through illuminated veins.',
    animationStyle: 'electro_coil',
    vfxType: 'electro_arcs',
    vfxColorHex: 0x22d3ee,
    strikeRangeM: 22,
    telegraphSec: 1.0,
    cooldownSec: 6.2,
    baseDamage: 24,
    statusEffect: 'electro_stun',
    deathCauseTitle: 'ELECTROCUTED BY SYRITH SPINAL VEIN DISCHARGE',
    gearBypassHint: 'Equip Aegis Shield or throttle Primary Turbines to calm SYRITH',
  },
  3: {
    creatureKey: 'creature_3',
    displayName: 'KORGATH – The Broken-Horn',
    killingStyle: 'Calcified Crest Impalement',
    techniqueName: 'Broken-Horn Jagged Flank Gouge',
    behaviorPattern: 'Emits territorial warning clicks before banking sharply to skewer targets on right-flank mineral spires.',
    animationStyle: 'crest_gouge',
    vfxType: 'slash_arc',
    vfxColorHex: 0xd97706,
    strikeRangeM: 25,
    telegraphSec: 1.15,
    cooldownSec: 6.8,
    baseDamage: 26,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'IMPALED BY KORGATH CALCIFIED DORSAL CREST',
    gearBypassHint: 'Heed Korgath territorial clicks & evade its right mineral flank',
  },
  4: {
    creatureKey: 'creature_4',
    displayName: 'MIRELLA – The Silt-Weaver',
    killingStyle: 'Blinding Sediment Asphyxiation',
    techniqueName: 'Abyssal Silt-Wing Smother',
    behaviorPattern: 'Stirs blinding silt plumes off muddy flats using wide wings and tactile barbels before enveloping prey.',
    animationStyle: 'silt_smother',
    vfxType: 'silt_cloud',
    vfxColorHex: 0x8f8264,
    strikeRangeM: 24,
    telegraphSec: 1.1,
    cooldownSec: 6.5,
    baseDamage: 20,
    statusEffect: 'silt_blind',
    deathCauseTitle: 'SMOTHERED IN MIRELLA BLINDING SILT VORTEX',
    gearBypassHint: 'Keep elevated off mud flats & toggle Bio-Sonar Vision [N] through silt',
  },
  5: {
    creatureKey: 'creature_5',
    displayName: 'THALOR – The Iron-Back',
    killingStyle: 'Metallic Girder Constriction',
    techniqueName: 'Iron-Scale Bridge Coil Crush',
    behaviorPattern: 'Rears from coiled steel trusses and wraps iron-mineralized segments around passing divers or subs.',
    animationStyle: 'girder_constrict',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x9a4b29,
    strikeRangeM: 25,
    telegraphSec: 1.25,
    cooldownSec: 7.0,
    baseDamage: 27,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'CONSTRICTED BY THALOR IRON-MINERALIZED COILS',
    gearBypassHint: 'Bypass the Z=-505 submerged steel bridge or deploy Submersible boost',
  },
  6: {
    creatureKey: 'creature_6',
    displayName: 'NYXARA – The Six-Eyed',
    killingStyle: 'Six-Ocular Thermocline Ambush',
    techniqueName: 'Luminous Six-Eye Paralysis Snap',
    behaviorPattern: 'Locks all six glowing milky eyes onto targets from above and dashes along thermocline thermal layers.',
    animationStyle: 'hypno_lunge',
    vfxType: 'hypno_flare',
    vfxColorHex: 0xe2e8f0,
    strikeRangeM: 23,
    telegraphSec: 0.95,
    cooldownSec: 5.8,
    baseDamage: 23,
    statusEffect: 'disorient',
    deathCauseTitle: 'AMBUSHED BY NYXARA SIX-EYED THERMOCLINE LUNGE',
    gearBypassHint: 'Cut helmet lights in the 350m thermocline and boost laterally',
  },
  7: {
    creatureKey: 'creature_7',
    displayName: 'DURNAK – The Gullet',
    killingStyle: 'Cavernous Jaw Vacuum Swallow',
    techniqueName: 'Rockslide Unhinged Gullet Engulfment',
    behaviorPattern: 'Drops beneath debris chutes with jaws hyper-extended, inhaling water to draw prey into inward-curved fangs.',
    animationStyle: 'gullet_swallow',
    vfxType: 'suction_vortex',
    vfxColorHex: 0x94a3b8,
    strikeRangeM: 27,
    telegraphSec: 1.2,
    cooldownSec: 7.2,
    baseDamage: 29,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'SWALLOWED BY DURNAK EXPANDABLE GULLET VORTEX',
    gearBypassHint: 'Avoid eastern debris chutes or counter suction with full thruster reverse',
  },
  8: {
    creatureKey: 'creature_8',
    displayName: 'OPHIRA – The Twin-Tailed',
    killingStyle: 'Dual-Fluke Fissure Shear',
    techniqueName: 'Counter-Spinning Twin-Tail Whip',
    behaviorPattern: 'Weaves tightly through vertical fissures then snaps twin independent tails like hydraulic shears.',
    animationStyle: 'twin_tail_whirl',
    vfxType: 'slash_arc',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 24,
    telegraphSec: 0.9,
    cooldownSec: 5.6,
    baseDamage: 24,
    statusEffect: 'knockback',
    deathCauseTitle: 'SHEARED BY OPHIRA TWIN-TAIL FISSURE WHIP',
    gearBypassHint: 'Maintain center clearance in Northern Gorge rock fissures',
  },
  9: {
    creatureKey: 'creature_9',
    displayName: 'BAELOR – The Silent',
    killingStyle: 'Zero-Acoustic Mucus Entrapment',
    techniqueName: 'Necrotic Glossy-Veil Dissolve',
    behaviorPattern: 'Drifts noiselessly with zero sonar clicks, blanketing victims in viscous violet mucus that slows movement.',
    animationStyle: 'mucus_envelope',
    vfxType: 'mucus_veil',
    vfxColorHex: 0x6d28d9,
    strikeRangeM: 21,
    telegraphSec: 1.15,
    cooldownSec: 6.4,
    baseDamage: 22,
    statusEffect: 'silt_blind',
    deathCauseTitle: 'DISSOLVED IN BAELOR SILENT MUCUS ENVELOPE',
    gearBypassHint: 'Enable Bio-Sonar Vision [N] to spot BAELOR despite acoustic stealth',
  },

  // === ZONE 2: PRIMARY RESERVOIR — ALPHA POD (#10..#16) ===
  10: {
    creatureKey: 'creature_10',
    displayName: 'BRONTIS',
    killingStyle: 'Armored Skull Battering Ram',
    techniqueName: 'Alpha Leader Cranial Breakwater Charge',
    behaviorPattern: 'Rallies Alpha Pod behind its scarred skull plate and charges straight through diver columns.',
    animationStyle: 'scute_ram',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xe2e8f0,
    strikeRangeM: 19,
    telegraphSec: 1.0,
    cooldownSec: 6.0,
    baseDamage: 22,
    statusEffect: 'knockback',
    deathCauseTitle: 'SHATTERED BY BRONTIS ALPHA CRANIAL CHARGE',
    gearBypassHint: 'Strafe perpendicular to Alpha Pod path near Primary Outflow',
  },
  11: {
    creatureKey: 'creature_11',
    displayName: 'VESPER',
    killingStyle: 'High-Speed Slipstream Intercept',
    techniqueName: 'Silver-Band Current Dart Snap',
    behaviorPattern: 'Rides swift outflow currents to flank targets at blinding speed before snapping cleanly across fins.',
    animationStyle: 'fin_slash',
    vfxType: 'slash_arc',
    vfxColorHex: 0xcbd5e1,
    strikeRangeM: 18,
    telegraphSec: 0.75,
    cooldownSec: 5.0,
    baseDamage: 18,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'INTERCEPTED BY VESPER SILVER-BAND SLIPSTREAM SNAP',
    gearBypassHint: 'Watch downstream currents ahead of Alpha Pod',
  },
  12: {
    creatureKey: 'creature_12',
    displayName: 'GARRICK',
    killingStyle: 'Turbulent Hydro-Wake Vortex',
    techniqueName: 'Broad-Pectoral Eddy Capsizer',
    behaviorPattern: 'Banks sharply with massive pectoral fins, generating violent torsional eddies that slam divers.',
    animationStyle: 'vortex_spin',
    vfxType: 'suction_vortex',
    vfxColorHex: 0x60a5fa,
    strikeRangeM: 19,
    telegraphSec: 0.95,
    cooldownSec: 5.5,
    baseDamage: 19,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'TORN APART BY GARRICK HYDRO-WAKE EDDY VORTEX',
    gearBypassHint: 'Deploy Grapple or boost clear of Alpha flanker wake spirals',
  },
  13: {
    creatureKey: 'creature_13',
    displayName: 'TALIA',
    killingStyle: 'Rear-Flank Jaw Trap',
    techniqueName: 'Notched-Ridge Pursuit Pin',
    behaviorPattern: 'Hangs behind Alpha Pod formations and snaps down from blind rear angles when prey flees forward.',
    animationStyle: 'death_roll',
    vfxType: 'silt_cloud',
    vfxColorHex: 0xa3b18a,
    strikeRangeM: 17,
    telegraphSec: 0.9,
    cooldownSec: 5.4,
    baseDamage: 17,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'PINNED BY TALIA REAR-GUARD JAW TRAP',
    gearBypassHint: 'Check rear sonar sectors before dodging Alpha Pod leaders',
  },
  14: {
    creatureKey: 'creature_14',
    displayName: 'BRAM',
    killingStyle: 'Calcified Chin-Keel Grind',
    techniqueName: 'Shoal-Scraping Anvil Smash',
    behaviorPattern: 'Drives its heavy calcified lower chin upward into prey hulls, pinning targets against rocky shoals.',
    animationStyle: 'tectonic_slam',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xd6d3d1,
    strikeRangeM: 18,
    telegraphSec: 1.05,
    cooldownSec: 6.0,
    baseDamage: 20,
    statusEffect: 'knockback',
    deathCauseTitle: 'CRUSHED AGAINST SHOALS BY BRAM CHIN-KEEL SMASH',
    gearBypassHint: 'Avoid northern rocky shoal ceilings when BRAM circles',
  },
  15: {
    creatureKey: 'creature_15',
    displayName: 'CORA',
    killingStyle: 'Storm-Crest Aerial Breach',
    techniqueName: 'Skyward Hydro-Breach Body Drop',
    behaviorPattern: 'Sprints vertically up through waves during storms and crashes belly-first onto surface swimmers or boats.',
    animationStyle: 'breach_slam',
    vfxType: 'breach_splash',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 21,
    telegraphSec: 0.85,
    cooldownSec: 5.2,
    baseDamage: 21,
    statusEffect: 'knockback',
    deathCauseTitle: 'CAPSIZED BY CORA STORM-BREACH SKY DROP',
    gearBypassHint: 'Submerge deeper than 10m during storms to evade surface breaches',
  },
  16: {
    creatureKey: 'creature_16',
    displayName: 'DAX',
    killingStyle: 'Engine-Homing Acoustic Surge',
    techniqueName: 'Propeller-Lock Cavitation Bite',
    behaviorPattern: 'Locks onto mechanical rotor noise and charges directly at active boat hulls or submersible thrusters.',
    animationStyle: 'hypno_lunge',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0x94a3b8,
    strikeRangeM: 20,
    telegraphSec: 0.85,
    cooldownSec: 5.3,
    baseDamage: 19,
    statusEffect: 'disorient',
    deathCauseTitle: 'MAULED BY DAX ACOUSTIC ENGINE-LOCK SURGE',
    gearBypassHint: 'Coast engines silent briefly when DAX enters active acoustic lock',
  },

  // === ZONE 2: PRIMARY RESERVOIR — BETA POD (#17..#23) ===
  17: {
    creatureKey: 'creature_17',
    displayName: 'MAKOA',
    killingStyle: 'Orbital Pack Corral Closing',
    techniqueName: 'Beta Scar-Eye Encircling Snap',
    behaviorPattern: 'Directs circular herding around prey, shrinking orbit diameter until delivering a closing apex snap.',
    animationStyle: 'vortex_spin',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xf8fafc,
    strikeRangeM: 19,
    telegraphSec: 1.0,
    cooldownSec: 5.8,
    baseDamage: 22,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'HERDED & DEVOURED BY MAKOA CORRAL SNAP',
    gearBypassHint: 'Break vertically upward out of Beta Pod circular herding rings',
  },
  18: {
    creatureKey: 'creature_18',
    displayName: 'SOLA',
    killingStyle: 'Disorienting Harmonic Whistle Pulse',
    techniqueName: 'Turbid-Water Resonance Shockwave',
    behaviorPattern: 'Emits piercing high-frequency whistles in murky channels that scramble HUD clarity before striking.',
    animationStyle: 'sonar_shock',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0x7dd3fc,
    strikeRangeM: 20,
    telegraphSec: 0.9,
    cooldownSec: 5.5,
    baseDamage: 17,
    statusEffect: 'disorient',
    deathCauseTitle: 'STUNNED & TORN BY SOLA HARMONIC WHISTLE PULSE',
    gearBypassHint: 'Use Bio-Sonar Vision [N] when turbidity blurs optical sight',
  },
  19: {
    creatureKey: 'creature_19',
    displayName: 'RONAN',
    killingStyle: 'Armored Shoulder Pinned Impact',
    techniqueName: 'Vanguard Pauldron Broadside',
    behaviorPattern: 'Leads Beta Pod vanguard with thick armored shoulders, bowling through vessels like a torpedo.',
    animationStyle: 'scute_ram',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x9ca3af,
    strikeRangeM: 19,
    telegraphSec: 1.05,
    cooldownSec: 6.0,
    baseDamage: 21,
    statusEffect: 'knockback',
    deathCauseTitle: 'BROADSIDE-CRUSHED BY RONAN VANGUARD RAM',
    gearBypassHint: 'Activate Aegis Shield before crossing Central Channel vanguard lanes',
  },
  20: {
    creatureKey: 'creature_20',
    displayName: 'LYRA',
    killingStyle: 'Curious Circling Fin-Nibble',
    techniqueName: 'Eastern Shoreline Playful Shred',
    behaviorPattern: 'Approaches curiosity-driven near shores, darting rapidly in playful figure-eights before nipping fins.',
    animationStyle: 'fin_slash',
    vfxType: 'slash_arc',
    vfxColorHex: 0x67e8f9,
    strikeRangeM: 16,
    telegraphSec: 0.75,
    cooldownSec: 4.8,
    baseDamage: 14,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'SHREDDED BY LYRA SHORELINE FIGURE-EIGHT SHRED',
    gearBypassHint: 'Exit shallow eastern coves or deploy decoy flares when LYRA circles',
  },
  21: {
    creatureKey: 'creature_21',
    displayName: 'KAEL',
    killingStyle: 'Crushing Molar Gravel Grind',
    techniqueName: 'Trench-Floor Jagged Bone-Snap',
    behaviorPattern: 'Patrols rocky bottom trenches and clamps down with worn crushing molars built for bone and steel.',
    animationStyle: 'gullet_swallow',
    vfxType: 'silt_cloud',
    vfxColorHex: 0xfef3c7,
    strikeRangeM: 18,
    telegraphSec: 1.05,
    cooldownSec: 6.1,
    baseDamage: 21,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'PULVERIZED BY KAEL JAGGED CRUSHING JAW',
    gearBypassHint: 'Maintain mid-water altitude above the rocky central trench floor',
  },
  22: {
    creatureKey: 'creature_22',
    displayName: 'VESPERA',
    killingStyle: 'Sunken-Timber Stealth Spring',
    techniqueName: 'Driftwood Camouflage Ambush Snap',
    behaviorPattern: 'Drifts motionless disguised as waterlogged timber before uncoiling in an instant close-quarters strike.',
    animationStyle: 'hypno_lunge',
    vfxType: 'ink_burst',
    vfxColorHex: 0x5c4b3b,
    strikeRangeM: 17,
    telegraphSec: 0.85,
    cooldownSec: 5.5,
    baseDamage: 20,
    statusEffect: 'silt_blind',
    deathCauseTitle: 'AMBUSHED BY VESPERA TIMBER-CAMO SPRING',
    gearBypassHint: 'Scan drifting logs in Vision Mode [N] before swimming past timber zones',
  },
  23: {
    creatureKey: 'creature_23',
    displayName: 'ORIN',
    killingStyle: 'Abyssal Pressure-Drag Anchor',
    techniqueName: 'Deep Rear-Guard Downward Haul',
    behaviorPattern: 'Lurks at 220m floor depths and grabs diving gear to haul victims down into high-pressure darkness.',
    animationStyle: 'suction_inhale',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x4b5563,
    strikeRangeM: 19,
    telegraphSec: 1.1,
    cooldownSec: 6.2,
    baseDamage: 20,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'DRAGGED INTO ABYSSAL PRESSURE BY ORIN',
    gearBypassHint: 'Never dive below 200m without Submersible pressure hull or Scuba',
  },

  // === ZONE 2: PRIMARY RESERVOIR — GAMMA POD (#24..#30) ===
  24: {
    creatureKey: 'creature_24',
    displayName: 'TORIN',
    killingStyle: 'Sub-Bass Spillway Concussion',
    techniqueName: 'Gamma Leader Spillway Rumble Crush',
    behaviorPattern: 'Rumbles near the spillway mouth at seismic frequencies before lunging with massive girth.',
    animationStyle: 'sonar_shock',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0xfbbf24,
    strikeRangeM: 20,
    telegraphSec: 1.05,
    cooldownSec: 6.0,
    baseDamage: 22,
    statusEffect: 'knockback',
    deathCauseTitle: 'CONCUSSED & CRUSHED BY TORIN SPILLWAY RUMBLE',
    gearBypassHint: 'Respect spillway exclusion buoys guarded by Gamma Pod leader TORIN',
  },
  25: {
    creatureKey: 'creature_25',
    displayName: 'NERA',
    killingStyle: 'Razor Wingtip Hydro-Slice',
    techniqueName: 'Manta Outflow Whip-Wing Slash',
    behaviorPattern: 'Banks cleanly in strong outflow currents, sweeping elongated pectoral wings in razor-edged arcs.',
    animationStyle: 'fin_slash',
    vfxType: 'slash_arc',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 18,
    telegraphSec: 0.85,
    cooldownSec: 5.2,
    baseDamage: 18,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'SLICED BY NERA MANTA-WING OUTFLOW ARC',
    gearBypassHint: 'Maintain clearance outside main outflow wing sweeps',
  },
  26: {
    creatureKey: 'creature_26',
    displayName: 'ZANE',
    killingStyle: 'Benthic Mud-Plume Blind Strike',
    techniqueName: 'Speckled Belly Sediment Eruption',
    behaviorPattern: 'Explodes out of stirred sand clouds along the South Basin bed with an upward engulfing bite.',
    animationStyle: 'silt_smother',
    vfxType: 'silt_cloud',
    vfxColorHex: 0xa8a29e,
    strikeRangeM: 17,
    telegraphSec: 0.9,
    cooldownSec: 5.5,
    baseDamage: 17,
    statusEffect: 'silt_blind',
    deathCauseTitle: 'BLINDED & BITTEN BY ZANE SEDIMENT ERUPTION',
    gearBypassHint: 'Watch bubbling sand clouds on the South Basin benthic floor',
  },
  27: {
    creatureKey: 'creature_27',
    displayName: 'FAYE',
    killingStyle: 'Synchronized Cove Pincer Trap',
    techniqueName: 'Paired Cove Cross-Flank Clamp',
    behaviorPattern: 'Coordinates calmly with MIRA in southeastern coves before closing in opposite pincer vectors.',
    animationStyle: 'girder_constrict',
    vfxType: 'hypno_flare',
    vfxColorHex: 0x6ee7b7,
    strikeRangeM: 16,
    telegraphSec: 0.95,
    cooldownSec: 5.8,
    baseDamage: 15,
    statusEffect: 'disorient',
    deathCauseTitle: 'TRAPPED IN FAYE & MIRA PAIRED COVE PINCER',
    gearBypassHint: 'Split the Faye-Mira pair vertically when entering southeastern coves',
  },
  28: {
    creatureKey: 'creature_28',
    displayName: 'JORAK',
    killingStyle: 'Territorial Buoy-Zone Savage Maul',
    techniqueName: 'Muscular Flank Buoy-Line Frenzy',
    behaviorPattern: 'Guards Secondary Dam warning buoys furiously, battering anything crossing the perimeter line.',
    animationStyle: 'frenzy_shred',
    vfxType: 'slash_arc',
    vfxColorHex: 0xf87171,
    strikeRangeM: 19,
    telegraphSec: 0.85,
    cooldownSec: 5.0,
    baseDamage: 21,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'MAULED BY JORAK BUOY-PERIMETER FRENZY',
    gearBypassHint: 'Stay outside Secondary Dam perimeter buoys when JORAK patrols',
  },
  29: {
    creatureKey: 'creature_29',
    displayName: 'MIRA',
    killingStyle: 'Gill-Ring Hypnotic Flank Sweep',
    techniqueName: 'Ringed-Gill Escort Tail-Lash',
    behaviorPattern: 'Escorts Faye closely and whips luminous ringed flanks across pursuing divers to stun them.',
    animationStyle: 'tail_whip',
    vfxType: 'hypno_flare',
    vfxColorHex: 0xfef08a,
    strikeRangeM: 16,
    telegraphSec: 0.9,
    cooldownSec: 5.6,
    baseDamage: 15,
    statusEffect: 'electro_stun',
    deathCauseTitle: 'STUNNED BY MIRA RINGED-GILL TAIL-LASH',
    gearBypassHint: 'Engage shield or dive away from Faye & Mira escort pair',
  },
  30: {
    creatureKey: 'creature_30',
    displayName: 'SOREN',
    killingStyle: 'Spillway Gate Whirlpool Maelstrom',
    techniqueName: 'Broad-Fluke Eddy Funnel Pull',
    behaviorPattern: 'Slashes broad tail flukes beside spillway gates to spin up miniature drowning whirlpools.',
    animationStyle: 'vortex_spin',
    vfxType: 'suction_vortex',
    vfxColorHex: 0x93c5fd,
    strikeRangeM: 20,
    telegraphSec: 0.95,
    cooldownSec: 5.4,
    baseDamage: 19,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'PULLED UNDER BY SOREN SPILLWAY WHIRLPOOL FUNNEL',
    gearBypassHint: 'Avoid spillway intake eddies or use propulsion burst to break spin',
  },

  // === ZONE 3: SECONDARY RESERVOIR — LITTORAL PACK-HUNTERS (#31..#40) ===
  31: {
    creatureKey: 'creature_31',
    displayName: 'SKARR',
    killingStyle: 'Pack Alpha Coordinated Ambush',
    techniqueName: 'Crimson-Stripe Reed-Bed Throat Lunge',
    behaviorPattern: 'Signals Littoral Pack around western reed beds before bursting straight for the target neck.',
    animationStyle: 'frenzy_shred',
    vfxType: 'slash_arc',
    vfxColorHex: 0xdc2626,
    strikeRangeM: 12,
    telegraphSec: 0.75,
    cooldownSec: 4.5,
    baseDamage: 14,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'FELLED BY SKARR PACK-ALPHA REED LUNGE',
    gearBypassHint: 'Watch western reed shadows and repel SKARR with spear/firearm or boat',
  },
  32: {
    creatureKey: 'creature_32',
    displayName: 'FLICK',
    killingStyle: 'Lightning Shallows Pursuit',
    techniqueName: 'High-Tempo Herding Ankle-Snap',
    behaviorPattern: 'Darts at extreme burst speed across shallow sandflats, nipping heels to herd prey toward SKARR.',
    animationStyle: 'fin_slash',
    vfxType: 'breach_splash',
    vfxColorHex: 0xbef264,
    strikeRangeM: 11,
    telegraphSec: 0.6,
    cooldownSec: 3.8,
    baseDamage: 10,
    statusEffect: 'knockback',
    deathCauseTitle: 'CORNERED & BITTEN BY FLICK SHALLOW HERD SPRINT',
    gearBypassHint: 'Keep moving toward deep water when crossing shallow sandflats',
  },
  33: {
    creatureKey: 'creature_33',
    displayName: 'GRIM',
    killingStyle: 'Needle-Tooth Clamp & Twist',
    techniqueName: 'Heavy-Jaw Serated Death Twist',
    behaviorPattern: 'Flanks beside SKARR, locks overlapping needle teeth onto limbs, and twists to shred gear.',
    animationStyle: 'death_roll',
    vfxType: 'slash_arc',
    vfxColorHex: 0xf8fafc,
    strikeRangeM: 12,
    telegraphSec: 0.85,
    cooldownSec: 4.8,
    baseDamage: 13,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'SHREDDED BY GRIM NEEDLE-TOOTH DEATH TWIST',
    gearBypassHint: 'Equip Aegis Shield before swimming the Central Secondary Channel',
  },
  34: {
    creatureKey: 'creature_34',
    displayName: 'VEX',
    killingStyle: 'Concrete Piling Leap Ambush',
    techniqueName: 'Sunbathe-Perch Pounce Strike',
    behaviorPattern: 'Clambers onto concrete pilings then launches off ledges straight down onto passing swimmers.',
    animationStyle: 'breach_slam',
    vfxType: 'breach_splash',
    vfxColorHex: 0xd9f99d,
    strikeRangeM: 11,
    telegraphSec: 0.8,
    cooldownSec: 4.6,
    baseDamage: 11,
    statusEffect: 'knockback',
    deathCauseTitle: 'POUNCED ON FROM PILINGS BY VEX',
    gearBypassHint: 'Scan concrete piling tops along the western shore before swimming under',
  },
  35: {
    creatureKey: 'creature_35',
    displayName: 'MIRE',
    killingStyle: 'Buried Sand-Bed Bear Trap',
    techniqueName: 'Ochre Silt-Burrow Upward Impale',
    behaviorPattern: 'Lies buried in western silt & gravel flats with only nostrils visible, erupting beneath feet.',
    animationStyle: 'silt_smother',
    vfxType: 'silt_cloud',
    vfxColorHex: 0xb08d57,
    strikeRangeM: 11,
    telegraphSec: 0.75,
    cooldownSec: 5.0,
    baseDamage: 12,
    statusEffect: 'silt_blind',
    deathCauseTitle: 'AMBUSHED FROM SAND BURROW BY MIRE',
    gearBypassHint: 'Swim 2m above ochre sand flats; enable Bio-Sonar Vision [N] to spot buried MIRE',
  },
  36: {
    creatureKey: 'creature_36',
    displayName: 'DART',
    killingStyle: 'Gar-Snout Needle Spear',
    techniqueName: 'Surface-Skimming Lancet Thrust',
    behaviorPattern: 'Skims beneath ripples like a living javelin and spears targets at the water surface.',
    animationStyle: 'crest_gouge',
    vfxType: 'slash_arc',
    vfxColorHex: 0x99f6e4,
    strikeRangeM: 12,
    telegraphSec: 0.65,
    cooldownSec: 4.0,
    baseDamage: 11,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'SPEARED AT SURFACE BY DART LANCET THRUST',
    gearBypassHint: 'Dive below 3m depth to throw off DART surface interception vectors',
  },
  37: {
    creatureKey: 'creature_37',
    displayName: 'SNAG',
    killingStyle: 'Intake Grate Pin & Pull',
    techniqueName: 'Scarred-Snout Grate Anchor Trap',
    behaviorPattern: 'Patrols outflow grates, pinning swimmers backward against drainage grilles.',
    animationStyle: 'girder_constrict',
    vfxType: 'suction_vortex',
    vfxColorHex: 0x848a78,
    strikeRangeM: 12,
    telegraphSec: 0.85,
    cooldownSec: 4.8,
    baseDamage: 12,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'PINNED TO OUTFLOW GRATE BY SNAG',
    gearBypassHint: 'Keep clear of Secondary outflow grates & use Grapple tether escape',
  },
  38: {
    creatureKey: 'creature_38',
    displayName: 'PEBBLE',
    killingStyle: 'Gravel-Bank Pebble Flurry Strike',
    techniqueName: 'Shingle-Camo Ankle Snap',
    behaviorPattern: 'Blends seamlessly into eastern gravel banks before whipping across shoals in a shingle cloud.',
    animationStyle: 'tail_whip',
    vfxType: 'silt_cloud',
    vfxColorHex: 0xa89f91,
    strikeRangeM: 11,
    telegraphSec: 0.8,
    cooldownSec: 4.4,
    baseDamage: 10,
    statusEffect: 'disorient',
    deathCauseTitle: 'STRUCK FROM GRAVEL CAMOUFLAGE BY PEBBLE',
    gearBypassHint: 'Watch shifting river cobbles along the eastern bank in Vision Mode',
  },
  39: {
    creatureKey: 'creature_39',
    displayName: 'RIPTIDE',
    killingStyle: 'Chute-Tailrace Jet Whip',
    techniqueName: 'Turbulent Chute Tail-Slap Throw',
    behaviorPattern: 'Rides fast overflow spillway jets to deliver concussive tail-slaps into churning tailrace foam.',
    animationStyle: 'tail_whip',
    vfxType: 'breach_splash',
    vfxColorHex: 0x67e8f9,
    strikeRangeM: 12,
    telegraphSec: 0.75,
    cooldownSec: 4.4,
    baseDamage: 13,
    statusEffect: 'knockback',
    deathCauseTitle: 'HURLED INTO CHUTE FOAM BY RIPTIDE TAIL-WHIP',
    gearBypassHint: 'Stay outside Secondary overflow chute tailrace turbulence',
  },
  40: {
    creatureKey: 'creature_40',
    displayName: 'ECHO',
    killingStyle: 'Footstep-Triggered Acoustic Ambush',
    techniqueName: 'Sonar-Bark Triangulated Pack Call',
    behaviorPattern: 'Detects shore footsteps, emits rapid clicking-barks to rally packmates, then darts in from flank.',
    animationStyle: 'sonar_shock',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0xfacc15,
    strikeRangeM: 12,
    telegraphSec: 0.75,
    cooldownSec: 4.5,
    baseDamage: 11,
    statusEffect: 'disorient',
    deathCauseTitle: 'TRACKED BY FOOTSTEPS & MAULED BY ECHO',
    gearBypassHint: 'Walk softly or swim wide of shoreline perimeter when ECHO barks',
  },
};

/**
 * 10 Strictly Unique Killing Styles & Techniques for the 10 Compulsory Primary Reservoir Giants.
 */
export const PRIMARY_GIANT_COMBAT_PROFILES: Record<GiantCreatureId, CreatureCombatProfile> = {
  giant_freshwater_croc: {
    creatureKey: 'giant_freshwater_croc',
    displayName: 'Giant Freshwater Crocodile',
    killingStyle: 'Orbital Apex Death-Roll',
    techniqueName: 'Titanis Submerged Timber Death-Roll',
    behaviorPattern: 'Stalks beneath drowned forest trunks, clamps armored jaws, and spins explosively to tear prey apart.',
    animationStyle: 'death_roll',
    vfxType: 'silt_cloud',
    vfxColorHex: 0x7a8a4b,
    strikeRangeM: 18,
    telegraphSec: 0.9,
    cooldownSec: 5.2,
    baseDamage: 26,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'DISMEMBERED IN TITANIS CROC DEATH-ROLL',
    gearBypassHint: 'Avoid submerged forest crowns or board heavy Patrol Boat / Submersible',
  },
  freshwater_shark: {
    creatureKey: 'freshwater_shark',
    displayName: 'Large Freshwater-Adapted Shark',
    killingStyle: 'Pelagic Wake-Lock Frenzy',
    techniqueName: 'Lacustris High-Speed Saw-Thrash',
    behaviorPattern: 'Circles wide around open water ridges before accelerating into a head-thrashing slicing pass.',
    animationStyle: 'frenzy_shred',
    vfxType: 'slash_arc',
    vfxColorHex: 0xdbe6ef,
    strikeRangeM: 20,
    telegraphSec: 0.8,
    cooldownSec: 4.8,
    baseDamage: 24,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'SHREDDED BY LACUSTRIS SHARK FRENZY THRASH',
    gearBypassHint: 'Deploy Bio-Sonar [N] to intercept pelagic pass angles and boost clear',
  },
  giant_octopus: {
    creatureKey: 'giant_octopus',
    displayName: 'Giant Octopus',
    killingStyle: 'Chromatic Ink & Beak Strangle',
    techniqueName: 'Gigas Eight-Arm Mantle Constriction',
    behaviorPattern: 'Drops rock-texture camouflage in ruins, clouds water in dark ink, and constricts with chitin beak.',
    animationStyle: 'tentacle_strangle',
    vfxType: 'ink_burst',
    vfxColorHex: 0x3b0764,
    strikeRangeM: 17,
    telegraphSec: 1.0,
    cooldownSec: 5.8,
    baseDamage: 23,
    statusEffect: 'silt_blind',
    deathCauseTitle: 'CONSTRICTED IN INK BY GIANT OCTOPUS',
    gearBypassHint: 'Scan abandoned concrete ruins in Vision Mode [N] to spot camouflage',
  },
  megalodon: {
    creatureKey: 'megalodon',
    displayName: 'Megalodon',
    killingStyle: 'Prehistoric Abyssal Breach Crusher',
    techniqueName: 'Otodus Hydro-Pressure Jaw Breach',
    behaviorPattern: 'Ascends silently from below at 16m/s with 2-meter jaws wide open, crushing subs and hulls mid-column.',
    animationStyle: 'breach_slam',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xef4444,
    strikeRangeM: 28,
    telegraphSec: 1.1,
    cooldownSec: 6.4,
    baseDamage: 38,
    statusEffect: 'knockback',
    deathCauseTitle: 'CRUSHED IN MEGALODON ABYSSAL BREACH JAWS',
    gearBypassHint: 'Remain in Heavy Submersible above 25m or flee trench immediately',
  },
  giant_catfish: {
    creatureKey: 'giant_catfish',
    displayName: 'Giant Freshwater Catfish',
    killingStyle: 'Abyssal Silt-Vacuum Gullet',
    techniqueName: 'Colossus Benthic Vacuum Swallow',
    behaviorPattern: 'Sweeps tactile whiskers through silt and creates sudden negative-pressure suction to swallow prey whole.',
    animationStyle: 'suction_inhale',
    vfxType: 'suction_vortex',
    vfxColorHex: 0xb5a88f,
    strikeRangeM: 16,
    telegraphSec: 0.95,
    cooldownSec: 5.5,
    baseDamage: 20,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'INHALED INTO COLOSSUS CATFISH GULLET VORTEX',
    gearBypassHint: 'Stay clear of silt basin floor vacuums and thrust away on barbel flash',
  },
  giant_eel: {
    creatureKey: 'giant_eel',
    displayName: 'Giant Freshwater Eel',
    killingStyle: 'Crevice Bio-Voltaic Coil',
    techniqueName: 'Maxima High-Amperage Lightning Coil',
    behaviorPattern: 'Snakes out of crevice roots and wraps body in tight coils while discharging crackling electric arcs.',
    animationStyle: 'electro_coil',
    vfxType: 'electro_arcs',
    vfxColorHex: 0x6ee7b7,
    strikeRangeM: 17,
    telegraphSec: 0.85,
    cooldownSec: 5.0,
    baseDamage: 22,
    statusEffect: 'electro_stun',
    deathCauseTitle: 'SHOCKED BY GIANT EEL CREVICE LIGHTNING COIL',
    gearBypassHint: 'Equip Aegis Shield or submersible insulation near flooded forest roots',
  },
  giant_snakehead: {
    creatureKey: 'giant_snakehead',
    displayName: 'Giant Snakehead',
    killingStyle: 'Canopy-Dart Throat Ambush',
    techniqueName: 'Imperator Reed-Burst Fang Rip',
    behaviorPattern: 'Hovers concealed among reeds then fires horizontally like a missile to rip exposed targets.',
    animationStyle: 'hypno_lunge',
    vfxType: 'slash_arc',
    vfxColorHex: 0xf59e0b,
    strikeRangeM: 16,
    telegraphSec: 0.7,
    cooldownSec: 4.5,
    baseDamage: 18,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'AMBUSHED IN REEDS BY GIANT SNAKEHEAD FANG RIP',
    gearBypassHint: 'Avoid low-visibility reed shelves along the eastern primary shore',
  },
  giant_sturgeon: {
    creatureKey: 'giant_sturgeon',
    displayName: 'Giant Freshwater Sturgeon',
    killingStyle: 'Armored Scute Kinetic Ram',
    techniqueName: 'Gigantus Bony-Plate Breakwater Ram',
    behaviorPattern: 'Drops nose down along rocky valley ridges and rams straight forward with razor-edged scute plates.',
    animationStyle: 'scute_ram',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xd1d5db,
    strikeRangeM: 18,
    telegraphSec: 1.0,
    cooldownSec: 5.8,
    baseDamage: 22,
    statusEffect: 'knockback',
    deathCauseTitle: 'BATTERED BY GIANT STURGEON ARMORED SCUTE RAM',
    gearBypassHint: 'Evade sideways off rocky valley axes during giant sturgeon charge',
  },
  giant_predatory_fish: {
    creatureKey: 'giant_predatory_fish',
    displayName: 'Giant Predatory Fish (Goliath Tigerfish)',
    killingStyle: 'Razor-Tooth Interlocking Shear',
    techniqueName: 'Hydrocynus Twin-Slice Pack Strike',
    behaviorPattern: 'Darts back and forth over submerged ridges, delivering rapid overlapping razor slashes.',
    animationStyle: 'fin_slash',
    vfxType: 'slash_arc',
    vfxColorHex: 0xf87171,
    strikeRangeM: 17,
    telegraphSec: 0.7,
    cooldownSec: 4.2,
    baseDamage: 20,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'LACE-SHREDDED BY GOLIATH TIGERFISH RAZOR SHEAR',
    gearBypassHint: 'Wear Aegis Shield around northern underwater mountain ridges',
  },
  giant_cave_dweller: {
    creatureKey: 'giant_cave_dweller',
    displayName: 'Giant Cave-Dwelling Aquatic Creature',
    killingStyle: 'Bioluminescent Hypno-Ambush',
    techniqueName: 'Speleoichthys Esca-Flash Cavern Snap',
    behaviorPattern: 'Flashes hypnotic cyan cavern lure to dazzle helmet sensors before clamping down inside dark vaults.',
    animationStyle: 'hypno_lunge',
    vfxType: 'hypno_flare',
    vfxColorHex: 0x22d3ee,
    strikeRangeM: 18,
    telegraphSec: 0.9,
    cooldownSec: 5.4,
    baseDamage: 25,
    statusEffect: 'disorient',
    deathCauseTitle: 'DAZZLED & CRUSHED BY CAVE-DWELLER ESCA AMBUSH',
    gearBypassHint: 'Do not follow cyan lure blooms inside dark underwater caverns',
  },
};

/**
 * Unique Realistic Behaviors, Techniques, Animations & VFX for Marine Wildlife in OceanEcosystem.
 * (Strictly realistic marine species — zero monsters in Ocean!)
 */
export const OCEAN_CREATURE_COMBAT_PROFILES: Record<string, CreatureCombatProfile> = {
  'Great White Shark': {
    creatureKey: 'ocean_great_white',
    displayName: 'Great White Shark',
    killingStyle: 'Polaris Vertical Breach Ambush',
    techniqueName: 'Great White Torpedo Strike',
    behaviorPattern: 'Cruises continental shelf depths, drops vertically, then rockets upward in an apex ambush.',
    animationStyle: 'breach_slam',
    vfxType: 'breach_splash',
    vfxColorHex: 0xf1f5f9,
    strikeRangeM: 18,
    telegraphSec: 0.85,
    cooldownSec: 5.4,
    baseDamage: 24,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'MAULED BY GREAT WHITE SHARK POLARIS AMBUSH',
    gearBypassHint: 'Stay inside Submersible cage along the Continental Shelf drop-off',
  },
  'Scalloped Hammerhead Shark': {
    creatureKey: 'ocean_hammerhead',
    displayName: 'Scalloped Hammerhead Shark',
    killingStyle: 'Cephalofoil Electro-Sensory Sweep',
    techniqueName: 'Hammerhead Bio-Radar Pin & Bite',
    behaviorPattern: 'Sweeps broad hammer-head back and forth to lock bio-electric prey before pinning targets down.',
    animationStyle: 'crest_gouge',
    vfxType: 'electro_arcs',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 16,
    telegraphSec: 0.85,
    cooldownSec: 5.0,
    baseDamage: 18,
    statusEffect: 'disorient',
    deathCauseTitle: 'TRACKED & BITTEN BY SCALLOPED HAMMERHEAD',
    gearBypassHint: 'Power down active ROV/Sub beacon lights briefly when Hammerhead sweeps',
  },
  'Tiger Shark': {
    creatureKey: 'ocean_tiger_shark',
    displayName: 'Tiger Shark',
    killingStyle: 'Saw-Tooth Reef Cruiser Tear',
    techniqueName: 'Cockscomb Lateral Jaw Saw',
    behaviorPattern: 'Cruises coral reef shelves slowly before swinging sideways jaws with serrated cockscomb teeth.',
    animationStyle: 'death_roll',
    vfxType: 'slash_arc',
    vfxColorHex: 0xfb923c,
    strikeRangeM: 16,
    telegraphSec: 0.9,
    cooldownSec: 5.2,
    baseDamage: 20,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'TORN BY TIGER SHARK SERRATED SAW-JAW',
    gearBypassHint: 'Evade laterally along Tropical Coral Reef ledges',
  },
  'Orca (Killer Whale)': {
    creatureKey: 'ocean_orca',
    displayName: 'Orca (Killer Whale)',
    killingStyle: 'Apex Pod Wave-Wash & Tail Slam',
    techniqueName: 'Orca Karate-Fluke Concussion',
    behaviorPattern: 'Hunts with calculated precision, rolling onto flank to stun prey with a towering tail fluke slam.',
    animationStyle: 'tail_whip',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xf8fafc,
    strikeRangeM: 20,
    telegraphSec: 0.95,
    cooldownSec: 5.6,
    baseDamage: 24,
    statusEffect: 'knockback',
    deathCauseTitle: 'STUNNED BY ORCA APEX TAIL-FLUKE SLAM',
    gearBypassHint: 'Keep safe observation distance from pelagic Orca hunting pods',
  },
  'Sperm Whale': {
    creatureKey: 'ocean_sperm_whale',
    displayName: 'Sperm Whale',
    killingStyle: '230-Decibel Sonar Stun Click',
    techniqueName: 'Abyssal Coda Acoustic Concussion',
    behaviorPattern: 'Emits deafening sonar clicks that rattle dive gear before sweeping its blunt head aside.',
    animationStyle: 'sonar_shock',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0x94a3b8,
    strikeRangeM: 22,
    telegraphSec: 1.1,
    cooldownSec: 6.5,
    baseDamage: 16,
    statusEffect: 'disorient',
    deathCauseTitle: 'OVERWHELMED BY SPERM WHALE SONAR CODA BLAST',
    gearBypassHint: 'Respect deep-ocean diving corridors used by foraging Sperm Whales',
  },
  'Humpback Anglerfish': {
    creatureKey: 'ocean_anglerfish',
    displayName: 'Humpback Anglerfish',
    killingStyle: 'Bioluminescent Esca Lure Trap',
    techniqueName: 'Trench Esca Needle-Snap',
    behaviorPattern: 'Dangles glowing cyan esca in oceanic trench blackness then springs backward-hinged jaws shut.',
    animationStyle: 'gullet_swallow',
    vfxType: 'hypno_flare',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 12,
    telegraphSec: 0.75,
    cooldownSec: 4.5,
    baseDamage: 15,
    statusEffect: 'disorient',
    deathCauseTitle: 'SNARED BY ANGLERFISH ESCA LURE TRAP',
    gearBypassHint: 'Inspect Trench bioluminescence using Vision Mode [N] before closing',
  },
  'Pelican Gulper Eel': {
    creatureKey: 'ocean_gulper_eel',
    displayName: 'Pelican Gulper Eel',
    killingStyle: 'Balloon-Pouch Unhinged Envelope',
    techniqueName: 'Pelican Abyssal Pouch Engulf',
    behaviorPattern: 'Swings huge distensible pelican-pouch jaw wide open around trench prey and seals shut.',
    animationStyle: 'mucus_envelope',
    vfxType: 'suction_vortex',
    vfxColorHex: 0x334155,
    strikeRangeM: 13,
    telegraphSec: 0.85,
    cooldownSec: 4.8,
    baseDamage: 14,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'ENGULFED BY PELICAN GULPER EEL POUCH',
    gearBypassHint: 'Steer Submersible clear of inflated gulper silhouettes at -74m',
  },
  'Sloane Viperfish': {
    creatureKey: 'ocean_viperfish',
    displayName: 'Sloane Viperfish',
    killingStyle: 'Translucent Needle-Fang Javelin',
    techniqueName: 'Abyssal Viper Spine-Lunge',
    behaviorPattern: 'Unlocks spine vertically and rockets forward with oversized glass-like fangs.',
    animationStyle: 'fin_slash',
    vfxType: 'slash_arc',
    vfxColorHex: 0x6366f1,
    strikeRangeM: 12,
    telegraphSec: 0.65,
    cooldownSec: 4.0,
    baseDamage: 13,
    statusEffect: 'crush_bleed',
    deathCauseTitle: 'IMPALED BY SLOANE VIPERFISH NEEDLE FANGS',
    gearBypassHint: 'Maintain hull shields across the Abyssal Plain twilight floor',
  },
  'Oceanic Manta Ray': {
    creatureKey: 'ocean_manta_ray',
    displayName: 'Oceanic Manta Ray',
    killingStyle: 'Defensive Wing-Wake Vortex',
    techniqueName: 'Pelagic Sombrero Wing-Wash',
    behaviorPattern: 'Peaceful filter feeder; if crowded tightly, executes an evasive barrel roll creating wake push.',
    animationStyle: 'vortex_spin',
    vfxType: 'pressure_ring',
    vfxColorHex: 0xe2e8f0,
    strikeRangeM: 11,
    telegraphSec: 1.0,
    cooldownSec: 7.0,
    baseDamage: 4,
    statusEffect: 'knockback',
    deathCauseTitle: 'SWEPT ASIDE BY MANTA RAY DEFENSIVE WAKE',
    gearBypassHint: 'Give Oceanic Manta Rays space while they barrel-feed on plankton',
  },
  'Spotted Eagle Ray': {
    creatureKey: 'ocean_eagle_ray',
    displayName: 'Spotted Eagle Ray',
    killingStyle: 'Tail-Barb Startle Whip',
    techniqueName: 'Rocky-Reef Venomous Tail Flick',
    behaviorPattern: 'Forages shellfish near rocky reefs; lashes tail base defensively only when cornered.',
    animationStyle: 'barbel_sting',
    vfxType: 'slash_arc',
    vfxColorHex: 0xfef08a,
    strikeRangeM: 10,
    telegraphSec: 0.9,
    cooldownSec: 6.2,
    baseDamage: 9,
    statusEffect: 'disorient',
    deathCauseTitle: 'STUNG BY SPOTTED EAGLE RAY DEFENSIVE BARB',
    gearBypassHint: 'Do not corner Spotted Eagle Rays against Rocky Reef overhangs',
  },
  'California Sea Lion': {
    creatureKey: 'ocean_sea_lion',
    displayName: 'California Sea Lion',
    killingStyle: 'Kelp-Canopy Barrel Nip',
    techniqueName: 'Bull Sea Lion Territorial Bark-Charge',
    behaviorPattern: 'Weaves acrobatically through kelp fronds and charges divers entering breeding territories.',
    animationStyle: 'hypno_lunge',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0xa8896c,
    strikeRangeM: 11,
    telegraphSec: 0.75,
    cooldownSec: 5.5,
    baseDamage: 8,
    statusEffect: 'knockback',
    deathCauseTitle: 'DRIVEN OFF BY TERRITORIAL SEA LION CHARGE',
    gearBypassHint: 'Slow propulsion inside Kelp Forest rookeries',
  },
  'Blue Whale': {
    creatureKey: 'ocean_blue_whale',
    displayName: 'Blue Whale',
    killingStyle: 'Baleen Slipstream Wake Surge',
    techniqueName: 'Leviathan Lunge-Feeding Bow Wave',
    behaviorPattern: 'Non-aggressive giant; massive lunge-feeding sweeps create powerful bow wakes if approached too close.',
    animationStyle: 'tectonic_slam',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x94a3b8,
    strikeRangeM: 16,
    telegraphSec: 1.4,
    cooldownSec: 8.5,
    baseDamage: 6,
    statusEffect: 'knockback',
    deathCauseTitle: 'BUFFETED BY BLUE WHALE FEEDING BOW WAVE',
    gearBypassHint: 'Keep 20m clear of filter-feeding baleen whales',
  },
  'Humpback Whale': {
    creatureKey: 'ocean_humpback_whale',
    displayName: 'Humpback Whale',
    killingStyle: 'Bubble-Net Spiraling Breaching Wake',
    techniqueName: 'Pectoral Bubble-Net Curtain',
    behaviorPattern: 'Spirals upward exhaling concentric bubble-nets and slaps long white pectoral flippers.',
    animationStyle: 'breach_slam',
    vfxType: 'breach_splash',
    vfxColorHex: 0xe2e8f0,
    strikeRangeM: 14,
    telegraphSec: 1.3,
    cooldownSec: 8.0,
    baseDamage: 5,
    statusEffect: 'knockback',
    deathCauseTitle: 'TOSSED BY HUMPBACK WHALE BUBBLE-NET BREACH',
    gearBypassHint: 'Avoid rising spiral bubble curtains in Open Ocean',
  },
  'Bottlenose Dolphin Pod': {
    creatureKey: 'ocean_dolphin',
    displayName: 'Bottlenose Dolphin Pod',
    killingStyle: 'Echolocation Bow-Riding Pulse',
    techniqueName: 'Shallow Coastal Tail-Walk Splash',
    behaviorPattern: 'Playfully rides vessel bow wakes; emits brisk click-pulses and energetic surface tail slaps.',
    animationStyle: 'sonar_shock',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 10,
    telegraphSec: 1.0,
    cooldownSec: 7.5,
    baseDamage: 2,
    statusEffect: 'none',
    deathCauseTitle: 'JOLTED BY DOLPHIN POD SONAR CLICK BURST',
    gearBypassHint: 'Friendly coastal swimmers; no lethal threat',
  },
  'Whale Shark': {
    creatureKey: 'ocean_whale_shark',
    displayName: 'Whale Shark',
    killingStyle: 'Filter-Sieve Suction Draft',
    techniqueName: 'Gentle Plankton Funnel Current',
    behaviorPattern: 'Docile filter feeder whose huge gill rakers pull gentle plankton water currents nearby.',
    animationStyle: 'suction_inhale',
    vfxType: 'suction_vortex',
    vfxColorHex: 0xe0f2fe,
    strikeRangeM: 12,
    telegraphSec: 1.5,
    cooldownSec: 9.0,
    baseDamage: 3,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'DRAWN INTO WHALE SHARK PLANKTON DRAFT',
    gearBypassHint: 'Keep clear of Whale Shark filter mouth intake',
  },
  'Green Sea Turtle': {
    creatureKey: 'ocean_green_turtle',
    displayName: 'Green Sea Turtle',
    killingStyle: 'Seagrass Flipper Dart Evasion',
    techniqueName: 'Shell-Tuck Flipper Splash',
    behaviorPattern: 'Grazes seagrass meadows; tucks armor shell and kicks sandy sediment when startled.',
    animationStyle: 'silt_smother',
    vfxType: 'silt_cloud',
    vfxColorHex: 0xbef264,
    strikeRangeM: 7,
    telegraphSec: 1.2,
    cooldownSec: 9.0,
    baseDamage: 1,
    statusEffect: 'none',
    deathCauseTitle: 'STARTLED SEA TURTLE SEDIMENT KICK',
    gearBypassHint: 'Docile herbivore',
  },
  'Hawksbill Sea Turtle': {
    creatureKey: 'ocean_hawksbill_turtle',
    displayName: 'Hawksbill Sea Turtle',
    killingStyle: 'Coral Sponge Beak Snap',
    techniqueName: 'Sponge-Reef Defensive Nip',
    behaviorPattern: 'Forages toxic tube sponges in reefs and gives sharp warning clicks if poked.',
    animationStyle: 'crest_gouge',
    vfxType: 'slash_arc',
    vfxColorHex: 0xfef08a,
    strikeRangeM: 7,
    telegraphSec: 1.2,
    cooldownSec: 9.0,
    baseDamage: 2,
    statusEffect: 'none',
    deathCauseTitle: 'DEFENSIVE HAWKSBILL CORAL NIP',
    gearBypassHint: 'Docile reef grazer',
  },
  'Leatherback Sea Turtle': {
    creatureKey: 'ocean_leatherback_turtle',
    displayName: 'Leatherback Sea Turtle',
    killingStyle: 'Pelagic Hydrofoil Glide Wake',
    techniqueName: 'Carapace-Ridge Deep Current Push',
    behaviorPattern: 'Follows jellyfish blooms down deep ocean walls with sweeping leathery flipper strokes.',
    animationStyle: 'fin_slash',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x94a3b8,
    strikeRangeM: 9,
    telegraphSec: 1.2,
    cooldownSec: 9.0,
    baseDamage: 3,
    statusEffect: 'none',
    deathCauseTitle: 'CLIPPED BY LEATHERBACK DEEP FLIPPER GLIDE',
    gearBypassHint: 'Docile pelagic jellyfish grazer',
  },
};

export const APEX_TITAN_COMBAT_PROFILES: Record<
  'tiamat_prime' | 'aether_chernobog' | 'voraxis',
  CreatureCombatProfile
> = {
  tiamat_prime: {
    creatureKey: 'specimen_00_tiamat_prime',
    displayName: 'TIAMAT-PRIME [SPECIMEN-00]',
    killingStyle: 'Abyssal Infrasound Tectonic Devourer',
    techniqueName: '7.5Hz Hydrostatic Jaw Crushing Pulse',
    behaviorPattern: 'Generates seismic infrasound waves off dam turbines and crushes vessels inside an abyssal feeding vortex.',
    animationStyle: 'tectonic_slam',
    vfxType: 'pressure_ring',
    vfxColorHex: 0x818cf8,
    strikeRangeM: 75,
    telegraphSec: 1.5,
    cooldownSec: 6.0,
    baseDamage: 45,
    statusEffect: 'knockback',
    deathCauseTitle: 'OBLITERATED BY TIAMAT-PRIME 7.5HZ ABYSSAL JAW PULSE',
    gearBypassHint: 'Respect 150m seismic exclusion zone & idle Primary Turbines to soothe irritation',
  },
  aether_chernobog: {
    creatureKey: 'aether_chernobog',
    displayName: 'AETHER-CHERNOBOG [150,000-FT SOVEREIGN]',
    killingStyle: 'Thermonuclear Cherenkov Cavitation',
    techniqueName: 'Gamma-Plasma Hexagonal Barrier Beam',
    behaviorPattern: 'Rises behind a hexagonal magneto-plasma shield before firing sustained cyan Cherenkov plasma beams.',
    animationStyle: 'electro_coil',
    vfxType: 'electro_arcs',
    vfxColorHex: 0x22d3ee,
    strikeRangeM: 95,
    telegraphSec: 1.4,
    cooldownSec: 5.5,
    baseDamage: 52,
    statusEffect: 'electro_stun',
    deathCauseTitle: 'VAPORIZED BY AETHER-CHERNOBOG CHERENKOV GAMMA BEAM',
    gearBypassHint: 'Break line-of-sight behind basalt cavern pillars when beam vents flare',
  },
  voraxis: {
    creatureKey: 'voraxis_apex',
    displayName: 'VORAXIS [THE CATACLYSMIC APEX]',
    killingStyle: 'Cataclysmic Null-Core Gravity Maul',
    techniqueName: 'Void-Core Tri-Realm Cataclysm Pulse',
    behaviorPattern: 'Cycles adaptive bio-armor across water, land, and storm flight while draining titan energy with Null-Core pulses.',
    animationStyle: 'sonar_shock',
    vfxType: 'sonic_ripple',
    vfxColorHex: 0x38bdf8,
    strikeRangeM: 120,
    telegraphSec: 1.3,
    cooldownSec: 5.0,
    baseDamage: 60,
    statusEffect: 'vortex_pull',
    deathCauseTitle: 'CRUSHED BY VORAXIS NULL-CORE CATACLYSM PULSE',
    gearBypassHint: 'Monitor VORAXIS Tracker telemetry & dodge purple Null-Core gravitational arcs',
  },
};

export function getFortyCreatureCombatProfile(id: number): CreatureCombatProfile {
  return FORTY_CREATURE_COMBAT_PROFILES[id];
}

export function getPrimaryGiantCombatProfile(id: GiantCreatureId): CreatureCombatProfile {
  return PRIMARY_GIANT_COMBAT_PROFILES[id];
}

export function getOceanCreatureCombatProfile(name: string): CreatureCombatProfile | undefined {
  return OCEAN_CREATURE_COMBAT_PROFILES[name];
}

interface PooledVfxSlot {
  active: boolean;
  type: CreatureVfxType;
  age: number;
  maxAge: number;
  baseScale: number;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  cloudMesh: THREE.Mesh;
  cloudMat: THREE.MeshBasicMaterial;
  arcMesh: THREE.Mesh;
  arcMat: THREE.MeshBasicMaterial;
}

/**
 * Shared Zero-GC 3D Aquatic Combat & Strike VFX Pool.
 * Renders expanding shockwaves, electric arcs, ink/silt clouds, suction vortices, and razor slash flares.
 */
export class AquaticStrikeVfxPool {
  public readonly root = new THREE.Group();
  private slots: PooledVfxSlot[] = [];
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene, poolSize = 20) {
    this.root.name = 'AquaticStrikeVfxPool';
    const ringGeo = new THREE.TorusGeometry(1.0, 0.14, 7, 24);
    ringGeo.rotateX(Math.PI / 2);
    const cloudGeo = new THREE.IcosahedronGeometry(1.0, 1);
    const arcGeo = new THREE.RingGeometry(0.65, 1.05, 18, 1, 0, Math.PI * 1.15);
    this.disposables.push(ringGeo, cloudGeo, arcGeo);

    for (let i = 0; i < poolSize; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const cloudMat = new THREE.MeshBasicMaterial({
        color: 0x78716c,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const arcMat = new THREE.MeshBasicMaterial({
        color: 0xf87171,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      const arcMesh = new THREE.Mesh(arcGeo, arcMat);
      ringMesh.visible = false;
      cloudMesh.visible = false;
      arcMesh.visible = false;
      this.root.add(ringMesh, cloudMesh, arcMesh);
      this.disposables.push(ringMat, cloudMat, arcMat);

      this.slots.push({
        active: false,
        type: 'pressure_ring',
        age: 0,
        maxAge: 1.2,
        baseScale: 2.0,
        ringMesh,
        ringMat,
        cloudMesh,
        cloudMat,
        arcMesh,
        arcMat,
      });
    }
    scene.add(this.root);
  }

  public spawn(type: CreatureVfxType, colorHex: number, pos: THREE.Vector3, scale = 2.4): void {
    let slot = this.slots.find((s) => !s.active);
    if (!slot) {
      slot = this.slots.reduce((oldest, cur) => (cur.age > oldest.age ? cur : oldest), this.slots[0]);
    }
    slot.active = true;
    slot.type = type;
    slot.age = 0;
    slot.maxAge = type === 'silt_cloud' || type === 'ink_burst' || type === 'mucus_veil' ? 2.1 : 1.15;
    slot.baseScale = Math.max(1.2, scale);

    slot.ringMesh.position.copy(pos);
    slot.cloudMesh.position.copy(pos);
    slot.arcMesh.position.copy(pos);
    slot.ringMat.color.setHex(colorHex);
    slot.cloudMat.color.setHex(colorHex);
    slot.arcMat.color.setHex(colorHex);

    slot.ringMesh.rotation.set(0, Math.random() * Math.PI * 2, 0);
    slot.arcMesh.rotation.set((Math.random() - 0.5) * 1.1, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.8);

    slot.ringMesh.visible =
      type === 'pressure_ring' ||
      type === 'sonic_ripple' ||
      type === 'suction_vortex' ||
      type === 'breach_splash' ||
      type === 'electro_arcs';
    slot.cloudMesh.visible =
      type === 'silt_cloud' || type === 'ink_burst' || type === 'mucus_veil' || type === 'breach_splash';
    slot.arcMesh.visible =
      type === 'slash_arc' || type === 'electro_arcs' || type === 'hypno_flare' || type === 'suction_vortex';
  }

  public update(dt: number): void {
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.ringMesh.visible = false;
        s.cloudMesh.visible = false;
        s.arcMesh.visible = false;
        continue;
      }
      const p = s.age / s.maxAge;
      const fade = 1.0 - p;

      if (s.ringMesh.visible) {
        const ringGrowth = s.type === 'suction_vortex' ? 1.8 - p * 1.3 : 0.4 + p * 2.8;
        s.ringMesh.scale.setScalar(s.baseScale * ringGrowth);
        s.ringMesh.rotation.y += dt * (s.type === 'suction_vortex' ? 9.0 : 3.2);
        s.ringMat.opacity = fade * 0.72;
      }
      if (s.cloudMesh.visible) {
        const puffScale = 0.65 + p * 2.4;
        s.cloudMesh.scale.set(s.baseScale * puffScale, s.baseScale * puffScale * 0.75, s.baseScale * puffScale);
        s.cloudMesh.rotation.y += dt * 0.8;
        s.cloudMat.opacity = Math.sin(Math.min(1, p * 2.5) * Math.PI * 0.5) * fade * 0.55;
      }
      if (s.arcMesh.visible) {
        const arcGrowth = 0.7 + p * 2.1;
        s.arcMesh.scale.setScalar(s.baseScale * arcGrowth);
        s.arcMesh.rotation.z += dt * (s.type === 'electro_arcs' ? 14.0 : 7.5);
        s.arcMat.opacity = fade * 0.88;
      }
    }
  }

  public dispose(): void {
    this.root.parent?.remove(this.root);
    for (let i = 0; i < this.disposables.length; i++) {
      this.disposables[i].dispose();
    }
    this.disposables.length = 0;
  }
}
