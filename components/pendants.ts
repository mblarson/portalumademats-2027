import * as T from 'three';

// Small studio reflection map. The silver follows the orientation of each link.
function texture(paint: (ctx: CanvasRenderingContext2D) => void, h=512) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=h;
  paint(canvas.getContext('2d')!);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function mountPendants(canvas: HTMLCanvasElement) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-6,6,4.25,-4.25,.1,60);
  camera.position.z=20;
  const env=texture(c=>{
    c.fillStyle='#131523';c.fillRect(0,0,512,256);
    for(const [x,y,w,h,color] of [
      [0,155,512,54,'#a2acbc'],[0,198,512,9,'#ffffff'],[0,35,512,21,'#61606f'],
      [30,56,64,78,'white'],[112,68,8,75,'white'],[180,38,90,68,'white'],
      [304,53,17,112,'#d0dfff'],[362,58,51,53,'white'],[446,27,22,142,'white'],
      [471,53,6,90,'white'],[0,225,512,12,'#cec5ef']
    ] as const){c.fillStyle=color;c.fillRect(x,y,w,h)}
  },256);
  env.mapping=T.EquirectangularReflectionMapping;
  scene.environment=env;scene.environmentIntensity=1.85;
  const light=new T.DirectionalLight(0xffffff,1.7);
  light.position.set(-4,5,6);scene.add(light);
  const metal=(color:number,metalness=1,roughness=.115)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const silver=metal(0xecefff), black=metal(0x111320,.4,.24), red=metal(0xff3306,.8,.2);
  const white=metal(0xffffff,.12,.2), blue=metal(0x22ccff,.24,.18);
  function mesh(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0) {
    const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;
  }
  function ring(parent:T.Object3D,x:number,y:number,r:number,t:number,angle=0,z=0){
    const o=mesh(parent,new T.TorusGeometry(r,t,12,48),silver,x,y,z);
    o.rotation.y=angle;return o;
  }
  function outline(w:number,h:number,r:number){
    const path=new T.Shape();
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      path.absarc((i===0||i===3?1:-1)*(w/2-r),(i<2?1:-1)*(h/2-r),r,a,a+Math.PI/2,false);
    }
    path.closePath();return path;
  }
  function wire(parent:T.Object3D,path:T.Path,t:number,m:T.Material,z=0){
    const points=path.getPoints(14).map(p=>new T.Vector3(p.x,p.y,0));
    points.pop();
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points,true),96,t,12,true),m,0,0,z);
  }
  function plate(parent:T.Object3D,path:T.Shape,m:T.Material,z:number,bevel:number,depth=.12){
    return mesh(parent,new T.ExtrudeGeometry(path,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:5,curveSegments:20}),m,0,0,z);
  }
  const links=Array.from({length:17},(_,i)=>{
    const link=wire(scene,outline(1.16,.74,.365),.098,silver);
    link.rotation.x=i%2?1.33:-.27;return link;
  });
  const hangers=[-5,0,5].map(index=>{
    const node=new T.Group();scene.add(node);
    return {node,index,angle:0,speed:0};
  });
  const [clip,main,star]=hangers.map(h=>h.node);
  ring(clip,0,-.27,.39,.08,1.1);
  const hook=wire(clip,outline(1.24,2.95,.56),.175,red);
  hook.position.y=-1.78;
  mesh(clip,new T.CylinderGeometry(.195,.195,1.42,32),black,.62,-1.76);
  for(const y of [-2.42,-1.12])mesh(clip,new T.CylinderGeometry(.202,.202,.085,32),silver,.62,y);
  for(let i=0;i<4;i++)ring(star,0,-.18-i*.43,.3,.075,i%2 ? .15 : 1.23);
  const spark=new T.Shape();
  spark.moveTo(0,1);spark.quadraticCurveTo(.09,.13,.86,0);spark.quadraticCurveTo(.09,-.13,0,-1);
  spark.quadraticCurveTo(-.09,-.13,-.86,0);spark.quadraticCurveTo(-.09,.13,0,1);
  plate(star,spark,silver,0,.14).position.y=-2.68;
  ring(main,0,-.38,.5,.115,1.12);
  ring(main,0,-1.05,.36,.105,-.18);
  const pivot=new T.Group();main.add(pivot);pivot.position.y=-3.25;
  const insta=new T.Group(),waze=new T.Group();pivot.add(insta,waze);
  waze.rotation.y=Math.PI;
  const gradient=texture(c=>{
    const g=c.createRadialGradient(50,550,40,80,512,600);
    ['#ffed62','#ff8023','#ff154f','#d10094','#7323dd','#405de6'].forEach((v,i)=>g.addColorStop(i/5,v));
    c.fillStyle=g;c.fillRect(0,0,512,512);
  });
  const enamel=new T.MeshStandardMaterial({map:gradient,metalness:.18,roughness:.22});
  plate(insta,outline(3.64,3.64,1),silver,-.28,.15,.42);
  const face=plate(insta,outline(3.56,3.56,.96),enamel,.17,.09);
  const uv=face.geometry.attributes.uv,pos=face.geometry.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/3.8+.5,pos.getY(i)/3.8+.5);
  wire(insta,outline(2.68,2.68,.76),.139,white,.39);
  mesh(insta,new T.TorusGeometry(.66,.14,18,64),white,0,0,.39);
  mesh(insta,new T.SphereGeometry(.184,28,16),white,.8,.79,.39);

  const bubble=new T.Shape();
  bubble.moveTo(-2.08,-.4);bubble.quadraticCurveTo(-1.56,-.42,-1.56,.12);
  bubble.bezierCurveTo(-1.6,2.5,1.96,2.59,1.96,.17);
  bubble.bezierCurveTo(1.96,-.87,1.18,-1.5,.24,-1.5);
  bubble.quadraticCurveTo(-1.53,-1.56,-2.08,-.4);
  plate(waze,bubble,silver,-.23,.21,.32);
  plate(waze,bubble,black,.1,.13);
  plate(waze,bubble,blue,.24,.045);
  for(const x of [-.43,.87]){
    mesh(waze,new T.SphereGeometry(.148,24,16),black,x,.47,.41);
    mesh(waze,new T.CylinderGeometry(.39,.39,.58,48),black,x-.18,-1.5,.18).rotation.x=Math.PI/2;
    mesh(waze,new T.CircleGeometry(.135,32),silver,x-.18,-1.5,.48);
  }
  mesh(waze,new T.TorusGeometry(.65,.071,12,48,2.18),black,.22,.24,.41).rotation.z=-2.66;

  // Decorative enamel medallion, hung independently from the fourth link.
  const gold=metal(0xffbc51,.86,.18);
  const medal=new T.Group();
  scene.add(medal);
  for(let i=0;i<10;i++){
    const link=ring(medal,0,-.23-i*.365,.254,.06,i%2 ? .23 : 1.1);
    link.material=gold;
  }
  const cameo=new T.Group();
  medal.add(cameo);
  cameo.position.y=-4.72;
  ring(cameo,0,1.08,.21,.065,0).material=gold;
  const rim=ring(cameo,0,0,1,.093,0,.07);
  rim.material=gold;
  mesh(cameo,new T.CylinderGeometry(1.02,1.02,.19,64),gold).rotation.x=Math.PI/2;
  const portrait=texture(c=>{
    const ink='#25142c', ochre='#bc6032', light='#ffe29c';
    function paint(path:string,fill:string,stroke=ink,width=10){
      const shape=new Path2D(path);
      c.fillStyle=fill;c.fill(shape);
      c.strokeStyle=stroke;c.lineWidth=width;c.stroke(shape);
    }
    c.lineJoin='round';c.lineCap='round';
    c.fillStyle=ink;c.fillRect(0,0,512,512);
    c.translate(256,211);
    for(let i=0;i<40;i++){
      c.rotate(Math.PI/20);
      c.fillStyle=i%10===0?'#fff6c6':'#eaa645';
      const w=i%10===0?16:3;
      c.fillRect(-w,-222,2*w,133);
    }
    c.translate(-256,-211);
    paint('M98 384 Q120 330 126 208 C133 42 374 43 386 208 Q389 326 414 384 L266 447Z','#6e342a');
    paint('M49 501 Q57 393 192 348 L320 348 Q455 393 463 501Z','#fff5df');
    paint('M315 346 L379 368 L233 511 H158Z','#db4138');
    paint('M148 204 Q223 190 254 131 Q296 194 364 204 L354 299 Q333 387 256 404 Q176 387 158 299Z','#ffbf7a');
    paint('M155 258 Q186 325 217 296 Q256 270 295 296 Q327 324 357 258 Q367 369 256 412 Q146 369 155 258Z','#633024');
    paint('M178 217 Q205 201 228 215 M284 215 Q310 201 334 217 M246 240 L239 268 L257 272','transparent');
    paint('M223 312 Q256 297 289 312 Q258 340 223 312Z',light,ink,6);
    for(const x of [206,306]){
      c.beginPath();c.ellipse(x,238,9,12,0,0,Math.PI*2);c.fillStyle=ink;c.fill();
    }
    paint('M256 64 V12 M231 36 H281','transparent',light,12);
    c.beginPath();c.arc(256,256,249,0,2*Math.PI);c.lineWidth=8;c.strokeStyle=ochre;c.stroke();
  });
  mesh(cameo,new T.CircleGeometry(.94,64),new T.MeshBasicMaterial({map:portrait}),0,0,.105);

  let frame=0,last=0,time=0,flip=0,visible=false,mouse=0,goal=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px)');
  function draw(now:number){
    if (mobile.matches && !reduced.matches && now-last < 32 && flip === goal) {
      frame=requestAnimationFrame(draw);
      return;
    }
    const elapsed = (now-last)/1000;
    const dt=Math.min(elapsed,.05);last=now;
    const target=canvas.dataset.visit==='true'?1:0;
    if(target!==goal){goal=target;hangers[1].speed=goal ? .55 : -.55}
    flip=reduced.matches?goal:flip+Math.sign(goal-flip)*Math.min(Math.abs(goal-flip),elapsed/.64);
    time+=reduced.matches?0:dt;
    const drift=reduced.matches?0:.13*Math.sin(time*.91)+mouse*.14;
    links.forEach((link,i)=>{
      const x=(i-8)*.745;
      const y=1.85+.123*x*x;
      link.position.set(x+drift*(1-x*x/22),y,0);
      link.rotation.z=Math.atan(.246*x);
      link.scale.x=Math.hypot(1,.246*x);
    });
    hangers.forEach((h,i)=>{
      const base=[-.44,-.12,.36][i],k=i===1?4.5:6;
      const gust=.064*Math.sin(time*.97+i*1.9)+.034*Math.sin(time*1.71+i);
      h.speed+=(k*(gust+mouse*.13-h.angle)-1.5*h.speed)*dt;
      h.angle+=h.speed*dt;
      const anchor = canvas.clientWidth > innerWidth ? Math.sign(h.index)*4 : h.index;
      h.node.position.copy(links[8+anchor].position);
      h.node.rotation.z=base+(reduced.matches?0:h.angle);
      h.node.rotation.y=.19*Math.cos(time*.8+i);
    });
    medal.visible=flip<.5;
    if(medal.visible){
      medal.position.copy(links[12].position);
      medal.position.z=-.35;
      medal.rotation.z=.075+.051*Math.sin(.97*time)+.017*Math.sin(1.71*time);
      medal.rotation.y=.14*Math.sin(.8*time);
      medal.scale.setScalar(1-4*flip*flip);
    }
    pivot.rotation.y=Math.PI*flip*flip*(3-2*flip);
    insta.visible=flip<.5;waze.visible=!insta.visible;
    if (renderer.getContext().isContextLost()) return;
    if(elapsed>.09 && elapsed<1 && canvas.width>560 && time>0.18){
      renderer.setSize(540,383,false);
    }
    renderer.render(scene,camera);
    if (!canvas.dataset.ready) canvas.dataset.ready='true';
    if(visible&&!reduced.matches)frame=requestAnimationFrame(draw);
  }
  function refresh(){cancelAnimationFrame(frame);if(visible)frame=requestAnimationFrame(draw)}
  // Software WebGL and older phones can spend longer drawing than the flip itself.
  const lost=()=>{delete canvas.dataset.ready;cancelAnimationFrame(frame)};
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',refresh);
  const size=new ResizeObserver(()=>{
    const w=Math.min(1200,canvas.clientWidth*Math.min(mobile.matches ? 1.35 : 1.8,devicePixelRatio));
    renderer.setSize(w,w*8.5/12,false);refresh();
  });
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()});
  const change=new MutationObserver(refresh);
  const move=(e:PointerEvent)=>{mouse=e.offsetX/canvas.clientWidth*2-1};
  const leave=()=>{mouse=0};
  canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave);
  reduced.addEventListener('change',refresh);
  size.observe(canvas);view.observe(canvas);change.observe(canvas,{attributes:true,attributeFilter:['data-visit']});
  return ()=>{
    canvas.removeEventListener("webglcontextlost",lost);
    canvas.removeEventListener('webglcontextrestored',refresh);
    cancelAnimationFrame(frame);size.disconnect();view.disconnect();change.disconnect();
    canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);
    reduced.removeEventListener('change',refresh);
    scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});
    portrait.dispose();env.dispose();gradient.dispose();renderer.dispose();
  };
}
