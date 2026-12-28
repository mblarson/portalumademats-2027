import {defineConfig} from 'vite'

const base='/jornadabiblica/'
export default defineConfig({
 base,
 css:{postcss:{plugins:[]}},
 plugins:[{
  name:'jb-offline',
  generateBundle(_,bundle){
   const route=base.slice(0,-1)
   const files=[route,...['index.html','celular.html','icon.png','icon192.png','app.webmanifest','origens.webp','maps/portrait/1.webp',...Object.keys(bundle).filter(k=>k.startsWith('assets/'))].map(k=>base+k)]
   this.emitFile({type:'asset',fileName:'sw.js',source:`
const files=${JSON.stringify(files)},name='jb-portal-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('jb-portal-')&&k!==name).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin||url.search)return
 if(url.pathname.startsWith('/jornadabiblica/maps/')){
  e.respondWith(caches.open(name).then(async cache=>{
   const hit=await cache.match(e.request)
   if(hit)return hit
   const r=await fetch(e.request)
   if(r.ok&&r.headers.get('content-type')?.startsWith('image/'))await cache.put(e.request,r.clone())
   return r
  }))
 }else if(files.includes(url.pathname)){
  e.respondWith(fetch(e.request).catch(()=>caches.open(name).then(c=>c.match(e.request))))
 }
}`})
  }
 }]
})
