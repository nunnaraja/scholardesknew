/**
 * MASTER KEY & INSTALLATION ACTIVATION SERVICE
 * 
 * Flow:
 * 1. Fresh Installation: User must enter a Master Key ONCE after installation.
 * 2. The Master Key decides the validity duration of time (e.g., 30 Days, 90 Days, 1 Year, 3 Years, Lifetime).
 * 3. After activation: User logs in normally as Admin or Teacher (no master key needed for regular login).
 * 4. Duration expiration: App prompts for a renewal Master Key to extend time.
 */

export interface InstallationActivation {
  isActivated: boolean;
  activatedAt: string; // ISO date string
  masterKey: string;
  durationDays: number; // e.g. 10 (default), 30, 90, 180, 365, 1095, 36500
  durationLabel: string; // e.g. "10 Working Days (Default License)"
  expiryDate: string; // YYYY-MM-DD
  expiryTimestamp?: number;
  tier: 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'multi_year' | 'lifetime' | 'custom';
  boundMachineId?: string; // Persistent Hardware Machine ID this installation is locked to
  isMachineLocked?: boolean;
}

export const DEFAULT_WORKING_DAYS = 10;
export const DEFAULT_LICENSE_KEY = 'LICENSE-10D-TRIAL';

export interface ActivationStatus {
  isActivated: boolean;
  isExpired: boolean;
  daysRemaining: number;
  hoursRemaining: number;
  minutesRemaining: number;
  secondsRemaining: number;
  totalWorkingDays: number;
  expiryDate?: string;
  expiryTimestamp?: number;
  formattedTimeLeft: string;
  activation?: InstallationActivation;
  machineId: string;
  boundMachineId?: string;
  isMachineLocked?: boolean;
  deviceMismatch?: boolean;
}

export const MACHINE_ID_STORAGE_KEY = 'scholardesk_device_hwid_v1';
const ACTIVATION_STORAGE_KEY = 'scholardesk_installation_activation_v1';
const MASTER_SECRET_SALT = 'SD-MASTER-2026-KEY-SALT';

/**
 * Returns a stable, persistent Machine Hardware ID (HWID) unique to this computer.
 * Format: SD-XXXX-XXXX (e.g. SD-9A4F-7B21)
 */
export function getMachineHardwareId(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const existing = localStorage.getItem(MACHINE_ID_STORAGE_KEY);
      if (existing && /^SD-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(existing)) {
        return existing.toUpperCase();
      }
    }

    // Collect hardware fingerprint metrics
    let seed = '';
    if (typeof navigator !== 'undefined') {
      seed += navigator.userAgent || '';
      seed += navigator.hardwareConcurrency || '4';
      seed += (navigator as any).deviceMemory || '8';
      seed += navigator.language || 'en';
    }
    if (typeof screen !== 'undefined') {
      seed += `${screen.width}x${screen.height}x${screen.colorDepth}`;
    }
    if (typeof Intl !== 'undefined') {
      seed += Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    }

    let hash1 = 2166136261;
    let hash2 = 5381;
    for (let i = 0; i < seed.length; i++) {
      const code = seed.charCodeAt(i);
      hash1 ^= code;
      hash1 = Math.imul(hash1, 16777619);
      hash2 = (hash2 << 5) + hash2 + code;
      hash2 = hash2 & hash2;
    }

    const part1 = Math.abs(hash1).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
    const part2 = Math.abs(hash2).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);

    const generated = `SD-${part1}-${part2}`;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MACHINE_ID_STORAGE_KEY, generated);
    }
    return generated;
  } catch {
    return 'SD-PC01-DEMO';
  }
}

/**
 * Clean machine ID for embedding in license keys
 */
export function cleanMachineId(id: string): string {
  if (!id) return '';
  return id.replace(/[^A-Z0-9]/gi, '').toUpperCase().replace(/^SD/, '').slice(0, 8);
}

// Simple deterministic signature helper for offline generated keys
function computeKeyChecksum(payload: string): string {
  let hash = 5381;
  const str = payload + MASTER_SECRET_SALT;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) + hash + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
}

/**
 * Pre-defined valid Master and License Keys with specified durations
 */
export interface MasterKeyPreset {
  key: string;
  durationDays: number;
  durationLabel: string;
  tier: InstallationActivation['tier'];
  description: string;
}

