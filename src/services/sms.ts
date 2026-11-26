import { getOfficialWhatsAppServerUrl, isDesktopFileOrigin } from './whatsapp';

export interface SmsGatewayStatus {
  configured: boolean;
  provider: string;
  senderId?: string;
  route?: string;
  dltConfigured?: boolean;
  defaultDltTemplateId?: string;
  missing?: string[];
  error?: string;
}

export interface SmsLogEntry {
  id: string;
  messageId?: string;
  to: string;
  studentName?: string;
  provider: string;
  preview: string;
  status: 'accepted' | 'sent' | 'failed';
  error?: string;
  timestamp: string;
}

export interface SmsSendParams {
  to: string;
  countryCode?: string;
  message: string;
  dltTemplateId?: string;
  studentName?: string;
}

function buildSmsApiUrl(endpointPath: string): string | null {
  const configuredBase = getOfficialWhatsAppServerUrl();
  if (configuredBase) {
    return `${configuredBase}${endpointPath}`;
  }
  if (isDesktopFileOrigin()) {
    return null;
  }
  return endpointPath;
}

/**
 * Strip WhatsApp markdown (*bold*, extra line breaks, bullet dots) into crisp GSM-friendly SMS text.
 */
export function stripWhatsAppFormattingForSms(text: string): string {
  return String(text || '')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/[•▪]/g, '-')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countSmsSegments(text: string): { chars: number; segments: number; isUnicode: boolean } {
  const str = String(text || '');
  const isUnicode = /[^\x00-\x7F]/.test(str);
  const chars = str.length;
  if (chars === 0) return { chars: 0, segments: 0, isUnicode };
  const singleLimit = isUnicode ? 70 : 160;
  const multiLimit = isUnicode ? 67 : 153;
  const segments = chars <= singleLimit ? 1 : Math.ceil(chars / multiLimit);
  return { chars, segments, isUnicode };
}

export async function getSmsStatus(): Promise<SmsGatewayStatus> {
  const url = buildSmsApiUrl('/api/sms/status');
  if (!url) {
    return {
      configured: false,
      provider: 'fast2sms',
      error:
        'Desktop standalone mode detected (file://). Save your ScholarDesk Server URL to connect Bulk SMS API.',
    };
  }
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      return {
        configured: false,
        provider: 'fast2sms',
        error: `Bulk SMS status returned HTTP ${res.status}`,
      };
    }
    return await res.json();
  } catch {
    return {
      configured: false,
      provider: 'fast2sms',
      error: 'Bulk SMS server proxy is unreachable. Check your ScholarDesk server connection.',
    };
  }
}

export async function sendSmsMessage(
  params: SmsSendParams
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const url = buildSmsApiUrl('/api/sms/send');
  if (!url) {
    return {
      success: false,
      error: 'Configure your ScholarDesk Server URL first to send Bulk SMS from standalone desktop.',
    };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `HTTP ${res.status}`,
      };
    }
    return {
      success: true,
      messageId: data.messageId,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Failed to contact Bulk SMS server proxy.',
    };
  }
}

export async function getSmsLogs(): Promise<SmsLogEntry[]> {
  const url = buildSmsApiUrl('/api/sms/logs');
  if (!url) return [];
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.logs) ? data.logs : [];
  } catch {
    return [];
  }
}
