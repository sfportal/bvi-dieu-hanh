// Logic trang Điều hành (dh-ui.js): giai đoạn mã vùng trồng, dự báo, bảng tuần, cơ hội bán hàng. Không phụ thuộc DOM.
// Kiểm thử: node tools/dh-core.test.js
(function (root) {
  const ST = ["Thu giấy tờ", "Dân ký hồ sơ", "Xuất, nộp hồ sơ", "Chờ xã kiểm tra", "Chờ mã nội địa", "Chờ mã Trung Quốc", "Đã có mã"];
  const WAIT = ["Dân, người đi thu", "Dân, công ty", "BVI", "Xã, Phòng Kinh tế", "Cơ quan cấp mã", "Trung Quốc", ""];
  const DAYS = [[15, 30], [7, 15], [5, 10], [15, 30], [20, 45]]; // số ngày tạm mỗi giai đoạn: nhanh, chậm
  const SLOW = 14;
  const RES = [["done", "Xong bước này"], ["part", "Chưa xong"], ["moved", "Bên kia dời lịch"], ["absent", "Không gặp được"]];
  const BLOCK = [["", "Không vướng"], ["giay", "Thiếu giấy tờ dân"], ["xa", "Xã, cơ quan bận"], ["quyet", "Cần quản lý quyết"], ["khac", "Vướng khác"]];
  // cơ hội bán hàng (docs col "claims"): giai đoạn và kết quả mỗi lần liên hệ -> giai đoạn tối thiểu
  const SS = ["Tiếp cận", "Trao đổi", "Báo giá", "Chốt", "Đã thu tiền"];
  const SRES = [["talk", "Đã trao đổi", 1], ["quote", "Đã gửi báo giá", 2], ["agree", "Khách đồng ý", 3], ["paid", "Đã thu tiền", 4], ["absent", "Chưa gặp được", 0], ["lost", "Không làm nữa", 0]];
  const SRC = ["Giới thiệu", "Sự kiện", "Fanpage, quảng cáo", "Tự tìm", "Khách cũ", "Khác"];
  const lab = (L, k) => (L.find(x => x[0] === (k || "")) || [k, ""])[1];
  const vnDay = t => new Date((t ? new Date(t).getTime() : Date.now()) + 7 * 36e5).toISOString().slice(0, 10);
  const add = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const diff = (a, b) => Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 864e5);
  const dm = d => d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "";
  const monday = d => add(d, -((new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7));
  const norm = s => String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  const short = s => { const x = String(s || "").trim().replace(/^vùng\s+(trồng\s+)?(sầu riêng\s+)?(vùng\s+)?/i, ""); return x && x === x.toUpperCase() ? x.toLowerCase().replace(/(^|[\s'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : x; };
  const mask = s => String(s == null ? "" : s).replace(/[\u202a-\u202e]/g, "").replace(/\s*\(?\+?\d(?:[\s.-]?\d){8,}\)?/g, " (số đã che)").trim();
  // nghỉ Tết: khoảng ngày cộng thêm 7 ngày nếu dự kiến đi qua kỳ nghỉ
  const TET = [["2027-02-04", "2027-02-10"]];
  const tet = (a, b) => TET.reduce((n, [x, y]) => n + (b >= x && a <= y ? 7 : 0), 0);
  // mã trên FarmBase thắng: có đuôi CHN là đã có mã Trung Quốc, có mã thường là đang chờ Trung Quốc
  const stageOf = (code, s) => /CHN$/i.test(code || "") ? 6 : code && /PUC/i.test(code) ? Math.max(5, s || 0) : s || 0;
  // khoảng ngày dự kiến có mã nội địa; không sớm hơn ngày hẹn kế tiếp
  function forecast(stage, today, next, D) {
    if (stage > 4) return null; D = D || DAYS;
    return [0, 1].map(k => { let n = 0; for (let j = stage; j < 5; j++) n += +((D[j] || [])[k]) || 0; let e = add(today, n); e = add(e, tet(today, e)); return next && next > e ? next : e; });
  }
  const idle = (last, today) => last ? Math.max(0, diff(last, today)) : null;
  // việc thuộc vùng nào: gắn vùng, việc cha gắn vùng, hoặc tên vùng nằm trong tên việc (tên dài xét trước, không nhầm "Đồi Mẫu" với "Đồi Mẫu Phía Đông")
  function linkTasks(tasks, units) {
    const by = {}, P = {}; tasks.forEach(t => P[t.id] = t);
    const N = units.map(u => [u.id, norm(short(u.name))]).sort((a, b) => b[1].length - a[1].length);
    tasks.forEach(t => {
      const s = new Set(), p = P[t.parent_id]; if (t.fb_unit_id) s.add(t.fb_unit_id); if (p && p.fb_unit_id) s.add(p.fb_unit_id);
      let h = norm(t.title);
      N.forEach(([id, n]) => { const i = h.indexOf(n); if (n.length > 5 && i >= 0 && !/[\p{L}\d]/u.test(h[i + n.length] || " ")) { s.add(id); h = h.split(n).join("·"); } });
      s.forEach(id => (by[id] = by[id] || []).push(t));
    });
    return by;
  }
  const live = t => t.status === "new" || t.status === "doing";
  // cơ hội còn theo: chưa bỏ, chưa thu tiền, còn bảo lưu hoặc đã có hẹn
  const oppOpen = (c, today) => !c.lost && (c.stage || 0) < 4 && ((c.until || "") >= today || !!c.nextOn);
  function oppApply(c, r, o) { // o: {today, at, by, note, nextOn, nextAct}
    const m = SRES.find(x => x[0] === r); if (!m) throw new Error("Thiếu kết quả");
    const from = c.stage || 0, to = r === "lost" ? from : Math.max(from, m[2]), end = r === "lost" || to === 4;
    if (!end && !(o.nextOn && o.nextOn >= o.today)) throw new Error("Cần ngày liên hệ lần tới");
    const h = { at: o.at, by: o.by || null, r, from, to }; if (o.note) h.n = mask(o.note).slice(0, 300);
    return { stage: to, lost: r === "lost", nextOn: end ? "" : o.nextOn, nextAct: end ? "" : mask(o.nextAct || "").slice(0, 200), hist: [...(c.hist || []), h].slice(-40) };
  }
  // bảng tuần: {người: {ngày: [mục]}}. pidOf đổi mã nhân sự (docs people) sang tài khoản
  function week(st, d) {
    const en = add(st, 6), inW = x => !!x && x >= st && x <= en, out = {}, P = {}, un = {};
    (d.units || []).forEach(u => un[u.id] = short(u.name)); d.tasks.forEach(t => P[t.id] = t);
    const put = (p, day, x) => { if (!p) return; const o = out[p] = out[p] || {}; (o[day] = o[day] || []).push(x); };
    const done = d.tasks.filter(t => t.status === "done" && t.done_at && inW(vnDay(t.done_at))), seen = {};
    done.filter(t => !t.parent_id).forEach(t => { const day = vnDay(t.done_at), x = { k: "done", id: t.id, t: t.title, u: t.fb_unit_name, sub: [], late: !!(t.due_on && day > t.due_on) }; seen[t.id] = [x, day, t.assignee_id]; put(t.assignee_id, day, x); });
    done.filter(t => t.parent_id).forEach(t => {
      const day = vnDay(t.done_at), s = seen[t.parent_id]; if (s && s[1] === day && s[2] === t.assignee_id) { s[0].sub.push(t.title); return; }
      const k = t.parent_id + day + t.assignee_id; if (seen[k]) { seen[k].sub.push(t.title); return; }
      const p = P[t.parent_id], x = { k: "part", id: t.parent_id, t: p ? p.title : "Việc lớn", u: p && p.fb_unit_name, sub: [t.title] }; seen[k] = x; put(t.assignee_id, day, x);
    });
    d.tasks.filter(t => !t.parent_id && live(t) && t.last_report_at && inW(vnDay(t.last_report_at))).forEach(t => put(t.assignee_id, vnDay(t.last_report_at), { k: "rep", id: t.id, t: t.title, u: t.fb_unit_name, sub: [] }));
    d.tasks.filter(t => !t.parent_id && inW(t.due_on) && (live(t) || (t.auto_cancel && t.status === "cancel"))).forEach(t => put(t.assignee_id, t.due_on, { k: live(t) ? (t.due_on < d.today ? "late" : "plan") : "auto", id: t.id, t: t.title, u: t.fb_unit_name, sub: [] }));
    (d.logs || []).filter(l => l.kind === "report" && inW(vnDay(l.at))).forEach(l => put(l.by, vnDay(l.at), { k: l.to_stage > l.from_stage ? "up" : "log", unit: l.unit_id, t: (un[l.unit_id] || "Vùng trồng") + ": " + (l.to_stage > l.from_stage ? "xong " + ST[l.from_stage].toLowerCase() : lab(RES, l.result).toLowerCase()), sub: [], n: l.note }));
    (d.units || []).filter(u => u.owner && !u.job && u.s < 6 && inW(u.next) && u.next >= d.today).forEach(u => put(u.owner, u.next, { k: "plan", unit: u.id, t: short(u.name) + ": " + (u.act || ST[u.s].toLowerCase()), sub: [] }));
    (d.claims || []).forEach(c => {
      if (c.at && inW(vnDay(c.at))) put(d.pidOf(c.byId || c.person), vnDay(c.at), { k: "lead", opp: c.id, t: mask(c.name), sub: [] });
      (c.hist || []).filter(h => inW(vnDay(h.at))).forEach(h => put(h.by, vnDay(h.at), { k: h.to > h.from ? "up" : "log", opp: c.id, t: mask(c.name) + ": " + lab(SRES, h.r).toLowerCase(), sub: [], n: h.n }));
      if (oppOpen(c, d.today) && inW(c.nextOn) && c.nextOn >= d.today) put(d.pidOf(c.person), c.nextOn, { k: "plan", opp: c.id, t: mask(c.name) + ": " + (c.nextAct || "liên hệ lại"), sub: [] });
    });
    return out;
  }
  // tổng kết từng người trong tuần
  function people(ids, st, d, W) {
    const en = add(st, 6), inW = x => x >= st && x <= en; W = W || week(st, d);
    return ids.map(id => {
      const m = d.tasks.filter(t => t.assignee_id === id && !t.parent_id), dn = m.filter(t => t.status === "done" && t.done_at && inW(vnDay(t.done_at))), wd = dn.filter(t => t.due_on);
      const mine = (d.claims || []).filter(c => oppOpen(c, d.today) && d.pidOf(c.person) === id), un = (d.units || []).filter(u => u.owner === id && !u.job && u.s < 6); // u.job: ngày lấy từ việc đang mở, đã đếm ở việc
      const days = new Set((d.daily || []).filter(x => x.pid === id && inW(x.date)).map(x => x.date)); let up = 0;
      Object.entries(W[id] || {}).forEach(([day, L]) => L.forEach(x => { if (x.k === "up") up++; if (!["plan", "late", "auto"].includes(x.k)) days.add(day); }));
      return { id, up, done: dn.length, on: wd.filter(t => vnDay(t.done_at) <= t.due_on).length, due: wd.length, days: days.size,
        late: m.filter(t => live(t) && t.due_on && t.due_on < d.today).length + un.filter(u => u.next && u.next < d.today).length + mine.filter(c => c.nextOn && c.nextOn < d.today).length };
    });
  }
  const DH = { ST, WAIT, DAYS, SLOW, RES, BLOCK, SS, SRES, SRC, lab, vnDay, add, diff, dm, monday, norm, short, mask, stageOf, forecast, idle, linkTasks, live, oppOpen, oppApply, week, people };
  if (typeof module !== "undefined" && module.exports) module.exports = DH; else root.DH = DH;
})(typeof window !== "undefined" ? window : globalThis);
