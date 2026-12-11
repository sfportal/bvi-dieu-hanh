-- Hai khoản đã nêu trong biên bản họp Ea Knuếc (con số dự kiến, chưa chốt)
with s1 as (insert into public.dala_budget_sections (event_id, name, sort) values (1, 'Hậu cần, thiết bị', 1) returning id),
     s2 as (insert into public.dala_budget_sections (event_id, name, sort) values (1, 'Quà tặng', 2) returning id)
insert into public.dala_budget_items (section_id, name, unit, qty, price, person_id, note, sort)
select id, 'Thuê loa đài, máy chiếu, thiết bị khu vực tiệc', 'gói', 1, 10000000, (select id from public.dala_people where name = 'Hoài' limit 1), 'Biên bản: dự kiến 7–10 triệu đồng, tạm tính mức trên', 1 from s1
union all
select id, 'Quà Tết tặng khách mời, đại biểu', 'phần', 0, 350000, null, 'Biên bản: 300.000–350.000 đồng/phần; nhập số lượng khi chốt danh sách khách', 1 from s2;
