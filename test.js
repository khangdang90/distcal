// Chạy: node test.js — phải báo "TẤT CẢ ĐẠT" trước khi đưa lên mạng
const fs = require('fs'), Nav = require('./nav.js'), Land = require('./land-test.js'), Route = require('./route.js'), P = require('./ports.js'), { steps, current, findDrift } = require('./steps.js');
let bad = 0, n = 0; const ok = (name, c, info = '') => { n++; if (!c) { bad++; console.log('HỎNG:', name, info); } };
const near = (a, b, e) => Math.abs(a - b) <= e, dms = (d, m, s) => Math.sign(d) * (Math.abs(d) + m / 60 + s / 3600);
const OFF = ['kiel', 'corinth', 'northwest', 'northeast'];
const port = (q, co) => { const p = P.p.find(x => x[0].startsWith(q) && (!co || P.co[x[2]].startsWith(co))); if (!p) throw Error('không có cảng ' + q); return { lat: p[3], lon: p[4], name: p[0], kind: 'port' }; };

// --- Công thức ---
// Flinders Peak – Buninyong: ví dụ chuẩn của phương pháp Vincenty (ellipsoid GRS80, trùng WGS84 tới dưới 1 mm)
const v = Nav.gc(dms(-37, 57, 3.72030), dms(144, 25, 29.52440), dms(-37, 39, 10.15610), dms(143, 55, 35.38390));
ok('Vincenty khoảng cách', near(v.nm * 1852, 54972.271, .002), v.nm * 1852); ok('Vincenty azimuth', near(v.c1, dms(306, 52, 5.37), 1e-5), v.c1);
ok('RL cùng kinh tuyến = GC', near(Nav.rl(10, 100, 50, 100).nm, Nav.gc(10, 100, 50, 100).nm, 1e-3));
ok('RL dọc xích đạo 60°', near(Nav.rl(0, 0, 0, 60).nm * 1852, 6378137 * Math.PI / 3, .01)); ok('RL qua kinh tuyến 180°', near(Nav.rl(10, 179, 10, -179).c, 90, 1e-6));
for (const la of [-70, -5, 0, 33, 80]) ok('vĩ độ tiến đi và về ' + la, near(Nav.mpInv(Nav.mp(la)), la, 1e-9));
ok('đổi toạ độ', Nav.pos(-33.99999, 179.99999) === '34°00.0′S 180°00.0′E', Nav.pos(-33.99999, 179.99999));
// --- Giờ ---
ok('giờ mùa đông Rotterdam', Nav.tzOffset('Europe/Amsterdam', Date.UTC(2027, 0, 1)) === 60); ok('giờ mùa hè Rotterdam', Nav.tzOffset('Europe/Amsterdam', Date.UTC(2027, 6, 1)) === 120);
ok('giờ địa phương → UTC quanh lúc đổi giờ', Nav.fromLocal(Date.UTC(2027, 2, 28, 12), 'Europe/Amsterdam') === Date.UTC(2027, 2, 28, 10)); ok('múi giờ nhập số', Nav.fromLocal(Date.UTC(2027, 0, 1, 7), 7) === Date.UTC(2027, 0, 1));
ok('múi giờ của mọi cảng dùng được', P.tz.every(z => { try { return isFinite(Nav.tzOffset(z, 0)); } catch (e) { return false; } }));
// --- Lời giải từng bước khớp số app hiện ---
for (const a of [[10.3333, 107.0667, -33.8333, 151.3333], [35, 140, 37.75, -122.5], [40, -70, 40, -20], [10, 100, 50, 100], [-20, 57, 12, -80]]) {
  const [r, g, w] = steps(...a, true), G = Nav.gc(...a), L = Nav.rl(...a);
  ok('lời giải GC cầu lệch WGS84 dưới 0,6%', Math.abs(g.d / G.nm - 1) < .006 && Math.abs(Nav.wrap(g.c - G.c1)) < .5, a); ok('lời giải RL lệch WGS84 dưới 0,7%', Math.abs(r.d / L.nm - 1) < .007 && near(r.c, L.c, 1e-9), a);
  ok('lời giải Vincenty', w.d === G.nm && !/NaN|undefined/.test(JSON.stringify([g, r, w])), a);
}
// MP dạng log + chuỗi e² in ra phải bằng công thức kín trong nav.js
for (const f of [-80, -33.8333, -0.5, 10, 21.0137, 45, 60, 85]) { const m = steps(f, 100, f + 1, 103, true)[0].s.find(x => x[0] === 'MP φ₁')[3], v = +m.replace('−', '-').match(/= (-?[\d.]+)/)[1]; ok('MP dạng log khớp', Math.abs(v - Nav.mp(f) * 10800 / Math.PI) < .0051, [f, m]); }
// --- Set, Drift, leeway ---
{ const x = Nav.drift(0, 10, 90, 2, 0, 0); ok('dòng ngang 2 kn, tàu 10 kn', near(x.a, 11.5370, 1e-4) && near(x.hdg, 348.4630, 1e-4) && near(x.sog, Math.sqrt(96), 1e-9), x); }
ok('dòng xuôi, ngược', near(Nav.drift(45, 10, 45, 2, 0, 0).sog, 12, 1e-9) && near(Nav.drift(45, 10, 225, 2, 0, 0).sog, 8, 1e-9)); ok('dòng quá mạnh', Nav.drift(0, 2, 90, 3, 0, 0) === null && Nav.drift(0, 2, 180, 3, 0, 0) === null);
ok('leeway lái về phía gió', near(Nav.drift(0, 10, 0, 0, 5, 90).hdg, 5, 1e-9) && near(Nav.drift(0, 10, 0, 0, 5, 270).hdg, 355, 1e-9) && near(Nav.drift(0, 10, 0, 0, 5, 180).hdg, 0, 1e-9) && near(Nav.drift(0, 10, 0, 0, 5, 90).sog, 10, 1e-9));
for (let i = 0; i < 300; i++) { const r = m => (i * 7919 % 1000 * 31 + i * 17) % 997 / 997 * m, c = r(360), v = 8 + i % 12, s = i * 47 % 360, d = i % 6, x = Nav.drift(c, v, s, d, 0, 0), D = Math.PI / 180; // cộng véc-tơ: hướng trong nước + dòng = course + SOG
  ok('cộng véc-tơ', near(v * Math.sin(x.trk * D) + d * Math.sin(s * D), x.sog * Math.sin(c * D), 1e-9) && near(v * Math.cos(x.trk * D) + d * Math.cos(s * D), x.sog * Math.cos(c * D), 1e-9), [c, v, s, d]); }
