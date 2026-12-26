'use strict'
function workPackage({check,validateAudio,MB}){
 // A bounded manifest followed by the original binary media and a SHA-256 digest.
 // The digest detects accidental damage. It does not authenticate the sender.
 async function digest(blob){
  return new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))
 }
 async function pack(state){
  const media=[]
  for(const p of state.photos)if(p.blob){
   media.push(p.blob);p.size=p.blob.size;delete p.blob
  }
  if(state.track){
   await validateAudio(state.track)
   media.push(state.track)
   state.track={name:state.track.name,size:state.track.size,type:state.track.type}
  }
  const header=new TextEncoder().encode(JSON.stringify(state))
  check(header.length<=65536)
  const prefix=new DataView(new ArrayBuffer(4))
  prefix.setUint32(0,header.length)
  const content=new Blob([prefix,header,...media])
  return new Blob([content,await digest(content)],{type:'application/octet-stream'})
 }
 async function unpack(file){
  check(file.size>36&&file.size<=70*MB,'文件大小异常')
  const data=file.slice(0,-32)
  const tail=new Uint8Array(await file.slice(-32).arrayBuffer())
  check((await digest(data)).every((v,i)=>v===tail[i]),'文件损坏，已保留当前作品')
  const n=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
  check(n<=65536&&n+4<=data.size)
  let offset=n+4
  const state=JSON.parse(await file.slice(4,offset).text())
  function take(size,type){
   check(Number.isInteger(size)&&size>0&&offset+size<=data.size)
   const part=data.slice(offset,offset+size,type)
   offset+=size
   return part
  }
  check(state.version===1&&Array.isArray(state.photos)&&state.photos.length<=12)
  for(const p of state.photos){
   check(!('blob' in p))
   if('size' in p){check(!('sample' in p));p.blob=take(p.size,'image/jpeg')}
  }
  if(state.track){
   const {name,type,size}=state.track
   check(typeof name==='string'&&typeof type==='string'&&name.length<=512&&type.length<=128)
   state.track=new File([take(size,type)],name,{type})
  }
  check(offset===data.size)
  return state
 }
 return {pack,unpack}
}
