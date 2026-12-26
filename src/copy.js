'use strict'
// Only overrides travel with the work. Old packages inherit the current defaults.
const friendGift=()=>$('giftMode').value==='friend'
const friendCopy={
 intro:'有一棵圣诞树，\n挂满了我们这一年的快乐。',
 memory1:'翻相册的时候才发现，\n好多开心的瞬间，都有你在。',
 memory2:'这几张先挂上，\n剩下的留到下次见面慢慢聊。',
 letterTitle:'给我的好朋友',
 '喜欢，收下了':'收下祝福',
 '签收成功！':'祝福已送达！',
 '戒指归你，\n夸我眼光好的任务也归你。':'下一次见面，\n记得再拍一张合照。',
 ending:'圣诞快乐，我的朋友！',
 postscript:'新的一年，也要常见面呀。'
}
const treeCopy=Object.create(null)
const copyText=text=>treeCopy[text]??text

function copyEditor(save){
 const top=$('copyTop'),more=$('copyMore'),bindings=new Map()
 top.innerHTML=`<div class="row"><button id="exportCopy">导出文案</button><button id="importCopy">导入文案</button><button id="resetCopy">恢复默认</button></div>
 <input hidden type="file" id="copyFile" accept=".json">
 <p>按回车换行。开场建议 2 至 4 行，照片回忆在「照片」里填写。</p>`
 function group(title,host=more){
  const box=document.createElement('details')
  box.className='copyGroup'
  const heading=document.createElement('summary')
  heading.textContent=title
  box.append(heading);host.append(box)
  return box
 }
 function add(host,name,key,selector,limit=80){
  const node=selector&&document.querySelector(selector)
  const themed=key==='H1'||key==='SMALL'
  const fallback=themed?'':node?Array.from(node.childNodes,n=>n.nodeName==='BR'?'\n':n.textContent).join(''):key
  const label=document.createElement('label'),input=document.createElement(limit<=36?'input':'textarea')
  label.textContent=name
  input.maxLength=limit
  input.value=fallback
  if(themed)input.placeholder='留空跟随装扮'
  if(input.tagName==='TEXTAREA')input.rows=Math.min(5,fallback.split('\n').length+1)
  label.append(input);host.append(label)
  function render(){
   if(node)node.textContent=treeCopy[key]??(themed?node.dataset.themeText:fallback)
   if(key==='关闭手势')$('albumStop').textContent=copyText(key)
  }
  input.oninput=()=>{
   if((input.value===fallback&&!(friendGift()&&Object.hasOwn(friendCopy,key)))||((node?.tagName==='BUTTON'||limit===12)&&!input.value.trim()))delete treeCopy[key]
   else treeCopy[key]=input.value
   render();save()
  }
  bindings.set(key,{input,fallback,render,label})
 }
 const start=group('开场与照片旁白',top)
 start.open=true
 add(start,'第一句话','intro','#introLine',160)
 add(start,'树名','H1','header h1',24)
 add(start,'副标题','SMALL','header small',36)
 add(start,'照片展开 · 上半段','memory1','#memoryLine span',140)
 add(start,'照片展开 · 下半段','memory2','#memoryLine span+span',140)
 add(top,'情书标题','letterTitle','#letter h2',36)
 const end=group('礼物 · 选择与签收')
 add(end,'收下按钮','喜欢，收下了','#accept',12)
 add(end,'考虑按钮','我再考虑考虑','#think',12)
 ;['嗯？还需要考虑？','给你三秒钟重新组织语言。','戒指都买了。','算了，我替你选。'].forEach((t,i)=>add(end,'第 '+(i+1)+' 次考虑',t))
 add(end,'最后一次按钮','那就勉强收下吧',null,12)
 add(end,'直接签收 · 标题','签收成功！',null,24)
 add(end,'直接签收 · 正文','戒指归你，\n夸我眼光好的任务也归你。')
 add(end,'隐藏结局 · 标题','勉强签收成功。',null,24)
 add(end,'隐藏结局 · 正文','嘴还挺硬。\n手倒是伸得挺快。')
 add(end,'共同祝福','ending','#signed b')
 add(end,'直接签收 · 尾声','postscript','#signed small')
 const nav=group('互动按钮与引导')
 for(const id of 'music full more hands introReplay glow zoom stats reset spread browse wish prev next dismiss back openGift replay musicPlay'.split(' ')){
  const text=$(id).textContent
  add(nav,text,text,'#'+id,12)
 }
 for(const text of ['退出','全景','返回','收回照片','暂停','♫ 音乐','循环播放','轻点挂饰 · 左右滑动旋转','拖动旋转 · 点照片放大','左右旋转 · 欣赏灯光','左右滑动 · 环绕看照片','照片归位中']){
  add(nav,text,text,null,text.length<7?12:50)
 }
 add(nav,'音乐标题','trackTitle','#trackName',36)
 const hands=group('隔空手势提示')
 add(hands,'手势指南','guide','#handBox div',120)
 add(hands,'关闭手势','关闭手势','#handBox button',12)
 const hints=['知道了','左右滑动翻页 · 下滑退出','请举手入镜','开场中','请松手','左右滑动翻页 · 下滑或握拳退出','松开捏合 · 左右滑动翻页 · 下滑退出','先松开捏合，再握拳','食指瞄准 · 捏合选择 · 握拳返回','请松开手指','旋转中','张掌 · 展开','左右移动旋转','捏合放大','对准照片后捏合','指尖星光','请先张掌展开','请松手重新瞄准','捏合 · 选照片','比心 · 读祝福','拇指与食指分别相接','握拳 · 收回','张掌拆礼物 · 握拳回树下','握拳回树下','指向重播或返回 · 捏合选择','正在打开祝福…']
 for(const text of hints)add(hands,text,text,null,48)
 return {
  valid:data=>data!==null&&typeof data==='object'&&!Array.isArray(data)&&Object.entries(data).every(([k,v])=>bindings.has(k)&&typeof v==='string'&&v.length<=bindings.get(k).input.maxLength),
  apply(data){
   const friend=friendGift()
   for(const [key,b] of bindings){
    if(b.label.parentNode===end)b.label.hidden=friend&&!Object.hasOwn(friendCopy,key)
    delete treeCopy[key]
    if(friend&&Object.hasOwn(friendCopy,key))treeCopy[key]=friendCopy[key]
    if(Object.hasOwn(data,key))treeCopy[key]=data[key]
    b.input.value=treeCopy[key]??b.fallback
    b.render()
   }
  }
 }
}
