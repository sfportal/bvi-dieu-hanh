// Chụp ảnh cho trang Hướng dẫn đơn vị (hd-ui.js) từ dữ liệu mẫu, lưu vào huong-dan/don-vi/<mã hướng dẫn>-<bước>.jpg.
// Chạy: node tools/anh-huong-dan/chup.js [mã hướng dẫn ...]   (không ghi mã thì chụp hết, mỗi lần 4 hướng dẫn)
// Mỗi hướng dẫn là một luồng trong FLOWS; mỗi lần gọi S(chỗ khoanh đỏ) là một ảnh, đúng thứ tự các bước trong hd-ui.js.
// Mọi ảnh cùng khổ 780x940 để trang hướng dẫn thẳng hàng. Cần python3 và playwright (có Chromium). Không gọi Supabase thật.
const L = require("./lib");
const fs = require("fs");
const path = require("path");
const OUT = path.join(L.ROOT, "huong-dan", "don-vi");
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const W = 390, H = 470;

// Chụp một bước: khoanh đỏ các chỗ trong sels (selector Playwright), cắt khung quanh chỗ đầu tiên.
// o: at = "top" giữ đầu trang, dy = dời khung cắt, nav = giữ thanh dưới, fab = giữ nút ?, pad, keep = không cuộn, desk = khung cắt máy tính {w,h}
async function step(page, name, sels, o = {}) {
  await page.evaluate(o => {
    let st = document.getElementById("hdShotCss"); if (!st) { st = document.createElement("style"); st.id = "hdShotCss"; document.head.appendChild(st); }
    st.textContent = "header.top,.vabar{position:static!important}*{scroll-behavior:auto!important;caret-color:transparent!important}#toast,.toast{display:none!important}" + (o.fab ? "" : "#hdFab,#hdHint{display:none!important}") + (o.nav ? "" : "nav.bot,.bot,.bnav,#bnav,.botnav,.tabbar{display:none!important}");
  }, { fab: !!o.fab, nav: !!o.nav });
  sels = [].concat(sels || []);
  const vp = page.viewportSize(), w = o.desk ? o.desk.w : W, h = o.desk ? o.desk.h : H;
  if (sels.length && !o.keep) await page.locator(sels[0]).first().evaluate((e, top) => e.scrollIntoView({ block: top ? "start" : "center" }), !!o.start);
  if (o.at === "top") await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(250);
  const B = [];
  for (const s of sels) { const b = await page.locator(s).first().boundingBox(); if (b) B.push(b); else console.log("  không thấy", name, s); }
  const pad = o.pad ?? 4;
  await page.evaluate(([B, pad, vw]) => B.forEach(r => {
    const m = document.createElement("div"); m.className = "hd-mark"; const x = Math.max(3, r.x - pad), x2 = Math.min(vw - 3, r.x + r.width + pad);
    Object.assign(m.style, { position: "fixed", left: x + "px", top: r.y - pad + "px", width: x2 - x + "px", height: r.height + pad * 2 + "px", border: "3px solid #e11d48", borderRadius: "9px", zIndex: 2147483647, pointerEvents: "none", boxSizing: "border-box", boxShadow: "0 0 0 4px rgba(225,29,72,.18)" });
    document.body.appendChild(m);
  }), [o.nomark ? [] : B, pad, vp.width]);
  let y = 0, x = 0;
  if (B[0] && o.at !== "top") { const t = B[0]; y = t.height > h - 60 ? t.y - 24 : t.y + t.height / 2 - h / 2; x = o.desk ? t.x + t.width / 2 - w / 2 : 0; }
  y = Math.round(Math.max(0, Math.min(y + (o.dy || 0), vp.height - h))); x = Math.round(Math.max(0, Math.min(x + (o.dx || 0), vp.width - w)));
  await page.screenshot({ path: path.join(OUT, name + ".jpg"), type: "jpeg", quality: 72, clip: { x, y, width: w, height: h } });
  await L.unmark(page);
}
const wait = (p, n = 500) => p.waitForTimeout(n);
// hàm admin-users giả: danh sách tài khoản lấy từ dữ liệu mẫu
async function accounts(page) {
  const users = await page.evaluate(() => window.__FX.tables.profiles);
  await page.context().route(/functions\/v1\/admin-users/, r => r.fulfill({ contentType: "application/json", body: JSON.stringify({ users }) }));
  await page.reload(); await wait(page, 1500);
}
const DESK = { w: 664, h: 800 };
const fld = (hash, o = {}) => ({ mobile: true, file: "thuc-dia.html", hash, ...o });
const fresh = f => { f.tables.fw_logs = []; f.tables.fw_tasks.forEach(t => t.status = "open"); };
const app = (hash, as = "an", o = {}) => ({ mobile: true, hash, as, ...o });
// ảnh chụp mẫu: một khung xanh đơn sắc, không dùng ảnh thật
async function photo(page) { return Buffer.from(await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 480; c.height = 360; const g = c.getContext("2d"), a = g.createLinearGradient(0, 0, 0, 360); a.addColorStop(0, "#bfe3f5"); a.addColorStop(.5, "#dff0d8"); a.addColorStop(.51, "#4d8b4f"); a.addColorStop(1, "#23592f"); g.fillStyle = a; g.fillRect(0, 0, 480, 360); g.fillStyle = "#fff"; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.fillText("Ảnh mẫu", 240, 290); return c.toDataURL("image/jpeg", .8).split(",")[1]; }), "base64"); }

