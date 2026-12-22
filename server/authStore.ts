import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredProfile {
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

interface StoredAccount {
  id: string;
  username: string;
  usernameLower: string;
  email: string;
  emailLower: string;
  passwordHash: string;
  passwordSalt: string;
  recoveryHash: string;
  recoverySalt: string;
  isGuest: boolean;
  createdAt: string;
  updatedAt: string;
  profile: StoredProfile;
}

interface SessionRecord {
  token: string;
  accountId: string;
  isGuest: boolean;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface SanitizedAccount {
  id: string;
  username: string;
  email: string;
  isGuest: boolean;
  createdAt: string;
  profile: StoredProfile;
}

const SESSION_TTL_REGISTERED_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const SESSION_TTL_GUEST_MS = 1000 * 60 * 60 * 24; // 24 hours
const DEFAULT_ROLES = [
  'engineer',
  'operator',
  'security',
  'raider',
  'admin_dam',
  'admin_security',
];

function hashSecretScrypt(secret: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { hash, salt };
}

function verifySecretScrypt(secret: string, saltHex: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(secret, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function generateRecoveryCode(): string {
  const raw = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function defaultProfile(displayName: string): StoredProfile {
  return {
    displayName: displayName.slice(0, 24) || 'Operator-01',
    avatarId: 'engineer',
    selectedRole: 'engineer',
    selectedSpawnDam: 'dam2',
    selectedEcosystem: 'reservoirs',
    onboardingCompleted: false,
    privacyPolicyVersion: null,
    privacyAcceptedAt: null,
    confirmationCompletedAt: null,
    preferences: {
      showOptimizerOverlay: false,
      optimizerMode: 'full_auto',
      muted: false,
    },
    saveSummary: {
      hasSavedGame: false,
      lastSavedAt: null,
      points: 95,
      unlockedRoles: [...DEFAULT_ROLES],
      ownedPasses: [],
      stats: {
        disastersSurvived: 0,
        raidsNeutralized: 0,
        repairsCompleted: 0,
        hacksThwarted: 0,
        escapesCompleted: 0,
        peakGenerationMw: 190,
      },
    },
  };
}

function sanitizeUsername(input: unknown): string {
  return String(input || '')
    .trim()
    .replace(/[^\w.-]/g, '')
    .slice(0, 24);
}

function sanitizeEmail(input: unknown): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .slice(0, 120);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export class DamAuthStore {
  private readonly accounts = new Map<string, StoredAccount>();
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly dataFile: string;
  private readonly persistToDisk: boolean;
  private readonly sessionTtlRegisteredMs: number;
  private readonly sessionTtlGuestMs: number;

  constructor(options?: {
    dataFile?: string;
    persistToDisk?: boolean;
    sessionTtlRegisteredMs?: number;
    sessionTtlGuestMs?: number;
  }) {
    this.persistToDisk = options?.persistToDisk ?? true;
    this.sessionTtlRegisteredMs = options?.sessionTtlRegisteredMs ?? SESSION_TTL_REGISTERED_MS;
    this.sessionTtlGuestMs = options?.sessionTtlGuestMs ?? SESSION_TTL_GUEST_MS;
    const baseDir = path.resolve(process.cwd(), '.data');
    this.dataFile = options?.dataFile
      ? path.resolve(options.dataFile)
      : path.join(baseDir, 'dd2_accounts.json');
    if (this.persistToDisk) {
      this.loadFromDisk();
    }
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.dataFile)) return;
      const raw = fs.readFileSync(this.dataFile, 'utf8');
      const parsed = JSON.parse(raw) as { accounts?: StoredAccount[] };
      if (!Array.isArray(parsed.accounts)) return;
      for (const acc of parsed.accounts) {
        if (!acc || typeof acc.id !== 'string' || acc.isGuest) continue;
        this.accounts.set(acc.id, acc);
      }
    } catch {
      // Corrupt store is ignored cleanly without crashing boot
    }
  }

  private saveToDisk(): void {
    if (!this.persistToDisk) return;
    try {
      const dir = path.dirname(this.dataFile);
      fs.mkdirSync(dir, { recursive: true });
      const registered = Array.from(this.accounts.values()).filter((a) => !a.isGuest);
      const tmp = `${this.dataFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ version: 1, accounts: registered }, null, 2), 'utf8');
      fs.renameSync(tmp, this.dataFile);
    } catch {
      // Non-fatal in read-only sandboxes
    }
  }

  private toSanitized(acc: StoredAccount): SanitizedAccount {
    return {
      id: acc.id,
      username: acc.username,
      email: acc.email,
      isGuest: acc.isGuest,
      createdAt: acc.createdAt,
      profile: structuredClone(acc.profile),
    };
  }

  private issueSession(acc: StoredAccount): { token: string; expiresAt: string } {
    const token = crypto.randomBytes(32).toString('base64url');
    const now = Date.now();
    const ttl = acc.isGuest ? this.sessionTtlGuestMs : this.sessionTtlRegisteredMs;
    const expiresAtMs = now + ttl;
    this.sessions.set(token, {
      token,
      accountId: acc.id,
      isGuest: acc.isGuest,
      createdAtMs: now,
      expiresAtMs,
    });
    return { token, expiresAt: new Date(expiresAtMs).toISOString() };
  }

  private findByIdentifier(identifier: string): StoredAccount | null {
    const needle = identifier.trim().toLowerCase();
    if (!needle) return null;
    for (const acc of this.accounts.values()) {
      if (acc.isGuest) continue;
      if (acc.usernameLower === needle || acc.emailLower === needle) {
        return acc;
      }
    }
    return null;
  }

  private checkDuplicate(usernameLower: string, emailLower: string): string | null {
    for (const acc of this.accounts.values()) {
      if (acc.isGuest) continue;
      if (acc.usernameLower === usernameLower) return 'An account with this username already exists.';
      if (acc.emailLower === emailLower) return 'An account with this email is already registered.';
    }
    return null;
  }

  public register(payload: {
    username?: unknown;
    email?: unknown;
    password?: unknown;
    confirmPassword?: unknown;
    privacyPolicyVersion?: unknown;
    privacyAcceptedAt?: unknown;
    confirmationCompletedAt?: unknown;
  }): {
    ok: boolean;
    error?: string;
    account?: SanitizedAccount;
    token?: string;
    expiresAt?: string;
    recoveryCode?: string;
  } {
    const username = sanitizeUsername(payload.username);
    const email = sanitizeEmail(payload.email);
    const password = String(payload.password || '');
    const confirmPassword = String(payload.confirmPassword ?? password);

    if (username.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters (letters, numbers, ., _, -).' };
    }
    if (!isValidEmail(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters long.' };
    }
    if (password !== confirmPassword) {
      return { ok: false, error: 'Passwords do not match.' };
    }

    const dupErr = this.checkDuplicate(username.toLowerCase(), email);
    if (dupErr) return { ok: false, error: dupErr };

    const nowIso = new Date().toISOString();
    const { hash: passwordHash, salt: passwordSalt } = hashSecretScrypt(password);
    const recoveryCode = generateRecoveryCode();
    const { hash: recoveryHash, salt: recoverySalt } = hashSecretScrypt(recoveryCode);
    const profile = defaultProfile(username);
    if (typeof payload.privacyPolicyVersion === 'string') {
      profile.privacyPolicyVersion = payload.privacyPolicyVersion.slice(0, 32);
    }
    if (typeof payload.privacyAcceptedAt === 'string') {
      profile.privacyAcceptedAt = payload.privacyAcceptedAt.slice(0, 48);
    }
    if (typeof payload.confirmationCompletedAt === 'string') {
      profile.confirmationCompletedAt = payload.confirmationCompletedAt.slice(0, 48);
    }

    const acc: StoredAccount = {
      id: `usr_${crypto.randomUUID()}`,
      username,
      usernameLower: username.toLowerCase(),
      email,
      emailLower: email,
      passwordHash,
      passwordSalt,
      recoveryHash,
      recoverySalt,
      isGuest: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      profile,
    };

    this.accounts.set(acc.id, acc);
    this.saveToDisk();
    const session = this.issueSession(acc);

    return {
      ok: true,
      account: this.toSanitized(acc),
      token: session.token,
      expiresAt: session.expiresAt,
      recoveryCode,
    };
  }

  public login(payload: { identifier?: unknown; password?: unknown }): {
    ok: boolean;
    error?: string;
    account?: SanitizedAccount;
    token?: string;
    expiresAt?: string;
  } {
    const identifier = String(payload.identifier || '').trim();
    const password = String(payload.password || '');
    if (!identifier || !password) {
      return { ok: false, error: 'Enter your username or email and password.' };
    }

    const acc = this.findByIdentifier(identifier);
    if (!acc || !verifySecretScrypt(password, acc.passwordSalt, acc.passwordHash)) {
      return { ok: false, error: 'Invalid credentials. Check your username/email and password.' };
    }

    const session = this.issueSession(acc);
    return {
      ok: true,
      account: this.toSanitized(acc),
      token: session.token,
      expiresAt: session.expiresAt,
    };
  }

  public createGuestSession(payload?: {
    displayName?: unknown;
    privacyPolicyVersion?: unknown;
    privacyAcceptedAt?: unknown;
    confirmationCompletedAt?: unknown;
  }): {
    ok: boolean;
    account: SanitizedAccount;
    token: string;
    expiresAt: string;
  } {
    const shortId = crypto.randomBytes(3).toString('hex').toUpperCase();
    const username = `Guest-${shortId}`;
    const displayName = sanitizeUsername(payload?.displayName) || username;
    const nowIso = new Date().toISOString();
    const randomPass = crypto.randomBytes(24).toString('hex');
    const { hash: passwordHash, salt: passwordSalt } = hashSecretScrypt(randomPass);
    const { hash: recoveryHash, salt: recoverySalt } = hashSecretScrypt(crypto.randomBytes(16).toString('hex'));
    const profile = defaultProfile(displayName);
    if (typeof payload?.privacyPolicyVersion === 'string') {
      profile.privacyPolicyVersion = payload.privacyPolicyVersion.slice(0, 32);
    }
    if (typeof payload?.privacyAcceptedAt === 'string') {
      profile.privacyAcceptedAt = payload.privacyAcceptedAt.slice(0, 48);
    }
    if (typeof payload?.confirmationCompletedAt === 'string') {
      profile.confirmationCompletedAt = payload.confirmationCompletedAt.slice(0, 48);
    }

    const acc: StoredAccount = {
      id: `gst_${crypto.randomUUID()}`,
      username,
      usernameLower: username.toLowerCase(),
      email: '',
      emailLower: '',
      passwordHash,
      passwordSalt,
      recoveryHash,
      recoverySalt,
      isGuest: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      profile,
    };
    this.accounts.set(acc.id, acc);
    const session = this.issueSession(acc);
    return {
      ok: true,
      account: this.toSanitized(acc),
      token: session.token,
      expiresAt: session.expiresAt,
    };
  }

  public upgradeGuest(
    token: string,
    payload: {
      username?: unknown;
      email?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
    }
  ): {
    ok: boolean;
    error?: string;
    account?: SanitizedAccount;
    token?: string;
    expiresAt?: string;
    recoveryCode?: string;
  } {
    const resolved = this.getAccountByToken(token);
    if (!resolved || !resolved.isGuest) {
      return { ok: false, error: 'Active guest session required to upgrade.' };
    }

    const username = sanitizeUsername(payload.username);
    const email = sanitizeEmail(payload.email);
    const password = String(payload.password || '');
    const confirmPassword = String(payload.confirmPassword ?? password);

    if (username.length < 3) {
      return { ok: false, error: 'Username must be at least 3 characters.' };
    }
    if (!isValidEmail(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters long.' };
    }
    if (password !== confirmPassword) {
      return { ok: false, error: 'Passwords do not match.' };
    }
    const dupErr = this.checkDuplicate(username.toLowerCase(), email);
    if (dupErr) return { ok: false, error: dupErr };

    const acc = this.accounts.get(resolved.id);
    if (!acc) return { ok: false, error: 'Guest account not found.' };

    const { hash: passwordHash, salt: passwordSalt } = hashSecretScrypt(password);
    const recoveryCode = generateRecoveryCode();
    const { hash: recoveryHash, salt: recoverySalt } = hashSecretScrypt(recoveryCode);

    acc.username = username;
    acc.usernameLower = username.toLowerCase();
    acc.email = email;
    acc.emailLower = email;
    acc.passwordHash = passwordHash;
    acc.passwordSalt = passwordSalt;
    acc.recoveryHash = recoveryHash;
    acc.recoverySalt = recoverySalt;
    acc.isGuest = false;
    acc.updatedAt = new Date().toISOString();
    acc.profile.displayName = username;

    this.sessions.delete(token);
    this.saveToDisk();
    const nextSession = this.issueSession(acc);

    return {
      ok: true,
      account: this.toSanitized(acc),
      token: nextSession.token,
      expiresAt: nextSession.expiresAt,
      recoveryCode,
    };
  }

  public resetPasswordWithRecoveryCode(payload: {
    identifier?: unknown;
    recoveryCode?: unknown;
    newPassword?: unknown;
    confirmNewPassword?: unknown;
  }): {
    ok: boolean;
    error?: string;
    newRecoveryCode?: string;
  } {
    const identifier = String(payload.identifier || '').trim();
    const code = String(payload.recoveryCode || '').trim().toUpperCase();
    const newPassword = String(payload.newPassword || '');
    const confirmNewPassword = String(payload.confirmNewPassword ?? newPassword);

    if (!identifier || !code) {
      return { ok: false, error: 'Enter your username/email and recovery code.' };
    }
    if (newPassword.length < 8) {
      return { ok: false, error: 'New password must be at least 8 characters long.' };
    }
    if (newPassword !== confirmNewPassword) {
      return { ok: false, error: 'New passwords do not match.' };
    }

    const acc = this.findByIdentifier(identifier);
    if (!acc || !verifySecretScrypt(code, acc.recoverySalt, acc.recoveryHash)) {
      return { ok: false, error: 'Account or recovery code could not be verified.' };
    }

    const { hash: passwordHash, salt: passwordSalt } = hashSecretScrypt(newPassword);
    const nextRecoveryCode = generateRecoveryCode();
    const { hash: recoveryHash, salt: recoverySalt } = hashSecretScrypt(nextRecoveryCode);

    acc.passwordHash = passwordHash;
    acc.passwordSalt = passwordSalt;
    acc.recoveryHash = recoveryHash;
    acc.recoverySalt = recoverySalt;
    acc.updatedAt = new Date().toISOString();

    // Invalidate all existing sessions for this account after password reset
    for (const [tok, sess] of this.sessions.entries()) {
      if (sess.accountId === acc.id) {
        this.sessions.delete(tok);
      }
    }

    this.saveToDisk();
    return { ok: true, newRecoveryCode: nextRecoveryCode };
  }

  public regenerateRecoveryCode(token: string): { ok: boolean; error?: string; recoveryCode?: string } {
    const resolved = this.getAccountByToken(token);
    if (!resolved || resolved.isGuest) {
      return { ok: false, error: 'Sign in with a registered account to rotate recovery codes.' };
    }
    const acc = this.accounts.get(resolved.id);
    if (!acc) return { ok: false, error: 'Account not found.' };
    const recoveryCode = generateRecoveryCode();
    const { hash: recoveryHash, salt: recoverySalt } = hashSecretScrypt(recoveryCode);
    acc.recoveryHash = recoveryHash;
    acc.recoverySalt = recoverySalt;
    acc.updatedAt = new Date().toISOString();
    this.saveToDisk();
    return { ok: true, recoveryCode };
  }

  public getAccountByToken(token: string | null | undefined): SanitizedAccount | null {
    if (!token) return null;
    const sess = this.sessions.get(token);
    if (!sess) return null;
    if (Date.now() > sess.expiresAtMs) {
      this.sessions.delete(token);
      return null;
    }
    const acc = this.accounts.get(sess.accountId);
    if (!acc) {
      this.sessions.delete(token);
      return null;
    }
    return this.toSanitized(acc);
  }

  public revokeSession(token: string | null | undefined): void {
    if (!token) return;
    const sess = this.sessions.get(token);
    if (sess) {
      this.sessions.delete(token);
      if (sess.isGuest) {
        this.accounts.delete(sess.accountId);
      }
    }
  }

  public updateProfile(token: string, patch: Partial<StoredProfile>): {
    ok: boolean;
    error?: string;
    account?: SanitizedAccount;
  } {
    const resolved = this.getAccountByToken(token);
    if (!resolved) return { ok: false, error: 'Authentication required.' };
    const acc = this.accounts.get(resolved.id);
    if (!acc) return { ok: false, error: 'Account not found.' };

    if (typeof patch.displayName === 'string') {
      const clean = patch.displayName.trim().slice(0, 24);
      if (clean.length >= 2) acc.profile.displayName = clean;
    }
    if (typeof patch.avatarId === 'string') {
      acc.profile.avatarId = patch.avatarId.slice(0, 32);
    }
    if (typeof patch.selectedRole === 'string') {
      acc.profile.selectedRole = patch.selectedRole.slice(0, 32);
    }
    if (patch.selectedSpawnDam === 'dam1' || patch.selectedSpawnDam === 'dam2') {
      acc.profile.selectedSpawnDam = patch.selectedSpawnDam;
    }
    if (
      patch.selectedEcosystem === 'reservoirs' ||
      patch.selectedEcosystem === 'deep_lake' ||
      patch.selectedEcosystem === 'marine_ocean'
    ) {
      acc.profile.selectedEcosystem = patch.selectedEcosystem;
    }
    if (typeof patch.onboardingCompleted === 'boolean') {
      acc.profile.onboardingCompleted = patch.onboardingCompleted;
    }
    if (typeof patch.privacyPolicyVersion === 'string' || patch.privacyPolicyVersion === null) {
      acc.profile.privacyPolicyVersion = patch.privacyPolicyVersion
        ? patch.privacyPolicyVersion.slice(0, 32)
        : null;
    }
    if (typeof patch.privacyAcceptedAt === 'string' || patch.privacyAcceptedAt === null) {
      acc.profile.privacyAcceptedAt = patch.privacyAcceptedAt
        ? patch.privacyAcceptedAt.slice(0, 48)
        : null;
    }
    if (typeof patch.confirmationCompletedAt === 'string' || patch.confirmationCompletedAt === null) {
      acc.profile.confirmationCompletedAt = patch.confirmationCompletedAt
        ? patch.confirmationCompletedAt.slice(0, 48)
        : null;
    }
    if (patch.preferences && typeof patch.preferences === 'object') {
      if (typeof patch.preferences.showOptimizerOverlay === 'boolean') {
        acc.profile.preferences.showOptimizerOverlay = patch.preferences.showOptimizerOverlay;
      }
      if (
        patch.preferences.optimizerMode === 'full_auto' ||
        patch.preferences.optimizerMode === 'manual_override'
      ) {
        acc.profile.preferences.optimizerMode = patch.preferences.optimizerMode;
      }
      if (typeof patch.preferences.muted === 'boolean') {
        acc.profile.preferences.muted = patch.preferences.muted;
      }
    }
    if (patch.saveSummary && typeof patch.saveSummary === 'object') {
      const s = patch.saveSummary;
      acc.profile.saveSummary = {
        hasSavedGame: Boolean(s.hasSavedGame),
        lastSavedAt: typeof s.lastSavedAt === 'string' ? s.lastSavedAt.slice(0, 48) : acc.profile.saveSummary.lastSavedAt,
        points: Number.isFinite(Number(s.points)) ? Math.max(0, Math.round(Number(s.points))) : acc.profile.saveSummary.points,
        unlockedRoles: Array.isArray(s.unlockedRoles)
          ? Array.from(new Set([...DEFAULT_ROLES, ...s.unlockedRoles.map(String).slice(0, 16)]))
          : acc.profile.saveSummary.unlockedRoles,
        ownedPasses: Array.isArray(s.ownedPasses)
          ? s.ownedPasses.map(String).slice(0, 32)
          : acc.profile.saveSummary.ownedPasses,
        stats: {
          disastersSurvived: Math.max(0, Number(s.stats?.disastersSurvived) || 0),
          raidsNeutralized: Math.max(0, Number(s.stats?.raidsNeutralized) || 0),
          repairsCompleted: Math.max(0, Number(s.stats?.repairsCompleted) || 0),
          hacksThwarted: Math.max(0, Number(s.stats?.hacksThwarted) || 0),
          escapesCompleted: Math.max(0, Number(s.stats?.escapesCompleted) || 0),
          peakGenerationMw: Math.max(190, Number(s.stats?.peakGenerationMw) || 190),
        },
      };
    }

    acc.updatedAt = new Date().toISOString();
    this.saveToDisk();
    return { ok: true, account: this.toSanitized(acc) };
  }
}
