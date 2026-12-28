import {model,merge} from './cloud-model.js'
// jsonb não preserva a ordem das chaves.
const stable=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v)
const equal=(a,b)=>stable(a)===stable(b)
export function remote(client,user,worldId){
 const table=()=>client.from('jb_worlds')
 const filter=q=>q.eq('user_id',user.id).eq('world_id',worldId)
 const keys={user_id:user.id,world_id:worldId}
 return {
  async profile(){
   const display_name=String(user.user_metadata?.full_name||user.email?.split('@')[0]||'Peregrino').slice(0,120)
   const {error}=await client.from('jb_profiles').upsert({user_id:user.id,display_name},{ignoreDuplicates:true})
   if(error)throw error
  },
  async get(){
   const {data,error}=await filter(table().select('*')).maybeSingle()
   if(error)throw error
   return data
  },
  async put(doc,revision){
   const q=revision?filter(table().update({...doc,revision:revision+1})).eq('revision',revision):table().insert({...keys,...doc})
   const {data,error}=await q.select('revision')
   if(error&&error.code!=='23505')throw error
   return !!data?.length
  }
 }
}
export function replica(api,cache,device,status,apply,world){
 const {empty,decode,change}=model(world)
 let doc=cache.load()||empty(),view=decode(doc),running=false,again=false,profile=false
 let timer
 function queue(){
  clearTimeout(timer)
  timer=setTimeout(sync,650)
 }
 function accept(incoming){
  doc=merge(doc,incoming)
  if(!equal(cache.load(),doc))cache.save(doc)
  const next=decode(doc)
  if(!equal(view,next)){view=next;apply(structuredClone(next))}
 }
 async function sync(seed){
  if(running){again=true;return}
  running=true
  status('Sincronizando…')
  try{
   if(!profile){await api.profile();profile=true}
   for(let attempt=0;attempt<5;attempt++){
    const row=attempt===0&&seed!==undefined?seed:await api.get()
    const server=merge(empty(),row||empty())
    accept(server)
    const snapshot=doc
    // Um estado inicial sem leituras nunca gera UPDATE.
    if(!equal(server,snapshot)||!row){
     if(!await api.put(snapshot,row?.revision))continue
    }
    if(snapshot!==doc)continue
    status('Sincronizado')
    return true
   }
   throw Error('conflito')
  }catch{
   status(navigator.onLine?'Sincronização pendente':'Offline · sincronização pendente')
   return false
  }finally{
   running=false
   if(again){again=false;queue()}
  }
 }
 return {
  load:()=>structuredClone(view),
  save(next){
   if(equal(next,view))return
   doc=change(doc,view,next,device)
   view=structuredClone(next)
   cache.save(doc)
   status('Salvando…')
   queue()
  },
  importGuest(guest){accept(change(doc,view,guest,device,true));queue()},
  sync,
  receive(other){accept(other);queue()}
 }
}
