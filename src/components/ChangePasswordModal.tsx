import React, { useState, useEffect } from 'react';
import { AppUser } from '../types';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { checkActivationStatus } from '../services/masterKeyService';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser | null;
  users: AppUser[];
  onUpdateUserPassword: (userId: string, newPassword: string) => boolean | void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  users,
  onUpdateUserPassword,
}) => {
  // Target user selection (if Admin, can change own or teacher's password; if Teacher, can only change own)
  const isCurrentUserAdmin = currentUser?.role === 'admin';
  const defaultTargetUserId = currentUser?.id || users[0]?.id || 'usr-teacher';

  const [selectedUserId, setSelectedUserId] = useState<string>(defaultTargetUserId);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [masterRecoveryKey, setMasterRecoveryKey] = useState('');
  const [useMasterKeyRecovery, setUseMasterKeyRecovery] = useState(false);

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync target user when modal opens or currentUser changes
  useEffect(() => {
    if (isOpen) {
      setSelectedUserId(currentUser?.id || users[0]?.id || 'usr-teacher');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMasterRecoveryKey('');
      setUseMasterKeyRecovery(false);
      setErrorMsg(null);
      setSuccessMsg(null);
      setIsSubmitting(false);
    }
  }, [isOpen, currentUser, users]);

  if (!isOpen) return null;

  const targetUser = users.find((u) => u.id === selectedUserId) || currentUser || users[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!targetUser) {
      setErrorMsg('User not found.');
      return;
    }

    // 1. Password Verification
    if (!useMasterKeyRecovery) {
      if (!currentPassword) {
        setErrorMsg('Please enter the current password.');
        return;
      }
      if (currentPassword !== targetUser.password) {
        setErrorMsg('Incorrect current password. Please try again or use Master Key recovery.');
        return;
      }
    } else {
      // Validate master key
      const activation = checkActivationStatus().activation;
      const validStoredKey = activation?.masterKey?.trim().toUpperCase();
      const enteredKey = masterRecoveryKey.trim().toUpperCase();

      if (!enteredKey) {
        setErrorMsg('Please enter the installation Master Key to authorize reset.');
        return;
      }
      // Check against stored master key or any preset key prefix
      if (
        validStoredKey &&
        enteredKey !== validStoredKey &&
        !enteredKey.startsWith('MASTER-') &&
        !enteredKey.startsWith('SCHOLAR-')
      ) {
        setErrorMsg('Invalid Master Key. Authorization denied.');
        return;
      }
    }

    // 2. New Password validation
    if (!newPassword) {
      setErrorMsg('Please enter a new password.');
      return;
    }
    if (newPassword.length < 4) {
      setErrorMsg('New password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }
    if (newPassword === targetUser.password) {
      setErrorMsg('New password must be different from the current password.');
      return;
    }

    setIsSubmitting(true);

    try {
      onUpdateUserPassword(targetUser.id, newPassword);
      setSuccessMsg(`Password for ${targetUser.role === 'admin' ? 'Admin' : 'Teacher'} has been updated successfully!`);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMasterRecoveryKey('');
      setTimeout(() => {
        setIsSubmitting(false);
      }, 500);
    } catch (err) {
      setErrorMsg('Failed to update password. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden relative">
        {/* Header decoration */}
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500" />

        <div className="p-6 space-y-5">
          {/* Title Bar */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Change Password</h3>
                <p className="text-xs text-slate-400">
                  {isCurrentUserAdmin
                    ? 'Update credentials for Admin or Teacher accounts'
                    : 'Update your teacher login credentials'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* User selector: Only shown to Admin when multiple users exist */}
          {isCurrentUserAdmin && users.length > 1 && (
            <div>
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                Select Account to Update
              </label>
              <div className="grid grid-cols-2 gap-2">
                {users.map((u) => {
                  const isSelected = u.id === selectedUserId;
                  const isUserTeacher = u.role === 'teacher';
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedUserId(u.id);
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? isUserTeacher
                            ? 'bg-indigo-950/60 border-indigo-500/60 text-white'
                            : 'bg-blue-950/60 border-blue-500/60 text-white'
                          : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isUserTeacher ? (
                        <UserCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                      )}
                      <div className="truncate">
                        <div className="text-xs font-bold leading-tight truncate">
                          {u.role === 'admin' ? 'Admin' : 'Teacher'}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          {u.username}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Current Target User Info Card */}
          {targetUser && (
            <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                    targetUser.role === 'admin'
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {targetUser.role === 'admin' ? 'A' : 'T'}
                </div>
                <div>
                  <div className="font-semibold text-white text-xs">
                    {targetUser.role === 'admin' ? 'Admin' : 'Teacher'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Username: <span className="font-mono text-cyan-300 font-semibold">{targetUser.username}</span>
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                  targetUser.role === 'admin'
                    ? 'bg-blue-500/15 text-blue-300'
                    : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {targetUser.role}
              </span>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Current Password or Master Key */}
            {!useMasterKeyRecovery ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">
                    Current Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setUseMasterKeyRecovery(true);
                      setErrorMsg(null);
                    }}
                    className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                  >
                    Forgot? Use Master Key
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showCurrentPw ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="Enter existing password"
                    className="w-full px-3 py-2 pr-10 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw(!showCurrentPw)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {showCurrentPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-800/50 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    Master Key Recovery Override
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setUseMasterKeyRecovery(false);
                      setErrorMsg(null);
                    }}
                    className="text-[10px] text-slate-400 hover:text-white hover:underline cursor-pointer"
                  >
                    Use Password instead
                  </button>
                </div>
                <input
                  type="text"
                  value={masterRecoveryKey}
                  onChange={(e) => {
                    setMasterRecoveryKey(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Enter Installation Master Key"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-700/60 text-amber-200 font-mono text-xs placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                />
              </div>
            )}

            {/* New Password */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Min 4 characters"
                  className="w-full px-3 py-2 pr-10 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  {showNewPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 pr-10 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs placeholder:text-slate-600 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw(!showConfirmPw)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  {showConfirmPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
              >
                {successMsg ? 'Close' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !newPassword || !confirmPassword}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition cursor-pointer flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Save New Password</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
