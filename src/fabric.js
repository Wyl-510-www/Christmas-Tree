// One tile per ribbon width. Linear RG = yarn slopes, B = local coverage/nap,
// A = couching thread. Mip filtering averages the weave rather than aliasing it.
const atelierWeave = (() => {
  const tiles = new Map();
  function embroidery(n) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = n;
    const c = sheet.getContext('2d');
    c.scale(n/512,n/512);
    c.lineCap='round';
    c.strokeStyle=c.fillStyle='white';
    for(const edge of [1,-1]){
      c.save(); c.translate(edge===1?0:512,0); c.scale(edge,1);
      c.lineWidth=2;
      c.setLineDash([5,4]);
      c.beginPath(); c.moveTo(23,0); c.lineTo(23,512); c.stroke();
      c.setLineDash([]);
      for(let i=-1;i<4;i++){
        c.save(); c.translate(44,i*128);
        c.lineWidth=2.6;
        c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(30,40,-30,88,0,128); c.stroke();
        c.beginPath(); c.moveTo(9,38); c.bezierCurveTo(8,24,16,14,27,8);
        c.bezierCurveTo(24,24,19,32,9,38); c.fill();
        c.beginPath(); c.arc(23,66,3.2,0,2*Math.PI); c.fill();
        c.restore();
      }
      c.restore();
    }
    // Deliberate negative space between the eight pointed stars.
    for (const [x,y,r] of [[256,256,46],[149,84,22],[363,428,22]]){
      c.save(); c.translate(x,y);
      for(let i=0;i<8;i++){
        const l=i%2?r*.54:r;
        c.beginPath(); c.moveTo(0,0); c.lineTo(4,l*.29); c.lineTo(0,l); c.lineTo(-4,l*.29); c.fill();
        c.rotate(Math.PI/4);
      }
      c.restore();
    }
    return c.getImageData(0,0,n,n).data;
  }
  return (kind, pattern) => {
    const key=kind+':'+pattern;
    if(tiles.has(key))return tiles.get(key);
    const n=512, data=new Uint8ClampedArray(n*n*4);
    const mask=pattern==='embroidered'?embroidery(n):null;
    const random=seededRandom(137)
    const noise=()=>random()-.5
    const velvet=kind==='velvet', sheer=kind==='organza', satin=kind==='silk';
    const pitch=velvet?4:sheer?8:satin?4:8;
    const phase=2*Math.PI/pitch;
    for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4) {
      const u=x*phase,v=y*phase;
      const warp=satin ? (Math.floor(x/pitch)+2*Math.floor(y/pitch))%5!==0
                       : (Math.floor(x/pitch)+Math.floor(y/pitch))%2===0;
      const a=1-Math.cos(u), b=1-Math.cos(v);
      const nap=noise(), pile=noise();
      const grain=velvet?112:satin?8:14;
      const thread=mask?mask[k+3]:0;
      data[k]=127.5+nap*grain+Math.sin(u)*(warp?52:12);
      data[k+1]=127.5+pile*grain+Math.sin(v)*(warp?12:52)+thread*.26*Math.sin(u+v);
      data[k+2]=velvet ? 128+nap*181+pile*46+noise()*50
               : sheer ? Math.max(a,b)*100
               : 54+(warp?a:b)*74+nap*32;
      data[k+3]=thread;
    }
    const t=new THREE.DataTexture(new Uint8Array(data.buffer),n,n);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.LinearFilter;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.generateMipmaps=true;
    t.anisotropy=4;
    t.needsUpdate=true;
    tiles.set(key,t);
    return t;
  };
})();

