const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 const result={chrome:b.version(),dpr:2}
 try{
  for(const [width,height] of [[1280,800],[390,844]]){
   const mobile=width===390
   const p=await b.newPage({reducedMotion:'reduce',viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:2,offline:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(pathToFileURL(process.cwd()+'/暮紫星河.html').href)
   await p.click('#edit')
   await p.setInputFiles('#files',Array.from({length:12},(_,i)=>__dirname+'/fixtures/'+['home','orbit','wish'][i%3]+(i%2?390:1280)+'.jpg'))
   await p.waitForFunction(()=>photos.length===12&&!$('studio').inert)
   await p.click('#preview')
   await p.waitForTimeout(2500)
   result[width]=await p.evaluate(async()=>{
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    const tick=()=>new Promise(requestAnimationFrame)
    const start=await tick(),intervals=[]
    let now=start,cycles=0,maxDrift=0
    const initial=balls.concat(photos).map(o=>o.userData.home.clone())
    const memory={...renderer.info.memory}
    while(now-start<60000){
     angle=(now-start)*.0012
     if(target===progress){
      if(!progress){
       cycles++
       balls.concat(photos).forEach((o,i)=>maxDrift=Math.max(maxDrift,initial[i].distanceTo(o.position)))
      }
      $('spread').click()
     }
     const next=await tick()
     intervals.push(next-now);now=next
    }
    intervals.sort((a,b)=>a-b)
    return {gpu:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),pixels:[view.width,view.height],elapsed:now-start,cycles,maxDrift,
     fps:intervals.length*1000/(now-start),p95:intervals[Math.ceil(.95*intervals.length)-1],longFrames:intervals.filter(t=>t>50).length,
     max:intervals.at(-1),frames:intervals.length,before:memory,after:{...renderer.info.memory}}
   })
   console.log(width,result[width])
   assert.deepEqual(errors,[])
   assert.equal(result[width].maxDrift,0)
   assert(result[width].cycles>1)
   assert.deepEqual(result[width].after,result[width].before)
   fs.writeFileSync('docs/07_首版验收/minute.json',JSON.stringify(result,null,2))
   await p.close()
  }
 }finally{await b.close()}
})()
