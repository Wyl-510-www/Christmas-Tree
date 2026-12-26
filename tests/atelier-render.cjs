// Capture only rendered browser frames, with a fixed animation step for repeatable videos.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out='docs/14_atelier/',video=process.argv.includes('--video'),fps=24
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'atelier-frames-'))
console.log(dir)
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const errors=[]
 let frame=0
 for(const viewer of [true,false]){
  const p=await b.newPage({viewport:{width:1100,height:900},offline:true})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>{
   let time=1000,next=[]
   window.requestAnimationFrame=fn=>next.push(fn)
   window.step=()=>{time+=1000/24;const queue=next;next=[];queue.forEach(fn=>fn(time))}
  })
  await p.goto(pathToFileURL(viewer?'织物工坊.html':'暮紫星河.html').href)
  await p.waitForTimeout(250)
  const draw=async(code='')=>p.evaluate(code+';window.step()')
  const snap=async(name,code='')=>{
   await draw(code)
   await p.screenshot({path:out+name+'.jpg',quality:95})
  }
  const record=async(n,code=()=> '')=>{
   if(!video)return
   for(let j=0;j<n;j++){
    await draw(code(j))
    await p.screenshot({path:path.join(dir,String(frame++).padStart(4,'0')+'.jpg'),quality:91})
   }
  }
  await draw()
  if(viewer){
   await record(144,j=>'yaw='+j*Math.PI/72)
   await snap('velvet','yaw=0')
   for(const [name,a,h] of [['v45',45,8],['vLeft',-45,8],['vSide',90,4],['vSideLeft',-90,4],['vBack',180,4],['vHigh',15,62],['vLow',-12,-56]])
    await snap(name,'yaw='+a*Math.PI/180+';pitch='+h*Math.PI/180)
   await snap('vclose','buttons[7].click();buttons[5].click();yaw=.25')
   await snap('embroidered','buttons[4].click();yaw=-.24;pitch=.36')
   await draw('buttons[4].click();buttons[7].click()')
   for(const [i,name] of ['silk','organza','metal'].entries())await snap(name,'fabric('+(i+1)+')')
  }else{
   for(let j=0;j<193;j++){
    await draw()
    if([26,72,107,136,174].includes(j))await p.screenshot({path:out+'intro'+j+'.jpg',quality:93})
    if(video)await p.screenshot({path:path.join(dir,String(frame++).padStart(4,'0')+'.jpg'),quality:91})
   }
   for(const [i,name] of ['A','B','C'].entries()){
    await draw('$("look'+i+'").click();angle=0')
    await snap(name)
    await p.screenshot({path:out+name+'-clean.jpg',quality:96,style:'main{visibility:hidden}'})
    await record(120,j=>'angle='+j*Math.PI/60)
    for(const [key,a,h] of [['left',-45,7],['right',45,7],['side',90,7],['other',-90,7],['back',180,7],['high',15,48],['low',-12,-32]]){
     const rad=h*Math.PI/180
     await snap(name+'-'+key,'angle='+a*Math.PI/180+';camera.position.set(0,'+(2.8+16*Math.sin(rad))+','+16*Math.cos(rad)+');camera.lookAt(0,2.8,0)')
    }
    await snap(name+'-detail','angle=0;setNear(true);focusY=4.5;resize()')
    await snap(name+'-branch','focusY=2.3;resize()')
    await draw('setNear(false)')
   }
   await draw('$("spread").click()')
   if(video)await record(80)
   else await draw('for(let k=0;k<63;k++)step()')
   await snap('spread')
   await draw('$("spread").click();for(let k=0;k<28;k++)step()')
   await snap('mix','$("look1").click();$("art-layer").value="metal";$("art-layer").onchange();$("art-kind").value="velvet";$("art-kind").onchange();$("art-color").value="#830720";$("art-color").onchange()')
   await snap('UI','$("edit").click()')
   await p.setViewportSize({width:390,height:844})
   await snap('mobileUI','resize()')
   await snap('mobile','$("done").click();$("look0").click()')
  }
  await p.close()
 }
 fs.copyFileSync(path.join(__dirname,"../tools/gallery.html"),out+"gallery.html")
 const gallery=await b.newPage({offline:true,viewport:{width:1580,height:1080},deviceScaleFactor:1.5})
 await gallery.goto(pathToFileURL(out+'gallery.html').href)
 await gallery.locator('#trees').screenshot({path:out+'preview.jpg',quality:96})
 await gallery.close()
 assert.deepEqual(errors,[])
 if(video)require('node:child_process').execFileSync(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i',dir+'/%04d.jpg','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'turntable.mp4'])
 fs.rmSync(dir,{recursive:true})
 }finally{await b.close()}
})()
