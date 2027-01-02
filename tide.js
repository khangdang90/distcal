// tide.js — dự báo thủy triều, dòng triều từ tide-data.js (chỉ nạp khi mở tab Thủy triều). Giờ tính bằng ms UTC.
(function (root) {
  'use strict';
  const DAY = 864e5, D = () => root.TIDE, cos01 = x => (1 - Math.cos(Math.PI * x)) / 2;
  const main = s => typeof s[8] === 'number' ? D().S[s[8]] : s;
  const model = (m, offset) => { const h = []; for (let i = 0; i < m[8].length; i += 3) h.push({ name: D().N[m[8][i]], amplitude: m[8][i + 1] / 1e4, phase: m[8][i + 2] / 10 }); return D().lib.createTidePredictor(h, { offset }); };
  // Các trạm gần (lat, lon) nhất: k = 0 thủy triều, 1 dòng triều
  function nearest(lat, lon, k, max, n) {
    return D().S.map((s, i) => ({ i, s, d: s[5] === k && Math.abs(s[2] - lat) < max / 60 + .1 ? root.Nav.rl(lat, lon, s[2], s[3]).nm : Infinity })).filter(x => x.d <= max).sort((a, b) => a.d - b.d).slice(0, n);
  }
  // Sự kiện trong [from, to): {t, v, k}. k = HW, LW (v: m) hoặc SLACK, FLOOD, EBB (v: kn, lên > 0). at(t): độ cao hoặc tốc độ lúc t
  // Tính rộng thêm hai bên vì trạm phụ dời giờ so với trạm chính (nhiều nhất khoảng 12 h)
  function predict(i, from, to) {
    const s = D().S[i], m = main(s), o = s[10], a = new Date(from - 1.5 * DAY), b = new Date(to + 1.5 * DAY); let ev, at;
    if (!s[5]) {
      const p = model(m, m[9] ? m[9][1] : 0), offsets = o ? { time: { high: o[0], low: o[1] }, height: { high: o[2], low: o[3], type: o[4] ? 'ratio' : 'fixed' } } : undefined;
      ev = p.getExtremesPrediction({ start: a, end: b, offsets }).map(e => ({ t: +e.time, v: e.level, k: e.high ? 'HW' : 'LW' }))
        .reduce((l, e) => { const q = l[l.length - 1]; if (!q || q.k !== e.k) l.push(e); else if (e.k === 'HW' ? e.v > q.v : e.v < q.v) l[l.length - 1] = e; return l; }, []); // thư viện bỏ gợn nhỏ dưới 1 cm nhưng có khi chừa lại một nửa: hai LW liền nhau thì giữ LW thấp hơn, hai HW thì giữ HW cao hơn
      if (!o) at = t => p.getWaterLevelAtTime({ time: new Date(t) }).level;
    } else {
      const l = model(m, m[9] ? m[9][2] || 0 : 0).getTimelinePrediction({ start: a, end: b, timeFidelity: 300 }).map(e => ({ t: +e.time, v: e.level })); ev = [];
      // o = phút dời của [slack trước flood, max flood, slack trước ebb, max ebb], rồi tỷ số tốc độ flood, ebb
      const add = (t, v, k, j) => ev.push({ t: t + (o ? o[j] * 6e4 : 0), v: v * (o && v ? o[v > 0 ? 4 : 5] : 1), k });
      for (let j = 1; j < l.length - 1; j++) {
        const x = l[j - 1].v, y = l[j].v, z = l[j + 1].v;
        if (x <= 0 && y > 0 || x >= 0 && y < 0) add(l[j - 1].t + 3e5 * x / (x - y), 0, 'SLACK', y > 0 ? 0 : 2);
        if (y > 0 && y >= x && y > z) add(l[j].t, y, 'FLOOD', 1); if (y < 0 && y <= x && y < z) add(l[j].t, y, 'EBB', 3);
      }
      if (!o) at = t => { const j = Math.max(0, Math.min(l.length - 2, Math.floor((t - l[0].t) / 3e5))); return l[j].v + (l[j + 1].v - l[j].v) * (t - l[j].t) / 3e5; };
    }
    ev.sort((x, y) => x.t - y.t); const all = ev;
    if (!at) at = t => { const j = all.findIndex(e => e.t > t); if (j < 1) return NaN; const x = all[j - 1], y = all[j]; return x.v + (y.v - x.v) * cos01((t - x.t) / (y.t - x.t)); }; // trạm phụ: đường cong cosin giữa hai sự kiện
    return { ev: all.filter(e => e.t >= from && e.t < to), at, datum: s[5] ? '' : s[9] && typeof s[9] === 'string' ? s[9] : m[9] ? m[9][0] : 'MSL', dir: s[5] ? s[9] || m[9] || null : null };
  }
  root.Tide = { nearest, predict };
  if (typeof module !== 'undefined') module.exports = root.Tide;
})(typeof globalThis !== 'undefined' ? globalThis : this);
