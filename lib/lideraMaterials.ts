import { supabase } from './supabaseClient';
import type { Orientation } from '../components/LideraView';

export async function publishedOrientations(accessToken?:string): Promise<Orientation[] | null> {
  const token = accessToken ?? (await supabase.auth.getSession()).data.session?.access_token;
  if (!token) throw new Error('Sessão expirada');
  const response = await fetch('/api/lidera', {
    method:'POST',headers:{Authorization:'Bearer '+token}
  });
  if (response.status === 403) return null; // Cadastro excluído pelo Admin.
  if (!response.ok) throw new Error('Não foi possível carregar o catálogo');
  return response.json();
}
