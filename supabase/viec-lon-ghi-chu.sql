-- TRẠNG THÁI: chờ owner duyệt, chưa chạy trên máy chủ thật (28/12/2026).
-- Cho phép docs lưu việc lớn (goals), việc gắn vào việc lớn (goal_links), ghi chú khách (opp_notes).
-- Trang Điều hành từ 2.2.0 cần ba loại này; thiếu thì lưu báo lỗi docs_col_check. Không sửa, không xóa dữ liệu cũ.
alter table public.docs drop constraint if exists docs_col_check;
alter table public.docs add constraint docs_col_check check (col = any (array['zones','people','tasks','contracts','daily','units','events','leaves','faqs','supports','contacts','away','claims','goals','goal_links','opp_notes']));
