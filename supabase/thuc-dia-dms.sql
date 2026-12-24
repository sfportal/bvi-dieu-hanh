-- Thực địa, sales: DMS đợt 1 và đồng bộ với Công việc đơn vị (24/12/2026, owner duyệt trước khi chạy).
-- Chạy SAU thuc-dia.sql, jobs.sql, jobs-ho-tro.sql. Chỉ thêm cột, bảng, hàm; không sửa, không xóa dữ liệu cũ.
--  1. fw_places: danh bạ điểm (khách, HTX, đại lý, vườn) có tọa độ, dùng để gợi ý khi check-in và xếp tuyến.
--  2. fw_tasks: + job_id (gắn việc ở Công việc đơn vị), + seq (thứ tự trong tuyến ngày), + place_id.
--  3. fw_logs: + kind 'out' (check-out), + place_id, visit (loại ghé), next_step, next_on (hẹn lần sau).
--  4. Check-in, ghi việc, check-out ở việc có gắn job_id tự thành dòng báo cáo tiến độ (job_logs kind 'report',
--     diff {"src":"field"}) của việc đó. Kết quả "Xong" không tự hoàn thành việc: ghi đề nghị, quản lý xác nhận.
--  5. fw_task_from_job(): người sửa được một việc ở Công việc đơn vị gửi việc đó đi thực địa (tạo fw_task cho người làm).