for (const a of [[10, 107, 10.05, 107.08], [-33, 179.98, -33.06, -179.97], [60, -5, 60, -5.1], [20, 110, 19.9, 110]]) { const x = findDrift(...a, 2, true), l = Nav.rl(...a); ok('tìm Set, Drift', near(Nav.wrap(x.set - l.c), 0, .4) && Math.abs(x.m / l.nm - 1) < .007 && near(x.drift, x.m / 2, 1e-9) && !/NaN|undefined/.test(JSON.stringify(x)), [a, x.set, l.c]); }
ok('lời giải Set, Drift không lỗi chữ', [true, false].every(vi => !/NaN|undefined/.test(JSON.stringify([current(350, 14, 300, 20, 2, 3, 90, vi), current(0, 14, 0, 0, 0, 0, 0, vi)]))) && current(0, 2, 10, 90, 3, 0, 0, true) === null);
for (const q of ['Huanghua', 'Yangshan', 'Dongjiakou', 'Kemen', 'Bunati', 'Shulanghu', 'Kaohsiung', 'Saint Petersburg', 'Zhangjiagang', 'Ponta da Madeira', 'Cigading', 'Fangcheng']) ok('tìm ra cảng ' + q, P.p.some(p => (p[0] + '; ' + p[1]).includes(q)));
// --- Cảng sửa vị trí ---
{ const q = P.p.filter(x => x[0] === 'Thanh Hoa'); ok('Thanh Hoa ở Lễ Môn, không trùng', q.length === 1 && near(q[0][3], 19.8, .02) && near(q[0][4], 105.8167, .02), q); }
// --- Tuyến ---
const plan = (a, b, off = []) => Route.plan([a, b], [...OFF, ...off]), sin = port('Keppel'), rtm = port('Rotterdam');
const s1 = plan(sin, rtm), s2 = plan(sin, rtm, ['suez']);
ok('Singapore – Rotterdam qua Suez', s1.passes.includes('suez') && s1.total > 8200 && s1.total < 8450, s1.total);
ok('tắt Suez thì dài hơn và vòng Hảo Vọng', s2.total > s1.total + 3000 && s2.pts.some(p => p.lat < -33.5 && p.lon > 14 && p.lon < 30), s2.total);
ok('tên waypoint ở mũi Nam Phi', s2.pts.some(p => { const m = Route.nameAt(p); return m && /Good Hope|Agulhas|Cape/.test(m.name); }));
ok('tên eo biển đi qua', ['Strait of Malacca', 'Bab el Mandeb', 'Suez Canal', 'Strait of Gibraltar', 'Dover Strait'].every(x => Route.straits(s1.pts, s1.passes).includes(x)), Route.straits(s1.pts, s1.passes));
const guide = Route.plan([port('Thanh Ho'), Object.assign({}, sin, { kind: 'guide' }), port('Hai Phong')], OFF), direct = plan(port('Thanh Ho'), port('Hai Phong'));
ok('thêm cảng giữa không ngắn hơn', guide.total > direct.total); ok('cảng trong đất liền báo lỗi', Route.plan([{ lat: 15, lon: 20, kind: 'port', user: true }, sin], OFF).fail === 'link');
// Alas, Sape: mở cho cảng ở gần, tàu đi ngang qua vùng vẫn theo Lombok
{ const r = plan(port('Labuan Bajo'), port('Waingapu')), q = plan(port('Waingapu'), port('Labuan Bajo')), a = plan(port('Badas'), port('Tanjung Benete')), h = plan(port('Port Hedland'), port('Shanghai'));
  ok('Labuan Bajo – Waingapu qua Sape', r.total > 71 && r.total < 130 && Math.abs(r.total - q.total) < 1e-6 && Route.straits(r.pts, r.passes).includes('Sape Strait'), [r.total, Route.straits(r.pts, r.passes)]);
  ok('Badas – Benete qua Alas', a.total < 110 && Route.straits(a.pts, a.passes).includes('Alas Strait'), [a.total, Route.straits(a.pts, a.passes)]);
  ok('Hedland – Shanghai vẫn qua Lombok', h.passes.includes('lombok') && !Route.straits(h.pts, h.passes).some(x => /Alas|Sape/.test(x)), h.passes);
  const c = plan(port('Labuan Bajo'), port('Cai Mep')); ok('Labuan Bajo – Cái Mép không ghi Sape', !Route.straits(c.pts, c.passes).includes('Sape Strait'), c.passes); }
