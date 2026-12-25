#!/usr/bin/env node
// Checks the built pages: they exist, tags close, ids are unique, and every link, anchor and file inside the site is really there.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), bad = [], fail = m => bad.push(m);
const edition = JSON.parse(read('site/content/edition.json')), LIVE = !!process.env.SITE_LIVE || edition.live, DIR = LIVE ? '' : 'preview';
const NAMES = ['index', 'war', 'strait', 'forces', 'inside-iran', 'region', 'diplomacy', 'assessment', 'think-tanks', 'next', 'sources'].map(n => n + '.html');
const pages = {}; for (const n of NAMES) { const f = path.join(DIR, n); if (!fs.existsSync(path.join(ROOT, f))) fail(`${f} is missing`); else pages[n] = read(f); }
const ids = Object.fromEntries(Object.entries(pages).map(([n, h]) => [n, [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])]));
const made = new Set(JSON.parse(read('site/content/events.json')).map(e => e.id)), machines = new Set(Object.keys(JSON.parse(read('site/content/models.json'))));
let links = 0;
for (const [n, h] of Object.entries(pages)) {
  const seen = new Set(); for (const i of ids[n]) { if (seen.has(i)) fail(`${n}: id "${i}" is used twice`); seen.add(i); }
  const text = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  if (/\{\{|\{%|%[A-Z]+%|[>"\s]undefined[<"]|\bNaN\b|\[object/.test(text)) fail(`${n}: unfinished text: ${text.match(/.{0,40}(\{\{|\{%|%[A-Z]+%|[>"\s]undefined[<"]|\bNaN\b|\[object).{0,30}/)[0]}`);
  for (const t of ['div', 'section', 'article', 'main', 'ul', 'ol', 'dl', 'table', 'svg', 'a', 'p', 'h2', 'h3']) { const o = (text.match(new RegExp(`<${t}[\\s>]`, 'g')) || []).length, c = (text.match(new RegExp(`</${t}>`, 'g')) || []).length; if (o !== c) fail(`${n}: ${o} <${t}> but ${c} </${t}>`); }
  if ((text.match(/<h1/g) || []).length !== 1) fail(`${n}: needs exactly one main heading`);
  if (/<img(?![^>]*\balt=)/.test(text)) fail(`${n}: a picture has no description`);
  if (LIVE === /name="robots" content="noindex"/.test(h)) fail(`${n}: wrong search-engine setting for ${LIVE ? 'the live site' : 'the preview'}`);
  for (const m of h.matchAll(/\s(?:href|src|srcset)="([^"]+)"/g)) {
    const u = m[1].replace(/&amp;/g, '&'); links++;
    if (/^(https:|mailto:|data:)/.test(u)) { try { const x = new URL(u); if (/localhost|127\.0\.0\.1/.test(x.host)) throw 0; } catch { fail(`${n}: broken outside link ${u}`); } continue; }
    if (/^http:/.test(u)) { continue; }
    const [file, hash] = u.split('#'), to = file.split('?')[0];
    if (to && !fs.existsSync(path.join(ROOT, DIR, to))) { fail(`${n}: ${u} does not exist`); continue; }
    if (hash) { const t = to || n; if (ids[t] && !ids[t].includes(hash) && !made.has(hash) && !machines.has(hash) && !/^q\d$/.test(hash)) fail(`${n}: nothing called #${hash} on ${t}`); }
  }
}
const feed = read('sections/last-24h.html'), rows = (feed.match(/<tr\b/g) || []).length - 1; if (rows < 1 || rows > 5) fail(`the latest feed has ${rows} rows, expected 1 to 5`);
const search = JSON.parse(read('assets/data/search.json')); if (search.length < 200) fail(`search only has ${search.length} entries`);
const july = crypto.createHash('sha1').update(read('site/content/july-assessment.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).digest('hex'); if (edition.july && july !== edition.july) fail('the July assessment has been changed; it must stay as published');
if (/\d+\s*(%|percent)\s*(chance|likely|probab)/i.test((pages['next.html'] || '').replace(/<[^>]+>/g, ' '))) fail('What’s next puts a percentage on a prediction of ours');
if (process.argv.includes('--july')) console.log(july);
if (bad.length) { console.error(`${bad.length} problems:\n  ` + [...new Set(bad)].slice(0, 40).join('\n  ')); process.exit(1); }
console.log(`✓ ${Object.keys(pages).length} pages checked in ${LIVE ? 'the live site' : 'preview/'}: ${links} links, all files and anchors found, July text unchanged.`);
