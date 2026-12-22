export interface AccountProfileData {
  displayName: string;
  avatarId: string;
  selectedRole: string;
  selectedSpawnDam: 'dam1' | 'dam2';
  selectedEcosystem: 'reservoirs' | 'deep_lake' | 'marine_ocean';
  onboardingCompleted: boolean;
  privacyPolicyVersion: string | null;
  privacyAcceptedAt: string | null;
  confirmationCompletedAt: string | null;
  preferences: {
    showOptimizerOverlay: boolean;
    optimizerMode: 'full_auto' | 'manual_override';
    muted: boolean;
  };
  saveSummary: {
    hasSavedGame: boolean;
    lastSavedAt: string | null;
    points: number;
    unlockedRoles: string[];
    ownedPasses: string[];
    stats: {
      disastersSurvived: number;
      raidsNeutralized: number;
      repairsCompleted: number;
      hacksThwarted: number;
      escapesCompleted: number;
      peakGenerationMw: number;
    };
  };
}

export interface AuthenticatedAccount {
  id: string;
  username: string;
  email: string;
  isGuest: boolean;
  createdAt: string;
  profile: AccountProfileData;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  status?: number;
  expired?: boolean;
  account?: AuthenticatedAccount;
  recoveryCode?: string;
  expiresAt?: string;
}

// Held strictly in JS memory (never written to localStorage); returning login uses HttpOnly cookie.
let inMemoryBearerToken: string | null = null;

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'DamDisaster2Client',
    ...extra,
  };
  if (inMemoryBearerToken) {
    headers.Authorization = `Bearer ${inMemoryBearerToken}`;
  }
  return headers;
}

async function postJson<T>(url: string, body: unknown): Promise<T & { ok?: boolean; error?: string }> {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(),
    body: JSON.stringify(body ?? {}),
  });
  return (await res.json()) as T & { ok?: boolean; error?: string };
}

export const authClient = {
  clearMemoryToken(): void {
    inMemoryBearerToken = null;
  },

  async restoreSession(): Promise<AuthActionResult> {
    try {
      const res = await fetch('/api/auth/session', {
        method: 'GET',
        credentials: 'include',
        headers: buildHeaders(),
      });
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          expired: res.status === 401,
          error: res.status === 401 ? 'Your session expired. Please sign in again.' : undefined,
        };
      }
      const data = (await res.json()) as { ok: boolean; account?: AuthenticatedAccount };
      if (!data.ok || !data.account) return { ok: false, status: res.status };
      return { ok: true, status: res.status, account: data.account };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  },

  async register(payload: {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    privacyPolicyVersion?: string | null;
    privacyAcceptedAt?: string | null;
    confirmationCompletedAt?: string | null;
  }): Promise<AuthActionResult> {
    try {
      const data = await postJson<{
        ok: boolean;
        account?: AuthenticatedAccount;
        token?: string;
        expiresAt?: string;
        recoveryCode?: string;
        error?: string;
      }>('/api/auth/register', payload);
      if (data.ok && data.token) inMemoryBearerToken = data.token;
      return {
        ok: Boolean(data.ok),
        error: data.error,
        account: data.account,
        recoveryCode: data.recoveryCode,
        expiresAt: data.expiresAt,
      };
    } catch {
      return { ok: false, error: 'Network error while creating account.' };
    }
  },

  async login(payload: { identifier: string; password: string }): Promise<AuthActionResult> {
    try {
      const data = await postJson<{
        ok: boolean;
        account?: AuthenticatedAccount;
        token?: string;
        expiresAt?: string;
        error?: string;
      }>('/api/auth/login', payload);
      if (data.ok && data.token) inMemoryBearerToken = data.token;
      return {
        ok: Boolean(data.ok),
        error: data.error,
        account: data.account,
        expiresAt: data.expiresAt,
      };
    } catch {
      return { ok: false, error: 'Network error while signing in.' };
    }
  },

  async loginGuest(payload?: {
    displayName?: string;
    privacyPolicyVersion?: string | null;
    privacyAcceptedAt?: string | null;
    confirmationCompletedAt?: string | null;
  }): Promise<AuthActionResult> {
    try {
      const data = await postJson<{
        ok: boolean;
        account?: AuthenticatedAccount;
        token?: string;
        expiresAt?: string;
        error?: string;
      }>('/api/auth/guest', payload ?? {});
      if (data.ok && data.token) inMemoryBearerToken = data.token;
      return {
        ok: Boolean(data.ok),
        error: data.error,
        account: data.account,
        expiresAt: data.expiresAt,
      };
    } catch {
      return { ok: false, error: 'Unable to start guest session.' };
    }
  },

  async upgradeGuest(payload: {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<AuthActionResult> {
    try {
      const res = await fetch('/api/auth/upgrade-guest', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok: boolean;
        account?: AuthenticatedAccount;
        token?: string;
        expiresAt?: string;
        recoveryCode?: string;
        error?: string;
      };
      if (data.ok && data.token) inMemoryBearerToken = data.token;
      if (res.status === 401) inMemoryBearerToken = null;
      return {
        ok: Boolean(data.ok),
        status: res.status,
        expired: res.status === 401,
        error: data.error,
        account: data.account,
        recoveryCode: data.recoveryCode,
        expiresAt: data.expiresAt,
      };
    } catch {
      return { ok: false, error: 'Network error while upgrading guest account.' };
    }
  },

  async resetPasswordWithCode(payload: {
    identifier: string;
    recoveryCode: string;
    newPassword: string;
    confirmNewPassword: string;
  }): Promise<{ ok: boolean; error?: string; newRecoveryCode?: string }> {
    try {
      const data = await postJson<{
        ok: boolean;
        error?: string;
        newRecoveryCode?: string;
      }>('/api/auth/recover/reset', payload);
      return {
        ok: Boolean(data.ok),
        error: data.error,
        newRecoveryCode: data.newRecoveryCode,
      };
    } catch {
      return { ok: false, error: 'Network error while resetting password.' };
    }
  },

  async regenerateRecoveryCode(): Promise<{
    ok: boolean;
    status?: number;
    expired?: boolean;
    error?: string;
    recoveryCode?: string;
  }> {
    try {
      const res = await fetch('/api/auth/recovery-code/regenerate', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(),
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; recoveryCode?: string };
      if (res.status === 401) inMemoryBearerToken = null;
      return {
        ok: Boolean(data.ok),
        status: res.status,
        expired: res.status === 401,
        error: data.error,
        recoveryCode: data.recoveryCode,
      };
    } catch {
      return { ok: false, error: 'Unable to rotate recovery code.' };
    }
  },

  async updateProfile(patch: Partial<AccountProfileData>): Promise<AuthActionResult> {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: buildHeaders(),
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {
        ok: boolean;
        account?: AuthenticatedAccount;
        error?: string;
      };
      if (res.status === 401) inMemoryBearerToken = null;
      return {
        ok: Boolean(data.ok),
        status: res.status,
        expired: res.status === 401,
        error: data.error,
        account: data.account,
      };
    } catch {
      return { ok: false, error: 'Unable to save profile.' };
    }
  },

  async logout(): Promise<void> {
    try {
      await postJson('/api/auth/logout', {});
    } catch {
      // Clear local session state regardless
    } finally {
      inMemoryBearerToken = null;
    }
  },
};
