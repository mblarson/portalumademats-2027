import {drawPenteca} from './penteca'
const colors={k:'#261b2b',b:'#82422b',o:'#ca6934',y:'#ffc04d',w:'#fff5ca',s:'#ffb677',r:'#bb3025',a:'#ff5126',d:'#213965',l:'#418aca',g:'#8293a6'}
function draw(c,rows,x,y,size){
 rows.forEach((row,j)=>[...row].forEach((v,i)=>{
 if(colors[v]){c.fillStyle=colors[v];c.fillRect(x+i*size,y+j*size,size,size)}
 }))
}
export function pilgrim(c,x,y,t,walk,dir,cheer=false){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1)
 drawPenteca(c,t,walk,cheer)
 draw(c,['kyyyyyyyk','.kywwwyk','..kyyyk','...kyk','....k'],-24,-180+Math.round(5*Math.sin(t*4)),5)
 c.restore()
}
export function marker(c,x,y,done,active,open=false){
 c.save();c.translate(x,y)
 for(let [r,h,col] of [[45,8,'#281a28'],[41,6,done?'#ae5529':'#536079'],[41,0,'#302136'],[36,0,done?'#ffbd29':'#a5b4be'],[31,-3,done?'#fff794':'#e2e6db'],[26,-1,done?'#f69a21':'#394660']]){
 c.fillStyle=col
 for(let j=-r;j<=r;j+=4){let w=4*Math.round(Math.sqrt(r*r-j*j)/4);c.fillRect(-w,j*(active?.52:.87)+h,2*w,4)}
 }
 if(!active&&open&&!done)draw(c,["...y...","..ywy..",".ywwwy.","ywwwwwy",".ywwwy.","..ywy..","...y..."],-14,-15,4)
 else if(!active)draw(c,done?['.......w','......ww','.....ww.','w...ww..','ww.ww...','.www....','..w.....']:['..wwww..','.ww..ww.','.ww..ww.','wwwwwwww','wwwkkwww','wwwkkwww','wwwwwwww'],-16,-15,4)
 c.restore()
}
export function ambient(c,t){
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
 for(let [x,y,w,h] of [[694,799,77,87],[1201,95,24,65],[395,97,24,44],[148,76,25,37]]){
 for(let i=0;i<15;i++)box(x+i*w/15,y+(i*37+t*112)%(h-14),3,14,'#ffffff99')
 }
 for(let [x,y,w,h] of [[740,211,326,45],[547,610,28,67],[800,897,210,40],[1190,852,147,41]]){
 for(let i=0;i<32;i++)box(x+(i*71+14*t)%w,y+i*31%h,5+8*Math.abs(Math.sin(i+t*3)),3,'#cffaffaa')
 }
 for(let [x,y] of [[875,535],[1134,489],[412,667],[961,651],[700,466],[1330,658],[484,503],[823,609]]){
 for(let i=0;i<9;i++){
 let a=x+i*5,b=y+i%3*4
 box(a,b,4,9,'#52952a');box(a+Math.sin(t*3+i*.3)*5,b-5,4,6,i%3?'#76b42b':'#fff7ad')
 }}
 for(let [x,y] of [[921,572],[975,601],[1241,530]]){
 draw(c,['..kkkkkk','kkwwwwwwkk','kwwwwwwwkkbk','kwwwwwwgkbwk','.kggggggkbbk','..kk..kk'],x,y+Math.round(Math.sin(t*3+x))*2,4)
 }
 for(let i=0;i<8;i++){
 let x=400+i*120+Math.sin(t+i)*36,y=415+i*79%235+Math.sin(t*2+i)*14
 draw(c,Math.sin(t*13+i)>0?['w..w','ykkw','.kk.']:['.ww.','.kk.'],x,y,4)
 }
 for(let i=0;i<4;i++){
 let x=(i*575+t*17)%2180-330,y=i%2?720:30
 c.globalAlpha=.19
 for(let j=0;j<6;j++){let h=[18,35,62,78,44,24][j];box(x+j*44,y+60-h,55,h,'white')}
 c.globalAlpha=1
 }
 box(0,0,1672,941,'rgba(255,173,42,'+(.045+.041*Math.sin(t*.7))+')')
 for(let i=0;i<65;i++){
 let x=i*163%1660,y=(i*89-t*10%910+910)%910
 if(Math.sin(i+t*3)>.45){box(x,y,4,12,'#fff698');box(x-4,y+4,12,4,'#fffde7')}
 }
}
