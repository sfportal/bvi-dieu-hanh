-- Nhiều doanh nghiệp (tenant) + superadmin.
-- Mỗi doanh nghiệp có dữ liệu, tài khoản, owner riêng. Dữ liệu hiện có thuộc doanh nghiệp 'bvi'.
-- Superadmin (bảng super_admins) tạo doanh nghiệp, tạo owner, chuyển sang làm việc trong bất kỳ doanh nghiệp nào
-- (qua Edge Function admin-users, đổi profiles.org_id của chính mình).
-- Tách dữ liệu bằng policy RESTRICTIVE org_id = my_org() trên từng bảng, không sửa các policy cũ.
-- Bảng sales_* (trừ sales_settings) và bảng dala_* chỉ dùng cho BVI ở giai đoạn này.
-- Chạy một lần. Chạy lại được.

begin;

-- 1. Doanh nghiệp, superadmin
create table if not exists public.orgs (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,29}$'),
  name text not null check (length(btrim(name)) between 1 and 200),
  active boolean not null default true,
  note text check (note is null or length(note) <= 1000),
  created_at timestamptz not null default now(),
  created_by uuid
);
insert into public.orgs(id, name) values ('bvi', 'Công ty CP BVI') on conflict (id) do nothing;
alter table public.orgs enable row level security;

create table if not exists public.super_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.super_admins enable row level security; -- không có policy: chỉ service role, hàm definer đọc
revoke all on public.super_admins from anon, authenticated;

alter table public.profiles add column if not exists org_id text not null default 'bvi' references public.orgs(id);
create index if not exists profiles_org on public.profiles(org_id);

-- 2. Hàm doanh nghiệp hiện tại
create or replace function public.is_super() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.super_admins where user_id = auth.uid()) $$;

create or replace function public.my_org() returns text
  language sql stable security definer set search_path = '' as $$
  select p.org_id from public.profiles p join public.orgs o on o.id = p.org_id
   where p.id = auth.uid() and (o.active or exists(select 1 from public.super_admins s where s.user_id = p.id)) $$;

-- giá trị mặc định cho cột org_id: doanh nghiệp người đang gọi; service role (Edge Function) không có người gọi -> 'bvi'
create or replace function public.org_default() returns text
  language sql stable security definer set search_path = '' as $$
  select coalesce((select org_id from public.profiles where id = auth.uid()), 'bvi') $$;

-- khóa app_secrets theo doanh nghiệp: BVI giữ khóa cũ, doanh nghiệp khác thêm tiền tố org:<id>:
create or replace function public.org_key(k text) returns text
  language sql stable security definer set search_path = '' as $$
  select case when coalesce(public.my_org(), 'bvi') = 'bvi' then k else 'org:' || public.my_org() || ':' || k end $$;

-- doanh nghiệp bị khóa thì mọi tài khoản (trừ superadmin) mất vai trò
create or replace function public.my_role() returns text
  language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p join public.orgs o on o.id = p.org_id
   where p.id = auth.uid() and p.active and (o.active or exists(select 1 from public.super_admins s where s.user_id = p.id)) $$;

create or replace function public.is_active() returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.my_role() is not null $$;

drop policy if exists orgs_read on public.orgs;
create policy orgs_read on public.orgs for select to authenticated using (id = public.my_org());
revoke insert, update, delete on public.orgs from anon, authenticated;

-- người dùng không tự đổi doanh nghiệp
create or replace function public.prof_guard() returns trigger
  language plpgsql set search_path = '' as $function$
begin
  if current_user in ('authenticated','anon') then
    if new.role<>old.role or new.can_finance<>old.can_finance or new.active<>old.active or new.email<>old.email
       or coalesce(new.person_id,'')<>coalesce(old.person_id,'') or new.org_id<>old.org_id then
      raise exception 'not allowed';
    end if;
    if new.must_change_pw and not old.must_change_pw then raise exception 'not allowed'; end if;
  end if;
  new.updated_at=now(); return new;
end $function$;

-- 3. Cột org_id cho dữ liệu nghiệp vụ, khóa chính theo doanh nghiệp
alter table public.docs         add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.contract_fin add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.activity_log add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.job_tasks    add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.job_logs     add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.job_perms    add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.kq_months    add column if not exists org_id text not null default 'bvi' references public.orgs(id);
alter table public.sales_settings add column if not exists org_id text not null default 'bvi' references public.orgs(id);

