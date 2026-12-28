import { portalPlayback } from '../lib/portalPlayback';
import { lightMotion } from '../lib/lightMotion';
import { SkateReveal } from './SkateReveal';
import { Grain } from './Grain';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, X } from 'lucide-react';
import { useSiteConfig, DEFAULT_SITE_CONFIG, SiteConfig } from '../hooks/useSiteConfig';
import { PageType } from '../App';

interface ActionSectionProps {
  onNavigate: (page: PageType) => void;
  previewConfig?: SiteConfig;
  theme?: 'default' | 'copa';
}

function CardClip({ name, label }: { name: 'lidera' | 'games' | 'jornada'; label: string }) {
  const wide = name === 'lidera';
  const ref = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const video = ref.current!;
    const section = video.closest('section')!;
    const dockTarget = section.querySelector('#lidera-card')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const lightweight = lightMotion();
    const playback = portalPlayback(video, name + '-card');
    let visible = false;
    const sync = () => {
      const docking = section.classList.contains('video-dock') && !dockTarget.classList.contains('show-artwork');
      if (!visible || docking || reduced.matches || lightweight || document.hidden) {
        playback.pause();
        return;
      }
      if (!video.hasAttribute('src')) {
        const variant = matchMedia('(max-width: 767px)').matches ? '-mobile' : '';
        video.src = `/${name}-card${variant}.mp4`;
      }
      playback.play();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    const changes = new MutationObserver(sync);
    for (const el of [section, dockTarget]) changes.observe(el, {attributes:true, attributeFilter:['class']});
    reduced.addEventListener('change', sync);
    window.addEventListener('pageshow', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      changes.disconnect();
      reduced.removeEventListener('change', sync);
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('visibilitychange', sync);
      playback.pause();
    };
  }, [name]);
  return <div className={wide ? 'lidera-clip' : 'w-full h-full overflow-hidden pointer-events-none'}>
    <video ref={ref} muted loop playsInline preload="none"
      poster={wide ? '/lidera-poster.webp' : `/${name}-card.webp`}
      className={wide ? undefined : 'w-full h-full object-cover'}
      width={wide ? 960 : 600} height={wide ? 540 : 600} aria-label={label} />
  </div>;
}

// A tap may finish without a browser-generated click as scrolling settles.
// Activate the original anchor on release, never on the start of a swipe.
function useCardTap() {
  const tap = React.useRef<{
    link: HTMLAnchorElement; id: number; x: number; y: number; start: number;
  } | null>(null);

  function cancel() { tap.current = null; }

  function moved(touch: React.Touch) {
    const start = tap.current;
    return !start || touch.identifier !== start.id ||
      Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10;
  }

  return {
    onTouchStart(event: React.TouchEvent<HTMLDivElement>) {
      const link = (event.target as Element).closest('a');
      if (!link || event.touches.length !== 1) return cancel();
      const touch = event.touches[0];
      tap.current = { link, id: touch.identifier, x: touch.clientX, y: touch.clientY, start: event.timeStamp };
    },
    onTouchMove(event: React.TouchEvent<HTMLDivElement>) {
      if (event.touches.length !== 1 || moved(event.touches[0])) cancel();
    },
    onTouchCancel: cancel,
    onTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
      const start = tap.current;
      const end = event.changedTouches[0];
      if (!start || event.touches.length || !end || moved(end) ||
          event.timeStamp - start.start > 500 || !event.cancelable || event.defaultPrevented ||
          document.elementFromPoint(end.clientX, end.clientY)?.closest('a') !== start.link) return cancel();
      cancel();
      event.preventDefault(); // Suppress the follow-up click, including for target="_blank".
      start.link.click();
    },
  };
}

