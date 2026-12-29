/** Naukri. Hashed CSS modules, so match on the stable prefix with [class*=]. */
import { text, longestText, findSalary } from './helpers.js';

export const id = 'naukri';

export function matches(url) {
  try {
    return /(^|\.)naukri\.com$/.test(new URL(url).hostname) && /job-listings-|\/job\//.test(url);
  } catch {
    return false;
  }
}

export function parse(doc, url) {
  const title = text(doc, [
    '[class*="jd-header-title"]',
    '.jd-header-title',
    'section.job-desc h1',
    'main h1',
  ]);

  const company = text(doc, [
    '[class*="jd-header-comp-name"] a',
    '[class*="jd-header-comp-name"]',
    '.jd-header-comp-name',
  ]);

  const location = text(doc, [
    '[class*="locationsContainer"]',
    '[class*="jhc__loc"]',
    '.loc .location',
    '.jd-header-details .location',
  ]);

  const payCandidates = [
    ...doc.querySelectorAll('[class*="salary"], [class*="jhc__salary"], .salary'),
  ].map((el) => el.textContent || '');

  const jd = longestText(doc, [
    '[class*="JDC__dang-inner-html"]',
    '[class*="job-desc"]',
    '.dang-inner-html',
    'section.job-desc',
  ]);

  return {
    title,
    company,
    location,
    salary: findSalary(payCandidates),
    jd,
    url,
    source: 'naukri',
    confidence: title && company ? 'high' : 'low',
  };
}
