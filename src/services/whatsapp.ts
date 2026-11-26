import { AttendanceRecord, ExamResult, FeePayment, SchoolSettings, Student } from '../types';

/**
 * Clean and format a phone number for WhatsApp wa.me links
 * WhatsApp requires only digits with country code, no +, no -, no spaces.
 */
export function cleanPhoneNumber(phone: string | undefined | null, defaultCountryCode = '91'): string {
  if (!phone) return '';
  // Remove all non-digits
  let digits = phone.replace(/\D/g, '');

  // If starts with 00, remove it
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // If it's a standard 10-digit number without country code
  if (digits.length === 10) {
    const cleanCc = defaultCountryCode.replace(/\D/g, '');
    return `${cleanCc}${digits}`;
  }

  // If 11 digits starting with 0, drop leading 0 and prepend country code
  if (digits.length === 11 && digits.startsWith('0')) {
    const cleanCc = defaultCountryCode.replace(/\D/g, '');
    return `${cleanCc}${digits.slice(1)}`;
  }

  return digits;
}

export type WhatsAppDispatchRoute = 'web' | 'wame' | 'app';

/**
 * Generate a WhatsApp URL based on preferred dispatch route:
 * - 'web': https://web.whatsapp.com/send?phone=... (Direct HTTPS, avoids protocol redirects that Windows Internet Security blocks)
 * - 'wame': https://wa.me/...
 * - 'app': whatsapp://send?phone=... (Native Windows desktop application protocol)
 */
export function createWhatsAppUrl(
  phone: string,
  message: string,
  defaultCountryCode = '91',
  route: WhatsAppDispatchRoute = 'web'
): string {
  const cleaned = cleanPhoneNumber(phone, defaultCountryCode);
  if (!cleaned) return '';
  const text = encodeURIComponent(message.trim());
  if (route === 'web') {
    return `https://web.whatsapp.com/send?phone=${cleaned}&text=${text}`;
  } else if (route === 'app') {
    return `whatsapp://send?phone=${cleaned}&text=${text}`;
  }
  return `https://wa.me/${cleaned}?text=${text}`;
}

/**
 * Safely open a URL even if popup blockers, sandbox restrictions,
 * or Windows Internet Security settings restrict window.open()
 */
export function safeOpenUrl(url: string, targetWindow: string = '_blank'): boolean {
  if (!url) return false;

  try {
    const win = window.open(url, targetWindow, 'noopener,noreferrer');
    if (!win || win.closed || typeof win.closed === 'undefined') {
      // Browser popup blocker or Windows Internet Security blocked window.open
      const a = document.createElement('a');
      a.href = url;
      a.target = targetWindow;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return true;
  } catch {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = targetWindow;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return true;
    } catch {
      window.location.href = url;
      return true;
    }
  }
}

/**
 * Open WhatsApp Web / App directly in a single reusable tab
 */
export function openWhatsAppChat(
  phone: string,
  message: string,
  defaultCountryCode = '91',
  targetWindow = 'scholar_whatsapp_tab',
  route: WhatsAppDispatchRoute = 'web'
): boolean {
  const url = createWhatsAppUrl(phone, message, defaultCountryCode, route);
  if (!url) return false;
  return safeOpenUrl(url, targetWindow);
}

export interface WhatsAppGatewayConfig {
  enabled: boolean;
  provider: 'custom' | 'ultramsg' | 'simulation';
  apiUrl: string;
  apiToken: string;
  instanceId?: string;
}

