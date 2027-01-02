// World Port Index (NGA Pub. 150, public domain) → ports.js. Dùng bản geo-tz "all" để tên múi giờ đúng theo nước.
const fs = require('fs');

const inputPath = process.argv[2];
const outputPath = process.argv[3];
const geoTzPath = process.argv[4];

if (!inputPath || !outputPath || !geoTzPath) {
  console.error('Usage: node tools/build-ports.js ports.csv ports.js C:/path/node_modules/geo-tz/dist/find-all.js');
  process.exit(1);
}

const { find } = require(geoTzPath);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
      if (ch === '\r' && text[i + 1] === '\n') i++;
    } else {
      field += ch;
    }
  }

  row.push(field);
  if (row.length > 1 || row[0] !== '') rows.push(row);
  return rows;
}

const text = fs.readFileSync(inputPath, 'utf8').replace(/^\uFEFF/, '');
const rows = parseCsv(text);
if (rows.length === 0) throw new Error('CSV rỗng');
// cảng bổ sung (ports-extra.csv cạnh file này): xếp lại cột theo CSV chính rồi nối vào cuối
const extra = parseCsv(fs.readFileSync(require('path').join(__dirname, 'ports-extra.csv'), 'utf8'));
for (const row of extra.slice(1)) {
  const add = rows[0].map(h => row[extra[0].indexOf(h.trim())] || ''), col = n => rows[0].findIndex(h => h.trim() === n);
  const old = rows.findIndex((r, i) => i && ['port_name', 'country', 'unlocode'].every(n => add[col(n)] && r[col(n)] === add[col(n)])); // trùng tên, nước, mã: thay dòng WPI ghi sai vị trí
  if (old > 0) rows[old] = add; else rows.push(add);
}

// tên gọi khác (ports-alias.csv): nối vào alternate_name để gõ tên quen dùng cũng tìm ra
for (const [name, country, alias] of parseCsv(fs.readFileSync(require('path').join(__dirname, 'ports-alias.csv'), 'utf8')).slice(1)) {
  const col = n => rows[0].findIndex(h => h.trim() === n), row = rows.find(r => r[col('port_name')].trim() === name && r[col('country')].trim() === country);
  if (!row) throw new Error('Không có cảng để thêm tên: ' + name);
  row[col('alternate_name')] = [row[col('alternate_name')], alias].filter(Boolean).join('; ');
}

const headers = rows[0].map(header => header.trim());
const index = name => headers.indexOf(name);
const portNameIndex = index('port_name');
const alternateNameIndex = index('alternate_name');
const locodeIndex = index('unlocode');
const countryIndex = index('country');
const harborSizeIndex = index('harbor_size');
const latitudeIndex = index('latitude');
const longitudeIndex = index('longitude');

const required = [
  ['port_name', portNameIndex],
  ['alternate_name', alternateNameIndex],
  ['unlocode', locodeIndex],
  ['country', countryIndex],
  ['harbor_size', harborSizeIndex],
  ['latitude', latitudeIndex],
  ['longitude', longitudeIndex]
];
for (const [name, columnIndex] of required) {
  if (columnIndex === -1) throw new Error(`Thiếu cột bắt buộc: ${name}`);
}

const ports = [];
const tzSet = new Set();
const countrySet = new Set();

for (let r = 1; r < rows.length; r++) {
  const row = rows[r];
  const csvRowNumber = r + 1;
  const name = (row[portNameIndex] || '').trim();
  const latText = (row[latitudeIndex] || '').trim();
  const lonText = (row[longitudeIndex] || '').trim();
  const lat = Number(latText);
  const lon = Number(lonText);

  const problems = [];
  if (!name) problems.push('port_name rỗng');
  if (!latText || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    problems.push('latitude không hợp lệ');
  }
  if (!lonText || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    problems.push('longitude không hợp lệ');
  }
  if (problems.length) {
    console.warn(`Bỏ qua dòng CSV ${csvRowNumber}: ${problems.join(', ')}`);
    continue;
  }

  const country = (row[countryIndex] || '').trim();
  const alternate = (row[alternateNameIndex] || '').trim();
  const locode = (row[locodeIndex] || '').trim();
  const harborSize = (row[harborSizeIndex] || '').trim();
  const roundedLat = Number(lat.toFixed(4));
  const roundedLon = Number(lon.toFixed(4));
  const zone = find(roundedLat, roundedLon)[0];

  const size = harborSize === 'Large' ? 3 : harborSize === 'Medium' ? 2 : harborSize === 'Small' ? 1 : 0;

  if (!tzSet.has(zone)) tzSet.add(zone);
  if (!countrySet.has(country)) countrySet.add(country);

  ports.push({
    name,
    alternate,
    country,
    lat: roundedLat,
    lon: roundedLon,
    zone,
    size,
    locode
  });
}

const tzNames = Array.from(tzSet);
const countries = Array.from(countrySet);
const tzIndex = new Map(tzNames.map((tz, i) => [tz, i]));
const countryIndexMap = new Map(countries.map((country, i) => [country, i]));

ports.sort((a, b) => {
  if (b.size !== a.size) return b.size - a.size;
  return a.name.localeCompare(b.name);
});

const lines = [
  '// Tạo bởi tools/build-ports.js — không sửa tay',
  `(typeof globalThis!=='undefined'?globalThis:this).PORTS={tz:${JSON.stringify(tzNames)},co:${JSON.stringify(countries)},p:[`
];

for (let i = 0; i < ports.length; i++) {
  const port = ports[i];
  const data = [
    port.name,
    port.alternate,
    countryIndexMap.get(port.country),
    port.lat,
    port.lon,
    tzIndex.get(port.zone),
    port.size,
    port.locode
  ];
  lines.push(`  ${JSON.stringify(data)}${i === ports.length - 1 ? '' : ','}`);
}

lines.push(']};');
lines.push("if(typeof module!=='undefined')module.exports=globalThis.PORTS;");

const output = lines.join('\n') + '\n';
fs.writeFileSync(outputPath, output, 'utf8');

console.log(`${ports.length} ports`);
console.log(`${tzNames.length} time zones`);
console.log(`${Buffer.byteLength(output, 'utf8')} bytes`);
