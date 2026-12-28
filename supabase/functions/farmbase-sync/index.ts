// Tự lấy vùng trồng từ FarmBase (api.farmbase.vn) bằng token cá nhân chỉ đọc của owner, ghi vào danh sách Vùng đơn vị.
// - Chạy mỗi giờ bằng pg_cron (supabase/farmbase-sync.sql, header x-cron-key), hoặc owner, quản lý bấm "Cập nhật ngay" (JWT).
// - Chỉ đọc FarmBase: chỉ gửi các câu query cố định bên dưới, không bao giờ gửi mutation.
// - Quy tắc đủ/thiếu giống extension/farmbase-ho-so-tu-dong/check.js; ghi cùng chỗ với api/v1/farmbase-sync (app_secrets fbsync:units).
// - Không lưu, không trả về, không ghi log: token, số CCCD, số tờ, số thửa.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FB_API = "https://api.farmbase.vn/graphql";
const BVI = "bvi", K_UNITS = "fbsync:units", K_LAST = "fbsync:last", K_API = "fbsync:api", K_CRON = "farmbase_sync_cron";
const db = createClient(URL_, SERVICE, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const secret = async (k: string) => (await db.from("app_secrets").select("v").eq("k", k).maybeSingle()).data?.v as string | undefined;
const save = async (k: string, v: unknown) => { const { error } = await db.from("app_secrets").upsert({ k, v: JSON.stringify(v) }); if (error) throw new Error("db: " + error.message); };

// ---- token: secret PAT_TOKEN, không có thì token owner lưu ở trang Tài khoản (mã hóa như hàm farmbase) ----
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function token() {
  const t = (Deno.env.get("PAT_TOKEN") || "").trim(); if (t) return t;
  const raw = await secret("fbpat:enc"); if (!raw) return "";
  try {
    const [, iv, ct] = String(JSON.parse(raw).c).split("."), te = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", te.encode(Deno.env.get("FB_PAT_KEY") || SERVICE), "HKDF", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: te.encode("bvi-farmbase-pat"), info: te.encode("v1") }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(ct)));
  } catch { return ""; }
}

// ---- câu query cố định (giống extension) ----
const Q_UNITS = `query ($query: ProductionUnitPaginatedQueryInput!) { productionUnitList(query: $query) { edges { node {
  id code name status documentCheckedAt location targetMarket appliedStandard representativeFarmer { id }
  totalFarmerCount totalPlotCount totalAreaM2
  crop { name } province { name } ward { name }
  ownerVendor { id name businessLicenseImages { id medias { id } } representativeIdCardFrontImage { id } representativeIdCardBackImage { id } }
  documentWarnings { code field } } } pageInfo { endCursor hasNextPage } } }`;
const Q_VENDORS = `query ($query: VendorPaginatedQueryInput!) { vendorList(query: $query) { edges { node { id name enabled } } pageInfo { endCursor hasNextPage } } }`;
const Q_FARMERS = `query ($pu: ID!) { puFarmerAll(productionUnit: $pu) { id fullName idCardNumber idCardFrontImage { id } idCardBackImage { id } } }`;
const Q_PLOTS = `query ($pu: ID!, $query: PlotPaginatedQueryInput!) { puPlotList(productionUnit: $pu, query: $query) { edges { node {
  id code areaM2 cropCount cadastrePage cadastrePlot legalImages { id medias { id } } farmer { id fullName } } } pageInfo { endCursor hasNextPage } } }`;
const Q_MEDIA = `query ($id: ID!) { productionUnit(id: $id) { id medias { id tags { name mediaIds } medias { id fileName } } } }`;
for (const q of [Q_UNITS, Q_VENDORS, Q_FARMERS, Q_PLOTS, Q_MEDIA]) if (!/^query\b/.test(q) || /\bmutation\b/i.test(q)) throw new Error("read_only_guard");

class FbError extends Error { constructor(public code: string, m: string) { super(m); } }
async function gql(tok: string, query: string, variables: Record<string, unknown>, partial = false): Promise<any> {
  let j: any = null, status = 0;
  try {
    const res = await fetch(FB_API, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(25000) });
    status = res.status; j = await res.json();
  } catch { throw new FbError("network", "Không đọc được api.farmbase.vn" + (status ? " (HTTP " + status + ")" : "")); }
  const er = j?.errors || [], code = er[0]?.extensions?.code || "";
  if (partial && j?.data && !er.some((e: any) => /forbidden|unauth/i.test(e?.extensions?.code || ""))) return j.data;
  if (er.length || !j?.data) throw new FbError(code || "error", String(er[0]?.message || "Không có dữ liệu").slice(0, 200));
  return j.data;
}
async function paged(tok: string, query: string, pick: (d: any) => any, vars: Record<string, any>, max: number) {
  let after: string | null = null, n = 0; const all: any[] = [];
  do {
    const l: any = pick(await gql(tok, query, { ...vars, query: { ...(vars.query || {}), first: 100, ...(after ? { after } : {}) } }));
    all.push(...l.edges.map((e: any) => e.node));
    after = l.pageInfo?.hasNextPage ? l.pageInfo.endCursor : null;
  } while (after && ++n < max);
  if (after) throw new FbError("too_many", "Quá nhiều trang dữ liệu");
  return all;
}

