// World-space effects share the tree's depth buffer. All geometry is reused on replay.
const starlight=(()=>{
 const {sin,cos,PI}=Math
 const wave={value:-2}
 function zoom(value){
  if(camera.zoom===value)return
  camera.zoom=value
  camera.updateProjectionMatrix()
 }
 const ring=new T.Mesh(new T.RingGeometry(.97,1,128),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,color:0xffdf92,blending:T.AdditiveBlending
 }))
 ring.rotation.x=-PI/2
 ring.position.y=.07
 scene.add(ring)
 function ripple(t){
  ring.visible=t>0&&t<1&&halo.visible
  if(!ring.visible)return
  ring.scale.setScalar(.3+4.9*(1-(1-t)**2))
  ring.material.opacity=.88*(1-t)**2
 }
 // The shader projects a spray of sparks from behind the prints into the foreground.
 const sparks=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
  uniforms:{phase:{value:0},size:{value:0}},transparent:true,depthWrite:false,
  blending:T.AdditiveBlending,
  vertexShader:`
   uniform float phase,size;
   varying float power;
   void main(){
    float t=clamp((phase-position.z*.18)*1.24,0.,1.);
    float a=position.x+t*.46;
    float r=(1.-pow(1.-t,3.))*(1.3+position.y*4.);
    vec3 p=vec3(cos(a)*r,2.85+sin(a)*r*.86-t*t,position.z*6.-1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    power=smoothstep(0.,.1,t)*(1.-t)*(1.-t);
    gl_PointSize=size*(.06+.16*position.z)*(.4+power);
   }`,
  fragmentShader:`
   varying float power;
   void main(){
    vec2 q=abs(gl_PointCoord-.5)*2.;
    float a=max(0.,1.-length(q));
    gl_FragColor=vec4(1.,.73,.39,power*(a*a+max(0.,1.-8.*q.x*q.y)*a));
   }`
 }))
 sparks.geometry.setAttribute('position',new T.Float32BufferAttribute(
  Array.from({length:960},(_,i)=>[i*2.4,(i*73%101)/101,(i*17%97)/97]).flat(),3))
 sparks.frustumCulled=false
 scene.add(sparks)
 function orbit(p){
  if(motionPreference.matches)p=0
  sparks.visible=p>.19&&p<1&&halo.visible
  sparks.material.uniforms.phase.value=(p-.19)/.81
  sparks.material.uniforms.size.value=unit*renderer.getPixelRatio()
  ripple((p-.21)/.79)
  zoom(1+.047*Math.exp(-((p-.2)**2)/.009)*Math.min(1,p*10)-.045*sin(PI*p)**4)
 }
 function reset(){
  wave.value=-2
  zoom(1);ripple(0);sparks.visible=false
 }
 reset()
 return {wave,zoom,ripple,orbit,reset}
})()

// Bound the number of live flecks even on high-frequency stylus input.
;(()=>{
 let lastX=0,lastY=0,count=0
 view.addEventListener('pointermove',e=>{
  if(!drag||drag.ball||drag.id!==e.pointerId||motionPreference.matches||!halo.visible||count>=20)return
  if(Math.hypot(e.clientX-lastX,e.clientY-lastY)<10)return
  lastX=e.clientX;lastY=e.clientY
  const fleck=document.createElement('span')
  fleck.className='finger-star'
  fleck.setAttribute('aria-hidden','true')
  fleck.textContent='✦'
  fleck.style.cssText=`left:${lastX-6}px;top:${lastY-6}px;font-size:${9+Math.random()*11}px`
  view.after(fleck);count++
  const drift=Math.random()*36-18
  const animation=fleck.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:`translate(${drift}px,36px) rotate(120deg) scale(.2)`}],540)
  animation.onfinish=animation.oncancel=()=>{fleck.remove();count--}
 })
})()

// Short, screen-space accents follow the tapped hanger without intercepting swipes.
function scatterCharm(ball,kind){
 if(motionPreference.matches||!halo.visible)return
 const symbols={bell:'♪♫',cookie:'✧✦',cane:'✶✧',bonbon:'✦✧',heart:'♥♡',crystal:'❄✧'}
 const colors={bell:'#ffe288',cookie:'#ffbe78',cane:'#ff6378',bonbon:'#71ffdf',heart:'#ff659d',crystal:'#a3eaff'}
 const p=ball.getWorldPosition(new V()).project(camera)
 const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
 document.querySelectorAll('.charm-spark').forEach(o=>o.remove())
 for(let i=0;i<10;i++){
  const o=document.createElement('span')
  o.className='charm-spark'
  o.setAttribute('aria-hidden','true')
  o.textContent=(symbols[kind]||'✧✦')[i%2]
  const a=i*.6283,r=Math.min(84,.95*unit)*(1+.3*Math.sin(i*71))
  const dx=r*Math.sin(a),dy=r*Math.cos(a)-(kind==='heart'||kind==='bell'?r:12)
  o.style.cssText=`left:${x}px;top:${y}px;color:${i%2?'white':colors[kind]};text-shadow:0 0 6px ${colors[kind]||'#ffda93'};font-size:${i%2?12:17}px`
  view.after(o)
  const animation=o.animate([
   {transform:'translate(-50%,-50%) scale(.15)',opacity:0},
   {transform:`translate(${dx*.52-6}px,${dy*.52-8}px) scale(1.1)`,opacity:1,offset:.3},
   {transform:`translate(${dx-6}px,${dy-10}px) scale(.48)`,opacity:0}
  ],{duration:790+i%3*85,easing:'ease-out'})
  animation.onfinish=animation.oncancel=()=>o.remove()
 }
}
