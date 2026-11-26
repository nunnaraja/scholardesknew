/**
 * VENDOR SOFTWARE LICENSE & OPERATIONAL VALIDITY POLICY
 * 
 * CRITICAL ARCHITECTURAL BOUNDARY:
 * This policy is controlled exclusively by the software engineer / vendor.
 * It is completely outside the scope and permissions of school administrators,
 * principals, teachers, and staff. It does not appear in any user-facing settings.
 */

export interface VendorLicensePolicy {
  // Whether expiration and working schedule are enforced
  isEnforced: boolean;

  // Software license expiry cutoff date (YYYY-MM-DD)
  // After 23:59:59 of this date, the application locks.
  expiryDate: string;

  // Allowed operational days of the week:
  // 0 = Sunday, 1 = Monday, 2 = Tuesday, 3 = Wednesday, 4 = Thursday, 5 = Friday, 6 = Saturday
  allowedDays: number[];

  // Daily permitted working hours (24h format HH:mm)
  dailyStartTime: string;
  dailyEndTime: string;

  // Developer / Vendor secret key to authorize renewals or emergency access
  // Strictly known only to the developer / vendor.
  vendorSecretKey: string;

  // Vendor contact information displayed to the customer when locked
  vendorName: string;
  vendorSupportEmail: string;
  vendorSupportPhone: string;
}

const VENDOR_POLICY_STORAGE_KEY = 'scholardesk_vendor_license_policy_v1';
export const VENDOR_SESSION_BYPASS_KEY = 'scholardesk_vendor_session_bypass_until';

// Default Vendor Policy Configuration
// Update these values when deploying software builds for specific clients
export const DEFAULT_VENDOR_LICENSE: VendorLicensePolicy = {
  isEnforced: true,
  expiryDate: '2027-03-31', // Expiration date: March 31, 2027
  allowedDays: [1, 2, 3, 4, 5, 6], // Monday to Saturday (Sundays locked)
  dailyStartTime: '07:30', // Daily start: 07:30 AM
  dailyEndTime: '19:00', // Daily end: 07:00 PM
  vendorSecretKey: 'DEV-SCHOLAR-9981', // Secret vendor master key
  vendorName: 'ScholarDesk Software Systems',
  vendorSupportEmail: 'licensing@scholardesk.net',
  vendorSupportPhone: '+91 98765 43210',
};

export function loadVendorLicense(): VendorLicensePolicy {
  try {
    const raw = localStorage.getItem(VENDOR_POLICY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_VENDOR_LICENSE, ...parsed };
    }
  } catch (e) {
    console.error('Failed to load stored vendor license, using defaults', e);
  }
  return DEFAULT_VENDOR_LICENSE;
}

export function saveVendorLicense(policy: VendorLicensePolicy): void {
  try {
    localStorage.setItem(VENDOR_POLICY_STORAGE_KEY, JSON.stringify(policy));
  } catch (e) {
    console.error('Failed to save vendor license', e);
  }
}

/**
 * Deterministic cryptographic checksum algorithm for offline license tokens
 */
function computeLicenseHash(payload: string, secret: string): string {
  let hash = 5381;
  const combined = payload + secret;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) + hash + combined.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

/**
 * Generate a cryptographically signed offline activation token that the vendor
 * can issue to a customer via WhatsApp, Email, or SMS to unlock or extend the app.
 */
export function generateLicenseKey(
  expiryDate: string, // YYYY-MM-DD
  allowedDays: number[], // e.g. [1,2,3,4,5,6]
  startTime: string, // e.g. '07:30'
  endTime: string, // e.g. '19:00'
  secretKey: string = DEFAULT_VENDOR_LICENSE.vendorSecretKey
): string {
  const cleanExp = expiryDate.replace(/-/g, ''); // 20270331
  const daysStr = [...allowedDays].sort((a, b) => a - b).join(''); // 123456
  const cleanStart = startTime.replace(':', ''); // 0730
  const cleanEnd = endTime.replace(':', ''); // 1900
  const payload = `${cleanExp}-${daysStr}-${cleanStart}-${cleanEnd}`;
  const sig = computeLicenseHash(payload, secretKey);
  return `SD-LIC-${payload}-${sig}`;
}

/**
 * Validates and parses an offline license token entered by the user
 */
