// Home page: one timeline drives the map, the ships, the headline and the event beside it.
import { LANES } from './lanes.js';
import { clamp } from './geo.js';
const ASSETS = new URL('../', import.meta.url).href;  // works from any folder
const $ = s => document.querySelector(s), D = JSON.parse($('#now-data').textContent), NS = 'http://www.w3.org/2000/svg';
const el = (p, n, a = {}, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth <= 760;
const DAY = 864e5, T0 = Date.parse(D.start), N = Math.round((Date.parse(D.end) - T0) / DAY), dayOf = s => Math.round((Date.parse(s) - T0) / DAY), iso = i => new Date(T0 + i * DAY).toISOString().slice(0, 10);
const WAR = dayOf(D.war), fmt = (i, o) => new Date(T0 + i * DAY).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const trk = new Array(N + 1).fill(null); D.tracked.forEach(([d, n]) => { const i = dayOf(d); if (i >= 0 && i <= N) trk[i] = n / D.normal * 100; });
const week = i => { const a = trk.slice(Math.max(0, i - 6), i + 1).filter(v => v != null); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
const lastTrk = trk.reduce((m, v, i) => v != null ? i : m, 0), radarOf = i => D.radar[iso(i).slice(0, 7)];
const events = D.events.map(e => ({ ...e, i: dayOf(e.date) })).filter(e => e.i >= 0 && e.i <= N).sort((a, b) => a.i - b.i || b.weight - a.weight);
const ATTACK = new Set(['strike', 'ship-attack', 'missile', 'attack', 'maritime', 'humanitarian', 'combat', 'retaliation', 'loss']);

// ------------------------------------------------------------------ state
let day = N, see = 'radar', cur = null, map = null, playing = 0, moved = false;
const ui = { head: $('#headline'), stand: $('#standfirst'), date: $('#dateline'), ev: $('#ev'), scrub: $('#scrub'), tl: $('#tl'), pins: $('#pins'), play: $('#play'), nT: $('#nTracked'), nR: $('#nRadar'), note: $('#seenNote') };
const today = { head: ui.head.textContent, stand: ui.stand.innerHTML, date: ui.date.textContent, note: ui.note.innerHTML };
ui.scrub.max = N; ui.scrub.value = N;

function ships(now) {
  const now_ = day === N, t = now_ ? D.today.tracked : Math.round(clamp(week(Math.min(day, lastTrk)) ?? 0, 0, 130)), r = now_ ? D.today.radar : day >= WAR && radarOf(day) ? radarOf(day).share : null; ui.nT.textContent = t; 
  document.querySelector('[data-see=radar] b').innerHTML = r != null ? `about <span id="nRadar">${r}</span> in 100` : 'about the same'; map?.setShips({ lit: Math.min(t, 100), dark: r != null ? Math.max(0, r - t) : 0, reveal: see === 'radar' ? 1 : 0 }, now);
}
document.querySelectorAll('[data-see]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.see === see); b.addEventListener('click', () => { see = b.dataset.see; document.querySelectorAll('[data-see]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (day === N) map?.flyTo(home(), 1400); ships(); }); });

