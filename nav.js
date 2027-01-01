// nav.js — công thức hành hải trên ellipsoid WGS84. Góc vào/ra tính bằng độ, khoảng cách bằng NM (1 NM = 1852 m).
(function (root) {
  'use strict';
  const D = Math.PI / 180, A = 6378137, F = 1 / 298.257223563, B = A * (1 - F), E2 = F * (2 - F), E = Math.sqrt(E2), NM = 1852;
  const norm360 = x => ((x % 360) + 360) % 360;
  const wrap = x => { const y = norm360(x + 180) - 180; return y === -180 && x > 0 ? 180 : y; }; // về −180…180

  // Great Circle trên ellipsoid: Vincenty inverse. Hai điểm gần đối cực không hội tụ → hình cầu, approx = true.
  // full = true: kèm các số trung gian (d) để trình bày lời giải
  function gc(la1, lo1, la2, lo2, full) {
    const L = wrap(lo2 - lo1) * D, U1 = Math.atan((1 - F) * Math.tan(la1 * D)), U2 = Math.atan((1 - F) * Math.tan(la2 * D));
    const s1 = Math.sin(U1), c1 = Math.cos(U1), s2 = Math.sin(U2), c2 = Math.cos(U2);
    let l = L, i = 0, ss, cs, sg, sa, c2a, c2m, lp;
    do {
      const sl = Math.sin(l), cl = Math.cos(l);
      ss = Math.hypot(c2 * sl, c1 * s2 - s1 * c2 * cl);
      if (ss < 1e-15 && cl > 0) return { nm: 0, c1: 0, c2: 0 };
      cs = s1 * s2 + c1 * c2 * cl; sg = Math.atan2(ss, cs);
      sa = c1 * c2 * sl / ss; c2a = 1 - sa * sa; c2m = c2a > 1e-15 ? cs - 2 * s1 * s2 / c2a : 0;
      const C = F / 16 * c2a * (4 + F * (4 - 3 * c2a));
      lp = l; l = L + (1 - C) * F * sa * (sg + C * ss * (c2m + C * cs * (2 * c2m * c2m - 1)));
    } while (Math.abs(l - lp) > 1e-12 && Math.abs(l) <= Math.PI && ++i < 200);
    if (!(Math.abs(l - lp) <= 1e-12)) { // hình cầu
      const p = la1 * D, q = la2 * D, h = Math.sin((q - p) / 2) ** 2 + Math.cos(p) * Math.cos(q) * Math.sin(L / 2) ** 2;
      return { nm: 2 * Math.asin(Math.min(1, Math.sqrt(h))) * 6371008.8 / NM, c1: norm360(Math.atan2(Math.sin(L) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(L)) / D),
        c2: norm360(Math.atan2(Math.sin(L) * Math.cos(p), -Math.sin(p) * Math.cos(q) + Math.cos(p) * Math.sin(q) * Math.cos(L)) / D), approx: true };
    }
    const u2 = c2a * (A * A - B * B) / (B * B), k = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))), b = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
    const ds = b * ss * (c2m + b / 4 * (cs * (2 * c2m * c2m - 1) - b / 6 * c2m * (4 * ss * ss - 3) * (4 * c2m * c2m - 3)));
    const sl = Math.sin(l), cl = Math.cos(l);
    const o = { nm: B * k * (sg - ds) / NM, c1: norm360(Math.atan2(c2 * sl, c1 * s2 - s1 * c2 * cl) / D), c2: norm360(Math.atan2(c1 * sl, -s1 * c2 + c1 * s2 * cl) / D) };
    if (full) o.d = { U1, U2, L, l, i: i + 1, sg, sa, c2a, c2m, u2, A: k, B: b, ds };
    return o;
  }

  // Vĩ độ tiến (meridional parts) theo radian, và ngược lại
  const LIM = 89.9;
  function mp(la) { const p = Math.max(-LIM, Math.min(LIM, la)) * D, s = E * Math.sin(p); return Math.atanh(Math.sin(p)) - E * Math.atanh(s); }
  function mpInv(q) { let p = Math.asin(Math.tanh(q)); for (let i = 0; i < 6; i++) p = Math.asin(Math.tanh(q + E * Math.atanh(E * Math.sin(p)))); return p / D; }
  // Chiều dài cung kinh tuyến từ xích đạo (m)
  function arc(la) {
    const p = la * D, n = F / (2 - F), n2 = n * n, n3 = n2 * n;
    return A / (1 + n) * ((1 + n2 / 4 + n2 * n2 / 64) * p - 1.5 * (n - n3 / 8) * Math.sin(2 * p) + 15 / 16 * (n2 - n2 * n2 / 4) * Math.sin(4 * p) - 35 / 48 * n3 * Math.sin(6 * p));
  }
  // Rhumb Line: course không đổi
  function rl(la1, lo1, la2, lo2) {
    const dl = wrap(lo2 - lo1) * D, q = mp(la2) - mp(la1), c = Math.atan2(dl, q);
    let m;
    if (Math.abs(la2 - la1) < 1e-7) { const p = (la1 + la2) / 2 * D; m = Math.abs(dl) * A * Math.cos(p) / Math.sqrt(1 - E2 * Math.sin(p) ** 2); } // cùng vĩ độ
    else m = Math.abs((arc(la2) - arc(la1)) / Math.cos(c));
    return { nm: m / NM, c: m ? norm360(c / D) : 0 };
  }
  // Giữ course c (so với đáy) với speed v (so với nước), set s (hướng dạt tới), drift d, leeway lee (độ), gió thổi từ hướng w.
  // a: góc bù dòng, trk: hướng đi trong nước, hdg: hướng lái (true). Trả về null khi dòng quá mạnh, không giữ được course.
  // Leeway chỉ đổi hướng lái: lái về phía gió đúng bằng leeway, không trừ vào speed.
  function drift(c, v, s, d, lee, w) {
    const th = (s - c) * D, k = d * Math.sin(th) / v; if (Math.abs(k) >= 1) return null;
    const a = Math.asin(k), sog = v * Math.cos(a) + d * Math.cos(th); if (sog < 0.05) return null;
    const trk = norm360(c - a / D), x = Math.sin((w - trk) * D), side = lee && Math.abs(x) > 1e-9 ? Math.sign(x) : 0; // 1: gió từ mạn phải, −1: mạn trái
    return { a: a / D, trk, side, hdg: norm360(trk + side * lee), sog };
  }
  // Điểm ở tỉ lệ t trên cung GC (hình cầu, chỉ để vẽ và chia nhỏ)
  function gcPoint(la1, lo1, la2, lo2, t) {
    const v = (a, o) => [Math.cos(a * D) * Math.cos(o * D), Math.cos(a * D) * Math.sin(o * D), Math.sin(a * D)];
    const p = v(la1, lo1), q = v(la2, lo2), w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
    if (w < 1e-9) return [la1, lo1];
    const a = Math.sin((1 - t) * w) / Math.sin(w), b = Math.sin(t * w) / Math.sin(w), r = [0, 1, 2].map(i => a * p[i] + b * q[i]);
    return [Math.atan2(r[2], Math.hypot(r[0], r[1])) / D, Math.atan2(r[1], r[0]) / D];
  }
  // 10.7553, 'N','S' → 10°45.3′N
  function dm(v, ps, ng) {
    let t = Math.round(Math.abs(v) * 600); const d = Math.floor(t / 600), m = (t - d * 600) / 10;
    return `${String(d).padStart(ps === 'E' ? 3 : 2, '0')}°${m.toFixed(1).padStart(4, '0')}′${v < 0 && t ? ng : ps}`;
  }
  const pos = (la, lo) => dm(la, 'N', 'S') + ' ' + dm(wrap(lo), 'E', 'W');

  // Múi giờ: 'Asia/Tokyo' (IANA) hoặc số giờ lệch UTC (7, -3.5). Trả về số phút lệch UTC tại thời điểm ms.
  const fmt = {};
  function tzOffset(tz, ms) {
    if (typeof tz === 'number') return tz * 60;
    const f = fmt[tz] || (fmt[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
    const o = {}; for (const p of f.formatToParts(ms)) o[p.type] = +p.value;
    return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - Math.floor(ms / 1000) * 1000) / 60000);
  }
  // Giờ địa phương (ghi như UTC) → thời điểm UTC; thử lại một lần cho lúc đổi giờ mùa hè
  function fromLocal(localMs, tz) { let u = localMs - tzOffset(tz, localMs) * 60000; return localMs - tzOffset(tz, u) * 60000; }
  const zoneOf = lo => Math.round(wrap(lo) / 15);

  root.Nav = { gc, rl, mp, mpInv, gcPoint, drift, dm, pos, wrap, norm360, tzOffset, fromLocal, zoneOf, arc, E2, D };
  if (typeof module !== 'undefined') module.exports = root.Nav;
})(typeof globalThis !== 'undefined' ? globalThis : this);
