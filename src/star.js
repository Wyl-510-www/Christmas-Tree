// Both the wand and crown follow this rounded outline, clockwise from the top.
const candyStar=(()=>{
  const points=Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5,r=i%2?.57:1.12
    return [Math.sin(a)*r,-Math.cos(a)*r]
  })
  const outline=[]
  for(let i=0;i<10;i++){
    const mid=points[i],prev=points[(i+9)%10],next=points[(i+1)%10]
    const round=i%2?.18:.34
    for(let j=0;j<=8;j++){
      const t=j/8
      outline.push(mid.map((v,k)=>v+round*((prev[k]-v)*(1-t)**2+(next[k]-v)*t*t)))
    }
  }
  function mesh(T){
    const positions=[],colors=[],indices=[]
    const n=outline.length
    // A polished rim wraps around two convex faces, including the back at 180°.
    const rings=[
      [1,0,0xf5ad58,0xc56b43],[.988,.044,0xfff9da,0xffce78],
      [.95,.077,0xfffdea,0xfff0bd],[.918,.088,0xf9b64e,0xd57941],
      [.89,.107,0xffe59b,0xf29b58],[.81,.178,0xfff6bf,0xffac55],
      [.68,.25,0xfff8cb,0xffbd61],[.45,.32,0xffec97,0xffce69],
      [.2,.352,0xffe893,0xffda7f],[0,.36,0xffe594,0xffe594]
    ]
    for(const side of [1,-1]){
      for(const [r,z,light,shade] of rings){
        const start=positions.length/3
        outline.forEach(([x,y],i)=>{
          positions.push(.41*r*x,-.41*r*y,.41*z*side)
          const tint=new T.Color(light).lerp(new T.Color(shade),Math.min(1,Math.max(0,.5+.58*y+.23*x*side)))
          colors.push(...tint.toArray())
          if(!r) return
          const a=start+i,b=start+(i+1)%n
          if(side===1)indices.push(a,a+n,b,b,a+n,b+n)
          else indices.push(a,b,a+n,b,b+n,a+n)
        })
      }
    }
    const g = surfaceGeometry(positions, {color: colors, index: indices})
    // Smooth the centre into a dome instead of converging into five hard ridges.
    const normals=g.attributes.normal
    const v=new T.Vector3()
    for(let i=0;i<normals.count;i++){
      const ring=Math.floor(i/n)%rings.length
      if(ring<5)continue
      const [x,y,z]=positions.slice(i*3,i*3+3)
      v.fromBufferAttribute(normals,i).lerp(new T.Vector3(x*2,y*2,Math.sign(z)),(ring-5)/4).normalize()
      normals.setXYZ(i,v.x,v.y,v.z)
    }
    return g
  }
  const path=new Path2D()
  for(const [x,y] of outline)path.lineTo(x*79,y*79)
  path.closePath()
  return {mesh,path}
})()
