/** LinkedIn. Two layouts: the signed-in jobs app and the public guest page.
 *  Class names here are generated and WILL rot — everything falls through to
 *  the generic parser, and from there to manual entry.
 */
import { clean } from '../../lib/model.js';
import { text, longestText, findSalary } from './helpers.js';

export const id = 'linkedin';

export function matches(url) {
  return /(^|\.)linkedin\.com$/.test(hostOf(url)) && /\/jobs\//.test(url);
}

function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

export function parse(doc, url) {
  const title = text(doc, [
    '.job-details-jobs-unified-top-card__job-title h1',
    '.job-details-jobs-unified-top-card__job-title',
    '.jobs-unified-top-card__job-title',
    '.top-card-layout__title',
    'h1.topcard__title',
    'main h1',
  ]);

  const company = text(doc, [
    '.job-details-jobs-unified-top-card__company-name a',
    '.job-details-jobs-unified-top-card__company-name',
    '.jobs-unified-top-card__company-name',
    '.topcard__org-name-link',
    '.topcard__flavor:first-child',
  ]);

  // The tertiary line reads "London, England · 2 weeks ago · 40 applicants".
  const tertiary = text(doc, [
    '.job-details-jobs-unified-top-card__primary-description-container',
    '.job-details-jobs-unified-top-card__tertiary-description-container',
    '.jobs-unified-top-card__primary-description',
  ]);
  const location =
    clean(tertiary.split('·')[0] || '') ||
    text(doc, ['.topcard__flavor--bullet', '.jobs-unified-top-card__bullet']);

  const insights = [...doc.querySelectorAll(
    '.job-details-jobs-unified-top-card__job-insight, .jobs-unified-top-card__job-insight, .salary, .compensation__salary',
  )].map((el) => el.textContent || '');

  const jd = longestText(doc, [
    '.jobs-description__content',
    '.jobs-box__html-content',
    '#job-details',
    '.show-more-less-html__markup',
    '.description__text',
  ]);

  return {
    title,
    company,
    location,
    salary: findSalary(insights),
    jd,
    url,
    source: 'linkedin',
    confidence: title && company ? 'high' : 'low',
  };
}
