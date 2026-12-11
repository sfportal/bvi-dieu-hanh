// Lớp dữ liệu: Supabase REST (bảng dala_*), hoặc bộ nhớ trình duyệt khi mở với ?demo=1 (kiểm thử).
const URL_ = 'https://pkckduidwfcncipwzdxa.supabase.co/rest/v1/';
const KEY = 'sb_publishable_ZHvz0flMvyIsxmT-tKS_Hw_q_Vz_7RF';

const enc = (v) => encodeURIComponent(v);
const filt = (f) => Object.entries(f).map(([k, v]) => Array.isArray(v) ? `${k}=in.(${v.map(enc).join(',')})` : `${k}=eq.${enc(v)}`).join('&');

async function req(method, path, body) {
  const r = await fetch(URL_ + path, {
    method,
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch {} throw new Error(m || 'Lỗi máy chủ ' + r.status); }
  return r.status === 204 ? [] : r.json();
}
const remote = {
  async all(t, order = 'id') {
    const out = []; let from = 0;
    for (;;) { // PostgREST giới hạn 1000 dòng mỗi lần
      const r = await fetch(URL_ + `${t}?select=*&order=${order}`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, Range: `${from}-${from + 999}` } });
      if (!r.ok) throw new Error('Không tải được dữ liệu (' + r.status + ')');
      const rows = await r.json(); out.push(...rows); if (rows.length < 1000) return out; from += 1000;
    }
  },
  where: (t, f, order = 'id') => req('GET', `${t}?select=*&${filt(f)}&order=${order}`),
  insert: (t, rows) => req('POST', t, rows),
  upsert: (t, rows, on) => fetch(URL_ + `${t}?on_conflict=${on}`, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(rows) }).then((r) => { if (!r.ok) throw new Error('Lỗi lưu ' + r.status); return r.json(); }),
  update: (t, f, patch) => req('PATCH', `${t}?${filt(f)}`, patch),
  del: (t, f) => req('DELETE', `${t}?${filt(f)}`),
};

// Bản giả lập trong localStorage, mô phỏng khóa ngoại xóa dây chuyền
const CASCADE = {
  dala_events: [['dala_tasks', 'event_id'], ['dala_event_people', 'event_id']],
  dala_tasks: [['dala_task_people', 'task_id'], ['dala_task_logs', 'task_id']],
  dala_people: [['dala_task_people', 'person_id'], ['dala_event_people', 'person_id']],
};
const KEYS = { dala_event_people: ['event_id', 'person_id'], dala_task_people: ['task_id', 'person_id'] };
const DEF = {
  dala_events: { status: 'chuan-bi' }, dala_people: { kind: 'ca-nhan' },
  dala_tasks: { category: 'Khác', status: 'chua', progress: 0, priority: 'tb', sort: 0 },
};
function mem() {
  const db = JSON.parse(localStorage.getItem('dala_demo') || '{}');
  const save = () => localStorage.setItem('dala_demo', JSON.stringify(db));
  const tb = (t) => (db[t] ||= []);
  const match = (r, f) => Object.entries(f).every(([k, v]) => Array.isArray(v) ? v.map(String).includes(String(r[k])) : String(r[k]) === String(v));
  const sorter = (o) => (a, b) => { const [k] = o.split('.'); return a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0; };
  const delRec = (t, f) => {
    const gone = tb(t).filter((r) => match(r, f)); db[t] = tb(t).filter((r) => !match(r, f));
    for (const [ct, col] of CASCADE[t] || []) if (gone.length) delRec(ct, { [col]: gone.map((g) => g.id) });
    return gone;
  };
  return {
    async all(t, o = 'id') { return [...tb(t)].sort(sorter(o)); },
    async where(t, f, o = 'id') { return tb(t).filter((r) => match(r, f)).sort(sorter(o)); },
    async insert(t, rows) {
      const out = rows.map((r) => {
        const x = { ...(DEF[t] || {}), ...r };
        if (!KEYS[t] && x.id == null) x.id = (db['seq_' + t] = (db['seq_' + t] || Math.max(0, ...tb(t).map((y) => y.id))) + 1);
        if (t === 'dala_task_logs' && !x.at) x.at = new Date().toISOString();
        if (KEYS[t] && tb(t).some((y) => KEYS[t].every((k) => String(y[k]) === String(x[k])))) throw new Error('Trùng khóa');
        tb(t).push(x); return x;
      });
      save(); return out;
    },
    async upsert(t, rows) {
      for (const r of rows) { const f = Object.fromEntries(KEYS[t].map((k) => [k, r[k]])); const e = tb(t).find((y) => match(y, f)); if (e) Object.assign(e, r); else tb(t).push({ ...r }); }
      save(); return rows;
    },
    async update(t, f, p) { const rs = tb(t).filter((r) => match(r, f)); rs.forEach((r) => Object.assign(r, p)); save(); return rs; },
    async del(t, f) { const g = delRec(t, f); save(); return g; },
    seed(data) { Object.assign(db, data); save(); },
  };
}
export const DEMO = new URLSearchParams(location.search).has('demo');
export const api = DEMO ? mem() : remote;
