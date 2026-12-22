import fs from 'fs';
import path from 'path';
import { supabase } from '@/lib/supabase';
import { insertSystemProfileRecord } from '@/backend/utils/supabaseSystemStore';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'profile_edits.json');
const SYS_PROFILE_EDIT_NAME = '__SYSTEM_PROFILE_EDIT__';

export interface ProfileEditOverride {
  id: string;
  displayId?: string | null;
  updatedAt: string;
  profileData: Record<string, any>;
  extraData?: Record<string, any>;
}

type EditStoreMap = Record<string, ProfileEditOverride>;

function readStore(): EditStoreMap {
  try {
    if (!fs.existsSync(STORE_PATH)) return {};
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(data: EditStoreMap) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Ignore read-only FS on serverless
  }
}

export async function saveProfileEditOverrideAsync(
  id: string,
  displayId: string | null | undefined,
  profileData: Record<string, any>,
  extraData?: Record<string, any>
): Promise<void> {
  const normId = id ? String(id).trim().toLowerCase() : '';
  const normDisp = displayId ? String(displayId).trim().toLowerCase() : '';
  if (!normId && !normDisp) return;

  const entry: ProfileEditOverride = {
    id: normId,
    displayId: normDisp || null,
    updatedAt: new Date().toISOString(),
    profileData,
    extraData,
  };

  const store = readStore();
  if (normId) store[`id:${normId}`] = entry;
  if (normDisp) store[`disp:${normDisp}`] = entry;
  writeStore(store);

  await insertSystemProfileRecord(
    SYS_PROFILE_EDIT_NAME,
    `SYS-EDT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    {
      __sysType: 'PROFILE_EDIT',
      id: normId || null,
      displayId: normDisp || null,
      updatedAt: entry.updatedAt,
      profileData,
      extraData,
    }
  );
}

export async function getProfileEditOverridesMapAsync(): Promise<EditStoreMap> {
  const merged: EditStoreMap = { ...readStore() };

  try {
    const { data, error } = await supabase
      .from('Profile')
      .select('id, jathagamData')
      .eq('name', SYS_PROFILE_EDIT_NAME);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const jd = row?.jathagamData;
        if (!jd?.profileData) continue;
        const entry: ProfileEditOverride = {
          id: jd.id || '',
          displayId: jd.displayId || null,
          updatedAt: jd.updatedAt || '',
          profileData: jd.profileData,
          extraData: jd.extraData,
        };
        const keys: string[] = [];
        if (jd.id && typeof jd.id === 'string') keys.push(`id:${jd.id.trim().toLowerCase()}`);
        if (jd.displayId && typeof jd.displayId === 'string') keys.push(`disp:${jd.displayId.trim().toLowerCase()}`);
        for (const k of keys) {
          const existing = merged[k];
          if (!existing || new Date(entry.updatedAt || 0).getTime() >= new Date(existing.updatedAt || 0).getTime()) {
            merged[k] = entry;
          }
        }
      }
    }
  } catch (err) {
    console.warn('getProfileEditOverridesMapAsync Supabase warning:', err);
  }

  return merged;
}

export function applyEditOverrideToRawProfile<T extends Record<string, any>>(
  profile: T,
  editMap: EditStoreMap
): T {
  if (!profile) return profile;
  const byId = profile.id ? editMap[`id:${String(profile.id).trim().toLowerCase()}`] : undefined;
  const byDisp = profile.displayId ? editMap[`disp:${String(profile.displayId).trim().toLowerCase()}`] : undefined;
  const override = byId || byDisp;
  if (!override) return profile;

  const pd = override.profileData || {};
  const ed = override.extraData || {};
  return {
    ...profile,
    ...pd,
    jathagamData: {
      ...(profile.jathagamData && typeof profile.jathagamData === 'object' ? profile.jathagamData : {}),
      ...(pd.jathagamData && typeof pd.jathagamData === 'object' ? pd.jathagamData : {}),
    },
    ...(ed.family ? { __editedFamily: ed.family } : {}),
    ...(ed.expectations ? { __editedExpectations: ed.expectations } : {}),
  };
}
