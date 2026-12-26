const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const [width,height] of [[1280,800],[390,844]]){
 const mobile=width<600,p=await b.newPage({reducedMotion:'reduce',viewport:{width,height},hasTouch:mobile,isMobile:mobile});
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
 await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
 await p.waitForTimeout(900)
 console.log(await p.evaluate(()=>[renderer.info.render,renderer.info.memory,view.getContext('webgl2').getParameter(7937)]))
 const snap=async name=>p.screenshot({path:'docs/04_场景原型/'+name+width+'.jpg',quality:88})
 await snap('front')
 if(process.argv[2]==='quick')continue
 const point=await p.evaluate(()=>{
 let b=balls.filter(b=>b.position.y>1.5&&b.position.z>1).sort((a,b)=>b.position.z-a.position.z)[0]
 let v=b.getWorldPosition(new V()).project(camera)
 let x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
 return {x,y}
 })
 const c=await p.context().newCDPSession(p)
 async function move(x,y,dx,dy){
 if(mobile){for(const type of ['touchStart','touchMove','touchEnd'])await c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+(type==='touchMove'?dx:0),y:y+(type==='touchMove'?dy:0)}]})}
 else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy);await p.mouse.up()}
 }
 const homes=()=>p.evaluate(()=>balls.map(b=>b.userData.home.toArray()))
 const start=await homes()
 await move(point.x,point.y,-point.x,-point.y);assert.deepEqual(await homes(),start)
 for(let dx of [.42,-.42,.65,-.65]){
 await move(point.x,point.y,dx*await p.evaluate(()=>unit),0)
 if(await p.evaluate(()=>historyStack.length))break
 }
 const edited=await homes();assert.notDeepEqual(start,edited)
 console.log('drag pass',width)
 await move(30,height*.43,width*.14,0);assert.ok(await p.evaluate(()=>angle>.3))
 assert.ok(await p.evaluate(()=>{
  angle=4*Math.PI;progress=.5;pose()
  const ok=photos.every(p=>Math.abs(p.rotation.y)<1)
  angle=progress=0;pose()
  $('reset').click();$('spread').click()
  return ok&&$('zoom').disabled
 }))
 await p.waitForFunction(()=>progress===1)
 await snap('orbit')
 await p.evaluate(()=>{$('spread').click()})
 await p.waitForFunction(()=>progress<.8)
 await p.evaluate(()=>{$('spread').click()})
 await p.waitForFunction(()=>progress===1)
 await p.evaluate(()=>{angle=.72;$('glow').click()});await p.waitForTimeout(200);await snap('side')
 await p.evaluate(()=>{$('reset').click();$('glow').click()})
 assert.equal(await p.evaluate(()=>{
 const a=balls.concat(photos);
 let max=0;
 for(let k=0;k<10;k++){
 for(let j of [0,.25,.5,.75,1,.75,.5,.25,0]){progress=j;pose()}
 max=Math.max(max,...a.map(o=>o.position.distanceTo(o.userData.home)))
 }
 progress=1;return max
 }),0)
 await p.evaluate(()=>$('spread').click());await p.waitForFunction(()=>progress===0)
 assert.deepEqual(edited,await homes())
 await p.evaluate(async()=>{
  for(let n=0;n<10;n++){
   $('spread').click()
   while(progress!==1) await new Promise(requestAnimationFrame)
   $('spread').click()
   while(progress!==0) await new Promise(requestAnimationFrame)
   if(balls.concat(photos).some(o=>!o.position.equals(o.userData.home)))throw Error('position drift')
  }
 })
 assert.deepEqual(edited,await homes())
 await p.evaluate(()=>{$('undo').click();$('zoom').click()});assert.deepEqual(start,await homes());await p.waitForTimeout(400);await snap('near')
 await p.evaluate(()=>{$('reset').click();$('stats').click()});await p.waitForTimeout(5000)
 console.log(await p.evaluate(()=>[frames.length,1000*frames.length/frames.reduce((a,b)=>a+b),frames.sort((a,b)=>a-b)[Math.ceil(frames.length*.95)-1]]))
 if(mobile){
 await p.setViewportSize({width:844,height:390});await p.evaluate(()=>$('stats').click());await p.waitForTimeout(350);await snap('landscape')
 }
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await b.close()}
})()
