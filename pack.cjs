const fs = require('node:fs')
const {createHash} = require('node:crypto')
process.chdir(__dirname)
const read = path => fs.readFileSync(path, 'utf8')
const sample = fs.readFileSync('examples/candy.tree')
const digest = createHash('sha256').update(sample.subarray(0,-32)).digest()
if (!digest.equals(sample.subarray(-32))) throw Error('示例作品校验失败')

const slot = '<script id="keepsake" type="application/octet-stream">'
const inline = path => read(path)
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_,path) => '<style>'+read(path)+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_,path) =>
    '<script>\n'+read(path).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  + '\n<!-- Three.js r188\n'+read('vendor/LICENSE')+'-->\n'
// Embed only in the tree pages. The worker decodes these assets on opt-in.
const assets=['vision_bundle.cjs','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm','hand.task']
const payload=assets.map(path=>fs.readFileSync('vendor/hands/'+path).toString('base64'))
const html=inline('index.html').replace('id="handAssets">',()=> 'id="handAssets">'+JSON.stringify(payload))
 .replace('<script type="application/json" id="handAssets">',tag=>'<script type="text/plain">MediaPipe Tasks Vision 0.10.21 and Hand Landmarker v1, Google\n'+read('vendor/hands/LICENSE')+'</script>'+tag)
const viewer=inline('atelier.html')
if (/<script src=/.test(viewer)) throw Error('原型打包失败')
fs.writeFileSync('织物工坊.html',viewer)
if (!html.includes(slot+'</script>') || /<script src=|<link rel="stylesheet"/.test(html)) {
  throw Error('离线模板不完整')
}
// Keep the historical pathname so existing IndexedDB drafts remain accessible.
const files = ['暮紫星河.html','收礼示例.html']
fs.writeFileSync(files[0], html)
fs.writeFileSync(files[1], html.replace(slot, slot + sample.toString('base64')))
