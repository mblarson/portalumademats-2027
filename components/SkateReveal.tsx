import React, {useEffect, useRef} from 'react';

function Wheel({x}: {x:number}) {
  return <g transform={`translate(${x} 57)`}>
    <g className="skate-wheel">
      <circle r="13" fill="#c6ff00" stroke="#020617" strokeWidth="2"/>
      <circle r="8" fill="#142b1e"/>
      <path d="M-2 -11H2V11H-2ZM-11 -2H11V2H-11Z" fill="#f8fafc"/>
      <circle r="4.5" fill="#a78bfa" stroke="#020617" strokeWidth="2"/>
    </g>
  </g>;
}

function Declaration() {
  const phrase = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    const element = phrase.current!;
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(([entry]) => {
        element.classList.toggle('entered', entry.isIntersecting || entry.boundingClientRect.bottom < 0);
      }, {rootMargin: '0px 0px -' + Math.round(window.innerHeight * .2) + 'px 0px'});
      observer.observe(element);
    };
    observe();
    window.addEventListener('resize', observe);
    return () => {
      window.removeEventListener('resize', observe);
      observer.disconnect();
    };
  }, []);
  return <p className="declaration" ref={phrase} aria-label="Aqui Jesus reina">
    <span aria-hidden="true"><span>Aqui</span> <span>Jesus</span> <span>Reina</span></span>
  </p>;
}

export function SkateReveal() {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scene.current!;
    const observer = new IntersectionObserver(([entry]) => {
      element.classList.toggle('in-view', entry.isIntersecting);
    }, {threshold: 1});
    observer.observe(element.querySelector('.skate-lane')!);
    return () => observer.disconnect();
  }, []);
  return <div ref={scene} className="skate-scene">
    <div className="skate-lane" aria-hidden="true">
      <div className="skate-run">
        <svg viewBox="0 0 244 72">
          <path d="M45 33L59 57H68L76 34M168 33L180 57H189L199 34" fill="#7988a4" stroke="#020617" strokeWidth="4"/>
          <path d="M5 12Q22 14 48 24H196Q218 14 239 12Q235 28 201 37H44Q12 29 5 12Z" fill="#a78bfa" stroke="#020617" strokeWidth="4"/>
          <path d="M7 11Q37 23 49 23H196L237 11" fill="none" stroke="#c6ff00" strokeWidth="5" strokeLinecap="round"/>
          <path d="M82 27H165L155 34H76Z" fill="#020617"/>
          <path d="M103 30H116M123 30H136M143 30H149" stroke="#22d3ee" strokeWidth="3"/>
          <Wheel x={62}/><Wheel x={183}/>
        </svg>
      </div>
    </div>
    <Declaration />
  </div>;
}
