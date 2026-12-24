// Nhắc việc Công việc FarmBase cho Cowork (lịch 11h30, 14h30, 17h30).
// GET /functions/v1/nhac-viec   header X-API-Key: bvi_...  (khóa API tạo ở trang API đối tác, cần quyền "Công việc")
// Trả JSON, trường text là tin nhắn tiếng Việt gửi nhóm. Chỉ đọc. Không trả số tiền, SĐT, CCCD.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-api-key, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
const norm = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}
// khóa thuộc một doanh nghiệp (m.org, mặc định bvi), chỉ đọc việc của doanh nghiệp đó
// dùng chung khóa API của hàm api (app_secrets apikey:<sha256>), cần quyền tasks (Công việc) hoặc fb_jobs
async function authKey(req: Request) {
  const u = new URL(req.url);
  const raw = req.headers.get("x-api-key") || (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "") || u.searchParams.get("key") || "";
  if (!/^bvi_[A-Za-z0-9]{40}$/.test(raw)) return { err: json({ error: "missing_api_key", message: "Gửi khóa trong header X-API-Key" }, 401) };
  const { data: rec } = await db.from("app_secrets").select("v").eq("k", "apikey:" + await sha256(raw)).maybeSingle();
  if (!rec) return { err: json({ error: "invalid_api_key" }, 401) };
  const m = JSON.parse(rec.v as string);
  if (m.revoked_at) return { err: json({ error: "revoked_api_key" }, 401) };
  if (m.expires_at && new Date(m.expires_at) < new Date()) return { err: json({ error: "expired_api_key" }, 401) };
  const sc: string[] = m.scopes || [];
  if (!sc.includes("tasks") && !sc.includes("fb_jobs")) return { err: json({ error: "forbidden_resource", message: "Khóa cần quyền Công việc" }, 403) };
  try { await db.from("activity_log").insert({ org_id: m.org || "bvi", action: "api_read", name: "API: " + String(m.name || "").slice(0, 80), summary: "đọc nhắc việc Công việc FarmBase" }); } catch (_) { /* */ }
  return { m };
}

