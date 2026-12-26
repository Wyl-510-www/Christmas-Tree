// Geometry regression only. No GPU, WebGL compilation or camera is implied.
// Real Three.js geometry, vertex morphs, world transforms and perspective.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
let scene,camera,renderers=0,frames=0,objectCount
const motion={matches:false}
function surface(){
 const gradient={addColorStop(){}}
 return {style:{},setAttribute(){},addEventListener(){},getContext:()=>({
   createRadialGradient:()=>gradient,translate(){},fillRect(){},rotate(){},beginPath(){},
   moveTo(){},quadraticCurveTo(){},fill(){}
 })}
}
const context=vm.createContext({
 window:{},console,document:{createElement:surface,body:{append(){}}},
 matchMedia:()=>motion,devicePixelRatio:2,
 Renderer:class{
  constructor(){
   renderers++
   this.extensions={has:()=>true}
   this.shadowMap={}
  }
  setDrawingBufferSize(w,h,d){assert(w*h*d*d<=2400001)}
  render(s,c){
   scene=s;camera=c;frames++
   scene.updateMatrixWorld(true)
   camera.updateMatrixWorld()
  }
 }
})
function run(file){vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file})}
run('vendor/three.js')
vm.runInContext('THREE={...THREE,WebGLRenderer:Renderer}',context)
for(const path of ['src/geometry.js','src/fabric.js','src/ribbons.js','src/gift-show.js'])run(path)
const {THREE:T,window:{showGift}}=context
const sizes=[[1920,1080],[1440,900],[1280,800],[430,932],[390,844],[375,667],[320,568],[844,390]]
const view=new T.Matrix4(),mvp=new T.Matrix4(),v=new T.Vector3()
const checked=new Set()
function bounds(group){
 const result=new T.Box3()
 view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 group.traverseVisible(o=>{
  if(!o.isMesh||o.material.transparent)return
  mvp.multiplyMatrices(view,o.matrixWorld)
  const g=o.geometry
  if(!checked.has(g)){
   for(const n of [g.attributes.normal,...(g.morphAttributes.normal||[])]){
    for(let i=0;i<n.count;i++){
     const len=v.fromBufferAttribute(n,i).length()
     assert(Number.isFinite(len)&&len<=1.001,'invalid normal')
    }
   }
   checked.add(g)
  }
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
   if(o.morphTargetInfluences)o.getVertexPosition(i,v)
   else v.fromBufferAttribute(a,i)
   result.expandByPoint(v.applyMatrix4(mvp))
  }
 })
 return result
}
function advance(ms){
 showGift(Math.min(1,ms/7000),ms)
 return [scene.getObjectByName('parcel'),scene.getObjectByName('keepsake')]
}
for(const [w,h] of sizes){
 context.innerWidth=w;context.innerHeight=h
 const wide=w/h>=1.25
 showGift(0)
 let end,margin=1
 // Nominal 30 fps during unboxing, followed by a longer idle sample.
 for(let i=1;i<=270;i++){
  const ms=i<=210?i*1000/30:7000+(i-210)*250
  const [box,ring]=advance(ms)
  const stamp=w+'×'+h+' @ '+ms.toFixed(1)+'ms'
  if(ms<=3300){
   assert(box.visible,stamp)
   const {min,max}=bounds(box)
   margin=Math.min(margin,1+min.x,1+min.y,1-max.x,1-max.y)
   assert(margin>=0,'box clipped '+stamp+' margin '+margin)
  }
  if(ms>=4530)assert(!box.visible,'parcel did not leave '+stamp)
  if(ms>=3000){
   assert(ring.visible,stamp)
   const {min,max}=bounds(ring)
   assert(min.x>=-1&&min.y>=-1&&max.x<=1&&max.y<=1,'ring clipped '+stamp)
   if(ms>=7000){
    assert(wide?max.x<=0:min.y>=.22,'copy overlap '+stamp)
    if(ms===7000)end=[min.x,max.x,min.y,max.y]
   }
  }
 }
 assert.equal(objectCount??scene.children.length,scene.children.length)
 objectCount=scene.children.length
 console.log(w+'×'+h,'box min margin',Math.round(50*margin)+'%', 'final ring px',
  [w*(1+end[0])/2,h*(1-end[3])/2,w*(1+end[1])/2,h*(1-end[2])/2].map(Math.round))
}
motion.matches=true
showGift(0)
const [box,ring]=advance(1)
assert(ring.visible&&!box.visible)
const before=frames
advance(5000)
assert.equal(before,frames,'reduced motion repainted unnecessarily')
assert.equal(renderers,1)
console.log('Projection frames:',frames,'unique geometries checked:',checked.size)

for(const reduced of [false,true]){
 motion.matches=reduced
 showGift(0)
 for(const ms of [1,2000,2980,3400,4050,4900,7600,12000]){
  showGift(Math.min(1,ms/7000),ms,true)
  assert.equal(scene.getObjectByName('keepsake').visible,false,'friend gift showed ring')
 }
 showGift(0)
 assert(advance(7600)[1].visible,'ring gift did not recover')
}
console.log('Friend gift stays ring-free in both motion modes')
