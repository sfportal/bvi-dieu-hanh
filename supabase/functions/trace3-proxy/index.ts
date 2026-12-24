// BVI Điều hành: cầu nối tới API tích hợp VNChain Trace3 cho trang trace3-test.html.
// Trace3 không cho trình duyệt gọi thẳng (không có CORS) và khóa API không được nằm ở trình duyệt,
// nên trang gửi POST {method, path, body, idempotencyKey} tới hàm này; hàm gắn x-api-key và gọi Trace3.
// - Chỉ owner đã đăng nhập (JWT Supabase, profiles.role = owner, active) của BVI (profiles.org_id = "bvi") được dùng.
// - Khóa đọc từ secret TRACE3_API_KEY; địa chỉ từ TRACE3_ORIGIN (mặc định Beta).
// - Bản đầu chỉ cho GET trong danh sách đường dẫn đọc. Bật ghi: đặt secret TRACE3_ALLOW_WRITE=1 (chỉ khi owner đồng ý).
// - Không ghi nhật ký khóa hay nội dung VC. Triển khai với verify_jwt = false (hàm tự kiểm tra JWT).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" } });

const ORIGIN = (Deno.env.get("TRACE3_ORIGIN") || "https://trace3-beta-api.vnchain.com.vn").replace(/\/+$/, "");
const SEG = "[A-Za-z0-9_.:-]{1,128}";
// Đường dẫn đọc được phép (GET).
const READ = [
  "^/api/v1/tenant$",
  "^/api/v1/companies$",
  `^/api/v1/companies/${SEG}(/(profile|gcps|signing-key|certificates|glns|gtins|gtin-candidates|gtin-lookup|sgtins|uid-usage))?$`,
  `^/api/v1/companies/${SEG}/gtins/\\d{8,14}(/(replenishment|replenishment-runs|replenishment-occurrences))?$`,
  `^/api/v1/companies/${SEG}/gtins/\\d{8,14}/replenishment-runs/${SEG}$`,
  `^/api/v1/companies/${SEG}/uid-allocations/${SEG}(/sgtins)?$`,
  "^/api/v1/company-usage$",
  `^/api/v1/operations/${SEG}$`,
  "^/api/v1/(sgtins|sgtins/summary|uid-allocations|replenishment|replenishment/summary|uid-usage)$",
  `^/api/v1/vcs(/summary|/${SEG})?$`,
  `^/api/v1/reference-data/(catalogs|state|snapshots|snapshots/${SEG})$`,
].map((r) => new RegExp(r));
// Đường dẫn ghi (chỉ khi TRACE3_ALLOW_WRITE=1). Không gồm thu hồi VC, đổi hạn mức.
const WRITE = [
  "^POST /api/v1/companies$",
  `^POST /api/v1/companies/${SEG}/(gcps|signing-key|profile|glns|certificates)/refresh$`,
  `^POST /api/v1/companies/${SEG}/gtins$`,
  `^POST /api/v1/companies/${SEG}/gtins/\\d{8,14}/replenishment-runs$`,
  `^POST /api/v1/companies/${SEG}/uid-allocations$`,
  `^POST /api/v1/companies/${SEG}/vcs(/batch)?$`,
  `^POST /api/v1/vcs/${SEG}/reconcile$`,
].map((r) => new RegExp(r));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!jwt) return json({ error: "not_signed_in" }, 401);
    const { data: who } = await db.auth.getUser(jwt);
    if (!who?.user) return json({ error: "not_signed_in" }, 401);
    const { data: me } = await db.from("profiles").select("role,active,org_id").eq("id", who.user.id).single();
    if (!me || !me.active || me.role !== "owner") return json({ error: "owner_only" }, 403);
    if ((me.org_id || "bvi") !== "bvi") return json({ error: "owner_only" }, 403);

    let b: any; try { b = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
    const method = String(b.method || "GET").toUpperCase();
    const full = String(b.path || "");
    const [path, query = ""] = full.split("?");
    if (full.length > 600 || /\.\.|\/\/|%2f/i.test(path)) return json({ error: "bad_path" }, 400);
    if (method === "GET") {
      if (!READ.some((r) => r.test(path))) return json({ error: "path_not_allowed" }, 403);
    } else if (method === "POST" || method === "PUT" || method === "PATCH") {
      if (Deno.env.get("TRACE3_ALLOW_WRITE") !== "1") return json({ error: "write_disabled" }, 403);
      if (!WRITE.some((r) => r.test(method + " " + path))) return json({ error: "path_not_allowed" }, 403);
    } else return json({ error: "method_not_allowed" }, 403);

    const key = Deno.env.get("TRACE3_API_KEY");
    if (!key) return json({ error: "no_key" }, 503);

    const h: Record<string, string> = { Accept: "application/json", "x-api-key": key };
    let body: string | undefined;
    if (method !== "GET") {
      const ik = String(b.idempotencyKey || "");
      if (!/^[A-Za-z0-9_:/.-]{1,128}$/.test(ik)) return json({ error: "idempotency_key_required" }, 400);
      h["Idempotency-Key"] = ik;
      h["Content-Type"] = "application/json";
      const raw: string = typeof b.rawBody === "string" ? b.rawBody : JSON.stringify(b.body ?? {});
      if (raw.length > 8 * 1024 * 1024) return json({ error: "too_large" }, 413);
      body = raw;
    }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    let r: Response;
    try {
      r = await fetch(ORIGIN + path + (query ? "?" + query : ""), { method, headers: h, body, signal: ctl.signal });
    } catch (_e) {
      return json({ error: "upstream_unreachable" }, 502);
    } finally { clearTimeout(timer); }
    const text = await r.text();
    let parsed: unknown = text;
    try { parsed = JSON.parse(text); } catch { /* giữ dạng chữ */ }
    return json({ upstreamStatus: r.status, retryAfter: r.headers.get("retry-after"), body: parsed });
  } catch (_e) {
    return json({ error: "server_error" }, 500);
  }
});
