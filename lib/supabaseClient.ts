
import { createClient } from '@supabase/supabase-js';

// Chave pública do projeto. Nunca use uma chave secreta no navegador.
const SUPABASE_URL = 'https://qvsjlvdiuxuotlmdmtzr.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_qIXXO75f78mVL-tNm9VytA_2TuJHueC';

export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY };

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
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
