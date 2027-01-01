# DistCal

App PWA chạy offline: quãng đường biển tham khảo giữa hai cảng (không cắt qua đất), waypoint, ETA; tab riêng tính khoảng cách 2 điểm và tab Set & Drift, đều kèm lời giải. HTML/CSS/JS thuần, không thư viện, không bước build.

## Trả lời
- Luôn bằng tiếng Việt, ý chính trước, ngắn gọn, cuối câu trả lời gợi ý bước tiếp theo.
- Thuật ngữ hàng hải giữ tiếng Anh kèm nghĩa tiếng Việt.
- Không chắc thì nói "Tôi không chắc". Không bịa số liệu, link, nguồn.

## File
- `index.html`: khung trang, CSS, đăng nhập Google. `app.js`: giao diện; chữ có 2 bản vi/en, sửa thì sửa cả hai.
- `nav.js`: GC (Vincenty), RL, Set/Drift/leeway, giờ. `steps.js`: lời giải từng bước. `route.js`: tìm đường, rút gọn, đặt tên waypoint. `map.js`: bản đồ. `land-test.js`: đo đoạn cắt đất.
- Dữ liệu tạo bằng `tools/` (không sửa tay): `net.js`, `grid.js`, `ports.js`, `land.js`, `marks.js`. Đổi `net.js` thì phải tạo lại `grid.js`. Thêm cảng: ghi vào `tools/ports-extra.csv` kèm nguồn, rồi tạo lại `ports.js`, `net.js`, `grid.js`.
- `sw.js`: chạy offline. `apps-script.gs`: ghi danh sách người dùng vào Google Sheet. `test.js`, `tools/check-pub151.js`: kiểm tra.

## Khi sửa
- Sửa ít nhất có thể, không thêm thư viện hay tài nguyên phải có mạng mới chạy.
- Mỗi lần sửa app, tăng cùng một số ở 3 chỗ: `VERSION` trong `sw.js`, `APP_VER` trong `app.js`, `?v=` trong `index.html`. Tăng cả số ở cuối trang (v1.0).
- Khoá localStorage phải có tiền tố `dist_`, cache `dist-`: các app cùng tên miền github.io dùng chung kho lưu.
- Chạy `node test.js`, phải báo "TẤT CẢ ĐẠT". Sửa `route.js` hoặc mạng biển thì chạy thêm `tools/check-pub151.js`.
- Sửa giao diện thì xem ở 390 px và ở cỡ PC, cả chế độ Night.

## Đưa lên GitHub
- Hỏi người dùng trước khi push.
- Kho công khai: không đưa mật khẩu, khóa, link Sheet, dữ liệu cá nhân vào.
