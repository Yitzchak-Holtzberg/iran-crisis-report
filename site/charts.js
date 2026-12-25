// Small charts written as plain HTML at build time, so they read without JavaScript, resize without shrinking their text and follow the theme.
const e = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])), pc = (v, m) => +(v / m * 100).toFixed(2);

// Columns. points: [label, value, tip, {inner, lo, hi, on}]. Only the first, the highest and the last value are printed; the rest show on hover.
function cols({ points, max, ref, unit = '', cls = '', show, digits = 0 }) {
  max = max || Math.max(...points.map(p => p[1])) * 1.12; const top = points.reduce((a, p, i) => p[1] > points[a][1] ? i : a, 0), keep = new Set(show || [0, top, points.length - 1]);
  return `<ol class="cols ${cls}" style="--n:${points.length}">${ref ? `<li class="ref" style="bottom:${pc(ref[0], max)}%" aria-hidden="true"><span>${e(ref[1])}</span></li>` : ''}${points.map(([l, v, tip, o = {}], i) => `<li class="col${keep.has(i) ? ' keep' : ''}${o.on ? ' on' : ''}" tabindex="0" data-tip="${e(tip || `${l}: ${v.toFixed(digits)}${unit}`)}"><span class="bar" style="height:${pc(v, max)}%">${o.inner != null ? `<i style="height:${pc(o.inner, v || 1)}%"></i>` : ''}</span>${o.hi != null ? `<span class="rng" style="bottom:${pc(o.lo, max)}%;height:${pc(o.hi - o.lo, max)}%"></span>` : ''}<b style="bottom:${pc(Math.max(v, o.hi || 0), max)}%" aria-hidden="true">${v.toFixed(digits)}</b><em aria-hidden="true">${e(l)}</em><span class="vh">${e(tip || `${l}: ${v.toFixed(digits)}${unit}`)}</span></li>`).join('')}</ol>`;
}
// Shares of a normal level. rows: {label, lo, hi, value, note, url, src, tone}
function shares({ rows, ref = 'Before the war' }) {
  return `<div class="shares"><span class="full" aria-hidden="true">${e(ref)}</span><ul>${rows.map(r => `<li${r.tone ? ` class="${r.tone}"` : ''}><h3>${e(r.label)}</h3><div class="track" aria-hidden="true"><i style="width:${r.lo}%"></i>${r.hi > r.lo ? `<i class="to" style="left:${r.lo}%;width:${r.hi - r.lo}%"></i>` : ''}</div><b>${e(r.value)}</b><p>${e(r.note)} <a href="${e(r.url)}" target="_blank" rel="noopener">${e(r.src)}</a></p></li>`).join('')}</ul></div>`;
}
module.exports = { cols, shares };
