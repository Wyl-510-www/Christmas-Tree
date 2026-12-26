// Run with node tests/run.cjs receipt. New browser contexts isolate every draft.
// Reduced motion exercises the final geometry without sleeping through the show.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {join,resolve}=require('node:path')
const {tmpdir}=require('node:os')
const fs=require('node:fs')
const assert=require('node:assert/strict')

const desktop=[[1920,1080],[1440,900],[1280,800]]
const mobile=[[430,932],[390,844],[375,667],[320,568],[844,390]]
const standard=[
 '致我的男朋友',
 '其实和你在一起之后，\n我开始期待很多很平常的事情。\n一起吃饭、散步、出去玩，\n还有一起过各种奇奇怪怪的节日。\n\n偶尔也会想，\n要是以后每年都能这样，好像也挺不错的。\n\n至于今年的圣诞礼物，\n本来想送你一个超级可爱的东西，\n但是快递员说活人不能寄。\n\n所以，给你准备了别的。',
 '带了一点点我的小私心。',
 '看上了一枚戒指，',
 '觉得你戴着应该很好看。\n\n当然，也有一点点私心。\n\n希望你偶尔低头看见它的时候，\n能顺便想起我。\n\n不用太频繁，\n一天八百次就行。'
]
const custom=['收件人甲','自己的文字 <b>保留标签</b>\n\n'+'冬夜的路灯。\n'.repeat(100)+'最后一行','署名乙','一封私信','\u201c收到了吗？\u201d\n\n'+'一张明信片。\n'.repeat(26)+'最后一句。']
const replies=['嗯？还需要考虑？','给你三秒钟重新组织语言。','戒指都买了。','算了，我替你选。']
const fields=['toName','message','fromName','caption','note']
const errors=[]
async function open(browser,file,touch,[width,height]){
 const p=await browser.newPage({offline:true,reducedMotion:'reduce',isMobile:touch,hasTouch:touch,viewport:{width,height}})
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{
  if(/^https?:/.test(r.url())||r.url().startsWith('file:')&&r.resourceType()!=='document')
   errors.push('Unexpected dependency '+r.url().slice(0,100))
 })
 p.on('console',msg=>{if(/Shader Error|WebGL.*CONTEXT_LOST/i.test(msg.text()))errors.push(msg.text())})
 await p.goto(pathToFileURL(resolve(file)).href)
 await p.waitForFunction(()=>window.storyMode&&!$('spread').disabled&&!$('edit').disabled)
 return {p,press:id=>p.locator('#'+id)[touch?'tap':'click']()}
}

async function settle(p){
 await p.evaluate(async()=>{
  await document.fonts.ready
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
 })
}

// Check the transformed DOM rectangles after layout. A scrollable long letter
// is allowed, while a clipped final line or an overlapping button is not.
async function verifyLayout(p,stage,count){
 await settle(p)
 const failures=await p.evaluate(({stage,count})=>{
  const bad=[]
  function rect(el,name){
   const r=el.getBoundingClientRect()
   if(r.width<=0||r.height<=0||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
     getComputedStyle(el).visibility==='hidden'||Number(getComputedStyle(el).opacity)<.8)
    bad.push(name+' hidden or cropped '+JSON.stringify(r))
   return {...r.toJSON(),name}
  }
  const boxes=[]
  function insert(r){
   for(const q of boxes){
    const dx=Math.min(r.right,q.right)-Math.max(r.left,q.left)
    const dy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)
    if(dx>.5&&dy>.5)bad.push(r.name+' overlaps '+q.name+' by '+dx.toFixed(1)+' × '+dy.toFixed(1))
   }
   boxes.push(r)
  }
  const caption=$(stage==='signed'?'signed':stage==='letter'?'words':'card')
  insert(rect(caption,caption.id))
  if(caption.scrollWidth>caption.clientWidth+2)bad.push('horizontal overflow '+caption.id)
  if(caption.scrollHeight>caption.clientHeight+2){
   const end=caption.scrollHeight-caption.clientHeight
   caption.scrollTop=end
   if(stage==='signed'||!['auto','scroll'].includes(getComputedStyle(caption).overflowY)||
    Math.abs(end-caption.scrollTop)>2)bad.push('cannot read final line '+caption.id)
   caption.scrollTop=0
  }
  const buttons=stage==='letter'?['back','openGift']:stage==='signed'?['back','replay']:['accept','think','back','replay']
  for(const id of buttons){
   const b=$(id),r=rect(b,id)
   insert(r)
   const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   if(!b.contains(hit)||b.disabled||b.scrollWidth>b.clientWidth+2)bad.push('unusable button '+id)
  }
  if(stage==='gift'&&$('tease').textContent)insert(rect($('tease'),'tease'))
  if(stage==='signed'){
   const papers=[...document.querySelectorAll('#stardust .memory-print')]
   if(photos.length!==count||papers.length!==(count?12:0))bad.push('photos '+photos.length+', heart prints '+papers.length)
   for(const [i,paper] of papers.entries())insert(rect(paper,'print '+i))
   for(const el of caption.children)if(!el.hidden)rect(el,el.tagName)
  }
  return bad
 },{stage,count})
 assert.deepEqual(failures,[],JSON.stringify({stage,count,...p.viewportSize(),failures}))
}

