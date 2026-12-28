import {canExplore} from './exploration.js'
import {url,key} from './portal-config.js'
import {worlds} from './library.js'
import {createClient} from '@supabase/supabase-js'
import {replica,remote} from './sync.js'
import {localStore} from './storage.js'

const $=s=>document.querySelector(s)
const guest=localStore('origens',warn)
function warn(){$('#warning').hidden=false}
const status=text=>$('#connection').textContent=text
function configured(){
 if(!url||!key||!url.startsWith('https://')||!key.startsWith('sb_publishable_')||key.includes('REPLACE_ME'))return false
 try{return new URL(url).origin===url.replace(/\/$/,'')}catch{return false}
}
export async function account(apply,beforeUnlock){
 const guests=worlds.map(w=>w.i?localStore(w.id,warn):guest)
 const dialog=$('#account')
 document.body.classList.add('locked')
 dialog.oncancel=e=>e.preventDefault()
 const retry=message=>{
  status(message)
  const button=$('#login')
  button.hidden=false
  button.textContent='Tentar novamente'
  button.onclick=()=>location.reload()
 }
 $('#player').onclick=()=>dialog.showModal()
 $('#dismiss').onclick=()=>dialog.close()
 if(!configured()){
  return retry('Login indisponível. Confira a configuração do Supabase.')
 }
 const client=createClient(url,key,{auth:{storageKey:'jb-portal-auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}})
 const returning=new URLSearchParams(location.search).has('code')
 const {data:{session},error}=await client.auth.getSession()
 const user=session?.user
 let active=true,expiry
 const lock=()=>{
  if(!active)return
  active=false
  document.body.classList.add('locked')
  setTimeout(()=>location.reload(),0)
 }
 client.auth.onAuthStateChange((event,next)=>{
  if(next?.user?.id!==user?.id)return lock()
  if(next){
   clearTimeout(expiry)
   expiry=setTimeout(lock,Math.max(0,next.expires_at*1000-Date.now()))
  }
 })
 if(!user){
  status(error||location.search.includes('error=')?'Falha no login. Tente novamente.':'Entre com sua conta Google para começar ou continuar a jornada.')
  $('#login').hidden=false
  const login=$('#login')
  const standalone=new URL('/jornadabiblica#entrar',location.origin)
  login.onclick=async()=>{
   if(self!==top){
    const tab=window.open('about:blank','_blank')
    if(tab){
     tab.opener=null
     tab.location.replace(standalone.href)
     status('Continue o login e a jornada na nova aba.')
    }else{
     status('A prévia bloqueou a nova aba. Abra o jogo no navegador para entrar.')
    }
    const link=document.createElement('a')
    link.href=standalone.href
    link.target='_blank'
    link.rel='noopener'
    link.textContent='Abrir login em outra aba'
    $('#connection').append(document.createElement('br'),link)
    return
   }
   if(!navigator.onLine)return status('Você está offline. Reconecte para entrar.')
   try{
    sessionStorage.setItem('jb-login-check','1')
    sessionStorage.removeItem('jb-login-check')
    localStorage.setItem('jb-login-check','1')
    localStorage.removeItem('jb-login-check')
   }catch{
    return status('Permita o armazenamento de dados deste site para entrar.')
   }
   login.disabled=true
   status('Abrindo o Google…')
   try{
    const {data,error}=await client.auth.signInWithOAuth({
     provider:'google',options:{redirectTo:location.origin+'/lideraumademats',skipBrowserRedirect:true}
    })
    if(error||!data.url)throw error
    sessionStorage.setItem('jb-oauth-start',String(Date.now()))
    location.assign(data.url)
   }catch{
    login.disabled=false
    status('Não foi possível iniciar o login do Google. Abra o jogo em uma aba normal e tente novamente.')
   }
  }
  if(self===top&&location.hash==='#entrar'){
   history.replaceState(null,'',location.pathname)
   if(!dialog.open)dialog.showModal()
   login.click()
  }
  return
 }
 const result=await client.auth.getClaims(session.access_token).catch(()=>null)
 const claims=result?.data?.claims
 if(!claims||claims.sub!==user.id)return retry('Não foi possível validar a sessão. Confira sua conexão.')
 const google=claims.app_metadata?.provider==='google'||claims.app_metadata?.providers?.includes('google')
 if(!google||!claims.amr?.some(a=>a.method==='oauth')){
  status('Use uma conta Google para jogar.')
  $('#logout').hidden=false
  $('#logout').textContent='Trocar de conta'
  $('#logout').onclick=()=>client.auth.signOut({scope:'local'})
  return
 }
 await beforeUnlock()
 if(!active)return
 dialog.close()
 dialog.oncancel=null
 $('#dismiss').hidden=false
 $('#help').hidden=false
 document.body.classList.remove('locked')
 status('Sincronizando…')
 $('#identity').textContent=user.email||user.id
 $('#identity').dataset.player=user.user_metadata?.full_name||user.email?.split('@')[0]||'Peregrino'
 $('#logout').hidden=false
 $('#logout').onclick=async()=>{
  try{
   const {error}=await client.auth.signOut({scope:'local'})
   if(error)throw error
  }catch{status('Não foi possível sair. Reconecte e tente novamente.')}
 }
 const caches=worlds.map(w=>localStore('cloud:'+new URL(url).host+':'+user.id+':'+(w.i?w.id:'origens'),warn))
 const notices=[]
 let profiled=false
 const stores=worlds.map((w,i)=>{
  const api=remote(client,user,w.id)
  const create=api.profile
  api.profile=async()=>{if(!profiled){await create();profiled=true}}
  return replica(api,caches[i],crypto.randomUUID(),msg=>{
   notices[i]=msg
   status(notices.find(n=>n.includes('pendente'))||notices.find(n=>n!=='Sincronizado')||msg)
  },value=>{if(active)apply(value,i)},w)
 })
 const sync=async()=>{
  if(!active)return
  try{
   const {data,error}=await client.from('jb_worlds').select('*').eq('user_id',user.id)
   if(error)throw error
   for(const [i,w] of worlds.entries()){
    if(!active)return
    const row=data.find(r=>r.world_id===w.id)
    if(!i||row||caches[i].load()||stores[i-1].load().rewards.includes(worlds[i-1].seal))
     if(!await stores[i].sync(row||null))return false
   }
   return true
  }catch{status('Sincronização pendente');return false}
 }
 const local=guests.map(g=>g.load())
 const imported=localStore('import-all:'+caches[0].key,warn)
 if(local.some(x=>x&&(x.read.length||x.rewards.length||x.unlocked))&&imported.load()!==JSON.stringify(local)){
  $('#import').hidden=false
  if(returning&&!dialog.open)dialog.showModal()
  $('#import').onclick=async()=>{
   if(!active)return
   if(!await sync()){status('Aguarde a sincronização e tente importar novamente.');return}
   if(!active)return
   local.forEach((x,i)=>{if(x)stores[i].importGuest(x)})
   imported.save(JSON.stringify(local))
   $('#import').hidden=true
   sync()
  }
 }
 $('#refresh').hidden=false
 $('#refresh').onclick=sync
 window.addEventListener('online',sync)
 window.addEventListener('offline',()=>status('Offline · sincronização pendente'))
 window.addEventListener('focus',sync)
 window.addEventListener('storage',e=>{
  const i=caches.findIndex(c=>c.key===e.key)
  if(active&&i>=0&&e.newValue)stores[i].receive(JSON.parse(e.newValue))
 })
 setInterval(()=>{if(!document.hidden)sync()},15000)
 setTimeout(sync,0)
 return {stores,explore:await canExplore(claims.sub)}
}
