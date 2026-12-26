
import { createClient } from '@supabase/supabase-js';

// --- CONFIGURAÇÃO DO SUPABASE ---
// 1. Vá em https://supabase.com/dashboard/project/_/settings/api
// 2. Copie a "Project URL" e cole abaixo em SUPABASE_URL
// 3. Copie a "anon" / "public" key e cole abaixo em SUPABASE_ANON_KEY

const SUPABASE_URL = 'https://qvsjlvdiuxuotlmdmtzr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF2c2psdmRpdXh1b3RsbWRtdHpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY3Mjc2NzksImV4cCI6MjA4MjMwMzY3OX0.dc726TbFIssNIyjNAe6E5lfB0786Osb2D3KG91yOQso';

export { SUPABASE_URL, SUPABASE_ANON_KEY };

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: {
    fetch(input, init) {
      const url = new URL(input instanceof Request ? input.url : String(input), SUPABASE_URL);
      const publicRead = (url.pathname === '/rest/v1/hero_slides' && url.searchParams.get('is_active') === 'eq.true' && init?.method === 'GET') || (url.pathname === '/rest/v1/site_visits' && init?.method === 'POST')
        || (url.pathname === '/rest/v1/site_config' && init?.method === 'GET');
      if (!publicRead && typeof window !== 'undefined' && /^\/(admin|estoque)\/?$/.test(window.location.pathname)
        && url.origin === SUPABASE_URL && /^\/rest\/v1\/[a-z_]+$/.test(url.pathname)) {
        const path = url.pathname.replace('/rest/v1/', '/api/admin-session/') + url.search;
        const headers = new Headers(init?.headers);
        headers.delete('authorization');
        headers.delete('apikey');
        return fetch(path, {...init, headers, credentials:'same-origin'});
      }
      return fetch(input,init);
    }
  },
  // Supabase exchanges the single-use callback code in the initiating browser.
  auth: { flowType: 'pkce' },
});
