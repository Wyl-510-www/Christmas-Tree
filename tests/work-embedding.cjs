'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const MB=1024**2
const source=fs.readFileSync('src/studio.js','utf8')
const prefix='<script id="keepsake" type="application/octet-stream">'
const suffix='</script>'
const treeMarkup={
 cloneNode(){
  const slot={}
  return {
   querySelector(id){assert.equal(id,'#keepsake');return slot},
   get innerHTML(){return prefix+slot.textContent+suffix}
  }
 }
}
class FileReader {
 async readAsDataURL(file){
  assert(file.size<=3*MB)
  this.result='data:application/octet-stream;base64,'+Buffer.from(await file.arrayBuffer()).toString('base64')
  this.onload()
 }
}
const context={Blob,MB,check:assert.ok,FileReader,window:{treeMarkup},atob}
const {decodeWork,embedWork}=vm.runInNewContext(source.slice(source.indexOf(' function decodeWork('),source.indexOf(' const scripts=Array.from(document.scripts)'))+';({decodeWork,embedWork})',context)
async function verify(){
 const data=Buffer.alloc(6*MB+2)
 for(let i=0;i<data.length;i++)data[i]=i%256
 data.write('</script><script>private</script>')
 for(const size of [1,2,3,3*MB-1,3*MB,3*MB+1,6*MB+2]){
  const bytes=data.subarray(0,size)
  const body=await embedWork(new Blob([bytes]))
  const base64=bytes.toString('base64')
  assert.equal(await body.text(),prefix+base64+suffix)
  assert.deepEqual(Buffer.from(decodeWork(base64)),bytes)
 }
 assert.throws(()=>decodeWork('!bad'))
 console.log('Work embedding and decoding passed across chunk boundaries')
}
verify().catch(error=>{console.error(error); process.exitCode=1})
