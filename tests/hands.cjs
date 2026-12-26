const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
function installLandmarks(){
 window.simulateHand=(kind,x=.5,y=.5,scale=1)=>{
  const hand=Array.from({length:21},()=>({x,y:y+.2}))
  hand[0]={x,y:y+.4}
  hand[5].x-=.07
  hand[17].x+=.07
  hand[4]={x:x+.16,y:y+.2}
  for(const i of [8,12,16,20]){
   hand[i-2]={x,y:y+.13}
   hand[i]={x,y:kind==='open'||(i===8&&kind!=='fist')?y:y+.23}
  }
  if(kind==='pinch')hand[4]={x,y}
  if(kind==='curved'){
   hand[8]={x,y:y+.17}
   hand[4]={...hand[8]}
  }
  for(const point of hand){
   point.x=x+(point.x-x)*scale
   point.y=y+(point.y-y)*scale
  }
  if(kind==='heart'){
   hand[4].x=x
   const other=structuredClone(hand)
   hand[0].x-=.2
   other[0].x+=.2
   window.points=[hand,other]
  }else window.points=[hand]
 }
}

// Deterministic controller tests can also run without a graphics context:
// node tests/hands.cjs --logic. The regular suite still starts the real
// MediaPipe model in Chrome before switching to the same synthetic poses.
async function checkController(){
 const fs=require('node:fs'),vm=require('node:vm')
 let now=0,worker,mode='tree',tries=0,index=0
 const nodes={}
 function $(id){
  if(id==='overture')return null
  return nodes[id]??={
   hidden:true,style:{},dataset:{},append(){},setAttribute(){},querySelector:$,
   classList:{add(){this.aimed=true},remove(){this.aimed=false}},
   click(){this.onclick()},
   getBoundingClientRect(){
    const x=['think','replay'].includes(id)?500:300
    return {left:x,right:x+130,top:500,bottom:542,width:130,height:42}
   }
  }
 }
 const track={stop(){this.stopped=true}}
 const ctx={
  $,document:{addEventListener(){},body:{append(){}},createElement:()=>$('element'+Object.keys(nodes).length)},
  navigator:{mediaDevices:{getUserMedia:async()=>({getVideoTracks:()=>[track],getTracks:()=>[track]})}},
  Blob,URL,structuredClone,performance:{now:()=>now},setTimeout(){},clearTimeout(){},addEventListener(){},
  Worker:class{constructor(){worker=this}postMessage(){}terminate(){this.stopped=true}},
  storyMode:()=>mode,aimPhoto:(px,py)=>px&&ctx.target?{px,py}:null,
  pickHandPhoto(){return $('album').open=true},dismissPhoto(){$('album').open=false},
  drag:false,target:0,progress:0,angle:0,momentum:0,innerWidth:960,innerHeight:720,
  motionPreference:{matches:true},clamp:(x,a,b)=>Math.min(b,Math.max(a,x))
 }
 Object.assign($('video'),{videoWidth:640,videoHeight:480,play:async()=>{}})
 $('handAssets').textContent='[]'
 $('spread').onclick=()=>ctx.progress=ctx.target=1-ctx.target
 $('next').onclick=()=>index++
 $('prev').onclick=()=>index--
 $('wish').onclick=()=>{mode='return';ctx.target=ctx.progress=0}
 $('openGift').onclick=()=>{mode='gift';$('choices').hidden=false}
 $('back').onclick=()=>{mode='tree';ctx.target=ctx.progress=0}
 $('think').onclick=()=>{tries++}
 $('accept').onclick=()=>{mode='signed'}
 $('replay').onclick=()=>{mode='tree';ctx.target=ctx.progress=1}
 ctx.window=ctx
 vm.createContext(ctx)
 for(const file of ['copy','hands'])vm.runInContext(fs.readFileSync('src/'+file+'.js','utf8'),ctx)
 vm.runInContext('('+installLandmarks.toString()+')()',ctx)
 await ctx.startHands()
 await ctx.startHands()
 function show(kind,count=12,x=.5,y=.5,scale=1){
  if(kind==='none')ctx.points=[]
  else if(kind)ctx.simulateHand(kind,x,y,scale)
  for(let i=0;i<count;i++){
   now+=60
   worker.onmessage({data:{points:ctx.points}})
  }
 }
 function aim(id){
  const r=$(id).getBoundingClientRect(),x=.9-.8*(r.left+65)/960,y=.1+.8*(r.top+21)/720
  show('point',6,x,y)
  assert($(id).classList.aimed,id+' not aimed')
  show('pinch',9,x,y)
 }
 // An index that is folded in depth must not look like an open hand.
 ctx.simulateHand('open')
 ctx.points[0][8].z=.5
 ctx.points[0][6].z=-.15
 show(null)
 assert.equal(ctx.target,0)
 show('open',2);show('open',1,.62);assert(ctx.angle<0)
 show('open',13,.62);assert.equal(ctx.target,1)
 for(const scale of [.45,.7,1,1.2]){
  show('point',4);show('curved',5,.5,.5,scale)
  assert.equal($('album').open,true)
  show('fist');assert.equal($('album').open,true)
  show('open',4,.4,.3)
  show('open',1,.64,.3);show('open',2,.4,.3);assert.equal(index,0)
  show('open',7,.64,.3);assert.equal(index,1)
  show('open',7,.42,.3);assert.equal(index,0)
  show('open',4,.42,.56);assert.equal($('album').open,false)
 }
 show('point',3);show('pinch',5);assert.equal($('album').open,true)
 show('open',4);show('fist',24);assert.equal($('album').open,false);assert.equal(ctx.target,1)
 show('none',10);show('fist');assert.equal(ctx.target,0)
 show('heart',12,.3,.3);assert.equal(mode,'return')
 assert(Math.abs(ctx.heartOrigin.x-.75)<.001&&Math.abs(ctx.heartOrigin.y-.375)<.001)
 mode='letter';show('heart');show('open')
 assert.equal(mode,'gift')
 aim('think');ctx.points[0][4].x+=.054;show(null,5);ctx.points[0][4].x-=.054
 show(null,9);assert.equal(tries,1)
 // Curling the thumb into a fist after a selection cannot close the gift.
 show('fist',15);assert.equal(mode,'gift')
 aim('accept');assert.equal(mode,'signed')
 show('fist',15);assert.equal(mode,'signed')
 aim('replay');assert.equal(mode,'tree');show(null,9);assert.equal($('album').open,false)
 show('heart');assert.equal(mode,'return');mode='letter';show('heart');show('open')
 aim('accept');assert.equal(mode,'signed');aim('back');assert.equal(mode,'tree');assert.equal(ctx.target,0)
 // An open palm that predates the letter cannot trigger the gift.
 show('heart');assert.equal(mode,'return');show('open',10);show('none',2);mode='letter';show('open',24)
 assert.equal(mode,'letter');show('fist');assert.equal(mode,'tree')
 await $('hands').onclick()
 assert(worker.stopped&&track.stopped)
 console.log('Gesture state machine passed ('+now+' ms simulated)')
}

