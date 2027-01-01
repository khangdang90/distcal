// Mạng tuyến biển Eurostat SeaRoute (marnet, xuất từ marnet_plus_10km.gpkg ra JSON [[pass, [[lon,lat],…]],…]) → net.js
// Chạy: node tools/build-net.js m10km.json net.js   (cần land.js, ports.js đã tạo)
// 1) đoạn cắt đất: tìm đường vòng trên lưới nước 0.05°; không có đường vòng thì giữ, đánh dấu là sông/kênh
// 2) nối mọi cảng vào mạng bằng đường trên lưới nước
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/';
const Nav = require(R + 'nav.js'), Land = require(R + 'land-test.js'), PORTS = require(R + 'ports.js');
const [, , src, out] = process.argv, C = 20, W = 360 * C, H = 180 * C; // 20 ô mỗi độ
const say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a), t0 = Date.now();

// ---- lưới: 1 = đất. near[] = số ô tới bờ (0…3)
const mask = new Uint8Array(W * H), rings = Land.rings();
{
  const xs = Array.from({ length: H }, () => []);
  for (const r of rings) for (let i = 0; i + 3 < r.length; i += 2) {
    const a = r[i + 1], b = r[i + 3], lo = Math.min(a, b), hi = Math.max(a, b);
    for (let y = Math.max(0, Math.ceil((lo + 90) * C - .5)); y < H && (y + .5) / C - 90 < hi; y++) { const la = (y + .5) / C - 90; if (la < lo) continue; xs[y].push(r[i] + (la - a) / (b - a) * (r[i + 2] - r[i])); }
  }
  for (let y = 0; y < H; y++) { const v = xs[y].sort((p, q) => p - q); for (let i = 0; i + 1 < v.length; i += 2) for (let x = Math.max(0, Math.ceil((v[i] + 180) * C - .5)); x < W && (x + .5) / C - 180 <= v[i + 1]; x++) mask[y * W + x] = 1; }
}
const near = new Uint8Array(W * H).fill(3);
for (let y = 3; y < H - 3; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = (y + j) * W + (x + i + W) % W, d = Math.max(Math.abs(i), Math.abs(j)); if (near[k] > d) near[k] = d; }
say('lưới xong');
const cellOf = (la, lo) => Math.min(H - 1, Math.floor((la + 90) * C)) * W + Math.min(W - 1, Math.max(0, Math.floor((Nav.wrap(lo) + 180) * C)));
const laOf = k => (Math.floor(k / W) + .5) / C - 90, loOf = k => (k % W + .5) / C - 180;
const r4 = x => Math.round(x * 1000) / 1000;

class Heap { constructor() { this.a = []; } get size() { return this.a.length; }
  push(p, v) { const a = this.a; let i = a.length; a.push([p, v]); while (i) { const j = (i - 1) >> 1; if (a[j][0] <= p) break; a[i] = a[j]; i = j; } a[i] = [p, v]; }
  pop() { const a = this.a, t = a[0], e = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= e[0]) break; a[i] = a[c]; i = c; } a[i] = e; } return t; } }

// Tìm trên lưới nước từ start tới khi stop(k, chi phí) trả true. Chi phí = NM, ô sát bờ đắt hơn một chút để không bám bờ.
function search(start, maxNM, goal, h) {
  const g = new Map([[start, 0]]), from = new Map(), done = new Set(), q = new Heap(); q.push(h ? h(start) : 0, start);
  while (q.size) {
    const k = q.pop()[1]; if (done.has(k)) continue; done.add(k); const gk = g.get(k); if (gk > maxNM) break;
    if (goal(k, gk)) return { k, g: gk, from };
    const y = Math.floor(k / W), x = k % W, c = Math.max(.05, Math.cos(laOf(k) * Nav.D)); if (y < 2 || y > H - 3) continue;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const n = (y + j) * W + (x + i + W) % W; if (mask[n] || done.has(n)) continue;
      const v = gk + Math.hypot(i * c, j) * 3 * [1, 1.5, 1.15, 1][near[n]]; if (!(g.get(n) <= v)) { g.set(n, v); from.set(n, k); q.push(v + (h ? h(n) : 0), n); } }
  }
  return null;
}
const trace = (from, k) => { const p = [k]; while (from.has(k)) p.push(k = from.get(k)); return p.reverse().map(c => [loOf(c), laOf(c)]); };
function waterNear(la, lo, n) { // ô nước gần nhất trong n ô
  const k = cellOf(la, lo), y = Math.floor(k / W), x = k % W, c = Math.cos(la * Nav.D); let b = -1, bd = 1e9;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const m = (y + j) * W + (x + i + W) % W, d = Math.hypot(i * c, j); if (!mask[m] && d <= n && d < bd) { bd = d; b = m; } } return b;
}
const seg = (a, b) => Land.landNM(a[1], a[0], b[1], b[0]), nm = (a, b) => Nav.rl(a[1], a[0], b[1], b[0]).nm;
function thin(p) { // bỏ bớt điểm: đi thẳng xa nhất có thể mà không cắt đất
  const o = [p[0]]; let i = 0; while (i < p.length - 1) { let j = Math.min(p.length - 1, i + 24); while (j > i + 1 && seg(p[i], p[j]) > 0) j--; o.push(p[j]); i = j; } return o;
}

