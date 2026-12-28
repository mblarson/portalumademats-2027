import {url as project} from './portal-config.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const p=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}})
p.setDefaultTimeout(18000)
p.on('pageerror',e=>console.error(e))
const origin=process.env.TEST_ORIGIN||'http://localhost:3000'
const base=origin+'/jornadabiblica'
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
 if(url.pathname.endsWith('jb_worlds')){
  if(request.method()==='GET')return send(row?[row]:[])
  row={revision:1,...row,...request.postDataJSON()}
  return send([row])
 }
 return send([])
})
try{
 await p.goto(base)
 await p.evaluate(()=>sessionStorage.setItem('umademats_visited','true'))
 await p.waitForSelector('#login')
 await p.keyboard.press('Escape')
 assert(await p.isVisible('#login'))
 assert(!await p.isVisible('#begin'))

 await p.evaluate(()=>localStorage.setItem('jornada:v2:origens',JSON.stringify({read:['Gênesis 1'],rewards:[],unlocked:0})))
 await p.click('#login')
 await p.waitForFunction(()=>document.querySelector('#identity')?.textContent.includes('ana@'))
 assert(oauth)
 if(!await p.isVisible('#import'))await p.click('#accountTab')
 await p.click('#import')
 await p.waitForFunction(()=>document.querySelector('#import').hidden);await p.waitForTimeout(950)
 await p.waitForFunction(()=>document.querySelector('#connection').textContent==='Sincronizado')
 assert(row.chapters['GEN.1'].done)
 await p.click('#dismiss')
 await p.click('#guideNext')
 assert((await p.innerText('#guideEnd')).includes('check'))
 await p.click('#guideNext')
 await p.click('#begin')
 const canvas=p.locator('body > canvas')
 await p.waitForSelector('body.map-only')
 assert.deepEqual(await canvas.boundingBox(),{x:0,y:0,width:390,height:844})
 assert(!await p.isVisible('footer'))
 await canvas.click({position:{x:180,y:70}})
 await p.waitForSelector('#expandMap')
 const bounds=await canvas.boundingBox()
 const controls=await p.locator('#mapZoom').boundingBox()
 assert(bounds.y+bounds.height<=controls.y)
 await p.click('#expandMap')
 await p.waitForSelector('body.map-only')
 await p.setViewportSize({width:1366,height:768})
 await p.waitForSelector('footer')
 await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('jornada:v2:cloud:')).forEach(k=>localStorage.removeItem(k)))
 await p.reload()
 await p.click('#skipGuide')
 await p.click('#begin');await p.waitForTimeout(400)
 await p.waitForFunction(()=>document.querySelector('#total').textContent==='9%')
 assert(await p.isDisabled('#next'), 'A conta comum não pode pular a etapa')
 await p.click('#accountTab')
 assert.equal(await p.innerText('#identity'),user.email)
 await p.click('#help')
 await p.click('#skipGuide')
 await p.click('#read')
 await p.locator('#checks input').nth(1).check()
 await p.click('#close')
 await p.click('#accountTab')
 await p.click('#logout')
 await p.waitForFunction(()=>!document.querySelector('#login').hidden)
 assert(logout)
 console.log('OK Google PKCE simulado, importação, gravação, sessão, logout')
}finally{await browser.close()}
