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

// Spend a month's pay: every tap takes the price out of the purse.
const pay = document.querySelector('[data-pay]');
if (pay) {
  const wage = +pay.dataset.wage, rate = +pay.dataset.rate, rows = [...pay.querySelectorAll('li')].map(el => ({ el, name: el.dataset.name, price: +el.dataset.price, n: 0 })), fill = pay.querySelector('.purse i'), left = pay.querySelector('.left');
  const draw = () => { const rest = wage - rows.reduce((s, r) => s + r.n * r.price, 0), any = rows.some(r => r.n); fill.style.width = `${Math.max(0, rest / wage * 100)}%`; left.innerHTML = !any ? `<b>${wage} million rials</b> for the month` : rest < Math.min(...rows.map(r => r.price)) ? '<b>Nothing left.</b> Rent, medicine and the bus are not paid yet.' : `<b>${rest.toFixed(rest < 10 ? 1 : 0)} million rials left</b>, about $${(rest / rate).toFixed(0)}`; rows.forEach(r => { r.out.textContent = r.n; r.less.disabled = !r.n; r.more.disabled = r.price > rest + 1e-9; }); };
  rows.forEach(r => { const q = r.el.querySelector('.qty'), b = (t, l, d) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.setAttribute('aria-label', `${l} ${r.name}`); x.addEventListener('click', () => { r.n += d; draw(); }); return x; }; r.out = document.createElement('output'); r.less = b('−', 'One less', -1); r.more = b('+', 'Buy', 1); q.replaceChildren(r.less, r.out, r.more); }); draw();
}

// Diplomacy: pick a position in each row and see which government walks away.
const deal = document.querySelector('[data-deal]');
if (deal) {
  const table = deal.querySelector('.table'), seat = k => deal.querySelector(`[data-seat=${k}]`), rows = [...deal.querySelectorAll('fieldset')], say = deal.querySelector('[data-say]');
  const count = n => n ? `says no to ${n} of ${rows.length}` : 'has not said no';
  const judge = () => {
    const picked = rows.map(r => r.querySelector('input:checked')), no = k => picked.filter(i => i && i.dataset.no === k), ir = no('ir'), us = no('us'), done = picked.every(Boolean);
    rows.forEach((r, i) => { const p = picked[i], w = r.querySelector('.why') || r.appendChild(Object.assign(document.createElement('p'), { className: 'why' })); w.dataset.no = p ? p.dataset.no : ''; w.textContent = p && p.dataset.no ? `${p.dataset.no === 'ir' ? 'Tehran' : 'Washington'} walks. ${p.dataset.why}` : ''; });
    seat('ir').textContent = count(ir.length); seat('us').textContent = count(us.length); seat('ir').parentNode.classList.toggle('out', !!ir.length); seat('us').parentNode.classList.toggle('out', !!us.length);
    say.textContent = !done ? 'Pick one in every row.' : ir.length === rows.length ? deal.dataset.us : us.length === rows.length ? deal.dataset.ir : !ir.length && !us.length ? deal.dataset.mid : ir.length && us.length ? 'Both walk away.' : `${ir.length ? 'Tehran' : 'Washington'} walks away.`;
  };
  table.hidden = false; rows.forEach((r, i) => { r.querySelectorAll('input')[i % 2 ? 0 : 2].checked = true; }); deal.addEventListener('change', judge); judge();
}
