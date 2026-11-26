import React, { useState, useMemo, useEffect } from 'react';
import { SchoolDatabase, Student } from '../types';
import {
  cleanPhoneNumber,
  createWhatsAppUrl,
  exportWhatsAppBulkCSV,
  generateAbsenteeMessage,
  generateAnnouncementMessage,
  generateClassAbsenteeDigest,
  generateClassExamDigest,
  generateClassFeeDigest,
  generateExamResultMessage,
  generateFeeReminderMessage,
  openWhatsAppChat,
  safeOpenUrl,
  WhatsAppDispatchRoute,
  downloadWhatsAppDesktopAppBot,
  getOfficialWhatsAppStatus,
  getOfficialWhatsAppTemplates,
  createOfficialWhatsAppTemplate,
  deleteOfficialWhatsAppTemplate,
  sendOfficialWhatsAppMessage,
  getOfficialWhatsAppLogs,
  getOfficialWhatsAppServerUrl,
  setOfficialWhatsAppServerUrl,
  isDesktopFileOrigin,
  OfficialWhatsAppStatus,
  OfficialWhatsAppTemplate,
  OfficialWhatsAppLogEntry,
} from '../services/whatsapp';
import {
  getSmsStatus,
  sendSmsMessage,
  getSmsLogs,
  stripWhatsAppFormattingForSms,
  countSmsSegments,
  SmsGatewayStatus,
  SmsLogEntry,
} from '../services/sms';
import { WhatsAppIcon } from './WhatsAppIcon';
import { BulkWhatsAppDispatcherModal, BulkRecipient } from './BulkWhatsAppDispatcherModal';
import { triggerBrowserDownload } from '../utils/fileDownload';
import {
  AlertCircle,
  Award,
  Bell,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Globe,
  Laptop,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';

interface WhatsAppViewProps {
  db: SchoolDatabase;
  initialMode?: 'absentees' | 'fees' | 'exams' | 'broadcast' | 'direct' | 'official' | 'sms';
}

export const WhatsAppView: React.FC<WhatsAppViewProps> = ({ db, initialMode = 'absentees' }) => {
  const { students, attendance, fees, exams, settings, studentFeeConfigs, examDefinitions } = db;
  const todayStr = new Date().toISOString().split('T')[0];

  const [activeTab, setActiveTab] = useState<'absentees' | 'fees' | 'exams' | 'broadcast' | 'direct' | 'official' | 'sms'>(initialMode);
  const [countryCode, setCountryCode] = useState(settings.whatsappCountryCode || '91');
  const dispatchRoute: WhatsAppDispatchRoute = settings.whatsappRoute || 'web';
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // ----------------------------------------------------
  // OFFICIAL WHATSAPP BUSINESS CLOUD API STATE & ACTIONS
  // ----------------------------------------------------
  const [officialStatus, setOfficialStatus] = useState<OfficialWhatsAppStatus | null>(null);
  const [officialLoading, setOfficialLoading] = useState(false);
  const [officialTemplates, setOfficialTemplates] = useState<OfficialWhatsAppTemplate[]>([]);
  const [officialLogs, setOfficialLogs] = useState<OfficialWhatsAppLogEntry[]>([]);
  const [officialSendingId, setOfficialSendingId] = useState<string | null>(null);
  const [officialCardFeedback, setOfficialCardFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});

  // Official Test Sender state
  const [testPhone, setTestPhone] = useState('');
  const [testMode, setTestMode] = useState<'text' | 'template'>('template');
  const [testTemplateName, setTestTemplateName] = useState('hello_world');
  const [testTemplateLang, setTestTemplateLang] = useState('en_US');
  const [testMessage, setTestMessage] = useState(
    `Hello from ${settings.name}! This is a test alert sent via the Official WhatsApp Business Cloud API.`
  );
  const [testSending, setTestSending] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Direct 1-on-1 Official API / SMS send feedback
  const [directOfficialSending, setDirectOfficialSending] = useState(false);
  const [directSmsSending, setDirectSmsSending] = useState(false);
  const [directOfficialResult, setDirectOfficialResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Bulk SMS API State
  const [smsStatus, setSmsStatus] = useState<SmsGatewayStatus | null>(null);
  const [smsLoading, setSmsLoading] = useState(false);
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>([]);
  const [smsSendingId, setSmsSendingId] = useState<string | null>(null);
  const [smsTestPhone, setSmsTestPhone] = useState('');
  const [smsTestDltId, setSmsTestDltId] = useState('');
  const [smsTestMessage, setSmsTestMessage] = useState(
    `Hello from ${settings.name}! This is a test alert sent via ScholarDesk Bulk SMS API.`
  );
  const [smsTestSending, setSmsTestSending] = useState(false);
  const [smsTestResult, setSmsTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Desktop-to-Server URL (for offline .exe / .html installations connecting to a ScholarDesk server)
  const [officialServerUrl, setOfficialServerUrl] = useState<string>(() => getOfficialWhatsAppServerUrl());
  const [serverUrlSavedBadge, setServerUrlSavedBadge] = useState(false);

  const handleSaveOfficialServerUrl = async (nextUrl?: string) => {
    const target = nextUrl !== undefined ? nextUrl : officialServerUrl;
    const saved = setOfficialWhatsAppServerUrl(target);
    setOfficialServerUrl(saved);
    setServerUrlSavedBadge(true);
    setTimeout(() => setServerUrlSavedBadge(false), 2000);
    await Promise.all([loadOfficialDashboard(), loadSmsDashboard()]);
  };

  // In-app Meta Template Builder state
  const [tplName, setTplName] = useState('student_absentee_alert');
  const [tplCategory, setTplCategory] = useState<'UTILITY' | 'MARKETING' | 'AUTHENTICATION'>('UTILITY');
  const [tplLanguage, setTplLanguage] = useState('en_US');
  const [tplHeader, setTplHeader] = useState('Student Absentee Notice');
  const [tplBody, setTplBody] = useState(
    'Dear {{1}}, this is to inform you that your ward {{2}} was marked ABSENT on {{3}}. Kindly contact the school office if this absence was unplanned.'
  );
  const [tplFooter, setTplFooter] = useState(settings.name || 'ScholarDesk School');
  const [tplSamples, setTplSamples] = useState<string[]>([
    'Mr. Rajesh Kumar',
    'Aarav Kumar (Grade 10 - A)',
    new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  ]);
  const [tplSubmitting, setTplSubmitting] = useState(false);
  const [tplSubmitResult, setTplSubmitResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [tplDeletingName, setTplDeletingName] = useState<string | null>(null);

  const detectedTplVarCount = useMemo(() => {
    const matches = Array.from(tplBody.matchAll(/\{\{(\d+)\}\}/g));
    return matches.reduce((max, m) => Math.max(max, parseInt(m[1], 10) || 0), 0);
  }, [tplBody]);

  const applySchoolMetaPreset = (preset: 'absentee' | 'fee' | 'exam' | 'circular') => {
    setTplSubmitResult(null);
    setTplCategory('UTILITY');
    setTplLanguage('en_US');
    setTplFooter(settings.name || 'School Office');
    if (preset === 'absentee') {
      setTplName('student_absentee_alert');
      setTplHeader('Student Absentee Notice');
      setTplBody(
        'Dear {{1}}, this is to inform you that your ward {{2}} was marked ABSENT on {{3}}. Kindly notify the school office if unplanned.'
      );
      setTplSamples(['Mr. Rajesh Kumar', 'Aarav Kumar (Class 10-A)', '20 Nov 2026']);
    } else if (preset === 'fee') {
      setTplName('fee_due_reminder');
      setTplHeader('Fee Payment Reminder');
      setTplBody(
        'Dear {{1}}, gentle reminder that academic fees of {{2}} are pending for your ward {{3}}. Kindly clear the dues by {{4}}.'
      );
      setTplSamples(['Mrs. Priya Sharma', '₹12,500', 'Ananya Sharma (Class 9-B)', '27 Nov 2026']);
    } else if (preset === 'exam') {
      setTplName('exam_result_notice');
      setTplHeader('Exam Scorecard Published');
      setTplBody(
        'Dear {{1}}, the results for {{2}} have been published for {{3}} with overall score {{4}}. Official report cards are available at the school desk.'
      );
      setTplSamples(['Mr. Suresh Verma', 'Mid-Term Exam 2026', 'Rohan Verma (Class 10-A)', '89.5% (Grade A+)']);
    } else {
      setTplName('school_circular_notice');
      setTplHeader('School Circular Update');
      setTplBody(
        'Dear {{1}}, important update from the school desk regarding {{2}}: {{3}}. Thank you for your cooperation.'
      );
      setTplSamples(['Parent', 'Parent-Teacher Meeting', 'Meeting scheduled this Saturday 9:00 AM to 1:00 PM']);
    }
  };

  const handleSubmitTemplateForApproval = async () => {
    if (!tplName.trim() || !tplBody.trim()) {
      setTplSubmitResult({ ok: false, text: 'Template name and body message are required.' });
      return;
    }
    setTplSubmitting(true);
    setTplSubmitResult(null);
    const res = await createOfficialWhatsAppTemplate({
      name: tplName,
      category: tplCategory,
      language: tplLanguage,
      headerText: tplHeader,
      bodyText: tplBody,
      footerText: tplFooter,
      sampleValues: tplSamples.slice(0, detectedTplVarCount),
    });
    setTplSubmitting(false);
    if (res.success) {
      setTplSubmitResult({
        ok: true,
        text: `Submitted "${res.name}" to Meta for approval! Current Status: ${res.status || 'PENDING'} (ID: ${res.id || 'created'})`,
      });
      const tplRes = await getOfficialWhatsAppTemplates();
      if (tplRes.success) {
        setOfficialTemplates(tplRes.templates);
      }
    } else {
      setTplSubmitResult({
        ok: false,
        text: res.error || 'Failed to submit template to Meta.',
      });
    }
  };

  const handleDeleteMetaTemplate = async (templateName: string) => {
    setTplDeletingName(templateName);
    const res = await deleteOfficialWhatsAppTemplate(templateName);
    setTplDeletingName(null);
    if (res.success) {
      setOfficialTemplates((prev) => prev.filter((t) => t.name !== templateName));
    } else {
      setTplSubmitResult({ ok: false, text: res.error || `Could not delete ${templateName}.` });
    }
  };

  const loadOfficialDashboard = async () => {
    setOfficialLoading(true);
    try {
      const [statusData, logsData] = await Promise.all([
        getOfficialWhatsAppStatus(),
        getOfficialWhatsAppLogs(),
      ]);
      setOfficialStatus(statusData);
      setOfficialLogs(logsData);

      if (statusData.connected) {
        const tplRes = await getOfficialWhatsAppTemplates();
        if (tplRes.success) {
          setOfficialTemplates(tplRes.templates);
          if (tplRes.templates.length > 0 && testTemplateName === 'hello_world') {
            setTestTemplateName(tplRes.templates[0].name);
            setTestTemplateLang(tplRes.templates[0].language || 'en_US');
          }
        }
      }
    } finally {
      setOfficialLoading(false);
    }
  };

  const loadSmsDashboard = async () => {
    setSmsLoading(true);
    try {
      const [statusData, logsData] = await Promise.all([getSmsStatus(), getSmsLogs()]);
      setSmsStatus(statusData);
      setSmsLogs(logsData);
      if (statusData.defaultDltTemplateId && !smsTestDltId) {
        setSmsTestDltId(statusData.defaultDltTemplateId);
      }
    } finally {
      setSmsLoading(false);
    }
  };

  useEffect(() => {
    loadOfficialDashboard();
    loadSmsDashboard();
  }, []);

  const handleQuickOfficialSend = async (
    cardKey: string,
    phone: string,
    message: string,
    studentName?: string
  ) => {
    if (!phone) {
      setOfficialCardFeedback((prev) => ({
        ...prev,
        [cardKey]: { ok: false, text: 'No valid phone number' },
      }));
      return;
    }
    setOfficialSendingId(cardKey);
    const res = await sendOfficialWhatsAppMessage({
      to: phone,
      countryCode,
      mode: 'text',
      message,
      studentName,
    });
    setOfficialSendingId(null);
    setOfficialCardFeedback((prev) => ({
      ...prev,
      [cardKey]: res.success
        ? { ok: true, text: `Sent (${res.messageId?.slice(-8) || 'API'})` }
        : { ok: false, text: res.error || 'Failed' },
    }));
    const updatedLogs = await getOfficialWhatsAppLogs();
    setOfficialLogs(updatedLogs);
  };

  const handleQuickSmsSend = async (
    cardKey: string,
    phone: string,
    message: string,
    studentName?: string
  ) => {
    if (!phone) {
      setOfficialCardFeedback((prev) => ({
        ...prev,
        [cardKey]: { ok: false, text: 'No valid phone number' },
      }));
      return;
    }
    setSmsSendingId(cardKey);
    const cleanSmsText = stripWhatsAppFormattingForSms(message);
    const res = await sendSmsMessage({
      to: phone,
      countryCode,
      message: cleanSmsText,
      dltTemplateId: smsTestDltId.trim() || undefined,
      studentName,
    });
    setSmsSendingId(null);
    setOfficialCardFeedback((prev) => ({
      ...prev,
      [cardKey]: res.success
        ? { ok: true, text: `SMS Sent (${res.messageId?.slice(-8) || 'OK'})` }
        : { ok: false, text: res.error || 'SMS Failed' },
    }));
    const updatedLogs = await getSmsLogs();
    setSmsLogs(updatedLogs);
  };

  const handleSendTestSms = async () => {
    if (!smsTestPhone.trim()) {
      setSmsTestResult({ ok: false, text: 'Please enter a recipient phone number.' });
      return;
    }
    if (!smsTestMessage.trim()) {
      setSmsTestResult({ ok: false, text: 'Please enter an SMS message.' });
      return;
    }
    setSmsTestSending(true);
    setSmsTestResult(null);
    const res = await sendSmsMessage({
      to: smsTestPhone,
      countryCode,
      message: smsTestMessage,
      dltTemplateId: smsTestDltId.trim() || undefined,
      studentName: 'SMS Test Verification',
    });
    setSmsTestSending(false);
    if (res.success) {
      setSmsTestResult({
        ok: true,
        text: `SMS dispatched via ${smsStatus?.provider?.toUpperCase() || 'Gateway'}! Request ID: ${res.messageId || 'sent'}`,
      });
      const updatedLogs = await getSmsLogs();
      setSmsLogs(updatedLogs);
    } else {
      setSmsTestResult({
        ok: false,
        text: res.error || 'Failed to send test SMS.',
      });
    }
  };

  const handleSendTestOfficial = async () => {
    if (!testPhone.trim()) {
      setTestResult({ ok: false, text: 'Please enter a recipient phone number.' });
      return;
    }
    setTestSending(true);
    setTestResult(null);
    const res = await sendOfficialWhatsAppMessage({
      to: testPhone,
      countryCode,
      mode: testMode,
      message: testMode === 'text' ? testMessage : undefined,
      templateName: testMode === 'template' ? testTemplateName : undefined,
      languageCode: testMode === 'template' ? testTemplateLang : undefined,
      studentName: 'Test Verification',
    });
    setTestSending(false);
    if (res.success) {
      setTestResult({
        ok: true,
        text: `Delivered to Meta Graph API! Message ID: ${res.messageId || 'accepted'}`,
      });
      const updatedLogs = await getOfficialWhatsAppLogs();
      setOfficialLogs(updatedLogs);
    } else {
      setTestResult({
        ok: false,
        text: res.error || 'Failed to dispatch test message.',
      });
    }
  };

  // Classes list
  const classesList = useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      return db.classes.map((c) => c.name);
    }
    const set = new Set(students.map((s) => s.classGrade));
    return set.size ? Array.from(set) : ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 5'];
  }, [db.classes, students]);

  // Available sections for chosen class
  const getSectionsForClass = (clsName: string) => {
    if (db.classes && db.classes.length > 0) {
      const cls = db.classes.find((c) => c.name === clsName);
      if (cls && cls.sections.length > 0) return cls.sections;
    }
    return ['A', 'B', 'C', 'D'];
  };

  // ----------------------------------------------------
  // TAB 1: ABSENTEES STATE & LOGIC
  // ----------------------------------------------------
  const [absentDate, setAbsentDate] = useState(todayStr);
  const [absentClass, setAbsentClass] = useState('ALL');

  const absentStudentsData = useMemo(() => {
    const dayAttendance = attendance.filter((a) => a.date === absentDate && a.status === 'Absent');
    const absentIds = new Set(dayAttendance.map((a) => a.studentId));

    return students
      .filter((s) => absentIds.has(s.id))
      .filter((s) => (absentClass === 'ALL' ? true : s.classGrade === absentClass))
      .map((student) => {
        const message = generateAbsenteeMessage({
          student,
          date: absentDate,
          settings,
        });
        const url = createWhatsAppUrl(student.guardianPhone, message, countryCode, dispatchRoute);
        const validPhone = cleanPhoneNumber(student.guardianPhone, countryCode);
        return {
          student,
          message,
          url,
          validPhone,
        };
      });
  }, [attendance, absentDate, students, absentClass, settings, countryCode, dispatchRoute]);

  // ----------------------------------------------------
  // TAB 2: FEE REMINDERS STATE & LOGIC
  // ----------------------------------------------------
  const [feeClassFilter, setFeeClassFilter] = useState('ALL');
  const [feeSearch, setFeeSearch] = useState('');

  const feeDefaultersData = useMemo(() => {
    return students
      .filter((s) => (feeClassFilter === 'ALL' ? true : s.classGrade === feeClassFilter))
      .filter((s) => {
        if (!feeSearch) return true;
        const q = feeSearch.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q) || s.guardianName.toLowerCase().includes(q);
      })
      .map((student) => {
        const annualTarget = studentFeeConfigs[student.id] || 2400;
        const studentPayments = fees.filter((f) => f.studentId === student.id);
        const paidTotal = studentPayments.reduce((sum, f) => sum + f.amount, 0);
        const dueAmount = Math.max(0, annualTarget - paidTotal);

        const message = generateFeeReminderMessage({
          student,
          dueAmount,
          settings,
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
          feeTitle: 'Academic Tuition & Term Fees',
        });
        const url = createWhatsAppUrl(student.guardianPhone, message, countryCode, dispatchRoute);
        const validPhone = cleanPhoneNumber(student.guardianPhone, countryCode);

        return {
          student,
          annualTarget,
          paidTotal,
          dueAmount,
          message,
          url,
          validPhone,
        };
      })
      .filter((item) => item.dueAmount > 0)
      .sort((a, b) => b.dueAmount - a.dueAmount);
  }, [students, feeClassFilter, feeSearch, studentFeeConfigs, fees, settings, countryCode, dispatchRoute]);

  // ----------------------------------------------------
  // TAB 3: EXAM RESULTS STATE & LOGIC
  // ----------------------------------------------------
  const examNames = useMemo(() => {
    const list: string[] = [];
    if (examDefinitions && examDefinitions.length > 0) {
      examDefinitions.forEach((ed) => {
        if (!list.includes(ed.name)) list.push(ed.name);
      });
    }
    exams.forEach((e) => {
      if (!list.includes(e.examName)) list.push(e.examName);
    });
    if (list.length === 0) {
      list.push('Mid-Term Assessment 2026', 'Annual Final Examination 2026', 'Unit Test 1');
    }
    return list;
  }, [examDefinitions, exams]);

  const [examName, setExamName] = useState(examNames[0] || 'Mid-Term Assessment 2026');
  const [examClass, setExamClass] = useState(classesList[0] || 'Grade 10');

  const examResultsData = useMemo(() => {
    const relevantExams = exams.filter((e) => e.examName === examName && e.classGrade === examClass);
    return relevantExams.map((exam) => {
      const student = students.find((s) => s.id === exam.studentId);
      if (!student) return null;
      const message = generateExamResultMessage({
        student,
        exam,
        settings,
      });
      const url = createWhatsAppUrl(student.guardianPhone, message, countryCode, dispatchRoute);
      const validPhone = cleanPhoneNumber(student.guardianPhone, countryCode);
      return {
        exam,
        student,
        message,
        url,
        validPhone,
      };
    }).filter(Boolean) as {
      exam: (typeof exams)[0];
      student: Student;
      message: string;
      url: string;
      validPhone: string;
    }[];
  }, [exams, examName, examClass, students, settings, countryCode, dispatchRoute]);

  // ----------------------------------------------------
  // CLASS-WISE BULK DISPATCH MODAL HANDLERS
  // ----------------------------------------------------
  const [bulkModalState, setBulkModalState] = useState<{
    isOpen: boolean;
    category: 'absentees' | 'fees' | 'exams' | 'broadcast';
    title: string;
    className: string;
    recipients: BulkRecipient[];
    groupDigestMessage?: string;
  }>({
    isOpen: false,
    category: 'absentees',
    title: '',
    className: '',
    recipients: [],
  });

  const closeBulkModal = () => {
    setBulkModalState((prev) => ({ ...prev, isOpen: false }));
  };

  const openBulkAbsenteeModal = () => {
    const targetName = absentClass === 'ALL' ? 'All Classes' : absentClass;
    const totalEnrolled = students.filter((s) => absentClass === 'ALL' || s.classGrade === absentClass).length;
    const digest = generateClassAbsenteeDigest({
      className: targetName,
      date: absentDate,
      absentees: absentStudentsData.map((a) => ({ student: a.student })),
      totalStudents: totalEnrolled,
      settings,
    });

    const recipients: BulkRecipient[] = absentStudentsData.map((a) => ({
      id: a.student.id,
      student: a.student,
      guardianName: a.student.guardianName || 'Parent',
      guardianPhone: a.student.guardianPhone,
      titleBadge: `Absent on ${absentDate}`,
      statusDetail: `${a.student.classGrade} (${a.student.section}) • Roll #${a.student.rollNo}`,
      message: a.message,
      url: a.url,
      validPhone: a.validPhone,
    }));

    setBulkModalState({
      isOpen: true,
      category: 'absentees',
      title: `Class Bulk Absentee Dispatch: ${targetName}`,
      className: targetName,
      recipients,
      groupDigestMessage: digest,
    });
  };

  const openBulkFeeModal = () => {
    const targetName = feeClassFilter === 'ALL' ? 'All Classes' : feeClassFilter;
    const digest = generateClassFeeDigest({
      className: targetName,
      defaultersCount: feeDefaultersData.length,
      settings,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    });

    const recipients: BulkRecipient[] = feeDefaultersData.map((f) => ({
      id: f.student.id,
      student: f.student,
      guardianName: f.student.guardianName || 'Parent',
      guardianPhone: f.student.guardianPhone,
      titleBadge: `Due: ${settings.currency}${f.dueAmount.toLocaleString()}`,
      statusDetail: `${f.student.classGrade} (${f.student.section}) • Roll #${f.student.rollNo} • Paid ${settings.currency}${f.paidTotal}/${f.annualTarget}`,
      message: f.message,
      url: f.url,
      validPhone: f.validPhone,
    }));

    setBulkModalState({
      isOpen: true,
      category: 'fees',
      title: `Class Bulk Fee Due Reminders: ${targetName}`,
      className: targetName,
      recipients,
      groupDigestMessage: digest,
    });
  };

  const openBulkExamModal = () => {
    const targetName = examClass;
    const avgPct =
      examResultsData.length > 0
        ? examResultsData.reduce((acc, curr) => acc + (curr.exam.percentage || 0), 0) / examResultsData.length
        : 0;
    const sorted = [...examResultsData].sort((a, b) => (b.exam.percentage || 0) - (a.exam.percentage || 0));
    const topScorer =
      sorted.length > 0
        ? { name: sorted[0].student.name, percentage: sorted[0].exam.percentage || 0 }
        : undefined;

    const digest = generateClassExamDigest({
      className: targetName,
      examName,
      resultsCount: examResultsData.length,
      avgPercentage: avgPct,
      topScorer,
      settings,
    });

    const recipients: BulkRecipient[] = examResultsData.map((e) => ({
      id: e.exam.id,
      student: e.student,
      guardianName: e.student.guardianName || 'Parent',
      guardianPhone: e.student.guardianPhone,
      titleBadge: `${e.exam.totalObtained}/${e.exam.totalMax} (${(e.exam.percentage || 0).toFixed(1)}%) • Grade ${e.exam.overallGrade}`,
      statusDetail: `${e.student.classGrade} (${e.student.section}) • Roll #${e.student.rollNo}`,
      message: e.message,
      url: e.url,
      validPhone: e.validPhone,
    }));

    setBulkModalState({
      isOpen: true,
      category: 'exams',
      title: `Class Bulk Marksheets Dispatch: ${examClass} (${examName})`,
      className: targetName,
      recipients,
      groupDigestMessage: digest,
    });
  };

  const openBulkBroadcastModal = () => {
    const targetName = broadcastTargetClass === 'ALL' ? 'All Classes' : broadcastTargetClass;
    const recipients: BulkRecipient[] = broadcastAudience.map((b) => ({
      id: b.student.id,
      student: b.student,
      guardianName: b.student.guardianName || 'Parent',
      guardianPhone: b.student.guardianPhone,
      titleBadge: broadcastTitle,
      statusDetail: `${b.student.classGrade} (${b.student.section}) • Roll #${b.student.rollNo}`,
      message: b.message,
      url: b.url,
      validPhone: b.validPhone,
    }));

    setBulkModalState({
      isOpen: true,
      category: 'broadcast',
      title: `Circular Bulk Dispatch: ${broadcastTitle}`,
      className: targetName,
      recipients,
      groupDigestMessage: `*SCHOOL CIRCULAR / NOTICE - ${settings.name}*\n\n*${broadcastTitle}*\n\n${broadcastBody}\n\nWarm regards,\n*${settings.principalName || 'Principal'}*,\n${settings.name}`,
    });
  };

  // ----------------------------------------------------
  // TAB 4: BROADCAST CIRCULAR STATE & LOGIC
  // ----------------------------------------------------
  const [broadcastTargetClass, setBroadcastTargetClass] = useState('ALL');
  const [broadcastTargetSection, setBroadcastTargetSection] = useState('ALL');
  const [broadcastTemplate, setBroadcastTemplate] = useState<'holiday' | 'ptm' | 'homework' | 'event' | 'custom'>('holiday');
  const [broadcastTitle, setBroadcastTitle] = useState('Important School Holiday Announcement');
  const [broadcastBody, setBroadcastBody] = useState(
    'Please be informed that the school will remain closed tomorrow due to administrative advisory. Regular classes will resume on the next working day.'
  );

  const applyTemplate = (type: 'holiday' | 'ptm' | 'homework' | 'event' | 'custom') => {
    setBroadcastTemplate(type);
    if (type === 'holiday') {
      setBroadcastTitle('School Holiday Advisory');
      setBroadcastBody(
        'Please be informed that the school will remain closed tomorrow due to official state holiday/weather conditions. Online study material has been assigned. Regular classes will resume on schedule.'
      );
    } else if (type === 'ptm') {
      setBroadcastTitle('Parent-Teacher Meeting (PTM) Invitation');
      setBroadcastBody(
        'You are cordially invited to attend the Parent-Teacher Meeting this Saturday between 9:00 AM and 1:00 PM. Kindly visit the school campus to review your ward\'s academic progress and performance.'
      );
    } else if (type === 'homework') {
      setBroadcastTitle('Daily Homework & Study Task Reminder');
      setBroadcastBody(
        'Kindly ensure your ward completes the assigned homework exercises in Mathematics and Science for today. Review notes are provided in the student handbook.'
      );
    } else if (type === 'event') {
      setBroadcastTitle('Annual Sports & Cultural Festival');
      setBroadcastBody(
        'We are excited to announce our upcoming Annual Sports & Cultural Meet next week. Parents are warmly invited to cheer for our young champions. Detailed schedule will be shared shortly.'
      );
    } else {
      setBroadcastTitle('Important Notice from School Desk');
      setBroadcastBody('Dear Parents, please find this essential update regarding upcoming academic activities.');
    }
  };

  const broadcastAudience = useMemo(() => {
    return students
      .filter((s) => (broadcastTargetClass === 'ALL' ? true : s.classGrade === broadcastTargetClass))
      .filter((s) => (broadcastTargetSection === 'ALL' ? true : s.section === broadcastTargetSection))
      .map((student) => {
        const message = generateAnnouncementMessage({
          student,
          title: broadcastTitle,
          body: broadcastBody,
          settings,
        });
        const url = createWhatsAppUrl(student.guardianPhone, message, countryCode, dispatchRoute);
        const validPhone = cleanPhoneNumber(student.guardianPhone, countryCode);
        return {
          student,
          message,
          url,
          validPhone,
        };
      });
  }, [students, broadcastTargetClass, broadcastTargetSection, broadcastTitle, broadcastBody, settings, countryCode, dispatchRoute]);

  // ----------------------------------------------------
  // TAB 5: DIRECT CHAT STATE & LOGIC
  // ----------------------------------------------------
  const [directSearch, setDirectSearch] = useState('');
  const [directPhone, setDirectPhone] = useState('');
  const [directStudent, setDirectStudent] = useState<Student | null>(null);
  const [directMessage, setDirectMessage] = useState(
    `Dear Parent,\nThis is a message from ${settings.name} regarding your ward. Please let us know if you have any questions.\n\nRegards,\n${settings.name}`
  );

  const handleSelectStudentForDirect = (std: Student) => {
    setDirectStudent(std);
    setDirectPhone(std.guardianPhone);
    setDirectMessage(
      `Dear ${std.guardianName || 'Parent'},\nRegarding ${std.name} (${std.classGrade} - ${std.section}, Roll: ${std.rollNo}):\n\n[Type your message here]\n\nWarm regards,\n${settings.principalName || 'Principal'},\n${settings.name}`
    );
  };

  // All valid phone numbers for broadcast copying
  const copyAllPhones = (items: { validPhone: string }[], label: string) => {
    const valid = items.map((i) => i.validPhone).filter(Boolean);
    const unique = Array.from(new Set(valid));
    if (unique.length === 0) {
      alert('No valid phone numbers found for this selection.');
      return;
    }
    copyToClipboard(unique.join(', '), label);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 border border-emerald-500/30 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20">
              <WhatsAppIcon className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                  WhatsApp Messaging & Parent Alerts
                </h1>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Instant wa.me Integration
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('official')}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
                    officialStatus?.connected
                      ? 'bg-teal-500/20 text-teal-300 border-teal-500/40 hover:bg-teal-500/30'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:border-teal-500/40 hover:text-teal-300'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {officialStatus?.connected
                      ? `Official API: ${officialStatus.businessProfile?.verifiedName || 'Connected'}`
                      : 'Official Meta API (Setup)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sms')}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
                    smsStatus?.configured
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 hover:bg-sky-500/30'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:border-sky-500/40 hover:text-sky-300'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>
                    {smsStatus?.configured
                      ? `Bulk SMS: ${smsStatus.provider.toUpperCase()}`
                      : 'Bulk SMS API (Setup)'}
                  </span>
                </button>
              </div>
              <p className="text-xs md:text-sm text-slate-400 mt-1 max-w-2xl">
                Send attendance absentee alerts, fee due payment reminders, exam report cards, and school notices directly to parents' WhatsApp with one click. Works seamlessly on both Desktop (WhatsApp Web) and Mobile.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
            {/* Quick Country Code Selector */}
            <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-1.5 shrink-0">
              <Phone className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-slate-400 font-medium">Country Code:</span>
              <div className="flex items-center gap-1">
                <span className="text-xs text-emerald-400 font-bold">+</span>
                <input
                  type="text"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="91"
                  className="w-12 bg-slate-800 border border-slate-700 text-white font-mono text-xs rounded px-1.5 py-0.5 text-center focus:outline-none focus:border-emerald-500"
                  title="International Country Calling Code (e.g. 91 for India, 1 for USA/Canada, 44 for UK)"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800/80">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
              <CalendarCheck2 className="w-3.5 h-3.5 text-rose-400" />
              Today's Absentees
            </span>
            <p className="text-xl font-bold text-rose-400 mt-0.5">
              {attendance.filter((a) => a.date === todayStr && a.status === 'Absent').length}
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-amber-400" />
              Fee Due Reminders
            </span>
            <p className="text-xl font-bold text-amber-400 mt-0.5">{feeDefaultersData.length}</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-blue-400" />
              Exams Available
            </span>
            <p className="text-xl font-bold text-blue-400 mt-0.5">{examNames.length}</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
            <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" />
              Registered Guardians
            </span>
            <p className="text-xl font-bold text-emerald-400 mt-0.5">{students.length}</p>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800 text-sm">
        <button
          onClick={() => setActiveTab('absentees')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap ${
            activeTab === 'absentees'
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <CalendarCheck2 className="w-4 h-4 text-rose-400" />
          <span>Absentee Alerts</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500/20 text-rose-300 font-mono">
            {attendance.filter((a) => a.date === absentDate && a.status === 'Absent').length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('fees')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap ${
            activeTab === 'fees'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Receipt className="w-4 h-4 text-amber-400" />
          <span>Fee Due Reminders</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-300 font-mono">
            {feeDefaultersData.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('exams')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap ${
            activeTab === 'exams'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Award className="w-4 h-4 text-blue-400" />
          <span>Exam Results Card</span>
        </button>

        <button
          onClick={() => setActiveTab('broadcast')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap ${
            activeTab === 'broadcast'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Bell className="w-4 h-4 text-emerald-400" />
          <span>Circular & Broadcast</span>
        </button>

        <button
          onClick={() => setActiveTab('direct')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap ${
            activeTab === 'direct'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <MessageCircle className="w-4 h-4 text-purple-400" />
          <span>Direct 1-on-1 Message</span>
        </button>

        <button
          onClick={() => setActiveTab('official')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap ${
            activeTab === 'official'
              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          <span>Official WhatsApp API</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
              officialStatus?.connected
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {officialStatus?.connected ? 'LIVE' : 'SETUP'}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('sms')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition whitespace-nowrap cursor-pointer ${
            activeTab === 'sms'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Phone className="w-4 h-4 text-sky-400" />
          <span>Bulk SMS API</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
              smsStatus?.configured
                ? 'bg-sky-500/20 text-sky-300'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {smsStatus?.configured ? 'LIVE' : 'SETUP'}
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ABSENTEE NOTIFICATIONS                                            */}
      {/* ========================================================================= */}
      {activeTab === 'absentees' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Attendance Date
                </label>
                <input
                  type="date"
                  value={absentDate}
                  onChange={(e) => setAbsentDate(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Filter Class
                </label>
                <select
                  value={absentClass}
                  onChange={(e) => setAbsentClass(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="ALL">All Classes</option>
                  {classesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => copyAllPhones(absentStudentsData, 'absentees-phones')}
                disabled={absentStudentsData.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition"
              >
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {copiedKey === 'absentees-phones' ? 'Copied Phone Numbers!' : 'Copy All Numbers'}
                </span>
              </button>
            </div>
          </div>

          {/* Class-Wise Bulk Send Control Panel */}
          {absentStudentsData.length > 0 && (
            <div className="bg-gradient-to-r from-rose-950/40 via-slate-900 to-slate-900 border border-rose-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center font-bold text-base">
                  {absentStudentsData.length}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-white text-sm">
                      Class-Wise Bulk Absentee Dispatch: {absentClass === 'ALL' ? 'All Classes' : absentClass}
                    </h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300">
                      {absentStudentsData.length} Absentees
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Send individual personalized WhatsApp notices to parents in guided sequence, or copy the class attendance digest.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    const records = absentStudentsData.map((a) => ({
                      studentName: a.student.name,
                      phone: a.validPhone || a.student.guardianPhone,
                      message: a.message,
                    }));
                    downloadWhatsAppDesktopAppBot(`WhatsApp_Bulk_Absentees_${absentClass}_${absentDate}`, records, countryCode);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-950 transition active:scale-95 cursor-pointer"
                  title="Download verified WhatsApp Desktop Bot (.vbs) - sends messages automatically with Enter dispatch"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Send Bulk WhatsApp (.vbs)</span>
                </button>

                <button
                  onClick={openBulkAbsenteeModal}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold text-xs border border-slate-700 transition active:scale-95 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Interactive Runner ({absentStudentsData.length})</span>
                </button>

                <button
                  onClick={openBulkAbsenteeModal}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
                  title="Generate Summary Notice for Class WhatsApp Group"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-rose-400" />
                  <span>Class Group Notice</span>
                </button>
              </div>
            </div>
          )}

          {/* Absent Students List */}
          {absentStudentsData.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-base font-semibold text-white">No Absentees for this selection!</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Either all students attended school on {absentDate}, or attendance hasn't been marked yet. You can mark attendance in the Attendance tab.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {absentStudentsData.map(({ student, message, url, validPhone }) => (
                <div
                  key={student.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between transition shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-white text-sm">{student.name}</h4>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            ABSENT
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {student.classGrade} - Sec {student.section} • Roll: {student.rollNo} • Adm: {student.admissionNo}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 font-medium block">Guardian</span>
                        <span className="text-xs font-semibold text-slate-200">{student.guardianName || 'Parent'}</span>
                      </div>
                    </div>

                    {/* Phone Number Display */}
                    <div className="mt-3 flex items-center justify-between bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5 text-xs">
                      <span className="text-slate-400 flex items-center gap-1.5 font-mono">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {student.guardianPhone || 'No phone recorded'}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono">
                        +{countryCode} {validPhone.slice(countryCode.length)}
                      </span>
                    </div>

                    {/* Message Preview */}
                    <div className="mt-3 bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-300 font-mono whitespace-pre-wrap line-clamp-3">
                      {message}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(message, `abs-${student.id}`)}
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition px-2 py-1 rounded hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedKey === `abs-${student.id}` ? 'Copied!' : 'Copy Text'}</span>
                      </button>
                      {officialCardFeedback[`abs-${student.id}`] && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            officialCardFeedback[`abs-${student.id}`].ok
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {officialCardFeedback[`abs-${student.id}`].text}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {officialStatus?.connected && (
                        <button
                          type="button"
                          disabled={officialSendingId === `abs-${student.id}`}
                          onClick={() =>
                            handleQuickOfficialSend(
                              `abs-${student.id}`,
                              validPhone || student.guardianPhone,
                              message,
                              student.name
                            )
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                          title="Send instantly via Official WhatsApp Business Cloud API"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {officialSendingId === `abs-${student.id}` ? 'Sending...' : 'Official API'}
                          </span>
                        </button>
                      )}

                      {smsStatus?.configured && (
                        <button
                          type="button"
                          disabled={smsSendingId === `abs-${student.id}`}
                          onClick={() =>
                            handleQuickSmsSend(
                              `abs-${student.id}`,
                              validPhone || student.guardianPhone,
                              message,
                              student.name
                            )
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                          title="Send instantly via Bulk SMS API"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>
                            {smsSendingId === `abs-${student.id}` ? 'Sending...' : 'Send SMS'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => safeOpenUrl(url, 'scholar_whatsapp_tab')}
                        className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-950 transition active:scale-95 cursor-pointer"
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                        <span>Send via WhatsApp</span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FEE DUE REMINDERS                                                 */}
      {/* ========================================================================= */}
      {activeTab === 'fees' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search student or guardian..."
                  value={feeSearch}
                  onChange={(e) => setFeeSearch(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg pl-8 pr-3 py-1.5 text-xs w-56 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <select
                  value={feeClassFilter}
                  onChange={(e) => setFeeClassFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                >
                  <option value="ALL">All Classes</option>
                  {classesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={() => copyAllPhones(feeDefaultersData, 'fee-defaulters-phones')}
              disabled={feeDefaultersData.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition"
            >
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {copiedKey === 'fee-defaulters-phones' ? 'Copied Phone Numbers!' : 'Copy Defaulter Numbers'}
              </span>
            </button>
          </div>

          {/* Class-Wise Bulk Fee Reminders Panel */}
          {feeDefaultersData.length > 0 && (
            <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold text-base">
                  {feeDefaultersData.length}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-white text-sm">
                      Class-Wise Bulk Fee Due Reminders: {feeClassFilter === 'ALL' ? 'All Classes' : feeClassFilter}
                    </h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">
                      {feeDefaultersData.length} Students Pending
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Total Outstanding: {settings.currency}
                    {feeDefaultersData.reduce((s, i) => s + i.dueAmount, 0).toLocaleString()} • Dispatch personalized payment notices in sequence.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    const records = feeDefaultersData.map((f) => ({
                      studentName: f.student.name,
                      phone: f.validPhone || f.student.guardianPhone,
                      message: f.message,
                    }));
                    downloadWhatsAppDesktopAppBot(`WhatsApp_Bulk_FeeDue_${feeClassFilter}`, records, countryCode);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-950 transition active:scale-95 cursor-pointer"
                  title="Download verified WhatsApp Desktop Bot (.vbs) - sends messages automatically with Enter dispatch"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Send Bulk WhatsApp (.vbs)</span>
                </button>

                <button
                  onClick={openBulkFeeModal}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold text-xs border border-slate-700 transition active:scale-95 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Interactive Runner ({feeDefaultersData.length})</span>
                </button>

                <button
                  onClick={openBulkFeeModal}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
                  title="Generate Fee Reminder Notice for Class WhatsApp Group"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                  <span>Class Group Notice</span>
                </button>
              </div>
            </div>
          )}

          {/* Defaulters Grid */}
          {feeDefaultersData.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-base font-semibold text-white">All Fees are Clear!</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                No outstanding fee balances found for the selected filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feeDefaultersData.map(({ student, dueAmount, paidTotal, annualTarget, message, url, validPhone }) => (
                <div
                  key={student.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between transition shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-semibold text-white text-sm">{student.name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {student.classGrade} - Sec {student.section} • Roll: {student.rollNo}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Guardian: <span className="text-slate-300 font-medium">{student.guardianName || 'Parent'}</span>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 font-medium block">Outstanding Due</span>
                        <span className="text-sm font-bold text-amber-400">
                          {settings.currency} {dueAmount.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          Paid: {settings.currency} {paidTotal} / {annualTarget}
                        </span>
                      </div>
                    </div>

                    {/* Phone Bar */}
                    <div className="mt-3 flex items-center justify-between bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5 text-xs">
                      <span className="text-slate-400 flex items-center gap-1.5 font-mono">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {student.guardianPhone || 'No phone recorded'}
                      </span>
                      <span className="text-[10px] text-amber-400 font-mono">
                        +{countryCode} {validPhone.slice(countryCode.length)}
                      </span>
                    </div>

                    {/* Message Box */}
                    <div className="mt-3 bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-300 font-mono whitespace-pre-wrap line-clamp-3">
                      {message}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(message, `fee-${student.id}`)}
                        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition px-2 py-1 rounded hover:bg-slate-800"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedKey === `fee-${student.id}` ? 'Copied!' : 'Copy Text'}</span>
                      </button>
                      {officialCardFeedback[`fee-${student.id}`] && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            officialCardFeedback[`fee-${student.id}`].ok
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {officialCardFeedback[`fee-${student.id}`].text}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {officialStatus?.connected && (
                        <button
                          type="button"
                          disabled={officialSendingId === `fee-${student.id}`}
                          onClick={() =>
                            handleQuickOfficialSend(
                              `fee-${student.id}`,
                              validPhone || student.guardianPhone,
                              message,
                              student.name
                            )
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                          title="Send instantly via Official WhatsApp Business Cloud API"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {officialSendingId === `fee-${student.id}` ? 'Sending...' : 'Official API'}
                          </span>
                        </button>
                      )}

                      {smsStatus?.configured && (
                        <button
                          type="button"
                          disabled={smsSendingId === `fee-${student.id}`}
                          onClick={() =>
                            handleQuickSmsSend(
                              `fee-${student.id}`,
                              validPhone || student.guardianPhone,
                              message,
                              student.name
                            )
                          }
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                          title="Send Fee Reminder via Bulk SMS API"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>
                            {smsSendingId === `fee-${student.id}` ? 'Sending...' : 'Send SMS'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => safeOpenUrl(url, 'scholar_whatsapp_tab')}
                        className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-md shadow-amber-950 transition active:scale-95 cursor-pointer"
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                        <span>Send Fee Reminder</span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: EXAM RESULTS CARD                                                */}
      {/* ========================================================================= */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Select Exam
                </label>
                <select
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                >
                  {examNames.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Class
                </label>
                <select
                  value={examClass}
                  onChange={(e) => setExamClass(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                >
                  {classesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={() => copyAllPhones(examResultsData, 'exam-phones')}
              disabled={examResultsData.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition"
            >
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {copiedKey === 'exam-phones' ? 'Copied Phone Numbers!' : 'Copy Numbers'}
              </span>
            </button>
          </div>

          {/* Class-Wise Bulk Exam Results Panel */}
          {examResultsData.length > 0 && (
            <div className="bg-gradient-to-r from-blue-950/40 via-slate-900 to-slate-900 border border-blue-500/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-base">
                  {examResultsData.length}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-white text-sm">
                      Class-Wise Bulk Marksheets Dispatch: {examClass} ({examName})
                    </h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300">
                      {examResultsData.length} Evaluated
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Class Average:{' '}
                    {(
                      examResultsData.reduce((acc, curr) => acc + (curr.exam.percentage || 0), 0) /
                      examResultsData.length
                    ).toFixed(1)}
                    % • Dispatch individual scorecards and performance summaries in sequence.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    const records = examResultsData.map((e) => ({
                      studentName: e.student.name,
                      phone: e.validPhone || e.student.guardianPhone,
                      message: e.message,
                    }));
                    downloadWhatsAppDesktopAppBot(`WhatsApp_Bulk_exams_${examClass}_${examName}`, records, countryCode);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-950 transition active:scale-95 cursor-pointer"
                  title="Download verified WhatsApp Desktop Bot (.vbs) - sends messages automatically with Enter dispatch"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Send Bulk WhatsApp (.vbs)</span>
                </button>

                <button
                  onClick={openBulkExamModal}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold text-xs border border-slate-700 transition active:scale-95 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Interactive Runner ({examResultsData.length})</span>
                </button>

                <button
                  onClick={openBulkExamModal}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
                  title="Generate Exam Results Announcement for Class WhatsApp Group"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                  <span>Class Group Notice</span>
                </button>
              </div>
            </div>
          )}

          {examResultsData.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center">
              <Award className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-white">No exam records found for this class</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Scores have not been entered yet for {examClass} in {examName}. You can enter marks in the "Exams & Reports" tab.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {examResultsData.map(({ student, exam, message, url, validPhone }) => {
                const percentage = Math.round(exam.percentage || (exam.totalObtained / (exam.totalMax || 1)) * 100);
                return (
                  <div
                    key={exam.id}
                    className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between transition shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-white text-sm">{student.name}</h4>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {student.classGrade} - Sec {student.section} • Roll: {student.rollNo}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-blue-400">
                            {exam.totalObtained} / {exam.totalMax} ({percentage}%)
                          </span>
                          <span className="block text-[11px] font-bold text-amber-400">
                            Grade: {exam.overallGrade}
                          </span>
                        </div>
                      </div>

                      {/* Phone Bar */}
                      <div className="mt-3 flex items-center justify-between bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-1.5 text-xs">
                        <span className="text-slate-400 flex items-center gap-1.5 font-mono">
                          <Phone className="w-3 h-3 text-slate-500" />
                          {student.guardianPhone || 'No phone'}
                        </span>
                        <span className="text-[10px] text-blue-400 font-mono">
                          +{countryCode} {validPhone.slice(countryCode.length)}
                        </span>
                      </div>

                      {/* Message preview */}
                      <div className="mt-3 bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-300 font-mono whitespace-pre-wrap line-clamp-3">
                        {message}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyToClipboard(message, `exam-${exam.id}`)}
                          className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition px-2 py-1 rounded hover:bg-slate-800"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedKey === `exam-${exam.id}` ? 'Copied!' : 'Copy Text'}</span>
                        </button>
                        {officialCardFeedback[`exam-${exam.id}`] && (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              officialCardFeedback[`exam-${exam.id}`].ok
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {officialCardFeedback[`exam-${exam.id}`].text}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {officialStatus?.connected && (
                          <button
                            type="button"
                            disabled={officialSendingId === `exam-${exam.id}`}
                            onClick={() =>
                              handleQuickOfficialSend(
                                `exam-${exam.id}`,
                                validPhone || student.guardianPhone,
                                message,
                                student.name
                              )
                            }
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                            title="Send instantly via Official WhatsApp Business Cloud API"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>
                              {officialSendingId === `exam-${exam.id}` ? 'Sending...' : 'Official API'}
                            </span>
                          </button>
                        )}

                        {smsStatus?.configured && (
                          <button
                            type="button"
                            disabled={smsSendingId === `exam-${exam.id}`}
                            onClick={() =>
                              handleQuickSmsSend(
                                `exam-${exam.id}`,
                                validPhone || student.guardianPhone,
                                message,
                                student.name
                              )
                            }
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                            title="Send Exam Marks via Bulk SMS API"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>
                              {smsSendingId === `exam-${exam.id}` ? 'Sending...' : 'Send SMS'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => safeOpenUrl(url, 'scholar_whatsapp_tab')}
                          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-950 transition active:scale-95 cursor-pointer"
                        >
                          <WhatsAppIcon className="w-4 h-4" />
                          <span>Share Marks on WhatsApp</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: CIRCULAR & CLASS BROADCAST                                       */}
      {/* ========================================================================= */}
      {activeTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Config & Template Editor */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-400" />
                <span>Notice / Circular Composer</span>
              </h3>

              {/* Target Audience */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Target Class
                  </label>
                  <select
                    value={broadcastTargetClass}
                    onChange={(e) => setBroadcastTargetClass(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ALL">All School (Every Grade)</option>
                    {classesList.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Section
                  </label>
                  <select
                    value={broadcastTargetSection}
                    onChange={(e) => setBroadcastTargetSection(e.target.value)}
                    disabled={broadcastTargetClass === 'ALL'}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 text-xs disabled:opacity-40 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ALL">All Sections</option>
                    {broadcastTargetClass !== 'ALL' &&
                      getSectionsForClass(broadcastTargetClass).map((s) => (
                        <option key={s} value={s}>
                          Section {s}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Quick Template Selector */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Ready-Made Templates
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyTemplate('holiday')}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                      broadcastTemplate === 'holiday'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Holiday Notice
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('ptm')}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                      broadcastTemplate === 'ptm'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    PTM Meeting
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('homework')}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                      broadcastTemplate === 'homework'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Homework
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('event')}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                      broadcastTemplate === 'event'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Sports & Events
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('custom')}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium border text-center transition ${
                      broadcastTemplate === 'custom'
                        ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Custom Notice
                  </button>
                </div>
              </div>

              {/* Title input */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Circular Title / Subject
                </label>
                <input
                  type="text"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Message Body */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Message Body
                </label>
                <textarea
                  rows={5}
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-3 text-xs focus:outline-none focus:border-emerald-500 leading-relaxed font-sans"
                />
              </div>
            </div>
          </div>

          {/* Right Recipients & Dispatch */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-white">
                  Recipients List ({broadcastAudience.length} Parents)
                </h4>
                <p className="text-xs text-slate-400">
                  {broadcastTargetClass === 'ALL' ? 'Entire School' : broadcastTargetClass}{' '}
                  {broadcastTargetSection !== 'ALL' && `(Sec ${broadcastTargetSection})`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const records = broadcastAudience.map((b) => ({
                      studentName: b.student.name,
                      phone: b.validPhone || b.student.guardianPhone,
                      message: b.message,
                    }));
                    downloadWhatsAppDesktopAppBot(`WhatsApp_Bulk_Broadcast_${broadcastTargetClass}`, records, countryCode);
                  }}
                  disabled={broadcastAudience.length === 0}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-950 disabled:opacity-40 transition active:scale-95 cursor-pointer"
                  title="Download verified WhatsApp Desktop Bot (.vbs) - sends messages automatically with Enter dispatch"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Send Bulk WhatsApp (.vbs)</span>
                </button>

                <button
                  onClick={openBulkBroadcastModal}
                  disabled={broadcastAudience.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-white text-xs font-bold border border-slate-700 disabled:opacity-40 transition active:scale-95 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Interactive Runner ({broadcastAudience.length})</span>
                </button>

                <button
                  onClick={() => copyAllPhones(broadcastAudience, 'broadcast-phones')}
                  disabled={broadcastAudience.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>
                    {copiedKey === 'broadcast-phones' ? 'Copied All Phones!' : 'Copy Numbers'}
                  </span>
                </button>
              </div>
            </div>

            <div className="max-h-[580px] overflow-y-auto space-y-2.5 pr-1">
              {broadcastAudience.map(({ student, message, url, validPhone }) => (
                <div
                  key={student.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-3 flex items-center justify-between gap-3 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-xs truncate">{student.name}</span>
                      <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                        {student.classGrade} - {student.section}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Parent: <span className="text-slate-300">{student.guardianName || 'Guardian'}</span> •{' '}
                      <span className="font-mono text-emerald-400/90">
                        {student.guardianPhone ? `+${countryCode} ${validPhone.slice(countryCode.length)}` : 'No Phone'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {officialCardFeedback[`bcast-${student.id}`] && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          officialCardFeedback[`bcast-${student.id}`].ok
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {officialCardFeedback[`bcast-${student.id}`].text}
                      </span>
                    )}

                    <button
                      onClick={() => copyToClipboard(message, `bcast-${student.id}`)}
                      title="Copy customized text for this parent"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {officialStatus?.connected && (
                      <button
                        type="button"
                        disabled={officialSendingId === `bcast-${student.id}`}
                        onClick={() =>
                          handleQuickOfficialSend(
                            `bcast-${student.id}`,
                            validPhone || student.guardianPhone,
                            message,
                            student.name
                          )
                        }
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-semibold transition active:scale-95 cursor-pointer"
                        title="Send via Official WhatsApp Business Cloud API"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>{officialSendingId === `bcast-${student.id}` ? '...' : 'API'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => safeOpenUrl(url, 'scholar_whatsapp_tab')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition active:scale-95 cursor-pointer"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: DIRECT 1-ON-1 CHAT                                                */}
      {/* ========================================================================= */}
      {activeTab === 'direct' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Quick Select Student */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-purple-400" />
                <span>Search & Select Student</span>
              </h3>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Type student name, admission or roll no..."
                  value={directSearch}
                  onChange={(e) => setDirectSearch(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="max-h-[380px] overflow-y-auto space-y-1.5 pr-1">
                {students
                  .filter((s) => {
                    if (!directSearch) return true;
                    const q = directSearch.toLowerCase();
                    return (
                      s.name.toLowerCase().includes(q) ||
                      s.admissionNo.toLowerCase().includes(q) ||
                      s.rollNo.includes(q) ||
                      s.guardianName.toLowerCase().includes(q)
                    );
                  })
                  .slice(0, 30)
                  .map((std) => (
                    <button
                      key={std.id}
                      type="button"
                      onClick={() => handleSelectStudentForDirect(std)}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between ${
                        directStudent?.id === std.id
                          ? 'bg-purple-500/20 border-purple-500/50 text-white'
                          : 'bg-slate-800/50 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-xs text-white">{std.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {std.classGrade} - {std.section} • Parent: {std.guardianName || 'Guardian'}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-purple-300">{std.guardianPhone}</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* Message Dispatcher */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-purple-400" />
                <span>Compose Direct Message</span>
              </h3>

              {directStudent && (
                <div className="bg-purple-950/40 border border-purple-500/30 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-purple-400">Selected Recipient</span>
                    <h4 className="text-xs font-bold text-white">
                      {directStudent.name} (Class {directStudent.classGrade} - {directStudent.section})
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Guardian: {directStudent.guardianName || 'Parent'}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setDirectStudent(null);
                      setDirectPhone('');
                    }}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Clear
                  </button>
                </div>
              )}

              {/* Phone Input */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Recipient Phone Number (with Country Code)
                </label>
                <div className="flex items-center gap-2">
                  <div className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-emerald-400 font-bold shrink-0">
                    +{countryCode}
                  </div>
                  <input
                    type="text"
                    placeholder="Enter 10-digit mobile or full international number..."
                    value={directPhone}
                    onChange={(e) => setDirectPhone(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>

              {/* Quick Template Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDirectMessage(
                      `Dear Parent,\nThis is a notification regarding your ward's academic progress at ${settings.name}. Please contact the class teacher at your convenience.\n\nThank you,\n${settings.name}`
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white border border-slate-700"
                >
                  Academic Progress
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDirectMessage(
                      `Dear Parent,\nKindly send your ward's pending passport size photograph and birth certificate copy for school office records.\n\nThank you,\n${settings.name}`
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white border border-slate-700"
                >
                  Document Request
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDirectMessage(
                      `Dear Parent,\nThis is to notify you that school buses will be delayed by 20 minutes today due to traffic congestion on the main road route. We apologize for the inconvenience.\n\nOffice, ${settings.name}`
                    )
                  }
                  className="px-2 py-1 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white border border-slate-700"
                >
                  Bus Delay Alert
                </button>
              </div>

              {/* Message text area */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Message Content
                </label>
                <textarea
                  rows={6}
                  value={directMessage}
                  onChange={(e) => setDirectMessage(e.target.value)}
                  placeholder="Type your message here..."
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-3 text-xs focus:outline-none focus:border-purple-500 leading-relaxed font-sans"
                />
              </div>

              {/* Action */}
              <div className="pt-2 space-y-2.5">
                {directOfficialResult && (
                  <div
                    className={`rounded-lg px-3 py-2 text-xs border ${
                      directOfficialResult.ok
                        ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {directOfficialResult.text}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => copyToClipboard(directMessage, 'direct-text')}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition px-2 py-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedKey === 'direct-text' ? 'Copied!' : 'Copy Text'}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {officialStatus?.connected && (
                      <button
                        type="button"
                        disabled={directOfficialSending}
                        onClick={async () => {
                          if (!directPhone.trim()) {
                            setDirectOfficialResult({
                              ok: false,
                              text: 'Please specify a recipient phone number.',
                            });
                            return;
                          }
                          setDirectOfficialSending(true);
                          setDirectOfficialResult(null);
                          const res = await sendOfficialWhatsAppMessage({
                            to: directPhone,
                            countryCode,
                            mode: 'text',
                            message: directMessage,
                            studentName: directStudent?.name || 'Direct Recipient',
                          });
                          setDirectOfficialSending(false);
                          setDirectOfficialResult(
                            res.success
                              ? {
                                  ok: true,
                                  text: `Sent via Official Meta Cloud API (ID: ${res.messageId || 'accepted'})`,
                                }
                              : {
                                  ok: false,
                                  text: res.error || 'Official API dispatch failed.',
                                }
                          );
                          const logs = await getOfficialWhatsAppLogs();
                          setOfficialLogs(logs);
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-teal-950 transition active:scale-95 cursor-pointer"
                      >
                        <Zap className="w-4 h-4" />
                        <span>{directOfficialSending ? 'Sending...' : 'Send via Official API'}</span>
                      </button>
                    )}

                    {smsStatus?.configured && (
                      <button
                        type="button"
                        disabled={directSmsSending}
                        onClick={async () => {
                          if (!directPhone.trim()) {
                            setDirectOfficialResult({
                              ok: false,
                              text: 'Please specify a recipient phone number.',
                            });
                            return;
                          }
                          setDirectSmsSending(true);
                          setDirectOfficialResult(null);
                          const res = await sendSmsMessage({
                            to: directPhone,
                            countryCode,
                            message: stripWhatsAppFormattingForSms(directMessage),
                            dltTemplateId: smsTestDltId.trim() || undefined,
                            studentName: directStudent?.name || 'Direct Recipient',
                          });
                          setDirectSmsSending(false);
                          setDirectOfficialResult(
                            res.success
                              ? {
                                  ok: true,
                                  text: `SMS sent via ${smsStatus.provider.toUpperCase()} (ID: ${res.messageId || 'sent'})`,
                                }
                              : {
                                  ok: false,
                                  text: res.error || 'SMS dispatch failed.',
                                }
                          );
                          const logs = await getSmsLogs();
                          setSmsLogs(logs);
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-sky-950 transition active:scale-95 cursor-pointer"
                      >
                        <Phone className="w-4 h-4" />
                        <span>{directSmsSending ? 'Sending SMS...' : 'Send via Bulk SMS'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!directPhone.trim()) {
                          setDirectOfficialResult({
                            ok: false,
                            text: 'Please specify a recipient phone number.',
                          });
                          return;
                        }
                        openWhatsAppChat(directPhone, directMessage, countryCode, 'scholar_whatsapp_tab', dispatchRoute);
                      }}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950 transition active:scale-95"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Open WhatsApp Web / Chat</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: OFFICIAL WHATSAPP BUSINESS CLOUD API (META GRAPH API)             */}
      {/* ========================================================================= */}
      {activeTab === 'official' && (
        <div className="space-y-6">
          {/* Connection Status Banner & Business Profile */}
          <div
            className={`rounded-2xl p-5 border shadow-sm ${
              officialStatus?.connected
                ? 'bg-gradient-to-r from-teal-950/60 via-slate-900 to-slate-900 border-teal-500/40'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                    officialStatus?.connected
                      ? 'bg-teal-500/20 border-teal-500/40 text-teal-300'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  }`}
                >
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white">
                      Official WhatsApp Business Cloud API
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        officialStatus?.connected
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {officialStatus?.connected
                        ? 'Connected to Meta Graph API'
                        : officialStatus?.configured
                        ? 'Verification Error'
                        : 'Server Configuration Required'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Send verified WhatsApp messages directly from ScholarDesk server-side with zero desktop scripts, official business sender badge, approved templates, and real-time Meta delivery receipts.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadOfficialDashboard}
                disabled={officialLoading}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-50 transition self-start cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${officialLoading ? 'animate-spin' : ''}`} />
                <span>{officialLoading ? 'Checking Meta...' : 'Refresh Status'}</span>
              </button>
            </div>

            {officialStatus?.connected && officialStatus.businessProfile ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Verified Business Name</span>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {officialStatus.businessProfile.verifiedName}
                  </p>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Sender Phone Number</span>
                  <p className="text-sm font-bold text-teal-300 font-mono mt-0.5">
                    {officialStatus.businessProfile.displayPhoneNumber}
                  </p>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Quality Rating</span>
                  <p className="text-sm font-bold text-emerald-300 mt-0.5">
                    {officialStatus.businessProfile.qualityRating} ({officialStatus.apiVersion || 'v21.0'})
                  </p>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Webhook Callback URL</span>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[11px] font-mono text-slate-300 truncate">
                      {officialStatus.webhookUrl || '/api/whatsapp/official/webhook'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          officialStatus.webhookUrl || `${window.location.origin}/api/whatsapp/official/webhook`,
                          'webhook-url'
                        )
                      }
                      className="text-xs text-teal-400 hover:text-teal-300 shrink-0"
                    >
                      {copiedKey === 'webhook-url' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
                {officialStatus?.error && (
                  <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-3 text-xs text-rose-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Connection Notice: </span>
                      <span>{officialStatus.error}</span>
                    </div>
                  </div>
                )}

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4 text-teal-400" />
                    <span>Server Environment Setup Checklist (Zero UI Keys Required)</span>
                  </h4>
                  <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside">
                    <li>
                      Create an app in <span className="font-semibold text-white">Meta for Developers</span> and add the <span className="font-semibold text-teal-300">WhatsApp</span> product.
                    </li>
                    <li>
                      Add these server environment variables in your deployment Secrets or <code className="text-teal-300">.env</code> file (kept strictly server-side for security):
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                          <span className="text-teal-300">WHATSAPP_ACCESS_TOKEN</span>
                          <span className="text-slate-500 block">Permanent System User Token</span>
                        </div>
                        <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                          <span className="text-teal-300">WHATSAPP_PHONE_NUMBER_ID</span>
                          <span className="text-slate-500 block">Meta WhatsApp Phone Number ID</span>
                        </div>
                        <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                          <span className="text-teal-300">WHATSAPP_WABA_ID</span>
                          <span className="text-slate-500 block">WhatsApp Business Account ID (for templates)</span>
                        </div>
                        <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                          <span className="text-teal-300">WHATSAPP_WEBHOOK_VERIFY_TOKEN</span>
                          <span className="text-slate-500 block">Webhook verification secret (for receipts)</span>
                        </div>
                      </div>
                    </li>
                    <li>
                      In Meta App Dashboard &rarr; WhatsApp &rarr; Configuration, set the Callback URL to{' '}
                      <code className="text-teal-300 font-mono">
                        {officialStatus?.webhookUrl || `${window.location.origin}/api/whatsapp/official/webhook`}
                      </code>{' '}
                      and subscribe to <code className="text-slate-200">messages</code> to receive live delivery/read receipts.
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {/* Desktop Application Connection URL (Non-Secret Endpoint Only) */}
            <div className="mt-4 pt-4 border-t border-slate-800/80 bg-slate-950/60 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-teal-400" />
                    <span>Desktop App &rarr; Backend Server Connection URL</span>
                    {isDesktopFileOrigin() && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                        Running Standalone Desktop (file://)
                      </span>
                    )}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    If you run ScholarDesk from <code className="text-slate-300">ScholarDesk.exe</code> or the offline HTML desktop package, point it to your local (<code className="text-teal-300">http://localhost:3000</code>) or hosted ScholarDesk server where your Meta secrets live. Leave empty when using the web app directly.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={officialServerUrl}
                  onChange={(e) => setOfficialServerUrl(e.target.value)}
                  placeholder="Optional: https://your-scholardesk-server.com or http://localhost:3000"
                  className="flex-1 min-w-[240px] bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={() => handleSaveOfficialServerUrl()}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {serverUrlSavedBadge ? 'Saved!' : 'Save & Connect'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveOfficialServerUrl('http://localhost:3000')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition cursor-pointer"
                >
                  Use Localhost :3000
                </button>
                {officialServerUrl && (
                  <button
                    type="button"
                    onClick={() => handleSaveOfficialServerUrl('')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs border border-slate-700 transition cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Test Official WhatsApp Message Panel */}
            <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-teal-400" />
                  <span>Send Test Official Message</span>
                </h4>
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTestMode('template')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition ${
                      testMode === 'template' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Approved Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestMode('text')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition ${
                      testMode === 'text' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Free-Form Text
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Recipient Phone Number
                </label>
                <div className="flex items-center gap-2">
                  <span className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-teal-300 font-bold">
                    +{countryCode}
                  </span>
                  <input
                    type="text"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="Enter 10-digit parent mobile or full E.164..."
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {testMode === 'template' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Template Name
                    </label>
                    {officialTemplates.length > 0 ? (
                      <select
                        value={testTemplateName}
                        onChange={(e) => {
                          const name = e.target.value;
                          setTestTemplateName(name);
                          const matched = officialTemplates.find((t) => t.name === name);
                          if (matched?.language) setTestTemplateLang(matched.language);
                        }}
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-teal-500"
                      >
                        {officialTemplates.map((tpl) => (
                          <option key={`${tpl.name}-${tpl.language}`} value={tpl.name}>
                            {tpl.name} ({tpl.status} • {tpl.language})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={testTemplateName}
                        onChange={(e) => setTestTemplateName(e.target.value)}
                        placeholder="hello_world"
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Language
                    </label>
                    <input
                      type="text"
                      value={testTemplateLang}
                      onChange={(e) => setTestTemplateLang(e.target.value)}
                      placeholder="en_US"
                      className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Message Body (24h Customer Service Window)
                  </label>
                  <textarea
                    rows={4}
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-3 text-xs focus:outline-none focus:border-teal-500"
                  />
                </div>
              )}

              {testResult && (
                <div
                  className={`rounded-xl p-3 text-xs border ${
                    testResult.ok
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                  }`}
                >
                  {testResult.text}
                </div>
              )}

              <button
                type="button"
                onClick={handleSendTestOfficial}
                disabled={testSending || !officialStatus?.connected}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>
                  {testSending
                    ? 'Dispatching via Meta Graph API...'
                    : officialStatus?.connected
                    ? 'Send Official Test Message'
                    : 'Configure Server Secrets to Enable Sending'}
                </span>
              </button>
            </div>

            {/* Approved & Submitted Meta Templates */}
            <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-400" />
                  <span>Meta Message Templates ({officialTemplates.length})</span>
                </h4>
                <button
                  type="button"
                  onClick={async () => {
                    const tplRes = await getOfficialWhatsAppTemplates();
                    if (tplRes.success) setOfficialTemplates(tplRes.templates);
                  }}
                  disabled={!officialStatus?.connected}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Sync Status</span>
                </button>
              </div>

              {officialTemplates.length === 0 ? (
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
                  {officialStatus?.connected
                    ? 'No message templates returned yet. Ensure WHATSAPP_WABA_ID is configured on the server, or submit your first template below!'
                    : 'Connect WHATSAPP_ACCESS_TOKEN and WHATSAPP_WABA_ID on your server to create, submit, and sync Meta templates directly here.'}
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                  {officialTemplates.map((tpl) => {
                    const bodyPreview =
                      tpl.components?.find((c) => c.type === 'BODY')?.text || 'No text body preview';
                    return (
                      <div
                        key={`${tpl.name}-${tpl.language}`}
                        className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-white truncate">{tpl.name}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                              {tpl.category}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono">
                              {tpl.language}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                tpl.status === 'APPROVED'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : tpl.status === 'REJECTED'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {tpl.status}
                            </span>
                            <button
                              type="button"
                              disabled={tplDeletingName === tpl.name}
                              onClick={() => handleDeleteMetaTemplate(tpl.name)}
                              title="Delete template from Meta"
                              className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-300 transition disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{bodyPreview}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Create & Submit New Template for Meta Approval Inside Software */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-teal-400" />
                  <span>Create & Submit Template for Meta Approval (In-App)</span>
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Submit new WhatsApp Business templates directly to Meta for review without leaving ScholarDesk. Use <code className="text-teal-300">UTILITY</code> for faster approval of school notices.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">School Presets:</span>
                <button
                  type="button"
                  onClick={() => applySchoolMetaPreset('absentee')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium border border-slate-700 cursor-pointer"
                >
                  Absentee Alert
                </button>
                <button
                  type="button"
                  onClick={() => applySchoolMetaPreset('fee')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium border border-slate-700 cursor-pointer"
                >
                  Fee Reminder
                </button>
                <button
                  type="button"
                  onClick={() => applySchoolMetaPreset('exam')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium border border-slate-700 cursor-pointer"
                >
                  Exam Result
                </button>
                <button
                  type="button"
                  onClick={() => applySchoolMetaPreset('circular')}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium border border-slate-700 cursor-pointer"
                >
                  Circular
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Template Name (lowercase & _)
                </label>
                <input
                  type="text"
                  value={tplName}
                  onChange={(e) =>
                    setTplName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))
                  }
                  placeholder="student_absentee_alert"
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Meta Category
                </label>
                <select
                  value={tplCategory}
                  onChange={(e) =>
                    setTplCategory(e.target.value as 'UTILITY' | 'MARKETING' | 'AUTHENTICATION')
                  }
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-teal-500"
                >
                  <option value="UTILITY">UTILITY (School Alerts, Fees, Exams)</option>
                  <option value="MARKETING">MARKETING (Events & Announcements)</option>
                  <option value="AUTHENTICATION">AUTHENTICATION (OTP / Codes)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Language Code
                </label>
                <select
                  value={tplLanguage}
                  onChange={(e) => setTplLanguage(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-teal-500"
                >
                  <option value="en_US">en_US (English US)</option>
                  <option value="en">en (English)</option>
                  <option value="en_GB">en_GB (English UK)</option>
                  <option value="hi">hi (Hindi)</option>
                  <option value="te">te (Telugu)</option>
                  <option value="ta">ta (Tamil)</option>
                  <option value="mr">mr (Marathi)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Header Text (Optional)
                </label>
                <input
                  type="text"
                  value={tplHeader}
                  onChange={(e) => setTplHeader(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Student Absentee Notice"
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Footer Text (Optional)
                </label>
                <input
                  type="text"
                  value={tplFooter}
                  onChange={(e) => setTplFooter(e.target.value)}
                  maxLength={60}
                  placeholder="School Office"
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Message Body (Use {'{{1}}'}, {'{{2}}'}, {'{{3}}'} for student/parent variables)
              </label>
              <textarea
                rows={3}
                value={tplBody}
                onChange={(e) => setTplBody(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-3 text-xs focus:outline-none focus:border-teal-500"
              />
            </div>

            {detectedTplVarCount > 0 && (
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2">
                <span className="block text-[11px] font-bold text-slate-300">
                  Sample Example Values Required by Meta Review ({detectedTplVarCount} variables detected):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {Array.from({ length: detectedTplVarCount }, (_, idx) => (
                    <div key={idx}>
                      <label className="block text-[10px] font-mono text-teal-300 mb-1">
                        {'{{'}{idx + 1}{'}}'} Sample
                      </label>
                      <input
                        type="text"
                        value={tplSamples[idx] || ''}
                        onChange={(e) => {
                          const next = [...tplSamples];
                          next[idx] = e.target.value;
                          setTplSamples(next);
                        }}
                        placeholder={`Example for {{${idx + 1}}}`}
                        className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tplSubmitResult && (
              <div
                className={`rounded-xl p-3 text-xs border ${
                  tplSubmitResult.ok
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                }`}
              >
                {tplSubmitResult.text}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmitTemplateForApproval}
                disabled={tplSubmitting || !officialStatus?.connected}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {tplSubmitting
                    ? 'Submitting to Meta...'
                    : officialStatus?.connected
                    ? 'Submit Template to Meta for Approval'
                    : 'Connect Server & WABA ID to Submit'}
                </span>
              </button>
            </div>
          </div>

          {/* Live Delivery Receipts & Webhook Logs */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-400" />
                  <span>Live Delivery Receipts & Webhook Activity</span>
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tracks Official API dispatches and Meta webhook updates (sent, delivered, read, failed, and parent replies).
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const logs = await getOfficialWhatsAppLogs();
                  setOfficialLogs(logs);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Logs</span>
              </button>
            </div>

            {officialLogs.length === 0 ? (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
                No Official WhatsApp API activity recorded in this session yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">Time</th>
                      <th className="py-2 pr-3">Recipient</th>
                      <th className="py-2 pr-3">Student / Context</th>
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Preview / Message ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {officialLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/30">
                        <td className="py-2.5 pr-3 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-teal-300 whitespace-nowrap">
                          +{log.to}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-200">
                          {log.studentName || '-'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300 uppercase text-[10px] font-semibold">
                          {log.mode === 'template' ? `tpl:${log.templateName || 'template'}` : log.mode}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              log.status === 'read' || log.status === 'delivered'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : log.status === 'failed'
                                ? 'bg-rose-500/20 text-rose-300'
                                : log.status === 'received'
                                ? 'bg-purple-500/20 text-purple-300'
                                : 'bg-teal-500/20 text-teal-300'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-slate-300 max-w-md">
                          <div className="truncate">{log.preview}</div>
                          {log.error && (
                            <div className="text-[10px] text-rose-400 truncate">{log.error}</div>
                          )}
                          {log.messageId && (
                            <div className="text-[10px] text-slate-500 font-mono truncate">
                              {log.messageId}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: BULK SMS GATEWAY API (FAST2SMS / MSG91 / TEXTLOCAL / TWILIO)      */}
      {/* ========================================================================= */}
      {activeTab === 'sms' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-5 md:p-6 shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                    smsStatus?.configured
                      ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  }`}
                >
                  <Phone className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white">Bulk SMS Gateway API</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        smsStatus?.configured
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {smsStatus?.configured
                        ? `Connected (${smsStatus.provider.toUpperCase()})`
                        : 'Server Configuration Required'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Send bulk SMS alerts for absentees, fee dues, exam marks, and circulars directly through your Cloud Run server without exposing SMS API keys in the browser.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadSmsDashboard}
                disabled={smsLoading}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-50 transition self-start cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${smsLoading ? 'animate-spin' : ''}`} />
                <span>{smsLoading ? 'Checking SMS...' : 'Refresh Status'}</span>
              </button>
            </div>

            {smsStatus?.configured ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-800">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Active SMS Provider</span>
                  <p className="text-sm font-bold text-white uppercase mt-0.5">{smsStatus.provider}</p>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Sender ID & Route</span>
                  <p className="text-sm font-bold text-sky-300 font-mono mt-0.5">
                    {smsStatus.senderId || 'Default'} ({(smsStatus.route || 'q').toUpperCase()})
                  </p>
                </div>
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400">DLT Template Config</span>
                  <p className="text-sm font-bold text-emerald-300 mt-0.5">
                    {smsStatus.dltConfigured ? `Default: ${smsStatus.defaultDltTemplateId}` : 'Optional / Per-Batch'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
                {smsStatus?.error && (
                  <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-3 text-xs text-rose-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{smsStatus.error}</span>
                  </div>
                )}

                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4 text-sky-400" />
                    <span>Cloud Run Environment Setup (Server-Side Only)</span>
                  </h4>
                  <p className="text-xs text-slate-300">
                    Add these variables in Google Cloud Run &rarr; <strong className="text-white">scholardesk</strong> &rarr; Edit &amp; deploy new revision &rarr; Variables &amp; Secrets:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="text-sky-300">SMS_PROVIDER</span>
                      <span className="text-slate-500 block">fast2sms | msg91 | textlocal | twilio | custom</span>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="text-sky-300">SMS_API_KEY</span>
                      <span className="text-slate-500 block">Your SMS provider API / Auth key</span>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="text-sky-300">SMS_SENDER_ID</span>
                      <span className="text-slate-500 block">6-char DLT Sender ID (e.g. SCHDSK)</span>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="text-sky-300">SMS_ROUTE</span>
                      <span className="text-slate-500 block">q (Quick) or dlt (DLT Approved)</span>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="text-sky-300">SMS_DLT_TE_ID</span>
                      <span className="text-slate-500 block">Optional DLT / MSG91 Flow Template ID</span>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px]">
                      <span className="text-sky-300">SMS_API_URL</span>
                      <span className="text-slate-500 block">Required only if SMS_PROVIDER=custom</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Test Single SMS Panel */}
            <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-sky-400" />
                <span>Send Test SMS</span>
              </h4>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Recipient Mobile Number
                </label>
                <div className="flex items-center gap-2">
                  <span className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-sky-300 font-bold">
                    +{countryCode}
                  </span>
                  <input
                    type="text"
                    value={smsTestPhone}
                    onChange={(e) => setSmsTestPhone(e.target.value)}
                    placeholder="Enter 10-digit parent mobile..."
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  DLT Template / Flow ID (Optional)
                </label>
                <input
                  type="text"
                  value={smsTestDltId}
                  onChange={(e) => setSmsTestDltId(e.target.value)}
                  placeholder="Optional for Quick SMS; required for MSG91/DLT"
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    SMS Text Body
                  </label>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {(() => {
                      const info = countSmsSegments(smsTestMessage);
                      return `${info.chars} chars · ${info.segments} SMS${info.isUnicode ? ' (Unicode)' : ''}`;
                    })()}
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={smsTestMessage}
                  onChange={(e) => setSmsTestMessage(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-3 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              {smsTestResult && (
                <div
                  className={`rounded-xl p-3 text-xs border ${
                    smsTestResult.ok
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                  }`}
                >
                  {smsTestResult.text}
                </div>
              )}

              <button
                type="button"
                onClick={handleSendTestSms}
                disabled={smsTestSending || !smsStatus?.configured}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {smsTestSending
                    ? 'Sending Test SMS...'
                    : smsStatus?.configured
                    ? 'Send Test SMS'
                    : 'Configure SMS Variables on Server First'}
                </span>
              </button>
            </div>

            {/* Bulk SMS Dispatch Logs Table */}
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-sky-400" />
                    <span>Bulk SMS Dispatch Logs</span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tracks all single and bulk SMS dispatches sent from Attendance, Fees, Exams, and Direct tabs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const logs = await getSmsLogs();
                    setSmsLogs(logs);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Logs</span>
                </button>
              </div>

              {smsLogs.length === 0 ? (
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">
                  No Bulk SMS dispatches recorded in this session yet.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                      <tr>
                        <th className="py-2 pr-3">Time</th>
                        <th className="py-2 pr-3">Recipient</th>
                        <th className="py-2 pr-3">Student</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Message / Request ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {smsLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-800/30">
                          <td className="py-2.5 pr-3 text-slate-400 whitespace-nowrap font-mono text-[11px] tabular-nums">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-sky-300 whitespace-nowrap tabular-nums">
                            +{log.to}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-200">{log.studentName || '-'}</td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                log.status === 'sent' || log.status === 'accepted'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {log.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-slate-300 max-w-xs">
                            <div className="truncate">{log.preview}</div>
                            {log.error && <div className="text-[10px] text-rose-400 truncate">{log.error}</div>}
                            {log.messageId && (
                              <div className="text-[10px] text-slate-500 font-mono truncate">{log.messageId}</div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Class-Wise Bulk WhatsApp Dispatcher Modal */}
      <BulkWhatsAppDispatcherModal
        isOpen={bulkModalState.isOpen}
        onClose={closeBulkModal}
        title={bulkModalState.title}
        category={bulkModalState.category}
        className={bulkModalState.className}
        recipients={bulkModalState.recipients}
        countryCode={countryCode}
        groupDigestMessage={bulkModalState.groupDigestMessage}
        settings={settings}
      />
    </div>
  );
};