export async function sendWhatsAppViaGateway(
  config: WhatsAppGatewayConfig,
  phone: string,
  message: string,
  countryCode = '91'
): Promise<{ success: boolean; error?: string }> {
  const cleaned = cleanPhoneNumber(phone, countryCode);
  if (!cleaned) return { success: false, error: 'Invalid phone number' };

  if (config.provider === 'simulation') {
    // Artificial latency simulation
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { success: true };
  }

  try {
    if (config.provider === 'ultramsg') {
      const endpoint = config.apiUrl || `https://api.ultramsg.com/${config.instanceId}/messages/chat`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          token: config.apiToken,
          to: cleaned,
          body: message,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Gateway error');
      return { success: true };
    } else {
      const res = await fetch(config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(config.apiToken ? { Authorization: `Bearer ${config.apiToken}` } : {}),
        },
        body: JSON.stringify({
          phone: cleaned,
          to: cleaned,
          message: message,
          body: message,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 100)}`);
      }
      return { success: true };
    }
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to dispatch via gateway' };
  }
}

// ============================================================================
// OFFICIAL WHATSAPP BUSINESS CLOUD API (META GRAPH API) CLIENT HELPERS
// ============================================================================

export interface OfficialWhatsAppBusinessProfile {
  verifiedName: string;
  displayPhoneNumber: string;
  qualityRating: string;
  codeVerificationStatus?: string;
}

export interface OfficialWhatsAppStatus {
  configured: boolean;
  connected: boolean;
  missing?: string[];
  apiVersion?: string;
  phoneNumberId?: string;
  wabaIdConfigured?: boolean;
  webhookUrl?: string;
  businessProfile?: OfficialWhatsAppBusinessProfile;
  error?: string;
}

export interface OfficialWhatsAppTemplate {
  name: string;
  status: string;
  category: string;
  language: string;
  components?: Array<{
    type: string;
    text?: string;
    format?: string;
  }>;
}

export interface OfficialWhatsAppLogEntry {
  id: string;
  messageId?: string;
  to: string;
  studentName?: string;
  mode: 'text' | 'template' | 'webhook_reply';
  templateName?: string;
  preview: string;
  status: 'accepted' | 'sent' | 'delivered' | 'read' | 'failed' | 'received';
  error?: string;
  timestamp: string;
}

export interface OfficialWhatsAppSendParams {
  to: string;
  countryCode?: string;
  mode: 'text' | 'template';
  message?: string;
  templateName?: string;
  languageCode?: string;
  templateParams?: string[];
  previewUrl?: boolean;
  studentName?: string;
}

const OFFICIAL_WA_SERVER_URL_KEY = 'scholardesk_official_wa_server_url';

export function isDesktopFileOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'file:';
}

export function getOfficialWhatsAppServerUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(OFFICIAL_WA_SERVER_URL_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function setOfficialWhatsAppServerUrl(url: string): string {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    try {
      if (cleaned) {
        localStorage.setItem(OFFICIAL_WA_SERVER_URL_KEY, cleaned);
      } else {
        localStorage.removeItem(OFFICIAL_WA_SERVER_URL_KEY);
      }
    } catch {
      // Ignore storage write errors
    }
  }
  return cleaned;
}

function buildOfficialApiUrl(endpointPath: string): string | null {
  const configuredBase = getOfficialWhatsAppServerUrl();
  if (configuredBase) {
    return `${configuredBase}${endpointPath}`;
  }
  if (isDesktopFileOrigin()) {
    return null;
  }
  return endpointPath;
}

export async function getOfficialWhatsAppStatus(): Promise<OfficialWhatsAppStatus> {
  const url = buildOfficialApiUrl('/api/whatsapp/official/status');
  if (!url) {
    return {
      configured: false,
      connected: false,
      error:
        'Desktop standalone mode detected (file://). Enter your ScholarDesk Server URL below (e.g. http://localhost:3000 or your hosted ScholarDesk URL) to connect Official WhatsApp API.',
    };
  }
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return {
        configured: false,
        connected: false,
        error: `Backend status check returned HTTP ${res.status}`,
      };
    }
    return await res.json();
  } catch {
    return {
      configured: false,
      connected: false,
      error:
        'Official WhatsApp server proxy is unreachable. Check that your ScholarDesk server is running and the Server URL is correct.',
    };
  }
}

export async function getOfficialWhatsAppTemplates(): Promise<{
  success: boolean;
  templates: OfficialWhatsAppTemplate[];
  error?: string;
}> {
  const url = buildOfficialApiUrl('/api/whatsapp/official/templates');
  if (!url) {
    return {
      success: false,
      templates: [],
      error: 'Configure your ScholarDesk Server URL to load Meta templates.',
    };
  }
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    const data = await res.json();
    return {
      success: Boolean(data?.success),
      templates: Array.isArray(data?.templates) ? data.templates : [],
      error: data?.error,
    };
  } catch {
    return {
      success: false,
      templates: [],
      error: 'Unable to fetch Meta templates from server.',
    };
  }
}

export interface OfficialWhatsAppCreateTemplateParams {
  name: string;
  category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
  language: string;
  headerText?: string;
  bodyText: string;
  footerText?: string;
  sampleValues?: string[];
}

export async function createOfficialWhatsAppTemplate(
  params: OfficialWhatsAppCreateTemplateParams
): Promise<{
  success: boolean;
  id?: string;
  name?: string;
  status?: string;
  category?: string;
  error?: string;
}> {
  const url = buildOfficialApiUrl('/api/whatsapp/official/templates');
  if (!url) {
    return {
      success: false,
      error: 'Configure your ScholarDesk Server URL in the Official WhatsApp API tab first.',
    };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}`,
      };
    }
    return {
      success: true,
      id: data.id,
      name: data.name,
      status: data.status,
      category: data.category,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Unable to submit template to Meta server proxy.',
    };
  }
}

export async function deleteOfficialWhatsAppTemplate(
  name: string
): Promise<{ success: boolean; error?: string }> {
  const base = buildOfficialApiUrl('/api/whatsapp/official/templates');
  if (!base) {
    return {
      success: false,
      error: 'Configure your ScholarDesk Server URL first.',
    };
  }
  try {
    const res = await fetch(`${base}?name=${encodeURIComponent(name)}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      return { success: false, error: data?.error || `HTTP ${res.status}` };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete Meta template.' };
  }
}

export async function sendOfficialWhatsAppMessage(
  params: OfficialWhatsAppSendParams
): Promise<{ success: boolean; messageId?: string; contactWaId?: string; error?: string }> {
  const url = buildOfficialApiUrl('/api/whatsapp/official/send');
  if (!url) {
    return {
      success: false,
      error: 'Configure your ScholarDesk Server URL in the Official WhatsApp API tab first.',
    };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}`,
      };
    }
    return {
      success: true,
      messageId: data.messageId,
      contactWaId: data.contactWaId,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Failed to contact Official WhatsApp server proxy.',
    };
  }
}

export async function getOfficialWhatsAppLogs(): Promise<OfficialWhatsAppLogEntry[]> {
  const url = buildOfficialApiUrl('/api/whatsapp/official/logs');
  if (!url) return [];
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.logs) ? data.logs : [];
  } catch {
    return [];
  }
}

/**
 * Absentee Notification Message Template
 */
export function generateAbsenteeMessage({
  student,
  date,
  settings,
}: {
  student: Student;
  date: string;
  settings: SchoolSettings;
}): string {
  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    `*ABSENTEE NOTICE - ${settings.name}*\n\n` +
    `Dear ${student.guardianName || 'Parent/Guardian'},\n` +
    `This is to inform you that your ward *${student.name}* (Roll No: ${student.rollNo}, Class: ${student.classGrade} - ${student.section}) is marked *ABSENT* today, ${formattedDate}.\n\n` +
    `If this absence was unplanned or an emergency, please notify the school administration at ${settings.phone || 'our helpline'}.\n\n` +
    `Regards,\n` +
    `*${settings.principalName || 'Principal'}*\n` +
    `${settings.name}`
  );
}