alter table public.docs           alter column org_id set default public.org_default();
alter table public.contract_fin   alter column org_id set default public.org_default();
alter table public.activity_log   alter column org_id set default public.org_default();
alter table public.job_tasks      alter column org_id set default public.org_default();
alter table public.job_logs       alter column org_id set default public.org_default();
alter table public.job_perms      alter column org_id set default public.org_default();
alter table public.kq_months      alter column org_id set default public.org_default();
alter table public.sales_settings alter column org_id set default public.org_default();

alter table public.docs drop constraint if exists docs_pkey;
alter table public.docs add constraint docs_pkey primary key (org_id, col, id);
alter table public.contract_fin drop constraint if exists contract_fin_pkey;
alter table public.contract_fin add constraint contract_fin_pkey primary key (org_id, id);
alter table public.kq_months drop constraint if exists kq_months_pkey;
alter table public.kq_months add constraint kq_months_pkey primary key (org_id, month);
alter table public.sales_settings drop constraint if exists sales_settings_pkey;
alter table public.sales_settings add constraint sales_settings_pkey primary key (org_id, key);

create index if not exists activity_log_org_at on public.activity_log(org_id, at desc);
create index if not exists job_tasks_org on public.job_tasks(org_id);
create index if not exists job_logs_org on public.job_logs(org_id);

-- việc con, nhật ký việc luôn cùng doanh nghiệp với việc cha (policy restrictive chặn nếu lệch người gọi)
create or replace function public.job_org_follow() returns trigger
  language plpgsql security definer set search_path = 'public' as $function$
begin
  if tg_table_name = 'job_tasks' then
    if new.parent_id is not null then select org_id into new.org_id from job_tasks where id = new.parent_id; end if;
  else
    select org_id into new.org_id from job_tasks where id = new.task_id;
  end if;
  return new;
end $function$;
drop trigger if exists job_tasks_org on public.job_tasks;
create trigger job_tasks_org before insert on public.job_tasks for each row execute function public.job_org_follow();
drop trigger if exists job_logs_org on public.job_logs;
create trigger job_logs_org before insert on public.job_logs for each row execute function public.job_org_follow();

-- 4. Policy tách doanh nghiệp (RESTRICTIVE: cộng thêm điều kiện vào mọi policy có sẵn)
do $$
declare t text;
begin
  foreach t in array array['docs','contract_fin','activity_log','job_tasks','job_logs','job_perms','kq_months','sales_settings'] loop
    execute format('drop policy if exists org_iso on public.%I', t);
    execute format('create policy org_iso on public.%I as restrictive for all to authenticated using (org_id = (select public.my_org())) with check (org_id = (select public.my_org()))', t);
  end loop;
  -- dữ liệu sales chỉ thuộc BVI ở giai đoạn này
  foreach t in array array['sales_leads','sales_acts','sales_claims','sales_companies','sales_templates','sales_docs'] loop
    execute format('drop policy if exists org_iso on public.%I', t);
    execute format('create policy org_iso on public.%I as restrictive for all to authenticated using ((select public.my_org()) = ''bvi'') with check ((select public.my_org()) = ''bvi'')', t);
  end loop;
end $$;
drop policy if exists org_iso on public.profiles;
create policy org_iso on public.profiles as restrictive for all to authenticated
  using (org_id = (select public.my_org()) or id = (select auth.uid())) with check (org_id = (select public.my_org()) or id = (select auth.uid()));

-- cài đặt chung (vd ui_menus) đọc được ở mọi doanh nghiệp
drop policy if exists ss_read_org on public.sales_settings;
create policy ss_read_org on public.sales_settings for select to authenticated using (public.is_active());

-- 5. Hàm quyền sales chỉ đúng ở BVI
create or replace function public.sales_staff() returns boolean
  language sql stable security definer set search_path = 'public' as $$
  select coalesce(my_org() = 'bvi' and my_role() in ('owner','manager','staff'), false) $$;
create or replace function public.sales_mgr() returns boolean
  language sql stable security definer set search_path = 'public' as $$
  select coalesce(my_org() = 'bvi' and my_role() in ('owner','manager'), false) $$;