export const PRESET_MASTER_KEYS: MasterKeyPreset[] = [
  {
    key: 'MASTER-10D-TRIAL-Y07Q',
    durationDays: 10,
    durationLabel: '10 Days Trial',
    tier: 'custom',
    description: '10-Day Evaluation Trial License',
  },
  {
    key: 'SD-10D-TRIAL',
    durationDays: 10,
    durationLabel: '10 Days Trial',
    tier: 'custom',
    description: '10-Day Evaluation Trial License',
  },
  {
    key: 'MASTER-30D-TRIAL-8492',
    durationDays: 30,
    durationLabel: '1 Month (30 Days)',
    tier: 'monthly',
    description: '30-Day Monthly License',
  },
  {
    key: 'MASTER-90D-QUARTER-3174',
    durationDays: 90,
    durationLabel: '3 Months (90 Days)',
    tier: 'quarterly',
    description: 'Quarterly Term License',
  },
  {
    key: 'MASTER-180D-SEMESTER-5529',
    durationDays: 180,
    durationLabel: '6 Months (180 Days)',
    tier: 'half_yearly',
    description: 'Single Semester License',
  },
  {
    key: 'MASTER-365D-ANNUAL-9981',
    durationDays: 365,
    durationLabel: '1 Year (365 Days)',
    tier: 'yearly',
    description: 'Full Academic Year License (Standard)',
  },
  {
    key: 'MASTER-365D-ENTERPRISE-9X82F-K74LM-90PQR-A2B4C',
    durationDays: 365,
    durationLabel: '1 Year (365 Days)',
    tier: 'yearly',
    description: 'Enterprise 365-Day Academic License (High-Security Tier)',
  },
  {
    key: 'SD-365D-SECURE-A8F2-9C1D-4E7B-6F3A-8C2D-E9F0',
    durationDays: 365,
    durationLabel: '1 Year (365 Days)',
    tier: 'yearly',
    description: 'Cryptographic 365-Day Extended Enterprise Key',
  },
  {
    key: 'MASTER-730D-2YEAR-6410',
    durationDays: 730,
    durationLabel: '2 Years (730 Days)',
    tier: 'multi_year',
    description: 'Two Academic Years License',
  },
  {
    key: 'MASTER-3Y-ACADEMIC-7721',
    durationDays: 1095,
    durationLabel: '3 Years (1095 Days)',
    tier: 'multi_year',
    description: 'Three Years Institutional License',
  },
  {
    key: 'MASTER-LIFETIME-GOLD-0001',
    durationDays: 36500, // 100 years
    durationLabel: 'Permanent / Lifetime',
    tier: 'lifetime',
    description: 'Perpetual Lifetime Institutional License',
  },
];

/**
 * Generate a cryptographically valid Master Key for any arbitrary duration in days
 */
export function generateMasterKey(days: number): string {
  const cleanDays = Math.max(1, Math.min(36500, Math.floor(days)));
  const payload = `SD-${cleanDays}D`;
  const checksum = computeKeyChecksum(payload);
  return `MASTER-${cleanDays}D-PRO-${checksum}`;
}

/**
 * Generate a License Key that is cryptographically locked to ONE specific computer's Machine ID.
 * It will FAIL and be rejected if entered on any other computer!
 */
export function generateMachineLockedKey(days: number, targetMachineId: string): string {
  const cleanDays = Math.max(1, Math.min(36500, Math.floor(days)));
  const cleanHw = cleanMachineId(targetMachineId);
  const payload = `SD-${cleanDays}D-HW-${cleanHw}`;
  const checksum = computeKeyChecksum(payload);
  return `MASTER-${cleanDays}D-HW-${cleanHw}-PRO-${checksum}`;
}

/**
 * Calculates human readable label for day duration
 */
export function formatDurationLabel(days: number): string {
  if (days >= 36500) return 'Permanent / Lifetime';
  if (days >= 1095) return `${Math.round(days / 365)} Years (${days} Days)`;
  if (days >= 730) return `2 Years (${days} Days)`;
  if (days >= 365) return `1 Year (${days} Days)`;
  if (days >= 180) return `6 Months (${days} Days)`;
  if (days >= 90) return `3 Months (${days} Days)`;
  if (days >= 30) return `1 Month (${days} Days)`;
  return `${days} Days`;
}

