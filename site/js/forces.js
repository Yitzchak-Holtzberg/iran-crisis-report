// Forces page: the hangar and the ruler.
import { clamp, mix } from './geo.js';
const ASSETS = new URL('../', import.meta.url).href;  // works from any folder
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], D = JSON.parse($('#arsenal').textContent), M = Object.fromEntries(D.machines.map(m => [m.slug, m]));
const phone = () => innerWidth <= 860, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

// ------------------------------------------------------------------ hangar
let hangar = null, at = 'b2', ready = false; const bay = $('#bay'), still = $('#bayStill'), spec = $('#spec'), strip = $('#strip');
function words(m) {
  spec.classList.remove('swap'); void spec.offsetWidth; spec.classList.add('swap');
  spec.innerHTML = `<p class="side">${esc(m.side)}</p><h2>${esc(m.name)}</h2><p class="what">${esc(m.what)}</p><dl class="size">${m.dims.map(d => `<div><dt>${esc(d.label)}</dt><dd>${d.html}</dd></div>`).join('')}</dl><p class="did">${esc(m.did)}</p><p class="src">${m.sourceLine}</p>`;
}
async function pick(slug, move = true) {
  const m = M[slug]; if (!m) return; at = slug; words(m); $$('.thumb').forEach(t => { const on = t.dataset.slug === slug; t.setAttribute('aria-pressed', on); if (on && move) strip.scrollTo({ left: t.offsetLeft - strip.clientWidth / 2 + t.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); });
  $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === m.group)); if (move) history.replaceState(null, '', '#' + slug);
  if (!ready) { still.src = `${ASSETS}img/machines/${slug}.webp`; still.alt = m.name; } if (hangar) { try { await hangar.show(`${ASSETS}models/${slug}.glb`, { name: m.name, az: m.az, el: m.el }); ready = true; bay.classList.add('live'); } catch (e) { console.warn(e); bay.classList.remove('live'); still.src = `${ASSETS}img/machines/${slug}.webp`; } }
}
strip.addEventListener('click', e => { const t = e.target.closest('.thumb'); if (t) pick(t.dataset.slug); });
$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-group]'); if (b) pick(D.machines.find(m => m.group === b.dataset.group).slug); });
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => hangar?.zoomBy(+b.dataset.zoom)));
addEventListener('hashchange', () => pick(location.hash.slice(1), false));
pick(M[location.hash.slice(1)] ? location.hash.slice(1) : at, !!M[location.hash.slice(1)]);
(async () => { try { const { createHangar } = await import(new URL('./hangar.js', import.meta.url)); hangar = createHangar(bay, { ox: () => phone() ? 0 : .13, oy: () => phone() ? 0 : .01 }); hangar.theme(document.documentElement.dataset.theme === 'light'); addEventListener('themechange', e => hangar.theme(e.detail === 'light')); window.__hangar = hangar; await pick(at, false); } catch (e) { console.warn('3D could not start; the pictures stay.', e); } })();

// ------------------------------------------------------------------ ruler: a person, then everything up to the largest ship, one scale
const R = D.ruler, field = $('#field'), ticks = $('#ticks'), sect = $('#scale'), slide = $('#scaleSlide'), nowEl = $('#scaleNow'), PERSON = 1.8; let x = 0;
R.forEach((r, i) => {
  const L = r.length, gap = i ? Math.max(2.2, R[i - 1].length * .13 + L * .2) : 0; x += i ? gap + L / 2 : 0; r.c = x; x += L / 2; r.man = r.c - L / 2 - Math.max(.8, L * .05);
  r.up = r.afloat ? r.above : r.above + r.below + r.lift; r.tall = r.above + r.below;                 // ships float at the line, everything else stands or flies above it
  r.im = new Image(); r.im.alt = ''; r.im.decoding = 'async'; r.p = new Image(); r.p.className = 'man'; r.p.alt = ''; r.tag = document.createElement('span'); r.tag.textContent = r.short; field.append(r.im, r.p, r.tag); });
