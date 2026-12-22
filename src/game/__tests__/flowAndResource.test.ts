import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AppFlowState,
  buildAccountSwitchReset,
  clearAccountPrefs,
  flowStateToUiStage,
  guardFlowTransition,
  isPrivacyUpdateRequired,
  loadAccountPrefs,
  resolveStartupFlowState,
  saveAccountPrefs,
  uiStageToFlowState,
} from '../appFlowStore';
import { PRIVACY_POLICY_VERSION, type LocalOnboardingState } from '../onboardingManager';
import { ObjectPool, PinnedResourceCache, ScopedResourceTracker } from '../resourcePool';
import { DamSmartOptimizer } from '../smartOptimizer';
import { DamAuthStore } from '../../../server/authStore';

const completeOnboarding: LocalOnboardingState = {
  overviewCompleted: true,
  overviewCompletedAt: '2026-12-22T00:00:00.000Z',
  privacyConsent: {
    version: PRIVACY_POLICY_VERSION,
    accepted: true,
    acceptedAt: '2026-12-22T00:01:00.000Z',
  },
  confirmation: {
    confirmedPolicyReviewed: true,
    confirmedGuidelines: true,
    callsign: 'Pilot-Alpha',
    confirmedAt: '2026-12-22T00:02:00.000Z',
  },
};

function installMockLocalStorage(): void {
  const store = new Map<string, string>();
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    },
  };
}

test('appFlowStore maps UI stages cleanly and enforces mandatory onboarding sequence', () => {
  assert.equal(uiStageToFlowState('intro'), AppFlowState.INTRO);
  assert.equal(uiStageToFlowState('overview'), AppFlowState.GAME_OVERVIEW);
  assert.equal(uiStageToFlowState('privacy'), AppFlowState.PRIVACY_POLICY);
  assert.equal(uiStageToFlowState('confirm'), AppFlowState.USER_CONFIRMATION);
  assert.equal(uiStageToFlowState('auth'), AppFlowState.AUTHENTICATION);
  assert.equal(uiStageToFlowState('role_select'), AppFlowState.ROLE_SELECTION);
  assert.equal(uiStageToFlowState('menu'), AppFlowState.MAIN_MENU);
  assert.equal(uiStageToFlowState('playing'), AppFlowState.GAMEPLAY);
  assert.equal(flowStateToUiStage(AppFlowState.GAMEPLAY), 'playing');

  // Incomplete overview blocks jump to MAIN_MENU and GAMEPLAY
  const emptyOnboarding: LocalOnboardingState = {
    overviewCompleted: false,
    overviewCompletedAt: null,
    privacyConsent: null,
    confirmation: null,
  };
  const d1 = guardFlowTransition(AppFlowState.GAMEPLAY, {
    onboarding: emptyOnboarding,
    isAuthenticated: true,
    hasSelectedRole: true,
  });
  assert.equal(d1.allowed, false);
  assert.equal(d1.target, AppFlowState.GAME_OVERVIEW);

  // Outdated privacy policy version forces re-acceptance
  const outdatedPrivacy: LocalOnboardingState = {
    ...completeOnboarding,
    privacyConsent: {
      version: '2025.01.0',
      accepted: true,
      acceptedAt: '2025-01-01T00:00:00.000Z',
    },
  };
  assert.equal(isPrivacyUpdateRequired('2025.01.0'), true);
  assert.equal(isPrivacyUpdateRequired(PRIVACY_POLICY_VERSION), false);
  const d2 = guardFlowTransition(AppFlowState.MAIN_MENU, {
    onboarding: outdatedPrivacy,
    isAuthenticated: true,
    hasSelectedRole: true,
  });
  assert.equal(d2.allowed, false);
  assert.equal(d2.target, AppFlowState.PRIVACY_POLICY);

  // Missing confirmation blocks AUTH & MAIN_MENU
  const missingConfirm: LocalOnboardingState = {
    ...completeOnboarding,
    confirmation: null,
  };
  const d3 = guardFlowTransition(AppFlowState.AUTHENTICATION, {
    onboarding: missingConfirm,
    isAuthenticated: false,
    hasSelectedRole: false,
  });
  assert.equal(d3.allowed, false);
  assert.equal(d3.target, AppFlowState.USER_CONFIRMATION);

  // Session expiration and auth failure redirect cleanly to AUTHENTICATION
  const d4 = resolveStartupFlowState({
    onboarding: completeOnboarding,
    isAuthenticated: true,
    hasSelectedRole: true,
    sessionExpired: true,
  });
  assert.equal(d4.allowed, false);
  assert.equal(d4.target, AppFlowState.AUTHENTICATION);

  const d5 = guardFlowTransition(AppFlowState.GAMEPLAY, {
    onboarding: completeOnboarding,
    isAuthenticated: false,
    hasSelectedRole: true,
    authFailed: true,
  });
  assert.equal(d5.allowed, false);
  assert.equal(d5.target, AppFlowState.AUTHENTICATION);

  // Authenticated without confirmed role routes to ROLE_SELECTION
  const d6 = guardFlowTransition(AppFlowState.MAIN_MENU, {
    onboarding: completeOnboarding,
    isAuthenticated: true,
    hasSelectedRole: false,
  });
  assert.equal(d6.allowed, false);
  assert.equal(d6.target, AppFlowState.ROLE_SELECTION);

  // Fully onboarded, authenticated, role-confirmed user enters MAIN_MENU and GAMEPLAY
  const d7 = guardFlowTransition(AppFlowState.GAMEPLAY, {
    onboarding: completeOnboarding,
    isAuthenticated: true,
    hasSelectedRole: true,
  });
  assert.equal(d7.allowed, true);
  assert.equal(d7.target, AppFlowState.GAMEPLAY);
});

