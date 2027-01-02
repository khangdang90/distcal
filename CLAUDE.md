# DistCal

App PWA chạy offline: quãng đường biển tham khảo giữa hai cảng (không cắt qua đất), waypoint, ETA; tab riêng tính khoảng cách 2 điểm và tab Set & Drift, đều kèm lời giải. HTML/CSS/JS thuần, không thư viện, không bước build.

## Trả lời
- Luôn bằng tiếng Việt, ý chính trước, ngắn gọn, cuối câu trả lời gợi ý bước tiếp theo.
- Thuật ngữ hàng hải giữ tiếng Anh kèm nghĩa tiếng Việt.
- Không chắc thì nói "Tôi không chắc". Không bịa số liệu, link, nguồn.

## File
- `index.html`: khung trang, CSS, đăng nhập Google. `app.js`: giao diện; chữ có 2 bản vi/en, sửa thì sửa cả hai.
- `nav.js`: GC (Vincenty), RL, Set/Drift/leeway, giờ. `steps.js`: lời giải từng bước. `route.js`: tìm đường, rút gọn, đặt tên waypoint. `map.js`: bản đồ. `land-test.js`: đo đoạn cắt đất.
- Dữ liệu tạo bằng `tools/` (không sửa tay): `net.js`, `grid.js`, `ports.js`, `land.js`, `marks.js`. Đổi `net.js` thì phải tạo lại `grid.js` rồi `marks.js`. Thêm cảng: ghi vào `tools/ports-extra.csv` kèm nguồn (trùng tên, nước và mã UN/LOCODE với World Port Index thì thay vị trí cũ), rồi tạo lại `ports.js`, `net.js`, `grid.js`, `marks.js`. Cảng đã có nhưng thiếu tên quen dùng: ghi vào `tools/ports-alias.csv`.
- Dữ liệu thô để ở `D:\KhangPro\DistCal-data` (ngoài kho, không đưa lên mạng). Tạo lại tất cả: `sh tools/build-all.sh D:/KhangPro/DistCal-data/raw D:/KhangPro/DistCal-data/tz/node_modules/geo-tz/dist/find-all.js`.
- `port-info.js`: độ sâu, giới hạn tàu, hoa tiêu, dịch vụ từng cảng cho thẻ Thông tin cảng. Cùng thứ tự với `PORTS.p` nên tạo lại `ports.js` thì phải tạo lại file này: `node tools/build-info.js D:/KhangPro/DistCal-data/raw/ports.csv port-info.js`.
- `notes.js`: vùng báo cáo, VTS, chỗ giới hạn mớn nước cho thẻ Lưu ý trên tuyến. Nhập tay: mỗi vùng ghi nguồn; chưa đọc được văn bản gốc thì đặt `un: 1`, ranh giới vẽ gần đúng thì `ap: 1`; sửa số thì đổi ngày đối chiếu ở đầu file và trong chữ `nt_note`. Mớn Panama Canal đổi theo mùa, kiểm tra lại mỗi lần ra bản mới.
- `tide.js`: dự báo thủy triều, dòng triều cho tab Thủy triều. `tide-data.js` (bộ tính Neaps + 8682 trạm, gần 3 MB) chỉ nạp khi mở tab; tạo bằng `node tools/build-tide.js <FX-8586_Marine_Navigator_PHAT_HANH.html>`.
- `sw.js`: chạy offline. `apps-script.gs`: ghi danh sách người dùng vào Google Sheet. `test.js`, `tools/check-pub151.js`: kiểm tra.

## Khi sửa
- Sửa ít nhất có thể, không thêm thư viện hay tài nguyên phải có mạng mới chạy.
- Mỗi lần sửa app, tăng cùng một số ở 3 chỗ: `VERSION` trong `sw.js`, `APP_VER` trong `app.js`, `?v=` trong `index.html`. Tăng cả số ở cuối trang (ví dụ v1.8 → v1.9).
- Khoá localStorage phải có tiền tố `dist_`, cache `dist-`: các app cùng tên miền github.io dùng chung kho lưu.
- Chạy `node test.js`, phải báo "TẤT CẢ ĐẠT". Sửa `route.js` hoặc mạng biển thì chạy thêm `node tools/check-pub151.js D:/KhangPro/DistCal-data/raw/p151.json` (lần trước: lệch giữa 1,2%).
- Sửa giao diện thì xem ở 390 px và ở cỡ PC, cả chế độ Night.

## Đưa lên GitHub
- Hỏi người dùng trước khi push.
- Kho công khai: không đưa mật khẩu, khóa, link Sheet, dữ liệu cá nhân vào.
