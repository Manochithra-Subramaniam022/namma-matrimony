/**
 * Isolated browser session helpers so each Pathivalar Vivaram account
 * gets its own distinct session ID, decisions, sent requests, and drafts.
 */

const ACTIVE_KEYS = [
  'namma_thanivivaram_active',
  'namma_user_mobile',
  'namma_thanivivaram_username',
  'namma_user_name',
  'namma_user_caste',
  'namma_thanivivaram_user',
  'namma_pathivalar_session_id',
  'namma_registrations',
  'namma_matrimony_draft',
  'namma_matrimony_completed_steps',
  'namma_matrimony_profile',
  'namma_sent_requests',
  'namma_profile_decisions',
] as const;

export function cleanPathivalarMobile(mobile?: string | null): string {
  return String(mobile || '').replace(/\D/g, '').slice(-10);
}

export function getScopedKey(mobile: string, key: 'decisions' | 'sent_requests' | 'registrations' | 'caste'): string {
  const cleanMob = cleanPathivalarMobile(mobile);
  return `namma_pv_${cleanMob}_${key}`;
}

export function activatePathivalarSession(params: {
  mobile: string;
  username: string;
  caste?: string;
  profiles?: any[];
}): string {
  if (typeof window === 'undefined') return '';

  const cleanMob = cleanPathivalarMobile(params.mobile);
  const username = (params.username || cleanMob).trim();
  const sessionId = `pv_${cleanMob}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  // Clear previous Pathivalar's active keys so nothing leaks across accounts
  ACTIVE_KEYS.forEach((k) => localStorage.removeItem(k));

  let resolvedCaste = (params.caste || '').trim();
  if (!resolvedCaste) {
    try {
      resolvedCaste = (localStorage.getItem(getScopedKey(cleanMob, 'caste')) || '').trim();
    } catch { }
  }
  if (!resolvedCaste && Array.isArray(params.profiles) && params.profiles[0]?.caste) {
    resolvedCaste = String(params.profiles[0].caste).trim();
  }

  localStorage.setItem('namma_thanivivaram_active', 'true');
  localStorage.setItem('namma_user_mobile', cleanMob);
  localStorage.setItem('namma_thanivivaram_username', username);
  localStorage.setItem('namma_user_name', username);
  if (resolvedCaste) {
    localStorage.setItem('namma_user_caste', resolvedCaste);
    localStorage.setItem(getScopedKey(cleanMob, 'caste'), resolvedCaste);
  }
  localStorage.setItem('namma_pathivalar_session_id', sessionId);
  localStorage.setItem(
    'namma_thanivivaram_user',
    JSON.stringify({ mobile: cleanMob, username, caste: resolvedCaste || undefined, sessionId })
  );
  try {
    sessionStorage.setItem('namma_pathivalar_session_id', sessionId);
  } catch { }

  // Load this Pathivalar's own scoped decisions & sent requests
  try {
    const scopedDecisions = localStorage.getItem(getScopedKey(cleanMob, 'decisions'));
    localStorage.setItem('namma_profile_decisions', scopedDecisions || '{}');
  } catch {
    localStorage.setItem('namma_profile_decisions', '{}');
  }

  try {
    const scopedSent = localStorage.getItem(getScopedKey(cleanMob, 'sent_requests'));
    localStorage.setItem('namma_sent_requests', scopedSent || '[]');
  } catch {
    localStorage.setItem('namma_sent_requests', '[]');
  }

  if (Array.isArray(params.profiles)) {
    const serialized = JSON.stringify(params.profiles);
    localStorage.setItem('namma_registrations', serialized);
    localStorage.setItem(getScopedKey(cleanMob, 'registrations'), serialized);
  } else {
    try {
      const scopedRegs = localStorage.getItem(getScopedKey(cleanMob, 'registrations'));
      localStorage.setItem('namma_registrations', scopedRegs || '[]');
    } catch {
      localStorage.setItem('namma_registrations', '[]');
    }
  }

  try {
    window.dispatchEvent(new Event('namma_auth_changed'));
  } catch { }

  return sessionId;
}

export function savePathivalarDecisions(decisions: Record<string, any>, mobile?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(decisions || {});
    localStorage.setItem('namma_profile_decisions', serialized);
    const cleanMob = cleanPathivalarMobile(mobile || localStorage.getItem('namma_user_mobile'));
    if (cleanMob) {
      localStorage.setItem(getScopedKey(cleanMob, 'decisions'), serialized);
    }
  } catch { }
}

export function loadPathivalarDecisions(mobile?: string | null): Record<string, any> {
  if (typeof window === 'undefined') return {};
  try {
    const cleanMob = cleanPathivalarMobile(mobile || localStorage.getItem('namma_user_mobile'));
    if (cleanMob) {
      const scoped = localStorage.getItem(getScopedKey(cleanMob, 'decisions'));
      if (scoped) return JSON.parse(scoped);
    }
    const active = localStorage.getItem('namma_thanivivaram_active') === 'true';
    if (!active) return {};
    const saved = localStorage.getItem('namma_profile_decisions');
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function clearActivePathivalarSession(options?: {
  deletePermanentScopedData?: boolean;
  mobile?: string | null;
}): void {
  if (typeof window === 'undefined') return;

  const cleanMob = cleanPathivalarMobile(options?.mobile || localStorage.getItem('namma_user_mobile'));
  ACTIVE_KEYS.forEach((k) => localStorage.removeItem(k));
  try {
    sessionStorage.removeItem('namma_pathivalar_session_id');
  } catch { }

  if (options?.deletePermanentScopedData && cleanMob) {
    localStorage.removeItem(getScopedKey(cleanMob, 'decisions'));
    localStorage.removeItem(getScopedKey(cleanMob, 'sent_requests'));
    localStorage.removeItem(getScopedKey(cleanMob, 'registrations'));
    localStorage.removeItem(getScopedKey(cleanMob, 'caste'));
  }

  try {
    window.dispatchEvent(new Event('namma_auth_changed'));
  } catch { }
}
