const knots=[[258,612],[372,610],[462,567],[590,567],[707,565],[785,491],[751,419],[829,367],[951,375],[1028,439],[1002,524],[1064,598],[1190,613],[1316,571],[1430,567]]
export const stops=[0,2,4,8,14]
export function position(u){
 const n=Math.floor(u),t=u-n
 return [0,1].map(k=>{
 const [a,b,c,d]=[-1,0,1,2].map(j=>knots[Math.max(0,Math.min(14,n+j))][k])
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
 })
}
export function drawPath(c,pos,start,end,limit){
 const path=new Path2D(),lit=new Path2D()
 for(let j=start*14;j<=end*14;j++){
  const n=j/14,[x,y]=pos(n)
  path.lineTo(x,y)
  if(n<=limit)lit.lineTo(x,y)
 }
 c.save()
 c.lineJoin='round';c.lineCap='round'
 for(const [color,width] of [['#54331fc4',35],['#fce2a4',30],['#dea366',24]]){
  c.strokeStyle=color;c.lineWidth=width;c.stroke(path)
 }
 c.setLineDash([2,20]);c.lineWidth=6
 c.strokeStyle='#985127';c.stroke(path)
 c.strokeStyle='#fffbe4';c.stroke(lit)
 c.restore()
}
export function trail(c,limit){drawPath(c,position,0,14,limit)}
