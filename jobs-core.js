// Logic dùng chung cho trang Công việc (viec.html) và Vùng đơn vị (index.html). Không phụ thuộc DOM.
// Quy tắc: vàng khi quá hạn 1 đến 4 ngày hoặc 4 ngày chưa báo cáo tiến độ; đỏ khi quá hạn hơn 4 ngày
// hoặc 8 ngày chưa báo cáo. Đỏ là trễ việc (giữ nguyên dù hoàn thành), chỉ quản lý đổi trạng thái.
(function (root) {
  const GROUPS = [["vung", "Vùng trồng"], ["sales", "Sales"], ["marketing", "Marketing"], ["khac", "Khác"]];
  const STATUS = [["new", "Chờ"], ["doing", "Đang làm"], ["done", "Hoàn thành"], ["cancel", "Đã hủy"]];
  const YELLOW_DAYS = 4, RED_DAYS = 4, REPORT_DAYS = 4, WAIT_DAYS = 2, DUE_EDIT_HOURS = 24, CANCEL_WARN = 3;
  const lab = (arr, k) => (arr.find(x => String(x[0]) === String(k)) || [k, k == null ? "" : String(k)])[1];
  const vnToday = (d) => new Date((d || new Date()).getTime() + 7 * 3600e3).toISOString().slice(0, 10);
  const addDays = (ymd, n) => { const d = new Date(ymd + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const dayDiff = (a, b) => Math.round((new Date(a + "T00:00:00Z") - new Date(b + "T00:00:00Z")) / 864e5);
  const dm = ymd => ymd ? ymd.slice(8, 10) + "/" + ymd.slice(5, 7) : "";
  const isOpen = t => t && (t.status === "new" || t.status === "doing");
  function state(t, now) {
    now = now || new Date();
    if (t.status === "done") return { k: t.late ? "donelate" : "done", label: t.late ? "Xong, trễ" : "Hoàn thành", why: "" };
    if (t.status === "cancel") return { k: "cancel", label: t.auto_cancel ? "Tự hủy" : "Đã hủy", why: t.auto_cancel ? "Chờ quá " + WAIT_DAYS + " ngày chưa chuyển sang đang làm" : "" };
    if (t.status === "new") {
      const left = WAIT_DAYS * 24 - (now - new Date(t.last_report_at || t.created_at || now)) / 36e5; // về Chờ: tính lại từ lúc chuyển
      if (left <= 0) return { k: "wait", label: "Chờ lâu", why: "Đã " + Math.floor(WAIT_DAYS - left / 24) + " ngày chưa nhận làm" }; // từ 2.1.0 không tự hủy nữa
      return { k: "wait", label: "Chờ", why: "Chưa chuyển sang đang làm" };
    }
    const td = vnToday(now), over = t.due_on ? dayDiff(td, t.due_on) : 0;
    const rep = t.status === "doing" ? (now - new Date(t.last_report_at || t.confirmed_at || now)) / 864e5 : 0;
    if (t.late || over > YELLOW_DAYS || rep >= REPORT_DAYS + RED_DAYS)
      return { k: "red", label: "Đỏ, trễ việc", why: over > YELLOW_DAYS ? "Quá hạn " + over + " ngày" : t.late ? "Đã chuyển đỏ" : Math.floor(rep) + " ngày chưa báo cáo tiến độ" };
    if (over > 0) return { k: "yellow", label: "Cảnh báo", why: "Quá hạn " + over + " ngày, còn " + (YELLOW_DAYS - over + 1) + " ngày trước khi chuyển đỏ" };
    if (rep >= REPORT_DAYS) return { k: "yellow", label: "Cảnh báo", why: Math.floor(rep) + " ngày chưa báo cáo tiến độ" };
    return { k: "ok", label: "Đang làm", why: t.due_on ? (over === 0 ? "Hạn hôm nay" : "Còn " + (-over) + " ngày") : "" };
  }
  // mẫu việc hay làm: r = kết quả cần đạt, s = việc con, g = nhóm
  const TPL = [
    { l: "Thu giấy tờ", t: "Thu CCCD, sổ đỏ các hộ còn thiếu", r: "Đủ CCCD, sổ đỏ của các hộ trong danh sách", g: "vung", s: ["Lập danh sách hộ còn thiếu", "Gọi hẹn từng hộ", "Chụp, tải lên FarmBase"] },
    { l: "Nộp hồ sơ", t: "Nộp hồ sơ mã vùng trồng", r: "Có giấy hẹn hoặc biên nhận", g: "vung", s: ["Xuất, kiểm tra hồ sơ", "In, dân ký đủ", "Nộp, chụp biên nhận"] },
    { l: "Đi kiểm tra vùng", t: "Đi cùng xã kiểm tra vùng trồng", r: "Có biên bản kiểm tra", g: "vung", s: ["Chốt ngày với xã", "Báo chủ vườn chuẩn bị", "Đi kiểm tra, chụp ảnh", "Lấy biên bản"] },
    { l: "Gặp khách", t: "Gặp khách, giới thiệu dịch vụ", r: "Biết khách cần gì, có ngày hẹn tiếp", g: "sales", s: ["Chuẩn bị tài liệu, mã QR mẫu", "Gặp, ghi nhu cầu", "Gửi báo giá trong 2 ngày"] },
    { l: "Viết bài", t: "Viết bài Fanpage", r: "Bài đã đăng, có đường dẫn", g: "marketing", s: ["Viết bài", "Chọn ảnh thật", "Quản lý duyệt", "Đăng bài"] },
    { l: "Chuẩn bị sự kiện", t: "Chuẩn bị sự kiện", r: "Đủ vật dụng, tài liệu trước 1 ngày", g: "khac", s: ["Chốt chương trình, khách mời", "In standee, tài liệu", "Kiểm tra vật dụng, thiết bị"] }];
  // chọn hạn nhanh: hôm nay, mai, thứ Sáu gần nhất, thứ Sáu tuần sau
  const dueQuick = today => { const w = new Date(today + "T00:00:00Z").getUTCDay(), f = (5 - w + 7) % 7, L = [[today, "Hôm nay"], [addDays(today, 1), "Mai"], [addDays(today, f), "Thứ Sáu"], [addDays(today, f + 7), "Thứ Sáu sau"]]; return L.filter((x, i) => !L.slice(0, i).some(y => y[0] === x[0])); };
  const locked = (t, mgr, now) => !mgr && isOpen(t) && state(t, now).k === "red";
  // người thực hiện sửa hạn được trong 24 giờ sau khi chuyển sang đang làm; quản lý luôn sửa được
  const canEditDue = (t, me, mgr, now) => !!mgr || !t || !t.confirmed_at || (t.assignee_id === me && ((now || new Date()) - new Date(t.confirmed_at)) / 36e5 < DUE_EDIT_HOURS);
  function stats(list, now) {
    const S = {};
    (list || []).filter(t => !t.parent_id).forEach(t => {
      const s = S[t.assignee_id] || (S[t.assignee_id] = { open: 0, yellow: 0, red: 0, done: 0, ontime: 0, late: 0, cancel: 0 });
      const st = state(t, now).k;
      if (st === "cancel") { if ((now || new Date()) - new Date(t.done_at || t.created_at || 0) < 30 * 864e5) s.cancel++; return; }
      if (isOpen(t)) { s.open++; if (st === "yellow") s.yellow++; if (st === "red") { s.red++; s.late++; } }
      else if (t.status === "done") { s.done++; if (t.late) s.late++; else s.ontime++; }
    });
    return S;
  }
  const FIELD = { title: "Làm gì", note: "Kết quả cần đạt", memo: "Ghi chú", grp: "Nhóm", fb_unit_id: "Vùng", fb_unit_name: "Tên vùng", assignee_id: "Người thực hiện", support_id: "Người hỗ trợ", start_on: "Ngày bắt đầu", due_on: "Hạn", status: "Trạng thái" };
  function diffText(d, pname) {
    const out = [];
    Object.keys(d || {}).forEach(k => {
      if (k === "fb_unit_id") return;
      const [a, b] = d[k];
      if (k === "late") { if (b) out.push("Chuyển đỏ, tính là trễ việc"); return; }
      const f = v => v == null || v === "" ? "trống" : k === "status" ? lab(STATUS, v) : k === "grp" ? lab(GROUPS, v) : /_on$/.test(k) ? dm(v) : (k === "assignee_id" || k === "support_id") ? (pname ? pname(v) : v) : String(v).length > 60 ? String(v).slice(0, 60) + "…" : String(v);
      out.push((FIELD[k] || k) + ": " + f(a) + " → " + f(b));
    });
    return out;
  }
  // Ngày trống trong 7 ngày tới (bỏ Chủ nhật): không có việc mở nào của người đó phủ ngày.
  // Việc phủ ngày d khi (chưa có ngày bắt đầu hoặc bắt đầu <= d) và hạn >= d; việc Chờ chưa có hạn tính là có việc.
  const GAP_DAYS = 7;
  function gapDays(tasks, pid, today, n) {
    const L = (tasks || []).filter(t => !t.parent_id && t.assignee_id === pid && isOpen(t)), out = [];
    for (let i = 0; i < (n || GAP_DAYS); i++) {
      const d = addDays(today, i); if (new Date(d + "T00:00:00Z").getUTCDay() === 0) continue;
      if (!L.some(t => (!t.start_on || t.start_on <= d) && (t.due_on ? t.due_on >= d : t.status === "new"))) out.push(d);
    }
    return out;
  }
  // Nhật ký 14 ngày: gom nhật ký theo ngày (giờ VN, mới nhất trước), trong ngày theo người (nhiều cập nhật trước).
  // hideOwn: bỏ nhật ký việc của owner (máy chủ đã lọc cho người khác; dùng khi owner xem như nhân viên).
  function feedDays(rows, today, n, hideOwn) {
    n = n || 14; const out = [], by = {};
    for (let i = 0; i < n; i++) { const d = addDays(today, -i), x = { d, n: 0, people: [] }; out.push(x); by[d] = x; }
    (rows || []).filter(l => !(hideOwn && l.own)).slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).forEach(l => {
      const x = by[vnToday(new Date(l.at))]; if (!x) return; x.n++;
      const k = l.by || ""; let p = x.people.find(q => q.by === k); if (!p) { p = { by: k, items: [], tasks: 0 }; x.people.push(p); }
      p.items.push(l); });
    out.forEach(x => { x.people.forEach(p => { p.tasks = new Set(p.items.map(l => l.task_id)).size; }); x.people.sort((a, b) => (b.items.length - a.items.length) || String(a.by).localeCompare(String(b.by))); });
    return out;
  }
  const FEED_KIND = { create: "Tạo việc", edit: "Sửa việc", status: "Đổi trạng thái", report: "Báo cáo tiến độ", sub: "Việc con", note: "Ghi chú" };
  const JC = { feedDays, FEED_KIND, TPL, dueQuick, GROUPS, STATUS, YELLOW_DAYS, RED_DAYS, REPORT_DAYS, WAIT_DAYS, DUE_EDIT_HOURS, CANCEL_WARN, canEditDue, lab, vnToday, addDays, dayDiff, dm, isOpen, state, locked, stats, diffText, gapDays, GAP_DAYS };
  if (typeof module !== "undefined" && module.exports) module.exports = JC; else root.JC = JC;
})(typeof window !== "undefined" ? window : globalThis);
