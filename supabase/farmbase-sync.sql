-- Lịch tự lấy vùng trồng từ FarmBase mỗi giờ (phút 7), gọi Edge Function farmbase-sync. Chạy lại được nhiều lần.
-- Tắt lịch: select cron.unschedule('farmbase-sync');
create extension if not exists pg_cron;
create extension if not exists pg_net;

insert into public.app_secrets(k, v) values ('farmbase_sync_cron', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (k) do nothing;

select cron.unschedule(jobid) from cron.job where jobname = 'farmbase-sync';
select cron.schedule('farmbase-sync', '7 * * * *', $$
  select net.http_post(
    url := 'https://pkckduidwfcncipwzdxa.supabase.co/functions/v1/farmbase-sync',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-key',(select v from public.app_secrets where k = 'farmbase_sync_cron')),
    body := '{"run":true}'::jsonb,
    timeout_milliseconds := 120000)
$$);
