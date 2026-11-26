import React, { useState, useEffect, useRef } from 'react';
import { SchoolSettings, Student } from '../types';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  exportWhatsAppBulkCSV,
  exportWAPlusSimpleCSV,
  sendWhatsAppViaGateway,
  WhatsAppGatewayConfig,
  downloadWindowsAutoSenderBot,
  downloadVBScriptAutoSenderBot,
  downloadWhatsAppDesktopAppBot,
  downloadWhatsAppDesktopBatBot,
  getWhatsAppDesktopAppBotScript,
  downloadPythonAutoSenderBot,
  safeOpenUrl,
  createWhatsAppUrl,
  WhatsAppDispatchRoute,
  getOfficialWhatsAppStatus,
  getOfficialWhatsAppTemplates,
  sendOfficialWhatsAppMessage,
  OfficialWhatsAppStatus,
  OfficialWhatsAppTemplate,
} from '../services/whatsapp';
import {
  getSmsStatus,
  sendSmsMessage,
  stripWhatsAppFormattingForSms,
  countSmsSegments,
  SmsGatewayStatus,
} from '../services/sms';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Code,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Laptop,
  MessageCircle,
  MessageSquare,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Send,
  Settings as SettingsIcon,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';

export interface BulkRecipient {
  id: string;
  student: Student;
  guardianName: string;
  guardianPhone: string;
  titleBadge: string;
  statusDetail: string;
  message: string;
  url: string;
  validPhone: string;
}

interface BulkWhatsAppDispatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  category: 'absentees' | 'fees' | 'exams' | 'broadcast';
  className: string;
  recipients: BulkRecipient[];
  countryCode: string;
  groupDigestMessage?: string;
  settings: SchoolSettings;
}

