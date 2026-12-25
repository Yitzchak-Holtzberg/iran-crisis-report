// Shared by the reading pages: chart hints, and the week of ships on the strait page.
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.append(tip); let on = null;
const show = el => { on = el; tip.textContent = el.dataset.tip; tip.hidden = false; const b = (el.querySelector('.bar') || el).getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, up = b.top - h - 12; tip.style.transform = `translate(${Math.max(10, Math.min(innerWidth - w - 10, b.x + b.width / 2 - w / 2))}px,${up > 70 ? up : b.bottom + 12}px)`; }, hide = () => { tip.hidden = true; on = null; };
document.addEventListener('pointerover', e => { const c = e.target.closest?.('[data-tip]'); if (c) { if (c !== on) show(c); } else if (on) hide(); }); document.addEventListener('focusin', e => { const c = e.target.closest?.('[data-tip]'); c ? show(c) : hide(); }); addEventListener('scroll', () => on && hide(), { passive: true });

const week = document.querySelector('[data-week]');
if (week) {
  const field = week.querySelector('.field'), total = +field.dataset.total, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, frag = document.createDocumentFragment(); for (let i = 0; i < total; i++) frag.append(document.createElement('i')); field.append(frag); const all = [...field.children]; let was = 0;
  const set = b => { week.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); week.querySelector('.why').textContent = b.dataset.why; const n = +b.dataset.n; all.forEach((s, i) => { s.style.transitionDelay = calm ? '0s' : `${Math.max(0, n > was ? i - was : was - i) * 2.4}ms`; s.classList.toggle('lit', i < n); }); was = n; };
  week.addEventListener('click', e => { const b = e.target.closest('button'); if (b) set(b); }); field.hidden = false; const first = week.querySelector('button[aria-pressed=true]'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); set(first); } }, { threshold: .35 }).observe(field);
}

// The war log: turning points first, everything on request, one kind at a time if asked.
const log = document.querySelector('[data-log]');
if (log) {
  const items = [...log.querySelectorAll('li[data-kind]')], more = log.querySelector('[data-more]'), pick = log.querySelector('.pick'); let kind = 'all', full = /^#/.test(location.hash) && !!document.querySelector(location.hash.replace(/[^#\w-]/g, '') || 'x');
  const draw = () => { items.forEach(l => { l.hidden = !(kind === 'all' || l.dataset.kind === kind) || (kind === 'all' && !full && +l.dataset.w < 3); }); log.querySelectorAll('.mon').forEach(m => { m.hidden = ![...m.querySelectorAll('li')].some(l => !l.hidden); }); more.hidden = kind !== 'all'; more.textContent = full ? 'Show only the turning points' : `Show all ${items.length} entries`; };
  pick.hidden = false; pick.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.kind; pick.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }); more.addEventListener('click', () => { full = !full; draw(); if (!full) log.scrollIntoView(); }); draw();
}
