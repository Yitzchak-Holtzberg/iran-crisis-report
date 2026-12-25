// A map that moves as the reader scrolls. The words are on the page already; this only drives the picture behind them.
import { createTheatre } from './theatre.js';
const ASSETS = new URL('../', import.meta.url).href;  // works from any folder
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth <= 860;
const INK = { lamp: ['#ffdba6', '#a8451f'], hit: ['#ff6a55', '#b3261e'], radar: ['#b8c0ff', '#2f4170'], dim: ['#8f93b5', '#6a6455'] };
document.querySelectorAll('[data-story]').forEach(async box => {
  const D = JSON.parse(box.querySelector('script[type="application/json"]').textContent), stage = box.querySelector('.stage'), pins = box.querySelector('.pins'), steps = [...box.querySelectorAll('.step')]; let map = null, at = -1;
  const light = () => document.documentElement.dataset.theme === 'light' ? 1 : 0, col = c => INK[c]?.[light()] || c;
  const labels = Object.entries(D.places).map(([id, p]) => { const el = document.createElement('div'); el.className = 'lab' + (p.big ? ' big' : '') + (p.dot ? ' dot' : ''); el.innerHTML = `<span>${p.t}</span>`; pins.append(el); return { id, ...p, el, w: el.offsetWidth }; });
  const order = [...labels].sort((a, b) => (a.big ? 1 : 0) - (b.big ? 1 : 0));  // places before country names when they would collide
  const view = s => ({ pitch: 32, bearing: 0, ox: phone() ? 0 : .17, oy: 0, ...s.view, ...(phone() ? s.phoneView || { span: s.view.span * (s.phone || .8) } : {}) });
  function paint(i, now) {
    if (!map || i === at) return; at = i; const s = D.steps[i]; map.clear('st:'); (s.lines || []).forEach((l, k) => map.line('st:l' + k, l.pts, { color: col(l.c || 'lamp'), width: l.w || 2, dash: l.dash || 0, march: calm ? 0 : l.march || 0, alpha: l.a ?? .9 })); (s.arcs || []).forEach((a, k) => map.arc('st:a' + k, a.from, a.to, { color: col(a.c || 'hit'), width: a.w || 2, lift: a.lift ?? .25, delay: a.delay || 0, loop: calm ? 0 : 2.6, head: calm ? 1 : 0, tail: calm ? 0 : .55 }));
    (s.rings || []).forEach((r, k) => map.circle('st:r' + k, r.at, r.km, { color: col(r.c || 'hit'), width: r.w || 1.6, dash: r.dash || 0, alpha: r.a ?? .8 }));
    map.setShips({ lit: s.ships?.lit || 0, dark: s.ships?.dark || 0, reveal: 1, ...(s.ships?.lanes ? { lanes: s.ships.lanes } : {}) }); map.flyTo(view(s), now || calm ? 0 : 1900);
  }
  function overlay(project) { const W = stage.clientWidth, H = stage.clientHeight, card = !phone() && steps[at]?.querySelector('.txt').getBoundingClientRect(), r0 = stage.getBoundingClientRect(), on = new Set(D.steps[at]?.show || []), taken = []; order.forEach(l => { const [x, y, ok] = project(l.at[0], l.at[1]), left = l.side === 'l' ? x - l.w - 12 : l.side === 'm' ? x - l.w / 2 : x + 12, yy = y + (l.dy || 0), vis = on.has(l.id) && ok && left > 6 && left + l.w < W - 6 && yy > 74 && yy < H - 14 && !(card && x < card.right - r0.left + 10 && yy > card.top - r0.top - 20 && yy < card.bottom - r0.top + 20) && !taken.some(b => left < b[0] + b[2] + 4 && left + l.w > b[0] - 4 && Math.abs(yy - b[1]) < 22); if (vis) taken.push([left, yy, l.w]); l.el.classList.toggle('on', vis); if (vis) { l.el.style.transform = `translate(${left.toFixed(1)}px,${yy.toFixed(1)}px) translateY(-50%)`; l.el.style.setProperty('--px', `${(x - left).toFixed(1)}px`); l.el.style.setProperty('--py', `${(y - yy).toFixed(1)}px`); } }); }
  const pick = () => { const mid = innerHeight * (phone() ? .78 : .55); let k = 0; steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) k = i; }); steps.forEach((s, i) => s.classList.toggle('now', i === k)); paint(k); };
  new IntersectionObserver(async (e, o) => {
    if (!e[0].isIntersecting) return; o.disconnect();
    try { map = await createTheatre(stage, { base: ASSETS + 'map/', theme: light() ? 'day' : 'night', view: view(D.steps[0]), ambient: !calm }); map.onFrame(overlay); pick(); requestAnimationFrame(() => stage.classList.add('live')); (window.__maps ||= []).push(map); addEventListener('themechange', async ev => { await map.setTheme(ev.detail === 'light' ? 'day' : 'night'); const k = at; at = -1; paint(k, true); }); }
    catch (err) { console.warn('The map could not start; the words carry the story.', err); }
  }, { rootMargin: '1200px' }).observe(box);
  addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true }); addEventListener('resize', () => { const k = at; at = -1; paint(k, true); }); pick();
});
