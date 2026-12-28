import {createClient} from 'npm:@supabase/supabase-js@2'
const url=Deno.env.get('SUPABASE_URL')
const db=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'))
const bucket=db.storage.from('lidera-files')
const prefix=url+'/functions/v1/lidera-arquivo?file='
const valid=/^[0-9a-f-]{36}\.(mp4|webm|jpg|webp|png|pdf)$/
const headers={'Cache-Control':'private, no-store'}
function reply(status,data={}){return Response.json(data,{status,headers})}

Deno.serve(async req=>{
 try {
  // Same visibility as the catalog. Drafts and unlinked files have no public route.
  if(req.method==='GET'){
   const path=new URL(req.url).searchParams.get('file')||''
   if(!valid.test(path))return reply(404)
   const {data,error}=await db.from('lidera_materials').select('id,lidera_orientations!inner(is_published)')
    .eq('link',prefix+path).eq('lidera_orientations.is_published',true).limit(1)
   if(error||!data.length)return reply(404)
   const signed=await bucket.createSignedUrl(path,3600)
   if(!signed.data)return reply(404)
   return new Response(null,{status:302,headers:{...headers,Location:signed.data.signedUrl}})
  }
  if(req.method!=='POST')return reply(405)
  const {credential,extension,bytes,remove,preview}=await req.json()
  if(typeof credential!=='string'||!/^[a-f0-9]{64}$/.test(credential))return reply(401)
  const {data,error}=await db.rpc('lidera_storage',{credential,extension:extension??null,bytes:bytes??null})
  if(error)return reply(503)
  if(!data)return reply(401)
  if(preview){
   if(typeof preview!=='string'||!preview.startsWith(prefix)||!valid.test(preview.slice(prefix.length)))return reply(400)
   const signed=await bucket.createSignedUrl(preview.slice(prefix.length),900)
   return signed.data?reply(200,{url:signed.data.signedUrl}):reply(404)
  }
  if(remove){
   if(typeof remove!=='string'||!remove.startsWith(prefix)||!valid.test(remove.slice(prefix.length)))return reply(400)
   const refs=await db.from('lidera_materials').select('id').eq('link',remove).limit(1)
   if(refs.error||refs.data.length)return reply(409)
   const deleted=await bucket.remove([remove.slice(prefix.length)])
   return reply(deleted.error?503:200)
  }
  if(!extension)return reply(200,data)
  if(!data.path)return reply(413,data)
  const reservation=await bucket.createSignedUploadUrl(data.path)
  if(reservation.error)return reply(503)
  return reply(200,{...data,token:reservation.data.token,link:prefix+data.path})
 }catch{return reply(400)}
})
