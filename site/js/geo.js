// Shared map maths. One unit is one degree of longitude; north is -z; height is +y.
const D = Math.PI / 180;
export const merc = lat => Math.log(Math.tan(Math.PI / 4 + (lat * D) / 2)) / D;
const M0 = merc(27);
export const X = lon => lon - 48;
export const Z = lat => -(merc(lat) - M0);
export const kmPerUnit = lat => 111.32 * Math.cos(lat * D);
export const BOX = { theatre: [30, 10.5, 66, 41.5], strait: [52, 22.8, 60, 28.6] };

// Smooth curve through points: returns { at(t) -> [x, z, heading], length }
export function curve(pts, seg = 24) {
  const p = pts.map(([lon, lat]) => [X(lon), Z(lat)]);
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(p[p.length - 1]);
  const len = [0];
  for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  const total = len[len.length - 1];
  return {
    pts: out, length: total,
    at(t) {
      const s = Math.max(0, Math.min(1, t)) * total;
      let lo = 0, hi = len.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
      const f = (s - len[lo]) / (len[hi] - len[lo] || 1), a = out[lo], b = out[hi];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])];
    }
  };
}
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// A small repeatable random generator, so illustrative ships always sit in the same places.
export function seeded(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
