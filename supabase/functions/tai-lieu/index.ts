// BVI Điều hành: kho tài liệu xem bằng mã PIN (trang tai-lieu.html).
// POST {action:"open", pin}                -> kiểm tra PIN, trả phiên xem 4 giờ + danh sách tài liệu
// GET  ?d=<mã tài liệu>&p=<số trang>       -> ảnh một trang (header X-TL-Session), không có link file trực tiếp
// POST (JWT owner) {action:"pin_status"|"set_pin"|"docs"|"docs_save"} -> owner đổi PIN, ẩn hiện tài liệu
// POST (header X-TL-Upload, khóa tải lên tạm thời do owner đặt) {action:"upload"|"docs_save"} -> nạp ảnh trang
// PIN chỉ lưu dạng băm PBKDF2 (app_secrets khóa tailieu:pin). Ảnh trang ở bucket riêng tư "tai-lieu", chỉ service role đọc.
// Đổi PIN là mọi phiên xem đang mở hết hiệu lực.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-tl-session, x-tl-upload",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const NOSTORE = { "Cache-Control": "no-store, private, max-age=0" };
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, ...NOSTORE, "Content-Type": "application/json; charset=utf-8" } });
const BUCKET = "tai-lieu", K_PIN = "tailieu:pin", K_KEY = "tailieu:key", K_DOCS = "tailieu:docs", K_UP = "tailieu:upkey", FAIL = "tailieufail:";
const SESSION_H = 4, MAX_FAIL = 8, LOCK_MIN = 15, ITER = 100000;
const enc = new TextEncoder();
const b64u = (a: Uint8Array) => btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hex = (a: ArrayBuffer) => Array.from(new Uint8Array(a), (x) => x.toString(16).padStart(2, "0")).join("");
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));

async function getK(k: string) {
  const { data } = await db.from("app_secrets").select("v").eq("k", k).maybeSingle();
  if (!data) return null;
  try { return JSON.parse(data.v as string); } catch { return null; }
}
const setK = (k: string, v: unknown) => db.from("app_secrets").upsert({ k, v: JSON.stringify(v) });

