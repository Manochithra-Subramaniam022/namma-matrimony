import fs from 'fs';
import path from 'path';

export interface StoredUserAccountOverride {
  mobile: string;
  username?: string;
  password?: string;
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
