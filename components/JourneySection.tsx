import { useEffect, useRef } from 'react';

export function JourneySection() {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = section.current!;
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle('journey-active', entry.isIntersecting);
    });
    observer.observe(node);
    // On short screens, let the bottom of the scene come into view before pinning.
    const size = new ResizeObserver(() => {
      node.style.setProperty('--scene-height', node.offsetHeight + 'px');
    });
    size.observe(node);
    return () => {
      observer.disconnect();
      size.disconnect();
    };
  }, []);

  return (
    <section id="jornada-biblica" className="journey" ref={section} aria-labelledby="journey-title">
      <img className="journey-map" src="/jornada/origens.webp" loading="lazy" decoding="async" alt="" />
      <div className="journey-copy">
        <h2 id="journey-title" aria-label="Jornada Bíblica">
          {['Jornada', 'Bíblica'].map((word, line) => (
            <span key={word} aria-hidden="true">
              {[...word].map((letter, index) => (
                <span key={index} style={{animationDelay: `${line * 620 + index * 75}ms`}}>{letter}</span>
              ))}
            </span>
          ))}
        </h2>
        <p>Leia a Bíblia em ordem cronológica e acumule selos</p>
        <a href="https://jornadabiblica-ashen.vercel.app/#" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 10 12" width="18" aria-hidden="true"><path fill="currentColor" d="M0 0h2v1h2v1h2v2h2v1h2v2H8v1H6v2H4v1H2v1H0z"/></svg>
          Começar jornada
        </a>
      </div>
      <div className="journey-trail" aria-hidden="true">
        <div className="journey-path" />
        {[0,4,7].map(id => <div key={id} className="journey-stop">
          <img src={`/jornada/selo${id}.svg`} alt="" loading="lazy" />
        </div>)}
        <div className="journey-runner"><div /></div>
      </div>
    </section>
  );
}
