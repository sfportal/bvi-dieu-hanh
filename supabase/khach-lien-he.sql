-- Liên hệ của khách đang giữ (trang Điều hành, mục Sales). Đã chạy 28/12/2026 (migration khach_lien_he).
-- Chỉ người giữ khách (docs col "claims", person) và owner, quản lý đọc, ghi được. Tên, chức vụ, tổ chức, địa chỉ nằm trong docs.
-- Gỡ bỏ: drop table crm_contacts; drop function crm_can(text);
create table if not exists public.crm_contacts (
  org_id text not null default org_default() references public.orgs(id),
  claim_id text not null check (length(claim_id) between 1 and 120),
  phone text check (length(phone) <= 30), zalo text check (length(zalo) <= 30), email text check (length(email) <= 120),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references public.profiles(id) on delete set null,
  primary key (org_id, claim_id)
);
create or replace function public.crm_can(p_claim text) returns boolean
language sql stable security definer set search_path = public as $$
  select job_user() and exists(select 1 from docs d where d.org_id = my_org() and d.col = 'claims' and d.id = p_claim
    and (my_role() in ('owner','manager') or d.data->>'person' = (select nullif(p.person_id,'') from profiles p where p.id = auth.uid()))) $$;
revoke all on function public.crm_can(text) from public, anon;
grant execute on function public.crm_can(text) to authenticated;
alter table public.crm_contacts enable row level security;
revoke all on public.crm_contacts from anon, authenticated;
grant select, insert, update on public.crm_contacts to authenticated;
drop policy if exists org_iso on public.crm_contacts;
create policy org_iso on public.crm_contacts as restrictive for all to authenticated using (org_id = (select my_org())) with check (org_id = (select my_org()));
drop policy if exists crm_sel on public.crm_contacts;
create policy crm_sel on public.crm_contacts for select to authenticated using (crm_can(claim_id));
drop policy if exists crm_ins on public.crm_contacts;
create policy crm_ins on public.crm_contacts for insert to authenticated with check (crm_can(claim_id));
drop policy if exists crm_upd on public.crm_contacts;
create policy crm_upd on public.crm_contacts for update to authenticated using (crm_can(claim_id)) with check (crm_can(claim_id));
-- Việc lớn (docs col "goals"): chỉ owner, quản lý thêm; người phụ trách cập nhật số.
drop policy if exists goals_ins on public.docs;
create policy goals_ins on public.docs as restrictive for insert to authenticated with check (col <> 'goals' or (select my_role()) in ('owner','manager'));
drop policy if exists goals_upd on public.docs;
create policy goals_upd on public.docs as restrictive for update to authenticated using (col <> 'goals' or (select my_role()) in ('owner','manager') or data->>'pid' = (select auth.uid())::text);
notify pgrst, 'reload schema';
