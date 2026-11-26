import React, { useState } from 'react';
import {
  AppUser,
  AppValiditySchedule,
  SchoolDatabase,
  SchoolSettings,
  StudentCustomFieldDefinition,
} from '../types';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode,
  FileSpreadsheet,
  HardDrive,
  KeyRound,
  Laptop,
  Lock,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { exportDatabaseJSON, exportToCSV, DEFAULT_USERS } from '../services/storage';
import {
  checkActivationStatus,
  clearInstallationCompletely,
  getInstallationActivation,
  getMachineHardwareId,
  parseMasterKeyDuration,
  resetInstallationActivation,
  verifyAndApplyMasterKey,
} from '../services/masterKeyService';
import { StudentProfileDesignerModal } from './StudentProfileDesignerModal';
import { triggerBrowserDownload } from '../utils/fileDownload';

interface SettingsViewProps {
  db: SchoolDatabase;
  onSaveSettings: (settings: SchoolSettings) => void;
  onUpdateUsers?: (users: AppUser[]) => void;
  onRestoreDatabase: (db: SchoolDatabase) => void;
  onResetFactoryData: () => void;
  onClearAllData: () => void;
  onOpenDesktopGuide?: () => void;
  onActivationChange?: () => void;
  onOpenInstallModal?: () => void;
  onUpdateProfileFields?: (fields: StudentCustomFieldDefinition[]) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  db,
  onSaveSettings,
  onUpdateUsers,
  onRestoreDatabase,
  onResetFactoryData,
  onClearAllData,
  onActivationChange,
  onOpenInstallModal,
  onUpdateProfileFields,
}) => {
  const [formData, setFormData] = useState<SchoolSettings>({
    ...db.settings,
    currency: db.settings.currency || '₹',
    whatsappCountryCode: db.settings.whatsappCountryCode || '91',
  });
  const [isDesignerModalOpen, setIsDesignerModalOpen] = useState(false);
  const [savedAlert, setSavedAlert] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Master Key & Installation Activation State
  const [activationData, setActivationData] = useState(() => checkActivationStatus());
  const [renewalKeyInput, setRenewalKeyInput] = useState('');
  const [renewalMsg, setRenewalMsg] = useState<string | null>(null);
  const [renewalError, setRenewalError] = useState<string | null>(null);
  const [isRenewing, setIsRenewing] = useState(false);
  const [copiedCurrentHwid, setCopiedCurrentHwid] = useState(false);

  const handleCopyCurrentHwid = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(activationData.machineId || getMachineHardwareId());
      setCopiedCurrentHwid(true);
      setTimeout(() => setCopiedCurrentHwid(false), 2000);
    }
  };

  // Faculty daily login passwords
  const [adminPassword, setAdminPassword] = useState(
    db.users?.find((u) => u.role === 'admin')?.password || 'admin123'
  );
  const [teacherPassword, setTeacherPassword] = useState(
    db.users?.find((u) => u.role === 'teacher')?.password || 'teacher123'
  );
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [showTeacherPw, setShowTeacherPw] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  // Robust Offline Package Download State
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [packageDownloadNotice, setPackageDownloadNotice] = useState<string | null>(null);

  const handleDownloadZipPackage = async () => {
    setDownloadingZip(true);
    setPackageDownloadNotice('Building complete offline package (.ZIP)...');
    const success = await triggerBrowserDownload(
      '/ScholarDesk-Desktop-Offline-Package.zip',
      'ScholarDesk-Desktop-Offline-Package.zip',
      [
        '/download/offline-package',
        '/ScholarDesk-Desktop-Setup.zip',
        '/ScholarDesk-USB-Portable.zip',
        '/download/offline-package.zip',
      ]
    );
    setDownloadingZip(false);
    if (success) {
      setPackageDownloadNotice('✅ Complete Offline Package (.ZIP) downloaded! Check your Downloads folder.');
    } else {
      setPackageDownloadNotice('Download initiated. Please check your browser downloads.');
    }
    setTimeout(() => setPackageDownloadNotice(null), 6000);
  };

  const handleDownloadHtmlFile = async () => {
    setDownloadingHtml(true);
    setPackageDownloadNotice('Preparing standalone portable HTML app...');
    const success = await triggerBrowserDownload(
      '/ScholarDesk-Offline-Desktop.html',
      'ScholarDesk-Offline-Desktop.html',
      [
        '/download/offline-html',
        '/ScholarDesk-Portable.html',
        '/ScholarDesk.html',
      ]
    );
    setDownloadingHtml(false);
    if (success) {
      setPackageDownloadNotice('✅ Standalone Portable HTML downloaded! Double-click anytime to run offline.');
    } else {
      setPackageDownloadNotice('Download initiated. Please check your browser downloads.');
    }
    setTimeout(() => setPackageDownloadNotice(null), 6000);
  };

  const handleRenewLicense = (e: React.FormEvent) => {
    e.preventDefault();
    setRenewalMsg(null);
    setRenewalError(null);
    const trimmed = renewalKeyInput.trim();
    if (!trimmed) {
      setRenewalError('Please enter a Master Key.');
      return;
    }

    setIsRenewing(true);
    setTimeout(() => {
      const res = verifyAndApplyMasterKey(trimmed, true);
      if (res.success && res.activation) {
        setActivationData(checkActivationStatus());
        setRenewalMsg(`License duration successfully extended! Valid through ${res.activation.expiryDate}.`);
        setRenewalKeyInput('');
        if (onActivationChange) onActivationChange();
      } else {
        setRenewalError(res.error || 'Invalid Master Key.');
      }
      setIsRenewing(false);
    }, 250);
  };

  const handleResetInstallation = () => {
    if (
      confirm(
        'Reset Installation Activation?\n\nThis will remove the current installation license. On next reload or refresh, you will be prompted to enter the Master Key once after installation to re-activate the software with your chosen duration.\n\nContinue?'
      )
    ) {
      resetInstallationActivation();
      if (onActivationChange) {
        onActivationChange();
      } else {
        window.location.reload();
      }
    }
  };

  const handleSavePasswords = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateUsers) {
      const baseUsers = db.users && db.users.length > 0 ? db.users : DEFAULT_USERS;
      const updatedUsers = baseUsers.map((u) => {
        if (u.role === 'admin') return { ...u, password: adminPassword };
        if (u.role === 'teacher') return { ...u, password: teacherPassword };
        return u;
      });
      onUpdateUsers(updatedUsers);
    }
    setPasswordSaved(true);
    setTimeout(() => setPasswordSaved(false), 2500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 2500);
  };

  // Restore file input handler
  const handleFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    setRestoreError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text) as SchoolDatabase;
        if (!parsed.settings || !Array.isArray(parsed.students)) {
          throw new Error('Invalid ScholarDesk backup format. Missing core datasets.');
        }
        if (
          confirm(
            `Restore database with ${parsed.students.length} students and ${parsed.fees?.length || 0} fee receipts? This will overwrite the current local database.`
          )
        ) {
          onRestoreDatabase(parsed);
          alert('Database restored successfully from local backup file!');
        }
      } catch (err: any) {
        setRestoreError(err.message || 'Failed to parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportFullCSV = () => {
    // Export students CSV
    const sHeaders = ['Admission No', 'Roll No', 'Name', 'Class', 'Section', 'Guardian Phone'];
    const sRows = db.students.map((s) => [s.admissionNo, s.rollNo, s.name, s.classGrade, s.section, s.guardianPhone]);
    exportToCSV(`ScholarDesk_Students_Full_${new Date().toISOString().split('T')[0]}.csv`, [sHeaders, ...sRows]);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-blue-400" />
            School Settings & Local Offline Vault
          </h2>
          <p className="text-xs text-slate-400">
            Configure institutional profile and manage local desktop backup archives
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: School Profile Form */}
        <div className="lg:col-span-2 bg-slate-850 border border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
            <div>
              <h3 className="font-bold text-white text-sm">Institutional Profile & Letterhead</h3>
              <p className="text-xs text-slate-400">
                Printed on official receipts, student ID cards, and report cards
              </p>
            </div>
            {savedAlert && (
              <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" />
                Settings Saved!
              </span>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-slate-400 mb-1 font-medium">Institution / School Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Short Crest Code *</label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  value={formData.logoText}
                  onChange={(e) => setFormData({ ...formData, logoText: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white uppercase font-mono font-bold focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">Motto / Tagline</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Affiliation / Registration Code</label>
                <input
                  type="text"
                  value={formData.affiliation}
                  onChange={(e) => setFormData({ ...formData, affiliation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Active Academic Session / Year *</label>
                <input
                  type="text"
                  required
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">Campus Physical Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Campus Telephone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Official Contact Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Currency Symbol *</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-20 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono font-bold focus:border-blue-500 focus:outline-none text-center"
                    placeholder="₹"
                  />
                  <div className="flex items-center gap-1">
                    {['₹', '$', '€', '£'].map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setFormData({ ...formData, currency: sym })}
                        className={`px-2.5 py-1.5 rounded text-xs font-bold font-mono transition ${
                          formData.currency === sym
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">WhatsApp Default Country Code *</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-400 font-mono">+</span>
                  <input
                    type="text"
                    required
                    value={formData.whatsappCountryCode || '91'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        whatsappCountryCode: e.target.value.replace(/\D/g, ''),
                      })
                    }
                    className="w-24 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono font-bold focus:border-blue-500 focus:outline-none text-center"
                    placeholder="91"
                  />
                  <span className="text-xs text-slate-400">(Default: 91 for India)</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1 font-medium">Principal / Headmaster Name</label>
              <input
                type="text"
                value={formData.principalName}
                onChange={(e) => setFormData({ ...formData, principalName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Save School Profile</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Local Data Vault & Backup */}
        <div className="space-y-6">
          {/* Installation License & Duration Card */}
          <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Installation License & Duration</span>
              </h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                activationData.isActivated && !activationData.isExpired
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
              }`}>
                {activationData.isActivated && !activationData.isExpired ? 'Active & Licensed' : 'Expired / Unlicensed'}
              </span>
            </div>

            {/* Current Installation Information */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-750 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">License Status:</span>
                <span className="font-semibold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Installed & Licensed</span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Decided Duration:</span>
                <span className="font-semibold text-white">
                  {activationData.activation?.durationLabel || '1 Year (365 Days)'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">License Expiry Date:</span>
                <span className="font-mono text-cyan-300 font-bold">
                  {activationData.activation?.expiryDate || '2027-10-09'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Time Remaining:</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 text-teal-300 font-medium text-[11px] border border-slate-700/60">
                  <Clock className="w-3.5 h-3.5 text-teal-400/80" />
                  <span>{activationData.daysRemaining} {activationData.daysRemaining === 1 ? 'day' : 'days'} remaining</span>
                </span>
              </div>

              {/* Machine Hardware ID Display */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5 text-blue-400" />
                  <span>Computer Machine ID:</span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-cyan-300 font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {activationData.machineId || getMachineHardwareId()}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCurrentHwid}
                    className={`text-[10px] px-2 py-0.5 rounded transition flex items-center gap-1 border cursor-pointer ${
                      copiedCurrentHwid
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    }`}
                    title="Copy Machine ID"
                  >
                    {copiedCurrentHwid ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    <span>{copiedCurrentHwid ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Device Restriction status */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Device Restriction:</span>
                <span className="text-[11px] font-medium flex items-center gap-1">
                  {activationData.activation?.boundMachineId ? (
                    <span className="text-emerald-300 flex items-center gap-1 font-semibold">
                      <Lock className="w-3 h-3 text-emerald-400" />
                      <span>Restricted to 1 PC (#{activationData.activation.boundMachineId})</span>
                    </span>
                  ) : (
                    <span className="text-slate-400">Standard License (Unrestricted)</span>
                  )}
                </span>
              </div>
            </div>

            {/* Renew / Extend License Duration Form */}
            <form onSubmit={handleRenewLicense} className="space-y-3 pt-1">
              <div>
                <label className="text-slate-300 font-semibold uppercase tracking-wider text-[11px] block mb-1">
                  Renew / Extend Duration with Master Key
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={renewalKeyInput}
                    onChange={(e) => {
                      setRenewalKeyInput(e.target.value);
                      setRenewalError(null);
                    }}
                    placeholder="Enter Master Key (e.g. MASTER-365D-HW-...)"
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isRenewing || !renewalKeyInput.trim()}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition cursor-pointer shrink-0"
                  >
                    Extend
                  </button>
                </div>

                {renewalError && (
                  <p className="text-[11px] text-rose-400 mt-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{renewalError}</span>
                  </p>
                )}

                {renewalMsg && (
                  <p className="text-[11px] text-emerald-400 mt-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{renewalMsg}</span>
                  </p>
                )}
              </div>
            </form>

            {/* Direct Standalone Portable App & Offline Downloads */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <span className="text-slate-300 font-semibold text-[11px] block">
                Offline Distribution Packages:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadHtmlFile}
                  disabled={downloadingHtml}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 font-bold text-xs border border-cyan-800/60 transition active:scale-95 cursor-pointer disabled:opacity-60"
                  title="Download Standalone Portable Single File (.HTML)"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>{downloadingHtml ? 'Preparing HTML...' : 'Download Portable App (.HTML)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadZipPackage}
                  disabled={downloadingZip}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 font-bold text-xs border border-emerald-800/60 transition active:scale-95 cursor-pointer disabled:opacity-60"
                  title="Download Complete Windows Desktop & USB Offline Package (.ZIP)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingZip ? 'Building ZIP Package...' : 'Download Offline Package (.ZIP)'}</span>
                </button>
              </div>

              {packageDownloadNotice && (
                <div className="p-2 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{packageDownloadNotice}</span>
                </div>
              )}
            </div>

            {/* Test Installation Flow Button */}
            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={handleResetInstallation}
                className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1.5 py-1 px-2 rounded bg-rose-950/40 hover:bg-rose-950/70 border border-rose-900/50 transition cursor-pointer"
                title="Clears current activation to test the first-time installation setup screen"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Installation (Test Master Key Screen)</span>
              </button>
            </div>
          </div>

          {/* Student Profile Custom Fields Designer Card */}
          <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-400" />
                <span>Student Profile Form Designer</span>
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {(db.studentProfileFields || []).filter((f) => f.enabled).length} Active Fields
              </span>
            </div>

            <p className="text-xs text-slate-300">
              Configure custom text fields, date pickers, numeric attributes, and dropdown menus for student profiles to match your institution's specific admission requirements (e.g. Aadhaar / National ID, Bus Route, House, Previous School, Medical notes).
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {(db.studentProfileFields || []).filter((f) => f.enabled).map((field) => (
                <span
                  key={field.id}
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-750 text-slate-300 text-[11px] flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  <span>{field.label}</span>
                </span>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsDesignerModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Launch Profile Field Designer</span>
              </button>
            </div>
          </div>

          {/* Faculty Daily Login Credentials Card */}
          <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>Faculty Daily Login Passwords</span>
              </h3>
              <span className="text-[10px] text-slate-400">Admin & Teacher</span>
            </div>

            <form onSubmit={handleSavePasswords} className="space-y-3 text-xs">
              <p className="text-slate-400 text-[11px]">
                The Master Key is required only once at installation. Daily logins use the passwords below:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium text-[11px]">
                    Admin (Principal) Password
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminPw ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full px-3 py-1.5 pr-8 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPw(!showAdminPw)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-white transition cursor-pointer"
                    >
                      {showAdminPw ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium text-[11px]">
                    Teacher Password
                  </label>
                  <div className="relative">
                    <input
                      type={showTeacherPw ? 'text' : 'password'}
                      required
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      className="w-full px-3 py-1.5 pr-8 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTeacherPw(!showTeacherPw)}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-white transition cursor-pointer"
                    >
                      {showTeacherPw ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                {passwordSaved ? (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1.5 text-xs animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4" />
                    Passwords updated!
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500">
                    Active for daily sign-in
                  </span>
                )}
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow transition active:scale-95 cursor-pointer ml-auto"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Update Passwords</span>
                </button>
              </div>
            </form>
          </div>

          {/* Storage Snapshot */}
          <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                Offline Data Vault
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/30">
                Local Disk
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2 rounded-lg bg-slate-900">
                <span className="text-slate-400">Enrolled Students:</span>
                <span className="font-bold font-mono text-white">{db.students.length}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900">
                <span className="text-slate-400">Attendance Log Entries:</span>
                <span className="font-bold font-mono text-white">{db.attendance.length}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900">
                <span className="text-slate-400">Fee Invoices / Receipts:</span>
                <span className="font-bold font-mono text-white">{db.fees.length}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900">
                <span className="text-slate-400">Exam Assessment Records:</span>
                <span className="font-bold font-mono text-white">{db.exams.length}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900">
                <span className="text-slate-400">Faculty & Staff Members:</span>
                <span className="font-bold font-mono text-white">{db.staff.length}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-900">
                <span className="text-slate-400">Timetable Allotments:</span>
                <span className="font-bold font-mono text-white">{db.timetable.length}</span>
              </div>
            </div>

            {/* Backup & Restore Controls */}
            <div className="space-y-2">
              {onOpenInstallModal && (
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-900/30 transition active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Offline Package (.ZIP / .HTML)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => exportDatabaseJSON(db)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-900/30 transition active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Export Full Backup (.json)</span>
              </button>

              <label className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-xs border border-slate-700 cursor-pointer transition active:scale-95">
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>Restore Backup File</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileRestore}
                  className="hidden"
                />
              </label>

              {restoreError && (
                <p className="text-[11px] text-rose-400 p-2 rounded bg-rose-950/40 border border-rose-500/30">
                  {restoreError}
                </p>
              )}
            </div>
          </div>

          {/* Danger Zone: Reset / Clear */}
          <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-3 text-xs">
            <h4 className="font-bold text-slate-200 flex items-center gap-1.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Administrative Actions
            </h4>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  if (confirm('Load fresh Indian demo dataset? This will populate standard Indian student records, faculty, timetable, and CBSE-aligned configuration.')) {
                    onResetFactoryData();
                  }
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium border border-slate-700 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
                <span>Reload Indian Demo School Data</span>
              </button>

              <button
                onClick={() => {
                  if (
                    confirm(
                      'Are you sure you want to clear all student and fee records? Make sure to download a backup first!'
                    )
                  ) {
                    onClearAllData();
                  }
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 font-medium border border-rose-500/30 transition"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Clear All Records (Blank Slate)</span>
              </button>

              <button
                onClick={async () => {
                  if (
                    confirm(
                      'Clear Previous Installation & Reset Everything Completely?\n\nThis will remove your license key activation, wipe all local databases, and clear offline caches, returning ScholarDesk to a 100% fresh installation state.\n\nAre you sure you want to proceed?'
                    )
                  ) {
                    await clearInstallationCompletely();
                  }
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-950/50 hover:bg-red-900/60 text-red-300 font-medium border border-red-700/60 transition cursor-pointer"
                title="Wipe license activation, databases, and caches to restart from complete scratch"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                <span>Clear Previous Installation Completely (Fresh Start)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Student Profile Field Designer */}
      <StudentProfileDesignerModal
        isOpen={isDesignerModalOpen}
        onClose={() => setIsDesignerModalOpen(false)}
        fields={db.studentProfileFields || []}
        onSaveFields={(updatedFields) => {
          if (onUpdateProfileFields) {
            onUpdateProfileFields(updatedFields);
          }
        }}
        currency={db.settings.currency}
      />
    </div>
  );
};
