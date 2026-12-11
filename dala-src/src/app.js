import { api, DEMO } from './api.js';

/* ---------- tiện ích ---------- */
const STATUS = { chua: ['Chưa bắt đầu', 's-chua'], dang: ['Đang làm', 's-dang'], vuong: ['Vướng mắc', 's-vuong'], xong: ['Hoàn thành', 's-xong'] };
const PRIORITY = { cao: 'Cao', tb: 'Bình thường', thap: 'Thấp' };
const G_STATUS = { 'chua-moi': ['Chưa mời', 's-chua'], 'da-moi': ['Đã mời', 's-dang'], 'xac-nhan': ['Xác nhận dự', 's-xong'], 'tu-choi': ['Không dự', 's-vuong'] };
const G_GROUPS = ['Đại biểu, lãnh đạo', 'Doanh nghiệp, đối tác', 'Hợp tác xã', 'Người dân', 'Báo chí', 'Nội bộ'];
const telHref = (p) => 'tel:' + String(p || '').replace(/[^0-9+]/g, '');
const normPhone = (p) => String(p || '').replace(/[^0-9+ .]/g, '').trim();
const EV_STATUS = { 'chuan-bi': 'Đang chuẩn bị', 'dang-dien-ra': 'Đang diễn ra', 'da-xong': 'Đã kết thúc', huy: 'Đã hủy' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayVN = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const fmtDate = (iso, y) => { if (!iso) return ''; const [Y, M, D] = iso.slice(0, 10).split('-'); return y ? `${D}/${M}/${Y}` : `${D}/${M}`; };
const fmtTime = (ts) => ts ? new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(ts)) : '';
const pct = (t) => (t.status === 'xong' ? 100 : t.progress || 0);
const late = (t, today = todayVN()) => !!t.deadline && t.status !== 'xong' && t.deadline < today;
const clamp = (st, p) => (st === 'xong' ? 100 : Math.max(0, Math.min(100, Number.isFinite(p) ? p : 0)));
const me = () => localStorage.getItem('dala_ten') || '';
const sel = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(Array.isArray(l) ? l[0] : l)}</option>`).join('');
const nn = (v) => (v === '' || v == null ? null : v);
const app = document.getElementById('app');

/* ---------- dữ liệu ---------- */
let D = null; // {events, people, ep, tasks, tp}
async function load() {
  const [events, people, ep, tasks, tp, guests, media, bsec, bitem] = await Promise.all([
    api.all('dala_events', 'date.asc'), api.all('dala_people', 'name.asc'), api.all('dala_event_people', 'event_id.asc'),
    api.all('dala_tasks', 'sort.asc'), api.all('dala_task_people', 'task_id.asc'), api.all('dala_guests', 'sort.asc'), api.all('dala_media', 'created_at.desc'), api.all('dala_budget_sections', 'sort.asc'), api.all('dala_budget_items', 'sort.asc'),
  ]);
  const pmap = new Map(people.map((p) => [p.id, p]));
  tasks.forEach((t) => { t.people = []; });
  const tmap = new Map(tasks.map((t) => [t.id, t]));
  tp.forEach((r) => { const t = tmap.get(r.task_id), p = pmap.get(r.person_id); if (t && p) t.people.push(p); });
  tasks.forEach((t) => t.people.sort((a, b) => a.name.localeCompare(b.name, 'vi')));
  people.sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, 'vi') : a.kind === 'nhom' ? 1 : -1));
  guests.sort((a, b) => a.sort - b.sort || a.id - b.id);
  D = { events, people, ep, tasks, tp, guests, media, bsec, bitem, pmap, tmap };
}
function summarize(list, today = todayVN()) {
  const s = { total: list.length, chua: 0, dang: 0, vuong: 0, xong: 0, overdue: 0, unassigned: 0, avg: 0 };
  let sum = 0;
  for (const t of list) { s[t.status]++; sum += pct(t); if (late(t, today)) s.overdue++; if (!t.people.length) s.unassigned++; }
  s.avg = list.length ? Math.round(sum / list.length) : 0;
  return s;
}
const evTasks = (id) => D.tasks.filter((t) => t.event_id === id);
const evPeople = (id) => D.ep.filter((r) => r.event_id === id).map((r) => ({ ...D.pmap.get(r.person_id), role: r.role })).filter((p) => p.id)
  .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, 'vi') : a.kind === 'nhom' ? 1 : -1));

/* ---------- định tuyến ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
const link = (p, q) => { const s = q ? new URLSearchParams(Object.entries(q).filter(([, v]) => v !== '' && v != null)).toString() : ''; return '#/' + p + (s ? '?' + s : ''); };
let flashMsg = '';
const flash = (m) => { flashMsg = m; };
function go(hash, msg) { if (msg) flash(msg); if (location.hash === hash) render(); else location.hash = hash; }

/* ---------- khung trang ---------- */
function shell(active, body) {
  const n = me();
  return `<header class="top"><div class="wrap top-in">
    <a href="#/" class="brand"><img src="${import.meta.env.BASE_URL}/favicon.svg" alt="" width="26" height="26"> <span>Sự kiện DaLa</span></a>
    <nav><a href="#/" class="${active === 'su-kien' ? 'on' : ''}">Sự kiện</a><a href="#/viec-theo-nguoi" class="${active === 'viec' ? 'on' : ''}">Việc theo người</a><a href="#/nhan-su" class="${active === 'nhan-su' ? 'on' : ''}">Nhân sự</a></nav>
    <a class="me" href="#/ten">${n ? esc(n) : 'Đặt tên của bạn'}</a></div></header>
  <main class="wrap">${DEMO ? '<div class="flash" style="background:#fdf0dc;color:#8a5a00;border-color:#f0d9a8">Chế độ thử: dữ liệu chỉ lưu trên trình duyệt này.</div>' : ''}${flashMsg ? `<div class="flash" id="flash">${esc(flashMsg)}</div>` : ''}${body}</main>
  <footer class="wrap foot">Hỗ trợ: hotline BVI 0944 374 068 · admin@salefronts.com</footer>`;
}

function taskTable(list, { showEvent, showCategory } = {}) {
  const today = todayVN();
  const evName = (id) => D.events.find((e) => e.id === id)?.name || '';
  const rows = list.map((t) => {
    const l = late(t, today);
    const soon = !l && t.deadline && t.status !== 'xong' && daysBetween(today, t.deadline) <= 2;
    const sub = [showEvent && evName(t.event_id), showCategory && t.category].filter(Boolean).join(' · ');
    return `<tr class="${t.status === 'xong' ? 'done' : ''}">
      <td class="t"><a href="#/cong-viec/${t.id}">${esc(t.title)}</a>${t.priority === 'cao' ? ' <span class="badge p-cao">Ưu tiên</span>' : ''}${sub ? `<div class="small mut">${esc(sub)}</div>` : ''}</td>
      <td data-l="Phụ trách">${t.people.length ? t.people.map((p) => `<a class="chip" href="#/nhan-su/${p.id}">${esc(p.name)}</a>`).join('') : '<span class="chip none">Chưa phân công</span>'}</td>
      <td data-l="Hạn">${t.deadline ? `<span class="${l ? 'late' : soon ? 'soon' : ''}">${fmtDate(t.deadline)}${l ? ' · quá hạn' : ''}</span>` : '<span class="mut">Chưa có</span>'}${t.deadline_note ? `<div class="small mut">${esc(t.deadline_note)}</div>` : ''}</td>
      <td data-l="Tiến độ"><form class="quick" data-act="quick" data-id="${t.id}">
        <select name="status" data-auto aria-label="Trạng thái">${sel(STATUS, t.status)}</select>
        <input type="number" name="progress" min="0" max="100" step="10" value="${pct(t)}" aria-label="Phần trăm">%
        <button class="sm ghost">Lưu</button></form>
        <div class="bar" style="margin-top:6px"><i style="width:${pct(t)}%"></i></div></td>
      <td class="act"><a class="btn sm ghost" href="#/cong-viec/${t.id}?sua=1" title="Sửa">Sửa</a> <button class="sm danger" data-del-task="${t.id}" title="Xóa">Xóa</button></td></tr>`;
  }).join('');
  return `<table class="tasks"><thead><tr><th>Công việc</th><th style="width:20%">Người phụ trách</th><th style="width:11%">Hạn</th><th style="width:240px">Tiến độ</th><th style="width:110px"></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" class="mut">Không có công việc nào.</td></tr>'}</tbody></table>`;
}
const stat = (label, val, cls = '', href = '', extra = '') => `<${href ? `a href="${href}"` : 'div'} class="stat ${cls}"><span class="small mut">${label}</span><b>${val}</b>${extra}</${href ? 'a' : 'div'}>`;
const bar = (p) => `<div class="bar"><i style="width:${p}%"></i></div>`;
const peopleChecks = (eventId, checked = new Set()) => {
  const inEv = new Set(D.ep.filter((r) => r.event_id === eventId).map((r) => r.person_id));
  const a = D.people.filter((p) => inEv.has(p.id)), b = D.people.filter((p) => !inEv.has(p.id));
  const box = (p, m) => `<label class="${m ? 'mut' : ''}"><input type="checkbox" name="people" value="${p.id}"${checked.has(p.id) ? ' checked' : ''}> ${esc(p.name)}</label>`;
  return `<div class="checks">${a.map((p) => box(p)).join('')}${b.length ? '<span class="small mut">· Ngoài sự kiện:</span>' + b.map((p) => box(p, 1)).join('') : ''}</div>`;
};
const personFields = (p = {}) => `<div class="f2">
  <label>Họ tên *<input name="name" required value="${esc(p.name)}"></label>
  <label>Loại<select name="kind">${sel({ 'ca-nhan': 'Cá nhân', nhom: 'Nhóm, bộ phận' }, p.kind || 'ca-nhan')}</select></label>
  <label>Đơn vị, chức danh<input name="unit" value="${esc(p.unit)}"></label>
</div>
  <label>Ghi chú<textarea name="note">${esc(p.note)}</textarea></label>`;
