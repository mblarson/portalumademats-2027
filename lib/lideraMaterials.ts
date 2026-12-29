import { supabase } from './supabaseClient';
import type { Orientation } from '../components/LideraView';

export async function publishedOrientations(): Promise<Orientation[]> {
  const {data:{session}} = await supabase.auth.getSession();
  if (!session) throw new Error('Sessão expirada');
  const response = await fetch('/api/lidera', {
    method:'POST',headers:{Authorization:'Bearer '+session.access_token}
  });
  if (!response.ok) throw new Error('Não foi possível carregar o catálogo');
  return response.json();
}
