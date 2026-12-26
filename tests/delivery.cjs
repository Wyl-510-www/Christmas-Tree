'use strict'
const {rehearsal}=require('../delivery/local.cjs')
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 let now=Date.now()
 const b=await chromium.launch({channel:'chrome'})
 const service=await rehearsal(()=>now)
 try{
  const a=service.issue(),other=service.issue()
  const get=async (work,cookie='')=>fetch(work.url+'/view',{headers:{cookie}})
  const login=(work,code)=>fetch(work.url,{method:'POST',redirect:'manual',
   headers:{origin:new URL(work.url).origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code})})
  assert.equal((await get(a)).status,403)
  const preview=await (await fetch(a.url)).text()
  assert(!preview.includes('keepsake')&&!preview.includes('围巾'))
  const wrong=await login(a,'incorrect')
  assert.equal(wrong.status,403)
  const ok=await login(a,a.code)
  assert.equal(ok.status,303)
  const cookie=ok.headers.get('set-cookie').split(';')[0]
  assert.equal((await get(other,cookie)).status,403)
  const first=await get(a,cookie)
  assert.equal(first.status,200)
  assert.equal(first.headers.get('cache-control'),'private, no-store')
  assert((await first.text()).includes('keepsake'))
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Content Security Policy'))errors.push(m.text().slice(0,180))})
  p.setDefaultTimeout(7000)
  await p.goto(a.url)
  await p.screenshot({path:'docs/08_定制交付/入口.jpg'})
  await p.fill('input',a.code)
  await p.tap('button')
  await p.tap('#overture')
  await p.tap('#spread');await p.tap('#browse');await p.tap('#dismiss')
  await p.tap('#wish');await p.tap('#openGift');await p.tap('#back')
  assert.deepEqual(errors,[])
  a.revoke()
  assert.equal((await p.reload()).status(),404)
  assert.equal((await get(a,cookie)).status,404)
  assert.equal((await login(a,a.code)).status,404)
  a.remove()
  assert.deepEqual(service.counts(),[1,0])
  const response=await login(other,other.code)
  const old=response.headers.get('set-cookie').split(';')[0]
  now+=300001
  assert.equal((await get(other,old)).status,403)
  for(let n=0;n<5;n++)assert.equal((await login(other,'wrong')).status,403)
  assert.equal((await login(other,other.code)).status,429)
  now+=61000
  assert.equal((await login(other,other.code)).status,303)
  now+=240000
  assert.equal((await get(other,old)).status,404)
  assert.deepEqual(service.counts(),[0,0])
  console.log('Local delivery checks passed')
 }finally{service.stop();await b.close()}
})()
