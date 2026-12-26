const fs = require('node:fs')
const {spawnSync} = require('node:child_process')
const {join} = require('node:path')
process.chdir(join(__dirname, '..'))
const run = (args,cwd) => {
  const result = spawnSync(process.execPath,args,{cwd,stdio:'inherit'})
  if(result.error) throw result.error
  return result.status === 0
}
if(!run(['pack.cjs'],process.cwd())) process.exit(1)
const tmp = fs.mkdtempSync(join(require('node:os').tmpdir(),'candy-'))
console.log('测试输出',tmp)
for(const path of ['index.html','src','vendor','examples','织物工坊.html','暮紫星河.html','收礼示例.html']) {
  fs.symlinkSync(join(process.cwd(),path),join(tmp,path))
}
fs.mkdirSync(join(tmp,'docs/07_首版验收'),{recursive:true})
const selected = process.argv.slice(2)
const suites = selected.length ? selected : ['canopy','satellites','work-embedding','friend','music-opening','package','heart-layout','jewel-projection','hands','receipt','pacing','atelier','candy','finery','starlight','orbit','opening','rotation','scene','story','media','studio','release','delivery','minute']
for(const name of suites){
  console.log('Running',name)
  const args=[join(__dirname,name+'.cjs')]
  if(name==='studio' && process.env.TEST_EDGE==='1')args.push('--edge')
  if(name==='opening')args.push('收礼示例.html')
  if(!run(args,tmp)){
    console.error('FAILED',name)
    process.exitCode=1
  }else console.log('PASS',name)
}