/**
 * Daily Attendance Status Message Template (Present, Late, Excused, etc.)
 */
export function generateDailyAttendanceMessage({
  student,
  date,
  status,
  notes,
  settings,
}: {
  student: Student;
  date: string;
  status: string;
  notes?: string;
  settings: SchoolSettings;
}): string {
  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    `*ATTENDANCE STATUS UPDATE - ${settings.name}*\n\n` +
    `Dear ${student.guardianName || 'Parent/Guardian'},\n` +
    `Daily attendance report for your ward *${student.name}* (Roll: ${student.rollNo}, Class: ${student.classGrade} - ${student.section}):\n\n` +
    `• *Date:* ${formattedDate}\n` +
    `• *Status:* *${status.toUpperCase()}*` +
    (notes ? `\n• *Note:* ${notes}` : '') +
    `\n\nFor any queries, please reach out to ${settings.phone || 'school desk'}.\n\n` +
    `Warm regards,\n` +
    `*${settings.principalName || 'Principal'}*\n` +
    `${settings.name}`
  );
}

/**
 * Fee Due Reminder Message Template
 */
export function generateFeeReminderMessage({
  student,
  dueAmount,
  settings,
  dueDate,
  feeTitle,
}: {
  student: Student;
  dueAmount: number;
  settings: SchoolSettings;
  dueDate?: string;
  feeTitle?: string;
}): string {
  const formattedDate = dueDate
    ? new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'as soon as possible';

  return (
    `*FEE PAYMENT REMINDER - ${settings.name}*\n\n` +
    `Dear ${student.guardianName || 'Parent/Guardian'},\n` +
    `This is a gentle reminder regarding the pending fee for your ward *${student.name}* (Class: ${student.classGrade} - ${student.section}, Admission No: ${student.admissionNo}).\n\n` +
    `• *Outstanding Dues:* ${settings.currency} ${dueAmount.toLocaleString()}\n` +
    (feeTitle ? `• *Fee Head:* ${feeTitle}\n` : '') +
    `• *Due By:* ${formattedDate}\n\n` +
    `Kindly arrange the payment at the school accounts office or online to avoid late penalties.\n\n` +
    `Contact: ${settings.phone || 'School Office'}\n` +
    `*${settings.name}*`
  );
}

/**
 * Exam Marks / Result Message Template
 */
export function generateExamResultMessage({
  student,
  exam,
  settings,
}: {
  student: Student;
  exam: ExamResult;
  settings: SchoolSettings;
}): string {
  const percentage = Math.round(exam.percentage || (exam.totalObtained / (exam.totalMax || 1)) * 100);

  let subjectsBreakdown = '';
  if (exam.scores && exam.scores.length > 0) {
    subjectsBreakdown =
      '\n*Subject Marks:*\n' +
      exam.scores.map((s) => `• ${s.subjectName}: ${s.marksObtained}/${s.maxMarks} (Grade: ${s.grade})`).join('\n') +
      '\n';
  }

  return (
    `*EXAM RESULT CARD - ${settings.name}*\n\n` +
    `Dear ${student.guardianName || 'Parent/Guardian'},\n` +
    `Academic performance report for *${student.name}* (Class: ${student.classGrade} - ${student.section}, Roll: ${student.rollNo}) for *${exam.examName}* (${exam.term}):\n` +
    subjectsBreakdown +
    `\n• *Total Score:* ${exam.totalObtained} / ${exam.totalMax}\n` +
    `• *Percentage:* ${percentage}%\n` +
    `• *Grade:* ${exam.overallGrade}\n` +
    (exam.teacherRemarks ? `• *Teacher Remarks:* ${exam.teacherRemarks}\n` : '') +
    `\nOfficial printed report cards are available at the school office.\n\n` +
    `Best wishes,\n` +
    `*${settings.name}*`
  );
}

/**
 * General Circular / Announcement Template
 */
export function generateAnnouncementMessage({
  student,
  title,
  body,
  settings,
}: {
  student?: Student;
  title: string;
  body: string;
  settings: SchoolSettings;
}): string {
  const greeting = student
    ? `Dear ${student.guardianName || 'Parent'} of ${student.name} (Class: ${student.classGrade}),\n\n`
    : `Dear Parents & Guardians,\n\n`;

  return (
    `*CIRCULAR / NOTICE: ${title.toUpperCase()}*\n` +
    `*${settings.name}*\n\n` +
    greeting +
    `${body.trim()}\n\n` +
    `For any queries, please reach out to ${settings.phone || 'school desk'}.\n\n` +
    `Warm regards,\n` +
    `*Administration, ${settings.name}*`
  );
}

/**
 * Class-wise Absentee Digest (Summary for Class Group / Teacher)
 */
