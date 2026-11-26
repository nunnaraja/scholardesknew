import React, { useState, useEffect } from 'react';
import { AppUser, SchoolSettings, UserRole } from '../types';
import { checkActivationStatus, InstallationActivation } from '../services/masterKeyService';
import { ChangePasswordModal } from './ChangePasswordModal';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCode,
  GraduationCap,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  RotateCcw,
  User,
  UserCheck,
} from 'lucide-react';

interface LoginViewProps {
  users: AppUser[];
  onLogin: (user: AppUser, remember: boolean) => void;
  settings: SchoolSettings;
  activation?: InstallationActivation;
  onUpdateUserPassword?: (userId: string, newPassword: string) => boolean | void;
  onReenterLicense?: () => void;
  themeMode?: 'day' | 'night';
  onToggleThemeMode?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  users,
  onLogin,
  settings,
  activation,
  onUpdateUserPassword,
  onReenterLicense,
  themeMode = 'night',
  onToggleThemeMode,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  // Real-time ticking activation status & present clock
  const [liveStatus, setLiveStatus] = useState(() => checkActivationStatus());
  const [presentDate, setPresentDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveStatus(checkActivationStatus());
      setPresentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentActivation = activation || liveStatus.activation;
  const daysLeft = liveStatus.daysRemaining;
  const hoursLeft = liveStatus.hoursRemaining;
  const minsLeft = liveStatus.minutesRemaining;
  const secsLeft = liveStatus.secondsRemaining;

  // Present real-time clock formatting
  const presentTimeStr = presentDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const presentDateStr = presentDate.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Switch role preset
  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMsg(null);
    setPassword('');
    if (role === 'admin') {
      setUsername('admin');
    } else {
      setUsername('teacher');
    }
  };

  // Keyboard shortcut listener: Enter to submit, Escape to clear error
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setErrorMsg(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser) {
      setErrorMsg('Please enter your username.');
      return;
    }

    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const user = users.find(
        (u) =>
          u.username.toLowerCase() === trimmedUser &&
          u.password === password
      );

      if (!user) {
        setErrorMsg('Invalid username or password. Please verify your credentials.');
        setIsLoading(false);
        return;
      }

