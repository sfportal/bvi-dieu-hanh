# Nhật ký thay đổi

Ghi theo phiên bản trong file `VERSION` (dạng `lớn.vừa.nhỏ`). Mỗi lần xuất bản tính năng mới: tăng số vừa; chỉ sửa lỗi: tăng số nhỏ; thay đổi lớn làm khác cách dùng: tăng số lớn. Thêm mục mới lên đầu file trong cùng commit đổi `VERSION`. Khi `VERSION` đổi trên `main`, GitHub Actions tự gắn tag `v<phiên bản>` và tạo bản phát hành (Releases) với nội dung mục tương ứng ở đây.

Trong app, owner xem phiên bản đang chạy ở trang Tài khoản › khung Hệ thống.

## 1.1.0 (24/12/2026)

Thêm mới:
- Quản lý nhiều doanh nghiệp trên cùng một hệ thống. Mỗi doanh nghiệp có dữ liệu và owner riêng, không xem được dữ liệu của nhau (bảng `orgs`, cột `org_id`, policy tách doanh nghiệp).
- Superadmin: bấm tên mình › "Doanh nghiệp (superadmin)" để thêm doanh nghiệp, tạo owner, đổi tên, khóa, mở khóa, vào xem từng doanh nghiệp.
- Doanh nghiệp mới dùng được Vùng FarmBase, Công việc, Kết quả tháng, Mục tiêu và tài khoản. Sales, thực địa, thu chi, Drive, tài liệu, API đối tác, Trace3 vẫn chỉ dành cho BVI.

Không đổi: dữ liệu và cách dùng của BVI giữ nguyên.

## 1.0.0 (24/12/2026)

Bản đầu tiên có đánh số phiên bản. Gồm toàn bộ tính năng đã xuất bản đến 11/12/2026 (vùng trồng, Vùng FarmBase, Công việc FarmBase, Kết quả tháng, sales, báo giá, thu chi, API đối tác, báo cáo khách, trang DaLa).

Thêm mới:
- Kiểm tra tự động (GitHub Actions) mỗi lần push và mỗi PR: dựng lại `index.html`, kiểm tra cú pháp, chạy kiểm thử, quét lộ khóa bí mật, kiểm tra Edge Function, kiểm tra script ngoài có mã toàn vẹn (SRI).
- Sau khi push lên `main`: tự kiểm tra GitHub Pages đã chạy đúng bản mới.
- Phiên bản hiện trong app, có báo "có bản mới, tải lại trang".
- Nhật ký lỗi giao diện: lỗi JavaScript trên máy người dùng tự gửi về (hàm `nhat-ky-loi`), owner xem trong trang Tài khoản.
- Script thư viện ngoài (supabase-js, jszip) có mã toàn vẹn SRI.
