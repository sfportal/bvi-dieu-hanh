// Service worker trang thực địa: mở được trang khi mất mạng, hiện thông báo nhắc việc.
// Chỉ lưu đệm các tệp của trang thực địa, các trang khác đi thẳng ra mạng.
const CACHE = "fw-v1";
const FILES = ["thuc-dia.html", "thuc-dia-core.js", "thuc-dia-icon.png", "thuc-dia.webmanifest",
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
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(ws => {
    const w = ws.find(x => /thuc-dia/.test(x.url)); return w ? w.focus() : self.clients.openWindow("thuc-dia.html");
  }));
});
