let ctx,music,fx,region=0,beat=0,noise
export const prefs=JSON.parse(localStorage.getItem('jb-prefs')||'null')||{music:25,fx:32,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches}
export function volumes(){
 localStorage.setItem('jb-prefs',JSON.stringify(prefs))
 if(!ctx)return
 music.gain.setTargetAtTime(prefs.music/100,ctx.currentTime,.28)
 fx.gain.setTargetAtTime(prefs.fx/100,ctx.currentTime,.12)
}
function note(bus,hz,duration,level,wave='triangle',delay=0){
 if(!ctx)return
 const at=ctx.currentTime+delay,n=ctx.createOscillator(),g=ctx.createGain()
 n.type=wave;n.frequency.value=hz
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.024);g.gain.exponentialRampToValueAtTime(.0001,at+duration)
 n.connect(g).connect(bus);n.start(at);n.stop(at+duration)
}
export function theme(i){
 region=i;beat=0
 if(ctx){music.gain.setTargetAtTime(.001,ctx.currentTime,.18);setTimeout(volumes,530)}
}
export function chime(kind=0){
 const motifs=[[620,930],[392,494,587,784],[523,659,784,1046,1318,1568],[95]]
 motifs[kind].forEach((f,i)=>note(fx,f,kind===3?.075:.65,.13,'triangle',i*.102))
}
export function audio(){
 if(ctx)return ctx.resume()
 ctx=new AudioContext();music=ctx.createGain();fx=ctx.createGain()
 music.connect(ctx.destination);fx.connect(ctx.destination);volumes()
 const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const a=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=.09*(Math.random()-.5)
 const src=ctx.createBufferSource();noise=ctx.createBiquadFilter()
 src.buffer=buf;src.loop=true;src.connect(noise).connect(fx);src.start()
 setInterval(()=>{
  if(ctx.state!=='running')return
  const scale=[0,2,[6,7,8,12].includes(region)?3:4,7,9,12,14,16]
  const root=146.83*2**((region*5%12)/12)
  const seq=[0,2,4,3,5,4,2,1,3,5,6,4,3,2,1,0]
  const degree=seq[(beat*(1+2*(region%4))+region)%16]
  note(music,root*2**(scale[degree]/12),1.45,.11)
  if(beat%4===0)note(music,root/2*(beat%8?1.5:1),2.4,.13)
  if(beat%3===0)note(music,root*2**(scale[degree]/12)*2,.48,.018,'square')
  noise.frequency.setTargetAtTime(([1,3,4,8,10,11,14].includes(region)?900:300)+150*Math.sin(beat*.3),ctx.currentTime,.4)
  beat++
 },375)
 document.addEventListener('visibilitychange',()=>document.hidden?ctx.suspend():ctx.resume())
}
