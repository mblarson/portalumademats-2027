import './style.css'
import {worlds} from './library'
import {portraitLayout,paintPortrait} from './portrait'
import {mapPoints as widePoints,route,road,badge,weather} from './scenes'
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
const upright=()=>innerHeight>innerWidth
function sceneURL(id,tall){
 const path=tall?'maps/portrait/'+(id+1)+'.webp':id?'maps/'+(id+1)+'.webp':'origens.webp'
 return import.meta.env.BASE_URL+path
}
async function getArt(id,tall){
 const img=new Image()
 img.src=sceneURL(id,tall)
 try{await img.decode()}catch{
  // Previously downloaded maps remain playable after rotating offline.
  img.src=sceneURL(id,!tall)
  await img.decode()
 }
 return img
}

import {account} from './account'
import {journey} from './progress'
import {effects,seal} from './effects'


async function startGame(){
const opening=window.openingScreen
opening.advance(25,'Carregando o cenário…')
art=await getArt(0,upright())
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
const basic=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4
let portrait=null,mapPoints=widePoints,density=1
function position(n){
 const point=basePosition(n)
 return portrait?portrait.project(point,wi):point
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
function resize(){
 const wasTall=!!portrait
 const w=innerWidth,h=innerHeight
 density=upright()?Math.min(devicePixelRatio||1,basic?1.25:2,1800/h):1
 const pw=Math.round(w*density),ph=Math.round(h*density)
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
 c.imageSmoothingEnabled=true
 const top=Math.max($('#tools').getBoundingClientRect().bottom,$('#accountTab').getBoundingClientRect().bottom)
 portrait=upright()?portraitLayout(w,h,top+8,$('footer').getBoundingClientRect().top-10):null
 mapPoints=portrait?.points||widePoints
 if(wasTall!==!!portrait){
  zoom=1;pan=[0,0]
  camera=overview?[...mapPoints[selected]]:position(u)
  if(!overview)camera[1]-=130
  const old=art,id=overview?14:wi
  if(old.src!==new URL(sceneURL(id,!!portrait),location.href).href){
   getArt(id,!!portrait).then(img=>{
    if(old===art&&wasTall!==!!portrait)art=img
   }).catch(()=>{})
  }
 }
}
resize()
window.onresize=resize
const bounds=new ResizeObserver(resize)
for(const el of [$('#tools'),$('footer')])bounds.observe(el)
function milestones(){
 const first=games[0]
 const reached=[25,50,75,100].filter(x=>total()*100>=1189*x&&!first.state.rewards.includes('bible-'+x))
 if(reached.length){
  first.state.rewards.push(...reached.map(x=>'bible-'+x))
  first.save()
  chime(2)
 }
}
let arrival
function highlightCheckpoint(){
 arrival?.cancel()
 if(overview||busy()||panel.open||preview()||(game.ready(index)&&game.earned(index)))return
 if(prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 arrival=$('footer').animate([
  {translate:'0 0',borderColor:'#ffdb83'},
  {translate:'0 -7px',borderColor:'#fff9ac',offset:.38},
  {translate:'0 0',borderColor:'#ffdb83'}
 ],{duration:650,iterations:2,easing:'ease-in-out'})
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
 const backWorld=explore&&!overview&&target===0&&wi>0
 const nextWorld=explore&&!overview&&target===stages.length-1&&wi<unlocked()
 $('#prev').ariaLabel=backWorld?'Mundo anterior':'Voltar'
 $('#next').ariaLabel=nextWorld?'Próximo mundo':'Avançar'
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
 $('#prev').disabled=busy()||(target===0&&!backWorld)
 $('#next').disabled=busy()||(target>=pointLimit()&&!nextWorld)
 if(explore)$('#advanceHint').textContent=nextWorld?'Ler • próximo mundo →':backWorld?'← Mundo anterior • Ler':preview()?'Exploração • use as setas':'Ler • use as setas para explorar'
 else $('#advanceHint').lastChild.textContent=game.ready(target)
   ?(game.earned(target)?'Rever leitura':'Concluir etapa')
   :'Ler e marcar para avançar'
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
 arrival?.cancel()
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
 arrival?.cancel()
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
function stepBy(direction){
 if(overview)return go(selected+direction)
 const next=target+direction
 if(!explore||busy()||(next>=0&&next<stages.length))return go(next)
 const world=wi+direction
 if(world<0||world>unlocked())return
 $('#prev').disabled=$('#next').disabled=true
 return enter(world,undefined,direction>0?0:worlds[world].stages.length-1)
}
$('#prev').onclick=()=>stepBy(-1)
$('#next').onclick=()=>stepBy(1)
$('#reset').onclick=()=>go(0)
function hit(e){
 const m=c.getTransform()
 const p=new DOMPoint(e.offsetX*density,e.offsetY*density).matrixTransform(m.inverse())
 const radius=portrait?Math.max(90,22*density/m.a):0
 if(overview){
  let nearest=-1,distance=radius||85
  mapPoints.forEach(([x,y],i)=>{
   const d=Math.hypot(x-p.x,y-p.y)
   if(d<distance){nearest=i;distance=d}
  })
  return nearest
 }
 return stops.findIndex((v,i)=>{
  const [x,y]=position(v)
  const up=i===index?180*(portrait?.iconScale||1):Math.max(60,radius)
  return i<=pointLimit()&&Math.abs(p.x-x)<Math.max(65,radius)&&p.y>y-up&&p.y<y+Math.max(55,radius)
 })
}
canvas.onclick=e=>{if(!dragged)go(hit(e),true)}
canvas.onpointermove=e=>canvas.style.cursor=!busy()&&hit(e)>=0?'pointer':'default'
function mapScale(w,h){
 return (portrait?w/1672:Math.max(w/1672,h/941))*zoom
}
// Extend the scenery beyond the end stops so the camera can follow even
// the short opening route. Keep the same transform for art, path and hit tests.
function portraitScene(left,right,margin,time,age,x,y){
 const pages=width/1672
 const span=(width+2*margin)/pages
 const first=Math.max(0,Math.floor((left+margin)/span))
 const end=Math.min(pages,Math.ceil((right+margin)/span))
 for(let j=first;j<end;j++){
  c.save()
  c.translate((j+j%2)*span-margin,0)
  c.scale((j%2?-1:1)*span/1672,1)
  paintPortrait(c,art,portrait.height)
  c.scale(1,portrait.height/941)
  if(wi)weather(c,wi+1,time,game,j)
  else ambient(c,time)
  c.restore()
 }
 if(!wi){
  c.save()
  c.scale(1,portrait.height/941)
  effects(c,time,state.rewards,event,age,x,y*941/portrait.height)
  c.restore()
 }
}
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
 const [x,y]=basePosition(u),[a,b]=basePosition(u+.001)
 const speed=skip||prefs.reduce?999:dt*.135/Math.max(.055,Math.hypot(a-x,b-y))
 if(Math.abs(a-x)>.025)dir=Math.sign((a-x)*delta)
 if(Math.floor(t*4)!==Math.floor((t-dt)*4))chime(3)
 u+=Math.sign(delta)*Math.min(speed,Math.abs(delta))
 if(Math.abs(stops[target]-u)<.0001){
  u=stops[target];index=target;delta=0;skip=false
  persist();hud()
  if(openOnArrival){openOnArrival=false;read()}else highlightCheckpoint()
 }else if(t-saved>.4)persist()
 }
 let [x,y]=position(u)
 let w=canvas.width,h=canvas.height,s=mapScale(w,h)
 const offset=(i,size,max,p,margin=0)=>{
 camera[i]+=(p+pan[i]-camera[i])*(prefs.reduce?1:1-Math.exp(-dt*5))
 if(max*s<size)return Math.round((size-max*s)/2)
 return Math.round(Math.max(size-(max+margin)*s,Math.min(margin*s,size/2-camera[i]*s)))
 }
 const margin=portrait?Math.min(510,width*.18):0
 // On a one-page route, share the movement between the hero and camera
 // instead of pinning the view to either edge for several stops.
 const follow=portrait&&width===1672?Math.min(1,.45+(zoom-1)):1
 const focusX=width/2+(x-width/2)*follow
 const dx=offset(0,w,width,focusX,margin),dy=offset(1,h,portrait?.height||941,y-130)
 c.setTransform(s,0,0,s,dx,dy)
 const time=prefs.reduce?0:t
 if(portrait){
  portraitScene(-dx/s,(w-dx)/s,margin,time,age,x,y)
  const step=(width-354)/(stops.length-1)
  const start=wi?Math.max(0,Math.floor((-dx/s-190)/step)):0
  const end=wi?Math.min(stops.length-1,Math.ceil(((w-dx)/s)/step)):14
  road(c,position,start,end,stops[pointLimit()])
 }else if(!wi){
 c.drawImage(art,0,0,1672,941)
 ambient(c,time)
 effects(c,time,state.rewards,event,age,x,y)
 if(cachedLimit!==pointLimit()){
  cachedLimit=pointLimit()
  const layer=pathLayer.getContext('2d')
  layer.clearRect(0,0,1672,941)
  trail(layer,stops[cachedLimit])
 }
 c.drawImage(pathLayer,0,0)
 }else{
 const left=-c.getTransform().e/s
 for(let j=Math.max(0,Math.floor(left/1672));j<Math.min(width/1672,Math.ceil((left+w/s)/1672));j++){
  c.save();c.translate(j*1672,0)
  if(j%2){c.translate(1672,0);c.scale(-1,1)}
  c.drawImage(art,0,3,art.width,art.height-6,0,0,1672,941)
  weather(c,wi+1,time,game,j)
  c.restore()
 }
 const step=(width-354)/(stops.length-1)
 road(c,position,Math.max(0,Math.floor((left-195)/step)),Math.min(stops.length-1,Math.ceil((left+w/s)/step)),pointLimit())
 }
 const size=portrait?.iconScale||1
 stops.forEach((v,i)=>{
  const [px,py]=position(v)
  if(px*s+dx < -120*s||px*s+dx>w+120*s)return
  c.save();c.translate(px,py);c.scale(size,size)
  marker(c,0,0,game.earned(i)||i===index&&!delta,i===index&&!delta,i<=pointLimit())
  c.restore()
 })
 c.save();c.translate(x,y);c.scale(size,size)
 pilgrim(c,0,age<1.3&&!prefs.reduce?-Math.abs(Math.sin(age*7))*42:0,time,delta,dir,age<1.3&&!prefs.reduce)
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
  if(!touch.size)dragged=false
  touch.set(e.pointerId,[e.clientX,e.clientY])
 }
 const limit=z=>Math.max(1,Math.min(3,z))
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
   pan[1]=Math.max(-point[1],Math.min((portrait?.height||941)-point[1],pan[1]-dy/s))
  }
 })
 canvas.onpointerup=canvas.onpointercancel=e=>{touch.delete(e.pointerId);gap=0}
 canvas.onwheel=e=>{e.preventDefault();zoom=limit(zoom-e.deltaY*.002)}
}
async function load(id){
 const seq=++sceneId
 let img
 toast.dataset.type='load';toast.textContent='Carregando…';toast.hidden=false
 try{
  const tall=!!portrait
  img=await getArt(id,tall)
  if(tall!==!!portrait)img=await getArt(id,!!portrait)
 }catch{
  if(sceneId===seq){toast.hidden=true;toast.dataset.type='';cross=null;hud();alert('Mapa indisponível. Reconecte para baixar este cenário.')}
  return false
 }
 if(sceneId!==seq)return false
 art=img;toast.hidden=true;toast.dataset.type=''
 if(!prefs.reduce&&!portrait)canvas.animate([{opacity:.25,transform:'scale('+ (id===14?1.15:.9)+')'},{opacity:1,transform:'none'}],{duration:470})
 return true
}
async function enter(i,stage,explorationPoint){
 if(i>unlocked()||!await load(i))return
 overview=false;cross=null;wi=i;selected=i
 game=games[i];state=game.state;stages=worlds[i].stages
 ;({position:basePosition,stops,width,trail}=route(worlds[i]))
 // Crossing a world boundary in exploration only moves the local cursor.
 const jump=explore&&explorationPoint!==undefined
 target=index=jump?explorationPoint:state.target
 u=jump?stops[target]:state.position
 camera=position(u);camera[1]-=130
 zoom=1;pan=[0,0];start=-100;event=-1;celebrate=paused=skip=openOnArrival=false
 $('#medal').innerHTML=badge(i);$('#medal').ariaLabel=worlds[i].seal
 canvas.ariaLabel=worlds[i].title
 if(!explore&&(state.read.length||i||state.rewards.length)){state.last=Date.now();persist()}
 theme(i+1);hud()
 if(!prefs.reduce)$('#player').animate([{transform:'translateY(-50px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:550})
 if(stage!==undefined&&!busy())go(stage,true)
 else highlightCheckpoint()
}
async function atlas(travel=false){
 arrival?.cancel()
 if(busy()&&!overview){skip=true;start=-100;paused=false;requestAnimationFrame(()=>setTimeout(()=>atlas(travel),100));return}
 if(!await load(14))return
 overview=true;paused=false;selected=wi;zoom=1;pan=[0,0]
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
  return Math.min(0,Math.max(size-(i?(portrait?.height||941):1672)*s,size/2-s*camera[i]))
 })
 c.setTransform(s,0,0,s,...offsets)
 if(portrait)paintPortrait(c,art,portrait.height)
 else c.drawImage(art,0,3,art.width,art.height-6,0,0,1672,941)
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
  if(portrait){
   const r=Math.max(56,Math.min(90,17*density/s))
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
 c.save();c.translate(...hero)
 if(portrait){
  c.translate(0,-Math.max(56,Math.min(90,17*density/s)))
  const k=Math.min(1.45,portrait.iconScale)
  c.scale(k,k)
 }
 pilgrim(c,0,0,prefs.reduce?0:t,!!cross,1)
 c.restore()
 if(cross){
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
