'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const read=file=>fs.readFileSync(file,'utf8')
const T=vm.runInThisContext(read('vendor/three.js')+';THREE')
const root=new T.Group(),canopyMesh=new T.Group()
const radius=y=>2.28*(5.65-y)/4.93+.13
const surface=(y,a,r)=>new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r)
const balls=Array.from({length:32},(_,i)=>{
 const b=new T.Object3D(),y=1+i/9
 b.userData.home=surface(y,i*2.4,radius(y)+.2)
 return b
})
const context={T,THREE:T,V:T.Vector3,window:{},root,canopyMesh,balls,slots:[],radius,surface,
 placements:balls.map(()=>[0,0,1]),clockUniform:{value:0},motionPreference:{matches:false},
 angle:0,progress:0,renderer:{shadowMap:{}},clamp:T.MathUtils.clamp}
const {update}=vm.runInNewContext(read('src/geometry.js')+'\n;'+read('src/charms.js')+';charms',context)
const dress=context.window.atelierCharms
const look={density:100,ballSize:1,ornaments:'antique',ballFinish:'gilt',ballColor:0xffaaaa}
dress(look)
const parts=root.getObjectByName('branch-baubles').children
const versions=()=>parts.map(o=>o.instanceMatrix.version)
const start=versions()
for(let i=0;i<600;i++)update(i/60,0)
assert.deepEqual(versions(),start)
update(11,1)
assert(parts.every(o=>!o.castShadow))
for(const change of [
 ()=>canopyMesh.scale.x=.9,
 ()=>balls[0].scale.x=.5,
 ()=>balls[0].userData.openBase=.8,
 ()=>balls[0].userData.home.x+=.2,
 ()=>dress({...look,density:50})
]){
 const before=versions()
 change()
 update(12,0)
 assert(parts.every((o,i)=>o.castShadow&&o.instanceMatrix.version===before[i]+1))
}
console.log('Satellite cache passed, 600 idle frames without matrix uploads')
