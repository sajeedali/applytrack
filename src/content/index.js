/** Content script.
 *
 *  It does nothing until the popup asks. Reading the page on every load would
 *  burn CPU on every LinkedIn scroll for no reason, and a posting only matters
 *  at the moment you decide to save it.
 *
 *  The popup also injects this file with chrome.scripting on sites outside
 *  host_permissions (under activeTab), so guard against registering twice.
 */
import { parsePage } from './parsers/index.js';

if (!window.__applytrackReady) {
  window.__applytrackReady = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'APPLYTRACK_PARSE') return undefined;
    try {
      sendResponse({ ok: true, job: parsePage(document, location.href) });
    } catch (error) {
      sendResponse({ ok: false, error: String(error?.message || error) });
    }
    return undefined; // answered synchronously
  });
}
