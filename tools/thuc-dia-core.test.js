// Kiểm thử logic trang thực địa: node tools/thuc-dia-core.test.js
const assert = require("assert");
const FW = require("../thuc-dia-core.js");
const eq = assert.deepStrictEqual, is = assert.strictEqual;

is(FW.vnDay("2026-12-23T18:30:00Z"), "2026-12-24");
is(FW.vnDay("2026-12-24T03:00:00Z"), "2026-12-24");
eq(FW.dayRange("2026-12-24"), ["2026-12-23T17:00:00.000Z", "2026-12-24T17:00:00.000Z"]);
is(FW.hm("2026-12-24T01:05:00Z"), "08:05");
is(FW.addDays("2026-12-31", 1), "2027-01-01");

// khoảng cách: 0,01 độ vĩ ≈ 1112 m
is(FW.dist(10, 106, 10.01, 106), 1112);
is(FW.dist(null, 106, 10, 106), null);
is(FW.fmtDist(850), "850 m"); is(FW.fmtDist(2345), "2,3 km"); is(FW.fmtDist(25400), "25 km");

eq(FW.parseLatLng("10.7769, 106.7009"), { lat: 10.7769, lng: 106.7009 });
eq(FW.parseLatLng("https://www.google.com/maps/place/X/@12.6667,108.05,17z"), { lat: 12.6667, lng: 108.05 });
eq(FW.parseLatLng("https://maps.google.com/?q=12.5,108.1"), { lat: 12.5, lng: 108.1 });
eq(FW.parseLatLng("https://www.google.com/maps/place/A/@1,2,3z/data=!3d12.71!4d108.07"), { lat: 12.71, lng: 108.07 });
is(FW.parseLatLng("Buôn Hồ"), null);
is(FW.parseLatLng("100, 200"), null);

// cờ
const at = Date.parse("2026-12-24T03:00:00Z");
eq(FW.clientFlags({ kind: "checkin", at, pos: null }), ["no_gps"]);
eq(FW.clientFlags({ kind: "checkin", at, pos: { acc: 400 } }), ["low_acc"]);
eq(FW.clientFlags({ kind: "checkin", at, pos: { acc: 10 }, photoTimes: [at - 3600e3] }), ["old_photo"]);
eq(FW.clientFlags({ kind: "checkin", at, pos: { acc: 10 }, photoTimes: [at - 60e3] }), []);

// lọc điểm GPS
const p0 = { lat: 10, lng: 106, acc: 10, at };
is(FW.keepPoint(null, p0), true);
is(FW.keepPoint(p0, { lat: 10.002, lng: 106, acc: 10, at: at + 5 * 60e3 }), false);   // chưa đủ 15 phút
is(FW.keepPoint(p0, { lat: 10, lng: 106, acc: 10, at: at + 14.6 * 60e3 }), true);     // 15 phút (sớm 30 giây được)
is(FW.keepPoint(p0, { lat: 11, lng: 106, acc: 900, at: at + 20 * 60e3 }), false);    // sai số lớn
is(FW.shortAddr({ display_name: "Phường Buôn Hồ, Xã Ea Drông, Tỉnh Đắk Lắk, 630000, Việt Nam" }), "Phường Buôn Hồ, Xã Ea Drông, Tỉnh Đắk Lắk");
is(FW.shortAddr(null), "");
is(FW.geoKey(12.861234, 108.27), "12.8612,108.2700");

// quãng đường, bỏ bước nhảy vô lý
const T = m => new Date(at + m * 60e3).toISOString();
is(FW.trackKm([{ lat: 10, lng: 106, at: T(0) }, { lat: 10.01, lng: 106, at: T(10) }, { lat: 10.02, lng: 106, at: T(20) }]), 2.2);
is(FW.trackKm([{ lat: 10, lng: 106, at: T(0) }, { lat: 11, lng: 106, at: T(1) }]), 0);

// đối chiếu ngày
const tasks = [
  { id: "a", title: "Gặp HTX A", lat: 10, lng: 106, radius_m: 300, need_photo: true, status: "done" },
  { id: "b", title: "Khảo sát vườn B", lat: 10.1, lng: 106, radius_m: 300, need_photo: true, status: "open" },
  { id: "c", title: "Gọi đại lý C", need_photo: false, status: "open" },
];
const logs = [
  { id: 1, kind: "start", at: T(0) },
  { id: 2, kind: "checkin", task_id: "a", at: T(30), dist_m: 40, photos: ["x"], place: "HTX A" },
  { id: 3, kind: "checkin", task_id: "b", at: T(90), dist_m: 5200, photos: [], place: "Vườn B", flags: ["old_photo"] },
  { id: 4, kind: "end", at: T(200) },
];
const track = [{ lat: 10, lng: 106, at: T(10) }, { lat: 10, lng: 106, at: T(40) }, { lat: 10.01, lng: 106, at: T(190) }];
const r = FW.review(tasks, logs, track);
is(r.checkins, 2); is(r.done, 1); is(r.tasks, 3); is(r.photos, 1);
is(r.rows[0].ok, true);
eq(r.rows[1].why, ["Check-in cách địa điểm 5,2 km", "Thiếu ảnh"]);
eq(r.rows[2].why, ["Chưa check-in"]); is(r.rows[2].state, "missed");
assert(r.issues.some(i => /Ảnh chọn từ thư viện/.test(i.text)));
assert(r.issues.some(i => /Mất tín hiệu hành trình 150 phút/.test(i.text)));
assert(!r.issues.some(i => /Kết thúc ngày/.test(i.text)));
const r2 = FW.review([], [{ id: 9, kind: "checkin", at: T(5), photos: [] }], []);
assert(r2.issues.some(i => /Không bấm Bắt đầu ngày/.test(i.text)));
assert(r2.issues.some(i => /Thiếu ảnh/.test(i.text)));

const r3 = FW.review(tasks, logs, null);
is(r3.km, null); assert(!r3.issues.some(i => /Mất tín hiệu/.test(i.text)));
console.log("OK: thuc-dia-core");
