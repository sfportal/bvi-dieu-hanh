-- Nhật ký cập nhật công việc 14 ngày (tab "Nhật ký 14 ngày" ở Công việc đơn vị, bản 2.10.0, 02/01/2027).
-- Mọi thành viên dùng Công việc (owner, quản lý, nhân viên) xem được ai đã cập nhật việc gì mỗi ngày,
-- kể cả việc không giao cho mình. Trừ công việc của owner: nhật ký của việc lớn giao cho owner làm
-- (và việc con của nó) không trả cho người khác. Chặn ở máy chủ: hàm security definer tự lọc,
-- không đổi policy của job_logs, job_tasks.
-- Chỉ đọc, không đổi bảng, ràng buộc, dữ liệu. Chạy lại được. Hoàn tác: drop function public.job_feed(int);

create or replace function public.job_feed(p_days int default 14)
returns table(id bigint, task_id uuid, title text, by uuid, at timestamptz, kind text, note text, diff jsonb, own boolean)
language sql stable security definer set search_path = public as $$
  select l.id, l.task_id, t.title, l.by, l.at, l.kind, l.note, l.diff,
         coalesce(a.role = 'owner', false) as own
    from job_logs l
    join job_tasks t on t.id = l.task_id
    left join job_tasks pt on pt.id = t.parent_id
    left join profiles a on a.id = coalesce(pt.assignee_id, t.assignee_id)
   where (select job_user())
     and l.org_id = (select my_org())
     and l.at >= ((job_vn_today() - (least(greatest(coalesce(p_days, 14), 1), 14) - 1))::timestamp at time zone 'Asia/Ho_Chi_Minh')
     -- việc của owner chỉ owner thấy
     and ((select my_role()) = 'owner' or coalesce(a.role, '') <> 'owner')
   order by l.at desc
   limit 3000
$$;
revoke all on function public.job_feed(int) from public, anon;
grant execute on function public.job_feed(int) to authenticated;
notify pgrst, 'reload schema';
