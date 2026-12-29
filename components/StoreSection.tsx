import { useScrollStop } from '../hooks/useScrollStop';
import { Declaration } from './Declaration';
import { Grain } from './Grain';

import React from 'react';

import { ShopWave } from './ShopWave';

interface Product {
  id: string;
  name: string;
}

const PRODUCTS: Product[] = [
  {id:'bone', name:'Boné Umademats'},
  {id:'6', name:'Sou da Bleia • Marrom'},
  {id:'7', name:'Sou da Bleia • Azul-marinho'},
];

function ProductImage({product}: {product:Product}) {
  return <img src={'/loja/'+product.id+'.webp'} alt={product.name} decoding="async" />;
}

interface StoreSectionProps {
  theme?: 'default' | 'copa';
}

export const StoreSection: React.FC<StoreSectionProps> = () => {
  const [nearby, setNearby] = React.useState(false);
  const [loop, setLoop] = React.useState(false);
  const track = React.useRef<HTMLDivElement>(null);
  useScrollStop(track, .94);
  React.useLayoutEffect(() => {
    const root = track.current!;
    const stage = root.firstElementChild as HTMLElement;
    const deck = root.querySelector<HTMLElement>('.shop-products')!;
    const cards = Array.from(deck.querySelectorAll<HTMLElement>('figure:not([aria-hidden])'));
    const desktop = matchMedia('(min-width: 768px)');
    const staticLayout = matchMedia('(prefers-reduced-motion: reduce), (max-width: 767px) and (max-height: 480px)');
    let frame = 0, distance = 0, travel = 0, lastPosition = -1;

    // Only the artwork follows the scroll. The browser owns momentum and direction.
    function render() {
      frame = 0;
      if (desktop.matches || !distance || staticLayout.matches) return;
      const progress = Math.min(1, Math.max(0, -root.getBoundingClientRect().top / distance));
      // Brief resting points at each product, with equal travel in both directions.
      const step = progress * (cards.length - 1);
      const index = Math.floor(step);
      const t = Math.min(1, Math.max(0, (step - index - .12) / .76));
      const position = index + t * t * (3 - 2 * t);
      if (position === lastPosition) return;
      lastPosition = position;
      cards.forEach((card, i) => {
        const delta = i - position;
        const rise = Math.min(1, Math.max(0, delta));
        const depth = Math.max(0, -delta);
        const angle = (i % 2 ? 1 : -1) * (2 + depth * 2.5 + rise * 10);
        card.style.transform = `translate3d(0, ${rise * travel - depth * 7}px, 0) rotate(${angle}deg) scale(${1 - depth * .025})`;
      });
    }

    function schedule() {
      if (!desktop.matches && !frame) frame = requestAnimationFrame(render);
    }

    function measure() {
      cancelAnimationFrame(frame);
      lastPosition = -1;
      frame = 0;
      setLoop(desktop.matches && !staticLayout.matches);
      cards.forEach(card => card.style.transform = '');
      if (desktop.matches) return;
      distance = Math.max(0, root.offsetHeight - stage.offsetHeight);
      travel = stage.offsetHeight - deck.offsetTop + deck.offsetWidth * .16;
      render();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(stage);
    observer.observe(deck);
    desktop.addEventListener('change', measure);
    staticLayout.addEventListener('change', measure);
    const flight = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        stage.classList.add('in-flight');
        flight.disconnect();
      }
    });
    const visibility = new IntersectionObserver(([entry]) => {
      stage.classList.toggle('shop-visible', entry.isIntersecting);
      if (entry.isIntersecting) {
        schedule();
        window.addEventListener('scroll', schedule, {passive:true});
      } else {
        window.removeEventListener('scroll', schedule);
      }
    }, {rootMargin:'100px'});
    // Native lazy loading can request the whole sticky deck on the first paint.
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNearby(true);
      preload.disconnect();
    }, {rootMargin:'1000px 0px'});
    preload.observe(root);
    flight.observe(cards[0]);
    visibility.observe(stage);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      flight.disconnect();
      preload.disconnect();
      visibility.disconnect();
      desktop.removeEventListener('change', measure);
      staticLayout.removeEventListener('change', measure);
      window.removeEventListener('scroll', schedule);
    };
  }, []);
  return <div ref={track} className="shop-track" style={{"--slides":PRODUCTS.length} as React.CSSProperties}>
    <div className="shop-stage">
      <Grain />
      <div className="pinball" aria-hidden="true">
        <div className="pin-rail" />
        <i className="bumper">★</i><i className="bumper">★</i>
        <i className="bat" /><i className="bat right" />
        <i className="pin-ball" />
      </div>
      <ShopWave />
      <Declaration shop />
      <div className="shop-products shop-deck shop-belt">
        {(loop ? [...PRODUCTS, ...PRODUCTS] : PRODUCTS).map((product, i) =>
          <figure key={i} aria-hidden={i >= PRODUCTS.length || undefined} className="wide-product">
          {nearby && <ProductImage product={product} />}
          <figcaption>{product.name}</figcaption>
        </figure>)}
      </div>
      <div className="flight" aria-hidden="true">
        <div className="flyby">
          <img className="pilot" src="/loja/piloto.webp" alt="" loading="lazy" />
        </div>
      </div>
    </div>
  </div>;
};
