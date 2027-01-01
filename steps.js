// steps.js — lời giải từng bước cho "Khoảng cách 2 điểm": công thức, thay số, kết quả (dùng để giảng dạy).
// Góc vào tính bằng độ, N/E dương, S/W âm. Trả về [{t: tiêu đề, note, s: [[tên bước, công thức, thay số, kết quả]], d: số cuối (NM), c: course}]
(function (root) {
  'use strict'; // trong công thức: {tử|mẫu} là phân số, app.js vẽ tử trên mẫu dưới
  const Nav = root.Nav || require('./nav.js'), R = Math.PI / 180;
  const sin = x => Math.sin(x * R), cos = x => Math.cos(x * R), acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / R;
  const n = (v, k = 6) => { const s = Math.abs(v).toFixed(k); return (v < 0 && +s ? '−' : '') + s; }, p = (v, k) => { const s = n(v, k); return s[0] === '−' ? `(${s})` : s; };
  const g = v => p(v, 4) + '°', crs = v => { const a = Math.round(Nav.norm360(v) * 10) / 10 % 360; return a.toFixed(1).padStart(5, '0') + '°'; };
  const sg = v => (v < 0 ? '−' : '+') + n(Math.abs(v), 2) + '′';
  function steps(f1, l1, f2, l2, vi) {
    const T = (a, b) => vi ? a : b, dl = Nav.wrap(l2 - l1), same = Nav.gc(f1, l1, f2, l2).nm < 1e-4, pole = Math.max(Math.abs(f1), Math.abs(f2)) > 89.9;
    if (same || pole) return [{ t: same ? T('Hai điểm trùng nhau', 'The two points are the same') : T('Không áp dụng ở sát cực', 'Not applicable close to a pole'), note: '', s: [] }];
    const raw = l2 - l1, dlong = [T('Hiệu kinh độ', 'Difference of longitude'), 'DLong = λ₂ − λ₁' + (Math.abs(raw) > 180 ? T('   (quá 180° thì cộng hoặc trừ 360°)', '   (beyond 180°, add or subtract 360°)') : ''), `${p(l2, 4)}° − ${p(l1, 4)}°${Math.abs(raw) > 180 ? (raw > 0 ? ' − 360°' : ' + 360°') : ''}`, `${n(dl, 4)}° (${dl < 0 ? 'W' : 'E'})`];

    /* 2. Great Circle trên hình cầu (hiện sau RL) */
    const cd = sin(f1) * sin(f2) + cos(f1) * cos(f2) * cos(dl), D = acos(cd), cA = (sin(f2) - sin(f1) * cos(D)) / (cos(f1) * sin(D)), A = acos(cA), C1 = dl < 0 ? 360 - A : A;
    const cB = (sin(f1) - sin(f2) * cos(D)) / (cos(f2) * sin(D)), B = acos(cB), C2 = dl < 0 ? 180 + B : 180 - B;
    const a = { t: T('2. Great Circle trên hình cầu (tính tay)', '2. Great Circle on a sphere (by hand)'), note: T('Coi Trái Đất là hình cầu, 1′ cung = 1 NM.', 'The Earth as a sphere, 1′ of arc = 1 NM.'), d: D * 60, c: C1, s: [dlong,
      [T('Khoảng cách (định lý cosin cạnh)', 'Distance (cosine rule for sides)'), 'cos D = sin φ₁ · sin φ₂ + cos φ₁ · cos φ₂ · cos DLong', `sin ${g(f1)} · sin ${g(f2)} + cos ${g(f1)} · cos ${g(f2)} · cos ${g(dl)}\n= ${p(sin(f1))} · ${p(sin(f2))} + ${p(cos(f1))} · ${p(cos(f2))} · ${p(cos(dl))}`, `cos D = ${n(cd)}`],
      [T('Đổi cung ra NM', 'Arc to NM'), 'D = arccos(cos D);  D (NM) = D° × 60', `${n(D, 4)}° × 60`, `D = ${n(D * 60, 1)} NM`],
      [T('Góc đầu A tại điểm 1', 'Initial angle A at point 1'), 'cos A = {sin φ₂ − sin φ₁ · cos D|cos φ₁ · sin D}', `{${n(sin(f2))} − ${p(sin(f1))} · ${p(cos(D))}|${n(cos(f1))} · ${n(sin(D))}}`, `cos A = ${n(cA)};  A = ${n(A, 2)}°`],
      [T('Course đầu', 'Initial course'), T('DLong về E: C₁ = A;  về W: C₁ = 360° − A', 'DLong E: C₁ = A;  DLong W: C₁ = 360° − A'), dl < 0 ? `360° − ${n(A, 2)}°` : `${n(A, 2)}°`, `C₁ = ${crs(C1)}`],
      [T('Góc cuối B tại điểm 2', 'Angle B at point 2'), 'cos B = {sin φ₁ − sin φ₂ · cos D|cos φ₂ · sin D}', `{${n(sin(f1))} − ${p(sin(f2))} · ${p(cos(D))}|${n(cos(f2))} · ${n(sin(D))}}`, `cos B = ${n(cB)};  B = ${n(B, 2)}°`],
      [T('Course cuối', 'Final course'), T('DLong về E: C₂ = 180° − B;  về W: C₂ = 180° + B', 'DLong E: C₂ = 180° − B;  DLong W: C₂ = 180° + B'), `180° ${dl < 0 ? '+' : '−'} ${n(B, 2)}°`, `C₂ = ${crs(C2)}`]] };

    /* 1. Rhumb Line: Mercator sailing (MP trên ellipsoid WGS84) */
    const K = 10800 / Math.PI, m1 = Nav.mp(f1) * K, m2 = Nav.mp(f2) * K, dm = m2 - m1, dL = dl * 60, df = (f2 - f1) * 60, par = Math.abs(f2 - f1) < 1e-7, rl = Nav.rl(f1, l1, f2, l2);
    const q = Math.atan(Math.abs(dL / dm)) / R, ns = df < 0 ? 'S' : 'N', ew = dl < 0 ? 'W' : 'E', M1 = Nav.arc(f1), M2 = Nav.arc(f2), M = v => n(v / 1852, 3);
    // MP viết dạng log cơ số 10 và chuỗi theo e² như sách hàng hải; bằng công thức kín trong nav.js (test.js kiểm tra)
    const mpS = (i, f) => { const S = sin(f), lg = Math.log10(Math.tan((45 + f / 2) * R)), k = [1, 2, 3, 4].map(j => K * Nav.E2 ** j / (2 * j - 1) * S ** (2 * j - 1)), P = p(S);
      return [`MP φ${i}`, i === '₁' ? 'MP = a · ln 10 · log tan(45° + {φ|2}) − a · e² · sin φ − {a · e⁴ · sin³ φ|3} − {a · e⁶ · sin⁵ φ|5} − {a · e⁸ · sin⁷ φ|7}' : T('cùng công thức', 'same formula'),
        `${n(K, 4)} · ${n(Math.LN10, 4)} · log tan(45° + ${p(f / 2, 4)}°) − ${n(K, 4)} · ${n(Nav.E2, 8)} · ${P} − {${n(K, 4)} · ${n(Nav.E2, 8)}² · ${P}³|3} − {${n(K, 4)} · ${n(Nav.E2, 8)}³ · ${P}⁵|5} − {${n(K, 4)} · ${n(Nav.E2, 8)}⁴ · ${P}⁷|7}\n= ${n(K * Math.LN10, 4)} · ${p(lg, 6)} − ${k.map(v => p(v, 4)).join(' − ')}\n= ${n(K * Math.LN10 * lg, 4)} − ${p(k.reduce((a, b) => a + b), 4)}`, `MP${i} = ${n(K * Math.LN10 * lg - k.reduce((a, b) => a + b), 2)}′`]; };
    const con = [T('Hằng số (ellipsoid WGS84)', 'Constants (WGS84 ellipsoid)'), 'a = {360 × 60|2} : π\nf = {1|298.257223563};  e² = f · (2 − f)\n' + T('log: cơ số 10, nên ln x = ln 10 · log x', 'log: base 10, so ln x = ln 10 · log x'), '', `a = ${n(K, 4)}′\ne² = ${n(Nav.E2, 8)}\nln 10 = ${n(Math.LN10, 4)};  a · ln 10 = ${n(K * Math.LN10, 4)}`];
    const b = { t: '1. Rhumb Line (Mercator sailing)', note: T(`φ: vĩ độ, N dương, S âm. λ: kinh độ, E dương, W âm. MP: vĩ độ tiến (meridional parts). Vĩ độ S cho MP âm. Số hiện ra đã làm tròn, app tính bằng số đầy đủ.`, `φ: latitude, N positive, S negative. λ: longitude, E positive, W negative. MP: meridional parts. S latitudes give negative MP. Figures shown are rounded; the app computes with full precision.`), c: rl.c, s: [] };
    const dlm = [T('Hiệu kinh độ theo phút', 'DLong in minutes'), 'DLong′ = DLong° × 60', `${p(dl, 4)} × 60`, `DLong = ${sg(dL)}`];
    if (par) {
      const N = 1 / Math.sqrt(1 - Nav.E2 * sin(f1) ** 2); b.d = Math.abs(dL) * cos(f1);
      b.s.push(dlong, dlm, [T('Hai điểm cùng vĩ độ: parallel sailing', 'Same latitude: parallel sailing'), 'D = Departure = DLong′ · cos φ', `${n(Math.abs(dL), 2)} · ${n(cos(f1))}`, `D = ${n(b.d, 1)} NM`], ['Course', T('về E: 090°;  về W: 270°', 'E: 090°;  W: 270°'), ew, `C = ${crs(rl.c)}`],
        [T('Số chính xác hơn trên WGS84 (số app hiện)', 'More exact on WGS84 (the figure shown by the app)'), 'D = {a · cos φ · DLong(rad)|1852 · √(1 − e² · sin² φ)}', `{6378137 · ${n(cos(f1))} · ${n(Math.abs(dl * R))}|1852 · ${n(1 / N, 8)}}`, `D = ${n(rl.nm, 1)} NM`]);
    } else {
      b.d = Math.abs(df) / cos(q);
      b.s.push([T('Hiệu vĩ độ', 'Difference of latitude'), 'DLat′ = (φ₂ − φ₁) × 60', `(${p(f2, 4)} − ${p(f1, 4)}) × 60`, `DLat = ${sg(df)} (${ns})`], dlong, dlm, con, mpS('₁', f1), mpS('₂', f2),
        [T('Hiệu vĩ độ tiến', 'Difference of meridional parts'), 'DMP = MP₂ − MP₁', `${p(m2, 2)} − ${p(m1, 2)}`, `DMP = ${sg(dm)}`],
        [T('Góc hướng', 'Course angle'), 'tan C = {∣DLong∣|∣DMP∣}', `{${n(Math.abs(dL), 2)}|${n(Math.abs(dm), 2)}} = ${n(Math.abs(dL / dm))}`, dl ? `C = ${ns} ${n(q, 2)}° ${ew}` : `C = ${ns}`],
        ['Course', T('NE: C;  SE: 180° − C;  SW: 180° + C;  NW: 360° − C', 'NE: C;  SE: 180° − C;  SW: 180° + C;  NW: 360° − C'), ns === 'N' ? (ew === 'E' ? `${n(q, 2)}°` : `360° − ${n(q, 2)}°`) : `180° ${ew === 'E' ? '−' : '+'} ${n(q, 2)}°`, `C = ${crs(rl.c)}`],
        [T('Khoảng cách (1′ vĩ độ = 1 NM)', 'Distance (1′ of latitude = 1 NM)'), 'D = {∣DLat′∣|cos C}', `{${n(Math.abs(df), 2)}|${n(cos(q))}}`, `D = ${n(b.d, 1)} NM`],
        [T('Số chính xác hơn trên WGS84 (số app hiện)', 'More exact on WGS84 (the figure shown by the app)'), 'D = {∣M₂ − M₁∣|cos C}\nM(φ) = {a|1 + n} · [(1 + {n²|4} + {n⁴|64}) · φ − {3|2} · (n − {n³|8}) · sin 2φ + {15|16} · (n² − {n⁴|4}) · sin 4φ − {35|48} · n³ · sin 6φ]\nn = {f|2 − f},  ' + T('φ trong số hạng đầu tính bằng radian', 'φ in the first term in radians'), `{∣${p(M2 / 1852, 3)} − ${p(M1 / 1852, 3)}∣|${n(cos(q))}}`.replace(/,/g, ''), `D = ${n(rl.nm, 1)} NM`]);
    }

    /* 3. Great Circle trên ellipsoid WGS84: Vincenty 1975, bài toán ngược */
    const v = Nav.gc(f1, l1, f2, l2, true), x = v.d, c = { t: T('3. Great Circle trên WGS84 (Vincenty, số app hiện)', '3. Great Circle on WGS84 (Vincenty, shown by the app)'), note: T('Đường ngắn nhất trên ellipsoid (geodesic). a = 6378137 m, f = 1/298.257223563, b = a(1 − f) = 6356752.3142 m. Các góc tính bằng radian.', 'The shortest line on the ellipsoid (geodesic). a = 6378137 m, f = 1/298.257223563, b = a(1 − f) = 6356752.3142 m. Angles in radians.'), d: v.nm, c: v.c1, s: [] };
    if (!x) c.note = T('Hai điểm gần đối cực nhau nên phép lặp Vincenty không hội tụ. App dùng hình cầu bán kính 6371008.8 m thay thế.', 'The points are nearly antipodal, so the Vincenty iteration does not converge. The app uses a sphere of radius 6371008.8 m instead.');
    else c.s.push([T('Vĩ độ rút gọn', 'Reduced latitudes'), 'tan U = (1 − f) · tan φ', `U₁ = arctan(0.99664719 · tan ${g(f1)});  U₂ = arctan(0.99664719 · tan ${g(f2)})`, `U₁ = ${n(x.U1 / R)}°;  U₂ = ${n(x.U2 / R)}°`],
      [T('Khởi đầu', 'Start'), 'L = DLong,  λ = L', `${n(dl, 4)}° · π/180`, `L = ${n(x.L, 9)}`],
      [T('Lặp đến khi λ không đổi', 'Iterate until λ settles'), 'sin σ = √[(cos U₂ · sin λ)² + (cos U₁ · sin U₂ − sin U₁ · cos U₂ · cos λ)²]\ncos σ = sin U₁ · sin U₂ + cos U₁ · cos U₂ · cos λ\nsin α = {cos U₁ · cos U₂ · sin λ|sin σ};  cos² α = 1 − sin² α\ncos 2σₘ = cos σ − {2 · sin U₁ · sin U₂|cos² α}\nC = {f|16} · cos² α · [4 + f(4 − 3cos² α)]\nλ = L + (1 − C) · f · sin α · {σ + C · sin σ · [cos 2σₘ + C · cos σ · (2cos² 2σₘ − 1)]}', T(`${x.i} vòng lặp`, `${x.i} iterations`) + `:  sin α = ${n(x.sa)},  cos² α = ${n(x.c2a)},  cos 2σₘ = ${n(x.c2m)}`, `λ = ${n(x.l, 9)};  σ = ${n(x.sg, 9)}`],
      [T('Hệ số A, B', 'Coefficients A, B'), 'u² = cos² α · {a² − b²|b²}\nA = 1 + {u²|16384} · {4096 + u²[−768 + u²(320 − 175u²)]}\nB = {u²|1024} · {256 + u²[−128 + u²(74 − 47u²)]}', `u² = ${n(x.u2, 9)}`, `A = ${n(x.A, 9)};  B = ${n(x.B, 9)}`],
      [T('Số hiệu chỉnh', 'Correction'), 'Δσ = B · sin σ · {cos 2σₘ + {B|4} · [cos σ · (2cos² 2σₘ − 1) − {B|6} · cos 2σₘ · (4sin² σ − 3)(4cos² 2σₘ − 3)]}', '', `Δσ = ${n(x.ds, 9)}`],
      [T('Khoảng cách', 'Distance'), 's = b · A · (σ − Δσ);  D = {s|1852}', `6356752.3142 · ${n(x.A, 9)} · (${n(x.sg, 9)} − ${p(x.ds, 9)})`, `s = ${n(v.nm * 1852, 1)} m;  D = ${n(v.nm, 1)} NM`],
      [T('Course đầu và cuối', 'Initial and final course'), 'tan α₁ = {cos U₂ · sin λ|cos U₁ · sin U₂ − sin U₁ · cos U₂ · cos λ}\ntan α₂ = {cos U₁ · sin λ|−sin U₁ · cos U₂ + cos U₁ · sin U₂ · cos λ}', T('Chọn góc phần tư theo dấu của tử và mẫu (hàm atan2)', 'Quadrant from the signs of numerator and denominator (atan2)'), `C₁ = ${crs(v.c1)};  C₂ = ${crs(v.c2)}`]);
    return [b, a, c];
  }
  // Ảnh hưởng của Set, Drift, leeway lên một chặng: course c, speed v, quãng đường nm. Trả về null khi không giữ được course
  function current(c, v, nm, s, d, lee, w, vi) {
    const T = (a, b) => vi ? a : b, x = Nav.drift(c, v, s, d, lee, w); if (!x) return null;
    const u = v => String(+v.toFixed(4)), th = Nav.wrap(s - c), t0 = nm / v, t1 = nm / x.sog, r = [
      [T('Góc giữa Set và course', 'Angle between Set and course'), 'θ = Set − C', `${u(s)}° − ${u(c)}°${Math.abs(s - c) > 180 ? (s > c ? ' − 360°' : ' + 360°') : ''}`, `θ = ${n(th, 4)}°`],
      [T('Góc bù dòng', 'Current correction angle'), 'sin α = {Drift · sin θ|V}', `{${u(d)} · sin ${p(+th.toFixed(4), 4).replace(/\.?0+(?=\)?$)/, '')}°|${u(v)}} = ${n(d * sin(th) / v, 4)}`, `α = ${n(x.a, 4)}°`],
      [T('Hướng đi trong nước', 'Water track'), 'WT = C − α', `${u(c)}° − ${g(x.a)}`, `WT = ${crs(x.trk)}`],
      [T('Tốc độ so với đáy', 'Speed over ground'), 'SOG = V · cos α + Drift · cos θ', `${u(v)} · cos ${g(x.a)} + ${u(d)} · cos ${p(+th.toFixed(4), 4).replace(/\.?0+(?=\)?$)/, '')}°`, `SOG = ${n(x.sog, 2)} kn`]];
    r.push(lee ? [T('Hướng lái (bù thêm gió)', 'Course to steer (wind allowed for)'), x.side < 0 ? T('Gió từ mạn trái: HL = WT − leeway', 'Wind on the port side: CTS = WT − leeway') : x.side ? T('Gió từ mạn phải: HL = WT + leeway', 'Wind on the starboard side: CTS = WT + leeway') : T('Gió đúng mũi hoặc lái: HL = WT', 'Wind dead ahead or astern: CTS = WT'), `${n(x.trk, 1)}°${x.side ? (x.side < 0 ? ' − ' : ' + ') + u(lee) + '°' : ''}`, `${T('HL', 'CTS')} = ${crs(x.hdg)}`]
      : [T('Hướng lái', 'Course to steer'), T('Không có leeway: HL = WT', 'No leeway: CTS = WT'), '', `${T('HL', 'CTS')} = ${crs(x.hdg)}`]);
    r.push([T('Tốc độ thay đổi', 'Change of speed'), 'ΔV = SOG − V', `${n(x.sog, 4)} − ${u(v)}`, `ΔV = ${n(x.sog - v, 2)} kn`]);
    if (nm > 0) r.push([T('Thời gian chạy', 'Steaming time'), 'T₀ = {d|V};  T = {d|SOG}', `{${u(nm)}|${u(v)}};  {${u(nm)}|${n(x.sog, 4)}}`, `T₀ = ${n(t0, 4)} h;  T = ${n(t1, 4)} h`],
      [T('ETA thay đổi', 'Change of ETA'), 'ΔT = T − T₀', `${n(t1, 4)} − ${n(t0, 4)}`, `ΔT = ${n(t1 - t0, 4)} h = ${n((t1 - t0) * 60, 1)} min`]);
    return Object.assign(x, { t0, t1, s: r });
  }
  // Tìm Set và Drift từ vị trí dự đoán (DR) và vị trí thật (fix) cùng lúc, sau h giờ chạy. Vĩ độ trung bình, 1′ = 1 NM: đủ cho quãng dạt ngắn
  function findDrift(f1, l1, f2, l2, h, vi) {
    const T = (a, b) => vi ? a : b, y = (f2 - f1) * 60, dl = Nav.wrap(l2 - l1) * 60, fm = (f1 + f2) / 2, e = dl * cos(fm), m = Math.hypot(y, e); if (m < 1e-3) return { set: 0, drift: 0, m: 0, s: [] };
    const A = Math.atan2(Math.abs(e), Math.abs(y)) / R, set = Nav.norm360(Math.atan2(e, y) / R), q = (y < 0 ? 'S' : 'N') + ' ' + n(A, 4) + '° ' + (e < 0 ? 'W' : 'E');
    return { set, drift: m / h, m, s: [
      [T('Hiệu vĩ độ', 'Difference of latitude'), 'DLat = (φ₂ − φ₁) · 60', `(${p(f2, 4)}° − ${p(f1, 4)}°) · 60`, `DLat = ${n(y, 4)}′ (${y < 0 ? 'S' : 'N'})`],
      [T('Hiệu kinh độ', 'Difference of longitude'), 'DLong = (λ₂ − λ₁) · 60', `(${p(l2, 4)}° − ${p(l1, 4)}°${Math.abs(l2 - l1) > 180 ? (l2 > l1 ? ' − 360°' : ' + 360°') : ''}) · 60`, `DLong = ${n(dl, 4)}′ (${dl < 0 ? 'W' : 'E'})`],
      [T('Khoảng đông tây (departure)', 'Departure'), 'φm = {φ₁ + φ₂|2};  Dep = DLong · cos φm', `${p(dl, 4)} · cos ${g(fm)}`, `Dep = ${n(e, 4)} NM`],
      ['Set', T('tan A = {Dep|DLat}  (bỏ dấu, A đặt theo góc phần tư)', 'tan A = {Dep|DLat}  (signs dropped, A named by quadrant)'), Math.abs(y) < 1e-9 ? '' : `{${n(Math.abs(e), 4)}|${n(Math.abs(y), 4)}} = ${n(Math.abs(e / y), 4)}`, `A = ${q}  →  Set = ${crs(set)}`],
      [T('Quãng dạt', 'Distance of drift'), 'd = √(DLat² + Dep²)', `√(${p(y, 4)}² + ${p(e, 4)}²)`, `d = ${n(m, 4)} NM`],
      ['Drift', 'Drift = {d|t}', `{${n(m, 4)}|${n(h, 4)}}`, `Drift = ${n(m / h, 2)} kn`]] };
  }
  root.Steps = { current, findDrift, steps };
  if (typeof module !== 'undefined') module.exports = root.Steps;
})(typeof globalThis !== 'undefined' ? globalThis : this);
