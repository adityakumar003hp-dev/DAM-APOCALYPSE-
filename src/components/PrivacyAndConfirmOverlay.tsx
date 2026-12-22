import React, { useState } from 'react';
import { ArrowRight, Check, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import {
  PRIVACY_POLICY_VERSION,
  type OnboardingConfirmationRecord,
  type PrivacyConsentRecord,
} from '../game/onboardingManager';

interface PrivacyPolicyOverlayProps {
  mode: 'mandatory' | 'readonly';
  existingConsent?: PrivacyConsentRecord | null;
  onAccept?: (record: PrivacyConsentRecord) => void;
  onClose?: () => void;
}

export const PrivacyPolicyOverlay: React.FC<PrivacyPolicyOverlayProps> = ({
  mode,
  existingConsent,
  onAccept,
  onClose,
}) => {
  const [accepted, setAccepted] = useState(false);

  const handleContinue = () => {
    if (!accepted || !onAccept) return;
    onAccept({
      version: PRIVACY_POLICY_VERSION,
      accepted: true,
      acceptedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-slate-950 border border-white/15 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                Privacy Policy
              </h1>
              <p className="text-xs text-slate-400 font-mono-num">
                Dam Disaster 2 · Policy Version {PRIVACY_POLICY_VERSION}
                {existingConsent?.acceptedAt
                  ? ` · Accepted ${new Date(existingConsent.acceptedAt).toLocaleDateString()}`
                  : ''}
              </p>
            </div>
          </div>
          {mode === 'readonly' && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-medium text-white flex items-center gap-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">1. Account Information</h2>
            <p>
              When you register a DAM DISASTER 2 account, we store your chosen username, email address, display name, avatar selection, selected operational role, and onboarding timestamps. Passwords and account recovery codes are processed on the server using salted scrypt hashing and are never stored in plain text.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">2. Information Collected by the Game</h2>
            <p>
              During operation, the game reads standard browser capabilities (such as WebGL support, maximum texture size, display refresh estimate, and frame time) solely on your device so the automatic Dam Smart Optimizer can maintain smooth rendering. Hardware diagnostics are not sold or sent to advertising networks.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">3. Gameplay &amp; Saved-Game Data</h2>
            <p>
              Career points, unlocked roles, owned passes, vehicle preferences, graphics preferences, aquatic research saves, and selected ecosystems are stored to restore your session and progression. Registered account saves are isolated per account ID on the game server; guest sessions remain temporary and isolated from registered accounts.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">4. Analytics &amp; Third-Party Services</h2>
            <p>
              DAM DISASTER 2 does not embed third-party advertising trackers or external analytics SDKs. Optional links inside the footer (such as sibling game cards or XML sitemaps) open external sites governed by their own policies.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">5. Data Storage &amp; Security</h2>
            <p>
              Session authentication uses secure HttpOnly cookies (`SameSite=None; Secure; Partitioned`) and server-verified bearer tokens held only in memory. Client `localStorage` is used only for non-secret preferences, vehicle input layouts, onboarding state, and local single-player career/aquatic caches.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">6. Data Retention &amp; Privacy Rights</h2>
            <p>
              You may review this policy at any time from the Main Menu or Settings. You can switch accounts, sign out to revoke your server session, clear local browser storage to remove cached preferences, or request removal of your local account record from the host operator. If this policy version changes materially, renewed acceptance is requested before continuing.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-display text-base font-semibold text-white">7. Contact Information</h2>
            <p>
              Project owner: <strong className="text-amber-300">OWNER-ADITYA, MADE IN INDIA</strong>. Questions regarding data handling on this deployment can be directed to the host administrator for this application instance.
            </p>
          </section>
        </div>

        {mode === 'mandatory' && (
          <div className="px-6 py-4 border-t border-white/10 bg-slate-900/70 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-1 w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
              />
              <span className="text-xs sm:text-sm text-slate-200 leading-snug">
                I have read and accept the DAM DISASTER 2 Privacy Policy (Version {PRIVACY_POLICY_VERSION}). I understand my acceptance version and timestamp will be recorded.
              </span>
            </label>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono-num text-amber-400 inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                OWNER-ADITYA, MADE IN INDIA
              </span>
              <button
                type="button"
                disabled={!accepted}
                onClick={handleContinue}
                className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface MandatoryConfirmationOverlayProps {
  privacyRecord: PrivacyConsentRecord;
  initialCallsign: string;
  onConfirm: (record: OnboardingConfirmationRecord) => void;
  onReviewPrivacy: () => void;
}

export const MandatoryConfirmationOverlay: React.FC<MandatoryConfirmationOverlayProps> = ({
  privacyRecord,
  initialCallsign,
  onConfirm,
  onReviewPrivacy,
}) => {
  const [confirmedPolicyReviewed, setConfirmedPolicyReviewed] = useState(false);
  const [confirmedGuidelines, setConfirmedGuidelines] = useState(false);
  const [callsign, setCallsign] = useState(initialCallsign || 'Operator-01');

  const trimmedCallsign = callsign.trim();
  const canContinue =
    confirmedPolicyReviewed && confirmedGuidelines && trimmedCallsign.length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canContinue) return;
    onConfirm({
      confirmedPolicyReviewed,
      confirmedGuidelines,
      callsign: trimmedCallsign.slice(0, 24),
      confirmedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 backdrop-blur-sm p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl bg-slate-950 border border-white/15 rounded-xl p-6 sm:p-7 shadow-2xl space-y-5"
      >
        <div className="flex items-start gap-3 border-b border-white/10 pb-4">
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs text-emerald-300 font-medium">Mandatory Onboarding Confirmation</p>
            <h1 className="font-display text-2xl font-bold text-white mt-0.5">
              Confirm Your Setup
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              This confirmation is stored separately from your Privacy Policy acceptance record.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-900/90 border border-white/10 flex items-center justify-between gap-3 text-xs">
          <div>
            <div className="text-slate-400">Privacy Policy Accepted</div>
            <div className="text-white font-mono-num mt-0.5">
              v{privacyRecord.version} · {new Date(privacyRecord.acceptedAt).toLocaleString()}
            </div>
          </div>
          <button
            type="button"
            onClick={onReviewPrivacy}
            className="text-sky-300 hover:text-sky-200 underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            View Policy
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Default Operator Callsign (2–24 characters)
          </label>
          <input
            type="text"
            maxLength={24}
            value={callsign}
            onChange={(e) => setCallsign(e.target.value)}
            placeholder="Operator-01"
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmedPolicyReviewed}
              onChange={(e) => setConfirmedPolicyReviewed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-500 cursor-pointer shrink-0"
            />
            <span className="text-xs sm:text-sm text-slate-200">
              I confirm that I reviewed the displayed Privacy Policy and understand how my account and local gameplay data are handled.
            </span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmedGuidelines}
              onChange={(e) => setConfirmedGuidelines(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-500 cursor-pointer shrink-0"
            />
            <span className="text-xs sm:text-sm text-slate-200">
              I confirm I am ready to proceed to account sign-in and role selection.
            </span>
          </label>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400 inline-flex items-center gap-1.5">
            {canContinue ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Ready to continue</span>
              </>
            ) : (
              <span>Complete all required checks</span>
            )}
          </div>
          <button
            type="submit"
            disabled={!canContinue}
            className="px-6 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <span>Continue to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