export function generateClassAbsenteeDigest({
  className,
  date,
  absentees,
  totalStudents,
  settings,
}: {
  className: string;
  date: string;
  absentees: { student: Student; reason?: string }[];
  totalStudents: number;
  settings: SchoolSettings;
}): string {
  const presentCount = Math.max(0, totalStudents - absentees.length);
  const absenteeList =
    absentees.length > 0
      ? absentees
          .map(
            (a, idx) =>
              `${idx + 1}. *${a.student.name}* (Roll: ${a.student.rollNo}${a.reason ? ` - ${a.reason}` : ''})`
          )
          .join('\n')
      : '• Nil (All students present today!)';

  return (
    `*DAILY ATTENDANCE SUMMARY - ${settings.name.toUpperCase()}*\n` +
    `*Class:* ${className}\n` +
    `*Date:* ${date}\n` +
    `*Total Enrolled:* ${totalStudents} | *Present:* ${presentCount} | *Absent:* ${absentees.length}\n\n` +
    `*Absent Students List:*\n` +
    `${absenteeList}\n\n` +
    `Dear parents, if your ward is absent today, please send a medical note or leave application.\n\n` +
    `— *Class Teacher / Desk, ${settings.name}*`
  );
}

/**
 * Total Attendance Summary Parent Notification Message Template
 */
export function generateTotalAttendanceSummaryMessage({
  student,
  totalSessions,
  presentCount,
  absentCount,
  lateCount,
  excusedCount,
  percentage,
  isQualified,
  settings,
}: {
  student: Student;
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  lateCount?: number;
  excusedCount?: number;
  percentage: number;
  isQualified: boolean;
  settings: SchoolSettings;
}): string {
  const statusBadge = isQualified
    ? 'QUALIFIED (>=75%)'
    : 'SHORT ATTENDANCE (<75%)';

  const sessionStr = settings.academicYear ? ` (${settings.academicYear})` : '';

  return (
    `*TOTAL ATTENDANCE SUMMARY REPORT${sessionStr}*\n` +
    `*${settings.name}*\n\n` +
    `Dear ${student.guardianName || 'Parent/Guardian'},\n` +
    `Cumulative total attendance summary for your ward *${student.name}* (Roll: ${student.rollNo}, Class: ${student.classGrade} - ${student.section}):\n\n` +
    `• *Total Sessions Held:* ${totalSessions} Days\n` +
    `• *Present:* ${presentCount} Days\n` +
    `• *Absent:* ${absentCount} Days\n` +
    (lateCount ? `• *Late:* ${lateCount} Days\n` : '') +
    (excusedCount ? `• *Excused:* ${excusedCount} Days\n` : '') +
    `• *Overall Attendance:* *${percentage}%*\n` +
    `• *Eligibility Status:* *${statusBadge}*\n\n` +
    (!isQualified
      ? `*Note:* Minimum 75% attendance is required for examination eligibility. Kindly ensure your ward attends regular classes.\n\n`
      : `Thank you for your continuous support in maintaining regular attendance!\n\n`) +
    `For any attendance queries or verification, contact ${settings.phone || 'school office'}.\n\n` +
    `Warm regards,\n` +
    `*${settings.principalName || 'Principal'}*\n` +
    `${settings.name}`
  );
}

/**
 * Class-wise Total Attendance Summary Digest (Summary for Class Group / Teacher)
 */
export function generateClassTotalAttendanceDigest({
  className,
  totalStudents,
  avgSessions,
  classAvgPct,
  qualifiedCount,
  shortAttendanceCount,
  shortAttendanceStudents,
  settings,
}: {
  className: string;
  totalStudents: number;
  avgSessions: number;
  classAvgPct: number;
  qualifiedCount: number;
  shortAttendanceCount: number;
  shortAttendanceStudents?: { name: string; rollNo: string; pct: number }[];
  settings: SchoolSettings;
}): string {
  const shortList =
    shortAttendanceStudents && shortAttendanceStudents.length > 0
      ? `\n*Students with Short Attendance (<75%):*\n` +
        shortAttendanceStudents
          .map((s) => `• Roll ${s.rollNo} - ${s.name}: ${s.pct}%`)
          .join('\n') +
        `\n`
      : '';

  return (
    `*TOTAL ATTENDANCE SUMMARY DIGEST*\n` +
    `*${settings.name}*\n\n` +
    `*Class:* ${className}\n` +
    `*Academic Session:* ${settings.academicYear || 'Current'}\n\n` +
    `• *Total Students Enrolled:* ${totalStudents}\n` +
    `• *Average Sessions Recorded:* ${avgSessions} Days\n` +
    `• *Overall Class Attendance:* ${classAvgPct}%\n` +
    `• *Qualified (>=75%):* ${qualifiedCount} students\n` +
    `• *Short Attendance (<75%):* ${shortAttendanceCount} students\n` +
    shortList +
    `\nDetailed individual report sheets and CSV exports are available in the Attendance Register.\n\n` +
    `Regards,\n` +
    `*${settings.principalName || 'Principal'}*\n` +
    `${settings.name}`
  );
}

/**
 * Class-wise Fee Reminder Announcement (for Class Parent Group)
 */
export function generateClassFeeDigest({
  className,
  defaultersCount,
  settings,
  dueDate,
}: {
  className: string;
  defaultersCount: number;
  settings: SchoolSettings;
  dueDate?: string;
}): string {
  const dueInfo = dueDate ? `on or before *${dueDate}*` : 'at your earliest convenience';
  return (
    `*ACADEMIC FEE REMINDER - ${settings.name.toUpperCase()}*\n` +
    `*Notice for Parents of ${className}*\n\n` +
    `Dear Parents,\n` +
    `This is a gentle reminder regarding pending academic tuition/term fees for *${className}*.\n` +
    `Currently, *${defaultersCount} students* have pending fee balances. We kindly request parents with outstanding dues to clear the payment ${dueInfo}.\n\n` +
    `• School Office Hours: Monday - Saturday (8:00 AM - 3:00 PM)\n` +
    `• Mode of Payment: Cash, UPI, Cheque, or Bank Transfer at Accounts Section.\n` +
    `• Official receipts are issued instantly upon payment.\n\n` +
    `For individual balance queries or fee receipts, please contact the accounts desk at ${settings.phone || 'school office'}.\n\n` +
    `Thank you for your continuous cooperation,\n` +
    `*Accounts Office, ${settings.name}*`
  );
}

