// Coordinates in metres in the tree, arbitrary units in the cloth viewer.
// Each panel has two skins, a sealed perimeter, a rolled selvage and separate wire.
function atelierRibbon(kind,color,pattern,compact=false){
 const T=THREE,V=T.Vector3,{sin,cos,PI,abs,pow}=Math
 const group=new T.Group(),cloth=atelierFabric(kind,color,pattern)
 const fine=kind==='organza',thickness=fine?.003:kind==='velvet'?.014:.007
 const thread=new T.MeshStandardMaterial({color:fine?0xd5eaff:0xfbc36a,metalness:.89,roughness:.31})
 const data=()=>({pos:[],uv:[],idx:[]}),skin=data(),welt=data()
 function face(d,a,b,c,e){d.idx.push(a,b,c,c,b,e)}
 function panel(n,w,fn,hem=true){
  n=compact?Math.ceil(n*.55):n
  const m=compact?18:32,stride=m+1,count=(n+1)*stride,base=skin.pos.length/3
  const grid=[],normal=[],arc=[0],half=thickness*w*.5
  for(let i=0;i<=n;i++){
   for(let j=0;j<=m;j++)grid.push(fn(i/n,j*2/m-1))
   const p=i*stride+m/2
   if(i)arc.push(arc[i-1]+grid[p].distanceTo(grid[p-stride])/w)
  }
  for(let k=0;k<count;k++){
   const j=k%stride,i=Math.floor(k/stride)
   const du=grid[j<m?k+1:k].clone().sub(grid[j?k-1:k])
   const dv=grid[i<n?k+stride:k].clone().sub(grid[i?k-stride:k])
   normal.push(du.cross(dv).normalize())
  }
  for(const side of [1,-1]){
   for(let k=0;k<count;k++){
    const j=k%stride,i=Math.floor(k/stride),a=skin.pos.length/3
    skin.pos.push(...grid[k].clone().addScaledVector(normal[k],side*half*(.3+.7*Math.min(1,Math.min(i,n-i)/n*3))).toArray())
    skin.uv.push(j/m,arc[i])
    if(i<n&&j<m)face(skin,a,a+(side>0?1:stride),a+(side>0?stride:1),a+stride+1)
   }
  }
  // Separate normals on the cut edge prevent the thin side from dimpling the faces.
  function close(a,b){
   const start=skin.pos.length/3
   for(const k of [a,b,a+count,b+count]){
    const p=base+k
    skin.pos.push(...skin.pos.slice(3*p,3*p+3))
    const along=b-a===1||a-b===1
    skin.uv.push(skin.uv[2*p]+(!along&&k>=count?thickness:0),skin.uv[2*p+1]+(along&&k>=count?thickness:0))
   }
   face(skin,start,start+2,start+1,start+3)
  }
  for(let j=0;j<m;j++){close(j,j+1);close(count-1-j,count-2-j)}
  for(let i=0;i<n;i++){close(i*stride+m,(i+1)*stride+m);close((i+1)*stride,i*stride)}
  if(!hem)return
  for(const edge of [0,m]){
   const path=grid.filter((_,k)=>k%stride===edge)
   const tube=new T.TubeGeometry(new T.CatmullRomCurve3(path),n,w*(fine?.006:.009),compact?4:7,false)
   const offset=welt.pos.length/3
   welt.pos.push(...tube.attributes.position.array)
   welt.uv.push(...tube.attributes.uv.array)
   for(const k of tube.index.array)welt.idx.push(k+offset)
   tube.dispose()
  }
 }
 // A loop returns to the tie behind its approach. A bias cut shifts the
 // lower lip towards the viewer, so the mouth is readable from eye level.
 function ear(side){
  panel(108,.78,(t,u)=>{
   const a=t*PI,f=sin(a),s=pow(f,1.48),roll=cos(a)
   const l=side<0?1.53:1.45
   const pleat=sin(7.1*u+.6*side+.85*f)+.34*cos(12*u-1.8*f)
   const mouth=.37*sin(2*a)*(.52+.7*f)
   const lip=pow(abs(u),6)*(.045+.055*f)
   const x=.008+l*f+.105*s*u-.085*s*u*u+.033*pleat*f
   const y=(side<0?.25:.17)*s+.056*sin(2*a)+u*(.115+.375*f)+.28*f*roll+.052*f*sin(4*a+side)
   const z=mouth+.046*roll-.34*u*f+.058*f*sin(3*a+side)
    +(.025+.10*f-.099*s)*pleat*(.45+.55*Math.abs(roll))+roll*(lip-.074*s*u*u)
   return new V(side*x,y,z)
  })
 }
 // An arc-length spline with a frame transported by the minimum tangent
 // rotation. Roll keys are measured relative to the transported frame.
 function strip(points,w,across,twists,cut=true,pinches=[],steps=116){
  if(!cut)for(let pass=0;pass<2;pass++){
   const src=points.map(p=>p.clone())
   for(let j=1;j<points.length-1;j++)points[j].lerp(src[j-1].clone().lerp(src[j+1],.5),.39)
  }
  const curve=new T.CatmullRomCurve3(points),q=new T.Quaternion()
  let last,axis=across.clone(),center,normal,span,local
  panel(steps,w,(t,u)=>{
   if(u===-1){
    const tangent=curve.getTangentAt(t)
    if(last)axis.applyQuaternion(q.setFromUnitVectors(last,tangent))
    axis.addScaledVector(tangent,-axis.dot(tangent)).normalize()
    last=tangent
    const j=t*(twists.length-1),k=Math.min(twists.length-2,Math.floor(j)),h=j-k
    const roll=twists[k]+(twists[k+1]-twists[k])*h*h*(3-2*h)
    span=axis.clone().applyAxisAngle(tangent,roll)
    normal=span.clone().cross(tangent)
    center=curve.getPointAt(t)
    local=pinches.reduce((v,p)=>Math.max(v,Math.exp(-(((t-p)*14)**2))),0)
   }
   const p=center.clone(),rim=abs(u)**7
   const fold=.07*sin(4.3*u+4*t)+.031*sin(8*u-8*t)+.052*local*cos(8*u+t)
   p.addScaledVector(span,w*.5*u*(1-.52*local-.022*rim))
   p.addScaledVector(normal,w*(fold+.084*rim*cos(6*t+u)+.12*u*u))
   if(cut)p.addScaledVector(last,-w*.38*(1-abs(u))*t**7)
   return p
  })
 }
 function bow(tails=true){
  for(const s of [-1,1]){
   ear(s)
   if(tails){
    const path=s<0?[[.04,0,0],[.39,-.34,-.1],[.75,-.77,.02],[.84,-1.2,.23],[.68,-1.78,.29],[.89,-2.37,.11],[1.17,-2.83,-.14]]:
     [[.05,0,-.05],[.42,-.38,-.16],[.62,-.79,-.12],[.57,-1.28,.25],[.81,-1.87,.32],[1.13,-2.24,.05]]
    strip(path.map(([x,y,z])=>new V(s*x,y,z)),.595,new V(1,-s,0),s<0?[0,.3,1.55,2.67,3.57,3.01]:[0,-.46,-1.67,-2.51,-3.65],true,[0])
   }
  }
  panel(76,.405,(t,u)=>{
   const a=2*PI*t+PI,r=.262+.015*sin(7*u+.69*sin(a))+.01*cos(11*u-a)+.02*u*u
   return new V(.219*u+.018*sin(2*a)+.04*sin(a),r*sin(a)*1.18,r*cos(a)*1.17)
  })
 }
 function finish(){
  for(const [d,mat] of [[skin,cloth],[welt,thread]]){
   const g = surfaceGeometry(d.pos, {uv: d.uv, index: d.idx})
   const mesh=new T.Mesh(g,mat)
   mesh.castShadow=!fine;mesh.receiveShadow=true
   group.add(mesh)
  }
  return group
 }
 return {strip,bow,finish}
}
