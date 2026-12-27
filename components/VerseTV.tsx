import { useEffect, useRef } from 'react';
import { Grain } from './Grain';

export function VerseTV() {
  const tv = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cabinet = tv.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .4) cabinet.classList.add('powered');
      else if (!entry.isIntersecting) cabinet.classList.remove('powered');
    }, { threshold: [0, .4] });
    observer.observe(cabinet);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="verse-tv" aria-labelledby="verse-reference">
      <Grain />
      <div className="retro-set" ref={tv}>
        <div className="tube">
          <figure className="signal">
            <blockquote>
              Àquele que é capaz de fazer <strong>infinitamente mais</strong> do que tudo o que pedimos ou pensamos, de acordo com o seu poder que atua em nós…
            </blockquote>
            <figcaption id="verse-reference">Efésios 3:20 · NVI</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