create or replace function public.sales_any() returns boolean
  language sql stable security definer set search_path = 'public' as $$
  select coalesce(my_org() = 'bvi' and is_active() and my_role() in ('owner','manager','staff','ctv','viewer'), false) $$;

create or replace function public.sales_people()
 returns table(id uuid, name text, role text)
 language sql stable security definer set search_path to 'public' as $function$
  select p.id,
         case when sales_staff() or my_role() = 'viewer' or p.id = auth.uid() then coalesce(nullif(p.name,''), p.email)
              else coalesce(nullif(p.name,''), 'Đồng nghiệp') end,
         p.role
  from profiles p
  where p.active and is_active() and p.org_id = my_org()
    and (sales_staff() or my_role() = 'viewer' or p.id = auth.uid()
         or (my_role() = 'ctv' and p.role in ('owner','manager','staff','ctv')))
$function$;

create or replace function public.sales_dup(p_phone text, p_tax text, p_name text)
 returns text language plpgsql stable security definer set search_path to 'public' as $function$
declare ph text[] := sales_norm_phones(p_phone); nk text := sales_norm_name(p_name); tx text := nullif(trim(coalesce(p_tax,'')),''); l record;
begin
  if not is_active() or my_org() <> 'bvi' then return 'none'; end if;
  for l in select id, owner_id from sales_leads
           where (cardinality(ph) > 0 and phones && ph) or (tx is not null and tax_id = tx) or (nk is not null and name_key = nk)
           order by (owner_id = auth.uid()) desc nulls last, (owner_id is null) desc
  loop
    if l.owner_id = auth.uid() then return 'mine'; end if;
    if l.owner_id is null then return 'pool:' || l.id; end if;
    return 'owned';
  end loop;
  return 'none';
end $function$;

-- 6. Hàm SECURITY DEFINER đọc dữ liệu: thêm điều kiện doanh nghiệp
create or replace function public.job_person(p uuid) returns boolean
  language sql stable security definer set search_path to 'public' as $function$
  select exists(select 1 from profiles where id = p and active and role in ('owner','manager','staff') and org_id = my_org())
$function$;

create or replace function public.job_people()
 returns table(id uuid, name text, role text, mgr boolean)
 language sql stable security definer set search_path to 'public' as $function$
  select p.id, coalesce(nullif(p.name,''), p.email), p.role,
         p.role = 'owner' or exists(select 1 from job_perms j where j.user_id = p.id)
  from profiles p where job_user() and p.active and p.role in ('owner','manager','staff') and p.org_id = my_org()
$function$;

create or replace function public.job_mgr() returns boolean
  language sql stable security definer set search_path to 'public' as $function$
  select is_active() and (my_role() = 'owner' or exists(select 1 from job_perms where user_id = auth.uid() and org_id = my_org()))
$function$;

create or replace function public.job_board(p_from date, p_to date)
 returns table(id uuid, title text, note text, memo text, grp text, fb_unit_name text, assignee_id uuid, creator_id uuid, support_id uuid, status text, start_on date, due_on date, confirmed_at timestamp with time zone, last_report_at timestamp with time zone, done_at timestamp with time zone, late boolean, auto_cancel boolean, created_at timestamp with time zone)
 language sql stable security definer set search_path to 'public' as $function$
  select t.id, t.title, t.note, t.memo, t.grp, t.fb_unit_name, t.assignee_id, t.creator_id, t.support_id, t.status, t.start_on, t.due_on,
         t.confirmed_at, t.last_report_at, t.done_at, t.late, t.auto_cancel, t.created_at
    from job_tasks t
   where job_user() and t.parent_id is null and t.org_id = my_org()
     and (t.status in ('new','doing')
          or t.due_on between p_from and p_to
          or (t.done_at at time zone 'Asia/Ho_Chi_Minh')::date between p_from and p_to)
   order by t.due_on nulls last
   limit 3000
$function$;

create or replace function public.job_expire() returns integer
 language plpgsql security definer set search_path to 'public' as $function$
declare n integer;
begin
  if not job_user() then return 0; end if;
  perform set_config('job.sys', '1', true);
  update job_tasks set status = 'cancel', auto_cancel = true, done_at = now()
   where org_id = my_org() and status = 'new' and parent_id is null and coalesce(last_report_at, created_at) < now() - interval '2 days';
  get diagnostics n = row_count;
  perform set_config('job.sys', '', true);
  return n;
