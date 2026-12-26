// Bake the wrapping into two meshes. Each box and its bow share one flight transform.
function buildGifts(T, root) {
  const V = T.Vector3, count = 17, tau = Math.PI * 2
  const gold = 0xf7b955, wine = 0xe85d75, pine = 0x3aa98c, ivory = 0xfff1dc
  const wraps = [wine, ivory, wine, pine, ivory, wine, pine, ivory, wine,
    pine, wine, ivory, pine, wine, ivory, wine, pine]
  const sizes = [.43,.54,.84,.36,.65,.54,.71,.44,.62,.54,.7,.49,.65,.83,.42,.66,.77]
  const batch = () => ({ position: [], normal: [], color: [], index: [], detail: [], giftId: [] })
  const flights=Array.from({length:count},()=>new T.Matrix4())
  const pivots=[],packages=[]
  const paper = batch(), satin = batch()
  const mirrorScene=new T.Scene(), mirrorGroup=new T.Group()
  mirrorScene.add(mirrorGroup)
  const cube = new T.BoxGeometry(1,1,1,3,3,3), knot = new T.SphereGeometry(1, 14, 9)
  // Remap the subdivided cube onto a soft edge, preserving shared corner normals.
  const v = new V(), edge = new V()
  for(let i=0;i<cube.attributes.position.count;i++) {
    v.fromBufferAttribute(cube.attributes.position,i)
    for(const axis of ['x','y','z']){
      if(Math.abs(v[axis])<.45)v[axis]=Math.sign(v[axis])*.467
    }
    edge.copy(v).clampScalar(-.467,.467)
    v.sub(edge).normalize()
    cube.attributes.normal.setXYZ(i,v.x,v.y,v.z)
    v.multiplyScalar(.033).add(edge)
    cube.attributes.position.setXYZ(i,v.x,v.y,v.z)
  }
  const floor = document.createElement('canvas')
  floor.width = floor.height = 512
  const ctx = floor.getContext('2d')
  ctx.translate(256,256)
  ctx.scale(75,75)
  function shade(x,z,r,opacity) {
    const gradient = ctx.createRadialGradient(x,z,0,x,z,r)
    gradient.addColorStop(0,'rgba(70,30,60,'+opacity+')')
    gradient.addColorStop(.48,'rgba(80,35,65,'+opacity*.8+')')
    gradient.addColorStop(1,'rgba(70,30,60,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(x-r,z-r,r*2,r*2)
  }
  shade(0,0,2.76,.87)
  for (let j=0;j<count;j++) {
    const a = (j-.36)*tau/count, r = 2.19 + .043*Math.cos(2.1*j)
    const x = Math.sin(a)*r, z = Math.cos(a)*r
    const h = sizes[j], w = .645+.088*(h-.36)/.48, d = w*.89
    const color = wraps[j], bow = color===wine ? 0xd94f68 : gold
    const spin = new T.Matrix4().makeRotationY(a+.09*Math.sin(j*7))
    const offset = new V(x,0,z)
    pivots.push(new V(x,h*.5,z))
    shade(x,z,w*1.09,.96)
    ctx.save()
    ctx.translate(x,z)
    ctx.rotate(-a-.09*Math.sin(j*7))
    ctx.shadowBlur=6
    ctx.shadowColor='#4a2440'
    ctx.fillStyle='#3a1c34ed'
    ctx.fillRect(-w*.51,-d*.515,w*1.02,d*1.03)
    ctx.restore()

    function append(batch,geometry,tint,px=0,py=0,pz=0,sx=1,sy=1,sz=1) {
      const m = spin.clone().multiply(new T.Matrix4().makeTranslation(px,py,pz))
        .scale(new V(sx,sy,sz))
      const normal = new T.Matrix3().getNormalMatrix(m), c = new T.Color(tint)
      const start = batch.position.length/3
      const {position,normal:n} = geometry.attributes
      const p = new V()
      for(let k=0;k<position.count;k++){
        p.fromBufferAttribute(position,k)
        const narrow = sx<sz?p.x:p.z
        batch.giftId.push(j)
        batch.detail.push(narrow,p.y,geometry===cube?(batch===paper?(sy<.12?2:1):3):4)
        p.applyMatrix4(m).add(offset).toArray(batch.position,batch.position.length)
        p.fromBufferAttribute(n,k).applyNormalMatrix(normal).toArray(batch.normal,batch.normal.length)
        const edgeTint = geometry!==cube && geometry!==knot && (k%6===0||k%6===5)
        if(edgeTint)batch.color.push(1,.72,.45)
        else batch.color.push(c.r,c.g,c.b)
      }
      for(const id of geometry.index.array) batch.index.push(start+id)
    }
    for(const lid of [false,true]){
      const y = lid?h-.059:(h-.116)/2, height = lid?.118:h-.116
      const width = w+(lid?.025:0), depth = d+(lid?.025:0)
      append(paper,cube,color,0,y,0,width,height,depth)
      if(lid)append(paper,cube,0x5a2430,0,h-.122,0,w+.006,.012,d+.006)
      append(satin,cube,gold,0,y,0,w*.18,height+.007,depth+.016)
      append(satin,cube,gold,0,y,0,width+.015,height+.009,w*.18)
    }
    // Each bow is a folded strip paired with a curved tail.
    for(const side of [-1,1]){
      const loop = new T.CubicBezierCurve3(
        new V(0,.08,0),new V(.36,.58,-.16),new V(.92,.095,.04),new V(0,.045,.05))
      const tail = new T.CatmullRomCurve3([new V(0,.09,0),new V(.14,.03,.21),
        new V(.24,.025,.46),new V(.29,-.06,.515),new V(.32,color===wine?-.45:-.14,.54)])
      for(const path of [loop,tail]){
        const points=[], faces=[]
        const steps = path===loop?18:10
        for(let i=0;i<=steps;i++){
          const t=i/steps
          for(const u of [-1,-.88,-.38,.38,.88,1]){
            const p=path.getPoint(t)
            if(path===loop){
              p.z+=u*(.11+.028*Math.sin(t*4))
              p.y+=u*.115*Math.sin(t*Math.PI*2)+.035*(1-u*u)+.014*Math.sin(5*u+3*t)
            }else{
              p.x+=u*(color===wine?.103:.071)
              p.y+=u*.034*t*t+.01*(1-u*u)+.098*t**6*(1-Math.abs(u))
              p.z+=.024*(1-u*u)*t+.018*Math.sin(u*5+t*3)*t
            }
            points.push(p.x*w*side,h+p.y*w,p.z*w)
          }
          if(i)for(let k=i*6;k<i*6+5;k++)faces.push(k-6,k-5,k,k,k-5,k+1)
        }
        const strip = surfaceGeometry(points, {index: faces})
        append(satin,strip,bow)
      }
    }
    append(satin,knot,bow,0,h+.054,0,.078,.065,.076)
  }
  for(const b of [paper,satin]){
    const g = new T.BufferGeometry()
    for(const name of ['position','normal','color','detail'])g.setAttribute(name,new T.Float32BufferAttribute(b[name],3))
    g.setAttribute('giftId',new T.Uint8BufferAttribute(b.giftId,1))
    g.setIndex(b.index)
    const m = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
      roughness:b===paper?.47:.28,metalness:b===paper?.13:.43})
    // Paper embossing and ribbon sheen use the local face coordinates.
    m.onBeforeCompile = shader => {
      shader.uniforms.flight={value:flights}
      shader.vertexShader = `
        attribute float giftId;
        attribute vec3 detail;
        varying vec3 cloth;
        varying vec3 localP;
        uniform mat4 flight[${count}];
      `+shader.vertexShader
        .replace('#include <beginnormal_vertex>',`
          #include <beginnormal_vertex>
          mat4 poseGift=flight[int(giftId)];
          objectNormal=normalize(mat3(poseGift)*objectNormal);
        `)
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          transformed=(poseGift*vec4(position,1.)).xyz;
          cloth=detail;
          localP=position;
        `)
      shader.fragmentShader = 'varying vec3 cloth; varying vec3 localP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        float edgeGlimmer=pow(1.-abs(dot(normal,eye)),3.);
        float lightBand=pow(max(0.,dot(normal,normalize(vec3(.4,.44,.81)))),14.);
        if(cloth.z<2.5){
          float weave=sin((localP.x+localP.z)*91.)*sin(localP.y*91.);
          float emboss=smoothstep(.2,.8,weave);
          float seam=cloth.z<1.5 ? 1.-.82*smoothstep(.33,.49,cloth.y) : 1.16;
          float ambient=.32+.84*smoothstep(0.,.57,localP.y);
          float grain=fract(52.982*fract(dot(localP,vec3(6.17,11.38,9.61))));
          outgoingLight*=seam*ambient*(.82+.10*emboss+.17*grain);
          outgoingLight+=diffuseColor.rgb*vec3(.22,.10,.12)*ambient;
          outgoingLight+=vec3(1.,.72,.55)*(edgeGlimmer*.064+lightBand*.046)*ambient;
        }else{
          float fluting=.5+.5*cos(cloth.x*13.+.8);
          float glint=pow(fluting,6.);
          float rim=smoothstep(.38,.45,abs(cloth.x));
          float strip=cloth.z<3.5 ? (.39+.53*fluting+.54*rim) : 1.;
          outgoingLight*=strip*(.34+.65*smoothstep(0.,.57,localP.y));
          outgoingLight+=diffuseColor.rgb*(.054+lightBand*1.26+edgeGlimmer*.41);
          outgoingLight+=vec3(1.,.75,.6)*(cloth.z<3.5?.21*glint+.11*rim:.11*lightBand);
        }
        #include <opaque_fragment>`)
    }
    const gm=new T.Mesh(g,m);gm.name=b===paper?'gift-paper':'gift-satin'
    packages.push(gm)
    gm.frustumCulled=false
    root.add(gm)
    const gm2=new T.Mesh(g,m);gm2.name=gm.name+'-mirror';gm.userData.mirror=gm2
    mirrorGroup.add(gm2)
  }
  const shadow = new T.Mesh(new T.PlaneGeometry(512/75,512/75),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(floor),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  shadow.renderOrder=-2
  shadow.name='gift-shadow'
  root.add(shadow)
  // A recessed plinth closes the base from below. Two brass rails catch
  // the soft boxes without reflecting the entire crown a second time.
  const stand=new T.Group()
  root.add(stand)
  const foot=new T.Mesh(new T.CylinderGeometry(2.735,2.705,.112,128),
    new T.MeshStandardMaterial({color:0x241819,roughness:.42,metalness:.32}))
  foot.position.y=-.064;foot.receiveShadow=true;stand.add(foot)
  const trim=new T.MeshStandardMaterial({color:0xe6b375,metalness:.88,roughness:.27})
  for(const [y,r] of [[-.016,2.73],[-.105,2.71]]){
    const bead=new T.Mesh(new T.TorusGeometry(r,.012,8,128),trim)
    bead.rotation.x=Math.PI/2;bead.position.y=y;stand.add(bead)
  }
  stand.visible=false
  // Mirror just the gift batches. Orthographic projection allows a tight crop
  // in camera space, independent of screen resolution and the zoom control.
  const rt=new T.WebGLRenderTarget(640,200)
  const eye=new T.OrthographicCamera(-3.2,3.2,.5,-1.5,.1,40)
  eye.position.set(0,2,16);eye.lookAt(0,0,0)
  const fill=new T.DirectionalLight(0xffd9c4,2.6)
  fill.position.set(4,-8,5)
  mirrorScene.add(new T.HemisphereLight(0xb58fc0,0xffe4d0,1.45),fill)
  const ice=new T.Mesh(new T.PlaneGeometry(6.4,2),new T.ShaderMaterial({
    uniforms:{reflectionTint:{value:new T.Vector3(1,1,1)},packages:{value:rt.texture},groundFade:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv;
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy-vec2(0.,.5);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 reflectionTint;
      uniform sampler2D packages;
      uniform float groundFade;
      varying vec2 q;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
      void main(){
        float depth=clamp(.75-q.y,0.,.75);
        float crack=hash(floor(q*vec2(18.,390.)))-.5;
        float grain=hash(gl_FragCoord.xy)-.5;
        float r=.002+depth*.018;
        vec2 uvIce=q+r*vec2(crack+grain,.85*grain+2.*crack);
        vec4 image=vec4(0.);
        for(int i=-4;i<=4;i++){
          float x=float(i);
          image+=texture2D(packages,uvIce+r*vec2(x*.38,x*x*.32-1.3))*(5.-abs(x))/25.;
        }
        float fade=(1.-smoothstep(.21,.7,depth))*smoothstep(.0,.16,1.-q.y);
        vec3 c=image.rgb/max(.01,image.a);
        c*=vec3(1.22,.89,.75)*(.9+.48*grain+.32*crack);
        float glimmer=smoothstep(.13,.47,c.g);
        c+=vec3(1.32,.49,.07)*glimmer;
        c+=vec3(.33,.115,.018)*max(0.,c.r-c.b)*(.5+grain);
        // The smooth ice spreads the brightest ribbon highlights vertically.
        float streak=0.;
        for(int j=1;j<=4;j++){
          vec3 tap=texture2D(packages,vec2(uvIce.x,uvIce.y+float(j)*.047)).rgb;
          streak+=smoothstep(.135,.51,tap.g)*.25;
        }
        c+=vec3(2.5,.83,.065)*streak*(.88+.5*crack);
        gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.27,.62,.11))),1.-reflectionTint.r)*reflectionTint,max(image.a*.77,streak)*fade*groundFade);
        #include <colorspace_fragment>
      }`
  }))
  ice.frustumCulled=false;ice.renderOrder=-3;root.add(ice)
  let cachedAngle,previous=0
  function reflectGifts(renderer){
    stand.visible=!!stand.userData.enabled&&previous<.32
    stand.scale.setScalar(Math.max(.0001,(1-T.MathUtils.smoothstep(previous,0,.32))*packages[0].scale.x))
    ice.visible=previous<.32&&camera.position.y>0
    if(!ice.visible || (cachedAngle===root.rotation.y && previous===0))return
    cachedAngle=mirrorGroup.rotation.y=root.rotation.y
    mirrorGroup.scale.copy(root.scale);mirrorGroup.scale.y*=-1
    const target=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
    renderer.setRenderTarget(rt);renderer.render(mirrorScene,eye);renderer.setRenderTarget(target)
    renderer.shadowMap.needsUpdate=dirty
  }
  const scale=new V(),center=new V(),pivot=new V()
  const spin=new T.Quaternion(),tilt=new T.Euler()
  reflectGifts.orbit=(s,phase,extent)=>{
    if(!s&&!previous)return // opening.js owns the ground shadow during the intro
    // Standard shadow depth shaders see only the baked floor positions.
    if(!s||!previous)for(const box of packages)box.castShadow=!s
    const fade=1-T.MathUtils.smoothstep(s,0,.32)
    shadow.material.opacity=ice.material.uniforms.groundFade.value=fade
    ice.visible=shadow.visible=fade>0
    if(!s){
      for(const matrix of flights)matrix.identity()
      cachedAngle=undefined
    }else{
      // Opposite sides of each orbit rise and dip so the parcels frame the tree.
      const yaw=root.rotation.y,cy=Math.cos(yaw),sy=Math.sin(yaw)
      for(let i=0;i<count;i++){
        const home=pivots[i],a=(i-.36)*tau/count
        const t=phase+a,front=Math.cos(t)
        const x=(extent-.51)*Math.sin(t),z=2.85*front
        const y=2.72+(i%2?1:-1)*(2.2+.53*Math.cos(2*t))+.25*Math.sin(i*3.8+t)
        center.set((x*cy-z*sy)/root.scale.x,y,(z*cy+x*sy)/root.scale.z)
        center.lerp(home,1-s)
        scale.setScalar(1+s*(-.50+.05*front))
        tilt.set(.16*s*Math.cos(t+i),.37*s*Math.sin(2*t),.21*s*Math.sin(t+i))
        spin.setFromEuler(tilt)
        pivot.copy(home).multiply(scale).applyQuaternion(spin)
        flights[i].compose(center.sub(pivot),spin,scale)
      }
    }
    previous=s
  }
  const papers={
    wine:[0x840e26,0xf2d7a9,0x09392e,0xe3a957],ice:[0x4c7099,0xf0f4ff,0x25385b,0xc5d9f1],
    rose:[0xb74b63,0xffeddb,0xe7a09b,0xf7bc84]
  }
  reflectGifts.palette=kind=>{
    cachedAngle=undefined
    stand.userData.enabled=!!kind
    ice.position.y=kind?-.117:0
    trim.color.set(kind==='ice'?0xd8e8ff:0xe6b375)
    shadow.material.color.set(kind?0x261d2b:0xffffff)
    ice.material.uniforms.reflectionTint.value.set(...(kind==='ice'?[.26,.47,.89]:kind==='rose'?[.68,.45,.67]:kind?[.57,.36,.24]:[1,1,1]))
    for(const mesh of packages){
      const {color,giftId}=mesh.geometry.attributes,raw=mesh.userData.raw??=color.array.slice()
      color.array.set(raw)
      if(kind){
        const inks=papers[kind].map(v=>new T.Color(v))
        for(let i=0;i<color.count;i++){
          const id=giftId.getX(i),slot=mesh===packages[1]?3:[wine,ivory,pine].indexOf(wraps[id])
          const c=inks[slot],k=mesh===packages[0]&&color.getX(i)<.13&&color.getY(i)<.04?.4:1
          color.setXYZ(i,c.r*k,c.g*k,c.b*k)
        }
      }
      color.needsUpdate=true
    }
  }
  return reflectGifts
}
