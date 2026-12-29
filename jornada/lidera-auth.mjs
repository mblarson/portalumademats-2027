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
 return route.fulfill({json:[{id:'1',title:'Curso simulado',materials:[{name:'Aula simulada',link:''}]}]})
})
try{
 await p.goto(base)
 await p.getByText('Login com Google').click()
 await p.waitForSelector('.ld-wide')
 assert(oauth)
 assert.equal(p.url(),base)
 await p.locator('.ld-wide').first().click()
 await p.waitForSelector('dialog[open]')
 console.log('OK Lidera Google PKCE simulado, perfil, catálogo e aula')
}finally{await browser.close()}
