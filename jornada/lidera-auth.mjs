import {url as project} from './portal-config.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}})
p.setDefaultTimeout(18000)
p.on('pageerror',e=>console.error(e))
const origin=process.env.TEST_ORIGIN||'http://localhost:3000'
const base=origin+"/lideraumademats"
const user={app_metadata:{provider:'google'},id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',email:'ana@example.org',user_metadata:{full_name:'Ana'}}
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url')
const token=[encode({alg:'HS256',typ:'JWT'}),encode({sub:user.id,exp:Math.floor(Date.now()/1000)+3600,app_metadata:user.app_metadata,amr:[{method:'oauth'}]}),'dGVzdA'].join('.')
let oauth=false,logout=false,row
await p.route(project+'/**',async route=>{
 const request=route.request(),url=new URL(request.url())
 const send=data=>route.fulfill({json:data,headers:{'access-control-allow-origin':'*'}})
 if(url.pathname.endsWith('authorize')){
  oauth=url.searchParams.get('provider')==='google'&&!!url.searchParams.get('code_challenge')
  const callback=url.searchParams.get('redirect_to')
  assert.equal(callback,origin+'/lideraumademats')
  return route.fulfill({status:302,headers:{location:callback+'?code=mock'}})
 }
 if(url.pathname.endsWith('/token'))return send({user,access_token:token,refresh_token:'refresh',token_type:'bearer',expires_in:3600})
 if(url.pathname.endsWith('/user'))return send(user)
 if(url.pathname.endsWith('/logout')){logout=true;return send({})}
 if(url.pathname.endsWith('lidera_logins'))return send([{user_id:user.id,tipo_localidade:'interior',cidade:'Teste'}])
 return send([])
})
await p.route(origin+'/api/lidera',async route=>{
 const request=route.request()
 assert.equal(request.method(),'POST')
 assert.equal(request.headers().authorization,'Bearer '+token)
 return route.fulfill({json:[
   {id:'1',title:'Curso simulado',comment:'Descrição da aula',materials:[
     {name:'Apostila',link:project+'/storage/v1/object/sign/lidera-files/teste.pdf?token=mock'},
     {name:'Guia de atividades em grupo',link:'https://drive.google.com/file/d/abc123/view'},
     {name:'Vídeo',link:'https://youtu.be/abcdefghijk'}
   ]},
   {id:'2',title:'Outra aula',materials:[{name:'Vídeo',link:'https://example.org/aula.mp4'}]}
 ]})
})
await p.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'Vídeo simulado'}))
await p.route('https://example.org/**',r=>r.abort())
try{
 await p.goto(base)
 await p.getByText('Login com Google').click()
 await p.waitForSelector('.ld-poster')
 assert(oauth)
 assert.equal(p.url(),base)
 for(const width of [390,1366]){
   await p.setViewportSize({width,height:844})
   const cards=p.locator('.ld-poster')
   assert.equal(await cards.count(),2)
   assert.equal(await p.locator('iframe').count(),0)
   await cards.first().click()
   const player=p.locator('dialog[open] iframe')
   const url=new URL(await player.getAttribute('src'))
   assert.equal(url.searchParams.get('autoplay'),'1')
   assert.equal(url.searchParams.get('controls'),'0')
   const support=p.getByRole('region',{name:'Materiais de Apoio'})
   await support.waitFor()
   assert.equal(await support.getByRole('listitem').count(),2)
   const original=await support.getByRole('link',{name:'Apostila',exact:true}).getAttribute('href')
   assert.equal(original,project+'/storage/v1/object/sign/lidera-files/teste.pdf?token=mock')
   const download=new URL(await support.getByLabel('Baixar Apostila').getAttribute('href'))
   assert(download.searchParams.has('download'))
   assert.equal(download.searchParams.get('token'),'mock')
   assert.equal(await support.getByRole('link',{name:'Guia de atividades em grupo',exact:true}).getAttribute('href'),
     'https://drive.google.com/file/d/abc123/view')
   const drive=new URL(await support.getByLabel('Baixar Guia de atividades em grupo').getAttribute('href'))
   assert.equal(drive.searchParams.get('export'),'download')
   assert.equal(drive.searchParams.get('id'),'abc123')
   assert(await support.evaluate(el=>el.scrollWidth<=el.clientWidth))
   await p.getByText('Descrição da aula').waitFor()
   await p.getByLabel('Fechar').click()
   await cards.nth(1).click()
   assert(await p.locator('dialog[open] video').evaluate(v=>v.autoplay && v.playsInline))
   assert.equal(await support.count(),0)
   await p.getByLabel('Fechar').click()
 }
 console.log('OK Lidera Google PKCE simulado, perfil, cards, vídeo e download em duas telas')
}finally{await browser.close()}