// ---- đọc mạng, chia nhỏ đoạn dài theo great circle
const nodes = [], id = new Map(), edges = new Map();
const node = (lo, la) => { lo = r4(lo); la = r4(la); if (lo <= -180) lo = 180; const k = lo + ',' + la; let i = id.get(k); if (i === undefined) { id.set(k, i = nodes.length); nodes.push([lo, la]); } return i; };
const edge = (a, b, pass, river) => { if (a === b) return; const k = a < b ? a + '_' + b : b + '_' + a, o = edges.get(k); if (!o || (o.river && !river)) edges.set(k, { a, b, pass: pass || (o && o.pass) || '', river }); };
const line = (p, pass, river) => { for (let i = 1; i < p.length; i++) edge(node(...p[i - 1]), node(...p[i]), pass, river); };
let fixed = 0, river = 0;
for (const [pass, l] of JSON.parse(fs.readFileSync(src))) for (let i = 1; i < l.length; i++) {
  const A = l[i - 1], B = l[i], n = Math.ceil(Math.max(Math.abs(A[0] - B[0]) * Math.cos(A[1] * Nav.D), Math.abs(A[1] - B[1])) / 3);
  let P = [A]; for (let k = 1; k < n; k++) { const g = Nav.gcPoint(A[1], A[0], B[1], B[0], k / n); P.push([g[1], g[0]]); } P.push(B);
  for (let k = 1; k < P.length; k++) {
    const a = P[k - 1], b = P[k], land = seg(a, b);
    if (land <= .3) { line([a, b], pass, 0); continue; }
    const d = nm(a, b), s = waterNear(a[1], a[0], 3), e = waterNear(b[1], b[0], 3); let r = null;
    if (!['suez', 'panama', 'kiel', 'corinth'].includes(pass) && s >= 0 && e >= 0) { const la = laOf(e), lo = loOf(e); r = search(s, d * 2 + 12, k => k === e, k => { const dx = Nav.wrap(loOf(k) - lo) * Math.cos(la * Nav.D), dy = laOf(k) - la; return Math.hypot(dx, dy) * 55; }); }
    if (r) { const t = thin(trace(r.from, r.k)); line([a, ...t, b], pass, 0); fixed++; } else { line([a, b], pass, 1); river++; }
  }
}
say('mạng', nodes.length, 'điểm', edges.size, 'đoạn; sửa', fixed, 'giữ dạng sông/kênh', river);

