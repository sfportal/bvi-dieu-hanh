// Gửi thông báo nhắc việc (Web Push) theo lịch owner đặt ở sales_settings 'fw_notify'.
// Triển khai với verify_jwt = false (hàm tự kiểm tra quyền).
//   POST {run:true}        header x-cron-key (pg_cron 15 phút một lần): gửi các lịch đến giờ
//   GET  ?pub=1            khóa công khai VAPID để máy đăng ký nhận
//   GET  ?ack=<id>&t=<mã>&ev=d|o   máy báo đã nhận (d), người bấm mở (o)
//   POST {test:<user_id>}  header Authorization: Bearer <JWT owner>: gửi thử cho một người
// Nội dung không chứa số tiền, SĐT, CCCD; chỉ tên việc và lời nhắc.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://sfportal.github.io/bvi-dieu-hanh/";
const FN = Deno.env.get("SUPABASE_URL")! + "/functions/v1/fw-push";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
const secret = async (k: string) => (await db.from("app_secrets").select("v").eq("k", k).maybeSingle()).data?.v as string | undefined;

async function vapid() {
  let v = await secret("vapid");
  if (!v) {
    const k = webpush.generateVAPIDKeys();
    await db.from("app_secrets").insert({ k: "vapid", v: JSON.stringify(k) });
    v = await secret("vapid");
  }
  const k = JSON.parse(v!);
  webpush.setVapidDetails(SITE, k.publicKey, k.privateKey);
  return k.publicKey as string;
}

const vnNow = (d = new Date()) => new Date(d.getTime() + 7 * 36e5);
const dm = (d: string) => d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "";
const short = (s: string, n = 60) => (s = String(s || "").trim()).length > n ? s.slice(0, n - 1) + "…" : s;

type Rule = { id: string; on?: boolean; name?: string; kind: string; times?: string[]; days?: number[]; users?: string[]; text?: string };

