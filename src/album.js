'use strict'
// The orbit freezes while the dialog is open. Re-project on close so the
// destination still matches the frame after a resize or a page turn.
function installAlbum(getImages,getMode){
 const album=$('album'),print=$('enlarged'),ray=new T.Raycaster()
 const center=new V(),edge=new V()
 let index=0,swipe,flight,closing=false,down=false,aimed=null
 function project(photo){
  photo.getWorldPosition(center).project(camera)
  edge.set(.425,0,0).applyMatrix4(photo.matrixWorld).project(camera)
  return {px:(1+center.x)/2,py:(1-center.y)/2,width:Math.abs(edge.x-center.x)*innerWidth}
 }
 function origin(){
  const {px,py,width}=project(photos[index])
  const x=px*innerWidth-innerWidth/2,y=py*innerHeight-(innerHeight-$('counter').parentNode.offsetHeight-20)/2
  const tilt=photos[index].rotation.z
  return 'translate3d('+x+'px,'+y+'px,0) rotate('+-tilt+'rad) scale('+width/print.offsetWidth+')'
 }
 function play(frames,duration){
  flight?.cancel()
  if(motionPreference.matches)return
  flight=print.animate(frames,{duration,easing:'cubic-bezier(.2,.72,.24,1)'})
  return flight
 }
 function browse(n){
  const images=getImages()
  if(!images.length||closing||getMode()!=='tree'||!target||progress!==1)return
  closeMusic()
  finish(true)
  window.aimPhoto()
  $('memoryLine').hidden=true
  const direction=n<index?-1:1
  index=(n+images.length)%images.length
  const first=!album.open
  if(!first&&!motionPreference.matches){
   const old=print.cloneNode()
   old.removeAttribute('id')
   old.alt=''
   old.className='passing'
   album.querySelector('.passing')?.remove()
   album.append(old)
   old.animate([{opacity:1},{opacity:0,transform:'perspective(940px) translate3d('+(-direction*59)+'%,3%,-220px) rotateY('+(direction*29)+'deg)'}],
    {duration:305,easing:'ease-out'}).onfinish=()=>old.remove()
  }
  print.src=images[index]
  print.alt='照片 '+(index+1)
  $('photoStory').textContent=window.photoStoryAt?.(index)||''
  $('counter').textContent=(index+1)+' / '+images.length
  if(first)album.showModal()
  play(first?[{transform:origin(),opacity:.4},{transform:'scale(1.016)',offset:.78},{transform:'none'}]:
   [{opacity:.18,transform:'perspective(940px) translate3d('+(direction*68)+'%,2%,-135px) rotateY('+(-direction*24)+'deg)'},
    {opacity:1,transform:'translateX('+(-direction*1.4)+'%)',offset:.76},{transform:'none'}],first?565:410)
 }
 function dismiss(){
  if(!album.open||closing)return
  if(motionPreference.matches){album.close();return}
  closing=true
  album.classList.add('leaving')
  const anim=play([{transform:'none'},{transform:origin(),opacity:.28}],275)
  anim.onfinish=()=>{if(album.open)album.close()}
 }
 window.dismissPhoto=dismiss
 window.aimPhoto=(px,py)=>{
  let best=null
  if(Number.isFinite(px)&&target&&progress===1&&!album.open&&getMode()==='tree'){
   best=photoAt(px,py)
   if(!best){
    let least=Infinity
    for(const photo of photos){
     const p=project(photo)
     const d=Math.hypot((p.px-px)*innerWidth,(p.py-py)*innerHeight)
     const score=d/(p.width*.48+26)
     if(score<1&&score<least){best=photo;least=score}
    }
   }
  }
  if(aimed!==best){
   if(aimed)aimed.userData.aim=false
   aimed=best
   if(best)best.userData.aim=true
  }
  if(!best)return null
  const p=project(best)
  return {px:px+.54*(p.px-px),py:py+.54*(p.py-py)}
 }
 window.pickHandPhoto=(x,y)=>{
  if(!aimed&&!window.aimPhoto(x,y))return false
  browse(photos.indexOf(aimed))
  return album.open
 }
 $('browse').onclick=()=>browse(0)
 $('prev').onclick=()=>browse(index-1)
 $('next').onclick=()=>browse(index+1)
 $('dismiss').onclick=dismiss
 album.onpointerdown=e=>{down=e.target===album}
 album.onpointercancel=()=>{down=false}
 album.onclose=()=>{
  down=closing=false
  swipe=null
  flight?.cancel()
  album.classList.remove('leaving')
  album.querySelector('.passing')?.remove()
 }
 album.onclick=e=>{
  if(down&&e.target===album)dismiss()
  down=false
 }
 album.oncancel=e=>{e.preventDefault();dismiss()}
 album.onkeydown=e=>{
  if(e.key==='ArrowLeft')browse(index-1)
  if(e.key==='ArrowRight')browse(index+1)
 }
 print.draggable=false
 print.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||closing)return
  print.setPointerCapture(e.pointerId)
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY}
 }
 print.onlostpointercapture=print.onpointercancel=()=>{swipe=null}
 print.onpointerup=e=>{
  if(swipe?.id!==e.pointerId)return
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
  swipe=null
  if(Math.abs(dx)>48&&Math.abs(dx)>1.3*Math.abs(dy))browse(index+(dx<0?1:-1))
  else if(dy>64&&dy>1.3*Math.abs(dx))dismiss()
 }
 function photoAt(px,py){
  ray.setFromCamera({x:px*2-1,y:1-py*2},camera)
  return ray.intersectObjects(photos,false)[0]?.object
 }
 // A tap selects the foremost print. A swipe stays with the rotation gesture.
 view.addEventListener('pointerdown',e=>{
  if(drag?.id===e.pointerId && progress===1 && target)drag.tapY=e.clientY
 })
 view.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId && Math.hypot(e.clientX-drag.x,e.clientY-drag.tapY)>8)delete drag.tapY
 })
 view.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId||drag.tapY===undefined)return
  const hit=photoAt(e.clientX/innerWidth,e.clientY/innerHeight)
  if(hit)browse(photos.indexOf(hit))
 },true)
}