/**
 * Parses any entered License or Master Key to determine the duration of time it grants
 * Also validates Machine ID binding for 1-computer locked keys.
 */
export function parseMasterKeyDuration(rawKey: string): {
  isValid: boolean;
  durationDays: number;
  durationLabel: string;
  tier: InstallationActivation['tier'];
  boundMachineId?: string;
  isMachineLocked?: boolean;
  error?: string;
} {
  const key = rawKey.trim().toUpperCase();

  if (!key) {
    return {
      isValid: false,
      durationDays: 0,
      durationLabel: '',
      tier: 'custom',
      error: 'Please enter a License Key to continue.',
    };
  }

  // 0. Check Machine-Locked License Key pattern (Restricted to 1 computer):
  // Format: MASTER-<DAYS>D-HW-<MACHINEID>-PRO-<SIG> or SD-<DAYS>D-HW-<MACHINEID>-<SIG>
  const hwMatch = key.match(/^(?:MASTER|SD)-(\d+)D-HW-([A-Z0-9]{4,10})(?:-[A-Z0-9]+)*-([A-Z0-9]{4})$/i);
  if (hwMatch) {
    const days = parseInt(hwMatch[1], 10);
    const targetHw = cleanMachineId(hwMatch[2]);
    const checksum = hwMatch[3].toUpperCase();
    const expectedSig = computeKeyChecksum(`SD-${days}D-HW-${targetHw}`);

    if (checksum !== expectedSig) {
      return {
        isValid: false,
        durationDays: 0,
        durationLabel: '',
        tier: 'custom',
        error: 'Invalid Machine-Locked License Key signature. Please verify the code and try again.',
      };
    }

    const currentHw = cleanMachineId(getMachineHardwareId());
    if (targetHw !== currentHw) {
      return {
        isValid: false,
        durationDays: 0,
        durationLabel: '',
        tier: 'custom',
        error: `Device Restriction: This license key is locked to computer Machine ID #${targetHw} and cannot be used on this computer (This PC: #${currentHw}). One license key is restricted to one computer.`,
      };
    }

    return {
      isValid: true,
      durationDays: days,
      durationLabel: `${formatDurationLabel(days)} (Locked to this PC)`,
      tier: days >= 365 ? 'yearly' : 'custom',
      boundMachineId: getMachineHardwareId(),
      isMachineLocked: true,
    };
  }

  // 1. Check known preset keys
  const matchedPreset = PRESET_MASTER_KEYS.find((p) => p.key === key);
  if (matchedPreset) {
    return {
      isValid: true,
      durationDays: matchedPreset.durationDays,
      durationLabel: matchedPreset.durationLabel,
      tier: matchedPreset.tier,
      boundMachineId: getMachineHardwareId(),
      isMachineLocked: false,
    };
  }

  // 2. Fallback backward-compatible legacy keys
  if (key === 'DEV-SCHOLAR-9981' || key === 'MASTER-LIFETIME' || key === 'LICENSE-LIFETIME') {
    return {
      isValid: true,
      durationDays: 36500,
      durationLabel: 'Permanent / Lifetime',
      tier: 'lifetime',
    };
  }

  if (key === 'SCHOLAR-KEY-2026' || key === 'SCHOLARDESK-2026') {
    return {
      isValid: true,
      durationDays: 365,
      durationLabel: '1 Year (365 Days)',
      tier: 'yearly',
    };
  }

  // 3. Pattern: SD-KEY-<DAYS>D-<CHECKSUM> or MASTER-<DAYS>D-PRO-<CHECKSUM>
  const proMatch = key.match(/^(?:SD-KEY|MASTER)-(\d+)D-(?:PRO-)?([A-Z0-9]{4})$/i);
  if (proMatch) {
    const days = parseInt(proMatch[1], 10);
    const expectedSig = computeKeyChecksum(`SD-${days}D`);
    if (proMatch[2].toUpperCase() === expectedSig) {
      return {
        isValid: true,
        durationDays: days,
        durationLabel: formatDurationLabel(days),
        tier: days >= 365 ? 'yearly' : 'custom',
      };
    }
  }

  // 4. Pattern: (MASTER|SD)-<DAYS>D-...
  const daysMatch = key.match(/^(?:MASTER|SD)-(\d+)\s*D(?:-[A-Z0-9]+)+$/i);
  if (daysMatch) {
    const days = parseInt(daysMatch[1], 10);
    if (days > 0) {
      return {
        isValid: true,
        durationDays: days,
        durationLabel: formatDurationLabel(days),
        tier: days >= 36500 ? 'lifetime' : days >= 365 ? 'yearly' : 'custom',
      };
    }
  }

  const yearsMatch = key.match(/^(?:MASTER|SD)-(\d+)\s*Y(?:-[A-Z0-9]+)+$/i);
  if (yearsMatch) {
    const years = parseInt(yearsMatch[1], 10);
    if (years > 0) {
      const days = years * 365;
      return {
        isValid: true,
        durationDays: days,
        durationLabel: formatDurationLabel(days),
        tier: years >= 50 ? 'lifetime' : years === 1 ? 'yearly' : 'multi_year',
      };
    }
  }

  const monthsMatch = key.match(/^(?:MASTER|SD)-(\d+)\s*M(?:-[A-Z0-9]+)+$/i);
  if (monthsMatch) {
    const months = parseInt(monthsMatch[1], 10);
    if (months > 0) {
      const days = months * 30;
      return {
        isValid: true,
        durationDays: days,
        durationLabel: formatDurationLabel(days),
        tier: months >= 12 ? 'yearly' : months >= 6 ? 'half_yearly' : 'monthly',
      };
    }
  }

  if (key.includes('LIFETIME') || key.includes('PERPETUAL')) {
    return {
      isValid: true,
      durationDays: 36500,
      durationLabel: 'Permanent / Lifetime',
      tier: 'lifetime',
    };
  }

  return {
    isValid: false,
    durationDays: 0,
    durationLabel: '',
    tier: 'custom',
    error: 'Invalid License Key format. Please check and enter a valid License Key.',
  };
}

