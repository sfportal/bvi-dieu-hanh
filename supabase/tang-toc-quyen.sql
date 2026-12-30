-- Tăng tốc quyền đọc (RLS) cho job_tasks, job_logs, activity_log. Bản 2.8.0, 30/12/2026.
-- Không đổi ai được thấy gì: chỉ để máy chủ kiểm tra vai trò một lần mỗi truy vấn thay vì một lần mỗi dòng.
-- Đo trên dữ liệu thật (377 việc): đọc job_tasks từ ~410-510 ms còn ~2 ms, số dòng mỗi vai trò không đổi.
-- ĐÃ CHẠY trên Supabase ngày 30/12/2026 (migration tang_toc_quyen_job_log, tang_toc_quyen_job_logs). Đo lại sau khi chạy, 16 tài khoản: job_tasks, job_logs, activity_log đều dưới 12 ms.
-- Hoàn tác: phần cuối file.

-- người thấy mọi việc: owner, quản lý, người có quyền Quản lý công việc (job_perms)
create or replace function public.job_see_all() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select job_user() and (job_mgr() or my_role() in ('owner','manager'))
$$;
-- việc cha p_id có phải của mình không (tạo, giao, hỗ trợ); security definer để không gọi lại RLS của job_tasks
create or replace function public.job_mine(p_id uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select p_id is not null and exists(select 1 from job_tasks where id = p_id and auth.uid() in (creator_id, assignee_id, support_id))
$$;
revoke all on function public.job_see_all() from public, anon;
revoke all on function public.job_mine(uuid) from public, anon;
grant execute on function public.job_see_all() to authenticated;
grant execute on function public.job_mine(uuid) to authenticated;

-- job_tasks: giống job_can(id, false/true) nhưng hàm vai trò chạy một lần (select ...)
alter policy job_tasks_sel on public.job_tasks using (
  (select public.job_see_all())
  or ((select public.job_user()) and ((select auth.uid()) in (creator_id, assignee_id, support_id) or public.job_mine(parent_id))));
alter policy job_tasks_upd on public.job_tasks using (
  (select public.job_user()) and ((select public.job_mgr()) or (select auth.uid()) in (creator_id, assignee_id, support_id) or public.job_mine(parent_id)))
  with check ((select public.job_user()));
alter policy job_tasks_del on public.job_tasks using (
  (select public.job_mgr()) or ((select public.job_user()) and creator_id = (select auth.uid()) and confirmed_at is null and not late));

-- job_logs: người thấy mọi việc thì khỏi kiểm từng dòng; nhân viên thấy nhật ký của những việc mình thấy (tập việc tính một lần)
alter policy job_logs_sel on public.job_logs using ((select public.job_see_all()) or ((select public.job_user()) and task_id in (select t.id from public.job_tasks t)));

-- activity_log (trang Nhật ký, Tài khoản)
alter policy log_read on public.activity_log using ((select public.is_active()) and (select public.my_role()) in ('owner','manager'));

-- ---------- HOÀN TÁC (nếu cần) ----------
-- alter policy job_tasks_sel on public.job_tasks using (job_can(id, false));
-- alter policy job_tasks_upd on public.job_tasks using (job_can(id, true)) with check (job_user());
-- alter policy job_tasks_del on public.job_tasks using (job_mgr() or (job_user() and creator_id = auth.uid() and confirmed_at is null and not late));
-- alter policy job_logs_sel on public.job_logs using (job_can(task_id, false));
-- alter policy log_read on public.activity_log using (is_active() and my_role() in ('owner','manager'));
-- drop function public.job_see_all(); drop function public.job_mine(uuid);
