'use strict';
const opening=(()=>{
 const layer=document.createElement('canvas'),c=layer.getContext('2d')
 layer.id='overture'
 layer.setAttribute('aria-hidden','true')
 layer.style.cssText='touch-action:none;cursor:pointer;z-index:7'
 let time=0,done=null,brightness=1
 const {sin,cos,PI,min,atan2}=Math, mix=(a,b,t)=>a+(b-a)*t
 const FLY_A=1.86,FLY_B=5.58,TOTAL=8.14
 const smooth=(a,b,t)=>THREE.MathUtils.smoothstep(t,a,b)
 function easeOutBack(x){
  const c1=1.70158,c3=c1+1
  return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)
 }
 function glow(g,x,y,r,color,aspect=1){
  g.save();g.translate(x,y);g.scale(1,aspect)
  const grad=g.createRadialGradient(0,0,0,0,0,r)
  grad.addColorStop(0,color);grad.addColorStop(1,'rgba(255,180,100,0)')
  g.fillStyle=grad;g.fillRect(-r,-r,2*r,2*r);g.restore()
 }
 // Reuse two pre-rasterized stars instead of rebuilding thousands of paths.
 function starSprite(halo){
  const tile=document.createElement('canvas')
  tile.width=tile.height=64
  const g=tile.getContext('2d')
  g.translate(32,32);g.fillStyle='#fff6df';g.beginPath()
  for(let i=0;i<8;i++){
   const l=i%2?2.34:18
   g.lineTo(cos(i*PI/4)*l,sin(i*PI/4)*l*1.32)
  }
  g.fill()
  if(halo)glow(g,0,0,29.7,'#ffb9a290')
  return tile
 }
 const tiny=starSprite(false),bright=starSprite(true)
 function twinkle(x,y,r,a){
  if(a<=.01||r<=.05)return
  const alpha=c.globalAlpha,k=r*32/18
  c.globalAlpha=alpha*a
  c.drawImage(r>3?bright:tiny,x-k,y-k,k*2,k*2)
  c.globalAlpha=alpha
 }
 const ribbon=root.getObjectByName('velvet'),topper=root.getObjectByName('topper')
 const giftPaper=root.getObjectByName('gift-paper'),giftSatin=root.getObjectByName('gift-satin'),giftShadow=root.getObjectByName('gift-shadow')
 const main=document.querySelector('main')
 const drift=document.querySelector('.sky-drift')
 const snowfall=flakes.map(o=>o.material.opacity)
 function reveal(amount){
  $('sky').style.opacity=drift.style.opacity=amount===1?'':String(amount)
  flakes.forEach((o,i)=>{
   o.visible=amount>0
   o.material.opacity=snowfall[i]*amount
  })
 }
 let crystal
 function crown(s){
  topper.scale.setScalar(s)
  crystal??=root.getObjectByName('crystal')
  crystal?.scale.setScalar(s)
  starLight.scale.setScalar(s)
  starLight.material.opacity=s*glints.material.opacity
 }
 function setLamps(v){
  halo.material.opacity=cores.material.opacity=glints.material.opacity=v*brightness
 }
 function setGifts(s,op){
  for(const m of [giftPaper,giftSatin,giftPaper?.userData.mirror,giftSatin?.userData.mirror])if(m)m.scale.setScalar(s)
  if(giftShadow)giftShadow.material.opacity=op
 }
 function settle(){
  view.style.opacity=''
  view.style.maskImage=''
  reveal(1)
  document.body.classList.remove('opening-night')
  starlight.reset()
  ribbon.userData.unfold(10);atelier.unfold(10)
  setLamps(1);crown(1);setGifts(1,1)
  photos.forEach(p=>p.scale.setScalar(1))
  balls.forEach(b=>b.scale.setScalar(b.userData.openBase??b.scale.x))
  renderer.shadowMap.needsUpdate=true
 }
 function stop(){
  if(!layer.isConnected)return
  layer.remove();done=null;main.style.opacity='';main.inert=false
  settle()
  if($('startupCover'))revealAfterRender=true
  layer.width=1
 }
 function play(after=null){
  stop()
  if(motionPreference.matches){
   revealAfterRender=!!$('startupCover')
   after?.()
   return
  }
  document.body.classList.add('opening-night')
  reveal(0)
  done=after;time=0;angle=0;main.inert=true
  refreshBallOrder()
  balls.forEach(b=>{b.userData.openBase=b.scale.x})
  photos.forEach(p=>p.scale.setScalar(0))
  ribbon.userData.unfold(0);crown(0);setLamps(0);setGifts(.0001,0)
  renderer.shadowMap.needsUpdate=true
  view.after(layer);draw(0)
 }
 function complete(){
  const next=done
  stop()
  next?.()
 }
 motionPreference.addEventListener?.('change',e=>{if(e.matches&&layer.isConnected)complete()})
 function skip(e){
  if(!layer.isConnected)return
  e.preventDefault();e.stopImmediatePropagation()
  complete()
 }
 layer.addEventListener('pointerdown',skip)
 document.addEventListener('keydown',e=>{
  if(['Escape','Enter',' '].includes(e.key))skip(e)
 },true)
 // Project a tapered helix. The lower turns take longer to cross the screen.
 const TOP=-3.3/Math.hypot(1,.125)
 function path(t){
  const u=clamp(t/4.54,0,1),q=.64*u+.36*u*u
  const a=4.5*PI*q,r=(1-q)*2.56
  return [-r*cos(a),mix(2.5,TOP,q)+.16*r*sin(a)]
 }
 function skyDust(w,h,d,opacity){
  c.save()
  c.setTransform(d,0,0,d,0,0)
  c.globalAlpha=opacity
  const size=min(1.4,h/760,w/340)
  for(let i=0;i<Math.min(560,180+w*.24);i++){
   const z=(i*37%101)/101
   const x=(w*(i*.618034%1)+10*sin(time*.4+i)) 
   const y=h*((i*.75477+1-time*(.006+.023*z))%1)
   const shine=.55+.42*cos(7*i+time*(1+z*2))
   if(i%23===0)glow(c,x,y,(6+z*17)*size,'#ffae7330')
   twinkle(x,y,size*(i%11===0?3+z*4:.65+z*1.6),shine)
  }
  c.restore()
 }
 // Sample each strand backwards from the moving head so the tail keeps
 // travelling even as the star pauses at the crown.
 function comet(burst){
  const start=FLY_A-.78,elapsed=time-start
  function position(t){
   if(t<.78){
    const f=smooth(0,.78,t)
    return [-256*f+96*sin(f*PI),250*f-58*sin(2*PI*f)]
   }
   const [x,y]=path((t-.78)*4.54/(FLY_B-.4-FLY_A))
   return [100*x,100*y]
  }
  const [x,y]=position(elapsed)
  c.save()
  c.globalCompositeOperation='lighter'
  if(elapsed<.4){
   const gather=smooth(-.45,.34,elapsed)
   for(let i=0;i<420;i++){
    const k=i%3,u=(i%140)/140
    const a=2*PI*u+time*2.3+k*2.094
    const r=(1-gather)*(66+226*u+12*sin(i*78))
    const px=r*cos(a),py=r*sin(a)
    twinkle(px,.65*py-.38*px,i%9?1.8:5,(.22+.75*u)*(1-gather*gather))
   }
  }
  if(elapsed>0&&burst<.65){
   const tail=Math.min(elapsed,1.02)
   c.lineCap='round'
   for(let j=0;j<70;j++){
    const u=j/70,t=elapsed-tail*u
    if(t>FLY_B-start-.4)continue
    const [ax,ay]=position(t),[bx,by]=position(t-tail/70)
    c.globalAlpha=(1-u)**1.6
    if(j%4===0)glow(c,ax,ay,46,'#ff964224')
    for(let k=-1;k<4;k++){
     const offset=(v)=>k<1?0:23*v*sin(10*v+k*2.1-time*3)
     c.beginPath()
     c.moveTo(ax,ay+offset(u))
     c.lineTo(bx,by+offset(u+1/70))
     c.lineWidth=(k<0?11:k?1.1:2.7)*(1-u)
     c.strokeStyle=k<0?'#ff942436':k?'#ffc280d9':'#fff4bf'
     c.stroke()
    }
   }
   c.globalAlpha=1
   for(let i=0;i<390;i++){
    const age=(elapsed+i*.618034)%1,t=elapsed-age
    if(t<0||t>FLY_B-start-.4)continue
    const [px,py]=position(t),r=age*(14+i%51)
    twinkle(px+r*sin(i*73),py+r*cos(i*39)+26*age*age,i%13?2.3:6,(1-age)*(.7+.29*sin(i+time*8)))
   }
  }
  c.globalAlpha=1-smooth(0,.36,burst)
  glow(c,x,y,206,'#ff87355c')
  glow(c,x,y,155,'#ffdb9666',.035)
  c.restore()
  c.save();c.translate(x,y)
  const approach=1-smooth(-.08,.68,elapsed)
  const s=(.38+.63*approach)*(1-smooth(-.23,.15,burst))
  c.rotate(.12*sin(time*4)-approach*.44)
  c.scale(s,s)
  if(s>.001)drawIntroStar(c,time)
  c.restore()
 }
 function fireworks(burst){
  c.save();c.translate(0,TOP*100)
  c.globalCompositeOperation='lighter'
  const peak=smooth(-.14,.03,burst)*(1-smooth(.03,.52,burst))
  c.globalAlpha=peak
  glow(c,0,0,330,'#ffc979bf',.038)
  glow(c,0,0,146,'#ffb352cc')
  for(let i=0;i<52;i++){
   const a=2.4*i,speed=96+(i*71%236)
   const t=burst-(i%7)*.023
   if(t<=0)continue
   const life=1.12+(i%13)*.082
   const fade=1-smooth(life*.35,life,t)
   if(!fade)continue
   let lastX,lastY
   for(let j=0;j<17;j++){
    const u=t-j*.018
    if(u<=0)break
    const r=speed*(1-Math.exp(-2.6*u))
    const x=r*cos(a),y=.76*r*sin(a)+165*u*u
    const alpha=fade*(1-j/17)**2
    c.globalAlpha=alpha
    if(!j)glow(c,x,y,14,'#ffba5b99')
    else{
     c.beginPath();c.moveTo(lastX,lastY);c.lineTo(x,y)
     c.strokeStyle='#ffbe6899';c.lineWidth=1.45;c.stroke()
    }
    lastX=x;lastY=y
    twinkle(x,y,j?1.8:i%3?3:6,.78+.21*sin(i+t*9))
   }
  }
  c.restore()
 }
 // Each bauble pops out when the crystal's progress along the ribbon reaches its height.
 let ballPick=[]
 function refreshBallOrder(){ballPick=balls.map(pickBall)}
 function pickBall(b){
  const h=b.userData.home
  return {b,at:.55+clamp((h.y-1.0)/3.95,0,1)*3.3+.14*Math.sin(atan2(h.x,h.z)*3.7)}
 }
 function decorate(){
  if(!layer.isConnected)return
  photos.forEach((p,i)=>{
   const t=smooth(FLY_B+.6+.07*i,FLY_B+1.15+.07*i,time)
   p.scale.multiplyScalar(t*(1+.17*sin(t*PI)))
  })
 }
 function draw(dt){
  if(!layer.isConnected||document.hidden)return
  const firstFrame=time===0
  const intro=smooth(.1,1.12,time)*(1-smooth(3.9,5.04,time))
  $('introLine').style.setProperty('--intro',intro)
  $('introLine').style.setProperty('--intro-lift',9*(1-smooth(0,1.65,time))+'px')
  const previous=time
  time+=min(dt,100)*.001
  if(previous<FLY_B&&time>=FLY_B)window.chime?.(1)
  if(time>=TOTAL){
   complete();return
  }
  const w=innerWidth,h=innerHeight,d=min(renderer.getPixelRatio(),1.75,Math.sqrt(1800000/(w*h)))
  if(layer.width!==Math.round(w*d)||layer.height!==Math.round(h*d)){
   layer.width=Math.round(w*d);layer.height=Math.round(h*d)
  }
  const T=clamp((time-FLY_A)/(FLY_B-.4-FLY_A),0,1)*4.54
  const burst=time-FLY_B
  const charge=smooth(-.5,0,burst)
  const lift=-.052*(1-smooth(0,4.8,time))+.049*charge
  starlight.zoom(1+lift*(1-smooth(0,.32,burst))-.055*smooth(0,.32,burst)*(1-smooth(.32,1.45,burst)))
  starlight.wave.value=6.1-8.1*clamp(burst/.92,0,1)
  starlight.ripple((burst-.59)/1.08)
  // real tree parts: ribbon + rose velvet bow unfold, lamps wake, baubles pop, gifts grow, topper lights
  atelier.unfold(T)
  if(!atelier.state)ribbon.userData.unfold(T)
  if(T>0&&time<FLY_B+1.25)renderer.shadowMap.needsUpdate=true
  for(const {b,at} of ballPick){
   const p=clamp((T-at)/.34,0,1)
   b.scale.setScalar(b.userData.openBase*(p<=0?0:easeOutBack(p)))
  }
  setLamps(smooth(0,.75,T))
  const gp=clamp((T-.35)/.6,0,1)
  setGifts(Math.max(.0001,easeOutBack(gp)),gp)
  const cp=clamp((time-FLY_B-.04)/.6,0,1)
  crown(cp<=0?0:easeOutBack(cp))
  main.style.opacity=smooth(TOTAL-.85,TOTAL-.12,time)
  // 2D magic on top of the real scene
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,layer.width,layer.height)
  const handoff=smooth(-.42,1.65,burst)
  reveal(.15+.85*handoff)
  view.style.opacity=String(smooth(FLY_A-.3,FLY_A+.35,time))
  const front=h/2+unit*camera.zoom*(3.45-8.55*(.64*T/4.54+.36*(T/4.54)**2))
  view.style.maskImage=burst>=-.39?'':`linear-gradient(transparent ${front-1.34*unit}px, black ${front+.22*unit}px)`
  if(handoff<1)skyDust(w,h,d,1-handoff)
  if(burst>=2.31)return
  c.setTransform(d,0,0,d,w*d/2,h*d/2)
  c.save();c.scale(unit*camera.zoom/100,unit*camera.zoom/100)
  if(burst<.65)comet(burst)
  if(burst>-.14)fireworks(burst)
  c.restore()
  if(firstFrame)$('startupCover')?.remove()
 }
 // Start once the saved opening text has been restored.
 function setBrightness(value){
  brightness=value
  if(!layer.isConnected){
   setLamps(1)
   starLight.material.opacity=value
  }
 }
 return {draw,play,decorate,setBrightness,refreshBallOrder,get covered(){return layer.isConnected&&time<FLY_A-.3}}
})()
