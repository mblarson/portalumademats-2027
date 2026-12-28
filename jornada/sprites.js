import {drawPenteca} from './penteca'
export function pilgrim(c,x,y,t,walk,dir,cheer=false){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1)
 drawPenteca(c,t,walk,cheer)
 c.translate(0,-162+4*Math.sin(t*4))
 const pointer=new Path2D("M-14 -6 Q-18 -10 -12 -10 H12 Q18 -10 14 -6 L2 6 Q0 8 -2 6 Z")
 c.strokeStyle="#452039";c.lineWidth=4;c.stroke(pointer)
 c.fillStyle="#ffcf45";c.fill(pointer)
 c.fillStyle="#fff1a0";c.fillRect(-10,-9,20,2)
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
