-- Tiến độ mã vùng trồng (trang Điều hành). Owner duyệt ngày 27/12/2026.
-- mvt_state: tình trạng hiện tại của từng vùng FarmBase. mvt_logs: mỗi lần ghi việc hoặc quản lý sửa.
-- Trình duyệt chỉ THÊM được mvt_logs; trigger tự cập nhật mvt_state. Không sửa, không xóa trực tiếp.
-- Gỡ bỏ: drop function mvt_undo(bigint); drop table mvt_logs; drop table mvt_state; drop function mvt_logs_bi();

create table if not exists public.mvt_state (
  org_id text not null default org_default() references public.orgs(id),
  unit_id text not null check (length(unit_id) between 1 and 64),
  unit_name text,
  stage int not null default 0 check (stage between 0 and 6), -- 0 Thu giấy tờ, 1 Dân ký, 2 Xuất nộp, 3 Chờ xã, 4 Chờ mã nội địa, 5 Chờ mã TQ, 6 Đã có mã
  stage_since date,              -- ngày vào giai đoạn; trống là chưa biết
  confirmed boolean not null default false, -- quản lý đã xác nhận giai đoạn
  owner_id uuid references public.profiles(id) on delete set null,
  next_on date,
  next_act text check (next_act is null or length(next_act) <= 300),
  block text check (block is null or block in ('giay','xa','quyet','khac')),
  last_on date,
  last_note text check (last_note is null or length(last_note) <= 600),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  primary key (org_id, unit_id)
);

create table if not exists public.mvt_logs (
  id bigserial primary key,
  org_id text not null default org_default() references public.orgs(id),
  unit_id text not null check (length(unit_id) between 1 and 64),
  by uuid references public.profiles(id) on delete set null,
  at timestamptz not null default now(),
  kind text not null default 'report' check (kind in ('report','edit')),
  result text check (result is null or result in ('done','part','moved','absent')),
  block text check (block is null or block in ('giay','xa','quyet','khac')),
  note text check (note is null or length(note) <= 500),
  next_on date,
  next_act text check (next_act is null or length(next_act) <= 300),
  photos text[] not null default '{}' check (cardinality(photos) <= 6),
  lat double precision, lng double precision, acc double precision,
  patch jsonb,                   -- kind = edit: {stage, owner_id, next_on, next_act, block, confirm}
  from_stage int, to_stage int,  -- máy chủ ghi
  prev jsonb                     -- tình trạng trước đó, để hoàn tác
);
create index if not exists mvt_logs_unit on public.mvt_logs(org_id, unit_id, id desc);
create index if not exists mvt_logs_at on public.mvt_logs(org_id, at desc);

create or replace function public.mvt_logs_bi() returns trigger
language plpgsql security definer set search_path = public as $$
declare s mvt_state; t date := job_vn_today(); uid uuid := auth.uid(); mgr boolean; o uuid; st int; nm text;
  mask constant text := '\d(?:[ .-]?\d){8,}';
begin
  if not job_user() then raise exception 'Không có quyền'; end if;
  mgr := my_role() in ('owner','manager');
  new.org_id := my_org(); new.by := uid; new.at := now();
  new.note := nullif(btrim(regexp_replace(coalesce(new.note,''), mask, '***', 'g')), '');
  new.next_act := nullif(btrim(regexp_replace(coalesce(new.next_act,''), mask, '***', 'g')), '');
  select name into nm from job_fb_units() where id = new.unit_id;
  if nm is null then raise exception 'Không có vùng này'; end if;
  insert into mvt_state(org_id, unit_id, unit_name) values (new.org_id, new.unit_id, nm) on conflict do nothing;
  select * into s from mvt_state where org_id = new.org_id and unit_id = new.unit_id for update;
  new.prev := to_jsonb(s); new.from_stage := s.stage;
  if new.kind = 'edit' then
    if not mgr then raise exception 'Chỉ quản lý sửa được'; end if;
    new.result := null; new.photos := '{}';
    if new.patch is null or jsonb_typeof(new.patch) <> 'object' then raise exception 'Thiếu nội dung sửa'; end if;
    if new.patch ? 'stage' then
      st := (new.patch->>'stage')::int;
      if st is distinct from s.stage then s.stage := st; s.stage_since := t; end if;
      s.confirmed := true;
    end if;
    if new.patch ? 'confirm' then s.confirmed := true; end if;
    if new.patch ? 'owner_id' then
      o := nullif(new.patch->>'owner_id','')::uuid;
      if o is not null and not exists(select 1 from profiles p where p.id = o and p.org_id = new.org_id and p.active and p.role in ('owner','manager','staff')) then raise exception 'Người phụ trách không hợp lệ'; end if;
      s.owner_id := o;
    end if;
    if new.patch ? 'next_on' then s.next_on := nullif(new.patch->>'next_on','')::date; end if;
    if new.patch ? 'next_act' then s.next_act := nullif(btrim(regexp_replace(left(coalesce(new.patch->>'next_act',''),300), mask, '***', 'g')),''); end if;
    if new.patch ? 'block' then s.block := nullif(new.patch->>'block',''); end if;
  else
    new.patch := null;
    if new.result is null then raise exception 'Thiếu kết quả'; end if;
    if new.result = 'done' then
      if s.stage >= 6 then raise exception 'Vùng này đã có mã'; end if;
      s.stage := s.stage + 1; s.stage_since := t;
      if mgr then s.confirmed := true; end if;
    end if;
    if s.stage < 6 and (new.next_on is null or new.next_on < t) then raise exception 'Cần ngày cho bước kế tiếp, từ hôm nay trở đi'; end if;
    s.next_on := new.next_on; s.next_act := new.next_act; s.block := new.block;
    if s.owner_id is null then s.owner_id := uid; end if;
    s.last_on := t; s.last_note := new.note;
  end if;
  new.to_stage := s.stage;
  update mvt_state set unit_name = nm, stage = s.stage, stage_since = s.stage_since, confirmed = s.confirmed, owner_id = s.owner_id, next_on = s.next_on,
    next_act = s.next_act, block = s.block, last_on = s.last_on, last_note = s.last_note, updated_at = now(), updated_by = uid
   where org_id = new.org_id and unit_id = new.unit_id;
  return new;
