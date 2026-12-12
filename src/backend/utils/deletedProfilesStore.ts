import fs from 'fs';
import path from 'path';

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
