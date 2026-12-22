import {
  PRIVACY_POLICY_VERSION,
  isMandatoryOnboardingComplete,
  requiresPrivacyReacceptance,
  type LocalOnboardingState,
} from './onboardingManager';
import type { SmartOptimizerMode } from './smartOptimizer';

/**
 * Explicit top-level navigation states required by Section 36.
 * Maps cleanly onto the existing AppStage / AuthOverlay sub-views without breaking legacy routes.
 */
export enum AppFlowState {
  INTRO = 'INTRO',
  TITLE_REVEAL = 'TITLE_REVEAL',
  GAME_OVERVIEW = 'GAME_OVERVIEW',
  PRIVACY_POLICY = 'PRIVACY_POLICY',
  USER_CONFIRMATION = 'USER_CONFIRMATION',
  AUTHENTICATION = 'AUTHENTICATION',
  LOGIN = 'LOGIN',
  REGISTRATION = 'REGISTRATION',
  GUEST_ACCESS = 'GUEST_ACCESS',
  ROLE_SELECTION = 'ROLE_SELECTION',
  MAIN_MENU = 'MAIN_MENU',
  GAMEPLAY = 'GAMEPLAY',
}

export type LegacyUiStage =
  | 'intro'
  | 'overview'
  | 'privacy'
  | 'confirm'
  | 'auth'
  | 'role_select'
  | 'menu'
  | 'mode_select'
  | 'ecosystem_select'
  | 'vehicle_garage'
  | 'profile'
  | 'multiplayer_menu'
  | 'server_browser'
  | 'waiting_room'
  | 'playing';

export interface AccountScopedPreferences {
  optimizerMode: SmartOptimizerMode;
  showOptimizerOverlay: boolean;
  selectedEcosystem: 'reservoirs' | 'deep_lake' | 'marine_ocean';
  muted: boolean;
  lastFlowState: AppFlowState;
  updatedAt: string;
}

export interface FlowGuardContext {
  onboarding: LocalOnboardingState;
  isAuthenticated: boolean;
  hasSelectedRole: boolean;
  sessionExpired?: boolean;
  authFailed?: boolean;
}

export interface TransitionDecision {
  allowed: boolean;
  target: AppFlowState;
  redirectedFrom: AppFlowState | null;
  reason: string | null;
}

const ACCOUNT_PREFS_PREFIX = 'dd2_account_prefs_';

export const DEFAULT_ACCOUNT_PREFS: AccountScopedPreferences = {
  optimizerMode: 'full_auto',
  showOptimizerOverlay: false,
  selectedEcosystem: 'reservoirs',
  muted: false,
  lastFlowState: AppFlowState.ROLE_SELECTION,
  updatedAt: '',
};

/** Maps a UI stage string to its canonical AppFlowState. */
export function uiStageToFlowState(stage: LegacyUiStage): AppFlowState {
  switch (stage) {
    case 'intro':
      return AppFlowState.INTRO;
    case 'overview':
      return AppFlowState.GAME_OVERVIEW;
    case 'privacy':
      return AppFlowState.PRIVACY_POLICY;
    case 'confirm':
      return AppFlowState.USER_CONFIRMATION;
    case 'auth':
      return AppFlowState.AUTHENTICATION;
    case 'role_select':
      return AppFlowState.ROLE_SELECTION;
    case 'playing':
      return AppFlowState.GAMEPLAY;
    case 'menu':
    case 'mode_select':
    case 'ecosystem_select':
    case 'vehicle_garage':
    case 'profile':
    case 'multiplayer_menu':
    case 'server_browser':
    case 'waiting_room':
    default:
      return AppFlowState.MAIN_MENU;
  }
}

/** Maps a canonical AppFlowState back to the primary UI stage rendered by App.tsx. */
export function flowStateToUiStage(flow: AppFlowState): LegacyUiStage {
  switch (flow) {
    case AppFlowState.INTRO:
    case AppFlowState.TITLE_REVEAL:
      return 'intro';
    case AppFlowState.GAME_OVERVIEW:
      return 'overview';
    case AppFlowState.PRIVACY_POLICY:
      return 'privacy';
    case AppFlowState.USER_CONFIRMATION:
      return 'confirm';
    case AppFlowState.AUTHENTICATION:
    case AppFlowState.LOGIN:
    case AppFlowState.REGISTRATION:
    case AppFlowState.GUEST_ACCESS:
      return 'auth';
    case AppFlowState.ROLE_SELECTION:
      return 'role_select';
    case AppFlowState.MAIN_MENU:
      return 'menu';
    case AppFlowState.GAMEPLAY:
      return 'playing';
  }
}

/**
 * Guards navigation so incomplete onboarding, material privacy updates, expired sessions,
 * auth failures, or missing role selection always route cleanly to the required step.
 */
