const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const nodes=new Map()
function element(name){
 return {textContent:name,childNodes:[{textContent:name}],dataset:{},tagName:name.toUpperCase(),
  append(...children){for(const child of children)child.parentNode=this},
  parentNode:{addEventListener(){}},after(){},querySelector:$}
}
function $(id){
 if(!nodes.has(id))nodes.set(id,element(id))
 return nodes.get(id)
}
$('words').children=[{},{},{}]
$('giftMode').value='ring'
const ctx=vm.createContext({$,save(){},document:{createElement:element,querySelector:s=>$(s.slice(1))}})
const run=s=>vm.runInContext(s,ctx)
run(fs.readFileSync('src/copy.js','utf8'))
const studio=fs.readFileSync('src/studio.js','utf8')
run(studio.slice(studio.indexOf(' const fields='),studio.indexOf(' const config=')))
function select(value){
 $('giftMode').value=value
 $('giftMode').onchange()
}
$('message').value='私密情书'
select('friend')
assert.equal($('think').hidden,true)
assert.equal($('accept').textContent,'收下祝福')
assert.equal($('caption').value,'一张圣诞许愿卡')
$('message').value='周末一起爬山吧'
const exported=run('textState()')
assert.equal(exported.giftMode,'friend')
assert(!JSON.stringify(exported).includes('私密情书'))
assert(run('editor.valid(textState().copy)'))
select('ring')
assert.equal($('message').value,'私密情书')
assert.equal($('think').hidden,false)
select('friend')
assert.equal($('message').value,'周末一起爬山吧')
run('setText({})')
assert(!run('friendGift()'))
ctx.imported=exported
run('setText(imported)')
assert(run('friendGift()'))
assert(!/男朋友|男孩|戒指/.test(['introLine','memoryLine span+span','letter h2','signed b','accept'].map(id=>$(id).textContent).join()))
console.log('Friend and ring copy, switching, export isolation and legacy defaults passed')
