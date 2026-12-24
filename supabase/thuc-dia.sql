-- Trang thực địa (thuc-dia.html): sales, nhân viên thực địa ghi việc hằng ngày, check-in GPS có ảnh, hành trình.
-- Độc lập với docs, sales_leads (chưa đồng bộ). Chỉ dùng my_role(), is_active() có sẵn.
-- Quyền: mỗi người đọc ghi việc của mình; owner, manager đọc tất cả và giao việc.

-- 1. Việc được giao (kèm địa điểm cần đến)
create table if not exists public.fw_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  place text,                         -- tên địa điểm, khách, vườn
  lat double precision, lng double precision,
  radius_m int not null default 300 check (radius_m between 50 and 5000),
  due date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  assignee uuid not null references public.profiles(id) on delete cascade,
  note text,
  need_photo boolean not null default true,
  status text not null default 'open' check (status in ('open','done','skip')),
  done_at timestamptz, done_note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fw_tasks_assignee on public.fw_tasks(assignee, due);
create index if not exists fw_tasks_due on public.fw_tasks(due);

-- 2. Mỗi lần ghi nhận: bắt đầu ngày, check-in, ghi việc, kết thúc ngày
create table if not exists public.fw_logs (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,            -- mã tạo trên máy, chống ghi trùng khi gửi lại lúc mất mạng
  by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  at timestamptz not null default now(),   -- giờ trên máy lúc bấm
  saved_at timestamptz not null default now(),
  kind text not null check (kind in ('start','checkin','note','end')),
  task_id uuid references public.fw_tasks(id) on delete set null,
  place text, note text check (length(note) <= 4000),
  result text check (result in ('done','partial','fail')),
  photos text[] not null default '{}',
  lat double precision, lng double precision, acc double precision,
  dist_m int,                          -- khoảng cách tới địa điểm của việc lúc check-in
  flags text[] not null default '{}',  -- máy tự gắn: old_photo, no_gps, low_acc, offline
  unique (by, client_id)
);
create index if not exists fw_logs_by_at on public.fw_logs(by, at desc);
create index if not exists fw_logs_at on public.fw_logs(at desc);

-- 3. Điểm GPS hành trình (chỉ ghi khi đã bấm Bắt đầu ngày và trang đang mở)
create table if not exists public.fw_track (
  id bigint generated always as identity primary key,
  by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  at timestamptz not null,
  lat double precision not null, lng double precision not null, acc double precision,
  unique (by, at)
);
create index if not exists fw_track_by_at on public.fw_track(by, at);

-- 4. Trigger: giữ updated_at, khi check-in gắn việc thì tính khoảng cách, ghi kết quả vào việc
create or replace function public.fw_dist(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns int language sql immutable set search_path = public as $$
  select case when a_lat is null or b_lat is null then null else round(6371000 * 2 * asin(sqrt(
    power(sin(radians(b_lat - a_lat) / 2), 2) + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2))))::int end
$$;

create or replace function public.fw_tasks_bu() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists fw_tasks_bu on public.fw_tasks;
create trigger fw_tasks_bu before update on public.fw_tasks for each row execute function public.fw_tasks_bu();

create or replace function public.fw_logs_bi() returns trigger language plpgsql security definer set search_path = public as $$
declare t public.fw_tasks;
begin
  new.saved_at := now();
  if new.task_id is not null then
    select * into t from public.fw_tasks where id = new.task_id;
    if t.id is null or t.assignee <> new."by" then new.task_id := null; -- chỉ gắn việc của chính mình
    else
      new.dist_m := fw_dist(new.lat, new.lng, t.lat, t.lng);
      if new.result in ('done','fail') then
        update public.fw_tasks set status = case when new.result = 'done' then 'done' else 'skip' end,
          done_at = new.at, done_note = left(new.note, 500) where id = t.id;
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists fw_logs_bi on public.fw_logs;
create trigger fw_logs_bi before insert on public.fw_logs for each row execute function public.fw_logs_bi();

-- 5. Phân quyền theo dòng
alter table public.fw_tasks enable row level security;
alter table public.fw_logs enable row level security;
alter table public.fw_track enable row level security;

-- Xem việc mọi người, giao việc: owner và tài khoản owner cấp ở trang Tài khoản › "Xem Thực địa, sales"
-- (sales_settings key 'fw_view' = {"users":[uuid,...]}, theo doanh nghiệp). Từ 24/12/2026 thay cho "owner, manager".
-- Cấp ban đầu (owner chọn 24/12/2026): Anh Uy, Chị Mẫn, Chị Trinh, Anh Tuấn, Anh Huy; lưu trực tiếp vào sales_settings, sửa sau ở trang Tài khoản.
create or replace function public.fw_mgr() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(is_active() and (my_role() = 'owner' or exists (
    select 1 from public.sales_settings s
    where s.org_id = public.my_org() and s.key = 'fw_view' and coalesce(s.value->'users','[]'::jsonb) ? auth.uid()::text)), false)