const taskFields = (t, cats) => `<div class="f2">
  <label>Tên công việc *<input name="title" required value="${esc(t.title)}"></label>
  <label>Hạng mục<input name="category" list="cats" value="${esc(t.category)}" placeholder="Ví dụ: 3. Hậu cần và cơ sở vật chất"></label>
  <label>Hạn hoàn thành<input type="date" name="deadline" value="${esc(t.deadline)}"></label>
  <label>Ghi chú hạn<input name="deadline_note" value="${esc(t.deadline_note)}" placeholder="Trước sự kiện, xuyên suốt…"></label>
  <label>Mức ưu tiên<select name="priority">${sel(PRIORITY, t.priority || 'tb')}</select></label></div>
  <datalist id="cats">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
  <label>Yêu cầu, chi tiết<textarea name="detail">${esc(t.detail)}</textarea></label>`;

/* ---------- khách mời ---------- */
const guestFields = (g = {}, eventId) => `<div class="f2">
  <label>Họ tên *<input name="name" required value="${esc(g.name)}"></label>
  <label>Đơn vị công tác<input name="org" value="${esc(g.org)}"></label>
  <label>Số điện thoại<input name="phone" inputmode="tel" value="${esc(g.phone)}"></label>
  <label>Chức vụ<input name="title" value="${esc(g.title)}"></label>
  <label>Nhóm khách<input name="grp" list="grps" value="${esc(g.grp)}" placeholder="Đại biểu, doanh nghiệp…"></label>
  <label>Trạng thái mời<select name="status">${sel(G_STATUS, g.status || 'chua-moi')}</select></label>
  <label>Người phụ trách mời<select name="inviter_id"><option value="">— Chưa có —</option>${evPeople(eventId).map((p) => `<option value="${p.id}"${p.id === g.inviter_id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
  <label style="display:flex;align-items:center;gap:6px;margin-top:22px;color:var(--ink)"><input type="checkbox" name="party" value="1"${g.party ? ' checked' : ''}> Dự tiệc</label></div>
  <datalist id="grps">${[...new Set([...G_GROUPS, ...D.guests.map((x) => x.grp).filter(Boolean)])].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
  <label>Ghi chú<textarea name="note">${esc(g.note)}</textarea></label>`;

function guestTab(id, q) {
  const all = D.guests.filter((g) => g.event_id === id);
  const fS = q.get('gt') || '', fG = q.get('nhom') || '', fQ = (q.get('q') || '').trim().toLowerCase();
  const list = all.filter((g) => (!fS || (fS === 'tiec' ? g.party : fS === 'thieu-sdt' ? !g.phone : g.status === fS)) && (!fG || g.grp === fG)
    && (!fQ || [g.name, g.org, g.phone, g.title].join(' ').toLowerCase().includes(fQ)));
  const n = (f) => all.filter(f).length;
  const L = (o) => link(`su-kien/${id}`, { tab: 'khach', gt: fS, nhom: fG, q: fQ, ...o });
  const grps = [...new Set(all.map((g) => g.grp).filter(Boolean))];
  const rows = list.map((g, i) => `<tr><td class="hide-m">${i + 1}</td>
    <td class="t"><a href="#/khach-moi/${g.id}">${esc(g.name)}</a>${g.title ? `<div class="small mut">${esc(g.title)}</div>` : ''}</td>
    <td data-l="Đơn vị">${esc(g.org)}${g.grp ? `<div class="small mut">${esc(g.grp)}</div>` : ''}</td>
    <td data-l="Điện thoại">${g.phone ? `<a href="${telHref(g.phone)}">${esc(g.phone)}</a>` : '<span class="mut small">Chưa có</span>'}</td>
    <td data-l="Mời"><form class="quick" data-act="guest-quick" data-id="${g.id}"><select name="status" data-auto aria-label="Trạng thái mời">${sel(G_STATUS, g.status)}</select>
      <label class="small" style="display:flex;gap:4px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" name="party" value="1" data-auto${g.party ? ' checked' : ''}> Tiệc</label></form>
      ${g.inviter_id && D.pmap.get(g.inviter_id) ? `<div class="small mut">Mời: ${esc(D.pmap.get(g.inviter_id).name)}</div>` : ''}</td>
    <td class="act"><a class="btn sm ghost" href="#/khach-moi/${g.id}">Sửa</a> <button class="sm danger" data-del-guest="${g.id}">Xóa</button></td></tr>`).join('');
  return `<div class="stats">${stat('Tổng khách', all.length, '', L({ gt: '' }))}${stat('Chưa mời', n((g) => g.status === 'chua-moi'), '', L({ gt: 'chua-moi' }))}${stat('Đã mời', n((g) => g.status === 'da-moi'), '', L({ gt: 'da-moi' }))}
    ${stat('Xác nhận dự', n((g) => g.status === 'xac-nhan'), 'green', L({ gt: 'xac-nhan' }))}${stat('Không dự', n((g) => g.status === 'tu-choi'), 'amber', L({ gt: 'tu-choi' }))}${stat('Dự tiệc', n((g) => g.party), 'green', L({ gt: 'tiec' }))}${stat('Thiếu số điện thoại', n((g) => !g.phone), 'red', L({ gt: 'thieu-sdt' }))}</div>
    <form class="filters" data-act="gfilter" data-id="${id}">
      <select name="gt" aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option>${sel(G_STATUS, fS)}<option value="tiec"${fS === 'tiec' ? ' selected' : ''}>Dự tiệc</option><option value="thieu-sdt"${fS === 'thieu-sdt' ? ' selected' : ''}>Thiếu số điện thoại</option></select>
      ${grps.length ? `<select name="nhom" aria-label="Lọc nhóm"><option value="">Mọi nhóm</option>${grps.map((x) => `<option${x === fG ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}
      <input name="q" value="${esc(fQ)}" placeholder="Tìm tên, đơn vị, số…"><button class="sm">Lọc</button>
      ${fS || fG || fQ ? `<a class="small" href="#/su-kien/${id}?tab=khach">Bỏ lọc</a>` : ''}<span class="sp"></span>
      <button type="button" class="sm ghost" data-csv-guests="${id}">Tải danh sách (CSV)</button></form>
    <details class="add"${all.length ? '' : ' open'}><summary>+ Thêm khách mời</summary><form data-act="add-guest" data-id="${id}">${guestFields({}, id)}<button>Thêm khách</button></form></details>
    <details class="add"><summary>+ Dán nhiều khách từ Excel</summary><form data-act="paste-guests" data-id="${id}">
      <p class="small mut" style="margin-top:0">Chép các cột theo thứ tự <b>Họ tên · Đơn vị công tác · Số điện thoại</b> (có thể thêm Chức vụ · Nhóm) từ Excel rồi dán vào đây, mỗi khách một dòng. Không dùng Excel thì ngăn các cột bằng dấu chấm phẩy.</p>
      <textarea name="rows" style="min-height:120px" placeholder="Nguyễn Văn A; UBND xã Ea Knuếc; 0912 345 678"></textarea>
      <div class="row"><label style="margin:0">Trạng thái<select name="status">${sel(G_STATUS, 'da-moi')}</select></label><span class="sp"></span><button>Thêm vào danh sách</button></div></form></details>
    <table class="tasks"><thead><tr><th class="hide-m" style="width:40px">#</th><th>Họ tên</th><th>Đơn vị công tác</th><th style="width:140px">Điện thoại</th><th style="width:230px">Trạng thái mời</th><th style="width:110px"></th></tr></thead>
    <tbody>${rows || `<tr><td colspan="6" class="mut">${all.length ? 'Không có khách khớp bộ lọc.' : 'Chưa có khách mời.'}</td></tr>`}</tbody></table>
    <p class="small mut">Danh sách công khai: ai có link cũng xem được tên, đơn vị và số điện thoại.</p>`;
}

function vGuest(id) {
  const g = D.guests.find((x) => x.id === id);
  if (!g) return shell('su-kien', '<p>Không tìm thấy khách mời. <a href="#/">Về danh sách</a></p>');
  const ev = D.events.find((e) => e.id === g.event_id);
  return shell('su-kien', `<div class="small"><a href="#/su-kien/${g.event_id}?tab=khach">← Khách mời · ${esc(ev?.name)}</a></div>
    <div class="row"><h1 class="sp">${esc(g.name)}</h1><button class="sm danger" data-del-guest="${g.id}">Xóa khách</button></div>
    <div class="row" style="margin-bottom:12px"><span class="badge ${G_STATUS[g.status][1]}">${G_STATUS[g.status][0]}</span>${g.party ? '<span class="badge s-xong">Dự tiệc</span>' : ''}
      ${g.phone ? `<a href="${telHref(g.phone)}">📞 ${esc(g.phone)}</a>` : ''}</div>
    <form class="card" data-act="edit-guest" data-id="${g.id}">${guestFields(g, g.event_id)}<button>Lưu</button></form>`);
}

/* ---------- thư viện ảnh, video ---------- */
const MAX_MB = 50;
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
function uploadForm(eventId, taskId) {
  const tasks = evTasks(eventId);
  return `<details class="add"${taskId ? '' : ' open'}><summary>+ Tải ảnh, video lên</summary><form data-act="upload" data-id="${eventId}">
    <label>Chọn file (chọn được nhiều; ảnh tự thu nhỏ, video tối đa ${MAX_MB} MB/file)<input type="file" name="files" accept="image/*,video/*" multiple required></label>
    <div class="f2"><label>Thuộc công việc<select name="task_id"><option value="">— Ảnh chung của sự kiện —</option>${tasks.map((t) => `<option value="${t.id}"${t.id === taskId ? ' selected' : ''}>${esc(t.title)}</option>`).join('')}</select></label>
    <label>Mô tả ngắn<input name="caption" placeholder="Ví dụ: Khảo sát hội trường sáng 10/12"></label></div>
    <div class="row"><button>Tải lên</button><span class="small mut up-status"></span></div></form></details>`;
}
function mediaGrid(list, { showTask = true } = {}) {
  if (!list.length) return '<p class="mut">Chưa có ảnh, video nào.</p>';
  return `<div class="media">${list.map((m) => {
    const url = api.publicUrl(m.path); const t = m.task_id && D.tmap.get(m.task_id);
    return `<figure class="mcard">${m.kind === 'video' ? `<video src="${esc(url)}" controls preload="metadata" playsinline></video>` : `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(m.caption || m.name)}" loading="lazy"></a>`}
      <figcaption>${m.caption ? `<div>${esc(m.caption)}</div>` : ''}${showTask && t ? `<a class="small" href="#/cong-viec/${t.id}">${esc(t.title)}</a>` : ''}
      <div class="small mut">${fmtTime(m.created_at)}${m.uploader ? ' · ' + esc(m.uploader) : ''}${m.size ? ' · ' + fmtSize(m.size) : ''}</div>
      <div class="row" style="gap:6px;margin-top:4px"><a class="btn sm ghost" href="${esc(url)}" download="${esc(m.name || '')}" target="_blank" rel="noopener">Tải về</a><button class="sm danger" data-del-media="${m.id}">Xóa</button></div></figcaption></figure>`;
  }).join('')}</div>`;
}
function mediaTab(id, q) {
  const all = D.media.filter((m) => m.event_id === id);
  const k = q.get('loai') || '', tk = q.get('viec') || '';
  const list = all.filter((m) => (!k || m.kind === k) && (!tk || (tk === 'chung' ? !m.task_id : String(m.task_id) === tk)));
  const usedTasks = [...new Set(all.map((m) => m.task_id).filter(Boolean))].map((x) => D.tmap.get(x)).filter(Boolean);
  return `${uploadForm(id)}
    <form class="filters" data-act="mfilter" data-id="${id}">
      <select name="loai" aria-label="Loại"><option value="">Ảnh và video (${all.length})</option><option value="image"${k === 'image' ? ' selected' : ''}>Ảnh (${all.filter((m) => m.kind === 'image').length})</option><option value="video"${k === 'video' ? ' selected' : ''}>Video (${all.filter((m) => m.kind === 'video').length})</option></select>
      <select name="viec" aria-label="Công việc"><option value="">Mọi công việc</option><option value="chung"${tk === 'chung' ? ' selected' : ''}>Ảnh chung của sự kiện</option>${usedTasks.map((t) => `<option value="${t.id}"${String(t.id) === tk ? ' selected' : ''}>${esc(t.title)}</option>`).join('')}</select>
      <button class="sm">Lọc</button>${k || tk ? `<a class="small" href="#/su-kien/${id}?tab=thu-vien">Bỏ lọc</a>` : ''}</form>
    ${mediaGrid(list)}<p class="small mut">Thư viện công khai: ai có link cũng xem, tải về và xóa được.</p>`;
}
async function shrinkImage(file) {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || file.size < 1.5 * 1048576) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2560 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

/* ---------- dự trù kinh phí ---------- */
const money = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const numStr = (n) => (n == null || n === '' ? '' : String(n).replace('.', ','));
// "7.000.000", "7 000 000", "7tr", "1,5" → số
function parseNum(v, isQty) {
  let s = String(v ?? '').trim().toLowerCase().replace(/\s/g, '');
  if (!s) return null;
  let mul = 1;
  if (/(tr|triệu|trieu)$/.test(s)) { mul = 1e6; s = s.replace(/(tr|triệu|trieu)$/, ''); }
  else if (/(k|nghìn|nghin|ngàn)$/.test(s)) { mul = 1e3; s = s.replace(/(k|nghìn|nghin|ngàn)$/, ''); }
  if (isQty || mul > 1) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) && n >= 0 ? n * mul : NaN;
}
const itemTotal = (it) => (Number(it.qty) || 0) * (Number(it.price) || 0);
function budgetOf(eventId) {
  const secs = D.bsec.filter((s) => s.event_id === eventId).sort((a, b) => a.sort - b.sort || a.id - b.id);
  const out = secs.map((s) => {
    const items = D.bitem.filter((i) => i.section_id === s.id).sort((a, b) => a.sort - b.sort || a.id - b.id);
    return { ...s, items, total: items.reduce((x, i) => x + itemTotal(i), 0), actual: items.reduce((x, i) => x + (Number(i.actual) || 0), 0) };
  });
  return { secs: out, total: out.reduce((x, s) => x + s.total, 0), actual: out.reduce((x, s) => x + s.actual, 0), n: out.reduce((x, s) => x + s.items.length, 0) };
}
const itemFields = (it = {}, eventId) => `<div class="f2">
  <label>Hạng mục *<input name="name" required value="${esc(it.name)}" placeholder="Ví dụ: Thuê loa đài"></label>
  <label>Đơn vị tính<input name="unit" value="${esc(it.unit)}" placeholder="gói, phần, cái…"></label>
  <label>Số lượng<input name="qty" inputmode="decimal" value="${esc(numStr(it.qty ?? 1))}"></label>
  <label>Đơn giá (đồng)<input name="price" inputmode="numeric" value="${it.price != null ? esc(money(it.price)) : ''}" placeholder="Ví dụ: 350.000 hoặc 7tr"></label>
  <label>Thực chi (đồng, nếu đã chi)<input name="actual" inputmode="numeric" value="${it.actual != null ? esc(money(it.actual)) : ''}"></label>
  <label>Người phụ trách<select name="person_id"><option value="">— Chưa có —</option>${evPeople(eventId).map((p) => `<option value="${p.id}"${p.id === it.person_id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label></div>
  <label>Ghi chú<input name="note" value="${esc(it.note)}"></label>`;
function budgetTab(id, q) {
  const b = budgetOf(id); const editing = parseInt(q.get('sua') || '', 10) || 0; const editSec = parseInt(q.get('phan') || '', 10) || 0;
  const back = `#/su-kien/${id}?tab=kinh-phi`;
  const sections = b.secs.map((s, si) => {
    const rows = s.items.map((it, i) => it.id === editing
      ? `<tr><td colspan="7"><form data-act="edit-item" data-id="${it.id}" data-ev="${id}">${itemFields(it, id)}<div class="row"><button>Lưu</button><a class="small" href="${back}">Hủy</a></div></form></td></tr>`
      : `<tr><td class="hide-m">${si + 1}.${i + 1}</td>
        <td class="t">${esc(it.name)}${it.note ? `<div class="small mut">${esc(it.note)}</div>` : ''}${it.person_id && D.pmap.get(it.person_id) ? `<div class="small mut">Phụ trách: ${esc(D.pmap.get(it.person_id).name)}</div>` : ''}</td>
        <td data-l="Số lượng" class="num">${numStr(Number(it.qty))} ${esc(it.unit || '')}</td>
        <td data-l="Đơn giá" class="num">${money(it.price)}</td>
        <td data-l="Thành tiền" class="num"><b>${money(itemTotal(it))}</b></td>
        <td data-l="Thực chi" class="num">${it.actual != null ? money(it.actual) : '<span class="mut">—</span>'}</td>
        <td class="act"><a class="btn sm ghost" href="${back}&sua=${it.id}">Sửa</a> <button class="sm danger" data-del-item="${it.id}">Xóa</button></td></tr>`).join('');
    return `<div class="cat"><h3 class="sp">${si + 1}. ${esc(s.name)}</h3><span class="small">Cộng: <b>${money(s.total)} đ</b></span>
        <button class="sm ghost" data-sec-move="${s.id}" data-dir="-1"${si === 0 ? ' disabled' : ''} title="Đưa lên">↑</button><button class="sm ghost" data-sec-move="${s.id}" data-dir="1"${si === b.secs.length - 1 ? ' disabled' : ''} title="Đưa xuống">↓</button>
        <a class="btn sm ghost" href="${back}&phan=${s.id}">Đổi tên</a><button class="sm danger" data-del-sec="${s.id}">Xóa phần</button></div>
      ${editSec === s.id ? `<form class="filters" data-act="rename-sec" data-id="${s.id}"><input name="name" required value="${esc(s.name)}" style="flex:1"><button class="sm">Lưu tên</button><a class="small" href="${back}">Hủy</a></form>` : ''}
      <table class="tasks"><thead><tr><th class="hide-m" style="width:50px">#</th><th>Hạng mục</th><th class="num" style="width:120px">Số lượng</th><th class="num" style="width:120px">Đơn giá</th><th class="num" style="width:130px">Thành tiền</th><th class="num" style="width:120px">Thực chi</th><th style="width:110px"></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" class="mut">Chưa có hạng mục.</td></tr>'}
      <tr class="sum"><td class="hide-m"></td><td colspan="3"><b>Cộng ${esc(s.name)}</b></td><td class="num"><b>${money(s.total)}</b></td><td class="num">${s.actual ? money(s.actual) : ''}</td><td></td></tr></tbody></table>
      <details class="add"><summary>+ Thêm hạng mục vào "${esc(s.name)}"</summary><form data-act="add-item" data-id="${s.id}" data-ev="${id}">${itemFields({}, id)}<button>Thêm hạng mục</button></form></details>`;
  }).join('');
  return `<div class="stats">${stat('Tổng dự trù', money(b.total) + ' đ', 'green')}${stat('Đã chi', money(b.actual) + ' đ')}${stat('Còn lại so với dự trù', money(b.total - b.actual) + ' đ', b.actual > b.total ? 'red' : '')}${stat('Số hạng mục', b.n)}</div>
    <div class="row"><span class="small mut sp">Thành tiền = số lượng × đơn giá. Nhập tiền có thể gõ 350.000, 350k hoặc 7tr.</span><button type="button" class="sm ghost" data-csv-budget="${id}">Tải bảng kinh phí (CSV)</button></div>
    ${sections || '<p class="mut">Chưa có phần nào. Tạo phần đầu tiên bên dưới, ví dụ "Hậu cần, thiết bị".</p>'}
    <form class="filters card" data-act="add-sec" data-id="${id}" style="margin-top:18px"><b>+ Thêm phần mới</b><input name="name" required placeholder="Ví dụ: Truyền thông, in ấn" style="flex:1;min-width:180px"><button class="sm">Thêm phần</button></form>
    ${b.secs.length ? `<div class="card" style="margin-top:14px"><div class="row"><b class="sp">TỔNG CỘNG DỰ TRÙ</b><b style="font-size:20px;color:var(--g)">${money(b.total)} đồng</b></div>
      ${b.secs.map((s, i) => `<div class="row small"><span class="sp">${i + 1}. ${esc(s.name)}</span><span>${money(s.total)} đ</span></div>`).join('')}</div>` : ''}`;
}

/* ---------- các trang ---------- */
function vHome() {
  const today = todayVN();
  const evs = [...D.events].sort((a, b) => (['da-xong', 'huy'].includes(a.status) - ['da-xong', 'huy'].includes(b.status)) || String(a.date || '9').localeCompare(String(b.date || '9')));
  const active = new Set(D.events.filter((e) => !['da-xong', 'huy'].includes(e.status)).map((e) => e.id));
  const urgent = D.tasks.filter((t) => active.has(t.event_id) && t.status !== 'xong' && t.deadline && t.deadline <= addDays(today, 3)).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const cards = evs.map((e) => {
    const s = summarize(evTasks(e.id)); const left = e.date ? daysBetween(today, e.date) : null;
    return `<a class="card" href="#/su-kien/${e.id}" style="text-decoration:none;color:inherit">
      <div class="row"><span class="badge s-dang">${EV_STATUS[e.status]}</span><span class="sp"></span>${left !== null && left >= 0 && e.status === 'chuan-bi' ? `<span class="small ${left <= 7 ? 'soon' : ''}">${left === 0 ? 'Hôm nay' : `Còn ${left} ngày`}</span>` : ''}</div>
      <h3 style="margin:8px 0 2px;font-size:17px">${esc(e.name)}</h3>
      <div class="small mut">${e.date ? fmtDate(e.date, 1) : 'Chưa chốt ngày'}${e.time_note ? ' · ' + esc(e.time_note) : ''} · ${D.ep.filter((r) => r.event_id === e.id).length} nhân sự</div>
      <div class="row small" style="margin:12px 0 6px"><span>${s.xong}/${s.total} việc hoàn thành</span><span class="sp"></span><b>${s.avg}%</b></div>${bar(s.avg)}
      <div class="row small" style="margin-top:10px;gap:14px">${s.overdue ? `<span class="late">${s.overdue} quá hạn</span>` : ''}${s.vuong ? `<span class="soon">${s.vuong} vướng mắc</span>` : ''}${s.unassigned ? `<span class="mut">${s.unassigned} chưa phân công</span>` : ''}</div></a>`;
  }).join('');
  return shell('su-kien', `<h1>Sự kiện</h1><div class="mut">Hôm nay ${fmtDate(today, 1)}</div>
    <div class="grid" style="margin-top:14px">${cards || '<p class="mut">Chưa có sự kiện nào.</p>'}</div>
    <details class="add"><summary>+ Tạo sự kiện mới</summary><form data-act="add-event">
      <div class="f2"><label>Tên sự kiện *<input name="name" required></label><label>Ngày tổ chức<input type="date" name="date"></label>
      <label>Thời gian<input name="time_note" placeholder="Buổi chiều, 14h00–17h00"></label><label>Liên hệ<input name="contact" value="Hotline BVI 0944 374 068 · admin@salefronts.com"></label></div>
      <label>Địa điểm (mỗi dòng một địa điểm)<textarea name="locations"></textarea></label><label>Mô tả<textarea name="description"></textarea></label>
      <button>Tạo sự kiện</button></form></details>
    <h2>Cần làm gấp (quá hạn và đến hạn trong 3 ngày)</h2>${taskTable(urgent, { showEvent: 1, showCategory: 1 })}`);
}

function vEvent(id, q) {
  const ev = D.events.find((e) => e.id === id);
  if (!ev) return shell('su-kien', '<p>Không tìm thấy sự kiện. <a href="#/">Về danh sách</a></p>');
  const today = todayVN(), tab = q.get('tab') || 'viec';
  const fP = parseInt(q.get('nguoi') || '', 10) || 0, fS = q.get('tt') || '', fQ = (q.get('q') || '').trim().toLowerCase();
  const tasks = evTasks(id), s = summarize(tasks), people = evPeople(id);
  const cats = [...new Set(tasks.map((t) => t.category))];
  const L = (o) => link(`su-kien/${id}`, { tab: 'viec', nguoi: fP || '', tt: fS, q: fQ, ...o });
  const left = ev.date ? daysBetween(today, ev.date) : null;
  const per = people.map((p) => { const mine = tasks.filter((t) => t.people.some((x) => x.id === p.id)); return { ...p, ...summarize(mine) }; });
  let body = '';
  if (tab === 'viec') {
    const shown = tasks.filter((t) => (!fP || (fP === -1 ? !t.people.length : t.people.some((p) => p.id === fP))) && (!fS || (fS === 'qua-han' ? late(t, today) : t.status === fS)) && (!fQ || (t.title + ' ' + (t.detail || '')).toLowerCase().includes(fQ)));
    const groups = cats.map((c) => ({ c, all: tasks.filter((t) => t.category === c), list: shown.filter((t) => t.category === c) })).filter((g) => g.list.length);
    body = `<form class="filters" data-act="filter" data-id="${id}">
      <select name="nguoi" aria-label="Lọc theo người"><option value="">Tất cả nhân sự</option><option value="-1"${fP === -1 ? ' selected' : ''}>Chưa phân công</option>${people.map((p) => `<option value="${p.id}"${fP === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <select name="tt" aria-label="Lọc theo trạng thái"><option value="">Mọi trạng thái</option>${sel(STATUS, fS)}<option value="qua-han"${fS === 'qua-han' ? ' selected' : ''}>Quá hạn</option></select>
      <input name="q" value="${esc(fQ)}" placeholder="Tìm công việc…"><button class="sm">Lọc</button>
      ${fP || fS || fQ ? `<a class="small" href="#/su-kien/${id}">Bỏ lọc</a>` : ''}<span class="sp"></span><span class="small mut">${shown.length}/${tasks.length} việc</span></form>
      <details class="add"><summary>+ Thêm công việc</summary><form data-act="add-task" data-id="${id}">${taskFields({}, cats)}
        <div class="small mut">Người phụ trách</div>${peopleChecks(id)}<button>Thêm công việc</button></form></details>
      ${groups.map((g) => { const gs = summarize(g.all); return `<div class="cat"><h3>${esc(g.c)}</h3>${bar(gs.avg)}<span class="small mut">${gs.xong}/${gs.total} xong · ${gs.avg}%</span></div>${taskTable(g.list)}`; }).join('') || '<p class="mut">Không có công việc khớp bộ lọc.</p>'}`;
  } else if (tab === 'nhan-su') {
    const others = D.people.filter((p) => !people.some((x) => x.id === p.id));
    body = `<p class="mut small">Người tham gia sự kiện và vai trò. Người được giao việc tự có trong danh sách. Sửa họ tên, số điện thoại ở trang của từng người.</p>
      <table class="tasks"><thead><tr><th>Nhân sự</th><th>Vai trò trong sự kiện</th><th style="width:160px">Công việc</th><th style="width:150px"></th></tr></thead><tbody>
      ${per.map((p) => `<tr><td class="t"><a href="#/nhan-su/${p.id}">${esc(p.name)}</a>${p.kind === 'nhom' ? ' <span class="badge s-chua">Nhóm</span>' : ''}<div class="small mut">${esc(p.unit || '')}</div></td>
        <td data-l="Vai trò"><form class="quick" data-act="role" data-id="${id}" data-pid="${p.id}"><input name="role" value="${esc(p.role)}" style="flex:1;min-width:120px" placeholder="Ví dụ: Lễ tân" aria-label="Vai trò"><button class="sm ghost">Lưu</button></form></td>
        <td data-l="Công việc"><a href="${L({ nguoi: p.id, tt: '' })}">${p.xong}/${p.total} xong</a>${p.overdue ? `<span class="late small"> · ${p.overdue} quá hạn</span>` : ''}<div style="margin-top:5px">${bar(p.avg)}</div></td>
        <td class="act"><a class="btn sm ghost" href="#/nhan-su/${p.id}?sua=1">Sửa</a> <button class="sm danger" data-rm-person="${p.id}" data-ev="${id}">Bỏ ra</button></td></tr>`).join('') || '<tr><td colspan="4" class="mut">Chưa có nhân sự.</td></tr>'}
      </tbody></table>
      <details class="add"${people.length ? '' : ' open'}><summary>+ Thêm nhân sự vào sự kiện</summary><form data-act="add-ep" data-id="${id}">
        <div class="f2"><label>Chọn người có sẵn<select name="person_id"><option value="">— Hoặc nhập người mới bên dưới —</option>${others.map((p) => `<option value="${p.id}">${esc(p.name)}${p.unit ? ` (${esc(p.unit)})` : ''}</option>`).join('')}</select></label>
        <label>Vai trò trong sự kiện<input name="role" placeholder="Ví dụ: Lễ tân, check-in"></label></div>
        <div class="small mut" style="margin:4px 0 8px">Người mới</div>
        <div class="f2"><label>Họ tên<input name="new_name"></label><label>Loại<select name="kind">${sel({ 'ca-nhan': 'Cá nhân', nhom: 'Nhóm, bộ phận' }, 'ca-nhan')}</select></label>
        <label>Đơn vị, chức danh<input name="unit"></label></div>
        <button>Thêm vào sự kiện</button></form></details>`;
  } else if (tab === 'kinh-phi') {
    body = budgetTab(id, q);
  } else if (tab === 'thu-vien') {
    body = mediaTab(id, q);
  } else if (tab === 'khach') {
    body = guestTab(id, q);
  } else if (tab === 'tien-do') {
    const open = tasks.filter((t) => t.status !== 'xong');
    const buckets = [['Quá hạn', open.filter((t) => late(t, today))], ['Hôm nay', open.filter((t) => t.deadline === today)],
      ['Từ ngày mai đến trước ngày sự kiện', open.filter((t) => t.deadline && t.deadline > today && (!ev.date || t.deadline < ev.date))],
      ['Ngày sự kiện và sau đó', open.filter((t) => t.deadline && t.deadline > today && ev.date && t.deadline >= ev.date)], ['Chưa có hạn', open.filter((t) => !t.deadline)]].filter((b) => b[1].length);
    const row = (name, g, href) => `<div class="pbar-row">${href ? `<a class="small" href="${href}">${esc(name)}</a>` : `<span class="small">${esc(name)}</span>`}${bar(g.avg)}<span class="small"><b>${g.avg}%</b> · ${g.xong}/${g.total}${g.overdue ? `<span class="late"> · ${g.overdue}!</span>` : ''}</span></div>`;
    body = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr))">
      <div class="card"><h3>Theo hạng mục</h3>${cats.map((c) => row(c, summarize(tasks.filter((t) => t.category === c)))).join('')}</div>
      <div class="card"><h3>Theo nhân sự</h3>${per.filter((p) => p.total).sort((a, b) => b.overdue - a.overdue || a.avg - b.avg).map((p) => row(p.name, p, L({ nguoi: p.id, tt: '' }))).join('')}</div></div>
      <h2>Theo hạn hoàn thành</h2>${buckets.map(([k, l]) => `<h3 style="margin-top:18px">${k} (${l.length})</h3>${taskTable(l, { showCategory: 1 })}`).join('')}
      ${s.total && s.xong === s.total ? '<p class="card">Tất cả công việc đã hoàn thành.</p>' : ''}`;
  } else {
    body = `<form class="card" style="margin-top:12px" data-act="edit-event" data-id="${id}"><div class="f2">
      <label>Tên sự kiện *<input name="name" required value="${esc(ev.name)}"></label><label>Ngày tổ chức<input type="date" name="date" value="${esc(ev.date)}"></label>
      <label>Thời gian<input name="time_note" value="${esc(ev.time_note)}"></label><label>Trạng thái<select name="status">${sel(EV_STATUS, ev.status)}</select></label></div>
      <label>Địa điểm (mỗi dòng một địa điểm)<textarea name="locations">${esc(ev.locations)}</textarea></label><label>Mô tả<textarea name="description">${esc(ev.description)}</textarea></label>
      <label>Liên hệ<input name="contact" value="${esc(ev.contact)}"></label><button>Lưu thông tin</button></form>
      <details class="add" style="border-color:#e6b0aa"><summary style="color:var(--red)">Xóa sự kiện</summary><form data-act="del-event" data-id="${id}">
        <p class="small">Xóa sự kiện sẽ xóa toàn bộ công việc, nhật ký, khách mời, kinh phí, ảnh và video của sự kiện (danh bạ nhân sự vẫn giữ). Không thể hoàn tác. Gõ đúng tên sự kiện để xác nhận:</p>
        <label><input name="confirm" placeholder="${esc(ev.name)}"></label><button class="danger">Xóa vĩnh viễn</button></form></details>`;
  }
  const T = (k, l) => `<a href="#/su-kien/${id}?tab=${k}" class="${tab === k ? 'on' : ''}">${l}</a>`;
  return shell('su-kien', `<div class="small"><a href="#/">← Danh sách sự kiện</a></div>
    <div class="row" style="align-items:flex-start;margin-top:6px"><div class="sp"><h1>${esc(ev.name)}</h1>
      <div class="mut">${ev.date ? fmtDate(ev.date, 1) : 'Chưa chốt ngày'}${ev.time_note ? ' · ' + esc(ev.time_note) : ''}${left !== null && ev.status === 'chuan-bi' && left >= 0 ? ` · <b class="${left <= 7 ? 'soon' : ''}">${left === 0 ? 'Diễn ra hôm nay' : `Còn ${left} ngày`}</b>` : ''}</div>
      ${ev.locations ? `<div class="small mut" style="margin-top:4px">📍 ${esc(ev.locations.split('\n').join(' · '))}</div>` : ''}</div>
      <button class="sm ghost" data-csv="${id}">Tải danh sách việc (CSV)</button></div>
    <div class="stats">${stat('Tiến độ chung', s.avg + '%', 'green', '', bar(s.avg))}${stat('Tổng công việc', s.total, '', L({ tt: '', nguoi: '' }))}${stat('Hoàn thành', s.xong, 'green', L({ tt: 'xong' }))}
      ${stat('Đang làm', s.dang, '', L({ tt: 'dang' }))}${stat('Vướng mắc', s.vuong, 'amber', L({ tt: 'vuong' }))}${stat('Quá hạn', s.overdue, 'red', L({ tt: 'qua-han' }))}${stat('Chưa phân công', s.unassigned, '', L({ nguoi: -1, tt: '' }))}</div>
    <div class="tabs">${T('viec', 'Công việc')}${T('nhan-su', `Nhân sự (${people.length})`)}${T('khach', `Khách mời (${D.guests.filter((g) => g.event_id === id).length})`)}${T('thu-vien', `Thư viện (${D.media.filter((m) => m.event_id === id).length})`)}${T('kinh-phi', 'Kinh phí')}${T('tien-do', 'Tiến độ')}${T('thong-tin', 'Thông tin sự kiện')}</div>${body}
    ${me() ? '' : '<p class="small mut" style="margin-top:20px">Mẹo: <a href="#/ten">đặt tên của bạn</a> để nhật ký tiến độ ghi rõ ai cập nhật.</p>'}`);
}

async function vTask(id, q) {
  const t = D.tmap.get(id);
  if (!t) return shell('su-kien', '<p>Không tìm thấy công việc. <a href="#/">Về danh sách</a></p>');
  const ev = D.events.find((e) => e.id === t.event_id);
  const logs = (await api.where('dala_task_logs', { task_id: id }, 'at.desc')).sort((a, b) => String(b.at).localeCompare(String(a.at)) || b.id - a.id);
  const cats = [...new Set(evTasks(t.event_id).map((x) => x.category))];
  const l = late(t), p = pct(t);
  return shell('su-kien', `<div class="small"><a href="#/su-kien/${t.event_id}">← ${esc(ev?.name)}</a> · ${esc(t.category)}</div>
    <h1>${esc(t.title)}</h1>
    <div class="row" style="margin-bottom:6px"><span class="badge ${STATUS[t.status][1]}">${STATUS[t.status][0]}</span>${t.priority === 'cao' ? '<span class="badge p-cao">Ưu tiên cao</span>' : ''}
      <span class="${l ? 'late' : ''}">Hạn: ${t.deadline ? fmtDate(t.deadline, 1) : 'chưa có'}${t.deadline_note ? ` (${esc(t.deadline_note)})` : ''}${l ? ' · quá hạn' : ''}</span></div>
    <div class="row" style="margin-bottom:10px">${t.people.length ? t.people.map((x) => `<a class="chip" href="#/nhan-su/${x.id}">${esc(x.name)}</a>`).join('') : '<span class="chip none">Chưa phân công</span>'}</div>
    ${t.detail ? `<p style="white-space:pre-line;margin-top:0">${esc(t.detail)}</p>` : ''}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));align-items:start">
      <div class="card"><h3>Cập nhật tiến độ</h3><div class="row small"><span>Hiện tại</span><span class="sp"></span><b>${p}%</b></div><div style="margin:4px 0 14px">${bar(p)}</div>
        <form data-act="log" data-id="${id}"><div class="f2" style="grid-template-columns:1fr 1fr">
          <label>Trạng thái<select name="status">${sel(STATUS, t.status)}</select></label><label>Tiến độ (%)<input type="number" name="progress" min="0" max="100" step="5" value="${p}"></label></div>
          <label>Ghi chú (đã làm gì, vướng gì, cần ai hỗ trợ)<textarea name="note"></textarea></label><button>Ghi nhận</button></form>
        <h3 style="margin-top:22px">Nhật ký</h3>${logs.map((g) => `<div class="log"><div class="small mut">${fmtTime(g.at)}${g.author ? ' · ' + esc(g.author) : ''}</div>
          ${g.status ? `<div class="small"><span class="badge ${STATUS[g.status]?.[1] || ''}">${STATUS[g.status]?.[0] || ''}</span> ${g.progress ?? ''}%</div>` : ''}${g.note ? `<div style="white-space:pre-line">${esc(g.note)}</div>` : ''}</div>`).join('') || '<p class="mut small">Chưa có.</p>'}</div>
      <div class="card" id="sua"><h3>Sửa công việc và phân công</h3><form data-act="edit-task" data-id="${id}">${taskFields(t, cats)}
        <div class="small mut">Người phụ trách</div>${peopleChecks(t.event_id, new Set(t.people.map((x) => x.id)))}<button>Lưu thay đổi</button></form>
        <button class="danger sm" style="margin-top:16px" data-del-task="${id}">Xóa công việc</button></div></div>
    <h2>Ảnh, video của việc này</h2>${uploadForm(t.event_id, id)}${mediaGrid(D.media.filter((m) => m.task_id === id), { showTask: false })}`);
}

function vPeople() {
  const today = todayVN();
  const rows = D.people.map((p) => {
    const mine = D.tasks.filter((t) => t.people.some((x) => x.id === p.id));
    const s = summarize(mine, today); const nEv = D.ep.filter((r) => r.person_id === p.id).length;
    return `<tr><td class="t"><a href="#/nhan-su/${p.id}">${esc(p.name)}</a>${p.kind === 'nhom' ? ' <span class="badge s-chua">Nhóm</span>' : ''}</td>
      <td data-l="Vai trò" class="small">${esc(p.unit)}</td>
      <td data-l="Sự kiện">${nEv}</td><td data-l="Công việc">${s.xong}/${s.total} xong${s.overdue ? `<span class="late small"> · ${s.overdue} quá hạn</span>` : ''}</td>
      <td class="act"><a class="btn sm ghost" href="#/nhan-su/${p.id}?sua=1">Sửa</a> <button class="sm danger" data-del-person="${p.id}">Xóa</button></td></tr>`;
  }).join('');
  return shell('nhan-su', `<h1>Nhân sự</h1><p class="mut">Danh bạ dùng chung cho mọi sự kiện. Bấm tên để xem toàn bộ việc của người đó. Trang công khai nên không ghi số điện thoại, email.</p>
    <details class="add"><summary>+ Thêm nhân sự</summary><form data-act="add-person">${personFields()}<button>Thêm</button></form></details>
    <table class="tasks"><thead><tr><th>Họ tên</th><th>Đơn vị, vai trò</th><th style="width:80px">Sự kiện</th><th style="width:150px">Công việc</th><th style="width:130px"></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="6" class="mut">Chưa có nhân sự.</td></tr>'}</tbody></table>`);
}

function vPerson(id, q) {
  const p = D.pmap.get(id);
  if (!p) return shell('nhan-su', '<p>Không tìm thấy nhân sự. <a href="#/nhan-su">Về danh sách</a></p>');
  const showDone = q.get('xong') === '1';
  const mine = D.tasks.filter((t) => t.people.some((x) => x.id === id)); const s = summarize(mine);
  const shown = showDone ? mine : mine.filter((t) => t.status !== 'xong');
  const evs = D.ep.filter((r) => r.person_id === id).map((r) => ({ ...D.events.find((e) => e.id === r.event_id), role: r.role })).filter((e) => e.id);
  return shell('nhan-su', `<div class="small"><a href="#/nhan-su">← Nhân sự</a></div><h1>${esc(p.name)}</h1>
    <div class="row"><div class="mut sp">${esc(p.unit || '')}</div><button class="danger sm" data-del-person="${id}">Xóa khỏi danh bạ</button></div>
    ${p.note ? `<p class="small" style="background:#fdf0dc;padding:8px 12px;border-radius:8px">${esc(p.note)}</p>` : ''}
    <div class="stats">${stat('Tiến độ chung', s.avg + '%', 'green', '', bar(s.avg))}${stat('Được giao', s.total)}${stat('Hoàn thành', s.xong, 'green')}${stat('Quá hạn', s.overdue, 'red')}</div>
    <details class="add" id="sua"${q.get('sua') ? ' open' : ''}><summary>Sửa thông tin</summary><form data-act="edit-person" data-id="${id}">${personFields(p)}<button>Lưu</button></form></details>
    <div class="row"><span class="sp"></span><a class="small" href="#/nhan-su/${id}${showDone ? '' : '?xong=1'}">${showDone ? 'Ẩn việc đã xong' : 'Hiện cả việc đã xong'}</a></div>
    ${evs.map((e) => `<h2><a href="#/su-kien/${e.id}" style="color:inherit">${esc(e.name)}</a>${e.role ? ` <span class="small mut" style="font-weight:400">· ${esc(e.role)}</span>` : ''}</h2>${taskTable(shown.filter((t) => t.event_id === e.id), { showCategory: 1 })}`).join('') || '<p class="mut">Chưa tham gia sự kiện nào.</p>'}`);
}

function vByPerson(q) {
  const pid = parseInt(q.get('nguoi') || '', 10) || 0, today = todayVN(), week = addDays(today, 7);
  const active = new Set(D.events.filter((e) => !['da-xong', 'huy'].includes(e.status)).map((e) => e.id));
  const tasks = pid ? D.tasks.filter((t) => active.has(t.event_id) && t.status !== 'xong' && t.people.some((x) => x.id === pid)).sort((a, b) => String(a.deadline || '9').localeCompare(String(b.deadline || '9'))) : [];
  const groups = [['Quá hạn', tasks.filter((t) => late(t, today))], ['Hôm nay', tasks.filter((t) => t.deadline === today)], ['7 ngày tới', tasks.filter((t) => t.deadline && t.deadline > today && t.deadline <= week)],
    ['Sau đó', tasks.filter((t) => t.deadline && t.deadline > week)], ['Chưa có hạn', tasks.filter((t) => !t.deadline)]].filter((g) => g[1].length);
  return shell('viec', `<h1>Việc theo người</h1><p class="mut">Chọn tên để xem việc chưa xong ở mọi sự kiện, xếp theo hạn. Có thể lưu trang này để mở nhanh trên điện thoại.</p>
    <form class="filters" data-act="pick"><select name="nguoi" data-auto aria-label="Chọn nhân sự"><option value="">— Chọn nhân sự —</option>${D.people.map((p) => `<option value="${p.id}"${p.id === pid ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></form>
    ${pid && !tasks.length ? '<p class="card">Không còn việc nào chưa xong.</p>' : ''}${groups.map(([k, l]) => `<h2>${k} (${l.length})</h2>${taskTable(l, { showEvent: 1, showCategory: 1 })}`).join('')}`);
}

function vName() {
  return shell('', `<form class="card" style="max-width:420px;margin:30px auto" data-act="name"><h1>Tên của bạn</h1>
    <p class="mut small">Tên dùng để ghi vào nhật ký mỗi lần cập nhật tiến độ, chỉ lưu trên trình duyệt này.</p>
    <label>Tên của bạn<input name="ten" value="${esc(me())}" placeholder="Ví dụ: Hoài" autofocus></label><button>Lưu</button></form>`);
}

/* ---------- vẽ trang ---------- */
let busy = false;
async function render() {
  const { parts, q } = route();
  try {
    if (!D) await load();
    const [a, b] = parts, id = parseInt(b || '', 10);
    let html;
    if (a === 'su-kien' && id) html = vEvent(id, q);
    else if (a === 'cong-viec' && id) html = await vTask(id, q);
    else if (a === 'nhan-su' && id) html = vPerson(id, q);
    else if (a === 'khach-moi' && id) html = vGuest(id);
    else if (a === 'nhan-su') html = vPeople();
    else if (a === 'viec-theo-nguoi') html = vByPerson(q);
    else if (a === 'ten') html = vName();
    else html = vHome();
    app.innerHTML = html;
    document.title = (document.querySelector('h1')?.textContent || 'Sự kiện') + ' · Sự kiện DaLa';
    if (flashMsg) { flashMsg = ''; setTimeout(() => document.getElementById('flash')?.classList.add('hide'), 3500); }
    if (q.get('sua')) document.getElementById('sua')?.scrollIntoView({ block: 'start' });
  } catch (e) {
    app.innerHTML = shell('', `<div class="card"><h1>Không tải được dữ liệu</h1><p>${esc(e.message)}</p><button onclick="location.reload()">Tải lại</button></div>`);
  }
}
async function refresh(hash, msg) { await load(); go(hash ?? location.hash, msg); }

/* ---------- thao tác ---------- */
const S = (f, k) => String(new FormData(f).get(k) ?? '').trim();
const ids = (f) => [...new Set(new FormData(f).getAll('people').map((x) => parseInt(String(x), 10)).filter(Boolean))];
async function setTaskPeople(taskId, eventId, pids) {
  await api.del('dala_task_people', { task_id: taskId });
  if (pids.length) await api.insert('dala_task_people', pids.map((p) => ({ task_id: taskId, person_id: p })));
  const inEv = new Set(D.ep.filter((r) => r.event_id === eventId).map((r) => r.person_id));
  const add = pids.filter((p) => !inEv.has(p));
  if (add.length) await api.insert('dala_event_people', add.map((p) => ({ event_id: eventId, person_id: p })));
}
const guestData = (f) => ({ name: S(f, 'name'), org: nn(S(f, 'org')), phone: nn(normPhone(S(f, 'phone'))), title: nn(S(f, 'title')), grp: nn(S(f, 'grp')),
  status: S(f, 'status') || 'chua-moi', party: new FormData(f).get('party') === '1', inviter_id: parseInt(S(f, 'inviter_id'), 10) || null, note: nn(S(f, 'note')) });
function itemData(f) {
  const qty = parseNum(S(f, 'qty'), true), price = parseNum(S(f, 'price')), actual = parseNum(S(f, 'actual'));
  if ([qty, price, actual].some((x) => Number.isNaN(x))) throw new Error('Số lượng, đơn giá hoặc thực chi chưa đúng dạng số.');
  return { name: S(f, 'name'), unit: nn(S(f, 'unit')), qty: qty ?? 0, price: price ?? 0, actual, person_id: parseInt(S(f, 'person_id'), 10) || null, note: nn(S(f, 'note')) };
}
const log = (task_id, o) => api.insert('dala_task_logs', [{ task_id, author: nn(me()), ...o }]);

const ACT = {
  async quick(f) {
    const t = D.tmap.get(+f.dataset.id); const st = S(f, 'status'); const pr = clamp(st, parseInt(S(f, 'progress'), 10));
    if (st === t.status && pr === pct(t)) return refresh(null, 'Không có thay đổi.');
    await api.update('dala_tasks', { id: t.id }, { status: st, progress: pr, updated_at: new Date().toISOString() });
    await log(t.id, { status: st, progress: pr });
    return refresh(null, `Đã cập nhật: ${t.title} → ${STATUS[st][0]}, ${pr}%`);
  },
  async log(f) {
    const t = D.tmap.get(+f.dataset.id); const st = S(f, 'status'); const pr = clamp(st, parseInt(S(f, 'progress'), 10)); const note = S(f, 'note');
    if (st === t.status && pr === pct(t) && !note) return refresh(null, 'Không có thay đổi.');
    await api.update('dala_tasks', { id: t.id }, { status: st, progress: pr, updated_at: new Date().toISOString() });
    await log(t.id, { status: st, progress: pr, note: nn(note) });
    return refresh(null, 'Đã ghi nhận tiến độ.');
  },
  async 'add-event'(f) {
    const [e] = await api.insert('dala_events', [{ name: S(f, 'name'), date: nn(S(f, 'date')), time_note: nn(S(f, 'time_note')), locations: nn(S(f, 'locations')), description: nn(S(f, 'description')), contact: nn(S(f, 'contact')) }]);
    return refresh(`#/su-kien/${e.id}?tab=nhan-su`, 'Đã tạo sự kiện. Thêm nhân sự và công việc.');
  },
  async 'edit-event'(f) {
    await api.update('dala_events', { id: +f.dataset.id }, { name: S(f, 'name'), date: nn(S(f, 'date')), time_note: nn(S(f, 'time_note')), status: S(f, 'status'), locations: nn(S(f, 'locations')), description: nn(S(f, 'description')), contact: nn(S(f, 'contact')) });
    return refresh(null, 'Đã lưu thông tin sự kiện.');
  },
  async 'del-event'(f) {
    const ev = D.events.find((e) => e.id === +f.dataset.id);
    if (S(f, 'confirm') !== ev.name) return refresh(null, 'Chưa xóa: tên xác nhận chưa đúng.');
    await api.removeFiles(D.media.filter((m) => m.event_id === ev.id).map((m) => m.path));
    await api.del('dala_events', { id: ev.id });
    return refresh('#/', 'Đã xóa sự kiện.');
  },
  async 'add-task'(f) {
    const eid = +f.dataset.id; const max = Math.max(0, ...evTasks(eid).map((t) => t.sort || 0));
    const [t] = await api.insert('dala_tasks', [{ event_id: eid, title: S(f, 'title'), category: S(f, 'category') || 'Khác', detail: nn(S(f, 'detail')), deadline: nn(S(f, 'deadline')), deadline_note: nn(S(f, 'deadline_note')), priority: S(f, 'priority') || 'tb', sort: max + 1 }]);
    await setTaskPeople(t.id, eid, ids(f));
    await log(t.id, { status: 'chua', progress: 0, note: 'Tạo công việc' });
    return refresh(null, 'Đã thêm công việc.');
  },
  async 'edit-task'(f) {
    const t = D.tmap.get(+f.dataset.id); const pids = ids(f);
    await api.update('dala_tasks', { id: t.id }, { title: S(f, 'title'), category: S(f, 'category') || 'Khác', detail: nn(S(f, 'detail')), deadline: nn(S(f, 'deadline')), deadline_note: nn(S(f, 'deadline_note')), priority: S(f, 'priority') || 'tb', updated_at: new Date().toISOString() });
    const before = t.people.map((p) => p.id).sort().join(',');
    if (before !== [...pids].sort().join(',')) {
      await setTaskPeople(t.id, t.event_id, pids);
      await log(t.id, { note: 'Phân công: ' + (pids.map((p) => D.pmap.get(p)?.name).join(', ') || 'bỏ phân công') });
    }
    return refresh(`#/cong-viec/${t.id}`, 'Đã lưu công việc.');
  },
  async role(f) {
    await api.update('dala_event_people', { event_id: +f.dataset.id, person_id: +f.dataset.pid }, { role: nn(S(f, 'role')) });
    return refresh(null, 'Đã lưu vai trò.');
  },
  async 'add-ep'(f) {
    const eid = +f.dataset.id; let pid = parseInt(S(f, 'person_id'), 10) || 0;
    if (!pid && S(f, 'new_name')) { const [p] = await api.insert('dala_people', [{ name: S(f, 'new_name'), kind: S(f, 'kind') || 'ca-nhan', unit: nn(S(f, 'unit')) }]); pid = p.id; }
    if (!pid) return refresh(null, 'Chọn người có sẵn hoặc nhập họ tên người mới.');
    await api.upsert('dala_event_people', [{ event_id: eid, person_id: pid, role: nn(S(f, 'role')) }], 'event_id,person_id');
    return refresh(null, 'Đã thêm nhân sự vào sự kiện.');
  },
  async 'add-person'(f) {
    await api.insert('dala_people', [{ name: S(f, 'name'), kind: S(f, 'kind'), unit: nn(S(f, 'unit')), note: nn(S(f, 'note')) }]);
    return refresh(null, 'Đã thêm nhân sự.');
  },
  async 'edit-person'(f) {
    await api.update('dala_people', { id: +f.dataset.id }, { name: S(f, 'name'), kind: S(f, 'kind'), unit: nn(S(f, 'unit')), note: nn(S(f, 'note')) });
    return refresh(`#/nhan-su/${f.dataset.id}`, 'Đã lưu thông tin nhân sự.');
  },
  async 'add-sec'(f) {
    const eid = +f.dataset.id;
    await api.insert('dala_budget_sections', [{ event_id: eid, name: S(f, 'name'), sort: Math.max(0, ...D.bsec.filter((s) => s.event_id === eid).map((s) => s.sort || 0)) + 1 }]);
    return refresh(null, 'Đã thêm phần.');
  },
  async 'rename-sec'(f) {
    const s = D.bsec.find((x) => x.id === +f.dataset.id);
    await api.update('dala_budget_sections', { id: s.id }, { name: S(f, 'name') });
    return refresh(`#/su-kien/${s.event_id}?tab=kinh-phi`, 'Đã đổi tên phần.');
  },
  async 'add-item'(f) {
    const sid = +f.dataset.id;
    await api.insert('dala_budget_items', [{ section_id: sid, ...itemData(f), sort: Math.max(0, ...D.bitem.filter((i) => i.section_id === sid).map((i) => i.sort || 0)) + 1 }]);
    return refresh(null, 'Đã thêm hạng mục.');
  },
  async 'edit-item'(f) {
    await api.update('dala_budget_items', { id: +f.dataset.id }, itemData(f));
    return refresh(`#/su-kien/${f.dataset.ev}?tab=kinh-phi`, 'Đã lưu hạng mục.');
  },
  async upload(f) {
    const eid = +f.dataset.id; const files = [...f.querySelector('input[type=file]').files];
    const st = f.querySelector('.up-status'); const taskId = parseInt(S(f, 'task_id'), 10) || null; const caption = nn(S(f, 'caption'));
    if (!files.length) return refresh(null, 'Chưa chọn file.');
    const bad = files.filter((x) => !/^(image|video)\//.test(x.type));
    if (bad.length) throw new Error('Chỉ nhận ảnh và video: ' + bad.map((x) => x.name).join(', '));
    let done = 0; const fails = [];
    for (const raw of files) {
      const file = raw.type.startsWith('image/') ? await shrinkImage(raw) : raw;
      if (file.size > MAX_MB * 1048576) { fails.push(`${raw.name} (vượt ${MAX_MB} MB)`); continue; }
      const ext = (file.name.match(/\.([a-z0-9]{2,5})$/i)?.[1] || (file.type.split('/')[1] || 'bin')).toLowerCase();
      const path = `su-kien-${eid}/${todayVN().replace(/-/g, '')}-${Math.random().toString(36).slice(2, 10)}-${slug(file.name.replace(/\.[^.]+$/, '')).slice(0, 40) || 'file'}.${ext}`;
      try {
        await api.upload(path, file, (r) => { st.textContent = `Đang tải ${done + 1}/${files.length}: ${raw.name} ${Math.round(r * 100)}%`; });
        await api.insert('dala_media', [{ event_id: eid, task_id: taskId, path, kind: file.type.startsWith('video/') ? 'video' : 'image', name: raw.name, size: file.size, caption, uploader: nn(me()) }]);
        done++;
      } catch (e) { fails.push(`${raw.name} (${e.message})`); }
    }
    if (fails.length) alert('Chưa tải lên được:\n' + fails.join('\n'));
    return refresh(null, `Đã tải lên ${done}/${files.length} file.`);
  },
  async mfilter(f) { const fd = new FormData(f); go(link(`su-kien/${f.dataset.id}`, { tab: 'thu-vien', loai: fd.get('loai'), viec: fd.get('viec') })); },
  async 'add-guest'(f) {
    const eid = +f.dataset.id;
    await api.insert('dala_guests', [{ event_id: eid, ...guestData(f), sort: Math.max(0, ...D.guests.filter((g) => g.event_id === eid).map((g) => g.sort || 0)) + 1 }]);
    return refresh(null, 'Đã thêm khách mời.');
  },
  async 'edit-guest'(f) {
    const g = D.guests.find((x) => x.id === +f.dataset.id);
    await api.update('dala_guests', { id: g.id }, guestData(f));
    return refresh(`#/su-kien/${g.event_id}?tab=khach`, 'Đã lưu khách mời.');
  },
  async 'guest-quick'(f) {
    const fd = new FormData(f);
    await api.update('dala_guests', { id: +f.dataset.id }, { status: String(fd.get('status')), party: fd.get('party') === '1' });
    return refresh(null, 'Đã cập nhật khách mời.');
  },
  async 'paste-guests'(f) {
    const eid = +f.dataset.id; const st = S(f, 'status');
    const lines = String(new FormData(f).get('rows') || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const cells = lines.map((l) => (l.includes('\t') ? l.split('\t') : l.split(';')).map((c) => c.trim()));
    const rows = cells.map((c) => (/^\d+$/.test(c[0]) && c.length > 3 ? c.slice(1) : c)).filter((c) => c[0] && !/^(stt|họ( và)? tên|ho ten)$/i.test(c[0]));
    if (!rows.length) return refresh(null, 'Chưa có dòng nào để thêm.');
    let sort = Math.max(0, ...D.guests.filter((g) => g.event_id === eid).map((g) => g.sort || 0));
    await api.insert('dala_guests', rows.map((c) => ({ event_id: eid, name: c[0], org: nn(c[1]), phone: nn(normPhone(c[2])), title: nn(c[3]), grp: nn(c[4]), status: st, sort: ++sort })));
    return refresh(null, `Đã thêm ${rows.length} khách mời.`);
  },
  async gfilter(f) { const fd = new FormData(f); go(link(`su-kien/${f.dataset.id}`, { tab: 'khach', gt: fd.get('gt'), nhom: fd.get('nhom'), q: String(fd.get('q') || '').trim() })); },
  async filter(f) { const fd = new FormData(f); go(link(`su-kien/${f.dataset.id}`, { tab: 'viec', nguoi: fd.get('nguoi'), tt: fd.get('tt'), q: String(fd.get('q') || '').trim() })); },
  async pick(f) { go(link('viec-theo-nguoi', { nguoi: new FormData(f).get('nguoi') })); },
  async name(f) { localStorage.setItem('dala_ten', S(f, 'ten')); history.length > 1 ? history.back() : go('#/', 'Đã lưu tên.'); },
};

document.addEventListener('submit', async (e) => {
  const f = e.target.closest('form[data-act]'); if (!f) return;
  e.preventDefault(); if (busy) return; busy = true;
  f.querySelectorAll('button').forEach((b) => (b.disabled = true));
  try { await ACT[f.dataset.act](f); } catch (err) { alert('Chưa lưu được: ' + err.message); f.querySelectorAll('button').forEach((b) => (b.disabled = false)); } finally { busy = false; }
});
document.addEventListener('change', (e) => { if (e.target.matches('select[data-auto],input[data-auto]')) e.target.form.requestSubmit(); });
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-del-task],[data-del-person],[data-rm-person],[data-csv],[data-del-guest],[data-csv-guests],[data-del-media],[data-del-item],[data-del-sec],[data-sec-move],[data-csv-budget]'); if (!b || busy) return;
  try {
    if (b.dataset.delTask) {
      const t = D.tmap.get(+b.dataset.delTask);
      if (!confirm(`Xóa công việc "${t.title}" cùng nhật ký tiến độ? Không thể hoàn tác.`)) return;
      busy = true; await api.del('dala_tasks', { id: t.id });
      await refresh(route().parts[0] === 'cong-viec' ? `#/su-kien/${t.event_id}` : null, 'Đã xóa công việc.');
    } else if (b.dataset.delPerson) {
      const p = D.pmap.get(+b.dataset.delPerson); const n = D.tp.filter((r) => r.person_id === p.id).length;
      if (!confirm(`Xóa ${p.name} khỏi danh bạ?${n ? ` Người này sẽ bị gỡ khỏi ${n} công việc.` : ''} Không thể hoàn tác.`)) return;
      busy = true; await api.del('dala_people', { id: p.id });
      await refresh(route().parts[0] === 'nhan-su' && route().parts[1] ? '#/nhan-su' : null, `Đã xóa ${p.name}.`);
    } else if (b.dataset.rmPerson) {
      const p = D.pmap.get(+b.dataset.rmPerson); const eid = +b.dataset.ev;
      if (!confirm(`Bỏ ${p.name} khỏi sự kiện? Người này cũng bị gỡ khỏi các việc của sự kiện.`)) return;
      busy = true; const tids = evTasks(eid).map((t) => t.id);
      if (tids.length) await api.del('dala_task_people', { person_id: p.id, task_id: tids });
      await api.del('dala_event_people', { event_id: eid, person_id: p.id });
      await refresh(null, 'Đã bỏ nhân sự khỏi sự kiện.');
    } else if (b.dataset.delItem) {
      const it = D.bitem.find((x) => x.id === +b.dataset.delItem);
      if (!confirm(`Xóa hạng mục "${it.name}"?`)) return;
      busy = true; await api.del('dala_budget_items', { id: it.id }); await refresh(null, 'Đã xóa hạng mục.');
    } else if (b.dataset.delSec) {
      const s = D.bsec.find((x) => x.id === +b.dataset.delSec); const n = D.bitem.filter((i) => i.section_id === s.id).length;
      if (!confirm(`Xóa phần "${s.name}"${n ? ` cùng ${n} hạng mục bên trong` : ''}?`)) return;
      busy = true; await api.del('dala_budget_sections', { id: s.id }); await refresh(null, 'Đã xóa phần.');
    } else if (b.dataset.secMove) {
      const s = D.bsec.find((x) => x.id === +b.dataset.secMove);
      const list = D.bsec.filter((x) => x.event_id === s.event_id).sort((a, c) => a.sort - c.sort || a.id - c.id);
      const i = list.indexOf(s), j = i + Number(b.dataset.dir); if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]]; busy = true;
      for (let k = 0; k < list.length; k++) if (list[k].sort !== k + 1) await api.update('dala_budget_sections', { id: list[k].id }, { sort: k + 1 });
      await refresh(null);
    } else if (b.dataset.csvBudget) {
      const id = +b.dataset.csvBudget; const ev = D.events.find((x) => x.id === id); const bd = budgetOf(id);
      const c = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const lines = [['STT', 'Hạng mục', 'Đơn vị tính', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Thực chi', 'Người phụ trách', 'Ghi chú'].map(c).join(',')];
      bd.secs.forEach((s, si) => {
        lines.push([si + 1, s.name.toUpperCase(), '', '', '', s.total, s.actual || '', '', ''].map(c).join(','));
        s.items.forEach((it, i) => lines.push([`${si + 1}.${i + 1}`, it.name, it.unit, it.qty, it.price, itemTotal(it), it.actual ?? '', D.pmap.get(it.person_id)?.name, it.note].map(c).join(',')));
      });
      lines.push(['', 'TỔNG CỘNG', '', '', '', bd.total, bd.actual || '', '', ''].map(c).join(','));
      download(lines, 'kinh-phi-' + slug(ev?.name));
    } else if (b.dataset.delMedia) {
      const m = D.media.find((x) => x.id === +b.dataset.delMedia);
      if (!confirm(`Xóa ${m.kind === 'video' ? 'video' : 'ảnh'} "${m.caption || m.name}"? Không thể hoàn tác.`)) return;
      busy = true; await api.removeFiles([m.path]); await api.del('dala_media', { id: m.id });
      await refresh(null, 'Đã xóa file.');
    } else if (b.dataset.delGuest) {
      const g = D.guests.find((x) => x.id === +b.dataset.delGuest);
      if (!confirm(`Xóa khách mời "${g.name}"?`)) return;
      busy = true; await api.del('dala_guests', { id: g.id });
      await refresh(route().parts[0] === 'khach-moi' ? `#/su-kien/${g.event_id}?tab=khach` : null, `Đã xóa ${g.name}.`);
    } else if (b.dataset.csvGuests) {
      const id = +b.dataset.csvGuests; const ev = D.events.find((x) => x.id === id);
      const c = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const lines = [['STT', 'Họ tên', 'Chức vụ', 'Đơn vị công tác', 'Số điện thoại', 'Nhóm', 'Trạng thái mời', 'Dự tiệc', 'Người phụ trách mời', 'Ghi chú'].map(c).join(',')];
      D.guests.filter((g) => g.event_id === id).forEach((g, i) => lines.push([i + 1, g.name, g.title, g.org, g.phone ? '="' + g.phone + '"' : '', g.grp, G_STATUS[g.status][0], g.party ? 'Có' : '', D.pmap.get(g.inviter_id)?.name, g.note].map(c).join(',')));
      download(lines, 'khach-moi-' + slug(ev?.name));
    } else if (b.dataset.csv) {
      const id = +b.dataset.csv; const ev = D.events.find((x) => x.id === id);
      const c = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const lines = [['Hạng mục', 'Công việc', 'Chi tiết', 'Người phụ trách', 'Hạn', 'Ghi chú hạn', 'Ưu tiên', 'Trạng thái', 'Tiến độ (%)'].map(c).join(',')];
      for (const t of evTasks(id)) lines.push([t.category, t.title, t.detail, t.people.map((p) => p.name).join(', ') || 'Chưa phân công', fmtDate(t.deadline, 1), t.deadline_note, PRIORITY[t.priority], STATUS[t.status][0], pct(t)].map(c).join(','));
      download(lines, 'cong-viec-' + slug(ev?.name));
    }
  } catch (err) { alert('Chưa thực hiện được: ' + err.message); } finally { busy = false; }
});
function slug(s) { return String(s || 'su-kien').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase(); }
function download(lines, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
window.addEventListener('hashchange', render);
// Tải lại dữ liệu khi quay lại tab (người khác có thể vừa cập nhật)
document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && D && !busy && !document.querySelector('form :focus')) { await load(); render(); } });
render();
