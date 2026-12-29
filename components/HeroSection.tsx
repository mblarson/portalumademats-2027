import { portalPlayback } from '../lib/portalPlayback';
import { prepareMobileCover } from '../lib/mobileCover';

import { useInstallPortal } from './InstallPortal';
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Instagram, Church, Gamepad2, Calendar, Users, Book, Menu, X, ArrowRight, GraduationCap, Music, Camera, ExternalLink } from 'lucide-react';
import { useSiteConfig, DEFAULT_SITE_CONFIG, SiteConfig } from '../hooks/useSiteConfig';
import { PageType } from '../App';
import { supabase } from '../lib/supabaseClient';
import { HeroSlide } from '../types';
import { getDirectDriveUrl, isVideoUrl } from '../lib/heroUtils';

interface HeroVideoProps {
  desktopUrl: string;
  mobileUrl?: string;
  useMobileImage?: boolean;
  altTitle?: string;
  isActive: boolean;
}

const HeroVideoBackground: React.FC<HeroVideoProps> = ({
  desktopUrl,
  mobileUrl,
  useMobileImage,
  altTitle,
  isActive
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const videoSrc = useMobileImage && isMobile && mobileUrl ? getDirectDriveUrl(mobileUrl) : getDirectDriveUrl(desktopUrl);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      video.currentTime = 0;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    } else {
      video.pause();
      video.currentTime = 0;
    }

    return () => {
      if (video) {
        video.pause();
        try {
          video.currentTime = 0;
        } catch (e) {}
      }
    };
  }, [isActive, videoSrc]);

  return (
    <video
      ref={videoRef}
      key={videoSrc}
      src={videoSrc}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-label={altTitle}
      className="w-full h-full object-cover pointer-events-none"
      onLoadedMetadata={() => {
        if (videoRef.current && isActive) {
          videoRef.current.currentTime = 0;
          videoRef.current.play().catch(() => {});
        }
      }}
    />
  );
};


interface HeroSectionProps {
  previewConfig?: SiteConfig; 
  onNavigate: (page: PageType) => void;
  onDimensionsDetected?: (width: number, height: number) => void;
  theme?: 'default' | 'copa';
  initialSlides?: HeroSlide[];
}

const DOCK_RATIO = .67;

function HeroName() {
  const [name, setName] = useState('UMADEMATS');
  useEffect(() => {
    const timer = window.setInterval(() => setName(current => current === 'UMADEMATS' ? 'IEADMS' : 'UMADEMATS'), 1500);
    return () => window.clearInterval(timer);
  }, []);
  return <strong key={name} className="name-in">{name}</strong>;
}

