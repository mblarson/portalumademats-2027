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
  return <img src={'/loja/'+product.id+'.webp'} alt={product.name} loading="lazy" />;
}

interface StoreSectionProps {
  theme?: 'default' | 'copa';
}

export const StoreSection: React.FC<StoreSectionProps> = () => {
  const track = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const root = track.current!;
    const stage = root.firstElementChild as HTMLElement;
    const deck = root.querySelector<HTMLElement>('.shop-products')!;
    const cards = Array.from(deck.querySelectorAll('figure'));
    const desktop = matchMedia('(min-width: 768px)');
    const choices = document.querySelector<HTMLElement>('.landing .action-track');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const holdMs = 750;
    const slideMs = 2250;
    const stepMs = holdMs + slideMs;
    let productLimit = -1;
    let fractionalStep = 0;
    let lastWheel = -Infinity;
    let touchReleased = false;
    let lastY = window.scrollY, target = lastY, lastTime = performance.now();
    let frame = 0, gestureUntil = 0;

    let lastPosition = -1;
    function render(progress: number) {
      // Reserve part of each step for viewing the product while it is stationary.
      const step = progress * cards.length;
      const index = Math.floor(step);
      // v1.12 timing on desktop, extended hold and rise on phones.
      const t = desktop.matches
        ? Math.max(0, (step - index - .48) / .52)
        : Math.max(0, ((step - index) * stepMs - holdMs) / slideMs);
      const position = Math.min(cards.length - 1, index + t * t * (3 - 2 * t));
      if (position === lastPosition) return;
      lastPosition = position;
      if (desktop.matches) {
        const travel = Math.max(0, deck.scrollWidth - stage.clientWidth);
        deck.style.transform = `translate3d(${-travel * position / (cards.length - 1)}px,0,0)`;
        return;
      }
      // Start just below the stage, including clearance for the tilted edge.
      const height = stage.offsetHeight - deck.offsetTop + deck.offsetWidth * .16;
      cards.forEach((card, i) => {
        const delta = i - position;
        const rise = Math.min(1, Math.max(0, delta));
        const depth = Math.max(0, -delta);
        const angle = (i % 2 ? 1 : -1) * (2 + depth * 2.5 + rise * 10);
        card.style.transform = `translate3d(0, ${rise * height - depth * 7}px, 0) rotate(${angle}deg) scale(${1 - depth * .025})`;
      });
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = gestureUntil = 0;
      productLimit = -1;
      fractionalStep = 0;
      touchReleased = false;
      target = lastY = window.scrollY;
    }

    function update() {
      const now = performance.now();
      const y = window.scrollY;
      const delta = y - lastY;
      const start = Math.round(y + root.getBoundingClientRect().top);
      const distance = root.offsetHeight - stage.offsetHeight;
      const end = start + distance;
      // Cap only downward gestures. Discard momentum beyond the current
      // section so one swipe cannot skip both choices and products.
      let from = start, to = end, duration = 0;
      if (choices && lastY < start) {
        const pinned = choices.classList.contains('pinned-actions');
        const top = Math.round(y + choices.getBoundingClientRect().top);
        const height = choices.offsetHeight;
        const view = window.innerHeight;
        const choiceEnd = Math.round(top + height - view * (pinned ? 1 : .56));
        if (lastY < choiceEnd) {
          from = Math.max(0, Math.round(top - (pinned ? 0 : view * .55)));
          to = choiceEnd;
          duration = pinned ? 2650 : 1900;
        }
      }
      const downward = !reduced.matches && delta >= 0 && (frame || now < gestureUntil);
      if (downward && duration === 0 && distance > 0 && y >= start &&
          (lastY < end || (lastY === end && productLimit === end))) {
        // Scrub the shop directly. Never replay the unused distance of a flick.
        // Each gesture ends at the next product, even during trackpad inertia.
        const stride = distance / cards.length;
        if (productLimit < 0) {
          const product = Math.floor((Math.max(0, lastY - start) + .5) / stride);
          productLimit = Math.min(end, start + Math.round((product + 1) * stride));
        }
        const base = Math.max(lastY, start);
        const elapsed = now - lastTime;
        let maxStep = stride * Math.min(100, elapsed) / 1300;
        if (!desktop.matches) {
          const interval = productLimit === end ? 1300 : stepMs;
          const budget = stride * Math.min(75, elapsed) / interval + fractionalStep;
          fractionalStep = budget - Math.floor(budget);
          maxStep = Math.floor(budget);
        } else {
          maxStep = Math.max(1, maxStep);
        }
        const input = touchReleased ? 0 : Math.min(y - base, maxStep);
        target = Math.min(productLimit, base + input);
        if (Math.abs(target - y) > .5) window.scrollTo({top:target, behavior:'instant'});
      } else if (downward && duration > 0 && lastY < to && y >= from) {
        target = Math.min(to, Math.max(lastY, target) + delta);
        const elapsed = Math.min(40, now - lastTime);
        const remaining = target - Math.max(from, lastY);
        const speed = (to - from) / duration;
        // Ease the final few pixels without delaying normal slow scrolling.
        const budget = Math.min(speed * elapsed, remaining * Math.min(1, elapsed / 75));
        const advance = remaining <= speed * elapsed ? remaining : elapsed < 1 ? 0 : Math.max(1, Math.round(budget));
        const next = Math.min(target, Math.max(from, lastY) + advance);
        if (Math.abs(next - y) > .5) window.scrollTo({top:next, behavior:'instant'});
        if (target - window.scrollY > .5 && !frame) frame = requestAnimationFrame(tick);
      } else {
        // Preserve gesture detection when approaching a section from above.
        if (delta < 0 || frame || reduced.matches) stop();
        target = y;
      }
      lastTime = now;
      lastY = window.scrollY;
      if (distance > 0 && lastY >= start - innerHeight && lastY <= end + innerHeight) {
        render(Math.max(0, Math.min(1, (lastY - start) / distance)));
      }
    }
    function onScroll() {
      // Ignore the scroll event generated by our own animation frame.
      if (window.scrollY !== lastY) update();
    }
    function tick() {
      frame = 0;
      gestureUntil = performance.now() + 150;
      update();
    }
    function gesture() { gestureUntil = performance.now() + 1200; }
    function touchStart() {
      stop();
    }
    function touchEnd() {
      touchReleased = true;
    }
    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      if (event.deltaY > 0) {
        const now = performance.now();
        if (now - lastWheel > 200) productLimit = -1;
        lastWheel = now;
        touchReleased = false;
        gesture();
      }
      else if (event.deltaY < 0) stop();
    }
    let width = 0;
    function resize() {
      lastPosition = -1;
      // The mobile address bar can change stage height during a swipe.
      if (width === root.clientWidth && root.offsetHeight > stage.offsetHeight &&
          (frame || (!desktop.matches && performance.now() < gestureUntil))) {
        // A mobile toolbar resize must not clear the active gesture limit.
        if (productLimit >= 0) {
          const start = Math.round(window.scrollY + root.getBoundingClientRect().top);
          const stride = (root.offsetHeight - stage.offsetHeight) / cards.length;
          productLimit = start + Math.round(Math.round((productLimit - start) / stride) * stride);
          productLimit = Math.max(lastY, productLimit);
        }
        return;
      }
      width = root.clientWidth;
      deck.style.transform = '';
      cards.forEach(card => card.style.transform = '');
      stop();
      update();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    observer.observe(stage);
    const flight = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        stage.classList.add('in-flight');
        flight.disconnect();
      }
    });
    const visibility = new IntersectionObserver(([entry]) => {
      stage.classList.toggle('shop-visible', entry.isIntersecting);
    });
    flight.observe(cards[0]);
    visibility.observe(stage);
    window.addEventListener('wheel', wheel, {passive:true});
    window.addEventListener('touchstart', touchStart, {passive:true});
    window.addEventListener('touchend', touchEnd, {passive:true});
    window.addEventListener('touchcancel', touchEnd, {passive:true});
    window.addEventListener('touchmove', gesture, {passive:true});
    window.addEventListener('keydown', stop);
    window.addEventListener('pointerdown', stop);
    window.addEventListener('scroll', onScroll, {passive:true});
    resize();
    return () => {
      stop();
      observer.disconnect();
      flight.disconnect();
      visibility.disconnect();
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('touchstart', touchStart);
      window.removeEventListener('touchend', touchEnd);
      window.removeEventListener('touchcancel', touchEnd);
      window.removeEventListener('touchmove', gesture);
      window.removeEventListener('keydown', stop);
      window.removeEventListener('pointerdown', stop);
      window.removeEventListener('scroll', onScroll);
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
        {PRODUCTS.map(product => <figure key={product.id} className="wide-product">
          <ProductImage product={product} />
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
