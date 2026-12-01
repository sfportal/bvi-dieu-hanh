// Kiểm thử logic trang Công việc (jobs-core.js). Chạy: node tools/jobs-core.test.js
const JC = require("../jobs-core.js");
let fail = 0;
const eq = (a, b, m) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) { fail++; console.log("FAIL", m, "got", JSON.stringify(a), "want", JSON.stringify(b)); } };
const now = new Date("2026-12-10T03:00:00Z"); // 10:00 giờ VN
const T = (o) => Object.assign({ status: "doing", due_on: "2026-12-20", confirmed_at: "2026-12-08T03:00:00Z", last_report_at: "2026-12-09T03:00:00Z", late: false }, o);

eq(JC.vnToday(now), "2026-12-10", "vn today");
eq(JC.addDays("2026-12-28", 5), "2027-01-02", "addDays");
// trạng thái màu
eq(JC.state(T({ status: "new", confirmed_at: null, last_report_at: null })).k, "wait", "new = chờ xác nhận");
eq(JC.state(T({}), now).k, "ok", "doing on track");
eq(JC.state(T({ last_report_at: "2026-12-06T02:00:00Z" }), now).k, "yellow", "4 days without report = yellow");
eq(JC.state(T({ last_report_at: "2026-12-06T02:00:00Z" }), now).why, "4 ngày chưa báo cáo tiến độ", "yellow reason report");
eq(JC.state(T({ last_report_at: "2026-12-01T02:00:00Z" }), now).k, "red", "8+ days without report = red");
eq(JC.state(T({ due_on: "2026-12-09" }), now).k, "yellow", "1 day overdue = yellow");
eq(JC.state(T({ due_on: "2026-12-06" }), now).k, "yellow", "4 days overdue still yellow");
eq(JC.state(T({ due_on: "2026-12-05" }), now).k, "red", "5 days overdue = red");
eq(JC.state(T({ status: "new", confirmed_at: null, due_on: "2026-12-01" }), now).k, "red", "unconfirmed overdue >4 = red");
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
eq(S.a, { open: 1, yellow: 0, red: 0, done: 2, ontime: 1, late: 1 }, "stats a");
eq(S.b, { open: 1, yellow: 0, red: 1, done: 0, ontime: 0, late: 1 }, "stats b (red counts late, subtasks ignored)");
// nhãn nhóm
eq(JC.lab(JC.GROUPS, "vung"), "Vùng trồng", "group label");
eq(JC.diffText({ due_on: ["2026-12-01", "2026-12-05"], status: ["new", "doing"] }, id => id), ["Hạn: 01/12 → 05/12", "Trạng thái: Chờ xác nhận → Đang làm"], "diff text");
eq(JC.diffText({ late: [false, true] }), ["Chuyển đỏ, tính là trễ việc"], "late text");
if (fail) { console.log(fail + " FAILED"); process.exit(1); } else console.log("OK: logic trang công việc");
