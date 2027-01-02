// Kiểm thử logic trang Công việc (jobs-core.js). Chạy: node tools/jobs-core.test.js
const JC = require("../jobs-core.js");
let fail = 0;
const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { fail++; console.log("FAIL", m, "got", JSON.stringify(a), "want", JSON.stringify(b)); } };
const now = new Date("2026-12-10T03:00:00Z"); // 10:00 giờ VN
const T = (o) => Object.assign({ status: "doing", due_on: "2026-12-20", confirmed_at: "2026-12-08T03:00:00Z", last_report_at: "2026-12-09T03:00:00Z", late: false }, o);

eq(JC.vnToday(now), "2026-12-10", "vn today");
eq(JC.addDays("2026-12-28", 5), "2027-01-02", "addDays");
eq(JSON.stringify(JC.dueQuick("2026-12-23").map(x => x[0])), JSON.stringify(["2026-12-23", "2026-12-24", "2026-12-25", "2027-01-01"]), "hạn nhanh");
eq(JSON.stringify(JC.dueQuick("2026-12-25").map(x => x[0])), JSON.stringify(["2026-12-25", "2026-12-26", "2027-01-01"]), "hạn nhanh thứ Sáu");
eq(JC.TPL.every(x => JC.GROUPS.some(g => g[0] === x.g) && x.s.length), true, "mẫu việc");
// trạng thái màu
eq(JC.state(T({ status: "new", confirmed_at: null, last_report_at: null, created_at: "2026-12-09T03:00:00Z" }), now).k, "wait", "new = chờ");
eq(JC.state(T({ status: "new", confirmed_at: null, last_report_at: null, created_at: "2026-12-09T03:00:00Z" }), now).why, "Chưa chuyển sang đang làm", "wait reason");
eq(JC.state(T({ status: "new", confirmed_at: null, last_report_at: null, created_at: "2026-12-07T03:00:00Z" }), now).label, "Chờ lâu", "chờ quá 2 ngày: không tự hủy");
eq(JC.state(T({ status: "new", confirmed_at: null, last_report_at: "2026-12-09T03:00:00Z", created_at: "2026-11-01T03:00:00Z" }), now).k, "wait", "quản lý chuyển về Chờ: 2 ngày tính lại từ lúc chuyển");
eq(JC.state(T({ status: "cancel", auto_cancel: true }), now).label, "Tự hủy", "auto cancel label");
eq(JC.state(T({}), now).k, "ok", "doing on track");
eq(JC.state(T({ last_report_at: "2026-12-06T02:00:00Z" }), now).k, "yellow", "4 days without report = yellow");
eq(JC.state(T({ last_report_at: "2026-12-06T02:00:00Z" }), now).why, "4 ngày chưa báo cáo tiến độ", "yellow reason report");
eq(JC.state(T({ last_report_at: "2026-12-01T02:00:00Z" }), now).k, "red", "8+ days without report = red");
eq(JC.state(T({ due_on: "2026-12-09" }), now).k, "yellow", "1 day overdue = yellow");
eq(JC.state(T({ due_on: "2026-12-06" }), now).k, "yellow", "4 days overdue still yellow");
eq(JC.state(T({ due_on: "2026-12-05" }), now).k, "red", "5 days overdue = red");
eq(JC.state(T({ status: "new", confirmed_at: null, due_on: "2026-12-01", created_at: "2026-12-09T03:00:00Z" }), now).k, "wait", "waiting task never red");
eq(JC.state(T({ late: true, due_on: "2026-12-30" }), now).k, "red", "late flag keeps red");
eq(JC.state(T({ status: "done" }), now).k, "done", "done on time");
eq(JC.state(T({ status: "done", late: true }), now).k, "donelate", "done but late");
eq(JC.state(T({ status: "cancel" }), now).k, "cancel", "cancel");
eq(JC.state(T({ due_on: null }), now).k, "ok", "no due");
// khóa: đỏ thì chỉ quản lý đổi trạng thái
eq(JC.locked(T({ due_on: "2026-12-01" }), false, now), true, "red locked for staff");
eq(JC.locked(T({ due_on: "2026-12-01" }), true, now), false, "red not locked for mgr");
eq(JC.locked(T({}), false, now), false, "normal not locked");
// thống kê theo người
const S = JC.stats([T({ assignee_id: "a" }), T({ assignee_id: "a", status: "done" }), T({ assignee_id: "a", status: "done", late: true }), T({ assignee_id: "b", due_on: "2026-12-01" }), T({ assignee_id: "b", parent_id: "x" })], now);
eq(S.a, { open: 1, yellow: 0, red: 0, done: 2, ontime: 1, late: 1, cancel: 0 }, "stats a");
eq(S.b, { open: 1, yellow: 0, red: 1, done: 0, ontime: 0, late: 1, cancel: 0 }, "stats b (red counts late, subtasks ignored)");
const S2 = JC.stats([T({ assignee_id: "c", status: "cancel", auto_cancel: true, done_at: "2026-12-08T00:00:00Z" }), T({ assignee_id: "c", status: "new", last_report_at: null, created_at: "2026-12-01T00:00:00Z" }), T({ assignee_id: "c", status: "cancel", done_at: "2026-10-01T00:00:00Z" })], now);
eq([S2.c.cancel, S2.c.open], [1, 1], "chỉ đếm việc đã hủy; việc chờ lâu vẫn đang mở");
// sửa hạn trong 24 giờ
eq(JC.canEditDue(T({ assignee_id: "a", confirmed_at: "2026-12-09T12:00:00Z" }), "a", false, now), true, "assignee edits due within 24h");
eq(JC.canEditDue(T({ assignee_id: "a", confirmed_at: "2026-12-08T12:00:00Z" }), "a", false, now), false, "assignee locked after 24h");
eq(JC.canEditDue(T({ assignee_id: "a", confirmed_at: "2026-12-09T12:00:00Z" }), "b", false, now), false, "other staff cannot");
eq(JC.canEditDue(T({ assignee_id: "a", confirmed_at: "2026-12-01T12:00:00Z" }), "b", true, now), true, "mgr always");
eq(JC.canEditDue(T({ status: "new", confirmed_at: null }), "b", false, now), true, "waiting task due editable");
// nhãn nhóm
eq(JC.lab(JC.GROUPS, "vung"), "Vùng trồng", "group label");
eq(JC.diffText({ due_on: ["2026-12-01", "2026-12-05"], status: ["new", "doing"] }, id => id), ["Hạn: 01/12 → 05/12", "Trạng thái: Chờ → Đang làm"], "diff text");
eq(JC.diffText({ late: [false, true] }), ["Chuyển đỏ, tính là trễ việc"], "late text");
// ngày trống: 7 ngày tới (bỏ Chủ nhật) không có việc nào phủ ngày đó
{ const G = (o) => ({ parent_id: null, assignee_id: "a", status: "doing", start_on: null, ...o });
  eq(JC.gapDays([G({ due_on: "2026-12-12" })], "a", "2026-12-10"), ["2026-12-14", "2026-12-15", "2026-12-16"], "hết việc sau hạn 12/12, bỏ Chủ nhật 13/12");
  eq(JC.gapDays([G({ due_on: "2026-12-20" })], "a", "2026-12-10"), [], "đủ việc cả tuần");
  eq(JC.gapDays([G({ due_on: "2026-12-11" }), G({ start_on: "2026-12-15", due_on: "2026-12-20" })], "a", "2026-12-10"), ["2026-12-12", "2026-12-14"], "khoảng trống giữa 2 việc");
  eq(JC.gapDays([G({ status: "new", due_on: null })], "a", "2026-12-10"), [], "việc chờ chưa hạn tính là có việc");
  eq(JC.gapDays([G({ due_on: "2026-12-20", status: "done" })], "a", "2026-12-10").length, 6, "việc xong không tính");
  eq(JC.gapDays([G({ due_on: "2026-12-20", assignee_id: "b" })], "a", "2026-12-10").length, 6, "việc người khác không tính"); }