// Các luồng lớn: tắt luồng này thì sang luồng kia, không ngắn hơn, đi và về cùng số NM
const via = (a, b, off, want) => { const r = plan(a, b, off), q = plan(b, a, off); ok('luồng ' + want + ' khi tắt [' + off + ']', r.passes.includes(want) && !off.some(x => r.passes.includes(x)) && Math.abs(r.total - q.total) < 1e-6 && r.total >= plan(a, b).total - 1, [r.total, r.passes]); };
const sal = port('Saldanha'), vt = port('Vung Tau'), hed = port('Port Hedland'), sha = port('Shanghai'), val = port('Bahia De Valparaiso'), san = port('Santos'), bri = port('Brisbane'), hou = port('Houston');
via(sal, vt, [], 'sunda'); via(sal, vt, ['sunda'], 'malacca'); via(sal, vt, ['sunda', 'malacca'], 'lombok'); via(hed, sha, [], 'lombok'); via(hed, sha, ['lombok'], 'ombai'); via(hou, rtm, [], 'florida'); via(hou, rtm, ['florida'], 'windward'); via(sin, bri, [], 'torres'); via(sin, sha, [], 'taiwan'); via(val, san, [], 'magellan');
ok('không chui sông xuyên Sumatra', plan(sal, vt, ['malacca', 'sunda', 'lombok']).total > plan(sal, vt, ['malacca', 'sunda']).total); ok('tắt Magellan thì vòng Cape Horn', plan(val, san, ['magellan']).pts.some(p => p.lat < -55)); ok('tắt Taiwan, Torres vẫn có đường', plan(sin, sha, ['taiwan']).total > plan(sin, sha).total && plan(sin, bri, ['torres']).total > plan(sin, bri).total);
const cut = Route.plan([Object.assign({}, port('Colombo'), { direct: true }), port('Hong Kong')], OFF); ok('đi thẳng cắt đất báo đỏ', cut.pts[0].bad === true);
// Cặp cảng ngẫu nhiên: luôn có đường, đi = về, tổng = tổng chặng, không ngắn hơn GC, ngoài biển không cắt đất
let seed = 20270101; const rnd = k => (seed = seed * 16807 % 2147483647) % k, CAN = p => p.lat > 29.5 && p.lat < 31.8 && p.lon > 31.5 && p.lon < 33.2 || p.lat > 8.3 && p.lat < 10 && p.lon > -80.5 && p.lon < -79, big = P.p.filter(p => p[6] >= 2);
let worst = 0, legs = 0;
for (let i = 0; i < 120; i++) {
  const [a, b] = [0, 1].map(() => { const p = big[rnd(big.length)]; return { lat: p[3], lon: p[4], name: p[0], kind: 'port' }; }), r = plan(a, b), q = plan(b, a), t = `${a.name} – ${b.name}`;
  ok('có đường ' + t, !r.fail); if (r.fail) continue;
  ok('đi = về ' + t, near(r.total, q.total, .01)); ok('tổng chặng ' + t, near(r.pts.slice(0, -1).reduce((s, p) => s + p.nm, 0), r.total, 1e-6)); ok('không ngắn hơn GC ' + t, r.total >= Nav.gc(a.lat, a.lon, b.lat, b.lon).nm - .01);
  if (!r.river) r.pts.slice(1, -2).forEach((p, k) => { const z = r.pts[k + 2]; if (CAN(p) || CAN(z)) return; const l = Land.landNM(p.lat, p.lon, z.lat, z.lon); legs++; if (l > worst) worst = l; ok('cắt đất ' + t, l < 7, `${l.toFixed(1)} NM: ${Nav.pos(p.lat, p.lon)} – ${Nav.pos(z.lat, z.lon)}`); });
}
console.log(`Cắt đất: ${legs} chặng ngoài biển, chạm đất nhiều nhất ${worst.toFixed(1)} NM (nét bờ 1:50m)`);
// --- Thông tin cảng, lưu ý trên tuyến ---
globalThis.Nav = Nav; const PI = require('./port-info.js'), Notes = require('./notes.js'), idx = n => P.p.findIndex(p => p[0] === n);
ok('thông tin cảng cùng thứ tự với ports.js', PI.i.length === P.p.length && PI.i.filter(Boolean).length > 3800 && PI.i.every(x => !x || x[0].split(',').length === PI.num.length && x[1].split(',').length === PI.txt.length && x[2].length === PI.yn.length && x[1].split(',').every((v, k) => v === '' || PI.tx[k][v])));
{ const x = PI.i[idx('Port Hedland')]; ok('Port Hedland đúng số WPI', x[0].startsWith('6,,14,') && x[0].split(',')[9] === '11.8' && x[2][0] === '1', x); } // CSV: triều 6, luồng 14, mớn 11,8 m, hoa tiêu bắt buộc
const seen = (a, b, off) => { const r = plan(a, b, off); return Notes.scan(r.pts); }, names = L => L.map(x => x.z.k + ' ' + x.z.n).join('; '), hasAll = (L, k) => k.every(n => L.some(x => x.z.n.startsWith(n)));
{ const L = seen(sin, rtm); ok('Singapore – Rotterdam: đủ vùng báo cáo', hasAll(L, ['STRAITREP', 'UKMTO', 'Suez', 'GIBREP', 'FINREP', 'OUESSREP', 'MANCHEREP', 'CALDOVREP']), names(L)); ok('theo thứ tự đi, trong tuyến', L.every((x, i) => x.nm >= 0 && x.nm <= s1.total + 1 && (!i || x.nm >= L[i - 1].nm)) && L[0].nm === 0);
  const g = L.find(x => x.z.n.startsWith('GIBREP')); ok('vào GIBREP ở 005°15′W', near(g.lon, -5.25, .03), g); }
