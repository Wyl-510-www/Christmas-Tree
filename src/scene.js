'use strict';
const T=THREE, $=id=>document.getElementById(id),view=$('view'),tip=$('tip');
if(!view.getContext('webgl2',{alpha:true,antialias:true})){
  $('startupCover').remove()
  tip.textContent='请启用硬件加速或换用支持 WebGL 2 的浏览器';throw Error('WebGL 2 required')
}
const renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true});
const scene=new T.Scene(),root=new T.Group(),camera=new T.OrthographicCamera(-5,5,4,-4,.1,60);
let breadth=1.105;root.scale.set(breadth,1,breadth)
scene.add(root,new T.HemisphereLight(0xfff0f4,0xcfe8e0,1.5));
function sun(color,intensity,x,y,z){
  const light=new T.DirectionalLight(color,intensity);light.position.set(x,y,z);scene.add(light);return light
}
const key=sun(0xfff2e0,2.2,4,8,5);sun(0xff9db4,3.2,-3,6,-4);
const rand=seededRandom(23)
const tau=Math.PI*2,V=T.Vector3,clamp=T.MathUtils.clamp;
const radius=y=>2.28*(5.65-y)/4.93+.13;
function surface(y,a,r=radius(y)){return new V(Math.sin(a)*r,y,Math.cos(a)*r)}
// Lift baubles across the velvet folds while keeping them close to the foliage.
function ornamentPoint(y,a){
 let r=radius(y)+.142
 for(const band of ribbonAt(a)){
  const gap=Math.abs(y-band.y)-band.w*.5
  if(gap<.2)r=Math.max(r,band.r+.154-.5*(y-band.y)-.52*Math.max(gap,0))
 }
 return surface(y,a,r)
}
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const glowMap=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 for(const [x,a] of [[0,1],[.08,.9],[.23,.4],[.6,.08],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,128,128)
});
function dots(parent,points,color,size,halo=false){
 const geom=new T.BufferGeometry().setFromPoints(points);
 const mat=new T.PointsMaterial({color,size,map:glowMap,transparent:true,depthWrite:false,blending:halo?T.AdditiveBlending:T.NormalBlending});
 const obj=new T.Points(geom,mat);parent.add(obj);return obj
}
let lamps=[];
for(let i=0;i<770;i++){
 const y=1.01+4.43*(1-Math.sqrt(rand()));
 const a=i*2.4,jitter=rand()
 // Keep bulbs away from the velvet so a point sprite cannot straddle its folds.
 if(ribbonAt(a).some(b=>Math.abs(y-b.y)<b.w*.5+.025))continue
 lamps.push(surface(y,a,radius(y)+.087-.152*jitter))
}
const clockUniform={value:0}
const seatOrnaments=buildTree(T,root,lamps,clockUniform);const reflectGifts=buildGifts(T,root);
// Reuse the light-space depth map whenever only snow and light intensity change.
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
key.target.position.y=2.9;scene.add(key.target);key.castShadow=true;
const shadowSize=matchMedia('(pointer: coarse)').matches?1024:1536;
key.shadow.mapSize.set(shadowSize,shadowSize);
Object.assign(key.shadow.camera,{left:-3.7,right:3.7,top:3.7,bottom:-3.7,near:.2,far:15});
key.shadow.camera.updateProjectionMatrix();
key.shadow.normalBias=.018;key.shadow.bias=-.00045;key.shadow.radius=2;
root.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true});
const halo=dots(root,lamps,0xff7d9c,22,true),cores=dots(root,lamps,0xfff3d6,6,true);
const glints=dots(root,lamps.filter((p,i)=>i%4===0),0xffe3a3,25,true);
glints.material.map=texture(128,128,c=>{
 c.translate(64,64);c.rotate(.36);
 for(let i=0;i<4;i++){
  c.rotate(Math.PI/2);
  const g=c.createLinearGradient(0,0,62,0);
  g.addColorStop(0,'#fff');g.addColorStop(.32,'#ffffff9c');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.beginPath();c.moveTo(0,-5);c.lineTo(64,0);c.lineTo(0,5);c.fill()
 }
});
const starLight=dots(root,[new V(0,5.9,.16),new V(0,5.9,-.16)],0xffb3c7,80,true);
starLight.material.color.multiplyScalar(.48);
const dust=dots(scene,Array.from({length:540},()=>new V()),0xffe0b8,5,true);
// Modulate individual lights before blending, keeping the cores when bloom is off.
for(const [i,obj] of [halo,cores,glints,starLight].entries()){
 obj.material.onBeforeCompile=shader=>{
  shader.uniforms.seconds=clockUniform
  shader.uniforms.frontY=starlight.wave
  shader.vertexShader='uniform float frontY; uniform float seconds; varying float powerLamp;\n'+shader.vertexShader.replace('gl_PointSize = size;',`
   float seedLamp=fract(dot(position,vec3(14.61,3.71,7.37)));
   float pulse=.83+.17*sin(seconds*(.84+seedLamp*1.3)+position.y*24.+position.x*17.);
   float dist=position.y-frontY;
   float crest=max(0.,1.-abs(dist)*.86);
   powerLamp=pulse*(.64+.36*seedLamp)*(.045+smoothstep(-.2,.16,dist)*(.955+2.3*crest));
   pulse*=1.+crest*.76;
   gl_PointSize=size*(.69+.52*seedLamp)*pulse;`)
  shader.fragmentShader='varying float powerLamp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a *= powerLamp;
    #include <opaque_fragment>`)
 }
}
const flakes=[[-5,360,3,.67],[.5,190,6,.68],[5,63,14,.46]].map(([z,count,size,opacity])=>{
 const layer=dots(scene,Array.from({length:count},()=>new V(rand()*22-11,rand()*16-5,z+rand())),0xfff6ee,size)
 layer.frustumCulled=false;layer.material.opacity=opacity;return layer
})
const balls=[],photos=[],historyStack=[];
const mounts=[[0,4.8,.17],[3,3.99,-.59],[4,3.74,.57],[5,3.25,-.18],[2,2.31,-.57],[1,2.09,.52]]
const backMounts=mounts.map(([k,y,a])=>[k,y,a+Math.PI])
function conflicts(point,skip){
 return balls.some(o=>o!==skip&&o.userData.home.distanceTo(point)<.34)||photos.some(photo=>{
  const {x,y,z}=photo.userData.home,a=Math.atan2(x,z)
  const p=point.clone().applyAxisAngle(new V(0,1,0),-a)
  return p.z>0&&Math.abs(p.x)<.54&&Math.abs(y-p.y)<.48
 })
}
const sphere=new T.SphereGeometry(.135,24,16),cap=new T.CylinderGeometry(.042,.052,.06,20);
// Sample the mountain plate in reflection space. Mirror the panorama at its seam.
const horizon=new T.CanvasTexture($('sky'))
horizon.colorSpace=T.SRGBColorSpace
const turn={value:0}
const cluster=()=>Array.from({length:6},()=>new T.Vector4(0,1,0,0))

