// One detached, reusable FX surface. All motion comes from the story clock.
const romance=(()=>{
 const layer=document.createElement('div'),canvas=document.createElement('canvas')
 layer.id='stardust'
 layer.setAttribute('aria-hidden','true')
 layer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;isolation:isolate'
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:screen'
 layer.append(canvas)
 const {PI,sin,cos,min,max,abs}=Math
 const smooth=T.MathUtils.smoothstep
 const world=new T.Scene(),camera=new T.Camera()
 const U={t:{value:0},dpr:{value:1},screenSize:{value:new T.Vector2()},centre:{value:new T.Vector2()},
  radius:{value:new T.Vector2()},signedScene:{value:0},letter:{value:0},fireTime:{value:0},
  safe:{value:new T.Vector4()},origin:{value:new T.Vector2()},finger:{value:new T.Vector2()}}
 let w=0,h=0,renderer,last,dirty=true,still,heart,comets,sky,finger,mode,prints=[]
 const random=seededRandom(123)
 // World coordinates are measured in CSS pixels at the focal plane. A small
 // defocus circle replaces a full-screen bloom pass for distant particles.
 const common=`
 uniform float t,dpr,signedScene,letter,fireTime;
 uniform vec2 screenSize,centre,radius,origin,finger;
 uniform vec4 safe;
 attribute vec4 seed;
 varying vec3 tint;
 varying float rays;
 const float tau=6.2831853;
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float sq(float x){return x*x;}
 void emitStar(vec3 p,float diameter,vec3 color,float alpha,float sparkle){
   float lens=1.8*min(screenSize.x,screenSize.y);
   float zoom=lens/max(lens*.28,lens-p.z);
   vec2 pixel=centre+p.xy*zoom;
   vec2 ndc=2.*pixel/screenSize-1.;
   gl_Position=vec4(ndc.x,-ndc.y,0.,1.);
   gl_PointSize=max(1.,diameter*dpr*zoom);
   float border=max(max(safe.x-pixel.x,pixel.x-safe.z),max(safe.y-pixel.y,pixel.y-safe.w));
   if(signedScene>0.)alpha*=smoothstep(0.,19.,border);
   tint=color*max(0.,alpha);
   rays=sparkle;
 }`
 const fragmentShader=`
 varying vec3 tint;
 varying float rays;
 void main(){
   vec2 d=abs(2.*gl_PointCoord-1.);
   float r=dot(d,d);
   float glow=exp(-6.*r)*.22 + exp(-34.*r);
   float star=exp(-46.*min(d.x,d.y)) * (1.-max(d.x,d.y));
   vec3 c=tint*(glow+rays*star);
   gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));
 }`
 function cloud(count,shader,init){
  const pos=new Float32Array(count*3),seeds=new Float32Array(count*4)
  for(let i=0;i<count;i++)init(i,pos,seeds)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('seed',new T.BufferAttribute(seeds,4))
  const mat=new T.ShaderMaterial({uniforms:U,vertexShader:common+shader,fragmentShader,transparent:true,
   depthWrite:false,depthTest:false,blending:T.AdditiveBlending,premultipliedAlpha:true})
  const points=new T.Points(geo,mat)
  points.frustumCulled=false
  world.add(points)
  return points
 }
 // Rounded lobes, an open cleft and a taper. Resample in the actual viewport,
 // rather than stepping an angle, so neither cusp collects a stack of prints.
 function halfPath(rx,ry,top=-.53){
  const curve=new T.CurvePath()
  const p=(x,y)=>new T.Vector2(rx*x,ry*y)
  curve.add(new T.CubicBezierCurve(p(0,top),p(.44,-1.32),p(1,-.92),p(1,-.36)))
  const shoulder=mode==='signed'?smooth(ry/rx,.70,1.28):0
  curve.add(new T.CubicBezierCurve(p(1,-.36),p(1,.21+.28*shoulder),p(.53+.25*shoulder,.56),p(0,1)))
  return curve
 }
 const heartShader=`
 void main(){
   float u=seed.x, phase=seed.y, depth=seed.z, a=seed.w;
   float signX=sign(position.x);
   float s=sin(t*2.4+a*41.);
   float sweep=pow(.5+.5*cos(10.*u-4.6*t),8.);
   float bead=step(.988,a);
   float size=clamp(min(radius.x,radius.y)/275.,.63,1.45);
   vec3 gold=vec3(1.,.63,.25),pearl=vec3(1.,.86,.65),ruby=vec3(1.,.15,.23);
   vec3 color=mix(ruby,gold,phase);
   float bright=.32+.56*phase+.16*s+.50*sweep;
   vec3 p;
   float diameter;
   if(signedScene>0. || letter>0.){
     float form=smoothstep(.06,.98,t-.38*u);
     float spread=1.-form;
     vec2 v=position.xy*radius;
     p=vec3(v*(1.+.013*sin(24.*u+t*1.7+phase*6.)+.096*(depth-.5)),
            size*(phase-.5)*18.);
     p.xy+=spread*(v*.74+vec2(signX,-1.)*size*104.);
     bright*=form*(.52+.48*sweep);
     if(letter>0.)bright*=.23;
     diameter=size*(2.+a*5.+bead*14.);
     color=mix(color,pearl,sweep*.65);
   }else{
     float form=smoothstep(.19+.35*phase+.49*u,1.85+.7*depth+.3*u,t);
     float open=smoothstep(4.05,4.94,t);
     // Elliptic cross-sections in depth. The surface is displaced by
     // travelling waves; a second, thinner shell draws threads of light.
     float shell=step(.74,depth);
     float lat=(phase-.5)*2.85;
     float z=sin(lat)*.48;
     float wave=sin(33.*u+4.*t+z*19.);
     float R=mix(cos(lat)*(.92+.10*a)+wave*.019,1.+wave*.024+(a-.5)*.049,shell);
     vec3 v=vec3(position.xy*R,z*mix(1.,.20,shell));
     v.y+=.02*sin(4.*t+u*9.);
     v.xz=turn(.40*sin((t-2.55)*1.47))*v.xz;
     v.yz=turn(.10*cos(t*1.9))*v.yz;
     // A softer second beat follows the first. Front-facing sparks catch
     // a warm key light while the far shell is dimmer through the glass.
     float beat=4.8*t-1.8;
     float pulse=.042*pow(.5+.5*cos(beat),13.)+.022*pow(.5+.5*cos(beat-1.45),17.);
     v*=.90+.079*form+pulse;
     vec3 start=vec3(signX*(.25+depth*1.65),1.45-2.9*phase,(a-.5)*1.8);
     start.xy=turn(signX*form*2.15)*start.xy;
     vec3 path=mix(start,v,form);
     path*=1.+open*(.6+a*1.7);
     path.z+=open*phase;
     p=path*radius.x;
     color=mix(color,pearl,clamp(bead+sweep*.42+.21*shell,0.,1.));
     color=mix(color,ruby,.30*(1.-phase));
     bright*=(.42+.57*form+.42*shell)*smoothstep(0.,1.3,t);
     bright*=mix(1.,.68+.48*smoothstep(-.34,.24,v.z),form);
     bright*=1.-smoothstep(4.24,4.80,t);
     diameter=size*(3.6+6.1*a+bead*(16.+7.*s));
     if(depth<.056){
       diameter=size*44.;
       bright*=.091;
       color=ruby;
     }
     // Two luminous tips trace the edges, each shedding a tapered tail.
     if(position.z>0.){
       float behind=(t-.14)*.56-u;
       float draw=smoothstep(.14,1.,t);
       p=vec3(mix(finger-centre,position.xy*radius*(1.+.022*(phase-.5)),draw),0.);
       p.z=radius.x*.26*sin(3.14159*draw);
       bright=step(0.,behind)*exp(-8.*abs(behind))*(1.-smoothstep(1.84,2.2,t));
       diameter=size*(6.+22.*bright+36.*bright*step(.85,phase));
       color=mix(gold,pearl,bright);
       // After the tips meet, unwind a double helix of champagne sparks
       // around the rim. Signed u keeps both strands continuous at the cleft.
       if(t>2.2){
         float along=signX*u;
         float twist=along*tau*3.+t*3.7+step(.5,phase)*3.14159;
         float envelope=smoothstep(2.2,2.75,t)*(1.-smoothstep(4.05,4.77,t));
         vec3 strand=vec3(position.xy*(.98+pulse+.060*cos(twist)+.018*(depth-.5)),
                          .14*sin(twist));
         strand.xz=turn(.40*sin((t-2.55)*1.47))*strand.xz;
         strand.yz=turn(.10*cos(t*1.9))*strand.yz;
         p=strand*radius.x*(1.+open*(.6+a));
         bright=envelope*(.23+.57*pow(.5+.5*cos(tau*along-4.*t),5.))*(.8+strand.z);
         color=mix(gold,pearl,.5+.45*sin(twist));
         diameter=size*(4.3+4.*a+bead*13.);
       }
     }
   }
   emitStar(p,diameter,color,bright,bead*1.6);
 }`
 // A shell's velocity vectors uniformly cover a sphere. A closed-form drag
 // integral and gravity are sampled at several earlier times for each trail.
 const fireShader=`
 void main(){
   float id=seed.x, trail=seed.y, speed=seed.z, kind=seed.w;
   float unit=min(screenSize.x,screenSize.y);
   float left=mod(id,2.);
   float cycle=floor((fireTime-.69*id)/5.52);
   float age=fireTime-.69*id-5.52*cycle;
   float f=fract((id+1.)*.367+cycle*.619);
   vec2 anchor=vec2(mix(.09+.19*f,.92-.20*f,left),.12+.49*fract(id*.731+cycle*.371))*screenSize;
   if(screenSize.y>screenSize.x && signedScene>.5){
     anchor.y=(.13+.13*f+step(1.5,mod(id,3.))*.57)*screenSize.y;
     anchor.x=mix(.21+.17*f,.83-.17*f,left)*screenSize.x;
   }
   float shellDepth=(f-.5)*unit*.55;
   vec3 dest=vec3(anchor-centre,shellDepth);
   vec3 p;
   float alpha=0.,diameter=0.;
   vec3 color=mix(vec3(1.,.62,.22),vec3(1.,.24,.36),step(1.65,mod(id,3.)));
   color=mix(color,vec3(1.,.91,.73),kind*.87);
   if(age<.61){
     float travel=max(0.,age-trail*.22)/.61;
     p=mix(vec3(origin-centre,0.),dest,1.-sq(1.-travel));
     p.y-=unit*.12*sin(3.14159*travel);
     alpha=step(.985,kind)*(1.-trail)*.51*travel;
     diameter=13.-trail*6.;
   }else{
     float dt=age-.61-trail*.21;
     float flight=max(0.,dt);
     // Vary the salvo silhouette: a hollow chrysanthemum, a trailing
     // willow and a rose shell with a delayed inner white burst.
     float style=mod(id+cycle,3.);
     float willow=step(.5,style)*(1.-step(1.5,style));
     float inner=step(1.5,style)*step(speed,.74);
     dt-=inner*.28;
     flight=max(0.,dt);
     float velocity=mix(.86+.14*speed,speed,step(.5,style));
     float reach=unit*(.17+.17*f)*velocity*(1.-.24*inner)*(1.-exp(-2.38*flight));
     p=dest+position*reach;
     p.y+=(.065+.071*willow)*unit*flight*flight;
     p.x+=unit*.022*flight*flight*sin(id*1.7+cycle);
     color=mix(color,vec3(1.,.92,.79),inner);
     float spark=.71+.29*sin(39.*dt+93.*kind);
     alpha=step(0.,dt)*(1.-smoothstep(.46,1.18+.81*kind,dt))*spark*(1.-trail*(.93-.19*willow));
     diameter=(5.8-3.*trail+5.*kind)*clamp(unit/650.,.67,1.18);
     if(kind>.985 && dt<.26){diameter+=46.*exp(-16.*flight);alpha*=1.1;}
   }
   if(cycle<0.||fireTime<0.)alpha=0.;
   if(signedScene<.5)alpha*=.42;
   emitStar(p,diameter,color,alpha,step(.969,kind));
 }`
 const snowShader=`
 void main(){
   float unit=min(screenSize.x,screenSize.y);
   float depth=seed.x;
   vec3 p=vec3(vec2(seed.y,fract(seed.z+t*(.012+.044*depth)))*screenSize-centre,(depth-.5)*unit*.7);
   p.x+=sin(t*.78+seed.y*42.)*18.;
   float alpha=(.37+.27*sin(seed.y*104.+t*1.7))*(.52+.48*depth);
   float diameter=3.+depth*4.;
   vec3 color=mix(vec3(1.,.52,.21),vec3(1.,.92,.86),seed.w);
   if(position.z>0.){
     float a=seed.y*tau;
     float age=t-seed.z*.19;
     float radius=unit*(.07+1.-exp(-2.3*max(0.,age)));
     p=vec3(origin-centre+vec2(cos(a),sin(a))*radius,(seed.x-.5)*unit*.05);
     diameter=4.+11.*seed.w;
     alpha=step(0.,age)*(1.-smoothstep(.12,1.1,age))*step(.5,signedScene);
   }else if(seed.w<.045){
     diameter=16.+depth*40.;
     alpha*=.22;
   }
   emitStar(p,diameter,color,alpha,step(.94,seed.w));
 }`
 function init(){
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,depth:false})
  // The same midnight vignette is visible during the whole heart shot.
  sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,
   vertexShader:`
    varying vec2 uvSky;
    void main(){uvSky=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
    varying vec2 uvSky;
    void main(){
      vec2 uv=uvSky-vec2(0.,.07);
      float r=dot(uv,uv);
      vec3 color=mix(vec3(.018,.022,.079),vec3(.090,.047,.119),exp(-2.35*r));
      color+=vec3(.109,.004,.044)*exp(-4.6*r);
      gl_FragColor=vec4(color,1.);
    }`}))
  sky.frustumCulled=false
  world.add(sky)
  cloud(1720,snowShader,(i,pos,seeds)=>{
   pos[i*3+2]=i>=620?1:0
   seeds.set([random(),random(),random(),random()],4*i)
  })
  comets=cloud(8*157*7,fireShader,(i,pos,seeds)=>{
   const id=Math.floor(i/(157*7)),j=Math.floor(i/7),a=j*2.399963
   const z=2*((j%157)+.5)/157-1,r=Math.sqrt(1-z*z)
   pos.set([r*sin(a),r*cos(a),z],3*i)
   seeds.set([id,(i%7)/6,.61+.39*(j*.793%1),j*.618%1],4*i)
  })
  heart=cloud(13500,heartShader,(i,pos,seeds)=>{
   const u=(i*.61803398875)%1
   pos[i*3+2]=i%11===0?1:0
   seeds.set([u,random(),random(),random()],4*i)
  })
 }
 function enter(next){
  last=-1;mode=next;dirty=true
  for(const print of prints)print.el.remove()
  prints=[]
  if(mode==='tree'){layer.remove();return}
  if(mode==='return'){
   finger=window.heartOrigin;window.heartOrigin=null
   document.body.append(layer)
   window.chime?.(1)
  }else $('story').prepend(layer)
  layer.style.zIndex=mode==='return'?'7':'0'
  layer.style.background=''
  layer.style.opacity='1'
 }
 function layout(){
  w=innerWidth;h=innerHeight;dirty=false
  U.screenSize.value.set(w,h)
  U.centre.value.set(w/2,h*.47)
  sky.visible=mode==='return'
  U.finger.value.set((finger?.x??.5)*w,(finger?.y??.47)*h)
  U.origin.value.set(w*(w/h>=1.25?.28:.5),h*(w/h>=1.25?.47:.21))
  U.safe.value.set(0,0,0,0)
  const signed=mode==='signed',letter=mode==='letter'
  U.letter.value=Number(letter);U.signedScene.value=Number(signed)
  heart.visible=mode==='return'||signed||letter
  comets.visible=signed||mode==='gift'
  const radius=min(w*.385,h*.375)
  let rx=radius,ry=radius,cleft=-.53
  let size=0,adjust=p=>1
  if(signed){
   const box=$('signed').getBoundingClientRect()
   const cx=w/2,cy=h*.47
   U.safe.value.set(box.left-4,box.top-4,box.right+4,box.bottom+4)
   size=min(w*.127,h*.105,118)
   rx=min(w*.5-size*.62,h*.58)
   ry=min(h*.53-max(68,h*.10)-size*.51,w*.485)
   ry=max(50,ry)
   cleft=-min(.74,max(.51,(cy-box.top+.47*size+6)/ry))
   const n=photos.length
   const count=n?12:0
   const curve=halfPath(rx,ry,cleft)
   // Fit each rotated paper's conservative bounding box, then test all pairs.
   // If a corner would cover the caption, slide it out along its own radius.
   const candidates=[]
   for(let i=0;i<count;i++){
    const side=i%2?1:-1, u=(Math.floor(i/2)+.5)*2/count,point=curve.getPointAt(u)
    candidates.push({side,u,x:point.x*side,y:point.y})
   }
   let fitted=[]
   for(let attempt=0;attempt<=20;attempt++){
    fitted=[]
    const dx=size*.56+2,dy=size*.47+2
    for(const p of candidates){
     const scaleX=(box.width/2+dx+5)/max(1,abs(p.x))
     const scaleY=((p.y<0?cy-box.top:box.bottom-cy)+dy+5)/max(1,abs(p.y))
     const k=max(1,min(scaleX,scaleY))
     const x=cx+p.x*k,y=cy+p.y*k
     if(x<dx||w-x<dx||y<dy||y+dy>h-max(60,h*.09)||
      fitted.some(q=>abs(x-q.x)<2*dx&&abs(y-q.y)<2*dy))break
     fitted.push({...p,x,y})
    }
    if(fitted.length===count)break
    size*=.93
   }
   // Keep the gold thread tangent to the photos, even where the caption
   // pushes the lower arc outwards on tall phones.
   adjust=p=>{
    const x=abs(p.x)/(box.width/2+size*.37+4)
    const y=abs(p.y)/((p.y<0?cy-box.top:box.bottom-cy)+size*.26+4)
    const k=1/Math.pow(x**10+y**10,.1)
    return 1+max(0,k-1)
   }
   for(const item of prints)item.el.remove()
   prints=fitted.map((p,i)=>{
    const el=document.createElement('canvas')
    el.width=240;el.height=180;el.className='memory-print'
    el.getContext('2d').drawImage(photos[i%n].material.map.image,0,0,240,180)
    el.style.cssText='position:absolute;left:0;top:0;width:'+size+'px;height:'+size*.78+'px;'+
     'background:#f8dfbd;border:1px solid #ffdb9a;box-shadow:0 5px 18px #07051ac9,0 0 13px #efaf5f44;opacity:0'
    layer.append(el)
    return {...p,el}
   })
  }
  U.radius.value.set(rx,ry)
  const path=halfPath(rx,ry,cleft),points=path.getSpacedPoints(700)
  const {position,seed}=heart.geometry.attributes
  for(let i=0;i<position.count;i++){
   const p=points[Math.round(seed.getX(i)*700)]
   const k=adjust(p)
   position.setX(i,k*p.x/rx*(i%2?1:-1))
   position.setY(i,k*p.y/ry)
  }
  position.needsUpdate=true
 }
 function draw(next,ms){
  if(next!==mode)enter(next)
  if(!renderer)init()
  const reduce=motionPreference.matches
  if(w!==innerWidth||h!==innerHeight||still!==reduce)dirty=true
  if(!dirty&&last>=0&&(reduce||ms-last<21&&ms>=last))return
  last=ms;still=reduce
  if(dirty)layout()
  const dpr=min(1.65,renderBudget.ratio(w,h),Math.sqrt(2200000/(w*h)))
  if(dpr!==U.dpr.value||canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
   U.dpr.value=dpr
   renderer.setDrawingBufferSize(w,h,dpr)
  }
  const t=reduce?3.36:ms/1000
  U.t.value=t;U.fireTime.value=mode==='gift'?(reduce?1.1:t-6.3):t
  if(mode==='return'){
   
   layer.style.opacity=smooth(t,0,.86)
  }
  if(mode==='signed'){
   for(const p of prints){
    const f=smooth(t,.14+p.u*.48,1.48+p.u*.48)
    const bend=(1-f)*p.side
    const x=p.x+bend*w*(.23+.12*sin(PI*f))
    const y=p.y+(1-f)*(p.y-h*.47)*.62
    p.el.style.opacity=smooth(f,0,.74)
    p.el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) perspective(580px) rotateY('+
     bend*55+'deg) rotate('+(-p.side*(5*cos(PI*p.u)+sin(t+5*p.u))-bend*19)+'deg) scale('+(f*.55+.45)+')'
   }
  }
  renderer.render(world,camera)
 }
 new ResizeObserver(()=>{dirty=true}).observe($('signed'))
 return {enter,draw}
})()
