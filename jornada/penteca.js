// Native 44 × 64 pixel grid. Cache poses so the map only blits one bitmap.
const poses = new Map()
const ink='#100e17', orange='#ff7600', gold='#ffca00', white='#fffdf9'
function pose(frame, walking, cheering, shine) {
 const key = [frame,walking,cheering,shine].join('/')
 if (poses.has(key)) return poses.get(key)
 const sprite=document.createElement('canvas')
 sprite.width=48
 sprite.height=68
 const c=sprite.getContext('2d')
 c.translate(24,4)
 function box(color,x,y,w,h){
  c.fillStyle=color
  c.fillRect(x,y,w,h)
 }
 // Scan at pixel centers to keep diagonals crisp at every game zoom.
 function shape(color,...points){
  const ys=points.filter((_,i)=>i%2)
  for(let y=Math.min(...ys);y<Math.max(...ys);y++){
   const xs=[]
   for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
    const a=points[i+1], b=points[j+1]
    if((a>y)!==(b>y))xs.push(Math.round(points[i]+(y+.5-a)*(points[j]-points[i])/(b-a)))
   }
   xs.sort((a,b)=>a-b)
   for(let i=0;i<xs.length;i+=2)box(color,xs[i],y,xs[i+1]-xs[i],1)
  }
 }
 if(walking){
  // Side gait. The planted foot travels backwards at ground speed.
  const stride=[8,4,0,-4,-8,-5,0,5]
  const bob=[0,1,2,1,0,1,2,1][frame]
  function shoe(phase,far){
   const x=stride[phase], h=[0,0,0,0,1,5,6,3][phase]
   const bend=[0,1,2,2,3,6,7,6][phase]
   shape(ink,-4,41-bob,1,40-bob,bend+1,48,x+2,56-h,x-2,56-h,bend-4,49)
   c.save(); c.translate(x,54-h)
   shape(ink,-5,0,3,0,6,4,10,5,11,9,9,10,-5,10)
   shape(far?'#ae411a':orange,-4,1,2,1,5,5,9,6,9,7,-4,7)
   const w=far?'#b1a4ab':white
   box(w,-4,7,13,1);box(w,-3,3,2,3);box(w,-1,5,2,1);box(w,1,4,2,1)
   box(ink,1,2,3,1);box(ink,3,4,2,1)
   c.restore()
  }
  shoe((frame+4)%8,true)
  shoe(frame,false)
  c.translate(0,-bob)
  const swing=[-7,-5,0,5,7,5,0,-5][frame]
  function glove(x,y,far){
    shape(ink,x-5,y-2,x-2,y-5,x+3,y-5,x+5,y-2,x+5,y+2,x+2,y+4,x-3,y+4,x-5,y+2)
    box(far?'#afa6bc':white,x-3,y-3,6,5)
    box(white,x+2,y-2,2,3);box('#ac9fb1',x-2,y+1,5,2)
    box(ink,x+1,y-1,2,1)
  }
  glove(11-swing,37,true)
  // Orange frame, swept flame and a single visible lens.
  shape(ink,-6,9,-18,16,-18,38,-3,47,10,39,11,15,5,10)
  shape(orange,-6,11,-16,17,-16,37,-3,45,8,38,9,15,5,12)
  shape(ink,-6,15,-13,19,-13,35,-3,42,7,37,7,18)
  const tip=[-13,-14,-16,-15,-13,-12,-11,-12][frame]
  shape(ink,tip,1,-5,2,3,6,8,12,10,18,12,14,16,22,18,30,14,38,6,43,-4,45,-12,39,-14,27,-11,19,-9,23,-5,15,-7,8)
  shape(orange,tip+4,3,-4,5,2,8,6,13,10,23,12,19,15,25,16,30,13,36,5,41,-4,43,-10,38,-12,29,-11,24,-9,27,-3,16,-5,8)
  shape(gold,-6,7,0,11,4,18,2,25,8,21,14,29,12,35,3,40,-7,38,-9,31,-6,33,-1,18)
  shape(orange,4,23,14,23,15,32,12,36,5,35)
  shape(ink,5,30,16,29,13,34,10,34)
  shape(white,8,31,15,30,12,33,10,33)
  shape(ink,-11,22,6,21,7,25,-11,25)
  shape(ink,2,21,5,19,17,19,19,21,17,28,15,29,7,29,4,27)
  shape('#282335',5,22,16,21,15,27,8,27)
  shape(shine?white:'#736c80',11,22,14,22,10,27,7,27)
  box('#ffbf3c',-9,23,2,1)
  const hand=swing-2, high=40-Math.abs(swing)
  shape(ink,-9,31,-4,29,hand+1,high-2,hand-1,high+3,-9,37)
  glove(hand,high,false)
  poses.set(key,sprite)
  return sprite
 }
 const bob=frame>=4?1:0
 for(const side of [-1,1]){
  c.save()
  c.scale(side,1)
  shape(ink,2,40,6,40,8,56,4,56)
  shape(ink,2,52,10,52,12,56,16,58,17,62,15,64,2,64,1,62)
  shape(orange,3,53,9,53,11,57,15,59,15,61,3,61)
  box(white,3,61,12,1)
  box(white,4,55,2,5)
  box(white,6,58,3,2)
  box(ink,7,54,3,1)
  box(ink,8,56,3,1)
  box(white,11,59,4,1)
  c.restore()
 }
 c.translate(0,-bob)
 for(const side of [-1,1]){
  c.save()
  c.scale(side,1)
  shape(ink,6,5,20,13,20,37,0,48,0,42,15,34,15,16,6,11)
  shape(orange,7,7,19,14,19,36,0,46,0,44,16,35,16,15,7,10)
  c.restore()
 }
 const tip=[-7,-5,-4,-5,-7,-8,-9,-8][frame]
 shape(ink,tip,0,tip+5,0,1,4,5,10,6,18,9,14,14,21,16,29,14,36,9,42,0,47,-10,42,-15,35,-16,27,-14,20,-10,15,-9,20,-5,14,-4,7)
 shape(orange,tip+2,2,tip+5,2,0,6,4,12,5,22,9,17,13,24,14,31,11,37,0,45,-9,40,-14,32,-13,23,-11,20,-9,24,-4,16,-2,9)
 shape(gold,tip+5,6,1,12,2,20,0,26,8,22,12,29,9,37,0,44,-10,38,-12,29,-7,24,-7,29,-2,20,0,14)
 shape(orange,-6,29,6,26,9,31,4,36,-4,36)
 // Smile, sunglasses and crossed gloves
 shape(ink,-7,29,6,29,3,33,0,34,-4,33)
 shape(white,-5,30,4,30,2,32,-2,32)
 box(ink,-2,34,4,1)
 box(ink,-15,22,30,2)
 for(const side of [-1,1]){
  c.save()
  c.scale(side,1)
  shape(ink,0,22,2,20,12,20,13,22,11,28,4,28,1,26)
  shape('#24232c',2,22,11,22,10,26,4,26)
  shape(shine?white:'#646572',7,22,9,22,6,26,4,26)
  if(cheering){
   shape(ink,6,35,12,34,19,27,22,30,14,39,6,40)
   box(ink,16,23,7,8)
   box(white,17,24,5,5)
   box(ink,19,24,1,2)
  }else{
   shape(ink,-3,38,10,36,13,33,15,35,13,40,6,42,-3,40)
   shape(ink,0,38,4,35,9,35,12,38,9,41,3,41)
   shape(white,0,38,4,36,8,36,10,38,8,40,4,40)
   box('#afacbc',6,39,1,1)
  }
  c.restore()
 }
 poses.set(key,sprite)
 return sprite
}

export function drawPenteca(c,t,walk,cheer){
 const frame=Math.floor(t*(walk?16:8))%8
 const image=pose(frame,!!walk,!!cheer,t%4>3.75)
 c.imageSmoothingEnabled=false
 c.drawImage(image,-48,-134,96,136)
}
