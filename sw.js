// 讓填報網頁在沒有網路時也打得開。有網路時一律先拿最新版。
const 暫存 = "生育期-1";
const 地圖套件 = ["https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(暫存).then(async (c) => {
    await c.add(new Request("./", { cache: "reload" }));
    await Promise.allSettled(地圖套件.map((u) => c.add(u))); // 地圖抓不到也不影響填報
  }));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate") e.respondWith(開頁(e));
  else if (地圖套件.includes(e.request.url)) e.respondWith(caches.match(e.request.url).then((r) => r || fetch(e.request)));
});

async function 開頁(e) {
  const c = await caches.open(暫存);
  const 新 = fetch(e.request).then(async (r) => { if (r.ok) await c.put("./", r.clone()); return r; });
  e.waitUntil(新.catch(() => {}));
  const 舊 = await c.match("./");
  if (!舊) return 新;
  // 訊號很弱時最多等 4 秒，就先用手機裡的版本。
  return Promise.race([新, new Promise((ok) => setTimeout(ok, 4000, 舊))]).then((r) => (r.ok ? r : 舊), () => 舊);
}
