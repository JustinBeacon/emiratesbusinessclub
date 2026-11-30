// Makes hu.html, the Hungarian home page, from index.html.
// Run it from the site folder after any change to index.html:   node tools/make-hu.mjs
//
// hu.html is index.html with a Hungarian <head> (title, description, share text, address).
// The page text itself is switched to Hungarian by js/i18n.js, exactly as on the home page,
// so translations still live in one place: js/i18n.js.

import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://emiratesbusiness.club/';
const i18n = readFileSync('js/i18n.js', 'utf8');
let html = readFileSync('index.html', 'utf8');

// Finds the Hungarian for an English line in js/i18n.js.
function hu(en) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = i18n.match(new RegExp(`['"]${esc(en)}['"]\\s*:\\s*(['"])(.*?)\\1,`));
  if (!m) throw new Error(`No Hungarian in js/i18n.js for: ${en}`);
  return m[2];
}
function swap(from, to) {
  if (!html.includes(from)) throw new Error(`index.html no longer contains: ${from}`);
  html = html.replace(from, to);
}
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const title = "Emirates Business Club | The private network for the world's founders";
const desc = 'Emirates Business Club is a private social network for business owners and founders. Build your profile, meet people across borders, and join for free.';

swap('<html lang="en">', '<html lang="hu" data-lang="hu">');
swap(`<title>${title}</title>`, `<title>${hu(title)}</title>`);
swap(`<meta name="description" content="${desc}">`, `<meta name="description" content="${attr(hu(desc))}">`);
swap(`<link rel="canonical" href="${SITE}">`, `<link rel="canonical" href="${SITE}hu.html">`);
swap(`<meta property="og:description" content="The private network for the world's founders. Free to join.">`,
  `<meta property="og:description" content="${attr(hu(desc))}">`);
swap(`<meta property="og:url" content="${SITE}">`, `<meta property="og:url" content="${SITE}hu.html">`);
swap('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="hu_HU">');
swap('<a href="privacy.html">Privacy Policy</a>', '<a href="privacy-hu.html">Privacy Policy</a>');
swap('<a href="terms.html">Terms of Service</a>', '<a href="terms-hu.html">Terms of Service</a>');
html = html.replace('<!doctype html>', '<!doctype html>\n<!-- Made from index.html by tools/make-hu.mjs. Edit index.html, then run: node tools/make-hu.mjs -->');

writeFileSync('hu.html', html);
console.log('hu.html updated');
