const CACHE='orbit-launcher-test-ea12b9a71f632ae57e3ec766ced9abc34722756d';
const PREFIX='orbit-launcher-test-';
const scope=new URL(self.registration.scope);
const files=['index.html','manifest.webmanifest','orbit-icon.svg','orbit-icon-192.png','orbit-icon-512.png'];
const allowed=new Set(['',...files].map(file=>new URL(file,scope).pathname));
const index=new URL('index.html',scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(files.map(file=>new URL(file,scope).href))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  // A root worker must never serve the independently scoped applications.
  if(event.request.method!=='GET'||url.origin!==scope.origin||!allowed.has(url.pathname))return;
  const navigation=event.request.mode==='navigate';
  const key=navigation?index:new URL(url.pathname,scope.origin).href;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{const response=await fetch(event.request,{cache:'no-cache'});if(response.ok){await cache.put(key,response.clone());return response}}catch{}
    return (await cache.match(key))||Response.error();
  })());
});
