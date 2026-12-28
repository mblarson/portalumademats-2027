import './style.css'
import {worlds} from './library'
import {mapPoints as landscapePoints,route,road,badge,weather} from './scenes'
import {audio,theme,chime,prefs,volumes} from './sound'
import {journal,certificate} from './journal'
import {ambient,marker,pilgrim} from './sprites'

const $=s=>document.querySelector(s)
const canvas=$('body > canvas'),c=canvas.getContext('2d')
let art=new Image()
const pathLayer=document.createElement('canvas')
pathLayer.width=1672
pathLayer.height=941
let cachedLimit=-1
art.src=import.meta.env.BASE_URL+'origens.webp'

import {account} from './account'
import {journey} from './progress'
import {effects,seal} from './effects'


async function startGame(){
const opening=window.openingScreen
opening.advance(25,'Carregando o cenário…')
await art.decode()
opening.advance(85,'Verificando sua sessão…')
const session=await account(restore,opening.finish)
if(!session){
 await opening.finish()
 if(!$('#account').open)$('#account').showModal()
 return
}
const {stores,explore}=session
const games=worlds.map((world,i)=>({...journey(world,stores[i]),world}))
let wi=0,game=games[0],state=game.state,stages=worlds[0].stages
let {position:basePosition,stops,trail,width}=route(worlds[0])
// Keep saved travel in route units. Project only the on-screen coordinates.
let mapHeight=941,mapPoints=landscapePoints
function position(n){
 const [x,y]=basePosition(n)
 return [x,y*mapHeight/941]
}
let overview=false,selected=0,cross=null,zoom=1,pan=[0,0],skip=false,sceneId=0
const earnedWorld=i=>games[i].state.rewards.includes(worlds[i].seal)
const earnedLimit=()=>{const first=worlds.findIndex((_,i)=>!earnedWorld(i));return first<0?13:first}
const unlocked=()=>explore?worlds.length-1:earnedLimit()
const pointLimit=()=>explore?stages.length-1:state.unlocked
const preview=()=>explore&&(wi>earnedLimit()||target>state.unlocked)
const total=()=>games.reduce((n,g)=>n+g.state.read.length,0)
const lastWorld=()=>games.reduce((a,g,i)=>i<=earnedLimit()&&(g.state.last||0)>(games[a].state.last||0)?i:a,0)
$('#accountTab').onclick=()=>$('#player').click()
$('#player').onkeydown=e=>{if(['Enter',' '].includes(e.key))$('#player').click()}
function restore(next,i){
 if(i!==wi){Object.assign(games[i].state,next);hud();return}
 const moved=next.position!==state.position||next.target!==state.target
 Object.assign(state,next)
 if(moved&&!explore){
  u=next.position
  index=target=next.target
  openOnArrival=false
  if(panel.open)panel.close()
 }
 if(panel.open){
  document.querySelectorAll('#checks input').forEach((box,i)=>{
   box.checked=state.read.includes(stages[index].chapters[i])
  })
  updatePanel()
 }
 hud()
}

const panel=$('#panel'),award=$('#award'),toast=$('aside')
$('#badge').innerHTML=$('#medal').innerHTML=badge(0)
let t=0,u=state.position,target=state.target,index=target,paused=false,last=performance.now(),dir=1
let camera=position(u),event=-1,start=-100,saved=0,openOnArrival=false,celebrate=false
camera[1]-=130
const busy=()=>u!==stops[target]||t-start<1.55
let mobile=false,density=1
const portraitScreen=matchMedia('(orientation: portrait) and (max-width: 1024px)')
const expanded=()=>portraitScreen.matches&&document.body.classList.contains('map-only')
function expandMap(enabled){
 document.body.classList.toggle('map-only',enabled&&portraitScreen.matches)
 canvas.tabIndex=expanded()?0:-1
 resize()
}
portraitScreen.addEventListener('change',()=>expandMap(portraitScreen.matches))
function sceneURL(id,portrait){
 if(portrait)return import.meta.env.BASE_URL+'maps/portrait/'+(id+1)+'.webp'
 return id?import.meta.env.BASE_URL+'maps/'+(id+1)+'.webp':import.meta.env.BASE_URL+'origens.webp'
}
async function decodeScene(id,portrait){
 const img=new Image()
 img.src=sceneURL(id,portrait)
 try{await img.decode()}catch{
  // Offline after rotation, reuse the orientation that was already cached.
  img.src=sceneURL(id,!portrait)
  await img.decode()
 }
 return img
}
function syncOrientation(){
 const current=art,portrait=mapHeight!==941,id=overview?14:wi
 if(current.src===new URL(sceneURL(id,portrait),location.href).href)return
 decodeScene(id,portrait).then(img=>{
  if(current===art&&portrait===(mapHeight!==941))art=img
 }).catch(()=>{})
}
function drawScene(){
 c.drawImage(art,0,0,1672,mapHeight)
}
function resize(){
 const next=!!getComputedStyle(document.body).getPropertyValue('--mobile-map')
 if(mobile!==next){zoom=1;pan=[0,0]}
 mobile=next
 density=mobile?Math.min(2,devicePixelRatio||1):1
 const w=Math.round(canvas.clientWidth*density),h=Math.round(canvas.clientHeight*density)
 if(!w||!h||canvas.width===w&&canvas.height===h)return
 const height=mobile&&innerHeight>innerWidth&&h>w*.72?Math.round(1672*h/w):941
 if(height!==mapHeight){
  const rotated=(height===941)!==(mapHeight===941)
  mapHeight=height
  mapPoints=landscapePoints.map(([x,y])=>[x,y*height/941])
  zoom=1;pan=[0,0];cachedLimit=-1
  if(rotated)syncOrientation()
 }
 canvas.width=w;canvas.height=h
 c.imageSmoothingEnabled=true
}
resize()
window.onresize=resize
new ResizeObserver(resize).observe(canvas)
function milestones(){
 const first=games[0]
 const reached=[25,50,75,100].filter(x=>total()*100>=1189*x&&!first.state.rewards.includes('bible-'+x))
 if(reached.length){
  first.state.rewards.push(...reached.map(x=>'bible-'+x))
  first.save()
  chime(2)
 }
}
function hud(){
 milestones()
 $('#worldNo').textContent=overview?'JORNADA':'MUNDO '+String(wi+1).padStart(2,'0')
 $('#region').textContent=overview?'Bíblia':worlds[wi].title
 $('#total').textContent=overview?Math.floor(total()*100/1189)+'%':state.percent+'%'
 $('#skip').hidden=!(cross||busy())
 $('#medal').hidden=overview||!earnedWorld(wi)
 $('#reset').hidden=overview
 $('#atlas').textContent=overview?'Região':'Mapa'
 $("#advanceHint").hidden=overview
 if(overview){
  $('#ref').textContent='MUNDO '+(selected+1)+' · '+(selected<=unlocked()?'ENTRAR':'BLOQUEADO')
  $('strong').textContent=worlds[selected].title
  $('section').textContent=total()+' / 1.189 capítulos'
  $('#read').disabled=!!cross||selected>unlocked()
  $('#prev').disabled=!!cross||selected===0
  $('#next').disabled=!!cross||selected===13
  return
 }
 $('section').textContent=''

 const current=stages[target]
 if(total())$('#begin').textContent='Continuar jornada'
 $('#total').textContent=state.percent+'%'

 $('strong').textContent=current.title
 $('#ref').textContent=current.reference.toUpperCase()
 if(stages.length>8)$('section').textContent='Etapa '+(target+1)+' de '+stages.length
 else $('section').innerHTML=stages.map((_,i)=>'<i class="'+(game.earned(i)?(game.ready(i)?'on':'review'):'')+'"></i>').join('')
 $('#prev').disabled=busy()||target===0
 $('#next').disabled=busy()||target>=pointLimit()
 if(explore)$('#advanceHint').textContent=preview()?'Exploração • use as setas':'Ler • use as setas para explorar'
 $('#read').disabled=busy()
 $('#reset').disabled=busy()||target===0
 $('#pause').innerHTML='<svg viewBox="0 0 16 16"><path d="'+(paused?'M3 1v14l11-7z':'M3 2h4v12H3zM10 2h4v12h-4z')+'"/></svg>'
 $('#pause').ariaLabel=paused?'Continuar':'Pausar'
}
function updatePanel(){
 const list=stages[index].chapters,n=game.count(list)
 const percent=Math.round(n/list.length*100)
 $('.meter span').style.width=percent+'%'
 $('#summary').textContent=n+' de '+list.length+' capítulos · '+percent+'%'
 $('#finish').disabled=preview()||!game.ready(index)
 if(preview())$('#summary').textContent='Exploração • sem alterar suas leituras'
 $('#finish').textContent=game.earned(index)?'Concluir revisão':'Finalizar etapa'
 hud()
}
function read(){
 if(busy())return
 const stage=stages[index]
 $('#title').textContent=stage.title
 $('#reference').textContent=stage.reference.toUpperCase()
 $('#context').textContent=stage.context+' '+stage.lesson
 $('#checks').replaceChildren()
 for(const chapter of stage.chapters){
  const label=document.createElement('label'),box=document.createElement('input')
  box.type='checkbox'
  box.disabled=preview()
  box.checked=state.read.includes(chapter)
  box.onchange=()=>{game.mark(index,chapter,box.checked);updatePanel()}
  label.append(box,chapter)
  $('#checks').append(label)
 }
 updatePanel()
 panel.showModal()
 panel.scrollTop=0
}
function persist(){
 if(explore){saved=t;return}
 state.position=u
 state.target=target
 game.save()
 saved=t
}
function flush(){if(u!==state.position||target!==state.target)persist()}
window.addEventListener('pagehide',flush)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
function go(n,open=false){
 if(overview){if(!cross&&n>=0&&n<14){selected=n;pan=[0,0];hud()}return}
 pan=[0,0]
 if(busy()||n<0||n>pointLimit())return
 if(n===index)return read()
 target=n
 paused=false
 openOnArrival=open
 persist()
 hud()
}
$('#finish').onclick=()=>{
 if(preview())return
 const result=game.finish(index)
 if(!result)return
 panel.close()
 paused=false
 chime(result.complete?2:1)
 event=index
 start=prefs.reduce?t-1.55:t
 celebrate=result.complete
 target=state.target
 toast.textContent=result.complete?'Mundo concluído!':result.fresh?'Etapa concluída!':'Revisão concluída!'
 if(game.earned(stages.length-1)&&!result.complete){
  const pending=stages.findIndex((_,i)=>!game.ready(i)||!game.earned(i))
  toast.textContent='Falta revisar '+stages[pending].reference
  target=pending
  openOnArrival=true
  persist()
 }
 toast.hidden=false
 hud()
}
$('#close').onclick=()=>panel.close()
$('#medal').onclick=()=>showAward(false)
$('#read').onclick=()=>overview?enter(selected):read()
$('#pause').onclick=()=>{paused=!paused;hud();$('#pause').style.opacity=paused?.65:1}
$('#prev').onclick=()=>go((overview?selected:target)-1)
$('#next').onclick=()=>go((overview?selected:target)+1)
$('#reset').onclick=()=>go(0)
function hit(e){
 const transform=c.getTransform()
 const p=new DOMPoint(e.offsetX*density,e.offsetY*density).matrixTransform(transform.inverse())
 const reach=mobile?21*density/transform.a:0
 if(overview){
  let best=-1,distance=Math.max(85,reach)
  mapPoints.forEach(([x,y],i)=>{
   const d=Math.hypot(x-p.x,y-p.y)
   if(d<distance){best=i;distance=d}
  })
  return best
 }
 return stops.findIndex((v,i)=>{
  const [x,y]=position(v)
  return i<=pointLimit()&&Math.abs(p.x-x)<Math.max(65,reach)&&p.y>y-(i===index?(mobile?300:190):Math.max(60,reach))&&p.y<y+Math.max(55,reach)
 })
}
canvas.onclick=e=>{
 if(dragged)return
 const n=hit(e)
 if(portraitScreen.matches&&n<0){
  expandMap(!expanded())
  return
 }
 go(n,true)
 // In the atlas a tap selects a world. Show the separate entry controls.
 if(overview&&expanded()&&n>=0&&!cross)expandMap(false)
}
canvas.onkeydown=e=>{
 if(expanded()&&['Enter',' '].includes(e.key)){
  e.preventDefault()
  expandMap(false)
  $('#expandMap').focus()
 }
}
document.addEventListener('keydown',e=>{
 if(expanded()&&e.key==='Escape'&&!document.querySelector('dialog[open]'))expandMap(false)
})
canvas.onpointermove=e=>canvas.style.cursor=!busy()&&hit(e)>=0?'pointer':'default'
// Mantém o mapa inteiro na vertical e usa a própria paisagem atrás dos controles.
const background=document.createElement('canvas')
let backgroundArt
function mapScale(w,h){
 if(mapHeight!==941)return w/1672*zoom
 const scale=(mobile?Math.min(w/1672,h/941):Math.max(w/1672,h/941))*zoom
 if(scale*941<h||scale*1672<w){
  if(backgroundArt!==art||background.width!==w||background.height!==h){
   backgroundArt=art
   background.width=w
   background.height=h
   const ctx=background.getContext('2d')
   const span=Math.max(w+48,(h+48)*1672/941)
   ctx.filter='blur(10px) brightness(52%)'
   ctx.drawImage(art,(w-span)/2,(h-span*941/1672)/2,span,span*941/1672)
  }
  c.resetTransform()
  c.drawImage(background,0,0)
 }
 return scale
}
const basic=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4
const frameInterval=basic?32:1000/45
function frame(now){
 if(document.hidden){last=now;requestAnimationFrame(frame);return}
 if(now-last<frameInterval){requestAnimationFrame(frame);return}

 const dt=paused?0:Math.min(.08,(now-last)/1000)
 last=now;t+=dt
 if(overview){drawAtlas(dt);requestAnimationFrame(frame);return}
 const age=t-start
 if(age>=1.55&&!toast.hidden&&toast.dataset.type!=='load'){
  toast.hidden=true
  hud()
  if(celebrate){showAward(true);celebrate=false}
 }
 let delta=age<1.55?0:stops[target]-u
 if(delta){
 const [x,y]=position(u),[a,b]=position(u+.001)
 const speed=skip||prefs.reduce?999:dt*.135/Math.max(.055,Math.hypot(a-x,b-y))
 if(Math.abs(a-x)>.025)dir=Math.sign((a-x)*delta)
 if(Math.floor(t*4)!==Math.floor((t-dt)*4))chime(3)
 u+=Math.sign(delta)*Math.min(speed,Math.abs(delta))
 if(Math.abs(stops[target]-u)<.0001){
  u=stops[target];index=target;delta=0;skip=false
  persist();hud()
  if(openOnArrival){openOnArrival=false;read()}
 }else if(t-saved>.4)persist()
 }
 let [x,y]=position(u)
 let w=canvas.width,h=canvas.height,s=mapScale(w,h)
 const offset=(i,size,max,p)=>{
 camera[i]+=(p+pan[i]-camera[i])*(prefs.reduce?1:1-Math.exp(-dt*5))
 if(max*s<size)return Math.round((size-max*s)/2)
 return Math.round(Math.max(size-max*s,Math.min(0,size/2-camera[i]*s)))
 }
 c.setTransform(s,0,0,s,offset(0,w,width,x),offset(1,h,mapHeight,y-130))
 const time=prefs.reduce?0:t
 if(!wi){
 drawScene()
 c.save();c.scale(1,mapHeight/941)
 ambient(c,time)
 effects(c,time,state.rewards,event,age,x,y*941/mapHeight)
 c.restore()
 if(mapHeight!==941){
  road(c,position,0,14,stops[pointLimit()])
 }else{
 if(cachedLimit!==pointLimit()){
  cachedLimit=pointLimit()
  const layer=pathLayer.getContext('2d')
  layer.clearRect(0,0,1672,941)
  trail(layer,stops[cachedLimit])
 }
 c.drawImage(pathLayer,0,0)
 }
 }else{
 const left=-c.getTransform().e/s
 for(let j=Math.max(0,Math.floor(left/1672));j<Math.min(width/1672,Math.ceil((left+w/s)/1672));j++){
  c.save();c.translate(j*1672,0)
  if(j%2){c.translate(1672,0);c.scale(-1,1)}
  drawScene()
  c.scale(1,mapHeight/941)
  weather(c,wi+1,time,game,j)
  c.restore()
 }
 const step=(width-354)/(stops.length-1)
 road(c,position,Math.max(0,Math.floor((left-195)/step)),Math.min(stops.length-1,Math.ceil((left+w/s)/step)),pointLimit())
 }
 const factor=mapHeight!==941?Math.min(2.2,Math.max(1,.49*density/s)):mobile?Math.max(1,Math.min(1.65,0.36*density/s)):1
 const originX=c.getTransform().e
 stops.forEach((v,i)=>{
  const [px,py]=position(v)
  if(px*s+originX < -90*s||px*s+originX>w+90*s)return
  c.save();c.translate(px,py);c.scale(factor,factor)
  marker(c,0,0,game.earned(i)||i===index&&!delta,i===index&&!delta,i<=pointLimit())
  c.restore()
 })
 c.save();c.translate(x,y);c.scale(factor,factor)
 pilgrim(c,0,-(age<1.3&&!prefs.reduce?Math.abs(Math.sin(age*7))*42:0),time,delta,dir,age<1.3&&!prefs.reduce)
 c.restore()
 if(panel.open){
  c.fillStyle='#723f2a';c.fillRect(x+10,y-70,55,42)
  c.fillStyle='#ffefa7';c.fillRect(x+13,y-68,49,36)
  c.fillStyle='#a66535';for(let j=0;j<3;j++)c.fillRect(x+19,y-61+j*8,32-j*5,3)
 }
 if(age<1.5&&wi&&!prefs.reduce){
 for(let j=0;j<40;j++){c.fillStyle=j%2?'#ffdf52':'white';c.fillRect(x+Math.sin(j*8)*age*140,y-65+Math.cos(j*8)*age*110,7,7)}
 }
 requestAnimationFrame(frame)
}
const home=$('#home'),book=$('#book')
let dragged=false
setup()
function setup(){
 hud()
 if(total())$('#begin').textContent='Continuar jornada'
 const guide=$('#guide')
 function tutorial(second=false){
  $('#step').textContent='COMO JOGAR • '+(second?'2':'1')+' DE 2'
  $('#guideTitle').textContent=second?'Marque sua leitura':'Toque no tema'
  $('#guideStart').hidden=second
  $('#guideEnd').hidden=!second
  $('#guideNext').textContent=second?'Entendi':'Próximo'
  $('#guideNext').onclick=()=>second?guide.close():tutorial(true)
  if(!guide.open)guide.showModal()
  guide.scrollTop=0
 }
 $('#skipGuide').onclick=()=>guide.close()
 $('#help').onclick=()=>{$('#account').close();tutorial()}
 const welcome=()=>{home.showModal();tutorial()}
 if($('#account').open){
  const afterImport=()=>{
   if($('#account').open)return
   $('#account').removeEventListener('close',afterImport)
   welcome()
  }
  $('#account').addEventListener('close',afterImport)
 }else welcome()
 $('#expandMap').onclick=()=>{expandMap(true);canvas.focus({preventScroll:true})}
 $('#begin').onclick=()=>{audio();home.close();enter(lastWorld())}
 $('#explore').onclick=()=>{audio();home.close();atlas()}
 $('#atlas').onclick=()=>overview?enter(wi):atlas()
 $('#center').onclick=()=>{pan=[0,0];zoom=1;selected=wi;hud()}
 $('#skip').onclick=()=>{paused=false;skip=u!==stops[target];if(cross)cross.elapsed=3;else start=-100}
 $('#menu').onclick=()=>journal(games,enter,lastWorld(),ending)
 document.addEventListener('pointerdown',()=>{audio()},{once:true})
 const touch=new Map()
 let gap=0
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  dragged=touch.size>0
  touch.set(e.pointerId,[e.clientX,e.clientY])
 }
 const limit=z=>Math.max(1,Math.min(3,z))
 $('#smaller').onclick=()=>{zoom=limit(zoom-.5)}
 $('#larger').onclick=()=>{zoom=limit(zoom+.5)}
 $('#fitMap').onclick=()=>{zoom=1;pan=[0,0]}
 canvas.addEventListener('pointermove',e=>{
  const old=touch.get(e.pointerId)
  if(!old||cross)return
  const dx=e.clientX-old[0],dy=e.clientY-old[1]
  if(!dragged&&Math.hypot(dx,dy)<5)return
  dragged=true
  touch.set(e.pointerId,[e.clientX,e.clientY])
  if(touch.size===2){
   const [a,b]=touch.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(gap)zoom=limit(zoom*d/gap)
   gap=d
  }else{
   const s=c.getTransform().a/density
   const point=overview?mapPoints[selected]:position(u)
   pan[0]=Math.max(-point[0],Math.min((overview?1672:width)-point[0],pan[0]-dx/s))
   pan[1]=Math.max(-point[1],Math.min(mapHeight-point[1],pan[1]-dy/s))
  }
 })
 canvas.onpointerup=canvas.onpointercancel=e=>{touch.delete(e.pointerId);gap=0}
 canvas.onwheel=e=>{e.preventDefault();zoom=limit(zoom-e.deltaY*.002)}
}
async function load(id){
 const seq=++sceneId
 let img
 toast.dataset.type='load';toast.textContent='Carregando…';toast.hidden=false
 try{img=await decodeScene(id,mapHeight!==941)}catch{
  if(sceneId===seq){toast.hidden=true;toast.dataset.type='';cross=null;hud();alert('Mapa indisponível. Reconecte para baixar este cenário.')}
  return false
 }
 if(sceneId!==seq)return false
 art=img
 document.body.style.setProperty('--landscape','url("'+art.src+'")')
 toast.hidden=true;toast.dataset.type=''
 if(!prefs.reduce&&!mobile)canvas.animate([{opacity:.25,transform:'scale('+ (id===14?1.15:.9)+')'},{opacity:1,transform:'none'}],{duration:470})
 return true
}
async function enter(i,stage){
 if(i>unlocked()||!await load(i))return
 expandMap(true)
 overview=false;cross=null;wi=i;selected=i
 syncOrientation()
 game=games[i];state=game.state;stages=worlds[i].stages
 ;({position:basePosition,stops,width,trail}=route(worlds[i]))
 u=state.position;target=index=state.target;camera=position(u);camera[1]-=130
 zoom=1;pan=[0,0];start=-100;event=-1;celebrate=paused=skip=openOnArrival=false
 $('#medal').innerHTML=badge(i);$('#medal').ariaLabel=worlds[i].seal
 canvas.ariaLabel=worlds[i].title
 if(!explore&&(state.read.length||i||state.rewards.length)){state.last=Date.now();persist()}
 theme(i+1);hud()
 if(!prefs.reduce)$('#player').animate([{transform:'translateY(-50px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:550})
 if(stage!==undefined&&!busy())go(stage,true)
}
async function atlas(travel=false){
 if(busy()&&!overview){skip=true;start=-100;paused=false;requestAnimationFrame(()=>setTimeout(()=>atlas(travel),100));return}
 if(!await load(14))return
 expandMap(true)
 overview=true;paused=false;selected=wi;zoom=1;pan=[0,0]
 syncOrientation()
 camera=[...mapPoints[wi]]
 cross=travel?{elapsed:0}:null
 canvas.ariaLabel='Mapa dos 14 mundos'
 theme(0);hud()
}
function point(n){
 const i=Math.floor(n),a=mapPoints[i],b=mapPoints[Math.min(i+1,13)]
 return a.map((v,j)=>v+(b[j]-v)*(n-i))
}
function drawAtlas(dt){
 if(cross){
  cross.elapsed+=dt
  if((cross.elapsed>=2.6||prefs.reduce)&&!cross.loading){
   cross.loading=true
   enter(wi+1)
  }
 }
 const hero=point(wi+(cross?Math.min(1,cross.elapsed/2):0))
 const focus=cross?hero:mapPoints[selected]
 const w=canvas.width,h=canvas.height,s=mapScale(w,h)
 const offsets=focus.map((v,i)=>{
  camera[i]+=(v+pan[i]-camera[i])*(prefs.reduce?1:1-Math.exp(-dt*6))
  const size=i?h:w
  if((i?mapHeight:1672)*s<size)return Math.round((size-(i?mapHeight:1672)*s)/2)
  return Math.min(0,Math.max(size-(i?mapHeight:1672)*s,size/2-s*camera[i]))
 })
 c.setTransform(s,0,0,s,...offsets)
 drawScene()
 const max=unlocked()
 road(c,point,0,13,max)
 mapPoints.forEach(([x,y],i)=>{
  if(i>max||cross&&i===wi+1){
   c.save();c.globalAlpha=i>max?.58:Math.max(0,.58-cross.elapsed*.45)
   const mist=c.createRadialGradient(x,y,15,x,y,138)
   mist.addColorStop(0,'#eefaff');mist.addColorStop(1,'#eefaff00')
   c.fillStyle=mist;c.fillRect(x-138,y-138,276,276)
   c.restore()
  }
  if(mobile){
   const r=Math.min(88,Math.max(50,17*density/s))
   c.beginPath();c.arc(x,y,r,0,2*Math.PI)
   c.fillStyle=selected===i?'#ffda78':i<=max?'#125761':'#192541'
   c.fill();c.lineWidth=7;c.strokeStyle='#fff1c5';c.stroke()
   c.fillStyle=selected===i?'#162641':'#fff1c5'
   c.font='bold '+Math.round(r*1.08)+'px system-ui';c.textAlign='center'
   c.fillText(String(i+1),x,y+r*.37)
   return
  }
  marker(c,x,y,i<=earnedLimit(),i===wi&&!cross,i<=max)
  c.fillStyle=selected===i?'#ffcf58':'#182542';c.fillRect(x-34,y+42,68,39)
  c.fillStyle=selected===i?'#192541':'#fff5c5';c.font='bold 32px system-ui';c.textAlign='center'
  c.fillText(String(i+1).padStart(2,'0'),x,y+73)
 })
 if(cross&&[2,9,10,12].includes(wi)){
  c.fillStyle='#683720';c.fillRect(hero[0]-84,hero[1],168,20)
  c.fillStyle='#ce8647';c.fillRect(hero[0]-69,hero[1]+20,138,15)
 }
 const lift=mobile?Math.min(88,Math.max(50,17*density/s)):0
 c.save();c.translate(hero[0],hero[1]-lift)
 if(mapHeight!==941)c.scale(1.55,1.55)
 pilgrim(c,0,0,prefs.reduce?0:t,!!cross,1)
 c.restore()
 if(cross&&!mobile){
  c.setTransform(1,0,0,1,0,0)
  c.font='bold '+Math.min(28,w/16)+'px system-ui'
  c.textAlign='center';c.fillStyle='#172341ea';c.fillRect(0,h*.24,w,50)
  c.fillStyle='#ffda78';c.fillText(worlds[wi+1].title,w/2,h*.24+33)
 }
}
function showAward(fresh){
 const final=wi===13
 $('#badge').innerHTML=badge(wi)
 $('#award small').textContent='MUNDO '+(wi+1)+' CONCLUÍDO'
 $('#award h2').textContent=worlds[wi].seal
 $('#award p').textContent='Você conquistou o selo de '+worlds[wi].title+'!'
 $('#award h3').textContent=final?'Jornada Bíblica':worlds[wi+1].title
 $('#award small:last-of-type').textContent=final?'ÚLTIMO TERRITÓRIO':'PRÓXIMO MUNDO'
 $('#back').textContent=fresh?(final?'Ver conclusão':'Viajar para o próximo mundo'):'Voltar ao mapa'
 $('#back').onclick=()=>{award.close();if(fresh)final?ending():atlas(true)}
 award.showModal()
}
async function ending(){
 if(total()!==1189||!worlds.every((_,i)=>earnedWorld(i))){
  const i=games.findIndex(g=>g.state.read.length!==Object.keys(g.world.keys).length||!earnedWorld(g.world.i))
  const j=worlds[i].stages.findIndex((_,j)=>!games[i].ready(j)||!games[i].earned(j))
  await enter(i,j);return
 }
 theme(15)
 const dialog=$('#book')
 dialog.innerHTML='<canvas width="640" height="360"></canvas><h2></h2><button class="gold">Pular retrospectiva</button>'
 dialog.showModal()
 let stop=prefs.reduce
 dialog.querySelector('button').onclick=()=>stop=true
 const d=dialog.querySelector('canvas').getContext('2d')
 for(const w of worlds){
  if(stop||!dialog.open)break
  const img=new Image();img.src=w.i?import.meta.env.BASE_URL+'maps/'+(w.i+1)+'.webp':import.meta.env.BASE_URL+'origens.webp'
  try{await img.decode()}catch{continue}
  dialog.querySelector('h2').textContent=w.title
  for(let j=0;j<30&&dialog.open&&!stop;j++){
   d.drawImage(img,0,0,640,360)
   d.save();d.scale(.55,.55);pilgrim(d,220+j*24,490,j/20,true,1);d.restore()
   await new Promise(r=>setTimeout(r,40))
  }
 }
 if(!dialog.open)return
 chime(2);certificate(games)
}
requestAnimationFrame(frame)

}
startGame().catch(error=>{console.error(error);window.openingScreen.problem()})
if(import.meta.env.PROD&&location.protocol!=='file:'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js',{scope:'/jornadabiblica'}).catch(()=>console.warn('Cache offline indisponível'))
}
