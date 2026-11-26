import React, { useState, useEffect } from 'react';
import { SchoolSettings } from '../types';
import {
  generateLicenseKey,
  LicenseValidationResult,
  loadVendorLicense,
  parseAndVerifyLicenseKey,
  saveVendorLicense,
  VendorLicensePolicy,
  VENDOR_SESSION_BYPASS_KEY,
} from '../services/vendorLicense';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Lock,
  Mail,
  Moon,
  Phone,
  ShieldAlert,
  Sparkles,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';

interface AppValidityLockScreenProps {
  settings: SchoolSettings;
  lockResult: LicenseValidationResult;
  onRefreshValidation: () => void;
}

export const AppValidityLockScreen: React.FC<AppValidityLockScreenProps> = ({
  settings,
  lockResult,
  onRefreshValidation,
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [showActivationModal, setShowActivationModal] = useState(false);

  // User activation code input state
  const [activationInput, setActivationInput] = useState('');
  const [activationError, setActivationError] = useState('');
  const [activationSuccess, setActivationSuccess] = useState('');

  // Vendor master auth state
  const [vendorKeyInput, setVendorKeyInput] = useState('');
  const [vendorKeyError, setVendorKeyError] = useState('');
  const [isVendorAuthenticated, setIsVendorAuthenticated] = useState(false);

  const [policy, setPolicy] = useState<VendorLicensePolicy>(() => loadVendorLicense());

  // Update live clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Listen to secret developer shortcut (Ctrl + Shift + Alt + L)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && (e.key === 'L' || e.key === 'l')) {
        e.preventDefault();
        setShowVendorModal(true);
        setIsVendorAuthenticated(false);
        setVendorKeyInput('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleVendorAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (vendorKeyInput.trim() === policy.vendorSecretKey) {
      setIsVendorAuthenticated(true);
      setVendorKeyError('');
    } else {
      setVendorKeyError('Invalid Vendor Key. Access restricted to authorized software engineer.');
    }
  };

  const handleApplyActivationCode = (e: React.FormEvent) => {
    e.preventDefault();
    setActivationError('');
    setActivationSuccess('');

    const res = parseAndVerifyLicenseKey(activationInput, policy.vendorSecretKey);
    if (!res.success || !res.policy) {
      setActivationError(res.error || 'Failed to verify license activation code.');
      return;
    }

    const updated: VendorLicensePolicy = {
      ...policy,
      ...res.policy,
      isEnforced: true,
    };
    saveVendorLicense(updated);
    setPolicy(updated);
    setActivationSuccess(`Software license successfully renewed through ${updated.expiryDate}!`);

    setTimeout(() => {
      setShowActivationModal(false);
      setActivationInput('');
      onRefreshValidation();
    }, 1500);
  };

  const handleSaveVendorPolicy = (updated: VendorLicensePolicy) => {
    saveVendorLicense(updated);
    setPolicy(updated);
    setShowVendorModal(false);
    setIsVendorAuthenticated(false);
    setVendorKeyInput('');
    onRefreshValidation();
  };

  const handleVendorBypass2Hours = () => {
    const twoHoursLater = Date.now() + 2 * 60 * 60 * 1000;
    sessionStorage.setItem(VENDOR_SESSION_BYPASS_KEY, twoHoursLater.toString());
    setShowVendorModal(false);
    onRefreshValidation();
  };

  const dayNamesShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayNamesFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-xl overflow-y-auto select-none">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95">
        {/* Header Institution Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 mb-1 shadow-inner">
            {lockResult.reason === 'expired' ? (
              <ShieldAlert className="w-8 h-8 text-rose-400" />
            ) : lockResult.reason === 'outside_hours' ? (
              <Moon className="w-8 h-8 text-amber-400" />
            ) : (
              <Clock className="w-8 h-8 text-amber-400" />
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {settings.name}
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Institutional Enterprise Deployment
          </p>
        </div>

        {/* Lock Status Banner */}
        <div
          className={`p-4 rounded-2xl border text-center space-y-2 ${
            lockResult.reason === 'expired'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
          }`}
        >
          <div className="flex items-center justify-center gap-2 font-bold text-sm uppercase tracking-wider">
            <Lock className="w-4 h-4" />
            <span>{lockResult.title || 'Access Restricted'}</span>
          </div>
          <p className="text-xs leading-relaxed opacity-90">{lockResult.message}</p>
          {lockResult.nextAllowedWindow && (
            <p className="text-[11px] opacity-80 pt-1 font-medium">{lockResult.nextAllowedWindow}</p>
          )}
        </div>

        {/* System Time & Working Window Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Current System Time
            </span>
            <div className="text-sm font-mono font-bold text-white">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-[11px] text-slate-400">
              {dayNamesFull[currentTime.getDay()]},{' '}
              {currentTime.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Authorized Schedule
            </span>
            <div className="text-xs font-mono font-semibold text-emerald-400">
              {policy.dailyStartTime} – {policy.dailyEndTime}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Days: {policy.allowedDays.map((d) => dayNamesShort[d]).join(', ')}
            </div>
            {policy.expiryDate && (
              <div className="text-[10px] text-slate-500 font-mono">
                Valid through: {policy.expiryDate}
              </div>
            )}
          </div>
        </div>

        {/* Client Activation Code Button */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              setShowActivationModal(true);
              setActivationInput('');
              setActivationError('');
              setActivationSuccess('');
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-950/40 transition active:scale-95"
          >
            <KeyRound className="w-4 h-4" />
            <span>Enter License Activation Code</span>
          </button>
        </div>

        {/* Provider Contact Information */}
        <div className="bg-slate-850/80 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs text-center">
          <h4 className="font-bold text-white text-xs">
            Institutional License Renewal & Support
          </h4>
          <p className="text-slate-400 text-[11px]">
            To receive a renewal activation code or adjust operational schedules, please contact your software provider:
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 font-medium text-slate-300">
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>{policy.vendorSupportPhone}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              <span>{policy.vendorSupportEmail}</span>
            </div>
          </div>
        </div>

        {/* Discreet Vendor / Engineer Access Trigger */}
        <div className="pt-2 flex items-center justify-between text-[11px] text-slate-600 border-t border-slate-800/80">
          <span>{policy.vendorName}</span>
          <button
            type="button"
            onClick={() => {
              setShowVendorModal(true);
              setIsVendorAuthenticated(false);
              setVendorKeyInput('');
              setVendorKeyError('');
            }}
            className="hover:text-slate-400 transition flex items-center gap-1 cursor-pointer"
            title="Vendor Engineer Console (or press Ctrl + Shift + Alt + L)"
          >
            <Wrench className="w-3 h-3" />
            <span>Vendor Console</span>
          </button>
        </div>
      </div>

      {/* User License Activation Modal */}
      {showActivationModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-white text-sm">Activate Institutional License</h3>
                  <p className="text-[10px] text-slate-400">Paste the renewal token issued by your software provider</p>
                </div>
              </div>
              <button
                onClick={() => setShowActivationModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyActivationCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-200 block">
                  Activation Code / License Token:
                </label>
                <textarea
                  rows={3}
                  value={activationInput}
                  onChange={(e) => {
                    setActivationInput(e.target.value);
                    setActivationError('');
                  }}
                  placeholder="e.g. SD-LIC-20271231-123456-0730-1900-XXXXXX"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500 uppercase"
                  autoFocus
                />
                {activationError && (
                  <p className="text-[11px] text-rose-400 mt-1">{activationError}</p>
                )}
                {activationSuccess && (
                  <p className="text-[11px] text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{activationSuccess}</span>
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowActivationModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition active:scale-95"
                >
                  Apply Activation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor Developer Authorization Console */}
      {showVendorModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-white text-sm">Vendor License & Token Master Console</h3>
                  <p className="text-[10px] text-slate-400">Software Developer Control Panel</p>
                </div>
              </div>
              <button
                onClick={() => setShowVendorModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isVendorAuthenticated ? (
              <form onSubmit={handleVendorAuth} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Enter Developer / Vendor Master Key:
                  </label>
                  <input
                    type="password"
                    value={vendorKeyInput}
                    onChange={(e) => setVendorKeyInput(e.target.value)}
                    placeholder="Enter vendor authorization key"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                    autoFocus
                  />
                  {vendorKeyError && (
                    <p className="text-[11px] text-rose-400 mt-1">{vendorKeyError}</p>
                  )}
                  <p className="text-[10px] text-slate-500">
                    Default developer key: <code className="text-amber-400 font-mono font-bold">DEV-SCHOLAR-9981</code>
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowVendorModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition active:scale-95"
                  >
                    Authenticate
                  </button>
                </div>
              </form>
            ) : (
              <VendorMasterManager
                initialPolicy={policy}
                onSave={handleSaveVendorPolicy}
                onBypass={handleVendorBypass2Hours}
                onCancel={() => setShowVendorModal(false)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface VendorMasterManagerProps {
  initialPolicy: VendorLicensePolicy;
  onSave: (policy: VendorLicensePolicy) => void;
  onBypass: () => void;
  onCancel: () => void;
}

const VendorMasterManager: React.FC<VendorMasterManagerProps> = ({
  initialPolicy,
  onSave,
  onBypass,
  onCancel,
}) => {
  const [activeTab, setActiveTab] = useState<'direct' | 'generator'>('direct');
  const [form, setForm] = useState<VendorLicensePolicy>(initialPolicy);

  // Token Generator State
  const [genExpiry, setGenExpiry] = useState<string>('2028-03-31');
  const [genDays, setGenDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [genStart, setGenStart] = useState<string>('07:30');
  const [genEnd, setGenEnd] = useState<string>('19:00');
  const [generatedKey, setGeneratedKey] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState(false);

  const dayNamesShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handleGenerateKey = () => {
    const key = generateLicenseKey(
      genExpiry,
      genDays,
      genStart,
      genEnd,
      form.vendorSecretKey
    );
    setGeneratedKey(key);
    setCopiedKey(false);
  };

  const copyGeneratedKey = () => {
    navigator.clipboard.writeText(generatedKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Sub Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('direct')}
          className={`px-3 py-1.5 rounded-lg font-bold transition text-xs ${
            activeTab === 'direct'
              ? 'bg-amber-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          1. Direct PC Configuration
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('generator')}
          className={`px-3 py-1.5 rounded-lg font-bold transition text-xs ${
            activeTab === 'generator'
              ? 'bg-amber-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          2. Generate Activation Token
        </button>
      </div>

      {activeTab === 'direct' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <span className="font-bold text-white block">License Enforcement</span>
              <span className="text-[11px] text-slate-400">Lock app outside licensed period</span>
            </div>
            <input
              type="checkbox"
              checked={form.isEnforced}
              onChange={(e) => setForm({ ...form, isEnforced: e.target.checked })}
              className="rounded text-amber-500 bg-slate-900 border-slate-700 w-5 h-5 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-200 block">License Expiry Date (YYYY-MM-DD):</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  d.setFullYear(d.getFullYear() + 1);
                  setForm({ ...form, expiryDate: d.toISOString().split('T')[0] });
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold text-[11px] border border-slate-700"
              >
                +1 Year
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-bold text-slate-200 block">Allowed Operating Days:</label>
            <div className="grid grid-cols-7 gap-1">
              {dayNamesShort.map((day, idx) => {
                const isSelected = form.allowedDays.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const updated = isSelected
                        ? form.allowedDays.filter((d) => d !== idx)
                        : [...form.allowedDays, idx];
                      setForm({ ...form, allowedDays: updated });
                    }}
                    className={`py-2 text-center rounded-lg font-bold text-xs transition ${
                      isSelected
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-950 text-slate-500 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-200 block">Daily Start (24h):</label>
              <input
                type="time"
                value={form.dailyStartTime}
                onChange={(e) => setForm({ ...form, dailyStartTime: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-200 block">Daily End (24h):</label>
              <input
                type="time"
                value={form.dailyEndTime}
                onChange={(e) => setForm({ ...form, dailyEndTime: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-between items-center gap-2">
            <button
              type="button"
              onClick={onBypass}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-emerald-400 font-semibold text-xs border border-emerald-500/30"
            >
              Emergency 2h Pass
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSave(form)}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition active:scale-95"
              >
                Save & Apply to PC
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Remote Token Generator */
        <div className="space-y-3.5">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="font-bold text-white block">Generate Offline Activation Key</span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Create a signed license key to send to the school via WhatsApp or Email. They can paste it to instantly unlock without you having to visit.
            </p>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-200 block">Extended Expiry Date:</label>
            <input
              type="date"
              value={genExpiry}
              onChange={(e) => setGenExpiry(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="font-bold text-slate-200 block">Daily Start:</label>
              <input
                type="time"
                value={genStart}
                onChange={(e) => setGenStart(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-200 block">Daily End:</label>
              <input
                type="time"
                value={genEnd}
                onChange={(e) => setGenEnd(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleGenerateKey}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate Activation Key</span>
            </button>
          </div>

          {generatedKey && (
            <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                Generated License Token:
              </span>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 font-mono text-xs text-emerald-300 break-all select-all">
                {generatedKey}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={copyGeneratedKey}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition active:scale-95"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedKey ? 'Copied to Clipboard!' : 'Copy Key'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