// nhật ký 14 ngày
{ const R = [{ id: 1, task_id: "t1", by: "a", at: "2027-01-01T17:30:00Z", kind: "report" }, // 00:30 ngày 02/01 giờ VN
    { id: 2, task_id: "t2", by: "a", at: "2027-01-01T16:30:00Z", kind: "edit" }, // 23:30 ngày 01/01
    { id: 3, task_id: "t1", by: "b", at: "2027-01-02T03:00:00Z", kind: "status" },
    { id: 4, task_id: "t3", by: "b", at: "2027-01-02T04:00:00Z", kind: "report", own: true },
    { id: 5, task_id: "t4", by: "b", at: "2027-01-02T05:00:00Z", kind: "report" },
    { id: 6, task_id: "t1", by: "a", at: "2026-12-10T03:00:00Z", kind: "report" }]; // ngoài 14 ngày
  const F = JC.feedDays(R, "2027-01-02", 14);
  eq(F.length, 14, "14 ngày"); eq(F[0].d, "2027-01-02", "ngày đầu là hôm nay"); eq(F[13].d, "2026-12-20", "ngày cuối");
  eq(F[0].n, 4, "đếm trong ngày theo giờ VN"); eq(F[1].n, 1, "23:30 VN vào ngày trước");
  eq(F[0].people.map(p => [p.by, p.items.length, p.tasks]), [["b", 3, 3], ["a", 1, 1]], "gom theo người");
  eq(F[0].people[0].items.map(l => l.id), [5, 4, 3], "mới nhất trước");
  eq(JC.feedDays(R, "2027-01-02", 14, true)[0].people[0].items.map(l => l.id), [5, 3], "ẩn việc owner");
  eq(F.reduce((s, x) => s + x.n, 0), 5, "bỏ nhật ký cũ hơn 14 ngày"); }
if (fail) { console.log(fail + " FAILED"); process.exit(1); } else console.log("OK: logic trang công việc");
