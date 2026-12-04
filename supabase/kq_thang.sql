-- Kết quả tháng FarmBase: owner nhập số liệu tháng (doanh thu, mã, lỗi, sự kiện, số liệu từng người),
-- trang tự lấy việc đỏ, vàng, đúng hạn từ Công việc FarmBase và tính thưởng theo chính sách thưởng phạt.
-- Chạy lại nhiều lần vẫn an toàn.
create table if not exists public.kq_months (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),
  data jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);
alter table public.kq_months enable row level security;
drop policy if exists kq_months_sel on public.kq_months;
create policy kq_months_sel on public.kq_months for select to authenticated using (job_user());
drop policy if exists kq_months_owner on public.kq_months;
create policy kq_months_owner on public.kq_months for all to authenticated
  using (is_active() and my_role() = 'owner') with check (is_active() and my_role() = 'owner');
revoke all on public.kq_months from anon;

-- Bảng việc chung: việc lớn của mọi người (không gồm việc con, nhật ký) để cả nhóm thấy ai đang vướng gì, trễ vàng, trễ đỏ.
drop function if exists public.job_board(date, date);
create or replace function public.job_board(p_from date, p_to date)
returns table (id uuid, title text, note text, memo text, grp text, fb_unit_name text, assignee_id uuid, creator_id uuid, support_id uuid,
  status text, start_on date, due_on date, confirmed_at timestamptz, last_report_at timestamptz, done_at timestamptz,
  late boolean, auto_cancel boolean, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.title, t.note, t.memo, t.grp, t.fb_unit_name, t.assignee_id, t.creator_id, t.support_id, t.status, t.start_on, t.due_on,
         t.confirmed_at, t.last_report_at, t.done_at, t.late, t.auto_cancel, t.created_at
    from job_tasks t
   where job_user() and t.parent_id is null
     and (t.status in ('new','doing')
          or t.due_on between p_from and p_to
          or (t.done_at at time zone 'Asia/Ho_Chi_Minh')::date between p_from and p_to)
   order by t.due_on nulls last
   limit 3000
$$;
revoke all on function public.job_board(date, date) from public, anon;
grant execute on function public.job_board(date, date) to authenticated;
notify pgrst, 'reload schema';