      onLogin(user, rememberMe);
      setIsLoading(false);
    }, 250);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden select-none">
      {/* Top-Right Day / Night Toggle */}
      {onToggleThemeMode && (
        <div className="absolute top-4 right-4 z-20">
          <button
            type="button"
            onClick={onToggleThemeMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 shadow-md transition active:scale-95 cursor-pointer"
          >
            {themeMode === 'day' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" />
                <span>Night (Black)</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Day (White)</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Background glow effects */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-5">
        {/* School Branding Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-xl shadow-blue-500/20 mb-0.5">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">{settings.name}</h1>
          <p className="text-xs text-slate-400 font-medium">
            ScholarDesk School ERP Desktop System • Institutional Portal
          </p>
        </div>

        {/* SOFT & FINE LICENSE CLOCK & PRESENT CLOCK DUAL SECTION */}
        <div className="space-y-2">
          {/* 1. Time Left on License (Clock & Soft/Fine Manner) */}
          {currentActivation ? (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-300 shadow-sm backdrop-blur-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-teal-950/60 border border-teal-800/50 flex items-center justify-center text-teal-400 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-slate-400 font-normal">License Time Left:</span>
                    <span className="font-medium text-slate-200 text-xs">
                      {daysLeft > 0 ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}` : 'Ending today'}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-600 hidden sm:inline-block" />
                    <span className="font-mono text-[11px] text-teal-300/90 font-normal">
                      {hoursLeft}h {minsLeft}m {secsLeft}s remaining
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Valid until {currentActivation.expiryDate} {currentActivation.durationLabel ? `• ${currentActivation.durationLabel}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 pl-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400/90 shadow-sm shadow-emerald-500/50" />
                <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">Active</span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-slate-300 shadow-sm backdrop-blur-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-teal-950/60 border border-teal-800/50 flex items-center justify-center text-teal-400 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-slate-300 text-xs font-medium">Institutional License Active</span>
                  <div className="text-[10px] text-slate-500 font-mono">Full Offline Access Granted</div>
                </div>
              </div>
              <span className="text-emerald-400 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                Unlocked
              </span>
            </div>
          )}

          {/* 2. Present Clock (Real-Time Live Clock Below License) */}
          <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-slate-400 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-blue-950/50 border border-blue-800/40 flex items-center justify-center text-blue-400 shrink-0">
                <Clock className="w-3.5 h-3.5 animate-pulse" />
              </div>
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="text-[11px] text-slate-400 font-normal">Present Clock:</span>
                <span className="font-mono text-slate-100 font-medium text-xs tracking-wide">
                  {presentTimeStr}
                </span>
                <span className="w-1 h-1 rounded-full bg-slate-600 hidden sm:inline-block" />
                <span className="text-[11px] text-slate-400 font-normal">
                  {presentDateStr}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pl-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
              <span className="text-[10px] text-blue-400 font-medium tracking-wider uppercase">Live</span>
            </div>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />

          {/* Role Selection Tabs */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-2">
              Select Your Role to Login
            </label>
            <div className="grid grid-cols-2 p-1 bg-slate-950/70 border border-slate-800 rounded-2xl gap-1">
              <button
                type="button"
                onClick={() => handleSelectRole('admin')}
                className={`py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  selectedRole === 'admin'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Administrator</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectRole('teacher')}
                className={`py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  selectedRole === 'teacher'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Class Teacher</span>
              </button>
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-200 text-xs flex items-start gap-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMsg}</div>
            </div>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Enter username"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  autoFocus
                />
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-400">Remember session</span>
              </label>
              <span className="text-[11px] text-slate-500">Press Enter to Sign In</span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 px-4 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer text-sm ${
                selectedRole === 'admin'
                  ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/30'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
              }`}
            >
              {isLoading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In as {selectedRole === 'admin' ? 'Administrator' : 'Teacher'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {onUpdateUserPassword && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordModalOpen(true)}
                  className="text-xs text-slate-400 hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Change or Reset Password ({selectedRole === 'admin' ? 'Admin' : 'Teacher'})</span>
                </button>
              </div>
            )}
          </form>


        </div>

        {/* Footer Note */}
        <div className="text-center text-xs text-slate-500 space-y-2">
          <p>License Key successfully applied once at installation. Daily login secured for faculty.</p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px]">
            <a
              href="/download/offline-html"
              download="ScholarDesk-Offline-Desktop.html"
              className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950/50 border border-cyan-800/60 transition"
              title="Download Standalone Portable Single File (.HTML) to run offline without installing"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Download Standalone Portable App (.HTML)</span>
            </a>
            {onReenterLicense && (
              <button
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      'Clear previous installation & license completely?\n\nThis will reset the software to the fresh License Key Entry screen so you can activate with a new license key.'
                    )
                  ) {
                    onReenterLicense();
                  }
                }}
                className="text-slate-400 hover:text-rose-300 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-rose-950/40 border border-slate-700/80 hover:border-rose-700/60 transition cursor-pointer"
                title="Clear previous installation and enter a new license key"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
                <span>Clear Previous Installation</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Change / Reset Password Modal */}
      {isChangePasswordModalOpen && onUpdateUserPassword && (
        <ChangePasswordModal
          isOpen={isChangePasswordModalOpen}
          onClose={() => setIsChangePasswordModalOpen(false)}
          currentUser={users.find((u) => u.role === selectedRole) || null}
          users={users}
          onUpdateUserPassword={(userId, newPass) => {
            onUpdateUserPassword(userId, newPass);
            // Also update input password field if it matches selected role
            const updated = users.find((u) => u.id === userId);
            if (updated && updated.role === selectedRole) {
              setPassword(newPass);
            }
          }}
        />
      )}
    </div>
  );
};