// ---- đường ven bờ còn thiếu: nối thẳng hai điểm cách nhau ≤ 100 NM nếu đường đi trên mạng dài hơn 10% và đoạn thẳng cách bờ đủ xa
const entries = []; // ô nước đầu tiên của từng cảng
function coastal(first) {
  const SKIP = [[7, 17.6, 109.8, 117.8], [20.5, 27.8, -80.5, -72], [-24, -8, 141, 153]], skip = (la, lo) => SKIP.some(b => la > b[0] && la < b[1] && lo > b[2] && lo < b[3]);
  const adj = nodes.map(() => []); for (const e of edges.values()) { const w = nm(nodes[e.a], nodes[e.b]) * (e.river ? 6 : 1); adj[e.a].push([e.b, w]); adj[e.b].push([e.a, w]); }
  const hash = new Map(), rep = [], hk = (x, y) => y * 1000 + x; // điểm đại diện cách nhau tối thiểu khoảng 9 NM
  for (const i of [...first, ...nodes.keys()]) { const [lo, la] = nodes[i], k = cellOf(la, lo); if (mask[k] || Math.abs(la) > 72 || skip(la, lo)) continue; const x = Math.floor(lo), y = Math.floor(la), c = Math.cos(la * Nav.D); let ok = true;
    for (let j = -1; j <= 1 && ok; j++) for (let t = -1; t <= 1 && ok; t++) for (const q of hash.get(hk(x + t, y + j)) || []) if (Math.hypot((nodes[q][0] - lo) * c, nodes[q][1] - la) * 60 < (i === q ? 99 : first.length && rep.length < first.length ? 3 : 9)) { ok = false; break; }
    if (ok) { if (!hash.has(hk(x, y))) hash.set(hk(x, y), []); hash.get(hk(x, y)).push(i); rep.push(i); } }
  // bờ không có cảng, không có tuyến: rải thêm điểm cách bờ khoảng 8–20 NM, cách nhau ít nhất 22 NM
  const coast = k => { const y = Math.floor(k / W), x = k % W; for (let j = -7; j <= 7; j += 7) for (let i = -7; i <= 7; i += 7) if (mask[(y + j) * W + (x + i + W) % W]) return true; return false; };
  for (let y = (90 - 56) * C; y < (90 + 66) * C; y += 3) for (let x = 0; x < W; x += 3) { const k = y * W + x; if (near[k] < 3 || !coast(k)) continue; const la = laOf(k), lo = loOf(k); if (skip(la, lo)) continue; const c = Math.cos(la * Nav.D), X = Math.floor(lo), Y = Math.floor(la); let ok = true;
    for (let j = -1; j <= 1 && ok; j++) for (let t = -1; t <= 1 && ok; t++) for (const q of hash.get(hk(X + t, Y + j)) || []) if (Math.hypot((nodes[q][0] - lo) * c, nodes[q][1] - la) * 60 < 22) { ok = false; break; }
    if (ok) { const i = node(lo, la); adj[i] = adj[i] || []; if (!hash.has(hk(X, Y))) hash.set(hk(X, Y), []); hash.get(hk(X, Y)).push(i); rep.push(i); } }
  const cand = [];
  for (const i of rep) { const [lo, la] = nodes[i], c = Math.cos(la * Nav.D), r = Math.min(5, Math.ceil(1.67 / c)); for (let j = -2; j <= 2; j++) for (let t = -r; t <= r; t++) for (const q of hash.get(hk(Math.floor(lo) + t, Math.floor(la) + j)) || []) if (q > i) { const d = Math.hypot((nodes[q][0] - lo) * c, nodes[q][1] - la) * 60; if (d < 100) cand.push([d, i, q]); } }
  cand.sort((a, b) => a[0] - b[0]);
  const dist = new Float64Array(nodes.length).fill(1e9); let add = 0, tried = 0;
  const reach = (a, b, lim) => { const q = new Heap(), seen = [a]; dist[a] = 0; q.push(0, a); let ok = false; while (q.size) { const [k, i] = q.pop(); if (k > dist[i]) continue; if (i === b) { ok = true; break; } for (const [j, w] of adj[i]) { const v = k + w; if (v <= lim && v < dist[j]) { if (dist[j] === 1e9) seen.push(j); dist[j] = v; if (v + Math.hypot((nodes[j][0] - nodes[b][0]) * Math.cos(nodes[b][1] * Nav.D), nodes[j][1] - nodes[b][1]) * 59 <= lim) q.push(v, j); } } } for (const i of seen) dist[i] = 1e9; return ok; };
  const clean = (a, b) => { const d = nm(a, b), n = Math.ceil(d / 2), dl = b[0] - a[0]; for (let k = 1; k < n; k++) { const t = k / n, far = Math.min(t, 1 - t) * d, c = near[cellOf(a[1] + (b[1] - a[1]) * t, a[0] + dl * t)]; if (c < (far > 8 ? 2 : 1)) return false; } return seg(a, b) === 0; };
  for (const [d, i, q] of cand) { const a = nodes[i], b = nodes[q]; if (!clean(a, b)) continue; tried++; if (reach(i, q, d * 1.1)) continue; edge(i, q, '', 0); const w = nm(a, b); adj[i].push([q, w]); adj[q].push([i, w]); add++; }
  say('ven bờ: đại diện', rep.length, 'cặp', cand.length, 'xét', tried, 'thêm', add);
}
coastal([]);

