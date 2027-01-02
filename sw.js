const cacheName='uscpa-knowledge-shell-v6.2-resume-studio4';
const assets=["./daily-steps.js?v=4","exam-course.js?v=5.2","studio.css?v=5.4","studio.js?v=5.4.1","quiz-session.js","study-switch.js?v=2","research-catalog.js?v=5.2","intake.js?v=5","knowledge-sync.mjs?v=5.2","range.svg","apple-touch-icon.png","icon-192.png","icon-512.png",'return-nav.js','./','./index.html','./mistake-notes.html','./mistake-notes.js','./manifest.webmanifest','./mark.svg'];
const urls=new Set(assets.map(v=>new URL(v,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('uscpa-knowledge-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!urls.has(e.request.url))return;
 e.respondWith((async()=>{const cache=await caches.open(cacheName);try{const r=await fetch(e.request);if(r.ok)await cache.put(e.request,r.clone());return r}catch{return await cache.match(e.request)||Response.error()}})());
});
