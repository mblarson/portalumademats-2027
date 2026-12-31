import {createClient} from 'npm:@supabase/supabase-js@2'

const url = Deno.env.get('SUPABASE_URL')
const portalKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')['portal_umademats_2027']
if (typeof portalKey !== 'string' || !portalKey.startsWith('sb_secret_')) {
  throw new Error('Chave do Portal ausente em SUPABASE_SECRET_KEYS')
}
const db = createClient(url,portalKey,{
  auth:{persistSession:false,autoRefreshToken:false}
})
const bucket = db.storage.from('lidera-files')
const prefix = url+'/functions/v1/lidera-arquivo?file='
const headers = {'Cache-Control':'private, no-store'}
function reply(status,data = {}) {return Response.json(data,{status,headers})}

async function authorize(req) {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return 401
  const token = auth.slice(7)
  const {data,error} = await db.auth.getClaims(token)
  const claims = data?.claims
  if (error || !claims?.sub || !claims.amr?.some(entry=>entry.method==='oauth')) return 401
  const meta = claims.app_metadata
  if (meta?.provider !== 'google' && !meta?.providers?.includes('google')) return 401
  const [{data:{user},error:authError},profile] = await Promise.all([
    db.auth.getUser(token),
    db.from('lidera_logins').select('user_id').eq('user_id',claims.sub).limit(1)
  ])
  if (authError || user?.id !== claims.sub) return 401
  if (profile.error) return 503
  return profile.data.length ? 200 : 403
}

Deno.serve(async req=>{
  if(req.method!=='POST') return reply(405)
  try {
    const status = await authorize(req)
    if(status!==200) return reply(status || 403)
    const {data,error} = await db.from('lidera_orientations')
      .select('id,title,subtitle,comment,cover_url,materials:lidera_materials(name,link,created_at)')
      .eq('is_published',true).order('display_order',{ascending:true,nullsFirst:false})
      .order('created_at',{ascending:false}).order('id')
    if(error) return reply(502)
    const attachments = []
    for(const course of data){
      course.materials.sort((a,b)=>a.created_at.localeCompare(b.created_at))
      for(const file of course.materials){
        delete file.created_at
        if(file.link?.startsWith(prefix)){
          const path = file.link.slice(prefix.length)
          if(!/^[0-9a-f-]{36}\.(mp4|webm|jpg|webp|png|pdf)$/.test(path)) return reply(502)
          attachments.push({file,path})
        }
      }
    }
    if(attachments.length){
      const {data:links,error} = await bucket.createSignedUrls([...new Set(attachments.map(a=>a.path))],7200)
      if(error) return reply(502)
      const signed = new Map(links.map(l=>[l.path,l.signedUrl]))
      for(const {file,path} of attachments){
        file.link = signed.get(path)
        if(!file.link) return reply(502)
      }
    }
    return reply(200,data)
  } catch {return reply(503)}
})
