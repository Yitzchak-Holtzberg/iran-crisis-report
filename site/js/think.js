// Think tanks page: eight questions with institutions that move between camps, the record of predictions, and the library.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const qs = $$('.q'), tabs = $('#qtabs'), follow = $('#follow'), short = Object.fromEntries($$('#libh option').filter(o => o.value).map(o => [o.value, o.textContent])), order = Object.keys(short), full = id => $(`#h-${id} summary span`)?.textContent || short[id];
let who = null, now = qs[0];

// chips: one per institution in each camp, made from the positions already on the page
qs.forEach(q => $$('.camp', q).forEach(c => {
  const box = $('.chips', c), n = {}; $$('.voices li', c).forEach(li => n[li.dataset.h] = (n[li.dataset.h] || 0) + 1);
  order.filter(h => n[h]).forEach(h => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.h = h; b.textContent = short[h]; b.setAttribute('aria-pressed', 'false'); box.append(b); });
}));
function voices(q) {
  $$('.camp', q).forEach(c => { let left = q.classList.contains('all') ? 1e3 : 2; const seen = new Set(); $$('.voices li', c).forEach(li => { const ok = who ? li.dataset.h === who : left > 0 && (q.classList.contains('all') || !seen.has(li.dataset.h)); li.hidden = !ok; if (ok) { left -= who ? 0 : 1; seen.add(li.dataset.h); } }); });
  const aside = $('.aside', q); if (aside) { const li = $$('li', aside); li.forEach(l => l.hidden = who ? l.dataset.h !== who : false); aside.hidden = who ? li.every(l => l.hidden) : !q.classList.contains('all'); }
  $$('.chip', q).forEach(b => b.setAttribute('aria-pressed', b.dataset.h === who)); $('[data-more]', q).hidden = !!who; q.classList.toggle('one', !!who);
  const none = who && !$(`li[data-h="${who}"]`, q); follow.hidden = !who; if (who) follow.innerHTML = `<span>Following <b>${full(who)}</b>${none ? '. We found nothing from it on this question.' : ''}</span><button type="button" data-stop>Show everyone</button>`;
}
function show(id, push) {
  const next = qs.find(q => q.dataset.q === id) || qs[0], was = {}; if (!now.hidden) $$('.chip', now).forEach(b => { const r = b.getBoundingClientRect(); if (r.width) (was[b.dataset.h] ||= []).push(r); });
  const same = next === now; now = next; qs.forEach(q => q.hidden = q !== now); $$('button', tabs).forEach(b => b.setAttribute('aria-pressed', b.dataset.q === id)); voices(now);
  const t = $(`[data-q="${id}"]`, tabs); if (t && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: t.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
  if (!same && !calm) $$('.chip', now).forEach((b, i) => { const o = was[b.dataset.h]?.shift(), r = b.getBoundingClientRect(); b.animate(o ? [{ transform: `translate(${o.x - r.x}px,${o.y - r.y}px)` }, { transform: 'none' }] : [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: o ? 620 : 380, delay: o ? i * 5 : 180, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }); });
  if (push) history.replaceState(null, '', '#' + id.toLowerCase());
}
tabs.hidden = false; $$('[data-more]').forEach(b => b.hidden = false);
$('#debate').addEventListener('click', e => {
  const t = e.target.closest('[data-q]'), c = e.target.closest('.chip'), m = e.target.closest('[data-more]');
  if (e.target.closest('[data-stop]')) { who = null; voices(now); } else if (c) { who = who === c.dataset.h ? null : c.dataset.h; voices(now); }
  else if (m) { const on = now.classList.toggle('all'); m.dataset.t ||= m.textContent; m.textContent = on ? 'Show fewer' : m.dataset.t; voices(now); if (!on) now.scrollIntoView({ block: 'start' }); } else if (t && tabs.contains(t)) show(t.dataset.q, true);
});
tabs.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = (qs.indexOf(now) + d + qs.length) % qs.length; show(qs[i].dataset.q, true); $(`[data-q="${qs[i].dataset.q}"]`, tabs).focus(); });
const start = /^#q[1-8]$/.test(location.hash) ? location.hash.slice(1).toUpperCase() : 'Q1'; qs.forEach(q => q.hidden = true); show(start); addEventListener('hashchange', () => { if (/^#q[1-8]$/.test(location.hash)) show(location.hash.slice(1).toUpperCase()); const d = /^#h-/.test(location.hash) && $(location.hash); if (d) d.open = true; });

