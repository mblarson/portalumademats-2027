import type {NextApiRequest, NextApiResponse} from 'next';
import {SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, supabase} from '../../../lib/supabaseClient';

export default async function handler(req:NextApiRequest,res:NextApiResponse){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  if(!req.headers['content-type']?.startsWith('application/json') ||
     (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin'))return res.status(403).end();
  const credential=req.cookies.umademats_admin;
  if(!credential)return res.status(401).end();
  const {course,extension,bytes,remove,preview}=req.body||{};
  if(req.body?.order){
    const {order,previous}=req.body;
    const valid=(list:unknown)=>Array.isArray(list) && list.length>0 &&
      list.every(id=>typeof id==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id));
    if(!valid(order)||!valid(previous))return res.status(400).end();
    const {data,error}=await supabase.rpc('lidera_reorder',{credential,previous_ids:previous,ordered_ids:order});
    if(error || !data)return res.status(error?503:data===false?409:401).end();
    return res.json({saved:true});
  }
  if(course){
    const {data,error}=await supabase.rpc('lidera_save',{credential,course});
    if(error||!data)return res.status(error?400:401).end();
    return res.json({id:data});
  }
  const response=await fetch(SUPABASE_URL+'/functions/v1/lidera-arquivo',{
    method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_PUBLISHABLE_KEY},
    body:JSON.stringify({credential,extension,bytes,remove,preview}),redirect:'error'
  });
  res.status(response.status).json(await response.json());
}