export const ActionSection: React.FC<ActionSectionProps> = ({ onNavigate, previewConfig, theme = 'default' }) => {
  const cardTap = useCardTap();
  const { config: storedConfig, loading } = useSiteConfig();
  const activeConfig = previewConfig || (loading ? DEFAULT_SITE_CONFIG : storedConfig);
  const dragProps = activeConfig.ui_allowDrag ? { drag: true, dragConstraints: { top: -20, left: -20, right: 20, bottom: 20 }, whileDrag: { scale: 1.05, cursor: 'grabbing', zIndex: 100 } } : {};

  const [showBlockedModal, setShowBlockedModal] = useState(false);

  const isCopa = theme === 'copa';
  const bgColor = isCopa ? '#fffbc2' : '#fceed1';
  const checkColor = isCopa ? '#006c2c' : '#00376b';

  const handleCardClick = (url: string) => {
    if (url.startsWith('http')) {
      window.open(url, '_blank');
    } else if (url === '/pedidoscamisetas') {
      // Vercel handles redirect, but in preview we can just warn or handle differently
      window.location.href = 'https://projeto-camiseta.vercel.app/';
    }
  };

  return (
    <section 
      id="action-section" 
      className="relative w-full min-h-[100dvh] flex-1 flex flex-col justify-center pt-10 pb-8 sm:pt-12 sm:pb-10 md:pt-14 md:pb-12 lg:pt-16 lg:pb-14 z-20"
      style={{
        backgroundColor: bgColor,
        backgroundImage: `conic-gradient(${checkColor} 90deg, ${bgColor} 90deg 180deg, ${checkColor} 180deg 270deg, ${bgColor} 270deg)`,
        backgroundSize: '100px 100px'
      }}
    >
      
      <Grain />
      <div className="pitch" aria-hidden="true">
        <div className="pitch-end" />
        <div className="pitch-end" />
      </div>

      <div className="max-container w-full max-w-6xl mx-auto px-4 relative z-10">
        
        <div className="flex flex-col items-center justify-center mb-5 sm:mb-8 md:mb-8 lg:mb-8 text-center">
            <div className="relative inline-block px-6 py-3.5 sm:px-8 sm:py-5 md:px-10 md:py-5 lg:px-8 lg:py-5">
              <div className={`absolute inset-0 ${isCopa ? 'bg-[#002776]' : 'bg-[#00376b]'} border-4 border-black shadow-[8px_8px_0px_rgba(0,0,0,1)] -rotate-1`} />
              <h2 className="relative z-10 text-[9.5vw] sm:text-4xl md:text-5xl lg:text-4xl font-display uppercase text-white leading-[0.88] tracking-tighter drop-shadow-lg">
                {activeConfig.action_title1}
                <br />
                <span className={`italic font-serif font-light ${isCopa ? 'text-[#ffdf00]' : 'text-brand-neon'} text-[8vw] sm:text-3xl md:text-4xl lg:text-3xl block mt-1.5`}>{activeConfig.action_title2}</span>
              </h2>
            </div>
        </div>

        <div {...cardTap} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5 lg:gap-6 w-full max-w-5xl mx-auto">
          
          <div
            className={`order-2 md:order-1 lg:order-1 md:col-span-1 lg:col-span-1 relative bg-[#1a1a1a] rounded-[1.5rem] md:rounded-[2rem] aspect-[2.8/1] sm:aspect-[2.6/1] md:aspect-video lg:aspect-[16/10] overflow-hidden cursor-pointer border-2 border-white/10 group shadow-2xl transition-all`}
          >
              <a href="/games" aria-label="Games Umademats" className="block w-full h-full">
                <CardClip name="games" label="Games Umademats" />
              </a>
          </div>

          <div
            id="lidera-card"
            className={`order-1 md:order-3 lg:order-3 md:col-span-2 lg:col-span-1 relative bg-brand-dark rounded-[1.5rem] md:rounded-[2rem] aspect-[2.8/1] sm:aspect-[2.6/1] md:aspect-video lg:aspect-[16/10] overflow-hidden cursor-pointer border-2 border-white/10 group shadow-2xl transition-all`}
          >
              <a className="lidera-link" href="/lideraumademats" aria-label="Lidera Umademats"
                onClick={event => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                  event.preventDefault();
                  onNavigate('lidera');
                }} />
              <CardClip name="lidera" label="Lidera Umademats" />
          </div>

          <div
            className={`order-3 md:order-2 lg:order-2 md:col-span-1 lg:col-span-1 relative ${isCopa ? 'bg-[#002776]' : 'bg-brand-purple'} rounded-[1.5rem] md:rounded-[2rem] aspect-[2.8/1] sm:aspect-[2.6/1] md:aspect-[3.5/1] lg:aspect-[16/10] overflow-hidden cursor-pointer group shadow-2xl border-2 border-white/10  transition-all`}
          >
              <a
                href="/jornadabiblica"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Jornada Bíblica (abre em nova aba)"
                className="block w-full h-full focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white"
              >
                <CardClip name="jornada" label="Plano de Leitura — Jornada Bíblica" />
              </a>
          </div>

        </div>
        <SkateReveal />
      </div>

      {/* MODAL DE BLOQUEIO DE ACESSO */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showBlockedModal && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4">
               {/* Backdrop */}
               <motion.div
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  onClick={() => setShowBlockedModal(false)}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm"
               />
               
               {/* Modal Content */}
               <motion.div
                  initial={{ scale: 0.9, opacity: 0 }} 
                  animate={{ scale: 1, opacity: 1 }} 
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="relative bg-[#1a1a1a] border-2 border-white/10 p-8 rounded-3xl w-full max-w-sm text-center shadow-2xl overflow-hidden"
               >
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand-neon via-brand-purple to-brand-neon" />
                  
                  <button
                      onClick={() => setShowBlockedModal(false)}
                      className="absolute top-4 right-4 text-white/30 hover:text-white transition-colors"
                  >
                      <X size={24} />
                  </button>

                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10 shadow-lg">
                      <Lock size={32} className="text-white" />
                  </div>

                  <h3 className="text-2xl font-display uppercase text-white mb-4 leading-none">ACESSO BLOQUEADO</h3>
                  <p className="text-white/60 font-sans text-sm leading-relaxed mb-8">
                      Acesso exclusivo para liderança.<br/>
                      Solicite o acesso para a secretaria da UMADEMATS.
                  </p>

                  <button
                      onClick={() => setShowBlockedModal(false)}
                      className="w-full py-4 bg-white text-black font-bold uppercase rounded-xl hover:bg-gray-200 transition-colors shadow-lg active:scale-95"
                  >
                      Fechar
                  </button>
               </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
};
