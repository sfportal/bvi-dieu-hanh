// Logic dùng chung cho trang Công việc (viec.html) và Vùng FarmBase (index.html). Không phụ thuộc DOM.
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
      if (left <= 0) return { k: "cancel", label: "Tự hủy", why: "Chờ quá " + WAIT_DAYS + " ngày chưa chuyển sang đang làm" };
      return { k: "wait", label: "Chờ", why: "Chưa chuyển sang đang làm, tự hủy sau " + (left >= 24 ? Math.ceil(left / 24) + " ngày" : Math.ceil(left) + " giờ") };
    }
    const td = vnToday(now), over = t.due_on ? dayDiff(td, t.due_on) : 0;
    const rep = t.status === "doing" ? (now - new Date(t.last_report_at || t.confirmed_at || now)) / 864e5 : 0;
    if (t.late || over > YELLOW_DAYS || rep >= REPORT_DAYS + RED_DAYS)
      return { k: "red", label: "Đỏ, trễ việc", why: over > YELLOW_DAYS ? "Quá hạn " + over + " ngày" : t.late ? "Đã chuyển đỏ" : Math.floor(rep) + " ngày chưa báo cáo tiến độ" };
    if (over > 0) return { k: "yellow", label: "Cảnh báo", why: "Quá hạn " + over + " ngày, còn " + (YELLOW_DAYS - over + 1) + " ngày trước khi chuyển đỏ" };
    if (rep >= REPORT_DAYS) return { k: "yellow", label: "Cảnh báo", why: Math.floor(rep) + " ngày chưa báo cáo tiến độ" };
    return { k: "ok", label: "Đang làm", why: t.due_on ? (over === 0 ? "Hạn hôm nay" : "Còn " + (-over) + " ngày") : "" };
  }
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
  const JC = { GROUPS, STATUS, YELLOW_DAYS, RED_DAYS, REPORT_DAYS, WAIT_DAYS, DUE_EDIT_HOURS, CANCEL_WARN, canEditDue, lab, vnToday, addDays, dayDiff, dm, isOpen, state, locked, stats, diffText, gapDays, GAP_DAYS };
  if (typeof module !== "undefined" && module.exports) module.exports = JC; else root.JC = JC;
})(typeof window !== "undefined" ? window : globalThis);
