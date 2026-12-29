import React, {useEffect, useState} from 'react';
import {useSiteAnalytics} from '../hooks/useSiteAnalytics';
import {LideraPortal} from './LideraPortal';

// Direct visits (including OAuth returns) don't need the landing page bundle.
function DirectLidera({onBack}: {onBack: () => void}) {
  useSiteAnalytics('lidera');
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    try { localStorage.removeItem('return_to_lidera'); } catch { /* Storage disabled */ }
  }, []);
  return <div className="w-full min-h-screen">
    <main className="w-full bg-brand-dark min-h-screen text-white relative">
      <LideraPortal onBack={onBack}/>
    </main>
  </div>;
}

export default function LideraEntry() {
  const [Portal, setPortal] = useState<React.ComponentType | null>(null);
  const leaving = React.useRef(false);
  async function back() {
    if (leaving.current) return;
    leaving.current = true;
    try {
      const app = await import('../App');
      history.pushState({}, '', '/');
      setPortal(() => app.default);
    } catch {
      location.assign('/');
    }
  }
  return Portal ? <Portal/> : <DirectLidera onBack={back}/>;
}
