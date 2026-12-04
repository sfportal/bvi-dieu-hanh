-- Công việc FarmBase: ai cũng giao việc, sửa người thực hiện; người tạo cố định; thêm người hỗ trợ (theo dõi việc xong chưa).
-- Chạy một lần trong Supabase SQL Editor, chạy lại được. Không xóa, không sửa dữ liệu việc đang có.

alter table public.job_tasks add column if not exists support_id uuid references public.profiles(id);

-- nhân sự nhận việc được: đang hoạt động, vai trò owner, quản lý, nhân viên
create or replace function public.job_person(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = p and active and role in ('owner','manager','staff'))
$$;

-- Ai thấy, ai sửa một việc: quản lý công việc, owner/quản lý xem, người tạo, người làm, người hỗ trợ (việc con theo việc lớn)
create or replace function public.job_can(p_id uuid, p_edit boolean) returns boolean
language sql stable security definer set search_path = public as $$
  select job_user() and (job_mgr() or (not p_edit and my_role() in ('owner','manager')) or exists(
    select 1 from job_tasks t left join job_tasks p on p.id = t.parent_id
    where t.id = p_id and auth.uid() in (t.creator_id, t.assignee_id, t.support_id, p.creator_id, p.assignee_id, p.support_id)))
$$;

revoke all on function public.job_person(uuid) from public, anon;
grant execute on function public.job_person(uuid) to authenticated;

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

create or replace function public.job_logs_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare t record; s text := ''; k text; st text[] := array['new','Chờ','doing','Đang làm','done','Hoàn thành','cancel','Đã hủy']; act text;
  lab text := 'title:tên việc,note:mô tả,memo:ghi chú,grp:nhóm,fb_unit_name:vùng,assignee_id:người làm,support_id:người hỗ trợ,start_on:ngày bắt đầu,due_on:hạn,late:trễ';
begin
  select title into t from job_tasks where id = new.task_id;
  if new.kind = 'create' then act := 'create'; s := coalesce(new.note, 'tạo việc');
  elsif new.kind = 'report' then act := 'update'; s := 'báo cáo tiến độ: ' || left(coalesce(new.note,''), 200);
  elsif new.kind = 'sub' and new.note is not null then act := 'update'; s := new.note;
  else
    act := 'update';
    s := coalesce(new.note, '');
    if new.diff ? 'status' then
      s := concat_ws('; ', nullif(s,''), 'trạng thái ' ||
        coalesce(st[array_position(st, new.diff->'status'->>0)+1], new.diff->'status'->>0) || ' → ' ||
        coalesce(st[array_position(st, new.diff->'status'->>1)+1], new.diff->'status'->>1));
    end if;
    if new.diff ? 'due_on' then s := concat_ws('; ', nullif(s,''), 'hạn ' || coalesce(to_char((new.diff->'due_on'->>0)::date,'DD/MM'),'trống') || ' → ' || coalesce(to_char((new.diff->'due_on'->>1)::date,'DD/MM'),'trống')); end if;
    if new.diff ? 'assignee_id' then s := concat_ws('; ', nullif(s,''), 'giao cho ' || coalesce((select coalesce(nullif(name,''),email) from profiles where id::text = new.diff->'assignee_id'->>1),'chưa giao')); end if;
    for k in select jsonb_object_keys(coalesce(new.diff,'{}'::jsonb)) loop
      if k not in ('status','due_on','assignee_id') and position(k||':' in lab) > 0 then
        s := concat_ws('; ', nullif(s,''), 'sửa ' || split_part(split_part(lab, k||':', 2), ',', 1));
      end if;
    end loop;
  end if;
  insert into activity_log(user_id, email, name, action, col, doc_id, title, summary)
    select new."by", p.email, coalesce(nullif(p.name,''), p.email, 'Hệ thống'), act, 'job_tasks', new.task_id::text, left(coalesce(t.title,'Việc'),200), left(coalesce(nullif(s,''),'cập nhật'),400)
    from (select 1) x left join profiles p on p.id = new."by";
  return null;
end $$;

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
