export const seal=`<svg viewBox="0 0 32 32" aria-hidden="true">
<path fill="#b73a32" d="M9 18h14l5 14-7-3-3 3-2-8-3 8-3-3-6 3z"/>
<path fill="#ba6527" d="M10 2h12v2h4v4h3v12h-3v4h-4v2H10v-2H6v-4H3V8h3V4h4z"/>
<path fill="#ffda58" d="M10 0h12v2h4v4h3v12h-3v4h-4v2H10v-2H6v-4H3V6h3V2h4z"/>
<path fill="#173553" d="M11 3h10v2h3v3h2v8h-2v3h-3v2H11v-2H8v-3H6V8h2V5h3z"/>
<path fill="#ffe394" d="M15 10h2v4l4-3v2l-4 3v2h4v1H11v-1h4v-2l-4-3v-2l4 3z"/>
<path fill="#7ad15c" d="M13 5h6v2h3v2h2v3h-6v-2h-4v2H8V9h2V7h3z"/>
<path fill="#fff6bd" d="M5 3h2v5H5zM3 5h6v1H3zM13 6h4v2h-4z"/></svg>`

export function effects(c,t,rewards,event,age,x,y){
 c.save()
 function pixel(a,b,w,h,color){
  c.fillStyle=color
  c.fillRect(Math.round(a),Math.round(b),w,h)
 }
 if(rewards.includes('jardim')){
  for(let i=0;i<45;i++){
   const a=170+i*91%320+Math.sin(t*3+i)*3,b=650+i*13%34
   const rise=event===0?Math.min(1,age*2):1
   pixel(a,b-14*rise,4,14*rise,'#33762c')
   pixel(a-5,b-16*rise,14*rise,6,i%2?'#ff6651':'#fffce0')
   pixel(a,b-20*rise,5,14*rise,'#ffda46')
  }
 }
 if(rewards.includes('sementes')){
  for(let i=0;i<14;i++)pixel(420+i*29%180+Math.sin(t+i)*20,390+(i*49+t*28)%150,7,4,'#ffed87')
 }
 if(event===2&&age<5){
  c.globalAlpha=Math.min(1,age*2,5-age)*.7
  pixel(0,0,1672,941,'#14397544')
  const rise=Math.sin(age*Math.PI/5)*40
  for(let i=0;i<90;i++){
   const top=265+rise-Math.abs(i-45)*.55+Math.sin(t*4+i*.3)*3
   pixel(670+i*5,235,5,top-235,'#168db9')
   pixel(670+i*5,top,5,4,'#bcffff')
  }
  for(let i=0;i<510;i++)pixel((i*137-t*45%1672+1672)%1672,(i*73+t*510)%941,3,17,'#d5faff')
  c.globalAlpha=1
 }
 if(rewards.includes('arco')){
  c.globalAlpha=.72
  ;['#ff6362','#ffa142','#ffe864','#7bd969','#50beff','#ac8aff'].forEach((color,k)=>{
   for(let i=0;i<=100;i++){
    const angle=i*Math.PI/100,r=190-k*7
    pixel(964+Math.cos(angle)*r,274-Math.sin(angle)*r,8,8,color)
   }
  })
  c.globalAlpha=1
 }
 // A light veil clears from the base of the tower to its crown.
 if(!rewards.includes('babel')||event===4&&age<2){
  const edge=event===4?420-age*200:420
  for(let row=0;row<edge;row+=8){
   const half=52+row*.34
   for(let col=-half;col<half;col+=8){
    const fade=Math.min(1,(half-Math.abs(col))/48,row/65,(edge-row)/55)
    c.globalAlpha=fade*(.27+.08*Math.sin(t+row*.04+col*.018))
    pixel(1460+col,row,8,8,'#e6f4ff')
   }
  }
  c.globalAlpha=1
 }
 if(event===4&&age<2){
  const line=420-200*age
  for(let i=0;i<55;i++){
   const a=1460+(i-27)*(2+line/100)
   pixel(a,line+Math.sin(t*6+i)*9,5,8,'#fff4ac')
  }
 }
 if(age<1.6){
  c.globalAlpha=Math.min(1,(1.6-age)*2)
  for(let i=0;i<58;i++){
   const r=age*(65+i%7*20)
   const a=x+Math.cos(i*5)*r,b=y-70+Math.sin(i*5)*r+45*age*age
   pixel(a,b,6,12,i%2?'#ffda41':'#fffce9')
   pixel(a-3,b+3,12,5,'#fff5bc')
  }
 }
 c.restore()
}