const FLOWS = {
  // ---------- bắt đầu ----------
  "dang-nhap": [app("viec-fb"), async (p, S) => {
    await p.evaluate(() => { showLogin(); document.getElementById("subnav").style.display = "none"; }); await wait(p, 300); await S("button:has-text('Đăng nhập')", { dy: -60 });
    await p.evaluate(() => showChangePw(true)); await wait(p, 300); await S("button:has-text('Lưu mật khẩu')", { dy: -60 });
    await p.reload(); await wait(p, 1500); await S("#subnav", { at: "top", pad: 0 });
  }],
  "nut-hoi": [app("viec-fb", "an", { quiet: false }), async (p, S) => {
    await wait(p, 2600); await S("#hdFab", { fab: 1, nav: 1, keep: 1 });
    await p.click("#hdHint .n"); await p.click("#hdFab"); await wait(p, 300); await S("#hdMenu button >> nth=0", { fab: 1, nav: 1, keep: 1 });
    await p.click("#hdMenu button >> nth=0"); await wait(p, 1100); await S("#hdTour [data-hdn]", { keep: 1 });
  }],
  "doi-mat-khau": [app("viec-fb"), async (p, S) => {
    await S(".who, #who, header.top button >> nth=0", { at: "top" });
    await p.evaluate(() => openMe()); await wait(p, 600); await S("button:has-text('Đổi mật khẩu')");
    await p.click("button:has-text('Đổi mật khẩu')"); await wait(p, 500); await S("button:has-text('Lưu mật khẩu')", { dy: -60 });
  }],
  // ---------- công việc ----------
  "viec-nhan": [app("viec-fb"), async (p, S) => {
    await S("[data-go=toi]", { at: "top" });
    await S("[data-take=j6]");
    await p.click("[data-ed=j6]"); await wait(p, 700); await S("#eConf");
  }],
  "viec-tao": [app("viec-fb", "dung"), async (p, S) => {
    await S("[data-new]", { at: "top" });
    await p.click("[data-new]"); await wait(p, 600); await S("#layer [data-tp='0']", { dy: 60 });
    await p.click("#layer [data-tp='0']"); await wait(p, 300); await p.click("#layer [data-w=u-an]"); await wait(p, 200); await p.click("#layer [data-d] >> nth=1"); await wait(p, 200); await S(["#layer [data-w=u-an]", "#layer [data-d] >> nth=1"], { dy: 40 });
    await S("#layer button:has-text('Lưu việc')");
  }],
  "viec-tien-do": [app("viec-fb"), async (p, S) => {
    await S("[data-ed=j1]");
    await p.click("[data-ed=j1]"); await wait(p, 600); await p.fill("#eP", "Đã thu thêm 2 hộ, còn 2 hộ hẹn chiều mai"); await S(["#eP", "#ePS"]);
    await S("[data-esub=s1]", { pad: 6 });
    await S("#eSt");
  }],
  "bao-cao-nhanh": [app("viec-fb", "an", { hour: "16:10" }), async (p, S) => {
    await S("#dqB", { at: "top" });
    await p.click("#dqB"); await wait(p, 600); await S("[data-dq=j9]", { pad: 6 });
    await p.fill("#dq1", "Thu giấy tờ thêm 2 hộ, gọi hội trường"); await S(["#dq1", "#dq2", "#dq3"], { dy: 90 });
    await S("#dqS");
  }],
  "viec-xem": [app("viec-fb", "dung"), async (p, S) => {
    await p.evaluate(() => JobsUI.go("tat-ca")); await wait(p); await S("[data-go=tat-ca]", { at: "top" });
    await p.click("[data-k=late]>summary"); await wait(p, 300); await S("[data-k=late]>summary", { dy: 120 });
    await p.click("[data-view=list]"); await wait(p, 400); await S("[data-view=list]", { dy: 150 });
    await S("[data-k=done]>summary, summary:has-text('Đã xong')", { start: 0 });
  }],
  // ---------- việc lớn ----------
  "vl-tao": [app("dieu-hanh", "dung"), async (p, S) => {
    await S("#dhRoot [data-tab=viec]", { at: "top" });
    await p.click("#dhRoot [data-tab=viec]"); await wait(p, 400); await S("[data-a=gn]", { at: "top" });
    await p.click("[data-a=gn]"); await wait(p, 400); await S("[data-a=gp][data-id='3']");
    await p.click("[data-a=gp][data-id='3']"); await wait(p, 300); await S(["[data-f=name]", "[data-f=due]", "[data-f=pid]"], { dy: 120 });
    await S("[data-f=steps]");
    await S("[data-a=gs]");
  }],
  "vl-giao": [app("dieu-hanh", "dung"), async (p, S) => {
    await p.click("#dhRoot [data-tab=viec]"); await wait(p, 400); await S("[data-a=tn][data-i='0']");
    await p.click("[data-a=tn][data-i='0']"); await wait(p, 400); await S(["#dhRoot [data-f=who]", "#dhRoot [data-f=due]"]);
    await S("[data-a=ts]");
    await p.click("[data-a=ts]"); await wait(p, 900); await S("#dhRoot a[data-job]:has-text('Chốt ngày')");
  }],
  "vl-nhan": [app("dieu-hanh"), async (p, S) => {
    await p.click("#dhRoot [data-tab=viec]"); await wait(p, 400); await S("#dhRoot [data-tab=viec]", { at: "top" });
    await S("[data-a=tn][data-i='0']");
    await p.click("[data-a=tn][data-i='0']"); await wait(p, 400); await S(["#dhRoot [data-f=due]", "[data-a=ts]"], { dy: 60 });
    await p.click("[data-a=ts]"); await wait(p, 900); await S("#dhRoot [data-a=td]");
  }],
  "vl-gan": [app("dieu-hanh"), async (p, S) => {
    await p.click("#dhRoot [data-tab=viec]"); await wait(p, 400); await S("[data-lk=g2]");
    await p.selectOption("[data-lk=g2]", { index: 1 }); await wait(p, 900); await S("#dhRoot a[data-job]:has-text('Thu giấy tờ')");
  }],
  "vl-xem": [app("dieu-hanh", "dung"), async (p, S) => {
    await p.click("#dhRoot [data-tab=viec]"); await wait(p, 400); await S("#dhRoot .xc:has([data-id=g1]) >> text=Nguy cơ trễ >> nth=-1", { dy: 60 });
    await S("#dhRoot [data-a=gt][data-id=g2]", { dy: 60 });
    await p.click("#dhRoot summary:has-text('Cách dự kiến')"); await wait(p, 300); await S("#dhRoot summary:has-text('Cách dự kiến')", { dy: 120 });
  }],
  // ---------- mã vùng trồng ----------
  "ma-ghi": [app("dieu-hanh"), async (p, S) => {
    await p.click("#dhRoot [data-tab=mvt]"); await wait(p, 400); await S("#dhRoot [data-tab=mvt]", { at: "top" });
    await S("#dhRoot [data-u=fb1]");
    await p.click("#dhRoot [data-u=fb1]"); await wait(p, 500); await S("[data-gu2=fb1]");
    await p.click("[data-gu2=fb1]"); await wait(p, 500); await S("[data-q=r] >> nth=0", { dy: 120 });
    await p.click("[data-q=r] >> nth=0"); await wait(p, 300); await p.click("text=Không vướng"); await wait(p, 200); await p.click("[data-q=d] >> nth=1"); await wait(p, 300); await S(["[data-q=d] >> nth=1", "text=Không vướng"]);
    await S("[data-send]");
  }],
  "vung-thieu": [app("vung-fb"), async (p, S) => {
    await S(["[data-fbk=hs]", "[data-fbk=dp]"]);
    await p.click("[data-fbk=dp]"); await wait(p, 400); await S("#fbuCrit");
    await S("[data-fbd=fb1]");
    await p.click("[data-fbd=fb1]"); await wait(p, 600); await S("#layer h3 >> nth=0", { nomark: 1, dy: 160 });
  }],
  "vung-zalo": [app("vung-fb"), async (p, S) => {
    await p.click("[data-fbd=fb1]"); await wait(p, 600); await S("#fbZm");
    await S("#fbZc");
  }],
  "vung-lich": [app("vung-fb"), async (p, S) => {
    await S("[data-fbv=cal]");
    await p.click("[data-fbv=cal]"); await wait(p, 600); await S("[data-fbv=cal]", { start: 1, nomark: 1, dy: 60 });
  }],
  // ---------- khách ----------
  "kh-them": [app("khach-giu"), async (p, S) => {
    await S("#khRoot [data-newc]", { at: "top" });
    await p.click("#khRoot [data-newc]"); await wait(p, 500); await p.fill("#cNew [data-f=name]", "HTX Nông nghiệp Demo"); await S("#cNew [data-f=name]", { dy: 130 });
    await p.fill("#cNew [data-f=cname]", "Anh Minh"); await S(["#cNew [data-f=cname]", "#cNew [data-f=phone]"], { dy: 60 });
    await S("#cNew [data-a=cs]");
  }],
  "kh-lien-he": [app("khach-giu"), async (p, S) => {
    await S("#khRoot [data-kst=call]", { at: "top" });
    await S("#khRoot [data-gc=c0]");
    await p.click("#khRoot [data-gc=c0]"); await wait(p, 500); await S("[data-q=r][data-v=quote]");
    await p.click("[data-q=r][data-v=quote]"); await wait(p, 300); await S("[data-q=d] >> nth=1");
    await p.click("[data-q=d] >> nth=1"); await wait(p, 200); await p.fill("[data-qx]", "Gọi hỏi ý kiến về báo giá"); await S(["[data-qx]", "[data-send]"], { dy: 80 });
  }],
  "kh-ghi-chu": [app("khach-giu"), async (p, S) => {
    await S("#khRoot [data-a=nt][data-id=c0]");
    await p.click("#khRoot [data-a=nt][data-id=c0]"); await wait(p, 500); await p.fill("#khRoot [data-f=t]", "Khách hẹn chốt sau khi xem vườn mẫu"); await S(["#khRoot [data-f=t]", "#khRoot [data-a=ns]"], { dy: 60 });
    await p.click("#khRoot [data-a=ns]"); await wait(p, 4000); await S("#khRoot >> text=Khách hẹn chốt sau khi xem vườn mẫu >> nth=0");
  }],
  "kh-thong-tin": [app("khach-giu"), async (p, S) => {
    await S("#khRoot [data-a=ce][data-id=c0]");
    await p.click("#khRoot [data-a=ce][data-id=c0]"); await wait(p, 500); await S("#khRoot [data-f=phone]");
    await S("#khRoot [data-a=cs]");
  }],
  "kh-gia-han": [app("khach-giu", "dung"), async (p, S) => {
    await S("#khRoot [data-kst=soon]", { at: "top" });
    await p.click("#khRoot [data-a=ce][data-id=c1]"); await wait(p, 500); await S("#khRoot [data-f=ext]", { pad: 6 });
    await p.check("#khRoot [data-f=ext]"); await S("#khRoot [data-a=cs]");
  }],
  // ---------- thực địa ----------
  "td-mo": [app("viec-fb"), async (p, S, o) => {
    await S("a:has-text('Đi thực địa')", { nav: 1, keep: 1 });
    await o.next(fld("hom-nay", { hour: "07:20", fx: fresh })); await S("#bStart", { at: "top", nav: 1 });
    await o.next(fld("them")); await S("a:has-text('Về BVI Điều hành')", { nav: 1 });
  }],
  "td-ke-hoach": [fld("ke-hoach"), async (p, S) => {
    await S("#pNew", { at: "top" });
    await p.tap("#pNew"); await wait(p); await p.tap("[data-d='2026-12-24']"); await wait(p, 200); await S("[data-d='2026-12-24']", { dy: 100 });
    await p.tap("[data-pk=c0]"); await wait(p, 200); await S("[data-pk=c0]");
    await p.fill("#plT", "Thu giấy tờ 3 hộ còn thiếu"); await S("#plT");
    await S("#plS");
  }],
  "td-check-in": [fld("hom-nay"), async (p, S) => {
    await S("#bCi", { dy: -60 });
    await p.tap("#bCi"); await wait(p, 600); await p.selectOption("#sWho", { index: 1 }); await wait(p, 300); await S("#sWho", { dy: 120 });
    const b = await photo(p); await p.setInputFiles("#sLib", [1, 2, 3].map(i => ({ name: i + ".jpg", mimeType: "image/jpeg", buffer: b }))); await wait(p, 900); await S("#sShot");
    await S("[data-sr] >> nth=0", { dy: 60 });
    await S("[data-nx='2026-12-26']");
    await S("#sSave");
  }],
  "td-khach": [fld("khach"), async (p, S) => {
    await S("[data-kf=due]", { at: "top" });
    await S(["[data-kci=c0]", "[data-knt=c0]"]);
    await p.tap("[data-kh=c0]"); await wait(p, 700); await S("#sheet", { nomark: 1, keep: 1 });
    await p.reload(); await wait(p, 1500); await S("#kAdd", { at: "top" });
  }],
  "td-ket-thuc": [fld("hom-nay", { hour: "17:05" }), async (p, S) => {
    await S("#bEnd", { at: "top" });
    await p.tap("#bEnd"); await wait(p, 600); await S("#sNote");
    await S("#sSave");
  }],
  "td-nhac": [fld("them"), async (p, S) => {
    await p.evaluate(() => { Object.defineProperty(Notification, "permission", { get: () => "default", configurable: true }); location.hash = "khach"; }); await wait(p); await p.evaluate(() => { location.hash = "them"; }); await wait(p);
    await S("#bNtf");
  }],
  "td-giam-sat": [fld("giam-sat", { as: "dung", hour: "10:30", fx: f => { f.tables.fw_logs.forEach(l => l.by = "u-an"); f.tables.fw_tasks.forEach(t => t.assignee = "u-an"); } }), async (p, S) => {
    await S("#mDay", { at: "top" });
    await S("[data-p=u-an]", { dy: 60 });
    await p.tap("[data-p=u-an]"); await wait(p, 1200); await S("h2:has-text('Nhật ký'), .tl >> nth=0", { nomark: 1, dy: 60 });
  }],
  "td-giao": [fld("giam-sat", { as: "dung" }), async (p, S) => {
    await S("#mAssign", { at: "top" });
    await p.tap("#mAssign"); await wait(p, 600); await p.fill("#tTitle", "Gặp HTX Demo chốt danh sách hộ"); await S(["#tWho", "#tTitle"], { dy: 90 });
    await S(["#tPl", "#tDue"], { dy: 60 });
    await S("#tSave");
  }],
  "td-khung": [{ hash: "thuc-dia", as: "own" }, async (p, S) => {
    await S("#fwPhone", { desk: DESK });
    await p.click("#fwPhone"); await wait(p, 2200); await S("#phX", { desk: DESK, keep: 1, dx: -120 });
  }],
  // ---------- kết quả tháng, nghỉ ----------
  "kq-xem": [app("kq-fb"), async (p, S) => {
    await S("#kqRoot h1, #kqRoot .kh", { at: "top", nomark: 1 });
    await S("#kqRoot .desk", { nomark: 1 });
    await S("#kqRoot summary:has-text('Xem cách tính')");
  }],
  "bao-vang": [app("kq-fb"), async (p, S) => {
    await S("#kqAway");
    await p.click("#kqAway"); await wait(p, 500); await S(["#awF", "#awT", "#awK"], { dy: 60 });
    await S("#awS");
  }],
  // ---------- sự kiện ----------
  "sk-them": [app("su-kien", "dung"), async (p, S) => {
    await S("#coEvNew", { at: "top" });
    await p.click("#coEvNew"); await wait(p, 500); await p.fill("#e_title", "Tập huấn mã vùng trồng"); await S(["#e_title", "#e_date"], { dy: 160 });
    await S("#layer button:has-text('Lưu')");
  }],
  "sk-lam": [app("su-kien", "dung"), async (p, S) => {
    await S("[data-ev=e1]");
    await p.click("[data-ev=e1]"); await wait(p, 600); await S("[data-ck=k3]", { pad: 6 });
    await p.reload(); await wait(p, 1500); await p.click("[data-cef=miss]"); await wait(p, 300); await S("[data-cef=miss]");
    await p.click("[data-ev]"); await wait(p, 500); await S(["#e_sum", "#e_att"], { dy: 60 });
  }],
  // ---------- owner ----------
  "tk-xem-nhu": [app("viec-fb", "own"), async (p, S) => {
    await accounts(p); await S(".who, #who, header.top button >> nth=0", { at: "top" });
    await p.evaluate(() => openMe()); await wait(p, 700); await S("#meAs");
    await p.click("[data-as=u-an]"); await wait(p, 2500); await S(["#vaSel", "#vaOut"], { at: "top" });
  }],
  "tk-bao-cao": [app("tai-khoan", "own"), async (p, S) => {
    await accounts(p); await S("[data-g=g-qt]:visible", { nav: 1, keep: 1 });
    await S("#repAcc input[type=checkbox] >> nth=0", { pad: 6 });
  }],
  "tk-gan": [app("tai-khoan", "own"), async (p, S) => {
    await accounts(p); await S("text=Phạm Văn Cường >> nth=0");
    await p.click("text=Phạm Văn Cường >> nth=0"); await wait(p, 600); await S("#layer select >> nth=0");
  }],
  "tk-nhac": [fld("giam-sat", { as: "own" }), async (p, S) => {
    await S("a:has-text('Nhắc việc, GPS')", { at: "top" });
    await p.tap("a:has-text('Nhắc việc, GPS')"); await wait(p, 900); await S(["#rAdd", "#rPre"]);
    await p.tap("#rAdd"); await wait(p, 500); await S("button:visible:has-text('Lưu') >> nth=0");
  }]
};

(async () => {
  const srv = await L.serve(), b = await L.chromium.launch(), Q = Object.entries(FLOWS).filter(([k]) => !only.length || only.includes(k)); let bad = 0;
  const one = async ([k, [o, run]]) => {
    let { ctx, page } = await L.open(b, o), n = 0; await wait(page, 700);
    const next = async o2 => { await ctx.close(); ({ ctx, page } = await L.open(b, o2)); await wait(page, 700); };
    try { await run(page, (sels, x) => step(page, k + "-" + (++n), sels, x), { next }); console.log("đã chụp", k, n + " ảnh"); } catch (e) { bad++; console.log("LỖI", k, "sau ảnh", n, e.message.split("\n").slice(0, 3).join(" ").slice(0, 300)); }
    await ctx.close();
  };
  try { await Promise.all([0, 1, 2, 3].map(async () => { while (Q.length) await one(Q.shift()); })); } finally { await b.close(); srv.kill(); }
  process.exit(bad ? 1 : 0);
})();
