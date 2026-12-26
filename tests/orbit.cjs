const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const [width,height,file] of [[1280,800,'暮紫星河.html'],[390,844,'收礼示例.html'],[844,390,'收礼示例.html']]){
   const touch=width!==1280
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   p.setDefaultTimeout(8000)
   await p.goto(pathToFileURL(file).href)
   await p.keyboard.press('Escape')
   await p.click('#spread')
   await p.waitForFunction(()=>progress===1 && spin>.15)
   const capture=()=>p.evaluate(()=>[...photos,...balls].map(o=>o.position.toArray()))
   const a=await capture()
   await p.waitForTimeout(520)
   const b=await capture()
   assert(a.every((v,i)=>v.some((n,k)=>Math.abs(n-b[i][k])>.001)))
   assert(await p.evaluate(()=>!root.getObjectByName('gift-shadow').visible && lightPath.visible))
   await p.screenshot({path:'docs/07_首版验收/飞舞'+width+'.jpg',quality:94})
   const [x,y,index]=await p.evaluate(()=>{
    const points=photos.map(photo=>photo.getWorldPosition(new V()))
    const i=points.reduce((best,v,j)=>v.z>points[best].z?j:best,0)
    const q=points[i].project(camera)
    return [(1+q.x)*innerWidth/2,(1-q.y)*innerHeight/2,i]
   })
   await (touch?p.touchscreen.tap(x,y):p.mouse.click(x,y))
   await p.waitForSelector('#album[open]')
   assert.equal(await p.textContent('#counter'),(index+1)+' / 6')
   const frozen=await capture()
   await p.waitForTimeout(360)
   assert.deepEqual(await capture(),frozen)
   await p.click('#dismiss')
   await p.waitForTimeout(340)
   assert.notDeepEqual(await capture(),frozen)
   await p.click('#spread')
   await p.waitForFunction(()=>progress===0)
   assert(await p.evaluate(()=>spin===0&&root.getObjectByName('gift-shadow').visible&&balls.concat(photos).every(o=>o.position.equals(o.userData.home))))
   assert.deepEqual(errors,[])
   console.log('Orbit passed',width)
   await p.close()
  }
 }finally{await browser.close()}
})()
