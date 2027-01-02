# Nguồn dữ liệu và giấy phép

Quãng đường chỉ để tham khảo, không dùng để hành hải.

| File | Nguồn | Giấy phép | Đã sửa |
| --- | --- | --- | --- |
| `net.js` | Eurostat SeaRoute, mạng marnet: https://github.com/eurostat/searoute | EUPL-1.2 | Có: bỏ đoạn cắt đất, thêm điểm ven bờ, đoạn nối và sông |
| `grid.js` | Tạo từ `net.js` và Natural Earth | EUPL-1.2 | |
| `ports.js` | NGA World Port Index (Pub. 150), bản sao tại https://github.com/datasets/world-port-index | Public domain | Rút gọn, thêm múi giờ |
| `port-info.js` | NGA World Port Index (Pub. 150), cùng bản sao trên | Public domain | Rút gọn, bỏ mục Unknown và vài số sai rõ |
| `notes.js` | Nghị quyết IMO MSC.63(67), 73(69), 110(73), 127(75), 162(78), 300(87), 314(88), 315(88), 332(90), 389(94); MPA Singapore; UK MCA MGN 364 Amendment 2; Reef VTS User Guide (MSQ); Navigation through Danish Waters v16; AMSA; Oasis P&I Circular 2202, 2203; West P&I; MSCIO; Japan Coast Guard; Suez Canal Authority; The Maritime Executive | Chỉ lấy số liệu (kênh VHF, giới hạn, toạ độ), tự viết lại lời | Nguồn từng vùng ghi trong file. Mục chưa đối chiếu được với văn bản gốc thì app ghi rõ |
| 17 cảng Việt Nam bổ sung và cảng Thanh Hoa (sửa vị trí) trong `ports.js` (`tools/ports-extra.csv`) | OpenStreetMap: https://www.openstreetmap.org/copyright | ODbL 1.0, © OpenStreetMap contributors | Lấy điểm giữa vùng cảng, làm tròn 4 số lẻ |
| 328 cảng bổ sung ngoài danh sách trên trong `ports.js` (`tools/ports-extra.csv`) | OpenStreetMap: https://www.openstreetmap.org/copyright (132 cảng); Wikidata: https://www.wikidata.org (196 cảng) | ODbL 1.0, © OpenStreetMap contributors; CC0 1.0 | Chỉ lấy cảng có ít nhất hai nguồn khớp tên hoặc mã và vị trí (OpenStreetMap, Wikidata, UN/LOCODE); làm tròn 4 số lẻ |
| 190 cảng bổ sung ở v2.5 trong `ports.js` (`tools/ports-extra.csv`) | OpenStreetMap (177 cảng); Wikidata (13 cảng) | ODbL 1.0, © OpenStreetMap contributors; CC0 1.0 | Tìm cảng thiếu và đối chiếu bằng IMF PortWatch (https://portwatch.imf.org) và UN/LOCODE; tọa độ lấy từ OpenStreetMap, Wikidata |
| `land.js`, tên vùng biển trong `marks.js`, sông trong `net.js` | Natural Earth 1:50m và 1:10m: https://www.naturalearthdata.com | Public domain | Rút gọn |
| Mũi đất, đảo, hải đăng trong `marks.js` | Wikidata: https://www.wikidata.org | CC0 | Chỉ giữ điểm gần mạng tuyến |
| Múi giờ cảng trong `ports.js` | timezone-boundary-builder, qua thư viện geo-tz (MIT): https://github.com/evansiroky/timezone-boundary-builder | ODbL 1.0, dữ liệu © OpenStreetMap contributors | |
| Danh sách gợi ý khi tìm cảng | Lucian UX/UI #429: https://lucianlabs.dev/uxui-prompt/ | MIT | Có |
| Bộ tính triều trong `tide-data.js` | Neaps tide predictor: https://github.com/openwatersio/neaps | MIT (`licenses/NEAPS-MIT.txt`) | Không sửa |
| Trạm triều và dòng triều của Mỹ trong `tide-data.js` | NOAA CO-OPS, qua Slackwater database: https://github.com/openwatersio/slackwater-database | Public domain | Rút gọn, làm tròn |
| Trạm triều nước khác trong `tide-data.js` | Hart-Davis, M., Dettmering, D., Seitz, F. (2025), TICON-4: TIdal CONstants based on GESLA-4 sea-level records, SEANOE, https://doi.org/10.17882/109129; Kartverket (Na Uy); đều qua Slackwater database | CC BY 4.0; riêng 280 trạm là CC BY-NC 4.0 (chỉ dùng phi thương mại, app ghi rõ ở từng trạm) | Rút gọn, làm tròn; thay số Hong Kong bằng bản nguồn gốc đã sửa giờ; bỏ 4 trạm sai pha |

Quãng đường được đối chiếu với NGA Pub. 151 "Distances Between Ports". Bảng này không nằm trong app.

Vị trí 17 cảng bổ sung được đối chiếu với UN/LOCODE (UNECE, bản sao tại https://github.com/datasets/un-locode) và ranh giới vùng nước cảng biển trong các Thông tư của Bộ Xây dựng (49, 52, 53, 54, 61/2025/TT-BXD và 82/2026/TT-BXD). Vị trí Thanh Hoa (Lễ Môn) được đối chiếu với Hiệp hội Cảng biển Việt Nam: https://www.vpa.org.vn. Nguồn từng cảng ghi trong `tools/ports-extra.csv`. UN/LOCODE chỉ ghi tới phút nên có thể lệch vài NM.

Toàn văn giấy phép EUPL-1.2 và MIT (Lucian) nằm trong thư mục `licenses/`.
