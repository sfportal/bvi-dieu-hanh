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
eq(D.oppApply({ stage: 3 }, "talk", o).stage, 3, "không lùi bước"); eq(D.oppApply({ stage: 3 }, "paid", { ...o, nextOn: "", amt: 50 }).nextOn, ""); eq(D.oppApply({ stage: 1 }, "lost", { ...o, nextOn: "" }).lost, true);
assert.throws(() => D.oppApply({}, "talk", { ...o, nextOn: "" })); assert.throws(() => D.oppApply({}, "talk", { ...o, nextOn: "2026-12-01" }));
eq(D.oppOpen({ until: "2026-12-01" }, "2026-12-27"), false); eq(D.oppOpen({ until: "2026-12-01", nextOn: "2027-01-01" }, "2026-12-27"), true); eq(D.oppOpen({ until: "2027-12-01", stage: 4 }, "2026-12-27"), false);
// tiền đã thu: thu đủ thì xong, thu một phần thì còn ở Chốt và cần hẹn
const p1 = D.oppApply({ stage: 2 }, "paid", { ...o, amt: 20.04, part: true }); eq([p1.stage, p1.nextOn, p1.paid], [3, "2027-01-05", [{ on: "2026-12-27", amt: 20 }]]);
const p2 = D.oppApply(p1, "paid", { ...o, nextOn: "", amt: 30 }); eq([p2.stage, D.paid(p2), D.paid(p2, "2027-01-01")], [4, 50, 0]);
assert.throws(() => D.oppApply({}, "paid", { ...o, amt: 0 })); assert.throws(() => D.oppApply({}, "paid", { ...o, nextOn: "", amt: 5, part: true })); assert.ok(!("paid" in D.oppApply({}, "talk", o)), "không ghi đè tiền đã thu");
// dự kiến ngày xong
const dn = (i, late) => ({ id: "d" + i, status: "done", assignee_id: "h", due_on: "2026-12-10", done_at: "2026-12-" + (10 + late) + "T03:00:00Z" });
const LG = D.lags([0, 1, 2, 3, 9].map((x, i) => dn(i, x)), "2026-12-27"); eq(LG.h, 2); eq(D.lags([dn(1, 5)], "2026-12-27").h, 0, "ít việc thì không đoán");
eq(D.taskEta({ assignee_id: "h", due_on: "2026-12-28" }, [], "2026-12-27", LG).d, "2026-12-30"); eq(D.taskEta({ assignee_id: "h", due_on: "2026-12-01" }, [], "2026-12-27", LG).d, "2026-12-27"); eq(D.taskEta({ assignee_id: "h" }, [], "2026-12-27", LG), null);
eq(D.taskEta({ assignee_id: "h", confirmed_at: "2026-12-23T03:00:00Z" }, [{ status: "done" }, { status: "done" }, { status: "new" }], "2026-12-27", LG).d, "2026-12-29", "4 ngày xong 2 việc con, còn 1");
// việc lớn
const G = (g, x) => D.goal({ id: "g", from: "2026-12-01", due: "2027-01-31", ...g }, { today: "2026-12-27", tasks: [], links: {}, units: [], claims: [], ...x });
const gt = [{ id: "1", status: "done", assignee_id: "h" }, { id: "2", status: "doing", assignee_id: "h", due_on: "2027-01-10" }, { id: "3", status: "cancel", assignee_id: "h" }, { id: "4", status: "new", assignee_id: "h" }], lk = { 1: { goal: "g" }, 2: { goal: "g" }, 3: { goal: "g" } };
let g1 = G({ kind: "viec" }, { tasks: gt, links: lk }); eq([g1.have, g1.target, g1.pct, g1.eta[1], g1.st], [1, 2, 50, "2027-01-10", "on"]);
g1 = G({ kind: "viec" }, { tasks: gt, links: { ...lk, 4: { goal: "g" } } }); eq([g1.st, g1.why], ["unk", "1 việc chưa có hạn"]); eq(G({ kind: "viec" }).st, "unk");
const gu = [{ id: "a", s: 6 }, { id: "b", s: 4 }, { id: "c", s: 0 }];
g1 = G({ kind: "ma", target: 2, due: "2027-02-01" }, { units: gu }); eq([g1.have, g1.eta, g1.st], [1, ["2027-01-16", "2027-02-17"], "may"]); eq(G({ kind: "ma", target: 9 }, { units: gu }).st, "unk"); eq(G({ kind: "ma", units: ["a"] }, { units: gu }).st, "ok");
eq(G({ kind: "tien", target: 100 }, { claims: [{ paid: [{ on: "2026-12-05", amt: 50 }, { on: "2026-11-05", amt: 70 }] }] }).eta[0], "2027-01-22", "26 ngày được một nửa"); eq(G({ kind: "tien", target: 100 }).st, "unk");
eq(G({ kind: "so", target: 10, val: 1, due: "2026-12-31" }).st, "risk"); eq(G({ kind: "so", target: 10, val: 1, due: "2026-12-20" }).st, "late");
g1 = G({ kind: "viec", steps: ["a", "b", "c"] }, { tasks: gt, links: { 1: { goal: "g", step: "b" }, 2: { goal: "g" } } }); eq([g1.have, g1.target, g1.why, g1.steps.map(s => s.row && s.row.t.id), g1.other.map(r => r.t.id)], [1, 4, "Còn 2 bước chưa có người nhận", [null, "1", null], ["2"]]); eq(g1.steps[2].by, "2027-01-31");
eq(G({ kind: "khach", target: 4 }, { claims: [{ at: "2026-12-05T03:00:00Z" }, { at: "2026-11-05T03:00:00Z" }, { from: "2026-12-06" }] }).have, 2);
const ag = D.agenda({ today: "2026-12-27", tasks: [], links: {}, pidOf: p => "P" + p, units: [{ id: "a", name: "Vùng A", s: 2, next: "2026-12-28", owner: "x" }, { id: "b", name: "Vùng B", s: 2, next: "2026-12-28", job: true }, { id: "c", name: "Vùng C", s: 6 }, { id: "e", name: "Vùng E", s: 3, next: "" }],
  logs: [{ unit_id: "a", kind: "report", at: "2026-12-26T03:00:00Z", by: "x", result: "done", from_stage: 1, to_stage: 2 }, { unit_id: "a", kind: "edit", at: "2026-12-26T03:00:00Z" }, { unit_id: "a", kind: "report", at: "2026-10-26T03:00:00Z" }],
  claims: [{ id: "k", name: "HTX 0900 000 000", person: "h", nextOn: "2026-12-20", hist: [{ at: "2026-12-19T03:00:00Z", by: "x", r: "talk" }, { at: "2026-12-19T03:00:00Z", r: "plan" }] }, { id: "l", name: "Cũ", lost: true, nextOn: "2026-12-29" }],
  mkt: [{ id: "m", name: "Bài", st: 1, on: "2026-12-30", pid: "y", steps: [{ t: "Viết", d: true }, { t: "Duyệt" }] }, { id: "n", name: "Bài 2", st: 2, doneOn: "2026-12-20" }], goals: [{ id: "g", name: "G", kind: "viec", due: "2026-12-31", steps: ["s1"] }, { id: "h", mau: true, steps: ["z"], kind: "viec" }] });
