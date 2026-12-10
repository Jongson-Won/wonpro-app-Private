// 원프로 AI 플랫폼 서비스워커 — 오프라인 실행 + 업데이트 자동 반영
const CACHE = 'wonpro-v5';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'wonpro-share').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const u0 = new URL(req.url);
  if (req.method === 'POST' && u0.origin === location.origin && u0.pathname === '/share-target') {   // 삼성 캘린더 등에서 공유받기
    e.respondWith((async () => {
      try {
        const fd = await req.formData(); const f = fd.get('file');
        const data = { title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '', ics: f && f.text ? await f.text() : '' };
        await (await caches.open('wonpro-share')).put('/shared-item', new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } }));
      } catch (err) {}
      return Response.redirect('/?shared=1#sched', 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;                       // AI 대화(POST)는 그대로 통과
  const url = new URL(req.url);
  if (req.mode === 'navigate') {                          // 화면: 최신 우선, 오프라인이면 캐시
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  if (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net') {  // 아이콘·폰트: 캐시 우선
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
      return r;
    })));
  }
});