let loaded = false; const load = () => { if (loaded) return; loaded = true; R.forEach(r => { r.im.src = `${ASSETS}img/machines/${r.slug}-side.webp`; r.p.src = `${ASSETS}img/machines/person.webp`; r.im.onload = () => wake(); }); }; new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '900px' }).observe(sect);
let shown = -1, goal = 0, pos = 0, raf = 0;
function draw() {
  const W = field.clientWidth, H = field.clientHeight, i = clamp(Math.floor(pos), 0, R.length - 2), t = clamp(pos - i, 0, 1), e = t * t * (3 - 2 * t), a = R[i], b = R[i + 1], ph = phone(), ground = H * (ph ? .72 : .78);
  const span = r => Math.max(r.length * (ph ? 1.22 : 1.5), Math.max(r.up, PERSON) * 1.12 * W / ground, 5.4), w = Math.exp(mix(Math.log(span(a)), Math.log(span(b)), e)), k = W / w, off = r => r.c - r.length * (ph ? .02 : .05), cx = mix(off(a), off(b), e);
  R.forEach(r => {
    const wpx = r.length * k, left = (r.c - cx) * k + W / 2 - wpx / 2, vis = left < W + 60 && left + wpx > -60 && wpx > 2; r.im.hidden = !vis;
    if (vis) { r.im.style.width = wpx + 'px'; r.im.style.height = r.tall * k + 'px'; r.im.style.transform = `translate(${left}px,${ground - r.up * k}px)`; }
    const mh = PERSON * k, mx = (r.man - cx) * k + W / 2, near = mh > 2 && mx > -40 && mx < W + 40; r.p.hidden = !near; if (near) { r.p.style.height = mh + 'px'; r.p.style.transform = `translate(${mx}px,${ground - mh}px) translateX(-50%)`; }
    const mid = left + wpx / 2, named = wpx > 74 && mid > 60 && mid < W - 60; r.tag.hidden = !named; if (named) r.tag.style.transform = `translate(${mid}px,${ground + 16 + (r.afloat ? r.below * k : 0)}px) translateX(-50%)`;
  });
  const dpr = Math.min(2, devicePixelRatio || 1); if (ticks.width !== Math.round(W * dpr) || ticks.height !== Math.round(H * dpr)) { ticks.width = W * dpr; ticks.height = H * dpr; } const c = ticks.getContext('2d'), css = getComputedStyle(document.documentElement); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.strokeStyle = css.getPropertyValue('--line2'); c.fillStyle = css.getPropertyValue('--dim'); c.lineWidth = 1; c.beginPath(); c.moveTo(0, ground + .5); c.lineTo(W, ground + .5); c.stroke();
  const F = .3048, step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(s => s * F * k > 92) || 500, bar = step * F * k, by = H - 34, bx = W / 2; c.font = '14.5px "Schibsted Grotesk", sans-serif'; c.textAlign = 'center'; c.beginPath(); c.moveTo(bx - bar / 2, by); c.lineTo(bx + bar / 2, by); [-1, 1].forEach(q => { c.moveTo(bx + q * bar / 2, by - 5); c.lineTo(bx + q * bar / 2, by + 5); }); c.stroke(); const m = step * F; c.fillText(`${step} ft (${m < 10 ? m.toFixed(1) : Math.round(m)} m)`, bx, by + 21);
  if (PERSON * k < 34) { const r = e < .5 ? a : b, px = (r.man - cx) * k + W / 2, top = ground - PERSON * k - 5; if (px > 30 && px < W - 30) { c.beginPath(); c.moveTo(px + .5, top); c.lineTo(px + .5, top - 30); c.stroke(); c.fillStyle = css.getPropertyValue('--ink'); c.fillText('A person', px, top - 38); } }
  const n = Math.round(pos); if (n !== shown) { shown = n; const r = R[n]; nowEl.innerHTML = `<b>${esc(r.name)}</b><p>${esc(r.sizeText)}. ${esc(r.like)}</p>${M[r.slug] ? `<a href="#${r.slug}" data-see="${r.slug}">Turn it in 3D</a>` : ''}`; }
}
const loop = () => { raf = 0; pos += (goal - pos) * (calm ? 1 : .16); if (Math.abs(goal - pos) > .002) raf = requestAnimationFrame(loop); else pos = goal; draw(); }; function wake() { if (!raf) raf = requestAnimationFrame(loop); }
const room = () => Math.max(1, sect.offsetHeight - innerHeight), read = () => { const p = clamp((scrollY - sect.offsetTop) / room(), 0, 1); goal = p * (R.length - 1); slide.value = p * 1000; wake(); };
addEventListener('scroll', () => { const r = sect.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) read(); }, { passive: true }); slide.addEventListener('input', () => scrollTo({ top: sect.offsetTop + slide.value / 1000 * room(), behavior: 'instant' }));
nowEl.addEventListener('click', e => { const a = e.target.closest('[data-see]'); if (a) { e.preventDefault(); pick(a.dataset.see); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }); addEventListener('themechange', draw); new ResizeObserver(() => { read(); draw(); }).observe(field); read(); draw();
