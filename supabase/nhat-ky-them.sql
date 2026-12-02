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
  lab text := 'title:tên việc,note:mô tả,memo:ghi chú,grp:nhóm,fb_unit_name:vùng,assignee_id:người làm,start_on:ngày bắt đầu,due_on:hạn,late:trễ';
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
