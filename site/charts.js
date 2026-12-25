// Small charts written as plain HTML at build time, so they read without JavaScript, resize without shrinking their text and follow the theme.
const e = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])), pc = (v, m) => +(v / m * 100).toFixed(2);

const num = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
// Columns. points: [label, value, tip, {inner, lo, hi, on}]. Only the first, the highest and the last value are printed; the rest show on hover.
function cols({ points, max, ref, unit = '', cls = '', show, digits = 0 }) {
  max = max || Math.max(...points.map(p => p[1])) * 1.12; const top = points.reduce((a, p, i) => p[1] > points[a][1] ? i : a, 0), keep = new Set(show || [0, top, points.length - 1]);
  return `<ol class="cols ${cls}" style="--n:${points.length}">${ref ? `<li class="ref" style="bottom:${pc(ref[0], max)}%" aria-hidden="true"><span>${e(ref[1])}</span></li>` : ''}${points.map(([l, v, tip, o = {}], i) => `<li class="col${keep.has(i) ? ' keep' : ''}${o.on ? ' on' : ''}" tabindex="0" data-tip="${e(tip || `${l}: ${num(v, digits)}${unit}`)}"><span class="bar" style="height:${pc(v, max)}%">${o.inner != null ? `<i style="height:${pc(o.inner, v || 1)}%"></i>` : ''}</span>${o.hi != null ? `<span class="rng" style="bottom:${pc(o.lo, max)}%;height:${pc(o.hi - o.lo, max)}%"></span>` : ''}<b style="bottom:${pc(Math.max(v, o.hi || 0), max)}%" aria-hidden="true">${num(v, digits)}</b><em aria-hidden="true">${e(l)}</em><span class="vh">${e(tip || `${l}: ${num(v, digits)}${unit}`)}</span></li>`).join('')}</ol>`;
}
// Shares of a normal level. rows: {label, lo, hi, value, note, url, src, tone}
function shares({ rows, ref = 'Before the war' }) {
  return `<div class="shares"><span class="full" aria-hidden="true">${e(ref)}</span><ul>${rows.map(r => `<li${r.tone ? ` class="${r.tone}"` : ''}><h3>${e(r.label)}</h3><div class="track" aria-hidden="true"><i style="width:${r.lo}%"></i>${r.hi > r.lo ? `<i class="to" style="left:${r.lo}%;width:${r.hi - r.lo}%"></i>` : ''}</div><b>${e(r.value)}</b><p>${e(r.note)} <a href="${e(r.url)}" target="_blank" rel="noopener">${e(r.src)}</a></p></li>`).join('')}</ul></div>`;
}
// A line through dated points, drawn to scale by date. points: [iso, value]; marks: [index, text, 'l'|'r'|'t']; gap: index after which nothing is known.
function line({ points, max, from, to, marks = [], gap, ticks = [], fmt = v => v }) {
  const T = d => Date.parse(d), x = d => pc(T(d) - T(from), T(to) - T(from)), y = v => +(100 - v / max * 100).toFixed(2), seg = a => 'M' + a.map(([d, v]) => `${x(d)} ${y(v)}`).join('L');
  const nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' });
  return `<div class="line"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${gap != null ? `<path d="${seg(points.slice(0, gap + 1))}"/><path class="gap" d="${seg(points.slice(gap, gap + 2))}"/><path d="${seg(points.slice(gap + 1))}"/>` : `<path d="${seg(points)}"/>`}</svg>${points.map(([d, v]) => `<i class="pt" tabindex="0" style="left:${x(d)}%;top:${y(v)}%" data-tip="${e(`${nice(d)}: ${fmt(v)}`)}"></i>`).join('')}${marks.map(([i, t, s]) => `<b class="mk ${s || 'r'}" style="left:${x(points[i][0])}%;top:${y(points[i][1])}%">${e(t)}</b>`).join('')}${ticks.map(([d, t]) => `<span class="tk" style="left:${x(d)}%">${e(t)}</span>`).join('')}</div>`;
}
// Parts of a whole. bars: [label, percent, tone]
function stack(bars) { return `<div class="stack"><div class="parts" aria-hidden="true">${bars.map(([l, v, t]) => `<i class="${t}" style="flex:${v}" data-tip="${e(l)}: ${v}%"></i>`).join('')}</div><ul>${bars.map(([l, v, t]) => `<li class="${t}"><b>${v}%</b> ${e(l)}</li>`).join('')}</ul></div>`; }
module.exports = { cols, shares, line, stack };
