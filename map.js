// map.js — bản đồ giả lập Mercator vẽ trên canvas (bản đầu do Codex viết)
(function (root) {
  'use strict';

  // Chuyển vĩ độ sang Mercator, giới hạn ở ±80°.
  function merc(lat) {
    lat = Math.max(-80, Math.min(80, lat)) * Math.PI / 180;
    return Math.log(Math.tan(Math.PI / 4 + lat / 2)) * 180 / Math.PI;
  }
  function norm(lon) { return ((lon + 180) % 360 + 360) % 360 - 180; }

  function RouteMap(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d'), rings = [], route = [], legs = [];
    var w = 0, h = 0, scale = 1, cx = 110, cy = 0, raf = 0, hidden = true;
    var pointers = new Map(), start = null, lastTap = 0, held = null; // held: waypoint đang kéo
    canvas.style.touchAction = 'none';

    (opts.land || []).forEach(function (a) {
      var p = new Float32Array(a.length), minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (var i = 0; i < a.length; i += 2) {
        p[i] = a[i]; p[i + 1] = merc(a[i + 1]);
        minX = Math.min(minX, p[i]); maxX = Math.max(maxX, p[i]);
        minY = Math.min(minY, p[i + 1]); maxY = Math.max(maxY, p[i + 1]);
      }
      rings.push({ p: p, x0: minX, x1: maxX, y0: minY, y1: maxY });
    });

    function draw() {
      raf = 0;
      var nw = canvas.clientWidth, nh = canvas.clientHeight;
      cy = Math.max(-merc(80), Math.min(merc(80), cy));
      if (!nw || !nh) { hidden = true; return; }
      if (hidden) { w = nw; h = nh; hidden = false; fit(); }
      if (nw !== w || nh !== h) { w = nw; h = nh; }
      var dpr = root.devicePixelRatio || 1, pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var c = typeof opts.colors === 'function' ? opts.colors() : {};
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = c.sea || '#b9dced'; ctx.fillRect(0, 0, w, h);
      var top = cy + (h / 2) / scale, bot = cy - (h / 2) / scale;
      var step = scale > 100 ? 1 : scale > 40 ? 5 : scale > 12 ? 10 : 30;
      ctx.strokeStyle = c.grid || 'rgba(80,100,120,.25)'; ctx.lineWidth = 1;
      ctx.fillStyle = c.text || '#456'; ctx.font = '10px system-ui';
      for (var lon = Math.ceil((cx - w / 2 / scale) / step) * step; lon <= cx + w / 2 / scale; lon += step) {
        var gx = w / 2 + (lon - cx) * scale;
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
        ctx.fillText(norm(lon) + '°', Math.max(1, Math.min(w - 32, gx + 2)), h - 3);
      }
      for (var lat = Math.ceil(-80 / step) * step; lat <= 80; lat += step) {
        var gy = h / 2 - (merc(lat) - cy) * scale;
        if (gy < 0 || gy > h) continue;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
        ctx.fillText(lat + '°', 3, Math.max(10, Math.min(h - 3, gy - 2)));
      }
      // Gom các vòng còn thấy được để tô theo quy tắc chẵn-lẻ.
      ctx.beginPath();
      rings.forEach(function (r) {
        var k0 = Math.floor((cx - w / 2 / scale - r.x1) / 360), k1 = Math.ceil((cx + w / 2 / scale - r.x0) / 360);
        for (var k = k0; k <= k1; k++) {
          if (r.x1 + 360 * k < cx - w / 2 / scale || r.x0 + 360 * k > cx + w / 2 / scale || r.y1 < bot || r.y0 > top) continue;
          var p = r.p, lx = NaN, ly = NaN;
          for (var j = 0; j < p.length; j += 2) {
            var x = w / 2 + (p[j] + 360 * k - cx) * scale, y = h / 2 - (p[j + 1] - cy) * scale;
            if (isNaN(lx) || Math.hypot(x - lx, y - ly) >= .7) { if (isNaN(lx)) ctx.moveTo(x, y); else ctx.lineTo(x, y); lx = x; ly = y; }
          }
          ctx.closePath();
        }
      });
      ctx.fillStyle = c.land || '#d8d3bd'; ctx.fill('evenodd');
      ctx.strokeStyle = c.coast || '#8a9b9d'; ctx.lineWidth = .6; ctx.stroke();

      var placed = [];
      function label(p, x, y) {
        if (!p.name) return;
        ctx.font = '12px system-ui'; var tw = ctx.measureText(p.name).width, left = x + 12 + tw > w, lx = left ? x - 10 - tw : x + 10, box = [lx - 2, y - 16, lx + tw + 2, y + 2];
        if (p.kind !== 'port' && placed.some(function (b) { return box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]; })) return;
        placed.push(box); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = c.halo || '#fff'; ctx.strokeText(p.name, lx, y - 5); ctx.fillStyle = c.text || '#222'; ctx.fillText(p.name, lx, y - 5);
      }
      function xy(p) { return [w / 2 + (p.lon - cx) * scale, h / 2 - (merc(p.lat) - cy) * scale]; }
      for (var q = 0; q < route.length - 1; q++) {
        var a = xy(route[q]), b = xy(route[q + 1]), bad = legs[q] && legs[q].bad;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineWidth = 7; ctx.strokeStyle = c.halo || '#fff'; ctx.setLineDash([]); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineWidth = 3; ctx.strokeStyle = bad ? (c.bad || '#d33') : (c.route || '#2878c8'); ctx.setLineDash(bad ? [7, 5] : []); ctx.stroke(); ctx.setLineDash([]);
      }
      route.forEach(function (p) {
        if (p.kind === 'arc') return;
        var z = xy(p), x = z[0], y = z[1]; ctx.fillStyle = p.kind === 'via' ? (c.via || c.pin || '#e90') : (c.pin || '#e33'); ctx.strokeStyle = c.halo || '#fff'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (p.kind === 'via') { ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath(); }
        else ctx.arc(x, y, p.kind === 'wp' ? 3 : 6, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke(); p.x = x; p.y = y;
      });
      // Tên cảng ghi trước, rồi điểm tự thêm, rồi waypoint còn chỗ
      ['port', 'via', 'wp'].forEach(function (k) { route.forEach(function (p) { if (p.kind === k) label(p, p.x, p.y); }); });
    }
    function drawSoon() { if (!raf) raf = root.requestAnimationFrame(draw); }
    function fit() {
      if (!w || !h) return;
      if (!route.length) { cx = 110; cy = 20; scale = Math.max(w / 360, h / (2 * merc(80))); }
      else {
        var xs = route.map(function (p) { return p.lon; }), ys = route.map(function (p) { return merc(p.lat); });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
        scale = Math.min((w - 80) / Math.max(1, x1 - x0), (h - 80) / Math.max(1, y1 - y0));
        scale = Math.max(w / 360, Math.min(400, scale));
      }
      drawSoon();
    }
    function zoom(f, x, y) { var old = scale, ns = Math.max(w / 360, Math.min(400, scale * f)); if (!old || ns === old) return; cx += (x - w / 2) * (1 / old - 1 / ns); cy -= (y - h / 2) * (1 / old - 1 / ns); scale = ns; drawSoon(); }
    function center() { var a = Array.from(pointers.values()); return a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 } : a[0]; }
    // Waypoint kéo được gần chỗ chạm nhất; ngón tay cho vùng bắt rộng hơn chuột
    function hit(e) { var b = null, bd = e.pointerType === 'mouse' ? 12 : 22; route.forEach(function (p) { if (p.i === undefined) return; var d = Math.hypot(p.x - e.offsetX, p.y - e.offsetY); if (d < bd) { bd = d; b = p; } }); return b; }
    var latAt = function (y) { return Math.atan(Math.sinh((cy + (h / 2 - y) / scale) * Math.PI / 180)) * 180 / Math.PI; }, lonAt = function (x) { return cx + (x - w / 2) / scale; };
    function release() { if (held) { held.lat = held.lat0; held.lon = held.lon0; held = null; drawSoon(); } }
    canvas.addEventListener('pointerdown', function (e) {
      if (pointers.size) release(); else if (!m.tapMode && opts.onMove && !e.button) { held = hit(e); if (held) { held.lat0 = held.lat; held.lon0 = held.lon; } }
      canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (pointers.size === 1) start = { x: e.offsetX, y: e.offsetY, t: Date.now(), moved: 0 };
      var cc = center(); start.pinch = pointers.size > 1 ? { d: Math.hypot(pointers.get(e.pointerId).x - Array.from(pointers.values())[0].x, pointers.get(e.pointerId).y - Array.from(pointers.values())[0].y), c: cc } : null;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) { if (e.pointerType === 'mouse') canvas.style.cursor = !m.tapMode && opts.onMove && hit(e) ? 'move' : ''; return; }
      var prev = pointers.get(e.pointerId), before = center(); pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); var after = center();
      if (held && start) { start.moved += Math.hypot(e.offsetX - prev.x, e.offsetY - prev.y); if (start.moved >= 8) { held.lat = latAt(e.offsetY); held.lon = lonAt(e.offsetX); } }
      else if (pointers.size === 1 && start) { cx -= (e.offsetX - prev.x) / scale; cy += (e.offsetY - prev.y) / scale; start.moved += Math.hypot(e.offsetX - prev.x, e.offsetY - prev.y); }
      else if (pointers.size > 1) { var ps = Array.from(pointers.values()), d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y); cx -= (after.x - before.x) / scale; cy += (after.y - before.y) / scale; if (start.pinch && start.pinch.d) zoom(d / start.pinch.d, after.x, after.y); start.pinch = { d: d, c: after }; }
      drawSoon();
    });
    function up(e) {
      var p = pointers.get(e.pointerId); pointers.delete(e.pointerId);
      if (held && e.type === 'pointerup' && start && start.moved >= 8) { var g = held; held = null; start = null; if (opts.onMove(g.i, g.lat, norm(g.lon)) === false) { g.lat = g.lat0; g.lon = g.lon0; drawSoon(); } return; }
      release();
      if (pointers.size === 1) { var remain = Array.from(pointers.values())[0]; start = { x: remain.x, y: remain.y, t: Date.now(), moved: 9 }; }
      else if (start && pointers.size === 0) {
        if (start.moved < 8 && Date.now() - start.t < 500) {
          if (m.tapMode && typeof opts.onTap === 'function') {
            opts.onTap(latAt(p.y), norm(lonAt(p.x)));
          }
          if (!m.tapMode && Date.now() - lastTap < 350) zoom(2, p.x, p.y); lastTap = Date.now();
        }
        start = null;
      }
    }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-e.deltaY * .001), e.offsetX, e.offsetY); }, { passive: false });
    var ro = new ResizeObserver(function () { var was = hidden; if (!canvas.clientWidth || !canvas.clientHeight) hidden = true; else { w = canvas.clientWidth; h = canvas.clientHeight; if (was) { hidden = true; fit(); } drawSoon(); } });
    ro.observe(canvas);
    var m = { tapMode: false, setRoute: function (points, ls, keep) { // keep: giữ nguyên khung nhìn
      held = null;
      route = []; legs = ls || []; var prev = null;
      (points || []).forEach(function (p) { var lon = p.lon; if (prev !== null) lon += 360 * Math.round((prev - lon) / 360); route.push({ lat: Math.max(-80, Math.min(80, p.lat)), lon: lon, name: p.name, kind: p.kind, i: p.i }); prev = lon; });
      if (!keep) fit(); drawSoon();
    }, fit: fit, zoomBy: function (f) { zoom(f, w / 2, h / 2); }, draw: drawSoon };
    return m;
  }
  root.RouteMap = RouteMap;
})(typeof window !== 'undefined' ? window : this);
