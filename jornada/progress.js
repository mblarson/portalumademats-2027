export function journey(world,store){
 const {stages,seal}=world
 const all=stages.flatMap(stage=>stage.chapters)
 const state=store.load()??{read:[],unlocked:0,rewards:[],position:0,target:0,percent:0}
 state.dates??={}
 state.checkpointTimes??={}
 const earned=i=>state.rewards.includes(stages[i].reward)
 const count=list=>list.filter(ch=>state.read.includes(ch)).length
 function save(){
  state.percent=Math.round(100*count(all)/all.length)
  store.save(state)
 }
 function mark(i,ch,checked){
  if(i>state.unlocked||!stages[i]?.chapters.includes(ch))return
  state.read=state.read.filter(v=>v!==ch)
  if(checked){state.read.push(ch);state.dates[ch]=Date.now()}else delete state.dates[ch]
  state.last=Date.now()
  save()
 }
 function ready(i){
  const list=stages[i].chapters
  return i<=state.unlocked&&count(list)===list.length
 }
 function finish(i){
  if(!ready(i))return
  const fresh=!earned(i)
  if(fresh){
   state.checkpointTimes[stages[i].id]=Date.now()
   state.rewards.push(stages[i].reward)
   state.unlocked=Math.min(i+1,stages.length-1)
   state.target=state.unlocked
  }
  const complete=stages.every((_,j)=>ready(j)&&earned(j))
  if(complete&&!state.rewards.includes(seal))state.rewards.push(seal)
  save()
  return {fresh,complete}
 }
 return {state,mark,ready,earned,finish,count,save}
}