for (const [a, b] of [[sin, rtm], [sin, bri], [hou, val], [san, sha]]) { const r = plan(a, b); ok('NM tới vùng đúng bằng NM dọc tuyến', Notes.scan(r.pts).every(x => { const i = r.pts.findIndex((p, j) => j + 1 === r.pts.length || r.pts[j + 1].cum > x.nm), p = r.pts[i]; return near(p.cum + Nav.rl(p.lat, p.lon, x.lat, x.lon).nm, x.nm, .01); })); }
ok('vòng Hảo Vọng không báo Suez', !hasAll(seen(sin, rtm, ['suez']), ['Suez']), names(seen(sin, rtm, ['suez'])));
ok('Hải Phòng – Hong Kong qua Qiongzhou', hasAll(seen(port('Hai Phong'), port('Hong Kong')), ['Qiongzhou']), names(seen(port('Hai Phong'), port('Hong Kong'))));
ok('Singapore – Brisbane qua Torres, REEFREP', hasAll(seen(sin, bri), ['Torres', 'REEFREP']), names(seen(sin, bri))); ok('Houston – Valparaiso qua Panama', hasAll(seen(hou, val), ['Panama']), names(seen(hou, val)));
ok('Bắc Kinh: qua Chengshan Jiao', hasAll(seen(port('Tianjin'), sha), ['Chengshan']), names(seen(port('Tianjin'), sha))); ok('Vũng Tàu – Singapore chỉ có STRAITREP và deep draught', names(seen(vt, sin)) === 'm STRAITREP – Malacca & Singapore; d Malacca & Singapore – deep draught', names(seen(vt, sin)));
ok('qua 180° không lỗi', Notes.scan([{ lat: 0, lon: 170 }, { lat: 0, lon: 190 }]).length === 0);
{ const z = n => Notes.Z.find(x => x.k === 'd' && x.n.startsWith(n)); ok('so mớn nước', [[z('Torres'), 12.5, 'near'], [z('Torres'), 12.6, 'over'], [z('Torres'), 10, 'ok'], [z('Torres'), 0, ''], [z('Yangtze'), 12.5, 'over'], [z('Malacca'), 15, 'near'], [z('Malacca'), 14.9, 'ok'], [z('Panama'), 15, 'over']].every(([a, d, w]) => Notes.level(a, d) === w)); }
ok('mỗi vùng đủ nguồn, hai ngôn ngữ', Notes.Z.every(z => z.how.length === 2 && (z.src || z.un) && (z.k === 'd' ? z.from > 0 : z.who.length === 2) && z.b.every(isFinite)));
// --- Thủy triều ---
const TD = require('./tide-data.js'), Tide = require('./tide.js'), HR = 36e5, st = (n, k = 0) => TD.S.findIndex(s => s[0] === n && s[5] === k);
{ // Hòn Dấu: số chạy từ bản gốc trong FX-8586; 24 h từ 00:00 ngày 02/01/2027 giờ VN
  const f = Date.UTC(2027, 0, 1, 17), r = Tide.predict(st('Hon Dau'), f, f + 24 * HR), e = r.ev;
  ok('Hòn Dấu HW, LW', r.datum === 'LAT' && e.length === 2 && e[0].k === 'HW' && near(e[0].t, Date.UTC(2027, 0, 1, 18, 2, 24), 6e4) && near(e[0].v, 2.30, .01) && e[1].k === 'LW' && near(e[1].t, Date.UTC(2027, 0, 2, 5, 42, 25), 6e4) && near(e[1].v, 1.53, .01), e);
  ok('độ cao lúc HW = trị số HW', near(r.at(e[0].t), e[0].v, .005)); }
