// 오프라인 저장. 앱 파일은 네트워크 우선(새 버전 바로 반영), 암호화된 내용(c/)은 보관본 우선(한 번 받으면 다시 안 받음).
// 사용자 입력(메모·일정 등)은 브라우저 저장소에 있으므로 여기서 건드리지 않는다. 내용을 바꾸면 DATA 이름을 올린다.
const SHELL = 'elsn-shell-e5d21ee3';
const DATA = 'elsn-data-202610240633';
const FILES = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'css/app.css', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/boot.js', 'js/core.js', 'js/reader.js', 'js/stats.js', 'js/quiz.js', 'js/study.js', 'js/guide.js', 'js/main.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    await shell.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    try {   // 암호화된 내용 묶음도 미리 받아 둔다 (오프라인 공부용)
      const idx = await (await fetch('c/index.json', { cache: 'reload' })).json();
      const data = await caches.open(DATA);
      for (const f of Object.keys(idx.files)) if (!(await data.match('c/' + f))) await data.add(new Request('c/' + f, { cache: 'reload' }));
    } catch (err) { }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const path = new URL(req.url).pathname;
  if (/\/c\/[^/]+\.bin$/.test(path)) {
    e.respondWith((async () => {
      const data = await caches.open(DATA), key = path.slice(path.lastIndexOf('/c/') + 1);
      const hit = await data.match(key); if (hit) return hit;
      const r = await fetch(req); if (r.ok) data.put(key, r.clone()); return r;
    })());
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(SHELL).then(x => x.put(req, c)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: true })));
});
