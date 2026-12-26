importScripts('credits.js');
const C='piatto-v3', F=['./','index.html','styles.css','data.js','app.js','manifest.webmanifest','icon-192.png','icon-512.png','nutrition.js','core.js','credits.js','parser.js','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs',...Object.keys(CREDITS).map(k=>'img/'+k+'.jpg')];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET')return; e.respondWith(fetch(e.request).then(r=>{const c=r.clone(); if(r.ok&&new URL(e.request.url).origin===location.origin)caches.open(C).then(x=>x.put(e.request,c)); return r;}).catch(()=>caches.match(e.request))); });
self.addEventListener('notificationclick',e=>{e.notification.close(); e.waitUntil(clients.openWindow('./'));});
