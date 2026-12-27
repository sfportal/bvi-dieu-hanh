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
  // việc lớn của công ty (docs col "goals"): cách đo; marketing (docs col "mkt"): bước, kênh
  const GK = [["viec", "Số việc xong"], ["ma", "Số mã có mã nội địa"], ["khach", "Số khách mới"], ["tien", "Tiền đã thu (triệu đồng)"], ["so", "Số tự nhập"]];
  // mẫu việc lớn: s = các bước, mỗi bước thành một việc khi có người nhận. Mẫu marketing: s = đầu việc tick từng cái
  const GT = [
    { l: "Có thêm mã nội địa", name: "Có 15 mã nội địa", kind: "ma", target: 15, days: 45, s: ["Thu đủ CCCD, sổ đỏ các hộ còn thiếu", "In hồ sơ, hẹn dân ký", "Nộp hồ sơ cho xã, Phòng Kinh tế", "Hẹn ngày xã đi kiểm tra vùng", "Lấy biên bản, theo dõi cấp mã"] },
    { l: "Tìm khách mới", name: "Có 10 khách mới trong tháng", kind: "khach", target: 10, days: 30, s: ["Lập danh sách 30 HTX, vựa, công ty cần gọi", "Gọi giới thiệu, ghi vào mục Sales", "Gặp trực tiếp 5 đơn vị quan tâm nhất", "Gửi báo giá trong 2 ngày sau khi gặp"] },
    { l: "Thu tiền trong tháng", name: "Thu 100 triệu trong tháng", kind: "tien", target: 100, days: 30, s: ["Gọi lại các khách đã nhận báo giá", "Chốt hợp đồng, lịch thanh toán", "Nhắc thanh toán trước hạn 3 ngày", "Ghi số tiền đã thu vào mục Sales"] },
    { l: "Tổ chức sự kiện", name: "Hội thảo mã vùng trồng", kind: "viec", target: "", days: 30, s: ["Chốt chủ đề, ngày, khách mời", "Đặt hội trường, máy chiếu, nước uống", "Làm backdrop, standee, tài liệu phát tay", "Gọi mời và xác nhận khách tham dự", "Đón khách, lấy danh sách, chụp ảnh", "Gọi lại khách quan tâm trong 3 ngày sau sự kiện"] },
    { l: "Làm bộ tài liệu bán hàng", name: "Hoàn tất bộ tài liệu bán hàng", kind: "viec", target: "", days: 14, s: ["Viết nội dung giới thiệu dịch vụ, bảng giá", "Làm bản demo và mã QR mẫu", "In tài liệu, chuẩn bị vật dụng đi gặp khách", "Hướng dẫn cả đội cách dùng khi gặp khách"] },
    { l: "Tự viết", name: "", kind: "viec", target: "", days: 30, s: [] }];
  const MT = [
    { l: "Bài Fanpage", name: "Vùng trồng cần chuẩn bị giấy tờ gì để xin mã", ch: "Fanpage", aud: "Chủ vườn, HTX sầu riêng", cta: "Nhắn tin Fanpage để được hướng dẫn hồ sơ", s: ["Viết bài", "Chọn ảnh vườn thật", "Quản lý duyệt", "Đăng bài", "Trả lời bình luận, tin nhắn"] },
    { l: "Video ngắn", name: "Một ngày đi kiểm tra vùng trồng", ch: "TikTok, YouTube", aud: "Chủ vườn", cta: "Theo dõi kênh, để lại tên xã", s: ["Viết kịch bản 30 giây", "Quay tại vườn", "Dựng video, chèn chữ", "Quản lý duyệt", "Đăng video"] },
    { l: "Tin Zalo", name: "Nhắc lịch thu giấy tờ, mời HTX đăng ký", ch: "Zalo", aud: "Nhóm HTX, chủ vựa", cta: "Trả lời tin nhắn để đặt lịch", s: ["Soạn tin", "Quản lý duyệt", "Gửi nhóm", "Ghi lại ai trả lời"] },
    { l: "Sự kiện", name: "Gian giới thiệu FarmBase tại sự kiện", ch: "Sự kiện", aud: "HTX, công ty xuất khẩu", cta: "Để lại thông tin tại bàn đón khách", s: ["Đăng ký, chốt vị trí", "Chuẩn bị standee, tài liệu, mã QR", "Trực gian, giới thiệu", "Lấy danh sách khách quan tâm", "Gọi lại trong 3 ngày"] },
    { l: "Bài website", name: "Hỏi đáp về mã số vùng trồng", ch: "Website", aud: "HTX, doanh nghiệp tìm hiểu", cta: "Bấm Liên hệ trên website", s: ["Viết bài", "Quản lý duyệt", "Đăng website", "Chia sẻ lên Fanpage"] },
    { l: "Tự viết", name: "", ch: "Fanpage", aud: "", cta: "", s: [] }];
  const MS = ["Kế hoạch", "Đang làm", "Đã đăng, đang chạy", "Đã có kết quả"], CH = ["Fanpage", "Website", "Zalo", "TikTok, YouTube", "Sự kiện", "Quảng cáo", "Khác"];
  const lab = (L, k) => k === "plan" ? "Đổi lịch hẹn" : (L.find(x => x[0] === (k || "")) || [k, ""])[1];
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
  function oppApply(c, r, o) { // o: {today, at, by, note, nextOn, nextAct, amt: triệu đồng đã thu, part: còn thu tiếp}
    const m = SRES.find(x => x[0] === r); if (!m) throw new Error("Thiếu kết quả");
    const amt = Math.round((+o.amt || 0) * 10) / 10, pay = r === "paid"; if (pay && !(amt > 0)) throw new Error("Nhập số tiền đã thu");
    const from = c.stage || 0, to = r === "lost" ? from : Math.max(from, pay && o.part ? 3 : m[2]), end = r === "lost" || to === 4;
    if (!end && !(o.nextOn && o.nextOn >= o.today)) throw new Error("Cần ngày liên hệ lần tới");
    const h = { at: o.at, by: o.by || null, r, from, to }; if (o.note) h.n = mask(o.note).slice(0, 300); if (pay) h.amt = amt;
    return { ...(pay ? { paid: [...(c.paid || []), { on: o.today, amt }] } : {}), stage: to, lost: r === "lost", nextOn: end ? "" : o.nextOn, nextAct: end ? "" : mask(o.nextAct || "").slice(0, 200), hist: [...(c.hist || []), h].slice(-40) };
  }
  const paid = (c, a, b) => (c.paid || []).reduce((n, x) => n + ((!a || x.on >= a) && (!b || x.on <= b) ? +x.amt || 0 : 0), 0);
  const paidAll = (L, a, b) => Math.round(L.reduce((n, c) => n + paid(c, a, b), 0) * 10) / 10;
  // thói quen trễ của từng người: số ngày xong sau hạn ở giữa (trung vị) trong 60 ngày, cần từ 5 việc
  function lags(tasks, today) {
    const M = {}; tasks.forEach(t => { if (t.parent_id || t.status !== "done" || !t.done_at || !t.due_on) return; const d = vnDay(t.done_at); if (d < add(today, -60)) return; (M[t.assignee_id] = M[t.assignee_id] || []).push(diff(t.due_on, d)); });
    Object.keys(M).forEach(k => { const a = M[k].sort((x, y) => x - y); M[k] = a.length < 5 ? 0 : Math.max(0, a[a.length >> 1]); }); return M;
  }
  // dự kiến ngày xong một việc đang mở: có việc con đã xong thì theo tốc độ việc con, không thì hạn cộng thói quen trễ; không có hạn là chưa rõ
  function taskEta(t, subs, today, L) {
    const S = subs.filter(x => x.status !== "cancel"), dn = S.filter(x => x.status === "done").length, st = vnDay(t.confirmed_at || t.created_at || today);
    if (S.length > 1 && dn && dn < S.length) return { d: add(today, Math.ceil((S.length - dn) * Math.max(1, diff(st, today)) / dn)), by: "sub", dn, n: S.length };
    if (!t.due_on) return null;
    const lag = (L || {})[t.assignee_id] || 0, e = add(t.due_on, lag); return { d: e > today ? e : today, by: "due", lag, dn, n: S.length };
  }
  // tiến độ một việc lớn. d: {today, tasks, links: {mã việc: {goal}}, units, claims, days}
  function goal(g, d) {
    const T = d.tasks.filter(t => !t.parent_id && t.status !== "cancel" && ((d.links || {})[t.id] || {}).goal === g.id), L = d.lags || lags(d.tasks, d.today);
    const rows = T.map(t => ({ t, eta: live(t) ? taskEta(t, d.tasks.filter(x => x.parent_id === t.id), d.today, L) : null }));
    const from = g.from || d.today, el = Math.max(1, diff(from, d.today)), mx = (a, b) => a > b ? a : b;
    let have = 0, target = +g.target || 0, eta = null, why = "";
    const pace = () => { if (!(have > 0) || from > d.today) { why = "Chưa có kết quả nào để tính tốc độ"; return; } const n = Math.ceil((target - have) * el / have); if (n > 1500) { why = "Tốc độ hiện tại quá chậm"; return; } const e = add(d.today, n); eta = [e, e]; };
    if (g.kind === "ma") {
      const P = d.units.filter(u => !(g.units && g.units.length) || g.units.includes(u.id)); have = P.filter(u => u.s >= 5).length; target = target || P.length;
      const F = P.filter(u => u.s < 5).map(u => forecast(u.s, d.today, u.next, d.days)), i = target - have - 1;
      if (i >= F.length) why = "Chỉ có " + P.length + " mã, chưa đủ để đạt"; else if (i >= 0) eta = [0, 1].map(k => F.map(x => x[k]).sort()[i]);
    } else if (g.kind === "khach") { have = d.claims.filter(c => { const x = c.at ? vnDay(c.at) : c.from || ""; return x >= from && (!g.due || x <= g.due); }).length; if (have < target) pace();
    } else if (g.kind === "tien") { have = paidAll(d.claims, g.from, g.due); if (have < target) pace(); }
    else if (g.kind === "so") { have = +g.val || 0; if (have < target) pace(); }
    else {
      have = T.filter(t => t.status === "done").length; target = Math.max(target, T.length, T.length + (g.steps || []).filter(x => !T.some(t => d.links[t.id].step === x)).length); const no = rows.filter(r => live(r.t) && !r.eta).length, more = target - T.length;
      if (!T.length) why = ((g.steps || []).length ? "Chưa bước nào có người nhận" : "Chưa có việc nào gắn vào"); else if (no) why = no + " việc chưa có hạn"; else if (more > 0) why = "Còn " + more + " bước chưa có người nhận"; else if (have < target) { const e = rows.filter(r => r.eta).reduce((a, r) => mx(a, r.eta.d), d.today); eta = [e, e]; }
    }
    const ok = target > 0 && have >= target, pct = target > 0 ? Math.min(100, Math.floor(have / target * 100)) : 0;
    const st = ok ? "ok" : g.due && g.due < d.today ? "late" : !eta ? "unk" : !g.due || eta[1] <= g.due ? "on" : eta[0] > g.due ? "risk" : "may";
    // từng bước: việc đã nhận (nếu có) và ngày nên xong, chia đều từ hôm nay (hoặc ngày bắt đầu) đến hạn
    const N = (g.steps || []).length, a0 = from > d.today ? from : d.today, span = g.due && g.due > a0 ? diff(a0, g.due) : 0;
    const steps = (g.steps || []).map((x, i) => ({ t: x, row: rows.find(r => d.links[r.t.id].step === x) || null, by: add(a0, Math.round(span * (i + 1) / N)) }));
    return { have, target, pct, eta, why, st, rows, steps, other: rows.filter(r => !steps.some(s => s.row === r)) };
  }
  // kết quả một hoạt động marketing: khách và tiền ghi nguồn từ hoạt động đó
  function mktRes(id, claims) { const C = claims.filter(c => c.mkt === id); return { leads: C.length, won: C.filter(c => paid(c) > 0).length, money: paidAll(C) }; }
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
    (d.mkt || []).forEach(m => { if ((m.st || 0) >= 2) { if (inW(m.doneOn)) put(m.pid, m.doneOn, { k: "mkt", mk: m.id, t: m.name, u: "", sub: [] }); } else if (inW(m.on)) put(m.pid, m.on, { k: m.on < d.today ? "late" : "plan", mk: m.id, t: m.name, u: "", sub: [] }); });
    return out;
  }
  // mục hiện ở trang Công việc đơn vị ngoài việc giao tay: hẹn mã vùng trồng, hẹn khách, marketing, bước việc lớn chưa ai nhận.
  // [{src: ma|kh|mk|vl, id, d: ngày, name, act, pid, done, at, n: ghi chú}]. Mã đang theo hạn của một việc đang mở thì bỏ qua, vì việc đó đã hiện.
  function agenda(d) {
    const out = [], from = add(d.today, -30), put = x => out.push({ d: "", act: "", pid: null, done: false, ...x }), un = {};
    (d.units || []).forEach(u => { un[u.id] = short(u.name); if (u.job || u.s > 5 || (u.s === 5 && !u.next)) return; put({ src: "ma", id: u.id, d: u.next || "", name: un[u.id], act: u.next ? u.act || ST[u.s] : "Chưa có ngày: " + ST[u.s].toLowerCase(), pid: u.owner || null, wait: u.block === "quyet" }); });
    (d.logs || []).filter(l => l.kind === "report" && vnDay(l.at) >= from).forEach(l => put({ src: "ma", id: l.unit_id, d: vnDay(l.at), at: l.at, done: true, name: un[l.unit_id] || "Vùng trồng", act: l.to_stage > l.from_stage ? "xong " + ST[l.from_stage].toLowerCase() : lab(RES, l.result), n: mask(l.note || ""), pid: l.by }));
    (d.claims || []).forEach(c => { const name = mask(c.name).replace(/\s*\(số đã che\)/g, "").trim() || "Khách chưa có tên";
      if (oppOpen(c, d.today)) put({ src: "kh", id: c.id, d: c.nextOn || "", name, act: c.nextOn ? c.nextAct || "Liên hệ lại" : "Chưa hẹn lần tới", pid: d.pidOf(c.person) });
      (c.hist || []).filter(h => h.r !== "plan" && vnDay(h.at) >= from).forEach(h => put({ src: "kh", id: c.id, d: vnDay(h.at), at: h.at, done: true, name, act: lab(SRES, h.r), n: mask(h.n || ""), pid: h.by })); });
    (d.mkt || []).forEach(m => { const S = m.steps || [], k = S.filter(s => s.d).length, nx = S.find(s => !s.d), b = { src: "mk", id: m.id, name: mask(m.name), pid: m.pid };
      if ((m.st || 0) < 2) put({ ...b, d: m.on || "", act: (nx ? nx.t : "Đăng, ghi đã làm xong") + (S.length ? " (xong " + k + "/" + S.length + ")" : "") });
      else { if (m.doneOn && m.doneOn >= from) put({ ...b, d: m.doneOn, at: m.doneOn + "T05:00:00Z", done: true, act: "Đã đăng, đã làm" }); if (m.st === 2 && !m.reach && m.doneOn) put({ ...b, d: add(m.doneOn, 3), act: "Ghi kết quả: chi phí, số người tiếp cận" }); } });
    (d.goals || []).filter(g => !g.closed && !g.mau).forEach(g => goal(g, d).steps.forEach((s, i) => { if (!s.row) put({ src: "vl", id: g.id, i, d: s.by, name: g.name, act: s.t }); }));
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
        late: m.filter(t => live(t) && t.due_on && t.due_on < d.today).length + un.filter(u => u.next && u.next < d.today).length + mine.filter(c => c.nextOn && c.nextOn < d.today).length + (d.mkt || []).filter(x => x.pid === id && (x.st || 0) < 2 && x.on && x.on < d.today).length };
    });
  }
  const DH = { GT, MT, GK, MS, CH, paid, paidAll, lags, taskEta, goal, mktRes, ST, WAIT, DAYS, SLOW, RES, BLOCK, SS, SRES, SRC, lab, vnDay, add, diff, dm, monday, norm, short, mask, stageOf, forecast, idle, linkTasks, live, oppOpen, oppApply, week, agenda, people };
  if (typeof module !== "undefined" && module.exports) module.exports = DH; else root.DH = DH;
})(typeof window !== "undefined" ? window : globalThis);