// ---- cảng nằm sâu trong sông mà mạng chưa có đường: thêm sông Natural Earth 1:10m chảy qua cảng đó
{
  const dir = path.dirname(src), F = JSON.parse(fs.readFileSync(path.join(dir, 'rivers.json'))).features, names = new Set(), lines = [];
  for (const f of F) { const g = f.geometry; if (!g || !f.properties.name) continue; for (const l of g.type === 'LineString' ? [g.coordinates] : g.coordinates) lines.push([f.properties.name, l]); }
  const dd = (a, lo, la) => Math.hypot((a[0] - lo) * Math.cos(la * Nav.D), a[1] - la);
  for (const p of PORTS.p) { const la = p[3], lo = p[4]; if (waterNear(la, lo, 5) >= 0 || nodes.some(q => dd(q, lo, la) < .3)) continue; let b = .25, n = ''; for (const [nm1, l] of lines) for (const q of l) if (Math.abs(q[1] - la) < b) { const d = dd(q, lo, la); if (d < b) { b = d; n = nm1; } } if (n) names.add(n); }
  let c = 0; const ends = [];
  for (const [n, l] of lines) { if (!names.has(n)) continue; const t = [l[0]]; for (const q of l) if (dd(q, ...t[t.length - 1]) > .05) t.push(q); if (t[t.length - 1] !== l[l.length - 1]) t.push(l[l.length - 1]); line(t, '', 1); ends.push(t[0], t[t.length - 1]); c++; }
  // đầu sông: nối với điểm gần nhất (khúc sông kế tiếp hoặc cửa biển)
  for (const e of ends) { const i = node(...e), near1 = []; nodes.forEach((q, j) => { if (j !== i && Math.abs(q[1] - e[1]) < .5) { const d = dd(q, ...e); if (d < .5) near1.push([d, j]); } }); near1.sort((a, b) => a[0] - b[0]); for (const [, j] of near1.slice(0, 3)) edge(i, j, '', 1); }
  say('sông thêm', c, 'khúc:', [...names].join(', '));
}

// ---- cảng → mạng
const at = new Map(); const netN = nodes.length;
const riverOnly = new Set(nodes.keys()); for (const e of edges.values()) if (!e.river) { riverOnly.delete(e.a); riverOnly.delete(e.b); }
for (let i = 0; i < netN; i++) { if (riverOnly.has(i)) continue; const k = cellOf(nodes[i][1], nodes[i][0]), m = mask[k] ? waterNear(nodes[i][1], nodes[i][0], 2) : k; if (m >= 0 && !at.has(m)) at.set(m, i); }
let far = [], dist = []; const EXTRA = fs.readFileSync(path.join(__dirname, 'ports-extra.csv'), 'utf8');
for (const p of PORTS.p) {
  const la = p[3], lo = p[4]; let s = waterNear(la, lo, 5);
  const self = node(lo, la); let n = 0;
  if (s >= 0) { let first = 0; const hits = []; search(s, 260, (k, g) => { if (first && g > first * 1.8 + 12) return true; if (at.has(k)) { if (!first) first = g || 1; hits.push([k, g]); } return hits.length >= 12; });
    // chạy lại lấy đường tới tối đa 4 điểm theo hướng khác nhau
    const use = []; for (const [k] of hits) { const c = Nav.rl(la, lo, laOf(k), loOf(k)).c; if (use.every(u => Math.abs(((c - u[1] + 540) % 360) - 180) > 50)) use.push([k, c]); if (use.length >= 4) break; }
    // lưới 0.05° có thể lọt qua dải đất mỏng: cảng bổ sung đã có đường nối sạch thì bỏ các đường nối cắt đất (cảng cũ giữ nguyên)
    const way = use.map(([k]) => { const r = search(s, 400, q => q === k); if (!r) return null; const t = thin(trace(r.from, r.k)); return { k, t, bad: t.some((q, i) => i && seg(t[i - 1], q) > 1) }; }).filter(Boolean), clean = EXTRA.includes('\n' + p[0] + ',') && way.some(w => !w.bad);
    for (const { k, t, bad } of way) { if (bad && clean) continue; const first = seg([lo, la], t[0]); if (t.length > 1 && seg([lo, la], t[1]) <= first) t.shift();
      const e = nodes[at.get(k)]; entries.push(node(...t[0])); edge(self, node(...t[0]), '', first > 6 ? 1 : 0); line(t, '', 0); edge(node(...t[t.length - 1]), at.get(k), '', seg(t[t.length - 1], e) > 3 ? 1 : 0); n++; } }
  // cảng trong sông: nối thẳng tới điểm sông gần nhất của mạng
  let b = -1, bd = 1e9; for (let i = 0; i < netN; i++) { const dy = nodes[i][1] - la; if (Math.abs(dy) > 2) continue; const d = Math.hypot(dy, Nav.wrap(nodes[i][0] - lo) * Math.cos(la * Nav.D)); if (d < bd) { bd = d; b = i; } }
  if (b >= 0 && (riverOnly.has(b) ? bd < .35 : !n && bd < .7)) { edge(self, b, '', seg([lo, la], nodes[b]) > 3 ? 1 : 0); n++; }
  if (!n) far.push(p[0] + ' (' + PORTS.co[p[2]] + ') ' + la + ',' + lo);
}
say('sau khi nối cảng', nodes.length, 'điểm', edges.size, 'đoạn; cảng không nối được', far.length, far.slice(0, 40).join('; '));