export function parseAndVerifyLicenseKey(
  key: string,
  secretKey: string = DEFAULT_VENDOR_LICENSE.vendorSecretKey
): { success: boolean; policy?: Partial<VendorLicensePolicy>; error?: string } {
  try {
    const trimmed = key.trim().toUpperCase();
    const match = trimmed.match(/^SD-LIC-(\d{8})-([0-6]+)-(\d{4})-(\d{4})-([A-Z0-9]{6})$/);
    if (!match) {
      return {
        success: false,
        error: 'Invalid activation code format. Correct format: SD-LIC-YYYYMMDD-DAYS-ST-ET-XXXXXX',
      };
    }

    const [_, expRaw, daysRaw, startRaw, endRaw, sig] = match;
    const payload = `${expRaw}-${daysRaw}-${startRaw}-${endRaw}`;
    const expectedSig = computeLicenseHash(payload, secretKey);

    if (sig !== expectedSig) {
      return { success: false, error: 'Invalid activation key signature or incorrect vendor key.' };
    }

    // Extract expiry date: YYYY-MM-DD
    const expiryDate = `${expRaw.slice(0, 4)}-${expRaw.slice(4, 6)}-${expRaw.slice(6, 8)}`;
    // Extract days
    const allowedDays = daysRaw.split('').map(Number);
    // Extract times
    const dailyStartTime = `${startRaw.slice(0, 2)}:${startRaw.slice(2, 4)}`;
    const dailyEndTime = `${endRaw.slice(0, 2)}:${endRaw.slice(2, 4)}`;

    return {
      success: true,
      policy: {
        isEnforced: true,
        expiryDate,
        allowedDays,
        dailyStartTime,
        dailyEndTime,
      },
    };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to parse activation key' };
  }
}

export interface LicenseValidationResult {
  isLocked: boolean;
  reason?: 'expired' | 'outside_days' | 'outside_hours';
  title?: string;
  message?: string;
  nextAllowedWindow?: string;
}

export function validateVendorLicense(policy: VendorLicensePolicy = loadVendorLicense()): LicenseValidationResult {
  if (!policy.isEnforced) {
    return { isLocked: false };
  }

  // Check if vendor has an active temporary bypass
  try {
    const bypassUntil = sessionStorage.getItem(VENDOR_SESSION_BYPASS_KEY);
    if (bypassUntil) {
      const expiry = Number(bypassUntil);
      if (Date.now() < expiry) {
        return { isLocked: false };
      }
    }
  } catch (e) {
    // Ignore storage errors
  }

  const now = new Date();

  // 1. Expiration Date Check
  if (policy.expiryDate) {
    const [year, month, day] = policy.expiryDate.split('-').map(Number);
    const expiryTime = new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
    if (now.getTime() > expiryTime) {
      return {
        isLocked: true,
        reason: 'expired',
        title: 'Institutional Software License Expired',
        message: `The authorized institutional license for this ScholarDesk software build expired on ${policy.expiryDate}.`,
        nextAllowedWindow: 'Please contact the software provider to renew or extend the deployment license agreement.',
      };
    }
  }

  // 2. Allowed Days of the Week Check
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  if (policy.allowedDays && policy.allowedDays.length > 0) {
    const currentDay = now.getDay(); // 0 = Sun, 1 = Mon ...
    if (!policy.allowedDays.includes(currentDay)) {
      const allowedNames = policy.allowedDays.map((d) => dayNames[d]).join(', ');
      return {
        isLocked: true,
        reason: 'outside_days',
        title: 'Outside Licensed Operational Days',
        message: `Today is ${dayNames[currentDay]}. This software installation is authorized to operate only on: ${allowedNames}.`,
        nextAllowedWindow: 'Software access will automatically resume on the next authorized operational day.',
      };
    }
  }

  // 3. Working Hours Window Check
  if (policy.dailyStartTime && policy.dailyEndTime) {
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentTotalMin = currentHours * 60 + currentMinutes;

    const [startH, startM] = policy.dailyStartTime.split(':').map(Number);
    const [endH, endM] = policy.dailyEndTime.split(':').map(Number);
    const startTotalMin = startH * 60 + startM;
    const endTotalMin = endH * 60 + endM;

    if (currentTotalMin < startTotalMin || currentTotalMin > endTotalMin) {
      const formatTime = (h: number, m: number) => {
        const period = h >= 12 ? 'PM' : 'AM';
        const displayH = h % 12 === 0 ? 12 : h % 12;
        return `${displayH}:${m < 10 ? '0' + m : m} ${period}`;
      };

      const formattedStart = formatTime(startH, startM);
      const formattedEnd = formatTime(endH, endM);

      return {
        isLocked: true,
        reason: 'outside_hours',
        title: 'Outside Authorized Working Hours',
        message: `Authorized operational hours for this institution are restricted to ${formattedStart} – ${formattedEnd}.`,
        nextAllowedWindow: `The application will open for institutional access at ${formattedStart}.`,
      };
    }
  }

  return { isLocked: false };
}
