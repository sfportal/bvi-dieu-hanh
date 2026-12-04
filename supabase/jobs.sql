-- Quản lý công việc dự án (trang viec.html), độc lập với phần Công việc hiện có.
-- Bảng: job_perms (ai được giao việc, duyệt việc trễ), job_tasks (việc lớn + việc con), job_logs (nhật ký).
-- Chạy một lần trong Supabase SQL Editor. Chạy lại được (if not exists / create or replace).

create table if not exists public.job_perms (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now()
);

create table if not exists public.job_tasks (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.job_tasks(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 300),
  note text check (note is null or length(note) <= 4000),
  memo text check (memo is null or length(memo) <= 4000),
  grp text not null default 'khac' check (grp in ('vung','marketing','sales','khac')),
  fb_unit_id text check (fb_unit_id is null or length(fb_unit_id) <= 64),
  fb_unit_name text check (fb_unit_name is null or length(fb_unit_name) <= 200),
  creator_id uuid not null default auth.uid() references public.profiles(id),
  assignee_id uuid not null references public.profiles(id),
  start_on date,
  due_on date,
  status text not null default 'new' check (status in ('new','doing','done','cancel')),
  confirmed_at timestamptz,
  last_report_at timestamptz,
  done_at timestamptz,
  done_by uuid references public.profiles(id),
  late boolean not null default false,
  auto_cancel boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.job_tasks add column if not exists auto_cancel boolean not null default false;
alter table public.job_tasks add column if not exists memo text check (memo is null or length(memo) <= 4000);
-- người hỗ trợ: người cần nắm việc này xong hay chưa (mặc định chị Trinh, chọn ở trang)
alter table public.job_tasks add column if not exists support_id uuid references public.profiles(id);
create index if not exists job_tasks_parent on public.job_tasks(parent_id);
create index if not exists job_tasks_assignee on public.job_tasks(assignee_id);
create index if not exists job_tasks_due on public.job_tasks(due_on);
create index if not exists job_tasks_fb on public.job_tasks(fb_unit_id) where fb_unit_id is not null;

create table if not exists public.job_logs (
  id bigserial primary key,
  task_id uuid not null references public.job_tasks(id) on delete cascade,
  by uuid default auth.uid() references public.profiles(id),
  at timestamptz not null default now(),
  kind text not null check (kind in ('create','edit','status','report','sub','note')),
  note text check (note is null or length(note) <= 4000),
  diff jsonb
);
create index if not exists job_logs_task on public.job_logs(task_id, at desc);

-- ---------- hàm quyền ----------
-- Quản lý công việc: owner, hoặc người được owner cấp quyền (job_perms)
create or replace function public.job_mgr() returns boolean
language sql stable security definer set search_path = public as $$
  select is_active() and (my_role() = 'owner' or exists(select 1 from job_perms where user_id = auth.uid()))
$$;
create or replace function public.job_user() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(my_role() in ('owner','manager','staff'), false)
$$;
create or replace function public.job_vn_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date $$;
-- Đỏ: đang làm mà quá hạn hơn 4 ngày, hoặc 8 ngày không báo cáo tiến độ (4 ngày vàng + 4 ngày)
create or replace function public.job_is_red(t public.job_tasks) returns boolean
language sql stable as $$
  select t.status = 'doing' and (
    (t.due_on is not null and job_vn_today() > t.due_on + 4)
    or coalesce(t.last_report_at, t.confirmed_at) < now() - interval '8 days')
$$;
-- Ai thấy, ai sửa một việc: quản lý công việc, owner/quản lý xem, người tạo, người làm, người hỗ trợ (việc con theo việc lớn)
create or replace function public.job_can(p_id uuid, p_edit boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select job_user() and (job_mgr() or (not p_edit and my_role() in ('owner','manager')) or exists(
    select 1 from job_tasks t left join job_tasks p on p.id = t.parent_id
    where t.id = p_id and auth.uid() in (t.creator_id, t.assignee_id, t.support_id, p.creator_id, p.assignee_id, p.support_id)))
$$;
-- nhân sự nhận việc được: đang hoạt động, vai trò owner, quản lý, nhân viên
create or replace function public.job_person(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = p and active and role in ('owner','manager','staff'))
$$;
revoke all on function public.job_mgr(), public.job_user(), public.job_can(uuid, boolean), public.job_person(uuid) from public, anon;
grant execute on function public.job_mgr(), public.job_user(), public.job_can(uuid, boolean), public.job_person(uuid) to authenticated;

-- Danh sách người cho trang công việc
create or replace function public.job_people() returns table(id uuid, name text, role text, mgr boolean)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(nullif(p.name,''), p.email), p.role,
         p.role = 'owner' or exists(select 1 from job_perms j where j.user_id = p.id)
  from profiles p where job_user() and p.active and p.role in ('owner','manager','staff')
$$;
revoke all on function public.job_people() from public, anon;
grant execute on function public.job_people() to authenticated;

-- ---------- quy tắc khi thêm, sửa ----------
create or replace function public.job_tasks_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  mgr boolean := job_mgr();
  me uuid := auth.uid();
  chg jsonb;
  par public.job_tasks;
begin
  -- việc hệ thống (tự hủy việc chờ quá 2 ngày)
  if current_setting('job.sys', true) = '1' then new.updated_at := now(); return new; end if;
  if tg_op = 'INSERT' then
    new.creator_id := me; new.late := false; new.auto_cancel := false; new.done_at := null; new.done_by := null;
    new.confirmed_at := null; new.last_report_at := null;
    if new.status not in ('new','doing') then new.status := 'new'; end if;
    if new.parent_id is not null then
      select * into par from job_tasks where id = new.parent_id;
      if par.id is null or par.parent_id is not null then raise exception 'Việc lớn không hợp lệ'; end if;
      if not job_can(par.id, true) then raise exception 'Không có quyền thêm việc con'; end if;
      new.grp := par.grp; new.fb_unit_id := par.fb_unit_id; new.fb_unit_name := par.fb_unit_name; new.support_id := par.support_id;
    end if;
    -- ai cũng giao việc được, người thực hiện và người hỗ trợ phải là nhân sự đang dùng Công việc
    if not job_person(new.assignee_id) or (new.support_id is not null and not job_person(new.support_id)) then
      raise exception 'Người thực hiện, người hỗ trợ không hợp lệ'; end if;
    if new.status = 'doing' then
      if new.assignee_id <> me and new.parent_id is null then new.status := 'new';
      else new.confirmed_at := now(); new.last_report_at := now(); end if;
    end if;
    if new.status = 'doing' and new.parent_id is null and new.due_on is null then
      raise exception 'Cần hạn hoàn thành khi việc ở trạng thái đang làm'; end if;
    return new;
  end if;

  -- UPDATE
  new.id := old.id; new.creator_id := old.creator_id; new.parent_id := old.parent_id; new.created_at := old.created_at;
  new.updated_at := now();
  -- trễ: đã từng đỏ là trễ, kể cả hoàn thành sau đó
  new.late := old.late or job_is_red(old);
  if (new.assignee_id is distinct from old.assignee_id and not job_person(new.assignee_id))
     or (new.support_id is distinct from old.support_id and new.support_id is not null and not job_person(new.support_id)) then
    raise exception 'Người thực hiện, người hỗ trợ không hợp lệ'; end if;
  new.auto_cancel := old.auto_cancel and new.status = 'cancel';
  chg := (select coalesce(jsonb_object_agg(n.key, n.value), '{}'::jsonb)
          from jsonb_each(to_jsonb(new)) n join jsonb_each(to_jsonb(old)) o using (key)
          where n.value is distinct from o.value and n.key not in ('updated_at','late','last_report_at','sort'));
  if not mgr then
    if old.late or job_is_red(old) then
      if chg <> '{}'::jsonb then
        raise exception 'Việc đã chuyển đỏ (trễ). Chỉ quản lý đổi trạng thái hoặc xác nhận hoàn thành, bạn vẫn báo cáo tiến độ được.';
      end if;
    end if;
    -- người thực hiện được sửa hạn trong 1 ngày sau khi chuyển sang đang làm
    if old.confirmed_at is not null and old.parent_id is null and (chg ? 'due_on' or chg ? 'start_on')
       and not (me = old.assignee_id and old.confirmed_at > now() - interval '1 day') then
      raise exception 'Chỉ sửa hạn được trong 1 ngày sau khi nhận việc, quá hạn đó cần quản lý duyệt'; end if;
    if old.parent_id is null and chg ? 'status' and new.status = 'doing' and old.status = 'new' and me <> old.assignee_id then
      raise exception 'Chỉ người thực hiện xác nhận nhận việc'; end if;
    if old.parent_id is null and chg ? 'status' and new.status = 'new' and old.status <> 'new' then
      raise exception 'Chỉ owner, quản lý chuyển việc về Chờ'; end if;
  end if;
  -- chuyển về Chờ: tính lại 2 ngày chờ từ lúc này (lưu ở last_report_at), người làm phải xác nhận lại
  if old.parent_id is null and new.status = 'new' and old.status <> 'new' then
    new.confirmed_at := null; new.last_report_at := now();
  end if;
  if chg ? 'assignee_id' and old.parent_id is null then
    new.confirmed_at := null; if new.status = 'doing' then new.status := 'new'; end if;
  end if;
  if new.status = 'doing' and old.status = 'new' then
    new.confirmed_at := now(); new.last_report_at := now();
  end if;
  if new.status = 'doing' and old.parent_id is null and new.due_on is null then
    raise exception 'Cần hạn hoàn thành khi chuyển sang đang làm'; end if;
  if new.status in ('done','cancel') and old.status not in ('done','cancel') then
    new.done_at := now(); new.done_by := me;
  elsif new.status in ('new','doing') then
    new.done_at := null; new.done_by := null;
  else
    new.done_at := old.done_at; new.done_by := old.done_by;
  end if;
  return new;
end $$;

drop trigger if exists job_tasks_guard on public.job_tasks;
create trigger job_tasks_guard before insert or update on public.job_tasks
  for each row execute function public.job_tasks_guard();

-- Nhật ký tự động: tạo, sửa, đổi trạng thái; việc con ghi vào việc lớn
create or replace function public.job_tasks_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare d jsonb; k text; tid uuid; lbl text;
begin
  tid := coalesce(new.parent_id, new.id);
  if tg_op = 'INSERT' then
    insert into job_logs(task_id, by, kind, note) values (tid, auth.uid(), case when new.parent_id is null then 'create' else 'sub' end,
      case when new.parent_id is null then 'Tạo việc' else 'Thêm việc con: ' || new.title end);
    return null;
  end if;
  d := (select coalesce(jsonb_object_agg(n.key, jsonb_build_array(o.value, n.value)), '{}'::jsonb)
        from jsonb_each(to_jsonb(new)) n join jsonb_each(to_jsonb(old)) o using (key)
        where n.value is distinct from o.value
          and n.key in ('title','note','memo','grp','fb_unit_id','fb_unit_name','assignee_id','support_id','start_on','due_on','status','late'));
  if d = '{}'::jsonb then return null; end if;
  k := case when new.parent_id is not null then 'sub' when d ? 'status' then 'status' else 'edit' end;
  if current_setting('job.sys', true) = '1' then
    insert into job_logs(task_id, by, kind, note, diff) values (tid, null, 'status', 'Tự hủy: chờ quá 2 ngày chưa chuyển sang đang làm', d);
    return null;
  end if;
  lbl := case when new.parent_id is not null then 'Việc con "' || new.title || '": '
              || case when d ? 'status' then case new.status when 'done' then 'xong' when 'cancel' then 'hủy' else 'mở lại' end else 'sửa' end
              else null end;
  insert into job_logs(task_id, by, kind, note, diff) values (tid, auth.uid(), k, lbl, d);
  return null;
end $$;
drop trigger if exists job_tasks_log on public.job_tasks;
create trigger job_tasks_log after insert or update on public.job_tasks
  for each row execute function public.job_tasks_log();

-- Báo cáo tiến độ: cập nhật lần báo cáo gần nhất của việc
create or replace function public.job_logs_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'report' then update job_tasks set last_report_at = now() where id = new.task_id; end if;
  return null;
end $$;
drop trigger if exists job_logs_report on public.job_logs;
create trigger job_logs_report after insert on public.job_logs
  for each row execute function public.job_logs_report();

-- ---------- RLS ----------
alter table public.job_perms enable row level security;
alter table public.job_tasks enable row level security;
alter table public.job_logs enable row level security;

drop policy if exists job_perms_read on public.job_perms;
create policy job_perms_read on public.job_perms for select to authenticated using (job_user());
drop policy if exists job_perms_owner on public.job_perms;
create policy job_perms_owner on public.job_perms for all to authenticated
  using (my_role() = 'owner') with check (my_role() = 'owner');

drop policy if exists job_tasks_sel on public.job_tasks;
create policy job_tasks_sel on public.job_tasks for select to authenticated using (job_can(id, false));
drop policy if exists job_tasks_ins on public.job_tasks;
create policy job_tasks_ins on public.job_tasks for insert to authenticated with check (job_user());
drop policy if exists job_tasks_upd on public.job_tasks;
create policy job_tasks_upd on public.job_tasks for update to authenticated using (job_can(id, true)) with check (job_user());
drop policy if exists job_tasks_del on public.job_tasks;
create policy job_tasks_del on public.job_tasks for delete to authenticated
  using (job_mgr() or (job_user() and creator_id = auth.uid() and confirmed_at is null and not late));

drop policy if exists job_logs_sel on public.job_logs;
create policy job_logs_sel on public.job_logs for select to authenticated using (job_can(task_id, false));
drop policy if exists job_logs_ins on public.job_logs;
create policy job_logs_ins on public.job_logs for insert to authenticated
  with check (kind in ('report','note') and by = auth.uid() and job_can(task_id, true));

grant select, insert, update, delete on public.job_tasks to authenticated;
grant select, insert on public.job_logs to authenticated;
grant usage, select on sequence public.job_logs_id_seq to authenticated;
grant select, insert, delete on public.job_perms to authenticated;

notify pgrst, 'reload schema';

-- Danh sách vùng FarmBase (chỉ id, tên, mã, xã, tỉnh) để nhân viên gắn việc vào vùng
create or replace function public.job_fb_units() returns table(id text, name text, code text, ward text, province text)
language sql stable security definer set search_path = public as $$
  select coalesce(e.value->>'id', e.key), coalesce(e.value->>'name',''), coalesce(e.value->>'code',''), coalesce(e.value->>'ward',''), coalesce(e.value->>'province','')
  from app_secrets s, jsonb_each(coalesce(s.v::jsonb->'units','{}'::jsonb)) e
  where s.k = 'fbsync:units' and job_user()
$$;
revoke all on function public.job_fb_units() from public, anon;
grant execute on function public.job_fb_units() to authenticated;
notify pgrst, 'reload schema';

-- Việc chờ quá 2 ngày chưa chuyển sang đang làm thì tự hủy (tính vào cảnh báo KPI). Trang gọi hàm này mỗi lần mở.
create or replace function public.job_expire() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not job_user() then return 0; end if;
  perform set_config('job.sys', '1', true);
  update job_tasks set status = 'cancel', auto_cancel = true, done_at = now()
   where status = 'new' and parent_id is null and coalesce(last_report_at, created_at) < now() - interval '2 days';
  get diagnostics n = row_count;
  perform set_config('job.sys', '', true);
  return n;
end $$;
revoke all on function public.job_expire() from public, anon;
grant execute on function public.job_expire() to authenticated;
notify pgrst, 'reload schema';