function enamel(colors,kind=0){
 const map=texture(256,256,c=>{
  const g=c.createLinearGradient(0,0,0,256);
  colors.forEach((color,i)=>g.addColorStop([0,.18,.39,.52,.72,.92,1][i],color));
  c.fillStyle=g;c.fillRect(0,0,256,256);
  function shine(x,y,w,h,angle,color){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
   const glow=c.createRadialGradient(0,0,0,0,0,1);
   glow.addColorStop(0,color);glow.addColorStop(.47,color+'ba');glow.addColorStop(1,color+'00');
   c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore()
  }
  shine(73,60,55,19,-.59,'#fff3df');shine(184,70,14,10,.6,'#fff6cd');
  shine(227,112,6,40,-.2,'#ffd9a0');shine(65,198,31,7,.68,'#ffb88a');
  for(let n=1;n<51;n++){
   const a=n*2.4, r=63+43*Math.sin(n*71)**2
   shine(128+r*Math.cos(a),128+r*Math.sin(a),n%5+1,2+n%4,a,'#ffd9a8')
  }
 });
 const m=new T.MeshMatcapMaterial({matcap:map})
 m.customProgramCacheKey=()=>String(kind)
 m.userData.cluster=cluster()
 m.onBeforeCompile=function(shader){
  shader.uniforms.bulbs={value:this.userData.cluster}
  shader.uniforms.horizon={value:horizon}
  shader.uniforms.turn=turn
  shader.uniforms.seconds=clockUniform
  shader.vertexShader='varying vec3 localBall;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    localBall=position;
  `)
  shader.fragmentShader=`
    varying vec3 localBall;
    uniform vec4 bulbs[6];
    uniform sampler2D horizon;
    uniform float turn,seconds;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=reflect(vec3(0.,0.,-1.),normal)*mat3(viewMatrix);
    vec2 envUV=vec2(acos(clamp(ray.z,-1.,1.))*.31831,.56+.58*ray.y);
    vec3 lake=texture2D(horizon,envUV,1.).rgb;
    float ct=cos(turn),st=sin(turn);
    vec3 localRay=vec3(ct*ray.x-st*ray.z,ray.y,st*ray.x+ct*ray.z);
    vec3 spark=vec3(0.);
    for(int i=0;i<6;i++){
      vec3 delta=bulbs[i].xyz;
      float d=length(delta);
      float spec=max(0.,dot(localRay,delta/max(.001,d)));
      float seed=bulbs[i].w;
      float pulse=.83+.17*sin(seconds*(.84+fract(seed)*1.3)+floor(seed)*.01);
      spark+=vec3(1.,.68,.45)*pulse*(.28*pow(spec,11.)+1.5*pow(spec,98.))/(1.+6.*d*d);
    }
    float rim=pow(max(0.,1.-abs(normal.z)),2.6);
    float latitude=localBall.y+.008*sin(12.*atan(localBall.z,localBall.x));
    float lace=1.-smoothstep(.001,.006,abs(abs(latitude)-.026));
    outgoingLight*=.61+.36*smoothstep(-.4,.87,ray.y);
    ${kind===0?'outgoingLight*=vec3(1.05,.72,.78);outgoingLight.r+=.068*pow(max(0.,normal.z),3.);':''}
    outgoingLight+=lake*(.074+.49*rim)+spark*${kind===2?'.22':'.95'};
    float windowLight=pow(max(0.,dot(normal,normalize(vec3(-.46,.61,.7)))),90.);
    outgoingLight*=.67+.33*smoothstep(-.8,.5,normal.y);
    outgoingLight+=rim*vec3(.36,.22,.24)+windowLight*vec3(.98,.86,.86);
    ${kind===1?'outgoingLight+=vec3(.42,.24,.08)*lace;':kind===2?'outgoingLight=mix(outgoingLight,vec3(.93,.78,.8),.27)+vec3(.2,.1,.18)*rim;':'outgoingLight+=vec3(.45,.12,.2)*pow(max(0.,-normal.y),5.);'}
    #include <opaque_fragment>`)
 }
 return m
}
const paints=[
 enamel(['#5a1030','#c23a5e','#f0608a','#a82648','#6b1638','#e04a72','#ffd98e']),
 enamel(['#8a5a1a','#ffd98e','#fff8dc','#e8a83f','#9a6a24','#ffe09a','#fff4c8'],1),
 enamel(['#fbd9e2','#fff8f0','#fce8ee','#eab6c4','#b0788a','#f0c4d0','#fffaf4'],2)
];
const gold=paints[1];
const thread=new T.TorusGeometry(.066,.006,4,16)
const anchor=new T.CylinderGeometry(.005,.004,1,5)
function tie(a,from,to){
 const m=new T.Object3D(),d=to.clone().sub(from)
 m.scale.y=d.length();m.position.copy(from).lerp(to,.5)
 m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
 m.updateMatrix()
 return new T.Matrix4().makeRotationY(a).multiply(m.matrix)
}
// Scalloped brass skirt on each crimp cap.
for(let i=0;i<cap.attributes.position.count;i++){
 const p=cap.attributes.position
 if(p.getY(i)<0)p.setY(i,p.getY(i)+.009*(i%2))
}
cap.computeVertexNormals()
const fluted=new T.SphereGeometry(.135,48,22);
const vertex=fluted.attributes.position;
for(let i=0;i<vertex.count;i++){
 const x=vertex.getX(i),z=vertex.getZ(i),r=.97+.052*Math.cos(12*Math.atan2(x,z));
 vertex.setXYZ(i,x*r,vertex.getY(i)*1.24,z*r)
}
fluted.computeVertexNormals()
// Leave the face of the tree clear for the prints. Choose focal baubles in
// the gaps between pairs of prints, keeping the back procedurally populated.
const placements=[
 [4.46,-.68,0],[4.28,-.18,1],[4.39,.91,2],
 [3.38,-.95,0],[3.52,-.63,2],[3.43,.224,1],
 [2.83,.83,0],[2.79,-1.1,2],[2.38,.96,2],
 [1.99,-1.05,0],[2.13,-.125,1],[1.32,.215,1],
 [1.34,.94,0],[1.28,-.83,2],[1.09,-.28,0]
]
for(let j=0;j<6;j++){
 const n=13-j*2;
 for(let i=0;i<n;i++){
  let a=(i+.32+j*.48)*tau/n,y=1.14+j*.69+rand()*.22;
  if(Math.cos(a)>.5)continue
  // Search around the original whorl for a free pocket between hems.
  let site
  for(let n=0;n<32;n++){
   const A=a+.041*Math.sin(2.4*n)*Math.sqrt(n),Y=y+.088*Math.cos(2.4*n)*Math.sqrt(n)
   if(Y<1.07||Y>4.96||Math.cos(A)>-.32)continue
   if(ribbonAt(A).some(b=>Math.abs(Y-b.y)<b.w*.5+.166))continue
   if(placements.some(([h,b])=>ornamentPoint(h,b).distanceTo(ornamentPoint(Y,A))<.36))continue
   site=[A,Y];break
  }
  if(!site)continue
  ;[a,y]=site
  placements.push([y,a,(i+j)%3])
 }
}
function clonePaint(source){
  const paint=source.clone()
  paint.userData.cluster=cluster()
  paint.onBeforeCompile=source.onBeforeCompile
  paint.customProgramCacheKey=source.customProgramCacheKey
  return paint
}
for(const [y,a,type] of placements){
  const paint=clonePaint(paints[type])
  const b=new T.Mesh(type===1?fluted:sphere,paint);b.castShadow=true;
  b.scale.setScalar([1.13,.97,.69][type]*(.94+.12*rand()));b.position.copy(ornamentPoint(y,a));
  const hook=new T.Object3D();hook.position.y=type===1?.18:.15;hook.updateMatrix();
  const loop=new T.Object3D();loop.scale.set(.55,1.55,1);
  loop.position.set(0,hook.position.y+.095,-.08);
  loop.rotation.order='YXZ';loop.rotation.set(-.79,a,0);
  loop.position.applyAxisAngle(new V(0,1,0),a);loop.updateMatrix();b.userData.fittings=[hook.matrix,loop.matrix,tie(a,new V(0,hook.position.y+.16,-.15),new V(0,hook.position.y+.23,-.89))];
  b.userData.startYaw=a;b.userData.home=b.position.clone();balls.push(b);root.add(b)
}
// Share a single draw call per fitting type across the entire tree.
const fittings=[cap,thread,anchor].map(geo=>{
 const mesh=new T.InstancedMesh(geo,gold,balls.length);
 mesh.frustumCulled=false;root.add(mesh);return mesh
});
const hiddenAnchor=new T.Matrix4().makeScale(0,0,0)
const tempMatrix=new T.Matrix4();
function makePhoto(k,y,a,map){
 const p=new T.Mesh(new T.PlaneGeometry(.85,.638),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
 p.material.color.set(0xfff4e6);if(map)p.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const back=new T.Mesh(new T.BoxGeometry(.858,.646,.035),new T.MeshStandardMaterial({color:0xe8c4b0,roughness:.84}))
 back.position.z=-.019;back.castShadow=true;p.add(back)
 const reverse=new T.Mesh(p.geometry,p.material)
 reverse.rotation.y=Math.PI;reverse.position.z=-.038;p.add(reverse)
 const wire=new T.Mesh(new T.CylinderGeometry(.009,.006,1,6),gold)
 wire.applyMatrix4(tie(0,new V(0,.435,0),new V(0,.245,-1.57)))
 p.add(wire);p.userData.wire=wire
 p.castShadow=true;
 const clip=new T.Mesh(new T.BoxGeometry(.095,.11,.04),gold);clip.position.set(0,.325,.016);clip.castShadow=true;p.add(clip);
 const handle=new T.Mesh(new T.TorusGeometry(.037,.008,5,16),gold);
 handle.position.set(0,.403,.007);p.add(handle);
 const moulding=new T.Shape()
 moulding.moveTo(-.438,-.332);moulding.lineTo(.438,-.332);moulding.lineTo(.438,.332);moulding.lineTo(-.438,.332);moulding.closePath()
 const windowCut=new T.Path()
 windowCut.moveTo(-.409,-.304);windowCut.lineTo(-.409,.304);windowCut.lineTo(.409,.304);windowCut.lineTo(.409,-.304);windowCut.closePath()
 moulding.holes.push(windowCut)
 const frame=new T.Mesh(new T.ExtrudeGeometry(moulding,{depth:.042,bevelThickness:.006,bevelSize:.005,bevelSegments:3}),
  new T.MeshStandardMaterial({metalness:.86,roughness:.235}))
 frame.position.z=-.04;frame.visible=false;p.add(frame);p.userData.frame=frame
 p.userData.home=surface(y,a,radius(y)+(k===0?.55:.373));return p
}
const slots=mounts.concat(backMounts).map(([k,y,a],i)=>makePhoto(k,y,a,i<6?photoMap(k):null))
for(const p of slots.slice(0,6)){photos.push(p);root.add(p)}
photoMap.plate=null
let focusY=2.6,near=false,width,height,unit,progress=0,target=0,angle=0,drag=null;
// Only resize the WebGL drawing buffer when frame pacing changes. Rebuilding
// the sky or calling resize() here would interrupt an active pointer gesture.
const renderBudget=(()=>{
 let mode='auto',level=0,elapsed=0,late=0,good=0
 function ratio(w,h){
  const maxPixels=mode==='high'?3400000:mode==='low'?1100000:2400000
  const cap=mode==='low'?1.25:2
  return Math.min(devicePixelRatio,cap,Math.sqrt(maxPixels/(w*h)))*[1,.82,.66][level]
 }
 function update(next,dt){
  if(next!==mode){
   mode=next;level=elapsed=late=good=0
  }else{
   if(mode!=='auto'||!dt||dt>200)return
   elapsed+=dt
   if(dt>23)late+=dt
   if(elapsed<1200)return
   const slow=late>elapsed*.28
   good=late<elapsed*.03?good+elapsed:0
   elapsed=late=0
   if(slow&&level<2)level++
   else if(good>11000&&level){level--;good=0}
   else return
  }
  const d=ratio(innerWidth,innerHeight)
  if(renderer.getPixelRatio()!==d)renderer.setPixelRatio(d)
 }
 return {ratio,update,get shadowInterval(){return mode==='high'?0:mode==='low'||level?48:32}}
})()
function resize(){
 // A pending drop belongs to the previous camera projection.
 finish(true);
 const w=innerWidth,h=innerHeight,dpr=renderBudget.ratio(w,h);
 renderer.setDrawingBufferSize(w,h,dpr);
 const sky=$('sky'),sw=Math.round(w*dpr),sh=Math.round(h*dpr);
 if(sky.width!==sw||sky.height!==sh){drawSky(sky,sw,sh);horizon.needsUpdate=true}
 height=Math.max(h<560?9.8:7.97,6.14*h/w)/(near?1.65:1);width=height*w/h;unit=h/height;
 Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
 camera.position.set(0,focusY+2,16);camera.lookAt(0,focusY,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 glints.material.size=.32*unit;starLight.material.size=1.55*unit;dust.material.size=.074*unit;halo.material.size=.365*unit;cores.material.size=.094*unit
}
window.addEventListener('resize',resize);resize();
// Orbit in world space so the tree stays upright and the rings fit tall screens.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
const orbitPoint=new V(),verticalAxis=new V(0,1,0)
const canopyMesh=root.children.find(o=>o.userData.pressure)
const orbitLights=[canopyMesh,halo,cores,glints]
const canopyRibbon=root.getObjectByName('velvet')
const flyingMeshes=[...balls,...slots,...root.children.filter(o=>o.geometry?.attributes.swag)]
// A few small gold stars and ice crystals pick up the outer edge of the orbit.
const orbitCharms=(()=>{
 const group=new T.Group()
 scene.add(group)
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
  const r=i%2?.052:.112
  shape.lineTo(r*Math.sin(i*Math.PI/5),r*Math.cos(i*Math.PI/5))
 }
 shape.closePath()
 const stars=new T.InstancedMesh(new T.ExtrudeGeometry(shape,{depth:.02,bevelSize:.008,bevelThickness:.008,bevelSegments:1}),
  new T.MeshPhongMaterial({color:0xffda83,emissive:0x9e5523}),15)
 const ice=new T.InstancedMesh(new T.OctahedronGeometry(.091),
  new T.MeshPhongMaterial({color:0xc6f9fa,emissive:0x416d7a,shininess:74}),15)
 group.add(stars,ice)
 const piece=new T.Object3D()
 stars.frustumCulled=ice.frustumCulled=false
 return (s,phase,extent)=>{
  group.visible=s>0
  if(!s)return
  for(let i=0;i<30;i++){
   const t=phase*1.12+i*2.4,r=extent*(.73+.20*Math.sin(i*7))
   piece.position.set(r*Math.sin(t),2.75+2.6*Math.cos(i*1.73)+.21*Math.sin(t),2.2*Math.cos(t))
   piece.rotation.set(.16*Math.cos(t),.42*Math.sin(t),i%2?.28*Math.sin(t):t*.65)
   const size=s*(.65+.21*Math.cos(i))
   piece.scale.set(size,i%2?size*1.9:size,size)
   piece.updateMatrix()
   ;(i%2?ice:stars).setMatrixAt(i>>1,piece.matrix)
  }
  stars.instanceMatrix.needsUpdate=ice.instanceMatrix.needsUpdate=true
 }
})()
// Soft champagne light along the spiral and a low ring around the trunk.
function lightTrail(count){
 const g=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(count*6),3)
 const uv=[],indices=[]
 for(let i=0;i<count;i++){
  const j=2*i
  uv.push(0,0,0,1)
  if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
 }
 g.setAttribute('position',points)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 const map=texture(4,64,c=>{
  const fade=c.createLinearGradient(0,0,0,64)
  for(const [at,color] of [[0,'#ff9d4700'],[.41,'#ffd47966'],[.5,'#fffbe5'],[.59,'#ffd47966'],[1,'#ff9d4700']])fade.addColorStop(at,color)
  c.fillStyle=fade;c.fillRect(0,0,4,64)
 })
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
 mesh.frustumCulled=false
 scene.add(mesh)
 return mesh
}
const lightPath=lightTrail(540),footRing=lightTrail(161)
let ringExtent
function trailPoint(points,k,x,y,z,half){
 points.setXYZ(2*k,x,y-half,z)
 points.setXYZ(2*k+1,x,y+half,z)
}
let spin=0
function advanceOrbit(dt){
 if(!progress)spin=0
 else if(target&&!drag&&!$('album').open&&!motionPreference.matches&&!document.hidden){
  if(photos.some(p=>p.userData.aim))return
  spin+=Math.min(dt,64)*.000166*progress
 }
}
function orbitPosition(x,y,z){
 return orbitPoint.set(x/breadth,y,z/breadth).applyAxisAngle(verticalAxis,-angle)
}
function flyPhotos(s,phase,extent,charge){
 const rows=Math.min(3,photos.length),crowded=photos.length>6
 const radius=extent*(extent<4?.71:.76)
 photos.forEach((p,i)=>{
  const row=i%rows,count=Math.ceil((photos.length-row)/rows)
  // Offset each launch while keeping the return path reversible on rapid taps.
  const u=clamp((progress-.16-.035*(i*7%4))/.68,0,1)
  const flight=motionPreference.matches?s:u*u*(3-2*u)
  const lift=4*flight*(1-flight)
  const t=phase+[.85,-1.07,1.32][row]+tau*Math.floor(i/rows)/count+.64*lift
  const front=Math.cos(t),side=Math.sin(t),h=p.userData.home
  const level=2.86+((rows-1)/2-row)*1.57
  const y=level+.19*Math.sin(2*t+row)+.24*front
  const orbit=orbitPosition(radius*side,y,3.85*front+1.8*lift)
  p.userData.wire.visible=progress<.01
  p.position.copy(h).lerp(orbit,flight)
  p.position.x*=1-.11*charge
  p.position.z*=1-.11*charge
  p.position.y+=lift*(.52+.15*row)
  const yaw=Math.atan2(h.x,h.z),delta=-angle-yaw
  p.rotation.y=yaw+s*Math.atan2(Math.sin(delta),Math.cos(delta))+.23*side*flight
  p.rotation.z=[.15,.18,-.2,.15,-.12,.16][i%6]*(1-flight)+flight*.115*Math.sin(t*2+row)+.28*lift*side
  const size=Math.min(1.62,extent*.43)*(crowded?.82:1)*(.96+.30*front)
  p.scale.setScalar(T.MathUtils.lerp(atelier.state?.58:.83,size*(p.userData.aim?1.11:1),flight)*(1-.16*charge+.37*lift))
  const gloss=.044*Math.pow(Math.max(0,Math.cos(2*t-.52)),10)
  p.material.color.setHex(0xfff9f0).multiplyScalar(p.userData.aim?1.13:1-.25*flight*Math.max(0,-front)+.12*lift+gloss*flight)
  p.userData.frame.material.emissive.setHex(p.userData.aim?0xf4aa45:0)
 })
}
function pose(){
 turn.value=root.rotation.y=angle
 const u=motionPreference.matches?progress:clamp((progress-.17)/.83,0,1)
 const s=u*u*(3-2*u)
 const charge=motionPreference.matches||progress>=.40?0:Math.sin(Math.PI*progress/.40)**2
 if((shadowState===0)!==(progress===0)){
  for(const obj of flyingMeshes)obj.traverse(child=>{
   if(child.isMesh){
    child.userData.restShadow??=child.castShadow
    child.castShadow=!progress&&child.userData.restShadow
   }
  })
 }
 const extent=Math.min(8.5,width*.5),phase=angle+spin+2.4*s*(1-s)
 const taper=1-s*(extent<4?.37:.16)-.11*charge
 for(const layer of orbitLights)layer.scale.set(taper,1,taper)
 orbitCharms(s,phase,extent)
 canopyRibbon.userData.orbit(s,phase,extent)
 reflectGifts.orbit(s,phase,extent)
 dust.visible=s>0;dust.material.opacity=s*glints.material.opacity;dust.material.size=.126*unit
 for(const mesh of [lightPath,footRing]){
  mesh.visible=s>0&&halo.visible
  mesh.material.opacity=.72*s*glints.material.opacity
 }
 if(s>0){
  const spiral=lightPath.geometry.attributes.position,ring=footRing.geometry.attributes.position
  if(ringExtent!==extent){
   ringExtent=extent
   for(let i=0;i<=160;i++){
    const a=tau*i/160
    trailPoint(ring,i,Math.min(extent*.82,3.36)*Math.sin(a),-.04,2.42*Math.cos(a),.055)
   }
   ring.needsUpdate=true
  }
  const pos=dust.geometry.attributes.position
  for(let k=0;k<pos.count;k++){
   const u=k/pos.count,t=u*tau*3.7+phase+spin*.35
   const r=(.28+.39*u)*extent*(.82+.18*s)+.035*Math.sin(k*37)
   const y=5.36-u*5+.23*Math.cos(2*t),z=2.56*Math.cos(t)
   pos.setXYZ(k,r*Math.sin(t),y+.04*Math.sin(k*39),z)
   trailPoint(spiral,k,(r-.035*Math.sin(k*37))*Math.sin(t),y,z,.056)
  }
  spiral.needsUpdate=true
  pos.needsUpdate=true;dust.frustumCulled=false
 }
 flyPhotos(s,phase,extent,charge)
 if(balls.some(b=>!b.userData.seat?.equals(b.userData.home))){
  seatOrnaments(balls)
  for(const b of balls)(b.userData.seat??=new V()).copy(b.userData.home)
 }
 let fittingsChanged=false;
 balls.forEach((b,i)=>{
  b.position.copy(b.userData.home);
  b.position.x*=1-.11*charge
  b.position.z*=1-.11*charge
  b.rotation.y=Math.atan2(b.position.x,b.position.z)-b.userData.startYaw;
  if(s){
   const t=i*2.39996+phase+spin*(i%3-1)*.13
   const r=extent*(.60+.30*((i*17)%23)/23)
   const y=.18+5.1*((i*13)%31)/31+.22*Math.sin(2*t+i)
   b.position.lerp(orbitPosition(r*Math.sin(t),y,2.38*Math.cos(t)),s)
  }
  // Re-evaluate the nearest bulb only if the ornament moved in tree space.
  if(s<1&&!b.userData.sample?.equals(b.position)){
   const sample=b.userData.sample??=new V()
   sample.copy(b.position)
   const group=b.material.userData.cluster
   const best=[Infinity,Infinity,Infinity,Infinity,Infinity,Infinity]
   for(const lamp of lamps){
    const d=sample.distanceToSquared(lamp)
    if(d>=best[5])continue
    let k=5
    while(k&&d<best[k-1]){
     best[k]=best[k-1];group[k].copy(group[k-1]);k--
    }
    best[k]=d
    const {x,y,z}=lamp,phase=x*14.61+y*3.71+z*7.37
    group[k].set((x-sample.x)*breadth,y-sample.y,(z-sample.z)*breadth,
      Math.round((y*24+x*17)*100)+phase-Math.floor(phase))
   }
  }
  b.updateMatrix();
  atelier.fit(b,s)
  const hideTie=s>.01
  if(b.userData.hideTie===hideTie&&b.userData.lastFitting.equals(b.matrix))return
  b.userData.hideTie=hideTie
  const lastFitting=b.userData.lastFitting??=new T.Matrix4()
  lastFitting.copy(b.matrix)
  fittingsChanged=true
  fittings.forEach((mesh,j)=>mesh.setMatrixAt(i,j===2&&hideTie?hiddenAnchor:tempMatrix.multiplyMatrices(b.matrix,b.userData.fittings[j])))
 })
 if(fittingsChanged)fittings.forEach(mesh=>mesh.instanceMatrix.needsUpdate=true)
}
const isGift=!!$('keepsake').textContent
const receiving=()=>isGift||document.body.classList.contains('previewing')
const hint=()=>receiving()?copyText('轻点挂饰 · 左右滑动旋转'):'左右滑动旋转 · 拖动挂饰换位置';
function finish(cancel=false){
 if(!drag)return;
 if(drag.ball){
  const {ball,old,valid}=drag;
  if(cancel||!valid)ball.userData.home.copy(old);
  else if(old.distanceTo(ball.userData.home)>.001){
   window.recordMove(ball,old);window.saveTree?.();$('undo').disabled=false
  }
  tip.textContent=hint()
 }
 drag=null;renderer.shadowMap.needsUpdate=true
}
view.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 view.setPointerCapture(e.pointerId);
 const rect=view.getBoundingClientRect()
 let ball=null,best=Math.max(20,.16*unit);
 if(!progress&&!target)for(const b of balls){
  const world=b.getWorldPosition(new V());if(world.z<.1)continue;
  const p=world.project(camera),dist=Math.hypot((1+p.x)*rect.width/2+rect.left-e.clientX,(1-p.y)*rect.height/2+rect.top-e.clientY);
  if(dist<best){best=dist;ball=b}
 }
 const picked=ball
 if(receiving())ball=null
 momentum=0;drag={at:e.timeStamp,id:e.pointerId,x:e.clientX,y:e.clientY,angle,ball,picked,old:ball?.userData.home.clone()}
};
view.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(drag.picked){
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  drag.picked=null
 }
 const b=drag.ball;
 if(!b){
  if(near&&drag.lastY!==undefined){
   const shift=clamp(focusY+(e.clientY-drag.lastY)/unit,.85,5.23)-focusY
   camera.position.y+=shift;focusY+=shift
  }
  drag.lastY=e.clientY
  const next=drag.angle+(e.clientX-drag.x)*5/innerWidth
  momentum=clamp((next-angle)/Math.max(10,e.timeStamp-drag.at),-.008,.008)
  drag.at=e.timeStamp;angle=next;return
 }
 const rect=view.getBoundingClientRect(),scale=rect.height/innerHeight
 const x=(e.clientX-rect.left-rect.width/2)/unit/breadth/scale;
 let y=focusY+(rect.height/2+rect.top-e.clientY)/unit/scale*Math.hypot(1,.125);
 const base=y;
 let r=radius(y)+.142,point;
 for(let i=0;i<5;i++){
  y=base+.125*breadth*Math.sqrt(Math.max(0,r*r-x*x))
  point=ornamentPoint(y,Math.asin(clamp(x/r,-.98,.98))-angle)
  r=Math.hypot(point.x,point.z)
 }
 drag.valid=y>.96&&y<4.86&&Math.abs(x)<radius(y)&&!conflicts(point,b);
 if(drag.valid)b.userData.home.copy(point);
 tip.textContent=drag.valid?'松开挂在这里':'此处无法悬挂 · 松开复原'
};
view.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const b=drag.picked
 if(e.timeStamp-drag.at>90)momentum=0
 finish()
 const kind=b&&charms.tap(b)
 if(kind){
  scatterCharm(b,kind)
  window.chime?.(kind==='bell'?1:kind==='heart'?2:0)
 }
};
view.onlostpointercapture=view.onpointercancel=e=>{if(drag?.id===e.pointerId)finish(true)};

