-- Bản 2.1.0: bỏ tự hủy việc.
-- ĐÃ CHẠY 27/12/2026 theo yêu cầu của owner. Bỏ quy tắc việc Chờ quá 2 ngày tự hủy. Giữ hàm (trả 0) vì trình duyệt còn bản cũ vẫn gọi.
create or replace function public.job_expire() returns integer
language sql stable security definer set search_path = public as $$ select 0 $$;
