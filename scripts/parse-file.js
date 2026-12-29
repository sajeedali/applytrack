/** Run the parsers against a saved HTML page and print what they found.
 *
 *    npm run parse -- page.html [original-url]
 *
 *  Job boards block scripted fetches, so the workflow is: open the posting in
 *  Chrome, DevTools → Elements → right-click <html> → Copy → Copy outerHTML,
 *  paste into a file, and run it through here. That is also how a new fixture
 *  in test/fixtures starts life.
 */
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parsePage } from '../src/content/parsers/index.js';

const [file, urlArg] = process.argv.slice(2);
if (!file) {
  console.error('usage: npm run parse -- <saved-page.html> [original-url]');
  process.exit(1);
}

const url = urlArg || 'https://example.com/job';
const dom = new JSDOM(readFileSync(file, 'utf8'), { url });
globalThis.DOMParser = dom.window.DOMParser;

const job = parsePage(dom.window.document, url);

const show = (label, value) =>
  console.log(`${label.padEnd(10)} ${value ? String(value).slice(0, 110) : '\x1b[31m— empty —\x1b[0m'}`);

console.log('');
show('source', job.source);
show('confidence', job.confidence);
show('title', job.title);
show('company', job.company);
show('location', job.location);
show('salary', job.salary);
show('jd', job.jd && `${job.jd.length} chars — ${job.jd.slice(0, 80)}…`);
console.log('');
