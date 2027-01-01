// Lưới biển hở 1° bổ sung cho mạng tuyến → grid.js. Chạy: node tools/build-grid.js <thư mục dữ liệu thô> grid.js
// Dùng Natural Earth 1:10m (đất, đảo nhỏ, rạn san hô) để giữ khoảng cách với bờ; né các vùng nhiều bãi cạn, để tàu theo tuyến có sẵn.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/', [, , dir, out] = process.argv;
const Nav = require(R + 'nav.js'), Route = require(R + 'route.js'), C = 20, W = 360 * C, H = 180 * C, mask = new Uint8Array(W * H);
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f))).features, xs = Array.from({ length: H }, () => []);
const set = (x, y) => { if (y >= 0 && y < H) mask[y * W + (x + W) % W] = 1; }, cx = lo => Math.floor((lo + 180) * C), cy = la => Math.floor((la + 90) * C);
const ring = (r, fill) => { for (let i = 1; i < r.length; i++) { const [x1, y1] = r[i - 1], [x2, y2] = r[i], n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * C * 2) || 1;
  if (Math.abs(x1) < 179.999 || Math.abs(x2) < 179.999) for (let k = 0; k <= n; k++) set(cx(x1 + (x2 - x1) * k / n), cy(y1 + (y2 - y1) * k / n));
  if (fill) for (let y = Math.max(0, cy(Math.min(y1, y2))); y <= Math.min(H - 1, cy(Math.max(y1, y2))); y++) { const la = (y + .5) / C - 90; if ((y1 > la) !== (y2 > la)) xs[y].push(x1 + (la - y1) / (y2 - y1) * (x2 - x1)); } } };
for (const [f, fill] of [['ne_10m_land.json', 1], ['ne_10m_minor_islands.json', 0], ['ne_10m_reefs.json', 0]]) for (const { geometry: g } of read(f)) { if (!g) continue;
  const t = g.type, c = g.coordinates; (t === 'Polygon' ? c : t === 'MultiPolygon' ? c.flat() : t === 'LineString' ? [c] : c).forEach(r => ring(r, fill)); }
for (let y = 0; y < H; y++) { const v = xs[y].sort((a, b) => a - b); for (let i = 0; i + 1 < v.length; i += 2) for (let x = cx(v[i]); x <= cx(v[i + 1]); x++) set(Math.min(x, W - 1), y); }
const bad = (la, lo, m) => { const c = Math.max(.2, Math.cos(la * Nav.D)), y0 = cy(la), x0 = cx(Nav.wrap(lo)), mx = Math.ceil(m / c); for (let j = -m; j <= m; j++) for (let i = -mx; i <= mx; i++) if (mask[(y0 + j) * W + (x0 + i + 2 * W) % W]) return true; return false; };
// vùng chỉ đi theo tuyến có sẵn: [lat1, lat2, lon1, lon2]
const SKIP = [[3, 23, 104, 121], [20.5, 27.8, -80.5, -72], [-24, -8, 141, 153]];
const skip = (la, lo) => SKIP.some(b => la > b[0] && la < b[1] && lo > b[2] && lo < b[3]);
const line = (a, b, m) => { const d = Nav.wrap(b[1] - a[1]), n = Math.ceil(Math.max(Math.abs(d), Math.abs(b[0] - a[0])) * 20); for (let k = 0; k <= n; k++) { const la = a[0] + (b[0] - a[0]) * k / n, lo = a[1] + d * k / n; if (skip(la, lo) || bad(la, lo, m)) return false; } return true; };
// 8 hướng (chiều ngược suy ra): [dLat, dLon]
const DIR = Route.DIR, LA0 = -58, LA1 = 65, rows = LA1 - LA0 + 1, dirs = new Uint8Array(rows * 360); let ne = 0, nn = 0;
for (let y = 0; y < rows; y++) for (let x = 0; x < 360; x++) { const la = LA0 + y, lo = x - 180; if (bad(la, lo, 2) || skip(la, lo)) continue; nn++;
  DIR.forEach(([j, i], k) => { if (la + j > LA1 || la + j < LA0) return; if (line([la, lo], [la + j, lo + i], 2)) { dirs[y * 360 + x] |= 1 << k; ne++; } }); }
// nút mạng → 4 góc ô lưới chứa nó
const X = Route.nodes(), N = X.length / 2, con = new Uint8Array(Math.ceil(N / 2)); let nc = 0;
for (let i = 0; i < N; i++) { const lo = X[2 * i], la = X[2 * i + 1], y = Math.floor(la), x = Math.floor(lo); if (bad(la, lo, 0) || skip(la, lo)) continue;
  for (let k = 0; k < 4; k++) { const Y = y + (k >> 1), Q = x + (k & 1); if (Y < LA0 || Y > LA1 || bad(Y, Q, 2)) continue; if (line([la, lo], [Y, Q], 0)) { con[i >> 1] |= 1 << (k + (i & 1) * 4); nc++; } } }
// ô 1° hoàn toàn trống (không đất, đảo, rạn trong ô và viền 0.15°)
const clear = new Uint8Array(Math.ceil(180 * 360 / 8)); let ncl = 0;
for (let y = 0; y < 180; y++) for (let x = 0; x < 360; x++) { if (skip(y - 89.5, x - 179.5)) continue; let ok = true; for (let j = -3; j < C + 3 && ok; j++) for (let i = -3; i < C + 3; i++) { const Y = y * C + j; if (Y >= 0 && Y < H && mask[Y * W + (x * C + i + W) % W]) { ok = false; break; } } if (ok) { clear[(y * 360 + x) >> 3] |= 1 << (x & 7); ncl++; } }
const b64 = a => Buffer.from(a).toString('base64');
fs.writeFileSync(out, '// Tạo bởi tools/build-grid.js từ Natural Earth 1:10m — phải tạo lại mỗi khi net.js đổi\n(typeof globalThis!=="undefined"?globalThis:this).GRID={la0:' + LA0 + ',rows:' + rows + ',dirs:"' + b64(dirs) + '",con:"' + b64(con) + '",clear:"' + b64(clear) + '"};\nif(typeof module!=="undefined")module.exports=globalThis.GRID;\n');
console.log('nút lưới', nn, 'cạnh', ne, 'nối', nc, 'ô trống', ncl, fs.statSync(out).size, 'byte');