// predictions: hover or tap a mark to read it
const board = $('#board'), pop = $('#pop'); board.hidden = false; let held = null;
const say = b => { const li = $('#f' + b.dataset.f); if (!li) return; pop.innerHTML = $('div', li).innerHTML; pop.hidden = false; pop.dataset.v = li.dataset.v; const r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.x + r.width / 2 - w / 2)), up = r.top - h - 10 > 80; pop.style.transform = `translate(${x}px,${up ? r.top - h - 10 : r.bottom + 10}px)`; };
const hush = () => { pop.hidden = true; held?.classList.remove('on'); held = null; };
board.addEventListener('pointerover', e => { const b = e.target.closest('.mk'); if (b && !held && e.pointerType === 'mouse') say(b); }); board.addEventListener('pointerout', e => { if (!held && e.pointerType === 'mouse' && !pop.contains(e.relatedTarget)) pop.hidden = true; });
board.addEventListener('click', e => { const b = e.target.closest('.mk'); if (!b) return; if (held === b) return hush(); held?.classList.remove('on'); held = b; b.classList.add('on'); say(b); }); board.addEventListener('focusin', e => { const b = e.target.closest('.mk'); if (b && b.matches(':focus-visible')) say(b); });
addEventListener('keydown', e => e.key === 'Escape' && hush()); addEventListener('scroll', () => pop.hidden || hush(), { passive: true }); document.addEventListener('click', e => { if (held && !e.target.closest('.mk') && !pop.contains(e.target)) hush(); });

// library: fetched when the reader gets near it
const lib = $('#library'), list = $('#liblist'), src = $('script[data-lib]').dataset.lib; lib.hidden = false; let rows = null, hits = [], shown = 0;
const esc = t => String(t ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])), day = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }) : '';
const page = () => { list.insertAdjacentHTML('beforeend', hits.slice(shown, shown + 25).map(r => `<li><p class="t">${r[4] ? `<a href="${esc(r[4])}" target="_blank" rel="noopener">${esc(r[1])}</a>` : esc(r[1])}</p><p class="m">${[short[r[0]], esc(r[2]), day(r[3])].filter(Boolean).join(', ')}</p>${r[5] ? `<p>${esc(r[5])}</p>` : ''}</li>`).join('')); shown += 25; $('#libmore').hidden = shown >= hits.length; };
const seek = () => { if (!rows) return; const w = $('#libq').value.toLowerCase().split(/\s+/).filter(Boolean), h = $('#libh').value; hits = rows.filter(r => (!h || r[0] === h) && w.every(t => r[6].includes(t))); shown = 0; list.innerHTML = ''; $('#libn').textContent = `${hits.length.toLocaleString('en-US')} ${hits.length === 1 ? 'piece' : 'pieces'}, newest first`; page(); };
new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); fetch(src).then(r => r.json()).then(d => { rows = d.map(r => { const x = r.slice(0, 6); x[6] = `${short[r[0]]} ${r[1]} ${r[2]} ${r[5]}`.toLowerCase(); return x; }); seek(); }).catch(() => { $('#libn').textContent = 'The library did not load. Try refreshing the page.'; }); }, { rootMargin: '900px' }).observe(lib);
$('#libq').addEventListener('input', seek); $('#libh').addEventListener('change', seek); $('#libmore').addEventListener('click', page);
