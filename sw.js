/* AniStage Studio service worker — same-origin cache only, no tracking. */
const CACHE='anistage-v2.5.0';
const ASSETS=['.','index.html','css/app.css','js/core.js','js/i18n.js','js/app.js',
 'manifest.webmanifest','version.json','assets/icon.svg','assets/icon-192.png','assets/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(u.origin!==location.origin)return; // AI provider calls pass through untouched
 if(u.pathname.endsWith('version.json')){e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));return;}
 e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{
   const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return res;
 }).catch(()=>caches.match('index.html'))));});
