import { useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { PageType } from '../App';

const routes: Partial<Record<PageType,string>> = {
  home:'/', lidera:'/lideraumademats', bible:'/biblia', missao:'/missao',
  shirt_request:'/pedircamiseta', tshirt_order:'/camisetas'
};

function classifySource() {
  const campaign = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
  const host = document.referrer ? new URL(document.referrer).hostname : '';
  if (campaign === 'instagram' || /(^|\.)instagram\.com$/.test(host)) return 'Instagram';
  if (campaign === 'whatsapp' || /(^|\.)(whatsapp\.com|wa\.me)$/.test(host)) return 'WhatsApp';
  if (campaign === 'facebook' || /(^|\.)facebook\.com$/.test(host)) return 'Facebook';
  if (campaign === 'google' || /(^|\.)google\.com(\.br)?$/.test(host)) return 'Google';
  if (host === location.hostname) return 'Interno';
  return host ? 'Outro site' : 'Direto / desconhecido';
}

// One entry per tab, as in the original counter. Never store raw URLs or identifiers.
export function useSiteAnalytics(page:PageType) {
  useEffect(() => {
    const path = routes[page];
    const key = 'umademats_visited';
    if (!path || navigator.doNotTrack === '1' || window.self !== window.top ||
        /^\/(admin|estoque)(\/|$)/i.test(location.pathname)) return;
    async function track() {
      try {
        if (sessionStorage.getItem(key)) return;
        const entry_source = classifySource();
        const entry_device = innerWidth < 768 ? 'Celular' : innerWidth < 1024 ? 'Tablet' : 'Computador';
        sessionStorage.setItem(key,'true');
        const {error} = await supabase.from('site_visits').insert({page:path,entry_device,entry_source});
        if (error) sessionStorage.removeItem(key);
      } catch { /* Storage or tracking may be blocked. Do not interrupt navigation. */ }
    }
    void track();
  }, [page]);
}