function atelierFabric(kind,color,pattern='plain'){
  const T=THREE, tint=new T.Color(color);
  const sheenColor=tint.clone().lerp(new T.Color(0xffeadf),.048);
  const options={
    velvet:{roughness:.86,sheen:1,sheenRoughness:.48,specularIntensity:.28,
      sheenColor:sheenColor.clone().multiplyScalar(Math.min(1.86,1/Math.max(sheenColor.r,sheenColor.g,sheenColor.b))),diffuseRoughness:.65},
    silk:{roughness:.235,anisotropy:.74,anisotropyRotation:Math.PI/2,
      sheen:.33,sheenColor,sheenRoughness:.42,specularColor:sheenColor.clone().lerp(new T.Color(0xffeadf),.46)},
    organza:{roughness:.4,anisotropy:.48,sheen:.43,sheenColor,sheenRoughness:.5,
      transparent:true,opacity:.39,depthWrite:false},
    metal:{roughness:.37,metalness:.84,anisotropy:.64}
  };
  const m=new T.MeshPhysicalMaterial({
    color:tint,normalMap:atelierWeave(kind,pattern),...options[kind]
  });
  // Three r188 computes the local yarn frame from UV derivatives when tangents
  // are absent. Retain its Charlie sheen, anisotropic GGX, IBL and shadow code.
  m.customProgramCacheKey=()=> 'atelier-'+kind;
  m.onBeforeCompile=shader=>{
    const strength={velvet:'.61',silk:'.23',organza:'.42',metal:'.58'}[kind];
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec4 yarn=texture2D(normalMap,vNormalMapUv);
      float nap=yarn.b-0.5;
      normal=normalize(tbn*vec3((yarn.rg*2.-1.)*${strength},1.));
      diffuseColor.rgb*=1.+nap*${kind==='velvet'?'.86':'.27'};
      roughnessFactor=clamp(roughnessFactor-nap*.23,.12,1.);
      float edge=1.-saturate(abs(dot(normal,isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition))));
      ${kind==='velvet'?`
        diffuseColor.rgb*=.58+.62*edge;
        totalEmissiveRadiance+=sheenColor*.13*pow(edge,3.)*(1.+nap);
      `:''}
      ${kind==='organza'?`
        diffuseColor.a=clamp(diffuseColor.a*(.32+1.35*yarn.b)+.26*edge*edge,.04,.89);
        totalEmissiveRadiance+=diffuseColor.rgb*.08*edge;
      `:''}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.58,.18)*(1.+nap*.55),yarn.a);
      diffuseColor.a=mix(diffuseColor.a,1.,yarn.a);
      metalnessFactor=mix(metalnessFactor,.92,yarn.a);
      roughnessFactor=mix(roughnessFactor,.33,yarn.a);
    `);
  };
  return m;
}

// Synthetic studio, hidden from camera. Narrow back strips give metals a
// bright silhouette while black gaps keep silhouettes legible on dark velvet.
function atelierEnvironment(renderer,scene){
  if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return null;
  const T=THREE, room=new T.Scene(), plane=new T.PlaneGeometry();
  room.background=new T.Color(.038,.041,.062);
  function panel(x,y,z,w,h,color,power){
    const card=new T.Mesh(plane,new T.MeshBasicMaterial({
      color:new T.Color(color).multiplyScalar(power),toneMapped:false
    }));
    card.position.set(x,y,z);
    card.lookAt(0,0,0);
    card.scale.set(w,h,1);
    room.add(card);
  }
  panel(-4,4,3,4,5,0xffe3c8,5);
  panel(5,1,3,1.35,5,0xdfeaff,4);
  panel(1,5,-2,5,2.6,0xfff1e7,3);
  panel(-3,.5,-4,.8,6,0xffc084,8);
  panel(4,2,-4,2,4,0xbddaff,5);
  panel(0,-5,1,6,3,0xffb787,.64);
  const gen=new T.PMREMGenerator(renderer);
  const target=gen.fromScene(room);
  gen.dispose();
  plane.dispose();
  room.children.forEach(o=>o.material.dispose());
  scene.environment=target.texture;
  scene.environmentIntensity=.48;
  return target;
}