;(async()=>{
 await checkController()
 if(process.argv.includes('--logic'))return
 const {chromium}=require('playwright-core')
 const b=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
 try{
  const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:960,height:720}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.addInitScript(()=>{
   // Run a real model pass on the test stream, then substitute deterministic landmarks.
   const post=Worker.prototype.postMessage
   Worker.prototype.postMessage=function(...args){
    if(args[0].frame&&window.points){
     args[0].frame.close()
     this.onmessage({data:{points:window.points}})
    }else post.apply(this,args)
   }
  })
  await p.goto(pathToFileURL(process.cwd()+'/暮紫星河.html').href)
  const start=async()=>{
   await p.waitForFunction(()=>document.querySelector('#handBox strong').textContent==='请举手入镜')
  }
  await start()
  await p.evaluate(installLandmarks)
  await p.evaluate(()=>{
   window.track=document.querySelector('#handBox video').srcObject.getVideoTracks()[0]
   simulateHand('open')
  })
  await p.waitForFunction(()=>document.querySelector('#handBox strong').textContent.includes('张掌'))
  await p.evaluate(()=>simulateHand('open',.62))
  await p.waitForFunction(()=>angle<-.1&&target===0)
  await p.waitForFunction(()=>progress===1)
  await p.evaluate(()=>{window.before=angle;simulateHand('open',.37)})
  await p.waitForFunction(()=>angle>window.before+.1)
  await p.evaluate(()=>{
   const pt=photos[0].getWorldPosition(new V()).project(camera)
   window.xy=[.5-.4*pt.x,.5-.4*pt.y]
   simulateHand('point',...xy)
  })
  await p.waitForFunction(()=>!$('handStar').hidden)
  // A small palm at a distance should produce the same decision.
  await p.evaluate(()=>simulateHand('curved',...xy,.54))
  await p.waitForFunction(()=>$('album').open)
  // A lingering pinch that briefly looks like a fist must not dismiss the photo.
  await p.evaluate(()=>simulateHand('fist'))
  await p.waitForTimeout(650)
  assert(await p.evaluate(()=>$('album').open))
  const counter=()=>p.locator('#counter').textContent()
  const first=await counter()
  const wave=async(x,y=.3,delay=260)=>{
   await p.evaluate(([x,y])=>simulateHand('open',x,y),[x,y])
   await p.waitForTimeout(delay)
  }
  await wave(.4)
  await wave(.64,.3,420)
  assert.notEqual(await counter(),first)
  await wave(.42,.3,420)
  assert.equal(await counter(),first)
  await wave(.42,.56)
  await p.waitForFunction(()=>!$('album').open)
  await p.waitForTimeout(700)
  assert.equal(await p.evaluate(()=>target),1)
  await p.evaluate(()=>simulateHand('point',...xy))
  await p.waitForFunction(()=>!$('handStar').hidden)
  await p.evaluate(()=>simulateHand('pinch',...xy,1.2))
  await p.waitForFunction(()=>$('album').open)
  await wave(.5)
  await p.evaluate(()=>simulateHand('fist'))
  await p.waitForFunction(()=>!$('album').open)
  await p.waitForTimeout(500)
  assert.equal(await p.evaluate(()=>target),1)
  await p.evaluate(()=>window.points=[])
  await p.waitForFunction(()=>document.querySelector('#handBox strong').textContent==='请举手入镜')
  await p.waitForTimeout(380)
  await p.evaluate(()=>simulateHand('fist'))
  await p.waitForFunction(()=>progress===0)
  await p.evaluate(()=>simulateHand('heart'))
  const mode=name=>p.waitForFunction(m=>$('handBox').dataset.mode===m,name)
  const letter=async()=>{
   await mode('letter')
   await p.waitForFunction(()=>!$('story').hidden&&!$('openGift').disabled)
   assert.equal(await p.evaluate(()=>track.readyState),'live')
  }
  const gift=async()=>{
   await wave(.5)
   await mode('gift')
   await p.waitForFunction(()=>!$('card').hidden&&!$('choices').hidden)
  }
  const choose=async id=>{
   await p.evaluate(id=>{
    const r=$(id).getBoundingClientRect()
    window.aimXY=[.9-.8*(r.x+r.width/2)/innerWidth,.1+.8*(r.y+r.height/2)/innerHeight]
    simulateHand('point',...aimXY)
   },id)
   await p.waitForFunction(id=>$(id).classList.contains('aimed')&&!$('handStar').hidden,id)
   await p.waitForTimeout(240)
   await p.evaluate(()=>simulateHand('pinch',...aimXY))
  }
  await letter()
  await gift()
  await choose('think')
  await p.waitForFunction(()=>$('tease').textContent==='嗯？还需要考虑？')
  // A noisy held pinch, with a gap above the entry threshold, must count once.
  await p.evaluate(()=>points[0][4].x+=.054)
  await p.waitForTimeout(280)
  await p.evaluate(()=>simulateHand('pinch',...aimXY))
  await p.waitForTimeout(350)
  assert.equal(await p.textContent('#tease'),'嗯？还需要考虑？')
  await choose('accept')
  await mode('signed')
  assert.equal(await p.textContent('#signed h2'),'签收成功！')
  await p.waitForTimeout(620)
  assert.equal(await p.evaluate(()=>storyMode()),'signed')
  await choose('replay')
  await mode('tree')
  await p.waitForFunction(()=>progress===1)
  await p.waitForTimeout(350)
  assert.equal(await p.evaluate(()=>$('album').open),false)
  await p.evaluate(()=>simulateHand('heart'))
  await letter()
  await gift()
  await choose('accept')
  await mode('signed')
  await choose('back')
  await mode('tree')
  assert.equal(await p.evaluate(()=>target),0)
  for(const visitGift of [false,true]){
   await p.evaluate(()=>simulateHand('heart'))
   await letter()
   if(visitGift)await gift()
   await p.evaluate(()=>simulateHand('fist'))
   await mode('tree')
   await p.waitForFunction(()=>$('story').hidden)
   assert.equal(await p.evaluate(()=>track.readyState),'live')
  }
  await p.evaluate(()=>window.points=[])
  await p.evaluate(()=>window.track=document.querySelector('#handBox video').srcObject.getVideoTracks()[0])
  await p.click('#handBox button')
  assert.equal(await p.evaluate(()=>track.readyState),'ended')
  await p.evaluate(()=>navigator.mediaDevices.getUserMedia=async()=>{throw Error('denied')})
  await p.click('#more')
  await p.click('#hands')
  await p.waitForFunction(()=>document.querySelector('#handBox strong').textContent.includes('未授权'))
  await p.click('#handBox button')
  await p.click('#edit')
  await p.locator('#tabs button').last().click()
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#sendFile')])
  const path=require('node:path'),fs=require('node:fs')
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'tree-gift-'))
  try{
   const gift=path.join(dir,'gift.html')
   await file.saveAs(gift)
   await p.setViewportSize({width:320,height:568})
   await p.goto(pathToFileURL(gift).href)
   await start()
   await p.evaluate(()=>{
    window.track=document.querySelector('#handBox video').srcObject.getVideoTracks()[0]
    window.dispatchEvent(new Event('pagehide'))
   })
   assert.equal(await p.evaluate(()=>track.readyState),'ended')
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
