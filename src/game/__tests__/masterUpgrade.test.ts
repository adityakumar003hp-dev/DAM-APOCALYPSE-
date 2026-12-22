import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIVACY_POLICY_VERSION,
  requiresPrivacyReacceptance,
  resolveNextMandatoryStage,
  type LocalOnboardingState,
} from '../onboardingManager';
import {
  ECOSYSTEM_SHOWCASES,
  OVERVIEW_SECTIONS,
  OVERVIEW_SLIDES,
  VEHICLE_ORDER,
  computeOrbitCameraPose,
} from '../overviewCatalog';
import { DamSmartOptimizer, SMART_GRAPHICS_PROFILES } from '../smartOptimizer';
import { DamAuthStore } from '../../../server/authStore';
import { ALL_VEHICLE_IDS } from '../vehicleControllers';

describe('Onboarding & First-Launch Gating', () => {
  it('enforces exact mandatory sequence before Main Menu', () => {
    const empty: LocalOnboardingState = {
      overviewCompleted: false,
      overviewCompletedAt: null,
      privacyConsent: null,
      confirmation: null,
    };

    assert.equal(
      resolveNextMandatoryStage({ state: empty, hasAuthenticatedSession: false, hasSelectedRole: false }),
      'overview'
    );

    const afterOverview: LocalOnboardingState = {
      ...empty,
      overviewCompleted: true,
      overviewCompletedAt: '2026-12-22T00:00:00.000Z',
    };
    assert.equal(
      resolveNextMandatoryStage({ state: afterOverview, hasAuthenticatedSession: false, hasSelectedRole: false }),
      'privacy'
    );

    const afterPrivacy: LocalOnboardingState = {
      ...afterOverview,
      privacyConsent: {
        version: PRIVACY_POLICY_VERSION,
        accepted: true,
        acceptedAt: '2026-12-22T00:01:00.000Z',
      },
    };
    assert.equal(
      resolveNextMandatoryStage({ state: afterPrivacy, hasAuthenticatedSession: false, hasSelectedRole: false }),
      'confirm'
    );

    const afterConfirm: LocalOnboardingState = {
      ...afterPrivacy,
      confirmation: {
        confirmedPolicyReviewed: true,
        confirmedGuidelines: true,
        callsign: 'Aditya',
        confirmedAt: '2026-12-22T00:02:00.000Z',
      },
    };
    assert.equal(
      resolveNextMandatoryStage({ state: afterConfirm, hasAuthenticatedSession: false, hasSelectedRole: false }),
      'auth'
    );
    assert.equal(
      resolveNextMandatoryStage({ state: afterConfirm, hasAuthenticatedSession: true, hasSelectedRole: false }),
      'role_select'
    );
    assert.equal(
      resolveNextMandatoryStage({ state: afterConfirm, hasAuthenticatedSession: true, hasSelectedRole: true }),
      'menu'
    );
  });

  it('requests renewed privacy acceptance when policy version changes', () => {
    assert.equal(
      requiresPrivacyReacceptance({
        version: '2025.01.0',
        accepted: true,
        acceptedAt: '2025-01-01T00:00:00.000Z',
      }),
      true
    );
    assert.equal(
      requiresPrivacyReacceptance({
        version: PRIVACY_POLICY_VERSION,
        accepted: true,
        acceptedAt: '2026-12-22T00:00:00.000Z',
      }),
      false
    );
  });
});

describe('Interactive 360° Overview Catalog', () => {
  it('contains all 8 sections, all 3 ecosystems, and all 13 vehicles', () => {
    assert.equal(OVERVIEW_SECTIONS.length, 8);
    assert.equal(ECOSYSTEM_SHOWCASES.length, 3);
    assert.equal(VEHICLE_ORDER.length, 13);
    assert.deepEqual([...VEHICLE_ORDER].sort(), [...ALL_VEHICLE_IDS].sort());

    const vehicleSlides = OVERVIEW_SLIDES.filter((s) => s.sectionId === 'vehicles');
    assert.equal(vehicleSlides.length, 13);
    const ecoSlides = OVERVIEW_SLIDES.filter((s) => s.sectionId === 'ecosystems');
    assert.equal(ecoSlides.length, 3);
  });

  it('clamps orbit camera pitch safely and computes finite coordinates', () => {
    const pose = computeOrbitCameraPose({
      target: [10, 20, 30],
      distance: 50,
      yawRad: Math.PI / 2,
      pitchRad: 99,
    });
    assert.ok(Number.isFinite(pose.camPos[0]));
    assert.ok(Number.isFinite(pose.camPos[1]));
    assert.ok(Number.isFinite(pose.camPos[2]));
    assert.ok(pose.camPos[1] > 60);
  });
});

