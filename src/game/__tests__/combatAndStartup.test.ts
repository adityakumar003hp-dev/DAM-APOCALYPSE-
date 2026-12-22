import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMMO_CATEGORIES,
  IMPACT_MATERIAL_PROFILES,
  STARTUP_TIMELINE,
  WEAPON_COMBAT_PROFILES,
  computeUnifiedCombatDamage,
  evaluateStartupTourCamera,
  getFeedbackMultiplier,
  getReloadPhase,
  getWeaponCombatProfile,
  isFirearmId,
  type ImpactMaterial,
} from '../combatSystem';
import { animateCharacterRig, createCharacterRig } from '../entities';

test('WEAPON_COMBAT_PROFILES defines distinct tactical identities & valid ammo categories', () => {
  const ids = ['m4a1', 'pistol', 'minigun', 'rpg'] as const;
  const reloadStyles = new Set<string>();
  const inspectStyles = new Set<string>();

  for (const id of ids) {
    assert.equal(isFirearmId(id), true);
    const p = getWeaponCombatProfile(id);
    assert.equal(p.id, id);
    assert.ok(p.magCapacity > 0);
    assert.ok(p.damage > 0);
    assert.ok(p.emptyReloadDurationSec > p.reloadDurationSec, `${id} empty reload should take longer than tactical reload`);
    assert.ok(p.drawDurationSec > 0.1);
    assert.ok(p.inspectDurationSec > 0.5);
    assert.ok(AMMO_CATEGORIES[p.ammoCategory], `${id} missing ammo category ${p.ammoCategory}`);
    reloadStyles.add(p.reloadStyle);
    inspectStyles.add(p.inspectStyle);
  }

  assert.equal(isFirearmId('wrench'), false);
  assert.equal(reloadStyles.size, 4, 'Each firearm must use a distinct reload style');
  assert.equal(inspectStyles.size, 4, 'Each firearm must use a distinct inspect style');
});

test('getReloadPhase & getFeedbackMultiplier return deterministic synchronized states', () => {
  assert.equal(getReloadPhase(0), 'ready');
  assert.equal(getReloadPhase(0.15), 'mag_out');
  assert.equal(getReloadPhase(0.5), 'mag_insert');
  assert.equal(getReloadPhase(0.9), 'bolt_rack');
  assert.equal(getReloadPhase(1.0), 'ready');

  assert.ok(getFeedbackMultiplier('subtle') < getFeedbackMultiplier('standard'));
  assert.ok(getFeedbackMultiplier('standard') < getFeedbackMultiplier('cinematic'));
});

test('computeUnifiedCombatDamage handles armor penetration, armor break, overflow, and shield reduction', () => {
  // Unarmored hit applies full raw damage to health
  const raw = computeUnifiedCombatDamage({
    rawDamage: 30,
    health: 100,
    maxHealth: 100,
    armor: 0,
    ammoCategory: 'ball_556',
  });
  assert.equal(raw.hitKind, 'normal');
  assert.equal(raw.armorDamage, 0);
  assert.equal(raw.remainingHealth, 70);

  // Armor penetration ranking: 9mm < 5.56 < 7.62 < HE-AT
  const p9 = computeUnifiedCombatDamage({ rawDamage: 40, health: 100, maxHealth: 100, armor: 100, ammoCategory: 'pistol_9mm' });
  const r556 = computeUnifiedCombatDamage({ rawDamage: 40, health: 100, maxHealth: 100, armor: 100, ammoCategory: 'ball_556' });
  const h762 = computeUnifiedCombatDamage({ rawDamage: 40, health: 100, maxHealth: 100, armor: 100, ammoCategory: 'heavy_762' });
  const heat = computeUnifiedCombatDamage({ rawDamage: 40, health: 100, maxHealth: 100, armor: 100, ammoCategory: 'rocket_he' });
  assert.ok(p9.healthDamage < r556.healthDamage);
  assert.ok(r556.healthDamage < h762.healthDamage);
  assert.ok(h762.healthDamage < heat.healthDamage);
  assert.equal(r556.hitKind, 'armor');

  // Armor break + overflow into health
  const brk = computeUnifiedCombatDamage({
    rawDamage: 60,
    health: 100,
    maxHealth: 100,
    armor: 8,
    ammoCategory: 'pistol_9mm',
  });
  assert.equal(brk.armorBroken, true);
  assert.equal(brk.hitKind, 'armor_break');
  assert.equal(brk.remainingArmor, 0);
  assert.equal(Math.round(brk.armorDamage + brk.healthDamage), 60);

  // Active riot shield reduces effective damage to 35%
  const shielded = computeUnifiedCombatDamage({
    rawDamage: 40,
    health: 100,
    maxHealth: 100,
    armor: 0,
    shieldActive: true,
  });
  assert.equal(shielded.healthDamage, 14);
  assert.equal(shielded.remainingHealth, 86);
});

