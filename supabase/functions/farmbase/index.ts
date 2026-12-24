// Đọc dữ liệu vùng trồng từ FarmBase GraphQL API bằng token cá nhân (PAT) của owner.
// - Chỉ đọc: hàm chỉ gửi các câu query cố định bên dưới, không bao giờ gửi mutation.
// - Token lấy từ secret PAT_TOKEN của Edge Function; nếu không có thì lấy bản owner nhập ở trang Tài khoản,
//   lưu mã hóa AES-GCM trong app_secrets (khóa fbpat:enc). Token không bao giờ được trả về, ghi log hay ghi nhật ký.
// - Chỉ owner gọi được.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FB_API = "https://api.farmbase.vn/graphql";
const K_ENC = "fbpat:enc";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// ---- mã hóa token lưu trong cơ sở dữ liệu ----
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function aesKey() {
  const secret = Deno.env.get("FB_PAT_KEY") || SERVICE; // khóa riêng nếu có, mặc định dẫn xuất từ service role key
  const base = await crypto.subtle.importKey("raw", enc.encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: enc.encode("bvi-farmbase-pat"), info: enc.encode("v1") }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function seal(token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), enc.encode(token)));
  return "v1." + b64(iv) + "." + b64(ct);
}
async function unseal(v: string) {
  const [ver, iv, ct] = v.split(".");
  if (ver !== "v1") throw new Error("bad_format");
  return dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await aesKey(), unb64(ct)));
}

// ---- các câu query cố định (lấy tên từ introspection của api.farmbase.vn, không đoán) ----
const Q_ME = `query { userGetMe { tenantId tenantType mode user { username type } personalToken { readOnly } } }`;
const PU_FIELDS = `id code internalCode externalCode name status isLocked cropVariety appliedStandard targetMarket location
  totalAreaM2 totalPlotCount totalFarmerCount totalCropCount totalAnnualExpectedOutput totalAnnualActualOutput updatedAt
  crop { name outputUnit } province { name } ward { name } ownerVendor { name } representativeFarmer { fullName }`;
const Q_UNITS = `query Units($q: ProductionUnitPaginatedQueryInput!) { productionUnitList(query: $q) {
  edges { node { ${PU_FIELDS} } } pageInfo { hasNextPage endCursor totalCount } } }`;
const Q_UNIT = `query Unit($id: ID!, $s: SeasonPaginatedQueryInput!) { productionUnit(id: $id) { ${PU_FIELDS} documentWarningCount }
  puSeasonList(productionUnit: $id, query: $s) { edges { node { id startDate endDate harvestStartDate cultivarCode productCode } } } }`;
const Q_CODE = `query ByCode($code: NonEmptyString!) { productionUnitPublicByCode(code: $code) {
  productionUnit { ${PU_FIELDS} } currentSeason { startDate endDate harvestStartDate } } }`;
for (const q of [Q_ME, Q_UNITS, Q_UNIT, Q_CODE]) if (!/^query\b/.test(q) || /\bmutation\b/i.test(q)) throw new Error("read_only_guard");