test('appFlowStore isolates preferences per account and resets save flags on account switch', () => {
  installMockLocalStorage();
  saveAccountPrefs('usr_alpha', {
    optimizerMode: 'manual_override',
    showOptimizerOverlay: true,
    selectedEcosystem: 'marine_ocean',
    muted: true,
    lastFlowState: AppFlowState.GAMEPLAY,
  });
  saveAccountPrefs('usr_beta', {
    optimizerMode: 'full_auto',
    showOptimizerOverlay: false,
    selectedEcosystem: 'deep_lake',
    muted: false,
    lastFlowState: AppFlowState.MAIN_MENU,
  });

  const alpha = loadAccountPrefs('usr_alpha');
  const beta = loadAccountPrefs('usr_beta');
  assert.equal(alpha.optimizerMode, 'manual_override');
  assert.equal(alpha.showOptimizerOverlay, true);
  assert.equal(alpha.selectedEcosystem, 'marine_ocean');
  assert.equal(alpha.muted, true);
  assert.equal(beta.optimizerMode, 'full_auto');
  assert.equal(beta.showOptimizerOverlay, false);
  assert.equal(beta.selectedEcosystem, 'deep_lake');
  assert.equal(beta.muted, false);

  clearAccountPrefs('usr_alpha');
  assert.equal(loadAccountPrefs('usr_alpha').optimizerMode, 'full_auto');
  assert.equal(loadAccountPrefs('usr_beta').selectedEcosystem, 'deep_lake');

  const reset = buildAccountSwitchReset(false);
  assert.equal(reset.clearMemorySession, true);
  assert.equal(reset.resetHasValidSave, false);
  assert.equal(reset.nextStage, 'auth');
});

test('PinnedResourceCache coalesces lazy loads and never evicts pinned gameplay assets', async () => {
  const disposed: string[] = [];
  const cache = new PinnedResourceCache<{ id: string }>(2);

  let loadCalls = 0;
  const [a1, a2] = await Promise.all([
    cache.getOrLoad(
      'gameplay_dam_mesh',
      async () => {
        loadCalls++;
        return { id: 'dam' };
      },
      { pin: true, onDispose: (v) => disposed.push(v.id) }
    ),
    cache.getOrLoad('gameplay_dam_mesh', async () => {
      loadCalls++;
      return { id: 'dam-dup' };
    }),
  ]);
  assert.equal(loadCalls, 1);
  assert.equal(a1, a2);
  assert.equal(cache.isPinned('gameplay_dam_mesh'), true);

  cache.set('overview_slide_1', { id: 's1' }, (v) => disposed.push(v.id));
  cache.set('overview_slide_2', { id: 's2' }, (v) => disposed.push(v.id));

  // Unpinned oldest entry should be evicted while pinned gameplay asset survives
  assert.equal(cache.has('gameplay_dam_mesh'), true);
  assert.equal(cache.has('overview_slide_1'), false);
  assert.deepEqual(disposed, ['s1']);

  const stats = cache.getStats();
  assert.equal(stats.pinnedCount, 1);
  assert.equal(stats.evictions, 1);

  cache.disposeAll(false);
  assert.equal(cache.has('gameplay_dam_mesh'), true);
  assert.equal(cache.has('overview_slide_2'), false);
  cache.disposeAll(true);
  assert.equal(cache.getStats().size, 0);
});

