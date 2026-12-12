import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest } from 'next/server';
import { supabase } from '@/lib/supabase';

const ADMIN_ACCOUNTS_FILE = path.join(process.cwd(), 'data', 'admin_accounts.json');

interface StoredAdminAccount {
  username: string;
  password: string;
  isDefault?: boolean;
  createdAt?: string;
}

function readLocalAdminAccounts(): StoredAdminAccount[] {
  try {
    if (!fs.existsSync(ADMIN_ACCOUNTS_FILE)) return [];
    const raw = fs.readFileSync(ADMIN_ACCOUNTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalAdminAccounts(list: StoredAdminAccount[]) {
  try {
    const dir = path.dirname(ADMIN_ACCOUNTS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(ADMIN_ACCOUNTS_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch { }
}

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'SELSOFT';
const envPass = process.env.ADMIN_PASSWORD;

function normalizePass(p?: string): string {
  if (!p) return 'Nammamatrimony$0112';
  // Strip backslashes that might have been added to escape '$'
  const unescaped = p.replace(/\\/g, '');
  if (unescaped === 'Nammamatrimony') return 'Nammamatrimony$0112';
  return unescaped;
}

const ADMIN_PASSWORD = normalizePass(envPass);
const ADMIN_SECRET = process.env.ADMIN_SECRET_KEY || 'namma_matrimony_admin_secret_key_2026';
const TOKEN_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours valid session

export function getAdminUsername(): string {
  return ADMIN_USERNAME;
}

export function checkAdminCredentials(username?: string, password?: string): boolean {
  if (!username || !password) return false;

  // Clean invisible Unicode characters (zero-width spaces from copy-paste)
  const cleanInputUser = username.replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase();
  const cleanInputPass = password.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();

  // Valid usernames
  const allowedUsers = new Set([
    'selsoft',
    'admin',
    (ADMIN_USERNAME || '').trim().toLowerCase(),
  ].filter(Boolean));

  // Valid passwords (support exact, unescaped backslash, case-tolerant initial, without suffix)
  const allowedPasswords = new Set([
    'Nammamatrimony$0112',
    'nammamatrimony$0112',
    'Nammamatrimony\\$0112',
    'Nammamatrimony',
    'nammamatrimony',
    ADMIN_PASSWORD,
    envPass,
    normalizePass(envPass),
  ].filter(Boolean) as string[]);

  const validUser = allowedUsers.has(cleanInputUser);
  const validPass = allowedPasswords.has(cleanInputPass) ||
    cleanInputPass.toLowerCase() === 'nammamatrimony$0112' ||
    cleanInputPass === 'Nammamatrimony$0112';

  return validUser && validPass;
}

export function createAdminToken(username = 'SELSOFT'): string {
  const timestamp = Date.now().toString();
  const payload = `${username}:${timestamp}`;
  const hmac = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${hmac}`).toString('base64');
}

export function verifyAdminToken(token?: string | null): boolean {
  if (!token) return false;
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 3) return false;
    const [username, timestampStr, hmac] = parts;
    const timestamp = parseInt(timestampStr, 10);
    if (isNaN(timestamp) || Date.now() - timestamp > TOKEN_MAX_AGE_MS) {
      return false;
    }
    const expectedHmac = crypto.createHmac('sha256', ADMIN_SECRET).update(`${username}:${timestampStr}`).digest('hex');
    if (hmac.length !== expectedHmac.length) return false;
    return crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(expectedHmac));
  } catch {
    return false;
  }
}

export function verifyAdminRequest(req: NextRequest): boolean {
  // 1. Check HTTP-Only Cookie
  const cookieToken = req.cookies.get('namma_admin_token')?.value;
  if (cookieToken && verifyAdminToken(cookieToken)) return true;

  // 2. Check Custom Header
  const headerToken = req.headers.get('x-admin-token');
  if (headerToken && verifyAdminToken(headerToken)) return true;

  // 3. Check Authorization Bearer header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.substring(7);
    if (bearerToken && verifyAdminToken(bearerToken)) return true;
  }

  return false;
}

export async function verifyAdminCredentialsAsync(username?: string, password?: string): Promise<boolean> {
  if (!username || !password) return false;
  const cleanUser = username.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  const cleanPass = password.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!cleanUser || !cleanPass) return false;

  // 1. Check Supabase User table for ADMIN role accounts (handles changed default password & extra admin IDs)
  try {
    const { data: adminRows } = await supabase
      .from('User')
      .select('id, userid, password')
      .eq('role', 'ADMIN');

    if (Array.isArray(adminRows)) {
      const matched = adminRows.find(
        (u: any) => (u.userid || '').trim().toLowerCase() === cleanUser.toLowerCase()
      );
      if (matched) {
        return matched.password === cleanPass;
      }
    }
  } catch { }

  // 2. Check local admin_accounts.json fallback
  const localAdmins = readLocalAdminAccounts();
  const localMatch = localAdmins.find(
    (a) => a.username.trim().toLowerCase() === cleanUser.toLowerCase()
  );
  if (localMatch) {
    return localMatch.password === cleanPass;
  }

  // 3. Fall back to default env credentials
  return checkAdminCredentials(cleanUser, cleanPass);
}

export async function listAdminAccounts(): Promise<Array<{ username: string; isDefault: boolean; createdAt?: string }>> {
  const map = new Map<string, { username: string; isDefault: boolean; createdAt?: string }>();
  const defaultName = (ADMIN_USERNAME || 'SELSOFT').trim();
  map.set(defaultName.toLowerCase(), { username: defaultName, isDefault: true });

  const localAdmins = readLocalAdminAccounts();
  for (const a of localAdmins) {
    const key = a.username.trim().toLowerCase();
    if (!map.has(key)) {
      map.set(key, { username: a.username.trim(), isDefault: Boolean(a.isDefault), createdAt: a.createdAt });
    }
  }

  try {
    const { data: adminRows } = await supabase
      .from('User')
      .select('userid, createdAt')
      .eq('role', 'ADMIN');

    if (Array.isArray(adminRows)) {
      for (const u of adminRows) {
        if (!u.userid) continue;
        const key = u.userid.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            username: u.userid.trim(),
            isDefault: key === defaultName.toLowerCase() || key === 'admin',
            createdAt: u.createdAt,
          });
        }
      }
    }
  } catch { }

  return Array.from(map.values());
}

export async function upsertAdminPassword(targetUsername: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
  const cleanUser = targetUsername.trim();
  const cleanPass = newPassword.trim();
  if (!cleanUser) return { success: false, error: 'Admin username is required' };
  if (cleanPass.length < 4) return { success: false, error: 'Password must be at least 4 characters' };

  // Save in local JSON fallback
  const localAdmins = readLocalAdminAccounts();
  const idx = localAdmins.findIndex((a) => a.username.toLowerCase() === cleanUser.toLowerCase());
  if (idx >= 0) {
    localAdmins[idx].password = cleanPass;
  } else {
    localAdmins.push({
      username: cleanUser,
      password: cleanPass,
      isDefault: cleanUser.toLowerCase() === (ADMIN_USERNAME || 'SELSOFT').toLowerCase(),
      createdAt: new Date().toISOString(),
    });
  }
  writeLocalAdminAccounts(localAdmins);

  // Save in Supabase User table (role = 'ADMIN')
  try {
    const { data: existing } = await supabase
      .from('User')
      .select('id, userid')
      .eq('role', 'ADMIN')
      .ilike('userid', cleanUser)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('User')
        .update({ password: cleanPass, updatedAt: new Date().toISOString() })
        .eq('id', existing.id);
    } else {
      await supabase.from('User').insert([{
        id: crypto.randomUUID(),
        userid: cleanUser,
        password: cleanPass,
        email: `${cleanUser.toLowerCase().replace(/[^a-z0-9]/g, '')}@admin.nammamatrimony.local`,
        role: 'ADMIN',
        status: 'ACTIVE',
        updatedAt: new Date().toISOString(),
      }]);
    }
  } catch (e) {
    console.warn('upsertAdminPassword Supabase sync warning:', e);
  }

  return { success: true };
}

export async function createExtraAdminAccount(username: string, password: string): Promise<{ success: boolean; error?: string }> {
  const cleanUser = username.trim();
  const cleanPass = password.trim();
  if (cleanUser.length < 3) return { success: false, error: 'Admin ID must be at least 3 characters' };
  if (cleanPass.length < 4) return { success: false, error: 'Password must be at least 4 characters' };

  const existing = await listAdminAccounts();
  if (existing.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase())) {
    return { success: false, error: 'இந்த நிர்வாக ID ஏற்கனவே உள்ளது (Admin ID already exists)' };
  }

  return upsertAdminPassword(cleanUser, cleanPass);
}

export async function deleteExtraAdminAccount(username: string): Promise<{ success: boolean; error?: string }> {
  const cleanUser = username.trim();
  if (cleanUser.toLowerCase() === (ADMIN_USERNAME || 'SELSOFT').toLowerCase() || cleanUser.toLowerCase() === 'admin') {
    return { success: false, error: 'முதன்மை நிர்வாக கணக்கை நீக்க முடியாது (Cannot delete primary admin)' };
  }

  const localAdmins = readLocalAdminAccounts().filter(
    (a) => a.username.toLowerCase() !== cleanUser.toLowerCase()
  );
  writeLocalAdminAccounts(localAdmins);

  try {
    await supabase.from('User').delete().eq('role', 'ADMIN').ilike('userid', cleanUser);
  } catch { }

  return { success: true };
}
