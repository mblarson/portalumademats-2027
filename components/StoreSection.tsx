import { Declaration } from './Declaration';
import { Grain } from './Grain';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ShopWave } from './ShopWave';

interface Product {
  id: string;
  name: string;
  wide?: boolean;
}

const PRODUCTS: Product[] = [
  {id:'bone', name:'Boné Umademats', wide:true},
  {id:'6', name:'Sou da Bleia • Marrom', wide:true},
  {id:'7', name:'Sou da Bleia • Azul-marinho', wide:true},
];

function ProductImage({product}: {product:Product}) {
  return <img src={'/loja/'+product.id+'.webp'} alt={product.name} loading="lazy" />;
}

// Double the items to ensure seamless loop
const DUPLICATED_PRODUCTS = [...PRODUCTS, ...PRODUCTS];

interface StoreSectionProps {
  theme?: 'default' | 'copa';
}

function ProductStack() {
  const track = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const root = track.current!;
    const stage = root.firstElementChild as HTMLElement;
    const cards = Array.from(root.querySelectorAll<HTMLElement>('figure'));
    let frame = 0, previous = -1, active = false;
    const update = () => {
      frame = 0;
      const stageHeight = stage.offsetHeight;
      const distance = root.offsetHeight - stageHeight;
      if (distance <= 0) return;
      const progress = Math.min(1, Math.max(0, -root.getBoundingClientRect().top / distance));
      const position = Math.max(0, Math.min(cards.length - 1, progress * (cards.length - 0.5) - 0.25));
      if (position === previous) return;
      previous = position;
      cards.forEach((card, index) => {
        const delta = index - position;
        const rise = Math.min(1, Math.max(0, delta));
        const depth = Math.min(3, Math.max(0, -delta));
        const angle = (index % 2 ? 1 : -1) * (2 + depth * 2.5 + rise * 10);
        card.style.transform = `translate3d(0, ${rise * stageHeight - depth * 7}px, 0) rotate(${angle}deg) scale(${1 - depth * .025})`;
      });
    };
    const schedule = () => { if (active && !frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(() => { previous = -1; schedule(); });
    const visibility = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      schedule();
    }, {rootMargin:'180px'});
    visibility.observe(root);
    observer.observe(stage);
    observer.observe(root);
    window.addEventListener('scroll', schedule, {passive:true});
    update();
    return () => {
      window.removeEventListener('scroll', schedule);
      visibility.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return <div ref={track} className="shop-track" style={{"--slides":PRODUCTS.length} as React.CSSProperties}>
    <div className="shop-stage">
      <Grain />
      <ShopWave />
      <Declaration shop />
      <div className="shop-deck">
        {PRODUCTS.map(product => <figure key={product.id} className={product.wide ? "wide-product" : undefined}>
          <ProductImage product={product} />
          <figcaption>{product.name}</figcaption>
        </figure>)}
      </div>
    </div>
  </div>;
}

export const StoreSection: React.FC<StoreSectionProps> = () => {
  const reduced = useReducedMotion();
  const [mobile, setMobile] = React.useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  React.useEffect(() => {
    const query = matchMedia('(max-width: 767px)');
    const sync = () => setMobile(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  if (mobile) return <ProductStack />;

  return (
    <section>
      <Grain />
      <ShopWave />
      <Declaration shop />
      <div className="shop-loop">
        <motion.div className="shop-belt"
          initial={{x:'0%'}} whileInView={{x:reduced ? '0%' : ['0%', '-50%']}}
          viewport={{once:true}}
          transition={{delay:1.5,duration:PRODUCTS.length*7,repeat:Infinity,ease:'linear'}}>
          {DUPLICATED_PRODUCTS.map((product,idx) => (
            <motion.figure initial={reduced ? false : {opacity:0, y:48}}
              whileInView={{opacity:1,y:0}} viewport={{once:true}}
              transition={{duration:.55, delay:idx < PRODUCTS.length ? idx * .32 : 0, ease:'easeOut'}}
              key={idx} aria-hidden={idx>=PRODUCTS.length}
              className={'flex-shrink-0 '+(product.wide?'wide-product':'')}>
              <ProductImage product={product} />
              <figcaption>{product.name}</figcaption>
            </motion.figure>
          ))}
        </motion.div>
      </div>
    </section>
  );
};