async function present({p,press},count,words=standard,replay=false){
 if(!replay)await press('spread')
 await p.waitForFunction(()=>progress===1)
 assert.equal(await p.isVisible('#browse'),count>0)
 await press('wish')
 await p.waitForFunction(()=>storyMode()==='letter'&&!$('openGift').disabled)
 assert.equal(await p.textContent('#letter h2'),'给我最爱的男孩')
 assert.deepEqual(await p.locator('#words > p').allTextContents(),words.slice(0,3))
 await verifyLayout(p,'letter',count)
 await press('openGift')
 await p.waitForFunction(()=>storyMode()==='gift'&&!$('choices').hidden)
 assert.deepEqual(await p.locator('#card h2,#card p').allTextContents(),words.slice(3))
 assert.deepEqual(await p.locator('#choices button').allTextContents(),['喜欢，收下了','我再考虑考虑'])
 assert.equal(await p.textContent('#tease'),'')
 assert.equal(await p.locator('#giftCanvas').count(),1)
 assert(await p.isVisible('#giftCanvas'))
 await verifyLayout(p,'gift',count)
}

async function sign({p,press},count,reluctant){
 if(reluctant){
  for(const [i,text] of replies.entries()){
   await press('think')
   assert.equal(await p.textContent('#tease'),text)
   assert.equal(await p.textContent('#think'),i<3?'我再考虑考虑':'那就勉强收下吧')
   assert.equal(await p.evaluate(()=>storyMode()),'gift')
  }
  await verifyLayout(p,'gift',count)
 }
 await press(reluctant?'think':'accept')
 await p.waitForFunction(()=>storyMode()==='signed'&&!$('signed').hidden)
 assert(await p.isHidden('#choices')&&await p.isHidden('#card')&&await p.isHidden('#giftCanvas'))
 assert.deepEqual(await p.locator('#signed h2,#signed p,#signed b').allTextContents(),[
  reluctant?'勉强签收成功。':'签收成功！',
  reluctant?'嘴还挺硬。\n手倒是伸得挺快。':'戒指归你，\n夸我眼光好的任务也归你。',
  '圣诞快乐，男朋友。'
 ])
 assert.equal(await p.isVisible('#signed small'),!reluctant)
 if(!reluctant)assert.equal(await p.textContent('#signed small'),'明年的圣诞节，我也提前预约啦。')
 await verifyLayout(p,'signed',count)
}

async function home({p,press}){
 await press('back')
 await p.waitForFunction(()=>storyMode()==='tree'&&!progress&&!target)
 assert(await p.evaluate(()=>!$('stardust')&&!$('prints').childElementCount&&$('story').hidden&&photos.every(print=>print.visible)))
}

async function exerciseSample(browser,touch,dimensions){
 const ui=await open(browser,'收礼示例.html',touch,dimensions[0])
 const {p,press}=ui
 try{
  assert(await p.isHidden('#edit'))
  for(const [width,height] of dimensions){
   await p.setViewportSize({width,height})
   await present(ui,6)
   await sign(ui,6,false)
   await press('replay')
   await present(ui,6,standard,true)
   await sign(ui,6,true)
   await home(ui)
   console.log('Dual receipt, replay, return',width,height)
  }
 }finally{await p.close()}
}

async function exerciseExport(browser,dir){
 const ui=await open(browser,'暮紫星河.html',false,[1280,800])
 const {p,press}=ui
 const tab=i=>p.locator('#tabs button').nth(i).click()
 const dest=join(dir,'standalone.html')
 try{
  // Build disposable, distinct images in memory. No original files or drafts.
  const fixtures=await p.evaluate(()=>Array.from({length:12},(_,i)=>{
   const c=document.createElement('canvas')
   c.width=240;c.height=180
   const g=c.getContext('2d')
   g.fillStyle='hsl('+i*30+' 40% 42%)';g.fillRect(0,0,c.width,c.height)
   return c.toDataURL().split(',')[1]
  }))
  const files=fixtures.map((data,i)=>({name:i+'.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')}))
  for(const count of [0,1,12]){
   await p.setViewportSize({width:1280,height:800})
   await press('edit');await tab(1)
   if(!count)await press('empty')
   else await p.setInputFiles('#files',count===1?files.slice(0,1):files.slice(1))
   await p.waitForFunction(n=>!$('studio').inert&&photos.length===n,count)
   if(count===12){
    await tab(2)
    for(const [i,id] of fields.entries())await p.fill('#'+id,custom[i])
    await tab(3)
    const [gift]=await Promise.all([p.waitForEvent('download'),press('sendFile')])
    await gift.saveAs(dest)
    break
   }
   await press('done')
   await present(ui,count)
   await sign(ui,count,false)
   for(const [width,height] of [...mobile,...desktop]){
    await p.setViewportSize({width,height})
    await verifyLayout(p,'signed',count)
   }
   await home(ui)
  }
 }finally{await p.close()}
 const viewer=await open(browser,dest,true,[320,568])
 try{
  const {p,press}=viewer
  assert(await p.isHidden('#edit'))
  await present(viewer,12,custom)
  await sign(viewer,12,false)
  for(const [width,height] of [...desktop,...mobile]){
   await p.setViewportSize({width,height})
   await verifyLayout(p,'signed',12)
  }
  await press('replay')
  await present(viewer,12,custom,true)
  await sign(viewer,12,true)
  await home(viewer)
  assert.deepEqual(await p.evaluate(ids=>ids.map(id=>$(id).value),fields),custom)
 }finally{await viewer.p.close()}
 console.log('0/1/12 photos, custom long letter and card, isolated offline export passed')
}

;(async()=>{
 const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']}:{channel:'chrome'})
 const dir=fs.mkdtempSync(join(tmpdir(),'receipt-'))
 try{
  await exerciseSample(browser,false,desktop)
  await exerciseSample(browser,true,mobile)
  await exerciseExport(browser,dir)
  assert.deepEqual(errors,[])
 }finally{
  await browser.close()
  fs.rmSync(dir,{recursive:true,force:true})
 }
})()
