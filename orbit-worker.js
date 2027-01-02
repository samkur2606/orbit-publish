const CACHE='orbit-launcher-production-53ad1004a5bd7437402b251095caee0749d15d17';
const PREFIX='orbit-launcher-production-';
const scope=new URL(self.registration.scope);
const files=['index.html','orbit-icon.svg','orbit-icon-192.png','orbit-icon-512.png'];
if('production'==='production')files.push('manifest.webmanifest');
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
    const cached=await cache.match(key);
    // A cached launcher must not be held hostage by a slow network. First
    // visits still use the network without an artificial response deadline.
    const controller=navigation&&cached?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),1000):null;
    try{
      const response=await fetch(event.request,{cache:'no-cache',...(controller?{signal:controller.signal}:{})});
      if(response.ok){await cache.put(key,response.clone());return response}
    }catch{}finally{if(timer!==null)clearTimeout(timer)}
    return cached||Response.error();
  })());
});
