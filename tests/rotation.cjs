const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

;(async () => {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const portrait = {width:390,height:844}, landscape = {width:844,height:390}
    const page = await browser.newPage({viewport:portrait, isMobile:true, hasTouch:true, deviceScaleFactor:2})
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(pathToFileURL(process.cwd()+'/暮紫星河.html').href)
    await page.tap('#overture')
    const resize = async size => {
      await page.setViewportSize(size)
      await page.waitForFunction(({width,height}) => view.width===width*2 && view.height===height*2, size)
    }
    await resize(portrait)
    const homes = () => page.evaluate(()=>balls.concat(photos).map(o=>o.userData.home.toArray()))
    const before = await homes()
    const {x,y,step} = await page.evaluate(()=>{
      const b=balls.filter(b=>b.position.y>1.5).sort((a,b)=>b.position.z-a.position.z)[0]
      const v=b.getWorldPosition(new V()).project(camera)
      return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2,step:unit}
    })
    const session = await page.context().newCDPSession(page)
    const touch = (type,dx=0)=>session.send('Input.dispatchTouchEvent',{
      type,touchPoints:type==='touchEnd'?[]:[{x:x+dx*step,y}]
    })
    await touch('touchStart')
    for(const dx of [.42,-.42,.65,-.65]){
      await touch('touchMove',dx)
      if(await page.evaluate(()=>drag?.valid)) break
    }
    assert(await page.evaluate(()=>drag?.valid), "expected a valid pending drop")
    assert.notDeepEqual(await homes(), before)
    await resize(landscape)
    assert.equal(await page.evaluate(()=>drag===null), true, 'resize must cancel unfinished drag')
    await touch('touchEnd')
    assert.deepEqual(await homes(),before)
    assert.equal(await page.evaluate(()=>historyStack.length),0)
    await page.tap('#spread')
    await page.waitForFunction(()=>progress>0 && progress<1)
    await resize(portrait)
    await page.waitForFunction(()=>progress===1)
    await resize(landscape)
    await page.tap('#spread')
    await page.waitForFunction(()=>progress===0)
    await resize(portrait)
    assert.deepEqual(await homes(),before)
    assert(await page.evaluate(()=>balls.concat(photos).every(o=>o.position.equals(o.userData.home))))
    assert.deepEqual(errors,[])
    console.log('Rotation, interrupted touch, history and photo return passed')
  } finally { await browser.close() }
})()