// ------------------------------------------------------------------ timeline
let G = {};
function draw() {
  const s = ui.tl, r = s.getBoundingClientRect(), W = r.width, H = r.height, ph = phone(), pad = ph ? 20 : Math.max(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gut')) || 56, (W - 1328) / 2, W * .039), base = H - (ph ? 30 : 36), hh = ph ? 74 : 104, x = i => pad + i / N * (W - 2 * pad), y = v => base - Math.min(v, 135) / 100 * hh * .8;
  s.replaceChildren(); s.setAttribute('viewBox', `0 0 ${W} ${H}`); G = { x, y, base, pad, W, H, flags: [], top: s.getBoundingClientRect().top - $('#hero').getBoundingClientRect().top };
  const css = getComputedStyle(document.documentElement), c = n => css.getPropertyValue(n).trim();
  el(s, 'line', { x1: pad, x2: W - pad, y1: base + .5, y2: base + .5, stroke: c('--line2') });
  let d = ''; Object.entries(D.radar).forEach(([m, v]) => { if (m < '2026-03') return; const a = dayOf(m + '-01'), b = Math.min(N, dayOf(m + '-01') + new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate()); if (b <= WAR || a > N) return; d += `${d ? 'L' : 'M'}${x(a)},${y(v.share)}L${x(b)},${y(v.share)}`; });
  if (d) { el(s, 'path', { d: d + `L${x(N)},${base}L${x(dayOf('2026-03-01'))},${base}Z`, fill: c('--radar'), 'fill-opacity': .13 }); el(s, 'path', { d, fill: 'none', stroke: c('--radar'), 'stroke-width': 1.5, 'stroke-linejoin': 'round' }); }
  const bw = Math.max(.8, (W - 2 * pad) / N * .62); let p = ''; trk.forEach((v, i) => { if (v > 0) p += `M${(x(i) - bw / 2).toFixed(1)},${base}V${y(v).toFixed(1)}h${bw.toFixed(1)}V${base}Z`; }); el(s, 'path', { d: p, fill: c('--lamp') });
  events.forEach(e => { if (e.i < WAR) return; el(s, 'circle', { cx: x(e.i), cy: base + (ph ? 7 : 8), r: e.weight > 2 ? 2.7 : 1.8, fill: ATTACK.has(e.category) ? c('--hit') : c('--dim') }); });
  for (let m = 0; m < 12; m++) if (!ph || m % 2 === 0) el(s, 'text', { x: x(dayOf(`2026-${String(m + 1).padStart(2, '0')}-01`)), y: base + (ph ? 25 : 29) }, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m]);
  (ph ? D.flags.slice(0, 1) : D.flags).forEach(([when, t, h]) => { const a = x(dayOf(when)); el(s, 'line', { x1: a, x2: a, y1: base - h * hh / 104, y2: base, stroke: c('--ink'), 'stroke-opacity': .5 }); const w = el(s, 'text', { x: a + 7, y: base - h * hh / 104 + 11, class: 'f' }, t); G.flags.push([a, a + 14 + t.length * 7.4, w]); });
  G.head = el(s, 'g'); el(G.head, 'line', { y1: base - hh + 6, y2: base + 5, stroke: c('--hit'), 'stroke-width': 2 }); el(G.head, 'circle', { cy: base - hh + 6, r: 8.5, fill: c('--hit'), stroke: c('--bg'), 'stroke-width': 3 }); G.tag = el(G.head, 'text', { y: base - hh + 11, class: 'f', 'font-weight': 600 }); head();
}
function head() { const a = G.x(day), right = a > G.W * .5; G.head.setAttribute('transform', `translate(${a},0)`); G.tag.setAttribute('x', right ? -16 : 16); G.tag.setAttribute('text-anchor', right ? 'end' : 'start'); G.tag.textContent = day === N ? 'Today' : fmt(day, { month: 'short', day: 'numeric' }); G.flags.forEach(([l, r, w]) => { w.style.opacity = a > l - (right ? 0 : 76) && a - (right ? 76 : 0) < r ? 0 : 1; }); }

