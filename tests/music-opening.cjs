const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const tick = () => new Promise(setImmediate)

async function check(mode) {
  const nodes = new Map()
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, {
      value:45, querySelector:node, setAttribute(){}, focus(){},
      classList:{add(){}}, showModal(){}, close(){}, remove(){}
    })
    return nodes.get(id)
  }
  const gate = node('dialog')
  gate.firstElementChild = node('start')
  gate.lastElementChild = node('mute')
  let attempts = 0, opened = 0, audio
  const context = {
    document:{createElement:node, getElementById:node, body:{append(){}}, addEventListener(){}},
    Audio:class {
      constructor(){audio=this;this.paused=true}
      pause(){this.paused=true}
      async play(){
        attempts++
        if (mode!=='auto' && attempts===1) throw new DOMException('blocked','NotAllowedError')
        this.paused=false
      }
    },
    URL:{createObjectURL:()=> 'test'}, treeCopy:{}, copyText:t=>t, receiving:()=>false,
    opening:{play(){assert.equal(audio.paused,mode==='mute');opened++}},
    startHands(){assert.equal(opened,1)}, setTimeout,clearTimeout
  }
  context.window=context
  vm.createContext(context)
  vm.runInContext(fs.readFileSync('src/music.js','utf8'),context)
  const studio=fs.readFileSync('src/studio.js','utf8')
  vm.runInContext(studio.slice(studio.indexOf(' async function startExperience'),studio.indexOf(' if(keepsake){\n')),context)
  context.restoreMusic({name:'test'},45)
  const ready=context.startExperience()
  await tick()
  if(mode!=='auto'){
    assert.equal(opened,0)
    node(mode).onclick()
  }
  await tick()
  assert.equal(opened,1)
  await ready
  assert.equal(attempts,mode==='start'?2:1)
  console.log(mode,'passed')
}
Promise.all(['auto','start','mute'].map(check)).catch(e=>{console.error(e);process.exitCode=1})
