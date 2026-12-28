const knots=[[258,612],[372,610],[462,567],[590,567],[707,565],[785,491],[751,419],[829,367],[951,375],[1028,439],[1002,524],[1064,598],[1190,613],[1316,571],[1430,567]]
export const stops=[0,2,4,8,14]
export function position(u){
 const n=Math.floor(u),t=u-n
 return [0,1].map(k=>{
 const [a,b,c,d]=[-1,0,1,2].map(j=>knots[Math.max(0,Math.min(14,n+j))][k])
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
 })
}
export function trail(c,limit){
 for(const [radius,color,y] of [[18,'#897039',4],[17,'#c48743',1],[14,'#ffcf74',0],[10,'#efb85f',0],[3,'#a26034',0]]){
 c.fillStyle=color
 for(let i=0;i<=1400;i+=radius===3?17:2){
 let [x,h]=position(i/100)
 if(x>534&&x<647)continue
 c.fillStyle=i<=limit*100&&radius===3?"#fff6b3":color;c.fillRect(Math.round(x/3)*3-radius,Math.round(h/3)*3-radius+y,radius*2,radius*2)
 }
 }
}
