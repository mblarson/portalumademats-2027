import type {NextApiRequest,NextApiResponse} from 'next';
import {SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY} from '../../lib/supabaseClient';

export const config = {api:{bodyParser:{sizeLimit:'4kb'}}};

export default async function handler(req:NextApiRequest,res:NextApiResponse) {
  res.setHeader('Cache-Control','private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (req.headers['sec-fetch-site']==='cross-site') return res.status(403).end();
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return res.status(401).end();
  try {
    const response = await fetch(SUPABASE_URL+'/functions/v1/lidera-catalogo',{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(12000),
      headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:authorization}
    });
    if (!response.ok) return res.status(response.status).end();
    return res.json(await response.json());
  } catch {
    return res.status(502).end();
  }
}
