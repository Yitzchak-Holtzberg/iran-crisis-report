#!/usr/bin/env node
// Builds the site: site/templates + site/content + the daily feed -> pages at the repository root.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), nunjucks = require('nunjucks');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), json = f => JSON.parse(read(f));
const { readRows } = require('../scripts/lib/latest-feed');
const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(path.join(__dirname, 'templates')), { autoescape: true, throwOnUndefined: false, trimBlocks: true, lstripBlocks: true });

const hashes = {}; env.addFilter('v', f => { hashes[f] ||= crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8); return `${f}?v=${hashes[f]}`; });
env.addFilter('day', (s, o) => new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', ...(o || {}) }));

const DATA = json('data.json'), feedHtml = read('sections/last-24h.html'), stamp = new Date(`${DATA.date} 12:00:00 GMT`), WAR = '2026-02-28';
const iso = stamp.toISOString().slice(0, 10), warDay = Math.round((Date.parse(iso) - Date.parse(WAR)) / 864e5) + 1;
const today = { iso, warDay, long: stamp.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }), updated: DATA.lastUpdated };
const feed = readRows(feedHtml, DATA.ticker);
const series = json('site/content/series.json'), now = json('site/content/now.json'), events = json('site/content/events.json'), nav = json('site/content/nav.json');
const embed = o => JSON.stringify(o).replace(/</g, '\\u003c');

const nowData = embed({ today: { tracked: now.tracked, radar: now.radar }, start: '2026-01-01', end: iso, war: WAR, normal: series.tracked.preWar, tracked: series.tracked.days, radar: Object.fromEntries(series.radar.months.map(m => [m.month, { share: m.share, lo: m.lo, hi: m.hi }])), events, flags: now.flags, phases: now.phases, labels: now.labels, home: now.home, homePhone: now.homePhone });

// ---- Forces: captions from content, sizes and views from the model files.
const ft = m => { const f = m * 3.28084; return f < 20 ? `${Math.floor(f)} ft ${Math.round((f % 1) * 12) % 12} in` : `${Math.round(f).toLocaleString('en-US')} ft`; }, met = m => m >= 100 ? Math.round(m) : m.toFixed(1);
const arsenal = json('site/content/arsenal.json'), models = json('site/content/models.json');
const esc = t => String(t ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const niceDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }) : '';
const SURE = { confirmed: 'Confirmed.', 'one side says': 'One side’s account.', 'not confirmed': 'Not confirmed.' };
const dim = ([label, m, guess]) => ({ label, html: `${guess ? 'about ' : ''}${ft(m)} <small>${met(m)} m</small>` });
const machines = arsenal.flatMap(g => g.items.map(m => { const o = models[m.slug], s = m.sources[0]; return { ...m, side: g.name, group: g.id, az: o.az, el: o.el, dims: m.size.map(dim), sourceLine: `${SURE[m.sure]} Source: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.publisher)}</a>${niceDate(s.date) ? ', ' + niceDate(s.date) : ''}.${m.size.some(x => x[2]) ? ' No size is published; ours is an estimate.' : ''}` }; }));
const AFLOAT = new Set(['ship', 'submarine', 'uncrewed boat']), SHORT = { nimitz: 'Nimitz carrier', burke: 'Destroyer', qmax: 'Q-Max gas carrier', capesize: 'Capesize', moss: 'Moss gas carrier', ghadir: 'Ghadir submarine', kc135: 'KC-135', f35a: 'F-35A', f15e: 'F-15E', b2: 'B-2', mq9: 'MQ-9 Reaper', corsair: 'Corsair', patriot: 'Patriot', bavar373: 'Bavar-373' };
const LIKE = { shahed136: 'About as long as a small car.', tomahawk: 'About as long as a pickup truck.', corsair: 'As long as a delivery van.', 'kheibar-shekan': 'About as long as a school bus.', mq9: 'Its wings are wider than a semi-trailer is long.', patriot: 'A trailer as long as a city bus.', f35a: 'About as long as a semi-trailer.', sejjil: 'Stood on end, as tall as a six-story building.', f15e: 'About as long as a bowling lane.', b2: 'Its wings are wider than a football field.', ghadir: 'As long as a basketball court.', kc135: 'An airliner’s body, full of fuel.', burke: 'Nearly as long as the Washington Monument is tall.', moss: 'Each of its four spheres is as tall as a 12-story building.', nimitz: 'As long as the Eiffel Tower is tall.', qmax: 'Longer than the Eiffel Tower is tall.' };
const RULER = ['shahed136', 'tomahawk', 'corsair', 'kheibar-shekan', 'mq9', 'patriot', 'f35a', 'sejjil', 'f15e', 'b2', 'ghadir', 'kc135', 'burke', 'moss', 'nimitz', 'qmax'].filter(s => models[s] && models[s].above != null).map(s => { const o = models[s], m = machines.find(x => x.slug === s), afloat = AFLOAT.has(m.kind), lift = afloat || m.kind === 'launcher' ? 0 : Math.min(1.3, o.length * .06); return { slug: s, name: m.name, short: SHORT[s] || m.name, length: o.length, above: o.above, below: o.below, lift, afloat, like: LIKE[s], sizeText: `${ft(o.length)} long` }; }).sort((a, b) => a.length - b.length);
const arsenalData = embed({ machines: machines.map(({ slug, name, side, group, what, did, az, el, dims, sourceLine }) => ({ slug, name, side, group, what, did, az, el, dims, sourceLine })), ruler: RULER });

const PAGES = [{ slug: 'now', out: process.env.SITE_NOW || 'index.html', tpl: 'now.njk', title: 'Iran Crisis Report', description: now.standfirst.replace(/<[^>]+>/g, ''), ctx: { now, nowData, feed } },
  { slug: 'forces', out: process.env.SITE_FORCES || 'forces.html', tpl: 'forces.njk', title: 'The machines of the Iran war, in 3D', description: 'Turn 43 aircraft, ships, missiles and launchers by hand, and see each next to a person.', ctx: { groups: arsenal, first: machines.find(m => m.slug === 'b2'), arsenalData } }];
let n = 0; for (const p of PAGES) { fs.writeFileSync(path.join(ROOT, p.out), env.render(p.tpl, { page: p, nav, today, siteUrl: 'https://yitzchak-holtzberg.github.io/iran-crisis-report/', ...p.ctx })); n++; }
console.log(`Built ${n} page${n === 1 ? '' : 's'} for ${iso} (day ${warDay}).`);
