const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await Promise.all([[1280,800],[390,844],[844,390],[320,568]].map(async ([width,height])=>{
   const touch=width!==1280
   const page=await browser.newPage({reducedMotion:'reduce',viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
   page.setDefaultTimeout(10000)
   const errors=[],requests=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   page.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(r.url().slice(0,100))})
   const press=id=>page[touch?'tap':'click']('#'+id)
   const shot=name=>page.screenshot({path:'docs/07_首版验收/'+name+width+'.jpg',quality:90})
   const wait=ms=>page.waitForTimeout(ms)
   await page.goto(pathToFileURL(process.cwd()+'/暮紫星河.html').href)
   await page.waitForFunction(()=>window.storyFrame!==undefined)
   await wait(450)
   await shot('home')
   await press('spread')
   await page.waitForFunction(()=>progress===1)
   await shot('orbit')
   const point=await page.evaluate(()=>{
    const p=photos[0].getWorldPosition(new V()).project(camera)
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
   })
   await (touch?page.touchscreen.tap(...point):page.mouse.click(...point))
   await page.waitForSelector('#album[open]')
   await press('next')
   await shot('photo')
   await press('dismiss')
   await press('left')
   await press('right')
   await press('browse')
   await press('prev')
   assert.equal(await page.textContent('#counter'),'6 / 6')
   const swipe=async(dx,dy)=>{
    const {x,y,width:w,height:h}=await page.locator('#enlarged').boundingBox()
    const cx=x+w/2,cy=y+h/2
    if(touch){
     const session=await page.context().newCDPSession(page)
     for(const [type,touchPoints] of [['touchStart',[{x:cx,y:cy}]],['touchMove',[{x:cx+dx,y:cy+dy}]],['touchEnd',[]]]){
      await session.send('Input.dispatchTouchEvent',{type,touchPoints})
     }
     await session.detach()
    }else{
     await page.mouse.move(cx,cy)
     await page.mouse.down()
     await page.mouse.move(cx+dx,cy+dy)
     await page.mouse.up()
    }
   }
   await swipe(-80,0)
   assert.equal(await page.textContent('#counter'),'1 / 6')
   await swipe(80,0)
   assert.equal(await page.textContent('#counter'),'6 / 6')
   await swipe(0,85)
   await page.waitForSelector('#album',{state:'hidden'})
   await press('wish')
   await page.waitForSelector('#letter')
   await wait(1900)
   await shot('wish')
   await press('openGift')
   await wait(2150)
   await shot('gift')
   await press('replay')
   await page.waitForFunction(()=>progress===1)
   await press('wish')
   await press('reset')
   await page.waitForFunction(()=>!progress&&!target)
   await page.evaluate(()=>{for(let i=0;i<11;i++)$('spread').click()})
   await press('wish')
   await press('openGift')
   await press('back')
   assert(await page.evaluate(()=>!target&&!progress&&photos.every(p=>p.visible&&p.position.equals(p.userData.home))&&document.querySelectorAll('#prints img').length===0))
   assert.deepEqual(errors,[])
   assert.equal(requests.length,1)
   console.log(width,'passed')
   await page.close()
  }))
 }finally{await browser.close()}
})()
