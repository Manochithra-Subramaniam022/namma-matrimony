import fs from 'fs';
import path from 'path';
import { supabase } from '@/lib/supabase';
import { insertSystemProfileRecord } from '@/backend/utils/supabaseSystemStore';

const SYS_USER_ACCOUNT_NAME = '__SYSTEM_USER_ACCOUNT__';

export interface StoredUserAccountOverride {
  mobile: string;
  username?: string;
  password?: string;
  caste?: string;
  deleted?: boolean;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'user_accounts.json');

function ensureFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
  } catch { }
}

export function cleanMobile(m?: string | null): string {
  if (!m) return '';
  return m.replace(/\D/g, '').slice(-10);
}

export function getAllUserOverrides(): StoredUserAccountOverride[] {
  ensureFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getUserOverride(mobile?: string | null, username?: string | null): StoredUserAccountOverride | null {
  const all = getAllUserOverrides();
  const cleanMob = cleanMobile(mobile);
  const cleanUser = (username || '').trim().toLowerCase();

  if (cleanMob) {
    const byMob = all.find((u) => cleanMobile(u.mobile) === cleanMob);
    if (byMob) return byMob;
  }
  if (cleanUser) {
    const byUser = all.find((u) => (u.username || '').trim().toLowerCase() === cleanUser);
    if (byUser) return byUser;
  }
  return null;
}

export function saveUserOverride(params: {
  mobile: string;
  username?: string;
  password?: string;
  caste?: string;
  deleted?: boolean;
}): StoredUserAccountOverride | null {
  const cleanMob = cleanMobile(params.mobile);
  if (!cleanMob) return null;

  const all = getAllUserOverrides();
  const idx = all.findIndex((u) => cleanMobile(u.mobile) === cleanMob);
  const now = new Date().toISOString();

  const updated: StoredUserAccountOverride = {
    mobile: cleanMob,
    username: params.username !== undefined ? params.username : all[idx]?.username,
    password: params.password !== undefined ? params.password : all[idx]?.password,
    caste: params.caste !== undefined ? params.caste : all[idx]?.caste,
    deleted: params.deleted !== undefined ? params.deleted : all[idx]?.deleted,
    updatedAt: now,
  };

  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.push(updated);
  }

  ensureFile();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(all, null, 2), 'utf-8');
  } catch (err) {
    console.error('saveUserOverride error:', err);
  }
  return updated;
}

// --- Supabase-backed async helpers (works on Vercel / serverless live link) ---

export async function getAllUserOverridesAsync(): Promise<StoredUserAccountOverride[]> {
  const local = getAllUserOverrides();
  const byMob = new Map<string, StoredUserAccountOverride>();

  for (const item of local) {
    const m = cleanMobile(item?.mobile);
    if (m) byMob.set(m, { ...item, mobile: m });
  }

  try {
    const { data, error } = await supabase
      .from('Profile')
      .select('id, jathagamData')
      .eq('name', SYS_USER_ACCOUNT_NAME);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const acc = row?.jathagamData?.account as StoredUserAccountOverride | undefined;
        const m = cleanMobile(acc?.mobile);
        if (!m || !acc) continue;
        const existing = byMob.get(m);
        if (
          !existing ||
          new Date(acc.updatedAt || 0).getTime() >= new Date(existing.updatedAt || 0).getTime()
        ) {
          byMob.set(m, { ...acc, mobile: m });
        }
      }
    }
  } catch (err) {
    console.warn('getAllUserOverridesAsync Supabase warning:', err);
  }

  return Array.from(byMob.values());
}

export async function getUserOverrideAsync(
  mobile?: string | null,
  username?: string | null
): Promise<StoredUserAccountOverride | null> {
  const all = await getAllUserOverridesAsync();
  const cleanMob = cleanMobile(mobile);
  const cleanUser = (username || '').trim().toLowerCase();

  if (cleanMob) {
    const byMob = all.find((u) => cleanMobile(u.mobile) === cleanMob);
    if (byMob) return byMob;
  }
  if (cleanUser) {
    const byUser = all.find((u) => (u.username || '').trim().toLowerCase() === cleanUser);
    if (byUser) return byUser;
  }
  return null;
}

export async function saveUserOverrideAsync(params: {
  mobile: string;
  username?: string;
  password?: string;
  caste?: string;
  deleted?: boolean;
}): Promise<StoredUserAccountOverride | null> {
  const cleanMob = cleanMobile(params.mobile);
  if (!cleanMob) return null;

  const existing = await getUserOverrideAsync(cleanMob, null);
  const now = new Date().toISOString();

  const updated: StoredUserAccountOverride = {
    mobile: cleanMob,
    username: params.username !== undefined ? params.username : existing?.username,
    password: params.password !== undefined ? params.password : existing?.password,
    caste: params.caste !== undefined ? params.caste : existing?.caste,
    deleted: params.deleted !== undefined ? params.deleted : existing?.deleted,
    updatedAt: now,
  };

  saveUserOverride(updated);

  await insertSystemProfileRecord(
    SYS_USER_ACCOUNT_NAME,
    `SYS-ACC-${cleanMob}-${Date.now()}`,
    {
      __sysType: 'USER_ACCOUNT',
      account: updated,
    }
  );

  return updated;
}
