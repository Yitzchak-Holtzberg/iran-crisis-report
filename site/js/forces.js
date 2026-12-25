// Forces page: the hangar and the ruler.
import { clamp, mix } from './geo.js';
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
  if (!ready) { still.src = `assets/img/machines/${slug}.webp`; still.alt = m.name; } if (hangar) { try { await hangar.show(`assets/models/${slug}.glb`, { name: m.name, az: m.az, el: m.el }); ready = true; bay.classList.add('live'); } catch (e) { console.warn(e); bay.classList.remove('live'); still.src = `assets/img/machines/${slug}.webp`; } }
}
strip.addEventListener('click', e => { const t = e.target.closest('.thumb'); if (t) pick(t.dataset.slug); });
$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-group]'); if (b) pick(D.machines.find(m => m.group === b.dataset.group).slug); });
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => hangar?.zoomBy(+b.dataset.zoom)));
addEventListener('hashchange', () => pick(location.hash.slice(1), false));
pick(M[location.hash.slice(1)] ? location.hash.slice(1) : at, !!M[location.hash.slice(1)]);
(async () => { try { const { createHangar } = await import(new URL('./hangar.js', import.meta.url)); hangar = createHangar(bay, { ox: () => phone() ? 0 : .13, oy: () => phone() ? 0 : .01 }); hangar.theme(document.documentElement.dataset.theme === 'light'); addEventListener('themechange', e => hangar.theme(e.detail === 'light')); window.__hangar = hangar; await pick(at, false); } catch (e) { console.warn('3D could not start; the pictures stay.', e); } })();

// ------------------------------------------------------------------ ruler: a person, then everything up to the largest ship, one scale
const R = D.ruler, field = $('#field'), ticks = $('#ticks'), sect = $('#scale'), slide = $('#scaleSlide'), nowEl = $('#scaleNow'); let x = 0; const PERSON = 1.8;
R.forEach((r, i) => { const L = r.length, gap = i ? Math.max(1.6, (R[i - 1].length * .16 + L * .22)) : 0; x += i ? gap + L / 2 : 0; r.c = x; x += L / 2; r.man = r.c - L / 2 - Math.max(.75, L * .055);
  const im = new Image(); im.src = `assets/img/machines/${r.slug}-side.webp`; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; field.append(im); r.im = im; const p = new Image(); p.src = 'assets/img/machines/person.webp'; p.className = 'man'; field.append(p); r.p = p; });
let shown = -1, goal = 0, pos = 0, raf = 0;
function draw() {
  const W = field.clientWidth, H = field.clientHeight, i = clamp(Math.floor(pos), 0, R.length - 2), t = clamp(pos - i, 0, 1), e = t * t * (3 - 2 * t), a = R[i], b = R[i + 1], span = r => Math.max(r.length * (phone() ? 1.28 : 1.75), (r.above + 1) * 1.7 * W / H, 6.2), w = Math.exp(mix(Math.log(span(a)), Math.log(span(b)), e)), k = W / w, cx = mix(a.c, b.c, e), ground = H * .74;
  R.forEach(r => { const wpx = r.length * k, left = (r.c - cx) * k + W / 2 - wpx / 2, vis = left < W + 40 && left + wpx > -40 && wpx > 2; r.im.style.display = vis ? '' : 'none'; if (vis) { r.im.style.width = wpx + 'px'; r.im.style.transform = `translate(${left}px,${ground - r.above * k}px)`; } const mh = PERSON * k, mx = (r.man - cx) * k + W / 2, near = Math.abs(r.c - cx) < w * .8 && mh > 1.5; r.p.style.display = near ? '' : 'none'; if (near) { r.p.style.height = mh + 'px'; r.p.style.transform = `translate(${mx}px,${ground - mh}px) translateX(-50%)`; } });
  const dpr = Math.min(2, devicePixelRatio || 1); ticks.width = W * dpr; ticks.height = H * dpr; const c = ticks.getContext('2d'), css = getComputedStyle(document.documentElement); c.scale(dpr, dpr); c.strokeStyle = css.getPropertyValue('--line2'); c.fillStyle = css.getPropertyValue('--dim'); c.lineWidth = 1; c.beginPath(); c.moveTo(0, ground + .5); c.lineTo(W, ground + .5); c.stroke(); c.font = '14px "Schibsted Grotesk", sans-serif'; c.textAlign = 'center';
  const step = [1, 2, 5, 10, 20, 50, 100, 200].find(s => s * k > 86) || 200, x0 = cx - w / 2, first = Math.ceil(x0 / step) * step; for (let m = first; m < cx + w / 2; m += step) { const px = (m - cx) * k + W / 2; c.beginPath(); c.moveTo(px, ground + 1); c.lineTo(px, ground + 9); c.stroke(); } const bar = step * k, by = ground + 44 + Math.min(60, Math.max(0, (e < .5 ? a : b).below * k)); c.beginPath(); c.moveTo(W / 2 - bar / 2, by); c.lineTo(W / 2 + bar / 2, by); c.moveTo(W / 2 - bar / 2, by - 5); c.lineTo(W / 2 - bar / 2, by + 5); c.moveTo(W / 2 + bar / 2, by - 5); c.lineTo(W / 2 + bar / 2, by + 5); c.stroke(); c.fillText(`${step} m, ${Math.round(step * 3.2808)} ft`, W / 2, by + 22);
  const n = Math.round(pos); if (n !== shown) { shown = n; const m = R[n]; nowEl.innerHTML = `<b>${esc(m.name)}</b><span>${esc(m.sizeText)}</span>${M[m.slug] ? `<a href="#${m.slug}" data-see="${m.slug}">See it in 3D</a>` : ''}`; }
}
const loop = () => { raf = 0; pos += (goal - pos) * (calm ? 1 : .16); if (Math.abs(goal - pos) > .002) raf = requestAnimationFrame(loop); else pos = goal; draw(); }, wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
const room = () => sect.offsetHeight - innerHeight; const read = () => { const p = clamp((scrollY - sect.offsetTop) / room(), 0, 1); goal = p * (R.length - 1); slide.value = p * 1000; wake(); };
addEventListener('scroll', () => { const r = sect.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) read(); }, { passive: true }); slide.addEventListener('input', () => { scrollTo({ top: sect.offsetTop + slide.value / 1000 * room(), behavior: 'instant' }); });
nowEl.addEventListener('click', e => { const a = e.target.closest('[data-see]'); if (a) { e.preventDefault(); pick(a.dataset.see); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }); addEventListener('themechange', draw); new ResizeObserver(() => { read(); draw(); }).observe(field); read(); draw();
