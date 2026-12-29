/** Storage layer.
 *
 *  Everything lives in chrome.storage.local: sync tops out around 100KB total
 *  and 8KB per item, which a few dozen saved descriptions blow through. Local
 *  is roomy, and CSV export covers the "get my data out" case instead.
 *
 *  Outside the extension (the dev preview page) it falls back to localStorage
 *  so the UI can be run and screenshotted in a normal tab.
 */
import { DEFAULT_SETTINGS } from './model.js';

const KEY_APPS = 'applications';
const KEY_SETTINGS = 'settings';

const hasChrome = typeof chrome !== 'undefined' && chrome?.storage?.local;

const area = hasChrome
  ? chrome.storage.local
  : {
      async get(keys) {
        const out = {};
        for (const k of [].concat(keys)) {
          try {
            const raw = localStorage.getItem(`applytrack:${k}`);
            if (raw != null) out[k] = JSON.parse(raw);
          } catch {
            /* private mode, blocked storage — behave like an empty store */
          }
        }
        return out;
      },
      async set(obj) {
        for (const [k, v] of Object.entries(obj)) {
          try {
            localStorage.setItem(`applytrack:${k}`, JSON.stringify(v));
          } catch {
            /* ignore */
          }
        }
      },
    };

export async function getApplications() {
  const out = await area.get(KEY_APPS);
  return Array.isArray(out[KEY_APPS]) ? out[KEY_APPS] : [];
}

export async function setApplications(apps) {
  await area.set({ [KEY_APPS]: apps });
  return apps;
}

export async function addApplication(app) {
  const apps = await getApplications();
  const next = [app, ...apps];
  await setApplications(next);
  return next;
}

export async function updateApplication(id, patch) {
  const apps = await getApplications();
  const next = apps.map((a) =>
    a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a,
  );
  await setApplications(next);
  return next;
}

export async function removeApplication(id) {
  const apps = await getApplications();
  const next = apps.filter((a) => a.id !== id);
  await setApplications(next);
  return next;
}

/** True when this URL is already tracked — stops the same posting twice. */
export async function findByUrl(url) {
  if (!url) return null;
  const apps = await getApplications();
  const bare = stripQuery(url);
  return apps.find((a) => stripQuery(a.url) === bare) || null;
}

export function stripQuery(url) {
  try {
    const u = new URL(url);
    // LinkedIn carries the job id in the query string on collection pages.
    const keep = u.searchParams.get('currentJobId');
    return keep ? `${u.origin}${u.pathname}?currentJobId=${keep}` : `${u.origin}${u.pathname}`;
  } catch {
    return url;
  }
}

export async function getSettings() {
  const out = await area.get(KEY_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(out[KEY_SETTINGS] || {}) };
}

export async function setSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await area.set({ [KEY_SETTINGS]: next });
  return next;
}

export function onApplicationsChanged(handler) {
  if (!hasChrome || !chrome.storage.onChanged) return () => {};
  const listener = (changes, areaName) => {
    if (areaName === 'local' && changes[KEY_APPS]) handler(changes[KEY_APPS].newValue || []);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
