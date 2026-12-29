/** Shared data model. Kept framework-free so the popup, the content script
 *  and the service worker can all import it. */

export const STATUSES = ['saved', 'applied', 'interview', 'offer', 'closed'];

export const STATUS_LABEL = {
  saved: 'Saved',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  closed: 'Closed',
};

/** Accent per status — same palette as the portfolio site. */
export const STATUS_COLOUR = {
  saved: '#a9c1cc',
  applied: '#e3c27a',
  interview: '#c8bfd8',
  offer: '#b8c4a0',
  closed: '#d9a09a',
};

/** chrome.storage.sync caps a single item at ~8KB, so job descriptions are
 *  truncated before they are stored. Enough to recall the role, not the novel. */
export const JD_LIMIT = 4000;

export const DEFAULT_SETTINGS = {
  followUpDays: 7,
  notifications: true,
};

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Normalise anything a parser produced into a storable application record. */
export function makeApplication(parsed = {}) {
  const now = new Date().toISOString();
  return {
    id: newId(),
    title: clean(parsed.title) || 'Untitled role',
    company: clean(parsed.company) || '',
    location: clean(parsed.location) || '',
    salary: clean(parsed.salary) || '',
    url: parsed.url || '',
    source: parsed.source || 'manual',
    jd: (parsed.jd || '').slice(0, JD_LIMIT),
    notes: '',
    status: 'saved',
    savedAt: now,
    updatedAt: now,
    appliedAt: null,
    remindedAt: null,
  };
}

export function clean(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim();
}

/** Days between an ISO date and now; null if there is no date. */
export function daysSince(iso) {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  return Math.floor((Date.now() - then) / 86400000);
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}
