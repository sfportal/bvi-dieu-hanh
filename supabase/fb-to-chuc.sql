-- Tổ chức FarmBase quản trị (2.6.0). Owner chọn ở Tài khoản › "Tổ chức FarmBase quản trị" hoặc Vùng đơn vị › Thêm › Chọn tổ chức.
-- Lựa chọn lưu ở app_secrets khóa org_key('fbsync:orgs') = {"all":false,"ids":[vendorId],"names":[tên]}; chưa có hoặc all=true là mọi tổ chức.
-- API /api/fb lọc cho owner, quản lý; hàm dưới lọc cho nhân viên (danh sách vùng khi gắn công việc). Chỉ thay hàm, không đổi bảng, policy.
create or replace function public.job_fb_units()
 returns table(id text, name text, code text, ward text, province text)
 language sql stable security definer set search_path to 'public' as $function$
  select coalesce(e.value->>'id', e.key), coalesce(e.value->>'name',''), coalesce(e.value->>'code',''), coalesce(e.value->>'ward',''), coalesce(e.value->>'province','')
  from app_secrets s
  cross join jsonb_each(coalesce(s.v::jsonb->'units','{}'::jsonb)) e
  left join app_secrets o on o.k = org_key('fbsync:orgs')
  where s.k = org_key('fbsync:units') and job_user()
    and (o.v is null or coalesce((o.v::jsonb->>'all')::boolean, true)
      or coalesce(o.v::jsonb->'ids' ? (e.value->>'vendorId'), false)
      or coalesce(o.v::jsonb->'names' ? (e.value->>'vendor'), false))
$function$;