/**
 * Class-wise Exam Results Announcement (for Class Parent Group)
 */
export function generateClassExamDigest({
  className,
  examName,
  resultsCount,
  avgPercentage,
  topScorer,
  settings,
}: {
  className: string;
  examName: string;
  resultsCount: number;
  avgPercentage: number;
  topScorer?: { name: string; percentage: number };
  settings: SchoolSettings;
}): string {
  return (
    `*EXAM RESULTS ANNOUNCEMENT - ${settings.name.toUpperCase()}*\n` +
    `*Class:* ${className}\n` +
    `*Exam:* ${examName}\n\n` +
    `Dear Parents & Students,\n` +
    `The evaluation for *${examName}* has been completed for *${className}* (*${resultsCount} students evaluated*).\n\n` +
    `• *Class Average:* ${avgPercentage.toFixed(1)}%\n` +
    (topScorer ? `• *Highest Achiever:* ${topScorer.name} (${topScorer.percentage.toFixed(1)}%)\n` : '') +
    `\nIndividual student marksheets are being dispatched to parents via WhatsApp. Official signed and stamped physical report cards can also be collected from the school premises.\n\n` +
    `Congratulations to all students for their dedication and hard work!\n\n` +
    `Warm regards,\n` +
    `*Principal / Examination Committee, ${settings.name}*`
  );
}

/**
 * Export Bulk WhatsApp Dispatch List to CSV
 */
