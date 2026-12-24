# Nhật ký thay đổi

Ghi theo phiên bản trong file `VERSION` (dạng `lớn.vừa.nhỏ`). Mỗi lần xuất bản tính năng mới: tăng số vừa; chỉ sửa lỗi: tăng số nhỏ; thay đổi lớn làm khác cách dùng: tăng số lớn. Thêm mục mới lên đầu file trong cùng commit đổi `VERSION`. Khi `VERSION` đổi trên `main`, GitHub Actions tự gắn tag `v<phiên bản>` và tạo bản phát hành (Releases) với nội dung mục tương ứng ở đây.

Trong app, owner xem phiên bản đang chạy ở trang Tài khoản › khung Hệ thống.

## 1.0.1 (24/12/2026)

Sửa:
- Bỏ mã bản dựng khỏi `index.html` (làm kiểm tra tự động báo đỏ mỗi khi ghép 2 PR). Bản dựng nay hiện theo giờ xuất bản; bước "Xác nhận xuất bản" so cả file `index.html`.
- Dựng lại `index.html` sau khi ghép PR tinh gọn menu.

## 1.0.0 (24/12/2026)

Bản đầu tiên có đánh số phiên bản. Gồm toàn bộ tính năng đã xuất bản đến 11/12/2026 (vùng trồng, Vùng FarmBase, Công việc FarmBase, Kết quả tháng, sales, báo giá, thu chi, API đối tác, báo cáo khách, trang DaLa).

Thêm mới:
- Kiểm tra tự động (GitHub Actions) mỗi lần push và mỗi PR: dựng lại `index.html`, kiểm tra cú pháp, chạy kiểm thử, quét lộ khóa bí mật, kiểm tra Edge Function, kiểm tra script ngoài có mã toàn vẹn (SRI).
- Sau khi push lên `main`: tự kiểm tra GitHub Pages đã chạy đúng bản mới.
- Phiên bản hiện trong app, có báo "có bản mới, tải lại trang".
- Nhật ký lỗi giao diện: lỗi JavaScript trên máy người dùng tự gửi về (hàm `nhat-ky-loi`), owner xem trong trang Tài khoản.
- Script thư viện ngoài (supabase-js, jszip) có mã toàn vẹn SRI.
