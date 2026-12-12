import fs from 'fs';
import path from 'path';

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
