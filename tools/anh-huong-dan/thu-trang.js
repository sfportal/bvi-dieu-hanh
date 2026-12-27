// Mở từng trang của bản tinh gọn bằng Supabase giả, báo lỗi JavaScript và cuộn ngang ở 390px.
// Chạy: node tools/anh-huong-dan/thu-trang.js [thư mục lưu ảnh]
const L = require("./lib");
const path = require("path");
const OUT = process.argv[2] || "";
const PAGES = ["dieu-hanh", "vung-fb", "viec-fb", "kq-fb", "khach-giu", "thuc-dia", "su-kien", "hd-don-vi", "tai-khoan", "nhat-ky", "api", "tong-quan", "cong-viec", "nhu-cau"];
(async () => {
  const srv = await L.serve(); const br = await L.chromium.launch(); let bad = 0;
  for (const as of ["own", "dung", "an"]) for (const mobile of [true, false]) for (const hash of PAGES) {
    const { ctx, page } = await L.open(br, { as, mobile, hash });
    const errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|net::/.test(m.text())) errs.push("console: " + m.text()); });
    if (hash === "tai-khoan") { // hàm admin-users giả: danh sách tài khoản lấy từ dữ liệu mẫu
      const users = await page.evaluate(() => window.__FX.tables.profiles);
      await ctx.route(/functions\/v1\/admin-users/, r => r.fulfill({ contentType: "application/json", body: JSON.stringify({ users }) }));
      await page.reload(); await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(900);
    if (hash === "su-kien" && await page.$("[data-ev]")) { await page.click("[data-ev]"); await page.waitForTimeout(500); }
    const r = await page.evaluate(() => ({ view: ui.view, hash: location.hash, ow: document.documentElement.scrollWidth - (innerWidth >= 1000 ? innerWidth : 390), nav: [...document.querySelectorAll("#tabs a")].map(a => a.textContent.trim()), txt: document.querySelector("#app").innerText.slice(0, 60).replace(/\s+/g, " ") }));
    const flag = errs.length || (mobile && r.ow > 0);
    if (flag) bad++;
    console.log((flag ? "LỖI " : "ok   ") + as + (mobile ? " 390 " : " pc  ") + hash.padEnd(10) + " -> " + r.view.padEnd(10) + " cuộn ngang " + r.ow + " | " + r.nav.join(",") + " | " + r.txt + (errs.length ? "\n     " + errs.join("\n     ") : ""));
    if (OUT) await page.screenshot({ path: path.join(OUT, `${as}-${mobile ? "m" : "d"}-${hash}.jpg`), type: "jpeg", quality: 60 });
    await ctx.close();
  }
  await br.close(); srv.kill(); process.exit(bad ? 1 : 0);
})();
