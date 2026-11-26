import React, { useState } from 'react';
import {
  InstallationActivation,
  parseMasterKeyDuration,
  verifyAndApplyMasterKey,
  clearInstallationCompletely,
  getMachineHardwareId,
} from '../services/masterKeyService';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  FileCode,
  Info,
  KeyRound,
  Laptop,
  Lock,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';

interface MasterKeyExpiredScreenProps {
  activation?: InstallationActivation;
  onRenewed: (newActivation: InstallationActivation) => void;
}

export const MasterKeyExpiredScreen: React.FC<MasterKeyExpiredScreenProps> = ({
  activation,
  onRenewed,
}) => {
  const [newKeyInput, setNewKeyInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showClearGuide, setShowClearGuide] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [copiedHwid, setCopiedHwid] = useState(false);

  const machineId = getMachineHardwareId();

  const handleCopyMachineId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(machineId);
      setCopiedHwid(true);
      setTimeout(() => setCopiedHwid(false), 2000);
    }
  };

  const preview = parseMasterKeyDuration(newKeyInput);

  const handleRenew = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const key = newKeyInput.trim();
    if (!key) {
      setErrorMsg('Please enter a renewal License Key.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const res = verifyAndApplyMasterKey(key, true);
      if (res.success && res.activation) {
        setSuccessMsg(
          `License renewed successfully for ${res.activation.durationLabel}! Valid until ${res.activation.expiryDate}.`
        );
        setTimeout(() => {
          onRenewed(res.activation!);
        }, 1200);
      } else {
        setErrorMsg(res.error || 'Invalid License Key.');
        setIsLoading(false);
      }
    }, 300);
  };

  const handleClearCompletely = async () => {
    if (
      confirm(
        'Clear previous installation & reset everything completely?\n\nThis will wipe all locally stored databases, expired license records, and offline caches, returning ScholarDesk to a 100% fresh installation state.\n\nAre you sure you want to proceed?'
      )
    ) {
      setIsClearing(true);
      await clearInstallationCompletely();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden select-none">
      <div className="w-full max-w-xl z-10 space-y-5">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-1">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            License Working Duration Expired
          </h1>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            The validity duration for this installation expired on{' '}
            <strong className="text-amber-300 font-mono">{activation?.expiryDate || 'the cutoff date'}</strong>.
            Please enter a renewal License Key to extend your license.
          </p>
        </div>

        {/* Card */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />

          {/* Previous record */}
          {activation && (
            <div className="mb-5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 space-y-1.5">
              <div className="flex justify-between">
                <span>Previous Duration:</span>
                <span className="font-semibold text-slate-300">{activation.durationLabel}</span>
              </div>
              <div className="flex justify-between">
                <span>Expired On:</span>
                <span className="font-mono text-amber-400 font-bold">{activation.expiryDate}</span>
              </div>
              {activation.boundMachineId && (
                <div className="flex justify-between items-center pt-1 border-t border-slate-800/80 text-[11px]">
                  <span className="text-slate-400">Device Lock:</span>
                  <span className="font-mono text-blue-300 flex items-center gap-1 font-semibold">
                    <Lock className="w-3 h-3 text-blue-400" />
                    Locked to PC #{activation.boundMachineId}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Machine ID Information Box for 1-Computer Restriction */}
          <div className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-slate-950/90 border border-amber-900/40 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0 mt-0.5">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      This Computer's Machine ID
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800">
                      1 Key = 1 PC
                    </span>
                  </div>
                  <div className="text-base sm:text-lg font-mono font-bold text-white tracking-wider mt-0.5">
                    {machineId}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Provide this Machine ID to receive a renewal key locked to this computer.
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

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleRenew} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  Renewal License Key
                </label>
              </div>
              <input
                type="text"
                value={newKeyInput}
                onChange={(e) => {
                  setNewKeyInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Enter renewal License Key (e.g. MASTER-365D-HW-...)"
                className="w-full px-4 py-3 bg-slate-950/80 border border-slate-700 rounded-xl text-white font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm tracking-wide"
                autoFocus
              />

              {preview.isValid && (
                <div className="mt-2 p-2.5 rounded-lg bg-amber-950/40 border border-amber-800/60 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-amber-200">
                      New Duration: <strong className="text-amber-300">{preview.durationLabel}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {preview.isMachineLocked && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        1-PC Locked
                      </span>
                    )}
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-900 text-amber-300">
                      {preview.durationDays} Working Days
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || !newKeyInput.trim()}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 shadow-lg shadow-amber-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer text-sm"
            >
              {isLoading ? (
                <span>Validating Key...</span>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Extend & Reactivate Software</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </form>

          {/* Vendor contact note */}
          <div className="mt-5 pt-4 border-t border-slate-800 text-xs text-slate-400 text-center">
            <span>Contact your software vendor or administrator to obtain a renewal Master Key.</span>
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
            Need to run ScholarDesk on another device without installation? Download the single-file HTML or Windows offline package:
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
              Reset everything completely to start with a fresh installation and new license.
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
                  <strong>1-Click Direct In-App Reset:</strong> Click the red <em>"Clear Previous Installation Completely"</em> button above. It instantly wipes localStorage, sessionStorage, and Service Worker offline caches.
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
