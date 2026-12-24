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

export function SkateReveal() {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scene.current!;
    const section = el.closest('section')!;
    const grid = el.previousElementSibling as HTMLElement;
    const track = section.parentElement!;
    let frame = 0, visible = false, start = 0, end = 0, distance = 1;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      el.classList.toggle('rolling', y >= start && y < end);
      el.classList.toggle('entered', y >= start + distance);
    };
    const measure = () => {
      const height = window.innerHeight;
      const pinned = track.classList.contains('pinned-actions');
      const origin = track.getBoundingClientRect().top + scrollY;
      const bottom = el.getBoundingClientRect().bottom - section.getBoundingClientRect().top;
      const hold = pinned ? track.offsetHeight - section.offsetHeight : 0;
      // Short screens may need to leave the pin before the wheels are visible.
      const clearance = bottom - height * .97;
      start = origin + (pinned ? (clearance > 0 ? hold + clearance : height * .534) : clearance);
      distance = Math.min(165, height * .17);
      end = origin + hold + bottom;
      update();
    };
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) measure();
      else el.classList.remove('rolling');
    }, {rootMargin:'120px'});
    observer.observe(section);
    const resize = new ResizeObserver(measure);
    [section,grid,track].forEach(node => resize.observe(node));
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',measure);
    };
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
    <p className="declaration" aria-label="Aqui Jesus reina">
      <span aria-hidden="true"><span>Aqui</span> <span>Jesus</span> <span>Reina</span></span>
    </p>
  </div>;
}
