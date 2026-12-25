// Search: pages, passages, events, machines and the think tank library, all in the reader's browser.
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’‘`]/g, ''), esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const base = new URL('../data/', import.meta.url), get = f => fetch(new URL(f, base)).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const box = document.createElement('dialog'); box.className = 'finder'; box.setAttribute('aria-label', 'Search the report');
box.innerHTML = `<form method="dialog"><svg viewBox="0 0 17 17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="7" cy="7" r="5.2"/><path d="M11 11l4.4 4.4" stroke-linecap="round"/></svg><input type="search" placeholder="Search people, places, events" autocomplete="off" spellcheck="false" aria-label="Search" aria-controls="found"><button aria-label="Close search">Close</button></form><div id="found" class="found" role="listbox" aria-label="Results"></div><p class="sr" role="status"></p>`;
document.body.append(box);
const input = box.querySelector('input'), found = box.querySelector('.found'), say = box.querySelector('[role=status]'); let index, library, at = -1;
const NAMES = { page: 'Pages', part: 'In the report', event: 'The log', machine: 'Machines', lib: 'Think tank library' }, CAP = { page: 4, part: 6, event: 6, machine: 4, lib: 6 };

const day = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', ...(d < '2026' ? { year: 'numeric' } : {}) }) : '', who = a => { const n = String(a || '').split(/,\s*/).filter(Boolean); return n.length > 2 ? `${n[0]} and others` : n.join(' and '); };
const score = (r, words) => { let s = 0; for (const w of words) { const i = r.nt.indexOf(w); if (i >= 0) s += i === 0 || r.nt[i - 1] === ' ' ? 9 : 4; else { const j = r.nx.indexOf(w); if (j < 0) return 0; s += j === 0 || /\W/.test(r.nx[j - 1]) ? 2.5 : 1; } } return s; };
const mark = (t, words) => { const n = norm(t); if (n.length !== t.length) return esc(t); const on = new Uint8Array(t.length); words.forEach(w => { for (let i = n.indexOf(w); i >= 0; i = n.indexOf(w, i + 1)) on.fill(1, i, i + w.length); }); let h = '', o = 0; for (let i = 0; i < t.length; i++) { if (on[i] !== o) { h += on[i] ? '<mark>' : '</mark>'; o = on[i]; } h += esc(t[i]); } return h + (o ? '</mark>' : ''); };
const snip = (t, words) => { if (t.length < 150) return t; const n = norm(t), i = Math.max(0, Math.min(...words.map(w => n.indexOf(w)).filter(i => i >= 0), t.length) - 50); const a = i && i < t.length ? t.indexOf(' ', i) + 1 : 0; return (a ? '… ' : '') + t.slice(a, a + 145).replace(/\s\S*$/, '') + ' …'; };
const row = (r, words) => `<a role="option" href="${esc(r.u)}"${r.k === 'lib' ? ' target="_blank" rel="noopener"' : ''}><b>${mark(r.t, words)}</b><span>${r.m ? `<i>${esc(r.m)}</i> ` : ''}${mark(snip(r.x || '', words), words)}</span></a>`;

function draw() {
  const words = norm(input.value).split(/\s+/).filter(Boolean); at = -1;
  if (!index) return;
  if (!words.length) { found.innerHTML = `<h3>Pages</h3>${index.filter(r => r.k === 'page').map(r => row(r, [])).join('')}`; say.textContent = ''; return; }
  if (!library && words.join('').length > 2) { library = []; get('library.json').then(l => { library = l.map(r => ({ k: 'lib', t: r[1], x: r[5] || '', u: r[4], m: [who(r[2]), day(r[3])].filter(Boolean).join(', '), d: r[3], nt: norm(r[1]), nx: norm([r[5], r[2], r[0]].join(' ')) })).filter(r => r.u); draw(); }).catch(() => {}); }
  const by = {}; [...index, ...(library || [])].forEach(r => { const s = score(r, words); if (s) (by[r.k] ||= []).push([s, r]); });
  let n = 0; const html = Object.keys(NAMES).filter(k => by[k]).map(k => { const l = by[k].sort((a, b) => b[0] - a[0] || (b[1].d || '').localeCompare(a[1].d || '')); n += l.length; return `<h3>${NAMES[k]}${l.length > CAP[k] ? ` <small>best ${CAP[k]} of ${l.length}</small>` : ''}</h3>${l.slice(0, CAP[k]).map(([, r]) => row(r, words)).join('')}`; }).join('');
  found.innerHTML = html || `<p class="none">Nothing here matches “${esc(input.value)}”. Try a place, a name or a ship.</p>`; found.scrollTop = 0; say.textContent = n ? `${n} results` : 'No results';
}
const step = d => { const l = [...found.querySelectorAll('a')]; if (!l.length) return; at = (at + d + l.length) % l.length; l.forEach((a, i) => a.classList.toggle('at', i === at)); l[at].scrollIntoView({ block: 'nearest' }); };
input.addEventListener('input', draw);
input.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1); } else if (e.key === 'Enter') { e.preventDefault(); (found.querySelector('a.at') || (input.value.trim() && found.querySelector('a')))?.click(); } });
box.addEventListener('click', e => { if (e.target === box || e.target.closest('a')) box.close(); });
export async function open() {
  if (!box.open) box.showModal(); input.select();
  if (!index) { found.innerHTML = ''; try { index = (await get('search.json')).map(([k, t, x, u, m, d]) => ({ k, t, x, u, m, d, nt: norm(t), nx: norm(`${x} ${m || ''}`) })); } catch { found.innerHTML = '<p class="none">Search could not load. Check your connection and try again.</p>'; return; } }
  draw();
}
