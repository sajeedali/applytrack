/** Read the job posting in the tab the popup was opened over.
 *
 *  On the three declared boards a content script is already running. Anywhere
 *  else there is none, so the script is injected on demand — activeTab grants
 *  that for the current tab only, which keeps the manifest narrow.
 */
export async function parseActiveTab() {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) {
    // Dev preview (npm run preview) and the hosted demo build: stand in for a
    // real tab so the save card can be seen. Both flags are build-time
    // constants, so this is stripped from the extension build.
    if (import.meta.env?.VITE_DEMO || import.meta.env?.DEV) {
      const { DEMO_JOB } = await import('./demo.js');
      return { tab: null, job: DEMO_JOB, error: null };
    }
    return { tab: null, job: null, error: 'Not running as an extension.' };
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/i.test(tab.url || '')) {
    return { tab: null, job: null, error: 'Open a job posting in a tab first.' };
  }

  const ask = async () => {
    const reply = await chrome.tabs.sendMessage(tab.id, { type: 'APPLYTRACK_PARSE' });
    return reply?.ok ? reply.job : null;
  };

  try {
    const job = await ask();
    if (job) return { tab, job, error: null };
  } catch {
    /* no listener on this page yet — inject below */
  }

  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    const job = await ask();
    if (job) return { tab, job, error: null };
    return { tab, job: null, error: 'Could not read this page. Add it by hand.' };
  } catch {
    return {
      tab,
      job: { url: tab.url, title: tab.title || '', source: 'manual', confidence: 'none' },
      error: 'No access to this page. Check the details below.',
    };
  }
}
