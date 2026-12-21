import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  MOVEMENT_CONFIG,
  createStaminaState,
  createTurboState,
  dampScalar,
  getSubmarineZoneSpeedMultiplier,
  stepSprintStamina,
  stepTurboState,
} from '../movementConfig';
import { animateCharacterRig, createCharacterRig, createCobraHelicopter } from '../entities';

describe('Advanced Movement, Speed & Turbo System', () => {
  it('defines strictly ordered centralized speeds across land, swim, dive, helicopter, and submarine', () => {
    const land = MOVEMENT_CONFIG.playerLand;
    assert.ok(land.crouchSpeed < land.walkSpeed);
    assert.ok(land.walkSpeed < land.runSpeed);
    assert.ok(land.runSpeed < land.sprintSpeed);
    assert.ok(land.jumpVelocity > 0);
    assert.ok(land.accel > 0 && land.decel > 0 && land.turnSpeed > 0);

    const swim = MOVEMENT_CONFIG.playerSwim;
    assert.ok(swim.normalSpeed < swim.fastSpeed);
    assert.ok(swim.fastSpeed < swim.normalSpeed * swim.boostMultiplier + 1);
    assert.ok(swim.boostDurationSec > 0 && swim.boostCooldownSec > 0);

    const dive = MOVEMENT_CONFIG.playerDive;
    assert.ok(dive.normalSpeed < dive.maxSpeed);
    assert.ok(dive.verticalSpeed > 0 && dive.deepVerticalSpeed > dive.verticalSpeed);
    assert.ok(dive.turboMultiplier > 1.2);

    const heli = MOVEMENT_CONFIG.helicopter;
    assert.ok(heli.normalSpeed < heli.maxSpeed);
    assert.ok(heli.turboMultiplier > 1.4);
    assert.ok(heli.boostDurationSec > 0 && heli.boostCooldownSec > 0);
    assert.ok(heli.climbSpeed > 0 && heli.descendSpeed > 0);

    const sub = MOVEMENT_CONFIG.submarine;
    assert.ok(sub.cruisingSpeed < sub.maxSpeed);
    assert.ok(sub.reverseSpeed > 0);
    assert.ok(sub.turboMultiplier > 1.4);
    assert.ok(getSubmarineZoneSpeedMultiplier('primordial') > 1.0);
    assert.ok(getSubmarineZoneSpeedMultiplier('ocean') > 1.0);
  });

  it('handles sprint stamina drain, release recovery, exhaustion lockout, and disabled movement', () => {
    const st = createStaminaState(100);
    // Cannot sprint when movement disabled
    assert.equal(stepSprintStamina(st, 0.5, true, true, false), false);
    assert.equal(st.value, 100);

    // Hold sprint while moving drains stamina
    assert.equal(stepSprintStamina(st, 1.0, true, true, true), true);
    assert.ok(st.value < 100);

    // Drain until exhausted
    let ticks = 0;
    while (!st.exhausted && ticks < 200) {
      stepSprintStamina(st, 0.1, true, true, true);
      ticks++;
    }
    assert.equal(st.exhausted, true);
    assert.equal(stepSprintStamina(st, 0.1, true, true, true), false);

    // Release sprint to recover after regen delay
    for (let i = 0; i < 40; i++) {
      stepSprintStamina(st, 0.1, false, false, true);
    }
    assert.equal(st.exhausted, false);
    assert.ok(st.value > MOVEMENT_CONFIG.playerLand.minStaminaToStartSprint);
    assert.equal(stepSprintStamina(st, 0.1, true, true, true), true);
  });

  it('cycles helicopter, submarine, and swim turbo states through activation, duration, cooldown, and ready', () => {
    for (const [dur, cd] of [
      [MOVEMENT_CONFIG.helicopter.boostDurationSec, MOVEMENT_CONFIG.helicopter.boostCooldownSec],
      [MOVEMENT_CONFIG.submarine.boostDurationSec, MOVEMENT_CONFIG.submarine.boostCooldownSec],
      [MOVEMENT_CONFIG.playerSwim.boostDurationSec, MOVEMENT_CONFIG.playerSwim.boostCooldownSec],
    ]) {
      const t = createTurboState();
      const start = stepTurboState(t, 0.05, true, dur, cd, true);
      assert.equal(start.started, true);
      assert.equal(t.active, true);
      assert.ok(t.blend > 0);

      // Step past boost duration -> ends and starts cooldown
      let ended = false;
      for (let i = 0; i < Math.ceil(dur / 0.1) + 5; i++) {
        const res = stepTurboState(t, 0.1, false, dur, cd, true);
        if (res.ended) ended = true;
      }
      assert.equal(ended, true);
      assert.equal(t.active, false);
      assert.ok(t.cooldownRemainingSec > 0);

      // Cannot re-trigger during cooldown
      const blocked = stepTurboState(t, 0.1, true, dur, cd, true);
      assert.equal(blocked.started, false);
      assert.equal(t.active, false);

      // Recover full cooldown
      for (let i = 0; i < Math.ceil(cd / 0.1) + 5; i++) {
        stepTurboState(t, 0.1, false, dur, cd, true);
      }
      assert.equal(t.cooldownRemainingSec, 0);
      assert.equal(t.energyPct, 100);

      // Can re-trigger once cooled down
      const reStart = stepTurboState(t, 0.05, true, dur, cd, true);
      assert.equal(reStart.started, true);
      assert.equal(t.active, true);
    }

    // Damp helper converges smoothly without NaN
    const d = dampScalar(0, 10, 8, 0.1);
    assert.ok(Number.isFinite(d) && d > 0 && d < 10);
  });

  it('animates character rig cleanly across sprint, crouch, fast swim, and dive states', () => {
    const rig = createCharacterRig('engineer');
    animateCharacterRig(rig, 1.2, 0.05, false, 0, false, false, undefined, { isSprinting: true });
    assert.ok(Number.isFinite(rig.body.rotation.x) && rig.body.rotation.x > 0.05);

    animateCharacterRig(rig, 0.5, 0.05, false, 0, false, false, undefined, { isCrouching: true });
    assert.ok(Number.isFinite(rig.body.position.y) && rig.body.position.y < 0);

    animateCharacterRig(rig, 1.1, 0.05, false, 0, true, false, undefined, { isSwimBoosting: true });
    assert.ok(Number.isFinite(rig.leftArm.rotation.x));

    animateCharacterRig(rig, 1.2, 0.05, false, 0, true, false, undefined, { isDiving: true, isSwimBoosting: true });
    assert.ok(Number.isFinite(rig.body.rotation.x) && rig.body.rotation.x > 0.35);
  });

  it('attaches twin afterburner turbo flame cones to both primary and secondary AH-1Z Cobra helicopters', () => {
    for (const variant of ['primary', 'secondary'] as const) {
      const rig = createCobraHelicopter(variant);
      assert.equal(rig.turboFlames.length, 2);
      for (const flame of rig.turboFlames) {
        assert.equal(flame.visible, false);
        assert.ok((flame as THREE.Mesh).isMesh);
      }
    }
  });
});
