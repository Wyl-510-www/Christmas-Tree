// Local review of the packed sample with the exact timeline used by film.cjs.
// Press KeyJ to advance. A separate contact sheet form accepts JPEG frames.
const fs=require('node:fs'),http=require('node:http')
const film=fs.readFileSync('tests/film.cjs','utf8')
const clock=film.slice(film.indexOf('function installClock'),film.indexOf('async function film'))
const seq=film.slice(film.indexOf('await sequence(null'),film.indexOf('if(frames<limit)assert'))
const html=fs.readFileSync('收礼示例.html','utf8').replace('<title>',()=>'<script>'+clock+';installClock()</script><title>')+`
<script>
let panels=[],busy=false,number=0
async function sequence(id,duration,stills={},skip=false){
 if(location.search==='?film'&&!skip){
  for(let at=100;at<=duration;at+=100){
   panels.push([at===100?id:null,100,String(++number).padStart(3,'0')+'-'+(stills[at]||'分镜')])
  }
  return
 }
 let prev=0
 for(const [at,name] of Object.entries(stills)){
  panels.push([id,+at-prev,name])
  prev=+at;id=null
 }
 panels.push([id,duration-prev,null])
}
async function step(){
 if(busy)return
 busy=true
 document.title='渲染中'
 try{
  while(panels.length){
   let [id,duration,label]=panels.shift()
   while(duration>0){
    await captureFrame({id,step:Math.min(duration,100)})
    id=null;duration-=100
   }
   if(label){document.title=label;return}
  }
 }catch(e){document.title='错误 '+e.message}
 finally{busy=false}
}
addEventListener('keydown',e=>{if(e.code==='KeyJ'){e.preventDefault();step()}})
addEventListener('load',async()=>{
 ${seq}
 const ready=setInterval(()=>{if(!$('edit').disabled){clearInterval(ready);step()}},100)
})
</script>`
const folder='docs/17_cinema/stills'
fs.mkdirSync(folder,{recursive:true})
const frames=fs.mkdtempSync(require('node:os').tmpdir()+'/film-')
console.log(frames)
const origin='http://127.0.0.1:46858'
http.createServer((req,res)=>{
 if(req.headers.host!==origin.slice(7)){res.writeHead(403);return res.end()}
 res.setHeader('Content-Type','text/html;charset=utf-8')
 if(req.method==='GET'&&['/','/?film'].includes(req.url))return res.end(html)
 if(req.method==='GET'&&req.url==='/proof')return res.end(`<label>分镜 JPEG 数据<textarea></textarea></label><output></output>
 <script>document.querySelector('textarea').oninput=async function(){
 const msg=await fetch('/frame',{method:'POST',body:this.value})
 document.querySelector('output').textContent=await msg.text();this.value=''
 }</script>`)
 if(req.method==='POST'&&req.url==='/frame'&&req.headers.origin===origin&&Number(req.headers['content-length'])<3000000){
  let s='';req.on('data',c=>s+=c);req.on('end',()=>{
   let [id,data]=s.split(':')
   if(!/^[0-9]{2,3}$/.test(id)||!data?.startsWith('/9j/'))return res.end('无效')
   fs.writeFileSync((id.length===3?frames:folder)+'/'+id+'.jpg',Buffer.from(data,'base64'));res.end('已存 '+id)
  });return
 }
 res.writeHead(404);res.end()
}).listen(46858,'127.0.0.1')
