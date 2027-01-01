# Nguồn dữ liệu và giấy phép

Quãng đường chỉ để tham khảo, không dùng để hành hải.

| File | Nguồn | Giấy phép | Đã sửa |
| --- | --- | --- | --- |
| `net.js` | Eurostat SeaRoute, mạng marnet: https://github.com/eurostat/searoute | EUPL-1.2 | Có: bỏ đoạn cắt đất, thêm điểm ven bờ, đoạn nối và sông |
| `grid.js` | Tạo từ `net.js` và Natural Earth | EUPL-1.2 | |
| `ports.js` | NGA World Port Index (Pub. 150), bản sao tại https://github.com/datasets/world-port-index | Public domain | Rút gọn, thêm múi giờ |
| 17 cảng Việt Nam bổ sung và cảng Thanh Hoa (sửa vị trí) trong `ports.js` (`tools/ports-extra.csv`) | OpenStreetMap: https://www.openstreetmap.org/copyright | ODbL 1.0, © OpenStreetMap contributors | Lấy điểm giữa vùng cảng, làm tròn 4 số lẻ |
| 328 cảng bổ sung ngoài danh sách trên trong `ports.js` (`tools/ports-extra.csv`) | OpenStreetMap: https://www.openstreetmap.org/copyright (132 cảng); Wikidata: https://www.wikidata.org (196 cảng) | ODbL 1.0, © OpenStreetMap contributors; CC0 1.0 | Chỉ lấy cảng có ít nhất hai nguồn khớp tên hoặc mã và vị trí (OpenStreetMap, Wikidata, UN/LOCODE); làm tròn 4 số lẻ |
| `land.js`, tên vùng biển trong `marks.js`, sông trong `net.js` | Natural Earth 1:50m và 1:10m: https://www.naturalearthdata.com | Public domain | Rút gọn |
| Mũi đất, đảo, hải đăng trong `marks.js` | Wikidata: https://www.wikidata.org | CC0 | Chỉ giữ điểm gần mạng tuyến |
| Múi giờ cảng trong `ports.js` | timezone-boundary-builder, qua thư viện geo-tz (MIT): https://github.com/evansiroky/timezone-boundary-builder | ODbL 1.0, dữ liệu © OpenStreetMap contributors | |
| Danh sách gợi ý khi tìm cảng | Lucian UX/UI #429: https://lucianlabs.dev/uxui-prompt/ | MIT | Có |

Quãng đường được đối chiếu với NGA Pub. 151 "Distances Between Ports". Bảng này không nằm trong app.

Vị trí 17 cảng bổ sung được đối chiếu với UN/LOCODE (UNECE, bản sao tại https://github.com/datasets/un-locode) và ranh giới vùng nước cảng biển trong các Thông tư của Bộ Xây dựng (49, 52, 53, 54, 61/2025/TT-BXD và 82/2026/TT-BXD). Vị trí Thanh Hoa (Lễ Môn) được đối chiếu với Hiệp hội Cảng biển Việt Nam: https://www.vpa.org.vn. Nguồn từng cảng ghi trong `tools/ports-extra.csv`. UN/LOCODE chỉ ghi tới phút nên có thể lệch vài NM.

Toàn văn giấy phép EUPL-1.2 và MIT (Lucian) nằm trong thư mục `licenses/`.
