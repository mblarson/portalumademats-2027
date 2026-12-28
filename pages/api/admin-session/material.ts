import type {NextApiRequest, NextApiResponse} from 'next';
import {SUPABASE_URL, SUPABASE_ANON_KEY, supabase} from '../../../lib/supabaseClient';

export default async function handler(req:NextApiRequest,res:NextApiResponse){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  if(!req.headers['content-type']?.startsWith('application/json') ||
     (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin'))return res.status(403).end();
  const credential=req.cookies.umademats_admin;
  if(!credential)return res.status(401).end();
  const {course,extension,bytes,remove,preview}=req.body||{};
  if(course){
    const {data,error}=await supabase.rpc('lidera_save',{credential,course});
    if(error||!data)return res.status(error?400:401).end();
    return res.json({id:data});
  }
  const response=await fetch(SUPABASE_URL+'/functions/v1/lidera-arquivo',{
    method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_ANON_KEY},
    body:JSON.stringify({credential,extension,bytes,remove,preview}),redirect:'error'
  });
  res.status(response.status).json(await response.json());
}