async function pbkdf2(pin: string, saltHex: string, iter: number) {
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(pin.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}
function same(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

async function hmacKey() {
  let k = await getK(K_KEY);
  if (!k?.k) { k = { k: hex(rnd(32).buffer) }; await setK(K_KEY, k); }
  return crypto.subtle.importKey("raw", enc.encode(k.k), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}
async function sign(msg: string) { return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(msg)))); }
// Phiên: "<hết hạn>.<mã phiên>.<băm PIN rút gọn>.<chữ ký>"; đổi PIN là phiên cũ không khớp nữa.
async function makeSession(pinRec: any) {
  const exp = Date.now() + SESSION_H * 3600e3, id = b64u(rnd(6)), pv = pinRec.hash.slice(0, 8);
  const msg = exp + "." + id + "." + pv;
  return { session: msg + "." + (await sign(msg)), exp, sid: id };
}
async function checkSession(t: string) {
  const m = /^(\d{10,16})\.([\w-]{8})\.([0-9a-f]{8})\.([\w-]{20,60})$/.exec(t || "");
  if (!m || +m[1] < Date.now()) return false;
  if (!same(await sign(m[1] + "." + m[2] + "." + m[3]), m[4])) return false;
  const pin = await getK(K_PIN);
  return !!pin && pin.hash.slice(0, 8) === m[3];
}
const pubDocs = (docs: any[]) => (docs || []).filter((d) => !d.hidden).map(({ id, title, group, pages, w, h, note }) => ({ id, title, group, pages, w, h, note }));
const cleanDocs = (arr: any[]) => (Array.isArray(arr) ? arr : []).slice(0, 200).filter((d) => /^[a-z0-9-]{2,40}$/.test(d?.id || "")).map((d) => ({
  id: d.id, title: String(d.title || d.id).slice(0, 200), group: String(d.group || "").slice(0, 120), note: String(d.note || "").slice(0, 300),
  pages: Math.max(0, Math.min(500, +d.pages || 0)), w: +d.w || 0, h: +d.h || 0, hidden: !!d.hidden,
}));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // Ảnh trang: phải có phiên hợp lệ, trả thẳng ảnh, không cache.
    if (req.method === "GET") {
      const u = new URL(req.url), d = u.searchParams.get("d") || "", p = +(u.searchParams.get("p") || 0);
      if (!/^[a-z0-9-]{2,40}$/.test(d) || !(p >= 1 && p <= 500)) return json({ error: "bad_request" }, 400);
      if (!(await checkSession(req.headers.get("x-tl-session") || ""))) return json({ error: "session" }, 401);
      const docs = await getK(K_DOCS) || [];
      const doc = docs.find((x: any) => x.id === d && !x.hidden);
      if (!doc || p > doc.pages) return json({ error: "not_found" }, 404);
      const { data, error } = await db.storage.from(BUCKET).download(d + "/" + p + ".webp");
      if (error || !data) return json({ error: "not_found" }, 404);
      return new Response(data, { headers: { ...cors, ...NOSTORE, "Content-Type": "image/webp", "Content-Disposition": "inline" } });
    }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    let body: any; try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }

    if (body.action === "open") {
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
      const fk = FAIL + (await sha("tl:" + ip)).slice(0, 24);
      const f = (await getK(fk)) || { n: 0, until: 0, first: Date.now() };
      if (f.until > Date.now()) return json({ error: "locked", wait: Math.ceil((f.until - Date.now()) / 60000) }, 429);
      const pin = await getK(K_PIN);
      if (!pin?.hash) return json({ error: "no_pin" }, 503);
      const given = String(body.pin || "").trim().slice(0, 100);
      if (!given || !same(await pbkdf2(given, pin.salt, pin.iter || ITER), pin.hash)) {
        if (Date.now() - (f.first || 0) > LOCK_MIN * 60e3) { f.n = 0; f.first = Date.now(); }
        f.n = (f.n || 0) + 1;
        if (f.n >= MAX_FAIL) { f.until = Date.now() + LOCK_MIN * 60e3; f.n = 0; f.first = Date.now(); }
        await setK(fk, f);
        return json({ error: "wrong_pin", left: f.until > Date.now() ? 0 : MAX_FAIL - f.n }, 403);
      }
      if (f.n) await db.from("app_secrets").delete().eq("k", fk);
      const s = await makeSession(pin);
      return json({ ...s, docs: pubDocs(await getK(K_DOCS) || []) });
    }
    if (body.action === "list") {
      if (!(await checkSession(req.headers.get("x-tl-session") || ""))) return json({ error: "session" }, 401);
      return json({ docs: pubDocs(await getK(K_DOCS) || []) });
    }

    // Khóa tải lên tạm thời (owner đặt bản băm, có hạn) để nạp ảnh trang hàng loạt.
    const upk = req.headers.get("x-tl-upload") || "";
    let viaUpload = false;
    if (upk) {
      const rec = await getK(K_UP);
      viaUpload = !!rec?.hash && rec.exp > Date.now() && same(await sha(upk), rec.hash);
      if (!viaUpload) return json({ error: "no_permission" }, 403);
    } else {
      const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: who } = await db.auth.getUser(jwt);
      if (!who?.user) return json({ error: "not_signed_in" }, 401);
      const { data: me } = await db.from("profiles").select("role,active,org_id").eq("id", who.user.id).single();
      if (!me || !me.active || me.role !== "owner") return json({ error: "owner_only" }, 403); if ((me.org_id || "bvi") !== "bvi") return json({ error: "Doanh nghiệp này chưa dùng tính năng này" }, 403); // nhiều doanh nghiệp: chỉ BVI
    }

    if (body.action === "upload") {
      const d = String(body.doc || ""), p = +body.page;
      if (!/^[a-z0-9-]{2,40}$/.test(d) || !(p >= 1 && p <= 500) || typeof body.data !== "string") return json({ error: "bad_request" }, 400);
      const bin = Uint8Array.from(atob(body.data), (c) => c.charCodeAt(0));
      if (bin.length > 3 * 1024 * 1024 || bin[8] !== 0x57 || bin[9] !== 0x45) return json({ error: "bad_image" }, 400); // "WEBP"
      let { error } = await db.storage.from(BUCKET).upload(d + "/" + p + ".webp", bin, { contentType: "image/webp", upsert: true });
      if (error && /not found/i.test(error.message)) {
        await db.storage.createBucket(BUCKET, { public: false });
        ({ error } = await db.storage.from(BUCKET).upload(d + "/" + p + ".webp", bin, { contentType: "image/webp", upsert: true }));
      }
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }
    if (body.action === "docs_save") {
      const docs = cleanDocs(body.docs);
      await setK(K_DOCS, docs);
      return json({ ok: true, docs });
    }
    if (viaUpload) return json({ error: "no_permission" }, 403);

    if (body.action === "pin_status" || body.action === "docs") {
      const pin = await getK(K_PIN);
      return json({ hasPin: !!pin?.hash, pinAt: pin?.at || "", docs: await getK(K_DOCS) || [] });
    }
    if (body.action === "set_pin") {
      const p = String(body.pin || "").trim();
      if (p.length < 6 || p.length > 64) return json({ error: "pin_length" }, 400);
      const salt = hex(rnd(16).buffer);
      const rec = { salt, iter: ITER, hash: await pbkdf2(p, salt, ITER), at: new Date().toISOString() };
      await setK(K_PIN, rec);
      return json({ ok: true, pinAt: rec.at });
    }
    return json({ error: "bad_action" }, 400);
  } catch (e) {
    return json({ error: "server", detail: String((e as Error)?.message || e).slice(0, 200) }, 500);
  }
});