export const BulkWhatsAppDispatcherModal: React.FC<BulkWhatsAppDispatcherModalProps> = ({
  isOpen,
  onClose,
  title,
  category,
  className: targetClass,
  recipients,
  countryCode,
  groupDigestMessage,
  settings,
}) => {
  // Selected student IDs for this bulk dispatch
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(recipients.map((r) => r.id))
  );

  // Status map: { [id]: 'pending' | 'sent' | 'skipped' }
  const [statusMap, setStatusMap] = useState<Record<string, 'pending' | 'sent' | 'skipped'>>({});

  // Active view: 'desktop' (Desktop Bot) | 'official' (Meta Cloud API) | 'sms' (Bulk SMS API) | 'gateway' | 'list' | 'digest'
  const [activeTab, setActiveTab] = useState<'desktop' | 'official' | 'sms' | 'gateway' | 'list' | 'digest'>('desktop');

  // Official WhatsApp Business Cloud API State
  const [officialStatus, setOfficialStatus] = useState<OfficialWhatsAppStatus | null>(null);
  const [officialLoadingStatus, setOfficialLoadingStatus] = useState(false);
  const [officialTemplates, setOfficialTemplates] = useState<OfficialWhatsAppTemplate[]>([]);
  const [officialMode, setOfficialMode] = useState<'text' | 'template'>('text');
  const [officialTemplateName, setOfficialTemplateName] = useState('hello_world');
  const [officialTemplateLang, setOfficialTemplateLang] = useState('en_US');
  const [isOfficialSending, setIsOfficialSending] = useState(false);
  const [officialProgress, setOfficialProgress] = useState<{ current: number; total: number; success: number; fail: number }>({
    current: 0,
    total: 0,
    success: 0,
    fail: 0,
  });
  const [officialLogs, setOfficialLogs] = useState<string[]>([]);

  // Bulk SMS API State
  const [smsStatus, setSmsStatus] = useState<SmsGatewayStatus | null>(null);
  const [smsLoadingStatus, setSmsLoadingStatus] = useState(false);
  const [smsDltTemplateId, setSmsDltTemplateId] = useState('');
  const [smsStripFormatting, setSmsStripFormatting] = useState(true);
  const [isSmsSending, setIsSmsSending] = useState(false);
  const [smsProgress, setSmsProgress] = useState<{ current: number; total: number; success: number; fail: number }>({
    current: 0,
    total: 0,
    success: 0,
    fail: 0,
  });
  const [smsLogs, setSmsLogs] = useState<string[]>([]);

  // Background Gateway Configuration & State
  const [gatewayConfig, setGatewayConfig] = useState<WhatsAppGatewayConfig>({
    enabled: false,
    provider: 'simulation',
    apiUrl: 'https://api.ultramsg.com/instance/messages/chat',
    apiToken: '',
    instanceId: '',
  });
  const [isGatewaySending, setIsGatewaySending] = useState<boolean>(false);
  const [gatewayProgress, setGatewayProgress] = useState<{ current: number; total: number; success: number; fail: number }>({
    current: 0,
    total: 0,
    success: 0,
    fail: 0,
  });
  const [gatewayLogs, setGatewayLogs] = useState<string[]>([]);

  // Runner state: index into the active filtered list
  const [currentIndex, setCurrentIndex] = useState(0);

  // Custom edited message for current recipient
  const [customMessages, setCustomMessages] = useState<Record<string, string>>({});

  // Copied indicator
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Auto-advance toggle
  const [autoAdvance, setAutoAdvance] = useState(true);

  // Filter for inline Official API / SMS recipient checklist
  const [officialSearch, setOfficialSearch] = useState('');

  const loadOfficialStatus = async () => {
    setOfficialLoadingStatus(true);
    const status = await getOfficialWhatsAppStatus();
    setOfficialStatus(status);
    if (status.connected && status.wabaIdConfigured) {
      const tplRes = await getOfficialWhatsAppTemplates();
      if (tplRes.success && tplRes.templates.length > 0) {
        const approved = tplRes.templates.filter((t) => t.status === 'APPROVED');
        setOfficialTemplates(approved.length > 0 ? approved : tplRes.templates);
      }
    }
    setOfficialLoadingStatus(false);
  };

  const loadSmsStatus = async () => {
    setSmsLoadingStatus(true);
    const st = await getSmsStatus();
    setSmsStatus(st);
    if (st.defaultDltTemplateId && !smsDltTemplateId) {
      setSmsDltTemplateId(st.defaultDltTemplateId);
    }
    setSmsLoadingStatus(false);
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedIds(new Set(recipients.map((r) => r.id)));
      setStatusMap({});
      setCurrentIndex(0);
      loadOfficialStatus();
      loadSmsStatus();
    }
  }, [isOpen, recipients]);

  if (!isOpen) return null;

  // Filtered recipients that are checked
  const activeRecipients = recipients.filter((r) => selectedIds.has(r.id));
  const currentRecipient = activeRecipients[currentIndex] || activeRecipients[0];

  // Recipient stats
  const totalCount = activeRecipients.length;
  const sentCount = activeRecipients.filter((r) => statusMap[r.id] === 'sent').length;
  const skippedCount = activeRecipients.filter((r) => statusMap[r.id] === 'skipped').length;
  const pendingCount = totalCount - sentCount - skippedCount;
  const progressPercent = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;


  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Toggle selection
  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const selectAll = () => {
    setSelectedIds(new Set(recipients.map((r) => r.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const selectValidPhonesOnly = () => {
    setSelectedIds(
      new Set(
        recipients
          .filter((r) => (r.validPhone || r.guardianPhone || '').replace(/\D/g, '').length >= 10)
          .map((r) => r.id)
      )
    );
  };

  // Dispatch settings
  const dispatchRoute: WhatsAppDispatchRoute = settings.whatsappRoute || 'web';
  const reuseTab = true;

  // Mark status
  const handleMarkStatus = (id: string, status: 'sent' | 'skipped' | 'pending') => {
    setStatusMap((prev) => ({ ...prev, [id]: status }));
  };

  // Automated Zero-Window Gateway Bulk Send
  const handleGatewaySendAll = async () => {
    const toSend = activeRecipients.filter((r) => statusMap[r.id] !== 'sent');
    if (toSend.length === 0) {
      alert('All selected recipients have already been sent.');
      return;
    }

    setIsGatewaySending(true);
    setGatewayLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Starting background automated dispatch for ${toSend.length} recipients...`,
      ...prev,
    ]);

    let success = 0;
    let fail = 0;

    for (let i = 0; i < toSend.length; i++) {
      const rec = toSend[i];
      const msg = customMessages[rec.id] ?? rec.message;
      setGatewayProgress({ current: i + 1, total: toSend.length, success, fail });

      const res = await sendWhatsAppViaGateway(gatewayConfig, rec.validPhone || rec.guardianPhone, msg, countryCode);
      if (res.success) {
        success++;
        handleMarkStatus(rec.id, 'sent');
        setGatewayLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] ✓ Delivered to ${rec.student.name} (+${rec.validPhone})`,
          ...prev.slice(0, 49),
        ]);
      } else {
        fail++;
        setGatewayLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] ✗ Failed for ${rec.student.name}: ${res.error}`,
          ...prev.slice(0, 49),
        ]);
      }
      setGatewayProgress({ current: i + 1, total: toSend.length, success, fail });
    }

    setIsGatewaySending(false);
    setGatewayLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Automated dispatch finished! ${success} delivered, ${fail} failed.`,
      ...prev,
    ]);
  };

  // Official WhatsApp Business Cloud API Bulk Send
  const handleOfficialSendAll = async () => {
    const toSend = activeRecipients.filter((r) => statusMap[r.id] !== 'sent');
    if (toSend.length === 0) {
      alert('All selected recipients have already been sent.');
      return;
    }

    setIsOfficialSending(true);
    setOfficialLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Starting Official Meta WhatsApp Cloud API dispatch for ${toSend.length} recipients (${officialMode} mode)...`,
      ...prev,
    ]);

    let success = 0;
    let fail = 0;

    for (let i = 0; i < toSend.length; i++) {
      const rec = toSend[i];
      const msg = customMessages[rec.id] ?? rec.message;
      setOfficialProgress({ current: i + 1, total: toSend.length, success, fail });

      const templateParams =
        officialMode === 'template' && officialTemplateName !== 'hello_world'
          ? [rec.guardianName || 'Parent', rec.student.name, msg.replace(/\s+/g, ' ').slice(0, 900)]
          : undefined;

      const res = await sendOfficialWhatsAppMessage({
        to: rec.validPhone || rec.guardianPhone,
        countryCode,
        mode: officialMode,
        message: msg,
        templateName: officialTemplateName,
        languageCode: officialTemplateLang,
        templateParams,
        studentName: rec.student.name,
      });

      if (res.success) {
        success++;
        handleMarkStatus(rec.id, 'sent');
        setOfficialLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] ✓ Sent to ${rec.student.name} (+${rec.validPhone || rec.guardianPhone}) • ID: ${res.messageId || 'accepted'}`,
          ...prev.slice(0, 49),
        ]);
      } else {
        fail++;
        setOfficialLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] ✗ Failed for ${rec.student.name}: ${res.error}`,
          ...prev.slice(0, 49),
        ]);
      }
      setOfficialProgress({ current: i + 1, total: toSend.length, success, fail });
    }

    setIsOfficialSending(false);
    setOfficialLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Official WhatsApp dispatch finished: ${success} sent, ${fail} failed.`,
      ...prev,
    ]);
  };

  // Bulk SMS API Send
  const handleSmsSendAll = async () => {
    const toSend = activeRecipients.filter((r) => statusMap[r.id] !== 'sent');
    if (toSend.length === 0) {
      alert('All selected recipients have already been sent.');
      return;
    }

    setIsSmsSending(true);
    setSmsLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Starting Bulk SMS dispatch (${smsStatus?.provider || 'gateway'}) for ${toSend.length} selected recipients...`,
      ...prev,
    ]);

    let success = 0;
    let fail = 0;

    for (let i = 0; i < toSend.length; i++) {
      const rec = toSend[i];
      const rawMsg = customMessages[rec.id] ?? rec.message;
      const msg = smsStripFormatting ? stripWhatsAppFormattingForSms(rawMsg) : rawMsg;
      setSmsProgress({ current: i + 1, total: toSend.length, success, fail });

      const res = await sendSmsMessage({
        to: rec.validPhone || rec.guardianPhone,
        countryCode,
        message: msg,
        dltTemplateId: smsDltTemplateId.trim() || undefined,
        studentName: rec.student.name,
      });

      if (res.success) {
        success++;
        handleMarkStatus(rec.id, 'sent');
        setSmsLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] ✓ SMS sent to ${rec.student.name} (+${rec.validPhone || rec.guardianPhone})${res.messageId ? ` • ID: ${res.messageId}` : ''}`,
          ...prev.slice(0, 49),
        ]);
      } else {
        fail++;
        setSmsLogs((prev) => [
          `[${new Date().toLocaleTimeString()}] ✗ Failed for ${rec.student.name}: ${res.error}`,
          ...prev.slice(0, 49),
        ]);
      }
      setSmsProgress({ current: i + 1, total: toSend.length, success, fail });
    }

    setIsSmsSending(false);
    setSmsLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] Bulk SMS dispatch finished: ${success} sent, ${fail} failed.`,
      ...prev,
    ]);
  };


  // Copy comma separated numbers
  const handleCopyAllNumbers = () => {
    const numbers = activeRecipients
      .map((r) => r.validPhone || r.guardianPhone)
      .filter(Boolean)
      .join(', ');
    copyToClipboard(numbers, 'bulk-numbers');
  };

  // Export CSV
  const handleExportCSV = () => {
    const data = activeRecipients.map((r) => ({
      studentName: r.student.name,
      rollNo: r.student.rollNo,
      classGrade: r.student.classGrade,
      section: r.student.section,
      guardianName: r.guardianName,
      phone: r.guardianPhone,
      category: category.toUpperCase(),
      detail: r.titleBadge,
      message: customMessages[r.id] ?? r.message,
      url: r.url,
    }));
    exportWhatsAppBulkCSV(`WhatsApp_Bulk_${category}_${targetClass}_${new Date().toISOString().split('T')[0]}`, data);
  };

  // Download 100% automated Windows script bot (automates typing & Enter key for all numbers)
  const handleDownloadWindowsBot = () => {
    const records = activeRecipients.map((r) => ({
      studentName: r.student.name,
      phone: r.validPhone || r.guardianPhone,
      message: customMessages[r.id] ?? r.message,
    }));
    downloadWindowsAutoSenderBot(`WhatsApp_Bulk_${category}_${targetClass}`, records, countryCode);
  };

  const handleDownloadPythonBot = () => {
    const records = activeRecipients.map((r) => ({
      studentName: r.student.name,
      phone: r.validPhone || r.guardianPhone,
      message: customMessages[r.id] ?? r.message,
    }));
    downloadPythonAutoSenderBot(`WhatsApp_Bulk_${category}_${targetClass}`, records);
  };

  const handleDownloadDesktopBot = () => {
    const records = activeRecipients.map((r) => ({
      studentName: r.student.name,
      phone: r.validPhone || r.guardianPhone,
      message: customMessages[r.id] ?? r.message,
    }));
    downloadWhatsAppDesktopAppBot(`WhatsApp_Bulk_${category}_${targetClass}`, records, countryCode);
  };

  const handleDownloadDesktopBatBot = () => {
    const records = activeRecipients.map((r) => ({
      studentName: r.student.name,
      phone: r.validPhone || r.guardianPhone,
      message: customMessages[r.id] ?? r.message,
    }));
    downloadWhatsAppDesktopBatBot(`WhatsApp_Bulk_${category}_${targetClass}`, records, countryCode);
  };

  const handleCopyBotScript = () => {
    const records = activeRecipients.map((r) => ({
      studentName: r.student.name,
      phone: r.validPhone || r.guardianPhone,
      message: customMessages[r.id] ?? r.message,
    }));
    const res = getWhatsAppDesktopAppBotScript(records, countryCode);
    if (!res) {
      alert('None of the selected students have a valid phone number.');
      return;
    }
    copyToClipboard(res.script, 'bot-script');
  };

  const handleExportWAPlusCSV = () => {
    const records = activeRecipients.map((r) => ({
      studentName: r.student.name,
      phone: r.validPhone || r.guardianPhone,
      message: customMessages[r.id] ?? r.message,
    }));
    exportWAPlusSimpleCSV(`WhatsApp_WAPlus_${category}_${targetClass}`, records);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Top Header */}
        <div className="px-5 py-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <WhatsAppIcon className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">{title}</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {targetClass}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Class-wise bulk parent messaging • {activeRecipients.length} selected of {recipients.length} total
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              title="Download Full CSV for Excel"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium border border-slate-700 transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Full CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress & Quick Metrics Bar */}
        <div className="px-5 py-3 bg-slate-950/70 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Batch Progress:</span>
              <span className="font-bold text-white font-mono">
                {sentCount} / {totalCount} ({progressPercent}%)
              </span>
            </div>
            <div className="w-36 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700/60 hidden sm:block">
              <div
                className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              ✓ {sentCount} Sent
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
              ↷ {skippedCount} Skipped
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30">
              ⏳ {pendingCount} Pending
            </span>
          </div>
        </div>

        {/* Modal View Mode Tabs */}
        <div className="px-5 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-900">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('desktop')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition text-xs cursor-pointer ${
                activeTab === 'desktop'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Laptop className="w-4 h-4 text-emerald-300" />
              <span>💻 Bulk WhatsApp Bot (.vbs)</span>
            </button>

            <button
              onClick={() => setActiveTab('official')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition text-xs cursor-pointer ${
                activeTab === 'official'
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-950/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-teal-300" />
              <span>Official WhatsApp API</span>
              {officialStatus?.connected && (
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" title="Connected to Meta Cloud API" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('sms')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition text-xs cursor-pointer ${
                activeTab === 'sms'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-950/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Phone className="w-4 h-4 text-sky-300" />
              <span>Bulk SMS API</span>
              {smsStatus?.configured && (
                <span className="w-2 h-2 rounded-full bg-sky-300" title="Bulk SMS API Configured" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('gateway')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition text-xs cursor-pointer ${
                activeTab === 'gateway'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-950/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>⚡ Custom Gateway</span>
            </button>

            <button
              onClick={() => setActiveTab('list')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition text-xs cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title="Select or uncheck students before running Desktop Bot"
            >
              <Users className="w-4 h-4 text-indigo-300" />
              <span>📋 Select Students ({selectedIds.size}/{recipients.length})</span>
            </button>

            {groupDigestMessage && (
              <button
                onClick={() => setActiveTab('digest')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition text-xs cursor-pointer ${
                  activeTab === 'digest'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-950/50'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                title="Post single consolidated announcement into official WhatsApp Class Group"
              >
                <MessageSquare className="w-4 h-4 text-purple-300" />
                <span>📢 Class Notice</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <span>{activeRecipients.length} Selected to Send</span>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {totalCount === 0 && activeTab !== 'list' && activeTab !== 'official' && activeTab !== 'sms' ? (
            <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
              <AlertCircle className="w-10 h-10 text-amber-500 mb-2" />
              <p className="font-semibold text-white text-sm">No recipients selected</p>
              <p className="mt-1">Please select at least one student from the table tab to begin bulk dispatch.</p>
              <button
                onClick={selectAll}
                className="mt-3 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
              >
                Select All ({recipients.length})
              </button>
            </div>
          ) : activeTab === 'desktop' ? (
            /* TAB 2: DEDICATED AUTO-SENDER BOTS (.VBS) DASHBOARD */
            <div className="max-w-3xl mx-auto space-y-5">
              {/* PRIMARY FEATURED: WhatsApp Desktop App Bot */}
              <div className="bg-gradient-to-r from-emerald-950/80 via-slate-850 to-teal-950/80 border-2 border-emerald-500/50 rounded-2xl p-6 shadow-2xl space-y-5 relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-emerald-500/20">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20">
                      <Laptop className="w-6 h-6 text-emerald-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-white text-base">WhatsApp Automated Bulk Sender (.vbs)</h4>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/50 flex items-center gap-1 shadow-sm">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Verified Working Engine • Automated Enter Send (Never Leaves as Draft)
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Uses official <strong>WhatsApp Desktop</strong> (<code>whatsapp://</code> protocol). For each student, it opens the chat, loads the message, automatically dispatches the <strong>Enter</strong> key to send, and waits before advancing to the next recipient.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-inner">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Ready to deliver to {activeRecipients.length} parents:
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Double-click the downloaded <code className="text-emerald-300 font-bold">.vbs</code> file to dispatch.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      onClick={handleDownloadDesktopBot}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-extrabold text-xs shadow-xl shadow-emerald-950/60 transition active:scale-95 cursor-pointer"
                      title="Download verified native Windows script (.vbs) - runs with double-click"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download WhatsApp Bot (.vbs)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyBotScript}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold text-xs border border-slate-700 transition active:scale-95 cursor-pointer"
                      title="Copy script to clipboard - zero downloads needed!"
                    >
                      {copiedKey === 'bot-script' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-300" />}
                      <span>{copiedKey === 'bot-script' ? 'Copied!' : 'Copy Script'}</span>
                    </button>
                  </div>
                </div>

                {/* 3 Steps */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] flex items-center justify-center font-bold">1</span>
                      Keep WhatsApp Open
                    </span>
                    <p className="text-[11px] text-slate-400">Keep WhatsApp Desktop open and visible on your screen.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] flex items-center justify-center font-bold">2</span>
                      Run Downloaded .vbs
                    </span>
                    <p className="text-[11px] text-slate-400">Double-click the downloaded <code className="text-emerald-300 font-bold">.vbs</code> file. Click OK when prompted to start sending.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] flex items-center justify-center font-bold">3</span>
                      Watch It Deliver
                    </span>
                    <p className="text-[11px] text-slate-400">Hands off keyboard/mouse — the bot opens each chat, loads text, and dispatches Enter to send!</p>
                  </div>
                </div>

                {/* Windows Internet Security Unblock Guide */}
                <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/50 text-xs space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-300 font-bold">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>If Windows Internet Security blocks the downloaded file:</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed text-[11px]">
                    Windows marks scripts downloaded from local apps with an Internet Security flag. You have 3 easy ways to run it:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                    <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                      <span className="font-bold text-amber-400 block">Option 1: 2-Click Unblock (Works 100%)</span>
                      <p className="text-slate-400">Right-click the downloaded file in <strong>Downloads</strong> ➔ <strong>Properties</strong> ➔ Check <strong>☑ Unblock</strong> ➔ <strong>OK</strong>. Then run it: messages will send automatically!</p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                      <span className="font-bold text-blue-400 block">Option 2: Download .bat / Copy Script</span>
                      <p className="text-slate-400">Try downloading <strong>Bot (.bat)</strong> above, or click <strong>Copy Script</strong> to run directly without Windows security restrictions.</p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1">
                      <span className="font-bold text-emerald-400 block">Option 3: Background Gateway (Tab 2)</span>
                      <p className="text-slate-400">Switch to <strong>Tab 2 (Background Gateway)</strong> above to dispatch via UltraMsg or QR API cloud gateway with zero local downloads.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Message Preview for 1st Student */}
              {currentRecipient && (
                <div className="bg-slate-850 border border-slate-750 rounded-2xl p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-300 flex items-center gap-1.5">
                      <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Live Preview (Student #{currentIndex + 1} of {totalCount}):</span>
                      <span className="text-white font-semibold">{currentRecipient.student.name}</span>
                      <span className="text-slate-400 font-mono text-[10px]">({currentRecipient.validPhone || currentRecipient.guardianPhone})</span>
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        disabled={currentIndex === 0}
                        onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                        className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] font-bold disabled:opacity-30 hover:bg-slate-700"
                      >
                        ‹ Prev
                      </button>
                      <button
                        disabled={currentIndex >= activeRecipients.length - 1}
                        onClick={() => setCurrentIndex((prev) => Math.min(activeRecipients.length - 1, prev + 1))}
                        className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] font-bold disabled:opacity-30 hover:bg-slate-700"
                      >
                        Next ›
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                    {customMessages[currentRecipient.id] ?? currentRecipient.message}
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'official' ? (
            /* TAB: OFFICIAL WHATSAPP BUSINESS CLOUD API (META) */
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="bg-slate-850 border border-teal-500/30 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5 text-teal-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-white text-base">Official WhatsApp Business Cloud API</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          officialStatus?.connected
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}>
                          {officialLoadingStatus
                            ? 'Checking...'
                            : officialStatus?.connected
                            ? `Connected (${officialStatus.businessProfile?.displayPhoneNumber})`
                            : 'Server Setup Needed'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Direct Meta Graph API server-side dispatch with official delivery receipts and zero desktop/browser windows.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={loadOfficialStatus}
                    disabled={officialLoadingStatus}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer shrink-0"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${officialLoadingStatus ? 'animate-spin' : ''}`} />
                    <span>Refresh Status</span>
                  </button>
                </div>

                {!officialStatus?.connected ? (
                  <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Configure Meta Cloud API Secrets on Your Server</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {officialStatus?.error
                        ? `Connection status: ${officialStatus.error}`
                        : 'To enable Official WhatsApp Business API sending without exposing credentials in the browser, configure these environment variables in your server environment / AI Studio Secrets:'}
                    </p>
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-emerald-300 space-y-1">
                      <div>WHATSAPP_ACCESS_TOKEN=your_meta_system_user_token</div>
                      <div>WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id</div>
                      <div>WHATSAPP_WABA_ID=your_whatsapp_business_account_id</div>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Meanwhile, you can use the <strong>Bulk WhatsApp Bot (.vbs)</strong> tab to send immediately via WhatsApp Desktop.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Verified Profile Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Verified Business</span>
                        <span className="text-white font-semibold mt-0.5 block">
                          {officialStatus.businessProfile?.verifiedName || 'WhatsApp Business'}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Official Number</span>
                        <span className="text-emerald-400 font-mono font-bold mt-0.5 block">
                          {officialStatus.businessProfile?.displayPhoneNumber}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Quality / API</span>
                        <span className="text-teal-300 font-mono font-semibold mt-0.5 block">
                          {officialStatus.businessProfile?.qualityRating || 'GREEN'} ({officialStatus.apiVersion || 'v21.0'})
                        </span>
                      </div>
                    </div>

                    {/* Message Mode Selection */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => setOfficialMode('text')}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          officialMode === 'text'
                            ? 'bg-teal-500/15 border-teal-500/60 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="font-bold">Direct Text Message (Custom Content)</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Sends each student&apos;s personalized message text directly (requires active 24h parent reply window).
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setOfficialMode('template')}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          officialMode === 'template'
                            ? 'bg-teal-500/15 border-teal-500/60 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="font-bold">Approved Meta Template (Anytime Push)</div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Sends via an approved Meta template so parents receive alerts anytime, even without messaging first.
                        </p>
                      </button>
                    </div>

                    {officialMode === 'template' && (
                      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Approved Template Name
                          </label>
                          {officialTemplates.length > 0 ? (
                            <select
                              value={officialTemplateName}
                              onChange={(e) => {
                                const tpl = officialTemplates.find((t) => t.name === e.target.value);
                                setOfficialTemplateName(e.target.value);
                                if (tpl?.language) setOfficialTemplateLang(tpl.language);
                              }}
                              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                            >
                              {officialTemplates.map((t) => (
                                <option key={`${t.name}_${t.language}`} value={t.name}>
                                  {t.name} ({t.language} • {t.status})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={officialTemplateName}
                              onChange={(e) => setOfficialTemplateName(e.target.value)}
                              placeholder="e.g. school_parent_alert or hello_world"
                              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                            />
                          )}
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                            Language Code
                          </label>
                          <input
                            type="text"
                            value={officialTemplateLang}
                            onChange={(e) => setOfficialTemplateLang(e.target.value)}
                            placeholder="en_US or en"
                            className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                          />
                        </div>
                      </div>
                    )}

                    {/* Inline Recipient Select / Deselect Checklist */}
                    <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                      <div className="p-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-teal-400" />
                            <span>Select Numbers to Send ({selectedIds.size}/{recipients.length} selected)</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Uncheck any student or phone number you do not want to message in this batch.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <input
                            type="text"
                            value={officialSearch}
                            onChange={(e) => setOfficialSearch(e.target.value)}
                            placeholder="Search name or phone..."
                            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-[11px] w-40 focus:outline-none focus:border-teal-500"
                          />
                          <button
                            type="button"
                            onClick={selectAll}
                            className="px-2.5 py-1 rounded-lg bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 font-semibold border border-teal-500/30 cursor-pointer"
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={deselectAll}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold border border-slate-700 cursor-pointer"
                          >
                            Deselect All
                          </button>
                          <button
                            type="button"
                            onClick={selectValidPhonesOnly}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold border border-slate-700 cursor-pointer"
                            title="Uncheck students without a valid 10-digit mobile number"
                          >
                            Valid Only
                          </button>
                        </div>
                      </div>

                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/60">
                        {recipients
                          .filter((rec) => {
                            const q = officialSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              rec.student.name.toLowerCase().includes(q) ||
                              (rec.student.rollNo || '').toLowerCase().includes(q) ||
                              (rec.guardianName || '').toLowerCase().includes(q) ||
                              (rec.guardianPhone || '').toLowerCase().includes(q) ||
                              (rec.validPhone || '').toLowerCase().includes(q)
                            );
                          })
                          .map((rec) => {
                            const isSelected = selectedIds.has(rec.id);
                            const st = statusMap[rec.id];
                            const hasValidDigits =
                              (rec.validPhone || rec.guardianPhone || '').replace(/\D/g, '').length >= 10;

                            return (
                              <label
                                key={rec.id}
                                className={`flex items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer transition ${
                                  isSelected ? 'hover:bg-slate-800/40' : 'opacity-45 bg-slate-950/40 hover:opacity-75'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleSelect(rec.id)}
                                    disabled={isOfficialSending}
                                    className="rounded text-teal-500 bg-slate-950 border-slate-700 cursor-pointer w-4 h-4 shrink-0"
                                  />
                                  <span className="font-mono text-[11px] font-bold text-slate-400 w-10 shrink-0 truncate">
                                    #{rec.student.rollNo}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-white truncate">
                                      {rec.student.name}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      {rec.guardianName || 'Parent'}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                                      hasValidDigits
                                        ? 'bg-slate-950 border-slate-800 text-teal-300'
                                        : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
                                    }`}
                                  >
                                    {rec.validPhone ? `+${rec.validPhone}` : rec.guardianPhone || 'No number'}
                                  </span>
                                  {st === 'sent' ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                      Sent ✓
                                    </span>
                                  ) : !isSelected ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400">
                                      Excluded
                                    </span>
                                  ) : null}
                                </div>
                              </label>
                            );
                          })}
                      </div>
                    </div>

                    {/* Dispatch Bar */}
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800">
                      <div className="text-xs text-slate-300">
                        Ready to send via Official Meta API to{' '}
                        <strong className="text-white">{activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length}</strong> selected pending parents.
                      </div>

                      <button
                        type="button"
                        onClick={handleOfficialSendAll}
                        disabled={isOfficialSending || activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length === 0}
                        className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-950 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>
                          {isOfficialSending
                            ? `Sending (${officialProgress.current}/${officialProgress.total})...`
                            : `Send to ${activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length} Selected via Official API`}
                        </span>
                      </button>
                    </div>

                    {(isOfficialSending || officialLogs.length > 0) && (
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Official Cloud API Progress:</span>
                          <span className="font-mono text-emerald-400 font-bold">
                            {officialProgress.success} Sent • {officialProgress.fail} Failed
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-all duration-300"
                            style={{
                              width: `${officialProgress.total > 0 ? (officialProgress.current / officialProgress.total) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-48 overflow-y-auto space-y-1">
                          {officialLogs.map((log, i) => (
                            <div key={i} className="leading-relaxed">
                              {log}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : activeTab === 'sms' ? (
            /* TAB: BULK SMS API (FAST2SMS / MSG91 / TEXTLOCAL / TWILIO / CUSTOM) */
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="bg-slate-850 border border-sky-500/30 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                      <Phone className="w-5 h-5 text-sky-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">Bulk SMS Gateway API (Server-Side)</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Dispatch SMS alerts directly to parent mobile numbers via your Cloud Run SMS gateway — works even when a parent does not use WhatsApp.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={loadSmsStatus}
                    disabled={smsLoadingStatus}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer shrink-0"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${smsLoadingStatus ? 'animate-spin' : ''}`} />
                    <span>Refresh Status</span>
                  </button>
                </div>

                {!smsStatus?.configured ? (
                  <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/40 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Configure Bulk SMS Variables in Google Cloud Run</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {smsStatus?.error
                        ? smsStatus.error
                        : `Missing variables for provider "${smsStatus?.provider || 'fast2sms'}": ${(smsStatus?.missing || ['SMS_API_KEY']).join(', ')}. Add these in Cloud Run → Edit & deploy new revision → Variables & Secrets:`}
                    </p>
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-sky-300 space-y-1">
                      <div>SMS_PROVIDER=fast2sms &nbsp;(or msg91 / textlocal / twilio / custom)</div>
                      <div>SMS_API_KEY=your_sms_provider_api_key</div>
                      <div>SMS_SENDER_ID=SCHDSK &nbsp;(optional for Quick SMS, required for DLT/MSG91)</div>
                      <div>SMS_ROUTE=q &nbsp;(use "dlt" + SMS_DLT_TE_ID for India DLT routes)</div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* SMS Gateway Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Gateway Provider</span>
                        <span className="text-white font-semibold uppercase mt-0.5 block">
                          {smsStatus.provider}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Sender ID / Route</span>
                        <span className="text-sky-300 font-mono font-bold mt-0.5 block">
                          {smsStatus.senderId || 'Default'} • {(smsStatus.route || 'q').toUpperCase()}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">DLT Template</span>
                        <span className="text-emerald-300 font-mono font-semibold mt-0.5 block">
                          {smsStatus.dltConfigured ? 'Configured' : 'Quick / Custom'}
                        </span>
                      </div>
                    </div>

                    {/* Optional DLT ID & Formatting Controls */}
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-center">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                          DLT Template / Flow ID (Optional)
                        </label>
                        <input
                          type="text"
                          value={smsDltTemplateId}
                          onChange={(e) => setSmsDltTemplateId(e.target.value)}
                          placeholder={smsStatus.defaultDltTemplateId || 'Leave blank unless using DLT/MSG91'}
                          className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <label className="flex items-start gap-2.5 cursor-pointer pt-2 sm:pt-4">
                        <input
                          type="checkbox"
                          checked={smsStripFormatting}
                          onChange={(e) => setSmsStripFormatting(e.target.checked)}
                          className="rounded text-sky-500 bg-slate-950 border-slate-700 w-4 h-4 mt-0.5 cursor-pointer"
                        />
                        <span>
                          <span className="font-semibold text-white block">Convert to Clean Plain SMS Text</span>
                          <span className="text-[11px] text-slate-400">
                            Removes WhatsApp *bold* asterisks so SMS renders cleanly without markdown symbols.
                          </span>
                        </span>
                      </label>
                    </div>

                    {/* Inline Recipient Select / Deselect Checklist */}
                    <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                      <div className="p-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-sky-400" />
                            <span>Select Numbers to Send SMS ({selectedIds.size}/{recipients.length} selected)</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Uncheck any student or phone number you do not want to message in this SMS batch.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <input
                            type="text"
                            value={officialSearch}
                            onChange={(e) => setOfficialSearch(e.target.value)}
                            placeholder="Search name or phone..."
                            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-[11px] w-40 focus:outline-none focus:border-sky-500"
                          />
                          <button
                            type="button"
                            onClick={selectAll}
                            className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 font-semibold border border-sky-500/30 cursor-pointer"
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={deselectAll}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold border border-slate-700 cursor-pointer"
                          >
                            Deselect All
                          </button>
                          <button
                            type="button"
                            onClick={selectValidPhonesOnly}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold border border-slate-700 cursor-pointer"
                          >
                            Valid Only
                          </button>
                        </div>
                      </div>

                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/60">
                        {recipients
                          .filter((rec) => {
                            const q = officialSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              rec.student.name.toLowerCase().includes(q) ||
                              (rec.student.rollNo || '').toLowerCase().includes(q) ||
                              (rec.guardianName || '').toLowerCase().includes(q) ||
                              (rec.guardianPhone || '').toLowerCase().includes(q) ||
                              (rec.validPhone || '').toLowerCase().includes(q)
                            );
                          })
                          .map((rec) => {
                            const isSelected = selectedIds.has(rec.id);
                            const st = statusMap[rec.id];
                            const hasValidDigits =
                              (rec.validPhone || rec.guardianPhone || '').replace(/\D/g, '').length >= 10;
                            const rawMsg = customMessages[rec.id] ?? rec.message;
                            const segInfo = countSmsSegments(
                              smsStripFormatting ? stripWhatsAppFormattingForSms(rawMsg) : rawMsg
                            );

                            return (
                              <label
                                key={rec.id}
                                className={`flex items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer transition ${
                                  isSelected ? 'hover:bg-slate-800/40' : 'opacity-45 bg-slate-950/40 hover:opacity-75'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleSelect(rec.id)}
                                    disabled={isSmsSending}
                                    className="rounded text-sky-500 bg-slate-950 border-slate-700 cursor-pointer w-4 h-4 shrink-0"
                                  />
                                  <span className="font-mono text-[11px] font-bold text-slate-400 w-10 shrink-0 truncate">
                                    #{rec.student.rollNo}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-white truncate">{rec.student.name}</div>
                                    <div className="text-[11px] text-slate-400 truncate tabular-nums">
                                      {rec.guardianName || 'Parent'} · {segInfo.chars} chars ({segInfo.segments} SMS)
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                                      hasValidDigits
                                        ? 'bg-slate-950 border-slate-800 text-sky-300'
                                        : 'bg-rose-950/40 border-rose-500/30 text-rose-300'
                                    }`}
                                  >
                                    {rec.validPhone ? `+${rec.validPhone}` : rec.guardianPhone || 'No number'}
                                  </span>
                                  {st === 'sent' ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                      Sent ✓
                                    </span>
                                  ) : !isSelected ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400">
                                      Excluded
                                    </span>
                                  ) : null}
                                </div>
                              </label>
                            );
                          })}
                      </div>
                    </div>

                    {/* Dispatch Bar */}
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800">
                      <div className="text-xs text-slate-300">
                        Ready to send Bulk SMS to{' '}
                        <strong className="text-white tabular-nums">
                          {activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length}
                        </strong>{' '}
                        selected pending parents.
                      </div>

                      <button
                        type="button"
                        onClick={handleSmsSendAll}
                        disabled={isSmsSending || activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length === 0}
                        className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-sky-950 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>
                          {isSmsSending
                            ? `Sending SMS (${smsProgress.current}/${smsProgress.total})...`
                            : `Send SMS to ${activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length} Selected`}
                        </span>
                      </button>
                    </div>

                    {(isSmsSending || smsLogs.length > 0) && (
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">Bulk SMS Progress:</span>
                          <span className="font-mono text-sky-400 font-bold tabular-nums">
                            {smsProgress.success} Sent • {smsProgress.fail} Failed
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-all duration-300"
                            style={{
                              width: `${smsProgress.total > 0 ? (smsProgress.current / smsProgress.total) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-48 overflow-y-auto space-y-1">
                          {smsLogs.map((log, i) => (
                            <div key={i} className="leading-relaxed">
                              {log}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : activeTab === 'gateway' ? (
            /* TAB: ZERO-WINDOW BACKGROUND GATEWAY */
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="bg-slate-850 border border-slate-750 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-start justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">Zero-Window Automated WhatsApp Gateway</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Dispatches automated WhatsApp messages purely in the background via API. <strong>Zero browser windows or tabs will open.</strong>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Gateway Provider Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div
                    onClick={() => setGatewayConfig((prev) => ({ ...prev, provider: 'simulation' }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      gatewayConfig.provider === 'simulation'
                        ? 'bg-amber-500/15 border-amber-500/60 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Test / Demo Simulation</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Zero setup. Test automated background dispatch right away.</p>
                  </div>

                  <div
                    onClick={() => setGatewayConfig((prev) => ({ ...prev, provider: 'ultramsg' }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      gatewayConfig.provider === 'ultramsg'
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-emerald-400" />
                      <span>UltraMsg Cloud API</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Direct official UltraMsg instance for bulk WhatsApp delivery.</p>
                  </div>

                  <div
                    onClick={() => setGatewayConfig((prev) => ({ ...prev, provider: 'custom' }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      gatewayConfig.provider === 'custom'
                        ? 'bg-blue-500/15 border-blue-500/60 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <Code className="w-3.5 h-3.5 text-blue-400" />
                      <span>Local / Webhook Gateway</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Connect your local Baileys, WPPConnect, or Node server.</p>
                  </div>
                </div>

                {/* Gateway Parameters Form */}
                {gatewayConfig.provider !== 'simulation' && (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                    {gatewayConfig.provider === 'ultramsg' ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                              UltraMsg Instance ID
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. instance12345"
                              value={gatewayConfig.instanceId || ''}
                              onChange={(e) => setGatewayConfig((prev) => ({ ...prev, instanceId: e.target.value }))}
                              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                              API Token
                            </label>
                            <input
                              type="password"
                              placeholder="UltraMsg secret token"
                              value={gatewayConfig.apiToken || ''}
                              onChange={(e) => setGatewayConfig((prev) => ({ ...prev, apiToken: e.target.value }))}
                              className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                            Gateway Endpoint URL (POST JSON)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. http://localhost:8080/send or https://my-school-gateway.com/send"
                            value={gatewayConfig.apiUrl}
                            onChange={(e) => setGatewayConfig((prev) => ({ ...prev, apiUrl: e.target.value }))}
                            className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                            Bearer Token / Secret (Optional)
                          </label>
                          <input
                            type="password"
                            placeholder="Optional authorization token"
                            value={gatewayConfig.apiToken || ''}
                            onChange={(e) => setGatewayConfig((prev) => ({ ...prev, apiToken: e.target.value }))}
                            className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Dispatch Trigger Bar */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800">
                  <div className="text-xs text-slate-300">
                    Ready to send to <strong className="text-white">{activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length}</strong> pending parents in background.
                  </div>

                  <button
                    onClick={handleGatewaySendAll}
                    disabled={isGatewaySending || activeRecipients.filter((r) => statusMap[r.id] !== 'sent').length === 0}
                    className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-950 transition active:scale-95 disabled:opacity-50"
                  >
                    <Zap className="w-4 h-4 fill-white" />
                    <span>{isGatewaySending ? `Dispatching (${gatewayProgress.current}/${gatewayProgress.total})...` : '⚡ Start Automated Background Send (Zero Windows)'}</span>
                  </button>
                </div>

                {/* Live Gateway Logs & Progress */}
                {(isGatewaySending || gatewayLogs.length > 0) && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Dispatch Progress:</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {gatewayProgress.success} Delivered • {gatewayProgress.fail} Failed
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-300"
                        style={{
                          width: `${gatewayProgress.total > 0 ? (gatewayProgress.current / gatewayProgress.total) * 100 : 0}%`,
                        }}
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-48 overflow-y-auto space-y-1">
                      {gatewayLogs.map((log, i) => (
                        <div key={i} className="leading-relaxed">
                          {log}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'list' ? (
            /* TAB: SELECT STUDENTS TABLE */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-850 p-3.5 rounded-2xl border border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAll}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-sm cursor-pointer"
                  >
                    Select All ({recipients.length})
                  </button>
                  <button
                    type="button"
                    onClick={deselectAll}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold border border-slate-700 transition cursor-pointer"
                  >
                    Deselect All
                  </button>
                  <span className="text-slate-600 hidden sm:inline">•</span>
                  <span className="text-slate-300">
                    <strong className="text-emerald-400 font-bold">{selectedIds.size}</strong> of {recipients.length} students selected
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleDownloadDesktopBot}
                    disabled={activeRecipients.length === 0}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs shadow-md transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Download verified native Windows script (.vbs) - runs with double-click"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Bot (.vbs)</span>
                  </button>
                </div>
              </div>

              <div className="border border-slate-800 rounded-2xl overflow-hidden overflow-x-auto shadow-sm">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-850 text-slate-400 font-bold border-b border-slate-800 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.size === recipients.length && recipients.length > 0}
                          onChange={(e) => (e.target.checked ? selectAll() : deselectAll())}
                          className="rounded text-emerald-600 bg-slate-900 border-slate-700 cursor-pointer w-4 h-4"
                        />
                      </th>
                      <th className="py-2.5 px-3">Roll</th>
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Guardian & Phone</th>
                      <th className="py-2.5 px-3">Category Detail</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-right">Individual Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 bg-slate-900/60">
                    {recipients.map((rec) => {
                      const isSelected = selectedIds.has(rec.id);
                      const st = statusMap[rec.id];

                      return (
                        <tr
                          key={rec.id}
                          className={`transition ${isSelected ? 'hover:bg-slate-800/40' : 'opacity-40 hover:opacity-70 bg-slate-950/40'}`}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(rec.id)}
                              className="rounded text-emerald-600 bg-slate-900 border-slate-700 cursor-pointer w-4 h-4"
                            />
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-300">
                            {rec.student.rollNo}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-white">
                            {rec.student.name}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="text-slate-200">{rec.guardianName || 'Parent'}</div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] font-mono text-slate-400">{rec.guardianPhone || 'No phone'}</span>
                              {(!rec.validPhone || rec.validPhone.replace(/\D/g, '').length < 10) && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                  No Valid 10-digit Phone
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              {rec.titleBadge}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {st === 'sent' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                Sent ✓
                              </span>
                            ) : st === 'skipped' ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">
                                Skipped
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500">Pending</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const itemUrl = createWhatsAppUrl(rec.validPhone, rec.message, countryCode, dispatchRoute);
                                  safeOpenUrl(itemUrl, reuseTab ? 'scholar_whatsapp_bulk_window' : '_blank');
                                  handleMarkStatus(rec.id, 'sent');
                                }}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition active:scale-95 cursor-pointer"
                                title="Send individual WhatsApp message to this parent"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                                <span>Send</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom Direct Desktop Bot Action Card */}
              <div className="p-3.5 rounded-2xl bg-slate-850 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="text-slate-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    <strong className="text-emerald-400 font-bold">{activeRecipients.length}</strong> students selected. Gaps and unchecked rows are safely skipped by the desktop bot.
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadDesktopBot}
                    disabled={activeRecipients.length === 0}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    title="Download verified native Windows script (.vbs) - runs with double-click"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download WhatsApp Bot (.vbs)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : activeTab === 'digest' ? (
            /* TAB: CLASS PARENT GROUP NOTICE DIGEST */
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-purple-400" />
                    <div>
                      <h4 className="font-bold text-white text-sm">Class Parent Group Announcement</h4>
                      <p className="text-xs text-slate-400">
                        Post this summary directly into your official {targetClass} Parent WhatsApp Group
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(groupDigestMessage || '', 'group-digest')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition active:scale-95"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>{copiedKey === 'group-digest' ? 'Copied Announcement!' : 'Copy Notice'}</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
                  {groupDigestMessage}
                </div>

                <div className="pt-2 flex items-center justify-between flex-wrap gap-2">
                  <p className="text-[11px] text-slate-400">
                    💡 Tip: Opens WhatsApp ready to forward or send directly to your class parent group.
                  </p>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(groupDigestMessage || '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition active:scale-95"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Open in WhatsApp Group</span>
                  </a>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-850 border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="text-slate-400">
            Total Class Recipients: <span className="font-bold text-white">{recipients.length}</span> (Selected: <span className="font-bold text-emerald-400">{activeRecipients.length}</span>)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