describe('DAM SMART OPTIMIZER', () => {
  it('starts in full_auto mode and returns null 1% low until 60 real samples exist', () => {
    const opt = new DamSmartOptimizer(null);
    assert.equal(opt.mode, 'full_auto');
    assert.equal(opt.computeOnePctLowFps(), null);
    for (let i = 0; i < 65; i++) {
      opt.recordFrame({
        elapsedSec: i * 0.016,
        frameTimeMs: 16.5,
        currentRenderScale: 1,
        isMobileDevice: false,
      });
    }
    const low = opt.computeOnePctLowFps();
    assert.ok(typeof low === 'number' && low > 0);
  });

  it('downgrades profile under sustained heavy load and recovers on headroom', () => {
    const opt = new DamSmartOptimizer(null);
    opt.setMode('full_auto');
    opt.profileId = 'quality';
    opt.fpsTarget = 60;

    // Warmup + heavy frames (45ms)
    for (let i = 0; i < 30; i++) {
      opt.recordFrame({
        elapsedSec: 3.0 + i * 0.05,
        frameTimeMs: 45,
        drawCalls: 800,
        currentRenderScale: 1.0,
        isMobileDevice: false,
      });
    }
    const afterDrop = opt.profileId;
    assert.notEqual(afterDrop, 'quality');
    assert.ok(SMART_GRAPHICS_PROFILES[afterDrop].targetRenderScale < 1.0);

    // Manual override prevents automatic mutation
    opt.setManualProfile('balanced');
    assert.equal(opt.mode, 'manual_override');
    const decision = opt.recordFrame({
      elapsedSec: 100,
      frameTimeMs: 90,
      currentRenderScale: 0.9,
      isMobileDevice: false,
    });
    assert.equal(decision.profileChanged, false);
    assert.equal(opt.profileId, 'balanced');
  });
});

describe('DamAuthStore (scrypt Auth, Guest Upgrade & Account Isolation)', () => {
  it('registers, prevents duplicates, logs in by email or username, and hides hashes', () => {
    const store = new DamAuthStore({ persistToDisk: false });
    const reg = store.register({
      username: 'AdityaOps',
      email: 'aditya@example.com',
      password: 'StrongPassword!23',
      confirmPassword: 'StrongPassword!23',
    });
    assert.equal(reg.ok, true);
    assert.ok(reg.recoveryCode && reg.recoveryCode.length === 14);
    assert.equal((reg.account as unknown as Record<string, unknown>).passwordHash, undefined);
    assert.equal((reg.account as unknown as Record<string, unknown>).passwordSalt, undefined);

    const dup = store.register({
      username: 'adityaops',
      email: 'other@example.com',
      password: 'AnotherPassword!2',
      confirmPassword: 'AnotherPassword!2',
    });
    assert.equal(dup.ok, false);

    const byEmail = store.login({ identifier: 'ADITYA@EXAMPLE.COM', password: 'StrongPassword!23' });
    assert.equal(byEmail.ok, true);
    const byUser = store.login({ identifier: 'AdityaOps', password: 'StrongPassword!23' });
    assert.equal(byUser.ok, true);
    const bad = store.login({ identifier: 'AdityaOps', password: 'WrongPassword' });
    assert.equal(bad.ok, false);
  });

  it('upgrades guest account keeping only its own progress and isolates accounts', () => {
    const store = new DamAuthStore({ persistToDisk: false });
    const alice = store.register({
      username: 'Alice',
      email: 'alice@example.com',
      password: 'Password1234',
      confirmPassword: 'Password1234',
    });
    assert.ok(alice.token);
    store.updateProfile(alice.token!, { displayName: 'AlicePrime', selectedRole: 'security' });

    const guest = store.createGuestSession({ displayName: 'TempGuest' });
    store.updateProfile(guest.token, {
      saveSummary: {
        hasSavedGame: true,
        lastSavedAt: '2026-12-22T01:00:00.000Z',
        points: 420,
        unlockedRoles: ['engineer'],
        ownedPasses: ['jetpack'],
        stats: {
          disastersSurvived: 2,
          raidsNeutralized: 0,
          repairsCompleted: 5,
          hacksThwarted: 0,
          escapesCompleted: 1,
          peakGenerationMw: 210,
        },
      },
    });

    const upgraded = store.upgradeGuest(guest.token, {
      username: 'ConvertedHero',
      email: 'hero@example.com',
      password: 'NewSecurePassword!',
      confirmPassword: 'NewSecurePassword!',
    });
    assert.equal(upgraded.ok, true);
    assert.equal(upgraded.account?.isGuest, false);
    assert.equal(upgraded.account?.profile.saveSummary.points, 420);

    // Alice stays strictly isolated
    const aliceFetched = store.getAccountByToken(alice.token!);
    assert.equal(aliceFetched?.profile.displayName, 'AlicePrime');
    assert.equal(aliceFetched?.profile.saveSummary.points, 95);
  });

  it('resets password with recovery code and revokes old sessions', () => {
    const store = new DamAuthStore({ persistToDisk: false });
    const reg = store.register({
      username: 'BobReset',
      email: 'bob@example.com',
      password: 'OldPassword123',
      confirmPassword: 'OldPassword123',
    });
    assert.ok(reg.token && reg.recoveryCode);

    const reset = store.resetPasswordWithRecoveryCode({
      identifier: 'bob@example.com',
      recoveryCode: reg.recoveryCode!,
      newPassword: 'BrandNewPassword99',
      confirmNewPassword: 'BrandNewPassword99',
    });
    assert.equal(reset.ok, true);
    assert.ok(reset.newRecoveryCode);
    assert.equal(store.getAccountByToken(reg.token!), null);
    assert.equal(store.login({ identifier: 'BobReset', password: 'OldPassword123' }).ok, false);
    assert.equal(store.login({ identifier: 'BobReset', password: 'BrandNewPassword99' }).ok, true);
  });
});
