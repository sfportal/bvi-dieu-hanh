-- Nhật ký thao tác: ghi thêm Công việc FarmBase, Kết quả tháng FarmBase, ghi chú Vùng FarmBase, thao tác bán hàng.
-- Thêm chỗ lưu báo vắng (away) và khách, lead, đối tác đang giữ (claims).
-- Trước đây các thao tác này không vào trang Nhật ký. Chỉ thêm hàm, trigger; không xóa, không sửa dữ liệu cũ.
-- Chạy lại nhiều lần vẫn an toàn.

-- 1. Cho phép ghi thêm loại thao tác từ ứng dụng: bán hàng (sales), ghi chú vùng FarmBase (fb_note)
create or replace function public.log_event(p_action text, p_summary text default null)
returns void language plpgsql security definer set search_path = public as $$
declare a record;
begin
  if auth.uid() is null or not is_active() then return; end if;
  if p_action not in ('login','open','logout','password','import','sales','fb_note') then raise exception 'bad action'; end if;
  if p_action='import' and my_role()<>'owner' then raise exception 'owner only'; end if;
  if p_action='open' and exists(select 1 from activity_log where user_id=auth.uid() and action in ('login','open') and at>now()-interval '2 hours') then return; end if;
  if p_action='login' then delete from activity_log where at < now()-interval '365 days'; end if;
  select * into a from log_actor();
  insert into activity_log(user_id,email,name,action,summary) values(a.uid,a.em,a.nm,p_action,
    left(coalesce(p_summary, case p_action when 'login' then 'đăng nhập' when 'open' then 'mở ứng dụng (đang đăng nhập sẵn)' when 'logout' then 'đăng xuất' when 'password' then 'đổi mật khẩu' else p_action end),300));
end $$;

-- 2. Công việc FarmBase: mỗi dòng lịch sử của việc (tạo, đổi trạng thái, sửa, báo cáo tiến độ) ghi một dòng nhật ký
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
drop trigger if exists job_logs_activity on public.job_logs;
create trigger job_logs_activity after insert on public.job_logs
  for each row execute function public.job_logs_activity();

-- Xóa việc (lịch sử của việc bị xóa theo, nên ghi riêng)
create or replace function public.job_tasks_del_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform log_write('delete', 'job_tasks', old.id::text, old.title, case when old.parent_id is null then 'xóa việc' else 'xóa việc con' end);
  return old;
end $$;
drop trigger if exists job_tasks_del_log on public.job_tasks;
create trigger job_tasks_del_log before delete on public.job_tasks
  for each row execute function public.job_tasks_del_log();

-- 3. Kết quả tháng FarmBase: mỗi lần owner lưu số liệu tháng
create or replace function public.kq_months_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(*) into n from jsonb_each(coalesce(new.data->'NS','{}'::jsonb)) e where coalesce((e.value->>'in')::boolean, true);
  perform log_write(case when tg_op = 'INSERT' then 'create' else 'update' end, 'kq_months', new.month,
    'Kết quả tháng ' || to_char(to_date(new.month,'YYYY-MM'),'MM/YYYY'), 'lưu số liệu tháng, ' || n || ' người tham gia');
  return null;
end $$;
drop trigger if exists kq_months_log on public.kq_months;
create trigger kq_months_log after insert or update on public.kq_months
  for each row execute function public.kq_months_log();

-- 4. Cho phép lưu 2 loại dữ liệu mới ở bảng docs:
--    away: báo hôm nay không lên công ty (đi thực địa, sự kiện, nghỉ), hiện ở trang Kết quả tháng FarmBase
--    claims: khách hàng, lead, đối tác nhân sự đang giữ để ghi nhận doanh thu bán hàng, thưởng giới thiệu (bảo lưu 45 ngày)
alter table public.docs drop constraint if exists docs_col_check;
alter table public.docs add constraint docs_col_check check (col = any (array['zones','people','tasks','contracts','daily','units','events','leaves','faqs','supports','contacts','away','claims']));

-- 5. Công việc FarmBase: owner, quản lý chuyển việc từ Đang làm (hoặc trạng thái khác) về Chờ; 2 ngày chờ tính lại từ lúc chuyển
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
      if not mgr and new.assignee_id <> me and new.assignee_id <> par.assignee_id then
        raise exception 'Chỉ người được cấp quyền mới giao việc cho người khác'; end if;
      new.grp := par.grp; new.fb_unit_id := par.fb_unit_id; new.fb_unit_name := par.fb_unit_name;
    elsif not mgr and new.assignee_id <> me then
      raise exception 'Chỉ người được cấp quyền mới giao việc cho người khác';
    end if;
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
    if chg ? 'assignee_id' and new.assignee_id <> me then
      raise exception 'Chỉ người được cấp quyền mới giao việc cho người khác'; end if;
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
