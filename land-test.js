// land-test.js — soát đường đi có cắt đất không (bờ biển 1:50m trong land.js). Lưới 1°×1° để tra nhanh.
(function (root) {
  'use strict';
  const Nav = root.Nav || require('./nav.js');
  let rings = null, X1, Y1, X2, Y2, cells, rows;
  function decode() {
    if (rings) return rings;
    const src = root.LAND || require('./land.js');
    rings = src.split('|').map(s => { const a = s.split(' '), r = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += parseInt(a[i], 36); y += parseInt(a[i + 1], 36); r[i] = x / 100; r[i + 1] = y / 100; } return r; });
    let n = 0; for (const r of rings) n += r.length / 2 - 1;
    X1 = new Float64Array(n); Y1 = new Float64Array(n); X2 = new Float64Array(n); Y2 = new Float64Array(n); cells = new Map(); rows = Array.from({ length: 182 }, () => []);
    let k = 0;
    for (const r of rings) for (let i = 0; i + 3 < r.length; i += 2, k++) {
      const a = X1[k] = r[i], b = Y1[k] = r[i + 1], c = X2[k] = r[i + 2], d = Y2[k] = r[i + 3];
      for (let y = Math.floor(Math.min(b, d)); y <= Math.floor(Math.max(b, d)); y++) {
        rows[y + 90].push(k);
        for (let x = Math.floor(Math.min(a, c)); x <= Math.floor(Math.max(a, c)); x++) { const key = (y + 90) * 400 + x + 180, v = cells.get(key); if (v) v.push(k); else cells.set(key, [k]); }
      }
    }
    return rings;
  }
  function inLand(la, lo) { // tia ngang về phía đông, đếm số lần cắt bờ
    decode(); let c = false;
    for (const k of rows[Math.floor(la) + 90] || []) if ((Y1[k] > la) !== (Y2[k] > la) && lo < X1[k] + (la - Y1[k]) / (Y2[k] - Y1[k]) * (X2[k] - X1[k])) c = !c;
    return c;
  }
  // Các khoảng [t0,t1] nằm trên đất của đoạn thẳng ngắn trong hệ kinh/vĩ độ (không qua 180°)
  function piece(a, o, b, p) {
    const ts = [], seen = new Set(), dx = p - o, dy = b - a;
    for (let y = Math.floor(Math.min(a, b)); y <= Math.floor(Math.max(a, b)); y++) for (let x = Math.floor(Math.min(o, p)); x <= Math.floor(Math.max(o, p)); x++)
      for (const k of cells.get((y + 90) * 400 + x + 180) || []) {
        if (seen.has(k)) continue; seen.add(k);
        const ex = X2[k] - X1[k], ey = Y2[k] - Y1[k], den = dx * ey - dy * ex; if (!den) continue;
        const t = ((X1[k] - o) * ey - (Y1[k] - a) * ex) / den, u = ((X1[k] - o) * dy - (Y1[k] - a) * dx) / den;
        if (t >= 0 && t < 1 && u >= 0 && u < 1) ts.push(t);
      }
    if (!ts.length) return null; // null = không cắt bờ
    ts.sort((m, n) => m - n); return ts;
  }
  // Số NM nằm trên đất của một chặng rhumb line
  function landNM(la1, lo1, la2, lo2) {
    decode();
    const d = Nav.wrap(lo2 - lo1), n = Math.max(1, Math.ceil(Math.max(Math.abs(d), Math.abs(la2 - la1)))), q1 = Nav.mp(la1), q2 = Nav.mp(la2), total = Nav.rl(la1, lo1, la2, lo2).nm;
    const ts = [0, 1]; for (let i = 1; i < n; i++) ts.push(i / n);
    for (const e of [-180, 180]) { const t = d ? (e - lo1) / d : -1; if (t > 0 && t < 1) ts.push(t); }
    ts.sort((a, b) => a - b);
    const at = t => [Math.abs(la2 - la1) < 1e-9 ? la1 : t === 0 ? la1 : t === 1 ? la2 : Nav.mpInv(q1 + (q2 - q1) * t), lo1 + d * t];
    let sum = 0, inside = null, P = at(0);
    for (let i = 1; i < ts.length; i++) {
      const R = at(ts[i]), mid = (P[1] + R[1]) / 2, sh = mid > 180 ? -360 : mid < -180 ? 360 : 0, f = (ts[i] - ts[i - 1]) * total;
      if (inside === null || sh || Math.abs(Math.abs(P[1]) - 180) < 1e-6) inside = inLand(P[0] + 1e-7, P[1] + sh + (d >= 0 ? 1e-7 : -1e-7));
      const c = piece(P[0], P[1] + sh, R[0], R[1] + sh);
      if (c) { let t0 = 0; for (const t of c) { if (inside) sum += (t - t0) * f; inside = !inside; t0 = t; } if (inside) sum += (1 - t0) * f; }
      else if (inside) sum += f;
      P = R;
    }
    return sum;
  }
  root.Land = { rings: decode, inLand, landNM };
  if (typeof module !== 'undefined') module.exports = root.Land;
})(typeof globalThis !== 'undefined' ? globalThis : this);
