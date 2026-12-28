import {stories} from './stories.js'
import {plan} from './plan.js'
import {origins} from './world.js'
const titles='Origens|A Terra da Promessa|O Caminho da Liberdade|Além do Jordão|A Era dos Reis|O Reino Partido|A Última Muralha|Em Terra Estrangeira|A Reconstrução|A Luz do Mundo|Até os Confins da Terra|Cartas de Esperança|Guardiões da Fé|A Eternidade'.split('|')
const periods='Narrativas das origens|Patriarcas · datação de Jó incerta|Êxodo · data debatida|Antes da monarquia|Monarquia unida · cerca do séc. X a.C.|Reinos divididos · sécs. X–VIII a.C.|Judá · sécs. VIII–VI a.C.|Exílio · séc. VI a.C.|Período persa · sécs. VI–V a.C.|Início do séc. I|Décadas de 30–60|Século I · local de prisão debatido|Século I · datas e autorias discutidas|Fim do séc. I · data aproximada'.split('|')
const books={},cursor={PSA:0}
export const worlds=[]
let w
for(const line of plan.split('\n')){
 if(+line){
  const i=+line-1
  w={i,id:i?'JB-'+String(i+1).padStart(2,'0'):'GEN-ORIGINS',title:titles[i],period:periods[i],seal:'Selo '+'das Origens|da Promessa|da Libertação|da Conquista|da Sabedoria|dos Profetas|da Perseverança|da Fidelidade|da Restauração|da Redenção|da Missão|da Esperança|da Fé|da Eternidade'.split('|')[i],stages:[],keys:{}}
  worlds.push(w);continue
 }
 const [head,people,lesson,list]=line.split('|'),book=head.split(' ')[0]
 if(head.includes(' '))books[book]=head.slice(book.length+1)
 const name=books[book]
 for(const part of list.split(';')){
  const end=parseInt(part),title=part.slice(part.indexOf(' ')+1),chapters=[]
  let first=book==='PSA'&&end===90?90:(cursor[book]||0)+1
  for(let n=first;n<=end;n++){
   if(book==='PSA'&&n===90&&end!==90)continue
   chapters.push(name+' '+n);w.keys[name+' '+n]=book+'.'+n
  }
  if(book!=='PSA'||end!==90)cursor[book]=end
  if(book==='PSA'&&first===90&&end>90)first=91
  const j=w.stages.length,id=w.i?book+'-'+first:['GEN-BEGIN','GEN-FALL','GEN-FLOOD','GEN-COVENANT','GEN-BABEL'][j]
  const note=book==='PSA'?'Coletânea de épocas diversas. A posição aqui é temática.':w.i===9?'Relatos paralelos dos Evangelhos, com ênfases próprias.':/CH$|KI$|SA$/.test(book)?'Compare Samuel, Reis e Crônicas, que retomam acontecimentos da monarquia.':w.i===10?'A relação entre as cartas e as viagens de Atos é aproximada.':w.i===13?'A ordem das visões não fixa um calendário futuro.':w.i===5?'Os profetas abrangem épocas diversas. O agrupamento é temático.':''
  const reference=chapters.map(c=>w.keys[c].split('.')[1]).join(', ')
  w.stages.push({id,title,people,lesson,note,book,chapters,reward:id,reference:name+' '+(book==='PSA'&&first===90&&end>90?91:first)+(first===end?'':'–'+end),context:stories[w.i][j],...(!w.i?origins.stages[j]:{})})
 }
}
