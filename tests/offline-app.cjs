// Run with node tests/offline-app.cjs. No network or browser required.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const scope="https://example.test/vecr/", events={}, data=new Map();
const self={registration:{scope},addEventListener:(k,f)=>events[k]=f,clients:{claim(){}},skipWaiting(){}};
const caches={open:async name=>{
 if(!data.has(name))data.set(name,new Map());
 const files=data.get(name);
 return {async addAll(urls){
   for(const url of urls){
     assert(url.startsWith(scope));
     assert(fs.existsSync(path.join(__dirname,"..",url.slice(scope.length))));
     files.set(url,new Response("cached"));
   }
 },delete:async key=>files.delete(key),match:async key=>files.get(key)?.clone(),put:async (key,value)=>files.set(key,value)};
}};
let network=false;
const context={self,caches,URL,Response,setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),fetch:async()=>{
 if(!network)throw Error("offline");
 return new Response("updated",{headers:{"Content-Type":"text/html"}});
}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../sw.js"),"utf8"),context);
async function fire(name,request){
 const wait=[];let response;
 events[name]({request,waitUntil:value=>wait.push(value),respondWith:r=>response=r});
 await Promise.all(wait);
 return response;
}
(async()=>{
 await fire("install");
 const audio=await caches.open("vecr-soundtrack-v1");
 await audio.put(scope+"music/grime.mp3",new Response("old"));
 await audio.put(scope+"music/cognition.mp3",new Response("old"));
 await audio.put(scope+"music/philosophies.mp3",new Response("old"));
 await audio.put(scope+"music/slipstream.mp3",new Response("old"));
 await audio.put(scope+"music/redline.mp3",new Response("old"));
 await audio.put(scope+"music/liquid.mp3",new Response("keep"));
 await fire("activate");
 assert(!await audio.match(scope+"music/grime.mp3"));
 assert(!await audio.match(scope+"music/cognition.mp3"));
 assert(!await audio.match(scope+"music/philosophies.mp3"));
 assert(!await audio.match(scope+"music/slipstream.mp3"));
 assert(!await audio.match(scope+"music/redline.mp3"));
 assert(await audio.match(scope+"music/liquid.mp3"));
 const home=new Request(scope);
 assert.equal(await (await fire("fetch",home)).text(),"cached");
 network=true;assert.equal(await (await fire("fetch",home)).text(),"updated");
 network=false;assert.equal(await (await fire("fetch",new Request(scope+"index.html?source=home"))).text(),"updated");
 assert.equal(await fire("fetch",new Request("https://example.test/other/")),undefined);
 const song=scope+"music/laser.mp3";
 await (await caches.open("vecr-soundtrack-v1")).put(song,new Response("abcdef"));
 for(const [Range,content] of [["bytes=1-3","bcd"],["bytes=2-","cdef"],["bytes=-2","ef"]]){
   const response=await fire("fetch",new Request(song,{headers:{Range}}));
   assert.equal(response.status,206);assert.equal(await response.text(),content);
 }
 assert.equal((await fire("fetch",new Request(song,{headers:{Range:"bytes=15-19"}}))).status,416);
 console.log("Offline install assets, navigation fallback, cache updates and music range requests passed");
})().catch(error=>{console.error(error);process.exitCode=1});
