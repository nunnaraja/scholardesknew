import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '2mb' }));

const distDir = path.resolve(__dirname, 'dist');
const publicDir = path.resolve(__dirname, 'public');

// Helper to reliably stream offline zip package without truncation
const streamPackageZip = (res: express.Response, downloadFilename = 'ScholarDesk-Desktop-Offline-Package.zip') => {
  const zipPath = [
    path.join(distDir, 'ScholarDesk-Desktop-Setup.zip'),
    path.join(publicDir, 'ScholarDesk-Desktop-Setup.zip'),
    path.join(distDir, 'ScholarDesk-USB-Portable.zip'),
    path.join(publicDir, 'ScholarDesk-USB-Portable.zip'),
    path.join(distDir, 'ScholarDesk-USB-Setup.zip'),
    path.join(publicDir, 'ScholarDesk-USB-Setup.zip'),
  ].find(p => fs.existsSync(p));

  if (zipPath && fs.existsSync(zipPath)) {
    const stat = fs.statSync(zipPath);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFilename}"`);
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    const readStream = fs.createReadStream(zipPath);
    readStream.pipe(res);
  } else {
    res.status(404).send('Offline package build in progress. Please refresh in a moment.');
  }
};

// Helper to reliably stream offline single-file HTML app
const streamOfflineHtml = (res: express.Response) => {
  const htmlPath = [
    path.join(distDir, 'ScholarDesk-Offline-Desktop.html'),
    path.join(publicDir, 'ScholarDesk-Offline-Desktop.html'),
  ].find(p => fs.existsSync(p));

  if (htmlPath && fs.existsSync(htmlPath)) {
    const stat = fs.statSync(htmlPath);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ScholarDesk-Offline-Desktop.html"');
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    const readStream = fs.createReadStream(htmlPath);
    readStream.pipe(res);
  } else {
    res.status(404).send('Offline HTML build in progress. Please refresh in a moment.');
  }
};

// Dedicated Offline Package Download Routes (active in both Prod & Dev)
app.get([
  '/download/offline-package',
  '/download/offline-package.zip',
  '/download-offline',
  '/offline-package.zip',
  '/ScholarDesk-Desktop-Offline-Package.zip',
  '/ScholarDesk-Desktop-Setup.zip',
  '/ScholarDesk-USB-Portable.zip',
  '/ScholarDesk-USB-Setup.zip',
  '/download/ScholarDesk-Desktop-Offline-Package.zip',
  '/download/ScholarDesk-Desktop-Setup.zip',
], (_req, res) => {
  streamPackageZip(res, 'ScholarDesk-Desktop-Offline-Package.zip');
});

app.get([
  '/download/offline-html',
  '/offline.html',
  '/ScholarDesk-Offline-Desktop.html',
  '/ScholarDesk-Portable.html',
  '/ScholarDesk.html',
], (_req, res) => {
  streamOfflineHtml(res);
});

app.get(['/download/usb-package', '/download/usb-package.zip'], (_req, res) => {
  streamPackageZip(res, 'ScholarDesk-USB-Portable-Package.zip');
});

// Export clean Cloud Run source code archive (excludes node_modules, dist, secrets, and generated bundles)
app.get('/download/cloudrun-source.zip', async (_req, res) => {
  try {
    const zip = new JSZip();
    const skipDirs = new Set(['node_modules', 'dist', '.git', '.aistudio']);
    const skipFiles = new Set(['.env', 'ScholarDesk-Offline-Desktop.html']);

    const addDirectoryToZip = (dirPath: string, relBase: string) => {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;

        if (entry.isDirectory()) {
          if (skipDirs.has(entry.name)) continue;
          if (relPath === 'public/assets/aistudio') continue;
          addDirectoryToZip(fullPath, relPath);
        } else {
          if (skipFiles.has(entry.name)) continue;
          if (entry.name.endsWith('.zip') || entry.name.endsWith('.exe') || entry.name.endsWith('.log')) continue;
          if (entry.name.startsWith('.env.') && entry.name !== '.env.example') continue;
          zip.file(relPath, fs.readFileSync(fullPath));
        }
      }
    };

    addDirectoryToZip(__dirname, '');
    const buffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="ScholarDesk-CloudRun-Source.zip"');
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).send(err?.message || 'Failed to package Cloud Run source zip.');
  }
});

