'use strict';
(() => {
 const body=document.body, album=$('album'), story=$('story')
 story.append($('giftCanvas'))
 let images=[] // The studio supplies both sample and imported prints.
 let mode='tree', elapsed=0, startAngle=0
 function options(open){
  $('options').hidden=!open
  $('more').setAttribute('aria-expanded',String(open))
 }
 $('more').onclick=()=>options($('options').hidden)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#options,#more'))options(false)})
 $('introReplay').onclick=()=>{
  options(false)
  if(near)setNear(false)
  opening.play()
 }
 let timer
 function notify(text){
  $('notice').textContent=text
  $('notice').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('notice').hidden=true,2600)
 }
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{notify('浏览器不支持全屏，可继续观看')}
 }
 document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?copyText('退出'):copyText('全屏')})
 function closePanels(){
  options(false)
  closeMusic()
  if(album.open)album.close()
  finish(true)
 }
 function controls(){
  $('introReplay').hidden=!!target||!!progress
  const orbit=!!target && mode==='tree'
  $('turns').hidden=$('wish').hidden=!orbit
  $('browse').hidden=!orbit||!photos.length
  $('edit').hidden=orbit||mode!=='tree'||!!progress
  $('undo').hidden=orbit||mode!=='tree'
  $('reset').hidden=orbit
  $('browse').disabled=!orbit||progress!==1
  $('spread').textContent=orbit?copyText('收回照片'):copyText('✧　展开照片')
  $('spread').disabled=mode!=='tree'
  $('more').disabled=mode!=='tree'
  if(orbit)tip.textContent=photos.length?copyText('拖动旋转 · 点照片放大'):copyText('左右旋转 · 欣赏灯光')
 }
 const toggle=$('spread').onclick
 $('spread').onclick=()=>{
  if(mode!=='tree')return
  closePanels()
  window.aimPhoto()
  toggle()
  $('memoryLine').hidden=!target||!photos.length
  controls()
 }
 $('left').onclick=()=>{finish(true);angle-=Math.PI/6}
 $('right').onclick=()=>{finish(true);angle+=Math.PI/6}
 installAlbum(()=>images,()=>mode)
 window.storyMode=()=>mode
 const replies=['','嗯？还需要考虑？','给你三秒钟重新组织语言。','戒指都买了。','算了，我替你选。']
 let tries=0
 function sign(reluctant){
  if(mode!=='gift'||$('choices').hidden)return
  mode='signed'
  $('decision').hidden=$('choices').hidden=$('card').hidden=true
  $('signed').querySelector('small').hidden=reluctant
  body.classList.add('received')
  $('signed').hidden=false
  $('signed').querySelector('h2').textContent=reluctant?copyText('勉强签收成功。'):copyText('签收成功！')
  $('signed').querySelector('p').textContent=reluctant?copyText('嘴还挺硬。\n手倒是伸得挺快。'):copyText('戒指归你，\n夸我眼光好的任务也归你。')
  showGift(0)
  romance.enter('signed')
  $('replay').focus({preventScroll:true})
  elapsed=0
  window.chime?.(2)
 }
 $('accept').onclick=()=>sign(false)
 $('think').onclick=()=>{
  if(mode!=='gift'||$('choices').hidden||friendGift())return
  if(tries===4)return sign(true)
  $('tease').textContent=copyText(replies[++tries])
  if(!motionPreference.matches){
   $('think').animate([{transform:'none'},{transform:'translateY(-4px) rotate(1deg)'},{transform:'none'}],{duration:330})
   $('tease').animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320})
  }
  if(tries===4)$('think').textContent=copyText('那就勉强收下吧')
 }
 function change(next){
  $('memoryLine').hidden=true
  body.classList.remove('received')
  $('signed').hidden=$('choices').hidden=true
  tries=0
  $('decision').hidden=true
  $('card').scrollTop=0
  window.aimPhoto()
  body.classList.toggle('gathering',next==='return')
  $('think').textContent=copyText('我再考虑考虑')
  $('tease').textContent=''
  $('words').scrollTop=0
  closePanels()
  romance.enter(next)
  mode=next
  elapsed=0
  const reading=next==='letter'||next==='gift'
  body.classList.toggle('reading',reading)
  body.classList.toggle('giving',next==='gift')
  body.classList.toggle('friend-gift',next==='gift'&&friendGift())
  story.hidden=!reading
  view.inert=next!=='tree'
  $('card').hidden=true
  $('replay').hidden=next!=='gift'
  $('openGift').hidden=next!=='letter'
  $('back').textContent=copyText('回到树下')
  controls()
  if(reading)$('back').focus({preventScroll:true})
 }
 function home(){
  if(mode==='gift')showGift(0)
  photos.forEach(p=>p.visible=true)
  renderer.shadowMap.needsUpdate=true
  $('prints').replaceChildren()
  target=progress=angle=momentum=0
  pose()
  tip.textContent=hint()
  change('tree')
  $('spread').focus({preventScroll:true})
 }
 $('wish').onclick=()=>{
  if(mode!=='tree'||!target)return
  startAngle=Math.atan2(Math.sin(angle),Math.cos(angle))
  target=0
  change('return')
  $('reset').textContent=copyText('返回')
  tip.textContent=''
 }
 const reset=$('reset').onclick
 $('reset').onclick=()=>{if(mode==='return')home();else reset()}
 function paragraphs(node){
  const lines=node.textContent.split(/(\n{2,})/)
  let index=0
  node.replaceChildren(...lines.map((value,i)=>{
   if(i%2)return document.createTextNode(value)
   const span=document.createElement('span')
   span.textContent=value
   span.style.setProperty('--delay',Math.min(4,index++)*.44+'s')
   return span
  }))
 }
 function letter(){
  paragraphs($('words').children[1])
  paragraphs($('card').querySelector('p'))
  angle=0
  pose()
  root.updateMatrixWorld(true)
  photos.forEach((p,i)=>{
   if(i>=6){p.visible=false;return}
   const v=p.getWorldPosition(new V()).project(camera)
   const img=new Image()
   img.src=images[i]
   img.style.cssText='--x:'+(1+v.x)*50+'%;--y:'+(1-v.y)*50+'%;--n:'+i+';--tilt:'+[-8,7,6,-5,-6,8][i]+'deg'
   $('prints').append(img)
   p.visible=false
  })
  renderer.shadowMap.needsUpdate=true
  $('prints').style.setProperty('--count',Math.min(6,photos.length)||1)
  change('letter')
  $('words').scrollTop=0
  $('openGift').disabled=!motionPreference.matches
 }
 $('back').onclick=home
 $('replay').onclick=()=>{home();$('spread').click()}
 $('openGift').onclick=()=>{
  if(mode!=='letter')return
  change('gift')
  showGift(.001,0,friendGift())
 }
 document.addEventListener('keydown',e=>{
  if(!$('studio').hidden||!$('musicPanel').hidden||e.key!=='Escape'||album.open||e.defaultPrevented)return
  if(!$('options').hidden)options(false)
  else if(mode!=='tree')home()
  else if(target)$('spread').click()
 })
 window.replaceAlbum=urls=>{
  images=urls
  $('enlarged').removeAttribute('src')
  controls()
 }
 window.storyFrame=dt=>{
  const before=elapsed
  elapsed+=Math.min(100,dt)
  if(mode!=='tree')romance.draw(mode,elapsed)
  if(mode==='gift'&&before<2260&&elapsed>=2260&&!motionPreference.matches)window.chime?.(2)
  if(mode==='return'){
   angle=startAngle*(1-Math.min(1,elapsed/850))**2
   if(progress===0 && elapsed>=(motionPreference.matches?100:4800))letter()
  }else if(mode==='tree'){
   if(target && progress===1 && photos.length && $('browse').disabled)controls()
   if(!target&&!progress&&$('edit').hidden)controls()
  }else if(mode==='letter'){
   if((motionPreference.matches||elapsed>=2600) && $('openGift').disabled)$('openGift').disabled=false
  }else if(mode==='gift'){
   if(motionPreference.matches)elapsed=Math.max(elapsed,7600)
   const friend=friendGift()
   showGift(Math.min(1,Math.max(.001,elapsed/7000)),elapsed,friend)
   if(elapsed>=(friend?4050:6740)&&$('decision').hidden){
    $('decision').hidden=$('card').hidden=false
    $('card').scrollTop=0
   }
   if(elapsed>=(friend?4900:7600))$('choices').hidden=false
  }
  if(mode!=='return'&&$('reset').textContent!==copyText('正面'))$('reset').textContent=copyText('正面')
 }
 controls()
})()
