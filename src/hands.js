'use strict';
(()=>{
 // Only one frame can be in flight. Synchronous WASM inference stays off the render thread.
 function detectWorker(){
  let detector
  self.onmessage=async({data})=>{
   try{
    if(data.frame){
     try{
      const result=detector.detectForVideo(data.frame,data.time)
      postMessage({points:result.landmarks})
     }finally{data.frame.close()}
     return
    }
    const urls=[]
    function asset(base64,type){
     const url=URL.createObjectURL(new Blob([decode(base64)],{type}))
     urls.push(url)
     return url
    }
    function decode(str){
     if(typeof str!=='string')return new Uint8Array(str)
     if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str)
     const bytes=atob(str),out=new Uint8Array(bytes.length)
     for(let i=0;i<out.length;i++)out[i]=bytes.charCodeAt(i)
     return out
    }
    const [lib,loader,binary,model]=data
    self.exports={}
    importScripts(asset(lib,'text/javascript'))
    detector=await self.exports.HandLandmarker.createFromOptions({
     wasmLoaderPath:asset(loader,'text/javascript'),wasmBinaryPath:asset(binary,'application/wasm')
    },{baseOptions:{modelAssetBuffer:decode(model)},runningMode:'VIDEO',numHands:2})
    urls.forEach(url=>URL.revokeObjectURL(url))
    postMessage({ready:true})
   }catch(e){postMessage({error:String(e)})}
  }
 }
 const button=$('hands'),box=document.createElement('section'),star=document.createElement('span')
 box.id='handBox'
 box.hidden=star.hidden=true
 star.id='handStar'
 star.textContent='✦'
 box.innerHTML='<video muted playsinline></video><strong role="status"></strong><div>张掌展开 · 握拳收回<br>手掌平移旋转 · 食指引星<br>对准照片捏合 · 比心读祝福</div><button>关闭手势</button>'
 document.body.append(box,star)
 const video=box.querySelector('video'),status=box.querySelector('strong'),stop=box.querySelector('button')
 const albumStop=document.createElement('button')
 albumStop.id='albumStop'
 albumStop.hidden=true
 albumStop.textContent=copyText('关闭手势')
 const albumHint=document.createElement('span')
 albumHint.id='albumHint'
 albumHint.hidden=true
 $('album').append(albumStop,albumHint)
 let session
 function release(stream){stream?.getTracks().forEach(track=>track.stop())}
 function end(message){
  const old=session
  session=null
  clearAim()
  delete box.dataset.mode
  albumHint.hidden=albumStop.hidden=true
  clearTimeout(old?.timer)
  clearTimeout(old?.watch)
  old?.worker?.terminate()
  release(video.srcObject)
  video.srcObject=null
  button.textContent=copyText('开启手势')
  star.hidden=true
  box.hidden=!message
  video.hidden=!!message
  status.textContent=message||''
  stop.textContent=message?copyText('知道了'):copyText('关闭手势')
 }
 albumStop.onclick=stop.onclick=()=>end()
 window.addEventListener('pagehide',()=>end())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)end()})
 window.startHands=()=>{if(!session&&!document.hidden)return start(true)}
 button.onclick=()=>{
  $('options').hidden=true
  $('more').setAttribute('aria-expanded','false')
  return session?end():start(false)
 }
 async function start(automatic){
  box.hidden=video.hidden=false
  stop.textContent=button.textContent=copyText('关闭手势')
  if(!navigator.mediaDevices?.getUserMedia)return end(automatic?null:'请用 Chrome 打开离线页或使用 HTTPS')
  status.textContent='请允许摄像头 · 仅本机识别'
  const s=session={pose:'',last:0}
  function fail(error){
   if(session!==s)return
   if(automatic&&!video.srcObject)return end()
   console.warn('手势识别',error)
   end(!video.srcObject?'摄像头未授权或不可用，请检查权限和占用':'识别启动中断，请用新版 Chrome 打开完整离线页重试')
  }
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
   if(session!==s)return release(stream)
   stream.getVideoTracks()[0].onended=()=>{if(session===s)end('摄像头已断开')}
   albumHint.hidden=albumStop.hidden=false
   albumHint.textContent=copyText('左右滑动翻页 · 下滑退出')
   video.srcObject=stream
   status.textContent='正在载入手势模型…'
   const watch=()=>{
    clearTimeout(s.watch)
    s.watch=setTimeout(()=>fail('timeout'),20000)
   }
   watch()
   await video.play()
   if(session!==s)return
   const url=URL.createObjectURL(new Blob(['(',detectWorker.toString(),')()'],{type:'text/javascript'}))
   const worker=s.worker=new Worker(url)
   URL.revokeObjectURL(url)
   worker.onerror=e=>fail(e.message)
   async function send(){
    if(session!==s)return
    try{
     const frame=await createImageBitmap(video)
     if(session!==s)return frame.close()
     worker.postMessage({frame,time:performance.now()},[frame])
    }catch(e){fail(e)}
   }
   worker.onmessage=({data})=>{
    if(session!==s)return
    if(data.error)return fail(data.error)
    watch()
    if(data.points)apply(s,data.points,performance.now())
    if(session===s)s.timer=setTimeout(send,55)
   }
   const raw=$('handAssets').textContent
   if(raw)return worker.postMessage(JSON.parse(raw))
   // Development pages can transfer the original bytes without a Base64 round trip.
   const assets=await Promise.all(['vision_bundle.cjs','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm','hand.task'].map(async path=>{
    const response=await fetch('vendor/hands/'+path)
    if(!response.ok)throw Error(path)
    return response.arrayBuffer()
   }))
   if(session===s)worker.postMessage(assets,assets)
  }catch(e){fail(e)}
 }
 // The model reports normalized image coordinates. Compute projected distances
 // in camera pixels, and include the estimated depth in PIP extension angles.
 function classify(hands,previous){
  const w=video.videoWidth,h=video.videoHeight
  const d=(a,b)=>Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)
  const size=hand=>Math.max(d(hand[0],hand[9]),d(hand[5],hand[17]))
  const [a,b]=hands,r=size(a)
  const minSize=.052*Math.min(w,h)
  if(!w||!h||r<minSize)return 'neutral'
  if(b){
   const scale=(r+size(b))/2
   const joined=i=>d(a[i],b[i])<(previous==='heart'?.74:.61)*scale
   const arch=hand=>(hand[4].y-hand[8].y)*h>.42*scale
   return size(b)>minSize&&joined(4)&&joined(8)&&arch(a)&&arch(b)&&d(a[0],b[0])>1.25*scale?'heart':'pair'
  }
  function extended(i){
   const base=a[i-3],joint=a[i-2],tip=a[i]
   const u=[(joint.x-base.x)*w,(joint.y-base.y)*h,((joint.z||0)-(base.z||0))*w]
   const v=[(tip.x-joint.x)*w,(tip.y-joint.y)*h,((tip.z||0)-(joint.z||0))*w]
   const norm=Math.hypot(...u)*Math.hypot(...v)
   // Require an open PIP angle and fingertip extension beyond the knuckle.
   return norm>.004*r*r&&(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])>.34*norm&&
    d(tip,a[0])>d(joint,a[0])+(previous==='open'?.1:.15)*r
  }
  const up=[8,12,16,20].map(extended)
  const reach=d(a[8],a[0])/r, gap=d(a[4],a[8])/r
  const curled=!up.some(Boolean)
  // A bent index can still make a pinch. Tips buried inside the palm cannot.
  const outside=reach>1.08||(reach>.88&&d(a[8],a[9])>.58*r)
  if(gap<(previous==='pinch'?.43:.29)&&(!curled||outside))return 'pinch'
  if(curled&&reach<(previous==='fist'?1.12:1.01)&&[12,16,20].every(i=>d(a[i],a[0])<1.24*r))return 'fist'
  if(gap<.43)return 'neutral'
  if(up.every(Boolean))return 'open'
  if(up[0]&&!up[1])return 'point'
  return 'move'
 }
 function trail(x,y){
  if(motionPreference.matches)return
  const spark=document.createElement('span')
  spark.className='finger-star'
  spark.textContent='✦'
  spark.style.cssText='left:'+x+'px;top:'+y+'px;z-index:7'
  document.body.append(spark)
  spark.animate([{opacity:1},{opacity:0,transform:'translateY(34px) rotate(100deg) scale(.2)'}],480).onfinish=()=>spark.remove()
 }
 function heart([a,b]){
  if(!target)$('spread').click()
  // Pass one mirrored midpoint to the opening effect, never a video frame.
  const x=(a[4].x+a[8].x+b[4].x+b[8].x)/4
  const y=(a[4].y+a[8].y+b[4].y+b[8].y)/4
  window.heartOrigin={x:clamp((.9-x)/.8,0,1),y:clamp((y-.1)/.8,0,1)}
  $('wish').click()
 }
 // One swipe per stroke. A short pause establishes a fresh starting point
 // so that returning the hand to the centre doesn't immediately undo a turn.
 function swipePhoto(s,hand,now){
  const x=1-hand[9].x,y=hand[9].y
  const start=s.stroke
  if(!start||now-start.time>900){
   s.stroke={x,y,time:now}
   return
  }
  const dx=x-start.x,dy=y-start.y
  if(start.locked){
   if(Math.hypot(dx,dy)>.035)s.stroke={x,y,time:now,locked:true}
   else if(now-start.time>240)s.stroke={x,y,time:now}
   return
  }
  const direction=Math.abs(dx)>.15&&Math.abs(dx)>1.3*Math.abs(dy)?(dx<0?'next':'prev'):
   dy>.19&&dy>1.3*Math.abs(dx)?'down':null
  // A single stray landmark cannot turn a page.
  if(!direction||start.direction!==direction){
   start.direction=direction
   start.crossed=now
   return
  }
  s.stroke={x,y,time:start.crossed,locked:true}
  if(direction==='down')window.dismissPhoto()
  else $(direction).click()
 }
 let highlight
 function mark(button){
  if(highlight===button)return
  highlight?.classList.remove('aimed')
  highlight=button
  highlight?.classList.add('aimed')
 }
 function clearAim(){
  star.hidden=true
  mark(null)
  window.aimPhoto?.()
 }
 // Small movements are damped. A broad sweep catches up in a few frames.
 // Use the last pointing coordinate while the index curls into a pinch.
 function pointer(s,hand,now){
  if(s.pose==='pinch'&&s.aim&&(s.aim.frozen||now-s.aim.now<480)){
   s.aim.frozen=true
   return s.aim
  }
  let px=clamp((.9-hand[8].x)/.8,0,1),py=clamp((hand[8].y-.1)/.8,0,1)
  const prev=s.aim
  if(prev&&now-prev.now<250&&!prev.frozen){
   const dt=Math.max(1,now-prev.now)
   const speed=Math.hypot(px-prev.px,py-prev.py)*1000/dt
   const k=1-Math.exp(-dt*(.007+Math.min(.045,speed*.026)))
   px=prev.px+(px-prev.px)*k
   py=prev.py+(py-prev.py)*k
  }
  return s.aim={px,py,now,frozen:s.pose==='pinch'}
 }
 function cursor(x,y){
  star.hidden=false
  star.style.left=x+'px'
  star.style.top=y+'px'
 }
 function aimButton(ids,point){
  let x=point.px*innerWidth,y=point.py*innerHeight
  let best=Infinity,button,cx,cy
  for(const id of ids){
   const b=$(id),r=b.getBoundingClientRect()
   if(!r.width||!r.height||b.disabled)continue
   const dx=Math.max(0,r.left-x,x-r.right),dy=Math.max(0,r.top-y,y-r.bottom)
   const distance=Math.hypot(dx,dy)
   if(distance<best&&distance<24){
    best=distance
    button=b
    cx=r.left+r.width/2
    cy=r.top+r.height/2
   }
  }
  mark(button)
  if(button){
   x+=(cx-x)*.38
   y+=(cy-y)*.65
  }
  cursor(x,y)
  return button
 }
 const help={letter:'张掌拆礼物 · 握拳回树下',gift:'握拳回树下',signed:'指向重播或返回 · 捏合选择',return:'正在打开祝福…',album:'左右滑动翻页 · 下滑退出'}
 function apply(s,hands,now){
  if(!$('studio').hidden||!$('musicPanel').hidden)return end()
  const mode=$('album').open?'album':$('overture')?'intro':window.storyMode()
  if(mode!==s.mode){
   // A gesture already held on the previous screen must not act here.
   clearAim()
   s.blocked=['open','fist','pinch','heart'].includes(s.pose)?s.pose:s.lostPose||null
   s.lostPose=null
   s.mode=mode
   s.stroke=s.aim=s.candidate=s.releaseSince=null
   s.pose=''
   s.fistReady=mode!=='album'||!s.pinched
   s.entered=now
   box.dataset.mode=mode
  }
  if(!hands.length||drag){
   clearAim()
   // Keep a held action latched through a short detector dropout, including
   // a dropout that straddles a scene transition.
   if(['open','fist','pinch','heart'].includes(s.pose))s.lostPose=s.pose
   s.stroke=s.aim=s.candidate=s.releaseSince=null
   if(now-s.last>350){
    s.blocked=s.lostPose=null
    if(mode!=='album')s.pinched=false
   }
   status.textContent=copyText(help[mode])||copyText('请举手入镜')
   s.pose=''
   return
  }
  s.lostPose=null
  const hand=hands[0],pose=classify(hands,s.pose),x=1-hand[9].x
  if(now-s.last>450){
   // A stalled worker must not complete a previous swipe, dwell or release.
   s.stroke=s.aim=s.candidate=s.releaseSince=null
   clearAim()
  }
  if(s.pose!==pose||now-s.last>450){
   s.pose=pose
   s.since=now
   s.fired=false
   s.x=x
   s.moving=false
   s.frames=0
   if(pose!=='point'&&pose!=='pinch')clearAim()
  }
  s.frames++
  s.last=now
  const held=now-s.since
  if(mode==='return'||mode==='intro'){
   status.textContent=copyText(help[mode])||copyText('开场中')
   return
  }
  if(s.blocked===pose){s.releaseSince=null;status.textContent=copyText('请松手');return}
  if(held>=95&&pose!=='neutral')s.blocked=null
  const released=['open','point','move'].includes(pose)
  // Allow an open hand to become a pointing finger during the release.
  if(!released)s.releaseSince=null
  else if(s.releaseSince==null)s.releaseSince=now
  if(s.releaseSince!=null&&now-s.releaseSince>=105){
   s.pinched=false
   s.fistReady=true
  }
  if(pose!=='point'&&pose!=='pinch'&&held>140)s.aim=s.candidate=null
  if(mode==='album'){
   if(released)swipePhoto(s,hand,now)
   else s.stroke=null
   albumHint.textContent=s.fistReady?copyText('左右滑动翻页 · 下滑或握拳退出'):copyText('松开捏合 · 左右滑动翻页 · 下滑退出')
   if(s.fistReady&&pose==='fist'&&held>=400&&!s.fired){
    s.fired=true
    window.dismissPhoto()
   }
   return
  }
  const selecting=pose==='point'||pose==='pinch'
  const pinch=pose==='pinch'&&!s.pinched&&held>=150&&s.frames>=3
  // A pinch can look like a fist as fingertips disappear behind the palm.
  // Require the same release as in the album before leaving a scene.
  if(s.pinched&&pose==='fist'){
   status.textContent=copyText('先松开捏合，再握拳')
   return
  }
  if(mode==='letter'||mode==='gift'||mode==='signed'){
   status.textContent=copyText(help[mode])
   if(mode==='letter'&&pose==='point'){
    const words=$('words')
    words.scrollTop=clamp((hand[8].y-.25)*2,0,1)*(words.scrollHeight-words.clientHeight)
   }
   const buttons=mode==='signed'?['replay','back']:mode==='gift'&&!$('choices').hidden?['accept','think']:null
   if(buttons){
    if(mode==='gift')status.textContent=copyText('食指瞄准 · 捏合选择 · 握拳返回')
    if(selecting){
     const b=aimButton(buttons,pointer(s,hand,now))
     if(pose==='point')s.candidate=b
     if(pinch){
      s.pinched=true
      // A held pinch cannot select a newly revealed button. First target it
      // with an extended finger, then pinch on that same button.
      if(b&&b===s.candidate&&now-s.entered>=300)b.click()
      s.candidate=null
     }
    }
   }else if(pose==='pinch')s.pinched=true
   if(now-s.entered<550||held<480||s.frames<3)return
   if(pose==='fist')$('back').click()
   else if(mode==='letter'&&pose==='open'&&!$('openGift').disabled)$('openGift').click()
   return
  }
  if(pose==='neutral'){status.textContent=copyText('请松开手指');return}
  if(pose==='open'||pose==='move'){
   if(Math.abs(x-s.x)>(s.moving ? .012 : .045)){
    momentum=0
    angle+=clamp(x-s.x,-.12,.12)*5
    s.x=x
    s.moving=true
    s.since=now
   }else if(held>=550)s.moving=false
   status.textContent=s.moving?copyText('旋转中'):pose==='open'?copyText('张掌 · 展开'):copyText('左右移动旋转')
  }else if(selecting){
   const point=pointer(s,hand,now)
   const aim=window.aimPhoto(point.px,point.py)
   const {px,py}=aim||point
   cursor(px*innerWidth,py*innerHeight)
   if(pose==='point'){
    trail(px*innerWidth,py*innerHeight)
    status.textContent=aim?copyText('捏合放大'):target?copyText('对准照片后捏合'):copyText('指尖星光')
   }else{
    status.textContent=!target?copyText('请先张掌展开'):s.pinched?copyText('请松手重新瞄准'):copyText('捏合 · 选照片')
    if(pinch){
     s.pinched=true
     if(target&&progress===1&&window.pickHandPhoto(px,py))clearAim()
    }
   }
  }else status.textContent=({heart:copyText('比心 · 读祝福'),pair:copyText('拇指与食指分别相接'),fist:copyText('握拳 · 收回')})[pose]
  if(s.fired||s.frames<3)return
  if(pose==='fist'&&held>=400){
   if(target)$('spread').click()
   s.fired=true
  }else if(pose==='open'&&!s.moving&&held>=420){
   if(!target)$('spread').click()
   s.fired=true
  }else if(pose==='heart'&&held>=340){
   s.pinched=false
   heart(hands)
  }
 }
})()
