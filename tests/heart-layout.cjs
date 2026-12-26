// Geometry regression without Chrome. This executes romance.js with the shipped
// Three.js paths. Only WebGL, layout measurements and the DOM are stand-ins.
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const children=new Set()
let box
const element=()=>({
 style:{},setAttribute(){},append(el){children.add(el)},prepend(){},
 remove(){children.delete(this)},getContext(){return {drawImage(){}}},
 getBoundingClientRect:()=>box
})
const c=vm.createContext({
 document:{body:element(),createElement:element},window:{},$:element,photos:[],
 motionPreference:{matches:false},renderBudget:{ratio:()=>1},ResizeObserver:class{observe(){}}
})
const load=file=>vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file})
load('vendor/three.js')
class Renderer {
 constructor({canvas}){this.canvas=canvas}
 setDrawingBufferSize(width,height){Object.assign(this.canvas,{width,height})}
 render(){}
}
c.T={...c.THREE,WebGLRenderer:Renderer}
load('src/geometry.js')
load('src/romance.js')
const scene=vm.runInContext('romance',c)
const sizes=[[1920,1080],[1440,900],[1280,800],[430,932],[390,844],[375,667],[320,568],[844,390]]
const overlap=(p,q)=>Math.abs(p.x-q.x)<p.rx+q.rx&&Math.abs(p.y-q.y)<p.ry+q.ry
let cases=0
for(const [width,height] of sizes){
 c.innerWidth=width;c.innerHeight=height
 for(let n=0;n<=12;n++){
  c.photos=Array.from({length:n},()=>({material:{map:{image:{}}}}))
  for(const ratio of [1,.88]){
   const w=height<=480?230:Math.min(width*.56,390)
   const h=(height<=480?104:Math.min(height*.30,210))*ratio
   const caption={x:width/2,y:height*.47,rx:w/2,ry:h/2}
   box={width:w,height:h,left:caption.x-w/2,right:caption.x+w/2,top:caption.y-h/2,bottom:caption.y+h/2}
   scene.enter('signed')
   for(const ms of [2300,5000,7200]){
    scene.draw('signed',ms)
    const prints=[...children].filter(x=>x.className==='memory-print')
    const label=JSON.stringify({width,height,n,ms,w,h})
    assert.equal(prints.length,n?12:0,label)
    const rects=prints.map(p=>{
     const [x,y,,tilt,turn,scale]=p.style.transform.match(/-?\d+(?:\.\d+)?(?=px|deg|\)$)/g).map(Number)
     assert.equal(tilt,0,label)
     const a=Math.abs(turn*Math.PI/180),cos=Math.cos(a),sin=Math.sin(a)
     const pw=parseFloat(p.style.cssText.match(/;width:([^;]+)/)[1]),ph=pw*.78
     assert.ok(pw>=30,label+' width='+pw)
     return {x,y,rx:(cos*pw+sin*ph)*scale/2,ry:(sin*pw+cos*ph)*scale/2}
    })
    rects.forEach((p,i)=>{
     assert.ok(!overlap(p,caption),label+' caption')
     assert.ok(p.x>=p.rx&&p.x<=width-p.rx&&p.y>=p.ry&&p.y+p.ry<=height-Math.max(60,height*.09),label+' edges')
     assert.ok(!rects.slice(i+1).some(q=>overlap(p,q)),label+' neighbour')
    })
    if(process.env.HEART_DUMP&&ms===2300&&n===6&&ratio===1)console.log(width,rects.map(p=>[p.x,p.y,p.rx,p.ry].map(Math.round)))
    cases++
   }
   scene.enter('tree')
   assert.ok(![...children].some(p=>p.className==='memory-print'))
  }
 }
}
console.log(cases,'signed geometry checks passed')