$$;
create or replace function public.fw_user() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(is_active() and my_role() in ('owner','manager','staff','ctv'), false)
$$;
revoke all on function public.fw_mgr(), public.fw_user() from public, anon;
grant execute on function public.fw_mgr(), public.fw_user() to authenticated;

drop policy if exists fwt_read on public.fw_tasks;
create policy fwt_read on public.fw_tasks for select to authenticated
  using ((select fw_mgr()) or ((select fw_user()) and assignee = (select auth.uid())));
drop policy if exists fwt_ins on public.fw_tasks;
create policy fwt_ins on public.fw_tasks for insert to authenticated
  with check ((select fw_mgr()) or ((select fw_user()) and assignee = (select auth.uid())));
drop policy if exists fwt_upd on public.fw_tasks;
-- nhân viên chỉ sửa việc tự tạo; việc quản lý giao chỉ đổi trạng thái qua check-in (trigger), không dời được địa điểm
create policy fwt_upd on public.fw_tasks for update to authenticated
  using ((select fw_mgr()) or ((select fw_user()) and assignee = (select auth.uid()) and created_by = (select auth.uid())))
  with check ((select fw_mgr()) or ((select fw_user()) and assignee = (select auth.uid()) and created_by = (select auth.uid())));
drop policy if exists fwt_del on public.fw_tasks;
create policy fwt_del on public.fw_tasks for delete to authenticated
  using ((select fw_mgr()) or ((select fw_user()) and assignee = (select auth.uid()) and created_by = (select auth.uid())));

-- Nhật ký và hành trình: chỉ thêm, không sửa, không xóa (để giám sát tin được)
drop policy if exists fwl_read on public.fw_logs;
create policy fwl_read on public.fw_logs for select to authenticated
  using ((select fw_mgr()) or ((select fw_user()) and by = (select auth.uid())));
drop policy if exists fwl_ins on public.fw_logs;
create policy fwl_ins on public.fw_logs for insert to authenticated
  with check ((select fw_user()) and by = (select auth.uid()));

drop policy if exists fwk_read on public.fw_track;
-- hành trình của người khác: chỉ owner (owner yêu cầu 24/12/2026), người được cấp xem thực địa không thấy
create policy fwk_read on public.fw_track for select to authenticated
  using ((is_active() and my_role() = 'owner') or ((select fw_user()) and by = (select auth.uid())));
drop policy if exists fwk_ins on public.fw_track;
create policy fwk_ins on public.fw_track for insert to authenticated
  with check ((select fw_user()) and by = (select auth.uid()));

grant select, insert, update, delete on public.fw_tasks to authenticated;
grant select, insert on public.fw_logs, public.fw_track to authenticated;

-- 6. Tên người cho trang thực địa (quản lý thấy mọi người cùng doanh nghiệp, người khác chỉ thấy mình; my_org() từ nhieu-doanh-nghiep.sql)
create or replace function public.fw_people() returns table(id uuid, name text, role text)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(nullif(p.name,''), split_part(p.email,'@',1)), p.role from public.profiles p
  where p.active and p.role in ('owner','manager','staff','ctv') and p.org_id = public.my_org() and (fw_mgr() or p.id = auth.uid())
  order by 2
$$;
revoke all on function public.fw_people() from public, anon;
grant execute on function public.fw_people() to authenticated;

-- 7. Ảnh: bucket riêng tư 'thuc-dia', đường dẫn <uid>/<ngày>/<tệp>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('thuc-dia', 'thuc-dia', false, 5242880, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;
drop policy if exists fw_obj_read on storage.objects;
create policy fw_obj_read on storage.objects for select to authenticated using (bucket_id = 'thuc-dia' and (
  (select fw_mgr()) or ((select fw_user()) and (storage.foldername(name))[1] = (select auth.uid())::text)));
drop policy if exists fw_obj_ins on storage.objects;
create policy fw_obj_ins on storage.objects for insert to authenticated with check (bucket_id = 'thuc-dia' and
  (select fw_user()) and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Gỡ bỏ toàn bộ (nếu không dùng nữa):
-- drop table if exists public.fw_logs, public.fw_track, public.fw_tasks cascade;
-- drop function if exists public.fw_dist(double precision,double precision,double precision,double precision), public.fw_tasks_bu(), public.fw_logs_bi(), public.fw_mgr(), public.fw_user(), public.fw_people();
-- drop policy if exists fw_obj_read on storage.objects; drop policy if exists fw_obj_ins on storage.objects;
-- xóa ảnh trong bucket 'thuc-dia' ở Dashboard › Storage rồi xóa bucket.