end $$;
revoke all on function public.mvt_logs_bi() from public, anon, authenticated;
drop trigger if exists mvt_logs_bi on public.mvt_logs;
create trigger mvt_logs_bi before insert on public.mvt_logs for each row execute function public.mvt_logs_bi();

-- Hoàn tác lần ghi của chính mình trong 10 phút, khi chưa ai ghi tiếp
create or replace function public.mvt_undo(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare l mvt_logs; p mvt_state;
begin
  if not job_user() then raise exception 'Không có quyền'; end if;
  select * into l from mvt_logs where id = p_id and org_id = my_org() and mvt_logs.by = auth.uid();
  if l.id is null then raise exception 'Không hoàn tác được'; end if;
  perform 1 from mvt_state where org_id = l.org_id and unit_id = l.unit_id for update;
  if l.at < now() - interval '10 minutes' or exists(select 1 from mvt_logs x where x.org_id = l.org_id and x.unit_id = l.unit_id and x.id > l.id)
    then raise exception 'Đã quá 10 phút hoặc đã có lần ghi mới hơn'; end if;
  p := jsonb_populate_record(null::mvt_state, l.prev);
  update mvt_state set stage = p.stage, stage_since = p.stage_since, confirmed = p.confirmed, owner_id = p.owner_id, next_on = p.next_on, next_act = p.next_act,
    block = p.block, last_on = p.last_on, last_note = p.last_note, updated_at = p.updated_at, updated_by = p.updated_by
   where org_id = l.org_id and unit_id = l.unit_id;
  delete from mvt_logs where id = l.id;
end $$;
revoke all on function public.mvt_undo(bigint) from public, anon;
grant execute on function public.mvt_undo(bigint) to authenticated;

alter table public.mvt_state enable row level security;
alter table public.mvt_logs enable row level security;
revoke all on public.mvt_state, public.mvt_logs from anon, authenticated;
grant select on public.mvt_state to authenticated;
grant select, insert on public.mvt_logs to authenticated;
grant usage on sequence public.mvt_logs_id_seq to authenticated;
drop policy if exists org_iso on public.mvt_state;
create policy org_iso on public.mvt_state as restrictive for all to authenticated using (org_id = (select my_org())) with check (org_id = (select my_org()));
drop policy if exists org_iso on public.mvt_logs;
create policy org_iso on public.mvt_logs as restrictive for all to authenticated using (org_id = (select my_org())) with check (org_id = (select my_org()));
drop policy if exists mvt_state_sel on public.mvt_state;
create policy mvt_state_sel on public.mvt_state for select to authenticated using ((select job_user()));
drop policy if exists mvt_logs_sel on public.mvt_logs;
create policy mvt_logs_sel on public.mvt_logs for select to authenticated using ((select job_user()));
drop policy if exists mvt_logs_ins on public.mvt_logs;
create policy mvt_logs_ins on public.mvt_logs for insert to authenticated with check ((select job_user()));
notify pgrst, 'reload schema';
