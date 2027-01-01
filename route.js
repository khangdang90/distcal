// route.js — tìm đường biển trên mạng tuyến (net.js), rút gọn thành waypoint, đặt tên theo mũi đất/eo biển (marks.js)
(function (root) {
  'use strict';
  const req = f => require(f), Nav = root.Nav || req('./nav.js'), Land = root.Land && root.Land.landNM ? root.Land : req('./land-test.js');
  const CANAL = { suez: 1, panama: 1, kiel: 1, corinth: 1 }, TOL = 4; // TOL: lệch tối đa (NM) khi bỏ bớt điểm; tuyến dài cho lệch tới 12 NM để danh sách waypoint không quá dài
  // Lưới biển hở 1° (grid.js): nút số N + hàng×360 + cột; 8 hướng, chiều ngược lấy từ nút bên kia
  const DIR = [[0, 1], [1, 0], [1, 1], [1, -1], [1, 2], [2, 1], [2, -1], [1, -2]];
  // "Cổng" chắn ngang các luồng lớn, nối đất với đất: [lat, lon, lat, lon]. Mọi đoạn cắt qua cổng là đi qua luồng đó. Malacca và kênh đào đã đánh dấu sẵn trong net.js
  const SG = {
    sunda: [-6.1, 106.15, -5.7, 105.6], lombok: [-8.4, 115.5, -8.45, 116.25], ombai: [-8.3, 124.7, -9.2, 124.5], makassar: [-1, 117, -1, 120], torres: [-11, 142.5, -8.8, 142.8],
    taiwan: [24.9, 118.7, 24, 120.8], tsugaru: [41.3, 140.9, 41.9, 140.7], bass: [-38.9, 146.35, -41.3, 146.5], mozambique: [-15, 40.5, -16.5, 44.8],
    florida: [25.8, -80.5, 22.9, -81.5], windward: [20.2, -74.9, 19.8, -73.2], mona: [18.5, -68.7, 18.2, -66.9],
    small1: [-8.2, 114.25, -8.25, 114.65], small2: [-8.6, 116.5, -8.7, 117.1], small3: [-8.6, 118.9, -8.6, 120.2], small4: [-8.35, 122.9, -8.3, 124.5], small5: [-4.3, 103.4, -2, 103.4] }; // small: Bali, Alas, Sape, Flores–Alor, eo nhỏ, tàu lớn đi Lombok; small5: chuỗi sông trong mạng gốc chạy xuyên đảo Sumatra. Luôn chặn, riêng Alas và Sape mở khi một đầu chặng ở gần (LOCAL)
  const SMALL = ['small1', 'small2', 'small3', 'small4', 'small5'], LOCAL = ['small2', 'small3'], NEAR = 150; // NEAR: NM từ giữa eo
  const side = (p, a, b, c, d) => (d - b) * (p.lat - a) - (c - a) * (p.lon - b);
  const gateOf = (p, q) => { for (const k in SG) { const [a, b, c, d] = SG[k]; if (Math.abs(p.lon - b) > 20 || Math.abs(q.lon - b) > 20) continue; if (side(p, a, b, c, d) * side(q, a, b, c, d) <= 0 && side({ lat: a, lon: b }, p.lat, p.lon, q.lat, q.lon) * side({ lat: c, lon: d }, p.lat, p.lon, q.lat, q.lon) <= 0) return k; } return ''; };
  let shut; // đoạn của mạng và lưới cắt qua cổng → tên luồng
  const pair = (i, j) => Math.min(i, j) * 1e6 + Math.max(i, j);
  function loadGates() {
    shut = new Map(); const put = (i, j) => { const k = gateOf(P(i), P(j)); if (k) shut.set(pair(i, j), k); };
    for (let e = 0; e < to.length; e += 2) put(to[e], to[e + 1]);
    for (const [j, l] of back) for (const i of l) put(i, j);
    for (const k in SG) { const [a, b, c, d] = SG[k]; for (let y = Math.floor(Math.min(a, c)) - 2; y <= Math.max(a, c) + 2; y++) for (let x = Math.floor(Math.min(b, d)) - 2; x <= Math.max(b, d) + 2; x++) { const Y = y - G.la0; if (Y < 0 || Y >= G.rows) continue; const i = N + Y * 360 + (x + 540) % 360; for (let q = 0; q < 8; q++) if (G.dirs[i - N] >> q & 1) put(i, N + (Y + DIR[q][0]) * 360 + (x + 540 + DIR[q][1]) % 360); } }
  }
  let X, N, head, next, to, wt, river, passOf, at, G, gw, back;
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
  function loadGrid() {
    const g = root.GRID || req('./grid.js'); G = { la0: g.la0, rows: g.rows, dirs: bytes(g.dirs), con: bytes(g.con), clear: bytes(g.clear) };
    gw = []; for (let y = 0; y < G.rows; y++) gw.push(DIR.map(d => Nav.rl(g.la0 + y, 0, g.la0 + y + d[0], d[1]).nm));
    back = new Map(); // nút lưới → các nút mạng nối vào
    for (let i = 0; i < N; i++) { const m = G.con[i >> 1] >> (i & 1 ? 4 : 0) & 15; if (!m) continue; for (let k = 0; k < 4; k++) if (m >> k & 1) { const j = corner(i, k); if (!back.has(j)) back.set(j, []); back.get(j).push(i); } }
  }
  const corner = (i, k) => N + (Math.floor(X[2 * i + 1]) + (k >> 1) - G.la0) * 360 + (Math.floor(X[2 * i]) + (k & 1) + 540) % 360;
  const isClear = (la, lo) => { const y = Math.floor(la) + 90, x = Math.floor(Nav.wrap(lo) + 180) % 360; return !!(G.clear[(y * 360 + x) >> 3] >> (x & 7) & 1); };
  function load() {
    if (X) return;
    const net = root.NET || req('./net.js'), a = net.n.split(' '), e = net.e.split(' '), m = e.length / 2;
    N = a.length / 2; X = new Float64Array(N * 2); at = new Map(); let x = 0, y = 0;
    for (let i = 0; i < N; i++) { x += parseInt(a[2 * i], 36); y += parseInt(a[2 * i + 1], 36); X[2 * i] = x / 1000; X[2 * i + 1] = y / 1000; at.set(x + '_' + y, i); }
    head = new Int32Array(N).fill(-1); next = new Int32Array(2 * m); to = new Int32Array(2 * m); wt = new Float64Array(m); river = new Uint8Array(m); passOf = {};
    let r = 0; if (net.r) for (const s of net.r.split(' ')) river[r += parseInt(s, 36)] = 1;
    for (const p in net.pass) for (const i of net.pass[p]) passOf[i] = p;
    let p = 0;
    for (let i = 0; i < m; i++) {
      const s = p += parseInt(e[2 * i], 36), t = s + parseInt(e[2 * i + 1], 36);
      wt[i] = Nav.rl(X[2 * s + 1], X[2 * s], X[2 * t + 1], X[2 * t]).nm * (river[i] && !CANAL[passOf[i]] ? 6 : 1); // sông/kênh nhỏ: chỉ dùng khi không còn đường khác
      to[2 * i] = t; next[2 * i] = head[s]; head[s] = 2 * i; to[2 * i + 1] = s; next[2 * i + 1] = head[t]; head[t] = 2 * i + 1;
    }
  }
  const nm = (a, b) => Nav.rl(a.lat, a.lon, b.lat, b.lon).nm, land = (a, b) => Land.landNM(a.lat, a.lon, b.lat, b.lon);
  const P = i => i < N ? { lat: X[2 * i + 1], lon: X[2 * i] } : { lat: G.la0 + Math.floor((i - N) / 360), lon: (i - N) % 360 - 180 };

  // Nối một điểm vào mạng: [[nút, NM], …]. Cảng có sẵn nằm ngay trên mạng; điểm khác lấy nút gần nhất theo 8 hướng, đoạn nối không cắt đất.
  function links(p) {
    const key = Math.round(Nav.wrap(p.lon) * 1000) + '_' + Math.round(p.lat * 1000);
    if (at.has(key)) return [[at.get(key), 0]];
    const c = Math.cos(p.lat * Nav.D), all = [];
    for (let i = 0; i < N; i++) { const dy = X[2 * i + 1] - p.lat, dx = Nav.wrap(X[2 * i] - p.lon) * c; all.push([dx * dx + dy * dy, i, dx, dy]); }
    all.sort((a, b) => a[0] - b[0]);
    const pick = limit => { const sect = {}, o = []; for (const [, i, dx, dy] of all.slice(0, 400)) { const s = Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4)) % 8; if ((sect[s] || 0) >= 2) continue; if (land(p, P(i)) > limit) continue; sect[s] = (sect[s] || 0) + 1; o.push([i, nm(p, P(i))]); } return o; };
    for (const limit of [0, 3, 10]) { const o = pick(limit); if (o.length) return o.map(v => [v[0], v[1] + limit * 3]); } // cảng trong vịnh nhỏ: bờ 1:50m thô nên cho phép dính đất tới 10 NM
    return [];
  }
  // Dijkstra có dẫn hướng (A*): cộng khoảng cách chim bay tới đích để đỡ phải dò cả thế giới
  function dijkstra(from, goal, avoid, dest) {
    const T = N + G.rows * 360, D = Nav.D, sa = Math.sin(dest.lat * D), ca = Math.cos(dest.lat * D), H = new Float64Array(T).fill(-1);
    const hh = i => { if (H[i] >= 0) return H[i]; const la = i < N ? X[2 * i + 1] : G.la0 + Math.floor((i - N) / 360), lo = i < N ? X[2 * i] : (i - N) % 360 - 180; return H[i] = Math.acos(Math.max(-1, Math.min(1, sa * Math.sin(la * D) + ca * Math.cos(la * D) * Math.cos((lo - dest.lon) * D)))) * 3437.75 * .994; };
    const d = new Float64Array(T).fill(Infinity), prev = new Int32Array(T).fill(-1), via = new Int32Array(T).fill(-1), done = new Uint8Array(T), h = [], end = new Map(goal);
    const push = (k, v) => { let i = h.length; h.push(0); while (i) { const j = (i - 1) >> 1; if (h[j][0] <= k) break; h[i] = h[j]; i = j; } h[i] = [k, v]; };
    const pop = () => { const t = h[0], e = h.pop(), n = h.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= e[0]) break; h[i] = h[c]; i = c; } h[i] = e; } return t; };
    for (const [i, w] of from) { d[i] = w; push(w + hh(i), i); }
    let best = Infinity, bi = -1;
    while (h.length) {
      const [f, i] = pop(); if (f >= best) break; if (done[i]) continue; done[i] = 1; const k = d[i];
      const go = (j, v, q) => { if (!done[j] && v < d[j] && !avoid.has(shut.get(pair(i, j)))) { d[j] = v; prev[j] = i; via[j] = q; push(v + hh(j), j); } };
      if (end.has(i) && k + end.get(i) < best) { best = k + end.get(i); bi = i; }
      if (i < N) {
        for (let e = head[i]; e >= 0; e = next[e]) { const q = e >> 1; if (!(passOf[q] && avoid.has(passOf[q]))) go(to[e], k + wt[q], q); }
        const m = G.con[i >> 1] >> (i & 1 ? 4 : 0) & 15; if (m) for (let c = 0; c < 4; c++) if (m >> c & 1) { const j = corner(i, c); go(j, k + nm(P(i), P(j)), -1); }
      } else {
        const y = Math.floor((i - N) / 360), x = (i - N) % 360, b = G.dirs[i - N];
        for (let c = 0; c < 8; c++) { const [dy, dx] = DIR[c]; if (b >> c & 1) go(N + (y + dy) * 360 + (x + dx + 360) % 360, k + gw[y][c], -1);
          const Y = y - dy, Q = (x - dx + 360) % 360; if (Y >= 0 && G.dirs[Y * 360 + Q] >> c & 1) go(N + Y * 360 + Q, k + gw[Y][c], -1); }
        for (const j of back.get(i) || []) go(j, k + nm(P(i), P(j)), -1);
      }
    }
    if (bi < 0) return null;
    const path = [], passes = [], riv = []; for (let i = bi; i >= 0; i = prev[i]) { path.push(i); if (via[i] >= 0) { if (passOf[via[i]]) passes.push(passOf[via[i]]); riv.push(river[via[i]] && !CANAL[passOf[via[i]]] ? 1 : 0); } }
    return { path: path.reverse().map(P), passes: passes.reverse(), river: riv.reverse(), cost: best };
  }
  // Khoảng lệch (NM) của p so với chặng rhumb line a→b, đo trên Mercator
  function off(p, a, b) {
    const k = 3437.75 * Math.cos(p.lat * Nav.D), q = z => Nav.mp(z.lat), ax = 0, ay = 0, bx = Nav.wrap(b.lon - a.lon) * Nav.D, by = q(b) - q(a), px = Nav.wrap(p.lon - a.lon) * Nav.D, py = q(p) - q(a), L = bx * bx + by * by;
    const t = L ? Math.max(0, Math.min(1, (px * bx + py * by) / L)) : 0; return Math.hypot(px - ax - t * bx, py - ay - t * by) * k;
  }
  // Khung quanh Suez, Panama Canal: giữ sát trục kênh (1 NM), và để ghi tên waypoint
  const canalAt = p => { const lo = Nav.wrap(p.lon); return p.lat > 29.93 && p.lat < 31.27 && lo > 32.25 && lo < 32.65 ? 'Suez Canal' : p.lat > 8.9 && p.lat < 9.38 && lo > -80 && lo < -79.5 ? 'Panama Canal' : ''; };
  // Bỏ bớt điểm: mỗi lần đi thẳng xa nhất mà không lệch quá TOL và không cắt thêm đất
  function thin(p, tol) {
    const o = [p[0]], l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + land(p[i - 1], p[i]));
    for (let i = 0; i < p.length - 1;) {
      let j = i + 1;
      for (let k = i + 2; k < p.length; k++) { let m = 0; for (let t = i + 1; t < k && m <= tol; t++) m = Math.max(m, off(p[t], p[i], p[k]) * (canalAt(p[t]) ? tol : 1)); if (m > tol) { if (k > i + 6 && m > 4 * tol) break; continue; } if (land(p[i], p[k]) <= l[k] - l[i] + 1e-6) j = k; if (k - i > 160) break; }
      o.push(p[j]); i = j;
    }
    return o;
  }
  // Ngoài biển hở mạng hơi gấp khúc: thay bằng great circle khi cả cung nằm trong các ô 1° trống (không đất, đảo, rạn), không lên vĩ độ cao hơn đường cũ quá 8°.
  const isOpen = q => Math.abs(q.lat) < 62 && isClear(q.lat, q.lon);
  function ocean(p) {
    const ok = p.map(isOpen), o = [p[0]];
    for (let i = 0; i < p.length - 1;) {
      let e = i; if (ok[i]) while (e + 1 < p.length && ok[e + 1]) e++;
      let done = false, top = 0, low = -45; for (let t = i; t <= e; t++) { top = Math.max(top, Math.abs(p[t].lat)); low = Math.min(low, p[t].lat); } // phía nam không xuống quá 45°S (băng trôi) trừ khi tuyến có sẵn đã đi thấp hơn
      for (let j = e; j > i + 1 && !done; j -= Math.max(1, (j - i) >> 3)) {
        const n = Math.ceil(nm(p[i], p[j]) / 10), g = []; let good = true;
        for (let k = 1; k < n && good; k++) { const v = Nav.gcPoint(p[i].lat, p[i].lon, p[j].lat, p[j].lon, k / n), q = { lat: v[0], lon: v[1] }; if (Math.abs(q.lat) > top + 8 || q.lat < low || !isOpen(q)) good = false; else if (k % 30 === 0 && n - k > 12) g.push(q); } // điểm cách nhau khoảng 300 NM
        if (good) { o.push(...g, p[j]); i = j; done = true; }
      }
      if (!done) o.push(p[++i]);
    }
    return o;
  }
  // Một đoạn giữa hai điểm người dùng chọn. Luôn tính theo một chiều cố định để đi và về ra cùng số NM.
  function sea(a, b, avoid) {
    if (a.lat > b.lat || (a.lat === b.lat && a.lon > b.lon)) { const r = sea1(b, a, avoid); if (r.pts) { r.pts.reverse(); r.passes.reverse(); } return r; }
    return sea1(a, b, avoid);
  }
  function sea1(a, b, avoid) {
    load(); if (!G) { loadGrid(); loadGates(); }
    const d = nm(a, b); if (d < 0.05) return { pts: [a, b], passes: [], river: 0 };
    const clean = land(a, b) === 0 && d < (a.user || b.user ? 400 : 40), la = links(a), lb = links(b);
    if (!la.length || !lb.length) return { fail: 'link', who: la.length ? b : a };
    avoid = new Set(avoid); for (const k of LOCAL) { const g = SG[k], m = { lat: (g[0] + g[2]) / 2, lon: (g[1] + g[3]) / 2 }; if (nm(a, m) < NEAR || nm(b, m) < NEAR) avoid.delete(k); }
    const r = dijkstra(la, lb, avoid, b);
    if (clean && (!r || d <= r.cost)) return { pts: [a, b], passes: [], river: 0 };
    if (!r) return { fail: 'path' };
    let p = r.path; if (nm(a, p[0]) > .05) p = [a, ...p]; else p[0] = a; if (nm(b, p[p.length - 1]) > .05) p = [...p, b]; else p[p.length - 1] = b;
    return { pts: thin(ocean(p), Math.max(TOL, Math.min(12, d / 500))), passes: [...new Set(r.passes.concat(p.map((q, i) => i ? gateOf(p[i - 1], q) : '').filter(Boolean)))], river: r.river.reduce((x, y) => x + y, 0) };
  }
  // Điểm trên mạng biển gần một cảng giữa (để đi ngang qua, không vào cảng)
  function offing(p) {
    load(); let b = null, bd = Infinity; const c = Math.cos(p.lat * Nav.D);
    for (let i = 0; i < N; i++) { const dy = X[2 * i + 1] - p.lat, dx = Nav.wrap(X[2 * i] - p.lon) * c, d = Math.hypot(dx, dy); if (d >= bd || d * 60 < 4) continue; let deg = 0, riv = 0; for (let e = head[i]; e >= 0; e = next[e]) { deg++; if (river[e >> 1]) riv = 1; } if (deg < 3 || riv) continue; bd = d; b = i; }
    return b === null ? p : P(b);
  }

  /* points: [{lat, lon, name, kind:'port'|'guide'|'via', user, direct}] — direct ở điểm i: đi thẳng từ i tới i+1.
     → { pts:[{lat,lon,name,kind,src,nm,c,cum,bad}], total, passes, river } hoặc { fail, who } */
  function plan(points, avoid) {
    avoid = new Set([...(avoid || []), ...SMALL]);
    const ps = points.map((p, i) => p.kind === 'guide' ? Object.assign({}, p, offing(p), { src: i }) : Object.assign({}, p, { src: i }));
    const out = [Object.assign({}, ps[0])], passes = []; let riv = 0;
    for (let i = 0; i + 1 < ps.length; i++) {
      if (ps[i].direct) { out.push(Object.assign({}, ps[i + 1])); continue; }
      const r = sea(ps[i], ps[i + 1], avoid); if (r.fail) return { fail: r.fail, who: r.who && r.who.src };
      for (const q of r.pts.slice(1, -1)) out.push({ lat: q.lat, lon: q.lon, kind: 'wp', src: -1 });
      out.push(Object.assign({}, ps[i + 1])); passes.push(...r.passes); riv += r.river;
    }
    let cum = 0;
    out.forEach((p, i) => { p.cum = cum; if (i + 1 < out.length) { const q = out[i + 1], r = Nav.rl(p.lat, p.lon, q.lat, q.lon); p.nm = r.nm; p.c = r.c; cum += r.nm; p.bad = p.src >= 0 && !!ps[p.src].direct && land(p, q) > .3; } });
    return { pts: out, total: cum, passes: [...new Set(passes)], river: riv };
  }

  /* ---------- Đặt tên ---------- */
  const inPoly = (r, la, lo) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > la) !== (r[j + 1] > la) && lo < (r[j] - r[i]) * (la - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
  const C8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], RANGE = 30;
  function straitAt(la, lo) { const M = root.MARKS || req('./marks.js'); for (const [n, r] of M.poly) if (inPoly(r, la, Nav.wrap(lo))) return n; return ''; }
  // → {name, nm, dir, type} hoặc null. Ưu tiên: eo biển → mũi đất → đảo, hải đăng
  function nameAt(p) {
    const canal = canalAt(p); if (canal) return { name: canal, nm: 0, dir: '', type: 's' };
    const M = root.MARKS || req('./marks.js'), best = {};
    for (const m of M.m) { const dy = Math.abs(m[2] - p.lat); if (dy > 1.01) continue; const dx = Math.abs(Nav.wrap(m[3] - p.lon)) * Math.cos(p.lat * Nav.D); if (dx > 1.01) continue; const d = Nav.rl(m[2], m[3], p.lat, p.lon), k = m[0]; if (d.nm <= (k === 's' ? 8 : k === 'c' ? 60 : RANGE) && !(best[k] && best[k].nm <= d.nm) && Land.landNM(p.lat, p.lon, m[2], m[3]) < 2) best[k] = { name: m[1], nm: d.nm, dir: C8[Math.round(d.c / 45) % 8], type: k }; }
    const s = best.s || (n => n ? { name: n, nm: 0, dir: '', type: 's' } : null)(straitAt(p.lat, p.lon)); if (s) return s;
    const far = best.c && best.c.nm > RANGE; // mũi đất cách 30–60 NM chỉ dùng khi gần đó không có gì khác
    return (!far && best.c) || (best.i && best.l ? (best.i.nm <= best.l.nm ? best.i : best.l) : best.i || best.l) || best.c || null;
  }
  // Các kênh, eo biển tuyến đi qua, theo thứ tự. Kênh đào lấy từ nhãn mạng tuyến (plan().passes); GATE: [tên, lat, lon, cách tối đa (độ)], toạ độ gần đúng
  const PASS = { small2: ['Alas Strait', -8.641, 116.698], small3: ['Sape Strait', -8.65, 119.3], suez: ['Suez Canal', 30.5, 32.35], panama: ['Panama Canal', 9.1, -79.7], kiel: ['Kiel Canal', 54.2, 9.6], corinth: ['Corinth Canal', 37.93, 22.98] };
  const GATE = [['Strait of Gibraltar', 35.95, -5.5, .25], ['Dover Strait', 51, 1.45, .3], ['Strait of Hormuz', 26.5, 56.5, .4], ['Sunda Strait', -5.95, 105.75, .25], ['Lombok Strait', -8.6, 115.8, .3], ['Ombai Strait', -8.75, 124.6, .35], ['Windward Passage', 20, -74, .5], ['Mona Passage', 18.35, -67.8, .5], ['Bering Strait', 65.8, -169, 1], ['Bab el Mandeb', 12.6, 43.35, .3], ['Strait of Magellan', -53.5, -70.8, .8]];
  function straits(pts, passes) {
    const o = [], ps = (passes || []).filter(p => PASS[p]).map(p => ({ n: PASS[p][0], la: PASS[p][1], lo: PASS[p][2], d: 1e9, k: 0 })); let c = 0;
    const add = n => { if (n && n !== 'Estrecho de Magellanes' && !o.some(x => x.n === n)) o.push({ n, k: c }); };
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(a.nm / 8)), q1 = Nav.mp(a.lat), q2 = Nav.mp(b.lat), d = Nav.wrap(b.lon - a.lon);
      for (let k = 0; k <= n; k++, c++) { const la = Nav.mpInv(q1 + (q2 - q1) * k / n), lo = a.lon + d * k / n; add(straitAt(la, lo));
        for (const g of GATE) if (Math.hypot(la - g[1], Nav.wrap(lo - g[2]) * Math.cos(la * Nav.D)) < g[3]) add(g[0]);
        for (const p of ps) { const e = Math.hypot(la - p.la, Nav.wrap(lo - p.lo)); if (e < p.d) { p.d = e; p.k = c; } } } }
    return o.concat(ps).sort((x, y) => x.k - y.k).map(x => x.n);
  }
  root.Route = { DIR, plan, nameAt, straits, offing, nodes: () => { load(); return X; }, load };
  if (typeof module !== 'undefined') module.exports = root.Route;
})(typeof globalThis !== 'undefined' ? globalThis : this);