// ---- quy tắc đủ/thiếu ----
const empty = (x: unknown) => x === null || x === undefined || x === "" || (Array.isArray(x) && !x.length);
const str = (v: unknown, n = 160) => (v === undefined || v === null ? "" : String(v)).replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);
const nm = (v: unknown) => str(v, 120).replace(/\d{9,}/g, "•••"); // phòng khi tên lẫn số CCCD
const num = (v: unknown) => (empty(v) || !isFinite(Number(v)) ? null : Math.max(0, Math.round(Number(v) * 100) / 100));
const CATS = ["GROWING_AREA", "FLYCAM", "PESTICIDE_STORAGE", "HARVEST_PROCESS", "INSECT_TRAP"]; // mục 4..8
function baseRow(p: any) {
  const v = p.ownerVendor || {}, W = new Set((p.documentWarnings || []).map((w: any) => w.code + "|" + (w.field || ""))), b = (x: boolean) => (x ? 1 : 0);
  const flags = [b(empty(p.location)), b(empty(p.targetMarket)), b(empty(p.appliedStandard)), b(!p.representativeFarmer),
    ...CATS.map((c) => (p.documentCheckedAt ? b(W.has("UNIT_IMAGE_MISSING|" + c)) : -1)),
    b(empty(v.representativeIdCardFrontImage)), b(empty(v.representativeIdCardBackImage)), b(!v.businessLicenseImages?.medias?.length)];
  const c = p.documentCheckedAt ? new Date(p.documentCheckedAt) : null;
  return { id: str(p.id, 64), code: str(p.code, 60), name: str(p.name), province: str(p.province?.name, 80), ward: str(p.ward?.name, 80), vendor: str(v.name), vendorId: str(v.id, 64),
    status: ["ACTIVE", "PENDING", "INACTIVE"].includes(p.status) ? p.status : "", crop: str(p.crop?.name, 80), farmerCount: num(p.totalFarmerCount), plotCount: num(p.totalPlotCount), areaM2: num(p.totalAreaM2),
    checkedAt: c && !isNaN(+c) ? c.toISOString() : null, flags, missing: 0, deep: null as any, scan: null as number | null };
}
async function deepOf(tok: string, pu: string) {
  const [F, P] = await Promise.all([gql(tok, Q_FARMERS, { pu }).then((d) => d.puFarmerAll || []), paged(tok, Q_PLOTS, (d) => d.puPlotList, { pu }, 50)]);
  const t = (v: unknown) => String(v ?? "").trim(), key = (v: string) => v.toLowerCase().replace(/\s+/g, "");
  const farmers = F.map((f: any) => ({ n: nm(f.fullName), i: +empty(f.idCardNumber), f: +!f.idCardFrontImage, b: +!f.idCardBackImage }));
  const G = new Map<string, any[]>();
  const plots = P.map((p: any) => {
    const pg = t(p.cadastrePage), pl = t(p.cadastrePlot), a = p.areaM2, c = p.cropCount;
    const r = { c: str(p.code, 60), o: nm(p.farmer?.fullName), img: +!p.legalImages?.medias?.length, pg: +!pg, pl: +!pl, t: +(empty(c) || Number(c) <= 0), a: +empty(a), z: +(!empty(a) && Number(a) === 0), d: 0, trees: num(c), area: num(a) };
    if (pg && pl) { const k = key(pg) + "|" + key(pl); G.set(k, [...(G.get(k) || []), r]); }
    return r;
  });
  const dups = [...G.values()].filter((g) => g.length > 1); dups.flat().forEach((r) => { r.d = 1; });
  const n = (L: any[], f: (x: any) => unknown) => L.filter(f).length;
  const s: any = { f: farmers.length, fNoId: n(farmers, (x) => x.i), fNoImg: n(farmers, (x) => x.f || x.b), p: plots.length, pNoImg: n(plots, (x) => x.img), pNoPage: n(plots, (x) => x.pg), pNoPlot: n(plots, (x) => x.pl), pNoTrees: n(plots, (x) => x.t), pNoArea: n(plots, (x) => x.a), pZero: n(plots, (x) => x.z), dup: dups.length };
  s.issues = s.fNoId + s.fNoImg + s.pNoImg + s.pNoPage + s.pNoPlot + s.pNoTrees + s.pNoArea + s.pZero + s.dup;
  s.dupPlots = dups.flat().map((r) => r.c).filter(Boolean).slice(0, 30);
  s.farmers = farmers.filter((x: any) => x.i || x.f || x.b).slice(0, 300);
  s.plots = plots.filter((x: any) => x.img || x.pg || x.pl || x.t || x.a || x.z || x.d).slice(0, 300);
  s.dupG = dups.slice(0, 50).map((g) => g.slice(0, 20).map((r) => r.c).filter(Boolean)).filter((g) => g.length > 1);
  return s;
}
const isScan = (n: unknown) => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s\-.]+/g, "_").includes("scan_hoso");
async function mediaOf(tok: string, id: string) {
  const d = await gql(tok, Q_MEDIA, { id }, true), m = d.productionUnit?.medias; if (!d.productionUnit) throw new FbError("error", "Không đọc được thư viện vùng");
  const sets = (Array.isArray(m) ? m : m ? [m] : []).filter(Boolean), all = sets.flatMap((x: any) => (x.medias || []).filter(Boolean)), ids = new Set(all.map((f: any) => String(f.id))), seen = new Set<string>(), g: Record<string, number> = {};
  sets.forEach((x: any) => (x.tags || []).forEach((t: any) => { const k = String(t?.name || "").trim().toUpperCase(); if (!CATS.includes(k)) return;
    (t.mediaIds || []).map(String).forEach((i: string) => { if (ids.has(i) && !seen.has(i)) { seen.add(i); g[k] = (g[k] || 0) + 1; } }); }));
  return { cats: CATS.map((k) => g[k] || 0), scan: all.filter((f: any) => !seen.has(String(f.id)) && isScan(f.fileName)).length };
}

