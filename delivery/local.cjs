'use strict'
// Loopback-only rehearsal. No network publication or external storage.
const http=require('node:http')
const {randomBytes,timingSafeEqual}=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const token=()=>randomBytes(24).toString('base64url')
const page=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>童话糖果 · 收礼</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;color:#78334f;background:radial-gradient(ellipse at 50% 110%,#fff4f8,#ffd9e4 40%,#d5e9ed 85%);font:16px system-ui}
form{width:min(88vw,360px);text-align:center;padding:42px 25px;border:1px solid #ffffffaa;border-radius:28px;background:#fff6fadd}
h1{font:32px 'Songti SC',serif;letter-spacing:.14em}small{letter-spacing:.3em;color:#984568}
input,button{display:block;width:100%;border-radius:16px;padding:14px;font:inherit;border:1px solid #d98aa877}
input{margin:28px 0 12px;background:#ffffff;color:#78334f}button{background:#ffb3c7;cursor:pointer;color:#702545}
</style><form method="post"><small>✦　DECEMBER　✦</small><h1>童话糖果</h1>
<input type="password" name="code" placeholder="输入收礼口令" aria-label="收礼口令" required maxlength="80" autocomplete="off"><button>打开礼物</button>
</form></html>`
async function rehearsal(now=Date.now){
 const works=new Map(),sessions=new Map()
 let origin
 function active(work){return work && !work.revoked && work.expires>now()}
 function purge(){
  for(const [id,s] of sessions)if(s.until<=now()||!active(works.get(s.work)))sessions.delete(id)
  for(const [id,w] of works)if(w.expires<=now())works.delete(id)
 }
 const server=http.createServer(async(req,res)=>{
  const end=(code,text='')=>{
   res.writeHead(code);res.end(text)
  }
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Referrer-Policy','same-origin')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Content-Security-Policy',"default-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; media-src blob:")
  if('http://'+req.headers.host!==origin)return end(403)
  purge()
  const match=/^\/gift\/([A-Za-z0-9_-]{32})(\/view)?$/.exec(req.url)
  if(!match)return end(404)
  const [,id,viewer]=match
  const work=works.get(id)
  if(!active(work))return end(404,'礼物不可用')
  if(viewer){
   if(req.method!=='GET')return end(405)
   const ticket=/(?:^|; *)treeSession=([\w-]{32})(?:;|$)/.exec(req.headers.cookie||'')?.[1]
   const session=sessions.get(ticket)
   if(!session||session.work!==id)return end(403,'请重新输入收礼口令')
   return end(200,work.html)
  }
  if(req.method==='GET')return end(200,page)
  if(req.method!=='POST')return end(405)
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/x-www-form-urlencoded')return end(403)
  const size=Number(req.headers['content-length'])
  if(!Number.isInteger(size)||size<1||size>512)return end(413)
  let text=''
  try{for await(const chunk of req)text+=chunk.toString()}catch{return end(400)}
  if(!active(works.get(id)))return end(404)
  work.attempts=work.attempts.filter(t=>now()-t<60000)
  if(work.attempts.length>=5)return end(429,'尝试次数过多，请稍后再试')
  const code=Buffer.from(new URLSearchParams(text).get('code')||'')
  if(code.length!==work.code.length||!timingSafeEqual(code,work.code)){
   work.attempts.push(now())
   return end(403,'口令不正确，请返回重试')
  }
  const ticket=token()
  sessions.set(ticket,{work:id,until:Math.min(work.expires,now()+300000)})
  res.setHeader('Set-Cookie','treeSession='+ticket+'; HttpOnly; SameSite=Strict; Max-Age=300; Path=/gift/'+id)
  res.setHeader('Location','/gift/'+id+'/view')
  end(303)
 })
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
 origin='http://127.0.0.1:'+server.address().port
 const timer=setInterval(purge,10000)
 timer.unref()
 return {
  issue(ttl=600000){
   purge()
   if(!Number.isSafeInteger(ttl)||ttl<1||ttl>3600000||works.size>=10)throw Error('超出本地演练限制')
   const html=fs.readFileSync(path.join(__dirname,'../收礼示例.html'))
   const id=token(),code=randomBytes(9).toString('base64url')
   works.set(id,{code:Buffer.from(code),html,expires:now()+ttl,attempts:[]})
   return {url:origin+'/gift/'+id,code,
    revoke(){const w=works.get(id);if(w)w.revoked=true;purge()},
    remove(){works.delete(id);purge()}}
  },
  counts(){purge();return [works.size,sessions.size]},
  stop(){clearInterval(timer);works.clear();sessions.clear();server.closeAllConnections();server.close()}
 }
}
module.exports={rehearsal}
if(require.main===module)rehearsal().then(service=>{
 const work=service.issue()
 console.log('本机演练，十分钟内有效。\n'+work.url+'\n口令 '+work.code+'\n输入 revoke 撤回，delete 删除，quit 关闭。')
 require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
  if(line==='revoke'){work.revoke();console.log('已撤回')}
  if(line==='delete'){work.remove();console.log('已删除')}
  if(line==='quit')process.exit()
 }).on('close',()=>service.stop())
})
