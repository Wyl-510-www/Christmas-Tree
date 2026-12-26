'use strict'
// Read-only preview. No directory listing, user works or network-facing bind.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',cjs:'text/javascript; charset=utf-8',wasm:'application/wasm',task:'application/octet-stream'}
function resource(url){
 let name
 try{name=decodeURIComponent(url.split('?')[0].slice(1))||'index.html'}catch{return}
 if(!/^(?:(?:index|收礼示例|暮紫星河|织物工坊|atelier)\.html|src\/[\w-]+\.(?:js|css)|vendor\/(?:three\.js|hands\/(?:vision_bundle\.cjs|hand\.task|wasm\/vision_wasm_internal\.(?:js|wasm))))$/.test(name))return
 const file=path.join(root,name)
 if(!fs.existsSync(file)||fs.realpathSync(file)!==file)return
 return {file,type:types[name.split('.').pop()]}
}
function preview(port=46854){
 const server=http.createServer((req,res)=>{
  const fail=code=>{res.writeHead(code);res.end()}
  if(req.headers.host!=='127.0.0.1:'+server.address().port)return fail(403)
  if(!['HEAD','GET'].includes(req.method))return fail(405)
  if(req.url==='/favicon.ico')return fail(204)
  const entry=resource(req.url)
  if(!entry)return fail(404)
  res.writeHead(200,{'Content-Type':entry.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'})
  if(req.method==='HEAD')return res.end()
  fs.createReadStream(entry.file).on('error',()=>res.destroy()).pipe(res)
 })
 return new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',()=>{
  resolve({server,url:'http://127.0.0.1:'+server.address().port+'/'})
 }))
}
module.exports={preview,resource}
if(require.main===module)preview().then(async({url,server})=>{
 console.log('预览地址',url,'\n按 Control+C 停止。')
 const result=await fetch(url)
 if(!result.ok||!(await result.text()).includes('id="view"')){server.close();throw Error('预览页自检失败')}
 console.log('本机预览服务正常。')
 try{
  const {chromium}=require('playwright-core')
  const browser=await chromium.launch({channel:'chrome'})
  try{
   const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   await page.waitForFunction(()=>typeof storyFrame==='function'&&!$('edit').disabled&&renderer.info.render.calls>0,null,{timeout:15000})
   if(errors.length)throw Error(errors.join('\n'))
   const folder=path.join(root,'docs','17_cinema','preview')
   fs.mkdirSync(folder,{recursive:true})
   await page.screenshot({path:path.join(folder,'tree.png')})
   console.log('Chrome',browser.version(),'WebGL 2 已出图。')
  }finally{await browser.close()}
 }catch(e){console.warn('浏览器自检未完成，预览服务仍可使用。',e.message.split('\n')[0])}
}).catch(e=>{
 console.error(e.code==='EADDRINUSE'?'46854 端口已占用，请先关闭之前的预览服务。':e.code==='EPERM'?'当前环境不允许监听回环地址。请在 Mac 终端运行项目中的「本机预览.command」。':e.message)
 process.exitCode=1
})