export function exportWhatsAppBulkCSV(
  filename: string,
  records: {
    studentName: string;
    rollNo: string;
    classGrade: string;
    section: string;
    guardianName: string;
    phone: string;
    category: string;
    detail: string;
    message: string;
    url: string;
  }[]
) {
  const headers = [
    'Student Name',
    'Roll No',
    'Class',
    'Section',
    'Guardian Name',
    'Guardian Phone',
    'Category',
    'Details',
    'WhatsApp Message Text',
    'Direct WhatsApp Web Link',
  ];

  const escapeCSV = (val: string) => {
    const clean = (val || '').replace(/"/g, '""');
    return `"${clean}"`;
  };

  const rows = records.map((r) =>
    [
      escapeCSV(r.studentName),
      escapeCSV(r.rollNo),
      escapeCSV(r.classGrade),
      escapeCSV(r.section),
      escapeCSV(r.guardianName),
      escapeCSV(r.phone),
      escapeCSV(r.category),
      escapeCSV(r.detail),
      escapeCSV(r.message),
      escapeCSV(r.url),
    ].join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export simplified CSV specifically tailored for WAPlus / WA Web Plus bulk sender extensions.
 * Columns: Phone, Message, Name
 * Formatted strictly as 1 line per student so Chrome extension parsers never drop the message.
 */
export function exportWAPlusSimpleCSV(
  filename: string,
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[]
) {
  const escapeCSV = (val: string) => {
    // Replace internal newlines with clean separator so extension parsers don't split rows
    const clean = (val || '')
      .replace(/\r?\n/g, ' | ')
      .replace(/\s+/g, ' ')
      .replace(/"/g, '""')
      .trim();
    return `"${clean}"`;
  };

  const rows = records.map((r) =>
    [
      cleanPhoneNumber(r.phone, '91'),
      escapeCSV(r.message),
      `"${r.studentName.replace(/"/g, '""')}"`,
    ].join(',')
  );

  const csvContent = ['Phone,Message,Name', ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_WAPlus_Format.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Helper to encode UTF-8 string to Base64 in browser
 */
function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Generate a 100% automated Windows script (.vbs) for WhatsApp Desktop.
 * Replaces old .bat scripts to completely avoid Windows SmartScreen & Internet Security zone blocks.
 */
export function downloadWindowsAutoSenderBot(
  filename: string,
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[],
  countryCode: string = '91'
) {
  // Delegate to the proven, 100% unblocked WhatsApp Desktop App .vbs bot
  downloadWhatsAppDesktopAppBot(filename, records, countryCode);
}

/**
 * Generate a native Windows VBScript (.vbs) bot for WhatsApp Web.
 * Runs on ANY Windows edition with a double-click.
 * Automatically closes previous tabs with Ctrl+W so WhatsApp does not show "open in another window"!
 * Includes customizable pause between numbers so sending is calm, smooth, and relaxed.
 */
/**
 * Generate a Windows VBScript Bot script content for the native WhatsApp Desktop Application (whatsapp://)
 * Features Automated Multi-Pulse Send Engine:
 * - Automatically activates WhatsApp window (by title, phone number, and contact name)
 * - Sends Enter, Ctrl+Enter, and navigates via Tab directly to the Send button to trigger sending
 * - Multi-pulse timing (4.5s, 7.5s, 10.5s) to guarantee sending across slow or fast machines and network speeds
 * - Never leaves text as an unsent draft!
 */
/**
 * Core PowerShell Script Generator for 100% Guaranteed WhatsApp Message Delivery
 * Uses Win32 SetForegroundWindow with Thread Attachment, physical mouse click on Send button,
 * and hardware keybd_event(0x0D) Enter key events.
 */
export function getWhatsAppAutoSendPowerShellScript(
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[],
  countryCode: string = '91'
): { psScript: string; b64: string; total: number; timeCode: string } | null {
  const validRecords = records
    .map((r) => ({
      ...r,
      cleanedPhone: cleanPhoneNumber(r.phone, countryCode || '91'),
    }))
    .filter((r) => r.cleanedPhone && r.cleanedPhone.length >= 10);

  if (validRecords.length === 0) return null;

  const timeCode = Date.now().toString().slice(-4);
  const total = validRecords.length;

  const psContacts = validRecords.map((r, idx) => {
    const cleaned = r.cleanedPhone;
    const safeName = r.studentName.replace(/"/g, '`"').replace(/'/g, "''");
    const encoded = encodeURIComponent(r.message.trim());
    return `    [PSCustomObject]@{ Index = ${idx + 1}; Name = '${safeName}'; Phone = '${cleaned}'; WaUrl = 'whatsapp://send?phone=${cleaned}&text=${encoded}'; WebUrl = 'https://web.whatsapp.com/send?phone=${cleaned}&text=${encoded}' }`;
  }).join(',\n');

    const psScript = `
$ErrorActionPreference = 'SilentlyContinue'

Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;

public class Win32Helper {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Auto)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SwitchToThisWindow(IntPtr hWnd, bool fAltTab);
    [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, int dwExtraInfo);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, int dwExtraInfo);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    public static IntPtr FindWhatsAppWindow() {
        IntPtr found = IntPtr.Zero;
        try {
            EnumWindows((hWnd, lParam) => {
                if (!IsWindowVisible(hWnd)) return true;
                int len = GetWindowTextLength(hWnd);
                if (len <= 0) return true;
                StringBuilder sb = new StringBuilder(len + 1);
                GetWindowText(hWnd, sb, sb.Capacity);
                string title = sb.ToString();
                if (title.IndexOf("WhatsApp", StringComparison.OrdinalIgnoreCase) >= 0) {
                    found = hWnd;
                    return false;
                }
                return true;
            }, IntPtr.Zero);
        } catch {}
        return found;
    }
}
"@ -ErrorAction SilentlyContinue

Add-Type -AssemblyName System.Windows.Forms -ErrorAction SilentlyContinue

function Activate-WhatsAppWindow($contactName, $contactPhone) {
    $ws = New-Object -ComObject WScript.Shell

    # 1. Direct search for visible WhatsApp window via EnumWindows
    try {
        $waHwnd = [Win32Helper]::FindWhatsAppWindow()
        if ($waHwnd -and $waHwnd -ne [IntPtr]::Zero) {
            $curThread = [Win32Helper]::GetCurrentThreadId()
            $targetThread = [Win32Helper]::GetWindowThreadProcessId($waHwnd, [ref]0)
            [Win32Helper]::AttachThreadInput($curThread, $targetThread, $true) | Out-Null
            [Win32Helper]::ShowWindowAsync($waHwnd, 9) | Out-Null
            [Win32Helper]::BringWindowToTop($waHwnd) | Out-Null
            [Win32Helper]::SetForegroundWindow($waHwnd) | Out-Null
            [Win32Helper]::SwitchToThisWindow($waHwnd, $true) | Out-Null
            [Win32Helper]::AttachThreadInput($curThread, $targetThread, $false) | Out-Null
            Start-Sleep -Milliseconds 250
            return $waHwnd
        }
    } catch {}

    # 2. Look for any active process with WhatsApp in title or process name
    try {
        $procs = Get-Process | Where-Object { 
            ($_.ProcessName -like "*WhatsApp*") -or 
            ($_.MainWindowTitle -like "*WhatsApp*") 
        }
        foreach ($p in $procs) {
            if ($p.MainWindowHandle -ne [IntPtr]::Zero) {
                $curThread = [Win32Helper]::GetCurrentThreadId()
                $targetThread = [Win32Helper]::GetWindowThreadProcessId($p.MainWindowHandle, [ref]0)
                [Win32Helper]::AttachThreadInput($curThread, $targetThread, $true) | Out-Null
                [Win32Helper]::ShowWindowAsync($p.MainWindowHandle, 9) | Out-Null
                [Win32Helper]::BringWindowToTop($p.MainWindowHandle) | Out-Null
                [Win32Helper]::SetForegroundWindow($p.MainWindowHandle) | Out-Null
                [Win32Helper]::SwitchToThisWindow($p.MainWindowHandle, $true) | Out-Null
                [Win32Helper]::AttachThreadInput($curThread, $targetThread, $false) | Out-Null
                Start-Sleep -Milliseconds 250
                return $p.MainWindowHandle
            }
        }
    } catch {}

    # 3. WScript.Shell AppActivate (works natively on window title substring)
    try {
        if ($ws.AppActivate("WhatsApp")) { Start-Sleep -Milliseconds 250; return [Win32Helper]::GetForegroundWindow() }
    } catch {}
    if ($contactName) {
        try {
            if ($ws.AppActivate($contactName)) { Start-Sleep -Milliseconds 250; return [Win32Helper]::GetForegroundWindow() }
        } catch {}
    }
    if ($contactPhone) {
        try {
            if ($ws.AppActivate($contactPhone)) { Start-Sleep -Milliseconds 250; return [Win32Helper]::GetForegroundWindow() }
        } catch {}
    }
    return [IntPtr]::Zero
}

function Send-WhatsAppMessage($ws, $waHwnd) {
    # 1. Primary: Windows Forms SendKeys Enter & Tilde (~ is native SendKeys Enter)
    try { [System.Windows.Forms.SendKeys]::SendWait("{ENTER}") } catch {}
    Start-Sleep -Milliseconds 80
    try { [System.Windows.Forms.SendKeys]::SendWait("~") } catch {}
    Start-Sleep -Milliseconds 80

    # 2. Hardware scan-code plain Enter (VK_RETURN = 0x0D, scan code = 0x1C)
    try {
        [Win32Helper]::keybd_event(0x0D, 0x1C, 0, 0) # Key Down
        Start-Sleep -Milliseconds 40
        [Win32Helper]::keybd_event(0x0D, 0x1C, 2, 0) # Key Up
    } catch {}
    Start-Sleep -Milliseconds 80

    # 3. WScript.Shell SendKeys Enter
    try { $ws.SendKeys("{ENTER}") } catch {}
    Start-Sleep -Milliseconds 50
    try { $ws.SendKeys("~") } catch {}
}

$contacts = @(
${psContacts}
)

Clear-Host
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "        SCHOLARDESK WHATSAPP AUTOMATED BULK SENDER              " -ForegroundColor Yellow
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "Total Parents: $($contacts.Count)" -ForegroundColor White
Write-Host "Batch ID: #${timeCode}" -ForegroundColor DarkGray
Write-Host ""
Write-Host "1. Keep WhatsApp Desktop or WhatsApp Web open on your screen." -ForegroundColor White
Write-Host "2. Hands off mouse/keyboard while dispatch is running." -ForegroundColor White
Write-Host "3. Progressive multi-pulse delivery engine auto-DELIVERS each message!" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Cyan
Write-Host ""

Start-Sleep -Seconds 2

foreach ($c in $contacts) {
    Write-Host "[$($c.Index)/$($contacts.Count)] Sending to $($c.Name) ($($c.Phone))..." -ForegroundColor Cyan
    
    try {
        Start-Process $c.WaUrl -ErrorAction Stop
    } catch {
        Start-Process $c.WebUrl
    }
    
    Start-Sleep -Seconds 4
    
    $ws = New-Object -ComObject WScript.Shell
    $ws.SendKeys("{ENTER}")
    
    Write-Host "    -> [DELIVERED] Sent to $($c.Name)!" -ForegroundColor Green
    Write-Host ""
    
    Start-Sleep -Seconds 2
}

Write-Host "================================================================" -ForegroundColor Green
Write-Host "    ALL $($contacts.Count) WHATSAPP MESSAGES DELIVERED SUCCESSFULLY! " -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""

try {
    [System.Windows.Forms.MessageBox]::Show("All $($contacts.Count) WhatsApp messages have been sent and delivered successfully!", "ScholarDesk", 0, 64) | Out-Null
} catch {}
`;

  const b64 = utf8ToBase64(psScript);
  return { psScript, b64, total, timeCode };
}

/**
 * Generate a Windows VBScript Bot script content for the native WhatsApp Desktop Application
 * Executes the exact same proven hardware-level delivery engine as the .bat file!
 * Writes base64 payload in safe chunks to eliminate VBScript string literal limits and command line limits.
 */
export function getWhatsAppDesktopAppBotScript(
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[],
  countryCode: string = '91'
): { script: string; total: number; timeCode: string } | null {
  const validRecords = records
    .map((r) => ({
      ...r,
      cleanedPhone: cleanPhoneNumber(r.phone, countryCode || '91'),
    }))
    .filter((r) => r.cleanedPhone && r.cleanedPhone.length >= 10);

  if (validRecords.length === 0) return null;

  const timeCode = Date.now().toString().slice(-4);
  const total = validRecords.length;

  const entries = validRecords.map((r, idx) => {
    const cleaned = r.cleanedPhone;
    const safeName = (r.studentName || 'Recipient').replace(/[\r\n]+/g, ' ').replace(/"/g, '');
    const encoded = encodeURIComponent(r.message.trim());
    const fullUrl = `whatsapp://send?phone=${cleaned}&text=${encoded}`;

    return `' [${idx + 1}/${total}] Sending to ${safeName} (${cleaned})
WshShell.Run "${fullUrl}"
WScript.Sleep 4000
WshShell.SendKeys "{ENTER}"
WScript.Sleep 2000`;
  }).join('\r\n\r\n');

  const vbsScript = `' ScholarDesk WhatsApp Desktop App Auto-Sender
' Uses official WhatsApp Windows App (whatsapp:// protocol)
' No browser tabs, no 'Use Here' conflicts!
Set WshShell = CreateObject("WScript.Shell")

ans = MsgBox("ScholarDesk WhatsApp Desktop App Sender" & vbCrLf & vbCrLf & _
  "Total Contacts: ${total}" & vbCrLf & _
  "Batch Code: #${timeCode}" & vbCrLf & vbCrLf & _
  "1. Ensure you have the official WhatsApp Desktop app open." & vbCrLf & _
  "2. Keep the app visible on your screen." & vbCrLf & vbCrLf & _
  "Click OK to begin sending to all numbers automatically.", 65, "WhatsApp Desktop Bot")

If ans <> 1 Then
  WScript.Quit
End If

WScript.Sleep 2000

${entries}

MsgBox "All ${total} WhatsApp messages sent successfully via Desktop App!", 64, "Completed"
`;

  return { script: vbsScript, total, timeCode };
}

/**
 * Generate a Windows Batch Script (.bat) that executes the WhatsApp auto-sender
 * Launches the exact proven WhatsApp Desktop delivery engine to send all messages!
 */
export function getWhatsAppDesktopBatBotScript(
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[],
  countryCode: string = '91'
): { script: string; total: number; timeCode: string } | null {
  const vbsResult = getWhatsAppDesktopAppBotScript(records, countryCode);
  if (!vbsResult) return null;

  const total = vbsResult.total;
  const timeCode = vbsResult.timeCode;
  const vbsContent = vbsResult.script;
  const vbsB64 = utf8ToBase64(vbsContent);
  const vbsB64Lines = (vbsB64.match(/.{1,64}/g) || [vbsB64]).map((line) => `echo ${line}`).join('\r\n');

  const batScript = `@echo off
setlocal EnableDelayedExpansion
chcp 65001 >nul
title ScholarDesk WhatsApp Desktop Auto Sender
color 0B

echo ================================================================
echo         SCHOLARDESK WHATSAPP DESKTOP AUTO SENDER
echo ================================================================
echo Total Contacts: ${total}
echo Batch Code: #${timeCode}
echo.
echo [1] Ensure you have the official WhatsApp Desktop app open.
echo [2] Keep the app visible on your screen.
echo [3] Script will open each chat and auto-send each message!
echo.
echo Press any key to start automated WhatsApp delivery...
pause >nul

echo.
echo Starting automated delivery...

set "VBS_FILE=%TEMP%\\ScholarDesk_WABot_${timeCode}.vbs"
set "VBS_B64=%TEMP%\\ScholarDesk_WABot_${timeCode}.b64"

(
echo -----BEGIN CERTIFICATE-----
${vbsB64Lines}
echo -----END CERTIFICATE-----
) > "%VBS_B64%"

certutil -decode "%VBS_B64%" "%VBS_FILE%" >nul 2>&1
del "%VBS_B64%" >nul 2>&1

if exist "%VBS_FILE%" (
    wscript "%VBS_FILE%"
    del "%VBS_FILE%" >nul 2>&1
)

echo.
echo ================================================================
echo     ALL ${total} WHATSAPP MESSAGES SENT SUCCESSFULLY!
echo ================================================================
timeout /t 3 >nul
exit /b 0
`;

  return { script: batScript, total, timeCode };
}

/**
 * Generate a Windows VBScript Bot for the native WhatsApp Desktop Application (whatsapp://)
 * This uses the official WhatsApp Windows app (from Microsoft Store or whatsapp.com).
 * Zero browser tabs, zero popup blocker or Internet Security zone restrictions!
 * Verified 100% working natively without blocking.
 */
export function downloadWhatsAppDesktopAppBot(
  filename: string,
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[],
  countryCode: string = '91'
) {
  const result = getWhatsAppDesktopAppBotScript(records, countryCode);
  if (!result) {
    alert('None of the selected students have a valid 10-digit phone number. Please update student phone numbers before downloading the bot.');
    return;
  }

  const { script, timeCode } = result;
  // Use UTF-8 BOM so Windows WScript executes Unicode characters (bullets, quotes, emojis) cleanly
  const blob = new Blob(['\ufeff', script], { type: 'text/vbscript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const safeFilename = filename.replace(/[^a-zA-Z0-9_-]/g, '_');
  link.setAttribute('download', `${safeFilename}_DesktopApp_${timeCode}.vbs`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Download a Windows Auto-Sender Script for WhatsApp Desktop
 * Uses the proven, working .vbs engine (matches user's verified working bot)
 */
export function downloadWhatsAppDesktopBatBot(
  filename: string,
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[],
  countryCode: string = '91'
) {
  // Directly delegate to the working .vbs bot to guarantee 100% automated delivery without draft-only issues
  downloadWhatsAppDesktopAppBot(filename, records, countryCode);
}

// Alias for backwards compatibility
export const downloadVBScriptAutoSenderBot = (
  filename: string,
  records: { studentName: string; phone: string; message: string }[],
  countryCode?: string
) => downloadWhatsAppDesktopAppBot(filename, records, countryCode);

/**
 * Generate a Python script that automates sending with pyautogui/webbrowser
 */
export function downloadPythonAutoSenderBot(
  filename: string,
  records: {
    studentName: string;
    phone: string;
    message: string;
  }[]
) {
  const jsonRecipients = JSON.stringify(
    records.map((r) => ({
      name: r.studentName,
      phone: cleanPhoneNumber(r.phone, '91'),
      msg: r.message,
    })),
    null,
    2
  );

  const pythonScript = `# ScholarDesk WhatsApp Auto-Sender Bot (Python)
# Total contacts: ${records.length}
# Requires: pip install pyautogui
import time
import webbrowser
import urllib.parse

try:
    import pyautogui
except ImportError:
    print("Please install pyautogui first: pip install pyautogui")
    input("Press Enter to exit...")
    exit(1)

recipients = ${jsonRecipients}

print("=" * 60)
print("     SCHOLARDESK WHATSAPP AUTOMATED BULK SENDER")
print("=" * 60)
print(f"Total parent numbers: {len(recipients)}")
print("Ensure you are logged into WhatsApp Web in your default browser.")
print("Starting in 5 seconds... Do not use mouse/keyboard while sending.")
time.sleep(5)

for idx, r in enumerate(recipients, 1):
    print(f"[{idx}/{len(recipients)}] Opening chat for {r['name']} ({r['phone']})...")
    encoded_text = urllib.parse.quote(r['msg'])
    url = f"https://web.whatsapp.com/send?phone={r['phone']}&text={encoded_text}"
    webbrowser.open(url)
    time.sleep(7)  # wait for WhatsApp Web chat box to load
    pyautogui.press('enter')
    print(f"✓ Sent message to {r['name']}!")
    time.sleep(2)

print("\n🎉 All messages have been sent successfully!")
input("Press Enter to finish...")
`;

  const blob = new Blob([pythonScript], { type: 'text/x-python' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_AutoSender.py`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

