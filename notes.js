// notes.js — lưu ý trên tuyến: vùng báo cáo tàu (ship reporting), VTS và chỗ giới hạn mớn nước. Nhập tay, đối chiếu nguồn ngày 02/01/2027.
// g: đa giác [lon, lat, …]; c: hình tròn [lon, lat, NM]. k: m = bắt buộc, v = tự nguyện, d = mớn nước. Chữ: [vi, en].
// un: 1 = chưa đối chiếu được với văn bản gốc; ap: 1 = ranh giới vẽ gần đúng. Mớn: lim = mớn tối đa, dep = độ sâu, from = mớn bắt đầu phải chú ý.
(root => {
  'use strict';
  const IMO = n => 'IMO MSC.' + n, GT300 = ['Tàu từ 300 GT', 'Ships of 300 GT and over'];
  const Z = [
    { k: 'm', n: 'STRAITREP – Malacca & Singapore', g: [100.667, 1.6, 100.667, 4.7, 101.6, 3.6, 102.6, 2.6, 103.6, 1.7, 104.383, 1.6, 104.383, .9, 103.4, .9, 102.2, 1.2, 101.2, 1.5],
      who: ['Tàu từ 300 GT hoặc dài từ 50 m, tàu chở hàng nguy hiểm, tàu khách có VHF; tàu lai tổng 300 GT hoặc 50 m', 'Ships of 300 GT or 50 m length and over, ships with hazardous cargo, passenger ships with VHF; tows of 300 GT or 50 m combined'],
      how: ['Klang VTS: Sector 1 VHF 66, S2 88, S3 84, S4 61, S5 88. Johor VTS: S6 88. Singapore VTS: S7 73, S8 14, S9 10', 'Klang VTS: Sector 1 VHF 66, S2 88, S3 84, S4 61, S5 88. Johor VTS: S6 88. Singapore VTS: S7 73, S8 14, S9 10'], src: IMO('73(69)') + '; MPA Singapore' },
    { k: 'm', n: 'Qiongzhou Strait', g: [109.712, 20.01, 109.919, 20.225, 110.2, 20.35, 110.55, 20.5, 110.9, 20.47, 111.07, 20.2, 110.95, 19.9, 110.6, 19.9, 110.2, 19.95],
      who: ['Mọi tàu nước ngoài, tàu từ 300 GT, tàu khách, tàu chở hàng nguy hiểm, tàu lai', 'All foreign ships, ships of 300 GT and over, passenger ships, ships with dangerous goods, tows'],
      how: ['Qiongzhou Strait VTS Centre: VHF 08, dự phòng 25. Báo khi đi vào', 'Qiongzhou Strait VTS Centre: VHF 08, reserve 25. Report on entry'], src: 'China MSA (Oasis Circular 2203, 03/2022)' },
    { k: 'm', n: 'Xiamen', c: [118.1317, 24.2692, 12], who: ['Mọi tàu nước ngoài, tàu từ 300 GT', 'All foreign ships, ships of 300 GT and over'],
      how: ['Xiamen VTS: VHF 67 ngoài Qingyu Lighthouse Reporting Line, VHF 08 phía trong', 'Xiamen VTS: VHF 67 outside the Qingyu Lighthouse Reporting Line, VHF 08 inside'], src: 'China MSA (Oasis Circular 2202, 02/2022); UK P&I' },
    { k: 'm', n: 'Changhua Wind Farm Channel (Taiwan)', g: [119.75, 23.7, 120.0945, 23.7, 120.383, 24.2, 120.383, 24.417, 119.95, 24.417, 119.75, 24.1],
      who: ['Tàu đi qua Changhua Wind Farm Channel', 'Ships using the Changhua Wind Farm Channel'], how: ['Gửi Pre-Arrival Notification trước 8 giờ. Changhua VTS: VHF 68 báo cáo, 74 nghe tin an toàn', 'Send the Pre-Arrival Notification 8 hours before. Changhua VTS: VHF 68 reporting, 74 safety information'], src: 'Sailing Direction for the Changhua Wind Farm Channel (West P&I)' },
    { k: 'm', n: 'Chengshan Jiao', c: [122.702, 37.3942, 24], who: ['Tàu khách, tàu dầu từ 150 GT, tàu chở hàng nguy hiểm, tàu LOA trên 200 m hoặc mớn trên 12 m, tàu lai', 'Passenger ships, oil tankers of 150 GT and over, ships with hazardous cargo, LOA over 200 m or draught over 12 m, tows'],
      how: ['Chengshan Jiao VTS Centre: VHF 08, dự phòng 09 hoặc 65', 'Chengshan Jiao VTS Centre: VHF 08, secondary 09 or 65'], src: IMO('389(94)') },
    { k: 'm', n: 'Changshan Channel (Bohai)', c: [120.75, 38.15, 15], un: 1, ap: 1, who: ['Xem ALRS Vol.6', 'See ALRS Vol.6'], how: ['North Changshan VTS: VHF 08, gọi trên 16', 'North Changshan VTS: VHF 08, call on 16'], src: '' },
    { k: 'm', n: 'REEFREP – Torres Strait & Great Barrier Reef', ap: 1, g: [141.75, -9, 144, -9, 144, -10.67, 143.9, -12, 145, -14, 145.9, -15, 146.3, -17, 147.8, -18.2, 150, -19.2, 151.5, -20, 152.917, -21, 153.75, -23.7, 153.583, -24.5, 151.5, -24.5, 150.5, -23.3, 148.3, -20.3, 146, -19, 145.2, -16, 143.4, -14.2, 142.8, -12, 142.2, -11, 141.75, -11],
      who: ['Tàu dài từ 50 m; mọi tàu dầu, tàu khí, tàu hóa chất, tàu INF; đoàn lai từ 150 m', 'Ships of 50 m and over; all oil, gas and chemical tankers, INF ships; tows of 150 m and over'],
      how: ['Reef VTS theo vĩ độ: 9°–13°30′S VHF 14; 13°30′–18°S 11; 18°–20°S 14; 20°–21°40′S 11; 21°30′–24°30′S 14. Điện thoại +61 1300 721 293', 'Reef VTS by latitude: 9°–13°30′S VHF 14; 13°30′–18°S 11; 18°–20°S 14; 20°–21°40′S 11; 21°30′–24°30′S 14. Phone +61 1300 721 293'], src: IMO('315(88)') + '; Reef VTS User Guide' },
    { k: 'm', n: 'GIBREP – Strait of Gibraltar', g: [-5.967, 35.7, -5.25, 35.7, -5.25, 36.25, -5.967, 36.25], who: ['Tàu từ 300 GT, tàu chở hàng nguy hiểm, tàu lai', 'Ships of 300 GT and over, ships with hazardous cargo, tows'],
      how: ['Đi về hướng tây: Tarifa Traffic VHF 10 (dự phòng 67) khi qua 005°15′W. Đi về hướng đông: Tangier Traffic VHF 69 (dự phòng 68) khi qua 005°58′W', 'Westbound: Tarifa Traffic VHF 10 (alt. 67) crossing 005°15′W. Eastbound: Tangier Traffic VHF 69 (alt. 68) crossing 005°58′W'], src: IMO('300(87)') },
    { k: 'm', n: 'FINREP – Off Finisterre', g: [-9.21, 43.16, -10.25, 43.8, -10.25, 42.69, -9.27, 42.88], who: ['Tàu dài từ 50 m, tàu chở hàng nguy hiểm, tàu lai tổng trên 50 m', 'Ships of 50 m and over, ships with hazardous cargo, tows over 50 m combined'], how: ['Finisterre Traffic: VHF 11 hoặc 16, dự phòng 74', 'Finisterre Traffic: VHF 11 or 16, alt. 74'], src: IMO('63(67)') + ', MSC.162(78)' },
    { k: 'm', n: 'OUESSREP – Off Ushant', c: [-5.057, 48.475, 40], who: GT300, how: ['Ushant Traffic: VHF 13', 'Ushant Traffic: VHF 13'], src: IMO('127(75)') + ', MSC.110(73)' },
    { k: 'm', n: 'MANCHEREP – Off Les Casquets', ap: 1, g: [-3.4, 49.6, -1.8, 49.6, -1.8, 50.2, -3.4, 50.2], who: GT300, how: ['Jobourg Traffic: VHF 13. Gọi 2 NM trước khi vào', 'Jobourg Traffic: VHF 13. Call 2 NM before entering'], src: IMO('110(73)') },
    { k: 'm', n: 'CALDOVREP – Dover Strait', g: [.3, 50.7, .963, 50.547, 1.6, 50.45, 1.9, 50.9, 2.55, 51.083, 1.45, 51.383, 1.3, 51.15, .9, 50.9], who: GT300,
      how: ['Đi về hướng tây nam: Dover (Channel VTS) VHF 11 trước khi qua đường North Foreland. Đi về hướng đông bắc: Gris-Nez Traffic VHF 13, 2 NM trước đường Bassurelle', 'SW-bound: Dover (Channel VTS) VHF 11 before the North Foreland line. NE-bound: Gris-Nez Traffic VHF 13, 2 NM before the Bassurelle line'], src: 'UK MCA MGN 364 Amendment 2 (12/2024)' },
    { k: 'm', n: 'BELTREP – Great Belt', g: [10.633, 55.6, 10.633, 55.783, 10.933, 56, 11.283, 56, 11.4, 55.6, 11.257, 55.2, 11.15, 55.14, 11.15, 55.083, 10.935, 55.083, 10.812, 55, 10.733, 55.02, 10.7, 55.3], who: ['Tàu từ 50 GT hoặc air draught từ 15 m', 'Ships of 50 GT and over, or air draught of 15 m or more'],
      how: ['Belt Traffic: VHF 74 phía bắc 55°35′N, VHF 11 phía nam', 'Belt Traffic: VHF 74 north of 55°35′N, VHF 11 south of it'], src: IMO('332(90)') },
    { k: 'm', n: 'SOUNDREP – The Sound', g: [12.183, 56.1, 12.183, 56.233, 12.29, 56.301, 12.448, 56.301, 12.95, 55.9, 13.032, 55.381, 12.908, 55.167, 12.455, 55.167, 12.455, 55.33, 12.592, 55.555, 12.4, 55.8], who: GT300,
      how: ['Sound Traffic: VHF 73 phía bắc 55°50′N, VHF 71 phía nam', 'Sound Traffic: VHF 73 north of 55°50′N, VHF 71 south of it'], src: IMO('314(88)') },
    { k: 'm', n: 'Strait of Bonifacio', c: [9.16, 41.387, 20], who: GT300, how: ['Bonifacio Traffic: VHF 10, dự phòng 16', 'Bonifacio Traffic: VHF 10, back-up 16'], src: IMO('73(69)') },
    { k: 'v', n: 'UKMTO / MSCIO – Red Sea, Gulf of Aden, Indian Ocean', ap: 1, g: [32.3, 30.2, 36, 30.5, 48, 30.5, 57, 27, 78, 23, 78, -10, 39, -10, 39, -3, 43, 11, 37, 20], who: ['Tàu đi trong Voluntary Reporting Area (chart UKHO Q6099)', 'Ships in the Voluntary Reporting Area (UKHO chart Q6099)'],
      how: ['Initial report khi vào, vị trí hằng ngày 0800 UTC, Final report khi ra. UKMTO +44 2392 222060, watchkeepers@ukmto.org. MSCIO +33 298 220 220, postmaster@mscio.eu', 'Initial report on entry, daily position at 0800 UTC, final report on leaving. UKMTO +44 2392 222060, watchkeepers@ukmto.org. MSCIO +33 298 220 220, postmaster@mscio.eu'], src: 'mscio.eu/reporting; Voluntary Reporting Guidance 01/2025' },
    { k: 'v', n: 'MDAT-GoG – Gulf of Guinea', ap: 1, g: [-19, 15, -5, 8, 4, 6.6, 9, 4.8, 11, -2, 13.5, -12, -5, -12, -19, 5], who: ['Tàu đi trong Voluntary Reporting Area (chart UKHO Q6114, SHOM 8801CS)', 'Ships in the Voluntary Reporting Area (charts UKHO Q6114, SHOM 8801CS)'], how: ['+33 298 228 888, watchkeepers@mdat-gog.org', '+33 298 228 888, watchkeepers@mdat-gog.org'], src: 'MSCIO BMP Annex B' },
    { k: 'v', n: 'JASREP – Japan', ap: 1, g: [117, 17, 165, 17, 165, 63, 127, 50, 122, 40, 117, 25], who: ['Mọi tàu, phía bắc 17°N và phía tây 165°E', 'Any ship, north of 17°N and west of 165°E'], how: ['Sailing Plan, Position, Deviation và Final Report gửi Japan Coast Guard: jasrep@jcgcomm.jp', 'Sailing Plan, Position, Deviation and Final Reports to the Japan Coast Guard: jasrep@jcgcomm.jp'], src: 'Japan Coast Guard' },

    { k: 'd', n: 'Malacca & Singapore – deep draught', g: [100.667, 1.6, 100.667, 4.7, 101.6, 3.6, 102.6, 2.6, 103.6, 1.7, 104.383, 1.6, 104.383, .9, 103.4, .9, 102.2, 1.2, 101.2, 1.5], from: 15, how: ['Mớn từ 15 m là deep draught vessel: giữ UKC ít nhất 3,5 m suốt tuyến, đi theo deep water route', 'Draught of 15 m and over is a deep draught vessel: keep UKC of at least 3.5 m throughout and use the deep water route'], src: 'IMO SN/Circ.198; MPA Singapore' },
    { k: 'd', n: 'Torres Strait', g: [141.4, -11, 143.3, -11, 143.3, -9.4, 141.4, -9.4], lim: 12.5, from: 11, how: ['Hoa tiêu và UKCM của AMSA. Mớn thực tế được phép tùy triều từng chuyến', 'AMSA coastal pilot and UKCM. The draught allowed for each transit depends on the tide'], src: 'AMSA (UKCM, Marine Notice 07/2022)' },
    { k: 'd', n: 'Qiongzhou Strait', g: [109.712, 20.01, 109.919, 20.225, 110.55, 20.3, 110.68, 20.16, 110.2, 19.95], un: 1, lim: 14.5, from: 13.5, how: ['Mớn trên 13,5 m phải gửi cam kết an toàn cho VTS qua đại lý', 'Above 13.5 m a safety statement to the VTS through the agent is required'], src: 'hướng dẫn đại lý, 07/2022 / agent guidance, 07/2022' },
    { k: 'd', n: 'Yangtze – North Channel', g: [121.6, 31.05, 122.4, 31, 122.4, 31.3, 121.6, 31.45], un: 1, dep: 12.5, from: 11, how: ['Độ sâu nạo vét của luồng. Tính UKC theo triều và trừ nước ngọt (FWA)', 'Dredged depth. Work UKC from the tide and allow for fresh water (FWA)'], src: 'Shanghai port guide' },
    { k: 'd', n: 'Sunda Strait', g: [105.2, -6.9, 106.4, -6.9, 106.4, -5.6, 105.2, -5.6], un: 1, dep: 20, from: 15, how: ['Chỗ nông nhất ở phía đông bắc eo. Kiểm tra trên hải đồ', 'The shallowest part is in the north-east. Check the chart'], src: 'Wikipedia' },
    { k: 'd', n: 'Suez Canal', g: [32.2, 29.9, 32.7, 29.9, 32.7, 31.3, 32.2, 31.3], lim: 20.1, from: 12, how: ['Mớn tối đa 66 ft. Tàu rộng thì mớn cho phép thấp hơn: tra bảng beam và draught của SCA', 'Maximum draught 66 ft. Wide ships are allowed less: see the SCA beam and draught tables'], src: 'Suez Canal Authority' },
    { k: 'd', n: 'Panama Canal', g: [-80.1, 8.8, -79.4, 8.8, -79.4, 9.5, -80.1, 9.5], lim: 14.94, from: 12, how: ['Neopanamax locks: 49 ft TFW từ 27/12/2026, có thể giảm tiếp trong mùa khô. Panamax locks thấp hơn (12,04 m TFW, chưa kiểm chứng). Xem Advisory mới nhất của ACP', 'Neopanamax locks: 49 ft TFW from 27 Dec 2026, may be cut again in the dry season. Panamax locks are lower (12.04 m TFW, not verified). Check the latest ACP advisory'], src: 'The Maritime Executive, 12/2026' },
    { k: 'd', n: 'Great Belt – Route T', g: [10.6, 54.4, 12.2, 54.4, 11.4, 55.3, 11.3, 56, 10.6, 56], dep: 16.4, from: 11, how: ['Độ sâu 17 m ở phần lớn tuyến, 16,4 m phía đông bắc Gedser; mực nước có thể thấp hơn tới 2 m. Mớn từ 11 m: nên lấy hoa tiêu', 'Depth 17 m on most of the route, 16.4 m north-east of Gedser; the level may fall by up to 2 m. Draught of 11 m and over: pilot recommended'], src: 'Navigation through Danish Waters v16 (2025)' },
    { k: 'd', n: 'The Sound – Drogden', g: [12.5, 55.45, 12.85, 55.45, 12.85, 55.7, 12.5, 55.7], dep: 8, from: 7, how: ['Độ sâu luồng 8,0 m ở mực nước trung bình. Có tài liệu ghi mớn tối đa 7,7 m (chưa kiểm chứng)', 'Channel depth 8.0 m at mean sea level. One guide gives 7.7 m maximum draught (not verified)'], src: 'Swedish Maritime Administration, SOUNDREP card' }
  ];
  const inside = (z, la, lo) => {
    if (z.c) return Nav.rl(z.c[1], z.c[0], la, lo).nm <= z.c[2];
    let c = false; const r = z.g; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > la) !== (r[j + 1] > la) && lo < (r[j] - r[i]) * (la - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c;
  };
  for (const z of Z) { const [x, y, r] = z.c || [], k = z.c && Math.cos(y * Math.PI / 180); z.b = z.c ? [x - r / 59 / k, y - r / 59, x + r / 59 / k, y + r / 59] : [0, 1, 2, 3].map(i => Math[i < 2 ? 'min' : 'max'](...z.g.filter((v, j) => j % 2 === i % 2))); } // khung bao, loại nhanh vùng ở xa
  // pts: các điểm của tuyến theo thứ tự (điểm nào có cum thì lấy theo cum) → [{z, lat, lon, nm}] là chỗ vào từng vùng, theo thứ tự đi
  function scan(pts) {
    const o = [], left = new Set(Z); let cum = 0;
    for (let i = 0; i + 1 < pts.length && left.size; i++) {
      const a = pts[i], b = pts[i + 1], d = Nav.rl(a.lat, a.lon, b.lat, b.lon).nm, n = Math.max(1, Math.ceil(d)), q1 = Nav.mp(a.lat), q2 = Nav.mp(b.lat), dl = Nav.wrap(b.lon - a.lon); if (a.cum !== undefined) cum = a.cum;
      for (let k = 0; k <= n; k++) { const la = Nav.mpInv(q1 + (q2 - q1) * k / n), lo = Nav.wrap(a.lon + dl * k / n);
        for (const z of left) if (lo >= z.b[0] && lo <= z.b[2] && la >= z.b[1] && la <= z.b[3] && inside(z, la, lo)) { o.push({ z, lat: la, lon: lo, nm: cum + Nav.rl(a.lat, a.lon, la, lo).nm }); left.delete(z); } }
      cum += d;
    }
    return o;
  }
  // Mớn d (m) so với vùng: 'over' vượt, 'near' phải chú ý, 'ok' dưới mức, '' chưa nhập mớn
  const level = (z, d) => !d ? '' : d > (z.lim || Infinity) || d >= (z.dep || Infinity) ? 'over' : d >= z.from ? 'near' : 'ok';
  root.Notes = { Z, scan, level };
  if (typeof module !== 'undefined') module.exports = root.Notes;
})(typeof globalThis !== 'undefined' ? globalThis : this);
