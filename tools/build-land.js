// Bờ biển Natural Earth 1:50m (public domain) → land.js. Chạy: node tools/build-land.js ne_50m_land.json ne_50m_lakes.json land.js
// Mỗi vòng: các số nguyên 0.01° ghi chênh lệch, cơ số 36, cách nhau bằng dấu cách; vòng cách nhau bằng "|".
const fs = require('fs'), [, , src, lakes, out] = process.argv, rings = [];
// Ngũ Đại Hồ là mặt nước tàu biển đi được: thêm như vòng trong, luật chẵn lẻ tính thành nước
const GREAT = /^Lake (Superior|Michigan|Huron|Erie|Ontario|Saint Clair)$/, read = f => JSON.parse(fs.readFileSync(f)).features;
for (const f of [...read(src), ...read(lakes).filter(f => GREAT.test(f.properties.name))]) {
  const g = f.geometry; for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const r of poly) {
    let px = 0, py = 0, s = [], first = true;
    for (const [x, y] of r) { const X = Math.round(x * 100), Y = Math.round(y * 100); if (!first && X === px && Y === py) continue; s.push((X - px).toString(36), (Y - py).toString(36)); px = X; py = Y; first = false; }
    if (s.length >= 8) rings.push(s.join(' '));
  }
}
fs.writeFileSync(out, '// Tạo bởi tools/build-land.js từ Natural Earth 1:50m — không sửa tay\n(typeof globalThis!=="undefined"?globalThis:this).LAND="' + rings.join('|') + '";\nif(typeof module!=="undefined")module.exports=globalThis.LAND;\n');
console.log(rings.length, 'vòng,', fs.statSync(out).size, 'byte');
