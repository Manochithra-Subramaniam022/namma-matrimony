import fs from 'fs';
import path from 'path';
import { supabase } from '@/lib/supabase';

const SYS_DELETED_PROFILE_NAME = '__SYSTEM_DELETED_PROFILE__';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'deleted_profiles.json');

interface DeletedProfilesData {
  ids: string[];
  displayIds: string[];
}

function readStore(): DeletedProfilesData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { ids: [], displayIds: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      ids: Array.isArray(parsed?.ids) ? parsed.ids : [],
      displayIds: Array.isArray(parsed?.displayIds) ? parsed.displayIds : [],
    };
  } catch {
    return { ids: [], displayIds: [] };
  }
}

function writeStore(data: DeletedProfilesData) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write deleted_profiles.json:', err);
  }
}

export function markProfileDeleted(id?: string | null, displayId?: string | null) {
  const store = readStore();
  let changed = false;

  if (id && typeof id === 'string') {
    const normId = id.trim().toLowerCase();
    if (normId && !store.ids.includes(normId)) {
      store.ids.push(normId);
      changed = true;
    }
  }

  if (displayId && typeof displayId === 'string') {
    const normDisp = displayId.trim().toLowerCase();
    if (normDisp && !store.displayIds.includes(normDisp)) {
      store.displayIds.push(normDisp);
      changed = true;
    }
  }

  if (changed) {
    writeStore(store);
  }
}

export function isProfileMarkedDeleted(id?: string | null, displayId?: string | null): boolean {
  const store = readStore();
  if (id && typeof id === 'string' && store.ids.includes(id.trim().toLowerCase())) {
    return true;
  }
  if (displayId && typeof displayId === 'string' && store.displayIds.includes(displayId.trim().toLowerCase())) {
    return true;
  }
  return false;
}

// --- Supabase-backed async helpers (works on Vercel / serverless live link) ---

export async function markProfileDeletedAsync(id?: string | null, displayId?: string | null): Promise<void> {
  markProfileDeleted(id, displayId);
  const normId = id && typeof id === 'string' ? id.trim().toLowerCase() : '';
  const normDisp = displayId && typeof displayId === 'string' ? displayId.trim().toLowerCase() : '';
  if (!normId && !normDisp) return;

  try {
    const payload = {
      name: SYS_DELETED_PROFILE_NAME,
      gender: 'MALE',
      displayId: `SYS-DEL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: 'REJECTED',
      isLive: false,
      rejectedReason: '__DELETED_BY_ADMIN__',
      jathagamData: {
        __sysType: 'DELETED_PROFILE',
        deletedByAdmin: true,
        id: normId || null,
        displayId: normDisp || null,
        deletedAt: new Date().toISOString(),
      },
    };
    const { error } = await supabase.from('Profile').insert([payload]);
    if (error) {
      console.warn('markProfileDeletedAsync Supabase warning:', error.message);
    }
  } catch (err) {
    console.warn('markProfileDeletedAsync Supabase error:', err);
  }
}

export async function getDeletedProfilesSetAsync(): Promise<{ ids: Set<string>; displayIds: Set<string> }> {
  const local = readStore();
  const ids = new Set<string>(local.ids.map((s) => s.trim().toLowerCase()));
  const displayIds = new Set<string>(local.displayIds.map((s) => s.trim().toLowerCase()));

  try {
    const { data, error } = await supabase
      .from('Profile')
      .select('id, jathagamData')
      .eq('name', SYS_DELETED_PROFILE_NAME);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const jd = row?.jathagamData;
        if (jd?.id && typeof jd.id === 'string') ids.add(jd.id.trim().toLowerCase());
        if (jd?.displayId && typeof jd.displayId === 'string') displayIds.add(jd.displayId.trim().toLowerCase());
      }
    }
  } catch (err) {
    console.warn('getDeletedProfilesSetAsync Supabase warning:', err);
  }

  return { ids, displayIds };
}
