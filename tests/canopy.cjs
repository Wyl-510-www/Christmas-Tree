// CPU geometry only. Use the same seeded lamp layout as scene.js.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {createHash}=require('node:crypto')
const read=path=>fs.readFileSync(path,'utf8')
const source=read('src/scene.js')
function section(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a)
 assert(a>=0&&b>a)
 return source.slice(a,b)
}
const context={window:{},renderer:{shadowMap:{}},Path2D:class{lineTo(){} closePath(){}}}
const {root,lamps}=vm.runInNewContext([
 ...['vendor/three.js','src/geometry.js','src/star.js','src/tree.js'].map(read),
 'const T=THREE,root=new T.Group()',
 section('const rand=seededRandom','function ornamentPoint'),
 section('let lamps=[]','const clockUniform='),
 'buildTree(T,root,lamps,{value:0});window.atelierTree({snow:1});({root,lamps})'
].join('\n;'),context)
assert.equal(lamps.length,488)
const hash=createHash('sha256')
let bytes=0,vertices=0
root.traverse(({geometry:g})=>{
 if(!g)return
 vertices+=g.attributes.position.count
 for(const a of [...Object.values(g.attributes),g.index])if(a){
  hash.update(a.array)
  bytes+=a.array.buffer.byteLength
 }
})
assert.equal(vertices,979524)
assert(bytes<=46292752)
console.log('Geometry buffer bytes',bytes,'SHA-256',hash.digest('hex'))