async function fb(token: string, query: string, variables: Record<string, unknown> = {}) {
  if (!/^query\b/.test(query)) return { errors: [{ code: "read_only_guard", message: "Chỉ được đọc dữ liệu." }] };
  let res: Response;
  try {
    res = await fetch(FB_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(20000),
    });
  } catch (_) {
    return { errors: [{ code: "network", message: "Không kết nối được api.farmbase.vn" }] };
  }
  let j: any = null;
  try { j = await res.json(); } catch (_) { /* không phải JSON */ }
  if (!j) return { errors: [{ code: "http_" + res.status, message: "FarmBase trả lỗi HTTP " + res.status }] };
  const errors = (j.errors || []).map((e: any) => ({ code: e?.extensions?.code || "error", message: String(e?.message || "") }));
  return { data: j.data ?? null, errors };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: who } = await admin.auth.getUser(jwt);
  if (!who?.user) return json({ error: "not_signed_in" }, 401);
  const { data: me } = await admin.from("profiles").select("id,email,name,role,active").eq("id", who.user.id).single();
  if (!me || !me.active || me.role !== "owner") return json({ error: "owner_only" }, 403);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const act = String(body?.action || "status");
  const log = async (title: string) => {
    try { await admin.from("activity_log").insert({ user_id: me.id, email: me.email, name: me.name || me.email, action: "farmbase", col: "farmbase", doc_id: null, title, summary: title }); } catch (_) { /* nhật ký lỗi không chặn thao tác */ }
  };

  const envTok = (Deno.env.get("PAT_TOKEN") || "").trim();
  const { data: row } = await admin.from("app_secrets").select("v").eq("k", K_ENC).maybeSingle();
  let stored: { c: string; at: string; by: string } | null = null;
  try { stored = row?.v ? JSON.parse(row.v) : null; } catch (_) { stored = null; }

  if (act === "save_token") {
    const t = String(body.token || "").trim();
    if (!/^pat_[A-Za-z0-9_\-.]{8,}$/.test(t)) return json({ error: "Token phải bắt đầu bằng pat_" }, 400);
    const chk = await fb(t, Q_ME);
    if (chk.errors.length || !chk.data?.userGetMe || chk.data.userGetMe.user?.type === "ANONYMOUS") return json({ error: "FarmBase không nhận token này", errors: chk.errors }, 400);
    const v = JSON.stringify({ c: await seal(t), at: new Date().toISOString(), by: me.email });
    const { error } = await admin.from("app_secrets").upsert({ k: K_ENC, v });
    if (error) return json({ error: error.message }, 400);
    await log("Lưu token FarmBase");
    return json({ ok: true });
  }
  if (act === "delete_token") {
    await admin.from("app_secrets").delete().eq("k", K_ENC);
    await log("Xóa token FarmBase");
    return json({ ok: true });
  }

  let token = envTok, source = envTok ? "env" : "none";
  if (!token && stored?.c) {
    try { token = await unseal(stored.c); source = "db"; } catch (_) { source = "db_unreadable"; }
  }
  const info = { source, savedAt: stored?.at || null, savedBy: stored?.by || null };
  if (!token) return json({ ...info, connected: false });

  if (act === "status") {
    const r = await fb(token, Q_ME);
    const m = r.data?.userGetMe;
    return json({ ...info, connected: !!m && !r.errors.length && m.user?.type !== "ANONYMOUS", me: m ? { username: m.user?.username, userType: m.user?.type, tenantType: m.tenantType, hasTenant: !!m.tenantId, mode: m.mode, readOnly: m.personalToken?.readOnly ?? null } : null, errors: r.errors });
  }
  if (act === "units") {
    const q: Record<string, unknown> = { first: Math.min(Math.max(Number(body.first) || 20, 1), 50), sort: [{ field: "name", direction: "ASC" }] };
    if (body.after) q.after = String(body.after);
    const s = String(body.search || "").trim();
    if (s) q.search = { query: s.slice(0, 80), fields: ["code", "name"] };
    const r = await fb(token, Q_UNITS, { q });
    const c = r.data?.productionUnitList;
    return json({ ...info, units: c ? c.edges.map((e: any) => e.node) : [], pageInfo: c?.pageInfo || null, errors: r.errors });
  }
  if (act === "unit") {
    const r = await fb(token, Q_UNIT, { id: String(body.id || ""), s: { first: 5 } });
    return json({ ...info, unit: r.data?.productionUnit || null, seasons: (r.data?.puSeasonList?.edges || []).map((e: any) => e.node), errors: r.errors });
  }
  if (act === "by_code") {
    const code = String(body.code || "").trim().slice(0, 60);
    if (!code) return json({ error: "Nhập mã vùng trồng" }, 400);
    const r = await fb(token, Q_CODE, { code });
    const p = r.data?.productionUnitPublicByCode;
    return json({ ...info, unit: p?.productionUnit || null, currentSeason: p?.currentSeason || null, errors: r.errors });
  }
  return json({ error: "unknown_action" }, 400);
});
