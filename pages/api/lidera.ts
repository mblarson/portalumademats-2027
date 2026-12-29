import type {NextApiRequest,NextApiResponse} from 'next';
import {SUPABASE_URL, SUPABASE_ANON_KEY} from '../../lib/supabaseClient';

export const config = {api:{bodyParser:{sizeLimit:'4kb'}}};

export default async function handler(req:NextApiRequest,res:NextApiResponse) {
  res.setHeader('Cache-Control','private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (req.headers['sec-fetch-site']==='cross-site') return res.status(403).end();
  const authorization = req.headers.authorization;
  const password = req.body?.password;
  if (!authorization && (typeof password!=='string' || !password || password.length>72))
    return res.status(403).end();
  try {
    const response = await fetch(SUPABASE_URL+'/functions/v1/lidera-catalogo',{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json',apikey:SUPABASE_ANON_KEY,
        ...(authorization ? {Authorization:authorization} : {})},
      body: JSON.stringify(authorization ? {} : {password})
    });
    if (!response.ok) return res.status(response.status).end();
    return res.json(await response.json());
  } catch {
    return res.status(502).end();
  }
}
