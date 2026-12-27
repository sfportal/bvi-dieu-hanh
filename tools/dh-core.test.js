// Kiểm thử logic trang Điều hành (dh-core.js). Chạy: node tools/dh-core.test.js
const D = require("../dh-core.js"), assert = require("assert");
const eq = (a, b, m) => assert.deepStrictEqual(a, b, m);
eq(D.monday("2026-12-27"), "2026-12-21"); eq(D.monday("2026-12-28"), "2026-12-28");
eq(D.short("VÙNG TRỒNG SẦU RIÊNG BUÔN M'ĐEMO 1"), "Buôn M'Đemo 1"); eq(D.short("Vùng trồng sầu riêng Vùng Liên Kết Mẫu"), "Liên Kết Mẫu");
eq(D.mask("Khách Mẫu (0900 000 000)"), "Khách Mẫu (số đã che)"); eq(D.mask("thu 120 cây, 80ha"), "thu 120 cây, 80ha");
eq(D.stageOf("00-PUC-XX0000-00000-CHN", 2), 6); eq(D.stageOf("00-PUC-XX0000-00000", 2), 5); eq(D.stageOf("VN-DEMO-001", 2), 2); eq(D.stageOf("", 4), 4);
eq(D.forecast(4, "2026-12-27", null), ["2027-01-16", "2027-02-17"], "chậm đi qua Tết cộng 7 ngày");
eq(D.forecast(4, "2026-12-27", "2027-01-20")[0], "2027-01-20", "không sớm hơn ngày hẹn"); eq(D.forecast(5, "2026-12-27"), null);
const U = [{ id: "a", name: "Vùng Trồng Sầu Riêng Đồi Mẫu", owner: "h", s: 3, next: "2026-12-30", act: "gặp xã" }, { id: "b", name: "Vùng Sầu Riêng Đồi Mẫu Phía Đông", s: 0 }];
const T = [{ id: "1", title: "Khảo sát Đồi Mẫu Phía Đông", status: "done", done_at: "2026-12-25T03:00:00Z", due_on: "2026-12-24", assignee_id: "h" },
  { id: "2", title: "scan đồi mẫu", status: "doing", due_on: "2026-12-26", assignee_id: "h" }, { id: "3", title: "con", parent_id: "1", status: "done", done_at: "2026-12-25T04:00:00Z", assignee_id: "h" },
  { id: "4", title: "x", status: "cancel", auto_cancel: true, due_on: "2026-12-27", assignee_id: "t" }, { id: "5", title: "tối muộn", status: "done", done_at: "2026-12-20T18:00:00Z", assignee_id: "t" }];
const L = D.linkTasks(T, U); eq(L.b.map(t => t.id), ["1", "3"].slice(0, 1)); eq(L.a.map(t => t.id), ["2"]);
const C = [{ id: "c1", name: "Khách A", person: "p1", byId: "p2", at: "2026-12-26T02:00:00Z", until: "2027-02-09", nextOn: "2026-12-26", hist: [{ at: "2026-12-26T03:00:00Z", by: "h", r: "quote", from: 0, to: 2 }] }];
const d = { today: "2026-12-27", tasks: T, units: U, claims: C, pidOf: p => ({ p1: "h", p2: "t" })[p], daily: [{ pid: "h", date: "2026-12-22" }],
  logs: [{ unit_id: "a", by: "h", at: "2026-12-23T03:00:00Z", kind: "report", result: "done", from_stage: 2, to_stage: 3 }, { unit_id: "a", by: "t", at: "2026-12-23T03:00:00Z", kind: "edit", from_stage: 3, to_stage: 4 }] };
const W = D.week("2026-12-21", d);
eq(W.h["2026-12-25"][0].sub, ["con"]); eq(W.h["2026-12-25"][0].late, true); eq(W.h["2026-12-23"].map(x => x.k), ["up"]); eq(W.h["2026-12-26"].map(x => x.k).sort(), ["late", "up"]);
eq(W.t["2026-12-21"].length, 1, "xong 1h sáng thứ Hai giờ Việt Nam thuộc tuần này"); eq(W.t["2026-12-27"][0].k, "auto"); eq(W.t["2026-12-26"][0].k, "lead");
eq(D.people(["h", "t"], "2026-12-21", d), [{ id: "h", up: 2, done: 1, on: 0, due: 1, days: 4, late: 2 }, { id: "t", up: 0, done: 1, on: 0, due: 0, days: 2, late: 0 }]);
eq(D.week("2026-12-28", d).h["2026-12-30"][0].t, "Đồi Mẫu: gặp xã");
const o = { today: "2026-12-27", at: "x", by: "h", nextOn: "2027-01-05", note: "gọi 0900000000" };
const r = D.oppApply({}, "quote", o); eq([r.stage, r.nextOn, r.hist[0].n], [2, "2027-01-05", "gọi (số đã che)"]);
eq(D.oppApply({ stage: 3 }, "talk", o).stage, 3, "không lùi bước"); eq(D.oppApply({ stage: 3 }, "paid", { ...o, nextOn: "" }).nextOn, ""); eq(D.oppApply({ stage: 1 }, "lost", { ...o, nextOn: "" }).lost, true);
assert.throws(() => D.oppApply({}, "talk", { ...o, nextOn: "" })); assert.throws(() => D.oppApply({}, "talk", { ...o, nextOn: "2026-12-01" }));
eq(D.oppOpen({ until: "2026-12-01" }, "2026-12-27"), false); eq(D.oppOpen({ until: "2026-12-01", nextOn: "2027-01-01" }, "2026-12-27"), true); eq(D.oppOpen({ until: "2027-12-01", stage: 4 }, "2026-12-27"), false);
console.log("OK: dh-core");
