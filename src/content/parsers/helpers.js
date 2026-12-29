/** Small DOM helpers shared by every parser. */
import { clean } from '../../lib/model.js';

/** First selector that yields non-empty text. */
export function text(root, selectors) {
  for (const sel of selectors) {
    const el = root.querySelector(sel);
    const value = clean(el?.textContent || '');
    if (value) return value;
  }
  return '';
}

/** Longest text among the selectors — job descriptions beat teaser blocks. */
export function longestText(root, selectors) {
  let best = '';
  for (const sel of selectors) {
    for (const el of root.querySelectorAll(sel)) {
      const value = clean(el.textContent || '');
      if (value.length > best.length) best = value;
    }
  }
  return best;
}

const CURRENCY = /(?:[₹$£€]|\bINR\b|\bUSD\b|\bGBP\b|\bEUR\b|\bLPA\b|\blakh\b|\bLacs?\b)/i;

/** Pull a pay line out of a list of candidate strings. */
export function findSalary(candidates) {
  for (const raw of candidates) {
    const value = clean(raw);
    if (value && value.length < 120 && CURRENCY.test(value) && /\d/.test(value)) return value;
  }
  return '';
}

export function metaContent(doc, names) {
  for (const name of names) {
    const el =
      doc.querySelector(`meta[property="${name}"]`) || doc.querySelector(`meta[name="${name}"]`);
    const value = clean(el?.getAttribute('content') || '');
    if (value) return value;
  }
  return '';
}

/** Every JSON-LD object on the page, flattened through @graph and arrays. */
export function jsonLdObjects(doc) {
  const out = [];
  for (const node of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let data;
    try {
      data = JSON.parse(node.textContent);
    } catch {
      continue; // sites ship broken JSON-LD more often than you would hope
    }
    const queue = Array.isArray(data) ? [...data] : [data];
    while (queue.length) {
      const item = queue.shift();
      if (!item || typeof item !== 'object') continue;
      if (Array.isArray(item['@graph'])) queue.push(...item['@graph']);
      out.push(item);
    }
  }
  return out;
}

/** Strip the HTML a JSON-LD description usually carries. */
export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return clean(doc.body.textContent || '');
}
