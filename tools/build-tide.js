// Tạo tide-data.js. Chạy: node tools/build-tide.js <FX-8586_Marine_Navigator_PHAT_HANH.html>
// Lấy bộ tính NTP (Neaps) và bảng trạm TD trong file đó, ghi gọn lại. Hong Kong thay bằng bản đã sửa của nguồn gốc (tools/tide-hk.json).
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const html = fs.readFileSync(process.argv[2], 'utf8');
const libA = html.indexOf('var NTP=(()=>{'), libB = html.indexOf('</script>', libA), lib = html.slice(libA, libB).trim();
// Cắt đúng một đối tượng JS bắt đầu sau 'const TD='
const a = html.indexOf('{', html.indexOf('const TD={')); let d = 0, q = false, i = a;
for (; i < html.length; i++) { const c = html[i]; if (q) { if (c === '\\') i++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{' || c === '[') d++; else if ((c === '}' || c === ']') && !--d) break; }
const TD = vm.runInNewContext('(' + html.slice(a, i + 1) + ')');
const hk = JSON.parse(fs.readFileSync(path.join(__dirname, 'tide-hk.json'), 'utf8')), nameId = n => { let k = TD.N.indexOf(n); if (k < 0) k = TD.N.push(n) - 1; return k; };
// Pha lệch hơn 20 phút so với bản mới của nguồn gốc (kiểm tra 02/01/2027): bỏ
const BAD = ['Spooldersluis', 'Friedrichstadtstrassenbrcke', 'Werkendam Buiten', 'Roompot Buiten'];
const old = TD.S, keep = old.map((s, k) => k).filter(k => !BAD.includes(old[k].n)), to = new Map(keep.map((k, j) => [k, j])), tz = [], src = [];
const idx = (l, v) => { let k = l.indexOf(v); if (k < 0) k = l.push(v) - 1; return k; };
// Trạm: [tên, nơi, lat, lon, múi giờ, 1 = dòng triều, nguồn, 1 = CC BY-NC, hằng số [sóng, biên độ ×10⁴, pha ×10]… hoặc số thứ tự trạm chính, datum | hướng dòng, hiệu số trạm phụ]
const S = keep.map(k => {
  const s = old[k], sub = s.r != null; let h = s.h, dt = s.d;
  if (s.c === 'HK') { h = hk.h.flatMap(c => [nameId(c[0]), c[1], c[2]]); dt = ['LAT', +(hk.MSL - hk.LAT).toFixed(3)]; }
  if (sub && !to.has(s.r)) throw Error('mất trạm chính của ' + s.n);
  return [s.n, s.l || '', +s.y.toFixed(4), +s.x.toFixed(4), idx(tz, s.z), s.k ? 1 : 0, idx(src, s.s), s.nc ? 1 : 0,
    sub ? to.get(s.r) : h.map((v, j) => j % 3 === 0 ? v : Math.round(v * (j % 3 === 1 ? 1e4 : 10))), s.k ? s.f || 0 : sub ? s.cd || 0 : dt || 0, s.o || s.co || 0];
});
const out = `// Tạo bởi tools/build-tide.js — không sửa tay. Nguồn và giấy phép: NOTICE.md\n(function(root){${lib}\nroot.TIDE={lib:NTP,N:${JSON.stringify(TD.N)},tz:${JSON.stringify(tz)},src:${JSON.stringify(src)},S:[\n${S.map(s => JSON.stringify(s)).join(',\n')}\n]};if(typeof module!=="undefined")module.exports=root.TIDE})(typeof globalThis!=="undefined"?globalThis:this);\n`;
fs.writeFileSync(path.join(__dirname, '..', 'tide-data.js'), out);
console.log(`${S.length} trạm (${S.filter(s => s[5]).length} dòng triều), ${(out.length / 1e6).toFixed(2)} MB, sha1 ${crypto.createHash('sha1').update(out).digest('hex').slice(0, 10)}`);
