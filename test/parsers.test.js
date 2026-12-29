/** Parser regression tests — node --test test/parsers.test.js
 *
 *  Job boards change their markup without warning. These fixtures are the
 *  shapes the parsers were written against, so when a selector is updated
 *  the old pages still have to keep working.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parsePage } from '../src/content/parsers/index.js';

function load(file, url) {
  const dom = new JSDOM(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), 'utf8'), { url });
  // The generic parser uses DOMParser for JSON-LD descriptions.
  globalThis.DOMParser = dom.window.DOMParser;
  return parsePage(dom.window.document, url);
}

test('LinkedIn job page', () => {
  const job = load('linkedin.html', 'https://www.linkedin.com/jobs/view/4012345678/');
  assert.equal(job.source, 'linkedin');
  assert.equal(job.title, 'Senior Frontend Engineer');
  assert.equal(job.company, 'Acme Labs');
  assert.equal(job.location, 'London, England, United Kingdom');
  assert.equal(job.salary, '£65,000/yr - £80,000/yr');
  assert.match(job.jd, /design system/);
  assert.equal(job.confidence, 'high');
});

test('Indeed job page', () => {
  const job = load('indeed.html', 'https://uk.indeed.com/viewjob?jk=abc123');
  assert.equal(job.source, 'indeed');
  assert.equal(job.title, 'Backend Developer');
  assert.equal(job.company, 'Northwind Ltd');
  assert.equal(job.location, 'Manchester M1 2AB');
  assert.match(job.salary, /£45,000 - £55,000 a year/);
  assert.match(job.jd, /MySQL/);
});

test('Naukri job page', () => {
  const job = load('naukri.html', 'https://www.naukri.com/job-listings-full-stack-developer-blue-river-120325');
  assert.equal(job.source, 'naukri');
  assert.equal(job.title, 'Full Stack Developer');
  assert.equal(job.company, 'Blue River Tech');
  assert.match(job.location, /Mumbai/);
  assert.match(job.salary, /8-14 Lacs/);
  assert.match(job.jd, /Node\.js/);
});

test('any page with a schema.org JobPosting', () => {
  const job = load('generic-jsonld.html', 'https://boards.example.com/halcyon/platform-engineer');
  assert.equal(job.source, 'generic');
  assert.equal(job.title, 'Platform Engineer');
  assert.equal(job.company, 'Halcyon Systems');
  assert.equal(job.location, 'Bengaluru, Karnataka, IN');
  assert.match(job.salary, /INR 1800000–2400000 per year/);
  assert.equal(job.jd, 'Own our Kubernetes platform and CI pipelines.'); // HTML stripped
  assert.equal(job.confidence, 'high');
});

test('a page with nothing but Open Graph tags still gives a starting point', () => {
  const job = load('bare.html', 'https://tinystudio.example/careers/product-designer');
  assert.equal(job.title, 'Product Designer');
  assert.equal(job.company, 'Tiny Studio');
  assert.match(job.salary, /£50,000/);
  assert.equal(job.confidence, 'low'); // the popup asks the user to check it
});

test('broken JSON-LD does not throw', () => {
  const dom = new JSDOM(
    '<script type="application/ld+json">{ not json </script><title>Dev at Co</title>',
    { url: 'https://example.com/job' },
  );
  globalThis.DOMParser = dom.window.DOMParser;
  const job = parsePage(dom.window.document, 'https://example.com/job');
  assert.equal(job.title, 'Dev');
  assert.equal(job.company, 'Co');
});
