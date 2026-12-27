// Chụp ảnh cho trang Hướng dẫn đơn vị (hd-ui.js) từ dữ liệu mẫu, lưu vào huong-dan/don-vi/*.jpg.
// Chạy: node tools/anh-huong-dan/chup.js [tên ảnh ...]   (không ghi tên thì chụp hết)
// Cần python3 và playwright (có Chromium). Không gọi Supabase thật.
const L = require("./lib");
const fs = require("fs");
const path = require("path");
const OUT = path.join(L.ROOT, "huong-dan", "don-vi");
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);

// gắn id tạm cho phần tử tìm bằng hàm, để đánh dấu
const tag = (page, fn, id = "hdx") => page.evaluate(([f, id]) => { document.querySelectorAll("#" + id).forEach(x => x.removeAttribute("id")); const el = (0, eval)(f)(); if (el) el.id = id; return !!el; }, [fn.toString(), id]);
async function snap(page, name, o = {}) {
  const vp = page.viewportSize();
  // đầu trang dính (sticky) và nút ? làm lệch ảnh chụp cả trang
  await page.evaluate(fab => { let st = document.getElementById("hdShotCss"); if (!st) { st = document.createElement("style"); st.id = "hdShotCss"; document.head.appendChild(st); } st.textContent = "header.top{position:static!important}" + (fab ? "" : "#hdFab,#hdHint{display:none!important}"); }, !!o.fab);
  let clip = null;
  if (o.sel) {
    const r = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: "start" }); window.scrollBy(0, -80); const b = e.getBoundingClientRect(); return { y: b.top + scrollY, h: b.height }; }, o.sel);
    await page.waitForTimeout(250);
    if (r) { const y = Math.max(0, r.y - (o.before ?? 60)); clip = { x: 0, y, width: vp.width, height: o.h || Math.min(Math.max(r.h + (o.before ?? 60) + (o.after ?? 40), 240), vp.height * 1.6) }; }
  } else if (o.y != null || o.h) clip = { x: 0, y: o.y || 0, width: vp.width, height: o.h || vp.height };
  const file = path.join(OUT, name + ".jpg");
  if (clip) await page.screenshot({ path: file, type: "jpeg", quality: 78, clip, fullPage: true });
  else await page.screenshot({ path: file, type: "jpeg", quality: 78 });
  console.log("đã chụp", name, Math.round(fs.statSync(file).size / 1024) + " KB");
}
const drawerTo = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: "center" }); }, sel);

// hàm admin-users giả: danh sách tài khoản lấy từ dữ liệu mẫu
async function accounts(page) {
  const users = await page.evaluate(() => window.__FX.tables.profiles);
  await page.context().route(/functions\/v1\/admin-users/, r => r.fulfill({ contentType: "application/json", body: JSON.stringify({ users }) }));
  await page.reload(); await page.waitForTimeout(1500);
}

