const cacheName='uscpa-knowledge-shell-v4-cloud-intake';
const assets=["course.js","studio.css","studio.js","intake.js","knowledge-sync.mjs","range.svg","apple-touch-icon.png","icon-192.png","icon-512.png",'return-nav.js','./','./index.html','./mistake-notes.html','./mistake-notes.js','./manifest.webmanifest','./mark.svg'];
const urls=new Set(assets.map(v=>new URL(v,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('uscpa-knowledge-shell-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!urls.has(e.request.url))return;
 e.respondWith((async()=>{const cache=await caches.open(cacheName);try{const r=await fetch(e.request);if(r.ok)await cache.put(e.request,r.clone());return r}catch{return await cache.match(e.request)||Response.error()}})());
});
