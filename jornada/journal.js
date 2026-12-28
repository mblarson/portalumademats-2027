import {prefs,volumes,chime} from './sound'
import {badge} from './scenes'
import {pilgrim} from './sprites'
const $=s=>document.querySelector(s)
const book=$('#book')
const date=t=>new Date(t).toLocaleDateString('pt-BR')
function history(games){
 return games.flatMap(g=>g.state.read.map(name=>({name,t:g.state.dates[name]}))).sort((a,b)=>(b.t||0)-(a.t||0))
}
function collection(games){
 return '<div class="collection">'+games.map((g,i)=>'<figure class="'+(g.state.rewards.includes(g.world.seal)?'':'dim')+'">'+badge(i)+'<figcaption>'+g.world.seal+'</figcaption></figure>').join('')+'</div>'
}
function closeButton(){
 const btn=document.createElement('button')
 btn.textContent='Voltar ao mapa';btn.className='gold';btn.onclick=()=>book.close();book.append(btn)
}
export function journal(games,enter,current,ending){
 const readings=history(games),n=readings.length
 const sealed=games.filter(g=>g.state.rewards.includes(g.world.seal)).length
 const days=new Set(readings.filter(x=>x.t).map(x=>date(x.t)))
 const day=new Date()
 if(!days.has(date(day)))day.setDate(day.getDate()-1)
 let streak=0
 while(days.has(date(day))){streak++;day.setDate(day.getDate()-1)}
 const events=games.flatMap((g,i)=>g.world.stages.map((s,j)=>({...s,i,j,visible:g.earned(j)}))).filter(s=>s.visible)
 book.innerHTML=`<small>JORNADA BÍBLICA</small><h2>Diário do Peregrino</h2>
 <canvas width="160" height="185" id="avatar"></canvas><h3 id="name"></h3>
 <p>${n} / 1.189 capítulos · ${Math.floor(n*100/1189)}%<br>${sealed} de 14 mundos concluídos<br>${games[current].world.title}</p>
 <p>Última leitura · ${readings[0]?.t?date(readings[0].t):'sem data'}<br>Dias consecutivos · ${streak}<br>${events.length} acontecimentos descobertos</p>
 <button id="resume" class="gold">Continuar jornada</button>
 <details><summary>Coleção de selos</summary>${collection(games)}<p>Marcos de leitura</p>${[25,50,75,100].map(x=>'<b class="'+(games[0].state.rewards.includes('bible-'+x)?'won':'')+'">'+x+'%</b>').join('')}</details>
 <details><summary>Linha do tempo bíblica</summary><p>Ordem de estudo aproximada. Os livros podem abranger períodos distintos.</p><select aria-label="Testamento"><option>Antigo Testamento</option><option>Novo Testamento</option></select><div id="events"></div></details>
 <details><summary>Histórico de leituras</summary><p>Última marcação dos capítulos lidos</p>${readings.map(x=>'<p>'+x.name+' · '+(x.t?date(x.t):'sem data')+'</p>').join('')||'<p>Nenhuma leitura marcada.</p>'}</details>
 <details><summary>Configurações</summary><label>Música<input type="range" id="music"></label><label>Efeitos<input type="range" id="fx"></label><label><input type="checkbox" id="reduce">Reduzir movimento</label></details>
 ${sealed===14?'<button id="end" class="gold">Encerramento e certificado</button>':''}`
 $('#name').textContent=$('#identity').dataset.player||$('#identity').textContent
 pilgrim($('#avatar').getContext('2d'),76,172,0,false,1)
 $('#resume').onclick=()=>{book.close();enter(current)}
 if($('#end'))$('#end').onclick=()=>{book.close();ending()}
 const select=book.querySelector('select')
 select.selectedIndex=current>=9?1:0
 select.onchange=()=>{
  $('#events').innerHTML=events.filter(e=>Number(e.i>=9)===select.selectedIndex).map(s=>`<details><summary>${s.title}</summary><small>${games[s.i].world.title} · ${s.reference}</small><p>${games[s.i].world.period} · ${s.people}</p><p>${s.context} ${s.lesson} ${s.note}</p><button class="gold" data-stage="${s.i},${s.j}">Revisitar</button></details>`).join('')||'<p>Conclua uma etapa deste testamento para descobrir seu primeiro acontecimento.</p>'
  book.querySelectorAll('[data-stage]').forEach(el=>el.onclick=()=>{book.close();enter(...el.dataset.stage.split(',').map(Number))})
 }
 select.onchange()
 for(const id of ['music','fx','reduce']){
  const el=$('#'+id)
  el.value=prefs[id];el.checked=!!prefs[id]
  el.oninput=()=>{prefs[id]=id==='reduce'?el.checked:+el.value;volumes();if(id==='fx')chime()}
 }
 closeButton()
 book.showModal();book.scrollTop=0
}
export function certificate(games){
 const dates=history(games).map(x=>x.t).filter(Boolean)
 const time=dates.length===1189?Math.ceil((Math.max(...dates)-Math.min(...dates))/86400000):null
 book.innerHTML=`<small>JORNADA CONCLUÍDA</small><h2>Da criação à eternidade</h2><p>Você percorreu 14 mundos, 66 livros e 1.189 capítulos. Que esta leitura continue dando frutos em sua vida.</p>${time!==null?'<p>'+Math.max(1,time)+' dia(s) entre as leituras registradas</p>':''}${collection(games)}<label>Nome<input type="text" maxlength="50" id="signed"></label><button class="gold" id="download">Baixar certificado</button>`
 $('#signed').value=$('#identity').dataset.player||$('#identity').textContent.split('@')[0]
 $('#download').onclick=()=>{
 const cv=document.createElement('canvas');cv.width=1600;cv.height=1000
 const c=cv.getContext('2d')
 c.fillStyle='#192541';c.fillRect(0,0,1600,1000)
 c.strokeStyle='#ffda78';c.lineWidth=9;c.strokeRect(32,32,1536,936);c.strokeRect(55,55,1490,890)
 c.textAlign='center'
 const line=(y,size,str)=>{c.fillStyle=y===420?'#fff6d2':'#ffda78';c.font='700 '+size+'px system-ui';c.fillText(str,800,y,1400)}
 line(170,90,'Jornada Bíblica');line(266,44,'CERTIFICADO DE CONCLUSÃO')
 line(420,90,$('#signed').value.trim()||'Peregrino')
 line(545,44,'concluiu a leitura dos 66 livros da Bíblia.')
 line(635,52,'14 mundos • 1.189 capítulos')
 pilgrim(c,800,843,0,false,1);line(912,32,'Emitido em '+date(Date.now()))
 const link=document.createElement('a');link.download='Jornada-Biblica.png';link.href=cv.toDataURL();link.click()
 }
 closeButton();book.scrollTop=0
}
