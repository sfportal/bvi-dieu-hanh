// Dữ liệu mẫu (HTX Demo) để chụp ảnh hướng dẫn. Tên người, vùng, khách đều là tên giả.
const TODAY = process.env.HD_TODAY || "2026-12-23";
const add = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const at = (d, hm) => new Date(d + "T" + (hm || "08:00") + ":00+07:00").toISOString();

const U = { own: "u-own", an: "u-an", binh: "u-binh", cuong: "u-cuong", dung: "u-dung", trinh: "u-trinh" };
const NAMES = { [U.own]: "Nguyễn Minh Quản", [U.an]: "Trần Văn An", [U.binh]: "Lê Thị Bình", [U.cuong]: "Phạm Văn Cường", [U.dung]: "Võ Thị Dung", [U.trinh]: "Đỗ Thị Trang" };
const ROLE = { [U.own]: "owner", [U.an]: "staff", [U.binh]: "staff", [U.cuong]: "staff", [U.dung]: "manager", [U.trinh]: "manager" };
const PID = { [U.own]: "p0", [U.an]: "p1", [U.binh]: "p2", [U.cuong]: "p3", [U.dung]: "p4", [U.trinh]: "p5" };

function build(as) {
  const me = U[as] || U.an;
  const profiles = Object.keys(NAMES).map(id => ({ id, name: NAMES[id], email: id.slice(2) + "@vidu.vn", role: ROLE[id], active: true, person_id: PID[id], org_id: "demo", can_finance: false, must_change_pw: false }));
  const people = {}; Object.keys(NAMES).forEach((id, i) => { people[PID[id]] = { name: NAMES[id], team: i === 0 ? "lead" : i === 5 ? "dieuphoi" : "hientruong", role: i === 0 ? "Giám đốc" : "Nhân viên", order: i, active: true }; });
  const docs = [];
  Object.entries(people).forEach(([id, data]) => docs.push({ col: "people", id, data }));
  // khách đang giữ
  const cl = [["Công ty TNHH Nông sản Xanh", "khach", "doanhthu", "p1", -10, "Mã vùng trồng 30 ha"], ["HTX Cà phê Đồi Cao", "doitac", "gioithieu", "p2", -40, "Giới thiệu gói truy xuất"], ["Đại lý vật tư Minh Phát", "lead", "doanhthu", "p3", -3, "Hẹn gặp tuần sau"], ["Vựa sầu riêng Bảy Hùng", "khach", "doanhthu", "p1", -20, "Đóng gói 2 kho"]];
  cl.forEach(([name, type, rec, person, d, svc], i) => { const from = add(TODAY, d); docs.push({ col: "claims", id: "c" + i, data: { name, type, rec, person, from, until: add(from, 45), svc, note: "", at: at(from), by: people[person].name, byId: person } }); });
  // vắng hôm nay
  docs.push({ col: "away", id: TODAY + "_p3", data: { title: "Không lên công ty", date: TODAY, person: "p3", kind: "congtac", note: "Đi vùng xã Ea Demo", at: at(add(TODAY, -1)), by: people.p3.name, byId: "p3" } });
  docs.push({ col: "away", id: add(TODAY, 2) + "_p2", data: { title: "Nghỉ phép", date: add(TODAY, 2), person: "p2", kind: "nghi", note: "", at: at(TODAY), by: people.p2.name, byId: "p2" } });
  // việc lớn, ghi chú khách
  docs.push({ col: "goals", id: "g1", data: { name: "Có 4 mã nội địa", kind: "ma", target: 4, from: add(TODAY, -20), due: add(TODAY, 30), pid: U.dung } }, { col: "goals", id: "g2", data: { name: "Tổ chức hội thảo mã vùng trồng", kind: "viec", steps: ["Chốt ngày, khách mời", "Đặt hội trường", "Gọi mời khách"], from: add(TODAY, -5), due: add(TODAY, 8), pid: U.trinh } });
  docs.push({ col: "goal_links", id: "j7", data: { goal: "g2", by: U.an } });
  docs.push({ col: "opp_notes", id: "n1", data: { c: "c0", t: "Khách muốn xem vườn mẫu trước khi ký", by: U.binh, at: at(add(TODAY, -1)) } });
  // sự kiện công ty
  const ev = (id, d, title, extra) => docs.push({ col: "events", id, data: Object.assign({ kind: "sukien", title, date: d, time: "08:00", place: "Hội trường HTX Demo", status: "plan" }, extra || {}) });
  ev("e1", add(TODAY, 6), "Hội thảo mã số vùng trồng cho nông hộ", { topic: "Hướng dẫn hồ sơ mã số vùng trồng", partners: "Hội Nông dân xã Demo", expect: 80, checklist: [
    { k: "k1", t: "Chốt chủ đề, chương trình, thời gian", ph: "truoc", who: "p4", done: true, by: "p4" }, { k: "k2", t: "Gửi thư mời, xác nhận khách", ph: "truoc", who: "p2", done: true }, { k: "k3", t: "Banner, backdrop, standee", ph: "truoc", who: "p1", done: false },
    { k: "k4", t: "Đón khách, lấy danh sách ký tên", ph: "tai", who: "p2", done: false }, { k: "k5", t: "Chụp ảnh, quay video", ph: "tai", who: "p3", done: false }, { k: "k6", t: "Tải ảnh, viết báo cáo sự kiện", ph: "sau", who: "p4", done: false }] });
  ev("e2", add(TODAY, 13), "Tập huấn ghi nhật ký canh tác", { topic: "Ghi nhật ký trên điện thoại", expect: 40 });
  ev("e3", add(TODAY, -5), "Ngày hội nông dân cuối năm", { status: "done", expect: 120 });

  // công việc đơn vị
  const T = []; let n = 0;
  const job = (title, who, start, due, status, extra) => { const id = "j" + (++n); T.push(Object.assign({ id, parent_id: null, title, note: "", memo: null, grp: "vung", fb_unit_id: null, fb_unit_name: null, creator_id: U.dung, assignee_id: who, support_id: U.trinh, start_on: add(TODAY, start), due_on: add(TODAY, due), status, confirmed_at: status === "new" ? null : at(add(TODAY, start)), last_report_at: status === "doing" ? at(add(TODAY, -1), "16:00") : null, done_at: status === "done" ? at(add(TODAY, due)) : null, done_by: null, late: false, auto_cancel: false, sort: 0, created_at: at(add(TODAY, start - 1)), updated_at: at(TODAY) }, extra || {})); return id; };
  const j1 = job("Thu giấy tờ nông hộ vùng Ea Demo 1", U.an, -3, 2, "doing", { fb_unit_id: "fb1", fb_unit_name: "Vùng sầu riêng Ea Demo 1", note: "Kết quả cần đạt: đủ CCCD 2 mặt của 12 hộ" });
  job("Khảo sát lô vùng Cư Demo", U.cuong, -2, 0, "doing", { fb_unit_id: "fb2", fb_unit_name: "Vùng sầu riêng Cư Demo" });
  job("Chụp ảnh flycam vùng Krông Demo", U.cuong, -8, -6, "doing", { fb_unit_id: "fb3", fb_unit_name: "Vùng cà phê Krông Demo", last_report_at: at(add(TODAY, -9)) });
  job("Gửi báo giá cho Công ty Nông sản Xanh", U.binh, -4, -2, "doing", { grp: "sales" });
  job("Soạn bài đăng sự kiện hội thảo", U.binh, 0, 3, "new", { grp: "marketing" });
  job("Tập huấn ký hồ sơ vùng Ea Demo 2", U.an, 1, 5, "new", { fb_unit_id: "fb4", fb_unit_name: "Vùng sầu riêng Ea Demo 2" });
  job("Nộp hồ sơ lên xã Ea Demo", U.dung, -10, -3, "done", { fb_unit_id: "fb1", fb_unit_name: "Vùng sầu riêng Ea Demo 1" });
  job("Cập nhật danh sách nông hộ lên FarmBase", U.trinh, -1, 4, "doing");
  job("Chuẩn bị hội trường hội thảo", U.an, 2, 6, "doing", { grp: "khac" });
  ["Gọi 12 hộ nhắc mang CCCD", "Chụp CCCD 2 mặt", "Nhập lên FarmBase"].forEach((t, i) => T.push({ id: "s" + i, parent_id: j1, title: t, assignee_id: U.an, grp: "vung", status: i === 0 ? "done" : "new", sort: i, creator_id: U.dung, created_at: at(add(TODAY, -3)), updated_at: at(TODAY) }));
  const logs = [{ id: 1, task_id: j1, by: U.an, at: at(add(TODAY, -1), "16:10"), kind: "report", note: "Đã thu 8/12 hộ. Còn 4 hộ hẹn sáng thứ Năm.", diff: null }, { id: 2, task_id: j1, by: U.dung, at: at(add(TODAY, -3)), kind: "create", note: null, diff: null }];
  const board = T.filter(t => !t.parent_id).map(t => ({ ...t }));
  // nhật ký 14 ngày (hàm job_feed): thêm vài cập nhật mẫu, gắn tên việc
  logs.push({ id: 3, task_id: "j2", by: U.cuong, at: at(TODAY, "09:20"), kind: "report", note: "Đã đo 6 lô, còn 2 lô chiều mai", diff: null },
    { id: 4, task_id: "j5", by: U.binh, at: at(TODAY, "10:05"), kind: "edit", note: null, diff: { due_on: [add(TODAY, 2), add(TODAY, 3)] } },
    { id: 5, task_id: j1, by: U.an, at: at(TODAY, "11:30"), kind: "sub", note: 'Việc con "Gọi 12 hộ nhắc mang CCCD": xong', diff: { status: ["new", "done"] } },
    { id: 6, task_id: "j7", by: U.dung, at: at(add(TODAY, -2), "15:00"), kind: "status", note: null, diff: { status: ["doing", "done"] } });
  const feed = logs.map(l => ({ ...l, title: (T.find(t => t.id === l.task_id) || {}).title || "", own: false })).sort((a, b) => b.at.localeCompare(a.at));

  // thực địa
  const fwTasks = [{ id: "f1", title: "Gặp chủ vựa Bảy Hùng", place: "Vựa sầu riêng Bảy Hùng", lat: 12.71, lng: 108.21, radius_m: 300, due: TODAY, assignee: me, status: "open", need_photo: true, seq: 1, created_at: at(TODAY, "07:00") },
    { id: "f2", title: "Khảo sát lô vùng Cư Demo", place: "Vùng sầu riêng Cư Demo", lat: 12.73, lng: 108.25, radius_m: 300, due: TODAY, assignee: me, status: "done", need_photo: true, seq: 2, job_id: "j2", created_at: at(TODAY, "07:00") }];
  const fwLogs = [{ id: "l1", client_id: "a", by: me, at: at(TODAY, "07:45"), kind: "start", lat: 12.7, lng: 108.2, acc: 12, photos: [], flags: [] },
    { id: "l2", client_id: "b", by: me, at: at(TODAY, "08:40"), kind: "checkin", task_id: "f2", place: "Vùng sầu riêng Cư Demo", note: "Đã đo 6 lô, còn 2 lô chiều mai", result: "partial", lat: 12.73, lng: 108.25, acc: 9, dist_m: 40, photos: [], flags: [] }];
  const places = [{ id: "pl1", name: "Vựa sầu riêng Bảy Hùng", kind: "daily", address: "Thôn 3, xã Demo", lat: 12.71, lng: 108.21, active: true }, { id: "pl2", name: "HTX Cà phê Đồi Cao", kind: "htx", address: "Xã Đồi Cao", lat: 12.75, lng: 108.3, active: true }];

  const kq = { month: TODAY.slice(0, 7), data: { rev: 420000000, target: 600000000, codes: 3, in: [U.an, U.binh, U.cuong, U.dung, U.trinh] }, updated_at: at(TODAY), updated_by: U.own };

  return {
    user: { id: me, email: me.slice(2) + "@vidu.vn" },
    tables: { profiles, docs, job_tasks: T, job_logs: logs, job_perms: [{ user_id: U.dung }, { user_id: U.trinh }], kq_months: [kq],
      sales_settings: [{ key: "ui_menus", value: { on: [] } }, { key: "fw_view", value: { users: [U.dung] } }],
      mvt_state: [["fb1", 3, U.an, 2, "Gặp xã chốt lịch"], ["fb2", 0, null, null, null], ["fb3", 4, U.cuong, -2, "Hỏi biên bản"], ["fb4", 2, U.an, 0, "Nộp hồ sơ"]].map(([unit_id, stage, owner_id, d, next_act]) => ({ unit_id, stage, owner_id, next_on: d == null ? null : add(TODAY, d), next_act, confirmed: stage > 2, block: unit_id === "fb3" ? "quyet" : null, last_on: add(TODAY, unit_id === "fb2" ? -20 : -3), last_note: "Đã gọi cán bộ xã" })),
      mvt_logs: [{ id: 1, unit_id: "fb1", by: U.an, at: at(add(TODAY, -1), "10:00"), kind: "report", result: "done", from_stage: 2, to_stage: 3, photos: [], note: "Xã đã nhận" }], sales_leads: [],
      fw_tasks: fwTasks, fw_logs: fwLogs, fw_track: [], fw_places: places, push_subs: [], notify_log: [], activity_log: [] },
    rpc: { job_people: profiles.map(p => ({ id: p.id, name: p.name, role: p.role, mgr: ["owner", "manager"].includes(p.role) })), job_board: board, job_feed: feed, job_expire: 0, log_event: null, fw_mgr: ["owner", "manager"].includes(ROLE[me]),
      fw_people: profiles.map(p => ({ id: p.id, name: p.name, role: p.role })), job_fb_units: fbUnits().units.map(u => ({ id: u.id, name: u.name, code: u.code, ward: u.ward, province: u.province })), sales_people: profiles.map(p => ({ id: p.id, name: p.name })) }
  };
}

