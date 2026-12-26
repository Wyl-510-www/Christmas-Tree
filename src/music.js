'use strict';
(() => {
  const trigger = document.getElementById('music')
  const panel = document.createElement('section')
  panel.id = 'musicPanel'
  panel.hidden = true
  panel.setAttribute('aria-label','背景音乐')
  panel.innerHTML = `
    
    <div><strong id="trackName">星落窗前 · 八音盒</strong><button id="musicClose" aria-label="关闭音乐面板">×</button></div>
    <label>音量<input id="musicVolume" type="range" min="0" max="100" value="45"></label>
    <div><button id="musicPlay" aria-pressed="false">播放</button><button id="musicImport">本地音乐</button><button id="musicDefault" disabled>用原曲</button></div>
    <input id="musicFile" type="file" accept="audio/*" hidden>
    <output id="musicStatus">循环播放 · 音乐随作品保存</output>`
  document.body.append(panel)
  const get = name => panel.querySelector('#music'+name)
  const play = get('Play'), volume = get('Volume'), file = get('File'), status = get('Status')
  const description=()=>receiving()?copyText('循环播放'):copyText('循环播放 · 音乐随作品保存')
  let previewVolume
  window.syncMusicMode=()=>{
    status.textContent=description()
    if(receiving())previewVolume=volume.value
    else if(previewVolume!==undefined){
      volume.value=previewVolume
      previewVolume=undefined
      setVolume()
    }
  }
  const original = panel.querySelector('strong').textContent
  const audio = new Audio()
  audio.loop = true
  let url, context, gain, revision = 0

  // Only unlock accents during the listener's explicit play gesture.
  let bells
  window.chime=kind=>{
    if(audio.paused||bells?.state!=='running'||!Number(volume.value))return
    const notes=[[784,988,1175],[523,784,1047,1568],[659,988,1319]][kind]
    notes.forEach((hz,i)=>{
      const start=bells.currentTime+i*.079
      const tone=bells.createOscillator(),level=bells.createGain()
      tone.frequency.value=hz
      level.gain.setValueAtTime(0,start)
      level.gain.linearRampToValueAtTime(.00057*Number(volume.value),start+.012)
      level.gain.exponentialRampToValueAtTime(.00001,start+1.16)
      tone.connect(level).connect(bells.destination)
      tone.start(start);tone.stop(start+1.17)
    })
  }

  // Original 8-bar waltz. Wrap the decays into the next phrase for a smooth loop.
  function musicBox(){
    const rate = 22050, step = rate*.4, length = step*48
    const samples = new Float32Array(length)
    const bars = [
      [48,55,64,76,0,79,81,0,79], [47,55,62,74,0,0,71,72,74],
      [45,52,60,76,0,72,0,69,72], [41,48,57,77,0,76,74,0,0],
      [43,52,60,72,76,79,84,0,83], [45,52,60,81,0,76,0,72,76],
      [50,57,65,77,0,81,79,0,74], [43,50,59,71,0,74,0,79,0]
    ]
    function bell(start,note,strength){
      const phase = Math.PI*2*440*2**((note-69)/12)/rate
      for(let j=0;j<rate*2;j++){
        const t=j/rate, a=j*phase, decay=Math.exp(-3.2*t)
        samples[(start+j)%length]+=strength*Math.min(1,140*t)*decay*
          (Math.sin(a)+.25*Math.sin(2.004*a)*decay+.12*Math.sin(4.13*a)*decay*decay)
      }
    }
    bars.forEach((bar,i)=>bar.forEach((note,k)=>{
      if(note) bell((6*i+(k<3?k*2:k-3))*step,note,k<3?.135:.235)
    }))
    const buffer=new ArrayBuffer(44+2*length), data=new DataView(buffer)
    for(const [offset,word] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
      for(let i=0;i<word.length;i++) data.setUint8(offset+i,word.charCodeAt(i))
    for(const [offset,value] of [[4,buffer.byteLength-8],[16,16],[24,rate],[28,2*rate],[40,length*2]])
      data.setUint32(offset,value,true)
    for(const [offset,value] of [[20,1],[22,1],[32,2],[34,16]]) data.setUint16(offset,value,true)
    samples.forEach((v,i)=>data.setInt16(44+2*i,Math.round(v*32767),true))
    return new Blob([buffer],{type:'audio/wav'})
  }

  function setPlaying(value){
    play.textContent=value?copyText('暂停'):copyText('播放')
    play.setAttribute('aria-pressed',String(value))
    trigger.textContent=value?copyText('♫ 音乐'):copyText('音乐')
  }
  function choose(track){
    revision++
    audio.pause()
    setPlaying(false)
    if(url) URL.revokeObjectURL(url)
    url=URL.createObjectURL(track || musicBox())
    audio.src=url
    panel.querySelector('strong').textContent=treeCopy.trackTitle??(track?track.name:original)
    get('Default').disabled=!track
    status.textContent=description()
  }
  function setVolume(){
    const v=Number(volume.value)/100
    if(gain) gain.gain.value=v
    else audio.volume=v
  }
  volume.oninput=setVolume
  audio.onpause=()=>{if(audio.paused)setPlaying(false)}
  audio.onerror=()=>{
    if(!audio.error)return
    setPlaying(false)
    status.textContent=receiving()?'无法读取音乐。':'无法读取音乐，请换一首或使用原曲。'
  }
  // Keep the opening clock stopped until play() resolves, including on touch devices.
  window.startMusic=()=>new Promise(resolve=>{
    const gate=document.createElement('dialog')
    gate.id='musicGate'
    gate.innerHTML='<button type="button">✧　轻触开启圣诞夜</button><p role="status">音乐将随开场一起响起</p><button type="button">静音进入</button>'
    const enter=gate.firstElementChild, mute=gate.lastElementChild
    const hint=gate.querySelector('p')
    document.body.append(gate)
    gate.showModal()
    let finished=false
    function finish(silent){
      if(finished)return
      finished=true
      clearTimeout(timer)
      if(silent){
        revision++
        audio.pause()
        setPlaying(false)
      }
      gate.close()
      gate.remove()
      resolve()
    }
    function prompt(){
      if(finished)return
      gate.classList.add('ready')
      enter.disabled=false
      enter.focus()
    }
    async function attempt(automatic){
      enter.disabled=true
      if(await start(automatic))return finish(false)
      if(!automatic)hint.textContent='音乐暂时无法播放，请重试或静音进入'
      prompt()
    }
    enter.onclick=()=>attempt(false)
    mute.onclick=()=>finish(true)
    gate.oncancel=e=>{e.preventDefault();finish(true)}
    const timer=setTimeout(prompt,1200)
    attempt(true)
  })
  play.onclick=()=>{
    if(audio.paused)return start(false)
    revision++
    audio.pause()
    setPlaying(false)
  }
  async function start(automatic){
    if(!url) choose()
    const request=++revision
    try{
      setVolume()
      if(!gain && audio.volume!==Number(volume.value)/100){
        try{
          context=new AudioContext()
          const node=context.createGain()
          node.connect(context.destination)
          context.createMediaElementSource(audio).connect(node)
          gain=node
          setVolume()
        }catch{
          volume.disabled=true
        }
      }
      try{
        bells??=context||new AudioContext()
        bells.resume().catch(()=>{})
      }catch{}
      await Promise.all([context?.resume(),audio.play()])
      if(request!==revision||audio.paused)return
      setPlaying(true)
      status.textContent=volume.disabled?'请使用设备音量键调节音量。':description()
      return true
    }catch(error){
      if(request!==revision)return
      audio.pause()
      setPlaying(false)
      if(automatic && error.name==='NotAllowedError'){
        status.textContent='轻触页面即可播放音乐'
        return
      }
      status.textContent=receiving()?'无法播放，请重试。':'无法播放，请重试或选择其他音乐。'
    }
  }
  get('Import').onclick=()=>file.click()
  file.onchange=async()=>{
    const track=file.files[0]
    file.value=''
    if(track){
      if(track.size>20*1024*1024){status.textContent='请选择 20 MB 以内的音乐';return}
      const id=++revision
      status.textContent='正在检查音乐…'
      try{await window.checkMusic(track)}
      catch{if(id===revision)status.textContent='无法读取音乐，已保留原曲。';return}
      if(revision!==id)return
      choose(track)
      window.trackFile=track
      window.saveTree?.()
    }
  }
  get('Default').onclick=()=>{choose();window.trackFile=null;window.saveTree?.()}
  volume.onchange=()=>{if(!receiving())window.saveTree?.()}
  window.restoreMusic=(track,level)=>{
    window.trackFile=track
    if(track||url)choose(track)
    volume.value=level
    setVolume()
  }

  trigger.setAttribute('aria-controls',panel.id)
  trigger.setAttribute('aria-expanded','false')
  window.closeMusic=()=>{
    panel.hidden=true
    trigger.setAttribute('aria-expanded','false')
  }
  trigger.onclick=()=>{
    if(!panel.hidden)return window.closeMusic()
    panel.hidden=false
    trigger.setAttribute('aria-expanded','true')
    play.focus()
  }
  get('Close').onclick=()=>{window.closeMusic();trigger.focus()}
  document.addEventListener('pointerdown',e=>{
    if(!panel.contains(e.target)&&!trigger.contains(e.target))window.closeMusic()
  })
  document.addEventListener('keydown',e=>{
    if(!panel.hidden&&e.key==='Escape'){
      e.stopImmediatePropagation()
      get('Close').click()
    }
  },true)
})()
