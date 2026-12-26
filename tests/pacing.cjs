// Use a controlled clock so this test also exercises adaptive rendering on fast GPUs.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   let queue=[],now=1000
   window.requestAnimationFrame=fn=>queue.push(fn)
   window.tick=ms=>{now+=ms;const batch=queue;queue=[];batch.forEach(fn=>fn(now))}
  })
  await page.goto(pathToFileURL('暮紫星河.html').href)
  const warm=await page.evaluate(()=>{
   tick(16)
   const first=lastScene
   tick(180)
   const after=lastScene
   for(let i=0;i<5;i++)tick(16)
   return [first,after,lastScene,renderer.info.render.triangles]
  })
  assert(warm[0]>0&&warm[0]===warm[1]&&warm[1]===warm[2]&&warm[3]>100000)
  await page.keyboard.press('Escape')
  const result=await page.evaluate(()=>{
   tick(16)
   const original=view.width
   for(let i=0;i<80;i++)renderBudget.update('auto',33)
   const slow=view.width
   for(let i=0;i<1600;i++)renderBudget.update('auto',16)
   const recovered=view.width
   renderBudget.update('low',16)
   const low=view.width
   renderBudget.update('high',16)
   const high=view.width
   renderBudget.update('auto',16)
   let shadows=0
   for(let i=0;i<10;i++){
    angle+=.01;tick(16.67)
    if(lastShadow===lastScene)shadows++
   }
   tick(17);tick(17)
   return {original,slow,recovered,low,high,shadows,pendingShadow,mask:view.style.maskImage}
  })
  assert(result.slow<result.original&&result.original===result.recovered)
  assert(result.low<result.original&&result.original<result.high)
  assert(result.shadows>=4&&result.shadows<=6&&!result.pendingShadow)
  assert.equal(result.mask,'')
  assert.deepEqual(errors,[])
  console.log('PASS pacing',result)
 }finally{await browser.close()}
})()