// ------------------------------------------------------------------ words
const pick = i => { let b = null; for (const e of events) { if (e.i > i) break; if (!b || e.i > b.i || (e.i === b.i && e.weight > b.weight)) b = e; } return b; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
function card(e) {
  if (!e || e === cur) return; cur = e; ui.ev.classList.remove('swap'); void ui.ev.offsetWidth; ui.ev.classList.add('swap');
  ui.ev.innerHTML = `<div class="d">${fmt(e.i, { month: 'long', day: 'numeric' })}${e.place ? ', ' + esc(e.place) : ''}</div><h2>${esc(e.title)}</h2><p>${esc(e.what)}</p><div class="src"><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.publisher)}</a></div><div class="go"><button class="icon" data-step="-1" aria-label="Earlier event"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><button class="icon" data-step="1" aria-label="Later event"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
}
ui.ev.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b) return; stop(); step(+b.dataset.step); });
function step(k) { const i = events.indexOf(cur) + k; if (i < 0 || i >= events.length) return go(N, true); show(events[i]); }
function words() {
  if (day === N) { ui.head.textContent = today.head; ui.stand.innerHTML = today.stand; ui.date.textContent = today.date; ui.note.innerHTML = today.note; return; }
  const pre = day < WAR; ui.date.textContent = fmt(day, { weekday: 'long', month: 'long', day: 'numeric' }) + (pre ? '' : `, day ${day - WAR + 1}`); const p = D.phases.filter(q => dayOf(q.from) <= day).pop(); ui.head.textContent = p.title; ui.stand.textContent = p.text; ui.note.textContent = '';
}
const spot = e => ({ lon: e.lon, lat: e.lat, span: phone() ? 7 : e.weight > 2 ? 15 : 12, pitch: 34, bearing: 0, ox: phone() ? 0 : .1, oy: phone() ? .1 : -.06 }), home = () => phone() ? { ...D.home, ...D.homePhone } : D.home;
function go(i, fly) { day = clamp(Math.round(i), 0, N); ui.scrub.value = day; ui.scrub.setAttribute('aria-valuetext', fmt(day, { month: 'long', day: 'numeric' })); head(); words(); ships(); const e = pick(day); card(e); if (fly) aim(e); }
function show(e) { go(e.i); card(e); aim(e); }
function aim(e) { pin.e = day === N || !e ? (day === N ? cur : null) : e; if (!map) return; map.flyTo(day === N ? home() : e ? spot(e) : home(), calm ? 0 : 1900); }
let settle; ui.scrub.addEventListener('input', () => { stop(); go(+ui.scrub.value); clearTimeout(settle); settle = setTimeout(() => aim(cur), 260); });

// Play walks from one major event to the next.
function stop() { if (!playing) return; clearTimeout(playing); playing = 0; label(false); }
function label(on) { ui.play.querySelector('span').textContent = on ? 'Pause' : 'Play the war from day 1'; ui.play.querySelector('path').setAttribute('d', on ? 'M6 3h3.6v16H6zM12.6 3h3.6v16h-3.6z' : 'M6 3.4v15.2a1 1 0 0 0 1.5.86l12.6-7.6a1 1 0 0 0 0-1.72L7.5 2.54A1 1 0 0 0 6 3.4z'); }
ui.play.addEventListener('click', () => { if (playing) return stop(); const reel = events.filter(e => e.i >= WAR && e.weight > 2); let k = day === N ? 0 : Math.max(0, reel.findIndex(e => e.i > day)); label(true); const next = () => { if (k >= reel.length) { go(N, true); stop(); return; } show(reel[k++]); playing = setTimeout(next, 4600); }; playing = 1; next(); });

// ------------------------------------------------------------------ map layer
const pin = { e: null, el: document.createElement('div') }; pin.el.className = 'pin'; pin.el.innerHTML = '<i></i>'; ui.pins.append(pin.el);
const labels = D.labels.map(l => { const e = document.createElement('div'); e.className = 'lab' + (l.big ? ' big' : ''); e.innerHTML = esc(l.en) + (l.fa ? `<span class="fa" lang="fa" dir="rtl">${l.fa}</span>` : ''); ui.pins.append(e); return { ...l, e, w: e.offsetWidth }; });
function overlay(project, view) {
  const hero = $('#hero').getBoundingClientRect(), a = $('#lead').getBoundingClientRect(), b = $('.seen').getBoundingClientRect(), c = ui.ev.getBoundingClientRect(), hit = (r, x, y) => x > r.l - 26 && x < r.r + 26 && y > r.t - 22 && y < r.b + 22, boxes = [{ l: a.left - hero.left, r: a.right - hero.left, t: a.top - hero.top, b: b.bottom - hero.top + (phone() ? 6 : 50) }]; if (!phone()) boxes.push({ l: c.left - hero.left, r: c.right - hero.left, t: c.top - hero.top, b: c.bottom - hero.top });
  labels.forEach(l => {
    const [x, y, ok] = project(l.lon, l.lat), yy = y + (l.dy || 0), gap = Math.abs(l.dx || 0); let left = l.a === 'end' ? x - gap - l.w : l.a === 'mid' ? x - l.w / 2 : x + gap;
    if (left + l.w > hero.width - 10) left = x - gap - l.w; if (left < 10) left = x + gap; const right = left + l.w;
    const on = ok && view.span < (l.max || 40) && view.span > (l.min || 0) && yy < G.top - 26 && yy > 84 && left > 8 && right < hero.width - 8 && !boxes.some(r => hit(r, left, yy) || hit(r, right, yy) || hit(r, (left + right) / 2, yy));
    l.e.classList.toggle('on', on); if (on) l.e.style.transform = `translate(${left.toFixed(1)}px,${yy.toFixed(1)}px) translateY(-50%)`;
  });
  const e = pin.e || cur; if (e && e.lon != null) { const [x, y, ok] = project(e.lon, e.lat); pin.el.classList.toggle('on', ok); pin.el.style.setProperty('--c', ATTACK.has(e.category) ? 'var(--hit)' : 'var(--lamp)'); pin.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } else pin.el.classList.remove('on');
}
async function boot() {
  try {
    const { createTheatre } = await import(new URL('./theatre.js', import.meta.url)); const stage = $('#stage');
    map = await createTheatre(stage, { base: ASSETS + 'map/', theme: document.documentElement.dataset.theme === 'light' ? 'day' : 'night', view: home(), ambient: !calm }); map.setShips({ lit: 0, dark: 0, reveal: see === 'radar' ? 1 : 0, lanes: LANES }, true); map.onFrame(overlay); ships(true); if (day !== N) aim(cur); requestAnimationFrame(() => stage.classList.add('live'));
    addEventListener('themechange', async e => { await map.setTheme(e.detail === 'light' ? 'day' : 'night'); });
    if (!calm && matchMedia('(pointer: fine)').matches) { let tx = 0, ty = 0, x = 0, y = 0, on = false; const roll = () => { x += (tx - x) * .06; y += (ty - y) * .06; map.nudge(x, y); if (Math.abs(tx - x) + Math.abs(ty - y) > .01) requestAnimationFrame(roll); else on = false; }; $('#hero').addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - .5) * 5; ty = (e.clientY / innerHeight - .5) * -4; if (!on) { on = true; roll(); } }); }
    window.__map = map;
  } catch (e) { console.warn('The 3D map could not start; the picture stays.', e); }
}
addEventListener('themechange', () => requestAnimationFrame(draw)); new ResizeObserver(draw).observe(ui.tl);
draw(); go(N); const save = navigator.connection?.saveData; if (!save) ('requestIdleCallback' in window ? requestIdleCallback : setTimeout)(boot, { timeout: 1200 });
