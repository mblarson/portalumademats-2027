import type {NextApiRequest,NextApiResponse} from 'next';
import {supabase} from '../../../lib/supabaseClient';
import {youtubeSource} from '../../../lib/lideraYoutube';

export const config={api:{bodyParser:{sizeLimit:'4kb'}}};

export default async function handler(req:NextApiRequest,res:NextApiResponse){
  res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST')return res.status(405).end();
  const credential=req.cookies.umademats_admin;
  if(!credential || req.headers['sec-fetch-site']==='cross-site')return res.status(401).end();
  const {data,error}=await supabase.rpc('portal_admin_access',{operation:'check',credential});
  if(error||data!=='ok')return res.status(error?503:401).end();
  const source=typeof req.body?.link==='string'?youtubeSource(req.body.link):undefined;
  if(!source?.channelPath)return res.status(400).end();
  try {
    // Only the canonical YouTube origin and validated channel paths are allowed.
    const response=await fetch('https://www.youtube.com/'+source.channelPath,{
      redirect:'error',signal:AbortSignal.timeout(7000),headers:{Accept:'text/html'}
    });
    if(!response.ok)return res.status(422).end();
    const html=await response.text();
    const id=html.match(/<link[^>]+rel="canonical"[^>]+href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/i)?.[1]
      || html.match(/"externalId"\s*:\s*"(UC[\w-]{22})"/)?.[1]
      || html.match(/<meta[^>]+itemprop="channelId"[^>]+content="(UC[\w-]{22})"/i)?.[1];
    if(!id)return res.status(422).end();
    return res.json({link:'https://www.youtube.com/channel/'+id});
  } catch {return res.status(502).end();}
}
