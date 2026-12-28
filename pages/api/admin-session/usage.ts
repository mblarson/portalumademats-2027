import type {NextApiRequest,NextApiResponse} from 'next';
import {supabase} from '../../../lib/supabaseClient';

export const config={api:{bodyParser:{sizeLimit:'4kb'}}};

export default async function usage(req:NextApiRequest,res:NextApiResponse){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='GET' && req.method!=='POST')return res.status(405).end();
  if(req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')return res.status(403).end();
  const credential=req.cookies.umademats_admin;
  if(!credential || !/^[a-f0-9]{64}$/.test(credential))return res.status(401).end();
  const changes=req.method==='POST'?req.body:{};
  if(req.method==='POST' && !req.headers['content-type']?.startsWith('application/json'))return res.status(415).end();
  if(!changes || typeof changes!=='object' || Array.isArray(changes) ||
    Object.values(changes).some(n=>n!==null && (typeof n!=='number'||!Number.isFinite(n)||n<0||n>1e12)))return res.status(400).end();
  const {data,error}=await supabase.rpc('portal_usage',{credential,changes});
  if(error)return res.status(503).end();
  if(!data)return res.status(401).end();
  return res.json(data);
}
