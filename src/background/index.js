/** Service worker: follow-up reminders and the badge count.
 *
 *  MV3 workers are killed between events, so there is no state here — every
 *  handler reads storage, does its work and exits.
 */
import { getApplications, getSettings, setApplications } from '../lib/storage.js';
import { daysSince } from '../lib/model.js';

const SWEEP_ALARM = 'applytrack:followup-sweep';

chrome.runtime.onInstalled.addListener(() => {
  // Every 6 hours is plenty for a reminder measured in days, and it keeps the
  // worker asleep the rest of the time.
  chrome.alarms.create(SWEEP_ALARM, { periodInMinutes: 360, delayInMinutes: 1 });
  refreshBadge();
});

chrome.runtime.onStartup.addListener(() => {
  refreshBadge();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SWEEP_ALARM) sweepFollowUps();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.applications) refreshBadge();
});

/** Badge shows how many applications are live (not closed). */
async function refreshBadge() {
  const apps = await getApplications();
  const live = apps.filter((a) => a.status !== 'closed').length;
  await chrome.action.setBadgeBackgroundColor({ color: '#e3c27a' });
  await chrome.action.setBadgeTextColor?.({ color: '#222222' });
  await chrome.action.setBadgeText({ text: live ? String(live) : '' });
}

/** Notify once per application when an "Applied" has gone quiet. */
async function sweepFollowUps() {
  const settings = await getSettings();
  if (!settings.notifications) return;

  const apps = await getApplications();
  const due = apps.filter(
    (a) =>
      a.status === 'applied' &&
      !a.remindedAt &&
      (daysSince(a.appliedAt) ?? 0) >= settings.followUpDays,
  );
  if (!due.length) return;

  const now = new Date().toISOString();
  for (const app of due) {
    const days = daysSince(app.appliedAt) ?? settings.followUpDays;
    chrome.notifications.create(`applytrack:${app.id}`, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/128.png'),
      title: 'No reply yet: time to follow up',
      message: `${app.title}${app.company ? ` at ${app.company}` : ''}, applied ${days} days ago.`,
      priority: 1,
    });
  }

  const marked = apps.map((a) => (due.some((d) => d.id === a.id) ? { ...a, remindedAt: now } : a));
  await setApplications(marked);
}

/** Clicking a reminder opens the posting. */
chrome.notifications.onClicked.addListener(async (id) => {
  if (!id.startsWith('applytrack:')) return;
  const apps = await getApplications();
  const app = apps.find((a) => `applytrack:${a.id}` === id);
  if (app?.url) chrome.tabs.create({ url: app.url });
  chrome.notifications.clear(id);
});
