-- CHẠY KHI MỞ TRANG ĐIỀU HÀNH CHO NHÂN SỰ (bản 2.1.0), sau khi owner duyệt bản xem thử.
-- Bỏ quy tắc việc Chờ quá 2 ngày tự hủy. Giữ hàm (trả 0) vì trình duyệt còn bản cũ vẫn gọi.
create or replace function public.job_expire() returns integer
language sql stable security definer set search_path = public as $$ select 0 $$;