const SHOTS = {
  "b-dang-nhap": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => { showLogin(); document.getElementById("subnav").style.display = "none"; }); await p.waitForTimeout(300); await snap(p, "b-dang-nhap", { h: 620 }); } },
  "b-doi-mat-khau": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => { showChangePw(true); document.getElementById("subnav").style.display = "none"; }); await p.waitForTimeout(300); await snap(p, "b-doi-mat-khau", { h: 680 }); } },
  "b-menu": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await L.mark(p, ["#subnav"], 2); await snap(p, "b-menu", { h: 360 }); } },
  "b-nut-hoi": { o: { mobile: true, hash: "viec-fb", quiet: false }, run: async p => { await p.waitForTimeout(2600); await snap(p, "b-nut-hoi", { y: 844 - 470, h: 470, fab: 1 }); } },
  "cv-tab": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await L.mark(p, ["#vjRoot .vnav"]); await snap(p, "cv-tab", { h: 640 }); } },
  "cv-hom-nay": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => window.JobsUI.go("tat-ca")); await p.waitForTimeout(600); await L.mark(p, ["#tdB"]); await snap(p, "cv-hom-nay", { sel: "#tdB" }); } },
  "cv-mau": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => window.JobsUI.go("tat-ca")); await p.waitForTimeout(400); await p.click("[data-k=late]>summary"); await p.waitForTimeout(300); await tag(p, () => [...document.querySelectorAll("#vjRoot details")].find(d => /Trễ hạn/.test(d.querySelector("summary")?.textContent || ""))); await L.mark(p, ["#hdx"]); await snap(p, "cv-mau", { sel: "#hdx" }); } },
  "cv-danh-sach": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => window.JobsUI.go("tat-ca")); await p.waitForTimeout(400); await p.click("[data-view=list]"); await p.waitForTimeout(500); await L.mark(p, ["[data-view=list]"]); await snap(p, "cv-danh-sach", { sel: "[data-view=list]", h: 900 }); } },
  "vu-o-so": { o: { hash: "vung-fb" }, run: async p => { await tag(p, () => document.querySelector("[data-fbk=late]").parentElement); await L.mark(p, ["#hdx", "#fbuCrit"]); await snap(p, "vu-o-so", { y: 150, h: 720 }); } },
  "vu-the": { o: { mobile: true, hash: "vung-fb" }, run: async p => { await tag(p, () => { return document.querySelector("[data-fr=fb1]"); }); await L.mark(p, ["#hdx"]); await snap(p, "vu-the", { sel: "#hdx", before: 30 }); } },
  "vu-chi-tiet": { o: { mobile: true, hash: "vung-fb" }, run: async p => { await p.click("[data-fbd=fb1]"); await p.waitForTimeout(600); await snap(p, "vu-chi-tiet"); } },
  "vu-lich": { o: { mobile: true, hash: "vung-fb" }, run: async p => { await p.click("[data-fbv=cal]"); await p.waitForTimeout(600); await snap(p, "vu-lich", { sel: "[data-fbv=cal]", h: 1000 }); } },
  "kq-dau-trang": { o: { hash: "kq-fb" }, run: async p => { await snap(p, "kq-dau-trang", { y: 150, h: 590 }); } },
  "kq-van-phong": { o: { hash: "kq-fb" }, run: async p => { await tag(p, () => document.querySelector("#kqRoot .desk").closest("section,.office,.vp") || document.querySelector("#kqRoot .desk").parentElement.parentElement); await snap(p, "kq-van-phong", { sel: "#hdx", before: 50, h: 640 }); } },
  "kq-bao-vang": { o: { mobile: true, hash: "kq-fb" }, run: async p => { await p.click("#kqAway"); await p.waitForTimeout(600); await snap(p, "kq-bao-vang"); } },
  "kg-trang": { o: { mobile: true, hash: "khach-giu" }, run: async p => { await L.mark(p, ["#khRoot [data-newc]"]); await snap(p, "kg-trang"); } },
  "kg-ghi-nhan": { o: { mobile: true, hash: "khach-giu" }, run: async p => { await p.click("#khRoot [data-newc]"); await p.waitForTimeout(600); await snap(p, "kg-ghi-nhan", { sel: "#cNew", h: 900 }); } },
  "td-bat-dau": { o: { mobile: true, file: "thuc-dia.html", hash: "hom-nay", hour: "07:20", fx: f => { f.tables.fw_logs = []; f.tables.fw_tasks.forEach(t => t.status = "open"); } }, run: async p => { await p.waitForTimeout(1200); await L.mark(p, ["#bStart"]); await snap(p, "td-bat-dau", { h: 760 }); } },
  "td-check-in": { o: { mobile: true, file: "thuc-dia.html", hash: "hom-nay" }, run: async p => { await p.waitForTimeout(1500); await L.mark(p, ["#bCi"]); await snap(p, "td-check-in", { h: 640 }); } },
  "td-ke-hoach": { o: { mobile: true, file: "thuc-dia.html", hash: "ke-hoach" }, run: async p => { await p.waitForTimeout(900); await p.tap("#pNew"); await p.waitForTimeout(300); const k = await p.$$("[data-pk]"); if (k[0]) await k[0].tap(); await p.waitForTimeout(200); await snap(p, "td-ke-hoach"); } },
  "td-khach": { o: { mobile: true, file: "thuc-dia.html", hash: "khach" }, run: async p => { await p.waitForTimeout(1200); await snap(p, "td-khach", { h: 760 }); } },
  "dh-ma": { o: { mobile: true, hash: "dieu-hanh" }, run: async p => { await p.click("#dhRoot [data-tab=mvt]"); await p.waitForTimeout(500); await L.mark(p, ["#dhRoot [data-tab=mvt]"]); await snap(p, "dh-ma"); } },
  "dh-sales": { o: { mobile: true, hash: "dieu-hanh" }, run: async p => { await p.click("#dhRoot [data-tab=sales]"); await p.waitForTimeout(500); await L.mark(p, ["#dhRoot [data-tab=sales]"]); await snap(p, "dh-sales"); } },
  "dh-viec-lon": { o: { mobile: true, hash: "dieu-hanh" }, run: async p => { await p.click("#dhRoot [data-tab=viec]"); await p.waitForTimeout(500); await L.mark(p, ["#dhRoot [data-tab=viec]"]); await snap(p, "dh-viec-lon"); } },
  "tk-xem-nhu": { o: { mobile: true, as: "own", hash: "viec-fb" }, run: async p => { await accounts(p); await p.evaluate(() => openMe()); await p.waitForTimeout(700); await snap(p, "tk-xem-nhu"); } },
  "tk-bao-cao": { o: { mobile: true, as: "own", hash: "tai-khoan" }, run: async p => { await accounts(p); await p.waitForTimeout(500); await snap(p, "tk-bao-cao", { sel: "#repAcc", before: 20 }); } },
  "td-giam-sat": { o: { mobile: true, file: "thuc-dia.html", hash: "giam-sat", as: "dung" }, run: async p => { await p.waitForTimeout(1800); await snap(p, "td-giam-sat"); } },
  "sk-danh-sach": { o: { mobile: true, hash: "su-kien" }, run: async p => { await L.mark(p, ["#coEvNew"]); await snap(p, "sk-danh-sach", { h: 760 }); } },
  "sk-checklist": { o: { mobile: true, hash: "su-kien" }, run: async p => { await p.click("[data-ev=e1]"); await p.waitForTimeout(700); await drawerTo(p, "#ck_t"); await p.waitForTimeout(200); await snap(p, "sk-checklist"); } },
  "tt-xac-nhan": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => window.JobsUI.go("sua/j6")); await p.waitForTimeout(700); await await L.mark(p, ["#eConf"]); await snap(p, "tt-xac-nhan"); } },
  "tt-them-viec": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.click("[data-new]"); await p.waitForTimeout(700); await snap(p, "tt-them-viec"); } },
  "tt-bao-cao-tien-do": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => window.JobsUI.go("sua/j1")); await p.waitForTimeout(700); await p.fill("#eP", "Đã thu thêm 2 hộ, còn 2 hộ hẹn chiều mai"); await drawerTo(p, "#eP"); await L.mark(p, ["#ePS"]); await snap(p, "tt-bao-cao-tien-do"); } },
  "tt-bao-cao-nhanh": { o: { mobile: true, hash: "viec-fb", hour: "16:10" }, run: async p => { await L.mark(p, ["#dqB"]); await snap(p, "tt-bao-cao-nhanh-nut", { sel: "#dqB", before: 140, h: 300 }); await L.unmark(p); await p.click("#dqB"); await p.waitForTimeout(700); await snap(p, "tt-bao-cao-nhanh"); } },
  "tt-viec-con": { o: { mobile: true, hash: "viec-fb" }, run: async p => { await p.evaluate(() => window.JobsUI.go("sua/j1")); await p.waitForTimeout(700); await drawerTo(p, "#eSubIn"); await L.mark(p, ["#eSubIn"]); await snap(p, "tt-viec-con"); } },
  "tt-buoc-tiep": { o: { mobile: true, hash: "vung-fb" }, run: async p => { await p.click("[data-fgq=fb1]"); await p.waitForTimeout(700); await snap(p, "tt-buoc-tiep"); } }
};

(async () => {
  const srv = await L.serve(); const b = await L.chromium.launch();
  try {
    for (const [k, s] of Object.entries(SHOTS)) {
      if (only.length && !only.includes(k)) continue;
      const { ctx, page } = await L.open(b, s.o);
      try { await page.waitForTimeout(800); await s.run(page); } catch (e) { console.log("LỖI", k, e.message.split("\n")[0]); }
      await ctx.close();
    }
  } finally { await b.close(); srv.kill(); }
})();
