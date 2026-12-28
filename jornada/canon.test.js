import {worlds} from './library.js'
import {model} from './cloud-model.js'
import {journey} from './progress.js'
import assert from 'node:assert/strict'
import test from 'node:test'
const canon='GEN50 EXO40 LEV27 NUM36 DEU34 JOS24 JDG21 RUT4 1SA31 2SA24 1KI22 2KI25 1CH29 2CH36 EZR10 NEH13 EST10 JOB42 PSA150 PRO31 ECC12 SNG8 ISA66 JER52 LAM5 EZK48 DAN12 HOS14 JOL3 AMO9 OBA1 JON4 MIC7 NAM3 HAB3 ZEP3 HAG2 ZEC14 MAL4 MAT28 MRK16 LUK24 JHN21 ACT28 ROM16 1CO16 2CO13 GAL6 EPH6 PHP4 COL4 1TH5 2TH3 1TI6 2TI4 TIT3 PHM1 HEB13 JAS5 1PE5 2PE3 1JN5 2JN1 3JN1 JUD1 REV22'.split(' ')
test('66 livros e 1189 capítulos',()=>{
 const all=worlds.flatMap(w=>w.stages.flatMap(s=>s.chapters.map(c=>w.keys[c])))
 assert.equal(all.length,1189);assert.equal(new Set(all).size,1189)
 assert.equal(canon.length,66)
 const stages=worlds.flatMap(w=>w.stages)
 assert.equal(new Set(stages.map(s=>s.id)).size,stages.length)
 assert(stages.every(s=>s.context&&s.title&&s.lesson&&s.chapters.length))
 for(const code of canon)for(let i=1;i<=+code.slice(3);i++)assert(all.includes(code.slice(0,3)+'.'+i))
})
for(const w of worlds)test(w.title,()=>{
 const m=model(w);let doc=m.empty(),prev=m.decode(doc)
 const g=journey(w,{load:()=>structuredClone(prev),save:v=>{doc=m.change(doc,prev,v,'test');prev=structuredClone(v)}})
 for(const [i,s] of w.stages.entries()){
  assert.equal(g.state.unlocked,i);assert(!g.finish(i))
  for(const c of s.chapters)g.mark(i,c,true)
  assert(g.finish(i).fresh)
 }
 const v=m.decode(doc)
 assert.equal(v.percent,100);assert(v.rewards.includes(w.seal))
 g.mark(0,w.stages[0].chapters[0],false)
 assert.equal(m.decode(doc).unlocked,w.stages.length-1)
 assert(m.decode(doc).rewards.includes(w.seal))
})
