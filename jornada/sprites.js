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
 const gold=done||active
 c.scale(1,active?.52:.9)
 const disk=(r,y,fill)=>{
  c.beginPath();c.arc(0,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
 }
 disk(45,7,'#2b1f2ba8')
 disk(43,4,gold?'#914214':'#17273f')
 disk(42,0,gold?'#ffec9a':'#e4f0f2')
 const enamel=c.createLinearGradient(0,-35,0,35)
 enamel.addColorStop(0,gold?'#ffcb39':open?'#269b95':'#536982')
 enamel.addColorStop(1,gold?'#ce590f':open?'#0b565d':'#1d3048')
 disk(35,0,enamel)
 if(!active){
  c.lineWidth=7;c.strokeStyle='#fffbea';c.lineCap='round';c.lineJoin='round'
  if(done)c.stroke(new Path2D('M-16 0 L-5 12 L17 -12'))
  else if(open){c.fillStyle='#fffbea';c.fill(new Path2D('M0 -21 Q3 -4 17 0 Q3 4 0 21 Q-3 4 -17 0 Q-3 -4 0 -21'))}
  else{
   c.stroke(new Path2D('M-10 -3 V-9 A10 10 0 0 1 10 -9 V-3'))
   c.fillStyle='#fffbea';c.beginPath();c.roundRect(-16,-4,32,23,5);c.fill()
   disk(4,6,'#293d57')
  }
 }
 c.restore()
}
export function ambient(c,t){
 c.save()
 c.fillStyle='#fff7b7'
 for(let i=0;i<34;i++){
  const x=i*163%1660+Math.sin(t+i)*9,y=(i*89-t*10%910+910)%910
  c.globalAlpha=.4+.34*Math.sin(i+t*2)
  c.beginPath();c.arc(x,y,1+i%3,0,Math.PI*2);c.fill()
 }
 c.restore()
}
