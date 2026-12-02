// Kiểm thử tính thưởng tháng (kpi-core.js). Chạy: node tools/kpi-core.test.js
const K = require("../kpi-core.js"), JC = require("../jobs-core.js");
let fail = 0;
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { fail++; console.log("FAIL", m, "got", JSON.stringify(a), "want", JSON.stringify(b)); } };
// kịch bản A của trang chính sách: số phải khớp trang chính sách
const nv = K.nv, NS = [
  nv("Uy", "Quản lý", true, { khongTinhDSNhom: true, banMVT: 60000000 }),
  nv("Trinh", "Quản lý", true, { taskDo: 1, taskVang: 2, banMVT: 30000000 }),
  nv("Minh", "Sales", false, { taskDo: 2, taskVang: 3, banMVT: 120000000, banTXNG: 60000000, soBaoGia: 32, soCuocGoi: 45, tySales: 70, tlDungHan: 90, tlBaoCao: 95 }),
  nv("Tuấn", "Marketing", false, { taskDo: 3, taskVang: 2, banTXNG: 20000000 }),
  nv("Huy", "Thực địa", false, { taskDo: 2, taskVang: 4, doiDeadline: 2, buoiTangCa: 2, dsGioiThieu: 40000000, tlDungHan: 85, tlBaoCao: 92, tySales: 30, banMVT: 10000000, soBaoGia: 3, soCuocGoi: 12 }),
  nv("Mẫn", "Hồ sơ", false, { taskVang: 1, tlDungHan: 95 }),
  nv("Linh", "Công nghệ", false, { taskDo: 1, taskVang: 2, tlDungHan: 92 })];
const T = { mucTieuCongTy: 300000000, soMaNoiDia: 8, thuMVT: 220000000, thuTXNG: 80000000, soKhachKy: 4, khieuNai: 0, loiHoSoLon: 1, loiCSKH: 1, treNhom: 10, tienDoTuanDat: true, tuanDatTienDo: 4, hopNhom: 4, skDuAnhVideo: 2, tlDangDungLich: 100, skNho: 1, skLon: 1, khachGuiHD: 6, khachChotHD: 3, khachMTSales: 32 };
const R = K.tinhThuNhap(K.THAM_SO_MAC_DINH, T, NS);
eq(R.tongChiThuong, 34827000, "tổng phát sinh kịch bản A");
eq(R.ketQua.map(x => x.tong), [5341000, 4891000, 8141000, 5781000, 3991000, 3341000, 3341000], "từng người kịch bản A");
// 5 task đỏ: mất thưởng chung
const NS2 = NS.map(n => ({ ...n })); NS2[3].taskDo = 5;
eq(K.tinhThuNhap(K.THAM_SO_MAC_DINH, T, NS2).ketQua[3].duocThuongChung, false, "5 task đỏ mất thưởng chung");
// số tự động từ Công việc FarmBase
const now = new Date("2026-12-10T03:00:00Z");
const B = (o) => Object.assign({ status: "doing", assignee_id: "a", due_on: "2026-12-20", confirmed_at: "2026-12-08T03:00:00Z", last_report_at: "2026-12-09T03:00:00Z", late: false, created_at: "2026-12-01T00:00:00Z" }, o);
const tasks = [B({}), B({ due_on: "2026-12-04" }), B({ due_on: "2026-12-08" }), B({ status: "done", done_at: "2026-12-05T03:00:00Z", due_on: "2026-12-06" }),
  B({ status: "done", late: true, done_at: "2026-12-06T03:00:00Z", due_on: "2026-12-01" }), B({ status: "cancel", auto_cancel: true, done_at: "2026-12-03T00:00:00Z" }),
  B({ assignee_id: "b", due_on: "2026-11-20" }), B({ assignee_id: "b", due_on: "2026-11-02", status: "done", done_at: "2026-11-03T00:00:00Z" })];
const A = K.fbAuto(tasks, "2026-12", now, JC);
eq([A.by.a.taskDo, A.by.a.taskVang, A.by.a.doneOn, A.by.a.doneLate, A.by.a.tlDungHan, A.by.a.cancel, A.by.a.open], [2, 1, 1, 1, 50, 1, 3], "người a");
eq([A.by.b.taskDo, A.by.b.rel], [1, 1], "người b: việc tháng trước còn mở, đỏ tính sang tháng này");
eq(A.treNhom, 50, "trễ nhóm = đỏ / việc trong tháng");
eq(K.fbAuto(tasks, "2026-11", now, JC).by.b.taskDo, 1, "tháng 11: việc quá hạn đỏ của b");
const BL = K.blockers(tasks, now, JC);
eq(BL.a.map(x => x.s.k), ["red", "yellow"], "vướng: đỏ trước vàng sau");
if (fail) { console.log(fail + " FAILED"); process.exit(1); } else console.log("OK: tính thưởng tháng");
