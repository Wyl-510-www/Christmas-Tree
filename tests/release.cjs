const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 const url=pathToFileURL(process.cwd()+'/暮紫星河.html').href
 const out='docs/07_首版验收/'
 try{
  const p=await b.newPage({reducedMotion:'reduce',offline:true,viewport:{width:1280,height:800}})
  const errors=[],requests=[]
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  p.on('dialog',d=>d.dismiss())
  await p.goto(url)
  await p.click('#edit')
  await p.locator('#tabs button').last().click()
  const download=async(id,path)=>{
   const [d]=await Promise.all([p.waitForEvent('download'),p.click('#'+id)])
   await d.saveAs(out+path)
  }
  await download('sendFile','收礼示例.html')
  await download('exportTree','示例作品.tree')
  const data=fs.readFileSync(out+'示例作品.tree')
  const manifest=JSON.parse(data.subarray(4,4+data.readUInt32BE(0)))
  assert.equal(manifest.theme,'童话糖果')
  assert.equal(manifest.track,null)
  assert.equal(manifest.photos.length,6)
  async function load(buffer){
   await p.setInputFiles('#packageFile',{name:'example.tree',mimeType:'application/octet-stream',buffer})
   await p.waitForFunction(()=>!$('studio').inert)
   return p.textContent('#saveState')
  }
  const pack=async object=>{
   const header=Buffer.from(JSON.stringify(object))
   const len=Buffer.alloc(4);len.writeUInt32BE(header.length)
   const content=Buffer.concat([len,header])
   return Buffer.concat([content,require('node:crypto').createHash('sha256').update(content).digest()])
  }
  assert.match(await load(data),/已取消/)
  assert.match(await load(await pack({...manifest,theme:'暮紫星河',background:'stars'})),/已取消/)
  for(const change of [{theme:'invalid'},{version:9},{words:[]},{points:[]},{photos:[{size:2000,crop:[100,50,50]}]},{photos:Array(13).fill({sample:0})}]){
   assert.match(await load(await pack({...manifest,...change})),/未完成/)
   assert.equal(await p.evaluate(()=>photos.length),6)
  }
  await p.click('#done')
  await p.click('#music')
  if(await p.getAttribute('#musicPlay','aria-pressed')==='true')await p.click('#musicPlay')
  await p.evaluate(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('blocked'))})
  await p.click('#musicPlay')
  await p.waitForFunction(()=>$('musicStatus').textContent.includes('无法播放'))
  await p.click('#musicClose')
  await p.click('#spread')
  await p.click('#wish')
  await p.click('#openGift')
  await p.click('#back')
  await p.addInitScript(()=>{
   Object.defineProperty(window,'indexedDB',{get(){throw Error('storage unavailable')}})
  })
  await p.reload()
  await p.click('#edit')
  await p.click('#dress')
  assert.match(await p.textContent('#saveState'),/无法保存/)
  await p.locator('#tabs button').last().click()
  await p.click('#exportTree')
  await p.waitForFunction(()=>$('saveState').textContent.includes('已生成'))
  await p.goto(pathToFileURL(process.cwd()+'/'+out+'收礼示例.html').href)
  await p.click('#spread')
  await p.click('#browse')
  await p.click('#dismiss')
  await p.click('#wish')
  await p.click('#openGift')
  await p.waitForTimeout(2000)
  await p.click('#back')
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
  console.log('Release sample and failure cases passed')
 }finally{await b.close()}
})()
