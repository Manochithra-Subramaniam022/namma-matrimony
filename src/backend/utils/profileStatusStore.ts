import fs from 'fs';
import path from 'path';
import { supabase } from '@/lib/supabase';

const SYS_PROFILE_STATUS_NAME = '__SYSTEM_PROFILE_STATUS__';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'profile_statuses.json');

export interface ProfileStatusOverride {
  status: 'APPROVED' | 'REJECTED' | 'PENDING';
  isLive: boolean;
  approvedAt: string | null;
  approvedBy: string | null;
  rejectedReason: string | null;
  updatedAt: string;
}

type StatusStoreMap = Record<string, ProfileStatusOverride>;

function readStore(): StatusStoreMap {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return {};
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(data: StatusStoreMap) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write profile_statuses.json:', err);
  }
}

export function setProfileStatusOverride(
  id: string | null | undefined,
  displayId: string | null | undefined,
  override: ProfileStatusOverride
) {
  const store = readStore();
  if (id && typeof id === 'string') {
    store[`id:${id.trim().toLowerCase()}`] = override;
  }
  if (displayId && typeof displayId === 'string') {
    store[`disp:${displayId.trim().toLowerCase()}`] = override;
  }
  writeStore(store);
}

export function getProfileStatusOverride(
  id?: string | null,
  displayId?: string | null
): ProfileStatusOverride | null {
  const store = readStore();
  if (id && typeof id === 'string') {
    const byId = store[`id:${id.trim().toLowerCase()}`];
    if (byId) return byId;
  }
  if (displayId && typeof displayId === 'string') {
    const byDisp = store[`disp:${displayId.trim().toLowerCase()}`];
    if (byDisp) return byDisp;
  }
  return null;
}

export function applyProfileStatusOverride<T extends Record<string, any>>(profile: T): T {
  if (!profile) return profile;
  const override = getProfileStatusOverride(profile.id, profile.displayId);
  if (!override) return profile;
  return {
    ...profile,
    status: override.status,
    isLive: override.isLive,
    approvedAt: override.approvedAt,
    approvedBy: override.approvedBy,
    rejectedReason: override.rejectedReason,
  };
}

// --- Supabase-backed async helpers (works on Vercel / serverless live link) ---

export async function setProfileStatusOverrideAsync(
  id: string | null | undefined,
  displayId: string | null | undefined,
  override: ProfileStatusOverride
): Promise<void> {
  setProfileStatusOverride(id, displayId, override);
  const normId = id && typeof id === 'string' ? id.trim().toLowerCase() : '';
  const normDisp = displayId && typeof displayId === 'string' ? displayId.trim().toLowerCase() : '';
  if (!normId && !normDisp) return;

  try {
    const payload = {
      name: SYS_PROFILE_STATUS_NAME,
      gender: 'MALE',
      displayId: `SYS-STS-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      status: 'REJECTED',
      isLive: false,
      rejectedReason: '__DELETED_BY_ADMIN__',
      jathagamData: {
        __sysType: 'PROFILE_STATUS',
        deletedByAdmin: true,
        id: normId || null,
        displayId: normDisp || null,
        override,
      },
    };
    const { error } = await supabase.from('Profile').insert([payload]);
    if (error) {
      console.warn('setProfileStatusOverrideAsync Supabase warning:', error.message);
    }
  } catch (err) {
    console.warn('setProfileStatusOverrideAsync Supabase error:', err);
  }
}

export async function getProfileStatusOverridesMapAsync(): Promise<Record<string, ProfileStatusOverride>> {
  const merged: Record<string, ProfileStatusOverride> = { ...readStore() };

  try {
    const { data, error } = await supabase
      .from('Profile')
      .select('id, jathagamData')
      .eq('name', SYS_PROFILE_STATUS_NAME);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const jd = row?.jathagamData;
        const ov = jd?.override as ProfileStatusOverride | undefined;
        if (!ov) continue;
        const keys: string[] = [];
        if (jd?.id && typeof jd.id === 'string') keys.push(`id:${jd.id.trim().toLowerCase()}`);
        if (jd?.displayId && typeof jd.displayId === 'string') keys.push(`disp:${jd.displayId.trim().toLowerCase()}`);
        for (const k of keys) {
          const existing = merged[k];
          if (!existing || new Date(ov.updatedAt || 0).getTime() >= new Date(existing.updatedAt || 0).getTime()) {
            merged[k] = ov;
          }
        }
      }
    }
  } catch (err) {
    console.warn('getProfileStatusOverridesMapAsync Supabase warning:', err);
  }

  return merged;
}

export function applyStatusOverrideFromMap<T extends Record<string, any>>(
  profile: T,
  map: Record<string, ProfileStatusOverride>
): T {
  if (!profile) return profile;
  const byId = profile.id ? map[`id:${String(profile.id).trim().toLowerCase()}`] : undefined;
  const byDisp = profile.displayId ? map[`disp:${String(profile.displayId).trim().toLowerCase()}`] : undefined;
  const override = byId || byDisp;
  if (!override) return profile;
  return {
    ...profile,
    status: override.status,
    isLive: override.isLive,
    approvedAt: override.approvedAt,
    approvedBy: override.approvedBy,
    rejectedReason: override.rejectedReason,
  };
}