// nội dung theo loại; trả null là không cần nhắc người này
async function build(rule: Rule, p: any, td: string): Promise<{ title: string; body: string; url: string } | null> {
  const pre = String(rule.text || "").trim();
  if (rule.kind === "tasks") {
    const [{ data: jt }, { data: ft }, { data: mv }, { data: cl }] = await Promise.all([
      db.from("job_tasks").select("title,due_on,status").eq("assignee_id", p.id).is("parent_id", null).in("status", ["new", "doing"]),
      db.from("fw_tasks").select("title,due").eq("assignee", p.id).eq("status", "open").lte("due", td),
      // hẹn ở trang Điều hành: mã vùng trồng mình phụ trách, khách mình đang giữ
      db.from("mvt_state").select("unit_name,next_on,next_act").eq("org_id", p.org_id || "bvi").eq("owner_id", p.id).lt("stage", 6).lte("next_on", td),
      p.person_id ? db.from("docs").select("data").eq("org_id", p.org_id || "bvi").eq("col", "claims").eq("data->>person", p.person_id) : Promise.resolve({ data: [] }),
    ]);
    const H = [
      ...(mv || []).map((x: any) => ({ t: String(x.unit_name || "").replace(/^vùng\s+(trồng\s+)?(sầu riêng\s+)?/i, "") + (x.next_act ? ": " + x.next_act : ""), d: x.next_on })),
      ...(cl || []).map((x: any) => x.data || {}).filter((c: any) => c.nextOn && c.nextOn <= td && !c.lost && (c.stage || 0) < 4)
        .map((c: any) => ({ t: String(c.name || "").replace(/\d(?:[\s.-]?\d){8,}/g, "***") + (c.nextAct ? ": " + c.nextAct : ""), d: c.nextOn })),
    ].sort((a, b) => a.d.localeCompare(b.d));
    const L = (jt || []).filter((t: any) => (t.due_on && t.due_on <= td) || t.status === "doing");
    const over = L.filter((t: any) => t.due_on && t.due_on < td).length + H.filter((x) => x.d < td).length;
    const n = H.length + L.length + (ft || []).length;
    if (!n && !pre) return null;
    const names = [...H.map((x) => short(x.t) + (x.d < td ? " (hẹn " + dm(x.d) + ")" : "")), ...L.sort((a: any, b: any) => String(a.due_on || "9").localeCompare(String(b.due_on || "9"))).map((t: any) => short(t.title) + (t.due_on && t.due_on < td ? " (hạn " + dm(t.due_on) + ")" : "")), ...(ft || []).map((t: any) => short(t.title) + " (thực địa)")];
    return {
      title: rule.name || (n ? "Hôm nay bạn có " + n + " việc" + (over ? ", " + over + " quá hạn" : "") : "Nhắc việc hôm nay"),
      body: [pre, names.slice(0, 4).join("; ") + (names.length > 4 ? "; …" : "")].filter(Boolean).join("\n"),
      url: SITE + (H.length ? "#dieu-hanh" : "#viec-fb"),
    };
  }
  if (rule.kind === "report") {
    const st = new Date(Date.parse(td + "T00:00:00+07:00")).toISOString();
    const [{ data: d }, { data: e }] = await Promise.all([
      p.person_id ? db.from("docs").select("id").eq("col", "daily").eq("id", td + "_" + p.person_id).maybeSingle() : Promise.resolve({ data: null }),
      db.from("fw_logs").select("id").eq("by", p.id).eq("kind", "end").gte("at", st).limit(1),
    ]);
    if (d || (e && e.length)) return null;
    return { title: rule.name || "Bạn chưa báo cáo hôm nay", body: pre || "Mở Công việc đơn vị, bấm Báo cáo nhanh: hôm nay làm gì, cần hỗ trợ gì, mai làm gì.", url: SITE + "#viec-fb" };
  }
  if (rule.kind === "start") {
    const st = new Date(Date.parse(td + "T00:00:00+07:00")).toISOString();
    const { data: s } = await db.from("fw_logs").select("id").eq("by", p.id).eq("kind", "start").gte("at", st).limit(1);
    if (s && s.length) return null;
    return { title: rule.name || "Chưa bắt đầu ngày làm việc", body: pre || "Mở trang Thực địa, bấm Bắt đầu ngày.", url: SITE + "thuc-dia.html" };
  }
  if (!pre && !rule.name) return null;
  return { title: rule.name || "Nhắc việc", body: pre, url: SITE + "#viec-fb" };
}

async function sendTo(p: any, rule: Rule, slot: string, msg: { title: string; body: string; url: string }) {
  const { data: subs } = await db.from("push_subs").select("id,endpoint,p256dh,auth").eq("user_id", p.id);
  const { data: log, error } = await db.from("notify_log").insert({ org_id: p.org_id || "bvi", user_id: p.id, rule_id: rule.id, slot, kind: rule.kind, title: msg.title, body: msg.body, url: msg.url, status: subs?.length ? "sent" : "nosub", subs: subs?.length || 0 }).select("id,ack").single();
  if (error || !log) return "dup"; // đã gửi lịch này rồi
  let ok = 0;
  for (const s of subs || []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: msg.title, body: msg.body, url: msg.url, tag: rule.id, ack: FN + "?ack=" + log.id + "&t=" + log.ack }), { TTL: 6 * 3600, urgency: "high" });
      ok++; await db.from("push_subs").update({ last_ok_at: new Date().toISOString() }).eq("id", s.id);
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subs").delete().eq("id", s.id);
    }
  }
  if (subs?.length && !ok) await db.from("notify_log").update({ status: "failed" }).eq("id", log.id);
  return subs?.length ? (ok ? "sent" : "failed") : "nosub";
}

