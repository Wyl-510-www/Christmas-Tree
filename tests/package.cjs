'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const context = {Blob, File, TextEncoder, crypto}
const workPackage = vm.runInNewContext(fs.readFileSync('src/work-package.js','utf8') + '\nworkPackage', context)
const {pack, unpack} = workPackage({
  check: assert.ok, MB: 1024 ** 2,
  validateAudio: () => assert.fail('Unexpected audio in sample')
})

async function verify() {
  for (const name of ['A','B','C','candy']) {
    const bytes = fs.readFileSync('examples/'+name+'.tree')
    const state = await unpack(new Blob([bytes]))
    const output = await pack(state)
    assert.deepEqual(Buffer.from(await output.arrayBuffer()), bytes, name)
    bytes[5] ^= 1
    await assert.rejects(unpack(new Blob([bytes])), /文件损坏/)
  }
  console.log('All four samples round-trip and reject damaged data')
}
verify().catch(error => { console.error(error); process.exitCode = 1 })
