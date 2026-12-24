-- Thông báo nhắc việc từ máy chủ (Web Push) cho nhân sự, owner đặt lịch, xem ai nhận, ai mở.
-- Chạy một lần trong SQL Editor (đã chạy trên máy chủ, migration nhac_push).
-- Lịch nhắc lưu ở sales_settings key 'fw_notify' {rules:[{id,on,name,kind,times,days,users,text}]}.
-- Ai cần ghi GPS 15 phút: sales_settings key 'fw_gps' {users:[uuid]} (rỗng là tất cả).
-- Edge Function fw-push (verify_jwt = false) gửi thông báo; pg_cron gọi 15 phút một lần.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 1. Máy đã bật thông báo (một người nhiều máy)
create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  org_id text not null default public.my_org(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now(),
  last_ok_at timestamptz
);
create index if not exists push_subs_user on public.push_subs(user_id);
alter table public.push_subs enable row level security;
drop policy if exists ps_read on public.push_subs;
create policy ps_read on public.push_subs for select to authenticated
  using ((select public.is_active()) and (user_id = (select auth.uid()) or (select public.my_role()) = 'owner'));
drop policy if exists org_iso on public.push_subs;
create policy org_iso on public.push_subs as restrictive for all to authenticated
  using (org_id = (select public.my_org())) with check (org_id = (select public.my_org()));

-- ghi, xóa máy qua hàm (một máy đổi người đăng nhập thì chuyển sang người mới)
create or replace function public.push_sub_save(p_endpoint text, p_p256dh text, p_auth text, p_ua text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_active() then raise exception 'Tài khoản chưa hoạt động'; end if;
  if coalesce(p_endpoint,'') !~ '^https://' or length(p_endpoint) > 1000 then raise exception 'Địa chỉ nhận không hợp lệ'; end if;
  delete from push_subs where endpoint = p_endpoint;
  insert into push_subs(org_id, user_id, endpoint, p256dh, auth, ua)
  values (my_org(), auth.uid(), p_endpoint, left(p_p256dh,200), left(p_auth,100), left(p_ua,200));
end $$;
create or replace function public.push_sub_del(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke all on function public.push_sub_save(text,text,text,text), public.push_sub_del(text) from public, anon;
grant execute on function public.push_sub_save(text,text,text,text), public.push_sub_del(text) to authenticated;

-- 2. Nhật ký gửi: đã gửi, máy đã nhận, người đã mở
create table if not exists public.notify_log (
  id uuid primary key default gen_random_uuid(),
  org_id text not null default 'bvi',
  user_id uuid not null references public.profiles(id) on delete cascade,
  rule_id text not null,
  slot text not null,             -- ngày giờ nhắc theo giờ VN, chống gửi trùng
  kind text,
  title text,
  body text,
  url text,
  status text not null default 'sent' check (status in ('sent','failed','nosub')),
  subs int not null default 0,
  sent_at timestamptz not null default now(),
  delivered_at timestamptz,
  opened_at timestamptz,
  ack text not null default encode(extensions.gen_random_bytes(12), 'hex'),
  unique (user_id, rule_id, slot)
);
create index if not exists notify_log_sent on public.notify_log(sent_at desc);
alter table public.notify_log enable row level security;
drop policy if exists nl_read on public.notify_log;
create policy nl_read on public.notify_log for select to authenticated
  using ((select public.is_active()) and (user_id = (select auth.uid()) or (select public.my_role()) = 'owner'));
drop policy if exists org_iso on public.notify_log;
create policy org_iso on public.notify_log as restrictive for all to authenticated
  using (org_id = (select public.my_org())) with check (org_id = (select public.my_org()));

-- 3. Khóa cho lịch chạy gọi hàm
insert into public.app_secrets(k, v) values ('fw_push_cron', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (k) do nothing;

-- 4. Lịch 15 phút một lần
select cron.unschedule(jobid) from cron.job where jobname = 'fw-push';
select cron.schedule('fw-push', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://pkckduidwfcncipwzdxa.supabase.co/functions/v1/fw-push',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-key',(select v from public.app_secrets where k = 'fw_push_cron')),
    body := '{"run":true}'::jsonb,
    timeout_milliseconds := 30000)
$$);

-- Gỡ bỏ:
-- select cron.unschedule('fw-push'); drop table public.notify_log; drop table public.push_subs;
-- drop function public.push_sub_save(text,text,text,text), public.push_sub_del(text); delete from public.app_secrets where k in ('fw_push_cron','vapid');
