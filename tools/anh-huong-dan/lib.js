// Mở app với Supabase giả và dữ liệu mẫu, dùng cho chụp ảnh hướng dẫn.
// Cách chạy: node tools/anh-huong-dan/chup.js  (cần python3, playwright)
const { chromium: _c } = require("playwright");
const chromium = { launch: (o) => _c.launch(Object.assign({ args: ["--lang=vi-VN"], env: Object.assign({}, process.env, { LANG: "vi_VN.UTF-8", LANGUAGE: "vi" }) }, o || {})) };
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const FX = require("./fixtures");
const ROOT = path.resolve(__dirname, "../..");
const FAKE = fs.readFileSync(path.join(__dirname, "fake-supabase.js"), "utf8");
const PORT = 8765 + Math.floor(Math.random() * 200);

function serve() {
  const p = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  return new Promise(r => setTimeout(() => r(p), 700));
}

async function open(browser, { as = "an", mobile = false, hash = "vung-fb", today = FX.TODAY, hour = "09:30", file = "index.html", fx: mod, quiet = true } = {}) {
  const fx = FX.build(as); if (mod) mod(fx);
  const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "vi-VN", timezoneId: "Asia/Ho_Chi_Minh", geolocation: { latitude: 12.7302, longitude: 108.2501, accuracy: 10 }, permissions: ["geolocation"] }
    : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: "vi-VN", timezoneId: "Asia/Ho_Chi_Minh" });
  await ctx.addInitScript(q => { try { localStorage.setItem("hd_seen", "{}"); if (q) localStorage.setItem("hd_off", "1"); } catch (e) {} }, quiet);
  await ctx.route(/supabase-js|supabase\.js/, r => r.fulfill({ contentType: "application/javascript", body: "window.__FX=" + JSON.stringify(fx) + ";\n" + FAKE }));
  await ctx.route(/jszip/, r => r.fulfill({ contentType: "application/javascript", body: "" }));
  // Playwright xét route đăng ký sau trước
  await ctx.route(/\.supabase\.co\//, r => r.fulfill({ contentType: "application/json", body: "{}" }));
  await ctx.route(/\.supabase\.co\/functions\/v1\/api\/fb/, r => r.fulfill({ contentType: "application/json", body: JSON.stringify(FX.fbUnits()) }));
  await ctx.route(/fonts\.(googleapis|gstatic)|unpkg|tile\.openstreetmap|leaflet/, r => r.abort());
  await ctx.route(/\.html(\?|$)/, async r => {
    const u = new URL(r.request().url()); const f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f)) return r.continue();
    let s = fs.readFileSync(f, "utf8").replace(/\s+integrity="[^"]*"/g, "");
    r.fulfill({ contentType: "text/html; charset=utf-8", body: s });
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  page.on("pageerror", e => console.log("[lỗi trang]", e.message));
  await page.clock.setFixedTime(new Date(today + "T" + hour + ":00+07:00"));
  await page.goto(`http://127.0.0.1:${PORT}/${file}#${hash}`);
  await page.waitForTimeout(1500);
  return { ctx, page };
}

// khung đỏ quanh phần cần chú ý (chỉ trong ảnh)
async function mark(page, sels, pad = 4) {
  await page.evaluate(([sels, pad]) => {
    document.querySelectorAll(".hd-mark").forEach(x => x.remove());
    sels.forEach(sel => {
      const fr = sel.split(" >>> "); let el = null, doc = document, off = { x: 0, y: 0 };
      if (fr.length > 1) { const f = document.querySelector(fr[0]); if (!f) return; const r0 = f.getBoundingClientRect(); off = { x: r0.left, y: r0.top }; doc = f.contentDocument; el = doc.querySelector(fr[1]); }
      else el = document.querySelector(sel);
      if (!el) { console.log("không thấy " + sel); return; }
      const r = el.getBoundingClientRect(); const m = document.createElement("div"); m.className = "hd-mark";
      Object.assign(m.style, { position: "absolute", left: (r.left + off.x + scrollX - pad) + "px", top: (r.top + off.y + scrollY - pad) + "px", width: (r.width + pad * 2) + "px", height: (r.height + pad * 2) + "px", border: "3px solid #e11d48", borderRadius: "8px", zIndex: 99999, pointerEvents: "none", boxShadow: "0 0 0 3px rgba(225,29,72,.18)" });
      document.body.appendChild(m);
    });
  }, [sels, pad]);
}
async function unmark(page) { await page.evaluate(() => document.querySelectorAll(".hd-mark").forEach(x => x.remove())); }

module.exports = { serve, open, mark, unmark, chromium, ROOT, PORT: () => PORT };
