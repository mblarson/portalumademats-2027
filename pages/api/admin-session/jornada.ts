import { playerHistory } from '../../../jornada/admin-history.js';
import type { NextApiRequest, NextApiResponse } from 'next';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../../lib/supabaseClient';

export default async function handler(req:NextApiRequest,res:NextApiResponse) {
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  if(req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')return res.status(403).end();
  const credential=req.cookies.umademats_admin;
  if(!credential || !/^[a-f0-9]{64}$/.test(credential))return res.status(401).end();
  const {mode,term,page,userId}=req.body || {};
  const history=mode==='history';
  if(history){
    if(typeof userId!=='string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId))
      return res.status(400).end();
  }else if(!['all','ranking','streak'].includes(mode) || typeof term!=='string' || term.length>100 ||
     !Number.isSafeInteger(page) || page<0 || page>80000000)return res.status(400).end();
  try {
    const rpc=history?'jornada_history':'jornada_report';
    const result=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+rpc,{
      method:'POST',
      headers:{apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY,
        'x-portal-admin':credential,'Content-Type':'application/json'},
      body:JSON.stringify(history?{player_id:userId}:{mode,term,skip_rows:page*25}),
      cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)
    });
    if(!result.ok)return res.status(503).end();
    const data=await result.json();
    if(!data)return res.status(401).end();
    if(history && data.missing)return res.status(404).end();
    return res.json(history?playerHistory(data):data);
  }catch{return res.status(503).end();}
}