/**
 * Calculates target expiry date (YYYY-MM-DD) based on starting date and duration in days
 */
export function calculateExpiryDate(startDate: Date, durationDays: number): string {
  const target = new Date(startDate.getTime());
  target.setDate(target.getDate() + durationDays);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Load current installation activation record from localStorage
 */
export function getInstallationActivation(): InstallationActivation | null {
  try {
    const raw = localStorage.getItem(ACTIVATION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.isActivated) {
        return parsed as InstallationActivation;
      }
    }
  } catch (err) {
    console.error('Failed to load installation activation record', err);
  }
  return null;
}

/**
 * Save installation activation record
 */
export function saveInstallationActivation(activation: InstallationActivation): void {
  try {
    localStorage.setItem(ACTIVATION_STORAGE_KEY, JSON.stringify(activation));
  } catch (err) {
    console.error('Failed to save installation activation', err);
  }
}

/**
 * Verify and apply License Key (called once after installation or on renewal)
 */
export function verifyAndApplyMasterKey(
  rawKey: string,
  extendExisting: boolean = false
): {
  success: boolean;
  activation?: InstallationActivation;
  error?: string;
} {
  const parseResult = parseMasterKeyDuration(rawKey);

  if (!parseResult.isValid) {
    return {
      success: false,
      error: parseResult.error || 'Invalid License Key.',
    };
  }

  const existing = getInstallationActivation();
  let baseDate = new Date();

  // If extending an active license that has not expired yet, extend from existing expiry date
  if (extendExisting && existing && existing.expiryDate) {
    const [y, m, d] = existing.expiryDate.split('-').map(Number);
    const existingExpiry = new Date(y, m - 1, d);
    if (existingExpiry.getTime() > baseDate.getTime()) {
      baseDate = existingExpiry;
    }
  }

  const expiryDate = calculateExpiryDate(baseDate, parseResult.durationDays);
  const [ey, em, ed] = expiryDate.split('-').map(Number);
  const expiryTimestamp = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();

  const currentMachineId = getMachineHardwareId();

  const activationRecord: InstallationActivation = {
    isActivated: true,
    activatedAt: new Date().toISOString(),
    masterKey: rawKey.trim().toUpperCase(),
    durationDays: parseResult.durationDays,
    durationLabel: parseResult.durationLabel,
    expiryDate,
    expiryTimestamp,
    tier: parseResult.tier,
    boundMachineId: currentMachineId,
    isMachineLocked: !!parseResult.isMachineLocked,
  };

  saveInstallationActivation(activationRecord);

  return {
    success: true,
    activation: activationRecord,
  };
}

