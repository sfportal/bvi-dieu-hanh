// Logic trang thực địa (thuc-dia.html). Không phụ thuộc DOM, kiểm thử bằng node tools/thuc-dia-core.test.js
(function (root) {
  const TZ = "Asia/Ho_Chi_Minh";
  const KINDS = { start: "Bắt đầu ngày", checkin: "Check-in", note: "Ghi việc", out: "Check-out", end: "Kết thúc ngày" };
  const VISITS = [["moi", "Chào mới"], ["cham", "Chăm sóc"], ["khaosat", "Khảo sát vườn"], ["hoso", "Thu hồ sơ"], ["thutien", "Thu tiền"], ["khac", "Khác"]];
  const PKINDS = [["khach", "Khách hàng"], ["htx", "HTX"], ["daily", "Đại lý"], ["vuon", "Vườn"], ["khac", "Khác"]];
  const OUT_M = 300; // rời điểm quá 300 m thì tự check-out
  const RESULTS = [["done", "Xong"], ["partial", "Làm một phần"], ["fail", "Không làm được"]];
  const FLAGS = {
    old_photo: "Ảnh chọn từ thư viện, chụp trước đó",
    no_gps: "Không lấy được vị trí",
    low_acc: "Vị trí sai số lớn",
    far: "Xa địa điểm của việc",
    no_photo: "Thiếu ảnh",
    offline: "Gửi chậm (mất mạng)",
    late: "Check-in bổ sung sau",
  };
  const OLD_PHOTO_MS = 15 * 60e3; // ảnh cũ hơn 15 phút so với lúc ghi
  const LOW_ACC_M = 150;
  const LATE_DAYS = 2; // check-in bổ sung: chỉ cho hôm nay và hôm qua

  // ngày YYYY-MM-DD theo giờ Việt Nam
  function vnDay(d) {
    const t = new Date(+new Date(d) + 7 * 3600e3);
    return t.toISOString().slice(0, 10);
  }
  // khoảng thời gian [đầu ngày, đầu ngày sau) theo giờ VN, dạng ISO
  function dayRange(ymd) {
    const a = new Date(ymd + "T00:00:00+07:00");
    return [a.toISOString(), new Date(+a + 86400e3).toISOString()];
  }
  function hm(d) {
    const t = new Date(+new Date(d) + 7 * 3600e3);
    return t.toISOString().slice(11, 16);
  }
  function addDays(ymd, n) {
    const a = new Date(ymd + "T00:00:00Z");
    return new Date(+a + n * 86400e3).toISOString().slice(0, 10);
  }

  // khoảng cách mét giữa hai điểm
  function dist(aLat, aLng, bLat, bLng) {
    if ([aLat, aLng, bLat, bLng].some(v => v == null || v === "" || isNaN(+v))) return null;
    const r = Math.PI / 180, R = 6371000;
    const dLat = (bLat - aLat) * r, dLng = (bLng - aLng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(h)));
  }
  function fmtDist(m) {
    if (m == null) return "";
    return m < 1000 ? m + " m" : (m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", ",") + " km";
  }

  // đọc tọa độ từ chuỗi "10.77, 106.69" hoặc link Google Maps (@lat,lng hoặc q=lat,lng hoặc !3d..!4d..)
  function parseLatLng(s) {
    s = String(s || "").trim();
    if (!s) return null;
    let m = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ||
      s.match(/@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/) ||
      s.match(/[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i) ||
      s.match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const lat = +m[1], lng = +m[2];
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
    return { lat, lng };
  }

  // cờ cảnh báo cho một bản ghi trước khi gửi
  function clientFlags(o) {
    const f = [];
    if (o.kind === "checkin" || o.kind === "note" || o.kind === "start" || o.kind === "end") {
      if (!o.pos) f.push("no_gps");
      else if (o.pos.acc > LOW_ACC_M) f.push("low_acc");
    }
    if ((o.photoTimes || []).some(t => t && o.at - t > OLD_PHOTO_MS)) f.push("old_photo");
    return f;
  }

  // ghi vị trí đều mỗi 15 phút (cho phép sớm 30 giây); bỏ điểm sai số quá lớn
  const TRACK_MS = 15 * 60e3;
  function keepPoint(prev, p, gapMs = TRACK_MS) {
    if (!p || p.acc > 500) return false;
    if (!prev) return true;
    return p.at - prev.at >= gapMs - 30e3;
  }
  // địa chỉ gọn từ kết quả OpenStreetMap (Nominatim): bỏ "Việt Nam", mã bưu chính
  function shortAddr(j) {
    if (!j || !j.display_name) return "";
    return j.display_name.split(",").map(x => x.trim()).filter(x => x && x !== "Việt Nam" && !/^\d{5,6}$/.test(x)).slice(0, 5).join(", ");
  }
  // khóa lưu đệm địa chỉ: làm tròn 4 số lẻ (khoảng 11 m)
  const geoKey = (lat, lng) => (+lat).toFixed(4) + "," + (+lng).toFixed(4);

  // tổng quãng đường theo hành trình (bỏ bước nhảy vô lý > 150 km/h)
  function trackKm(pts) {
    let m = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], d = dist(a.lat, a.lng, b.lat, b.lng) || 0;
      const h = (new Date(b.at) - new Date(a.at)) / 3600e3;
      if (h > 0 && d / 1000 / h > 150) continue;
      m += d;
    }
    return Math.round(m / 100) / 10;
  }

  // đối chiếu một ngày của một người: việc được giao, bản ghi, hành trình -> tóm tắt và cảnh báo
  // track = null: người xem không được xem hành trình (chỉ owner) -> bỏ km và cảnh báo mất tín hiệu
  function review(tasks, logs, track) {
    const noTrack = track === null;
    tasks = tasks || []; logs = (logs || []).slice().sort((a, b) => new Date(a.at) - new Date(b.at)); track = track || [];
    const start = logs.find(l => l.kind === "start"), end = logs.slice().reverse().find(l => l.kind === "end");
    const checkins = logs.filter(l => l.kind === "checkin");
    const issues = [];
    const rows = tasks.map(t => {
      const cs = checkins.filter(c => c.task_id === t.id);
      const near = cs.filter(c => c.dist_m != null && c.dist_m <= (t.radius_m || 300));
      const st = t.status === "done" ? "done" : t.status === "skip" ? "skip" : cs.length ? "visited" : "missed";
      const r = { task: t, checkins: cs, state: st, ok: true, why: [] };
      if (!cs.length) { r.ok = false; r.why.push("Chưa check-in"); }
      else if (t.lat != null && !near.length) {
        r.ok = false; const best = Math.min(...cs.map(c => c.dist_m == null ? Infinity : c.dist_m));
        r.why.push(isFinite(best) ? "Check-in cách địa điểm " + fmtDist(best) : "Check-in không có vị trí");
      }
      if (t.need_photo && cs.length && !cs.some(c => (c.photos || []).length)) { r.ok = false; r.why.push("Thiếu ảnh"); }
      if (st === "skip") r.why.push("Báo không làm được");
      return r;
    });
    rows.filter(r => !r.ok).forEach(r => issues.push({ kind: "task", text: r.task.title + ": " + r.why.join(", ") }));
    checkins.forEach(c => {
      const fl = (c.flags || []).filter(f => f !== "offline");
      if (!(c.photos || []).length && !c.task_id) fl.push("no_photo");
      if (fl.length) issues.push({ kind: "log", id: c.id, text: hm(c.at) + " " + (c.place || "Check-in") + ": " + fl.map(f => FLAGS[f] || f).join(", ") });
    });
    if (logs.length && !start) issues.push({ kind: "day", text: "Không bấm Bắt đầu ngày, không có hành trình" });
    if (start && !end) issues.push({ kind: "day", text: "Chưa bấm Kết thúc ngày" });
    // khoảng trống hành trình > 60 phút trong lúc làm
    if (start && !noTrack) {
      const t0 = +new Date(start.at), t1 = end ? +new Date(end.at) : null;
      const ts = track.map(p => +new Date(p.at)).filter(t => t >= t0 && (t1 == null || t <= t1)).sort((a, b) => a - b);
      const seq = [t0, ...ts, ...(t1 ? [t1] : [])];
      let gap = 0;
      for (let i = 1; i < seq.length; i++) gap = Math.max(gap, seq[i] - seq[i - 1]);
      if (gap > 60 * 60e3) issues.push({ kind: "day", text: "Mất tín hiệu hành trình " + Math.round(gap / 60e3) + " phút (tắt màn hình hoặc tắt GPS)" });
    }
    return {
      start: start ? start.at : null, end: end ? end.at : null,
      checkins: checkins.length, notes: logs.filter(l => l.kind === "note").length,
      photos: logs.reduce((n, l) => n + (l.photos || []).length, 0),
      tasks: tasks.length, done: tasks.filter(t => t.status === "done").length,
      km: noTrack ? null : trackKm(track), points: track.length, rows, issues,
      route: rows.filter(r => r.task.seq != null).length, routeOk: rows.filter(r => r.task.seq != null && r.ok).length,
      stayMin: stays(logs).reduce((n, s) => n + s.min, 0), visits: VISITS.map(v => [v[0], checkins.filter(c => c.visit === v[0]).length]).filter(v => v[1]),
    };
  }

  // thời gian ở từng điểm: từ check-in đến check-out (hoặc bản ghi check-in, kết thúc ngày kế tiếp), tối đa 8 giờ
  function stays(logs) {
    const L = (logs || []).slice().sort((a, b) => new Date(a.at) - new Date(b.at)), out = [];
    L.forEach((c, i) => {
      if (c.kind !== "checkin") return;
      const nx = L.slice(i + 1).find(l => l.kind === "out" || l.kind === "checkin" || l.kind === "end");
      if (!nx) return;
      const min = Math.round((new Date(nx.at) - new Date(c.at)) / 60e3);
      if (min >= 0 && min <= 480) out.push({ log: c, min, closed: nx.kind === "out" });
    });
    return out;
  }
  // lần check-in đang mở (chưa check-out, chưa check-in nơi khác, chưa kết thúc ngày)
  function openVisit(logs) {
    const L = (logs || []).slice().sort((a, b) => new Date(a.at) - new Date(b.at));
    for (let i = L.length - 1; i >= 0; i--) {
      if (L[i].kind === "checkin") return L[i];
      if (L[i].kind === "out" || L[i].kind === "end") return null;
    }
    return null;
  }
  // điểm gần nhất trong danh bạ, trong bán kính max mét
  function nearPlaces(places, pos, max) {
    if (!pos) return [];
    return (places || []).filter(p => p.active !== false && p.lat != null)
      .map(p => ({ p, d: dist(pos.lat, pos.lng, p.lat, p.lng) })).filter(x => max == null || x.d <= max).sort((a, b) => a.d - b.d);
  }
  // báo cáo cuối ngày tự soạn từ các bản ghi
  function dayReport(logs, tasks, km) {
    const L = (logs || []).slice().sort((a, b) => new Date(a.at) - new Date(b.at)), T = tasks || [];
    const ci = L.filter(l => l.kind === "checkin"), st = stays(L), lab = (a, k) => (a.find(x => x[0] === k) || [k, ""])[1];
    const lines = [];
    lines.push("Check-in " + ci.length + " điểm" + (km != null ? ", đi khoảng " + String(km).replace(".", ",") + " km" : "") + ".");
    ci.forEach(c => {
      const s = st.find(x => x.log === c), t = c.task_id ? T.find(x => x.id === c.task_id) : null;
      lines.push("- " + hm(c.at) + " " + (c.place || (t && t.place) || (t && t.title) || "Không ghi tên điểm")
        + (c.visit ? " (" + lab(VISITS, c.visit) + ")" : "") + (s ? ", ở " + s.min + " phút" : "")
        + (c.result ? ": " + lab(RESULTS, c.result).toLowerCase() : "") + (c.note ? ". " + c.note.split("\n")[0].slice(0, 120) : ""));
    });
    const done = T.filter(t => t.status === "done").length;
    if (T.length) lines.push("Việc xong " + done + "/" + T.length + "." + (T.filter(t => t.status === "open").length ? " Chưa xong: " + T.filter(t => t.status === "open").map(t => t.title).slice(0, 5).join("; ") + "." : ""));
    const nx = L.filter(l => l.next_step);
    if (nx.length) lines.push("Hẹn tiếp: " + nx.map(l => l.next_step + (l.next_on ? " (" + l.next_on.slice(8, 10) + "/" + l.next_on.slice(5, 7) + ")" : "")).join("; ") + ".");
    return lines.join("\n");
  }

  // mã bản ghi trên máy
  function cid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  const API = { TZ, KINDS, VISITS, PKINDS, OUT_M, stays, openVisit, nearPlaces, dayReport, RESULTS, FLAGS, OLD_PHOTO_MS, LOW_ACC_M, LATE_DAYS, TRACK_MS, vnDay, dayRange, hm, addDays, dist, fmtDist, parseLatLng, clientFlags, keepPoint, shortAddr, geoKey, trackKm, review, cid };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FW = API;
})(typeof window !== "undefined" ? window : this);
