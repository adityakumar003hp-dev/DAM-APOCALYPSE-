export const PRIVACY_POLICY_VERSION = '2026.12.1';

export interface PrivacyConsentRecord {
  version: string;
  accepted: boolean;
  acceptedAt: string;
}

export interface OnboardingConfirmationRecord {
  confirmedPolicyReviewed: boolean;
  confirmedGuidelines: boolean;
  callsign: string;
  confirmedAt: string;
}

export interface LocalOnboardingState {
  overviewCompleted: boolean;
  overviewCompletedAt: string | null;
  privacyConsent: PrivacyConsentRecord | null;
  confirmation: OnboardingConfirmationRecord | null;
}

const ONBOARDING_STORAGE_KEY = 'dd2_onboarding_records_v1';

export function loadLocalOnboardingState(): LocalOnboardingState {
  const empty: LocalOnboardingState = {
    overviewCompleted: false,
    overviewCompletedAt: null,
    privacyConsent: null,
    confirmation: null,
  };
  if (typeof window === 'undefined' || !window.localStorage) return empty;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalOnboardingState>;
    return {
      overviewCompleted: Boolean(parsed.overviewCompleted),
      overviewCompletedAt: typeof parsed.overviewCompletedAt === 'string' ? parsed.overviewCompletedAt : null,
      privacyConsent:
        parsed.privacyConsent &&
        parsed.privacyConsent.accepted &&
        typeof parsed.privacyConsent.version === 'string' &&
        typeof parsed.privacyConsent.acceptedAt === 'string'
          ? parsed.privacyConsent
          : null,
      confirmation:
        parsed.confirmation &&
        parsed.confirmation.confirmedPolicyReviewed &&
        parsed.confirmation.confirmedGuidelines &&
        typeof parsed.confirmation.confirmedAt === 'string'
          ? parsed.confirmation
          : null,
    };
  } catch {
    return empty;
  }
}

export function saveLocalOnboardingState(state: LocalOnboardingState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function requiresPrivacyReacceptance(consent: PrivacyConsentRecord | null | undefined): boolean {
  if (!consent || !consent.accepted) return true;
  return consent.version !== PRIVACY_POLICY_VERSION;
}

export function isMandatoryOnboardingComplete(state: LocalOnboardingState): boolean {
  if (!state.overviewCompleted) return false;
  if (requiresPrivacyReacceptance(state.privacyConsent)) return false;
  if (!state.confirmation) return false;
  return state.confirmation.confirmedPolicyReviewed && state.confirmation.confirmedGuidelines;
}

export type FirstLaunchStage =
  | 'intro'
  | 'overview'
  | 'privacy'
  | 'confirm'
  | 'auth'
  | 'role_select'
  | 'menu';

export function resolveNextMandatoryStage(params: {
  state: LocalOnboardingState;
  hasAuthenticatedSession: boolean;
  hasSelectedRole: boolean;
}): FirstLaunchStage {
  if (!params.state.overviewCompleted) return 'overview';
  if (requiresPrivacyReacceptance(params.state.privacyConsent)) return 'privacy';
  if (
    !params.state.confirmation ||
    !params.state.confirmation.confirmedPolicyReviewed ||
    !params.state.confirmation.confirmedGuidelines
  ) {
    return 'confirm';
  }
  if (!params.hasAuthenticatedSession) return 'auth';
  if (!params.hasSelectedRole) return 'role_select';
  return 'menu';
}

export function checkHasValidSavedGame(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const careerRaw = window.localStorage.getItem('indestructible_dam_career_v1');
    if (careerRaw) {
      const parsed = JSON.parse(careerRaw) as { points?: number; stats?: { repairsCompleted?: number; disastersSurvived?: number } };
      if (
        typeof parsed.points === 'number' &&
        (parsed.points !== 95 ||
          (parsed.stats?.repairsCompleted ?? 0) > 0 ||
          (parsed.stats?.disastersSurvived ?? 0) > 0)
      ) {
        return true;
      }
    }
    const aquaticRaw = window.localStorage.getItem('dd2_aquatic_save_v1');
    if (aquaticRaw && aquaticRaw.length > 20) return true;
  } catch {
    return false;
  }
  return false;
}