function useVideoDock(enabled: boolean) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    if (!enabled) return;
    const hero = document.querySelector<HTMLElement>('.landing .cover');
    const card = document.querySelector<HTMLElement>('#lidera-card');
    const section = card?.closest<HTMLElement>('#action-section');
    if (!hero || !card || !section) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    // Cache the pinned geometry. Scrolling never reads the card's layout.
    const native = CSS.supports('animation-timeline: scroll(root block)') &&
      CSS.supports('animation-range: 0px 100px');
    let frame = 0, distance = 1, previous = -1, left = 0, top = 0;
    let scale = 1, cropX = 0, cropY = 0;
    const draw = () => {
      frame = 0;
      if (motion.matches) return;
      const progress = Math.min(1, Math.max(0, window.scrollY / distance));
      if (progress === previous) return;
      previous = progress;
      card.classList.toggle('show-artwork', progress >= .999);
      hero.classList.toggle('intro-ended', progress > .41);
      if (native) return;
      // Fallback for browsers without scroll timelines.
      const t = 1 - (1 - progress) ** 2;
      const x = left * (t - 1) - cropX * scale * t;
      const y = top * (t - 1) - cropY * scale * t;
      const style = card.style;
      style.setProperty('--video-transform', 'translate3d('+x+'px,'+y+'px,0) scale('+(1+(scale-1)*t)+')');
      style.setProperty('--video-crop', 'inset('+cropY*t+'px '+cropX*t+'px '+cropY*1.5*t+'px round '+18*t/scale+'px)');
      section.style.setProperty('--cards-in', String(Math.min(1, Math.max(0, (progress-.3)/.7))));
      section.style.setProperty('--dock-y', top*(t-1)+'px');
      section.style.setProperty('--dock-title', String(Math.max(0, Math.min(1, progress*4-2.1))));
      style.setProperty('--dock-label', String(Math.max(0, progress*6-5)));
      hero.style.setProperty('--intro', String(Math.max(0, 1-progress*3)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const measure = () => {
      if (motion.matches) return;
      const start = hero.getBoundingClientRect();
      const end = card.getBoundingClientRect();
      const pinned = section.getBoundingClientRect();
      top = end.top - pinned.top;
      left = end.left - start.left;
      distance = start.height * DOCK_RATIO;
      scale = Math.max(end.width/start.width, end.height/start.height);
      cropX = Math.max(0, (start.width-end.width/scale)/2);
      cropY = Math.max(0, (start.height-end.height/scale)*.4);
      section.style.setProperty('--origin-y', -top+'px');
      card.style.setProperty('--origin-x', -left+'px');
      card.style.setProperty('--final-transform', 'translate3d('+(-cropX*scale)+'px,'+(-cropY*scale)+'px,0) scale('+scale+')');
      card.style.setProperty('--final-crop', 'inset('+cropY+'px '+cropX+'px '+cropY*1.5+'px round '+18/scale+'px)');
      previous = -1;
      draw();
    };
    const configure = () => {
      setTarget(motion.matches ? hero : card);
      section.classList.toggle('video-dock', !motion.matches);
      section.parentElement?.classList.toggle('pinned-actions', !motion.matches);
      hero.classList.toggle('video-origin', !motion.matches);
      measure();
    };
    hero.style.setProperty('--dock-length', DOCK_RATIO * 100 + 'dvh');
    section.parentElement?.style.setProperty('--dock-length', DOCK_RATIO * 100 + 'dvh');
    configure();
    const observer = new ResizeObserver(measure);
    [hero, card, section].forEach(el => observer.observe(el));
    window.addEventListener('scroll', schedule, {passive:true});
    motion.addEventListener('change', configure);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      motion.removeEventListener('change', configure);
      cancelAnimationFrame(frame);
      card.classList.remove('show-artwork');
      section.classList.remove('video-dock');
      section.parentElement?.classList.remove('pinned-actions');
      hero.classList.remove('intro-ended');
      hero.style.removeProperty('--dock-length');
      hero.classList.remove('video-origin');
    };
  }, [enabled]);
  return enabled ? target : null;
}

