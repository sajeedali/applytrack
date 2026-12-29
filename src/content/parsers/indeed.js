/** Indeed. data-testid attributes have survived several redesigns, so they
 *  are preferred over class names. Covers the country domains too. */
import { text, longestText, findSalary } from './helpers.js';

export const id = 'indeed';

export function matches(url) {
  try {
    const host = new URL(url).hostname;
    return /(^|\.)indeed\.(com|co\.uk)$/.test(host) && /\/(viewjob|jobs|job|m\/)/.test(new URL(url).pathname + new URL(url).search);
  } catch {
    return false;
  }
}

export function parse(doc, url) {
  const title = text(doc, [
    '[data-testid="jobsearch-JobInfoHeader-title"]',
    'h1.jobsearch-JobInfoHeader-title',
    '.jobsearch-JobInfoHeader-title',
    'h2[data-testid="simpler-jobTitle"]',
    'main h1',
  ]);

  const company = text(doc, [
    '[data-testid="inlineHeader-companyName"] a',
    '[data-testid="inlineHeader-companyName"]',
    '[data-company-name="true"]',
    '.jobsearch-CompanyInfoContainer a',
  ]);

  const location = text(doc, [
    '[data-testid="inlineHeader-companyLocation"]',
    '[data-testid="job-location"]',
    '[data-testid="jobsearch-JobInfoHeader-companyLocation"]',
    '.jobsearch-JobInfoHeader-companyLocation',
  ]);

  const payCandidates = [
    ...doc.querySelectorAll(
      '#salaryInfoAndJobType, [data-testid="attribute_snippet_testid"], .salary-snippet-container, [id^="salaryInfo"]',
    ),
  ].map((el) => el.textContent || '');

  const jd = longestText(doc, ['#jobDescriptionText', '.jobsearch-JobComponent-description']);

  return {
    title,
    company,
    location,
    salary: findSalary(payCandidates),
    jd,
    url,
    source: 'indeed',
    confidence: title && company ? 'high' : 'low',
  };
}
