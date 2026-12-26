// Reproducible local-only browser film. Frame stepping is not a FPS benchmark.
// Serve the project root, then e.g. FILM_URL=http://127.0.0.1:46854/index.html node tests/film.cjs
const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {mkdirSync,writeFileSync,renameSync}=require('node:fs')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')

const url=new URL(process.env.FILM_URL||'http://127.0.0.1:46854/index.html')
if(url.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('预览仅支持本机 HTTP')
const output=resolve(process.env.FILM_DIR||'docs/17_cinema')
const fps=Number(process.env.FILM_FPS||20)
const width=Number(process.env.FILM_WIDTH||1152)
const height=Number(process.env.FILM_HEIGHT||720)
const preview=process.argv.includes('--stills')
const limit=Number(process.env.FILM_LIMIT||Infinity)
const dt=1000/fps
assert(fps>=10&&fps<=60&&!(width%2)&&!(height%2))
mkdirSync(output,{recursive:true})
// Run the app's unmodified rAF loop on the capture clock. CSS animations,
// transitions and element.animate() use the same time, including onfinish.
function installClock(){
 const animations=new WeakMap(),queue=new Map()
 let now=1000,key=0
 window.requestAnimationFrame=fn=>{queue.set(++key,fn);return key}
 window.cancelAnimationFrame=id=>queue.delete(id)
 function sync(){
  for(const a of document.getAnimations()){
   if(!animations.has(a)){
    a.pause()
    animations.set(a,now)
   }
   if(a.playState==='finished')continue
   const age=now-animations.get(a),duration=a.effect?.getComputedTiming().endTime??Infinity
   if(age>=duration)a.finish()
   else a.currentTime=age
  }
 }
 window.captureFrame=async({id,step})=>{
  if(id){
   const el=document.getElementById(id)
   if(!el||el.disabled||!el.getClientRects().length||el.closest('[inert]'))throw Error('不可点击 '+id+' '+storyMode())
   el.click()
   sync()
  }
  now+=step
  const jobs=Array.from(queue.values())
  queue.clear()
  if(!jobs.length)throw Error('主动画循环已停止')
  for(const fn of jobs)fn(now)
  sync()
  if(id==='browse'||id==='next')await document.getElementById('enlarged').decode()
  return storyMode()
 }
 document.addEventListener('DOMContentLoaded',sync)
}
async function film(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-unsafe-swiftshader']})
 let ff,done
 try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon.ico'))errors.push(m.text().slice(0,500))})
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort())
  await page.addInitScript(installClock)
  await page.goto(url.href)
  await page.waitForFunction(()=>typeof window.storyMode==='function'&&!document.getElementById('edit').disabled,null,{polling:60,timeout:15000})
  await page.evaluate(()=>document.fonts.ready)
  const cdp=await page.context().newCDPSession(page)
  if(!preview){
   ff=spawn(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',resolve(output,'圣诞夜.tmp.mp4')],{stdio:['pipe','ignore','inherit']})
   await once(ff,'spawn')
   done=once(ff,'close')
   ff.stdin.on('error',e=>errors.push(e.message))
  }
  let frames=0
  const start=Date.now()
  const check=()=>{if(errors.length)throw Error(errors.join('\n'))}
  async function sequence(id,duration,stills={},skip=false){
   if(frames>=limit)return
   const step=preview||skip?100:dt
   const count=Math.round(duration/step)
   const captures=new Map(Object.entries(stills).map(([time,label])=>[Math.max(1,Math.round(Number(time)/step)),label]))
   let mode
   for(let i=1;i<=count&&frames<limit;i++){
    mode=await page.evaluate(data=>window.captureFrame(data),{step,id:i===1?id:null})
    check()
    const label=captures.get(i)
    if(skip||preview&&!label)continue
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:label?96:92,fromSurface:true,optimizeForSpeed:true})
    const buf=Buffer.from(data,'base64')
    if(label)writeFileSync(resolve(output,label+'.jpg'),buf)
    if(ff&&!ff.stdin.write(buf))await once(ff.stdin,'drain')
    frames++
   }
   console.log(id||'开场',mode,frames,'帧',Math.round((Date.now()-start)/1000)+' 秒')
  }
  await sequence(null,9700,{1100:'01-开场',4100:'02-金色光轨',6100:'03-点亮树顶',9000:'04-树下'})
  await sequence('spread',6700,{900:'05-展开',4200:'06-回忆',6500:'07-环绕'})
  await sequence('browse',1800,{1200:'08-大图'})
  await sequence('next',1800,{200:'09-翻页',1100:'10-第二张'})
  await sequence('dismiss',900)
  await sequence('wish',12300,{1000:'11-光束',2200:'12-汇聚',3400:'13-星光爱心',4400:'14-绽放',11200:'15-情书'})
  await sequence('openGift',12500,{1000:'16-礼盒',1800:'17-丝带',2600:'18-开盖',3700:'19-浮现',5200:'20-戒指特写',6200:'21-戒指转身',11100:'22-戒指与文案'})
  await sequence('accept',8200,{500:'23-金色光波',7300:'24-签收成功'})
  await sequence('replay',2000,{1900:'25-重播'})
  // The second ending is reached by replaying the same story in the same tab.
  // Omit only the repeated letter and unboxing from the film.
  await sequence('wish',8400,{},true)
  await sequence('openGift',10300,{},true)
  await sequence(null,900)
  for(let i=1;i<=4;i++)await sequence('think',1600,{1000:(25+i)+'-考虑'+i})
  await sequence('think',5400,{3500:'30-勉强签收'})
  await sequence('back',1800,{1400:'31-回到树下'})
  if(frames<limit)assert(await page.evaluate(()=>storyMode()==='tree'&&!target&&!progress&&!document.querySelector('.memory-print')))
  check()
  if(ff){
   ff.stdin.end()
   const [code]=await done
   assert.equal(code,0)
   renameSync(resolve(output,'圣诞夜.tmp.mp4'),resolve(output,'圣诞夜.mp4'))
  }
  console.log('完成',output,frames,preview?'张':frames/fps+' 秒')
 }finally{
  if(ff?.exitCode===null)ff.kill()
  await browser.close()
 }
}
film().catch(e=>{console.error(e);process.exitCode=1})