coastal([...new Set(entries)]);

// ---- Malacca: mọi đoạn cắt qua "cổng" này đều tính là đi qua eo, để nút tắt Malacca có tác dụng
{ const g = [[103.3, 1.75], [102.7, .2]], sd = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (const e of edges.values()) { const a = nodes[e.a], b = nodes[e.b]; if (Math.abs(a[0] - 103) > 3 || Math.abs(a[1] - 1) > 3) continue; if (sd(a, ...g) * sd(b, ...g) <= 0 && sd(g[0], a, b) * sd(g[1], a, b) <= 0) e.pass = 'malacca'; } }

// ---- thành phần liên thông
const par = nodes.map((_, i) => i), find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
nodes.forEach((_, i) => { if (par[i] === undefined) par[i] = i; }); for (const e of edges.values()) par[find(e.a)] = find(e.b);
// nhóm cảng tách rời (hồ, sông) → nối tới điểm gần nhất của mạng chính, đánh dấu sông
{ const n = {}; nodes.forEach((_, i) => { const f = find(i); n[f] = (n[f] || 0) + 1; }); const big = +Object.entries(n).sort((a, b) => b[1] - a[1])[0][0], grp = {};
  for (const p of PORTS.p) { const f = find(node(p[4], p[3])); if (f !== big) grp[f] = 1; }
  for (const f in grp) { let b = null, bd = 2; nodes.forEach((a, i) => { if (find(i) !== +f) return; nodes.forEach((q, j) => { const dy = Math.abs(q[1] - a[1]); if (dy >= bd || find(j) !== big) return; const d = Math.hypot(dy, (q[0] - a[0]) * Math.cos(a[1] * Nav.D)); if (d < bd) { bd = d; b = [i, j]; } }); }); if (b) { edge(b[0], b[1], '', 1); par[+f] = big; } } }
const cnt = {}; nodes.forEach((_, i) => { const f = find(i); cnt[f] = (cnt[f] || 0) + 1; }); const main = +Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0];
const cut = PORTS.p.filter(p => find(node(p[4], p[3])) !== main); say('thành phần', Object.keys(cnt).length, 'lớn nhất', cnt[main], '; cảng tách rời', cut.length, cut.slice(0, 40).map(p => p[0] + '/' + PORTS.co[p[2]]).join('; '));

// ---- ghi: điểm = chênh lệch 0.001° cơ số 36; đoạn = "a b" chênh lệch; cờ riêng cho kênh/eo và sông
const ord = nodes.map((_, i) => i).filter(i => find(i) === main).sort((a, b) => Math.floor(nodes[a][0]) - Math.floor(nodes[b][0]) || nodes[a][1] - nodes[b][1]), pos = new Map(ord.map((o, i) => [o, i]));
let px = 0, py = 0; const N = ord.map(i => { const X = Math.round(nodes[i][0] * 1000), Y = Math.round(nodes[i][1] * 1000), s = (X - px).toString(36) + ' ' + (Y - py).toString(36); px = X; py = Y; return s; }).join(' ');
const E = [...edges.values()].filter(e => pos.has(e.a)).map(e => { const a = pos.get(e.a), b = pos.get(e.b); return { a: Math.min(a, b), b: Math.max(a, b), pass: e.pass, river: e.river }; }).sort((x, y) => x.a - y.a || x.b - y.b);
let pa = 0; const ES = E.map(e => { const s = (e.a - pa).toString(36) + ' ' + (e.b - e.a).toString(36); pa = e.a; return s; }).join(' ');
const pass = {}; E.forEach((e, i) => { if (e.pass) (pass[e.pass] = pass[e.pass] || []).push(i); }); const riv = []; let pr = 0; E.forEach((e, i) => { if (e.river) { riv.push((i - pr).toString(36)); pr = i; } });
fs.writeFileSync(out, '// Tạo bởi tools/build-net.js từ Eurostat SeaRoute (EUPL-1.2), đã sửa — không sửa tay. Xem NOTICE.md\n(typeof globalThis!=="undefined"?globalThis:this).NET={n:"' + N + '",\ne:"' + ES + '",\nr:"' + riv.join(' ') + '",\npass:' + JSON.stringify(pass) + '};\nif(typeof module!=="undefined")module.exports=globalThis.NET;\n');
say('ghi', fs.statSync(out).size, 'byte; sông', riv.length);