view.onwheel=e=>{
 if(!near||target||progress)return
 focusY=clamp(focusY-e.deltaY*.004,.85,5.23)
 resize()
}
function setNear(v){focusY=2.6;near=v;$('zoom').textContent=v?copyText('全景'):copyText('近看');resize()}
$('zoom').onclick=()=>setNear(!near);
$('reset').onclick=()=>{finish(true);momentum=0;angle=0;if(near)setNear(false)};
$('glow').onclick=()=>{$('glow').setAttribute('aria-pressed',glints.visible=starLight.visible=halo.visible=!halo.visible)};
$('spread').onclick=()=>{
 finish(true);if(near)setNear(false);target=1-target;
 $('zoom').disabled=!!(progress||target);
 $('spread').textContent=target?copyText('收回照片'):copyText('✧　展开照片');
 tip.textContent=target?copyText('左右滑动 · 环绕看照片'):copyText('照片归位中')
};
let momentum=0,last=0,frames=[],shadowAngle,shadowState;
$('stats').onclick=()=>{$('meter').hidden=!$('meter').hidden;frames=[]};
let lastShadow=-Infinity,pendingShadow=false,lastScene=-Infinity
// Reduced motion skips the intro canvas. Wait for the restored tree to render.
let revealAfterRender=false
function frame(now){
 const dt=last?now-last:0;last=now;
 if(document.hidden){last=0;requestAnimationFrame(frame);return}
 renderBudget.update(atelier.state?.quality??'auto',dt)
 opening.draw(dt)
 // Warm the scene once, then let the star render alone until the tree fades in.
 if(opening.covered&&lastScene!==-Infinity){requestAnimationFrame(frame);return}
 const before=progress;
 progress=motionPreference.matches?target:clamp(progress+(target?1:-1)*Math.min(100,dt)/(target?1360:980),0,1);
 if(before&&!progress)tip.textContent=hint();
 if(!drag&&atelier.state&&!motionPreference.matches&&!progress&&!target&&Math.abs(momentum)>.00001){
  angle+=momentum*Math.min(35,dt);momentum*=Math.exp(-dt*.006)
 }
 advanceOrbit(dt)
 window.storyFrame?.(dt);
 // The gift and letter keep their own clock above the blurred tree.
 if(document.body.classList.contains('reading')||($('album').open&&now-lastScene<110)||window.storyMode?.()==='return'&&!progress&&now-lastScene<130){
  requestAnimationFrame(frame);return
 }
 // Environment maps increment renderer.info.render.frame too. Only the
 // first actual tree render warms its shaders. Start the clock afterwards.
 if(lastScene===-Infinity&&opening.covered)last=0
 lastScene=now
 if($('zoom').disabled!==!!(progress||target))$('zoom').disabled=!!(progress||target);
 pose();
 opening.decorate()
 finery.update(now*.001)
 atelier.animate(now*.001)
 charms.update(now*.001,progress)
 if(!$('overture'))starlight.orbit(progress)
 if(before<.2&&progress>=.2)window.chime?.(0)
 if(angle!==shadowAngle||shadowState!==progress||drag?.ball){
  renderer.shadowMap.needsUpdate=true;shadowState=progress;shadowAngle=angle
 }
 clockUniform.value=now*.001
 const wind=.046*Math.cos(now*.0013);
 flakes.forEach((layer,k)=>{
  const pos=layer.geometry.attributes.position,step=Math.min(dt,100)*.001
  for(let i=0,n=Math.min(pos.count,layer.geometry.drawRange.count);i<n;i++){
   const y=pos.getY(i)-step*(.14+.13*k+i%7*.043)
   const x=pos.getX(i)+step*(.044+.05*k+.12*Math.sin(now*.00073+i)+wind)
   pos.setXY(i,x>11?-11:x< -11?11:x,y< -5?11:y)
  }
  pos.needsUpdate=true
 })
 halo.material.opacity=.8*glints.material.opacity
 // Keep motion at display rate. A deferred shadow always gets a final pass.
 pendingShadow ||= renderer.shadowMap.needsUpdate
 renderer.shadowMap.needsUpdate=pendingShadow&&now-lastShadow>=renderBudget.shadowInterval
 if(renderer.shadowMap.needsUpdate){lastShadow=now;pendingShadow=false}
 reflectGifts(renderer);
 renderer.render(scene,camera);
 if(revealAfterRender){
  $('startupCover')?.remove()
  revealAfterRender=false
 }
 if(!$('meter').hidden&&dt){
  frames.push(dt);if(frames.length%15===1){
   const sorted=frames.slice().sort((a,b)=>a-b);
   $('meter').innerText=(1000*frames.length/frames.reduce((a,b)=>a+b)).toFixed(1)+' FPS · P95 '+sorted[Math.ceil(.95*frames.length)-1].toFixed(1)+' ms\n'+view.width+' × '+view.height+' · '+renderer.info.render.calls+' 次绘制\n'+renderer.info.render.triangles.toLocaleString()+' 三角形'
  }if(frames.length>=3600)frames=[]
 }
 requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>{last=0;finish(true)});
document.addEventListener("DOMContentLoaded",()=>requestAnimationFrame(frame))