const sigOf = (r: any) => JSON.stringify([r.status, r.checkedAt, r.flags, r.deep, r.farmerCount, r.plotCount, r.areaM2, r.name, r.code, r.vendor, r.scan ?? null]);
// thứ tự khóa trong deep khác bản extension, nên so theo giá trị chứ không so chuỗi thô
const canon = (v: any): any => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);

async function run(by: string, dry: boolean | "list") {
  const tok = await token(); if (!tok) throw new FbError("no_token", "Chưa có token FarmBase");
  const ranAt = new Date().toISOString(), U = JSON.parse((await secret(K_UNITS)) || '{"units":{}}'); U.units ||= {};
  // phạm vi: mọi tổ chức và vùng trên FarmBase mà token đọc được. Tổ chức mới, vùng mới tự hiện.
  const [vl, list] = await Promise.all([paged(tok, Q_VENDORS, (d) => d.vendorList, {}, 50),
    paged(tok, Q_UNITS, (d) => d.productionUnitList, { query: { sort: [{ direction: "DESC", field: "id" }] } }, 50)]);
  const vendors = vl.filter((v: any) => v.id && v.name).map((v: any) => ({ id: str(v.id, 64), name: str(v.name), on: v.enabled !== false }));
  const rows = list.map(baseRow).filter((r) => r.id && (r.status === "ACTIVE" || U.units[r.id]));
  const had = Object.keys(U.units).length;
  // đọc được quá ít so với đang có: gần như chắc là lỗi quyền, không ghi
  if (rows.length < had * 0.7) throw new FbError("too_few", "FarmBase chỉ trả " + rows.length + "/" + had + " vùng, giữ nguyên số liệu cũ");
  if (dry === "list") return { dry: true, had, vendors: vendors.map((v) => ({ ...v, units: list.filter((p: any) => p.ownerVendor?.id === v.id).reduce((a: any, p: any) => ({ ...a, [p.status]: (a[p.status] || 0) + 1 }), {}) })), noVendor: list.filter((p: any) => !vendors.some((v) => v.id === p.ownerVendor?.id)).map((p: any) => str(p.ownerVendor?.name) + "|" + p.status) };
  let i = 0, failed = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < rows.length) {
      const r = rows[i++], prev = U.units[r.id];
      const [d, m] = await Promise.allSettled([deepOf(tok, r.id), mediaOf(tok, r.id)]);
      // đọc lỗi phần nào thì giữ số cũ của phần đó
      if (d.status === "fulfilled") r.deep = d.value; else { r.deep = prev?.deep || { error: true }; failed++; }
      if (m.status === "fulfilled") { m.value.cats.forEach((n, j) => { r.flags[4 + j] = n > 0 ? 0 : 1; }); r.scan = m.value.scan; }
      else { if (prev?.flags?.length === 12) for (let j = 4; j < 9; j++) r.flags[j] = prev.flags[j]; r.scan = prev?.scan ?? -1; failed++; }
      r.missing = r.flags.filter((f: number) => f === 1).length;
    }
  }));
  if (failed > rows.length) throw new FbError("read_failed", "Đọc lỗi " + failed + " phần, giữ nguyên số liệu cũ");
  const same = (a: any, b: any) => sigOf(canon(a)) === sigOf(canon(b));
  const changed = rows.filter((r) => !U.units[r.id] || !same(U.units[r.id], r));
  const got = new Set(rows.map((r) => r.id)), gone = Object.keys(U.units).filter((k) => !got.has(k));
  const out = { ranAt, total: rows.length, updated: changed.length, added: changed.filter((r) => !U.units[r.id]).length, failed, gone: gone.length };
  if (dry) {
    const K = ["status", "checkedAt", "flags", "farmerCount", "plotCount", "areaM2", "name", "code", "vendor", "scan"], diff: Record<string, number> = {};
    const cnt = (d: any) => JSON.stringify(["f", "p", "fNoId", "fNoImg", "pNoImg", "pNoPage", "pNoPlot", "pNoTrees", "pNoArea", "pZero", "dup", "issues"].map((k) => d?.[k]));
    rows.forEach((r: any) => { const o = U.units[r.id]; if (!o) return; K.forEach((k) => { if (JSON.stringify(o[k] ?? null) !== JSON.stringify(r[k] ?? null)) diff[k] = (diff[k] || 0) + 1; }); if (cnt(o.deep) !== cnt(r.deep)) diff.deep = (diff.deep || 0) + 1; });
    return { ...out, dry: true, listed: list.length, had, diff, statuses: list.reduce((a: any, p: any) => ({ ...a, [p.status]: (a[p.status] || 0) + 1 }), {}) };
  }
  // đọc lại ngay trước khi ghi: extension hoặc người khác có thể vừa ghi bản mới hơn
  const N = JSON.parse((await secret(K_UNITS)) || '{"units":{}}'); N.units ||= {};
  const syncedAt = new Date().toISOString();
  rows.forEach((r) => { const p = N.units[r.id]; if (p?.ranAt && p.ranAt > ranAt) return; N.units[r.id] = { ...r, ranAt, syncedAt: p?.syncedAt && same(p, r) ? p.syncedAt : syncedAt, seenAt: syncedAt }; });
  N.syncedAt = syncedAt; N.via = "api";
  await save(K_UNITS, N);
  await save(K_LAST, { ranAt, syncedAt, key: "API FarmBase", sent: rows.length, counts: { updated: changed.length, same: rows.length - changed.length, old: 0, unmatched: 0, invalid: 0, vendors: vendors.map((v) => ({ name: v.name, on: v.on })) }, unmatched: [] }); // counts được API /fb trả nguyên cho app, bộ lọc tổ chức đọc ở đây
  // chỉ ghi nhật ký khi có thay đổi, để lịch mỗi giờ không làm đầy nhật ký
  if (changed.length) await db.from("activity_log").insert({ action: "farmbase_sync", col: "zones", doc_id: "farmbase", title: "Đồng bộ FarmBase", name: by, summary: "API FarmBase: " + rows.length + " vùng, thay đổi " + changed.length + (out.added ? ", vùng mới " + out.added : "") });
  return { ...out, syncedAt };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => ({}));
  const cron = req.headers.get("x-cron-key") || "";
  let by = "Lịch tự động";
  if (cron) { if (cron !== (await secret(K_CRON))) return json({ error: "forbidden" }, 403); }
  else {
    const { data: au } = await db.auth.getUser((req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""));
    if (!au?.user) return json({ error: "Chưa đăng nhập" }, 401);
    const { data: me } = await db.from("profiles").select("name,email,role,active,org_id").eq("id", au.user.id).maybeSingle();
    if (!me?.active || !["owner", "manager"].includes(me.role) || (me.org_id || BVI) !== BVI) return json({ error: "Chỉ owner, quản lý cập nhật được" }, 403);
    by = me.name || me.email;
    // bấm liên tục thì dùng luôn kết quả vừa có
    const last = JSON.parse((await secret(K_API)) || "null");
    if (last?.at && Date.now() - +new Date(last.at) < 60e3) return json(last.ok ? { ok: true, recent: true, ...last.out } : { error: last.error }, last.ok ? 200 : 502);
  }
  const at = new Date().toISOString();
  try {
    const out = await run(by, cron ? (body?.dry === "list" ? "list" : body?.dry === true) : false);
    if (!body?.dry) await save(K_API, { at, ok: true, out });
    return json({ ok: true, ...out });
  } catch (e) {
    const code = e instanceof FbError ? e.code : "server", msg = e instanceof FbError ? e.message : "Lỗi máy chủ";
    if (!(cron && body?.dry)) await save(K_API, { at, ok: false, code, error: msg }).catch(() => {});
    return json({ error: msg, code }, 502);
  }
});
