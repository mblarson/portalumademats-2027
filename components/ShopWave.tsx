import React, {useLayoutEffect, useRef} from 'react';

const phrases = ['CULTO TODO  ·  ', 'TERCEIRO SÁBADO DO MÊS  ·  '];

export function ShopWave() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext('2d');
    if (!context) return;
    const ctx = context;
    const coaster = new Image();
    coaster.src = '/penteca-coaster.svg';
    let lap = .23, verticalScale = 1;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, last = 0, visible = false, disposed = false;
    let width = 0, band = 0, depth = 0, speed = 0, size = 0;
    let rows: {period:number; glyphs:{letter:string; x:number}[]}[] = [];
    const offsets = [0,0], velocity = [0,0];
    let drag: {row:number; x:number; time:number} | null = null;

    function draw() {
      const k = 2 * Math.PI / width;
      const height = band*2 + depth*2;
      ctx.clearRect(0,0,width,height);
      ctx.beginPath();
      const segments = Math.max(36, Math.round(width/20));
      for(let i=0;i<=segments;i++) {
        const x = width*i/segments;
        ctx.lineTo(x,depth*(1+Math.sin(x*k)));
      }
      for(let i=segments;i>=0;i--) {
        const x = width*i/segments;
        ctx.lineTo(x,2*band+depth*(1+Math.sin(x*k)));
      }
      ctx.closePath();
      ctx.fillStyle = '#0a3663';
      ctx.fill();
      // Keep the wheels on the same sine curve as the white divider.
      const rail = band * 1.16;
      ctx.beginPath();
      for (let i=0;i<=segments;i++) {
        const x = width*i/segments;
        ctx.lineTo(x,rail+depth*(1+Math.sin(x*k)));
      }
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let row=0;row<2;row++) {
        const {period, glyphs} = rows[row];
        let start = offsets[row] % period;
        if(start>0) start-=period;
        for(let left=start;left<width+size;left+=period) {
          for(const {letter,x:mid} of glyphs) {
            const x=left+mid;
            if(x < -size || x>width+size || letter===' ') continue;
            const slope = Math.atan(k*depth*Math.cos(k*x));
            ctx.save();
            ctx.translate(x,(row ? 1.62 : .32)*band + depth*(1+Math.sin(k*x)));
            ctx.rotate(Math.max(-Math.PI/15,Math.min(Math.PI/15,slope)));
            ctx.fillText(letter,0,size*.37);
            ctx.restore();
          }
        }
      }
      if (coaster.naturalWidth) {
        const h = band * .62;
        const w = h * verticalScale * 124/96;
        const x = (width + w*1.3)*lap - w*.65;
        ctx.save();
        ctx.translate(x,rail + depth*(1+Math.sin(k*x)));
        ctx.scale(1,1/verticalScale);
        ctx.rotate(Math.atan(verticalScale*k*depth*Math.cos(k*x)));
        ctx.drawImage(coaster,-w/2,-h*verticalScale,w,h*verticalScale);
        ctx.restore();
      }
    }
    coaster.onload = () => { if (!disposed && width) draw(); };
    function tick(now:number) {
      if (width < 768 && !drag && last && now - last < 32) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const dt = last ? Math.min(.08,(now-last)/1000) : 0;
      last=now;
      lap = (lap + dt / (width < 810 ? 5 : 8)) % 1;
      offsets.forEach((_,i)=>{
        if(drag?.row===i) return;
        const target = i ? speed : -speed;
        velocity[i] += (target-velocity[i])*(1-Math.exp(-dt/.8));
        offsets[i] = (offsets[i]+velocity[i]*dt)%rows[i].period;
      });
      draw();
      frame=requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last=0;
      if(visible && !reduced.matches) frame=requestAnimationFrame(tick);
    }
    function measure() {
      if(disposed || !canvas.clientWidth) return;
      width=canvas.clientWidth;
      const small=width<810;
      band=small?76:122;
      depth=small?9:26;
      speed=small?50:75;
      size=small?32:width<960?42:width<1200?50:width<1440?60:70;
      verticalScale = canvas.clientHeight / ((band+depth)*2) || 1;
      const dpr=Math.min(width < 768 ? 1.5 : 2,devicePixelRatio);
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round((band+depth)*2*dpr);
      ctx.scale(dpr,dpr);
      ctx.font='400 '+size+'px Bowlby, sans-serif';
      ctx.textAlign='center';
      rows = phrases.map(phrase => {
        let period = 0;
        const glyphs = Array.from(phrase,letter=>{
          const advance=ctx.measureText(letter).width-size*.02;
          period+=advance;
          return {letter,x:period-advance/2};
        });
        return {period, glyphs};
      });
      if(!last) {velocity[0]=-speed;velocity[1]=speed;}
      draw();
    }
    function down(e:PointerEvent) {
      if(!e.isPrimary || e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      drag={row:e.offsetY<(band*1.16+depth)*verticalScale?0:1,x:e.clientX,time:e.timeStamp};
      velocity[drag.row]=0;
    }
    function move(e:PointerEvent) {
      if(!drag || !e.isPrimary) return;
      const dx=e.clientX-drag.x;
      offsets[drag.row]+=dx;
      velocity[drag.row]=Math.min(650,Math.max(-650,1000*dx/Math.max(1,e.timeStamp-drag.time)));
      drag.x=e.clientX;drag.time=e.timeStamp;
      if(reduced.matches) draw();
    }
    function up(){drag=null}
    const resize=new ResizeObserver(measure);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
    measure();
    document.fonts.load('32px Bowlby').then(measure);
    resize.observe(canvas);observer.observe(canvas);
    reduced.addEventListener('change',sync);
    canvas.addEventListener('pointerdown',down);
    canvas.addEventListener('pointermove',move);
    canvas.addEventListener('lostpointercapture',up);
    return ()=>{
      disposed=true;resize.disconnect();observer.disconnect();cancelAnimationFrame(frame);
      reduced.removeEventListener('change',sync);
      canvas.removeEventListener('pointerdown',down);
      canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('lostpointercapture',up);
    };
  },[]);
  return <h2 className="shop-wave">
    <span className="sr-only">Culto todo terceiro sábado do mês</span>
    <canvas ref={ref} aria-hidden="true"/>
  </h2>;
}