end $function$;

create or replace function public.job_fb_units()
 returns table(id text, name text, code text, ward text, province text)
 language sql stable security definer set search_path to 'public' as $function$
  select coalesce(e.value->>'id', e.key), coalesce(e.value->>'name',''), coalesce(e.value->>'code',''), coalesce(e.value->>'ward',''), coalesce(e.value->>'province','')
  from app_secrets s, jsonb_each(coalesce(s.v::jsonb->'units','{}'::jsonb)) e
  where s.k = org_key('fbsync:units') and job_user()
$function$;

create or replace function public.log_write(p_action text, p_col text, p_id text, p_title text, p_summary text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare a record; l record; merged text; part text;
begin
  select * into a from log_actor();
  if p_action in ('update','finance') then
    select * into l from activity_log where user_id is not distinct from a.uid and col is not distinct from p_col and doc_id is not distinct from p_id
      and org_id = org_default() and action in (p_action,'create') and at > now()-interval '3 minutes' order by id desc limit 1;
    if found then
      if l.action='create' then update activity_log set at=now(), title=p_title where id=l.id; return; end if;
      merged:=l.summary;
      foreach part in array string_to_array(p_summary,'; ') loop
        if position(part in coalesce(merged,''))=0 then merged:=coalesce(merged||'; ','')||part; end if; end loop;
      update activity_log set at=now(), title=p_title, summary=left(merged,400) where id=l.id; return;
    end if;
  end if;
  insert into activity_log(user_id,email,name,action,col,doc_id,title,summary) values(a.uid,a.em,a.nm,p_action,p_col,p_id,left(p_title,200),left(p_summary,400));
end $function$;

-- 7. Hàm ghi theo khóa chính mới
create or replace function public.import_docs(p_rows jsonb) returns integer
 language plpgsql set search_path to 'public' as $function$
declare n int;
begin
  if my_role()<>'owner' then raise exception 'owner only'; end if;
  perform set_config('bvi.bulk','1',true);
  insert into docs(col,id,data) select x->>'col', x->>'id', x->'data' from jsonb_array_elements(p_rows) x
    on conflict (org_id,col,id) do update set data=excluded.data, updated_at=now();
  get diagnostics n = row_count; return n;
end $function$;

create or replace function public.fin_merge(p_id text, p_patch jsonb) returns void
 language sql set search_path to '' as $function$
  insert into public.contract_fin(id,data) values(p_id,p_patch) on conflict(org_id,id) do update set data=public.contract_fin.data || excluded.data, updated_at=now(), updated_by=auth.uid() $function$;

create or replace function public.doc_merge(p_col text, p_id text, p_patch jsonb) returns void
 language sql set search_path to '' as $function$
  update public.docs set data = data || p_patch, updated_at=now(), updated_by=auth.uid() where col=p_col and id=p_id and org_id=public.my_org() $function$;

grant execute on function public.my_org(), public.is_super(), public.org_default(), public.org_key(text) to authenticated;

-- 9. Thực địa (bảng fw_*, kho ảnh thuc-dia: GPS, ảnh check-in) chỉ thuộc BVI ở giai đoạn này
do $$
declare t text;
begin
  foreach t in array array['fw_tasks','fw_logs','fw_track'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists org_iso on public.%I', t);
      execute format('create policy org_iso on public.%I as restrictive for all to authenticated using ((select public.my_org()) = ''bvi'') with check ((select public.my_org()) = ''bvi'')', t);
    end if;
  end loop;
  if to_regclass('storage.objects') is not null then
    drop policy if exists fw_obj_org on storage.objects;
    create policy fw_obj_org on storage.objects as restrictive for all to authenticated
      using (bucket_id <> 'thuc-dia' or (select public.my_org()) = 'bvi')
      with check (bucket_id <> 'thuc-dia' or (select public.my_org()) = 'bvi');
  end if;
end $$;

-- 8. Superadmin đầu tiên: owner hiện tại của BVI
insert into public.super_admins(user_id)
  select id from public.profiles where role = 'owner' and org_id = 'bvi' and active
  on conflict do nothing;

commit;
