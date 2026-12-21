import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  MEGA_HABITATS,
  PRIMORDIAL_SPECIES_CATALOG,
  SPECIES_COUNT_BY_HABITAT,
} from '../primordialSpeciesCatalog';
import { PrimordialEcosystemSim } from '../primordialEcosystemSim';
import { buildPrimordialEcosystemVisuals } from '../primordialEcosystemVisuals';
import { VORAXIS_NEST_POS } from '../deepLakeExpansion';

describe('Voraxis Apex Dossier — 210-Species Living Underground Ecosystem', () => {
  it('defines 210 unique species balanced across all 7 Mega Habitats and every trophic role', () => {
    assert.ok(PRIMORDIAL_SPECIES_CATALOG.length >= 200);
    assert.equal(PRIMORDIAL_SPECIES_CATALOG.length, 210);
    assert.equal(MEGA_HABITATS.length, 7);

    const ids = new Set(PRIMORDIAL_SPECIES_CATALOG.map((s) => s.id));
    const commonNames = new Set(PRIMORDIAL_SPECIES_CATALOG.map((s) => s.commonName));
    const scientificNames = new Set(PRIMORDIAL_SPECIES_CATALOG.map((s) => s.scientificName));
    assert.equal(ids.size, 210, 'Every species ID must be unique');
    assert.equal(commonNames.size, 210, 'Every species common name must be unique');
    assert.equal(scientificNames.size, 210, 'Every species scientific name must be unique');

    for (const h of MEGA_HABITATS) {
      assert.equal(SPECIES_COUNT_BY_HABITAT[h.id], 30, `Habitat ${h.id} should host 30 unique species`);
    }

    const categories = new Set(PRIMORDIAL_SPECIES_CATALOG.map((s) => s.category));
    for (const req of [
      'producer',
      'decomposer',
      'herbivore',
      'omnivore',
      'small_predator',
      'large_predator',
      'aquatic_giant',
      'aerial',
      'cave_dweller',
      'rare_undiscovered',
    ]) {
      assert.ok(categories.has(req as typeof PRIMORDIAL_SPECIES_CATALOG[number]['category']), `Missing category ${req}`);
    }
  });

  it('simulates interconnected food web, environmental stress, discovery, and Voraxis territorial responses without NaN', () => {
    const sim = new PrimordialEcosystemSim(false);
    const snap0 = sim.getSnapshot();
    assert.equal(snap0.totalSpecies, 210);
    assert.equal(snap0.activeHabitats, 7);
    assert.ok(snap0.totalLivingPopulation > 10000);

    // Step normal calm cycle near Voraxis Sanctuary
    for (let i = 0; i < 6; i++) {
      sim.step({
        dt: 0.25,
        elapsed: i * 0.25,
        probePos: { x: VORAXIS_NEST_POS.x, y: VORAXIS_NEST_POS.y, z: VORAXIS_NEST_POS.z + 40 },
        visionModeActive: true,
        voraxisPos: VORAXIS_NEST_POS,
        voraxisAwakened: false,
        voraxisEvolutionTier: 1,
        voraxisBehaviorState: 'DORMANT',
        voraxisActiveAbilityIds: [],
        chernobogAwakened: false,
      });
    }
    const calmSnap = sim.getSnapshot();
    assert.equal(
      calmSnap.habitats.find((h) => h.id === 'voraxis_sanctuary')?.env.wildlifeResponse,
      'calm_protected'
    );

    // Trigger Voraxis SEISMIC_ROAR -> evasive species flee while sanctuary symbiotes stay aligned
    for (let i = 0; i < 4; i++) {
      sim.step({
        dt: 0.25,
        elapsed: 10 + i * 0.25,
        probePos: { x: 0, y: -150, z: -1500 },
        visionModeActive: false,
        voraxisPos: VORAXIS_NEST_POS,
        voraxisAwakened: true,
        voraxisEvolutionTier: 3,
        voraxisBehaviorState: 'DEFENDING',
        voraxisActiveAbilityIds: ['SEISMIC_ROAR'],
        chernobogAwakened: false,
      });
    }
    const roarSnap = sim.getSnapshot();
    const fleeingSp = PRIMORDIAL_SPECIES_CATALOG.find((s) => s.voraxisAffinity === 'disturbance_flee')!;
    const symbioteSp = PRIMORDIAL_SPECIES_CATALOG.find((s) => s.voraxisAffinity === 'guardian_symbiote')!;
    assert.equal(roarSnap.speciesStates[fleeingSp.id].voraxisResponse, 'fleeing_disturbance');
    assert.notEqual(roarSnap.speciesStates[symbioteSp.id].voraxisResponse, 'fleeing_disturbance');

    // Environmental disturbance raises stress & stabilizes cleanly
    sim.triggerHabitatDisturbance('abyssal_ocean', 'oxygen_drop');
    assert.equal(sim.habitatEnv.abyssal_ocean.activeDisturbance, 'Hypoxic Layer');
    sim.step({
      dt: 0.25,
      elapsed: 20,
      probePos: { x: 0, y: -240, z: -1620 },
      visionModeActive: false,
      voraxisPos: VORAXIS_NEST_POS,
      voraxisAwakened: false,
      voraxisEvolutionTier: 1,
      voraxisBehaviorState: 'DORMANT',
      voraxisActiveAbilityIds: [],
      chernobogAwakened: false,
    });
    sim.step({
      dt: 0.25,
      elapsed: 20.3,
      probePos: { x: 0, y: -240, z: -1620 },
      visionModeActive: false,
      voraxisPos: VORAXIS_NEST_POS,
      voraxisAwakened: false,
      voraxisEvolutionTier: 1,
      voraxisBehaviorState: 'DORMANT',
      voraxisActiveAbilityIds: [],
      chernobogAwakened: false,
    });
    const distSnap = sim.getSnapshot();
    assert.ok(Number.isFinite(distSnap.totalLivingPopulation));
    assert.ok(distSnap.environmentalHealthPct >= 0 && distSnap.environmentalHealthPct <= 100);

    sim.triggerHabitatDisturbance('abyssal_ocean', 'calm_stabilize');
    assert.equal(sim.habitatEnv.abyssal_ocean.activeDisturbance, null);

    // Discovery scanning & habitat pulse survey
    const beforeDisc = sim.getSnapshot().discoveredSpecies;
    const added = sim.surveyHabitat('crystalline_depths', 4);
    assert.equal(added, 4);
    assert.equal(sim.getSnapshot().discoveredSpecies, beforeDisc + 4);
  });

  it('constructs Crystalline Depths & instanced wildlife visuals and disposes cleanly', () => {
    const parent = new THREE.Group();
    const visuals = buildPrimordialEcosystemVisuals(parent);
    assert.equal(visuals.crystalSpireCount, 18);
    assert.ok(visuals.livingInstanceCount >= 160);
    assert.ok(parent.getObjectByName('Habitat05CrystallineDepths'));

    const sim = new PrimordialEcosystemSim(false);
    visuals.update(1.2, new THREE.Vector3(0, -140, -1500), VORAXIS_NEST_POS, sim);
    assert.equal(visuals.root.visible, true);
    visuals.update(1.4, new THREE.Vector3(0, 60, 40), VORAXIS_NEST_POS, sim);
    assert.equal(visuals.root.visible, false);

    visuals.dispose();
    assert.equal(parent.children.length, 0);
  });
});
