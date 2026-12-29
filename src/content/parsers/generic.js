/** Fallback parser: schema.org JobPosting, then Open Graph, then the title tag.
 *
 *  This is what makes the extension useful beyond the three named boards —
 *  most ATS pages (Greenhouse, Lever, Workable, company career pages) publish
 *  a JobPosting block because Google for Jobs requires one.
 */
import { clean } from '../../lib/model.js';
import { jsonLdObjects, metaContent, stripHtml, findSalary } from './helpers.js';

export const id = 'generic';

export function matches() {
  return true;
}

function typeOf(item) {
  const t = item['@type'];
  return Array.isArray(t) ? t.join(',') : String(t || '');
}

function locationOf(posting) {
  const places = [].concat(posting.jobLocation || []);
  const parts = [];
  for (const place of places) {
    const addr = place?.address || place;
    if (!addr || typeof addr !== 'object') continue;
    const bits = [addr.addressLocality, addr.addressRegion, addr.addressCountry]
      .map((b) => (typeof b === 'object' ? b?.name : b))
      .filter(Boolean);
    if (bits.length) parts.push(bits.join(', '));
  }
  if (!parts.length && posting.jobLocationType) return clean(String(posting.jobLocationType));
  return parts.join(' · ');
}

function salaryOf(posting) {
  const base = posting.baseSalary;
  if (!base) return '';
  const value = base.value || base;
  const currency = base.currency || value?.currency || '';
  const unit = value?.unitText ? ` per ${String(value.unitText).toLowerCase()}` : '';
  if (value?.minValue && value?.maxValue)
    return clean(`${currency} ${value.minValue}–${value.maxValue}${unit}`);
  if (value?.value) return clean(`${currency} ${value.value}${unit}`);
  return '';
}

export function parse(doc, url) {
  const posting = jsonLdObjects(doc).find((item) => /JobPosting/i.test(typeOf(item)));

  if (posting) {
    const org = posting.hiringOrganization;
    return {
      title: clean(posting.title || ''),
      company: clean(typeof org === 'string' ? org : org?.name || ''),
      location: locationOf(posting),
      salary: salaryOf(posting),
      jd: stripHtml(posting.description),
      url,
      source: 'generic',
      confidence: 'high',
    };
  }

  // No structured data: take what the social tags give and let the user edit.
  const ogTitle = metaContent(doc, ['og:title', 'twitter:title']) || clean(doc.title || '');
  const siteName = metaContent(doc, ['og:site_name']);
  // "Senior Developer at Acme" / "Senior Developer - Acme" are common title shapes.
  const split = ogTitle.match(/^(.*?)\s+(?:at|@|[-–|])\s+(.*)$/);

  return {
    title: clean(split ? split[1] : ogTitle),
    company: clean(split ? split[2] : siteName),
    location: '',
    salary: findSalary([metaContent(doc, ['description', 'og:description'])]),
    jd: metaContent(doc, ['og:description', 'description']),
    url,
    source: 'generic',
    confidence: 'low',
  };
}