async function run(now = new Date()) {
  await vapid();
  const vn = vnNow(now), td = vn.toISOString().slice(0, 10), dow = vn.getUTCDay();
  const m = vn.getUTCHours() * 60 + vn.getUTCMinutes(), s0 = Math.floor(m / 15) * 15;
  const { data: set } = await db.from("sales_settings").select("org_id,value").eq("key", "fw_notify");
  const out: any[] = [];
  for (const row of set || []) {
    const rules: Rule[] = (row.value?.rules || []).filter((r: Rule) => r && r.on !== false && r.id);
    if (!rules.length) continue;
    const { data: prof } = await db.from("profiles").select("id,name,person_id,role,org_id").eq("org_id", row.org_id).eq("active", true).in("role", ["owner", "manager", "staff", "ctv"]);
    // ai phải báo cáo (owner chọn ở Điều hành › Tuần này); rỗng là mọi nhân sự
    const { data: rp } = await db.from("sales_settings").select("value").eq("org_id", row.org_id).eq("key", "reporters").maybeSingle();
    const reps: string[] = Array.isArray(rp?.value?.users) ? rp.value.users : [];
    for (const r of rules) {
      if (r.days?.length && !r.days.includes(dow)) continue;
      const hit = (r.times || []).find((t) => { const [h, mi] = String(t).split(":").map(Number); const x = h * 60 + (mi || 0); return x >= s0 && x < s0 + 15; });
      if (!hit) continue;
      const who = (prof || []).filter((p: any) => r.users?.length ? r.users.includes(p.id) : p.role !== "owner" && (r.kind !== "report" || !reps.length || reps.includes(p.id)));
      for (const p of who) {
        const msg = await build(r, p, td);
        if (!msg) continue;
        out.push({ rule: r.id, user: p.id, r: await sendTo(p, r, td + "T" + hit, msg) });
      }
    }
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url);
  try {
    if (u.searchParams.get("pub")) return json({ key: await vapid() });
    const ack = u.searchParams.get("ack");
    if (ack) {
      const ev = u.searchParams.get("ev") === "o" ? "opened_at" : "delivered_at", t = u.searchParams.get("t") || "";
      if (!/^[0-9a-f-]{36}$/.test(ack) || !/^[0-9a-f]{24}$/.test(t)) return json({ ok: false }, 400);
      const now = new Date().toISOString();
      const patch: Record<string, string> = { [ev]: now };
      await db.from("notify_log").update(patch).eq("id", ack).eq("ack", t).is(ev, null);
      if (ev === "opened_at") await db.from("notify_log").update({ delivered_at: now }).eq("id", ack).eq("ack", t).is("delivered_at", null);
      return json({ ok: true });
    }
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await req.json().catch(() => ({}));
    if (body.run) {
      const key = req.headers.get("x-cron-key") || "";
      if (!key || key !== await secret("fw_push_cron")) return json({ error: "forbidden" }, 403);
      return json({ ok: true, sent: await run() });
    }
    if (body.test) {
      const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: au } = await db.auth.getUser(jwt);
      if (!au?.user) return json({ error: "auth" }, 401);
      const { data: me } = await db.from("profiles").select("id,role,active,org_id").eq("id", au.user.id).maybeSingle();
      if (!me?.active || (me.role !== "owner" && body.test !== me.id)) return json({ error: "forbidden" }, 403);
      const { data: p } = await db.from("profiles").select("id,name,person_id,role,org_id").eq("id", body.test).eq("org_id", me.org_id).maybeSingle();
      if (!p) return json({ error: "not_found" }, 404);
      await vapid();
      const r = await sendTo(p, { id: "test", kind: "custom" }, "test-" + Date.now(), { title: "Thử thông báo nhắc việc", body: "Bạn nhận được thông báo này là máy đã bật nhắc việc.", url: SITE + "#viec-fb" });
      return json({ ok: true, result: r });
    }
    return json({ error: "bad_request" }, 400);
  } catch (e) {
    return json({ error: "server", message: String((e as Error)?.message || e).slice(0, 200) }, 500);
  }
});