function MobileCoverVideo({ target }: { target: HTMLElement }) {
  React.useLayoutEffect(() => {
    const video = prepareMobileCover();
    target.appendChild(video);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = window.scrollY < window.innerHeight;
    const playback = portalPlayback(video, 'congresso');
    let retried = false;
    const sync = () => {
      if (!visible || document.hidden || motion.matches || target.classList.contains('show-artwork')) {
        playback.pause();
        return;
      }
      if (!video.src) prepareMobileCover();
      playback.play();
    };
    const retry = () => {
      if (retried || !video.src) return;
      retried = true;
      playback.pause();
      video.load();
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    const state = new MutationObserver(sync);
    state.observe(target, {attributes:true, attributeFilter:['class']});
    video.addEventListener('error', retry);
    motion.addEventListener('change', sync);
    window.addEventListener('pageshow', sync);
    document.addEventListener('visibilitychange', sync);
    if (video.error) retry();
    else sync();
    return () => {
      observer.disconnect();
      state.disconnect();
      video.removeEventListener('error', retry);
      motion.removeEventListener('change', sync);
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('visibilitychange', sync);
      playback.pause();
      video.remove();
    };
  }, [target]);
  return null;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ previewConfig, onNavigate, onDimensionsDetected, theme = 'default', initialSlides }) => {
  const { config: storedConfig, loading: configLoading } = useSiteConfig();
  const activeConfig = previewConfig || (configLoading ? DEFAULT_SITE_CONFIG : storedConfig);
  const dragProps = activeConfig.ui_allowDrag ? { drag: true, dragConstraints: { top: -50, left: -50, right: 50, bottom: 50 }, dragElastic: 0.1 } : {};
  const dragFreeProps = activeConfig.ui_allowDrag ? { drag: true, dragConstraints: { top: -200, left: -200, right: 200, bottom: 200 }, whileDrag: { scale: 1.1, cursor: 'grabbing', zIndex: 100 } } : {};
  const [mobileCover, setMobileCover] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
  );
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 767px)');
    const update = () => setMobileCover(screen.matches);
    update();
    screen.addEventListener('change', update);
    return () => screen.removeEventListener('change', update);
  }, []);
  const dock = useVideoDock(mobileCover);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMockSlidesList = (list?: HeroSlide[]): boolean => {
    if (!list || list.length === 0) return false;
    return list.some(s => s.id === '1' && s.title === 'FOTOS DO CONGRESSO') ||
           (list.length === 5 && list.every(s => !s.url_base64 && !s.url_base64_horizontal && !s.image_desktop_url));
  };

  const normalizeSlides = (rawSlides: any[]): HeroSlide[] => {
    return rawSlides.map((s: any) => ({
      ...s,
      url_base64: s.url_base64 || s.redirect_url || s.image_desktop_url || '',
      url_base64_horizontal: s.url_base64_horizontal || '',
      image_desktop_url: s.url_base64_horizontal || s.url_base64 || s.image_desktop_url || s.redirect_url || '',
    }));
  };

  const [configuredSlides, setSlides] = useState<HeroSlide[]>(() => {
    if (initialSlides && initialSlides.length > 0 && !isMockSlidesList(initialSlides)) {
      return normalizeSlides(initialSlides);
    }
    return [];
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const installPortal = useInstallPortal(isMenuOpen);
  useEffect(() => {
    if (!mobileCover || !isMenuOpen) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [mobileCover, isMenuOpen]);
  const [showPhotosInfoModal, setShowPhotosInfoModal] = useState(false);
  const [loading, setLoading] = useState(!initialSlides || initialSlides.length === 0 || isMockSlidesList(initialSlides));

  const isCopa = theme === 'copa';
  const accentColor = isCopa ? '#ffdf00' : activeConfig.hero_accentColor;
  const secondaryColor = isCopa ? '#002776' : activeConfig.hero_secondaryColor;

  // Detecção de Dimensões
  const lastDimensions = useRef({ width: 0, height: 0 });
  useEffect(() => {
    if (!onDimensionsDetected) return;

    const detect = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        if (Math.round(lastDimensions.current.width) !== Math.round(width) || Math.round(lastDimensions.current.height) !== Math.round(height)) {
          lastDimensions.current = { width, height };
          onDimensionsDetected(width, height);
        }
      }
    };
    
    detect();
    window.addEventListener('resize', detect);
    const observer = new ResizeObserver(detect);
    if (containerRef.current) observer.observe(containerRef.current);
    
    return () => {
      window.removeEventListener('resize', detect);
      observer.disconnect();
    };
  }, [onDimensionsDetected]);

  // Sincronização caso initialSlides receba dados reais do Supabase via prop
  useEffect(() => {
    if (initialSlides && initialSlides.length > 0 && !isMockSlidesList(initialSlides)) {
      console.log('[HeroSection] Recebidos slides reais via initialSlides prop:', initialSlides.length);
      setSlides(normalizeSlides(initialSlides));
      setLoading(false);
    }
  }, [initialSlides]);

  // Busca Slides diretamente do Supabase apenas como fallback de contingência se não houver dados pré-carregados
  useEffect(() => {
    // Quando há slides fornecidos pela prévia, não repete a consulta.
    if (initialSlides && initialSlides.length > 0 && !isMockSlidesList(initialSlides)) {
      return;
    }

    let isMounted = true;

    const fetchSlides = async () => {
      try {
        console.log('[HeroSection] Buscando slides ativos diretamente do Supabase...');
        const { data, error } = await supabase
          .from('hero_slides')
          .select('*')
          .eq('is_active', true)
          .order('order', { ascending: true });
        
        if (error) {
          console.error('[HeroSection] Erro retornado pelo Supabase:', error);
          // Em caso de erro, NUNCA sobrepomos dados reais do Admin com mock
          return;
        }

        console.log('[HeroSection] Retorno do banco de dados (hero_slides):', data?.length ?? 0, 'slides encontrados');

        if (!isMounted) return;

        if (data && data.length > 0) {
          // PRIORIDADE 1: Se o banco possui slides cadastrados pelo Admin, atualiza imediatamente e ignora qualquer mock
          const normalized = normalizeSlides(data);
          setSlides(normalized);
          setLoading(false);
        } else if (Array.isArray(data) && data.length === 0) {
          // PRIORIDADE 2: APENAS se o banco explicitamente retornar um array vazio (nenhum slide cadastrado)
          console.log('[HeroSection] Nenhum slide cadastrado no banco. Aplicando slides estáticos de contingência.');
          setSlides([
            { id: '1', title: 'FOTOS DO CONGRESSO', subtitle: 'CLIQUE AQUI', link: 'https://drive.google.com/drive/folders/1-ii9LgbBjl57vvVWYob2qZxrw0sBqMLa?usp=sharing', url_base64: '', url_base64_horizontal: '', image_desktop_url: '', image_mobile_url: '', use_mobile_image: false, order: 0, is_active: true },
            { id: '2', title: 'UMADE', subtitle: 'MATS', link: '', url_base64: '', url_base64_horizontal: '', image_desktop_url: '', image_mobile_url: '', use_mobile_image: false, order: 1, is_active: true },
            { id: '3', title: 'LIDERA', subtitle: 'UMADEMATS', link: '/lidera', url_base64: '', url_base64_horizontal: '', image_desktop_url: '', image_mobile_url: '', use_mobile_image: false, order: 2, is_active: true },
            { id: '4', title: 'JOGUE AGORA', subtitle: '"AS AVENTURAS DE PENTECA"', link: '', url_base64: '', url_base64_horizontal: '', image_desktop_url: '', image_mobile_url: '', use_mobile_image: false, order: 3, is_active: true },
            { id: '5', title: 'LEIA A BÍBLIA', subtitle: 'JUNTO COM A UMADEMATS', link: '/bible', url_base64: '', url_base64_horizontal: '', image_desktop_url: '', image_mobile_url: '', use_mobile_image: false, order: 4, is_active: true },
          ]);
          setLoading(false);
        }
      } catch (e) {
        console.error('[HeroSection] Exceção durante a requisição de slides:', e);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSlides();

    return () => {
      isMounted = false;
    };
  }, []);

  // A single published photo still gets a desktop carousel. A full CMS
  // sequence always takes precedence. Keep the mobile video independent.
  const slides = React.useMemo(() => {
    if (mobileCover || previewConfig || initialSlides || configuredSlides.length > 1 ||
        (loading && !configuredSlides.length)) return configuredSlides;
    const photos = configuredSlides.length ? [2, 3] : [1, 2, 3];
    return [...configuredSlides, ...photos.map((n): HeroSlide => ({
      id: 'encontro-' + n, title: '', subtitle: '', link: '',
      image_desktop_url: '/encontro-' + n + '.webp', image_mobile_url: '',
      use_mobile_image: false, order: n, is_active: true,
    }))];
  }, [mobileCover, previewConfig, initialSlides, configuredSlides, loading]);

  // Timer do Slider
  useEffect(() => {
    if (slides.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5000); // Exacto 5 segundos por slide
    
    return () => clearInterval(interval);
  }, [slides.length]); // Removido currentIndex para não reiniciar o timer atoa

  useEffect(() => {
    if (!mobileCover) return;
    const nav = containerRef.current?.querySelector('nav');
    let previous = Math.max(0, window.scrollY);
    const onScroll = () => {
      const current = Math.max(0, window.scrollY);
      if (Math.abs(current - previous) < 10 && current > 0) return;
      nav?.classList.toggle('nav-away', !isMenuOpen && current > 50 && current > previous);
      previous = current;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      nav?.classList.remove('nav-away');
    };
  }, [mobileCover, isMenuOpen]);

  const scrollToSection = (id: string) => {
    setIsMenuOpen(false);
    const element = document.getElementById(id);
    if (id === 'action-section' && element?.parentElement?.classList.contains('pinned-actions')) {
      const hero = containerRef.current!;
      window.scrollTo({top: window.scrollY + hero.getBoundingClientRect().top + hero.offsetHeight * DOCK_RATIO + 1, behavior: 'smooth'});
      return;
    }
    if (element) element.scrollIntoView({ behavior: 'smooth', block: id === 'action-section' ? 'start' : 'center' });
  };

  const menuItems = [
    { label: activeConfig.hero_button2, icon: Gamepad2, action: () => scrollToSection('action-section') },
    { label: "LEIA A BÍBLIA", icon: Book, action: () => onNavigate('bible') },
    { label: "LIDERA UMADEMATS", icon: GraduationCap, action: () => onNavigate('lidera') },
    { label: activeConfig.hero_button3, icon: Users, action: () => scrollToSection('leaders-grid') },
  ];

  const slideVariants = {
    enter: { x: "100%", opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: "-100%", opacity: 0 }
  };

  const handleDragEndContent = (e: any, info: any) => {
    const swipeThreshold = 50;
    if (info.offset.x < -swipeThreshold) {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    } else if (info.offset.x > swipeThreshold) {
      setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
    }
  };

  const [isDraggingSlider, setIsDraggingSlider] = useState(false);

  const handleSlideClick = (slide: HeroSlide) => {
      if (isDraggingSlider) return;

      // Prioridade 1: Novo campo redirect_url (clique no slide inteiro)
      if (slide.redirect_url) {
        if (slide.redirect_url.startsWith('/')) {
          onNavigate(slide.redirect_url.substring(1) as PageType);
        } else {
          window.open(slide.redirect_url, '_blank');
        }
        return;
      }

      // Prioridade 2: Fallback para o comportamento original (baseado no link do botão)
      if (slide.link === '/lidera') onNavigate('lidera');
      else if (slide.link === '/bible') onNavigate('bible');
      else if (slide.link.includes('drive.google.com')) {
        setShowPhotosInfoModal(true);
        setTimeout(() => {
          setShowPhotosInfoModal(false);
          window.open(slide.link, '_blank');
        }, 3000);
      } else if (slide.link) {
        window.open(slide.link, '_blank');
      }
  };

  const currentSlide = slides[currentIndex < slides.length ? currentIndex : 0];

  return (
    <section ref={containerRef} className="cover relative w-full min-h-[100dvh] overflow-hidden bg-black">
      {/* O fundo preto padrão (bg-black) serve como base neutra e elegante antes do primeiro slide correto renderizar */}


      {mobileCover && dock && <MobileCoverVideo target={dock} />}
      {/* Nav Menu renderizado imediatamente */}
      <motion.nav className="hero-nav-menu absolute top-[12%] md:top-[10%] lg:top-[90px] left-1/2 -translate-x-1/2 w-[85%] max-w-md z-[110]">
        <button aria-label="Menu" aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(true)} className="w-full rounded-full px-5 py-2 md:px-5 md:py-2.5 lg:py-2 flex items-center justify-between border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)] relative overflow-hidden group transition-transform active:scale-95" style={{ backgroundColor: '#EA7100' }}>
             <div className="flex items-center gap-2 z-10"><img className="menu-logo" src="/umademats.svg" alt="Umademats" /></div>
             <div className="z-10 w-8 h-8 md:w-8 md:h-8 flex items-center justify-center rounded-full group-hover:bg-black/10"><Menu className="text-black w-5 h-5 md:w-5 md:h-5" strokeWidth={2.5} /></div>
        </button>
      </motion.nav>

      {/* Marquee Superior - RENDERIZADO IMEDIATAMENTE */}
      <div className="ticker absolute top-0 left-0 right-0 z-[100] border-b-2 md:border-b-4 border-black py-2 md:py-2.5 lg:py-1.5 shadow-lg" style={{ backgroundColor: accentColor }}>
         <motion.div className="flex whitespace-nowrap font-montserrat font-normal text-lg md:text-2xl lg:text-lg text-black uppercase tracking-wide" animate={{ x: ["-50%", "0%"] }} transition={{ repeat: Infinity, duration: 25, ease: "linear" }} style={{ willChange: 'transform' }}>
            {[...Array(currentSlide && !currentSlide.title?.trim() ? 9 : 10)].map((_, i) => (
              <span key={i} className="mx-4 md:mx-6 flex items-center gap-4">UMADEMATS 2027 - IEADMS</span>
            ))}
         </motion.div>
      </div>

      {/* Mascot - RENDERIZADO IMEDIATAMENTE */}
      <div className="mascot absolute top-0 right-[5%] md:right-[10%] z-[115] pointer-events-none flex flex-col items-center">
        <div className="w-[2px] h-[150px] lg:h-[120px] bg-white/20" />
        <motion.img src="https://raw.githubusercontent.com/mblarson/imagens/main/mascotearanha.png" className="w-44 md:w-72 lg:w-44 object-contain pointer-events-auto cursor-grab active:cursor-grabbing" animate={{ y: [-8, 8, -8] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} style={{ willChange: 'transform' }} {...dragFreeProps} />
      </div>

      {/* Container fix: always render the section to prevent layout jumping */}
      {!currentSlide && !mobileCover && <img src="/congresso-mobile.webp" alt="" className="absolute inset-0 w-full h-full object-cover" />}
      {!currentSlide?.title?.trim() && (
        <h1 className="cover-title">
          <span>Nós{mobileCover ? <br /> : " "}somos da<br /><HeroName /></span>
        </h1>
      )}
      {currentSlide && (
        <>
          <style>{`
            @media (min-width: 768px) {
              .hero-main-title { font-size: clamp(3rem, calc(6vw * ${activeConfig.hero_desktopFontSizeFactor}), 7rem) !important; }
              .hero-secondary-title { font-size: clamp(2.5rem, calc(4vw * ${activeConfig.hero_desktopFontSizeFactor}), 5rem) !important; }
              .hero-box-title { font-size: clamp(1.5rem, calc(2.5vw * ${activeConfig.hero_desktopFontSizeFactor}), 3.5rem) !important; }
            }
            @media (min-width: 1024px) {
              .hero-main-title { font-size: clamp(3rem, calc(5vw * ${activeConfig.hero_desktopFontSizeFactor}), 5.5rem) !important; }
              .hero-secondary-title { font-size: clamp(2rem, calc(3vw * ${activeConfig.hero_desktopFontSizeFactor}), 4rem) !important; }
              .hero-box-title { font-size: clamp(1.2rem, calc(2vw * ${activeConfig.hero_desktopFontSizeFactor}), 2.5rem) !important; }
            }
            @media (min-width: 1601px) {
              .hero-main-title { font-size: 7rem !important; }
              .hero-secondary-title { font-size: 5rem !important; }
              .hero-box-title { font-size: 3rem !important; }
            }
          `}</style>

          {!mobileCover && (
          <AnimatePresence initial={false}>
            <motion.div
               key={currentSlide.id + '_' + currentIndex + ((currentSlide.url_base64 || currentSlide.url_base64_horizontal || currentSlide.image_desktop_url) ? '_media' : '_bg')}
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.35, ease: "easeInOut" }}
               className="backdrop-photo absolute inset-0 z-0 bg-black"
               style={{ willChange: "opacity" }}
            >
              {(currentSlide.url_base64 || currentSlide.url_base64_horizontal || currentSlide.image_desktop_url) ? (
                <>
                  {isVideoUrl(currentSlide.url_base64_horizontal || currentSlide.url_base64 || currentSlide.image_desktop_url) || (currentSlide.use_mobile_image && isVideoUrl(currentSlide.image_mobile_url)) ? (
                    <HeroVideoBackground
                      desktopUrl={currentSlide.url_base64_horizontal || currentSlide.url_base64 || currentSlide.image_desktop_url}
                      mobileUrl={currentSlide.url_base64 || currentSlide.image_mobile_url}
                      useMobileImage={Boolean(currentSlide.url_base64 || currentSlide.use_mobile_image)}
                      altTitle={currentSlide.title}
                      isActive={true}
                    />
                  ) : (
                    <>
                      {/* DESKTOP (telas a partir de md / 768px): versão horizontal em fullscreen absoluto sem distorção */}
                      <div className="hidden md:block w-full h-full absolute inset-0 overflow-hidden">
                        <img 
                          src={getDirectDriveUrl(currentSlide.url_base64_horizontal || currentSlide.url_base64 || currentSlide.image_desktop_url)}
                          style={currentSlide.id.startsWith('encontro-') ? { objectPosition: '50% 29%' } : undefined}
                          alt={currentSlide.title} 
                          className="w-full h-full object-cover object-center absolute inset-0"
                          loading="eager"
                          fetchPriority="high"
                          decoding="async"
                        />
                      </div>

                      {/* MOBILE (telas menores que md): versão vertical 9:16 intacta */}
                      <div className="block md:hidden w-full h-full absolute inset-0">
                        <img 
                          src={(currentSlide.use_mobile_image && currentSlide.image_mobile_url) ? getDirectDriveUrl(currentSlide.image_mobile_url) : (currentSlide.url_base64 || currentSlide.url_base64_horizontal || getDirectDriveUrl(currentSlide.image_desktop_url))} 
                          alt={currentSlide.title} 
                          className="w-full h-full object-cover"
                          loading="eager"
                          fetchPriority="high"
                          decoding="async"
                        />
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div 
                  className="w-full h-full" 
                  style={{ backgroundColor: (currentIndex === 0 || currentIndex === 2) ? (isCopa ? '#004b1c' : '#000000') : (isCopa ? '#006c2c' : activeConfig.hero_bgColor) }} 
                />
              )}
            </motion.div>
          </AnimatePresence>
          )}

          {/* Content Slider */}
          <AnimatePresence initial={false}>
            <motion.div
              key={currentIndex}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ x: { type: "tween", duration: 0.35, ease: "easeInOut" }, opacity: { duration: 0.25 } }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragStart={() => setIsDraggingSlider(true)}
              onDragEnd={(e, info) => {
                 setTimeout(() => setIsDraggingSlider(false), 100);
                 handleDragEndContent(e, info);
              }}
              className="slide-copy absolute inset-0 flex flex-col items-center justify-start pt-[30%] md:pt-0 px-4 pb-12 cursor-pointer z-10 active:cursor-grabbing"
              style={{ willChange: "transform, opacity" }}
              onClick={() => handleSlideClick(currentSlide)}
            >
              {/* Grid Background Effect (only if no image) */}
              {!(currentSlide.url_base64 || currentSlide.url_base64_horizontal || currentSlide.image_desktop_url) && (
                <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:2.5rem_2.5rem]" />
                </div>
              )}

              <div className="relative z-10 text-center flex flex-col items-center md:justify-start justify-center w-full max-w-7xl mx-auto px-4 lg:px-8 flex-1 md:pt-[7%]">
                <div className="relative w-full flex-1 flex items-center justify-center overflow-visible py-4 md:py-4">
                  {/* Dynamic Content Mapping */}
                  {currentSlide.id === '1' && slides.length <= 5 && !(currentSlide.url_base64 || currentSlide.url_base64_horizontal || currentSlide.image_desktop_url) ? (
                    // Original Photos Slide
                    <motion.div className="flex flex-col items-center justify-center px-4 w-full h-full relative" {...dragProps}>
                      <h2 className="hero-secondary-title text-[18vw] md:text-[5vw] xl:text-[5.5vw] leading-[0.85] font-display italic uppercase text-white text-center">FOTOS DO CONGRESSO</h2>
                      <div className="mt-6 md:mt-8 border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] px-8 py-5 md:px-10 md:py-4 rotate-2 transform relative flex items-center gap-4 group hover:scale-105 transition-transform" style={{ backgroundColor: '#FFD700' }}>
                        <Camera className="text-black w-8 h-8 md:w-12 md:h-12" />
                        <h3 className="hero-box-title text-[11vw] md:text-[4vw] xl:text-[4.5vw] leading-none font-fun text-black uppercase tracking-tight">CLIQUE AQUI</h3>
                      </div>
                    </motion.div>
                  ) : currentSlide.id === '2' && slides.length <= 5 && !(currentSlide.url_base64 || currentSlide.url_base64_horizontal || currentSlide.image_desktop_url) ? (
                     // Original Main Slide
                     <motion.div className="flex flex-col items-center justify-center w-full h-full relative" {...dragProps}>
                       <h1 className="hero-main-title text-[42vw] md:text-[8vw] xl:text-[9vw] leading-[0.75] font-display uppercase text-white tracking-tighter drop-shadow-2xl">UMADE<br /><span style={{ color: accentColor }}>MATS</span></h1>
                     </motion.div>
                  ) : (
                    // CMS Component Style
                    <motion.div className="flex flex-col items-center justify-center px-4 w-full h-full relative" {...dragProps}>
                      <h2 className="hero-secondary-title text-[15vw] md:text-[5vw] xl:text-[6vw] leading-[0.85] font-display italic uppercase text-white text-center drop-shadow-2xl">{currentSlide.title}</h2>
                      {currentSlide.subtitle && (
                        <div className="mt-6 md:mt-8 border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] px-8 py-5 md:px-10 md:py-4 rotate-[-1deg] transform relative flex items-center gap-4 group hover:scale-105 transition-all" style={{ backgroundColor: accentColor }}>
                          <h3 className="hero-box-title text-[9vw] md:text-[3.5vw] xl:text-[4vw] leading-none font-fun text-black uppercase tracking-tight">{currentSlide.subtitle}</h3>
                          {currentSlide.link && <ExternalLink size={24} className="text-black" />}
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Progress Bars */}
          <div className="timeline absolute bottom-[120px] left-1/2 -translate-x-1/2 z-[100] flex gap-2 w-full max-w-[200px] px-4">
            {slides.map((_, i) => (
              <div key={i} className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
                {i === currentIndex && (
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 5, ease: "linear" }}
                    className={`h-full ${isCopa ? 'bg-[#ffdf00]' : 'bg-brand-neon'}`}
                  />
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {typeof document !== 'undefined' && createPortal(
        <>
          <AnimatePresence>
            {showPhotosInfoModal && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }} 
                className="fixed inset-0 z-[300] bg-black/90 flex flex-col items-center justify-center p-6 text-center backdrop-blur-md"
              >
                <motion.div 
                  initial={{ scale: 0.9, y: 20 }}
                  animate={{ scale: 1, y: 0 }}
                  className="max-w-md bg-[#1a1a1a] border-2 border-brand-neon p-8 rounded-3xl shadow-[0_0_50px_rgba(204,255,0,0.2)]"
                >
                  <div className="w-16 h-16 bg-brand-neon rounded-full flex items-center justify-center mx-auto mb-6">
                    <Camera className="text-black w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-display uppercase text-white mb-4">Avisos de Galeria</h3>
                  <p className="text-white/80 font-sans text-sm leading-relaxed mb-6">
                    Devido a quantidade de fotos, pode ser que algumas estejam duplicadas ou fora da pasta do seu período.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                     <motion.div 
                       animate={{ rotate: 360 }} 
                       transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                       className="w-5 h-5 border-2 border-brand-neon border-t-transparent rounded-full"
                     />
                     <span className="text-brand-neon font-display text-sm tracking-widest animate-pulse">REDIRECIONANDO...</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isMenuOpen && mobileCover && (
              <motion.div key="menu-shade" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
                className="menu-shade" onClick={() => setIsMenuOpen(false)} />
            )}
            {isMenuOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="portal-menu fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center p-6">
                    {mobileCover && <strong className="menu-brand" aria-hidden="true"><img className="menu-logo" src="/umademats.svg" alt="" /></strong>}
                    <button aria-label="Fechar menu" onClick={() => setIsMenuOpen(false)} className="absolute top-6 right-6 text-white/50 hover:text-[#EA7100] transition-colors"><X size={32} /></button>
                    <div className="flex flex-col gap-4 w-full max-w-md">
                        {menuItems.map((item, idx) => (
                            <motion.button key={idx} initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: idx * 0.1 }} onClick={item.action} className="group flex items-center justify-between p-4 rounded-2xl bg-[#1a1a1a] border border-white/10 hover:border-[#EA7100] hover:bg-[#EA7100]/10 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-[#EA7100] group-hover:text-black"><item.icon size={20} /></div>
                                    <span className="font-display italic text-2xl text-white uppercase tracking-wide group-hover:text-[#EA7100]">{item.label}</span>
                                </div>
                                <ArrowRight className="text-white/30 group-hover:text-[#EA7100] group-hover:translate-x-1" />
                            </motion.button>
                        ))}
                        {installPortal}
                    </div>
                </motion.div>
            )}
          </AnimatePresence>
        </>,
        document.body
      )}
    </section>
  );
};
