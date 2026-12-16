import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FORTY_AQUATIC_CREATURES } from '../aquaticCreatureRegistry';
import { FortyCreatureEcosystemCoordinator } from '../aquaticCreatureManagers';
import {
  APEX_TITAN_COMBAT_PROFILES,
  FORTY_CREATURE_COMBAT_PROFILES,
  OCEAN_CREATURE_COMBAT_PROFILES,
  PRIMARY_GIANT_COMBAT_PROFILES,
} from '../creatureCombatProfiles';
import { FORBIDDEN_SECONDARY_AND_OCEAN_MONSTERS, PRIMARY_GIANT_CREATURES } from '../marineCatalog';
import { PrimaryReservoirEcosystem } from '../primaryReservoirHazards';
import { OceanEcosystem } from '../oceanEcosystem';
import { BenthicFloraFaunaManager } from '../benthicEcosystem';
import { getDeepLakeBedHeight } from '../deepLakeExpansion';

describe('Underwater Sand & Gravel Terrain, Sea Flora & Fauna, and Unique Creature Combat Styles', () => {
  it('assigns strictly unique killingStyle and techniqueName to all 40 named creatures, 10 Primary Giants, 18 Ocean hero wildlife, and 3 Apex Titans', () => {
    // 40 Named Creatures
    assert.equal(FORTY_AQUATIC_CREATURES.length, 40);
    const fortyStyles = new Set<string>();
    const fortyTechniques = new Set<string>();
    for (const c of FORTY_AQUATIC_CREATURES) {
      const p = FORTY_CREATURE_COMBAT_PROFILES[c.id];
      assert.ok(p, `Missing combat profile for creature #${c.id} ${c.codeName}`);
      assert.ok(p.killingStyle.trim().length > 4);
      assert.ok(p.techniqueName.trim().length > 4);
      assert.ok(p.behaviorPattern.trim().length > 8);
      fortyStyles.add(p.killingStyle);
      fortyTechniques.add(p.techniqueName);
    }
    assert.equal(fortyStyles.size, 40, 'All 40 named creatures must have distinct killing styles');
    assert.equal(fortyTechniques.size, 40, 'All 40 named creatures must have distinct technique names');

    // 10 Primary Reservoir Giants
    assert.equal(PRIMARY_GIANT_CREATURES.length, 10);
    const giantStyles = new Set<string>();
    const giantTechniques = new Set<string>();
    for (const g of PRIMARY_GIANT_CREATURES) {
      const p = PRIMARY_GIANT_COMBAT_PROFILES[g.id];
      assert.ok(p, `Missing combat profile for Primary Giant ${g.id}`);
      giantStyles.add(p.killingStyle);
      giantTechniques.add(p.techniqueName);
    }
    assert.equal(giantStyles.size, 10, 'All 10 Primary Giants must have distinct killing styles');
    assert.equal(giantTechniques.size, 10, 'All 10 Primary Giants must have distinct technique names');

    // 18 Ocean Hero Wildlife (plus zero forbidden fantasy monsters)
    const oceanEntries = Object.entries(OCEAN_CREATURE_COMBAT_PROFILES);
    assert.equal(oceanEntries.length, 18);
    const oceanStyles = new Set<string>();
    const oceanTechniques = new Set<string>();
    for (const [name, p] of oceanEntries) {
      const lower = name.toLowerCase();
      for (const banned of FORBIDDEN_SECONDARY_AND_OCEAN_MONSTERS) {
        assert.ok(!lower.includes(banned), `Forbidden monster ${name} in Ocean combat profiles`);
      }
      oceanStyles.add(p.killingStyle);
      oceanTechniques.add(p.techniqueName);
    }
    assert.equal(oceanStyles.size, 18, 'All 18 Ocean hero wildlife must have distinct killing styles');
    assert.equal(oceanTechniques.size, 18, 'All 18 Ocean hero wildlife must have distinct technique names');

    // 3 Apex Titans
    const apexList = Object.values(APEX_TITAN_COMBAT_PROFILES);
    assert.equal(apexList.length, 3);
    assert.equal(new Set(apexList.map((a) => a.killingStyle)).size, 3);
    assert.equal(new Set(apexList.map((a) => a.techniqueName)).size, 3);
  });

  it('builds and animates multi-zone BenthicFloraFaunaManager (sand/gravel/kelp/coral/rays/crabs) cleanly in headless mode', () => {
    const scene = new THREE.Scene();
    const bedFn = (x: number, z: number): number => {
      if (z <= -424) return getDeepLakeBedHeight(x, z);
      if (z < -43) return 14;
      return -5.5;
    };
    const benthic = new BenthicFloraFaunaManager(scene, bedFn);
    assert.ok(scene.children.includes(benthic.root));
    assert.ok(benthic.counts.seagrassTufts >= 300);
    assert.ok(benthic.counts.gravelCobbles >= 500);
    assert.ok(benthic.counts.branchingCorals >= 150);
    assert.ok(benthic.counts.benthicRays >= 20);
    assert.ok(benthic.counts.benthicCrabs >= 60);

    // Simulate ticks across water zones
    benthic.update(0.05, 1.0, new THREE.Vector3(-12, 48, -540), false);
    benthic.update(0.05, 1.5, new THREE.Vector3(-40, 28, -140), false);
    benthic.update(0.05, 2.0, new THREE.Vector3(-45, -2.5, 95), false);
    benthic.dispose();
    assert.ok(!scene.children.includes(benthic.root));
  });

  it('triggers telegraph -> strike combat events & telemetry on 40-creature coordinator, Primary Giants, and Ocean wildlife', () => {
    const scene = new THREE.Scene();
    const bedFn = (x: number, z: number) => (z <= -424 ? getDeepLakeBedHeight(x, z) : z < -43 ? 12 : -6);

    // 1. 40-Creature Coordinator Strike Test (target SKARR #31 in Secondary Reservoir)
    const coord = new FortyCreatureEcosystemCoordinator(scene, bedFn);
    const skarr = coord.getCreatureById(31)!;
    let sawSkarrStrike = false;
    for (let s = 0; s < 35; s++) {
      coord.update({
        dt: 0.1,
        elapsed: 5 + s * 0.1,
        cameraPos: skarr.pos.clone(),
        activeProbePos: skarr.pos.clone().add(new THREE.Vector3(1.5, 0, 1.5)),
        playerPos: skarr.pos.clone().add(new THREE.Vector3(1.5, 0, 1.5)),
        playerMovingSpeed: 0,
        boatActive: false,
        boatSpeedKmh: 0,
        deepLakeWaterY: 98,
        primaryWaterY: 57,
        secondaryWaterY: 0,
        primaryTurbineActivity: 0.5,
        primarySpillwayFlowM3s: 30,
        secondarySpillwayFlowM3s: 20,
        waterTemperatureC: 14,
        turbidityNorm: 0.2,
        isStorm: false,
        adaptiveScale: 1,
        mobileMode: false,
      });
      if (coord.lastStrikeEvents.some((ev) => ev.creatureKey === 'creature_31')) {
        sawSkarrStrike = true;
        break;
      }
    }
    assert.ok(sawSkarrStrike, 'Expected SKARR (#31) to complete telegraph -> strike when diver enters strike range');
    const cTelem = coord.getTelemetry(98, 57, 0);
    const skarrTel = cTelem.creatures.find((c) => c.id === 31)!;
    assert.equal(skarrTel.killingStyle, FORTY_CREATURE_COMBAT_PROFILES[31].killingStyle);
    assert.equal(skarrTel.techniqueName, FORTY_CREATURE_COMBAT_PROFILES[31].techniqueName);
    coord.dispose();

    // 2. Primary Giant Strike Test (target giant_freshwater_croc death roll)
    const primaryEco = new PrimaryReservoirEcosystem(scene, bedFn);
    const croc = primaryEco.getGiantById('giant_freshwater_croc')!;
    let sawCrocStrike = false;
    for (let s = 0; s < 35; s++) {
      const targetPos = croc.pos.clone().add(new THREE.Vector3(2.0, 0, 1.0));
      primaryEco.update({
        dt: 0.1,
        elapsed: 10 + s * 0.1,
        waterSurfaceY: 57,
        playerPos: targetPos,
        activePos: targetPos,
        inPrimaryReservoir: true,
        inSubmarine: false,
        inRov: false,
        hasScuba: true,
        hasShield: false,
        morningGloryFlowM3s: 35,
        flashlightOn: false,
      });
      if (primaryEco.lastStrikeEvents.some((ev) => ev.creatureKey === 'giant_freshwater_croc')) {
        sawCrocStrike = true;
        break;
      }
    }
    assert.ok(sawCrocStrike, 'Expected Giant Freshwater Crocodile to complete telegraph -> death roll strike');
    const gTelem = primaryEco.getTelemetry();
    const crocTel = gTelem.find((g) => g.id === 'giant_freshwater_croc')!;
    assert.equal(crocTel.killingStyle, PRIMARY_GIANT_COMBAT_PROFILES.giant_freshwater_croc.killingStyle);
    primaryEco.dispose();

    // 3. Ocean Ecosystem Hero Marine Wildlife Strike Test (target Great White Shark)
    const ocean = new OceanEcosystem(scene, null);
    let sawOceanStrike = false;
    const oceanTelemInit = ocean.getTelemetry(new THREE.Vector3(-108, -26, 738));
    assert.ok(oceanTelemInit.wildlifeSightings.some((w) => w.name === 'Great White Shark' && Boolean(w.killingStyle)));
    // Put observer near Humpback Anglerfish or Great White Shark inside Ocean
    for (let s = 0; s < 35; s++) {
      const targetPos = new THREE.Vector3(-108, -26, 738);
      ocean.update(0.1, 1 + s * 0.1, targetPos, false);
      if (ocean.lastStrikeEvents.length > 0) {
        sawOceanStrike = true;
        break;
      }
    }
    assert.ok(sawOceanStrike, 'Expected Ocean hero marine predator to emit a strike event when approached submerged');
    ocean.dispose();
  });
});
