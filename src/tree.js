// All distances are in the tree's local coordinates. Keep this seed independent of the ornaments.
function buildTree(T, root, lamps=[],clockUniform) {
  const V=T.Vector3, C=T.Color, tau=Math.PI*2, {sin,cos}=Math;
  const rand=seededRandom(137)
  const radius=y=>2.28*(5.65-y)/4.93;
  const radial=(a,r,y)=>new V(r*sin(a),y,r*cos(a));
  function add(geometry,material,y=0){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.y=y;
    root.add(mesh);
    return mesh;
  }
  function batch(){
    const pos=[],col=[],uv=[],idx=[];
    return {
      point(p,c,u=0,v=0){
        pos.push(...p.toArray());col.push(...c.toArray());uv.push(u,v);
        return pos.length/3-1;
      },
      quad(i,n){idx.push(i,i+1,i+n,i+n,i+1,i+n+1)},
      finish(mat){
        const g = surfaceGeometry(pos, {color: col, uv, index: idx})
        return add(g,mat);
      }
    };
  }
  add(new T.CylinderGeometry(.035,.165,5.08,10),new T.MeshLambertMaterial({color:0x6b4a3f}),2.54);

  // A single opaque canopy. Triangular stems and folded inner sprays sit under
  // the individual needles, so there is no alpha cutout or solid proxy cone.
  // Fixed branch topology emits 279,300 triangles. Keep the overflow check below.
  const vertices=280000*3
  const xyz=new Float32Array(vertices*3),rgb=new Float32Array(xyz.length);
  const spill=new Uint8Array(xyz.length)
  // XYZ packs tip offsets in half-metre units. W restores the legacy hem
  // indentations when loading an old scene, without a second crown mesh.
  const growth=new Int8Array(vertices*4), snowBeds=[]
  let cursor=0;
  function vertex(p,c){
    xyz[cursor]=p.x;rgb[cursor++]=c.r;
    xyz[cursor]=p.y;rgb[cursor++]=c.g;
    xyz[cursor]=p.z;rgb[cursor++]=c.b;
  }
  const bark=new C(0x7a5a4a),up=new V(0,1,0);
  function stem(path,w){
    let ring;
    for(let i=0;i<path.length;i++){
      const r=w*(1-.83*i/(path.length-1)),p=path[i];
      const next=[p.clone().addScaledVector(up,r),
        p.clone().addScaledVector(side,r).addScaledVector(up,-r*.5),
        p.clone().addScaledVector(side,-r).addScaledVector(up,-r*.5)];
      if(i)for(let j=0;j<3;j++){
        const k=(j+1)%3;
        vertex(ring[j],bark);vertex(next[j],bark);vertex(next[k],bark);
        vertex(ring[j],bark);vertex(next[k],bark);vertex(ring[k],bark);
      }
      ring=next;
    }
  }
  // Sample local warm spill at shoot joints; interpolate along the twig.
  // Bucket by height, preserving input order for ties and floating-point sums.
  const reachSquared=.18,bandHeight=Math.sqrt(reachSquared)
  const band=y=>Math.floor(y/bandHeight),lampsByBand=new Map()
  for(const lamp of lamps){
    const h=band(lamp.y)
    for(let i=h-1;i<=h+1;i++){
      if(!lampsByBand.has(i))lampsByBand.set(i,[])
      lampsByBand.get(i).push(lamp)
    }
  }
  function heat(p){
    let nearest=null,best=reachSquared;
    let total=0;
    for(const lamp of lampsByBand.get(band(p.y))??[]){
      const d=p.distanceToSquared(lamp);
      if(d<best){nearest=lamp;best=d}
      if(d<reachSquared)total+=.0056/(.009+d)-.029;
    }
    if(!nearest)return [0,0,0]
    const {x,y,z}=nearest,seed=x*14.61+y*3.71+z*7.37;
    return [Math.min(1.45,total),seed-Math.floor(seed),((y*24+x*17)/tau%1+1)%1];
  }
  const greens=[0x63d6ae,0x4fc9a0,0x2fa886,0xa5e8c3,0x3dbb96,0xbfead2].map(v=>new C(v));
  const amber=new C(1,.55,.62),rootColor=new C(0x1d6b58);
  let side;
  // Each needle is copied into typed arrays immediately. Reuse scratch vectors
  // and colors, and compute the local frame once per straight shoot segment.
  const p=new V(),forward=new V(),lateral=new V(),vertical=new V()
  const d=new V(),tip=new V(),across=new V(),corner=new V()
  const color=new C(),base=new C(),warm=new C(),tint=new C()
  function spray(path,count,scale){
    const warmth=path.map(heat), shade=.52+rand()*.42;
    const n=path.length-1;
    let segment=-1
    for(let i=0;i<count;i++){
      const u=(i+rand())/count,t=u*n,k=Math.floor(t),f=t-k;
      p.copy(path[k]).lerp(path[k+1],f)
      if(k!==segment){
        segment=k
        forward.subVectors(path[k+1],path[k]).normalize()
        lateral.crossVectors(up,forward).normalize()
        vertical.crossVectors(forward,lateral)
      }
      const phase=i*2.4+rand()*.82;
      d.copy(lateral).multiplyScalar(Math.cos(phase))
        .addScaledVector(vertical,.85*sin(phase)+.27);
      const reach=scale*(.116+.09*rand())*(1-.27*u);
      tip.copy(p).addScaledVector(d,reach*(1-.58*u*u))
        .addScaledVector(forward,reach*(.42+rand()*.5+.4*u));
      across.crossVectors(forward,d).normalize()
        .addScaledVector(d,rand()-.5).multiplyScalar(.006+.007*rand());
      const light=warmth[k][0]*(1-f)+warmth[k+1][0]*f;
      const source=warmth[f>.5?k+1:k];
      const first=cursor;
      const ao=(.14+.75*u)*shade*(.86+.28*sin(phase*.68));
      color.copy(greens[Math.floor(rand()*greens.length)])
        .multiplyScalar(ao).add(warm.copy(amber).multiplyScalar(light*(.043+.31*rand())));
      base.copy(rootColor).add(warm.copy(amber).multiplyScalar(light*.032));
      vertex(corner.copy(p).sub(across),base);
      vertex(corner.copy(p).add(across),tint.copy(base).lerp(color,.28));
      const j=cursor/3*4
      growth[j]=Math.round((tip.x-p.x)*248)
      growth[j+1]=Math.round((tip.y-p.y)*248)
      growth[j+2]=Math.round((tip.z-p.z)*248)
      vertex(tip,color);
      // Dense shaded short growth at the core of each shoot.
      if(i%4===0){
        const q=path[Math.min(n,k+1)];
        vertex(p,rootColor);vertex(q,base);
        vertex(corner.copy(p).lerp(tip,.68),tint.copy(base).lerp(color,.19));
      }
      for(let q=first;q<cursor;q+=3){
        spill[q]=Math.min(255,Math.round(light*(q===first+6?153:q===first+3?61:19)));
        spill[q+1]=Math.round(255*source[1]);
        spill[q+2]=Math.round(255*source[2]);
      }
    }
  }
  for(let layer=0;layer<20;layer++){
    const h=.68+.247*layer, R=radius(h);
    const count=Math.ceil(5+7.65*R);
    for(let j=0;j<count;j++){
      const a=tau*(j+.34*rand())/count+layer*2.4;
      side=radial(a+tau/4,1,0);
      const y=h+(rand()-.5)*.156, r=radius(y)+.39*rand()+.067*sin(a*7+layer*1.3)-.57*Math.max(0,1-(y-.58)/.58)-(layer%2?.112:.023);
      const sag=.11+rand()*.18, curl=.081+rand()*.115;
      const sway=(rand()-.5)*.21;
      const path=[new V(0,Math.min(5.46,y+.23+sag),0)];
      for(let i=0;i<=6;i++){
        const t=i/6;
        path.push(radial(a,r*(.24+.76*t),y+sag*(1-t)**2+curl*(t**5-1)+.042*sin(t*5))
          .addScaledVector(side,sway*sin(t*3)));
      }
      stem(path,.031);
      const size=Math.min(1,.57+R*.54);
      spray(path.slice(1),96,size);
      for(let i=0;i<9;i++){
        const t=.12+.084*i, k=1+Math.floor(6*t);
        const start=path[k].clone().lerp(path[k+1],6*t%1);
        const s=i%2?1:-1;
        const spread=size*(.26+.16*rand())*(1-.45*t);
        const extension=Math.min((1-t)*r*.78+.07,size*(.33+.18*rand()));
        const tilt=.36*rand()-.121;
        const shoot=[start];
        for(let m=1;m<=3;m++){
          const u=m/3;
          shoot.push(start.clone().add(radial(a,extension*u,tilt*u+.11*u*(u-1)))
            .addScaledVector(side,s*spread*u*(1.17-.17*u)));
        }
        if(i>=4 || (i>1&&layer>10))snowBeds.push({shoot,size})
        stem(shoot,.012);
        spray(shoot,48+Math.floor(t*17),size);
      }
    }
  }
  lampsByBand.clear()
  if(cursor>xyz.length)throw Error('Canopy geometry exceeds allocation');
  // Compress the spray under each hem, easing back out over a short margin.
  const bands=Array.from({length:1024},(_,i)=>ribbonAt(i*tau/1024));
  for(let i=0;i<cursor;i+=3){
    const x=xyz[i],y=xyz[i+1],z=xyz[i+2],r=Math.hypot(x,z);
    if(r<radius(y)+.025)continue;
    const row=bands[Math.round(Math.atan2(x,z)*1024/tau)&1023];
    for(const b of row){
      const d=y-b.y,margin=Math.abs(d)-b.w*.5;
      if(margin>.14)continue;
      const limit=b.r-.46*d-.094+Math.max(0,margin-.018)*3;
      const f=Math.min(1,limit/r);
      xyz[i]*=f;xyz[i+2]*=f;
      growth[i/3*4+3]=Math.round(127*(r-Math.hypot(xyz[i],xyz[i+2])));
    }
  }
  const foliage=new T.BufferGeometry();
  foliage.setAttribute('position',new T.BufferAttribute(xyz.subarray(0,cursor),3));
  foliage.setAttribute('color',new T.BufferAttribute(rgb.subarray(0,cursor),3));
  foliage.setAttribute('spill',new T.BufferAttribute(spill.subarray(0,cursor),3,true));
  foliage.setAttribute('growth',new T.BufferAttribute(growth.subarray(0,cursor/3*4),4,true))
  foliage.computeVertexNormals();
  const season={value:new V()} // modern palette, pine needle length, snow load

  const rim=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  rim.onBeforeCompile=shader=>{
    shader.uniforms.seconds=clockUniform;
    shader.vertexShader='attribute vec3 spill; uniform float seconds;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float pulse=.83+.17*sin(seconds*(.84+spill.y*1.3)+spill.z*6.283185);
      vColor.rgb+=vec3(1.,.55,.62)*spill.x*(pulse-.53);
      vec3 branch = normalMatrix * vec3(position.x,0.,position.z);
      float edge = 1. - smoothstep(.01,.56,abs(branch.z)/max(length(branch),.001));
      if(season.x>.5){
        float reach=clamp(length(position.xz)/max(.2,2.28*(5.65-position.y)/4.93),0.,1.);
        float tip=clamp(length(growth.xyz)*2.55,0.,1.);
        float sunlit=clamp(.06+color.g*1.92,.04,1.);
        vec3 needle=mix(vec3(.063,.238,.106),vec3(.058,.243,.223),season.y);
        vec3 body=needle*sunlit*mix(.18,1.,reach*reach)*(.46+.68*tip);
        if(color.r>color.g*1.6&&tip<.01)body=color.rgb*.39;
        float frost=smoothstep(.03,.48,growth.y)*season.z*reach;
        body+=vec3(.48,.66,.86)*frost;
        body+=edge*tip*vec3(.12,.146,.094)*reach;
        vColor.rgb=body+vec3(1.,.4,.096)*spill.x*pulse*.52;
      }else vColor.rgb += edge*smoothstep(.035,.24,color.g)*vec3(1.15,.72,.62);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight += diffuseColor.rgb * vec3(.14,.30,.27);
      #include <opaque_fragment>
    `);
  };
  // A cylindrical displacement field shared by the colour and depth passes.
  // Each occupied mount presses foliage behind the glass. Rebuild from scratch
  // on edits so undo cannot leave dents or accumulate floating-point drift.
  const W=512,H=256,field=new Uint8Array(W*H)
  const pressure=new T.DataTexture(field,W,H,T.RedFormat)
  pressure.minFilter=pressure.magFilter=T.LinearFilter
  pressure.wrapS=T.RepeatWrapping
  const canopy=add(foliage,rim)
  canopy.userData.pressure=pressure
  canopy.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  const clothField=new Uint8Array(W*H)
  function bend(mesh,drift){
    // Needle and snow deformations must match their shadow casters.
    for(const mat of [mesh.material,mesh.customDepthMaterial]){
      const compile=mat.onBeforeCompile
      mat.customProgramCacheKey=()=>drift?'snow-load':'fir-needles'
      mat.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer)
        shader.uniforms.pressure={value:pressure}
        shader.uniforms.season=season
        shader.vertexShader=`
          attribute vec4 growth;
          uniform sampler2D pressure;
          uniform vec3 season;
        `+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float radiusAtY=2.28*(5.65-position.y)/4.93;
          if(season.x>.5){
            ${drift?`
              float load=smoothstep(growth.w,growth.w+.39,season.z);
              transformed -= growth.xyz*(1.-load);
            `:`
              transformed.xz += position.xz*(growth.w/max(.001,length(position.xz)));
              transformed += growth.xyz*mix(-.119,.116,season.y);
              transformed.y += (.015-.048*season.y)*length(growth.xyz);
            `}
            float lever=clamp(length(transformed.xz)/max(.3,radiusAtY),0.,1.);
            transformed.y-=season.z*.089*lever*lever;
            radiusAtY=2.28*(5.65-transformed.y)/4.93;
          }
          float r=length(transformed.xz);
          if(r>radiusAtY-.08 && r>.001){
            vec2 st=vec2(atan(transformed.x,transformed.z)/6.2831853,transformed.y/6.);
            float limit=radiusAtY+.75-(.83+.12*season.x)*texture2D(pressure,st).r;
            transformed.xz*=clamp(limit/r,.0,1.);
          }
        `)
      }
    }
  }
  bend(canopy,false)
  // Settle small scalloped banks on the upper surface of individual shoots.
  // At low accumulation, unloaded banks contract into their own supporting twig.
  function snowCover(){
    const xyz=[],offset=[],indices=[],tones=[]
    const noise=seededRandom(773)
    for(const {shoot,size} of snowBeds){
      const start=xyz.length/3, axis=shoot[3].clone().sub(shoot[0])
      const ridge=new V().crossVectors(up,axis).normalize()
      const expose=noise()*.69+Math.abs(axis.y)*.4
      const depth=(.061+.071*noise())*size
      for(let i=0;i<=7;i++){
        const t=i/7,k=Math.min(2,Math.floor(3*t))
        const p=shoot[k].clone().lerp(shoot[k+1],3*t-k)
        const radius=depth*Math.pow(sin(t*Math.PI),.42)*(.79+.39*noise())
        for(let j=0;j<7;j++){
          const a=j*tau/7, w=radius*(.79+.44*noise())
          const d=ridge.clone().multiplyScalar(w*cos(a)).addScaledVector(up,w*(.45+.62*sin(a)))
          xyz.push(p.x+d.x,p.y+d.y,p.z+d.z)
          offset.push(d.x,d.y,d.z,expose)
          const shade=(.5+.27*sin(a)+.14*noise())*(.8+.2*t)
          tones.push(.78*shade,.9*shade,shade)
          if(i<7){
            const u=start+i*7+j,v=start+i*7+(j+1)%7
            indices.push(u,v,u+7,v,v+7,u+7)
          }
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('growth',new T.Float32BufferAttribute(offset,4))
    geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const banks=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.79}))
    banks.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 grain;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        grain=position*202.;
      `)
      shader.fragmentShader='varying vec3 grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 seed=fract(floor(grain)*vec3(.1031,.1030,.0973));
        seed+=dot(seed,seed.yxz+33.33);
        float fleck=fract((seed.x+seed.y)*seed.z)-.5;
        diffuseColor.rgb*=.93+.19*fleck*(1.-smoothstep(.3,1.6,length(fwidth(grain))));
      `)
    }
    banks.name='frost';banks.castShadow=banks.receiveShadow=true
    banks.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    bend(banks,true)
    canopy.add(banks)
    snowBeds.length=0
    return banks
  }
  let banks,seats=[],lastImprint
  window.atelierTree=style=>{
    season.value.set(style?1:0,style?.foliage==='pine'?1:0,style?.snow||0)
    if(season.value.z>0)banks??=snowCover()
    if(banks)banks.visible=season.value.z>0
    const imprint=style?window.atelierPress?.version:null
    if(imprint===undefined||imprint!==lastImprint){
      lastImprint=imprint
      clothField.fill(0)
      if(style&&window.atelierPress){
        for(let i=0;i<W;i+=2){
          const a=(i+1)*tau/W
          for(let j=0;j<H;j+=2){
            const y=(j+1)*6/H,r=radius(y)+.23
            const load=window.atelierPress(sin(a)*r,y,cos(a)*r)
            if(load<=0)continue
            const v=Math.round(255*(.52+.36*Math.min(1,load))/.95),k=j*W+i
            clothField[k]=clothField[k+1]=clothField[k+W]=clothField[k+W+1]=v
          }
        }
      }
      seatOrnaments(seats)
    }
    renderer.shadowMap.needsUpdate=true
  }
  function seatOrnaments(balls){
    seats=balls
    field.set(clothField)
    for(const ball of balls){
      const {x,y,z}=ball.userData.home, r=Math.hypot(x,z)
      if(r<.001)continue
      const a=Math.atan2(x,z)*W/tau, b=y*H/6
      const size=.16*(ball.userData.openBase??ball.scale.x)+.086
      const w=Math.ceil((size+.08)*W/(tau*r)),h=Math.ceil((size+.08)*H/6)
      for(let j=Math.floor(b)-h;j<=b+h;j++)for(let i=Math.floor(a)-w;i<=a+w;i++){
        const d=Math.hypot((i+.5-a)*tau*r/W,(j+.5-b)*6/H)
        if(d>size+.08)continue
        const back=r-Math.sqrt(Math.max(0,size*size-d*d))-.038
        const weight=Math.min(1,(size+.08-d)/.08)
        const value=weight*(radius((j+.5)*6/H)+.75-back)/(.83+.12*season.value.x)
        const k=j*W+(i&(W-1))
        field[k]=Math.max(field[k],Math.min(255,Math.round(255*value)))
      }
    }
    pressure.needsUpdate=true
  }

  // A narrow gilt hem, a shaded central pleat and a brushed velvet nap.
  const cloth=batch(), piping=batch(), panels=[];
  // Sweep a fine rounded cord along the two open edges of every panel.
  function cord(steps,fn,v){
    const points=Array.from({length:steps+1},(_,i)=>fn(i/steps,v)[0]);
    const size=steps>100?.008:.006;
    for(let i=0;i<=steps;i++){
      const tangent=points[Math.min(i+1,steps)].clone().sub(points[Math.max(i-1,0)]).normalize();
      const span=points[i].clone().sub(fn(i/steps,v*.95)[0]);
      const n=new V().crossVectors(tangent,span).normalize();
      const b=new V().crossVectors(n,tangent);
      for(let j=0;j<=6;j++){
        const a=j*tau/6;
        const p=points[i].clone().addScaledVector(n,size*cos(a)).addScaledVector(b,size*sin(a));
        const q=piping.point(p,new C(0xffd98e).multiplyScalar(.78+.21*cos(3*a+i*1.8)));
        if(i<steps&&j<6)piping.quad(q,7);
      }
    }
  }
  function panel(steps,fn){
    panels.push(steps);
    cord(steps,fn,-.5);cord(steps,fn,.5);
    const cols=28;
    for(let i=0;i<=steps;i++) for(let j=0;j<=cols;j++){
      const t=i/steps, v=j/cols;
      const [p,shade]=fn(t,v-.5);
      const q=cloth.point(p,new C(0xea7590).multiplyScalar(shade),t,v);
      if(i<steps&&j<cols)cloth.quad(q,cols+1);
    }
  }
  // Each scallop bunches at the pins. A ridge moves across the weave as it
  // opens, rolling back at the lower edge to give the hem a rounded section.
  for(let k=0;k<3;k++)panel(264,(t,v)=>{
    const a=t*tau,{y,r,w,sag}=ribbonAt(a)[k];
    const u=v+.12*sin(3*a+k)*sag, d=u+.09+.078*sin(5*a+k);
    const ridge=Math.exp(-d*d*64), lip=Math.exp(-210*(v-.445)**2);
    const h=y+w*v+.024*ridge*sag+.035*sin(6*a+k)*sag;
    const pleat=sin(17*v+3*sin(a*3+k)+a*2);
    const fold=.041*pleat+.088*ridge+.04*lip-.035*cos(9*u-2)+.011*sin(23*v+3*a)*(1-sag);
    const depth=r-.43*w*v+fold*(.48+.52*sag)+.15*w*v*sin(4*a+k)-.027*(2*v)**14;
    return [radial(a,depth,h),Math.max(.103,.142+.42*ridge+1.2*lip+.14*cos(9*v+1.8)+.096*pleat)*(.7+.3*sag)];
  });
  for(const s of [-1,1]){
    panel(72,(t,v)=>{
      const a=t*tau, f=(1-cos(a))*.5, x=.046+f*(.69+s*.018);
      const depth=.4+.21*sin(a)+v*(.15+f*.35);
      const y=5.49+.075*f+.152*sin(a)-v*(.12+.24*f)+.053*cos(10*v+2*a)+.038*sin(3*a);
      return [new V(s*(x+.096*v*sin(a)-.102*v*v*f),y,depth),(.17+.49*sin(a)+.33*f+.31*cos(v*10+a))**2*.58+.09];
    });
    panel(54,(t,v)=>{
      const a=t*(6.75+s*.45), w=.14+.21*sin(2.23*t);
      const x=.04+.70*t+.1*sin(4*t)+v*w*cos(a*.76);
      const y=5.48-1.05*t+.13*v*t+.12*t**5*Math.abs(v);
      const z=.45+.39*t+.098*sin(a)+w*v*sin(.76*a)+.037*cos(9*v+a);
      return [new V(s*x,y,z),.49+.30*cos(v*9+a)+.12*sin(11*t)];
    });
  }
  panel(52,(t,v)=>{
    const a=t*tau,r=.122+.017*cos(15*v)+.007*sin(3*a+4*v);
    return [new V(.227*v,5.49+1.13*r*sin(a),.457+r*cos(a)),.52+.41*cos(15*v)];
  });
  const velvet=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xa84a62,shininess:24});
  // Keep motifs attached to the weave during both unrolling and flight.
  const embroidery={value:new T.Vector2()}
  velvet.onBeforeCompile=shader=>{
    shader.uniforms.embroidery=embroidery
    shader.vertexShader='varying vec2 weaveUV; varying float repeats;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      weaveUV=uv;
      repeats=swag.y>0. ? (12.+6.*swag.y) : 4.;
    `);
    shader.fragmentShader='varying vec2 weaveUV; varying float repeats; uniform vec2 embroidery;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 fibre=weaveUV*vec2(2300.,280.);
      float nap=fract(52.982*fract(dot(floor(fibre),vec2(.06711,.00583))));
      float thread=sin(fibre.y*.75+sin(fibre.x*.028))*max(0.,1.-fwidth(fibre.y)*.047);
      float rim=pow(1.-clamp(abs(normal.z),0.,1.),2.);
      vec2 flow=normalize(vec2(dFdx(weaveUV.y),dFdy(weaveUV.y))+vec2(.00001));
      float sheen=pow(abs(dot(flow,vec2(.28,.96))),4.);
      float d=min(weaveUV.y,1.-weaveUV.y);
      float aa=max(fwidth(weaveUV.y),.001);
      float hem=1.-smoothstep(.009-aa*.48,.009+aa*.48,d);
      float glint=pow(abs(dot(normal,normalize(vec3(.35,.6,.72)))),10.);
      outgoingLight+=diffuseColor.rgb*.24;
      outgoingLight*=.80+.28*nap+.14*thread;
      outgoingLight+=vec3(.13,.035,.055)*sheen*pow(1.-d,6.);
      outgoingLight+=vec3(.50,.16,.22)*rim*(.41+.59*nap)*(.4+.6*sheen);
      if(embroidery.x>1.5){
        float u=weaveUV.x*repeats;
        float v=weaveUV.y-.5;
        float dw=clamp(fwidth(u)+aa,.012,.45);
        float stripe=abs(fract(u+v*.62)-.5);
        float trim=1.-smoothstep(.022,.022+.45*aa,abs(d-.09));
        float lightness=max(.08,dot(outgoingLight,vec3(.27,.6,.13)));
        if(embroidery.x<2.5){
          // Candy cane satin with a fine mint stripe on the ivory ground.
          float red=1.-smoothstep(.17-dw*.4,.17+dw*.4,stripe);
          float mint=1.-smoothstep(.036,.036+dw*.34,abs(stripe-.31));
          vec3 dye=mix(vec3(1.25,1.06,.86),vec3(1.06,.025,.098),red);
          dye=mix(dye,vec3(.09,.66,.51),mint);
          outgoingLight=lightness*dye+vec3(.11,.065,.05)*glint;
        }else if(embroidery.x<3.5){
          vec2 cell=abs(vec2(fract(u)-.5,v));
          float star=1.-smoothstep(.13,.13+dw*.72,sqrt(cell.x)+sqrt(abs(v)*1.28)-.31);
          float orbit=1.-smoothstep(.018,.018+.5*aa,abs(v-.22*sin(u*3.14159)));
          outgoingLight+=vec3(.98,.56,.16)*(star+.44*orbit+trim)*(.56+glint);
        }else{
          vec2 pearl=vec2(fract(u*2.)-.5,(d-.18)*4.2);
          float thread=1.-smoothstep(.03,.03+aa,abs(d-.18));
          float bead=1.-smoothstep(.19,.19+dw,length(pearl));
          float shine=1.-smoothstep(.04,.25+dw,length(pearl+vec2(.07)));
          outgoingLight+=vec3(.68,.88,1.)*(trim+.35*thread+bead*(.58+shine));
        }
        float sweep=pow(max(0.,cos(weaveUV.x*12.56637-embroidery.y*1.32+v)),24.);
        outgoingLight+=vec3(.21,.16,.095)*sweep*(sheen+glint+.16);
      }
      outgoingLight=mix(outgoingLight,vec3(1.,.72,.42)*(.28+.23*nap+glint+rim*.75)+glint*vec3(.32,.31,.15),hem);
      #include <opaque_fragment>
    `);
  };
  const ribbon=cloth.finish(velvet);ribbon.name="velvet";
  ribbon.userData.embroidery=embroidery.value
  const trim=piping.finish(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffdf99,shininess:52}));
  // Keep the original vertices so replay never accumulates deformation.
  // Each ribbon cross section and both gold hems share a single moving fold.
  const fabric=ribbon.geometry.attributes.position,edge=trim.geometry.attributes.position
  const rest=fabric.array.slice(),gold=edge.array.slice()
  const rows=[]
  let f=0,e=0
  // First three panels are the canopy swags. The rest form the bow.
  panels.forEach((steps,k)=>{
    const side=7*3*(steps+1)
    for(let j=0;j<=steps;j++){
      const t=j/steps,at=f+14*3
      const pivot=k<3?rest.slice(at,at+3):[0,5.49,.46]
      const phase=k<3?(2-k)*1.15+.26+(.5+.5*sin(t*tau)*(k===1?-1:1))*.98:3.66+(k===4||k===6?.24:0)
      rows.push({f,e,side,pivot,phase,bow:k>=3,last:1,band:k,a:t*tau})
      f+=29*3;e+=7*3
    }
    e+=side
  })
  function unfold(attr,source,start,n,pivot,s){
    for(let i=start;i<start+n;i++){
      const a=pivot[(i-start)%3]
      attr.array[i]=s===1?source[i]:a+(source[i]-a)*s
    }
  }
  ribbon.userData.unfold=seconds=>{
    let changed=false
    for(const row of rows){
      const {f,e,side,pivot,phase,bow}=row
      const t=T.MathUtils.smoothstep(seconds,phase,phase+(bow?.81:.33))
      const s=bow?t+.12*sin(Math.PI*t)*t*t*4:t
      if(s===row.last)continue
      row.last=s;changed=true
      unfold(fabric,rest,f,87,pivot,s)
      unfold(edge,gold,e,21,pivot,s)
      unfold(edge,gold,e+side,21,pivot,s)
    }
    if(changed)fabric.needsUpdate=edge.needsUpdate=true
    return changed
  }
  ribbon.geometry.computeBoundingSphere();trim.geometry.computeBoundingSphere()
  // Move the three fabric panels and their piping in the same shader. The bow
  // stays pinned. The original positions remain available for exact reassembly.
  const flight={value:new T.Vector4()},turns={value:new T.Vector4()}
  const clothRows=new T.BufferAttribute(new Float32Array(fabric.count*4),4)
  const hemRows=new T.BufferAttribute(new Float32Array(edge.count*4),4)
  for(const {f,e,side,pivot,bow,band,a} of rows){
    if(bow)break
    const radius=Math.hypot(pivot[0],pivot[2])
    for(let i=0;i<29;i++)clothRows.setXYZW(f/3+i,a,band+1,radius,pivot[1])
    for(let i=0;i<7;i++){
      hemRows.setXYZW(e/3+i,a,band+1,radius,pivot[1])
      hemRows.setXYZW((e+side)/3+i,a,band+1,radius,pivot[1])
    }
  }
  function fly(mesh,attribute){
    mesh.geometry.setAttribute('swag',attribute)
    const mat=mesh.material,compile=mat.onBeforeCompile
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer)
      shader.uniforms.flight=flight
      shader.uniforms.turns=turns
      shader.vertexShader=`
        attribute vec4 swag;
        uniform vec4 flight, turns;
      `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float spin=swag.y<1.5?turns.x:(swag.y<2.5?turns.y:turns.z);
        if(flight.x>0. && swag.y>0.){
          float c=cos(spin),h=sin(spin);
          objectNormal.xz=mat2(c,-h,h,c)*objectNormal.xz;
        }
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        if(flight.x>0. && swag.y>0.){
          float k=swag.y-1., s=flight.x;
          float a=swag.x+flight.z;
          float theta=a+spin;
          float wave=sin(2.*swag.x+k*2.1)+.4*sin(4.*swag.x+k);
          float spread=flight.y*(.57+.105*k+.038*wave);
          float r=length(position.xz);
          float pleat=(r-swag.z)*.32;
          vec2 radii=mix(vec2(r),vec2(spread,1.76+.24*k)*flight.w+pleat,s);
          vec2 world=vec2(sin(theta),cos(theta))*radii;
          float c=cos(flight.z),h=sin(flight.z);
          transformed.xz=mat2(c,h,-h,c)*world;
          float level=4.02-k*1.22+.36*wave+.24*sin(swag.x+1.6*k);
          transformed.y=mix(position.y,level+.32*(position.y-swag.w),s);
        }
      `)
    }
    mat.customProgramCacheKey=()=>mesh===ribbon?'swag-velvet':'swag-hem'
  }
  fly(ribbon,clothRows)
  fly(trim,hemRows)
  const winding=[0,0,0],speed=[1.15,.82,1.04]
  ribbon.userData.orbit=(s,phase,extent)=>{
    const yaw=root.rotation.y
    flight.value.set(s,extent,yaw,1/root.scale.x)
    if(!s){winding.fill(0);return}
    for(let k=0;k<3;k++){
      const angle=(phase-yaw)*speed[k]
      // Choose a short return arc at full spread, then keep that winding
      // fixed during collapse so a turn boundary cannot create a jump.
      if(s===1)winding[k]=Math.round(angle/tau)*tau
      turns.value.setComponent(k,(angle-winding[k])*s)
    }
  }
  const enamelStar=new T.MeshPhongMaterial({
    vertexColors:true,color:0xfff4ee,specular:0xfedec0,shininess:74,emissive:0x462106
  })
  add(candyStar.mesh(T),enamelStar,5.9).name='topper'
  return seatOrnaments
}

// Shared by the cloth generator and ornament placement in local polar coordinates.
function ribbonAt(angle){
  const tau=2*Math.PI;
  const a=((angle+1.04)%tau+tau)%tau-1.04;
  return [.86,.73,.35].map((right,k)=>{
    const pins=[-1.04,right,2.28+.13*k,3.77-.11*k,tau-1.04];
    const i=Math.max(0,pins.findIndex(x=>x>a)-1);
    const t=(a-pins[i])/(pins[i+1]-pins[i]);
    const sag=4*t*(1-t);
    const y=4.52-k*1.19+.073*Math.sin(a+k)-(.54+.018*k)*sag;
    const w=(.43+.075*k)*(.24+.76*sag**.76);
    const r=2.28*(5.65-y)/4.93+.121+.068*sag+.026*Math.sin(4*a+k);
    return {y,w,r,sag};
  });
}