ok('mốc thời gian trạm triều dùng được', TD.tz.every(z => isFinite(Nav.tzOffset(z, 0)))); ok('trạm gần Vũng Tàu', Tide.nearest(10.34, 107.07, 0, 60, 1)[0].s[0] === 'Vung Tau');
{ // Los Angeles 14–15/3/2027: NOAA chỉ có 5 sự kiện, không có LW giả 0.75 m lúc 15/3 01:12
  const f = Date.UTC(2027, 2, 14), e = Tide.predict(st('Los Angeles (Outer Harbor)'), f, f + 48 * HR).ev;
  ok('HW, LW Los Angeles khớp NOAA', e.map(x => x.k).join() === 'LW,HW,LW,HW,LW' && [.632, 1.561, .126, 1.511, .044].every((v, j) => Math.abs(e[j].v - v) < .05));
}
ok('trạm phụ trỏ tới trạm chính cùng loại', TD.S.every(s => typeof s[8] !== 'number' || Array.isArray(TD.S[s[8]][8]) && TD.S[s[8]][5] === s[5]));
for (let i = 0; i < TD.S.length; i += 7) { const f = Date.UTC(2027, 5, 1), r = Tide.predict(i, f, f + 48 * HR), e = r.ev; // thứ tự giờ đúng, không NaN, đường cong nằm trong hai đầu HW/LW
  ok('dự báo ' + TD.S[i][0], e.every((x, j) => isFinite(x.v) && isFinite(x.t) && (!j || x.t >= e[j - 1].t)) && [0, 13, 29, 47].every(h => isFinite(r.at(f + h * HR))), e.length); }
