// World Port Index (NGA Pub. 150, public domain) → port-info.js: độ sâu, giới hạn tàu, hoa tiêu, dịch vụ của từng cảng.
// Chạy sau build-ports.js: node tools/build-info.js <ports.csv> port-info.js
const fs = require('fs'), path = require('path');
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('Usage: node tools/build-info.js ports.csv port-info.js'); process.exit(1); }
const parse = text => { // CSV có dấu ngoặc kép
  const rows = [[]]; let f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c !== '"') f += c; else if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
    else if (c === '"') q = true; else if (c === ',') { rows[rows.length - 1].push(f); f = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(f); f = ''; rows.push([]); } else if (c !== '\r') f += c; }
  rows[rows.length - 1].push(f); const h = rows.shift().map(s => s.replace(/^\uFEFF/, '').trim());
  return rows.filter(r => r.length === h.length).map(r => Object.fromEntries(h.map((k, i) => [k, r[i].trim()])));
};
const NUM = ['tidal_range_m', 'entrance_width_m', 'channel_depth_m', 'anchorage_depth_m', 'cargo_pier_depth_m', 'oil_terminal_depth_m', 'lng_terminal_depth_m', 'maximum_vessel_length_m', 'maximum_vessel_beam_m', 'maximum_vessel_draft_m', 'offshore_maximum_vessel_length_m', 'offshore_maximum_vessel_draft_m'];
const MAX = { channel_depth_m: 80, maximum_vessel_length_m: 500, maximum_vessel_beam_m: 80, maximum_vessel_draft_m: 35, offshore_maximum_vessel_draft_m: 35 }; // lớn hơn mức này là WPI ghi sai (ví dụ Tema 275 m): bỏ
const TXT = ['harbor_type', 'shelter_afforded', 'repairs', 'dry_dock', 'navarea', 'sailing_directions', 'standard_nautical_chart'];
const YN = ['pilotage_compulsory', 'pilotage_available', 'pilotage_advisable', 'pilotage_local_assistance', 'tugs_assistance', 'tugs_salvage', 'vessel_traffic_service', 'traffic_separation_scheme', 'estimated_time_of_arrival_message', 'quarantine_pratique', 'first_port_of_entry',
  'entrance_restriction_tide', 'entrance_restriction_heavy_swell', 'entrance_restriction_ice', 'entrance_restriction_other', 'overhead_limits', 'good_holding_ground', 'turning_area',
  'facilities_container', 'facilities_solid_bulk', 'facilities_liquid_bulk', 'facilities_breakbulk', 'facilities_ro_ro', 'facilities_oil_terminal', 'facilities_lng_terminal',
  'supplies_provisions', 'supplies_potable_water', 'supplies_fuel_oil', 'supplies_diesel_oil', 'supplies_deck', 'supplies_engine', 'garbage_disposal', 'dirty_ballast_disposal', 'medical_facilities'];
const P = require(path.resolve(path.dirname(path.resolve(out)), 'ports.js')), rows = parse(fs.readFileSync(src, 'utf8'));
const key = (n, c, la, lo) => [n, c, Number((+la).toFixed(4)), Number((+lo).toFixed(4))].join('|'), M = new Map(rows.map(r => [key(r.port_name, r.country, r.latitude, r.longitude), r]));
const tx = TXT.map(() => []), at = (i, v) => { if (!v || v === 'Unknown') return -1; let k = tx[i].indexOf(v); if (k < 0) k = tx[i].push(v) - 1; return k; };
let hit = 0;
const L = P.p.map(p => {
  const r = M.get(key(p[0], P.co[p[2]], p[3], p[4])); if (!r) return '0'; hit++; // cảng bổ sung: không có trong WPI
  return JSON.stringify([NUM.map(k => +r[k] > 0 && +r[k] <= (MAX[k] || Infinity) ? +(+r[k]).toFixed(1) : '').join(), TXT.map((k, i) => { const v = at(i, r[k]); return v < 0 ? '' : v; }).join(), YN.map(k => r[k] === 'Yes' ? 1 : r[k] === 'No' ? 0 : '-').join('')]);
});
fs.writeFileSync(out, `// Tạo bởi tools/build-info.js — không sửa tay. i: cùng thứ tự với PORTS.p; 0 = không có trong World Port Index\n(typeof globalThis!=='undefined'?globalThis:this).PORT_INFO=${JSON.stringify({ num: NUM, txt: TXT, yn: YN, tx }).slice(0, -1)},"i":[\n${L.join(',\n')}\n]};\nif(typeof module!=='undefined')module.exports=globalThis.PORT_INFO;\n`);
console.log(`${hit}/${P.p.length} cảng có thông tin, ${fs.statSync(out).size} bytes`);
