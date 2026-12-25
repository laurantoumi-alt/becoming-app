/* Becoming : les fichiers sont chiffrés ; ils ne s’ouvrent qu’avec la clé gardée sur l’appareil. */
const SHELL=/(^|\/)(sw\.js|icon\.png)$/,T={html:"text/html; charset=utf-8",js:"text/javascript; charset=utf-8",css:"text/css; charset=utf-8",json:"application/json",webmanifest:"application/manifest+json",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",mp4:"video/mp4",pdf:"application/pdf"},CN="becoming-e1";
const idb=()=>new Promise((y,n)=>{const r=indexedDB.open("becoming-key",1);r.onupgradeneeded=()=>r.result.createObjectStore("k");r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
let K=null;async function key(){if(K)return K;const d=await idb(),v=await new Promise((y,n)=>{const r=d.transaction("k").objectStore("k").get("key");r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});d.close();if(!v)return null;const raw=Uint8Array.from(v.match(/../g),x=>parseInt(x,16));K={hex:v,k:await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"])};return K}
const name=async(p,h)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(h+":"+p)))].slice(0,14).map(b=>b.toString(16).padStart(2,"0")).join("");
self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{if(e.data==="key"){K=null;e.waitUntil(key().then(k=>e.ports[0]?.postMessage(!!k)))}});
const last={d:null,p:""};
async function open_(p,k){if(last.p===p&&last.d)return last.d;const u=new URL("e/"+await name(p,k.hex),self.registration.scope).href,c=await caches.open(CN),media=/\.(jpe?g|png|webp|mp4|pdf)$/.test(p);let r=media?await c.match(u):null;
 if(!r){try{r=await fetch(u,{cache:"no-cache"});if(r.ok)c.put(u,r.clone()).catch(()=>{});else return null}catch(x){r=await c.match(u);if(!r)throw x}}
 const b=new Uint8Array(await r.arrayBuffer()),d=await crypto.subtle.decrypt({name:"AES-GCM",iv:b.subarray(0,12)},k.k,b.subarray(12));if(p.endsWith(".mp4")){last.p=p;last.d=d}return d}
async function serve(req,p){const k=await key();if(!k)return fetch(req);let d;try{d=await open_(p,k)}catch(x){if(x.name==="OperationError"&&req.mode==="navigate")return fetch(req);return new Response("",{status:503})}
 if(!d)return req.mode==="navigate"&&p==="index.html"?fetch(req):new Response("",{status:404});const h={"Content-Type":T[p.split(".").pop().toLowerCase()]||"application/octet-stream","Accept-Ranges":"bytes","Cache-Control":"no-cache"},g=/bytes=(\d*)-(\d*)/.exec(req.headers.get("range")||"");
 if(g){const n=d.byteLength,a=g[1]?+g[1]:Math.max(0,n-+g[2]),z=g[1]&&g[2]?Math.min(n-1,+g[2]):n-1;return new Response(d.slice(a,z+1),{status:206,headers:{...h,"Content-Range":"bytes "+a+"-"+z+"/"+n,"Content-Length":String(z-a+1)}})}
 return new Response(d,{headers:h})}
self.addEventListener("fetch",e=>{const u=new URL(e.request.url),s=self.registration.scope;if(e.request.method!=="GET"||!u.href.startsWith(s)||SHELL.test(u.pathname))return;let p=decodeURIComponent(u.origin+u.pathname).slice(s.length);if(p.startsWith("e/"))return;if(!p||p.endsWith("/"))p+="index.html";e.respondWith(serve(e.request,p))});
