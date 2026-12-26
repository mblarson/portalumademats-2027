import { ArrowUpRight, Heart, Instagram, Navigation, X } from 'lucide-react';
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
    const power = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .45) stage.classList.add('powered');
      else if (!entry.isIntersecting) stage.classList.remove('powered');
    }, { threshold: [0, .45] });
    power.observe(stage);
    const tune = () => {
      const rect = section.getBoundingClientRect();
      setVisit(-rect.top >= (rect.height - stage.offsetHeight) / 2);
    };
    tune();
    window.addEventListener('scroll', tune, { passive: true });
    window.addEventListener('resize', tune);
    return () => {
      power.disconnect();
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
    <section className="community" ref={track} aria-label="TV UMADEMATS">
      <div className="broadcast" data-visit={visit}>
        <div className="channel-controls" role="group" aria-label="Trocar canal">
          <button aria-pressed={!visit} onClick={() => selectChannel(false)}><Instagram /> Instagram</button>
          <button aria-pressed={visit} onClick={() => selectChannel(true)}><Navigation /> Waze</button>
        </div>
        <div className="retro-set">
          <div className="tube">
            <div className="signal" key={String(visit)}>
              {visit ? (
                <button className="route-map" aria-label="Escolher aplicativo de rota para a UMADEMATS" aria-haspopup="dialog" onClick={showRoutes}>
                  <svg viewBox="-340 -230 680 460" aria-hidden>
                    <image href="/amambai.svg" x="-340" y="-230" width="680" height="460"/>
                    <g fill="#42616a" fontFamily="Satoshi" fontWeight="700" fontSize="17">
                      <text transform="translate(134 38) rotate(-10)">Av. Afonso Pena</text>
                      <text transform="translate(-277 -44) rotate(-10)">R. Barão do Rio Branco</text>
                      <text x="-262" y="202" letterSpacing="4">AMAMBAI</text>
                    </g>
                    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                      <defs><path id="route-line" d="M-311 142 -139 97 -81 86 5 73 Q11 72 10 65 L0 0"/></defs>
                      <use href="#route-line" stroke="#19233c" strokeWidth="16"/>
                      <use href="#route-line" stroke="#18dbff" strokeWidth="9" />
                      <use href="#route-line" stroke="white" strokeWidth="5" strokeDasharray="10 30" className="route-motion"/>
                    </g>
                    <circle cx="-311" cy="142" r="13" fill="#142037" stroke="white" strokeWidth="5"/>
                    <circle r="25" className="map-pulse" fill="#009ecb"/>
                    <g className="map-marker">
                      <path d="M0 0S-44-44-44-72a44 44 0 0 1 88 0C44-44 0 0 0 0" fill="#142037" stroke="white" strokeWidth="6"/>
                      <circle cy="-73" r="16" fill="#33ccff"/>
                    </g>
                  </svg>
                </button>
              ) : (
                <a className="tv-photos" href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Visitar @umademats no Instagram">
                  {[1, 2, 3].map(i => <img key={i} loading="lazy" src={`/encontro-${i}.webp`} alt="" />)}
                  <Instagram aria-hidden />
                </a>
              )}
              <span aria-hidden>CH 0{visit ? 2 : 1}</span>
            </div>
          </div>
          <svg className="bolt" viewBox="0 0 100 120" aria-hidden>
            <path d="M46 6H95L60 47H87L13 115L36 64H7Z" fill="#ffec39" stroke="#161430" strokeLinejoin="round" strokeWidth="5"/>
          </svg>
          <div className="tv-sticker" aria-hidden>{visit ? <Navigation fill="#33ccff"/> : <Heart fill="#ff2762"/>}</div>
        </div>
        <div className="community-copy" aria-live="polite">
          {visit ? (
            <div key="visit">
              <h2>Faça-nos<br/>uma visita</h2>
              <address>Al. Eliseu Feitosa de Alencar, 41<br/>Amambai, Campo Grande - MS, 79008-330</address>
              <button className="community-link" onClick={showRoutes} aria-haspopup="dialog">
                <Navigation fill="currentColor" aria-hidden /> Como chegar <ArrowUpRight aria-hidden />
              </button>
              <a className="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
            </div>
          ) : (
            <div key="instagram">
              <h2>Nos siga no<br/>Instagram</h2>
              <a className="community-link" href={instagram} target="_blank" rel="noopener noreferrer">
                <Instagram aria-hidden /> @umademats <ArrowUpRight aria-hidden />
              </a>
            </div>
          )}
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
    </section>
  );
}