// Public Privacy Policy Page (crawler-friendly static HTML for Meta WhatsApp Live Mode)
app.get('/privacy-policy', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy - ScholarDesk School ERP</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 780px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #1e293b; background: #f8fafc; }
    .card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; }
    h1 { color: #0f172a; margin-top: 0; }
    h2 { color: #0f766e; font-size: 1.1rem; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Privacy Policy — ScholarDesk School ERP</h1>
    <p><strong>Effective Date:</strong> November 2026</p>
    <p>ScholarDesk provides school administration, attendance tracking, fee management, exam reporting, and parent communication tools via Official WhatsApp Business Cloud API.</p>
    <h2>1. Information We Process</h2>
    <p>When authorized by a school, ScholarDesk processes student names, parent/guardian names, phone numbers, attendance records, fee balances, and exam marks solely to deliver requested school notifications to parents and guardians.</p>
    <h2>2. Data Storage &amp; Security</h2>
    <p>School records are managed securely by the school. Official WhatsApp API messages are transmitted securely over HTTPS directly to Meta WhatsApp Cloud API using server-side credentials. We do not sell, rent, or share parent or student contact data with third parties for advertising.</p>
    <h2>3. Data Deletion Requests</h2>
    <p>Parents or school administrators may request deletion or correction of their contact information at any time by contacting their school office administrator.</p>
  </div>
</body>
</html>`);
});

// ============================================================================
// OFFICIAL WHATSAPP BUSINESS CLOUD API (META GRAPH API) PROXY & WEBHOOK
// ============================================================================
interface OfficialWaLogEntry {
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

const officialWaLogs: OfficialWaLogEntry[] = [];
const recordOfficialWaLog = (entry: OfficialWaLogEntry) => {
  officialWaLogs.unshift(entry);
  if (officialWaLogs.length > 100) {
    officialWaLogs.length = 100;
  }
};

const getOfficialWaEnv = () => {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const wabaId = (process.env.WHATSAPP_WABA_ID || '').trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const verifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || 'scholardesk_whatsapp_verify').trim();
  return { accessToken, phoneNumberId, wabaId, apiVersion, verifyToken };
};

const normalizeE164Digits = (phone: string, defaultCountryCode = '91'): string => {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10) {
    const cc = defaultCountryCode.replace(/\D/g, '') || '91';
    return `${cc}${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    const cc = defaultCountryCode.replace(/\D/g, '') || '91';
    return `${cc}${digits.slice(1)}`;
  }
  return digits;
};

// Allow installed desktop HTML/Electron builds (file:// origin) to reach the Official WhatsApp API proxy
app.use('/api/whatsapp/official', (_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  if (_req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.get('/api/whatsapp/official/status', async (req, res) => {
  const { accessToken, phoneNumberId, wabaId, apiVersion } = getOfficialWaEnv();
  const appBase = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const webhookUrl = `${appBase}/api/whatsapp/official/webhook`;

  const missing: string[] = [];
  if (!accessToken) missing.push('WHATSAPP_ACCESS_TOKEN');
  if (!phoneNumberId) missing.push('WHATSAPP_PHONE_NUMBER_ID');

  if (missing.length > 0) {
    return res.json({
      configured: false,
      connected: false,
      missing,
      wabaIdConfigured: Boolean(wabaId),
      apiVersion,
      webhookUrl,
    });
  }

  try {
    const graphRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}?fields=id,display_phone_number,verified_name,quality_rating,code_verification_status`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    const data: any = await graphRes.json();

    if (!graphRes.ok || data.error) {
      return res.json({
        configured: true,
        connected: false,
        apiVersion,
        phoneNumberId,
        wabaIdConfigured: Boolean(wabaId),
        webhookUrl,
        error: data?.error?.message || `Meta Graph API returned HTTP ${graphRes.status}`,
      });
    }

    return res.json({
      configured: true,
      connected: true,
      apiVersion,
      phoneNumberId: data.id || phoneNumberId,
      wabaIdConfigured: Boolean(wabaId),
      webhookUrl,
      businessProfile: {
        verifiedName: data.verified_name || 'Official WhatsApp Business',
        displayPhoneNumber: data.display_phone_number || phoneNumberId,
        qualityRating: data.quality_rating || 'GREEN',
        codeVerificationStatus: data.code_verification_status || 'VERIFIED',
      },
    });
  } catch (err: any) {
    return res.json({
      configured: true,
      connected: false,
      apiVersion,
      phoneNumberId,
      wabaIdConfigured: Boolean(wabaId),
      webhookUrl,
      error: err?.message || 'Unable to reach Meta Graph API',
    });
  }
});

app.get('/api/whatsapp/official/templates', async (_req, res) => {
  const { accessToken, wabaId, apiVersion } = getOfficialWaEnv();
  if (!accessToken || !wabaId) {
    return res.json({
      success: false,
      templates: [],
      error: !accessToken
        ? 'WHATSAPP_ACCESS_TOKEN is not configured on the server.'
        : 'WHATSAPP_WABA_ID is not configured on the server. Add it to fetch approved templates automatically.',
    });
  }

  try {
    const graphRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(wabaId)}/message_templates?fields=name,status,category,language,components&limit=100`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    const data: any = await graphRes.json();
    if (!graphRes.ok || data.error) {
      return res.status(graphRes.ok ? 400 : graphRes.status).json({
        success: false,
        templates: [],
        error: data?.error?.message || 'Failed to fetch WhatsApp templates from Meta.',
      });
    }

    const templates = Array.isArray(data.data) ? data.data : [];
    return res.json({ success: true, templates });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      templates: [],
      error: err?.message || 'Network error reaching Meta Graph API.',
    });
  }
});

app.post('/api/whatsapp/official/templates', async (req, res) => {
  const { accessToken, wabaId, apiVersion } = getOfficialWaEnv();
  if (!accessToken || !wabaId) {
    return res.status(400).json({
      success: false,
      error: !accessToken
        ? 'WHATSAPP_ACCESS_TOKEN is not configured on the server.'
        : 'WHATSAPP_WABA_ID is not configured on the server. Add your WhatsApp Business Account ID to submit templates.',
    });
  }

  const {
    name,
    category = 'UTILITY',
    language = 'en_US',
    headerText,
    bodyText,
    footerText,
    sampleValues = [],
  } = req.body || {};

  const cleanName = String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Template name must contain at least 2 lowercase letters, numbers, or underscores.',
    });
  }

  const cleanBody = String(bodyText || '').trim();
  if (!cleanBody) {
    return res.status(400).json({
      success: false,
      error: 'Template body text is required.',
    });
  }

  // Detect {{1}}, {{2}}, ... placeholders and ensure samples match Meta requirements
  const placeholderMatches = Array.from(cleanBody.matchAll(/\{\{(\d+)\}\}/g));
  const maxVarIndex = placeholderMatches.reduce((max, m) => Math.max(max, parseInt(m[1], 10) || 0), 0);

  const components: Array<Record<string, any>> = [];
  const cleanHeader = String(headerText || '').trim();
  if (cleanHeader) {
    components.push({
      type: 'HEADER',
      format: 'TEXT',
      text: cleanHeader.slice(0, 60),
    });
  }

  const bodyComponent: Record<string, any> = {
    type: 'BODY',
    text: cleanBody.slice(0, 1024),
  };

  if (maxVarIndex > 0) {
    const provided = Array.isArray(sampleValues) ? sampleValues : [];
    const exampleRow = Array.from({ length: maxVarIndex }, (_, idx) => {
      const val = String(provided[idx] || '').trim();
      return val || `Sample_${idx + 1}`;
    });
    bodyComponent.example = {
      body_text: [exampleRow],
    };
  }
  components.push(bodyComponent);

  const cleanFooter = String(footerText || '').trim();
  if (cleanFooter) {
    components.push({
      type: 'FOOTER',
      text: cleanFooter.slice(0, 60),
    });
  }

  const allowedCategory = ['UTILITY', 'MARKETING', 'AUTHENTICATION'].includes(String(category).toUpperCase())
    ? String(category).toUpperCase()
    : 'UTILITY';

  try {
    const graphRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(wabaId)}/message_templates`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: cleanName,
          language: String(language || 'en_US').trim(),
          category: allowedCategory,
          components,
        }),
      }
    );
    const data: any = await graphRes.json();
    if (!graphRes.ok || data.error) {
      return res.status(graphRes.ok ? 400 : graphRes.status).json({
        success: false,
        error: data?.error?.error_user_msg || data?.error?.message || `Meta Graph API returned HTTP ${graphRes.status}`,
      });
    }

    return res.json({
      success: true,
      id: data.id,
      name: cleanName,
      status: data.status || 'PENDING',
      category: data.category || allowedCategory,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Network error submitting template to Meta.',
    });
  }
});

app.delete('/api/whatsapp/official/templates', async (req, res) => {
  const { accessToken, wabaId, apiVersion } = getOfficialWaEnv();
  if (!accessToken || !wabaId) {
    return res.status(400).json({
      success: false,
      error: 'WHATSAPP_ACCESS_TOKEN and WHATSAPP_WABA_ID must be configured on the server.',
    });
  }

  const tplName = String(req.query.name || '').trim();
  if (!tplName) {
    return res.status(400).json({ success: false, error: 'Template name is required.' });
  }

  try {
    const graphRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(wabaId)}/message_templates?name=${encodeURIComponent(tplName)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    const data: any = await graphRes.json();
    if (!graphRes.ok || data.error) {
      return res.status(graphRes.ok ? 400 : graphRes.status).json({
        success: false,
        error: data?.error?.error_user_msg || data?.error?.message || 'Failed to delete template on Meta.',
      });
    }
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Network error deleting Meta template.',
    });
  }
});

async function dispatchOfficialWhatsAppMessage(params: {
  to: string;
  countryCode?: string;
  mode: 'text' | 'template';
  message?: string;
  templateName?: string;
  languageCode?: string;
  templateParams?: string[];
  previewUrl?: boolean;
  studentName?: string;
}) {
  const { accessToken, phoneNumberId, apiVersion } = getOfficialWaEnv();
  if (!accessToken || !phoneNumberId) {
    return {
      success: false,
      error: 'Official WhatsApp API credentials (WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID) are not configured on the server.',
    };
  }

  const digits = normalizeE164Digits(params.to, params.countryCode || '91');
  if (!digits || digits.length < 10) {
    return { success: false, error: 'Invalid recipient phone number.' };
  }

  const payload: Record<string, any> = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: digits,
  };

  let previewText = '';
  if (params.mode === 'template') {
    const templateName = (params.templateName || 'hello_world').trim();
    const languageCode = (params.languageCode || 'en_US').trim();
    const bodyParams = (params.templateParams || []).filter((v) => v !== undefined && v !== null && String(v).trim() !== '');

    payload.type = 'template';
    payload.template = {
      name: templateName,
      language: { code: languageCode },
      ...(bodyParams.length > 0
        ? {
            components: [
              {
                type: 'body',
                parameters: bodyParams.map((text) => ({ type: 'text', text: String(text).slice(0, 1024) })),
              },
            ],
          }
        : {}),
    };
    previewText = `[Template: ${templateName}] ${bodyParams.join(' | ')}`.trim();
  } else {
    const bodyText = String(params.message || '').trim();
    if (!bodyText) {
      return { success: false, error: 'Message text cannot be empty.' };
    }
    payload.type = 'text';
    payload.text = {
      preview_url: Boolean(params.previewUrl),
      body: bodyText.slice(0, 4096),
    };
    previewText = bodyText.slice(0, 140);
  }

  try {
    const graphRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );
    const data: any = await graphRes.json();

    if (!graphRes.ok || data.error) {
      const errMsg = data?.error?.error_user_msg || data?.error?.message || `Meta API HTTP ${graphRes.status}`;
      recordOfficialWaLog({
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        to: digits,
        studentName: params.studentName,
        mode: params.mode,
        templateName: params.mode === 'template' ? params.templateName : undefined,
        preview: previewText,
        status: 'failed',
        error: errMsg,
        timestamp: new Date().toISOString(),
      });
      return { success: false, error: errMsg, errorCode: data?.error?.code };
    }

    const messageId = data?.messages?.[0]?.id;
    recordOfficialWaLog({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      messageId,
      to: digits,
      studentName: params.studentName,
      mode: params.mode,
      templateName: params.mode === 'template' ? params.templateName : undefined,
      preview: previewText,
      status: 'accepted',
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      messageId,
      contactWaId: data?.contacts?.[0]?.wa_id || digits,
    };
  } catch (err: any) {
    const errMsg = err?.message || 'Failed to send via Meta Graph API';
    recordOfficialWaLog({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      to: digits,
      studentName: params.studentName,
      mode: params.mode,
      templateName: params.mode === 'template' ? params.templateName : undefined,
      preview: previewText,
      status: 'failed',
      error: errMsg,
      timestamp: new Date().toISOString(),
    });
    return { success: false, error: errMsg };
  }
}

app.post('/api/whatsapp/official/send', async (req, res) => {
  const result = await dispatchOfficialWhatsAppMessage(req.body || {});
  return res.status(result.success ? 200 : 400).json(result);
});

app.post('/api/whatsapp/official/send-bulk', async (req, res) => {
  const { recipients, mode, templateName, languageCode, countryCode } = req.body || {};
  if (!Array.isArray(recipients) || recipients.length === 0) {
    return res.status(400).json({ success: false, error: 'No recipients provided.', results: [] });
  }

  const results: Array<{
    id: string;
    studentName?: string;
    phone: string;
    success: boolean;
    messageId?: string;
    error?: string;
  }> = [];

  for (const item of recipients) {
    const sendRes = await dispatchOfficialWhatsAppMessage({
      to: item.phone,
      countryCode: countryCode || '91',
      mode: mode || 'text',
      message: item.message,
      templateName,
      languageCode,
      templateParams: item.templateParams,
      studentName: item.studentName,
    });
    results.push({
      id: item.id,
      studentName: item.studentName,
      phone: item.phone,
      success: sendRes.success,
      messageId: sendRes.messageId,
      error: sendRes.error,
    });
    // Small pacing delay to avoid Meta Cloud API burst throttling
    await new Promise((r) => setTimeout(r, 120));
  }

  const deliveredCount = results.filter((r) => r.success).length;
  return res.json({
    success: deliveredCount > 0,
    total: results.length,
    deliveredCount,
    failedCount: results.length - deliveredCount,
    results,
  });
});

app.get('/api/whatsapp/official/logs', (_req, res) => {
  return res.json({ logs: officialWaLogs });
});

// Meta Webhook Verification & Live Status Callbacks
app.get('/api/whatsapp/official/webhook', (req, res) => {
  const { verifyToken } = getOfficialWaEnv();
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === verifyToken) {
    return res.status(200).send(String(challenge || ''));
  }
  return res.sendStatus(403);
});

app.post('/api/whatsapp/official/webhook', (req, res) => {
  try {
    const body = req.body;
    const entries = Array.isArray(body?.entry) ? body.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value;
        if (!value) continue;

        // Update delivery receipts (sent, delivered, read, failed)
        if (Array.isArray(value.statuses)) {
          for (const st of value.statuses) {
            const existing = officialWaLogs.find((l) => l.messageId && l.messageId === st.id);
            const nextStatus = st.status as OfficialWaLogEntry['status'];
            const errDetail = st.errors?.[0]?.title || st.errors?.[0]?.message;
            if (existing) {
              existing.status = nextStatus;
              if (errDetail) existing.error = errDetail;
            } else {
              recordOfficialWaLog({
                id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                messageId: st.id,
                to: st.recipient_id || 'Unknown',
                mode: 'text',
                preview: `Status update: ${nextStatus}`,
                status: nextStatus || 'sent',
                error: errDetail,
                timestamp: new Date().toISOString(),
              });
            }
          }
        }

        // Log incoming parent replies
        if (Array.isArray(value.messages)) {
          for (const msg of value.messages) {
            const from = msg.from || 'Parent';
            const contactName = value.contacts?.find((c: any) => c.wa_id === from)?.profile?.name;
            const textBody = msg.text?.body || `[${msg.type || 'message'}]`;
            recordOfficialWaLog({
              id: `in_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              messageId: msg.id,
              to: from,
              studentName: contactName,
              mode: 'webhook_reply',
              preview: textBody,
              status: 'received',
              timestamp: new Date().toISOString(),
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('[WhatsApp Webhook] Error processing payload:', err);
  }
  return res.sendStatus(200);
});

