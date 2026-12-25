#!/usr/bin/env node
// One-time switch. Moves the old edition into archive/2026/, puts the new site at the root, sends old addresses to the new pages
// and points the daily robot at the new build. Run once, on the owner's word:  node site/tools/go-live.js
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '../..'), at = f => path.join(ROOT, f), read = f => fs.readFileSync(at(f), 'utf8'), write = (f, t) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), t); };
const edition = JSON.parse(read('site/content/edition.json')); if (edition.live) { console.error('Already live.'); process.exit(1); }
const day = new Date(edition.reviewed + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });

// 1. The old edition, both of its designs, kept as it stood. Its styles, scripts and map data stay where they are.
const OLD = ['diplomatic', 'scenarios', 'forces', 'iran-military', 'inside-iran', 'reactions', 'analysis', 'opposition', 'background', 'sources'].map(n => n + '.html');
const note = home => `<div style="position:relative;z-index:9999;background:#ffdba6;color:#04050f;font:500 16px/1.45 system-ui,sans-serif;padding:12px 20px;text-align:center">This is the old edition of the report, kept as it stood on ${day}. It is no longer updated. <a href="${home}" style="color:#04050f;text-decoration:underline">Go to the current report</a></div>`;
const freeze = (from, to, up) => {
  let h = read(from), dirs = '(css|js|img|data|assets)/';
  h = from.startsWith('atlas/') ? h.replace(new RegExp(`(["'(\\s,])\\.\\./${dirs}`, 'g'), `$1${up}$2/`).replace(/(IRAN_REPORT_ASSET_PREFIX\s*=\s*)(["'])\.\.\/\2/g, `$1'${up}'`) : h.replace(new RegExp(`((?:href|src|srcset)=["'])${dirs}`, 'g'), `$1${up}$2/`).replace(/<head>/i, `<head>\n<script>window.IRAN_REPORT_ASSET_PREFIX='${up}'</script>`);
  h = h.replace(/href="(?:\.\/)?index\.html/g, from.startsWith('atlas/') ? '$&' : 'href="classic.html').replace(/<head>/i, '<head>\n<meta name="robots" content="noindex">').replace(/<body[^>]*>/i, m => m + '\n' + note(up + 'index.html'));
  write(to, h);
};
freeze('classic.html', 'archive/2026/classic.html', '../../'); for (const f of OLD) freeze(f, `archive/2026/${f}`, '../../');
for (const f of ['index.html', ...OLD]) freeze(`atlas/${f}`, `archive/2026/atlas/${f}`, '../../../');

// 2. Old addresses lead to the page that replaced them.
const TO = { index: 'index', classic: 'index', hybrid: 'index', diplomatic: 'diplomacy', scenarios: 'next', forces: 'forces', 'iran-military': 'forces', 'inside-iran': 'inside-iran', reactions: 'region', analysis: 'assessment', opposition: 'inside-iran', background: 'war', sources: 'sources' };
const hop = (from, to) => write(from, `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>This page has moved</title>\n<meta name="robots" content="noindex">\n<link rel="canonical" href="${edition.url}${to.replace(/^(\.\.\/)+/, '').replace(/^index\.html$/, '')}">\n<meta http-equiv="refresh" content="0; url=${to}">\n</head>\n<body><p>This page has moved. <a href="${to}">Go to the new page</a>.</p></body>\n</html>\n`);
for (const [a, b] of Object.entries(TO)) { if (!['classic', 'hybrid'].includes(a)) hop(`atlas/${a}.html`, `../${b}.html`); if (a !== b) hop(`${a}.html`, `${b}.html`); }
for (const f of fs.readdirSync(at('preview'))) if (f.endsWith('.html')) hop(`preview/${f}`, `../${f}`);

// 3. The old builder and its checker retire; the new ones take their names, so the robot's commands stay the same.
fs.renameSync(at('build.js'), at('archive/2026/old-build.js')); fs.renameSync(at('scripts/validate-build.js'), at('archive/2026/old-validate-build.js'));
const pkg = JSON.parse(read('package.json')); pkg.scripts.build = 'node site/build.js'; pkg.scripts.validate = 'node site/validate.js && node scripts/ai-update.js --validate-config'; write('package.json', JSON.stringify(pkg, null, 2) + '\n');
write('site/content/edition.json', JSON.stringify({ ...edition, live: true }, null, 1) + '\n');
let y = read('.github/workflows/daily-build.yml'); const a = y.indexOf('          git add data.json'), b = y.indexOf('          if [ -d research/proposals ]'); if (a < 0 || b < a) throw new Error('The robot no longer looks as expected; edit its git add list by hand.');
y = y.slice(0, a) + `          git add data.json data/update-manifest.json sections/last-24h.html \\\n                 index.html war.html strait.html forces.html inside-iran.html region.html \\\n                 diplomacy.html assessment.html think-tanks.html next.html sources.html \\\n                 sitemap.xml robots.txt assets/data/search.json\n` + y.slice(b);
y = y.replace(/      # Cross-platform validation[\s\S]*?automation locks\.\n/, '      # Checks all eleven pages: links, anchors, files, tags, and that the July assessment is unchanged.\n').replace(/          # Stage only expected editorial data[\s\S]*?reviewed data\.\n/, '          # The robot may change only the five-item latest feed and its date. The eleven pages are\n          # rebuilt around it; their written content lives in site/content and is edited by people.\n').replace('      # Regenerate index.html from the updated data.json and section files.\n      - name: Build index.html', '      # Rebuild the pages around the new headlines.\n      - name: Build the pages');
write('.github/workflows/daily-build.yml', y);

// 4. Build at the root and check it.
execFileSync(process.execPath, ['site/build.js'], { cwd: ROOT, stdio: 'inherit' });
const missing = read('index.html').replace(/<title>[^<]*<\/title>/, '<title>Page not found</title>').replace(/<main[\s\S]*<\/main>/, '<main id="main"><div class="wrap opener"><h1>There is nothing at this address.</h1><p class="lede">The report was rebuilt in December 2026 and some pages moved. Start from <a href="index.html">the front page</a>, or press / to search.</p></div></main>').replace(/<script type="application\/json"[\s\S]*?<\/script>|<script type="module" src="assets\/js\/now[^>]*><\/script>/g, '').replace('<head>', `<head>\n<base href="${new URL(edition.url).pathname}">\n<meta name="robots" content="noindex">`).replace(' aria-current="page"', '').replace('data-page="now"', 'data-page="missing"').replace('class="p-now"', 'class="p-missing"');
write('404.html', missing);
execFileSync(process.execPath, ['site/validate.js'], { cwd: ROOT, stdio: 'inherit' });