test('ScopedResourceTracker and ObjectPool release transitions cleanly and reuse objects', () => {
  const tracker = new ScopedResourceTracker();
  let gameplayDisposed = 0;
  let previewDisposed = 0;

  tracker.pinGroup('active_gameplay');
  tracker.track('active_gameplay', { dispose: () => gameplayDisposed++ });
  tracker.track('overview_temp', { dispose: () => previewDisposed++ });
  tracker.track('overview_temp', { dispose: () => previewDisposed++ });

  assert.equal(tracker.releaseGroup('active_gameplay'), 0);
  assert.equal(gameplayDisposed, 0);
  assert.equal(tracker.releaseGroup('overview_temp'), 2);
  assert.equal(previewDisposed, 2);

  tracker.disposeAll(false);
  assert.equal(gameplayDisposed, 0);
  tracker.disposeAll(true);
  assert.equal(gameplayDisposed, 1);

  const pool = new ObjectPool<{ x: number; active: boolean }>({
    factory: () => ({ x: 0, active: false }),
    reset: (item) => {
      item.x = 0;
      item.active = false;
    },
    maxFree: 4,
  });

  const first = pool.acquire();
  first.x = 42;
  first.active = true;
  pool.release(first);
  const second = pool.acquire();
  assert.equal(second, first);
  assert.equal(second.x, 0);
  assert.equal(second.active, false);
  assert.equal(pool.getStats().reused, 1);
});

test('DamAuthStore expires sessions reliably when TTL elapses', async () => {
  const store = new DamAuthStore({
    persistToDisk: false,
    sessionTtlRegisteredMs: 35,
    sessionTtlGuestMs: 25,
  });

  const reg = store.register({
    username: 'ExpiryUser',
    email: 'expiry@example.com',
    password: 'StrongPassword99!',
    confirmPassword: 'StrongPassword99!',
  });
  assert.equal(reg.ok, true);
  assert.ok(reg.token);
  assert.ok(store.getAccountByToken(reg.token));

  await new Promise((r) => setTimeout(r, 55));
  assert.equal(store.getAccountByToken(reg.token), null);

  const guest = store.createGuestSession({ displayName: 'QuickGuest' });
  assert.ok(store.getAccountByToken(guest.token));
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(store.getAccountByToken(guest.token), null);
});

test('DamSmartOptimizer recovers graphics quality gradually during sustained frame headroom', () => {
  const opt = new DamSmartOptimizer(null);
  opt.setMode('full_auto');
  opt.profileId = 'performance';

  // First 24 frames establish a 60Hz display refresh estimate (non-blocking probe)
  let elapsed = 0.0;
  for (let i = 0; i < 24; i++) {
    elapsed += 0.0162;
    opt.recordFrame({
      elapsedSec: elapsed,
      frameTimeMs: 16.2,
      cpuFrameMs: 4.0,
      drawCalls: 220,
      currentRenderScale: 0.78,
      isMobileDevice: false,
    });
  }
  assert.equal(opt.capabilities.displayRefreshEstimateHz, 60);
  assert.equal(opt.fpsTarget, 60);

  // Sustained headroom (8ms vs 16.67ms target budget) triggers gradual recovery
  elapsed = 2.0;
  let recovered = false;
  for (let i = 0; i < 900; i++) {
    elapsed += 0.008;
    const decision = opt.recordFrame({
      elapsedSec: elapsed,
      frameTimeMs: 8.0,
      cpuFrameMs: 2.5,
      drawCalls: 220,
      currentRenderScale: 0.78,
      isMobileDevice: false,
    });
    if (decision.profileChanged && decision.status === 'recovering') {
      recovered = true;
      assert.equal(decision.newProfileId, 'balanced');
      break;
    }
  }
  assert.equal(recovered, true);
  const snap = opt.getSnapshot();
  assert.ok(snap.onePctLowFps !== null && snap.onePctLowFps > 0);
});
