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

export const ActionSection: React.FC<ActionSectionProps> = ({ onNavigate, previewConfig, theme = 'default' }) => {
  const { config: storedConfig, loading } = useSiteConfig();
  const activeConfig = previewConfig || (loading ? DEFAULT_SITE_CONFIG : storedConfig);
  const dragProps = activeConfig.ui_allowDrag ? { drag: true, dragConstraints: { top: -20, left: -20, right: 20, bottom: 20 }, whileDrag: { scale: 1.05, cursor: 'grabbing', zIndex: 100 } } : {};

  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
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
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Subtle halftone overlay to add texture to the checkerboard without using images */}
        <div 
          className="absolute inset-0 opacity-[0.05]"
          style={{ 
            backgroundImage: 'radial-gradient(#000 1px, transparent 0)', 
            backgroundSize: '20px 20px' 
          }}
        />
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5 lg:gap-6 w-full max-w-5xl mx-auto">
          
          <motion.div
            onMouseEnter={() => setHoveredCard('games')}
            onMouseLeave={() => setHoveredCard(null)}
            onClick={() => window.open('https://www.umadegames.com.br', '_blank', 'noopener,noreferrer')}
            whileHover={{ scale: 1.02, zIndex: 10 }}
            whileTap={{ scale: 0.98 }}
            className={`order-2 md:order-1 lg:order-1 md:col-span-1 lg:col-span-1 relative bg-[#1a1a1a] rounded-[1.5rem] md:rounded-[2rem] aspect-[2.8/1] sm:aspect-[2.6/1] md:aspect-video lg:aspect-[16/10] overflow-hidden cursor-pointer border-2 border-white/10 ${isCopa ? 'hover:border-[#ffdf00]' : 'hover:border-brand-neon'} group shadow-2xl transition-all`}
            style={{ willChange: 'transform' }}
          >
              <img 
                src="https://res.cloudinary.com/dcmi2z6xp/image/upload/v1776967114/ChatGPT_Image_23_de_abr._de_2026_13_57_03_wltyjr.png" 
                alt="Games Umademats"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
              <span aria-hidden="true" className="action-label">Games Umademats</span>
          </motion.div>

          <motion.div
            onMouseEnter={() => setHoveredCard('lidera')}
            onMouseLeave={() => setHoveredCard(null)}
            onClick={() => onNavigate('lidera')}
            whileHover={{ scale: 1.02, zIndex: 10 }}
            whileTap={{ scale: 0.98 }}
            className={`order-3 md:order-2 lg:order-2 md:col-span-1 lg:col-span-1 relative bg-brand-dark rounded-[1.5rem] md:rounded-[2rem] aspect-[2.8/1] sm:aspect-[2.6/1] md:aspect-video lg:aspect-[16/10] overflow-hidden cursor-pointer border-2 border-white/10 ${isCopa ? 'hover:border-[#ffdf00]' : 'hover:border-brand-green'} group shadow-2xl transition-all`}
            style={{ willChange: 'transform' }}
          >
              <img 
                src="https://res.cloudinary.com/dcmi2z6xp/image/upload/v1776967114/ChatGPT_Image_23_de_abr._de_2026_13_57_10_py3coi.png" 
                alt="Lidera Umademats"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
              <span aria-hidden="true" className="action-label">Lidera Umademats</span>
          </motion.div>

          <motion.div
            id="reading-card"
            onMouseEnter={() => setHoveredCard('devocional')}
            onMouseLeave={() => setHoveredCard(null)}
            onClick={() => onNavigate('bible')}
            whileHover={{ scale: 1.02, zIndex: 10 }}
            whileTap={{ scale: 0.98 }}
            className={`order-1 md:order-3 lg:order-3 md:col-span-2 lg:col-span-1 relative ${isCopa ? 'bg-[#002776]' : 'bg-brand-purple'} rounded-[1.5rem] md:rounded-[2rem] aspect-[2.8/1] sm:aspect-[2.6/1] md:aspect-[3.5/1] lg:aspect-[16/10] overflow-hidden cursor-pointer group shadow-2xl border-2 border-white/10 ${isCopa ? 'hover:border-[#ffdf00]' : 'hover:border-brand-neon'} transition-all`}
            style={{ willChange: 'transform' }}
          >
              <img 
                src="https://res.cloudinary.com/dcmi2z6xp/image/upload/v1776967114/ChatGPT_Image_23_de_abr._de_2026_13_56_52_jr56qo.png" 
                alt="Plano de Leitura"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
              <span aria-hidden="true" className="action-label">Plano de Leitura</span>
          </motion.div>

        </div>
        <Declaration />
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
