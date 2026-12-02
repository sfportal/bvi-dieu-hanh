-- Chuyển "Bước tiếp theo" của Vùng FarmBase thành Công việc FarmBase (một form nhập liệu duy nhất).
-- Bước chưa có người thực hiện: người tạo là Chị Trinh, người thực hiện là Anh Huy.
--   Bước chưa xong -> trạng thái Chờ. Bước đã xong -> trạng thái Xong.
-- Trước khi chuyển, sao lưu ghi chú vùng vào app_secrets 'fbsync:notes_bak_20261202'.
-- Chạy lại lần nữa không tạo trùng: bước đã chuyển được xóa khỏi ghi chú vùng.
do $$
declare
  trinh uuid := (select id from public.profiles where name = 'Chị Trinh' and active limit 1);
  huy   uuid := (select id from public.profiles where name = 'Anh Huy' and active limit 1);
  nj jsonb; uj jsonb; ids uuid[];
begin
  if trinh is null or huy is null then raise exception 'Không tìm thấy tài khoản Chị Trinh hoặc Anh Huy'; end if;
  select v::jsonb into nj from public.app_secrets where k = 'fbsync:notes';
  if nj is null then raise notice 'Chưa có ghi chú vùng'; return; end if;
  select v::jsonb into uj from public.app_secrets where k = 'fbsync:units';
  insert into public.app_secrets(k, v) values ('fbsync:notes_bak_20261202', nj::text) on conflict (k) do nothing;

  perform set_config('job.sys', '1', true);
  with s as (
    select e.key as uid,
           coalesce(uj->'units'->e.key->>'name', e.value->>'name', e.key) as nm,
           x.value as st, x.ordinality as i
      from jsonb_each(nj) e,
           jsonb_array_elements(coalesce(e.value->'steps', '[]'::jsonb)) with ordinality x
     where coalesce(x.value->>'act', '') <> '' or coalesce(x.value->>'res', '') <> ''
  ), ins as (
    insert into public.job_tasks(title, note, grp, fb_unit_id, fb_unit_name, creator_id, assignee_id, due_on, status, done_at, done_by, sort)
    select left(coalesce(nullif(st->>'act', ''), st->>'res'), 300),
           case when coalesce(st->>'act', '') = '' then null else nullif(st->>'res', '') end,
           'vung', uid, nm, trinh, huy,
           case when st->>'d' ~ '^\d{4}-\d{2}-\d{2}$' then (st->>'d')::date end,
           case when coalesce((st->>'done')::boolean, false) then 'done' else 'new' end,
           case when coalesce((st->>'done')::boolean, false) then now() end,
           case when coalesce((st->>'done')::boolean, false) then huy end,
           (i - 1)::int
      from s
    returning id)
  select array_agg(id) into ids from ins;
  perform set_config('job.sys', '', true);

  if ids is not null then
    update public.job_logs set kind = 'create', by = trinh,
           note = 'Chuyển từ bước tiếp theo Vùng FarmBase (người tạo: Chị Trinh, người thực hiện: Anh Huy)'
     where task_id = any(ids);
  end if;
  update public.app_secrets
     set v = (select jsonb_object_agg(key, value || '{"steps":[]}'::jsonb) from jsonb_each(nj))::text
   where k = 'fbsync:notes';
  raise notice 'Đã chuyển % bước thành công việc', coalesce(array_length(ids, 1), 0);
end $$;