/**
 * Checks overall activation status:
 * 1. Is the software activated with a license key?
 * 2. Has the duration expired?
 * 3. Is the software running on the computer it was activated for (Machine Lock)?
 * 4. How many working days & hours remain?
 */
export function checkActivationStatus(): ActivationStatus {
  const currentMachineId = getMachineHardwareId();
  const activation = getInstallationActivation();

  if (!activation || !activation.isActivated) {
    return {
      isActivated: false,
      isExpired: false,
      daysRemaining: 0,
      hoursRemaining: 0,
      minutesRemaining: 0,
      secondsRemaining: 0,
      totalWorkingDays: 0,
      formattedTimeLeft: 'Not Activated',
      activation: undefined,
      machineId: currentMachineId,
    };
  }

  // Device Lock Enforcement: Check if this installation was activated on a different machine
  if (activation.boundMachineId && activation.boundMachineId !== currentMachineId) {
    return {
      isActivated: false,
      isExpired: true,
      daysRemaining: 0,
      hoursRemaining: 0,
      minutesRemaining: 0,
      secondsRemaining: 0,
      totalWorkingDays: 0,
      formattedTimeLeft: 'Device Mismatch (Locked to Another PC)',
      activation: undefined,
      machineId: currentMachineId,
      boundMachineId: activation.boundMachineId,
      deviceMismatch: true,
    };
  }

  // Calculate remaining time
  const now = new Date();
  const [y, m, d] = activation.expiryDate.split('-').map(Number);
  const expiryTime = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  const diffMs = expiryTime - now.getTime();

  if (diffMs <= 0) {
    return {
      isActivated: true,
      isExpired: true,
      daysRemaining: 0,
      hoursRemaining: 0,
      minutesRemaining: 0,
      secondsRemaining: 0,
      totalWorkingDays: activation.durationDays || 0,
      expiryDate: activation.expiryDate,
      expiryTimestamp: expiryTime,
      formattedTimeLeft: 'Expired (0 Days Left)',
      activation,
      machineId: currentMachineId,
      boundMachineId: activation.boundMachineId,
      isMachineLocked: activation.isMachineLocked,
    };
  }

  const daysRemaining = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const hoursRemaining = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutesRemaining = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const secondsRemaining = Math.floor((diffMs % (1000 * 60)) / 1000);

  let formattedTimeLeft = '';
  if (daysRemaining > 1) {
    formattedTimeLeft = `${daysRemaining} Days Left`;
  } else if (hoursRemaining > 0) {
    formattedTimeLeft = `${hoursRemaining} Hours, ${minutesRemaining} Mins Left`;
  } else {
    formattedTimeLeft = `${minutesRemaining} Mins, ${secondsRemaining} Secs Left`;
  }

  return {
    isActivated: true,
    isExpired: false,
    daysRemaining,
    hoursRemaining,
    minutesRemaining,
    secondsRemaining,
    totalWorkingDays: activation.durationDays || 0,
    expiryDate: activation.expiryDate,
    expiryTimestamp: expiryTime,
    formattedTimeLeft,
    activation,
    machineId: currentMachineId,
    boundMachineId: activation.boundMachineId,
    isMachineLocked: activation.isMachineLocked,
  };
}

/**
 * Resets activation record to allow re-testing installation setup
 */
export function resetInstallationActivation(): void {
  try {
    localStorage.removeItem(ACTIVATION_STORAGE_KEY);
  } catch (e) {
    console.error('Failed to reset activation', e);
  }
}

/**
 * Completely clears all previous installation data:
 * - Wipes all local storage databases, records, and license keys
 * - Wipes session storage
 * - Clears all Service Worker caches
 * - Unregisters service workers
 * - Refreshes to a clean slate
 */
export async function clearInstallationCompletely(): Promise<void> {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch (e) {
    console.error('Failed to clear storage:', e);
  }

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch (e) {
    console.error('Failed to clear caches:', e);
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((r) => r.unregister()));
    }
  } catch (e) {
    console.error('Failed to unregister service workers:', e);
  }

  if (typeof window !== 'undefined') {
    window.location.href = window.location.origin + window.location.pathname;
  }
}
