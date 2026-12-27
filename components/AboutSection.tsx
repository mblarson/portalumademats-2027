
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Zap, User, MousePointer2, X, Instagram, ExternalLink } from 'lucide-react';
import { useSiteConfig, DEFAULT_SITE_CONFIG, SiteConfig } from '../hooks/useSiteConfig';

interface LeaderCardProps {
  role: string;
  name: string;
  image?: string;
  color: string; // Cor de destaque do card
  rotate: string; // Rotação leve para dar "messy look" de HQ
  className?: string; // Classe extra para o container (ex: col-span)
  imageAspect?: string; // Aspect ratio da imagem
  objectPosition?: string; // Posição da imagem (object-top, object-center, etc)
  onClick?: () => void; // Função de clique opcional
  showHighlight?: boolean; // Se deve mostrar o sticker de destaque
  enableDrag?: boolean; // Nova prop para drag
}

const LeaderCard: React.FC<LeaderCardProps> = ({ 
  role, 
  name, 
  image, 
  color, 
  rotate, 
  className = "", 
  imageAspect = "aspect-[4/5]",
  objectPosition = "object-center",
  onClick,
  showHighlight = false,
  enableDrag = false
}) => {
  const dragProps = enableDrag ? { drag: true as const, dragConstraints: { top: -20, left: -20, right: 20, bottom: 20 }, whileDrag: { scale: 1.05, zIndex: 100, cursor: 'grabbing' } } : {};
  return (
    <motion.div
      {...dragProps}
      onClick={onClick}
      className={`
          relative group rounded-[1.5rem] md:rounded-[2.5rem] p-3 md:p-4 lg:p-3 flex flex-col items-center text-center transition-all duration-300 ${rotate} ${className}
          ${onClick ? 'cursor-pointer' : ''}
          hover:scale-105 hover:rotate-0
          ${showHighlight 
              ? 'bg-white border-4 border-brand-neon shadow-[0_0_30px_rgba(204,255,0,0.5)] hover:shadow-[0_0_50px_rgba(204,255,0,0.8)]' 
              : 'bg-white border-[3px] md:border-4 lg:border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]'
          }
      `}
    >
      {/* Decorative Tape/Sticker */}
      <div className={`absolute -top-3 left-1/2 -translate-x-1/2 w-20 md:w-24 lg:w-16 h-5 md:h-6 lg:h-4 ${color} border-2 border-black rotate-[-2deg] opacity-100 z-20`} />

      {/* Image Container */}
      <div className={`relative w-full ${imageAspect} rounded-[1.2rem] md:rounded-[2rem] lg:rounded-[1.5rem] overflow-hidden border-2 border-black mb-3 md:mb-4 lg:mb-2 bg-gray-100`}>
        {image ? (
          <img 
              src={image} 
              alt={name} 
              className={`w-full h-full object-cover ${objectPosition} transition-transform duration-500 group-hover:scale-110`}
              loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200">
               <User size={64} className="text-gray-400" />
          </div>
        )}
        
        {/* Halftone Overlay Effect on Image */}
        <div className="absolute inset-0 bg-[radial-gradient(circle,black_1px,transparent_1px)] bg-[size:10px_10px] opacity-10 pointer-events-none" />
      </div>

      {/* Content */}
      <div className="w-full flex flex-col items-center gap-1 z-10 pb-1 md:pb-2">
        <span className={`inline-block px-2 py-0.5 md:px-3 md:py-1 rounded-full ${color} border border-black text-[8px] md:text-xs font-bold font-sans uppercase tracking-widest shadow-[2px_2px_0px_rgba(0,0,0,1)] whitespace-nowrap`}>
          {role}
        </span>
        <h3 className="text-base md:text-2xl lg:text-xl font-display uppercase text-black leading-none mt-1 md:mt-2 drop-shadow-sm">
          {name}
        </h3>
      </div>

      {/* Sticker de Destaque (Se ativado) - Posicionado na quina inferior direita, levemente para fora para não cobrir o nome */}
      {showHighlight && (
         <div className="absolute -bottom-3 -right-2 md:-bottom-5 md:-right-4 z-40 animate-bounce cursor-pointer pointer-events-none">
             <div className="bg-brand-neon border-2 border-black px-2 py-1 md:px-3 md:py-1.5 shadow-[3px_3px_0px_rgba(0,0,0,1)] -rotate-12 flex flex-col items-center justify-center hover:scale-110 transition-transform pointer-events-auto">
                  <div className="flex items-center gap-1">
                      <MousePointer2 size={14} className="fill-black text-black" />
                      <span className="font-fun text-[10px] md:text-xs text-black leading-none uppercase">CLIQUE AQUI</span>
                  </div>
                  <span className="font-sans text-[8px] font-bold text-black leading-none uppercase tracking-tighter">Para conhecê-los</span>
             </div>
         </div>
      )}
    </motion.div>
  );
};

