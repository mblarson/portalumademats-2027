import {worlds} from './library.js'

// Match lastWorld() in main.js. An automatic unlock or sync isn't a visit.
export function playerHistory(saved){
 let current=worlds[0]
 for(const world of worlds){
  const state=saved[world.id]
  if((state?.clock||0)>(saved[current.id]?.clock||0))current=world
  if(!state?.sealed)break
 }
 const groups=worlds.map(world=>{
  const completed=saved[world.id]?.checkins
  const stages=world.stages.flatMap(({id,title,reference},i)=>{
   const event=completed?.[id]
   return event?[{number:i+1,title,reference,date:event.date,estimated:event.estimated}]:[]
  })
  return {number:world.i+1,title:world.title,total:world.stages.length,stages}
 })
 const active=groups[current.i]
 return {
  current:{number:active.number,title:active.title,total:active.total,done:active.stages.length},
  count:groups.reduce((n,w)=>n+w.stages.length,0),
  groups:groups.filter(w=>w.stages.length)
 }
}
