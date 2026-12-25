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
// `iso` is the day the standing pages were written to. The daily robot only moves `fresh`, the date of the headlines.
const EDITION = json('site/content/edition.json'), iso = EDITION.reviewed, written = new Date(iso + 'T12:00:00Z'), fresh = stamp.toISOString().slice(0, 10) > iso ? stamp.toISOString().slice(0, 10) : iso, warDay = Math.round((Date.parse(iso) - Date.parse(WAR)) / 864e5) + 1;
const today = { iso, fresh, warDay, long: written.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }), updated: DATA.lastUpdated };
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

// ---- Think tanks: positions, predictions and house views from site/tools/thinktanks.py, page text from think-page.json.
const TT = json('site/content/think-tanks.json'), TP = json('site/content/think-page.json');
const when = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? niceDate(d) : /^\d{4}-\d{2}/.test(d || '') ? new Date(d.slice(0, 7) + '-15T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long' }) : '';
const names = a => { const n = String(a || '').replace(/\s*\([^)]*\)/g, '').split(/,\s*|\s+and\s+|;\s*/).filter(Boolean); return /colleagues|team|unit|staff|desk/i.test(a) || n.length < 3 ? String(a || '').replace(/\s*\([^)]*\)/g, '') : `${n[0]} and colleagues`; };
const house = Object.fromEntries(TT.houses.map(h => [h.id, h])), newest = (a, b) => (b.date || '').localeCompare(a.date || '');
const byline = p => { const a = names(p.author); return a && !house[p.house].name.includes(a) && a !== house[p.house].short ? a : ''; };
const thinkCtx = () => {
  const pos = TT.positions.filter(p => p.lean && p.lean !== 'dup'), calls = TT.forecasts.map((f, i) => ({ ...f, i })), fill = t => t.replace('%PUBS%', TT.houses.reduce((s, h) => s + h.n, 0).toLocaleString('en-US')).replace('%FULL%', TT.houses.reduce((s, h) => s + h.full, 0).toLocaleString('en-US')).replace('%HOUSES%', TT.houses.length).replace('%CALLS%', calls.length);
  const questions = TP.questions.map(q => { const mine = pos.filter(p => p.q === q.id).sort(newest); return { ...q, total: mine.length, aside: mine.filter(p => p.lean === 'x'), camps: q.camps.map(([id, label]) => { const v = mine.filter(p => p.lean === id); return { id, label, voices: v, n: new Set(v.map(p => p.house)).size }; }) }; });
  const find = ([h, d, frag]) => { const f = calls.find(c => c.house === h && c.date === d && (!frag || c.text.includes(frag))); if (!f) console.warn('Featured call not available:', h, d); return f; };
  const D0 = Date.parse('2026-03-01'), D1 = Date.parse('2027-03-31'), x = d => +((Date.parse(d) - D0) / (D1 - D0) * 100).toFixed(2);
  const months = []; for (let m = 2; m < 15; m++) { if (m === 12) continue; const d = new Date(Date.UTC(2026, m, 1)); months.push({ x: x(d.toISOString().slice(0, 10)), t: d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' }), y: m === 13 }); }
  const reopen = { ...TP.reopen, months, now: x(iso), rows: TP.reopen.rows.map(([h, a, b, t]) => { const f = calls.find(c => c.house === h && c.date === a); if (!f) console.warn('Reopening call not available:', h, a); return f && { house: h, a: x(a), b: x(b), made: when(a), due: b.startsWith('2027') ? 'March 2027' : when(b), t, url: f.url, open: b > iso }; }).filter(Boolean) };
  const clashes = { ...TP.clashes, list: TP.clashes.pick.map(k => TT.clashes.find(c => c.question.startsWith(k)) || console.warn('Clash not found:', k)).filter(Boolean) };
  const tally = v => calls.filter(c => c.verdict === v).length, lib = json('assets/data/library.json');
  const paras = t => { const out = ['']; for (const x of t.split(/(?<=[.!?][”’]?)\s+(?=[A-Z“])/)) { if (out.at(-1).split(' ').length > 55 && !/\b(?:[A-Z]|Mr|Ms|Dr|St|Gen|U\.S|vs)\.$/.test(out.at(-1))) out.push(''); out[out.length - 1] += (out.at(-1) ? ' ' : '') + x; } return out; };
  const houses = TT.houses.map(h => ({ ...h, views: TP.views[h.id] || h.views.flatMap(paras), calls: calls.filter(c => c.house === h.id).sort(newest), latest: lib.filter(r => r[0] === h.id && r[4]).slice(0, 5) }));
  return { tp: { ...TP, standfirst: fill(TP.standfirst), calls: { ...TP.calls, text: fill(TP.calls.text), held: TP.calls.held.map(find).filter(Boolean), failed: TP.calls.failed.map(find).filter(Boolean) } }, questions, reopen, clashes, houses, groups: Object.entries(TP.groups).map(([id, label]) => ({ id, label, houses: houses.filter(h => h.group === id) })), tally: { held: tally('held'), partly: tally('partly'), failed: tally('failed'), open: tally('open') }, board: houses.filter(h => h.calls.length).sort((a, b) => b.calls.length - a.calls.length) };
};
env.addFilter('when', when); env.addFilter('by', byline); env.addFilter('short', h => house[h].short);

// ---- The strait
const charts = require('./charts'); env.addGlobal('charts', charts); env.addFilter('thousands', n => Number(n).toLocaleString('en-US')); env.addFilter('money', n => Number(n).toFixed(2)); env.addFilter('min', a => Math.min(...a)); env.addFilter('max', a => Math.max(...a));
const month = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' }), longMonth = m => new Date(m + '-15T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const straitCtx = () => {
  const p = json('site/content/strait.json'), B = json('research/2026-12-24/own-analysis/berth-watch.json').ports;
  const docks = p.docks.ports.map(([id, name, what]) => ({ name, what, chart: charts.cols({ cls: 'mini', digits: 1, max: 7.8, show: (v => [v.indexOf(Math.max(...v)), v.length - 1])(Object.values(B[id].monthlyMean).map(x => x[0])), points: Object.entries(B[id].monthlyMean).map(([m, [v, n]]) => [month(m), v, `${longMonth(m)}: ${v.toFixed(1)} ships, from ${n} ${n === 1 ? 'picture' : 'pictures'}`]) }) }));
  const usd = v => `$${v.toFixed(2)}`, top = a => a.reduce((m, x, i) => x[1] > a[m][1] ? i : m, 0), eve = a => a.findIndex(x => x[0] >= '2026-02-20');
  const pay = [['gas', 7.4, usd], ['diesel', 7.4, usd], ['reserve', 470, v => v.toFixed(0)]].map(([k, max, f]) => { const [name, what, points, url] = p.pay[k], peak = k === 'reserve' ? [] : [[top(points), f(points[top(points)][1]), 't']];
    return { name, what, url, chart: charts.line({ points, max, from: '2026-01-01', to: '2026-12-31', fmt: f, marks: [[eve(points), f(points[eve(points)][1]), 'b'], ...peak, [points.length - 1, f(points[points.length - 1][1]), 'e']], ticks: [['2026-02-28', 'War'], ['2026-07-01', 'Jul'], ['2026-12-18', 'Dec']] }) }; });
  return { p, docks, pay, attacks: charts.cols({ cls: 'hits', max: 40, points: p.attacks.points.map(([m, v]) => [m, v, `${m}: ${v} incidents`]) }) };
};

// Pages go to preview/ until SITE_LIVE=1 puts them at the root. Both share the same assets folder.
const LIVE = !!process.env.SITE_LIVE || EDITION.live, OUT = path.join(ROOT, LIVE ? '' : 'preview'), file = (name, live) => `${live || name}.html`; fs.mkdirSync(OUT, { recursive: true });
const PAGES = [{ slug: 'now', out: file('now', 'index'), tpl: 'now.njk', title: 'Iran Crisis Report', description: now.standfirst.replace(/<[^>]+>/g, ''), ctx: { now, nowData, feed } },
  { slug: 'forces', out: file('forces'), tpl: 'forces.njk', title: 'The machines of the Iran war, in 3D', description: 'Turn 43 aircraft, ships, missiles and launchers by hand, and see each next to a person.', ctx: { p: json('site/content/forces.json'), groups: arsenal, first: machines.find(m => m.slug === 'b2'), arsenalData } },
  { slug: 'think-tanks', out: file('think-tanks'), tpl: 'think.njk', title: 'What the think tanks say about the Iran war', description: 'Where 40 institutions stand on eight questions, and whose predictions held up.', ctx: thinkCtx() },
  { slug: 'strait', out: file('strait'), tpl: 'strait.njk', title: 'The Strait of Hormuz: how the oil gets out', description: 'Most of the oil still gets through the Strait of Hormuz, on tankers that switch off their signals. How it works, what it costs and where it could break.', ctx: straitCtx() },
  { slug: 'war', out: file('war'), tpl: 'war.njk', title: 'Three hundred days: how the Iran war got here', description: 'How a bombing campaign became a siege at sea and a second war in Yemen, chapter by chapter, with a dated log of every turning point.', ctx: { p: json('site/content/war.json'), deadCharts: json('site/content/war.json').dead.charts.map(([name, pts]) => ({ name, html: charts.cols({ cls: 'mini hits', max: 5000, show: [pts.reduce((b, p, i) => p[1] > pts[b][1] ? i : b, 0)], points: pts.map(([m, v]) => [month(m), v, `${longMonth(m)}: ${v.toLocaleString('en-US')} reported deaths`]) }) })), months: json('site/content/events.json').slice().sort((a, b) => a.date.localeCompare(b.date)).reduce((m, e) => { const k = e.date.slice(0, 7), l = m.at(-1); (l && l.k === k ? l : (m.push({ k, name: longMonth(k).split(' ')[0], list: [] }), m.at(-1))).list.push({ ...e, kind: { regional: 'region', humanitarian: 'strike', internal: 'leadership', nuclear: 'diplomacy' }[e.category] || e.category }); return m; }, []) } }];
PAGES.push({ slug: 'inside', out: file('inside-iran'), tpl: 'inside.njk', title: 'Inside Iran: angry, but not in revolt', description: 'What this winter is like inside Iran: cold homes, prices up 91 percent, a leader no one sees, and why the streets are quiet.', ctx: (p => ({ p, rial: charts.line({ points: p.rial.points, max: 3.4, from: '2025-12-01', to: '2026-12-31', gap: 1, fmt: v => `${v} million rials`, marks: [[0, '1.45 million', 't'], [4, '3.05', 't']], ticks: [['2025-12-15', 'Dec'], ['2026-02-28', 'War'], ['2026-05-01', 'May'], ['2026-08-25', 'Aug'], ['2026-12-10', 'Dec']] }) }))(json('site/content/inside.json')) });
PAGES.push({ slug: 'region', out: file('region'), tpl: 'region.njk', title: 'Yemen and the region: the war has spread', description: 'The Houthis are winning in Yemen. How it happened, why Saudi bombing has not stopped them, and what the war is doing to the rest of the region.', ctx: (p => { const set = (l, u, o) => charts.cols({ ...o, points: l.map(([m, v]) => [month(m), v, `${longMonth(m)}: ${v.toLocaleString('en-US')} ${u}`]) }); return { p, dead: set(p.dead.points, 'killed', { cls: 'hits', max: 5000 }), raids: set(p.raids.a[1], 'raids', { cls: 'mini', max: 520, show: [2, 3, 4] }), hurt: set(p.raids.b[1], 'civilians killed', { cls: 'mini hits', max: 310, show: [2, 3, 4] }) }; })(json('site/content/region.json')) });
PAGES.push({ slug: 'diplomacy', out: file('diplomacy'), tpl: 'diplomacy.njk', title: 'There is no deal with Iran, and none is close', description: 'Who wants what, how the June deal died, who can wait longer, and a chance to try to build a deal both sides would sign.', ctx: (p => ({ p, oil: charts.cols({ cls: 'hits', max: 140, show: [0, 9, 11], points: p.wait.oil.points.map(([m, v]) => [month(m), v, `${longMonth(m)}: $${v.toFixed(0)} a barrel`]) }) }))(json('site/content/diplomacy.json')) });
PAGES.push({ slug: 'assessment', out: file('assessment'), tpl: 'assessment.njk', title: 'Iran is badly hurt, and nothing is settled', description: 'Our judgment of the war so far: what we think now, how sure we are, what would change our minds, and how our July assessment held up.', ctx: { p: json('site/content/assessment.json'), july: fs.readFileSync('site/content/july-assessment.html', 'utf8') } });
PAGES.push({ slug: 'next', out: file('next'), tpl: 'next.njk', title: 'What’s next: four roads from here', description: 'A long standoff is the likeliest. Four roads the war could take, the signs of each, and predictions with a date on them.', ctx: { p: json('site/content/next.json'), watch: json('site/content/now.json').body.watch } });
PAGES.push({ slug: 'sources', out: file('sources'), tpl: 'sources.njk', title: 'How we know: sources and methods', description: 'What we trust and how much, what we counted ourselves, and every link in the report.', ctx: { p: json('site/content/sources.json') } });

// ---- Write the pages, give every heading an address, collect links for the sources page and text for search.
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, '’').replace(/\s+/g, ' ').replace(/ ([.,;:?!])/g, '$1').trim();
const slug = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const menu = nav.filter(n => PAGES.some(p => p.slug === n.slug)), label = Object.fromEntries(nav.map(n => [n.slug, n.label])), search = [], links = [];
for (const p of PAGES) {
  let html = env.render(p.tpl, { page: p, pages: Object.fromEntries(PAGES.map(x => [x.slug, x.out])), tally: ['held', 'partly', 'failed', 'open'].map(k => [k, TT.forecasts.filter(f => f.verdict === k).length]), nav: menu, preview: !LIVE, ga: json('data.json').gaTrackingId, today, links, siteUrl: 'https://yitzchak-holtzberg.github.io/iran-crisis-report/', ...p.ctx });
  const used = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (all, n, t) => { let id = slug(plain(t)), k = 2; if (!id) return all; while (used.has(id)) id = `${slug(plain(t))}-${k++}`; used.add(id); return `<h${n} id="${id}">${t}</h${n}>`; });
  fs.writeFileSync(path.join(OUT, p.out), LIVE ? html : html.replace(/(["'(\s,])assets\//g, '$1../assets/'));
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>')).replace(/<script[\s\S]*?<\/script>/g, '');
  search.push(['page', label[p.slug] || 'Sources', p.description, p.out]);
  if (p.slug !== 'sources') {
    if (p.slug !== 'think-tanks') for (const m of main.split('data-log')[0].matchAll(/<h([23])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[23]|$)/g)) search.push(['part', plain(m[3]), [...m[4].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(x => plain(x[1])).join(' ').slice(0, 900), `${p.out}#${m[2]}`, label[p.slug]]);
    const seen = new Set(), list = [...main.matchAll(/<a [^>]*href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m => ({ url: m[1], name: plain(m[2]) })).filter(l => l.name && !seen.has(l.url) && seen.add(l.url));
    if (p.slug === 'forces') machines.forEach(m => m.sources.forEach(x => { if (x.url && !seen.has(x.url) && seen.add(x.url)) list.push({ url: x.url, name: x.title || x.publisher }); }));
    if (list.length) links.push({ label: label[p.slug], href: p.out, list });
  }
}
for (const e of events) search.push(['event', e.title, e.what, `${file('war')}#${e.id}`, env.getFilter('day')(e.date), e.date]);
for (const m of machines) search.push(['machine', m.name, `${m.what} ${m.did}`, `${file('forces')}#${m.slug}`, m.side]);
fs.writeFileSync(path.join(ROOT, 'assets/data/search.json'), JSON.stringify(search));
if (LIVE) {
  const all = PAGES.map(p => p.out === 'index.html' ? '' : p.out);
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(o => `<url><loc>${EDITION.url}${o}</loc><lastmod>${o ? iso : fresh}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${EDITION.url}sitemap.xml\n`);
}
console.log(`Built ${PAGES.length} pages for ${iso} (day ${warDay}), ${search.length} search entries.`);
