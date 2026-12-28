// Logical coordinates are anchored at the soles. Only rasterize each pose once.
const poses=new Map()
const ink='#31172a',night='#15142a',cream='#fffcf1'
function pose(mode,frame,scale){
 const walking=mode==='walk', cheer=mode==='cheer'
 const angle=frame*Math.PI/8, swing=Math.cos(angle), lift=Math.sin(angle)
 const side=walking?1:0
 const sprite=document.createElement('canvas')
 sprite.width=152*scale;sprite.height=156*scale
 const c=sprite.getContext('2d')
 c.scale(scale,scale);c.translate(76,151)
 c.lineJoin=c.lineCap='round'
 function grad(x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
 }
 function path(d,fill,stroke=ink,w=2.3){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
 }
 const line=(d,col,w)=>path(d,null,col,w)
 const paint=(d,col)=>path(d,col,null)
 const bob=walking?-4*lift*lift:2*Math.sin(angle)
 function shoe(sign){
  const far=walking&&sign===1
  const phase=-sign*lift, reach=sign*swing
  const x=walking?reach*23-1:sign*14
  const y=walking?-Math.max(0,phase)*12:cheer?-6+sign*4*swing:0
  const knee=walking?x*.43+Math.max(0,phase)*17+3:x*.8
  const leg='M'+sign*(walking?4:9)+' '+(-47+bob)+' Q'+knee+' '+(-29+y)+' '+x+' '+(-12+y)
  line(leg,night,8);line(leg,'#584053',1.3)
  c.save();c.translate(x,y)
  if(!walking)c.scale(sign,1)
  c.rotate(walking?.42*Math.max(0,phase)-.18*Math.max(0,reach):cheer?.23:0)
  path('M-9 -3 L-8 -19 Q-1 -22 7 -19 L12 -12 Q24 -10 24 -3 Q21 1 -9 -3Z',grad(0,-20,4,-4,'#ffcc62','#ff7314','#bf3516'))
  paint('M-5 -16 L-2 -16 -1 -10 10 -8 -4 -6Z',cream)
  path('M-9 -6 Q8 -4 24 -6 L24 -2 Q18 1 -9 -1Z',cream,ink,1.7)
  paint('M12 -6 Q15 -12 20 -9 L23 -6Z',cream)
  line('M4 -16 L9 -17 M6 -13 L11 -14 M8 -10 L13 -11',night,2)
  if(far)paint('M-8 -18 L6 -19 12 -12 Q25 -10 24 -2 L-9 -2Z','#35194255')
  c.restore()
 }
 shoe(1);shoe(-1)
 c.translate(0,bob)
 function arm(sign){
  c.save()
  const handX=walking?sign*swing*38:sign*(cheer?55:13)
  const handY=walking?-59-12*swing*swing:cheer?-102+5*lift:-60
  const elbow=walking?sign*18:sign*(cheer?54:40)
  const armPath='M'+sign*(walking?5:29)+' -74 Q'+elbow+' '+(cheer?-63:-38)+' '+handX+' '+handY
  line(armPath,night,9)
  line(armPath,'#543648',1.4)
  c.translate(handX,handY);c.scale(sign,1)
  if(cheer)c.rotate(-1.2)
  if(walking)c.rotate(-.55)
  path('M9 2 Q12 -6 5 -8 Q-1 -10 -8 -6 Q-15 -4 -11 1 Q-12 6 -7 6 Q-5 10 -1 7 Q3 9 5 5Z',grad(0,-6,2,8,'#fffef1','#fff9e8','#aaa6c8'),night,1.7)
  line('M-7 5 Q-6 1 -3 0 M-1 7 Q0 3 2 2 M-10 0 L-6 -2','#756178',1.1)
  c.restore()
 }
 if(walking)arm(1)
 c.save()
 if(walking){c.translate(0, -46);c.rotate(.095);c.scale(.78,1);c.translate(0,46)}
 const rim=grad(-35,-110,28,-43,'#ffed93','#ff941f','#ed4c09','#ffb136')
 path('M-17 -120 L-39 -107 -39 -61 0 -38 39 -61 39 -107 16 -120 18 -111 32 -103 32 -65 0 -47 -32 -65 -32 -103 -19 -111Z',rim)
 const tip=-13+4*lift-side*13
 const fire=grad(-25,-128,21,-53,'#ffcd48','#ff8611','#ff5506','#ba2717')
 path('M'+tip+' -138 C9 -133 14 -119 14 -101 Q21 -103 19 -112 C42 -85 31 -61 1 -46 C-27 -51 -42 -77 -22 -108 Q-22 -96 -17 -98 C-5 -112 -5 -124 '+tip+' -138Z',fire,ink,2.8)
 paint('M'+(tip+5)+' -134 Q9 -123 8 -101 Q4 -116 '+(tip+5)+' -134','#ffda65')
 paint('M-22 -71 Q-25 -84 -14 -94 Q-16 -87 -11 -85 Q2 -97 0 -116 Q14 -101 9 -86 Q19 -90 22 -97 Q33 -69 1 -51 Q-15 -55 -22 -71',grad(0,-105,0,-52,'#ffb21e','#ffed6e','#ff8514'))
 line('M-26 -94 Q-32 -76 -21 -67','#ffce66',2)
 c.restore()
 c.save()
 if(walking){c.translate(13,0);c.scale(.77,1)}
 path('M-14 -76 Q0 -71 14 -76 Q3 -56 -14 -76Z',cream,night,2)
 line('M-8 -72 Q1 -69 9 -73','#e7b7a1',1)
 line('M-4 -64 Q0 -62 3 -64','#a3391b',1.5)
 line(walking?'M-37 -91 L-14 -90 M-2 -90 L25 -90':'M-31 -89 Q-29 -96 0 -91 Q29 -96 31 -89',night,5)
 for(const sign of [1,-1]){
  c.save();c.scale(sign,1)
  if(walking&&sign===1)c.scale(.61,1)
  if(walking&&sign===-1)c.scale(1.18,1)
  path('M2 -91 Q8 -97 26 -93 Q27 -76 14 -77 Q3 -77 2 -91Z',grad(7,-96,18,-76,'#464464','#141327','#272035'),night,3)
  paint('M7 -91 Q12 -93 17 -92 L11 -80 Q8 -81 7 -84Z','#ffffff35')
  line('M5 -97 Q11 -102 18 -99',night,2.6)
  line('M6 -92 Q12 -94 20 -93','#fff4d688',1)
  c.restore()
 }
 c.restore()
 if(!walking)arm(1)
 arm(-1)
 return sprite
}
export function drawPenteca(c,t,walk,cheer){
 const mode=walk?'walk':cheer?'cheer':'rest'
 const frame=Math.floor(t*(walk?24:12))%16
 const transform=c.getTransform()
 const scale=Math.abs(transform.a)>2?3:1.5
 const key=mode+frame+'/'+scale
 if(!poses.has(key))poses.set(key,pose(mode,frame,scale))
 c.save()
 c.imageSmoothingEnabled=true
 c.fillStyle='#351c2644';c.beginPath();c.ellipse(0,0,32,5,0,0,2*Math.PI);c.fill()
 c.drawImage(poses.get(key),-76,-151,152,156)
 const shine=Math.max(0,1-Math.abs(t%4-3.8)*6)
 if(shine){
  c.translate(walk?24:20,-92);c.scale(shine,shine)
  c.fillStyle='#fffbea';c.fill(new Path2D('M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9'))
 }
 c.restore()
}
