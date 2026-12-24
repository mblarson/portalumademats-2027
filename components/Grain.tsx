import React, {useEffect, useRef} from 'react';

export function Grain() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      layer.current?.classList.toggle('is-visible',entry.isIntersecting);
    });
    observer.observe(layer.current!);
    return () => observer.disconnect();
  }, []);
  return <div aria-hidden="true" className="forest-grain" ref={layer}/>;
}
