// Nhật ký lỗi giao diện (lỗi JavaScript trên trình duyệt người dùng).
// POST {action:"report", ver, errors:[{msg,src,line,col,stack,page}]}  ai cũng gửi được (kèm JWT nếu đã đăng nhập), tối đa 5 lỗi mỗi lần.
// POST {action:"list", days}  chỉ owner (JWT). POST {action:"clear"} chỉ owner.
// Lưu ở app_secrets khóa errlog:YYYY-MM-DD (ngày giờ Việt Nam), gộp lỗi trùng, tối đa 300 lỗi khác nhau mỗi ngày, giữ 30 ngày.
// Che chuỗi số từ 9 chữ số và email trong nội dung lỗi. Không ghi token, mật khẩu, dữ liệu nghiệp vụ.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
const KEEP_DAYS = 30, MAX_PER_DAY = 300;
const vnDay = (t = Date.now()) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
const clean = (v: unknown, n: number) =>
  String(v ?? "")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "•••@•••")
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "•••jwt")
    .replace(/(bvi|sb_secret|sk-ant)[_-][A-Za-z0-9_-]{10,}/g, "•••key")
    .replace(/\d[\d .]{7,}\d/g, (m) => (m.replace(/\D/g, "").length >= 9 ? "•••" : m))
    .slice(0, n);
// chỉ giữ đường dẫn trang, bỏ query (?t= link báo cáo, khóa…) và hash có dữ liệu
const pageOf = (v: unknown) => { try { const u = new URL(String(v || "")); return u.origin + u.pathname + (u.hash ? u.hash.split(/[?&]/)[0].slice(0, 40) : ""); } catch { return ""; } };

async function who(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || !token.startsWith("eyJ")) return null;
  const { data } = await db.auth.getUser(token);
  if (!data?.user) return null;
  const { data: me } = await db.from("profiles").select("id,name,email,role,active").eq("id", data.user.id).maybeSingle();
  return me && me.active ? me : null;
}
async function readDay(d: string) {
  const { data } = await db.from("app_secrets").select("v").eq("k", "errlog:" + d).maybeSingle();
  try { return data ? JSON.parse(data.v as string) : { items: [] }; } catch { return { items: [] }; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const act = body?.action;

  if (act === "report") {
    const errs = Array.isArray(body.errors) ? body.errors.slice(0, 5) : [];
    if (!errs.length) return json({ ok: true, saved: 0 });
    const me = await who(req);
    const d = vnDay(), now = new Date().toISOString();
    const day = await readDay(d);
    const items: any[] = day.items || [];
    let saved = 0;
    for (const e of errs) {
      const msg = clean(e?.msg, 300);
      if (!msg) continue;
      const src = clean(String(e?.src || "").split("?")[0], 200), line = Number(e?.line) || 0, col = Number(e?.col) || 0;
      const k = msg + "|" + src + "|" + line;
      const it = items.find((x) => x.k === k);
      const user = me ? (me.name || me.role) : "chưa đăng nhập";
      if (it) {
        it.n = (it.n || 1) + 1; it.last = now;
        if (!(it.users || []).includes(user) && (it.users || []).length < 10) (it.users = it.users || []).push(user);
      } else {
        if (items.length >= MAX_PER_DAY) continue;
        items.push({ k, msg, src, line, col, stack: clean(e?.stack, 1200), page: pageOf(e?.page), ver: clean(body.ver, 40), ua: clean(req.headers.get("user-agent"), 160), users: [user], first: now, last: now, n: 1 });
      }
      saved++;
    }
    if (saved) await db.from("app_secrets").upsert({ k: "errlog:" + d, v: JSON.stringify({ items }) });
    // dọn bản cũ hơn 30 ngày (rẻ, chạy khi có lỗi mới trong ngày)
    if (items.length === 1) {
      const { data: old } = await db.from("app_secrets").select("k").like("k", "errlog:%");
      const lim = vnDay(Date.now() - KEEP_DAYS * 864e5);
      const del = (old || []).map((r: any) => r.k).filter((k: string) => k.slice(7) < lim);
      if (del.length) await db.from("app_secrets").delete().in("k", del);
    }
    return json({ ok: true, saved });
  }

  const me = await who(req);
  if (!me) return json({ error: "not_signed_in" }, 401);
  if (me.role !== "owner") return json({ error: "owner_only" }, 403);

  if (act === "list") {
    const days = Math.min(KEEP_DAYS, Math.max(1, Number(body.days) || 7));
    const keys = Array.from({ length: days }, (_, i) => "errlog:" + vnDay(Date.now() - i * 864e5));
    const { data } = await db.from("app_secrets").select("k,v").in("k", keys);
    const out = (data || []).map((r: any) => { let v: any = {}; try { v = JSON.parse(r.v); } catch { /* */ } return { day: r.k.slice(7), items: v.items || [] }; })
      .sort((a, b) => (a.day < b.day ? 1 : -1));
    return json({ days: out });
  }
  if (act === "clear") {
    const { data: all } = await db.from("app_secrets").select("k").like("k", "errlog:%");
    const ks = (all || []).map((r: any) => r.k);
    if (ks.length) await db.from("app_secrets").delete().in("k", ks);
    try { await db.from("activity_log").insert({ user_id: me.id, email: me.email, name: me.name || me.email, action: "system", summary: "xóa nhật ký lỗi giao diện" }); } catch (_) { /* */ }
    return json({ ok: true, cleared: ks.length });
  }
  return json({ error: "bad_action" }, 400);
});
