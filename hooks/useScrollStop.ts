import { useEffect, type RefObject } from 'react';

// Stop only the gesture that crossed the reveal point. A new swipe, wheel
// burst or keypress can immediately continue past the sticky scene.
export function useScrollStop(track: RefObject<HTMLElement | null>, fraction: number) {
  useEffect(() => {
    const root = track.current!;
    const stage = root.firstElementChild as HTMLElement;
    let stop = Infinity;
    let lastWheel = -Infinity;
    let lastY = window.scrollY;
    let observedY = lastY;
    let expires = 0;
    let fingerDown = false;

    function reset() {
      stop = Infinity;
      expires = 0;
      lastWheel = -Infinity;
      fingerDown = false;
    }
    function begin(from = window.scrollY) {
      reset();
      if (window.matchMedia('(min-width: 768px)').matches) return;
      lastY = from;
      const distance = root.offsetHeight - stage.offsetHeight;
      if (distance <= 0 || getComputedStyle(stage).position !== 'sticky') return;
      const point = Math.ceil(window.scrollY + root.getBoundingClientRect().top + distance * fraction);
      if (lastY < point - 1) stop = point;
    }
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.deltaY < 0) return reset();
      if (!event.deltaY) return;
      // A passive wheel event can arrive after the compositor has moved
      // the viewport. Start from the last reported scroll position.
      if (event.timeStamp - lastWheel > 260) begin(observedY);
      lastWheel = event.timeStamp;
      expires = performance.now() + 350;
    }
    function startTouch(event: TouchEvent) {
      if (event.touches.length !== 1) return reset();
      begin();
      fingerDown = true;
    }
    function endTouch() {
      fingerDown = false;
      expires = performance.now() + 1600;
    }
    function key(event: KeyboardEvent) {
      if (!['ArrowDown','PageDown',' '].includes(event.key) || event.shiftKey) return reset();
      if (!event.repeat) begin();
      expires = performance.now() + 600;
    }
    function scroll() {
      const y = window.scrollY;
      observedY = y;
      if (!Number.isFinite(stop)) return;
      if ((!fingerDown && performance.now() > expires) || y < lastY - 1) return reset();
      lastY = Math.min(y, stop);
      if (y > stop) {
        observedY = stop;
        window.scrollTo({top:stop, behavior:'instant'});
      }
    }
    window.addEventListener('touchstart', startTouch, {passive:true});
    window.addEventListener('touchend', endTouch, {passive:true});
    window.addEventListener('wheel', wheel, {passive:true});
    window.addEventListener('scroll', scroll, {passive:true});
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', reset);
    window.addEventListener('touchcancel', reset);
    return () => {
      window.removeEventListener('touchstart', startTouch);
      window.removeEventListener('touchend', endTouch);
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', reset);
      window.removeEventListener('touchcancel', reset);
    };
  }, [track, fraction]);
}