// --- Phiên bản và file ---
const sw = fs.readFileSync('sw.js', 'utf8'), html = fs.readFileSync('index.html', 'utf8'), app = fs.readFileSync('app.js', 'utf8'), ver = sw.match(/VERSION = '(dist-v(\d+))'/);
ok('APP_VER = VERSION', app.includes(`APP_VER = '${ver[1]}'`)); const js = [...html.matchAll(/<script src="([\w-]+)\.js\?v=(\d+)"/g)];
ok('?v= đúng số', js.length > 0 && js.every(m => m[2] === ver[2])); ok('mọi file js có trong sw.js', js.every(m => sw.includes(`'${m[1]}'`) && fs.existsSync(m[1] + '.js')), js.map(m => m[1])); ok('file triều có trong sw.js', ['tide-data', 'tide'].every(f => sw.includes(`'${f}'`)));
ok('khoá lưu có tiền tố dist_', ![...(html + app).matchAll(/(?:local|session)Storage\.\w+\('([^']*)'/g)].some(m => !m[1].startsWith('dist_')));
ok('đủ chữ hai ngôn ngữ', (() => { const k = s => new Set([...s.matchAll(/(?:^|[{,]\s*)([a-zA-Z_0-9]+): (?:'|`|\()/gm)].map(m => m[1])), a = app.indexOf('    vi: {'), b = app.indexOf('    en: {'), e = app.indexOf("let lang = 'en'"), vi = k(app.slice(a, b)), en = k(app.slice(b, e)), miss = [...html.matchAll(/data-i18n="(\w+)"/g)].map(m => m[1]).filter(x => !vi.has(x) || !en.has(x)); if (miss.length) console.log('thiếu chữ:', miss); return !miss.length; })());
ok('không có link Sheet trong mã', !/docs\.google\.com\/spreadsheets\/d\//.test(html + app));
console.log(bad ? `${bad}/${n} KHÔNG ĐẠT` : `TẤT CẢ ĐẠT (${n} phép thử)`); process.exit(bad ? 1 : 0);