// ============================================================================
// BULK SMS GATEWAY API PROXY (FAST2SMS / MSG91 / TEXTLOCAL / TWILIO / CUSTOM)
// ============================================================================
interface SmsLogEntry {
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

const smsLogs: SmsLogEntry[] = [];
const recordSmsLog = (entry: SmsLogEntry) => {
  smsLogs.unshift(entry);
  if (smsLogs.length > 150) {
    smsLogs.length = 150;
  }
};

type SupportedSmsProvider = 'fast2sms' | 'msg91' | 'textlocal' | 'twilio' | 'custom';

const isSafeExternalSmsUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    const octets = host.split('.').map(Number);
    if (octets.length === 4 && octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

const getSmsEnv = () => {
  const apiKey = (process.env.SMS_API_KEY || '').trim();
  const senderId = (process.env.SMS_SENDER_ID || '').trim();
  const route = (process.env.SMS_ROUTE || 'q').trim();
  const dltTemplateId = (process.env.SMS_DLT_TE_ID || '').trim();
  const entityId = (process.env.SMS_ENTITY_ID || '').trim();
  const accountSid = (process.env.SMS_ACCOUNT_SID || '').trim();
  const fromNumber = (process.env.SMS_FROM_NUMBER || '').trim();
  const customApiUrl = (process.env.SMS_API_URL || '').trim();
  const rawMethod = (process.env.SMS_HTTP_METHOD || '').trim().toUpperCase();
  const hasQueryOrPlaceholders =
    customApiUrl.includes('?') || /\{(phone|mobile|number|numbers|to|message|text|msg|sms)\}/i.test(customApiUrl);
  const httpMethod = rawMethod === 'GET' || rawMethod === 'POST' ? rawMethod : hasQueryOrPlaceholders ? 'GET' : 'POST';

  const rawProvider = (process.env.SMS_PROVIDER || '').trim().toLowerCase();
  let provider: SupportedSmsProvider = 'fast2sms';
  if (['fast2sms', 'msg91', 'textlocal', 'twilio', 'custom'].includes(rawProvider)) {
    provider = rawProvider as SupportedSmsProvider;
  } else if (accountSid && fromNumber) {
    provider = 'twilio';
  } else if (customApiUrl) {
    provider = 'custom';
  }

  return {
    provider,
    apiKey,
    senderId,
    route,
    dltTemplateId,
    entityId,
    accountSid,
    fromNumber,
    customApiUrl,
    httpMethod,
  };
};

const normalizeSmsRecipient = (
  phone: string,
  defaultCountryCode = '91',
  provider: SupportedSmsProvider = 'fast2sms'
): { e164Digits: string; domestic10: string } => {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  const cc = (defaultCountryCode || '91').replace(/\D/g, '') || '91';
  const domestic10 =
    digits.length === 10
      ? digits
      : digits.length > 10 && digits.startsWith(cc)
      ? digits.slice(cc.length)
      : digits.slice(-10);
  const e164Digits = digits.length === 10 ? `${cc}${digits}` : digits;
  return {
    e164Digits: provider === 'twilio' ? `+${e164Digits}` : e164Digits,
    domestic10,
  };
};

const getSmsConfigStatus = () => {
  const env = getSmsEnv();
  const missing: string[] = [];

  if (env.provider === 'twilio') {
    if (!env.accountSid) missing.push('SMS_ACCOUNT_SID');
    if (!env.apiKey) missing.push('SMS_API_KEY');
    if (!env.fromNumber) missing.push('SMS_FROM_NUMBER');
  } else if (env.provider === 'custom') {
    if (!env.customApiUrl) missing.push('SMS_API_URL');
    else if (!isSafeExternalSmsUrl(env.customApiUrl)) missing.push('SMS_API_URL (must be public https/http URL)');
  } else if (env.provider === 'msg91') {
    if (!env.apiKey) missing.push('SMS_API_KEY');
    if (!env.senderId) missing.push('SMS_SENDER_ID');
  } else if (env.provider === 'textlocal') {
    if (!env.apiKey) missing.push('SMS_API_KEY');
    if (!env.senderId) missing.push('SMS_SENDER_ID');
  } else {
    // fast2sms
    if (!env.apiKey) missing.push('SMS_API_KEY');
    if (env.route.toLowerCase() === 'dlt' && !env.senderId) {
      missing.push('SMS_SENDER_ID');
    }
  }

  return {
    configured: missing.length === 0,
    provider: env.provider,
    senderId: env.senderId || env.fromNumber || '',
    route: env.route,
    dltConfigured: Boolean(env.dltTemplateId),
    defaultDltTemplateId: env.dltTemplateId,
    missing,
  };
};

// Allow standalone desktop builds (file://) to reach Bulk SMS API proxy on Cloud Run
app.use('/api/sms', (_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  if (_req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.get('/api/sms/status', (_req, res) => {
  const st = getSmsConfigStatus();
  return res.json(st);
});

app.get('/api/sms/logs', (_req, res) => {
  return res.json({ logs: smsLogs });
});

async function dispatchSmsMessage(params: {
  to: string;
  countryCode?: string;
  message: string;
  dltTemplateId?: string;
  studentName?: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const status = getSmsConfigStatus();
  const env = getSmsEnv();
  if (!status.configured) {
    return {
      success: false,
      error: `Server Bulk SMS API not configured. Missing: ${status.missing.join(', ')}`,
    };
  }

  const bodyText = String(params.message || '').trim();
  if (!bodyText) {
    return { success: false, error: 'SMS message body cannot be empty.' };
  }

  const { e164Digits, domestic10 } = normalizeSmsRecipient(
    params.to,
    params.countryCode || '91',
    env.provider
  );
  if (!domestic10 || domestic10.length < 10) {
    return { success: false, error: 'Invalid 10-digit recipient phone number.' };
  }

  const activeTemplateId = String(params.dltTemplateId || env.dltTemplateId || '').trim();
  const previewText = bodyText.slice(0, 160);

  try {
    let ok = false;
    let messageId: string | undefined;
    let errorMsg: string | undefined;

    if (env.provider === 'fast2sms') {
      const useDlt = env.route.toLowerCase() === 'dlt' && Boolean(activeTemplateId);
      const payload: Record<string, any> = useDlt
        ? {
            route: 'dlt',
            sender_id: env.senderId,
            message: activeTemplateId,
            variables_values: bodyText,
            flash: 0,
            numbers: domestic10,
          }
        : {
            route: env.route || 'q',
            message: bodyText,
            language: /[^\x00-\x7F]/.test(bodyText) ? 'unicode' : 'english',
            flash: 0,
            numbers: domestic10,
            ...(env.senderId ? { sender_id: env.senderId } : {}),
          };

      const apiRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: env.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data: any = await apiRes.json().catch(() => ({}));
      ok = Boolean(apiRes.ok && (data?.return === true || data?.status_code === 200));
      messageId = data?.request_id || undefined;
      if (!ok) {
        errorMsg =
          (Array.isArray(data?.message) ? data.message.join(', ') : data?.message) ||
          `Fast2SMS HTTP ${apiRes.status}`;
      }
    } else if (env.provider === 'msg91') {
      if (!activeTemplateId) {
        return {
          success: false,
          error: 'MSG91 requires a Flow / DLT Template ID (enter it in the Template ID box or set SMS_DLT_TE_ID).',
        };
      }
      const apiRes = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: env.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          template_id: activeTemplateId,
          sender: env.senderId,
          short_url: '0',
          recipients: [
            {
              mobiles: e164Digits,
              message: bodyText,
              var1: bodyText,
            },
          ],
        }),
      });
      const data: any = await apiRes.json().catch(() => ({}));
      ok = Boolean(apiRes.ok && data?.type === 'success');
      messageId = data?.message || data?.request_id || undefined;
      if (!ok) {
        errorMsg = data?.message || `MSG91 HTTP ${apiRes.status}`;
      }
    } else if (env.provider === 'textlocal') {
      const form = new URLSearchParams({
        apikey: env.apiKey,
        numbers: e164Digits,
        sender: env.senderId,
        message: bodyText,
      });
      const apiRes = await fetch('https://api.textlocal.in/send/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      const data: any = await apiRes.json().catch(() => ({}));
      ok = Boolean(apiRes.ok && data?.status === 'success');
      messageId = data?.batch_id ? String(data.batch_id) : undefined;
      if (!ok) {
        errorMsg = data?.errors?.[0]?.message || `TextLocal HTTP ${apiRes.status}`;
      }
    } else if (env.provider === 'twilio') {
      const auth = Buffer.from(`${env.accountSid}:${env.apiKey}`).toString('base64');
      const form = new URLSearchParams({
        To: e164Digits,
        From: env.fromNumber,
        Body: bodyText,
      });
      const apiRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.accountSid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      const data: any = await apiRes.json().catch(() => ({}));
      ok = Boolean(apiRes.ok && data?.sid);
      messageId = data?.sid || undefined;
      if (!ok) {
        errorMsg = data?.message || `Twilio HTTP ${apiRes.status}`;
      }
    } else {
      // Custom HTTP / Local DLT SMS Gateway
      if (!isSafeExternalSmsUrl(env.customApiUrl)) {
        return { success: false, error: 'Configured SMS_API_URL is invalid or blocked.' };
      }

      const interpretVendorResponse = (httpOk: boolean, httpStatus: number, rawText: string) => {
        let parsed: any = null;
        try {
          parsed = JSON.parse(rawText);
        } catch {
          // Plain-text response from HTTP gateway
        }
        if (parsed && typeof parsed === 'object') {
          const st = String(parsed.status ?? parsed.Status ?? '').toLowerCase();
          const errCode = parsed.ErrorCode !== undefined ? String(parsed.ErrorCode) : '';
          const explicitlyFailed =
            parsed.success === false ||
            parsed.return === false ||
            ['error', 'fail', 'failed', 'rejected'].includes(st) ||
            (errCode !== '' && errCode !== '0' && errCode !== '000');
          const success = httpOk && !explicitlyFailed;
          const id =
            parsed.request_id ||
            parsed.messageId ||
            parsed.MessageId ||
            parsed.JobId ||
            parsed.id ||
            rawText.slice(0, 60);
          const err = !success
            ? parsed.message || parsed.ErrorMessage || parsed.error || `Gateway HTTP ${httpStatus}: ${rawText.slice(0, 120)}`
            : undefined;
          return { success, id: String(id || ''), err };
        }
        const trimmed = rawText.trim();
        const plainFailed = /^(error|err|fail|failed|invalid)\b/i.test(trimmed);
        const success = httpOk && !plainFailed;
        return {
          success,
          id: trimmed.slice(0, 60),
          err: !success ? trimmed.slice(0, 140) || `Gateway HTTP ${httpStatus}` : undefined,
        };
      };

      if (env.httpMethod === 'GET') {
        let finalUrl = env.customApiUrl;
        const hasTemplateTokens = /\{(phone|mobile|number|numbers|to|e164|message|text|msg|sms|senderId|sender_id|sender|apiKey|apikey|api_key|authkey|key|templateId|template_id|dltTemplateId|dlt_te_id|tid|entityId|entity_id|peId|pe_id|route)\}/i.test(
          finalUrl
        );
        if (hasTemplateTokens) {
          finalUrl = finalUrl
            .replace(/\{(phone|mobile|number|numbers|to)\}/gi, encodeURIComponent(domestic10))
            .replace(/\{e164\}/gi, encodeURIComponent(e164Digits))
            .replace(/\{(message|text|msg|sms)\}/gi, encodeURIComponent(bodyText))
            .replace(/\{(senderId|sender_id|sender)\}/gi, encodeURIComponent(env.senderId))
            .replace(/\{(apiKey|apikey|api_key|authkey|key)\}/gi, encodeURIComponent(env.apiKey))
            .replace(/\{(templateId|template_id|dltTemplateId|dlt_te_id|tid)\}/gi, encodeURIComponent(activeTemplateId))
            .replace(/\{(entityId|entity_id|peId|pe_id)\}/gi, encodeURIComponent(env.entityId))
            .replace(/\{route\}/gi, encodeURIComponent(env.route));
        } else {
          const urlObj = new URL(finalUrl);
          if (env.apiKey) urlObj.searchParams.set('apikey', env.apiKey);
          if (env.senderId) urlObj.searchParams.set('sender', env.senderId);
          if (activeTemplateId) urlObj.searchParams.set('templateid', activeTemplateId);
          if (env.entityId) urlObj.searchParams.set('entityid', env.entityId);
          urlObj.searchParams.set('numbers', domestic10);
          urlObj.searchParams.set('message', bodyText);
          finalUrl = urlObj.toString();
        }
        if (!isSafeExternalSmsUrl(finalUrl)) {
          return { success: false, error: 'Resolved SMS_API_URL is invalid or blocked.' };
        }
        const apiRes = await fetch(finalUrl, { method: 'GET' });
        const rawText = await apiRes.text();
        const verdict = interpretVendorResponse(apiRes.ok, apiRes.status, rawText);
        ok = verdict.success;
        messageId = verdict.id;
        errorMsg = verdict.err;
      } else {
        const apiRes = await fetch(env.customApiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(env.apiKey ? { Authorization: `Bearer ${env.apiKey}`, 'x-api-key': env.apiKey } : {}),
          },
          body: JSON.stringify({
            apiKey: env.apiKey,
            senderId: env.senderId,
            to: domestic10,
            e164: e164Digits,
            message: bodyText,
            templateId: activeTemplateId || undefined,
            entityId: env.entityId || undefined,
          }),
        });
        const rawText = await apiRes.text();
        const verdict = interpretVendorResponse(apiRes.ok, apiRes.status, rawText);
        ok = verdict.success;
        messageId = verdict.id;
        errorMsg = verdict.err;
      }
    }

    recordSmsLog({
      id: `sms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      messageId,
      to: e164Digits.replace(/^\+/, ''),
      studentName: params.studentName,
      provider: env.provider,
      preview: previewText,
      status: ok ? 'sent' : 'failed',
      error: errorMsg,
      timestamp: new Date().toISOString(),
    });

    return ok ? { success: true, messageId } : { success: false, error: errorMsg || 'SMS dispatch failed.' };
  } catch (err: any) {
    const errMsg = err?.message || 'Unable to reach Bulk SMS gateway.';
    recordSmsLog({
      id: `sms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      to: e164Digits.replace(/^\+/, ''),
      studentName: params.studentName,
      provider: env.provider,
      preview: previewText,
      status: 'failed',
      error: errMsg,
      timestamp: new Date().toISOString(),
    });
    return { success: false, error: errMsg };
  }
}

app.post('/api/sms/send', async (req, res) => {
  const result = await dispatchSmsMessage(req.body || {});
  return res.status(result.success ? 200 : 400).json(result);
});

app.post('/api/sms/send-bulk', async (req, res) => {
  const { recipients, countryCode, dltTemplateId } = req.body || {};
  if (!Array.isArray(recipients) || recipients.length === 0) {
    return res.status(400).json({ success: false, error: 'No SMS recipients provided.', results: [] });
  }

  const results: Array<{
    id: string;
    studentName?: string;
    phone: string;
    success: boolean;
    messageId?: string;
    error?: string;
  }> = [];

  for (const item of recipients) {
    const sendRes = await dispatchSmsMessage({
      to: item.phone,
      countryCode: countryCode || '91',
      message: item.message,
      dltTemplateId: item.dltTemplateId || dltTemplateId,
      studentName: item.studentName,
    });
    results.push({
      id: item.id,
      studentName: item.studentName,
      phone: item.phone,
      success: sendRes.success,
      messageId: sendRes.messageId,
      error: sendRes.error,
    });
    await new Promise((r) => setTimeout(r, 100));
  }

  const deliveredCount = results.filter((r) => r.success).length;
  return res.json({
    success: deliveredCount > 0,
    total: results.length,
    deliveredCount,
    failedCount: results.length - deliveredCount,
    results,
  });
});

// Priority: Serve optimized production build for 100% offline PWA caching
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  console.log('[ScholarDesk] Serving production PWA build from dist/ on port', PORT);
  app.use(express.static(distDir, {
    maxAge: 0,
    setHeaders: (res, filePath) => {
      // Never aggressively cache HTML, JS, or Service Worker so updates apply instantly
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    },
  }));

  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  console.log('[ScholarDesk] Dist not found, initializing Vite dev middleware...');
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[ScholarDesk] Offline ERP Server active at http://0.0.0.0:${PORT}`);
});
