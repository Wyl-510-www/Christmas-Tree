'use strict';
(() => {
 const keepsake=$('keepsake').textContent.trim()
 const studio=document.createElement('section')
 studio.id='studio'
 studio.hidden=true
 studio.setAttribute('aria-label','制作圣诞树')
 studio.innerHTML=`
 <div class="row"><strong>制作圣诞树</strong><button id="done">收起</button><button id="preview" class="accent">预览收礼</button></div>
 <div id="tabs" class="row"><button>装扮</button><button>照片</button><button>祝福</button><button>作品</button></div>
 <output id="saveState" role="status">修改后自动保存在此浏览器</output>
 <section>
 <div class="row" id="collections"><button id="look0">A 绯红夜曲</button><button id="look1">B 月光冰晶</button><button id="look2">C 玫瑰星愿</button></div>
 <div id="woven"></div>
 <label>背景<select id="backdrop"><option value="nocturne">烛光冬夜</option><option value="moon">月下雪山</option><option value="rose">玫瑰暮色</option><option value="candy">糖果星空</option><option value="stars">深蓝星空</option><option value="dusk">暮紫山景</option></select></label>
 <label>树顶<select id="crown"><option>金色五角星</option><option>冰晶雪花</option><option>弦月伴星</option><option>极光八芒星</option><option>玫瑰心钻</option><option>手工蝴蝶结</option></select></label>
 <label>丝带<select id="silk"><option>糖果丝绒</option><option>香槟金缎</option><option>薄荷拐杖糖</option><option>星河紫缎</option><option>冰湖珍珠</option></select></label>
 <label>挂饰<select id="bauble"><option>糖果彩球</option><option>金色棱纹球</option><option>糖果派对</option><option>圣诞童话</option><option>冰晶之心</option><option selected>缤纷混搭</option></select></label>
 <label>灯串亮度<input type="range" id="light" min="10" max="150" value="100"></label>
 <div class="row"><button id="dress">一键装扮</button><button id="layout">恢复挂点</button><button id="revert">撤销</button><button id="redo">重做</button><button id="classic">童话糖果</button></div>
 <p>轻点特色挂饰看动效，拖动正面挂饰可换位置。点「一键装扮」轮换搭配。</p></section>
 <section hidden>
 <div class="row"><button id="pick" class="accent">添加照片</button><button id="empty">清空</button><button id="samples">示例图</button></div>
 <input id="files" hidden type="file" multiple accept="image/jpeg,image/png,image/webp">
 <p id="count"></p><div id="thumbs"></div>
 <div id="crop"><label>日期或地点<input id="photoDate" maxlength="40"></label><label>照片回忆<textarea id="photoMemo" rows="3" maxlength="180"></textarea></label><img id="cropPreview" alt="相框预览">
 <div class="row"><button id="earlier">前移</button><button id="later">后移</button><button id="remove">移除</button></div>
 <details id="mount"><summary>调整照片挂点</summary><label>绕树位置<input type="range" id="azimuth" min="-180" max="180"></label>
 <label>悬挂高度<input type="range" id="elevation" min="100" max="490"></label></details>
 <div id="sliders"><label>放大<input id="magnify" type="range" min="100" max="300"></label>
 <label>水平位置<input id="panX" type="range" min="0" max="100"></label>
 <label>垂直位置<input id="panY" type="range" min="0" max="100"></label></div></div>
 <p>首次添加会替换示例。最多 12 张，每张不超过 16 MB。保留长边不超过 1280 像素的副本，请自行留存原图。</p></section>
 <section hidden>
 <label>送给谁<select id="giftMode"><option value="ring">送恋人 · 戒指</option><option value="friend">送朋友 · 祝福卡（无戒指）</option></select></label>
 <p>两种文案分开保存。照片、照片回忆和音乐共用，送出前请检查。</p>
 <div id="copyTop"></div><label>称呼<input id="toName" maxlength="36"></label>
 <label>祝福正文<textarea id="message" rows="6" maxlength="3000"></textarea></label>
 <label>署名<input id="fromName" maxlength="40"></label>
 <label>礼物卡标题<input id="caption" maxlength="12"></label>
 <label>卡片内容<textarea id="note" rows="3" maxlength="320"></textarea></label>
 <div id="copyMore"></div><p>收起后点「音乐」可选择本地曲目。默认播放，若浏览器限制自动播放，请轻触页面。</p></section>
 <section hidden><p>草稿保存在当前浏览器。清理浏览数据、切换浏览器或移动文件后可能无法恢复。建议导出备份。</p>
 <p>作品包包含照片副本、文字和所选音乐，未加密。请谨慎分享。导入会替换当前作品，请先导出备份。</p>
 <div class="row"><button id="exportTree" class="accent">导出作品包</button><button id="importTree">导入作品包</button></div>
 <div class="row"><button id="sendFile">生成离线收礼页</button></div>
 <p>收礼页可单独打开，同样包含未加密的作品素材。送出后无法撤回。请确认拥有分享权利。</p>
 <input id="packageFile" type="file" hidden accept=".tree">
 <div class="row"><button id="deleteDraft">删除本机草稿</button></div></section>`
 document.body.append(studio)
 const status=text=>$('saveState').textContent=text
 const tabs=Array.from($('tabs').children)
 tabs.forEach((tab,i)=>tab.onclick=()=>{
  tabs.forEach((t,j)=>t.setAttribute('aria-selected',i===j))
  studio.querySelectorAll('section').forEach((s,j)=>s.hidden=i!==j)
  studio.scrollTop=0
 })
 tabs[0].click()
 $('edit').onclick=()=>{
  finish(true)
  $('options').hidden=true
  $('more').setAttribute('aria-expanded','false')
  document.body.classList.remove('previewing')
  $('edit').textContent='制作'
  syncMusicMode()
  tip.textContent=hint()
  closeMusic()
  studio.hidden=false
  $('done').focus()
 }
 $('done').onclick=()=>{studio.hidden=true;$('edit').focus()}
 $('preview').onclick=()=>{
  $('done').click()
  document.body.classList.add('previewing')
  $('edit').textContent='返回制作'
  syncMusicMode()
  tip.textContent=hint()
  $('reset').click()
  opening.play(()=>$('spread').click())
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!studio.hidden){e.stopImmediatePropagation();$('done').click()}
 },true)
 // Close the workbench when the viewer is entered via the bottom toolbar.
 $('spread').addEventListener('click',()=>studio.hidden=true)
 const fields=['toName','message','fromName','caption','note']
 const textNodes=[...$('words').children,$('card').querySelector('h2'),$('card').querySelector('p')]

 const legacy=['亲爱的你，','还记得那晚的雪吗？\n我们沿着路灯走了好久，\n谁也没提要回家。\n\n愿以后的冬天，\n我们还是能把路走得那么慢。','一直想念你的我','给你的一张车票','下一场雪，换我去见你。\n记得给我留一条围巾。']
 const defaults=['致我的男朋友','其实和你在一起之后，\n我开始期待很多很平常的事情。\n一起吃饭、散步、出去玩，\n还有一起过各种奇奇怪怪的节日。\n\n偶尔也会想，\n要是以后每年都能这样，好像也挺不错的。\n\n至于今年的圣诞礼物，\n本来想送你一个超级可爱的东西，\n但是快递员说活人不能寄。\n\n所以，给你准备了别的。','带了一点点我的小私心。','看上了一枚戒指，','觉得你戴着应该很好看。\n\n当然，也有一点点私心。\n\n希望你偶尔低头看见它的时候，\n能顺便想起我。\n\n不用太频繁，\n一天八百次就行。']
 function write(words){
  fields.forEach((id,i)=>{textNodes[i].textContent=$(id).value=words[i]})
 }
 write(defaults)
 fields.forEach((id,i)=>$(id).oninput=()=>{textNodes[i].textContent=$(id).value;save()})
 const editor=copyEditor(save)
 const sample=document.createElement('output')
 sample.id='copyPreview'
 $('copyTop').after(sample)
 function previewField(input){
  if(!input.matches('textarea,input:not([type=file])'))return
  sample.textContent=input.value||input.placeholder
  input.closest('label').after(sample)
 }
 $('copyTop').parentNode.addEventListener('focusin',e=>previewField(e.target))
 $('copyTop').parentNode.addEventListener('input',e=>previewField(e.target))

 const friendWords=['亲爱的朋友，','谢谢你听我讲那些没头没尾的小事，\n也谢谢你把平常的日子过得这么有趣。\n\n明年也一起吃好吃的，去没去过的地方吧。','来自一起攒回忆的我','一张圣诞许愿卡','愿你忙的时候有人搭把手，\n闲的时候有人陪你散步。\n\n还有，愿你惦记了很久的那件事，\n新的一年有个好消息。']
 const modeField=$('giftMode')
 let currentMode='ring',otherText
 const defaultWords=()=>friendGift()?friendWords:defaults
 function setText({giftMode='ring',words,copy={}}){
  currentMode=modeField.value=giftMode
  sample.textContent=''
  write(words??defaultWords())
  editor.apply(copy)
  $('think').hidden=friendGift()
 }
 modeField.onchange=()=>{
  const next=modeField.value
  const previous=textState()
  setText(otherText?.giftMode===next?otherText:{giftMode:next})
  otherText=previous
  save()
 }
 const validMode=m=>m===undefined||m==='ring'||m==='friend'
 const textState=()=>({giftMode:currentMode,words:fields.map(id=>$(id).value),copy:{...treeCopy}})
 const config=()=>({version:1,...textState(),memories:items.map(o=>o.memory||['',''])})
 function validWords(words){
  return Array.isArray(words)&&words.length===fields.length&&words.every((v,i)=>typeof v==='string'&&v.length<=$(fields[i]).maxLength)
 }
 function validMemory(m){
  return Array.isArray(m)&&m.length===2&&m.every((v,i)=>typeof v==='string'&&v.length<=[40,180][i])
 }
 function restoreText(words,copy,memories,giftMode=currentMode){
  if(giftMode!==currentMode)otherText=textState()
  setText({giftMode,words,copy})
  items.forEach((o,i)=>o.memory=memories[i]||['',''])
  showCrop();save()
 }
 $('resetCopy').onclick=()=>{
  if(confirm('恢复全部默认文案并清空照片日期和回忆？照片、音乐和装扮会保留。'))restoreText(defaultWords(),{},[])
 }
 $('exportCopy').onclick=()=>download(new Blob([JSON.stringify(config(),null,2)],{type:'application/json'}),'圣诞文案.json')
 $('importCopy').onclick=()=>$('copyFile').click()
 $('copyFile').onchange=()=>busy(async()=>{
  const file=$('copyFile').files[0];$('copyFile').value=''
  if(!file)return
  check(file.size<=256*1024,'文案文件太大')
  const data=JSON.parse(await file.text())
  check(data?.version===1&&validMode(data.giftMode)&&validWords(data.words)&&editor.valid(data.copy)&&Array.isArray(data.memories)&&data.memories.length<=12&&data.memories.every(validMemory),'文案格式错误，已保留原文')
  if(confirm('替换当前文案？照片回忆按顺序对应，超出当前照片数量的部分会忽略。'))restoreText(data.words,data.copy,data.memories,data.giftMode??'ring')
 })
 const original=balls.map(b=>({geo:b.geometry,mat:b.material}))
 const star=root.getObjectByName('topper')
 const crystal=new T.Group()
 crystal.position.copy(star.position)
 const frost=new T.MeshStandardMaterial({color:0xfff8dc,emissive:0x98bdff,emissiveIntensity:.85})
 const stem=new T.CylinderGeometry(.015,.018,1,6)
 for(let k=0;k<6;k++){
  const arm=new T.Group()
  arm.rotation.z=k*Math.PI/3
  crystal.add(arm)
  for(const side of [-1,0,1]){
   const branch=new T.Mesh(stem,frost)
   branch.position.set(side*.052,side?.233:.167,0)
   branch.scale.y=side?.154:.334
   branch.rotation.z=-side*.8
   arm.add(branch)
  }
 }
 crystal.name="crystal"
 root.add(crystal)
 const styleFields=['crown','silk','bauble']
 const style=()=>styleFields.map(id=>$(id).selectedIndex).concat(+$('light').value)
 const homes=(objects=balls)=>objects.map(b=>b.userData.home.toArray())
 const defaultPoints=homes()
 const place=points=>balls.forEach((b,i)=>b.userData.home.fromArray(points[i]))
 const alternate=balls.map(()=>clonePaint(gold))
 const skies=['nocturne','moon','rose']
 const controls=new Map()
 for(const [name,keys] of [['丝带与蝴蝶结','kind color path width pattern bows layer accent'],['枝叶与挂饰','shape foliage snow ornaments ballFinish ballColor ballSize density'],['光影与细节','lightTone weather paper frames quality motion']]){
  const group=document.createElement('details')
  group.innerHTML='<summary>'+name+'</summary>'
  group.open=!controls.size
  for(const k of keys.split(' ')){
   const label=document.createElement('label'),options=atelier.options[k],range=atelier.limits[k]
   const input=document.createElement(options?'select':'input')
   if(options)for(const [v,t] of Object.entries(options))input.add(new Option(t,v))
   else if(range)Object.assign(input,{type:'range',min:range[0],max:range[1],step:range[2]})
   else input.type='color'
   input.id='art-'+k
   input.onchange=()=>{
    const next={...atelier.state,[k]:range?+input.value:input.value}
    remember();decorate(current,next);save()
   }
   controls.set(k,input)
   label.append(atelier.labels[k],input);group.append(label)
  }
  $('woven').append(group)
 }
 let current
 function decorate(values,design=atelier.state){
  if(!design&&values[0]===5)design=atelier.looks[0]
  const [top,silk,collection,brightness]=values
  finery.set(top,silk)
  const flute=collection===1
  balls.forEach((b,i)=>{
   b.geometry=flute?fluted:original[i].geo
   b.material=flute?alternate[i]:original[i].mat
   if(current?.[2]!==collection)b.userData.sample=null
  })
  charms.set(collection)
  atelier.apply(design,top)
  $('woven').hidden=!design
  for(const id of ['silk','bauble'])$(id).parentNode.hidden=!!design
  $('dress').textContent=design?'下一套':'一键装扮'
  for(let i=0;i<3;i++)$('look'+i).setAttribute('aria-pressed',design?.look===i)
  if(design)for(const [k,input] of controls)input.value=design[k]
  styleFields.forEach((id,i)=>$(id).selectedIndex=values[i])
  $('light').value=brightness
  opening.setBrightness(brightness/100)
  current=values
  renderer.shadowMap.needsUpdate=true
 }
 function preset(i){
  backdrop(skies[i])
  decorate([[5,0,0,86],[3,0,0,77],[2,0,0,82]][i],atelier.looks[i])
 }
 for(let i=0;i<3;i++)$('look'+i).onclick=()=>{remember();preset(i);save()}
 $('classic').onclick=()=>{remember();backdrop('candy');decorate([0,0,5,100],null);save()}
 if(keepsake)decorate(style(),null)
 else preset(0)
 function backdrop(theme){
  $('backdrop').value=theme
  if(theme===skyTheme)return
  skyTheme=theme
  const canvas=$('sky')
  drawSky(canvas,canvas.width,canvas.height)
  horizon.needsUpdate=true
 }
 $('backdrop').onchange=()=>{remember();backdrop($('backdrop').value);save()}
 const redo=[],defaultMounts=homes(slots)
 function hang(points){slots.forEach((p,i)=>p.userData.home.fromArray(points[i]))}
 const capture=()=>({style:current,points:homes(),background:skyTheme,atelier:atelier.state,mounts:homes(slots)})
 function historyButtons(){
  $('undo').disabled=$('revert').disabled=!historyStack.length
  $('redo').disabled=!redo.length
 }
 function remember(){
  historyStack.push(capture());if(historyStack.length>80)historyStack.shift()
  redo.length=0;historyButtons()
 }
 window.recordMove=(ball,old)=>{remember();historyStack.at(-1).points[balls.indexOf(ball)]=old.toArray()}
 function restore(from,to){
  finish(true)
  const step=from.pop();if(!step)return
  to.push(capture());backdrop(step.background);place(step.points);hang(step.mounts)
  decorate(step.style,step.atelier);showCrop();historyButtons();save()
 }
 $('undo').onclick=()=>restore(historyStack,redo)
 $('redo').onclick=()=>restore(redo,historyStack)
 historyButtons()
 for(const id of [...styleFields,'light'])$(id).onchange=()=>{remember();decorate(style());save()}
 $('dress').onclick=()=>{
  remember()
  if(atelier.state){preset((atelier.state.look+1)%3);save();return}
  const looks=[[0,0,5,100],[1,4,4,116],[2,3,3,108],[3,2,2,110],[4,0,5,104],[0,1,1,112]]
  const n=looks.findIndex(look=>look.slice(0,3).every((v,i)=>v===current[i]))
  decorate(looks[(n+1)%looks.length])
  save()
 }
 $('layout').onclick=()=>{remember();place(defaultPoints);hang(defaultMounts);showCrop();save()}
 $('revert').onclick=()=>$('undo').click()
 // Keep the source separate from the 4:3 print to allow repeated cropping.
 const prints=photos.map(({material:{map}},sample)=>({
  sample,map,url:map.image.toDataURL('image/jpeg',.96)
 }))
 const samples=()=>prints.map(print=>({...print}))
 let items=samples(),selected=0
 const sliders=['magnify','panX','panY']
 function render(item){
  const [z,x,y]=item.crop,src=item.source
  const w=Math.min(src.width,src.height*4/3)*100/z,h=w*.75
  if(!item.map){
   const c=document.createElement('canvas')
   c.width=768;c.height=576
   item.map=new T.CanvasTexture(c)
   item.map.colorSpace=T.SRGBColorSpace
   item.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  }
  const canvas=item.map.image,c=canvas.getContext('2d')
  c.fillStyle='#ffefdb';c.fillRect(0,0,768,576)
  c.drawImage(src,(src.width-w)*x/100,(src.height-h)*y/100,w,h,12,12,744,552)
  item.map.needsUpdate=true
  item.url=canvas.toDataURL('image/jpeg',.92)
 }
 function release(item){
  if(item.source){item.source.close();item.map.dispose()}
 }
 window.photoStoryAt=i=>items[i]?.memory?.filter(Boolean).join('\n')
 for(const id of ['photoDate','photoMemo'])$(id).oninput=()=>{
  items[selected].memory=[$('photoDate').value,$('photoMemo').value];save()
 }
 function showCrop(){
  const item=items[selected]
  $('crop').hidden=!item
  $('count').textContent=items.length+' / 12'+(item?'　当前第 '+(selected+1)+' 张':'　未添加照片')
  for(const [i,b] of Array.from($('thumbs').children).entries())b.setAttribute('aria-selected',i===selected)
  if(!item){$('cropPreview').removeAttribute('src');return}
  $('photoDate').value=item.memory?.[0]||''
  $('photoMemo').value=item.memory?.[1]||''
  const h=slots[selected].userData.home
  $('azimuth').value=Math.atan2(h.x,h.z)*360/tau
  $('elevation').value=h.y*100
  $('earlier').disabled=!selected
  $('later').disabled=selected===items.length-1
  $('cropPreview').src=item.url
  $('sliders').hidden=!item.crop
  if(item.crop)sliders.forEach((id,i)=>$(id).value=item.crop[i])
 }
 for(const id of ['azimuth','elevation'])$(id).onchange=()=>{
  if(!items[selected])return
  const y=+$('elevation').value/100,a=+$('azimuth').value*tau/360
  const next=surface(y,a,radius(y)+.425)
  if(photos.some((p,i)=>i!==selected&&next.distanceTo(p.userData.home)<.58)||balls.some(b=>next.distanceTo(b.userData.home)<.325)){
   showCrop();status('挂点太近，请换个位置');return
  }
  remember();slots[selected].userData.home.copy(next);renderer.shadowMap.needsUpdate=true;save()
 }
 function display(list,at=0){
  for(const old of items)if(!list.includes(old))release(old)
  items=list;selected=Math.max(0,Math.min(at,list.length-1))
  $('thumbs').replaceChildren()
  photos.length=0
  slots.forEach((slot,i)=>{
   const item=list[i]
   slot.material.map=item?.map||null
   if(!item){root.remove(slot);return}
   root.add(slot);photos.push(slot)
   const b=document.createElement('button'),image=new Image()
   image.src=item.url;image.alt='照片 '+(i+1)
   b.append(image);$('thumbs').append(b)
   b.onclick=()=>{selected=i;showCrop()}
  })
  window.replaceAlbum(list.map(o=>o.url))
  renderer.shadowMap.needsUpdate=true
  showCrop()
 }
 for(const id of sliders){
  $(id).oninput=()=>{
   const item=items[selected]
   item.crop=sliders.map(key=>+$(key).value)
   render(item)
   $('cropPreview').src=$('thumbs').children[selected].firstChild.src=item.url
   window.replaceAlbum(items.map(o=>o.url))
  }
  $(id).onchange=()=>save()
 }
 function reorder(step){
  const list=items.slice()
  const [item]=list.splice(selected,1)
  list.splice(selected+step,0,item)
  display(list,selected+step)
  save()
 }
 $('earlier').onclick=()=>reorder(-1)
 $('later').onclick=()=>reorder(1)
 $('remove').onclick=()=>{display(items.filter((_,i)=>i!==selected),selected);save()}
 function replace(list){
  if(items.some(o=>o.source)&&!confirm('替换现有照片？建议先导出作品包。'))return
  display(list);save()
 }
 $('empty').onclick=()=>replace([])
 $('samples').onclick=()=>replace(samples())
 display(items)
 const MB=1024*1024
 function check(ok,message='作品包格式错误或版本不受支持'){
  if(!ok)throw Error(message)
 }
 async function photo(blob,crop=[100,50,50]){
  const source=await createImageBitmap(blob)
  if(Math.max(source.width,source.height)>1280){source.close();throw Error('作品图片尺寸超限')}
  const item={source,blob,crop}
  render(item)
  return item
 }
 async function convert(file){
  check(file.size<=16*MB && ['image/jpeg','image/png','image/webp'].includes(file.type),'请使用 16 MB 以内的 JPG、PNG 或 WebP')
  const bitmap=await createImageBitmap(file)
  const c=document.createElement('canvas')
  const ratio=Math.min(1,1280/Math.max(bitmap.width,bitmap.height))
  c.width=Math.max(1,Math.round(bitmap.width*ratio))
  c.height=Math.max(1,Math.round(bitmap.height*ratio))
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fff4e0';ctx.fillRect(0,0,c.width,c.height)
  ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
  return photo(await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.9)))
 }
 async function busy(fn){
  function lock(value){
   studio.inert=$('undo').inert=view.inert=value
   $('spread').disabled=$('music').disabled=value
  }
  lock(true)
  try{await fn()}catch(e){status('未完成 · '+e.message)}
  finally{lock(false)}
 }
 $('pick').onclick=()=>$('files').click()
 $('files').onchange=()=>busy(async()=>{
  const files=Array.from($('files').files)
  $('files').value=''
  if(!files.length)return
  const list=items.filter(o=>o.source)
  check(files.length+list.length<=12,'一次最多保留 12 张，请先移除部分照片')
  const added=[]
  try{
   for(const file of files){
    status('正在处理 '+(added.length+1)+' / '+files.length)
    added.push(await convert(file))
   }
  }catch(e){added.forEach(release);throw e}
  display(list.concat(added),list.length)
  save()
 })
 // Persist only editable data. The viewer restarts at the tree with audio paused.
 const snapshot=()=>({
  version:1,theme:'童话糖果',...capture(),...textState(),
  photos:items.map(o=>({memory:o.memory,...(o.source?{blob:o.blob,crop:o.crop}:{sample:o.sample})})),
  track:window.trackFile||null,volume:+$('musicVolume').value
 })
 const keyName=location.pathname
 let db,revision=0
 function transaction(kind,fn){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('drafts',kind)
   const request=fn(tx.objectStore('drafts'))
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=()=>reject(tx.error)
  })
 }
 function save(){
  const id=++revision
  if(!db){status('无法保存本地草稿，请导出作品包');return}
  status('正在保存…')
  const state=snapshot()
  // Inactive private text stays in this browser, never in exported works.
  state.otherText=otherText
  transaction('readwrite',s=>s.put(state,keyName)).then(()=>{
   if(revision===id)status('已保存到此浏览器')
  },()=>{if(revision===id)status('保存失败，旧稿未变，请导出作品包')})
 }
 window.saveTree=keepsake?()=>{}:save
 function range(v,a,b){return Number.isFinite(v)&&v>=a&&v<=b}
 function numbers(a,n,min,max){return Array.isArray(a)&&a.length===n&&a.every(v=>range(v,min,max))}
 async function validateAudio(file){
  check(file instanceof Blob&&file.size<=20*MB&&file.size>0,'音乐文件无效')
  const audio=new Audio(),url=URL.createObjectURL(file)
  try{
   await new Promise((resolve,reject)=>{
    const fail=()=>reject(Error('音乐无法解码'))
    const timer=setTimeout(fail,8000)
    audio.oncanplay=()=>{clearTimeout(timer);resolve()}
    audio.onerror=()=>{clearTimeout(timer);fail()}
    audio.preload='auto';audio.src=url;audio.load()
   })
  }finally{audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)}
 }
 window.checkMusic=validateAudio
 async function prepare(state){
  check(state?.version===1&&['暮紫星河','童话糖果'].includes(state.theme))
  check(atelier.valid(state.atelier)&&validMode(state.giftMode))
  check(state.mounts==null||(Array.isArray(state.mounts)&&state.mounts.length===slots.length&&state.mounts.every(p=>numbers(p,3,-4.95,4.95)&&range(p[1],1,4.91)&&range(Math.hypot(p[0],p[2])-radius(p[1]),.3,.6))))
  check(numbers(state.style,4,0,150)&&styleFields.every((id,i)=>Number.isInteger(state.style[i])&&state.style[i]<$(id).options.length)&&state.style[3]>=10)
  check(Array.isArray(state.points)&&state.points.length===balls.length&&state.points.every(p=>numbers(p,3,-6,6)&&range(p[1],.9,5)))
  check(validWords(state.words)&&editor.valid(state.copy??{}))
  check(range(state.volume,0,100)&&Array.isArray(state.photos)&&state.photos.length<=12)
  if(state.track)await validateAudio(state.track)
  const list=[],demo=samples()
  try{
   for(const p of state.photos){
    check(p.memory==null||validMemory(p.memory))
    if(Number.isInteger(p.sample)&&demo[p.sample])list.push(demo[p.sample])
    else{
     check(p.blob instanceof Blob&&p.blob.type==='image/jpeg'&&p.blob.size<=4*MB&&numbers(p.crop,3,0,300)&&p.crop[0]>=100&&p.crop[1]<=100&&p.crop[2]<=100)
     list.push(await photo(p.blob,p.crop))
    }
   }
   list.forEach((item,i)=>item.memory=state.photos[i].memory)
   return list
  }catch(e){list.forEach(release);throw e}
 }
 function apply(state,list){
  finish(true)
  historyStack.length=redo.length=0;historyButtons();hang(state.mounts??defaultMounts);momentum=0
  backdrop(['dusk','stars',...skies].includes(state.background)?state.background:'candy')
  place(state.points);opening.refreshBallOrder();decorate(state.style,state.atelier??null); 
  otherText=undefined
  const oldSample=!state.copy&&state.words.every((word,i)=>word===legacy[i])
  setText({giftMode:state.giftMode,words:oldSample?undefined:state.words,copy:state.copy??{}})
  display(list)
  window.restoreMusic(state.track,state.volume)
  angle=0
  if(near)setNear(false)
 }
 const {pack,unpack}=workPackage({check,validateAudio,MB})
 function download(file,name){
  const a=document.createElement('a')
  a.download=name;a.href=URL.createObjectURL(file);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 $('exportTree').onclick=()=>busy(async()=>{
  download(await pack(snapshot()),'童话糖果.tree')
  status('已生成作品包，请妥善保管')
 })
 function decodeWork(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
  const raw=atob(text),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
 }
 // Only the last chunk may have Base64 padding. Keep large payloads out of the DOM.
 async function embedWork(file){
  const body=window.treeMarkup.cloneNode(true),marker='__TREE_PACKAGE__'
  body.querySelector('#keepsake').textContent=marker
  const parts=body.innerHTML.split(marker)
  check(parts.length===2,'收礼页模板异常')
  const chunks=[parts[0]],size=3*MB
  for(let offset=0;offset<file.size;offset+=size){
   const url=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file.slice(offset,offset+size))
   })
   chunks.push(new Blob([url.slice(url.indexOf(',')+1)]))
  }
  return new Blob([...chunks,parts[1]])
 }
 const scripts=Array.from(document.scripts).filter(s=>!['boot','keepsake'].includes(s.id))
 $('sendFile').disabled=scripts.some(s=>s.src)
 $('sendFile').onclick=()=>busy(async()=>{
  const file=await pack(snapshot())
  const page=['<!doctype html><html lang="zh-CN">',document.head.outerHTML,await embedWork(file)]
  for(const script of scripts)page.push(script.outerHTML)
  page.push('</body></html>')
  const license=Array.from(document.childNodes).find(n=>n.nodeType===8&&n.data.includes('Three.js'))
  if(license)page.push('<!--'+license.data+'-->')
  download(new Blob(page,{type:'text/html'}),'送给你的圣诞树.html')
  status('收礼页已生成，含未加密的私人素材')
 })
 $('importTree').onclick=()=>$('packageFile').click()
 $('packageFile').onchange=()=>busy(async()=>{
  const file=$('packageFile').files[0];$('packageFile').value=''
  if(!file)return
  status('正在校验作品包…')
  const state=await unpack(file)
  const list=await prepare(state)
  if(!confirm('已完成校验。用导入作品替换当前草稿？')){
   list.forEach(release);status('已取消导入');return
  }
  apply(state,list);save()
 })
 $('deleteDraft').onclick=()=>busy(async()=>{
  if(!confirm('删除本机草稿及其照片和音乐，并恢复示例？此操作无法撤销。'))return
  revision++
  if(db)await transaction('readwrite',s=>s.delete(keyName))
  apply({style:[0,0,5,100],points:defaultPoints,words:defaults,track:null,volume:45},samples())
  status('已删除本机草稿')
 })
 async function startExperience(){
  await window.startMusic()
  opening.play()
  window.startHands()
 }
 if(keepsake){
  $('edit').style.display='none'
  $('undo').style.display='none'
  $('musicImport').hidden=$('musicDefault').hidden=true
  $('musicStatus').textContent='循环播放'

  busy(async()=>{
   try{
    const state=await unpack(new Blob([decodeWork(keepsake)]))
    apply(state,await prepare(state))
    $('tip').textContent=hint()
    startExperience()
   }catch{
    $('notice').hidden=false
    $('notice').textContent='收礼页加载失败，请重新获取完整文件'
    $('spread').style.display='none'
   }
  })
  return
 }
 $('edit').disabled=true
 busy(async()=>{
  try{
   db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('WinterTreeStudio',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('drafts')
    r.onsuccess=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
   })
   const saved=await transaction('readonly',s=>s.get(keyName))
   if(saved){
    apply(saved,await prepare(saved))
    otherText=saved.otherText
    status('已恢复上次草稿')
   }
  }catch{status('草稿不可用，请使用作品包备份和恢复')}
  finally{$('edit').disabled=false;startExperience()}
 })
})()
