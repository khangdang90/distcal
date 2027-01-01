// Tên mũi đất, eo biển, đảo, hải đăng gần mạng tuyến → marks.js
// Chạy: node tools/build-marks.js <thư mục dữ liệu thô> marks.js
// Nguồn: Natural Earth 1:10m (public domain), Wikidata (CC0; lọc theo số bài Wikipedia để chỉ lấy nơi nổi tiếng)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/', [, , dir, out] = process.argv;
const Nav = require(R + 'nav.js'), Land = require(R + 'land-test.js'), Route = require(R + 'route.js');
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f))), nodes = Route.nodes(), grid = new Set();
for (let i = 0; i < nodes.length; i += 2) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) grid.add(Math.floor(nodes[i + 1] * 2 + y) + '_' + Math.floor(nodes[i] * 2 + x));
const nearNet = (la, lo) => grid.has(Math.floor(la * 2) + '_' + Math.floor(lo * 2));
const coastal = (la, lo) => { const c = Math.cos(la * Nav.D), d = .12; let l = 0; for (let i = 0; i < 8; i++) l += Land.inLand(la + d * Math.sin(i * Math.PI / 4), lo + d / c * Math.cos(i * Math.PI / 4)); return l < 8; };
const all = [], add = (t, name, la, lo, rank) => { if (!name || /^Q\d+$/.test(name) || !nearNet(la, lo)) return; if ((t === 'c' || t === 'l') && !coastal(la, lo)) return; if (all.some(m => m[0] === t && Nav.rl(m[2], m[3], la, lo).nm < (t === 'c' ? 5 : 3) && (m[4] >= rank))) return; all.push([t, name, +la.toFixed(3), +lo.toFixed(3), rank]); };
for (const f of read('ne_10m_geography_regions_points.json').features) { const p = f.properties, g = f.geometry.coordinates; if (p.featurecla === 'cape') add('c', p.name, g[1], g[0], 200); } // không dùng lat_y, long_x: nguồn ghi sai 12 mũi (Cape May, Cape Cod…)
for (const [f, t] of [['wd_strait.json', 's'], ['wd_cape.json', 'c'], ['wd_island.json', 'i'], ['wd_light.json', 'l']])
  for (const [n, co, s] of read(f).sort((a, b) => b[2] - a[2])) { const m = /^Point\((\S+) (\S+)\)$/.exec(co); if (m) add(t, n, +m[2], +m[1], s); }
// Vùng eo biển / kênh: đường bao rút gọn để biết tuyến đi qua
const poly = [];
for (const f of read('ne_10m_geography_marine_polys.json').features) { const p = f.properties; if (!/strait|channel/.test(p.featurecla) || !p.name) continue;
  for (const g of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) { const r = []; let l = null; for (const [x, y] of g[0]) if (!l || Math.hypot(x - l[0], y - l[1]) > .08) { r.push(+x.toFixed(2), +y.toFixed(2)); l = [x, y]; } if (r.length > 6) poly.push([p.name, r]); } }
fs.writeFileSync(out, '// Tạo bởi tools/build-marks.js — không sửa tay. [loại c mũi | s eo | i đảo | l hải đăng, tên, lat, lon]\n(typeof globalThis!=="undefined"?globalThis:this).MARKS={m:' + JSON.stringify(all.map(m => m.slice(0, 4))) + ',\npoly:' + JSON.stringify(poly) + '};\nif(typeof module!=="undefined")module.exports=globalThis.MARKS;\n');
console.log(all.reduce((o, m) => (o[m[0]] = (o[m[0]] || 0) + 1, o), {}), poly.map(p => p[0]).join(', '), fs.statSync(out).size);
