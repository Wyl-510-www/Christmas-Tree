const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  for(const file of ['index.html','暮紫星河.html',...process.argv.slice(2)]){
   const p=await b.newPage({viewport:{width:file==='index.html'?1280:390,height:844}})
   const errors=[]
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   await p.goto(pathToFileURL(file).href)
   await p.waitForFunction(()=>!!document.getElementById('overture'))
   await p.waitForFunction(()=>!view.style.maskImage&&!view.nextElementSibling.matches('canvas'))
   await p.click('#more')
   await p.click('#introReplay')
   assert(await p.evaluate(()=>!!document.getElementById('overture')))
   const box=await p.locator('#spread').boundingBox()
   await p.mouse.click(box.x+box.width/2,box.y+box.height/2)
   assert(await p.evaluate(()=>!target&&!document.getElementById('overture')))
   if(file==='暮紫星河.html'){
    await p.click('#edit')
    await p.evaluate(()=>{
     $('light').value=73
     $('light').dispatchEvent(new Event('change'))
    })
    await p.click('#preview')
    await p.keyboard.press('Escape')
   }else await p.click('#spread')
   await p.waitForFunction(()=>progress===1)
   assert.equal(await p.evaluate(()=>view.style.maskImage),'')
   assert.equal(await p.textContent('h1'),file==='收礼示例.html'?'童话糖果':'绯红夜曲')
   if(file==='暮紫星河.html'){
    assert.equal(await p.evaluate(()=>glints.material.opacity),.73)
    assert(await p.evaluate(()=>receiving()))
    await p.click('#spread')
    await p.waitForFunction(()=>progress===0)
    assert(await p.isHidden('#undo'))
    await p.click('#edit')
    assert.equal(await p.evaluate(()=>receiving()),false)
   }
   assert.deepEqual(errors,[])
   console.log('PASS',file)
   await p.close()
  }
 }finally{await b.close()}
})()
