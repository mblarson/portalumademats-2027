import { ArrowUpRight, Instagram, Navigation, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const address = 'Al. Eliseu Feitosa de Alencar, 41 - Amambai, Campo Grande - MS, 79008-330';
const destination = encodeURIComponent(address + ', Brasil');
const routes = [
  ['Waze', 'https://waze.com/ul?q=' + destination + '&navigate=yes'],
  ['Google Maps', 'https://www.google.com/maps/dir/?api=1&destination=' + destination],
];

export function CommunitySections() {
  const dialog = useRef<HTMLDialogElement>(null);
  const showRoutes = () => dialog.current?.showModal();
  const track = useRef<HTMLElement>(null);
  const [visit, setVisit] = useState(false);
  const instagram = 'https://www.instagram.com/umademats/';

  useEffect(() => {
    const section = track.current!;
    const stage = section.firstElementChild as HTMLElement;
    const canvas = section.querySelector('canvas')!;
    let dispose: (() => void) | undefined;
    let closed = false;
    const load = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      load.disconnect();
      if (!canvas.getContext('webgl2', { alpha:true, antialias:true, failIfMajorPerformanceCaveat:true })) return;
      import('./pendants').then(({mountPendants}) => {
        if (!closed) dispose = mountPendants(canvas);
      }).catch(() => canvas.hidden = true);
    }, {rootMargin: '500px'});
    load.observe(stage);
    const tune = () => {
      const rect = section.getBoundingClientRect();
      setVisit(-rect.top >= (rect.height - stage.offsetHeight) / 2);
    };
    tune();
    window.addEventListener('scroll', tune, { passive: true });
    window.addEventListener('resize', tune);
    return () => {
      closed = true;
      load.disconnect();
      dispose?.();
      window.removeEventListener('scroll', tune);
      window.removeEventListener('resize', tune);
    };
  }, []);

  function selectChannel(second: boolean) {
    const section = track.current!;
    const travel = section.offsetHeight - section.firstElementChild!.clientHeight;
    window.scrollBy({ top: section.getBoundingClientRect().top + travel * (second ? .78 : .12),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return (
    <section className="community" ref={track} aria-label="Comunidade UMADEMATS">
      <div className="broadcast" data-visit={visit}>
        <div className="jewelry">
          <canvas data-visit={visit} aria-hidden />
          <picture aria-hidden>
            <source media="(max-aspect-ratio: 4/5)" srcSet={visit ? '/waze-small.webp' : '/insta-small.webp'} />
            <img loading="lazy" alt="" src={visit ? '/waze.webp' : '/insta.webp'} />
          </picture>
          {visit ? <button onClick={showRoutes} aria-haspopup="dialog" aria-label="Abrir rotas" /> :
            <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Abrir Instagram da UMADEMATS" />}
        </div>
        <div className="community-copy" aria-live="polite">
          {visit ? (
            <div key="visit">
              <h2>Faça-nos uma visita</h2>
              <address>Al. Eliseu Feitosa de Alencar, 41<br/>Amambai, Campo Grande - MS, 79008-330</address>
              <button className="community-link" onClick={showRoutes} aria-haspopup="dialog">
                <Navigation fill="currentColor" aria-hidden /> Como chegar <ArrowUpRight aria-hidden />
              </button>
            </div>
          ) : (
            <div key="instagram">
              <h2>Nos siga no Instagram</h2>
              <a className="community-link" href={instagram} target="_blank" rel="noopener noreferrer">
                <Instagram aria-hidden /> @umademats <ArrowUpRight aria-hidden />
              </a>
            </div>
          )}
        </div>
        <div className="channel-controls" role="group" aria-label="Trocar pingente">
          <button aria-label="Instagram" aria-pressed={!visit} onClick={() => selectChannel(false)}>01 Instagram</button>
          <button aria-label="Waze" aria-pressed={visit} onClick={() => selectChannel(true)}>02 Waze</button>
        </div>
        <dialog className="route-options" ref={dialog} aria-labelledby="route-question" onClick={e => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}>
          <div>
            <button type="button" aria-label="Fechar" onClick={() => dialog.current?.close()}><X /></button>
            <h3 id="route-question">Abrir rota</h3>
            <p>{address}</p>
            {routes.map(([app, href]) => <a key={app} href={href} target="_blank" rel="noopener noreferrer" onClick={() => dialog.current?.close()}>{app}<ArrowUpRight aria-hidden /></a>)}
          </div>
        </dialog>
      </div>
      <div className="chain-divider" aria-hidden="true">
        <svg viewBox="0 0 200 100" preserveAspectRatio="none">
          <path fill="var(--violet)" d="M0 0H200V61 Q175 124 150 61 T100 61 T50 61 T0 61Z"/>
          <path fill="var(--lime)" d="M0 0H200V52 Q175 107 150 52 T100 52 T50 52 T0 52Z"/>
          <path fill="var(--forest)" d="M0 0H200V38 Q175 96 150 38 T100 38 T50 38 T0 38Z"/>
        </svg>
      </div>
    </section>
  );
}
