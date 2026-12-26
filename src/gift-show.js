// Independent product camera. Geometry stays in object units; film offset
// moves the composition without skewing the circular bore on wide displays.
;(function (T) {
  const canvas=document.createElement('canvas')
  canvas.id='giftCanvas'
  canvas.style.cssText='position:fixed;inset:0;z-index:4;pointer-events:none;display:none'
  canvas.setAttribute('aria-hidden','true')
  document.body.append(canvas)
  const V=T.Vector3,{sin,cos,PI,min,max}=Math
  const {lerp,smoothstep}=T.MathUtils
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,60)
  const parcel=new T.Group(),lid=new T.Group(),ring=new T.Group()
  parcel.name='parcel'
  ring.name='keepsake'
  scene.add(parcel,ring)
  parcel.add(lid)
  const key=new T.DirectionalLight(0xffe6d0,2.3)
  key.position.set(-4,6,3)
  key.castShadow=true
  key.shadow.mapSize.set(512,512)
  Object.assign(key.shadow.camera,{left:-2.5,right:2.5,top:2.5,bottom:-2.5,near:1,far:14})
  key.shadow.normalBias=.006
  key.shadow.bias=-.00024
  scene.add(key,new T.HemisphereLight(0xffedf5,0x864344,.55))
  const rim=new T.DirectionalLight(0xffc898,3.4)
  rim.position.set(3,2,-4)
  scene.add(rim)
  const light=new T.PointLight(0xffb453,0,3)
  light.position.y=.15
  parcel.add(light)

  // A private linear HDR light tent. Alternating negative fill and soft
  // cards are baked once. Only the environment rotation changes at runtime.
  function lightTent(){
    const w=512,h=256,pixels=new Uint16Array(w*h*4)
    const cards=[
      [.11,.46,.048,.3,2.3,2.15,1.94],[.19,.58,.011,.35,5,4,3],
      [.30,.54,.067,.36,.62,.73,.93],[.38,.7,.018,.22,4,4,4],
      [.46,.44,.027,.45,2,1.61,1.4],[.57,.31,.077,.17,.7,.74,.86],
      [.67,.71,.081,.23,2,1.97,1.93],[.79,.38,.015,.36,5,3,2],
      [.88,.64,.042,.32,.61,.76,.9],[.95,.54,.015,.43,2.1,1.89,1.7]]
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
      const s=x/w,t=y/h
      let r=.028,g=.024,b=.038
      for(const [cx,cy,rx,ry,cr,cg,cb] of cards){
        const u=(s-cx+.038*(t-cy))/rx,v=(t-cy)/ry
        if(Math.abs(u)>1.5||Math.abs(v)>1.5)continue
        const l=Math.exp(-(u**4)-v**4)*(.82-.32*u)
        r+=cr*l;g+=cg*l;b+=cb*l
      }
      const top=2.2*smoothstep(t,.78,1),bottom=.54*(1-smoothstep(t,.04,.28))
      for(const channel of [r+top+bottom,g+top+bottom*.72,b+top+bottom*.57,1])
        pixels[i++]=T.DataUtils.toHalfFloat(channel)
    }
    const env=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
    env.mapping=T.EquirectangularReflectionMapping
    env.magFilter=env.minFilter=T.LinearFilter
    env.needsUpdate=true
    scene.environment=env
    scene.environmentIntensity=.78
  }
  function mesh(parent,g,m,x=0,y=0,z=0){
    const part=new T.Mesh(g,m)
    parent.add(part)
    part.position.set(x,y,z)
    return part
  }
  const gold=new T.MeshStandardMaterial({color:0xfed08c,metalness:.98,roughness:.20})
  function makeCase(){
    const velvet=atelierFabric('velvet',0x8c0d2b)
    const lining=atelierFabric('velvet',0x410c21)
    // Round each edge with a shared analytic normal, keeping flat faces flat.
    function slab(parent,m,w,h,d,y,r=.06,x=0,z=0){
      const g=new T.BoxGeometry(w,h,d,10,10,10)
      const {position:p,normal:n,uv}=g.attributes
      const a=new V(),b=new V(),bounds=new V(w/2-r,h/2-r,d/2-r),lo=bounds.clone().negate()
      function edge(v,h){
        const u=Math.abs(v)/h
        return Math.sign(v)*(u<=.2?(h-r)*u/.2:h-r+r*(u-.2)/.8)
      }
      for(let i=0;i<p.count;i++){
        a.fromBufferAttribute(p,i)
        a.set(edge(a.x,w/2),edge(a.y,h/2),edge(a.z,d/2))
        b.copy(a).clamp(lo,bounds)
        a.sub(b).normalize()
        b.addScaledVector(a,r)
        const face=new V().fromBufferAttribute(n,i)
        uv.setXY(i,(face.x?b.z:b.x)*.65,(face.y?b.z:b.y)*.65)
        n.setXYZ(i,a.x,a.y,a.z)
        p.setXYZ(i,b.x,b.y,b.z)
      }
      const o=mesh(parent,g,m,x,y,z)
      o.castShadow=o.receiveShadow=true
      return o
    }
    slab(parcel,gold,2.89,.067,2.18,-.86,.031)
    slab(parcel,velvet,3,.73,2.28,-.47,.092)
    slab(parcel,gold,2.99,.035,2.27,-.117,.016)
    // Two cushions meet along a dark recessed channel.
    slab(parcel,lining,2.84,.104,2.13,-.098,.05)
    for(const side of [-1,1])slab(parcel,lining,2.77,.18,.98,-.085,.084,0,side*.505)
    for(const s of [-1,1]){
      slab(parcel,velvet,2.98,.14,.12,-.052,.04,0,s*1.073)
      slab(parcel,velvet,.12,.14,2.05,-.052,.04,s*1.43)
      slab(parcel,gold,2.93,.016,.025,.014,.007,0,s*1.082)
      slab(parcel,gold,.025,.016,2.15,.014,.007,s*1.443)
    }
    // Pivot at the rear hinge. The inset is visible as the lid opens.
    lid.position.set(0,.044,-1.125)
    slab(lid,velvet,3.04,.44,2.33,.23,.091,0,1.125)
    slab(lid,gold,3.018,.037,2.307,.041,.018,0,1.125)
    slab(lid,lining,2.74,.061,2.016,.004,.03,0,1.125)

    // A faceted compass star in relief, echoed inside the lid.
    const vertices=[]
    for(const [x,y,size] of [[0,0,.156],[-.23,0,.047],[.23,0,.047],[-.35,0,.02],[.35,0,.02]]){
      const point=i=>{
        const a=i*PI/8,r=(i%2?.19:i%4?.55:1)*size
        return [x+r*cos(a),y+r*sin(a)*1.24,0]
      }
      for(let i=0;i<16;i++)vertices.push(...point(i),...point(i+1),x,y,size*.22)
    }
    const emblem = surfaceGeometry(vertices)
    mesh(parcel,emblem,gold,0,-.47,1.141)
    const inside=mesh(lid,emblem,gold,0,-.027,1.46)
    inside.rotation.x=PI/2

    const heads=atelierRibbon('silk',0xe0a264,'plain',true)
    heads.bow(false)
    const ears=heads.finish()
    ears.position.set(0,.7,1.125)
    ears.scale.setScalar(.69)
    ears.rotation.x=-.53
    // Cast only the cloth, not the filament-thin piping.
    ears.children[0].castShadow=true
    lid.add(ears)
    const tails=[]
    for(const s of [-1,1]){
      const ribbons=atelierRibbon('silk',0xe8a96a,'plain',true)
      const points=[[0,.7,.01],[.23,.57,.41],[.5,.56,.84],[.63,.554,1.12],
        [.68,.38,1.29],[.71,.07,1.31],[.86,-.24,1.36],[1.06,-.53+s*.11,1.43]]
      ribbons.strip(points.map(([x,y,z])=>new V(x*s,y,z+1.125)),.40,new V(1,0,-s*.4),
        [0,.11*s,.06*s,.1*s,.44*s,.81*s],true,[0],68)
      const tail=ribbons.finish()
      for(const o of tail.children){
        const g=o.geometry,p=g.attributes.position,q=p.clone(),fall=p.clone()
        for(let i=0;i<q.count;i++){
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
          const f=smoothstep(z,1.125,2.5)
          q.setXYZ(i,x+s*f*.23,y+f*(.93-.32*y),z+.28*sin(f*PI)+.14*f)
          fall.setXYZ(i,x+s*f*.20,y+f*(.73-.86*y),z-.62*f)
        }
        g.morphAttributes.position=[q,fall]
        g.morphAttributes.normal=[q,fall].map(shape=>{
          const shaped=new T.BufferGeometry()
          shaped.setIndex(g.index)
          shaped.setAttribute('position',shape)
          shaped.computeVertexNormals()
          return shaped.attributes.normal
        })
        o.updateMorphTargets()
      }
      tail.children[0].castShadow=true
      tails.push(tail)
      lid.add(tail)
    }
    return (open,hinge)=>{
      ears.scale.set(.69+.18*open,.69+.08*open,.69)
      ears.position.y=.7+.09*open
      ears.rotation.z=-.13*open
      tails.forEach((tail,i)=>tail.children.forEach(o=>{
        const falling=smoothstep(hinge,.07,.75)
        o.morphTargetInfluences[0]=smoothstep(open,.13*i,.9+.1*i)*(1-falling)
        o.morphTargetInfluences[1]=falling
      }))
    }
  }

  function aura(parent,type){
    const tile=document.createElement('canvas')
    tile.width=tile.height=256
    const ctx=tile.getContext('2d')
    ctx.translate(128,128)
    const radial=ctx.createRadialGradient(0,0,0,0,0,128)
    radial.addColorStop(0,'#fffef8')
    radial.addColorStop(.12,type==='star'?'#ffecce77':'#ffcc88dd')
    radial.addColorStop(.45,'#ff994222')
    radial.addColorStop(1,'#ff873800')
    ctx.fillStyle=radial
    ctx.fillRect(-128,-128,256,256)
    if(type==='star'){
      ctx.fillStyle='#fffdf4'
      for(let i=0;i<4;i++){
        ctx.rotate(PI/2)
        ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(-2,6,0,i%2?90:126)
        ctx.quadraticCurveTo(2,6,6,0);ctx.fill()
      }
    }
    const map=new T.CanvasTexture(tile)
    map.colorSpace=T.SRGBColorSpace
    const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending}))
    parent.add(sprite)
    return sprite
  }
  // A flush round brilliant. Trace the refracted ray to the sloping back
  // facets in gem-local space instead of a full-screen transmission pass.
  function brilliant(angle,radius){
    const faces=[],p=(i,r,h)=>[r*sin(i*PI/8),r*cos(i*PI/8),h]
    for(let j=0;j<16;j++){
      const a=p(j,1,0),b=p(j+1,1,0),c=p(j+.5,.58,.33),d=p(j-.5,.58,.33)
      faces.push(...a,...c,...b,...a,...d,...c,...d,0,0,.33,...c)
    }
    const g = surfaceGeometry(faces)
    const material=new T.ShaderMaterial({
      defines:fullQuality?{LIGHT_TENT:1}:{},
      uniforms:{tent:{value:scene.environment},orientation:{value:new T.Matrix3()}},
      vertexShader:`
        varying vec3 n,ray,point;
        void main(){
          n=normal;
          point=position;
          vec4 q=modelViewMatrix*vec4(position,1.);
          ray=q.xyz*mat3(modelViewMatrix);
          gl_Position=projectionMatrix*q;
        }`,
      fragmentShader:`
        uniform mat3 orientation;
        uniform sampler2D tent;
        varying vec3 n,ray,point;
        vec3 studio(vec3 localRay){
          vec3 d=normalize(orientation*localRay);
          #ifdef LIGHT_TENT
            vec2 uv=vec2(atan(d.z,d.x)*.15915494,asin(clamp(d.y,-1.,1.))*.31830989)+.5;
            return texture2D(tent,uv).rgb;
          #else
            float card=pow(abs(sin(d.x*7.+d.y*5.)),8.);
            return mix(vec3(.042,.037,.05),vec3(.78,.9,1.5),card)
                   +vec3(1.5,1.24,.86)*pow(max(d.y,0.),3.);
          #endif
        }
        void main(){
          vec3 i=normalize(ray),N=normalize(n);
          vec3 d=refract(i,N,1./2.417);
          vec3 q=point;
          // Intersect each pavilion plane. Clip the entry point to the girdle
          // in the rare case of a shallow ray through the crown.
          q-=d*q.z/min(d.z,-.01);
          q.xy/=max(1.,length(q.xy)*1.022);
          for(int k=0;k<3;k++){
            float travel=100.;
            vec3 hit=vec3(0.);
            vec2 dir=vec2(.98078528,.19509032);
            for(int j=0;j<16;j++){
              vec3 m=vec3(dir,-1.14);
              float denom=dot(d,m);
              if(denom>.0001){
                float distanceToPlane=(.98078528-dot(q,m))/denom;
                if(distanceToPlane<travel){
                  travel=distanceToPlane;
                  hit=m;
                }
              }
              dir=mat2(.92387953,.38268343,-.38268343,.92387953)*dir;
            }
            if(d.z>0. && q.z+d.z*travel>=0.)break;
            q+=d*travel;
            d=reflect(d,normalize(hit));
          }
          vec3 exitRay=refract(d,vec3(0.,0.,-1.),2.417);
          vec3 fire=dot(exitRay,exitRay)>.5?studio(exitRay):studio(d)*.27;
          float fresnel=.172+.828*pow(1.-clamp(-dot(i,N),0.,1.),5.);
          vec3 outLight=mix(fire,studio(reflect(i,N)),fresnel);
          gl_FragColor=vec4(outLight*1.33+.028,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})
    const stone=mesh(ring,g,material,sin(angle)*radius,0,cos(angle)*radius)
    stone.rotation.y=angle
    stone.scale.setScalar(.047)
    const setting=new T.Matrix4().makeRotationY(angle)
    const rotation=new T.Matrix4(),tentRotation=new T.Matrix4()
    return ()=>{
      rotation.makeRotationFromEuler(ring.rotation).multiply(setting)
      tentRotation.makeRotationY(-scene.environmentRotation.y)
      material.uniforms.orientation.value.setFromMatrix4(rotation.premultiply(tentRotation))
    }
  }

  // Replace just this builder to fit a different keepsake. Y is the finger
  // axis, +Z the face; all proportions are relative to the outer radius.
  function makeJewel(){
    const polish=new T.MeshStandardMaterial({color:0xf3f4fc,metalness:fullQuality?1:.6,roughness:.095})
    // One continuous platinum shank. The negative spaces in the middle
    // strip are actual stepped pockets cut along the circumference.
    const face=new T.MeshStandardMaterial({color:0xf7f9ff,metalness:fullQuality?.91:.61,roughness:.135})
    const recess=new T.MeshStandardMaterial({color:0x363c48,metalness:.6,roughness:.32})
    function lathe(points,m,start=0,span=2*PI){
      const steps=max(3,Math.ceil(span*38))
      const g=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),steps,start,span)
      return mesh(ring,g,m)
    }
    lathe([[1,.067],[1,.172],[.999,.184],[.996,.195],[.989,.205],[.976,.211],
      [.889,.211],[.868,.203],[.857,.186],[.851,.16],[.848,.12],[.848,-.12],
      [.851,-.16],[.857,-.186],[.868,-.203],[.889,-.211],[.976,-.211],
      [.989,-.205],[.996,-.195],[.999,-.184],[1,-.172],[1,-.067]],face)
    const slots=[[-.817,-.479],[-.419,-.081],[.676,1.62]]
    let last=slots[2][1]-2*PI
    const wall=new T.PlaneGeometry(.048,.134)
    for(const [a,b] of slots){
      lathe([[1,-.067],[1,.067]],face,last,a-last)
      lathe([[1,-.067],[.992,-.058],[.961,-.058],[.961,.058],[.992,.058],[1,.067]],polish,a,b-a)
      lathe([[.962,-.056],[.962,.056]],recess,a,b-a)
      for(const u of [a,b]){
        const edge=mesh(ring,wall,polish,.979*sin(u),0,.979*cos(u))
        edge.rotation.y=u+(u===a?1:-1)*PI/2
      }
      last=b
    }
    const align=[],round=new T.CircleGeometry(.055,40),bezel=new T.TorusGeometry(.052,.006,8,40)
    function mount(u,single=false){
      const r=single?1.002:.987
      for(const [g,m] of [[round,recess],[bezel,polish]]){
        mesh(ring,g,m,r*sin(u),0,r*cos(u)).rotation.y=u
      }
      align.push(brilliant(u,r+.001))
    }
    for(const c of [-.648,-.25, .845,1.18,1.515]){
      for(const d of [-.11,0,.11])mount(c+d)
    }
    for(const u of [.052,.286,.52])mount(u,true)

    // Upright, curved vector engraving on the back of the bore. The
    // inner surface runs right to left in angular coordinates.
    const ink=new T.MeshBasicMaterial({color:0x777882})
    const marks=[]
    function stroke(x1,y1,x2,y2,w=.012){
      const d=Math.hypot(y2-y1,x2-x1),dx=(y2-y1)*w/d,dy=(x1-x2)*w/d
      function v(x,y){
        const a=x/.845
        return [.845*sin(a),y,-.845*cos(a)]
      }
      const a=v(x1+dx,y1+dy),b=v(x2+dx,y2+dy),c=v(x2-dx,y2-dy),e=v(x1-dx,y1-dy)
      marks.push(...a,...b,...c,...a,...c,...e)
    }
    stroke(-.35,.099,-.35,-.09)
    stroke(-.362,-.09,-.237,-.09)
    for(let j=0;j<32;j++){
      const a=j*PI/16,b=a+PI/16
      stroke(-.104+.074*cos(a),.093*sin(a),-.104+.074*cos(b),.093*sin(b))
    }
    stroke(.008,.098,.08,-.096)
    stroke(.08,-.096,.151,.098)
    stroke(.214,.096,.214,-.096)
    for(const y of [-.089,0,.089])stroke(.203,y,y?.347:.33,y)
    const engraving = surfaceGeometry(marks)
    mesh(ring,engraving,ink)
    for(const u of [-.55,.55]){
      mesh(ring,round,ink,.844*sin(u),0,-.844*cos(u)).rotation.y=-u
      mesh(ring,bezel,polish,.844*sin(u),0,-.844*cos(u)).rotation.y=-u
    }
    const star=aura(ring,'star')
    star.position.set(sin(.286)*1.024,0,cos(.286)*1.024)
    return t=>{
      for(const update of align)update()
      const flash=(.52+.48*cos(t*2.45-1.2))**12
      star.material.opacity=.025+.79*flash
      star.material.rotation=.29+t*.22
      star.scale.setScalar(.12+.21*flash)
    }
  }
  function shafts(){
    // The aperture widens with the lid. A view-facing slice of a tapered
    // cone keeps the transient light inexpensive even at phone resolution.
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{uLight:{value:0},uTime:{value:0}},
      vertexShader:`
        varying vec2 v;
        void main(){
          v=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 v;
        uniform float uLight,uTime;
        void main(){
          float u=(v.x*2.-1.)/(.25+.75*v.y);
          float ray=.5+.31*sin(24.*u+uTime)+.15*cos(85.*u-uTime*3.);
          float fog=pow(1.-v.y,2.)*(1.-smoothstep(.24,1.,abs(u)));
          gl_FragColor=vec4(1.,.68,.28,uLight*fog*(.38+.55*ray));
          #include <colorspace_fragment>
        }`
    })
    return mesh(parcel,new T.PlaneGeometry(5,1),m,0,0,.08)
  }

  let renderer,w,h,ratio,unfold,glow,slit,halo,dust,twinkle,beam
  let active=false,last=-1,fullQuality=true
  function prepare(){
    if(renderer)return
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.05
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.shadowMap.autoUpdate=false
    if(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'))lightTent()
    else{
      // A little diffuse light keeps unfiltered metal visible without float buffers.
      fullQuality=false
      gold.metalness=.58
    }
    unfold=makeCase()

    beam=shafts()
    glow=aura(parcel)
    glow.position.set(0,.05,.86)
    slit=aura(parcel)
    slit.position.set(0,.035,1.22)
    slit.scale.set(5.4,.24,1)
    halo=aura(scene)
    halo.position.z=-1.6
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(390),3))
    dust=new T.Points(geo,new T.PointsMaterial({
      size:.095,transparent:true,blending:T.AdditiveBlending,map:glow.material.map,depthWrite:false
    }))
    dust.frustumCulled=false
    parcel.add(dust)
    canvas.addEventListener('webglcontextrestored',()=>{last=-1})
  }

  window.showGift=function(fraction,ms,friend=false){
    if(!fraction){
      active=false;last=-1
      canvas.style.display='none'
      return
    }
    if(document.hidden)return
    const still=reduced.matches,t=still?7.6:(ms??fraction*7000)/1000
    const dpr=typeof renderBudget==='undefined'?devicePixelRatio:renderBudget.ratio(innerWidth,innerHeight)
    const sameSize=w===innerWidth&&h===innerHeight&&ratio===dpr
    if(active&&sameSize&&t>=last&&(still&&last===t||t-last<(t>7?1/36:1/72)))return
    prepare()
    if(!friend)twinkle??=makeJewel()
    if(!sameSize){
      w=innerWidth;h=innerHeight;ratio=dpr
      renderer.setDrawingBufferSize(w,h,min(2,ratio,Math.sqrt((fullQuality?2400000:1200000)/(w*h))))
    }
    active=true;last=t
    canvas.style.display='block'
    const phase=(a,b)=>smoothstep(t,a,b)
    const arrive=phase(0,1.27),loose=phase(1.04,2.1),open=phase(1.92,3.14)
    const charge=phase(1.34,2.25)*(1-phase(2.25,3.88))
    const lift=phase(2.82,4.24),close=phase(3.57,5.18),settle=phase(5.32,6.98)
    const drift=t-7,wide=w/h>=1.25
    const span=min(w,h),finalSize=wide?min(w*.199,h*.295):min(w*.33,h*.162)
    // Match the final silhouette to the copy-safe region. The view offset
    // tracks the jewel on its ascent and settles into a still life.
    const focus=lerp(.182,.241,arrive)*min(w*.985,h)-.024*span*loose
      -.028*span*loose*smoothstep(w/h,.68,1)
    const unit=lerp(lerp(focus,.347*span,close),finalSize,settle)
    const dx=wide?-.22*settle:0,dy=(wide?-.03:-.29)*settle
    camera.position.set(0,0,h/(2*unit*Math.tan(PI/12)))
    camera.setViewOffset(w,h,-w*dx,-h*dy,w,h)
    canvas.style.opacity=phase(0,.65)
    parcel.visible=t<4.53
    renderer.shadowMap.needsUpdate=parcel.visible||!key.shadow.map
    if(parcel.visible){
      parcel.rotation.set(.365-.128*open,-.46+.34*arrive+.14*open,0)
      parcel.position.y=-.12-.17*open-.18*sin(PI*open)-(2.65+.65*h/unit)*phase(3.15,4.48)
      lid.rotation.x=-1.92*open
      unfold(loose,open)
      light.intensity=charge*1.7
      beam.visible=open>0&&charge>0
      beam.scale.y=.1+3.1*open
      beam.position.y=beam.scale.y/2
      beam.material.uniforms.uTime.value=t
      beam.material.uniforms.uLight.value=charge*open
      slit.material.opacity=.93*charge*(1-open)
      glow.scale.set(4.7,1+open*3,1)
      glow.material.opacity=.98*charge
      dust.material.opacity=phase(1.83,2.45)*(1-phase(3.05,4.26))
      const p=dust.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const age=(i*.61803+t*.53)%1,r=.57+age*(.49+sin(i*37)*.32)
        p.setXYZ(i,sin(i*19+age)*r,age*(1.32+sin(i)*.7+open*1.95),cos(i*19+age)*r)
      }
      p.needsUpdate=true
    }
    const sweep=.29*t+.46*sin(t*1.73)
    scene.environmentRotation.y=lerp(sweep,2+.059*drift+.18*sin(.64*drift),settle)
    scene.environmentIntensity=.68+.16*lift
    ring.visible=!friend&&t>2.91
    halo.visible=ring.visible
    if(ring.visible){
      const rise=phase(2.82,3.75)
      const s=(.07+.93*lift)*(1+.012*sin(drift*1.38)*settle)
      ring.position.y=-.04*(1-rise)+.24*sin(PI*rise)+.024*sin(1.37*drift)*settle
      ring.scale.setScalar(s)
      ring.rotation.set(-.49-.34*sin(PI*lift)+.062*settle+.035*sin(.8*drift),
        -3.4*(1-phase(2.85,5.42))+.075*sin(.73*drift),
        -.032+.29*sin(PI*phase(3.04,5.49))+.025*sin(drift),'ZXY')
      halo.scale.set(6*s,4.9*s,1)
      halo.material.opacity=.22+.26*charge
      halo.position.y=ring.position.y
      twinkle(t)
    }
    renderer.render(scene,camera)
  }
})(THREE)
