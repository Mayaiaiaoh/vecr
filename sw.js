// The game and all scenery are bundled in index.html. Refresh on navigation,
// keeping the last good response if a connection drops partway through.
// Refresh the game and credits and clear retired tracks from offline storage.
const SHELL="vecr-shell-v1",MUSIC="vecr-soundtrack-v1";
const local=path=>new URL(path,self.registration.scope).href;
const main=local("index.html");
const files=["index.html","site.webmanifest","favicon.ico","icons/favicon-32.png","icons/favicon.svg",
  "icons/apple-touch-icon.png","icons/vecr-192.png","icons/vecr-512.png","icons/maskable-512.png","music/CREDITS.md"].map(local);
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(Promise.all([
    self.clients.claim(),
    caches.open(MUSIC).then(cache=>Promise.all(["grime","cognition","philosophies","slipstream","redline"].map(name=>cache.delete(local("music/"+name+".mp3")))))
  ]));
});
async function song(request){
  const cache=await caches.open(MUSIC);
  const saved=await cache.match(request.url);
  if(!saved)return fetch(request);
  const range=request.headers.get("Range");
  if(!range)return saved;
  const parts=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!parts||(!parts[1]&&!parts[2]))return fetch(request);
  const blob=await saved.blob(),size=blob.size;
  const from=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]));
  const to=parts[1]&&parts[2]?Math.min(size-1,Number(parts[2])):size-1;
  if(from>to||from>=size)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
  return new Response(blob.slice(from,to+1),{status:206,headers:{
    "Content-Type":"audio/mpeg","Accept-Ranges":"bytes","Content-Length":String(to-from+1),
    "Content-Range":"bytes "+from+"-"+to+"/"+size
  }});
}
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);url.search="";url.hash="";
  if(url.href.startsWith(local("music/"))&&url.pathname.endsWith(".mp3")){
    event.respondWith(song(request));return;
  }
  if(url.href===main||url.href===local("./")){
    const cache=caches.open(SHELL);
    const fresh=fetch(request);
    event.waitUntil(fresh.then(async response=>{
      if(response.status===200&&!response.redirected&&response.headers.get("Content-Type")?.includes("text/html")){
        const copy=response.clone();
        await (await cache).put(main,copy);
      }
    }).catch(()=>{}));
    event.respondWith((async()=>{
      const saved=await (await cache).match(main);
      if(!saved)return fresh;
      const timeout=new Promise(resolve=>setTimeout(()=>resolve(saved),2800));
      return Promise.race([fresh.then(r=>r.ok?r:saved).catch(()=>saved),timeout]);
    })());
  }else if(files.includes(url.href)){
    event.respondWith(caches.open(SHELL).then(async store=>(await store.match(url.href))||fetch(request)));
  }
});
