import type {NextApiRequest,NextApiResponse} from 'next';
import {supabase, SUPABASE_URL, SUPABASE_ANON_KEY} from '../../../lib/supabaseClient';

const tables = new Set([
  'automation_logs','bible_announcements','bible_announcements_audit','hero_slides',
  'estoque_eventos','estoque_produtos','estoque_variacoes','estoque_venda_itens','estoque_vendas',
  'lidera_logins','lidera_materials','lidera_orientations','pedidos_camisetas','presence_records',
  'site_config','site_visits','user_progress'
]);
export const config = {api:{bodyParser:{sizeLimit:'4mb'}}};

export default async function handler(req:NextApiRequest,res:NextApiResponse) {
  res.setHeader('Cache-Control','private, no-store');
  const {table} = req.query;
  const report = table === 'visit_report';
  if(report && req.method !== 'GET') return res.status(405).end();
  if(typeof table!=='string'||(!report && !tables.has(table))) return res.status(404).end();
  if(!['GET','HEAD','POST','DELETE','PATCH'].includes(req.method || '')) return res.status(405).end();
  if(req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin') return res.status(403).end();
  const credential=req.cookies.umademats_admin;
  if(!credential || !/^[a-f0-9]{64}$/.test(credential)) return res.status(401).end();
  const {data,error}=await supabase.rpc('portal_admin_access',{operation:'check',credential});
  if(error||data!=='ok') return res.status(error?503:401).end();

  // Never forward cookies, client-supplied auth or arbitrary destinations.
  const url=new URL('/rest/v1/'+(report ? 'rpc/portal_access_report' : table),SUPABASE_URL);
  if(!report) url.search=new URL(req.url!, 'http://localhost').search;
  const headers=new Headers({apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY,
    'x-portal-admin':credential,'Content-Type':'application/json'});
  if(!report) for(const key of ['accept','prefer','range','range-unit']) {
    const value=req.headers[key];
    if(typeof value==='string') headers.set(key,value);
  }
  try {
    const result=await fetch(url,{method:req.method,headers,redirect:'error',cache:'no-store',
      body:['POST','PATCH'].includes(req.method!)?JSON.stringify(req.body):undefined});
    for(const key of ['content-type','content-range','preference-applied']) {
      const value=result.headers.get(key);
      if(value) res.setHeader(key,value);
    }
    res.status(result.status).end(Buffer.from(await result.arrayBuffer()));
  } catch { res.status(502).end(); }
}
