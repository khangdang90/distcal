// app.js — giao diện: chọn cảng, tuyến, ETA, waypoint, xuất file. Công thức ở nav.js, tìm đường ở route.js.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), pad = (n, w = 2) => String(n).padStart(w, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem('dist_' + k)); return v === null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem('dist_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  /* ---------- Chữ hiển thị ---------- */
  const LINK = 'https://khangdang90.github.io/distcal/';
  const I18N = {
    vi: {
      subtitle: 'Quãng đường biển tham khảo giữa hai cảng', h_port: '1 · Cảng', h_eta: '2 · Tốc độ và ETA', h_map: 'Bản đồ giả lập', h_opt: 'Tuỳ chọn tuyến', h_more: 'So sánh GC / RL và nguồn dữ liệu', h_inst: 'Cài app vào điện thoại',
      from: 'Cảng đi', to: 'Cảng đến', mid: 'Cảng giữa', ph: 'Gõ tên cảng', swap: 'Đảo chiều', addMid: '+ Thêm cảng giữa', up: 'Lên', down: 'Xuống', del: 'Xoá', edit: 'Sửa', more: 'Thao tác',
      recent: 'Cảng gần đây', clear: 'Xoá lịch sử', noRecent: 'Gõ tên cảng để tìm', addPort: s => `+ Thêm cảng «${s}»`,
      pick: 'Chọn cảng đi và cảng đến để xem quãng đường.', same: 'Cảng đi và cảng đến đang trùng nhau.', dist: 'Quãng đường',
      f_link: n => `Không nối được «${n}» ra biển. Kiểm tra lại toạ độ, N/S, E/W.`, f_path: 'Không có đường biển với các tuỳ chọn đang tắt. Bật lại kênh hoặc eo biển trong «Tuỳ chọn tuyến».',
      diff: d => `${d} NM so với tuyến ngắn nhất.`, nvia: n => `Tuyến có ${n} waypoint bạn tự thêm.`, river: 'Đoạn sông và luồng vào cảng là gần đúng.', badLeg: 'Có chặng đi thẳng cắt qua đất (vạch đỏ).', ref: 'Số tham khảo, không dùng để hành hải.',
      a_short: 'Ngắn nhất', a_via: s => 'Qua ' + s, a_no: s => 'Không qua ' + s,
      zone: 'Nhập giờ theo', z_dev: 'Giờ máy', z_utc: 'UTC', z_port: 'Giờ cảng đi', dep: 'Giờ khởi hành', now: 'Bây giờ', auto: 'đang chạy theo đồng hồ máy', dur: 'Thời gian chạy', etaU: 'ETA (UTC)', etaL: n => `ETA giờ ${n}`, pass: 'Kênh, eo biển đi qua', none: 'Không có', badSpd: 'Nhập speed từ 0.1 đến 60 kn.', badDep: 'Nhập giờ khởi hành.', d: 'ngày', h: 'giờ', m: 'phút',
      wpView: n => `Xem waypoint (${n})`, wpNone: 'Waypoint', wp_add: '+ Toạ độ', wp_port: '+ Cảng / điểm đã lưu', wp_reset: 'Về tuyến tự động', wp_find: 'Tìm cảng hoặc điểm đã lưu', direct: n => `Đi thẳng tới ${n}`, leg: n => `Chặng tới WP ${n}:`, badWp: 'Cắt qua đất', start: 'Xuất phát',
      csv: 'Xuất CSV', copy: 'Chép dạng chữ', copied: 'Đã chép.', copyFail: 'Không chép được. Trình duyệt chưa cho quyền.', saved: f => `Đã tạo file ${f}.`, wpFail: 'Không nối được điểm này vào tuyến biển. Chọn điểm khác trên biển.', wpOn: n => `Đã thêm ${n}.`,
      fit: 'Vừa khung', tap: 'Chạm để thêm waypoint', tapOn: 'Chạm vào chỗ muốn đi qua', map_note: 'Hình minh hoạ, không phải hải đồ. Không dùng để hành hải. Kéo chấm waypoint để dời tuyến. Kéo chỗ trống để di chuyển, chụm hai ngón hoặc lăn chuột để phóng to.', undo: 'Hoàn tác', moved: (n, p, d) => `Đã dời ${n} tới ${p}. Tổng ${d} NM.`,
      gc_note: 'GC (Great Circle: cung tròn lớn) và RL (Rhumb Line: course không đổi) nối thẳng hai cảng nên có thể cắt qua đất liền. Chỉ để so sánh.', gc: 'Great Circle', rl: 'Rhumb Line', sea: 'Đường biển', c1: 'Course đầu', c: 'Course', anti: 'gần đúng, hai điểm gần đối cực',
      note: 'Quãng đường là tổng các chặng RL trên ellipsoid WGS84. App không xét độ sâu, mớn nước, TSS, vùng cấm, băng và thời tiết. Tuyến thật lập theo passage plan (SOLAS V/34).',
      src: 'Nguồn: mạng tuyến Eurostat SeaRoute (EUPL-1.2, đã sửa); cảng: NGA World Port Index, bổ sung 17 cảng Việt Nam từ © OpenStreetMap contributors (ODbL); bờ biển: Natural Earth 1:50m; tên mũi đất, đảo, hải đăng: Natural Earth, Wikidata; múi giờ: timezone-boundary-builder (ODbL).',
      mine_t: n => `Cảng của tôi (${n})`, mine_add: '+ Thêm cảng', mine_io: 'Chép ra / dán vào', mine_note: 'Chỉ lưu trên máy này. Xoá dữ liệu trình duyệt hoặc đổi máy là mất, nên hãy chép danh sách ra để giữ lại.', mine_none: 'Chưa có cảng nào.', delQ: n => `Xoá «${n}» khỏi danh sách?`,
      io_note: 'Mỗi dòng một cảng: Tên | Lat | Long | múi giờ. Ví dụ: Cai Mep | 10°32.0′N | 107°02.0′E | +7', io_copy: 'Chép', io_load: 'Nhập vào', io_ok: (n, b) => `Đã nhập ${n} cảng.` + (b.length ? ` Dòng không đọc được: ${b.join(', ')}.` : ''), close: 'Đóng',
      d_port: 'Thêm cảng', d_portE: 'Sửa cảng', d_wp: 'Thêm waypoint', d_wpE: 'Sửa waypoint', name: 'Tên', min: '′ (phút)', tz: 'Múi giờ (UTC±)', gps: 'Lấy GPS', cancel: 'Huỷ', save: 'Lưu',
      e_name: 'Nhập tên cảng.', e_pos: 'Toạ độ chưa đúng: Lat 0–90°, Long 0–180°, phút 0–59.99.', e_tz: 'Múi giờ từ −12 đến +14.', e_save: 'Máy không cho lưu (bộ nhớ trình duyệt bị khoá hoặc đầy).', g_wait: 'Đang dò vị trí…', g_ok: m => `Đã lấy vị trí, sai số khoảng ${m} m.`, g_no: 'Máy không hỗ trợ GPS.', g_deny: 'Chưa có quyền vị trí. Hãy nhập tay.', g_time: 'Chưa bắt được GPS. Hãy thử lại hoặc nhập tay.',
      h_pp: 'Khoảng cách 2 điểm', tab_route: 'Giữa 2 cảng', tab_pp: 'Khoảng cách 2 điểm', solo_note: 'Nhập hai vị trí bất kỳ, không liên quan đến tuyến giữa hai cảng.', pp_a: 'Điểm 1', pp_b: 'Điểm 2', pp_how: 'Công thức và cách tính từng bước', pp_cmp: (a, b, c, d) => `So sánh: RL 1′ = 1 NM cho ${a} NM, WGS84 ${b} NM. GC hình cầu ${c} NM, WGS84 ${d} NM. Lệch nhau vì Trái Đất dẹt ở hai cực.`, pp_fill: 'Nhập Lat/Long của hai điểm.', pp_note: 'Nối thẳng hai điểm nên có thể cắt qua đất liền. GC ngắn nhất nhưng course đổi dọc đường; RL giữ một course.', c2: 'Course cuối',
      theme: 'Màu giao diện', th_0: 'Gốc', th_1: 'Đen', th_2: 'Xanh', th_3: 'Kem', fx: 'Hiệu ứng kính', azimuth: 'Phương vị thiên thể và sai số la bàn', colreg: 'Tra cứu quy tắc phòng ngừa đâm va, song ngữ, có hình minh họa', navidict: 'Từ điển hàng hải Anh – Việt, dịch câu, đoạn văn và hình ảnh', upd: 'Có bản mới. Bấm để cập nhật', updating: 'Đang cập nhật…',
      x_no: 'Số', x_leg: 'NM chặng', x_cum: 'NM cộng dồn', x_end: 'Tham khảo, không dùng để hành hải',
      inst_body: `<ol><li><b>Android (Chrome):</b> mở <a href="${LINK}">${LINK.slice(8, -1)}</a> → menu <b>⋮</b> → <b>Install app</b>.</li><li><b>iPhone (Safari):</b> mở link → <b>Chia sẻ</b> → <b>Add to Home Screen</b>.</li><li><b>PC (Chrome, Edge):</b> mở link → biểu tượng cài đặt ở thanh địa chỉ.</li><li>Mở app một lần khi có mạng, đợi khoảng 10 giây. Sau đó tắt mạng và mở lại để thử offline.</li></ol>`
    },
    en: {
      subtitle: 'Reference sea distance between two ports', h_port: '1 · Ports', h_eta: '2 · Speed and ETA', h_map: 'Sketch map', h_opt: 'Route options', h_more: 'GC / RL comparison and data sources', h_inst: 'Install the app',
      from: 'From', to: 'To', mid: 'Via port', ph: 'Type a port name', swap: 'Reverse', addMid: '+ Add a via port', up: 'Up', down: 'Down', del: 'Delete', edit: 'Edit', more: 'Actions',
      recent: 'Recent ports', clear: 'Clear history', noRecent: 'Type a port name to search', addPort: s => `+ Add port “${s}”`,
      pick: 'Choose both ports to see the distance.', same: 'Both ports are the same.', dist: 'Distance',
      f_link: n => `Cannot connect “${n}” to the sea. Check the coordinates, N/S and E/W.`, f_path: 'No sea route with the options switched off. Turn a canal or strait back on in “Route options”.',
      diff: d => `${d} NM against the shortest route.`, nvia: n => `The route has ${n} waypoint(s) you added.`, river: 'River and port approach legs are approximate.', badLeg: 'A direct leg crosses land (red line).', ref: 'For reference only, not for navigation.',
      a_short: 'Shortest', a_via: s => 'Via ' + s, a_no: s => 'Avoid ' + s,
      zone: 'Enter time in', z_dev: 'Device time', z_utc: 'UTC', z_port: 'Departure port time', dep: 'Departure', now: 'Now', auto: 'following the device clock', dur: 'Steaming time', etaU: 'ETA (UTC)', etaL: n => `ETA, ${n} time`, pass: 'Canals and straits', none: 'None', badSpd: 'Enter a speed from 0.1 to 60 kn.', badDep: 'Enter the departure time.', d: 'd', h: 'h', m: 'min',
      wpView: n => `View waypoints (${n})`, wpNone: 'Waypoints', wp_add: '+ Coordinates', wp_port: '+ Port / saved point', wp_reset: 'Back to automatic route', wp_find: 'Find a port or saved point', direct: n => `Go direct to ${n}`, leg: n => `Leg to WP ${n}:`, badWp: 'Crosses land', start: 'Departure',
      csv: 'Export CSV', copy: 'Copy as text', copied: 'Copied.', copyFail: 'Could not copy. The browser did not allow it.', saved: f => `Created ${f}.`, wpFail: 'This point cannot be joined to the sea route. Choose another point at sea.', wpOn: n => `Added ${n}.`,
      fit: 'Fit', tap: 'Tap to add a waypoint', tapOn: 'Tap where the route should pass', map_note: 'A sketch, not a chart. Not for navigation. Drag a waypoint dot to shift the route. Drag elsewhere to move the map, pinch or scroll to zoom.', undo: 'Undo', moved: (n, p, d) => `Moved ${n} to ${p}. Total ${d} NM.`,
      gc_note: 'GC (Great Circle) and RL (Rhumb Line, constant course) join the two ports directly and may cross land. For comparison only.', gc: 'Great Circle', rl: 'Rhumb Line', sea: 'Sea route', c1: 'Initial course', c: 'Course', anti: 'approximate, nearly antipodal points',
      note: 'The distance is the sum of RL legs on the WGS84 ellipsoid. Depth, draught, TSS, prohibited areas, ice and weather are not considered. Plan the real voyage with a passage plan (SOLAS V/34).',
      src: 'Sources: route network Eurostat SeaRoute (EUPL-1.2, modified); ports: NGA World Port Index, plus 17 Vietnamese ports from © OpenStreetMap contributors (ODbL); coastline: Natural Earth 1:50m; capes, islands, lighthouses: Natural Earth, Wikidata; time zones: timezone-boundary-builder (ODbL).',
      mine_t: n => `My ports (${n})`, mine_add: '+ Add port', mine_io: 'Copy out / paste in', mine_note: 'Saved on this device only. Clearing browser data or changing device loses it, so copy the list out to keep it.', mine_none: 'No ports yet.', delQ: n => `Delete “${n}” from the list?`,
      io_note: 'One port per line: Name | Lat | Long | time zone. Example: Cai Mep | 10°32.0′N | 107°02.0′E | +7', io_copy: 'Copy', io_load: 'Import', io_ok: (n, b) => `Imported ${n} port(s).` + (b.length ? ` Unreadable lines: ${b.join(', ')}.` : ''), close: 'Close',
      d_port: 'Add port', d_portE: 'Edit port', d_wp: 'Add waypoint', d_wpE: 'Edit waypoint', name: 'Name', min: '′ (minutes)', tz: 'Time zone (UTC±)', gps: 'Use GPS', cancel: 'Cancel', save: 'Save',
      e_name: 'Enter the port name.', e_pos: 'Check the position: Lat 0–90°, Long 0–180°, minutes 0–59.99.', e_tz: 'Time zone from −12 to +14.', e_save: 'This device refused to save (browser storage is blocked or full).', g_wait: 'Getting position…', g_ok: m => `Position found, accuracy about ${m} m.`, g_no: 'GPS is not supported.', g_deny: 'No location permission. Enter it by hand.', g_time: 'No GPS fix yet. Try again or enter it by hand.',
      h_pp: 'Distance between 2 points', tab_route: 'Between 2 ports', tab_pp: 'Between 2 points', solo_note: 'Enter any two positions. Not related to the port route.', pp_a: 'Point 1', pp_b: 'Point 2', pp_how: 'Formulas and step-by-step working', pp_cmp: (a, b, c, d) => `Compare: RL with 1′ = 1 NM gives ${a} NM, on WGS84 ${b} NM. GC on a sphere ${c} NM, on WGS84 ${d} NM. They differ because the Earth is flattened at the poles.`, pp_fill: 'Enter Lat/Long of both points.', pp_note: 'Joins the two points directly, so it may cross land. GC is the shortest but its course changes; RL keeps one course.', c2: 'Final course',
      theme: 'Colour theme', th_0: 'Original', th_1: 'Black', th_2: 'Blue', th_3: 'Cream', fx: 'Glass effect', azimuth: 'Celestial azimuth and compass error', colreg: 'Look up the collision regulations, English and Vietnamese, illustrated', navidict: 'English – Vietnamese maritime dictionary; translates sentences, paragraphs and images', upd: 'New version. Tap to update', updating: 'Updating…',
      x_no: 'No', x_leg: 'Leg NM', x_cum: 'Total NM', x_end: 'For reference only, not for navigation',
      inst_body: `<ol><li><b>Android (Chrome):</b> open <a href="${LINK}">${LINK.slice(8, -1)}</a> → menu <b>⋮</b> → <b>Install app</b>.</li><li><b>iPhone (Safari):</b> open the link → <b>Share</b> → <b>Add to Home Screen</b>.</li><li><b>PC (Chrome, Edge):</b> open the link → the install icon in the address bar.</li><li>Open the app once online and wait about 10 seconds. Then go offline and reopen it to test.</li></ol>`
    }
  };
  let lang = 'en';
  try { lang = localStorage.getItem('dist_lang') === 'vi' ? 'vi' : 'en'; } catch (e) {} // mặc định tiếng Anh như app la bàn
  const t = k => I18N[lang][k];

  /* ---------- Cảng: có sẵn + Cảng của tôi ---------- */
  // Một cảng: {n: tên, c: nước, lat, lon, tz: IANA hoặc số giờ, my: id nếu là cảng tự thêm}
  const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const words = s => ' ' + fold(s);
  const ALL = PORTS.p.map(p => ({ o: { n: p[0], c: PORTS.co[p[2]], lat: p[3], lon: p[4], tz: PORTS.tz[p[5]] }, a: p[1], name: words(p[0]), alt: words(p[1]), co: words(PORTS.co[p[2]]), size: p[6] }));
  let mine = get('mine', []), recent = get('recent', []);
  const keyOf = p => p.my || p.n + '|' + p.lat + '|' + p.lon;
  const addRecent = p => { recent = [p, ...recent.filter(x => keyOf(x) !== keyOf(p))].slice(0, 8); set('recent', recent); };
  function search(q) {
    const w = fold(q).split(' ').filter(Boolean), rec = new Map(recent.map((p, i) => [keyOf(p), i])), out = [];
    if (!w.length) return out;
    const has = s => w.every(x => s.includes(' ' + x)), full = ' ' + w.join(' ');
    for (const p of mine) { const s = words(p.n); if (has(s)) out.push({ p, a: '', r: -1000 + (rec.has(p.my) ? rec.get(p.my) - 100 : 0) }); }
    for (const x of ALL) {
      if (!has(x.name + x.alt + x.co)) continue;
      let r = has(x.name) ? (x.name.startsWith(full) ? 0 : 10) : has(x.alt) ? (x.alt.startsWith(full) ? 2 : 12) : 20;
      r -= x.size * 2.5; if (rec.has(keyOf(x.o))) r = -500 + rec.get(keyOf(x.o));
      out.push({ p: x.o, a: has(x.name) ? '' : x.a, r });
    }
    return out.sort((a, b) => a.r - b.r || a.p.n.localeCompare(b.p.n)).slice(0, 30);
  }

  /* ---------- Trạng thái ---------- */
  const OPT = { suez: 'Suez Canal', panama: 'Panama Canal', malacca: 'Malacca Strait', sunda: 'Sunda Strait', lombok: 'Lombok Strait', ombai: 'Ombai Strait', makassar: 'Makassar Strait', torres: 'Torres Strait', taiwan: 'Taiwan Strait', tsugaru: 'Tsugaru Strait', bass: 'Bass Strait', mozambique: 'Mozambique Channel', magellan: 'Strait of Magellan', dover: 'Dover Strait', florida: 'Straits of Florida', windward: 'Windward Passage', mona: 'Mona Passage', kiel: 'Kiel Canal', corinth: 'Corinth Canal', northwest: 'Northwest Passage', northeast: 'Northeast Passage' };
  const OFF = ['kiel', 'corinth', 'northwest', 'northeast'], ALL_ON = Object.fromEntries(Object.keys(OPT).filter(k => !OFF.includes(k)).map(k => [k, true])); // OFF: mặc định tắt
  const short = k => OPT[k].replace(/^Straits? of | (Strait|Canal|Passage)$/g, '');
  // Luồng thay thế cho nhau: tắt luồng này thì thử tiếp luồng kia trong cùng nhóm
  const GROUP = [['malacca', 'sunda', 'lombok', 'ombai'], ['torres'], ['taiwan'], ['magellan'], ['florida', 'windward', 'mona'], ['mozambique'], ['makassar'], ['bass'], ['tsugaru']];
  const S = Object.assign({ from: null, to: null, mid: [], spd: 13, opt: {} }, get('last', {})); // mid: [{kind:'guide'|'via', p|null, name, lat, lon, direct}]
  S.opt = Object.assign({}, ALL_ON, Object.fromEntries(OFF.map(k => [k, false])), S.opt);
  // Phương án bấm chọn chỉ giữ cho cặp cảng đang xem, không đổi công tắc trong Tuỳ chọn tuyến của chuyến khác
  const pairKey = () => S.from && S.to ? [keyOf(S.from), keyOf(S.to)].sort().join('|') : '', opt = () => S.pick && S.pick.k === pairKey() ? S.pick.o : S.opt;
  S.mid = S.mid.filter(x => x.kind === 'via' || x.p);
  const DEV = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  let depAuto = true, depMs = 0, zone = 'dev'; // mở lại app luôn về giờ máy
  let R = null, alts = [], diff = null, run = 0;
  const save = () => set('last', { from: S.from, to: S.to, fromDirect: S.fromDirect, mid: S.mid, spd: S.spd, opt: S.opt, pick: S.pick, gc: S.gc });
  const avoidOf = o => Object.keys(OPT).filter(k => !o[k]);
  const portPt = (p, kind) => ({ lat: p.lat, lon: p.lon, name: p.n, kind, user: !!p.my });
  // Danh sách điểm đưa vào tìm đường; ref trỏ về phần tử gốc để sửa
  function points(mid = S.mid) {
    return [Object.assign(portPt(S.from, 'port'), { direct: S.fromDirect }),
      ...mid.filter(x => x.kind === 'via' || x.p).map(x => Object.assign(x.kind === 'via' ? { lat: x.lat, lon: x.lon, name: x.name, kind: 'via', user: true } : portPt(x.p, 'guide'), { direct: x.direct, ref: x })), portPt(S.to, 'port')];
  }
  const nf = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, '\u00a0');

  // Chặng đổi sang GC (mặc định RL), nhớ theo toạ độ hai đầu chặng của cặp cảng đang xem
  const legKey = (a, b) => [a, b].map(p => p.lat.toFixed(3) + ',' + Nav.wrap(p.lon).toFixed(3)).sort().join('>');
  const gcLegs = () => S.gc && S.gc.k === pairKey() ? S.gc.l : [];
  function sail(pts, avoid) {
    const r = Route.plan(pts, avoid), on = gcLegs(); if (r.fail || !on.length) return r;
    let cum = 0;
    r.pts.forEach((p, i, l) => {
      p.cum = cum; const q = l[i + 1]; if (!q) return;
      if (on.includes(legKey(p, q))) {
        const g = Nav.gc(p.lat, p.lon, q.lat, q.lon), n = Math.ceil(g.nm / 30), a = [p]; for (let k = 1; k < n; k++) { const v = Nav.gcPoint(p.lat, p.lon, q.lat, q.lon, k / n); a.push({ lat: v[0], lon: v[1] }); } a.push(q);
        let cut = 0; for (let k = 1; k < a.length; k++) cut += Land.landNM(a[k - 1].lat, a[k - 1].lon, a[k].lat, a[k].lon);
        p.bad = cut > .3 + (p.src >= 0 && pts[p.src].direct ? 0 : Land.landNM(p.lat, p.lon, q.lat, q.lon)); p.gc = true; p.nm = g.nm; p.c = g.c1; p.c2 = g.c2; p.arc = a.slice(1, -1);
      }
      cum += p.nm;
    });
    r.total = cum; return r;
  }
  // Đường vẽ: chặng GC thêm các điểm giữa để thành cung
  const drawn = () => R.pts.flatMap(p => [p, ...(p.arc || []).map(q => ({ lat: q.lat, lon: q.lon, kind: 'arc', bad: p.bad, nm: 30 }))]);

  function compute(keep) { // keep: sửa waypoint thì giữ nguyên khung nhìn bản đồ
    save(); const me = ++run; R = null; alts = []; diff = null;
    if (S.from && S.to && keyOf(S.from) !== keyOf(S.to) || S.from && S.to && points().length > 2) {
      R = sail(points(), avoidOf(opt()));
      if (!R.fail) {
        R.pts.forEach((p, i) => { p.label = labelOf(p, i); });
        R.pass = Route.straits(drawn(), R.passes);
        setTimeout(() => { if (me === run) { extra(); renderTotal(); } }, 30); // các phương án khác tính sau, số chính hiện trước
      }
    }
    if (keep !== true) { undo = null; $('undoBtn').hidden = true; say('mapMsg', 'info', ''); }
    map.setRoute(R && !R.fail ? drawn().map(p => ({ i: p.kind === 'wp' || p.kind === 'via' ? R.pts.indexOf(p) : undefined, lat: p.lat, lon: p.lon, kind: p.kind === 'guide' ? 'via' : p.kind, name: p.kind === 'wp' ? (p.named || '').split(',')[0] : p.label })) : [], R && !R.fail ? drawn() : [], keep === true);
    render();
  }
  function labelOf(p, i) {
    if (p.kind === 'port') return p.name;
    if (p.kind === 'guide') return 'Off ' + p.name;
    if (p.name) return p.name;
    const m = Route.nameAt(p);
    return p.named = m ? (m.type === 's' ? m.name : `Off ${m.name}, ${Math.round(m.nm)} NM ${m.dir}`) : '', p.named || 'WP ' + (i + 1);
  }
  // Tuyến đi qua đâu (để gọi tên phương án)
  function viaName(r) {
    const o = [], near = (la0, la1, lo0, lo1) => r.pts.some(p => p.lat > la0 && p.lat < la1 && p.lon > lo0 && p.lon < lo1);
    if (r.passes.includes('suez')) o.push('Suez'); if (r.passes.includes('panama')) o.push('Panama');
    if (near(-50, -33.5, 14, 30)) o.push('Cape of Good Hope'); if (r.passes.includes('magellan')) o.push('Magellan'); else if (near(-62, -54, -76, -60)) o.push('Cape Horn');
    return o;
  }
  function extra() {
    const pts = points(), seen = new Map();
    if (pts.length > 2 || S.fromDirect) { const b = sail([points()[0], points()[pts.length - 1]].map(p => Object.assign({}, p, { direct: false })), avoidOf(opt())); if (!b.fail) diff = Math.round(R.total) - Math.round(b.total); }
    const base = Object.assign({}, S.opt, ALL_ON), cur = avoidOf(opt()).join();
    const go = o => { const k = avoidOf(o).join(); if (!seen.has(k)) { const r = sail(pts, avoidOf(o)); seen.set(k, r.fail ? null : { o, r, k }); } return seen.get(k); };
    const canals = o => { const a = go(o); if (a) for (const x of ['suez', 'panama', 'kiel', 'corinth']) if (a.r.passes.includes(x) && seen.size < 6) canals(Object.assign({}, o, { [x]: false })); };
    canals(base);
    // So các luồng: trên tuyến ngắn nhất và trên tuyến kênh đào đang chọn. Bỏ phương án dài hơn 20% vì không ai đi vòng như vậy.
    const c0 = Object.assign({}, base, { suez: opt().suez, panama: opt().panama });
    for (const o of [base, c0]) { const a = go(o); if (!a) continue;
      for (const g of GROUP) { let q = o, b = a; for (let n = 0; n < 3 && seen.size < 24; n++) { const x = g.find(x => b.r.passes.includes(x)); if (!x) break; q = Object.assign({}, q, { [x]: false }); b = go(q); if (!b) break; if (b.k !== cur && b.r.total > a.r.total * 1.2) { seen.set(b.k, null); break; } } } }
    alts = [...seen.values()].filter(Boolean).sort((a, b) => a.r.total - b.r.total).filter((a, i, l) => a.k === cur || i === 0 || (Math.abs(a.r.total - l[i - 1].r.total) > 10 && !l.some(b => b !== a && b.k === cur && Math.abs(a.r.total - b.r.total) <= 10)));
    if (alts.length < 2) alts = [];
    // Tên: chỉ nêu chỗ khác nhau giữa các phương án; không có gì riêng thì ghi luồng đã tránh
    const has = (a, k) => a.r.passes.includes(k), tags = a => [...viaName(a.r), ...GROUP.flat().filter(k => has(a, k) && k !== 'magellan' && k !== 'makassar' && !(k === 'malacca' && (has(a, 'sunda') || has(a, 'lombok')))).map(short)], all = alts.map(tags);
    alts.forEach((a, i) => { const own = all[i].filter(x => !all.every(l => l.includes(x))), no = Object.keys(ALL_ON).filter(k => !a.o[k]).map(short).filter(x => all.some(l => l.includes(x))); a.t = own.length ? t('a_via')(own.join(' + ')) : no.length ? t('a_no')(no.join(', ')) : t('a_short'); a.on = a.k === cur; });
    // Trùng tên hoặc chỉ là phần đầu của tên khác: ghi thêm luồng đã tránh
    alts.forEach((a, i) => { const no = Object.keys(ALL_ON).filter(k => !a.o[k]).map(short).filter(x => alts.some((b, j) => j !== i && all[j].includes(x) && all[i].every(y => all[j].includes(y)))); if (no.length && a.t.startsWith(t('a_via')(''))) a.t += ' · ' + t('a_no')(no.join(', ')); });
    if (alts.length && !alts.some(a => a.on)) { const a = alts.find(a => Math.abs(a.r.total - R.total) <= 10); if (a) a.on = true; } // đang tắt một kênh mà tuyến này vốn không đi qua
  }

  /* ---------- Giờ ---------- */
  const zoneTz = () => zone === 'utc' ? 'UTC' : zone === 'port' && S.from ? S.from.tz : DEV;
  const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function when(ms, tz, year = true) { const d = new Date(ms + Nav.tzOffset(tz, ms) * 60000); return `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]}${year ? ' ' + d.getUTCFullYear() : ''} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; }
  function off(tz, ms) { const m = Nav.tzOffset(tz, ms), a = Math.abs(m); return 'UTC' + (m < 0 ? '−' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + pad(a % 60) : ''); }
  const round = ms => Math.round(ms / 60000) * 60000;
  const spdOk = () => S.spd >= 0.1 && S.spd <= 60;
  const etaAt = nm => round(depMs + nm / S.spd * 3600000);
  function showDep() { const e = $('dep'); if (document.activeElement === e && !depAuto) return; e.value = new Date(depMs + Nav.tzOffset(zoneTz(), depMs) * 60000).toISOString().slice(0, 16); }
  function tick() { const n = Math.floor(Date.now() / 60000) * 60000; if (!depAuto || n === depMs) return; depMs = n; showDep(); renderEta(); renderWp(); }

  /* ---------- Vẽ màn hình ---------- */
  const kpi = (k, v, wide) => `<div class="kpi${wide ? ' wide' : ''}"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;
  function render() { renderTotal(); renderEta(); renderWp(); renderMore(); }
  const ok = () => R && !R.fail;
  function renderTotal() {
    const b = $('total'); b.classList.toggle('err', !!(R && R.fail)); let h;
    if (!S.from || !S.to) h = `<div class="s" style="margin:0">${t('pick')}</div>`;
    else if (!R) h = `<div class="s" style="margin:0">${t('same')}</div>`;
    else if (R.fail) h = `<div class="v">${esc(R.fail === 'link' ? t('f_link')(points()[R.who].name || Nav.pos(points()[R.who].lat, points()[R.who].lon)) : t('f_path'))}</div>`;
    else {
      const s = [], nv = S.mid.filter(x => x.kind === 'via').length;
      if (diff !== null) s.push(t('diff')((diff < -0.5 ? '−' : '+') + nf(Math.abs(diff)))); if (nv) s.push(t('nvia')(nv)); if (R.pts.some(p => p.bad)) s.push(`<b style="color:var(--err)">${t('badLeg')}</b>`); if (R.river > 0) s.push(t('river')); s.push(t('ref'));
      h = `<div class="v">${nf(R.total)} <small>NM</small></div><div class="s">${s.join(' ')}</div>`;
    }
    b.innerHTML = h;
    $('alts').innerHTML = ok() ? alts.map((a, i) => `<button data-alt="${i}" aria-pressed="${a.on}" class="${a.on ? 'primary' : ''}">${esc(a.t)} · ${nf(a.r.total)} NM${i ? ` (+${nf(Math.round(a.r.total) - Math.round(alts[0].r.total))})` : ''}</button>`).join('') : '';
    $('pinName').textContent = S.from && S.to ? S.from.n + ' → ' + S.to.n : 'DistCal'; $('pinNm').textContent = ok() ? nf(R.total) + ' NM' : '—'; $('pinC').textContent = ok() ? pad(Math.round(R.pts[0].c) % 360, 3) + '°' : '—';
  }
  function renderEta() {
    const good = isFinite(depMs) && depMs; let h = '';
    $('depLine').textContent = good ? `UTC ${when(depMs, 'UTC')} · ${off(zoneTz(), depMs)}${depAuto ? ' · ' + t('auto') : ''}` : t('badDep');
    $('pinEta').textContent = '—';
    if (ok() && !spdOk()) h = `<div class="status err wide">${t('badSpd')}</div>`;
    else if (ok() && good) {
      const m = Math.round(R.total / S.spd * 60), e = etaAt(R.total), D = Math.floor(m / 1440);
      h = kpi(t('dur'), `${D ? D + ' ' + t('d') + ' ' : ''}${Math.floor(m % 1440 / 60)} ${t('h')} ${pad(m % 60)} ${t('m')}`, true) + kpi(t('etaU'), when(e, 'UTC')) + kpi(t('etaL')(S.to.n), `${when(e, S.to.tz)}<br><small>${off(S.to.tz, e)}</small>`);
      $('pinEta').textContent = when(e, S.to.tz, false);
    }
    if (ok()) h += kpi(t('pass'), `<span style="font-size:15px;font-family:var(--sans)">${R.pass.length ? esc(R.pass.join(' → ')) : t('none')}</span>`, true);
    $('eta').innerHTML = h;
  }
  let openRow = -1;
  function renderWp() {
    $('h-wp').textContent = ok() ? t('wpView')(R.pts.length) : t('wpNone'); $('wpReset').hidden = !(S.fromDirect || gcLegs().length || S.mid.some(x => x.kind === 'via' || x.direct));
    for (const id of ['wpAdd', 'wpPort', 'csvBtn', 'copyBtn', 'tapBtn']) $(id).disabled = !ok();
    if (!$('wpBox').open) return;
    const good = spdOk() && depMs, L = ok() ? R.pts : [];
    $('wpList').innerHTML = L.map((p, i) => {
      const last = i === L.length - 1, mine = p.kind === 'via' || p.kind === 'guide', nx = L.slice(i + 1).find(q => q.src >= 0), acts = [];
      if (p.kind !== 'port') acts.push(p.kind !== 'guide' && `<button data-a="edit">${t('edit')}</button>`);
      if (mine) acts.push(`<button data-a="up" aria-label="${t('up')}">↑</button><button data-a="down" aria-label="${t('down')}">↓</button><button data-a="del">${t('del')}</button>`);
      if (p.src >= 0 && !last) acts.push(`<button data-a="direct" aria-pressed="${!!(p.ref ? p.ref.direct : S.fromDirect)}">${esc(t('direct')(nx.label))}</button>`);
      if (!last) acts.push(`<span class="leg" role="group" aria-label="${t('leg')(i + 2)}"><span>${t('leg')(i + 2)}</span><button data-a="rl" aria-pressed="${!p.gc}">RL</button><button data-a="gc" aria-pressed="${!!p.gc}">GC</button></span>`);
      return `<li data-i="${i}" class="${mine ? 'me' : ''}"><span class="n">${i + 1}</span><span class="t">${esc(p.label)}</span><span class="d">${nf(p.cum, 1)}</span><span class="p">${Nav.pos(p.lat, p.lon)}</span>${acts.filter(Boolean).length ? `<button data-a="open" class="dots" aria-expanded="${openRow === i}" aria-label="${t('more')} ${i + 1}">⋯</button>` : ''}
        <span class="c">${good ? (i ? 'ETA ' : 'ETD ') + when(etaAt(p.cum), 'UTC', false) + ' UTC' : ''}${last ? '' : `<br>→ ${p.gc ? 'GC ' : 'RL '}${deg1(p.c)}${p.gc ? ' … ' + deg1(p.c2) : ''} · ${nf(p.nm, 1)} NM`}${p.bad ? ` <span class="bad">${t('badWp')}</span>` : ''}</span>${openRow === i ? `<div class="a">${acts.filter(Boolean).join('')}</div>` : ''}</li>`;
    }).join('');
  }
  const deg1 = v => pad((Math.round(v * 10) / 10 % 360).toFixed(1), 5) + '°';
  function renderMore() {
    if (!S.from || !S.to) { $('gcrl').innerHTML = ''; return; }
    const a = S.from, b = S.to, g = Nav.gc(a.lat, a.lon, b.lat, b.lon), r = Nav.rl(a.lat, a.lon, b.lat, b.lon), c = v => pad((Math.round(v * 10) / 10 % 360).toFixed(1), 5) + '°';
    $('gcrl').innerHTML = `<tr><td>${t('gc')}</td><td>${nf(g.nm, 1)} NM</td><td>${g.approx ? t('anti') : t('c1') + ' ' + c(g.c1)}</td></tr><tr><td>${t('rl')}</td><td>${nf(r.nm, 1)} NM</td><td>${t('c')} ${c(r.c)}</td></tr>` + (ok() ? `<tr><td>${t('sea')}</td><td>${nf(R.total, 1)} NM</td><td></td></tr>` : '');
  }
  function renderMine() {
    $('h-mine').textContent = t('mine_t')(mine.length);
    $('mine').innerHTML = mine.length ? mine.map(p => `<div class="mine" data-id="${p.my}"><div>${esc(p.n)}<small>${Nav.pos(p.lat, p.lon)} · ${off(p.tz, Date.now())}</small></div><button data-m="edit">${t('edit')}</button><button data-m="del">${t('del')}</button></div>`).join('') : `<p class="note">${t('mine_none')}</p>`;
  }
  function renderOpts() { $('opts').innerHTML = Object.keys(OPT).map(k => `<label class="chk sw"><span>${OPT[k]}</span><input type="checkbox" role="switch" data-o="${k}"${opt()[k] ? ' checked' : ''}><i></i></label>`).join(''); }

  /* ---------- Ô tìm cảng ---------- */
  let uid = 0;
  // cur(): cảng đang chọn; pick(p): khi chọn hẳn (p = null: xoá trắng ô)
  function combo(label, cur, pick) {
    const id = 'q' + ++uid, box = document.createElement('div'); box.className = 'suggest field';
    box.innerHTML = `<label for="${id}">${esc(label)}</label><input id="${id}" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}l" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="${esc(t('ph'))}"><div id="${id}l" class="sug" role="listbox"></div>`;
    const inp = box.querySelector('input'), list = box.querySelector('.sug'); let items = [], act = 0;
    const text = () => { const p = cur(); return p ? p.n + (p.c ? ', ' + p.c : '') : ''; };
    const close = () => { list.classList.remove('open'); inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
    const mark = () => { [...list.querySelectorAll('[role=option]')].forEach((e, i) => { e.setAttribute('aria-selected', i === act); if (i === act) { inp.setAttribute('aria-activedescendant', e.id); e.scrollIntoView({ block: 'nearest' }); } }); };
    const show = typed => {
      const q = typed ? inp.value.trim() : ''; act = 0;
      const found = q ? search(q) : recent.map(p => ({ p, a: '' })); items = found.map(x => x.p); if (q) items.push({ add: q });
      const cnt = {}; for (const x of found) { const k = x.p.n + x.p.c; cnt[k] = (cnt[k] || 0) + 1; }
      list.innerHTML = (q ? '' : `<div class="h" role="presentation"><span>${t(recent.length ? 'recent' : 'noRecent')}</span>${recent.length ? `<button type="button" tabindex="-1" data-clear>${t('clear')}</button>` : ''}</div>`) +
        items.map((p, i) => p.add ? `<div role="option" id="${id}o${i}" class="add"><span>${esc(t('addPort')(p.add))}</span></div>` : `<div role="option" id="${id}o${i}" class="${p.my ? 'mine' : ''}"><span>${esc(p.n)}${found[i].a ? ` <small>(${esc(found[i].a)})</small>` : ''}</span><small>${p.my || cnt[p.n + p.c] > 1 ? Nav.pos(p.lat, p.lon) : esc(p.c)}</small></div>`).join('');
      list.scrollTop = 0; list.classList.add('open'); inp.setAttribute('aria-expanded', 'true'); if (q) mark();
      else act = -1;
    };
    const choose = p => {
      close(); if (!p) return;
      if (p.add) { inp.blur(); return askPoint({ port: true, name: p.add.charAt(0).toUpperCase() + p.add.slice(1) }, q => { addRecent(q); pick(q); inp.value = text(); }); }
      addRecent(p); pick(p); inp.value = text(); inp.blur();
    };
    inp.value = text();
    inp.addEventListener('focus', () => { inp.select(); show(false); });
    inp.addEventListener('click', () => { if (!list.classList.contains('open')) show(false); });
    inp.addEventListener('input', () => show(true));
    inp.addEventListener('blur', () => { close(); if (!inp.value.trim() && cur()) pick(null); inp.value = text(); });
    inp.addEventListener('keydown', e => {
      if (e.isComposing || !list.classList.contains('open')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (items.length) { act = act < 0 ? (e.key === 'ArrowDown' ? 0 : items.length - 1) : (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; mark(); } }
      else if (e.key === 'Enter') choose(items[act]); else if (e.key === 'Escape') close(); else return;
      e.preventDefault();
    });
    list.addEventListener('mousedown', e => e.preventDefault()); // giữ con trỏ trong ô để danh sách không đóng trước cú chạm
    list.addEventListener('click', e => { if (e.target.closest('[data-clear]')) { recent = []; set('recent', recent); return show(false); } const o = e.target.closest('[role=option]'); if (o) choose(items[+o.id.slice(id.length + 1)]); });
    return box;
  }
  const btn = (txt, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; if (label) { b.setAttribute('aria-label', label); b.title = label; } b.addEventListener('click', fn); return b; };
  function buildRows(focus) {
    const box = $('rows'); box.textContent = '';
    const row = (...x) => { const r = document.createElement('div'); r.className = 'prow'; r.append(...x); box.append(r); return r; };
    row(combo(t('from'), () => S.from, p => { S.from = p; if (!p) S.fromDirect = false; compute(); showDep(); }), btn('⇅', t('swap'), swap));
    const g = S.mid.filter(x => x.kind === 'guide'), bar = document.createElement('div'); bar.className = 'pmid';
    bar.append(btn(t('addMid'), '', () => { S.mid.push({ kind: 'guide', p: null }); buildRows(S.mid.length - 1); })); box.append(bar);
    g.forEach((x, i) => {
      const r = row(combo(t('mid') + (g.length > 1 ? ' ' + (i + 1) : ''), () => x.p, p => { x.p = p; compute(); }));
      if (i) r.append(btn('↑', t('up'), () => { move(x, g[i - 1]); })); if (i < g.length - 1) r.append(btn('↓', t('down'), () => { move(x, g[i + 1]); }));
      r.append(btn('✕', t('del'), () => { S.mid.splice(S.mid.indexOf(x), 1); changed(); }));
      if (S.mid[focus] === x) r.querySelector('input').focus();
    });
    row(combo(t('to'), () => S.to, p => { S.to = p; compute(); }));
  }
  const changed = () => { openRow = -1; buildRows(); compute(); };
  const move = (a, b) => { const i = S.mid.indexOf(a), j = S.mid.indexOf(b); S.mid[i] = b; S.mid[j] = a; changed(); };
  function swap() {
    // direct gắn ở đầu chặng: đảo chiều thì chuyển sang đầu kia
    const d = [S.fromDirect, ...S.mid.map(x => x.direct)].reverse(); S.mid.reverse(); S.fromDirect = d[0]; S.mid.forEach((x, i) => { x.direct = d[i + 1]; });
    [S.from, S.to] = [S.to, S.from]; changed(); showDep(); renderEta();
  }

  /* ---------- Waypoint tự thêm ---------- */
  function insertVia(v) { // chèn vào chặng mà đi vòng qua điểm mới tốn ít nhất
    let b = 1e9, at = 0, seen = 0; const real = S.mid.filter(x => x.kind === 'via' || x.p);
    R.pts.forEach((p, i) => { if (p.src > 0) seen = p.src; const q = R.pts[i + 1]; if (!q) return; const d = Nav.gc(p.lat, p.lon, v.lat, v.lon).nm + Nav.gc(v.lat, v.lon, q.lat, q.lon).nm - Nav.gc(p.lat, p.lon, q.lat, q.lon).nm; if (d < b - 1e-6) { b = d; at = seen; } });
    return at ? S.mid.indexOf(real[at - 1]) + 1 : 0;
  }
  function addVia(v, pos) {
    if (!ok()) return false;
    const x = { kind: 'via', lat: v.lat, lon: Nav.wrap(v.lon), name: v.name || '' }, m = S.mid.slice(); m.splice(pos === undefined ? insertVia(x) : pos, 0, x);
    const r = Route.plan(points(m), avoidOf(opt())); if (r.fail) { say('wpMsg', 'err', t('wpFail')); return false; }
    S.mid = m; openRow = -1; compute(true); say('wpMsg', 'ok', t('wpOn')(R.pts.find(p => p.ref === x).label)); return true;
  }
  const say = (id, cls, msg) => { const e = $(id); e.className = 'status ' + cls; e.textContent = msg; };
  // Dời waypoint thứ i: điểm tự thêm thì đổi toạ độ, điểm app sinh ra thì thành điểm của người dùng
  function moveWp(i, v) {
    const p = R.pts[i], x = p.ref, gc = S.gc, c = q => q.lat.toFixed(3) + ',' + Nav.wrap(q.lon).toFixed(3);
    if (gcLegs().length) S.gc = { k: gc.k, l: gc.l.map(z => z.split('>').map(y => y === c(p) ? c(v) : y).sort().join('>')) }; // chặng GC ở hai bên vẫn là GC
    let good;
    if (!x) { let s = 0; for (let k = 0; k <= i; k++) if (R.pts[k].src > 0) s = R.pts[k].src; const real = S.mid.filter(z => z.kind === 'via' || z.p); good = addVia(v, s ? S.mid.indexOf(real[s - 1]) + 1 : 0); }
    else { const old = Object.assign({}, x); Object.assign(x, v); good = !Route.plan(points(), avoidOf(opt())).fail; if (good) compute(true); else { Object.assign(x, old); say('wpMsg', 'err', t('wpFail')); } }
    if (!good) S.gc = gc; return good;
  }
  let undo = null;
  function dragWp(i, la, lo) {
    const p = R.pts[i], old = { k: pairKey(), mid: S.mid.map(x => Object.assign({}, x)), gc: S.gc, d: S.fromDirect };
    const good = !Land.inLand(la, lo) && moveWp(i, { lat: la, lon: lo, name: p.kind === 'via' ? p.name : '' });
    if (good) { undo = old; const q = R.pts.find(q => q.src >= 0 && Math.abs(q.lat - la) < 1e-9 && Math.abs(Nav.wrap(q.lon - lo)) < 1e-9); say('mapMsg', 'ok', t('moved')(q ? q.label : '', Nav.pos(la, lo), nf(R.total))); } else say('mapMsg', 'err', t('wpFail'));
    $('undoBtn').hidden = !undo; return good;
  }
  $('undoBtn').addEventListener('click', () => { if (undo && undo.k === pairKey()) { S.mid = undo.mid; S.gc = undo.gc; S.fromDirect = undo.d; openRow = -1; buildRows(); compute(true); } undo = null; $('undoBtn').hidden = true; say('mapMsg', 'info', ''); });
  $('wpList').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.closest('li').dataset.i, p = R.pts[i], x = p.ref, a = b.dataset.a;
    if (a === 'open') { openRow = openRow === i ? -1 : i; renderWp(); const f = $('wpList').querySelector(`li[data-i="${i}"] .dots`); if (f) f.focus(); return; }
    if (a === 'gc' || a === 'rl') { const k = legKey(p, R.pts[i + 1]), l = gcLegs().filter(z => z !== k); if (a === 'gc') l.push(k); S.gc = { k: pairKey(), l }; compute(true); const f = $('wpList').querySelector(`li[data-i="${i}"] [data-a=${a}]`); if (f) f.focus({ preventScroll: true }); return; }
    if (a === 'direct') { if (x) x.direct = !x.direct; else S.fromDirect = !S.fromDirect; openRow = -1; return compute(true); }
    if (a === 'del') { S.mid.splice(S.mid.indexOf(x), 1); return changed(); }
    if (a === 'up' || a === 'down') { const k = S.mid.indexOf(x), n = k + (a === 'up' ? -1 : 1); if (n >= 0 && n < S.mid.length) move(x, S.mid[n]); return; }
    askPoint({ edit: true, name: p.kind === 'via' ? p.name : p.named, lat: p.lat, lon: p.lon }, q => { moveWp(i, { lat: q.lat, lon: q.lon, name: q.n }); });
  });
  $('wpAdd').addEventListener('click', () => askPoint({}, q => addVia({ lat: q.lat, lon: q.lon, name: q.n })));
  $('wpPort').addEventListener('click', () => {
    const b = $('wpFind'); b.hidden = !b.hidden; if (b.hidden) return; b.textContent = '';
    const c = combo(t('wp_find'), () => null, p => { if (p) { b.hidden = true; addVia({ lat: p.lat, lon: p.lon, name: p.n }); } }); c.style.flex = '1'; b.append(c); c.querySelector('input').focus();
  });
  $('wpReset').addEventListener('click', () => { S.mid = S.mid.filter(x => x.kind === 'guide'); S.mid.forEach(x => { x.direct = false; }); S.fromDirect = false; S.gc = null; say('wpMsg', 'info', ''); changed(); });
  $('wpBox').addEventListener('toggle', renderWp);
  // PC: mở sẵn waypoint; các mục ở cột phải mở mục này thì mục kia tự đóng. Điện thoại: thu gọn như cũ
  const wide = matchMedia('(min-width:1100px) and (min-height:600px)');
  const side = () => { if (wide.matches) $('mapMsg').before($('eta')); else $('c-eta').append($('eta')); // PC: kết quả ETA nằm ngay dưới bản đồ
    document.querySelectorAll('.side details').forEach(d => { if (wide.matches) d.setAttribute('name', 'side'); else d.removeAttribute('name'); }); if (wide.matches && !document.querySelector('.side details[open]')) $('wpBox').open = true; };
  wide.addEventListener('change', side); side();

  /* ---------- Hộp nhập cảng / waypoint ---------- */
  let done = null, ask = {}, tzTouched = false;
  const putDeg = (v, d, m, h, ps, ng) => { let T = Math.round(Math.abs(v) * 6000); $(d).value = Math.floor(T / 6000); $(m).value = +(T % 6000 / 100).toFixed(2); $(h).value = v < 0 ? ng : ps; };
  function putPos(la, lo) { putDeg(la, 'dLaD', 'dLaM', 'dLaH', 'N', 'S'); putDeg(Nav.wrap(lo), 'dLoD', 'dLoM', 'dLoH', 'E', 'W'); guessTz(); }
  const readDeg = (d, m, h, max) => { const D = $(d).value, M = $(m).value || '0', v = +D + M / 60; return D !== '' && +D >= 0 && +M >= 0 && +M < 60 && v <= max ? (/[SW]/.test($(h).value) ? -v : v) : NaN; };
  function guessTz() { if (tzTouched) return; const lo = readDeg('dLoD', 'dLoM', 'dLoH', 180); $('dTz').value = isNaN(lo) ? '' : Nav.zoneOf(lo); }
  // o: {port, edit, name, lat, lon, tz, my}; cb nhận {n, lat, lon, tz, my?}
  function askPoint(o, cb) {
    ask = o; done = cb; tzTouched = o.tz !== undefined; $('dlgF').reset(); say('dMsg', '', '');
    $('dlgT').textContent = t(o.port ? (o.my ? 'd_portE' : 'd_port') : o.edit ? 'd_wpE' : 'd_wp'); $('dTzF').hidden = !o.port; $('dName').value = o.name || '';
    if (o.lat !== undefined) putPos(o.lat, o.lon); if (o.tz !== undefined) $('dTz').value = o.tz;
    $('dlg').showModal(); $(o.name && o.lat === undefined ? 'dLaD' : 'dName').focus();
  }
  $('dTz').addEventListener('input', () => { tzTouched = true; });
  for (const id of ['dLoD', 'dLoM', 'dLoH']) $(id).addEventListener('input', guessTz);
  $('dCancel').addEventListener('click', () => $('dlg').close());
  function gps(msg, still, put) { // still(): còn cần vị trí này không (hộp nhập có thể đã đóng)
    if (!navigator.geolocation) return say(msg, 'err', t('g_no'));
    say(msg, 'info', t('g_wait'));
    navigator.geolocation.getCurrentPosition(p => { if (!still()) return; put(p.coords.latitude, p.coords.longitude); say(msg, 'ok', t('g_ok')(Math.round(p.coords.accuracy))); },
      e => say(msg, 'err', t(e.code === 1 ? 'g_deny' : 'g_time')), { enableHighAccuracy: true, timeout: 90000, maximumAge: 0 });
  }
  $('dGps').addEventListener('click', () => { const me = done; gps('dMsg', () => me === done && $('dlg').open, putPos); });
  const canSail = p => Route.plan([{ lat: p.lat, lon: p.lon, kind: 'port', user: true }, { lat: 1.2, lon: 103.85, kind: 'port' }], []).fail !== 'link';
  $('dlgF').addEventListener('submit', e => {
    e.preventDefault(); const n = $('dName').value.trim().replace(/[|\n]/g, ' '), lat = readDeg('dLaD', 'dLaM', 'dLaH', 90), lon = readDeg('dLoD', 'dLoM', 'dLoH', 180), tz = +$('dTz').value;
    if (ask.port && !n) return say('dMsg', 'err', t('e_name')); if (isNaN(lat) || isNaN(lon)) return say('dMsg', 'err', t('e_pos'));
    let q = { n, lat, lon };
    if (ask.port) {
      if ($('dTz').value === '' || !(tz >= -12 && tz <= 14)) return say('dMsg', 'err', t('e_tz')); if (!canSail(q)) return say('dMsg', 'err', t('f_link')(n));
      q = { n, c: '', lat, lon, tz, my: ask.my || 'm' + Date.now().toString(36) }; if (!putMine(q)) return say('dMsg', 'err', t('e_save'));
    }
    $('dlg').close(); done(q);
  });
  function putMine(q) {
    const i = mine.findIndex(x => x.my === q.my), l = mine.slice(); if (i < 0) l.push(q); else l[i] = q; if (!set('mine', l)) return false; mine = l;
    if (i >= 0) { const up = p => p && p.my === q.my ? q : p; S.from = up(S.from); S.to = up(S.to); S.mid.forEach(x => { if (x.p) x.p = up(x.p); }); recent = recent.map(up); set('recent', recent); changed(); }
    renderMine(); return true;
  }
  $('mineAdd').addEventListener('click', () => askPoint({ port: true }, () => {}));
  $('mine').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const p = mine.find(x => x.my === b.closest('[data-id]').dataset.id);
    if (b.dataset.m === 'edit') return askPoint({ port: true, my: p.my, name: p.n, lat: p.lat, lon: p.lon, tz: p.tz }, () => {});
    if (!confirm(t('delQ')(p.n))) return; mine = mine.filter(x => x !== p); set('mine', mine); recent = recent.filter(x => x.my !== p.my); set('recent', recent); renderMine();
  });
  $('mineIO').addEventListener('click', () => { $('ioTxt').value = mine.map(p => [p.n, Nav.dm(p.lat, 'N', 'S'), Nav.dm(p.lon, 'E', 'W'), (p.tz < 0 ? '' : '+') + p.tz].join(' | ')).join('\n'); say('ioMsg', '', ''); $('io').showModal(); });
  $('ioClose').addEventListener('click', () => $('io').close());
  $('ioCopy').addEventListener('click', () => copy($('ioTxt').value, 'ioMsg'));
  $('ioLoad').addEventListener('click', () => {
    const bad = []; let n = 0; const deg = (s, re, max) => { const m = (s || '').trim().toUpperCase().match(re); if (!m) return NaN; const v = +m[1] + (+m[2] || 0) / 60; return (+m[2] || 0) < 60 && v <= max ? (/[SW]/.test(m[3]) ? -v : v) : NaN; };
    $('ioTxt').value.split(/\r?\n/).forEach((l, i) => {
      if (!l.trim()) return; const [a, b, c, d] = l.split('|'), lat = deg(b, /^(\d+(?:\.\d+)?)[^\d]*(\d+(?:\.\d+)?)?[^\dNS]*([NS])$/, 90), lon = deg(c, /^(\d+(?:\.\d+)?)[^\d]*(\d+(?:\.\d+)?)?[^\dEW]*([EW])$/, 180), tz = d && d.trim() ? +d.trim().replace('−', '-') : Nav.zoneOf(lon);
      if (!a.trim() || isNaN(lat) || isNaN(lon) || !(tz >= -12 && tz <= 14) || !canSail({ lat, lon })) return bad.push(i + 1);
      const old = mine.find(x => x.n === a.trim()); if (!putMine({ n: a.trim().slice(0, 60), c: '', lat, lon, tz, my: old ? old.my : 'm' + Date.now().toString(36) + i })) return bad.push(i + 1); n++;
    });
    say('ioMsg', bad.length ? 'err' : 'ok', t('io_ok')(n, bad));
  });

  /* ---------- Khoảng cách 2 điểm (nối thẳng, không tìm đường) ---------- */
  const PP = ['pAaD', 'pAaM', 'pAaH', 'pAoD', 'pAoM', 'pAoH', 'pBaD', 'pBaM', 'pBaH', 'pBoD', 'pBoM', 'pBoH'];
  function renderPp() {
    const v = ['pAa', 'pAo', 'pBa', 'pBo'].map((p, i) => readDeg(p + 'D', p + 'M', p + 'H', i % 2 ? 180 : 90)), deg = x => pad((Math.round(x * 10) / 10 % 360).toFixed(1), 5) + '°';
    if (v.some(isNaN)) { const full = ['pAaD', 'pAoD', 'pBaD', 'pBoD'].every(id => $(id).value !== ''); $('ppOut').innerHTML = `<div class="status ${full ? 'err' : 'info'} wide">${t(full ? 'e_pos' : 'pp_fill')}</div>`; $('ppHow').hidden = true; return; }
    $('ppHow').hidden = false;
    const g = Nav.gc(...v), l = Nav.rl(...v);
    $('ppOut').innerHTML = kpi(t('rl'), `${nf(l.nm, 1)} NM<br><small>${t('c')} ${deg(l.c)}</small>`) + kpi(t('gc'), `${nf(g.nm, 1)} NM<br><small>${g.approx ? t('anti') : `${t('c1')} ${deg(g.c1)}<br>${t('c2')} ${deg(g.c2)}`}</small>`);
    if (!$('ppHow').open) return;
    const x = Steps.steps(...v, lang === 'vi');
    const fr = s => esc(s).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, '<span class="fr"><span>$1</span><span>$2</span></span>').replace(/ (−\u00a0[^\n]*?)(?= −\u00a0|\n|$)/g, ' <span class="tm">$1</span>'); // {tử|mẫu} → phân số; '−' + dấu cách cứng: số hạng đi liền dấu trừ khi xuống dòng
    $('ppSteps').innerHTML = x.map(s => `<h3>${esc(s.t)}</h3><p class="note" style="margin:0">${esc(s.note)}</p><ol>${s.s.map(r => `<li><b>${esc(r[0])}</b><div class="fx">${fr(r[1])}</div>${r[2] ? `<div class="su">= ${fr(r[2].replace(/^= /, ''))}</div>` : ''}<div class="re">${esc(r[3])}</div></li>`).join('')}</ol>`).join('') + (x.length > 1 ? `<p class="note">${t('pp_cmp')(...[x[0].d, l.nm, x[1].d, g.nm].map(k => nf(k, 1)))}</p>` : '');
  }
  $('ppHow').addEventListener('toggle', renderPp);
  PP.forEach((id, i) => { const v = get('pp', [])[i]; if (v !== undefined) $(id).value = v; $(id).addEventListener('input', () => { say('ppMsg', '', ''); set('pp', PP.map(k => $(k).value)); renderPp(); }); });
  document.querySelectorAll('[data-pp]').forEach(b => b.addEventListener('click', () => gps('ppMsg', () => true, (la, lo) => { const p = 'p' + b.dataset.pp; putDeg(la, p + 'aD', p + 'aM', p + 'aH', 'N', 'S'); putDeg(lo, p + 'oD', p + 'oM', p + 'oH', 'E', 'W'); set('pp', PP.map(k => $(k).value)); renderPp(); })));

  /* ---------- Xuất ---------- */
  async function copy(s, msg) {
    try { await navigator.clipboard.writeText(s); say(msg, 'ok', t('copied')); } catch (e) { // máy cũ hoặc trang không an toàn
      const a = document.createElement('textarea'); a.value = s; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); const k = document.execCommand('copy'); a.remove(); say(msg, k ? 'ok' : 'err', t(k ? 'copied' : 'copyFail')); }
  }
  function head() {
    const h = [[t('from'), S.from.n + (S.from.c ? ', ' + S.from.c : '')], [t('to'), S.to.n + (S.to.c ? ', ' + S.to.c : '')], [t('dist') + ' (NM)', R.total]];
    if (spdOk() && depMs) { const e = etaAt(R.total); h.push(['Speed (kn)', S.spd], ['ETD (UTC)', when(depMs, 'UTC')], ['ETA (UTC)', when(e, 'UTC')], [t('etaL')(S.to.n), when(e, S.to.tz) + ' ' + off(S.to.tz, e)]); }
    return h;
  }
  const rows = () => R.pts.map((p, i, l) => [i + 1, p.label, Nav.dm(p.lat, 'N', 'S'), Nav.dm(Nav.wrap(p.lon), 'E', 'W'), i < l.length - 1 ? (p.gc ? 'GC' : 'RL') : '', i < l.length - 1 ? p.c : '', i < l.length - 1 ? p.nm : '', p.cum, spdOk() && depMs ? when(etaAt(p.cum), 'UTC') : '']);
  function csv() {
    const dec = (1.5).toLocaleString(navigator.language).charAt(1) === ',' ? ',' : '.', sep = dec === ',' ? ';' : ','; // Excel bản Việt: số dùng dấu phẩy, cột ngăn bằng ;
    const c = v => typeof v === 'number' ? String(Number.isInteger(v) ? v : v.toFixed(1)).replace('.', dec) : '"' + (/^[=+\-@]/.test(v) ? "'" : '') + String(v).replace(/"/g, '""') + '"';
    return '\ufeff' + [...head(), [], [t('x_no'), t('name'), 'Latitude', 'Longitude', 'GC/RL', 'Course', t('x_leg'), t('x_cum'), 'ETA (UTC)'], ...rows(), [], [t('x_end')]].map(r => r.map(c).join(sep)).join('\r\n') + '\r\n';
  }
  function plain() {
    return [...head().map(([k, v]) => `${k}: ${typeof v === 'number' ? +v.toFixed(1) : v}`), '', ...rows().map(r => `${r[0]}. ${r[1]} | ${r[2]} ${r[3]}${r[4] === '' ? '' : ` | ${r[4]} ${pad(r[5].toFixed(1), 5)}° ${r[6].toFixed(1)} NM`} | ${r[7].toFixed(1)} NM${r[8] ? ' | ' + r[8] + ' UTC' : ''}`), '', t('x_end')].join('\n');
  }
  $('csvBtn').addEventListener('click', async () => {
    const name = `DistCal_${fold(S.from.n)}_${fold(S.to.n)}.csv`.replace(/ /g, '-'), f = new File([csv()], name, { type: 'text/csv' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { return await navigator.share({ files: [f], title: name }); } catch (e) { if (e.name === 'AbortError') return; } } // không chia sẻ được thì tải về
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say('wpMsg', 'ok', t('saved')(name));
  });
  $('copyBtn').addEventListener('click', () => copy(plain(), 'wpMsg'));

  /* ---------- Bản đồ ---------- */
  const MAPC = { dark: { sea: '#0a2340', land: '#4a5568', coast: '#8fa3bd', grid: 'rgba(180,205,235,.14)', text: '#eaf1fb', halo: '#06152a', route: '#35d07f', bad: '#ff6b6b', pin: '#ffd166', via: '#ff9f43' },
    light: { sea: '#cfe6f2', land: '#e9dfc4', coast: '#8a8f86', grid: 'rgba(30,60,90,.16)', text: '#12263a', halo: '#ffffff', route: '#0b63b5', bad: '#c81e1e', pin: '#b3123a', via: '#b45309' },
    night: { sea: '#080000', land: '#3a0c0c', coast: '#7a1c1c', grid: 'rgba(255,60,60,.14)', text: '#ff5a5a', halo: '#000000', route: '#ff3b3b', bad: '#ffb3b3', pin: '#ff8080', via: '#ff8080' } };
  const map = RouteMap($('map'), { land: Land.rings(), colors: () => { const c = document.body.classList; return c.contains('night') ? MAPC.night : c.contains('t2') || c.contains('t3') ? MAPC.light : MAPC.dark; },
    onMove: dragWp,
    onTap: (la, lo) => { tapMode(false); if (!addVia({ lat: la, lon: lo })) $('tapBtn').textContent = t('wpFail'); } });
  function tapMode(on) { map.tapMode = on; $('map').classList.toggle('tap', on); $('tapBtn').setAttribute('aria-pressed', on); $('tapBtn').textContent = t(on ? 'tapOn' : 'tap'); }
  $('tapBtn').addEventListener('click', () => tapMode(!map.tapMode));
  $('zIn').addEventListener('click', () => map.zoomBy(1.6)); $('zOut').addEventListener('click', () => map.zoomBy(1 / 1.6)); $('zFit').addEventListener('click', () => map.fit());

  /* ---------- Sự kiện khác ---------- */
  $('alts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.pick = { k: pairKey(), o: Object.assign({}, alts[+b.dataset.alt].o) }; renderOpts(); compute(); });
  $('opts').addEventListener('change', e => { const k = e.target.dataset.o; if (opt() !== S.opt) S.pick.o[k] = e.target.checked; S.opt[k] = e.target.checked; compute(); });
  $('spd').addEventListener('input', e => { S.spd = +e.target.value; save(); renderEta(); renderWp(); });
  $('zone').addEventListener('change', e => { zone = e.target.value; if (!depMs) return; $('dep').blur(); showDep(); renderEta(); });
  $('dep').addEventListener('input', e => { depAuto = false; const v = e.target.value; depMs = v ? Nav.fromLocal(Date.parse(v + 'Z'), zoneTz()) : 0; renderEta(); renderWp(); });
  $('nowBtn').addEventListener('click', () => { depAuto = true; depMs = 0; tick(); });
  setInterval(tick, 1000); document.addEventListener('visibilitychange', tick);

  const themeColor = () => { document.querySelector('meta[name=theme-color]').content = document.body.classList.contains('night') ? '#000000' : getComputedStyle(document.body).getPropertyValue('--bg').trim(); map.draw(); };
  function setTheme(m) { document.body.classList.remove('t1', 't2', 't3'); if (m) document.body.classList.add(m); for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.theme === m); themeColor(); }
  $('nightBtn').addEventListener('click', () => { $('nightBtn').setAttribute('aria-pressed', document.body.classList.toggle('night')); themeColor(); });
  setTheme((document.body.className.match(/\bt[123]\b/) || [''])[0]);
  $('themes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setTheme(b.dataset.theme); try { localStorage.setItem('dist_theme', b.dataset.theme); } catch (x) {} });
  $('fx').checked = !document.documentElement.classList.contains('noglass');
  $('fx').addEventListener('change', e => { document.documentElement.classList.toggle('noglass', !e.target.checked); try { localStorage.setItem('dist_fx', e.target.checked ? '1' : '0'); } catch (x) {} });
  function applyLang() {
    document.documentElement.lang = lang; $('langBtn').textContent = lang === 'vi' ? 'EN' : 'VI';
    for (const e of document.querySelectorAll('[data-i18n]')) { const v = t(e.dataset.i18n); if (e.dataset.i18n === 'inst_body') e.innerHTML = v; else e.textContent = v; }
    $('zone').innerHTML = [['dev', 'z_dev'], ['utc', 'z_utc'], ['port', 'z_port']].map(([v, k]) => `<option value="${v}">${t(k)}</option>`).join(''); $('zone').value = zone;
    $('wpFind').hidden = true; tapMode(false); say('wpMsg', 'info', ''); buildRows(); renderOpts(); renderMine(); renderPp(); if (ok()) extra(); render();
  }
  $('langBtn').addEventListener('click', () => { lang = lang === 'vi' ? 'en' : 'vi'; try { localStorage.setItem('dist_lang', lang); } catch (e) {} applyLang(); if (!$('userCount').hidden) showUserCount(); });
  const TABS = [$('tabRoute'), $('tabPp')];
  function setTab(i, focus) { document.body.classList.toggle('pp', i === 1); $('solo').hidden = i !== 1; TABS.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); if (focus) TABS[i].focus(); scrollTo(0, 0); }
  TABS.forEach((b, i) => { b.addEventListener('click', () => setTab(i)); b.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) setTab(1 - i, true); }); });
  setTab(0); $('ppHow').open = matchMedia('(min-width:900px)').matches; // màn rộng có chỗ bên phải nên mở sẵn lời giải
  const updatePin = () => { $('pin').hidden = document.querySelector('header').getBoundingClientRect().bottom >= 0; };
  addEventListener('scroll', updatePin, { passive: true }); addEventListener('resize', updatePin); updatePin();
  $('pinName').addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  document.addEventListener('touchstart', () => {}, { passive: true }); // iPhone chỉ hiện trạng thái :active khi trang có nghe touchstart
  if (S.spd) $('spd').value = S.spd;
  depMs = Math.floor(Date.now() / 60000) * 60000; showDep(); applyLang(); if (S.from && S.to) compute();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    const APP_VER = 'dist-v7'; // luôn tăng cùng VERSION trong sw.js và ?v= trong index.html
    const checkUpdate = async () => {
      if (!navigator.onLine || document.hidden) return;
      try { const v = ((await (await fetch('sw.js?t=' + Date.now(), { cache: 'no-store' })).text()).match(/VERSION = '([^']+)'/) || [])[1]; if (v && v !== APP_VER) $('updBar').hidden = false; } catch (e) {} // mạng lỗi: lần sau kiểm tra lại
    };
    $('updBar').addEventListener('click', async () => {
      $('updBar').disabled = true; $('updBar').textContent = t('updating');
      try {
        const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); const w = r && (r.installing || r.waiting); // chờ tải xong trọn bộ bản mới, tối đa 60 s vì dữ liệu hơn 1 MB
        if (w) await Promise.race([new Promise(k => { w.onstatechange = () => { if (w.state === 'activated' || w.state === 'redundant') k(); }; }), new Promise(k => setTimeout(k, 60000))]);
      } catch (e) {}
      location.replace(location.pathname + '?u=' + Date.now());
    });
    if (/[?&]u=/.test(location.search)) history.replaceState(null, '', location.pathname);
    checkUpdate(); document.addEventListener('visibilitychange', checkUpdate); addEventListener('online', checkUpdate);
  }
})();
