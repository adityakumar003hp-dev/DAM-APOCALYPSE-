import React, { useState } from 'react';
import { KeyRound, LogOut, Shield, UserCheck, X } from 'lucide-react';
import { authClient, type AuthenticatedAccount } from '../game/authClient';
import { ROLE_CONFIG, type TeamRole } from '../game/types';

interface PlayerProfileModalProps {
  open: boolean;
  account: AuthenticatedAccount | null;
  selectedRole: TeamRole;
  points: number;
  onAccountUpdated: (next: AuthenticatedAccount) => void;
  onOpenRoleSelect: () => void;
  onLogout: () => void;
  onClose: () => void;
}

const AVATAR_OPTIONS = [
  { id: 'engineer', label: 'Engineer' },
  { id: 'operator', label: 'Operator' },
  { id: 'security', label: 'Security' },
  { id: 'deep_diver', label: 'Diver' },
  { id: 'pilot', label: 'Pilot' },
  { id: 'researcher', label: 'Biologist' },
];

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  open,
  account,
  selectedRole,
  points,
  onAccountUpdated,
  onOpenRoleSelect,
  onLogout,
  onClose,
}) => {
  const [displayName, setDisplayName] = useState(account?.profile.displayName || 'Operator-01');
  const [avatarId, setAvatarId] = useState(account?.profile.avatarId || 'engineer');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newRecovery, setNewRecovery] = useState<string | null>(null);

  // Guest upgrade fields
  const [upgradeUser, setUpgradeUser] = useState('');
  const [upgradeEmail, setUpgradeEmail] = useState('');
  const [upgradePw, setUpgradePw] = useState('');
  const [upgradeConfirm, setUpgradeConfirm] = useState('');

  if (!open || !account) return null;

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await authClient.updateProfile({ displayName, avatarId });
    setSaving(false);
    if (!res.ok || !res.account) {
      setErrorMsg(res.error || 'Failed to save profile.');
      return;
    }
    onAccountUpdated(res.account);
    setStatusMsg('Profile updated.');
  };

  const handleUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await authClient.upgradeGuest({
      username: upgradeUser,
      email: upgradeEmail,
      password: upgradePw,
      confirmPassword: upgradeConfirm,
    });
    setSaving(false);
    if (!res.ok || !res.account) {
      setErrorMsg(res.error || 'Could not upgrade guest account.');
      return;
    }
    onAccountUpdated(res.account);
    setNewRecovery(res.recoveryCode || null);
    setStatusMsg('Guest session upgraded to a registered account.');
  };

  const handleRotateRecovery = async () => {
    setSaving(true);
    setErrorMsg(null);
    const res = await authClient.regenerateRecoveryCode();
    setSaving(false);
    if (!res.ok || !res.recoveryCode) {
      setErrorMsg(res.error || 'Could not rotate recovery code.');
      return;
    }
    setNewRecovery(res.recoveryCode);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-slate-950 border border-white/15 rounded-xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Player Profile</h2>
            <p className="text-xs text-slate-400">
              {account.isGuest ? 'Temporary Guest Session' : account.email} · Points: {points}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs text-white flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Close
          </button>
        </div>

        {errorMsg && <div className="p-2.5 rounded bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">{errorMsg}</div>}
        {statusMsg && <div className="p-2.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200">{statusMsg}</div>}
        {newRecovery && (
          <div className="p-3 rounded-lg bg-slate-900 border border-amber-400/40 text-xs space-y-1">
            <div className="text-amber-300 font-semibold">New Recovery Code (save now):</div>
            <div className="font-mono-num text-base font-bold text-white select-all tracking-widest">
              {newRecovery}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Display Name</label>
            <input
              type="text"
              maxLength={24}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Avatar Emblem</label>
            <div className="grid grid-cols-3 gap-2">
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`py-2 px-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    avatarId === av.id
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {av.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/80 border border-white/10">
            <div>
              <div className="text-[11px] text-slate-400">Assigned Role</div>
              <div className="text-sm font-semibold text-white">{ROLE_CONFIG[selectedRole].name}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRoleSelect();
              }}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs text-white flex items-center gap-1 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
              Change Role
            </button>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>

        {account.isGuest ? (
          <form onSubmit={handleUpgrade} className="pt-4 border-t border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Shield className="w-4 h-4" />
              Upgrade Guest Account (Keep Your Progress)
            </div>
            <input
              type="text"
              required
              minLength={3}
              placeholder="Choose Username"
              value={upgradeUser}
              onChange={(e) => setUpgradeUser(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={upgradeEmail}
              onChange={(e) => setUpgradeEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Password (min 8 chars)"
              value={upgradePw}
              onChange={(e) => setUpgradePw(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Confirm Password"
              value={upgradeConfirm}
              onChange={(e) => setUpgradeConfirm(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/15 text-xs text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Upgrade to Registered Account
            </button>
          </form>
        ) : (
          <div className="pt-4 border-t border-white/10">
            <button
              type="button"
              disabled={saving}
              onClick={handleRotateRecovery}
              className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-medium text-amber-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Generate New Recovery Code
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-xs font-semibold text-rose-200 flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out / Switch Account
          </button>
        </div>
      </div>
    </div>
  );
};
