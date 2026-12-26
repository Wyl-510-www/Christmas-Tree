'use strict'
// Alternate crowns share the opening scale of the original topper. The gold and
// rose cloth presets retain their original vertex colours for saved works.
const finery=(()=>{
 const star=root.getObjectByName('topper'),ribbon=root.getObjectByName('velvet')
 const weave=ribbon.userData.embroidery,cloth=ribbon.geometry.attributes.color
 const rose=cloth.array.slice()
 const {sin,cos,PI}=Math
 const jewel=new T.Group()
 jewel.position.copy(star.position)
 jewel.name='jewel-topper'
 root.add(jewel)

 function mount(geometry,color,glow,shininess=78){
  const material=new T.MeshPhongMaterial({
   color,specular:0xfff6eb,shininess,emissive:glow,
   vertexColors:!!geometry.attributes.color,side:T.DoubleSide
  })
  return new T.Mesh(geometry,material)
 }

 function moon(){
  const body=new T.Shape()
  body.moveTo(.106,.423)
  body.bezierCurveTo(-.393,.473,-.55,-.109,-.205,-.316)
  body.bezierCurveTo(.018,-.47,.333,-.334,.386,-.115)
  body.bezierCurveTo(.006,-.337,-.361,.184,.106,.423)
  const arc=new T.ExtrudeGeometry(body,{
   depth:.105,bevelSize:.017,bevelThickness:.028,bevelSegments:4,curveSegments:22
  })
  arc.translate(0,0,-.0525)
  const metal=new T.Mesh(arc,new T.MeshPhysicalMaterial({color:0xffbe56,metalness:.84,roughness:.29,anisotropy:.52,emissive:0x51240a}))
  const chain=new T.Mesh(new T.CylinderGeometry(.006,.006,.22,8),metal.material)
  chain.position.set(.123,.306,0);chain.rotation.z=.18
  const satellite=mount(candyStar.mesh(T),0xffefbd,0x73330b)
  satellite.scale.setScalar(.49)
  satellite.position.set(.153,.082,0)
  satellite.rotation.z=-.15
  metal.add(satellite,chain)
  return metal
 }

 // Two cut faces meet along a gilt girdle. Each facet keeps its own normal,
 // so the reflections change as the tree turns through the light.
 function cut(points,colors){
  const positions=[],tints=[]
  function triangle(a,b,c,tint){
   positions.push(...a,...b,...c)
   const rgb=new T.Color(tint).toArray()
   tints.push(...rgb,...rgb,...rgb)
  }
  for(const side of [-1,1]){
   for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length
    const at=(index,r,z)=>[points[index][0]*r,points[index][1]*r,z*side]
    const a=at(i,1,.037),b=at(j,1,.037),c=at(i,.88,.069),d=at(j,.88,.069)
    const e=at(i,.54,.128),f=at(j,.54,.128)
    triangle(a,b,c,0xffc56d)
    triangle(b,c,d,0xffeaba)
    triangle(c,d,e,colors[i%4])
    triangle(e,d,f,colors[(i+1)%4])
    triangle(e,f,[0,0,.166*side],colors[(i+2)%4])
    triangle(a,b,at(i,1,-.037),0xe39843)
   }
  }
  const g = surfaceGeometry(positions, {color: tints})
  return mount(g,0xfffaff,0x170d20,45)
 }
 function compass(){
  const gem=cut(Array.from({length:16},(_,i)=>{
   const a=i*PI/8,r=i%2?.143:i%4?.318:.488
   return [r*sin(a),r*cos(a)]
  }),[0xa2fff6,0x358ddd,0xf9fffd,0x839bf5])
  const halo=mount(new T.TorusGeometry(.282,.014,7,52),0xffcf80,0x69400d)
  gem.material.dispose()
  gem.material=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.125,metalness:.23,clearcoat:1,ior:1.62,emissive:0x162440})
  gem.add(halo)
  return gem
 }
 function heart(){
  return cut(Array.from({length:24},(_,i)=>{
   const a=i*PI/12
   return [.426*sin(a)**3,.024*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.052]
  }),[0xf13763,0xff7796,0xbc154e,0xffbad0])
 }

 const builders=[null,null,moon,compass,heart],cache=[]
 const light=[0xffb3c7,0xafdcff,0xffc475,0x88dbff,0xff6289,0xffbb77]
 const dye=[null,[1.5,.79,.32],[1.55,1.25,.98],[.49,.19,1.22],[.12,.93,1.01]]
 let selected=-1
 function set(crown,silk){
  selected=crown
  star.visible=crown===0
  root.getObjectByName('crystal').visible=crown===1
  starLight.material.color.set(light[crown]).multiplyScalar(crown?1:.48)
  jewel.visible=crown>=2&&crown<5
  if(jewel.visible){
   if(!cache[crown]){
    cache[crown]=builders[crown]()
    jewel.add(cache[crown])
   }
   for(const mesh of jewel.children)mesh.visible=mesh===cache[crown]
   jewel.scale.copy(star.scale)
  }
  if(silk===weave.x)return
  weave.x=silk
  if(!silk)cloth.array.set(rose)
  else{
   const [r,g,b]=dye[silk]
   for(let i=0;i<cloth.count;i++){
    const a=rose[i*3]*(silk===1?.34:1)
    cloth.setXYZ(i,r*a,g*a,b*a)
   }
  }
  cloth.needsUpdate=true
  ribbon.material.specular.set([0xa84a62,0xa84a62,0xffcfba,0xc6beff,0xaefff1][silk])
 }
 function update(seconds){
  const t=motionPreference.matches?0:seconds
  weave.y=t
  if(!jewel.visible)return
  jewel.scale.copy(star.scale)
  jewel.rotation.y=.21*sin(t*1.55)
  jewel.rotation.z=.045*sin(t*1.32)
  if(selected===2)cache[2].children[0].position.y=.082+.026*sin(t*2)
  if(selected===4)jewel.scale.multiplyScalar(1+.033*sin(t*2.55))
 }
 return {set,update}
})()
