'use strict';
// Original miniature ornaments. Each design shares one multicolour mesh across
// all its hangers. Keep the original ball as the editable anchor and hit target.
const charms=(()=>{
 const {sin,cos,PI}=Math
 const cream=0xfff4d8,red=0xe51449,gilt=0xffb539,berry=0x940e38,ice=0x9eeaff
 const paint=new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.24})
 const eye=new T.Color(),normal=new T.Matrix3(),v=new V(),piece=new T.Object3D()
 function design(make,capacity=balls.length){
  const xyz=[],normals=[],rgb=[],indices=[]
  function add(geo,tint,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   piece.position.set(x,y,z)
   piece.rotation.set(rx,ry,rz)
   piece.updateMatrix()
   normal.getNormalMatrix(piece.matrix)
   const {position,normal:n}=geo.attributes,start=xyz.length/3
   for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i)
    eye.set(typeof tint==='function'?tint(v,i):tint)
    rgb.push(eye.r,eye.g,eye.b)
    v.applyMatrix4(piece.matrix)
    xyz.push(v.x,v.y,v.z)
    v.fromBufferAttribute(n,i).applyNormalMatrix(normal)
    normals.push(v.x,v.y,v.z)
   }
   const index=geo.index
   for(let i=0;i<(index?.count??position.count);i++)indices.push(start+(index?index.getX(i):i))
  }
  function bead(x,y,z,r,tint,sy=1,sz=1,tilt=0){
   add(new T.SphereGeometry(r,10,7).scale(1,sy,sz),tint,x,y,z,0,0,tilt)
  }
  function line(points,r,tint,segments=12){
   const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
   add(new T.TubeGeometry(path,segments,r,7,false),tint)
  }
  make(add,bead,line)
  const g = surfaceGeometry(xyz, {normal: normals, color: rgb, index: indices})
  const mesh=new T.InstancedMesh(g,paint,capacity)
  mesh.frustumCulled=false
  mesh.count=0;mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  return mesh
 }
 const makers={
  cane(add,bead){
   const path=new T.CurvePath()
   path.add(new T.LineCurve3(new V(-.055,-.225,0),new V(-.055,.09,0)))
   path.add(new T.CubicBezierCurve3(new V(-.055,.09,0),new V(-.055,.228,0),new V(.134,.228,0),new V(.134,.072,0)))
   const tube=new T.TubeGeometry(path,48,.043,10,false)
   // Split triangle colours at the stripe seams for sharp sugar-cane enamel.
   const g=tube.toNonIndexed()
   add(g,(_,i)=>{
    const tri=Math.floor(i/6)
    return (Math.floor(tri/10)+tri%10*.49)%9<4.5?red:cream
   })
   bead(-.055,-.225,0,.043,cream)
   bead(.134,.072,0,.043,red)
   for(const side of [-1,1])bead(-.055+side*.052,.002,.039,.037,0x00ae91,1.7,.58,-side*1.15)
   bead(-.055,.002,.063,.029,gilt)
  },
  bell(add,bead){
   const profile=[[0,.139],[.04,.135],[.087,.104],[.107,.054],[.125,-.051],[.16,-.094],[.16,-.115],[.146,-.121],[.124,-.087],[0,-.07]]
   add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),24),p=>p.y<-.112?0xbb5610:gilt)
   add(new T.TorusGeometry(.151,.012,6,24),cream,0,-.093,0,PI/2)
   bead(0,-.138,0,.049,0xe78113)
   for(const side of [-1,1])bead(.066*side,.114,.052,.043,red,1.85,.75,-side*1.27)
   bead(0,.114,.09,.037,berry)
  },
  cookie(add,bead,line){
   const dough=0xd37a35
   bead(0,-.022,0,.091,dough,1.19,.52)
   bead(0,.104,0,.104,dough,.96,.52)
   for(const s of [-1,1]){
    bead(s*.113,.013,0,.048,dough,2.02,.75,-s*1.42)
    bead(s*.066,-.132,0,.053,dough,1.69,.74,s*.55)
    bead(s*.037,.119,.051,.015,0x4d201d)
    bead(s*.061,.092,.043,.014,0xff8094)
    line([[s*.136,.054,.022],[s*.142,.016,.036],[s*.15,-.014,.022]],.009,cream,5)
    line([[s*.043,-.181,.021],[s*.082,-.157,.04],[s*.117,-.139,.019]],.01,cream,5)
   }
   line([[-.035,.087,.051],[0,.067,.055],[.035,.087,.051]],.008,cream,8)
   bead(0,0,.051,.023,red);bead(0,-.058,.051,.021,0x16bfa6)
  },
  heart(add,bead){
   const heart=new T.Shape()
   heart.moveTo(0,-.147)
   heart.bezierCurveTo(-.32,.074,-.092,.214,0,.095)
   heart.bezierCurveTo(.092,.214,.32,.074,0,-.147)
   for(const rim of [true,false]){
    const geo=new T.ExtrudeGeometry(heart,{depth:.035,curveSegments:10,bevelSegments:3,bevelSize:.017,bevelThickness:.021})
    if(!rim)geo.scale(.86,.86,1.75)
    add(geo,rim?gilt:0xf20c57,0,0,rim?-.0175:-.031)
   }
   bead(-.08,.083,.072,.015,cream,1.8,.36,-.66)
  },
  crystal(add,bead){
   const cut=new T.OctahedronGeometry(.124).scale(1,1.62,1)
   add(cut,(_,i)=>[ice,0x4fb9ec,0xd9ffff,0x8e88fa,0x3b84e8,0xd8c3ff,ice,0x507ee3][Math.floor(i/3)])
   add(new T.TorusGeometry(.13,.009,6,18),cream,0,0,0,PI/2)
   bead(0,-.202,0,.032,gilt)
   bead(0,.184,0,.034,gilt)
  },
  bonbon(add,bead){
   bead(0,0,0,.121,0xec407d)
   for(const s of [-1,1]){
    add(new T.CylinderGeometry(.088,.014,.098,8,1,false),(_,i)=>i%2?0x25e0c1:0x147e98,s*.159,0,0,0,0,-s*PI/2)
    add(new T.TorusGeometry(.044,.014,6,10),gilt,.114*s,0,0,0,PI/2)
   }
   add(new T.TorusGeometry(.121,.017,6,24),cream,0,0,0,0,PI/2,.55)
   bead(0,.135,0,.026,gilt,1.55)
  }
 }
 const styles=[
  [],[],
  ['cane','bonbon','cookie','bonbon','cane','cookie'],
  ['bell','cookie','cane','bell','heart','cookie'],
  ['heart','crystal','crystal','heart','crystal','heart'],
  ['cane','bell','bonbon','cookie','heart','crystal']
 ]
 const batches=new Map(),active=new Map(),pose=new T.Object3D()
 const front=[0,-1,4,1,-1,3,2,5,-1,3,4,0,5,1,-1]
 // Jewellery batches keep the original logical anchors (and their six-lamp
 // samples) in place, so a material change never rewrites a saved mount.
 function jewel(kind,geometry,options){
  const material=new T.MeshPhysicalMaterial(options)
  const obj=new T.InstancedMesh(geometry,material,balls.length)
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
  obj.count=0;obj.frustumCulled=false
  obj.castShadow=obj.receiveShadow=true
  root.add(obj);batches.set(kind,obj)
  return obj
 }
 function engraved(){
  // Flute the body below the shoulder. A pair of raised, interlocking
  // scallops and a stippled recess form the chased equatorial frieze.
  const geo=new T.SphereGeometry(.135,72,24), pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const r=1+.043*cos(18*Math.atan2(z,x))*T.MathUtils.smoothstep(Math.abs(y),.02,.11)
   pos.setXYZ(i,x*r,y*1.14,z*r)
  }
  geo.computeVertexNormals()
  const mesh=jewel('gilt',geo,{color:0xffbf59,metalness:.9,roughness:.29,clearcoat:.23})
  mesh.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 globe;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    globe=position/.135;
   `)
   shader.fragmentShader='varying vec3 globe;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float lon=atan(globe.z,globe.x)*9.;
    float lat=abs(globe.y);
    float petals=abs(abs(lat-.161)-.122*abs(sin(lon)));
    float inlay=min(abs(lat-.35),min(petals,abs(lat-.19*abs(cos(lon)))));
    inlay=min(inlay,abs(lat-.398));
    float aa=max(fwidth(inlay),.002);
    float wire=1.-smoothstep(.006,.013+min(.074,aa),inlay);
    float border=1.-smoothstep(.33,.38,lat);
    float cavity=border*(1.-wire);
    normal=normalize(normal+.16*wire*vec3(sin(lon),sin(lat*50.),0.));
    diffuseColor.rgb*=1.+.79*wire-.55*cavity;
    roughnessFactor+=.21*cavity-.09*wire;
   `)
  }
  return mesh
 }
 function pendants(kind){
  // Alternating stepped and offset rings meet in plane facets on each face.
  const xyz=[],point=(k,i)=>{
   const [r,y]=rings[k],a=(i+.5*(k%2))*PI/5
   return [r*sin(a),y,r*cos(a)]
  }
  const rings=kind==='drop'?
   [[0,.14],[.065,.107],[.13,.04],[.117,-.037],[.051,-.178],[0,-.27]]:
   [[0,.14],[.075,.103],[.059,.028],[.04,-.112],[.021,-.235],[0,-.351]]
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<10;i++){
   const a=point(k,i),b=point(k,i+1),c=point(k+1,i),d=point(k+1,i+1)
   if(k>0)xyz.push(...a,...c,...b)
   if(k<rings.length-2)xyz.push(...b,...c,...d)
  }
  const geo = surfaceGeometry(xyz)
  const obj=jewel(kind,geo,{color:0xb9e3ff,roughness:.046,ior:1.78,transmission:.9,
   thickness:.23,attenuationDistance:.41,attenuationColor:0x83d1ff,envMapIntensity:2.6,clearcoat:.7})
  // Preserve internally reflected facets in orthographic views. The narrow
  // white card drifts across the facets as their normals approach the viewer.
  obj.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=reflect(vec3(0.,0.,-1.),normal);
    float glint=pow(max(0.,dot(ray,normalize(vec3(-.48,.7,.22)))),62.);
    float pane=smoothstep(.72,1.,abs(ray.x));
    outgoingLight*=.9+.38*ray.y;
    outgoingLight+=vec3(.67,.89,1.)*(.39*pane+1.49*glint);
    #include <opaque_fragment>
   `)
  }
  return obj
 }
 function blossom(){
  const mesh=design((add,bead,line)=>{
   add(new T.SphereGeometry(.135,36,26),0xf9dec2)
   for(let i=0;i<6;i++){
    const az=i*PI/3
    for(let j=0;j<6;j++){
     const a=j*tau/6, r=.133
     const petal=new T.SphereGeometry(.017,12,8).scale(1,1.74,.67)
     add(petal.rotateZ(-a).rotateY(az),j%2?0xffabbc:0xdd5a7b,
      r*sin(az)+.031*sin(a)*cos(az),.031*cos(a),r*cos(az)-.031*sin(a)*sin(az))
    }
    bead(.143*sin(az),0,.143*cos(az),.014,0xffb23c)
    line(Array.from({length:8},(_,j)=>{
     const t=az+PI*j/21,h=.05*sin(PI*j/7),r=Math.sqrt(.137**2-h*h)
     return [r*sin(t),h,r*cos(t)]
    }),.004,0xeba136,8)
   }
  })
  mesh.material=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.27,clearcoat:.45,iridescence:.21})
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
 function jewellery(kind){
  if(!batches.has(kind)){
   if(kind==='gilt')engraved()
   else if(kind==='drop'||kind==='icicle')pendants(kind)
   else if(kind==='flower')batches.set(kind,blossom())
   else{
    const options={
     gold:{metalness:.95,roughness:.17,clearcoat:.24},
     glass:{roughness:.12,clearcoat:.85,ior:1.51,transmission:.37,thickness:.023,envMapIntensity:1.67},
     pearl:{metalness:.27,roughness:.25,clearcoat:.58,iridescence:.55,iridescenceIOR:1.34,sheen:.39,sheenColor:0xffd3af},
     ivory:{color:0xf0cfb1,metalness:.21,roughness:.26,clearcoat:.52,iridescence:.47}
    }
    jewel(kind,new T.SphereGeometry(.135,28,18),options[kind])
   }
  }
  const obj=batches.get(kind)
  obj.visible=true
  return obj
 }
 // Small ornaments stay on the boughs while the editable heirlooms fly.
 // A fixed low-discrepancy sequence lets density reveal additional mounts
 // without reshuffling the existing composition.
 function satellites(){
  const cap=116, group=new T.Group(), sites=[], sample=new T.Object3D()
  const sphere=new T.SphereGeometry(.1,18,12)
  const gilt=new T.InstancedMesh(sphere,new T.MeshPhysicalMaterial({
   roughness:.2,metalness:.91,clearcoat:.27
  }),cap)
  const glass=new T.InstancedMesh(sphere,new T.MeshPhysicalMaterial({
   roughness:.22,metalness:.34,clearcoat:.93,clearcoatRoughness:.09
  }),cap)
  const clips=design((add,bead,line)=>{
   add(new T.CylinderGeometry(.027,.037,.039,12),0xffdb87,0,.108,0)
   add(new T.TorusGeometry(.027,.005,5,12),0xffe6ae,0,.15,0)
   line([[0,.173,0],[0,.21,-.108],[0,.27,-.56]],.004,0xffd491,5)
  },cap)
  clips.visible=true
  clips.material=new T.MeshStandardMaterial({metalness:.74,roughness:.29,vertexColors:true})
  const parts=[gilt,glass,clips]
  for(const obj of parts){
   obj.frustumCulled=false
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
   obj.castShadow=obj.receiveShadow=true
   group.add(obj)
  }
  group.name='branch-baubles'
  root.add(group)
  const palettes={
   antique:[0xefaf4c,0xffd989,0xdc7d31,0xab0421,0x840c22,0xffe3ba],
   ice:[0xf7fcff,0x89beed,0xe0eeff,0x155591,0x4279bf,0xbce7ff],
   pearl:[0xffc68a,0xe28e84,0xffddab,0xc54067,0xf5a8b6,0xffe5d8]
  }
  // Satellites follow local mounts and opening scales, never the tree's rotation.
  const priorTaper=new V(),mounts=balls.map(()=>({home:new V()}))
  let dirty=true
  function dress(look){
   dirty=true
   group.visible=!!look&&look.density!==0
   sites.length=0
   for(const m of parts)m.count=0
   if(!group.visible)return
   const target=Math.round(cap*(look.density??75)/100)
   const colors=palettes[look.ornaments]
   const bows=Array.from({length:look.bows||0},(_,i)=>{
    const y=4.79-3.15*(i+.5)/look.bows
    return surface(y,i*2.4-.67,radius(y)+.22)
   })
   for(let i=0;i<cap*12&&sites.length<target;i++){
    let a=2.39996*i+.17*cos(i*17)
    if(i%3===0)a=.8*sin(i*13+.2)
    const y=5.12-4.15*Math.sqrt((i*.41421356+.29)%1)
    const p=surface(y,a,radius(y)+.112+.067*sin(i*7.39))
    const size=(.51+.43*(.5+.5*sin(i*12.81)))*look.ballSize
    if(window.atelierPress?.(p.x,p.y,p.z)>.035||
       slots.some(o=>o.userData.home.distanceToSquared(p)<.177)||
       bows.some(b=>b.distanceToSquared(p)<.094)||
       balls.some(b=>b.userData.home.distanceToSquared(p)<.123)||
       sites.some(q=>q.p.distanceToSquared(p)<.084))continue
    const j=sites.length, body=j%2?gilt:glass
    const index=body.count++
    const color=new T.Color(colors[(j%2?0:3)+(i%3)])
    if(j%7===0)color.set(look.ballColor)
    body.setColorAt(index,color)
    const cue=balls.reduce((b,o)=>Math.abs(b.userData.home.y-y)<Math.abs(o.userData.home.y-y)?b:o)
    sites.push({p,a,size,body,index,cue})
   }
   clips.count=sites.length
   for(const m of [gilt,glass])if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
  function tick(spread){
   if(!group.visible)return
   const taper=canopyMesh.scale
   for(const m of parts)m.castShadow=!spread
   for(let i=0;i<balls.length;i++){
    const {scale,userData:{home,openBase}}=balls[i],last=mounts[i]
    if(last.size===scale.x&&last.base===openBase&&last.home.equals(home))continue
    last.home.copy(home);last.size=scale.x;last.base=openBase
    dirty=true
   }
   if(!dirty&&priorTaper.equals(taper))return
   priorTaper.copy(taper)
   dirty=false
   for(let j=0;j<sites.length;j++){
    const {p,a,size,body,index,cue}=sites[j]
    const hidden=balls.some(b=>b.userData.home.distanceToSquared(p)<.069)
    const amount=cue.scale.x/(cue.userData.openBase||cue.scale.x||1)
    sample.position.copy(p).multiply(taper);sample.rotation.y=a
    sample.scale.setScalar(hidden?0:size*amount*Math.sqrt(taper.x))
    sample.updateMatrix()
    body.setMatrixAt(index,sample.matrix)
    clips.setMatrixAt(j,sample.matrix)
   }
   for(const m of parts)m.instanceMatrix.needsUpdate=true
  }
  return {dress,tick}
 }
 let extras
 let style=-1, modern=false, legacy=0, sizeFactor=1, motion=1
 function clear(){
  for(const obj of batches.values()){obj.visible=false;obj.count=0}
  active.clear()
 }
 window.atelierCharms=look=>{
  const size=look?.ballSize??1
  if(size!==sizeFactor){
   const ratio=size/sizeFactor
   for(const b of balls){
    b.scale.multiplyScalar(ratio)
    if(b.userData.openBase!=null)b.userData.openBase*=ratio
    b.userData.seat=null
   }
   sizeFactor=size
  }
  modern=!!look
  if(look)extras??=satellites()
  extras?.dress(look)
  motion=(look?.motion??100)/100
  if(!look){set(legacy);return}
  clear();style=-1
  const pattern={
   antique:['gilt',null,'gilt',null,null,'gilt'],
   ice:['drop',null,'icicle','icicle','drop',null],
   pearl:['flower','ivory',null,null,'flower',null]
  }[look.ornaments]
  balls.forEach((b,i)=>{
   const kind=pattern[(i*5+Math.floor(i/7))%6]||look.ballFinish
   const obj=jewellery(kind)
   if(kind===look.ballFinish)obj.material.color.set(look.ballColor)
   if(['icicle','glass','drop'].includes(kind)){
    // Mobile fallback avoids a second full-scene render.
    const lite=look.quality==='low'||(look.quality==='auto'&&matchMedia('(pointer:coarse)').matches)
    const transmission=lite?0:kind==='glass'?.37:.9
    if(obj.material.transmission!==transmission){
     obj.material.transmission=transmission
     obj.material.metalness=lite?.39:0
     obj.material.needsUpdate=true
    }
   }
   b.visible=false
   active.set(b,{kind,obj,slot:obj.count++,seed:i*2.4,hit:-10,factor:1,
    pivot:placements[i][2]===1?.18:.15,neck:kind==='gilt'?.156:.135})
  })
  update(clockUniform.value,progress)
  renderer.shadowMap.needsUpdate=true
 }
 function set(index){
  legacy=index
  if(modern||index===style)return
  style=index
  clear()
  const list=styles[index]||[]
  balls.forEach((b,i)=>{
   const slot=front[i]??(i%3===0?-1:(i*7+Math.floor(i/4))%6)
   const kind=list[slot]
   b.visible=!kind
   if(!kind)return
   if(!batches.has(kind))batches.set(kind,design(makers[kind]))
   const obj=batches.get(kind)
   obj.visible=true
   active.set(b,{kind,obj,slot:obj.count++,factor:placements[i][2]===2?1.28:1,seed:i*2.4,hit:-10})
  })
  update(clockUniform.value,progress)
 }
 function tap(ball){
  const charm=active.get(ball)
  if(!charm)return false
  charm.hit=clockUniform.value
  return modern?(charm.kind==='gilt'?'bell':charm.kind==='flower'?'heart':'crystal'):charm.kind
 }
 let priorAngle=0,priorTime=0,sway=0,speed=0
 function update(seconds,spread){
  extras?.tick(spread)
  const still=motionPreference.matches
  const dt=Math.min(.06,Math.max(0,seconds-priorTime))
  // Damped tangential motion relative to the hook, independent of frame rate.
  if(still||!modern||seconds-priorTime>.32)sway=speed=0
  else{
   const delta=angle-priorAngle
   speed+=(-54*sway-5.5*speed)*dt
   sway=clamp(sway+speed*dt-clamp(delta,-.2,.2)*.28,-.17,.17)
  }
  priorAngle=angle;priorTime=seconds
  for(const [b,item] of active){
   const {kind,obj,slot,seed,hit}=item
   const t=seconds+seed,age=seconds-hit
   const pulse=still||age<0||age>1?0:sin(PI*age)*Math.exp(-2*age)
   const swing=still?0:sin(t*1.8)*.085+pulse*sin(19*age)*.66
   const y=Math.atan2(b.userData.home.x,b.userData.home.z)
   let tilt=swing,twist=0,size=1+pulse*.62
   switch(kind){
    case 'bell':tilt*=1.85;break
    case 'cookie':tilt*=.64;size+=still?0:.04*sin(3*t);break
    case 'cane':tilt+=.32;break
    case 'bonbon':tilt-=.31;twist=still?0:.21*sin(t*2.5);break
    case 'heart':size+=still?0:.11*Math.pow(Math.max(0,cos(t*3)),6);break
    case 'crystal':twist=still?.22:t*.86+pulse*4;break
   }
   if(modern){
    tilt=motion*(swing*.37+sway*(.78+.22*cos(seed)))
    twist=still?0:.088*motion*sin(.83*t)
    size=1+pulse*.25
   }
   const facing=y+spread*Math.atan2(sin(-angle-y),cos(-angle-y))-.34*(1-spread)*sin(y+angle)
   pose.rotation.set(0,facing+twist,tilt,'YXZ')
   // Pivot about the brass fitting, compensating for the old tiny pearl scale.
   pose.position.copy(b.userData.center||b.position)
   const scale=b.scale.x
   const arm=modern?item.neck*size:.16
   pose.position.y+=scale*((item.pivot??.16)-arm*cos(tilt)+(kind==='cookie'?pulse*.3:0))
   const lateral=arm*sin(tilt)*scale
   pose.position.x+=lateral*cos(facing);pose.position.z-=lateral*sin(facing)
   pose.scale.setScalar(size*scale*item.factor)
   pose.updateMatrix()
   obj.setMatrixAt(slot,pose.matrix)
  }
  for(const obj of batches.values())if(obj.visible){
   obj.instanceMatrix.needsUpdate=true
   if(modern)obj.castShadow=!spread
  }
 }
 return {set,update,tap}
})()
