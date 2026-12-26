import type {NextApiRequest,NextApiResponse} from 'next';
import {supabase} from '../../../lib/supabaseClient';

// Reserve a random, short-lived storage path. File bytes upload directly to Storage.
export default async function handler(req:NextApiRequest,res:NextApiResponse) {
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  if(req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')return res.status(403).end();
  const credential=req.cookies.umademats_admin;
  if(!credential)return res.status(401).end();
  const extension=String(req.body?.extension||'').toLowerCase();
  if(!/^(jpg|jpeg|png|webp|gif|avif|heic|heif|jfif|bmp)$/.test(extension))return res.status(400).end();
  const {data,error}=await supabase.rpc('portal_cover_path',{credential,extension});
  if(error?.code==='PGRST202'){
    // Compatibility with the previous policy during the deployment window.
    const session=await supabase.rpc('portal_admin_access',{operation:'check',credential});
    if(session.data==='ok')return res.json({path:'cover-'+Date.now()+'.'+extension});
  }
  if(error||!data)return res.status(error?503:401).end();
  return res.json({path:data});
}
