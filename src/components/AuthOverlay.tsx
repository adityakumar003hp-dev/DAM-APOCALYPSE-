import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react';
import { authClient, type AuthenticatedAccount } from '../game/authClient';
import type { OnboardingConfirmationRecord, PrivacyConsentRecord } from '../game/onboardingManager';

type AuthView = 'welcome' | 'login' | 'register' | 'guest' | 'recover';

interface AuthOverlayProps {
  privacyConsent: PrivacyConsentRecord | null;
  confirmation: OnboardingConfirmationRecord | null;
  expiredBanner?: string | null;
  onAuthenticated: (account: AuthenticatedAccount) => void;
}

export const AuthOverlay: React.FC<AuthOverlayProps> = ({
  privacyConsent,
  confirmation,
  expiredBanner,
  onAuthenticated,
}) => {
  const [view, setView] = useState<AuthView>('welcome');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [issuedRecovery, setIssuedRecovery] = useState<{
    code: string;
    pendingAccount: AuthenticatedAccount;
  } | null>(null);

  const resetMessages = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    const res = await authClient.login({ identifier, password });
    setLoading(false);
    if (!res.ok || !res.account) {
      setError(res.error || 'Could not sign in.');
      return;
    }
    onAuthenticated(res.account);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    const res = await authClient.register({
      username,
      email,
      password,
      confirmPassword,
      privacyPolicyVersion: privacyConsent?.version ?? null,
      privacyAcceptedAt: privacyConsent?.acceptedAt ?? null,
      confirmationCompletedAt: confirmation?.confirmedAt ?? null,
    });
    setLoading(false);
    if (!res.ok || !res.account) {
      setError(res.error || 'Registration failed.');
      return;
    }
    if (res.recoveryCode) {
      setIssuedRecovery({ code: res.recoveryCode, pendingAccount: res.account });
      return;
    }
    onAuthenticated(res.account);
  };

  const handleGuestStart = async () => {
    resetMessages();
    setLoading(true);
    const res = await authClient.loginGuest({
      displayName: confirmation?.callsign,
      privacyPolicyVersion: privacyConsent?.version ?? null,
      privacyAcceptedAt: privacyConsent?.acceptedAt ?? null,
      confirmationCompletedAt: confirmation?.confirmedAt ?? null,
    });
    setLoading(false);
    if (!res.ok || !res.account) {
      setError(res.error || 'Could not create guest session.');
      return;
    }
    onAuthenticated(res.account);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    const res = await authClient.resetPasswordWithCode({
      identifier,
      recoveryCode,
      newPassword: password,
      confirmNewPassword: confirmPassword,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Password reset failed.');
      return;
    }
    setSuccessMsg(
      res.newRecoveryCode
        ? `Password updated. New recovery code: ${res.newRecoveryCode}. Save it now, then sign in.`
        : 'Password updated. You can now sign in.'
    );
    setPassword('');
    setConfirmPassword('');
    setRecoveryCode('');
  };

  if (issuedRecovery) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 backdrop-blur-sm p-4">
        <div className="w-full max-w-md bg-slate-950 border border-amber-400/40 rounded-xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center gap-2.5 text-amber-300">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-white">Save Your Recovery Code</h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Account <strong className="text-white">{issuedRecovery.pendingAccount.username}</strong> has been created. Because this server does not send external email, store this single-use code safely to reset your password later:
          </p>
          <div className="p-3.5 rounded-lg bg-slate-900 border border-amber-400/35 text-center font-mono-num text-lg font-bold tracking-[0.2em] text-amber-300 select-all">
            {issuedRecovery.code}
          </div>
          <button
            type="button"
            onClick={() => {
              const acc = issuedRecovery.pendingAccount;
              setIssuedRecovery(null);
              onAuthenticated(acc);
            }}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>I Saved It — Continue to Role Selection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-[1.05fr_1fr] bg-slate-950 border border-white/15 rounded-xl overflow-hidden shadow-2xl">
        {/* Left Branding Panel (Architectural Obsidian aesthetic paired with DAM DISASTER 2) */}
        <div className="p-7 sm:p-8 bg-gradient-to-br from-slate-900 via-slate-950 to-zinc-950 border-b md:border-b-0 md:border-r border-white/10 flex flex-col justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num font-bold tracking-[0.16em] text-amber-400 uppercase">
              <Lock className="w-3 h-3" aria-hidden="true" />
              OWNER-ADITYA, MADE IN INDIA
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mt-3">
              DAM DISASTER 2
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Sign in to keep your selected role, career points, vehicle settings, and saved operations isolated to your own operator account.
            </p>
          </div>

          <div className="space-y-3 text-xs text-slate-300">
            <div className="flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Salted server-side password hashing (scrypt) with protected HttpOnly session cookies.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>PlayDuoChess-compatible account workflow with isolated DAM DISASTER 2 profiles.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Crown className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>PlayDuoChess runs on an external backend not bundled here; accounts created here stay dedicated to this game server.</span>
            </div>
          </div>
        </div>

        {/* Right Interactive Auth Panel */}
        <div className="p-6 sm:p-8 flex flex-col justify-center">
          {expiredBanner && (
            <div
              role="alert"
              className="mb-4 p-2.5 rounded-lg bg-amber-950/75 border border-amber-400/45 text-xs text-amber-200"
            >
              {expiredBanner}
            </div>
          )}
          {view === 'welcome' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Operator Access</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Choose how you want to enter DAM DISASTER 2.
                </p>
              </div>
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('login'); }}
                  className="w-full py-3 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Sign In to Account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('register'); }}
                  className="w-full py-3 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-white font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-300" />
                    Create New Account
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('guest'); }}
                  className="w-full py-2.5 px-4 rounded-lg bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 hover:text-white text-sm font-medium flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Continue as Temporary Guest</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('welcome'); }}
                  className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span className="text-xs text-sky-300 font-medium">Registered Login</span>
              </div>
              <h2 className="font-display text-xl font-bold text-white">Sign In</h2>
              {error && <div className="p-2.5 rounded bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">{error}</div>}
              <div>
                <label className="block text-xs text-slate-300 mb-1">Username or Email</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full px-3 py-2.5 pr-10 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('recover'); }}
                  className="text-amber-300 hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('register'); }}
                  className="text-slate-300 hover:text-white hover:underline cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </form>
          )}

          {view === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { resetMessages(); setView('welcome'); }}
                  className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span className="text-xs text-amber-300 font-medium">New Account</span>
              </div>
              <h2 className="font-display text-xl font-bold text-white">Create Account</h2>
              {error && <div className="p-2.5 rounded bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">{error}</div>}
              <div>
                <label className="block text-xs text-slate-300 mb-1">Username</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Password (min 8 characters)</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full px-3 py-2 pr-10 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {view === 'guest' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => { resetMessages(); setView('welcome'); }}
                className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h2 className="font-display text-xl font-bold text-white">Temporary Guest Session</h2>
              {error && <div className="p-2.5 rounded bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">{error}</div>}
              <p className="text-xs text-slate-300 leading-relaxed">
                A unique temporary guest ID will be issued for this session. Guest progress stays strictly separate from registered accounts and is removed when you sign out or after 24 hours.
              </p>
              <p className="text-xs text-amber-300 leading-relaxed">
                You can upgrade your guest session into a registered account later from Player Profile to keep your own progress without merging into another player&apos;s account.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={handleGuestStart}
                className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                {loading ? 'Starting Guest Session...' : 'Start Guest Session'}
              </button>
            </div>
          )}

          {view === 'recover' && (
            <form onSubmit={handleResetPassword} className="space-y-3">
              <button
                type="button"
                onClick={() => { resetMessages(); setView('login'); }}
                className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </button>
              <h2 className="font-display text-xl font-bold text-white">Reset Password</h2>
              <p className="text-xs text-slate-400">
                Enter your username or email and the recovery code saved when creating your account. Email reset is not configured on this server.
              </p>
              {error && <div className="p-2.5 rounded bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">{error}</div>}
              {successMsg && <div className="p-2.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 select-all">{successMsg}</div>}
              <input
                type="text"
                required
                placeholder="Username or Email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type="text"
                required
                placeholder="Recovery Code (XXXX-XXXX-XXXX)"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="New Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