test('IMPACT_MATERIAL_PROFILES covers concrete, metal, glass, wood, ground, and water distinctly', () => {
  const materials: ImpactMaterial[] = ['concrete', 'metal', 'glass', 'wood', 'ground', 'water'];
  const colors = new Set<number>();
  const freqs = new Set<number>();

  for (const mat of materials) {
    const profile = IMPACT_MATERIAL_PROFILES[mat];
    assert.equal(profile.material, mat);
    assert.ok(profile.count >= 8);
    assert.ok(profile.lifeSec > 0.2);
    assert.ok(profile.gravity > 0);
    colors.add(profile.colorHex);
    freqs.add(profile.audioFreqHz);
  }
  assert.equal(colors.size, 6);
  assert.equal(freqs.size, 6);
});

test('evaluateStartupTourCamera enforces exact 3-stage startup order and seamless Main Menu handoff', () => {
  const s1 = evaluateStartupTourCamera(0.2);
  assert.equal(s1.stage, 'title_reveal');
  assert.equal(s1.label, 'DAM DISASTER 2');

  const s2a = evaluateStartupTourCamera(STARTUP_TIMELINE.titleRevealEndSec + 0.5);
  assert.equal(s2a.stage, 'aerial_flyover');

  const s2b1 = evaluateStartupTourCamera(STARTUP_TIMELINE.aerialFlyoverEndSec + 0.5);
  assert.equal(s2b1.stage, 'dam_tour');
  assert.match(s2b1.label, /SPILLWAY/i);

  const s2b2 = evaluateStartupTourCamera(STARTUP_TIMELINE.damTourEndSec - 0.3);
  assert.equal(s2b2.stage, 'dam_tour');
  assert.match(s2b2.label, /CREST/i);

  const s2c = evaluateStartupTourCamera(STARTUP_TIMELINE.totalTourSec - 0.4);
  assert.equal(s2c.stage, 'final_transition');

  const sEnd = evaluateStartupTourCamera(STARTUP_TIMELINE.totalTourSec);
  assert.equal(sEnd.stage, 'complete');
  assert.equal(sEnd.progress01, 1);
  assert.deepEqual(sEnd.camPos, [-48, 34, 72]);
  assert.deepEqual(sEnd.lookAt, [-12, 24, -18]);
  assert.equal(sEnd.fov, 60);

  // Check continuity across boundary t=0.85, 4.2, 7.6, 9.6 (no large jumps)
  for (const edge of [
    STARTUP_TIMELINE.titleRevealEndSec,
    STARTUP_TIMELINE.aerialFlyoverEndSec,
    STARTUP_TIMELINE.damTourEndSec,
    STARTUP_TIMELINE.totalTourSec,
  ]) {
    const before = evaluateStartupTourCamera(edge - 0.001);
    const after = evaluateStartupTourCamera(edge + 0.001);
    const dist = Math.hypot(
      after.camPos[0] - before.camPos[0],
      after.camPos[1] - before.camPos[1],
      after.camPos[2] - before.camPos[2]
    );
    assert.ok(dist < 1.5, `Camera jump of ${dist.toFixed(2)}m at t=${edge}s`);
  }
});

test('animateCharacterRig differentiates weapon reload styles and reacts to incoming hit stagger', () => {
  const rigA = createCharacterRig('security');
  const rigB = createCharacterRig('security');

  animateCharacterRig(rigA, 0.2, 0.05, true, 0, false, false, {
    reloadProgress: 0.5,
    reloadStyle: 'slide_rack',
  });
  animateCharacterRig(rigB, 0.2, 0.05, true, 0, false, false, {
    reloadProgress: 0.5,
    reloadStyle: 'warhead_tube',
  });
  assert.notEqual(
    rigA.toolRecoilGroup.rotation.x,
    rigB.toolRecoilGroup.rotation.x,
    'Different reload styles should produce distinct weapon tilt poses'
  );
  assert.notEqual(
    rigA.toolRecoilGroup.rotation.z,
    rigB.toolRecoilGroup.rotation.z,
    'Different reload styles should produce distinct weapon roll poses'
  );

  // Incoming hit reaction visibly tilts upper body & avoids NaN
  const rigCalm = createCharacterRig('engineer');
  const rigHit = createCharacterRig('engineer');
  animateCharacterRig(rigCalm, 0, 0.1, false, 0, false, false, undefined, { hitReaction: 0 });
  animateCharacterRig(rigHit, 0, 0.1, false, 0, false, false, undefined, { hitReaction: 0.9, hitReactionDir: 1 });
  assert.ok(Number.isFinite(rigHit.body.rotation.x));
  assert.ok(Math.abs(rigHit.body.rotation.x - rigCalm.body.rotation.x) > 0.05);
  assert.ok(Math.abs(rigHit.body.rotation.z - rigCalm.body.rotation.z) > 0.05);
});