interface AboutSectionProps {
  previewConfig?: SiteConfig;
  theme?: 'default' | 'copa';
}

export const AboutSection: React.FC<AboutSectionProps> = ({ previewConfig, theme = 'default' }) => {
  const { config: storedConfig, loading } = useSiteConfig();
  const activeConfig = previewConfig || (loading ? DEFAULT_SITE_CONFIG : storedConfig);

  const [showLeadersModal, setShowLeadersModal] = useState(false);

  const handleInstagramRedirect = (url: string) => {
    window.open(url, '_blank');
    setShowLeadersModal(false);
  };

  const isCopa = theme === 'copa';
  const titleWords = activeConfig.about_title.trim().split(/\s+/);
  const bgColorClass = isCopa ? 'bg-[#0a3118]' : 'bg-[#0a0a2a]';
  const halftoneColor = isCopa ? '#05180c' : '#1e1b4b';

  return (
    <section id="about-section" className={`relative w-full min-h-[100dvh] ${bgColorClass} pt-24 pb-24 lg:pt-14 lg:pb-16 overflow-hidden z-20`}>
      
      {/* CSS Styles Localizados */}
      <style>{`
        .bg-halftone-blue {
            background-image: radial-gradient(${halftoneColor} 2px, transparent 2px);
            background-size: 30px 30px;
        }
        @keyframes float-mini {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
        }
      `}</style>

      <svg className="about-wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path fill="var(--lime)" d="M0 0H1440V78Q1260 146 1080 91T720 66T360 83T0 74Z" />
        <path fill="#a78bfa" d="M0 0H1440V66Q1260 128 1080 77T720 60T360 72T0 62Z" />
        <path fill="#070714" d="M0 0H1440V48Q1260 107 1080 63T720 46T360 57T0 44Z" />
      </svg>
      {/* Background Patterns */}
      <div className="absolute inset-0 bg-halftone-blue opacity-20 pointer-events-none" />
      
      <div className="max-container max-w-7xl mx-auto px-4 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col items-center mb-8 md:mb-12 lg:mb-6 relative">
             {/* Decorative Background for Title */}
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[150%] bg-white/5 blur-3xl rounded-full z-0" />
             
             <div className="relative z-10">
                <h2 className="text-[15vw] md:text-7xl lg:text-5xl font-fun text-white text-center leading-[0.8] drop-shadow-[5px_5px_0px_#000] tracking-wide select-none">
                    <span>{titleWords.slice(0, -1).join(' ')}</span>{' '}
                    <span>{titleWords.slice(-1)}</span>
                </h2>
                
                {/* Decorative Elements around Title */}
                <div className={`absolute -top-4 -right-4 md:-right-12 ${isCopa ? 'text-[#ffdf00]' : 'text-brand-pink'}`}>
                    <Zap size={40} className="md:w-16 md:h-16 fill-current" />
                </div>
                <div className={`absolute -bottom-2 -left-2 md:-left-12 ${isCopa ? 'text-[#002776]' : 'text-brand-purple'}`}>
                    <Star size={30} className="md:w-12 md:h-12 fill-current" />
                </div>
             </div>

             <p className="mt-6 text-white/70 font-sans text-sm md:text-lg max-w-2xl text-center uppercase tracking-wider font-bold">
                Conheça quem faz a obra acontecer
             </p>
        </div>

        {/* IEADMS Banner Image & Text */}
        <div className="w-full flex flex-col items-center mb-10 md:mb-16 lg:mb-6">
            <motion.div



                className="w-full md:max-w-4xl lg:max-w-2xl aspect-[1200/490] rounded-[1rem] md:rounded-[2rem] lg:rounded-[1.5rem] overflow-hidden border-[3px] md:border-4 lg:border-2 border-black shadow-[4px_4px_0_0_rgba(0,0,0,1)] md:shadow-[8px_8px_0_0_rgba(0,0,0,1)] bg-white relative z-10"
            >
                <img 
                    src={activeConfig.about_bannerUrl && activeConfig.about_bannerUrl !== DEFAULT_SITE_CONFIG.about_bannerUrl
                      ? activeConfig.about_bannerUrl : '/quem-somos/igreja.webp'}
                    onError={({ currentTarget }) => {
                      if (currentTarget.getAttribute('src') !== '/quem-somos/igreja.webp') currentTarget.src = '/quem-somos/igreja.webp';
                    }}
                    alt="Igreja IEADMS – Aqui Jesus Reina"
                    className="w-full h-full object-contain"
                    loading="lazy"
                />
            </motion.div>

            <motion.p 




              className="mt-6 text-white text-center font-sans text-sm md:text-lg lg:text-base font-medium max-w-4xl lg:max-w-3xl mx-auto leading-relaxed tracking-wide opacity-90 drop-shadow-md"
            >
              {activeConfig.about_text}
            </motion.p>
        </div>

        {/* Cards Grid - Adicionado ID para navegação */}
        <div id="leaders-grid" className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-10 lg:gap-4 px-2 md:px-0 max-w-5xl lg:max-w-4xl mx-auto">
            
            {/* Card 1 */}
            <LeaderCard 
                role="Presidentes IEADMS"
                name="Pr. Eliel e Jane"
                image="/quem-somos/elieljane.webp"
                color={isCopa ? "bg-[#ffdf00] text-[#002776] hover:border-[#ffdf00]" : "bg-brand-neon text-black"}
                rotate="rotate-[-2deg]"
                imageAspect="aspect-[4/5]"
                enableDrag={false}
            />

            {/* Card 2 */}
            <LeaderCard 
                role="Presidentes Executivos"
                name="Pr. Felipe e Hyanna"
                image="/quem-somos/felipehyanna.webp"
                color={isCopa ? "bg-[#ffdf00] text-[#002776] hover:border-[#ffdf00]" : "bg-brand-neon text-black"}
                rotate="rotate-[2deg]"
                imageAspect="aspect-[4/5]"
                enableDrag={false}
            />

            {/* Card 3 - Full Width on Mobile with 16:9 Image */}
            <LeaderCard 
                role="Líderes UMADEMATS"
                name="Pr. Joelson e Mariana"
                image="/quem-somos/IMG_0043.webp"
                color={isCopa ? "bg-[#002776] text-white hover:border-[#ffdf00]" : "bg-brand-purple text-white"}
                rotate="rotate-[-1deg]"
                className="col-span-2 md:col-span-1"
                imageAspect="aspect-[16/9] md:aspect-[4/5]"
                objectPosition="object-[center_30%]"
                enableDrag={false}
                
                // --- NOVAS PROPS PARA INTERATIVIDADE ---
                onClick={() => setShowLeadersModal(true)}
                showHighlight={true}
            />

        </div>
      </div>

      {/* --- MODAL DE SELEÇÃO DE INSTAGRAM --- */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showLeadersModal && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4">
               {/* Backdrop */}
               <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowLeadersModal(false)}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm"
               />
               
               {/* Modal Content */}
               <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="relative bg-[#1a1a1a] border-4 border-brand-purple p-6 md:p-8 rounded-3xl w-full max-w-sm shadow-[0_0_50px_rgba(91,33,182,0.5)] overflow-hidden"
               >
                  <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-neon via-brand-purple to-brand-neon" />

                  <button 
                    onClick={() => setShowLeadersModal(false)}
                    className="absolute top-4 right-4 text-white/50 hover:text-white hover:rotate-90 transition-all"
                  >
                    <X size={24} />
                  </button>

                  <div className="flex flex-col items-center mb-8">
                     <div className="w-16 h-16 bg-brand-purple rounded-full flex items-center justify-center mb-4 border-2 border-white shadow-lg animate-pulse">
                        <Instagram size={32} className="text-white" />
                     </div>
                     <h3 className="text-2xl font-display uppercase text-white text-center leading-none">
                        Quem você quer conhecer?
                     </h3>
                     <p className="text-white/50 text-xs mt-2 uppercase tracking-wide">Selecione um perfil para visitar</p>
                  </div>

                  <div className="flex flex-col gap-4">
                    {/* Option 1: Joelson */}
                    <button
                      onClick={() => handleInstagramRedirect('https://www.instagram.com/joelsonsilva_santos/')}
                      className="group w-full py-4 px-4 rounded-2xl bg-[#1a1a1a] border-2 border-white/10 hover:border-brand-neon hover:bg-brand-neon/10 transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-brand-neon flex items-center justify-center text-white group-hover:text-black font-bold transition-colors">
                           <User size={20} />
                         </div>
                         <div className="flex flex-col items-start">
                            <span className="text-white font-bold uppercase tracking-wide group-hover:text-brand-neon transition-colors">Pr. Joelson</span>
                            <span className="text-white/40 text-[10px]">@joelsonsilva_santos</span>
                         </div>
                      </div>
                      <ExternalLink size={18} className="text-white/30 group-hover:text-brand-neon" />
                    </button>

                    {/* Option 2: Mariana */}
                    <button
                      onClick={() => handleInstagramRedirect('https://www.instagram.com/marianalima_rb/')}
                      className="group w-full py-4 px-4 rounded-2xl bg-[#1a1a1a] border-2 border-white/10 hover:border-brand-pink hover:bg-brand-pink/10 transition-all flex items-center justify-between"
                    >
                       <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-brand-pink flex items-center justify-center text-white font-bold transition-colors">
                           <User size={20} />
                         </div>
                         <div className="flex flex-col items-start">
                            <span className="text-white font-bold uppercase tracking-wide group-hover:text-brand-pink transition-colors">Mariana</span>
                            <span className="text-white/40 text-[10px]">@marianalima_rb</span>
                         </div>
                      </div>
                      <ExternalLink size={18} className="text-white/30 group-hover:text-brand-pink" />
                    </button>
                  </div>
               </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

    </section>
  );
};
