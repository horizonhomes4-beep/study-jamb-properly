// Bump VERSION on every release: `activate` deletes older caches so students never keep stale code.
const VERSION='v21-english-topics-fix';
const SHELL_CACHE=`mathcloud-jamb-${VERSION}-shell`;
const RUNTIME_CACHE=`mathcloud-jamb-${VERSION}-runtime`;
const CACHES=[SHELL_CACHE,RUNTIME_CACHE];
// Student app shell only (admin pages are not precached). Paths are relative to this file, so the app works
// at a domain root or inside a sub-folder.
const SHELL=[
  './student/index.html','./student/register.html','./student/dashboard.html',
  './student/topics.html','./student/lesson.html','./student/practice.html',
  './student/mock.html','./student/results.html','./student/official-resources.html',
  './shared/styles.css','./shared/app.js','./shared/app-config.js',
  './shared/firebase-config.js','./shared/mathjax-renderer.js','./shared/calculator.js',
  './assets/logo.png','./offline.html','./index.html','./manifest.json','./pwa.css','./pwa.js',
  './icons/icon-192x192.png','./icons/icon-512x512.png'
];
self.addEventListener('install',e=>{
  // One missing file must never abort the whole install, so cache each entry independently.
  e.waitUntil(caches.open(SHELL_CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>null)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>!CACHES.includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();});

const isImage=url=>/\.(png|jpg|jpeg|svg|webp|gif|ico|woff2?|ttf)$/i.test(url.pathname);

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin)return;

  // Pages, scripts and styles: network-first so a new release is used immediately; cached copy only when offline.
  if(e.request.mode==='navigate'||/\.(html|js|css|json)$/i.test(url.pathname)){
    e.respondWith(
      fetch(e.request).then(r=>{
        if(r&&r.ok&&r.type==='basic'){const copy=r.clone();caches.open(SHELL_CACHE).then(c=>c.put(e.request,copy));}
        return r;
      }).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./offline.html'):Response.error())))
    );
    return;
  }
  // Images and fonts: cache-first.
  if(isImage(url)){
    e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(r=>{
      if(r&&r.ok){const copy=r.clone();caches.open(SHELL_CACHE).then(c=>c.put(e.request,copy));}
      return r;
    })));
    return;
  }
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
