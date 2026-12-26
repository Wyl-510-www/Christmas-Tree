const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({offline:true,hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'no-preference'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.setDefaultTimeout(9000)
  const style=()=>p.evaluate(()=>['crown','silk','bauble'].map(id=>$(id).selectedIndex))
  await p.goto(pathToFileURL('收礼示例.html').href)
  await p.waitForFunction(()=>$('overture')&&!$('studio').inert)
  assert(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgb(0, 0, 0)'&&[$('sky'),document.querySelector('.sky-drift')].every(o=>getComputedStyle(o).opacity==='0')&&flakes.every(o=>!o.visible)))
  await p.tap('#overture')
  assert(await p.evaluate(()=>getComputedStyle($('sky')).opacity==='1'&&flakes.every(o=>o.visible)))
  assert.deepEqual(await style(),[3,3,5])
  const homes=()=>p.evaluate(()=>balls.map(b=>b.userData.home.toArray()))
  const initial=await homes()
  for(const [i,mark] of [[10,'♥'],[3,'♪'],[5,'✧'],[0,'✶'],[6,'✦'],[7,'❄']]){
   const xy=await p.evaluate(i=>{
    const pt=balls[i].getWorldPosition(new V()).project(camera)
    return [(1+pt.x)*innerWidth/2,(1-pt.y)*innerHeight/2]
   },i)
   await p.touchscreen.tap(...xy)
   await p.waitForFunction(m=>[...document.querySelectorAll('.charm-spark')].some(o=>o.textContent===m),mark)
  }
  await p.waitForFunction(()=>!document.querySelector('.charm-spark'))
  assert.deepEqual(await homes(),initial)
  await p.goto(pathToFileURL('暮紫星河.html').href)
  await p.tap('#overture');await p.tap('#edit');await p.tap('#classic')
  for(let i=0;i<6;i++){
   const indices=[i%5,i%5,i]
   for(const [k,id] of ['crown','silk','bauble'].entries())await p.selectOption('#'+id,{index:indices[k]})
   assert.deepEqual(await style(),indices)
   assert.equal(await p.evaluate(()=>balls.filter(o=>!o.visible).length),i<2?0:23)
  }
  await p.selectOption('#crown',{index:4});await p.selectOption('#silk',{index:3})
  await p.waitForFunction(()=>$('saveState').textContent.includes('已保存'))
  await p.reload();await p.waitForFunction(()=>$('saveState').textContent.includes('已恢复'))
  assert.deepEqual(await style(),[4,3,5])
  assert.deepEqual(errors,[])
  await p.close()
 }finally{await browser.close()}
})()