async function fbReminders(nowIn?: Date, org = "bvi") {
  const now = nowIn || new Date(), vn = new Date(now.getTime() + 7 * 36e5), td = vn.toISOString().slice(0, 10), mon = td.slice(0, 7);
  const dd = (a: string, b: string) => Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 864e5);
  const add = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const dm = (d: string) => d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "";
  const wd = vn.getUTCDay(), hr = vn.getUTCHours();
  const COLS = "id,title,fb_unit_name,assignee_id,creator_id,status,start_on,due_on,confirmed_at,last_report_at,created_at,late,memo";
  const openTasks = (cols: string) => db.from("job_tasks").select(cols).eq("org_id", org).is("parent_id", null).in("status", ["new", "doing"]);
  const [{ data: prof }, tq, { data: kq }] = await Promise.all([
    db.from("profiles").select("id,name,email,role,active").eq("org_id", org).eq("active", true).in("role", ["owner", "manager", "staff"]),
    openTasks(COLS + ",support_id"),
    db.from("kq_months").select("month,data").eq("org_id", org).lte("month", mon).order("month", { ascending: false }).limit(1),
  ]);
  // chưa chạy SQL thêm người hỗ trợ thì đọc không có cột support_id
  const tasks = tq.error ? (await openTasks(COLS)).data : tq.data;
  const NS = (kq && kq[0]?.data?.NS) || {};
  const nm = (p: any) => (p?.name || p?.email || "").trim();
  const team = (prof || []).filter((p: any) => NS[p.id]?.in !== false && !NS[p.id]?.khongCheck);
  const ids = new Set(team.map((p: any) => p.id));
  const coord = (prof || []).find((p: any) => /trinh/i.test(norm(nm(p))));
  const coordName = coord ? nm(coord) : "quản lý";
  const by: Record<string, any[]> = {}; team.forEach((p: any) => by[p.id] = []);
  const out: any = { generated_at: now.toISOString(), today: td, weekday: ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"][wd], no_task: [], gap: [], due_tomorrow: [], due_today: [], yellow: [], red: [], no_report: [], waiting: [], meeting: null as string | null, people: [] as any[] };
  const pn = (id: string) => nm((prof || []).find((p: any) => p.id === id));
  for (const t of (tasks || []) as any[]) {
    if (!ids.has(t.assignee_id)) continue; by[t.assignee_id].push(t);
    const who = nm(team.find((p: any) => p.id === t.assignee_id)), base = { who, title: t.title, zone: t.fb_unit_name || undefined, due: t.due_on || undefined, id: t.id, support: t.support_id && t.support_id !== t.assignee_id ? pn(t.support_id) || undefined : undefined };
    if (t.status === "new") { const left = 48 - (now.getTime() - Date.parse(t.last_report_at || t.created_at)) / 36e5; if (left > 0) out.waiting.push({ ...base, hours_left: Math.ceil(left) }); continue; }
    const over = t.due_on ? dd(td, t.due_on) : 0, rep = (now.getTime() - Date.parse(t.last_report_at || t.confirmed_at || t.created_at)) / 864e5;
    if (t.late || over > 4 || rep >= 8) { out.red.push({ ...base, over_days: Math.max(0, over), why: over > 4 ? "quá hạn " + over + " ngày" : t.late ? "đã chuyển đỏ" : Math.floor(rep) + " ngày chưa báo cáo" }); continue; }
    if (over >= 1) { out.yellow.push({ ...base, over_days: over, days_to_red: 5 - over }); continue; }
    if (rep >= 4) out.no_report.push({ ...base, days: Math.floor(rep) });
    if (t.due_on === td) out.due_today.push(base); else if (t.due_on === add(td, 1)) out.due_tomorrow.push(base);
  }
  out.no_task = team.filter((p: any) => !by[p.id].length).map((p: any) => nm(p));
  // ngày trống 7 ngày tới (bỏ Chủ nhật): không việc mở nào phủ ngày đó (giống JC.gapDays ở trang web)
  for (const p of team as any[]) {
    const L = by[p.id]; if (!L.length) continue; const days: string[] = [];
    for (let i = 0; i < 7; i++) { const d = add(td, i); if (new Date(d + "T00:00:00Z").getUTCDay() === 0) continue;
      if (!L.some((t: any) => (!t.start_on || t.start_on <= d) && (t.due_on ? t.due_on >= d : t.status === "new"))) days.push(d); }
    if (days.length) out.gap.push({ who: nm(p), days });
  }
  if (wd === 4 || wd === 5) out.meeting = "Nhắc cả nhóm chuẩn bị họp báo cáo tiến độ tuần " + (wd === 5 ? "hôm nay (thứ 6)" : "vào thứ 6 (ngày mai)") + " và cập nhật công việc cho tuần sau trên Công việc FarmBase.";
  out.people = team.map((p: any) => ({ name: nm(p), open: by[p.id].length, red: out.red.filter((x: any) => x.who === nm(p)).length, yellow: out.yellow.filter((x: any) => x.who === nm(p)).length }));
  const L: string[] = [], z = (x: any) => (x.zone ? x.zone.replace(/^v[uù]ng\s+tr[oồ]ng\s+(s[aầ]u\s+ri[eê]ng\s+)?/i, "") + ": " : "") + x.title + (x.support ? " [hỗ trợ: " + x.support + "]" : "");
  L.push("Nhắc việc Công việc FarmBase, " + out.weekday + " " + dm(td) + (hr >= 17 ? " (cuối ngày)" : hr >= 14 ? " (đầu giờ chiều)" : " (trước giờ nghỉ trưa)") + ".");
  if (out.red.length) { L.push("", "Đỏ, đã bị tính lỗi (mỗi việc -1 lỗi), cần báo quản lý và hoàn thành ngay:"); out.red.forEach((x: any) => L.push("- " + x.who + ": " + z(x) + " (" + x.why + ")")); }
  if (out.yellow.length) { L.push("", "Vàng, cố xong để tránh chuyển đỏ:"); out.yellow.forEach((x: any) => L.push("- " + x.who + ": " + z(x) + " (quá hạn " + x.over_days + " ngày, còn " + x.days_to_red + " ngày là đỏ)")); }
  if (out.due_today.length) { L.push("", "Hạn hôm nay, cố gắng hoàn thiện:"); out.due_today.forEach((x: any) => L.push("- " + x.who + ": " + z(x))); }
  if (out.due_tomorrow.length) { L.push("", "Hạn ngày mai, chuẩn bị hoàn thiện:"); out.due_tomorrow.forEach((x: any) => L.push("- " + x.who + ": " + z(x))); }
  if (out.no_report.length) { L.push("", "Lâu chưa báo cáo tiến độ (từ 4 ngày là vàng, 8 ngày là đỏ):"); out.no_report.forEach((x: any) => L.push("- " + x.who + ": " + z(x) + " (" + x.days + " ngày)")); }
  if (out.waiting.length) { L.push("", "Việc đang Chờ, chuyển sang Đang làm và nhập hạn, quá 2 ngày sẽ tự hủy:"); out.waiting.forEach((x: any) => L.push("- " + x.who + ": " + z(x) + " (còn " + x.hours_left + " giờ)")); }
  if (out.no_task.length) L.push("", "Chưa có việc đang làm: " + out.no_task.join(", ") + ". " + coordName + " xem điều phối; mọi người chủ động lên việc, cập nhật công việc hoặc trao đổi quản lý để chốt việc.");
  if (out.gap.length) { L.push("", "Ngày chưa có việc trong 7 ngày tới, bổ sung việc để không ảnh hưởng KPI:"); out.gap.forEach((x: any) => L.push("- " + x.who + ": " + x.days.map(dm).join(", "))); }
  if (out.meeting) L.push("", out.meeting);
  if (L.length === 1) L.push("Mọi việc đang đúng hạn. Cảm ơn cả nhóm.");
  L.push("", "Xem chi tiết: https://sfportal.github.io/bvi-dieu-hanh/#kq-fb");
  out.text = L.join("\n");
  return out;
}


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "GET") return json({ error: "method_not_allowed", message: "Dùng GET" }, 405);
  const a = await authKey(req); if ("err" in a) return a.err as Response; // "as Response" chỉ để deno check qua, chạy như cũ
  try {
    const out = await fbReminders(undefined, a.m.org || "bvi");
    if (new URL(req.url).searchParams.get("format") === "text") return new Response(out.text, { headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } });
    return json(out);
  } catch (e) { return json({ error: "server_error", message: String((e as any)?.message || e).slice(0, 200) }, 500); }
});
