const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true,reducedMotion:'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(pathToFileURL('收礼示例.html').href)
  await p.waitForFunction(()=>starlight.wave.value>6)
  await p.waitForFunction(()=>starlight.wave.value<5&&starlight.wave.value>0)
  await p.tap('#overture')
  assert.deepEqual(await p.evaluate(()=>[camera.zoom,starlight.wave.value]),[1,-2])
  await p.tap('#music')
  await p.waitForFunction(()=>$('musicPlay').getAttribute('aria-pressed')==='true')
  await p.tap('#music')
  const report=await p.evaluate(async()=>{
   const tick=()=>new Promise(requestAnimationFrame)
   const memory=()=>({...renderer.info.memory})
   const samples=[]
   let before,previous=await tick()
   for(let i=0;i<4;i++){
    if(i===1)before=memory()
    $('spread').click()
    do{
     const t=await tick()
     samples.push(t-previous)
     previous=t
    }while(progress!==target)
    if(camera.zoom!==1)throw Error('镜头未复位')
   }
   samples.sort((a,b)=>a-b)
   return {before,after:memory(),frames:samples.length,p95:samples[Math.floor(.95*samples.length)]}
  })
  console.log(report)
  assert.deepEqual(report.before,report.after)
  await p.touchscreen.tap(25,380)
  await p.mouse.move(55,330);await p.mouse.down();await p.mouse.move(213,330,{steps:8});await p.mouse.up()
  await p.waitForFunction(()=>!document.querySelector('.finger-star'))
  await p.tap('#spread');await p.waitForFunction(()=>progress>.25)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>progress===1&&camera.zoom===1)
  assert.deepEqual(errors,[])
  await p.close()
 }finally{await browser.close()}
})()
