const union=(a,b)=>[...new Set([...a,...b])].sort()
const newest=(a,b)=>!a?b:!b?a:a.clock>b.clock||a.clock===b.clock&&a.device>b.device?a:b
export function merge(a,b){
 const chapters={...a.chapters}
 for(const [id,v] of Object.entries(b.chapters))chapters[id]=newest(chapters[id],v)
 // Retain the first completion even when two devices sync out of order.
 const checkpoint_times={...a.checkpoint_times}
 for(const [id,time] of Object.entries(b.checkpoint_times||{})){
  if(Number.isSafeInteger(time)&&time>0&&(!checkpoint_times[id]||time<checkpoint_times[id]))checkpoint_times[id]=time
 }
 return {chapters,checkpoint_times,travel:newest(a.travel,b.travel),
  rewards:union(a.rewards,b.rewards),completed_stages:union(a.completed_stages,b.completed_stages),
  unlocked_stages:union(a.unlocked_stages,b.unlocked_stages)}
}
import {worlds} from './library.js'
import {stops as original} from './route.js'
export const worldId='GEN-ORIGINS'
export function model(origins=worlds[0]){
const stages=origins.stages
const stops=origins.i?stages.map((_,i)=>i):original
const ids=origins.i?stages.map(s=>s.id):['GEN-BEGIN','GEN-FALL','GEN-FLOOD','GEN-COVENANT','GEN-BABEL']
const rewards=[...stages.map(s=>s.reward),origins.seal]
const rewardIds=origins.i?[...ids,'seal-'+origins.id]:['garden','seeds','rain','rainbow','tower','seal-origins']
if(!origins.i)for(const percent of [25,50,75,100]){
 rewards.push('bible-'+percent)
 rewardIds.push('bible-'+percent)
}
const names=stages.flatMap(s=>s.chapters)
const chapterId=name=>origins.keys[name]
const empty=()=>({chapters:{},checkpoint_times:{},completed_stages:[],unlocked_stages:[ids[0]],rewards:[],travel:null})
function decode(doc){
 const read=names.filter(n=>doc.chapters[chapterId(n)]?.done)
 const unlocked=Math.max(0,...doc.unlocked_stages.map(id=>ids.indexOf(id)))
 const target=Math.max(0,Math.min(unlocked,ids.indexOf(doc.travel?.target)))
 const position=Math.max(0,Math.min(stops[unlocked],Number(doc.travel?.position)||0))
 return {checkpointTimes:{...doc.checkpoint_times},dates:Object.fromEntries(read.map(n=>[n,doc.chapters[chapterId(n)].date??doc.chapters[chapterId(n)].clock])),last:doc.travel?.clock||0,read,unlocked,target,position,percent:Math.round(read.length*100/names.length),
  rewards:rewards.filter((_,i)=>doc.rewards.includes(rewardIds[i])||ids[i]&&doc.completed_stages.includes(ids[i]))}
}
// Registra apenas campos alterados. Ausência de marcação não equivale a desmarcar.
function change(doc,previous,next,device,importing=false){
 const patch=empty()
 const clock=Math.max(Date.now(),1+(doc.travel?.clock||0),...Object.values(doc.chapters).map(v=>v.clock+1))
 for(const name of names){
  const done=next.read.includes(name)
  if(importing?!done||doc.chapters[chapterId(name)]:previous.read.includes(name)===done)continue
  patch.chapters[chapterId(name)]={done,clock,device,date:next.dates?.[name]||(importing?0:clock)}
 }
 patch.unlocked_stages=ids.slice(0,next.unlocked+1)
 rewards.forEach((key,i)=>{
  if(next.rewards.includes(key)){
   patch.rewards.push(rewardIds[i])
   if(ids[i]){
    patch.completed_stages.push(ids[i])
    const time=next.checkpointTimes?.[ids[i]]
    if(time)patch.checkpoint_times[ids[i]]=time
   }
  }
 })
 if(importing?!doc.travel&&(next.position||next.target):
    previous.last!==next.last||previous.target!==next.target||previous.position!==next.position){
  patch.travel={target:ids[next.target],position:next.position,clock,device}
 }
 return merge(doc,patch)
}

return {empty,decode,change}
}
