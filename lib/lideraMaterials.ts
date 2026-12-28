import { supabase } from './supabaseClient';
import type { Orientation } from '../components/LideraView';

export async function publishedOrientations(): Promise<Orientation[]> {
  const { data, error } = await supabase.from('lidera_orientations')
    .select('id,title,subtitle,comment,cover_url')
    .eq('is_published', true)
    .order('created_at', {ascending: false});
  if (error) throw error;
  if (!data?.length) return [];

  const {data: files, error: fileError} = await supabase.from('lidera_materials')
    .select('orientation_id,name,link')
    .in('orientation_id', data.map(item => item.id)).order('created_at');
  if (fileError) throw fileError;
  return data.map(item => ({
    ...item,
    materials: (files ?? []).filter(file => file.orientation_id === item.id)
      .map(({name,link})=>({name,link})),
  }));
}
