// Each print is baked once. Shared offscreen landscape released after the six prints.
function photoMap(k){
 const rng=seededRandom(310+k)
 if(!photoMap.plate){
  photoMap.plate=document.createElement('canvas')
  drawSky(photoMap.plate,1440,900,'dusk')
 }
 const landscape=photoMap.plate
 const map=texture(768,576,c=>{
  c.scale(1.5,1.5)
  const gradient=(a,b,...colors)=>{
   const g=c.createLinearGradient(0,a,0,b)
   colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));return g
  }
  function poly(fill,...xy){
   c.beginPath();c.fillStyle=fill
   for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
   c.fill()
  }
  function shine(x,y,w,h,color){
   c.save();c.translate(x,y);c.scale(w,h);c.globalCompositeOperation='screen'
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,color);g.addColorStop(1,'transparent')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function pine(x,y,h,dark,snow){
   c.save();c.translate(x,y-h);c.scale(h,h)
   poly(dark,0,0,-.012,1,.012,1)
   for(let j=0;j<64;j++){
    const t=.02+.94*j/64,s=j%2?1:-1
    const width=(.02+.182*t)*(.39+.68*rng()),slope=.015+width*(.1+.54*rng())
    for(let n=0;n<9;n++){
     const u=n/9,dx=s*width*u,dy=t+slope*u+.022*Math.sin(u*3)
     const z=width*(.16+.19*rng()),m=.012+.02*rng()
     poly(dark,dx,dy,dx+s*z,dy+m,dx,dy+.038)
     if(rng()>.22)poly(snow,dx,dy-.004,dx+s*z,dy+m*.68,dx,dy+.014)
    }
   }
   c.restore()
  }
  c.fillStyle=gradient(0,384,'#fff9ed','#dec7ad','#fff3dc');c.fillRect(0,0,512,384)
  for(let i=0;i<18000;i++){
   c.fillStyle=i%2?'#905e3838':'#fff9e944';c.fillRect(rng()*512,rng()*384,1.6,1.6)
  }
  c.fillStyle='#42231388';c.fillRect(235,0,46,23)
  c.beginPath();c.rect(15,15,482,337);c.clip()
  const crops=[[941,184,426,298],[186,99,798,558],[820,62,615,430],[22,161,713,498],[0,97,970,680],[20,239,604,422]]
  c.save()
  c.filter=['contrast(125%) saturate(135%)','brightness(57%)','brightness(65%)','none','saturate(155%) sepia(35%)','grayscale(66%) brightness(128%)'][k]
  c.drawImage(landscape,...crops[k],15,15,482,337);c.restore()
  if(k===4){
   shine(298,190,148,148,'#fa5a04');shine(298,190,47,47,'#ffbf74');shine(298,190,14,14,'#fff6be')
   for(let i=0;i<190;i++)shine(298+(rng()-.5)*56,258+rng()*98,4+rng()*20,1+rng()*3,'#ffad6548')
  }
  if(k===5){
   poly(gradient(230,352,'#7687a7','#e0ebf9'),0,238,196,273,404,254,512,229,512,384,0,384)
   for(let i=0;i<41;i++){
    const x=rng()*512
    pine(x,273+79*i/41,54+rng()*151*(.36+Math.abs(x-256)/268),'#142740','#d4e8f4')
   }
  }
  if(k===2||k===1){
   c.fillStyle=gradient(0,242,'#03122c','#051d43dc',k===1?'#24305e70':'#06425869')
   c.fillRect(0,0,512,242)
   c.fillStyle='#f8fcffac'
   for(let i=0;i<650;i++)c.fillRect(rng()*512,rng()*168,.7+rng(),1.3)
  }
  if(k===2){
   c.globalCompositeOperation='screen'
   for(let l=0;l<3;l++)for(let x=0;x<512;x++){
    const y=78+Math.sin(x*.015+l*.4)*29+Math.sin(x*.032+l)*8+l*24
    c.fillStyle=gradient(y-120-rng()*42,y+13,'#00121b00','#2c78bc34','#2cd49172','#71ffafc2','#20ba8e00')
    c.globalAlpha=.45+.24*rng()+.18*Math.cos(x*.081)
    c.fillRect(x,y-175,1.3,190)
   }
   c.globalAlpha=1;c.globalCompositeOperation='source-over'
   for(let i=0;i<147;i++)c.drawImage(c.canvas,0,(235-1.46*i)*1.5,768,2,(rng()-.5)*(6+.15*i),235+i,512,1.1)
   c.fillStyle=gradient(235,368,'#1535683b','#02193089');c.fillRect(0,235,512,146)
   for(let i=0;i<480;i++){
    c.fillStyle='#b4ffe532';c.fillRect(rng()*512,235+rng()*125,7+rng()*30,.6)
   }
  }
  if(k===1){
   poly(gradient(216,366,'#6d779d','#bec9e4'),0,241,250,212,512,232,512,384,0,384)
   for(let i=0;i<17;i++)pine(rng()*512,239+rng()*35,91+rng()*125,'#101930','#647799')
   poly('#3f465e',118,276,370,246,463,275,153,301)
   poly(gradient(162,287,'#321721','#813915','#341e20'),129,194,210,106,294,193,294,290,129,283)
   poly('#422122',294,193,401,181,401,268,294,290)
   for(let y=202;y<286;y+=6){
    c.fillStyle='#170e18a8';c.fillRect(129,y,165,2)
    poly('#1a101ab0',294,y,401,y-16,401,y-14,294,y+2)
   }
   c.fillStyle='#322030';c.fillRect(305,77,24,63)
   c.fillStyle='#d3d7ef';c.fillRect(301,74,32,8)
   for(let i=0;i<19;i++)shine(317+i*2,73-i*3,8+i*1.8,10+i,'#afc8e219')
   poly('#190e15',111,213,209,91,333,83,419,187,296,208,210,125,119,218)
   poly(gradient(82,201,'#e1e9fc','#8697b9','#c0cee3'),104,206,209,86,333,78,422,178,294,197,209,109,119,208)
   poly('#eef3fc',104,206,206,85,221,89,301,197,291,196,209,111,119,210)
   c.fillStyle='#261522';c.fillRect(194,219,34,69)
   for(const [x,y,w,h] of [[196,157,28,29],[145,216,33,42],[244,218,32,41],[308,210,28,39],[353,204,29,39],[201,224,20,20]]){
    c.fillStyle='#1f1421';c.fillRect(x-4,y-4,w+8,h+8)
    c.fillStyle=gradient(y,y+h,'#ff9325','#ffec8e');c.fillRect(x,y,w,h)
    c.fillStyle='#763510';c.fillRect(x+w*.5,y,3,h);c.fillRect(x,y+h*.45,w,3)
    shine(x+w/2,y+h/2,w*2.1,h*1.8,'#ff8205c9')
    shine(x+w/2,293,w*2,23,'#ffab5356')
   }
   for(let i=0;i<9;i++)shine(211-3*i,288+8*i,6+i*1.5,3+i*.6,'#ffe09fbf')
  }
  if(k===1||k===2)for(let i=0;i<11;i++)
   pine(i%2?rng()*91:423+rng()*89,363,98+rng()*197,'#07162a',k===1?'#8899b8':'#244960')
  if(k===1||k===5)for(let i=0;i<710;i++){
   c.fillStyle='#ffffffa8';c.fillRect(rng()*512,rng()*360,1+rng()*2,2)
  }
  const vignette=c.createRadialGradient(256,183,108,256,183,306)
  vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#5a24406b')
  c.fillStyle=vignette;c.fillRect(0,0,512,384)
 })
 return map
}