-- 1. Danh bạ điểm
create table if not exists public.fw_places (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  kind text not null default 'khach' check (kind in ('khach','htx','daily','vuon','khac')),
  address text check (address is null or length(address) <= 300),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  note text check (note is null or length(note) <= 1000),
  ref text check (ref is null or length(ref) <= 100), -- mã vùng đơn vị (fb_unit_id) nếu điểm là một vùng trồng
  active boolean not null default true,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fw_places_ll on public.fw_places(lat, lng);
alter table public.fw_places enable row level security;
drop policy if exists fwp_read on public.fw_places;
create policy fwp_read on public.fw_places for select to authenticated using ((select fw_user()) or (select fw_mgr()));
drop policy if exists fwp_ins on public.fw_places;
create policy fwp_ins on public.fw_places for insert to authenticated with check (((select fw_user()) or (select fw_mgr())) and created_by = (select auth.uid()));
drop policy if exists fwp_upd on public.fw_places;
create policy fwp_upd on public.fw_places for update to authenticated
  using ((select fw_mgr()) or ((select fw_user()) and created_by = (select auth.uid())))
  with check ((select fw_mgr()) or ((select fw_user()) and created_by = (select auth.uid())));
drop policy if exists fwp_del on public.fw_places;
create policy fwp_del on public.fw_places for delete to authenticated using ((select fw_mgr()));
drop policy if exists org_iso on public.fw_places;
create policy org_iso on public.fw_places as restrictive for all to authenticated
  using ((select my_org()) = 'bvi') with check ((select my_org()) = 'bvi');

-- 2. Việc thực địa: gắn Công việc đơn vị, thứ tự tuyến, điểm
alter table public.fw_tasks add column if not exists job_id uuid references public.job_tasks(id) on delete set null;
alter table public.fw_tasks add column if not exists seq int;
alter table public.fw_tasks add column if not exists place_id uuid references public.fw_places(id) on delete set null;
create index if not exists fw_tasks_job on public.fw_tasks(job_id) where job_id is not null;

-- chỉ gắn được việc mà người tạo xem được ở Công việc đơn vị
create or replace function public.fw_tasks_bi() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.job_id is not null and not public.job_can(new.job_id, false) then new.job_id := null; end if;
  return new;
end $$;
drop trigger if exists fw_tasks_bi on public.fw_tasks;
create trigger fw_tasks_bi before insert on public.fw_tasks for each row execute function public.fw_tasks_bi();

-- 3. Bản ghi: check-out, loại ghé, hẹn lần sau
alter table public.fw_logs drop constraint if exists fw_logs_kind_check;
alter table public.fw_logs add constraint fw_logs_kind_check check (kind in ('start','checkin','note','out','end'));
alter table public.fw_logs add column if not exists place_id uuid references public.fw_places(id) on delete set null;
alter table public.fw_logs add column if not exists visit text check (visit is null or visit in ('moi','cham','khaosat','hoso','thutien','khac'));
alter table public.fw_logs add column if not exists next_step text check (next_step is null or length(next_step) <= 300);
alter table public.fw_logs add column if not exists next_on date;

-- 4. Tự ghi báo cáo tiến độ sang Công việc đơn vị (sau khi lưu bản ghi)
create or replace function public.fw_logs_job() returns trigger language plpgsql security definer set search_path = public as $$
declare t public.fw_tasks; j public.job_tasks; txt text;
begin
  if new.task_id is null or new.kind not in ('checkin','note','out') then return new; end if;
  select * into t from public.fw_tasks where id = new.task_id;
  if t.job_id is null then return new; end if;
  select * into j from public.job_tasks where id = t.job_id;
  if j.id is null or j.status not in ('new','doing') then return new; end if;
  txt := 'Thực địa, ' || case new.kind when 'checkin' then 'check-in' when 'out' then 'check-out' else 'ghi việc' end
    || coalesce(' tại ' || nullif(new.place, ''), '')
    || case when new.dist_m is not null then ' (cách điểm ' || case when new.dist_m < 1000 then new.dist_m::int || ' m' else round((new.dist_m / 1000)::numeric, 1) || ' km' end || ')' else '' end
    || case new.result when 'done' then '. Kết quả: xong, đề nghị quản lý xác nhận hoàn thành' when 'partial' then '. Kết quả: làm một phần' when 'fail' then '. Kết quả: không làm được' else '' end
    || coalesce('. ' || nullif(new.note, ''), '')
    || coalesce('. Hẹn: ' || nullif(new.next_step, '') || coalesce(' ngày ' || to_char(new.next_on, 'DD/MM'), ''), '')
    || case when coalesce(array_length(new.photos, 1), 0) > 0 then ' · ' || array_length(new.photos, 1) || ' ảnh' else '' end;
  insert into public.job_logs(task_id, by, at, kind, note, diff, org_id)
  values (j.id, new."by", new.at, 'report', left(txt, 4000),
    jsonb_build_object('src', 'field', 'fw_log', new.id, 'fw_task', t.id, 'photos', coalesce(array_length(new.photos, 1), 0), 'result', new.result, 'flags', to_jsonb(coalesce(new.flags, '{}'::text[]))), j.org_id);
  return new;
end $$;
drop trigger if exists fw_logs_job on public.fw_logs;
create trigger fw_logs_job after insert on public.fw_logs for each row execute function public.fw_logs_job();

-- 5. Gửi một việc ở Công việc đơn vị đi thực địa
create or replace function public.fw_task_from_job(p_job uuid, p_due date, p_place text, p_lat double precision, p_lng double precision,
  p_radius int default 300, p_photo boolean default true, p_place_id uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare j public.job_tasks; nid uuid;
begin
  if not public.job_can(p_job, true) or public.my_org() <> 'bvi' then raise exception 'Không có quyền với việc này'; end if;
  select * into j from public.job_tasks where id = p_job;
  if j.assignee_id is null then raise exception 'Việc chưa có người làm'; end if;
  insert into public.fw_tasks(title, place, lat, lng, radius_m, due, assignee, note, need_photo, created_by, job_id, place_id)
  values (left(j.title, 200), nullif(left(p_place, 200), ''), p_lat, p_lng, greatest(50, least(coalesce(p_radius, 300), 2000)),
    coalesce(p_due, (now() at time zone 'Asia/Ho_Chi_Minh')::date), j.assignee_id, left(j.note, 1000), coalesce(p_photo, true), auth.uid(), j.id, p_place_id)
  returning id into nid;
  return nid;
end $$;
revoke all on function public.fw_task_from_job(uuid, date, text, double precision, double precision, int, boolean, uuid) from public, anon;
grant execute on function public.fw_task_from_job(uuid, date, text, double precision, double precision, int, boolean, uuid) to authenticated;

-- Gỡ (nếu cần):
-- drop function if exists public.fw_task_from_job(uuid, date, text, double precision, double precision, int, boolean, uuid);
-- drop trigger if exists fw_logs_job on public.fw_logs; drop function if exists public.fw_logs_job();
-- drop trigger if exists fw_tasks_bi on public.fw_tasks; drop function if exists public.fw_tasks_bi();
-- alter table public.fw_logs drop column if exists place_id, drop column if exists visit, drop column if exists next_step, drop column if exists next_on;
-- (xóa các bản ghi kind 'out' trước) alter table public.fw_logs drop constraint fw_logs_kind_check, add constraint fw_logs_kind_check check (kind in ('start','checkin','note','end'));
-- alter table public.fw_tasks drop column if exists job_id, drop column if exists seq, drop column if exists place_id;
-- drop table if exists public.fw_places;
