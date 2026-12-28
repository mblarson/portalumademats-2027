import * as original from './route'
import {seal} from './effects'
export const mapPoints=[[146,675],[348,589],[273,396],[476,294],[628,446],[534,654],[738,705],[875,522],[810,298],[1020,239],[1162,383],[1085,654],[1311,665],[1500,433]]
export function route(w){
 if(!w.i)return {...original,width:1672}
 const stops=w.stages.map((_,i)=>i)
 const width=1672*Math.ceil(stops.length/7)
 const position=u=>[177+u*(width-354)/(stops.length-1),566+111*Math.sin(u*1.41+w.i)+24*Math.cos(u*2.85)]
 return {stops,width,position}
}
export function road(c,pos,start,end,limit){
 for(let [size,dy,fill] of [[18,4,'#61392c'],[16,0,'#b07639'],[13,0,'#ffd783'],[9,0,'#eeb867'],[3,0,'#7d492a']]){
  c.fillStyle=fill
  for(let k=start*120;k<=end*120;k+=size===3?10:1){
   const [x,y]=pos(k/120)
   if(size===3)c.fillStyle=k/120<=limit?'#fff9bf':fill
   c.fillRect(Math.round(x/3)*3-size,Math.round(y/3)*3-size+dy,size*2,size*2)
  }
 }
}
const icons=['','0010010011111001111111111010100101001010001000100','0001000001100001110101111111111111101111100111000','1110111111111110001001000100100010010001001000100','1001001011111011111111111111011111001111101111111','1000001100100110010011001001100100110111011111111','0001000001110011111111111111011111000111000001000','0001000000100001010101001001011111000111000001000','0001000001110001111101111111010001001010101111111','0001000000100011111110001000000100000010000001000','0001000000110000011100001111100100111111100111000','1111111100000110101011001001100000111111110000000','0001000001110000010000111110111111101111100010100','0011100010001010000011000001100000101000100011100']
export function badge(i){
 if(!i)return seal
 let path=''
 for(let j=0;j<49;j++)if(icons[i][j]==='1')path+='M'+(9+2*(j%7))+' '+(5+2*Math.floor(j/7))+'h2v2h-2z'
 return seal.split('<path fill="#ffe394"')[0].replace('#173553','hsl('+i*31+' 58% 27%)')+'<path fill="#fff3ab" d="'+path+'"/></svg>'
}
export function weather(c,id,t,game,page){
 const done=game.state.rewards.length
 const earned=chapter=>{const n=game.world.stages.findIndex(s=>s.chapters.includes(chapter));return n>=0&&game.earned(n)}
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 const wave=Math.sin(t*2)
 const glow=(x,y,r)=>{box(x-r,y-2,r*2,5,'#ffe88d');box(x-2,y-r,5,r*2,'#fff9c0')}
 c.save()
 if(id===2&&earned('Gênesis 12')){
  const x=110+(t*21)%370
  for(let j=0;j<3;j++){
   const a=x+j*67,y=363+Math.sin(t*4+j)*3
   box(a,y,39,15,'#8a4222');box(a+8,y-10,18,11,'#b5622f')
   box(a+33,y-22,7,26,'#85441d');box(a+36,y-22,12,7,'#85441d')
   for(let k=0;k<2;k++)box(a+6+k*22+Math.sin(t*5+k*3)*4,y+12,5,18,'#693a2e')
  }
  if(earned('Gênesis 41'))for(let j=0;j<6;j++)glow(1210+j*34,170,8)
 }
 if(id===4&&earned('Josué 1'))for(let j=0;j<12;j++)box(75+j*18,309+wave*4,15,12,'#c29964')
 if(id===4&&earned('Rute 1'))for(let j=0;j<40;j++){
  const a=1200+j*9,b=400+Math.sin(j)*15
  box(a,b,4,22,'#926121');box(a+wave*3,b-14,7,19,'#ffda41')
 }
 if(id===5&&earned('1 Samuel 9')){box(530,141,5,108,'#58322b');box(535,141+wave*3,47,31,'#c83739');glow(555,157,9)}
 if(id===7)for(let j=0;j<done*4;j++)box(430+j*67%900,233+j*29%70,8,10,'#391f32')
 if(id===8&&earned('Ezequiel 1'))for(let j=0;j<25;j++)glow(800+55*Math.cos(j*.25+t),168+55*Math.sin(j*.25+t),4)
 if(id===9&&!earned('Neemias 6'))for(let j=0;j<6;j++){
  const x=500+j*68
  box(x,263,7,99,'#593e30');box(x,286,69,6,'#9f6033')
  box(x+wave*9,332,12,23,'#964735');box(x+wave*9,321,12,12,'#ffc477')
 }
 if(id===11)for(let j=0;j<done*4;j++)box(427+j*6,279+25*Math.sin(j/23),4,4,'#fff4be')
 if(id===13)for(let j=0;j<done;j++)glow(64+143*j,194+Math.sin(j)*55,14+wave*4)
 if(id===3&&!earned('Êxodo 14')){
  for(let j=0;j<29;j++)box(824-j*2,120+j*8,54+j*4,9,j%3?'#267fa7':'#50c9e6')
 }
 if(id===4&&earned('Josué 6')){
  for(let j=0;j<22;j++)box(820+j*18,215+Math.sin(j)*12,21,38,'#ad7549')
 }
 if(id===6&&done)for(let j=0;j<30;j++)box(820+Math.sin(j/4)*14,270+j*6,5,6,'#42233b')
 if(id===7)box(0,0,1672,941,'rgba(31,13,55,'+Math.min(.44,done*.022)+')')
 if([3,5,9,14].includes(id)){
  const progress=id===9?(earned('Neemias 6')?1:earned('Esdras 6')?.58:.1):id===3?(earned('Êxodo 40')?1:0):id===5?(earned('1 Reis 8')?1:done/80):done/9
  c.globalAlpha=.7
  for(let j=0;j<18;j++)box((id===14?750:974)+j*35,40,36,(1-progress)*(210+25*Math.cos(j)),id===14?'#272551':'#eed9ac')
  c.globalAlpha=1
  if(progress>=1)for(let j=0;j<11;j++)glow(990+j*48,75+Math.sin(j*91+t)*30,8)
 }
 if(id===2&&earned('Gênesis 28'))for(let j=0;j<14;j++)box(402+j*9,226-j*13,56,4,'#ffed9d')
 if(id===3&&earned('Êxodo 13')||id===8&&earned('Daniel 3')){
  for(let j=0;j<24;j++)box(657+9*Math.sin(t*6+j),380-j*6,28-j,9,j%2?'#fff271':'#ff772d')
 }
 if(id===10)glow(216,89,earned('Mateus 2')?31+wave*5:11)
 if(id===10&&earned('Mateus 28'))for(let i=0;i<9;i++)glow(1470+i*13,292+Math.sin(i+t)*22,7)
 if(id===12){
  const x=(t*81)%1600
  box(x,410,32,22,'#71432e');box(x+5,383,17,27,'#e6ae66');box(x+12,389,24,15,'#fff7c5')
 }
 if([10,11,14].includes(id)){
  const x=490+(t*23)%320,y=235+wave*4
  box(x,y,58,9,'#4c2629');box(x+29,y-47,4,47,'#78422c')
  for(let i=1;i<9;i++)box(x+29-i*3,y-48+i*5,i*3,5,'#fff6cc')
 }
 if([4,5,13].includes(id))for(let j=0;j<18;j++){
  let x=50+j*89,y=758+Math.sin(j)*44
  box(x,y,4,21,'#527824');box(x+wave*4,y-6,7,9,'#f7d951')
 }
 for(let j=0;j<Math.min(done,26);j++)glow(88+(j*197+page*129)%1500,275+(j*67)%124,7+wave*3)
 for(let j=0;j<45;j++){
  const a=(j*137+t*9)%1672
  if([2,8,13,14].includes(id)&&Math.sin(t+j)>.55)glow(j*37,j*47%143,6)
  box(a,408+j*157%410+wave*6,5,4,'#fff9bcaa')
  if([3,4,8,10,11,14].includes(id))box((id===4||id===3?32:532)+a%190,220+j*37%72,14,3,'#eeffff99')
 }
 for(let j=0;j<3;j++){
  const x=(t*12+j*674)%2100-360
  for(let k=0;k<6;k++)box(x+k*45,65+j*56-[0,20,39,29,15,0][k],46,45,'#fffdf134')
 }
 c.restore()
}
