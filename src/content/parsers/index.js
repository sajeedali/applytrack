/** Parser registry.
 *
 *  One module per job board, all with the same shape:
 *    matches(url) -> boolean
 *    parse(document, url) -> { title, company, location, salary, jd, source, confidence }
 *
 *  A site parser runs first; if it comes back thin, the generic schema.org
 *  parser fills the gaps. Nothing throws — a bad page becomes a manual entry.
 */
import * as linkedin from './linkedin.js';
import * as indeed from './indeed.js';
import * as naukri from './naukri.js';
import * as generic from './generic.js';

export const PARSERS = [linkedin, indeed, naukri];

/** Merge: site parser wins per field, generic fills the blanks. */
function merge(primary, fallback) {
  const out = { ...fallback, ...primary };
  for (const key of ['title', 'company', 'location', 'salary', 'jd']) {
    if (!out[key] && fallback?.[key]) out[key] = fallback[key];
  }
  return out;
}

export function parsePage(doc = document, url = location.href) {
  const site = PARSERS.find((p) => {
    try {
      return p.matches(url);
    } catch {
      return false;
    }
  });

  let fallback = null;
  try {
    fallback = generic.parse(doc, url);
  } catch {
    fallback = null;
  }

  if (!site) return fallback || { url, source: 'manual', confidence: 'none' };

  let parsed = null;
  try {
    parsed = site.parse(doc, url);
  } catch {
    parsed = null;
  }
  if (!parsed) return fallback || { url, source: site.id, confidence: 'none' };

  const merged = merge(parsed, fallback);
  merged.source = site.id;
  merged.confidence = merged.title && merged.company ? 'high' : 'low';
  return merged;
}