eq(ag.map(x => [x.src, x.id, x.d, x.done]), [["ma", "a", "2026-12-28", false], ["ma", "e", "", false], ["ma", "a", "2026-12-26", true], ["kh", "k", "2026-12-20", false], ["kh", "k", "2026-12-19", true], ["mk", "m", "2026-12-30", false], ["mk", "n", "2026-12-20", true], ["mk", "n", "2026-12-23", false], ["vl", "g", "2026-12-31", false]]);
eq([ag[3].name, ag[3].pid, ag[5].act], ["HTX", "Ph", "Duyệt (xong 1/2)"]);
[...D.GT, ...D.MT].forEach(x => assert.ok(x.s.every(t => t.length < 60) && new Set(x.s).size === x.s.length)); D.GT.forEach(x => assert.ok(D.GK.some(k => k[0] === x.kind))); D.MT.forEach(x => assert.ok(D.CH.includes(x.ch)));
eq(D.mktRes("m", [{ mkt: "m", paid: [{ on: "2026-12-05", amt: 5 }] }, { mkt: "m" }, {}]), { leads: 2, won: 1, money: 5 });
const wm = D.week("2026-12-21", { today: "2026-12-27", tasks: [], pidOf: x => x, mkt: [{ id: "1", name: "a", pid: "h", st: 2, doneOn: "2026-12-22", on: "2026-12-21" }, { id: "2", name: "b", pid: "h", st: 0, on: "2026-12-26" }] }); eq([wm.h["2026-12-22"][0].k, wm.h["2026-12-26"][0].k, wm.h["2026-12-21"]], ["mkt", "late", undefined]);
console.log("OK: dh-core");
