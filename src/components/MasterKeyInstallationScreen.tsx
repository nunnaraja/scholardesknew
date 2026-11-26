import React, { useState } from 'react';
import {
  checkActivationStatus,
  parseMasterKeyDuration,
  verifyAndApplyMasterKey,
  clearInstallationCompletely,
  getMachineHardwareId,
  InstallationActivation,
} from '../services/masterKeyService';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  FileCode,
  HelpCircle,
  Info,
  KeyRound,
  Laptop,
  Lock,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface MasterKeyInstallationScreenProps {
  onActivated: (activation: InstallationActivation) => void;
  isExpiredRenewMode?: boolean;
}

export const MasterKeyInstallationScreen: React.FC<MasterKeyInstallationScreenProps> = ({
  onActivated,
  isExpiredRenewMode = false,
}) => {
  const [masterKeyInput, setMasterKeyInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showClearGuide, setShowClearGuide] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [copiedHwid, setCopiedHwid] = useState(false);

  const activationCheck = checkActivationStatus();
  const machineId = activationCheck.machineId || getMachineHardwareId();

  const handleCopyMachineId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(machineId);
      setCopiedHwid(true);
      setTimeout(() => setCopiedHwid(false), 2000);
    }
  };

  // Real-time preview of duration as user types
  const parsedPreview = parseMasterKeyDuration(masterKeyInput);

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedKey = masterKeyInput.trim();
    if (!trimmedKey) {
      setErrorMsg('Please enter your License Key to continue.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const result = verifyAndApplyMasterKey(trimmedKey, isExpiredRenewMode);
      if (result.success && result.activation) {
        setSuccessMsg(
          `License Key successfully activated for ${result.activation.durationLabel}! Valid through ${result.activation.expiryDate}. Loading Administrator & Teacher login...`
        );
        setTimeout(() => {
          onActivated(result.activation!);
        }, 1100);
      } else {
        setErrorMsg(result.error || 'Invalid License Key. Please check the code and try again.');
        setIsLoading(false);
      }
    }, 300);
  };

  const handleClearCompletely = async () => {
    if (
      confirm(
        'Clear previous installation & reset everything completely?\n\nThis will wipe all locally stored databases, previous license keys, and offline caches, resetting ScholarDesk to 100% fresh installation state.\n\nAre you sure you want to proceed?'
      )
    ) {
      setIsClearing(true);
      await clearInstallationCompletely();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden select-none">
      {/* Background radial decorations */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-xl z-10 space-y-5">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-xl shadow-blue-500/25 mb-1">
            <KeyRound className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {isExpiredRenewMode ? 'Renew License Duration' : 'Software License Key Entry'}
          </h1>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            {isExpiredRenewMode
              ? 'Your license working duration has expired. Enter a renewal License Key to reactivate.'
              : 'Enter your official License Key once after installation. After entering the license key, Administrator and Teacher login will be enabled.'}
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500" />

          {/* Device Mismatch Alert if database was moved from another PC */}
          {activationCheck.deviceMismatch && (
            <div className="mb-5 p-4 rounded-xl bg-amber-950/80 border border-amber-700 text-amber-200 text-xs space-y-1.5 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>One Computer Restriction (Device Mismatch Detected)</span>
              </div>
              <p className="text-amber-200/90 leading-relaxed">
                This installation or data backup was originally activated on a different computer (Machine ID #{activationCheck.boundMachineId}).
                To use ScholarDesk on this computer (Machine ID #{machineId}), please enter a License Key issued specifically for this PC.
              </p>
            </div>
          )}

          {/* Machine ID Information Box for 1-Computer Restriction */}
          <div className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-slate-950/90 border border-blue-900/40 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0 mt-0.5">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      This Computer's Machine ID
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
                      1 Key = 1 PC
                    </span>
                  </div>
                  <div className="text-base sm:text-lg font-mono font-bold text-white tracking-wider mt-0.5">
                    {machineId}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Give this Machine ID to your vendor to receive a key locked to this computer.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyMachineId}
                className={`shrink-0 flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                  copiedHwid
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                }`}
                title="Copy Machine ID to clipboard"
              >
                {copiedHwid ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-300" />
                    <span>Copy Machine ID</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Feedback messages */}
          {errorMsg && (
            <div className="mb-5 p-4 rounded-xl bg-rose-950/70 border border-rose-800/80 text-rose-200 text-sm flex items-start gap-3 animate-shake">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold block">Activation Failed</span>
                <span>{errorMsg}</span>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-4 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-sm flex items-start gap-3 animate-fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{successMsg}</div>
            </div>
          )}

          <form onSubmit={handleActivate} className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  License Key Entry
                </label>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={masterKeyInput}
                  onChange={(e) => {
                    setMasterKeyInput(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Enter your License Key (e.g. MASTER-365D-HW-...)"
                  className="w-full pl-4 pr-10 py-3.5 bg-slate-950/80 border border-slate-700 rounded-xl text-white font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base tracking-wide"
                  autoFocus
                />
                {masterKeyInput && (
                  <button
                    type="button"
                    onClick={() => setMasterKeyInput('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-800"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Dynamic duration preview when key typed */}
              {parsedPreview.isValid ? (
                <div className="mt-2.5 p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/60 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs text-emerald-200 font-medium">
                      Valid Working Period:{' '}
                      <strong className="text-emerald-300 font-semibold">{parsedPreview.durationLabel}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {parsedPreview.isMachineLocked && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        1-PC Locked
                      </span>
                    )}
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-900 text-emerald-300 border border-emerald-700">
                      {parsedPreview.durationDays} Working Days
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between text-xs text-slate-400 px-1">
                  <span>Enter the official License Key provided for your installation</span>
                  <span>Required once after installation</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || !masterKeyInput.trim()}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-sm sm:text-base"
            >
              {isLoading ? (
                <span>Verifying License Key...</span>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" />
                  <span>
                    {isExpiredRenewMode
                      ? 'Renew License & Unlock'
                      : 'Activate License Key & Proceed to Login'}
                  </span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </form>

          {/* Workflow Note */}
          <div className="mt-6 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 flex items-start gap-3">
            <HelpCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-300">License Key Workflow:</strong>
              <p className="mt-1 text-slate-400 leading-relaxed">
                Enter your License Key above. Your license working period will be activated immediately according to your license agreement.
                After activating the license key, you will directly access the daily login portal with{' '}
                <span className="text-blue-300 font-medium">Administrator</span> or{' '}
                <span className="text-indigo-300 font-medium">Teacher</span> accounts.
              </p>
            </div>
          </div>
        </div>

        {/* Download Standalone Portable App (.HTML) & Offline Package */}
        <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 text-xs space-y-3.5 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-cyan-400" />
              <span className="font-bold text-white text-sm">Standalone Portable App (.HTML)</span>
            </div>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
              Zero Installation
            </span>
          </div>
          <p className="text-slate-300 text-xs leading-relaxed">
            Run ScholarDesk immediately on any Windows, Mac, or Linux computer without running setup or terminal commands. Download the self-contained portable HTML app:
          </p>
          <div className="pt-0.5">
            <a
              href="/download/offline-html"
              download="ScholarDesk-Offline-Desktop.html"
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-950/40 transition active:scale-95 text-center cursor-pointer"
              title="Download Standalone Portable Single File (.HTML) to run offline without installing"
            >
              <Download className="w-4 h-4" />
              <span>Download Standalone Portable App (.HTML)</span>
            </a>
          </div>
        </div>

        {/* Clear Previous Installation Completely */}
        <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 text-xs space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-rose-400" />
              <span className="font-bold text-slate-200">How to Clear Previous Installation Completely</span>
            </div>
            <button
              type="button"
              onClick={() => setShowClearGuide(!showClearGuide)}
              className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 cursor-pointer"
            >
              <span>{showClearGuide ? 'Hide Instructions' : 'View Instructions'}</span>
              {showClearGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Need to clear previous data or test a fresh license key? Click below to wipe all local databases, cached license keys, and offline files.
            </p>
            <button
              type="button"
              onClick={handleClearCompletely}
              disabled={isClearing}
              className="shrink-0 flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-700/60 text-xs font-bold transition active:scale-95 cursor-pointer disabled:opacity-50"
              title="Completely wipe all local data, previous license, and cached files"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>{isClearing ? 'Clearing...' : 'Clear Previous Installation Completely'}</span>
            </button>
          </div>

          {showClearGuide && (
            <div className="mt-3 p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-3 text-[11px] text-slate-300 animate-in fade-in">
              <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-amber-400" />
                Step-by-Step Instructions to Completely Clear Previous Installation:
              </div>
              <ol className="list-decimal pl-4 space-y-2 text-slate-300 leading-relaxed">
                <li>
                  <strong>1-Click Direct In-App Reset:</strong> Click the red <em>"Clear Previous Installation Completely"</em> button above. It instantly wipes localStorage, sessionStorage, databases, and Service Worker caches.
                </li>
                <li>
                  <strong>Remove Windows Desktop Shortcuts & Files:</strong> In your extracted setup folder, double-click <code className="text-blue-300 font-mono">Uninstall-ScholarDesk.bat</code>. It automatically removes desktop shortcuts and cleans up <code className="text-slate-400 font-mono">%LOCALAPPDATA%\ScholarDesk</code>.
                </li>
                <li>
                  <strong>Browser Cache Clearing (Optional):</strong> If running inside Google Chrome or Microsoft Edge, press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-mono">F12</kbd> ➔ click <strong>Application</strong> ➔ select <strong>Storage</strong> ➔ click <strong>Clear site data</strong>.
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
