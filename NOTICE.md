# Nguồn dữ liệu và giấy phép

Quãng đường chỉ để tham khảo, không dùng để hành hải.

| File | Nguồn | Giấy phép | Đã sửa |
| --- | --- | --- | --- |
| `net.js` | Eurostat SeaRoute, mạng marnet: https://github.com/eurostat/searoute | EUPL-1.2 | Có: bỏ đoạn cắt đất, thêm điểm ven bờ, đoạn nối và sông |
| `grid.js` | Tạo từ `net.js` và Natural Earth | EUPL-1.2 | |
| `ports.js` | NGA World Port Index (Pub. 150), bản sao tại https://github.com/datasets/world-port-index | Public domain | Rút gọn, thêm múi giờ |
| `land.js`, tên vùng biển trong `marks.js`, sông trong `net.js` | Natural Earth 1:50m và 1:10m: https://www.naturalearthdata.com | Public domain | Rút gọn |
| Mũi đất, đảo, hải đăng trong `marks.js` | Wikidata: https://www.wikidata.org | CC0 | Chỉ giữ điểm gần mạng tuyến |
| Múi giờ cảng trong `ports.js` | timezone-boundary-builder, qua thư viện geo-tz (MIT): https://github.com/evansiroky/timezone-boundary-builder | ODbL 1.0, dữ liệu © OpenStreetMap contributors | |
| Danh sách gợi ý khi tìm cảng | Lucian UX/UI #429: https://lucianlabs.dev/uxui-prompt/ | MIT | Có |

Quãng đường được đối chiếu với NGA Pub. 151 "Distances Between Ports". Bảng này không nằm trong app.

Toàn văn giấy phép EUPL-1.2 và MIT (Lucian) nằm trong thư mục `licenses/`.
