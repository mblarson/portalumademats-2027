import { PortalPlayback } from './components/PortalPlayback';
import { lightMotion } from './lib/lightMotion';

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ActionSection } from './components/ActionSection';
import { CommunitySections } from './components/CommunitySections';
import { PixelDivider } from './components/PixelDivider';
import { JourneySection } from './components/JourneySection';
import { StoreSection } from './components/StoreSection';
import { WelcomeExperience } from './components/WelcomeExperience';
import { AnimatePresence } from 'framer-motion';
import { X, LogIn, ShieldCheck, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import { useSiteAnalytics } from './hooks/useSiteAnalytics';
import { useSiteConfig } from './hooks/useSiteConfig';

// Lazy Load Secondary Pages
const BibleReadingPage = lazy(() =>
  import('./components/BibleReadingPage')
    .catch(() => new Promise<typeof import('./components/BibleReadingPage')>((resolve, reject) => {
      setTimeout(() => import('./components/BibleReadingPage').then(resolve, reject), 300);
    }))
    .then(m => ({ default: m.BibleReadingPage }))
);
const LideraPortal = lazy(() => import('./components/LideraPortal').then(m => ({ default: m.LideraPortal })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const ShirtRequestPage = lazy(() => import('./components/ShirtRequestPage').then(m => ({ default: m.ShirtRequestPage })));
const TshirtOrderPage = lazy(() => import('./components/TshirtOrderPage').then(m => ({ default: m.TshirtOrderPage })));
const LoadingFallback = () => (
  <div className="flex bg-black min-h-screen w-full items-center justify-center">
    <div className="w-10 h-10 border-4 border-[#ccff00] border-t-transparent rounded-full animate-spin" />
  </div>
);

export type PageType = 'home' | 'bible' | 'admin' | 'lidera' | 'shirt_request' | 'tshirt_order' | 'sulamita' | 'gilmarfiuza' | 'missao' | 'estoque';

export default function App() {

  const { config, saveConfig } = useSiteConfig();

  const systemTheme = config.system_theme || 'default';

  const setSystemTheme = (newTheme: 'default' | 'copa') => {
    saveConfig({ ...config, system_theme: newTheme });
  };

  const [tourUser, setTourUser] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<PageType>(() => {
    if (typeof window !== 'undefined') {
      try {
        const path = window.location.pathname.replace(/\/$/, '');
        
        if (path === '/pedidoscamisetas') {
            window.location.href = 'https://projeto-camiseta.vercel.app/';
            return 'home';
        }

        if (path === '/missao' || path === '/missao/') return 'missao';
        if (path === '/pedircamiseta') return 'shirt_request';
        if (path === '/camisetas') return 'tshirt_order';
        if (path === '/estoque' || path === '/estoque/') return 'estoque';
        if (path === '/admin') return 'admin';
        if (path === '/biblia') return 'bible';
        if (path === '/lideraumademats' || path === '/lidera') {
          localStorage.removeItem('return_to_lidera');
          return 'lidera';
        }
        
        if (path === '/sulamita') {
          setTourUser('Sulamita');
          return 'home';
        }
        if (path === '/gilmarfiuza') {
          setTourUser('Pr. Gilmar Fiuza');
          return 'home';
        }
        
        const shouldReturnToBible = localStorage.getItem('return_to_bible');
        if (shouldReturnToBible) {
          localStorage.removeItem('return_to_bible'); 
          return 'bible';
        }

        const shouldReturnToLidera = localStorage.getItem('return_to_lidera');
        if (shouldReturnToLidera && (new URLSearchParams(window.location.search).has('code') ||
            /(?:^#|&)(?:access_token|error)=/.test(window.location.hash))) {
          localStorage.removeItem('return_to_lidera');
          return 'lidera';
        }

        const params = new URLSearchParams(window.location.search);
        if (params.get('page') === 'bible') return 'bible';
        if (params.get('page') === 'lidera') return 'lidera';

      } catch (e) {
        console.warn("Error reading initial route:", e);
      }
      return 'home';
    }
    return 'home';
  });
  
  useSiteAnalytics(currentPage);

  useEffect(() => {
    // Disable automatic browser scroll restoration to prevent jumping
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (currentPage === 'lidera' && window.location.pathname === '/') {
      window.history.replaceState(window.history.state, '', '/lideraumademats' + window.location.search + window.location.hash);
    }
  }, [currentPage]);

  const safePushState = (path: string) => {
    try { 
      window.history.pushState({}, '', path); 
    } catch (e) { 
      console.warn("Navigation pushState failed (safe to ignore in preview):", e); 
    }
  };

  const handleNavigate = (page: PageType) => {
    const paths: Record<PageType, string> = {
      home: '/',
      bible: '/biblia',
      admin: '/admin',
      lidera: '/lideraumademats',
      shirt_request: '/pedircamiseta',
      tshirt_order: '/camisetas',
      sulamita: '/sulamita',
      gilmarfiuza: '/gilmarfiuza',
      missao: '/missao',
      estoque: '/estoque'
    };
    safePushState(paths[page]);
    setCurrentPage(page);
  };

  const renderPageContent = () => {
    if (currentPage === 'missao') {
      return (
        <main className="w-full bg-[#0b0b1e] min-h-screen relative overflow-hidden flex flex-col justify-start">
          {/* Playful Float Floating Back Button overlay */}
          <div className="absolute top-4 left-4 z-[100] pointer-events-auto">
            <button 
              onClick={() => handleNavigate('home')} 
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-black bg-white hover:bg-zinc-100 text-black font-semibold text-xs uppercase tracking-wider shadow-[4px_4px_0px_#000000] active:translate-y-0.5 active:shadow-[2px_2px_0px_#000000] transition-all"
            >
              <ArrowLeft size={14} strokeWidth={2.5} />
              <span>Portal</span>
            </button>
          </div>

          {/* The Game itself rendered in a clean iframe container */}
          <iframe 
            src="/missao/index.html" 
            className="w-full h-screen border-none"
            title="Missão Bíblica: 30 Segundos"
            referrerPolicy="no-referrer"
          />
        </main>
      );
    }

    if (currentPage === 'shirt_request') {
      return <Suspense fallback={<LoadingFallback />}><ShirtRequestPage onBack={() => handleNavigate('home')} /></Suspense>;
    }

    if (currentPage === 'tshirt_order') {
      return <Suspense fallback={<LoadingFallback />}><TshirtOrderPage onBack={() => handleNavigate('home')} /></Suspense>;
    }

    if (currentPage === 'admin' || currentPage === 'estoque') {
      return <Suspense fallback={<LoadingFallback />}><AdminDashboard stock={currentPage === 'estoque'} onBack={() => handleNavigate('home')} onNavigate={handleNavigate} systemTheme={systemTheme} setSystemTheme={setSystemTheme} /></Suspense>;
    }

    if (currentPage === 'bible') {
      return (
        <main className="w-full bg-brand-dark min-h-screen text-white relative">
            <Suspense fallback={<LoadingFallback />}><BibleReadingPage onBack={() => handleNavigate('home')} /></Suspense>
        </main>
      );
    }

    if (currentPage === 'lidera') {
      return (
        <main className="w-full bg-brand-dark min-h-screen text-white relative">
            <Suspense fallback={<LoadingFallback />}><LideraPortal onBack={() => handleNavigate('home')} /></Suspense>
        </main>
      );
    }

    return (
      <main data-lite={lightMotion()} className="landing w-full relative bg-black min-h-screen text-white overflow-x-clip">
        <PortalPlayback />
        <HeroSection onNavigate={handleNavigate} theme={systemTheme} />

        <div className="action-track">
          <ActionSection onNavigate={handleNavigate} theme={systemTheme} />
        </div>

        <div className={`market relative w-full flex flex-col ${systemTheme === 'copa' ? 'bg-[#009c3b]' : 'bg-[#2563eb]'}`}>
          <StoreSection theme={systemTheme} />
        </div>

        <PixelDivider />
        <div className="journey-track">
          <JourneySection />
        </div>
        <CommunitySections />
        <AboutSection theme={systemTheme} />
        
        <AnimatePresence>
          {tourUser && (
            <WelcomeExperience 
              name={tourUser} 
              onFinish={() => setTourUser(null)} 
            />
          )}
        </AnimatePresence>

        <footer className="py-12 bg-black text-center text-gray-500 font-sans uppercase tracking-widest text-xs border-t border-white/5 relative">
          <p>© 2027 UMADEMATS. Todos os direitos reservados.</p>
          <p className="mt-2 text-[10px] opacity-30">Desenvolvido para o Reino.</p>
          <button onClick={() => handleNavigate('admin')} className="absolute bottom-4 right-4 opacity-50 hover:opacity-100 transition-opacity text-white font-bold p-2 text-[10px]" title="Área Administrativa">
             <Lock size={14} />
          </button>
        </footer>
      </main>
    );
  };

  return <div className="w-full min-h-screen">{renderPageContent()}</div>;
}
