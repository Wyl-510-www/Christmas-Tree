'use strict'
// One editable schema. The preset name is only the starting palette.
const atelier=(()=>{
 const base={look:0,density:59,shape:'classic',kind:'velvet',color:'#870520',pattern:'plain',path:'fall',width:102,bows:0,
  layer:'none',accent:'#edc380',snow:0,foliage:'fir',ornaments:'antique',ballColor:'#860d22',ballSize:1,ballFinish:'gold',
  lightTone:'amber',weather:'dust',paper:'wine',frames:'gold',quality:'auto',motion:100}
 const looks=[
  {...base},
  {...base,look:1,kind:'organza',color:'#cde8ff',path:'loops',snow:.71,width:125,foliage:'pine',
    ornaments:'ice',ballColor:'#afd6ee',ballFinish:'glass',lightTone:'moon',weather:'snow',paper:'ice',frames:'silver'},
  {...base,look:2,kind:'silk',color:'#d78691',path:'free',bows:8,ornaments:'pearl',
    ballColor:'#ffede0',ballFinish:'pearl',paper:'rose',lightTone:'rose',weather:'dust'}
 ]
 const names=['绯红夜曲','月光冰晶','玫瑰星愿'],en=['VELVET NOCTURNE','MOONLIT CRYSTAL','ROSE REVERIE']
 const options={
  shape:{classic:'经典',slender:'修长',full:'丰盈'},path:{fall:'瀑布垂落',loops:'穿枝回环',spiral:'螺旋缠绕',free:'偏侧悬垂',none:'无长带'},
  kind:{velvet:'丝绒',silk:'真丝',organza:'欧根纱',metal:'金属织锦'},pattern:{plain:'素面包边',embroidered:'金线刺绣'},
  foliage:{fir:'深绿冷杉',pine:'蓝绿松针'},ornaments:{antique:'古董金',ice:'水晶冰柱',pearl:'珍珠花球'},
  ballFinish:{gold:'鎏金',glass:'玻璃',pearl:'珠光'},lightTone:{amber:'烛光',moon:'月光',rose:'玫瑰暮光'},
  weather:{dust:'金尘',snow:'飘雪',clear:'晴朗'},paper:{wine:'酒红与绿',ice:'冰蓝与银',rose:'玫瑰与香槟'},
  frames:{gold:'黄铜',silver:'白银',rose:'玫瑰金'},quality:{auto:'自动',high:'精细',low:'轻量'}
 }
 options.layer={none:'不叠加',...options.kind}
 const limits={density:[0,100,1],width:[55,145,5],bows:[0,12,1],snow:[0,1,.01],ballSize:[.75,1.25,.05],motion:[0,100,1]}
 const labels={density:"挂饰密度",shape:"树形",kind:'主带织物',color:'染色',path:'布置',pattern:'纹样',width:'带宽',bows:'枝间蝴蝶结',layer:'叠加窄带',accent:'窄带颜色',snow:'积雪',foliage:'枝叶',ornaments:'挂饰组合',ballColor:'彩球颜色',ballFinish:'彩球表面',ballSize:'挂饰大小',lightTone:'布光',weather:'天气',paper:'礼盒包装',frames:'相框',quality:'画质',motion:'动态幅度'}
 function valid(s){
  return s==null||Object.keys(base).every(k=>k==='look'?[0,1,2].includes(s[k]):
   options[k]?Object.hasOwn(options[k],s[k])&&typeof s[k]==='string':
   limits[k]?Number.isFinite(s[k])&&s[k]>=limits[k][0]&&s[k]<=limits[k][1]&&(!['bows','width'].includes(k)||Number.isInteger(s[k])):
   typeof s[k]==='string'&&/^#[0-9a-f]{6}$/i.test(s[k]))
 }
 const rig=new T.Group(),legacy=root.children.filter(o=>o.geometry?.attributes.swag)
 root.add(rig)
 let state=null,signature='',env,top,openingTime=10
 const panels=[],press=new Map(),{sin,cos,PI}=Math
 const hash=(x,y,z)=>Math.floor(x*5)*4096+Math.floor(y*5)*64+Math.floor(z*5)
 function imprint(mesh){
  const p=mesh.geometry.attributes.position
  for(let i=0;i<p.count;i+=4){
   const v=new V().fromBufferAttribute(p,i),k=hash(v.x,v.y,v.z)
   if(!press.has(k))press.set(k,[])
   press.get(k).push(v)
  }
 }
 window.atelierPress=(x,y,z)=>{
  const k=hash(x,y,z)
  let best=.04
  for(let a=-4096;a<=4096;a+=4096)for(let b=-64;b<=64;b+=64)for(let c=-1;c<=1;c++){
   const list=press.get(k+a+b+c)
   if(list)for(const p of list)best=Math.min(best,(x-p.x)**2+(y-p.y)**2+(z-p.z)**2)
  }
  return .73*(1-best/.04)
 }
 function clear(){
  const resources=new Set()
  rig.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}})
  resources.forEach(r=>r.dispose());rig.clear();panels.length=0;press.clear();top=null
 }
 function dress(s,crown){
  clear()
  window.atelierPress.version=(window.atelierPress.version||0)+1
  if(!s)return
  const compact=s.quality==='low'||(s.quality==='auto'&&matchMedia('(pointer:coarse)').matches)
  const make=(secondary=false,small=compact)=>atelierRibbon(secondary?s.layer:s.kind,secondary?s.accent:s.color,s.pattern,small)
  if(crown===5){
   const r=make();r.bow(s.path!=='fall');top=r.finish()
   top.position.set(0,5.64,.23);top.rotation.z=-.065;rig.add(top)
  }
  if(s.bows){
   const r=make(false,true);r.bow()
   const prototype=r.finish()
   for(let i=0;i<s.bows;i++){
    const bow=prototype.clone(),a=i*2.4-.67,y=4.79-3.15*(i+.5)/s.bows
    bow.position.copy(surface(y,a,radius(y)+.22));bow.rotation.set(0,a,.24*sin(i*5+.5),'YXZ')
    bow.userData.size=.216+.062*sin(i*4+1)
    rig.add(bow)
   }
  }
  if(s.path==='none')return
  const cascade=s.path==='fall'||s.path==='free'
  for(let layer=0;layer<=(s.layer==='none'?0:1);layer++){
   const count=cascade?(s.path==='free'?3:5):s.path==='loops'?3:1
   for(let i=0;i<count;i++){
    const r=make(layer),pts=[],pinches=[]
    let across,twists
    const w=(layer?.107:.375)*s.width/100*(1+.105*sin(4*i))
    if(cascade){
     const base=[-.54,.62,1.93,-1.95,3.07][i]+(s.path==='free'?.48:0)
     const len=[4.52,3.94,4.16,3.46,4.44][i]
     const lateral=i===0?[0,.17,.35,.27,.04,-.32,-.41,-.18,.09]:[0,-.09,.26,.12,-.11,-.26,.04,.17,-.02]
     const out=[-.11,.14,.22,.11,-.12,.16,.29,.17,.15]
     const sign=i%2?1:-1
     for(let j=0;j<=8;j++){
      const t=j/8,a=base+sign*lateral[j]+.16*sin(i*4+j*.8)+layer*.13
      const y=5.59-len*t
      pts.push(surface(y,a,radius(y)+out[j]+.052*layer))
     }
     if(crown===5&&i<2)pts[0].set(.07*sign,5.63,.22)
     across=new V(cos(base),0,-sin(base))
     twists=[0,.58,-.41,-1.6,-2.14,-3.93,-2.35].map(v=>sign*v+i*.37+layer*.31)
     pinches.push(0,.49)
    }else{
     const spiral=s.path==='spiral',n=spiral?43:17
     const a0=spiral?2.9:1.9+i*2.17,spans=spiral?2.67:1.03
     for(let j=0;j<=n;j++){
      const t=j/n,a=a0+tau*spans*t
      const phase=spans*t*3.55+.12*sin(j*.76+i)
      const sag=Math.abs(sin(phase*PI))
      const y=(spiral?5.25-3.57*t:4.97-1.23*i-.59*t)-(.31+.29*sin(i+1.4))*sag+.11*cos(a*2)+layer*.15
      pts.push(surface(y,a,radius(y)-.19+.57*sag+.04*layer))
      if(sag<.23)pinches.push(t)
     }
     across=new V(0,1,0)
     twists=Array.from({length:n+1},(_,k)=>.48*sin(k*1.04+i)+.32*cos(.56*k)-.46)
    }
    r.strip(pts,w,across,twists,cascade,pinches,cascade?112:pts.length*9)
    const piece=r.finish()
    // Interleave both skins and both hems by distance for the opening reveal.
    for(const [j,m] of piece.children.entries()){
     const g=m.geometry,idx=g.index.array,uv=g.attributes.uv
     const sorted=Array.from({length:idx.length/3},(_,k)=>3*k)
     const at=k=>j?uv.getX(idx[k]):uv.getY(idx[k])
     sorted.sort((a,b)=>at(a)-at(b))
     const copy=idx.slice()
     sorted.forEach((a,k)=>{for(let q=0;q<3;q++)idx[k*3+q]=copy[a+q]})
    }
    rig.add(piece);imprint(piece.children[0]);panels.push(piece)
   }
  }
 }
 const hemi=scene.children.find(o=>o.isHemisphereLight),rim=scene.children.filter(o=>o.isDirectionalLight)[1]
 const oldSky=scene.environment
 function apply(s,crown){
  state=s
  breadth=({slender:.965,full:1.19})[s?.shape]||1.105
  root.scale.set(breadth,1,breadth)
  for(const p of slots){
   p.userData.frame.visible=!!s
   if(s)p.userData.frame.material.color.set({gold:0xf4c274,silver:0xd9eaff,rose:0xf29f85}[s.frames])
  }
  document.body.classList.toggle('maison',!!s)
  document.querySelector('h1').textContent=s?names[s.look]:'童话糖果'
  document.querySelector('header small').textContent=s?en[s.look]:'CHRISTMAS'
  for(const el of document.querySelectorAll('header h1,header small')){
   el.dataset.themeText=el.textContent
   el.textContent=treeCopy[el.tagName]??el.textContent
  }
  const sig=JSON.stringify(s&&[crown,s.kind,s.color,s.pattern,s.width,s.path,s.layer,s.accent,s.bows,s.quality])
  if(signature!==sig){dress(s,crown);signature=sig}
  for(const o of legacy)o.visible=!s
  if(s&&!env)env=atelierEnvironment(renderer,scene)
  scene.environment=s?env?.texture??oldSky:oldSky
  const ice=s?.lightTone==='moon',rose=s?.lightTone==='rose'
  key.intensity=s?1.93:2.2;key.color.set(ice?0xe5eeff:rose?0xffe7df:0xfff2e0)
  hemi.intensity=s?.76:1.5
  rim.color.set(!s?0xff9db4:ice?0x9dccff:rose?0xffc0a5:0xffc578)
  halo.material.color.set(!s?0xff7d9c:ice?0xffbb73:0xff8a24)
  cores.material.color.set(s?0xffd28e:0xfff3d6)
  glints.material.color.set(s?0xffb04b:0xffe3a3)
  for(const [i,f] of flakes.entries()){
   f.material.color.set(s?.weather==='dust'?0xffc173:0xfff6ee)
   f.geometry.setDrawRange(0,s?.weather==='clear'?0:s?.weather==='dust'?[65,33,10][i]:Infinity)
  }
  reflectGifts.palette(s?.paper)
  window.atelierTree?.(s);window.atelierCharms?.(s)
  renderer.shadowMap.needsUpdate=true
 }
 // A display offset clears the cloth without writing changes into a saved mount.
 function fit(b,s){
  const d=b.userData,h=d.home
  const version=window.atelierPress.version
  if(version!==d.version||!d.lastHome?.equals(h)||d.lastSize!==state?.ballSize){
   d.version=version;d.lastSize=state?.ballSize
   ;(d.lastHome??=new V()).copy(h)
   const out=new V(h.x,0,h.z).normalize(),side=new V(out.z,0,-out.x)
   const point=h.clone(),test=h.clone()
   if(state&&window.atelierPress(h.x,h.y,h.z)>.045){
    // Prefer a nearby gap to extending the wire past the branch tip.
    let best=Infinity
    for(const dx of [0,.08,-.08,.16,-.16,.24,-.24,.32,-.32]){
     for(let n=0;n<=11;n++){
      const dz=.032*n,cost=1.7*dz+Math.abs(dx)
      if(cost>=best)break
      test.copy(h).addScaledVector(side,dx).addScaledVector(out,dz)
      if(window.atelierPress(test.x,h.y,test.z)>.045)continue
      if(dx&&(balls.some(o=>o!==b&&test.distanceToSquared(o.userData.home)<.113)||
         photos.some(o=>test.distanceToSquared(o.userData.home)<.18)))continue
      best=cost;point.copy(test);break
     }
    }
   }
   d.lift=point.sub(h)
  }
  ;(d.center??=new V()).copy(b.position).addScaledVector(d.lift,1-s)
  b.matrix.setPosition(d.center)
  b.matrixAutoUpdate=!state
 }
 function animate(t){
  if(!state)return
  const u=motionPreference.matches?0:t*state.motion*.01
  if(top)starLight.material.opacity=0
  const a=progress
  rig.scale.set(1-.28*a,1,1-.28*a)
  for(const [i,o] of rig.children.entries()){
   if(o===top)o.scale.setScalar(.63*root.getObjectByName('topper').scale.x)
   else if(o.userData.size)o.scale.setScalar(o.userData.size*T.MathUtils.smoothstep(openingTime,1,3.8))
   else o.rotation.y=.009*sin(u*1.19+i*2.3)
  }
 }
 function unfold(time){
  openingTime=time
  panels.forEach((o,i)=>{
   const f=T.MathUtils.smoothstep(time,.11*i,3.72+.08*i)
   for(const m of o.children)m.geometry.setDrawRange(0,3*Math.floor(f*m.geometry.index.count/3))
  })
 }
 return {fit,apply,animate,unfold,valid,looks,names,labels,options,limits,get state(){return state}}
})()