function fbUnits() {
  const fl = (miss) => Array.from({ length: 12 }, (_, i) => (miss.includes(i) ? 1 : 0));
  const u = (id, name, code, ward, vendor, miss, deep, scan, area) => ({ id, name, code, ward, province: "Đắk Lắk", vendor, vendorId: "v1", status: "ACTIVE", crop: "Sầu riêng", farmerCount: deep.f, plotCount: deep.p, areaM2: area, checkedAt: at(TODAY, "06:00"), flags: fl(miss), missing: miss.length, scan,
    deep: Object.assign({ fNoId: 0, fNoImg: 0, pNoImg: 0, pNoPage: 0, pNoPlot: 0, pNoTrees: 0, pNoArea: 0, pZero: 0, dup: 0, issues: 0, dupPlots: [], farmers: [], plots: [], dupG: [] }, deep) });
  const units = [
    u("fb1", "Vùng sầu riêng Ea Demo 1", "VN-DEMO-001", "Xã Ea Demo", "HTX Demo", [1, 4], { f: 12, p: 18, fNoImg: 3, pNoImg: 2, issues: 5, farmers: [{ n: "Hộ Nguyễn Văn A", i: 0, f: 1, b: 1 }, { n: "Hộ Trần Thị B", i: 0, f: 1, b: 0 }, { n: "Hộ Lê Văn C", i: 0, f: 0, b: 1 }], plots: [{ c: "L-01", o: "Hộ Nguyễn Văn A", img: 1, pg: 0, pl: 0, t: 0, a: 0, z: 0, d: 0, trees: 120, area: 9800 }, { c: "L-07", o: "Hộ Lê Văn C", img: 1, pg: 0, pl: 0, t: 0, a: 0, z: 0, d: 0, trees: 90, area: 7600 }] }, 1, 182000),
    u("fb2", "Vùng sầu riêng Cư Demo", "VN-DEMO-002", "Xã Cư Demo", "HTX Demo", [0], { f: 9, p: 11, fNoId: 1, pNoPage: 1, dup: 2, issues: 4, dupPlots: ["L-03", "L-04"], farmers: [{ n: "Hộ Phạm Văn D", i: 1, f: 0, b: 0 }], plots: [{ c: "L-03", o: "Hộ Phạm Văn D", img: 0, pg: 0, pl: 0, t: 0, a: 0, z: 0, d: 1, trees: 80, area: 6000 }, { c: "L-04", o: "Hộ Võ Thị E", img: 0, pg: 1, pl: 0, t: 0, a: 0, z: 0, d: 1, trees: 60, area: 5000 }], dupG: [["L-03", "L-04"]] }, 0, 95000),
    u("fb3", "Vùng cà phê Krông Demo", "VN-DEMO-003", "Xã Krông Demo", "Công ty Demo Xanh", [2, 5, 9], { f: 15, p: 20, pNoTrees: 2, issues: 2 }, 0, 230000),
    u("fb4", "Vùng sầu riêng Ea Demo 2", "VN-DEMO-004", "Xã Ea Demo", "HTX Demo", [], { f: 8, p: 10 }, 2, 120000),
    u("fb5", "Vùng bơ Hòa Demo", "VN-DEMO-005", "Xã Hòa Demo", "Công ty Demo Xanh", [7], { f: 6, p: 7, pNoArea: 1, pZero: 1, issues: 2 }, null, 64000)
  ];
  const notes = { fb1: { harvest: add(TODAY, 120), note: "Chờ 4 hộ bổ sung CCCD", steps: [{ d: add(TODAY, 2), act: "Thu CCCD 4 hộ còn lại", res: "Đủ 12/12 hộ", done: false }, { d: add(TODAY, -4), act: "Họp thôn chốt danh sách", res: "Có biên bản", done: true }], updatedAt: at(TODAY) },
    fb3: { note: "Hẹn bay flycam", steps: [{ d: add(TODAY, -2), act: "Bay flycam toàn vùng", res: "Ảnh flycam tải lên FarmBase", done: false }], updatedAt: at(TODAY) },
    fb2: { steps: [{ d: add(TODAY, 4), act: "Đo lại lô L-03, L-04", res: "Hết trùng tờ, thửa", done: false }] } };
  return { syncedAt: at(TODAY, "06:05"), units, notes, last: { ranAt: at(TODAY, "06:00"), syncedAt: at(TODAY, "06:05"), sent: 5, counts: { updated: 2, same: 3, vendors: [{ name: "HTX Demo", on: true }, { name: "HTX Demo Mới", on: true }] }, unmatched: 0 } };
}

module.exports = { build, fbUnits, TODAY, U };
