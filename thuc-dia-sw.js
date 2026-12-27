// Service worker trang thực địa: mở được trang khi mất mạng, hiện thông báo nhắc việc.
// Chỉ lưu đệm các tệp của trang thực địa, các trang khác đi thẳng ra mạng.
const CACHE = "fw-v5";
const FILES = ["thuc-dia.html", "thuc-dia-core.js", "thuc-dia-kh.js", "dh-core.js", "thuc-dia-icon.png", "thuc-dia.webmanifest",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("fw-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const mine = FILES.some(f => u.href.endsWith(f.replace(/^https?:\/\/[^/]+/, ""))) || /\/thuc-dia(\.html)?$/.test(u.pathname);
  if (!mine) return;
  // mạng trước, mất mạng thì dùng bản đệm
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
// thông báo nhắc việc từ máy chủ: hiện lên, báo máy chủ "đã nhận"; bấm vào thì báo "đã mở" và mở trang
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || "Nhắc việc", { body: d.body || "", tag: d.tag || "fw", renotify: true, icon: "thuc-dia-icon.png", badge: "thuc-dia-icon.png", data: { url: d.url || "./", ack: d.ack || "" } }),
    d.ack ? fetch(d.ack + "&ev=d").catch(() => {}) : null]));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {}, url = d.url || "thuc-dia.html";
  e.waitUntil(Promise.all([
    d.ack ? fetch(d.ack + "&ev=o").catch(() => {}) : null,
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
      const want = new URL(url, self.registration.scope), w = ws.find(x => new URL(x.url).pathname === want.pathname);
      if (w) return w.focus().then(c => want.hash && c.navigate ? c.navigate(want.href) : c).catch(() => w.focus());
      return self.clients.openWindow(want.href);
    })]));
});