export function guardFlowTransition(
  requested: AppFlowState,
  ctx: FlowGuardContext
): TransitionDecision {
  // Always allow startup sequence stages before overview completes
  if (
    requested === AppFlowState.INTRO ||
    requested === AppFlowState.TITLE_REVEAL ||
    requested === AppFlowState.GAME_OVERVIEW
  ) {
    return { allowed: true, target: requested, redirectedFrom: null, reason: null };
  }

  // Overview must complete before Privacy Policy and everything after it
  if (!ctx.onboarding.overviewCompleted) {
    return {
      allowed: false,
      target: AppFlowState.GAME_OVERVIEW,
      redirectedFrom: requested,
      reason: 'Complete the 360° game overview first.',
    };
  }

  if (requested === AppFlowState.PRIVACY_POLICY) {
    return { allowed: true, target: requested, redirectedFrom: null, reason: null };
  }

  // Re-gate whenever policy version changes materially or has not been accepted
  if (requiresPrivacyReacceptance(ctx.onboarding.privacyConsent)) {
    return {
      allowed: false,
      target: AppFlowState.PRIVACY_POLICY,
      redirectedFrom: requested,
      reason: `Privacy Policy v${PRIVACY_POLICY_VERSION} acceptance is required.`,
    };
  }

  if (requested === AppFlowState.USER_CONFIRMATION) {
    return { allowed: true, target: requested, redirectedFrom: null, reason: null };
  }

  if (!isMandatoryOnboardingComplete(ctx.onboarding)) {
    return {
      allowed: false,
      target: AppFlowState.USER_CONFIRMATION,
      redirectedFrom: requested,
      reason: 'Complete mandatory user confirmation first.',
    };
  }

  const isAuthView =
    requested === AppFlowState.AUTHENTICATION ||
    requested === AppFlowState.LOGIN ||
    requested === AppFlowState.REGISTRATION ||
    requested === AppFlowState.GUEST_ACCESS;

  if (isAuthView) {
    return { allowed: true, target: requested, redirectedFrom: null, reason: null };
  }

  // Session expiration / auth failure / unauthenticated users always return to authentication
  if (ctx.sessionExpired) {
    return {
      allowed: false,
      target: AppFlowState.AUTHENTICATION,
      redirectedFrom: requested,
      reason: 'Your session expired. Please sign in again.',
    };
  }

  if (ctx.authFailed || !ctx.isAuthenticated) {
    return {
      allowed: false,
      target: AppFlowState.AUTHENTICATION,
      redirectedFrom: requested,
      reason: ctx.authFailed
        ? 'Authentication failed. Please sign in to continue.'
        : 'Sign in or continue as a guest first.',
    };
  }

  if (requested === AppFlowState.ROLE_SELECTION) {
    return { allowed: true, target: requested, redirectedFrom: null, reason: null };
  }

  if (!ctx.hasSelectedRole) {
    return {
      allowed: false,
      target: AppFlowState.ROLE_SELECTION,
      redirectedFrom: requested,
      reason: 'Select and confirm your starting role before entering the menu.',
    };
  }

  return { allowed: true, target: requested, redirectedFrom: null, reason: null };
}

/**
 * Resolves the post-refresh / post-browser-restart state while keeping onboarding & privacy checks intact.
 */
export function resolveStartupFlowState(ctx: FlowGuardContext): TransitionDecision {
  return guardFlowTransition(AppFlowState.MAIN_MENU, ctx);
}

/** Account-scoped storage key ensuring zero leakage between accounts on the same browser. */
export function getAccountPrefsStorageKey(accountId: string): string {
  const safeId = accountId.replace(/[^\w-]/g, '_').slice(0, 80);
  return `${ACCOUNT_PREFS_PREFIX}${safeId}`;
}

export function loadAccountPrefs(accountId: string | null | undefined): AccountScopedPreferences {
  if (!accountId) return { ...DEFAULT_ACCOUNT_PREFS };
  if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_ACCOUNT_PREFS };
  try {
    const raw = window.localStorage.getItem(getAccountPrefsStorageKey(accountId));
    if (!raw) return { ...DEFAULT_ACCOUNT_PREFS };
    const parsed = JSON.parse(raw) as Partial<AccountScopedPreferences>;
    return {
      optimizerMode:
        parsed.optimizerMode === 'manual_override' ? 'manual_override' : 'full_auto',
      showOptimizerOverlay: Boolean(parsed.showOptimizerOverlay),
      selectedEcosystem:
        parsed.selectedEcosystem === 'deep_lake' || parsed.selectedEcosystem === 'marine_ocean'
          ? parsed.selectedEcosystem
          : 'reservoirs',
      muted: Boolean(parsed.muted),
      lastFlowState:
        parsed.lastFlowState && Object.values(AppFlowState).includes(parsed.lastFlowState)
          ? parsed.lastFlowState
          : AppFlowState.MAIN_MENU,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return { ...DEFAULT_ACCOUNT_PREFS };
  }
}

export function saveAccountPrefs(
  accountId: string | null | undefined,
  patch: Partial<AccountScopedPreferences>
): AccountScopedPreferences {
  const current = loadAccountPrefs(accountId);
  const next: AccountScopedPreferences = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (!accountId) return next;
  if (typeof window === 'undefined' || !window.localStorage) return next;
  try {
    window.localStorage.setItem(getAccountPrefsStorageKey(accountId), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors safely
  }
  return next;
}

export function clearAccountPrefs(accountId: string | null | undefined): void {
  if (!accountId) return;
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getAccountPrefsStorageKey(accountId));
  } catch {
    // Ignore safely
  }
}

/**
 * Computes account switch state reset so saved games, callsigns, or prefs from Account A
 * never leak into Account B or into an unauthenticated screen.
 */
export function buildAccountSwitchReset(nextAccountHasSave: boolean): {
  clearMemorySession: boolean;
  resetHasValidSave: boolean;
  nextStage: LegacyUiStage;
} {
  return {
    clearMemorySession: true,
    resetHasValidSave: nextAccountHasSave,
    nextStage: 'auth',
  };
}

/**
 * Checks whether a stored privacy policy version matches the current required policy version.
 */
export function isPrivacyUpdateRequired(
  acceptedVersion: string | null | undefined,
  currentVersion: string = PRIVACY_POLICY_VERSION
): boolean {
  if (!acceptedVersion) return true;
  return acceptedVersion !== currentVersion;
}
