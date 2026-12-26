const assert = require('node:assert/strict')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright-core')

;(async()=>{
  const editor = '暮紫星河.html', gift = '收礼示例.html'
  const template = fs.readFileSync(editor,'utf8')
  const example = fs.readFileSync(gift,'utf8')
  assert.equal(example.replace(/(id="keepsake" type="application\/octet-stream">)[A-Za-z0-9+/=]+/, '$1'),template)
  assert(!/<script src=|<link rel="stylesheet"/.test(template))
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,
      deviceScaleFactor:3,reducedMotion:'reduce',offline:true})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.setDefaultTimeout(10000)
    const tap=id=>page.tap('#'+id)
    const volume=()=>page.inputValue('#musicVolume')
    for(const file of [editor,gift]){
      await page.goto(pathToFileURL(file).href)
      await page.waitForFunction(()=>!$('studio').inert && !$('spread').disabled)
      assert.equal(await page.textContent('h1'),file===editor?'绯红夜曲':'童话糖果')
      assert(await page.evaluate(()=>!$('overture') && view.width<=640 && !window.treeMarkup===isGift))
      if(file===editor){
        await tap('edit')
        assert.equal(await page.inputValue('#backdrop'),'nocturne')
        await tap('classic')
        assert.equal(await page.inputValue('#backdrop'),'candy')
        await page.selectOption('#backdrop','stars')
        assert.equal(await page.evaluate(()=>skyTheme),'stars')
        await page.selectOption('#backdrop','dusk')
        await tap('preview')
        await page.waitForFunction(()=>progress===1)
        await tap('spread')
        await page.waitForFunction(()=>progress===0)
        assert.equal(await page.evaluate(()=>skyTheme),'dusk')
      }
      assert(await page.isHidden('#undo'))
      assert(await page.evaluate(()=>receiving() && $('tip').textContent===hint()))
      const start=await volume()
      await tap('music')
      assert(await page.isHidden('#musicImport'))
      assert.equal(await page.textContent('#musicStatus'),'循环播放')
      await page.locator('#musicVolume').press('End')
      assert.equal(await volume(),'100')
      await tap('musicClose')
      if(file===editor){
        await tap('edit')
        assert.equal(await volume(),start)
        assert(await page.isVisible('#undo'))
      }else{
        assert(await page.isHidden('#edit'))
        assert(await page.isHidden('#notice'))
      }
    }
    assert.deepEqual(errors,[])
  } finally {await browser.close()}
})()
