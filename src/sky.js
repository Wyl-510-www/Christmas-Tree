// Static sky plates, in logical units of 1/1000 of the viewport height.
let skyTheme="candy"
const skyPalettes={
  candy:{
    sky:['#8f7bd8','#c77fb8','#f291b4','#ffd9b8','#8fd8c8'],
    halo:'#ffd9e880',
    nebula:['#ff8fb810','#8fd8c816'],
    spark:['#ffb3d1aa','#ffe3a3a8'],
    cross:'#fff3f8',
    stars:['#fff6fa','#ffe9c4'],
    horizon:'#ff9fc05a',
    ice:['#a8e6d500','#a8e6d545','#4f9e8f88'],
    snow:['#eafff746','#ffe4ee26']
  },
  stars:{
    sky:['#0b2153','#174477','#3b73a2','#9a9ddb','#23447c'],
    halo:'#78e7ff80',
    nebula:['#326ed610','#a16ddc16'],
    spark:['#70baffaa','#ffc793a8'],
    cross:'#d7eaff',
    stars:['#d7ebff','#ffe1be'],
    horizon:'#8084ed5a',
    ice:['#86caff00','#86caff45','#18397488'],
    snow:['#d0edff46','#f4dcbd26']
  }
}
function drawSky(canvas,w,h,theme=skyTheme){
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d'), W=w*1000/h;
  c.scale(h/1000,h/1000);
  const random=seededRandom(95177)
  const jitter=()=>random()+random()+random()-1.5;
  function band(top,bottom,...colors){
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    c.fillStyle=g;c.fillRect(0,top,W,bottom-top)
  }
  function glow(x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  if(canvas.dataset)canvas.dataset.sky=theme
  let noise
  function initNoise(){
    noise=Float32Array.from({length:65536},()=>random()-.5)
  }
  if(theme==='nocturne'||theme==='moon'||theme==='rose'){
    if(theme!=='nocturne')initNoise()
    winterPlate()
    return
  }
  const palette=skyPalettes[theme]
  if(palette){
    band(0,1000,...palette.sky)
    c.globalCompositeOperation='screen'
    glow(W*.5,680,620,410,palette.halo)
    // Two diffuse arms and a narrow dust lane across the winter sky.
    const arc=x=>335-(x-W*.5)*.47+35*Math.sin((x-W*.5)*.008)
    for(let i=0;i<2*W;i++){
      const x=random()*W,y=arc(x)+jitter()*146+(i%2?48:-60)
      const r=6+random()**2*89
      glow(x,y,r,r*.72,i%3?palette.nebula[0]:palette.nebula[1])
    }
    for(let i=0;i<W*12;i++){
      const x=random()*W,y=i%2?random()*820:arc(x)+jitter()*145
      const r=.34+random()**12*1.48
      c.globalAlpha=(.25+.75*random())*Math.min(1,Math.max(0,(810-y)/215))
      if(r>1.54){
        glow(x,y,13,13,i%3?palette.spark[0]:palette.spark[1])
        if(i%4===0){
          c.fillStyle=palette.cross
          c.fillRect(x-.4,y-6,.8,12);c.fillRect(x-5,y-.4,10,.8)
        }
      }
      c.fillStyle=i%4?palette.stars[0]:palette.stars[1]
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
    }
    c.globalAlpha=1
    // Meet the foot of the tree even when portrait framing adds more sky.
    const shore=500+2210/Math.max(innerHeight<560?9.8:7.97,6140/W)
    glow(W/2,shore,570,65,palette.horizon)
    c.globalCompositeOperation='source-over'
    band(shore-27,1000,...palette.ice)
    for(let i=0;i<W*1.8;i++){
      const x=random()*W,y=shore+random()**1.6*(1000-shore)
      c.fillStyle=i%4?palette.snow[0]:palette.snow[1]
      c.fillRect(x,y,random()**3*60,.3+random()*.8)
    }
    return
  }
  band(0,440,'#111538','#282659','#483f78','#97638c','#fda790','#ffc897');
  c.globalCompositeOperation='screen';
  for(let i=0;i<W*.75;i++){
    const x=random()*W,y=122+(W*.78-x)*.56+Math.sin(x*.022)*9+jitter()*62;
    const r=random()**3*62+4;
    glow(x,y,r,r*.75,i%3?'#ac549810':'#ffb38719')
  }
  for(let i=0;i<.54*W;i++){const xCloud=random()*W;glow(xCloud,313+jitter()*72+Math.sin(xCloud*.012)*13,random()*160,random()*17,'#e6898b23');}
  for(let i=0;i<W*.24;i++){
    const x=random()*W,y=119+(W*.78-x)*.56+Math.sin(x*.022)*9+jitter()*39;
    if(y>285||y<-45)continue;
    glow(x,y,40,32,'#e07a9a21');
    for(let j=0;j<22;j++){
      const X=x+jitter()*35,Y=y+jitter()*17-.5*(X-x);
      if(j<4)glow(X,Y,10,9,'#ff8d532a');
      c.fillStyle=j%3?'#fff0e47c':'#f8e8ff44';
      c.fillRect(X,Y,random()*1.35,random()*1.3)
    }
  }
  for(let i=0;i<W*5;i++){
    const x=random()*W,y=i%2?random()*338:120+(W*.78-x)*.56+jitter()*53;
    if(y<0||y>338)continue;
    const r=.41+random()**16*1.1;
    c.globalAlpha=(1-y/350)*(.3+.7*random());
    if(r>1.39){
      glow(x,y,9,9,'#ffd9a6af');
      c.fillStyle='#fff4dd';c.fillRect(x-.45,y-4,1,8);c.fillRect(x-4,y-.45,8,1)
    }
    c.fillStyle='#fff1eb';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  // Displace every octave of the ridge; project its illuminated faces down the slope.
  function ridge(step,base,rough,color){
    let y=base(0);
    function span(x,a,b,width){
      if(width>1.5){
        const mid=(a+b)/2+jitter()*rough*width**.72;
        span(x,a,mid,width/2);span(x+width/2,mid,b,width/2);return
      }
      c.fillStyle=color;c.fillRect(x,a,width+.9,650-a);
    }
    for(let x=0;x<W;x+=step){
      const next=base(x+step);span(x,y,next,step);y=next;
    }
  }
  // Height-field slices recede from the crest. A warped cross-section makes
  // snow gullies diverge down the mountain instead of forming parallel lines.
  initNoise();
  function n(x,y){
    const i=Math.floor(x),j=Math.floor(y),k=i+(j<<8),u=x-i,v=y-j;
    return (1-v)*((1-u)*noise[k&65535]+u*noise[(k+1)&65535])
         +v*((1-u)*noise[(k+256)&65535]+u*noise[(k+257)&65535]);
  }
  // Vary the dust lanes independently of the stars.
  c.globalCompositeOperation='screen';
  for(let x=0;x<W;x+=2){
    const mid=113+(W*.78-x)*.56+27*n(x/65,0);
    for(let off=-99;off<100;off+=2){
      const y=mid+off;
      if(y>295||y<0)continue;
      const t=off+49*n(x/45,y/38)+14*n(x/13,y/12);
      const f=.52+n(x/29,y/18)+.53*n(x/7,y/5)+.3*n(x/2,y/2);
      c.globalAlpha=Math.min(.67,f*f*.43)*Math.exp(-Math.abs(t)*.042)*Math.min(1,(295-y)/98);
      c.fillStyle='#ffaf78';c.fillRect(x,y,2,2)
      // Narrow luminous filament beside a cooler dust rift.
      const core=Math.exp(-Math.abs(t-7)*.095-((x-W*.75)/135)**2);
      c.globalAlpha=core*Math.min(1,.27+f*f);
      c.fillStyle='#ffa461';c.fillRect(x,y,2,2)
      c.globalCompositeOperation='source-over';
      c.fillStyle='#201c42';c.globalAlpha=.255*Math.exp(-Math.abs(t+18)*.089)*Math.min(1,(295-y)/95);
      c.fillRect(x,y,2,2)
      c.globalCompositeOperation='screen';
    }
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  function mountains(blue=false){
    const density=Math.min(1.3,h/1000), cols=Math.ceil(W*density),rows=Math.ceil(190*density);
    const plate=document.createElement('canvas');plate.width=cols;plate.height=rows;
    const ctx=plate.getContext('2d'),img=ctx.createImageData(cols,rows),a=img.data;
    const tops=[];
    for(let x=-50;x<W+100;x+=65+random()*170)tops.push([x,376+random()*34,.35+random()*.21]);
    tops.push([W*.235,367,.43],[W*.785,348,.50]);
    const spine=new Float32Array(cols+400),bend=new Float32Array(cols+400);
    for(let i=0;i<spine.length;i++){
      const x=(i-200)/density;
      let alt=426;
      for(const [p,y,b] of tops)alt=Math.min(alt,y+Math.abs(x-p)*b);
      spine[i]=alt+15*n(x/38,7)+6*n(x/13,8)+3*n(x/4,1)+2*n(x/2,3);
      bend[i]=n(x/170,31)*.74;
    }
    const prev=new Float32Array(cols),last=new Int32Array(cols).fill(rows);
    for(let z=164;z>=0;z-=1/density){
      let left=0;
      for(let i=0;i<cols;i++){
        const x=i/density,k=i+200;
        const u=x+z*(bend[k]-.28+.89*n(x/81,z/42))+10*n(x/28,z/31)+3*n(x/9,z/11);
        const id=Math.max(10,Math.min(spine.length-11,u*density+200)),j=id|0;
        const f=spine[j]+(spine[j+1]-spine[j])*(id-j);
        const y=f+z*.84+19*n(u/27,z/26)+8*n(u/11,z/13)+2*n(u/4,z/6)+n(x/2,z/3);
        const line=Math.max(0,Math.round((y-320)*density));
        const slope=(y-left)*density,front=(prev[i]-y)*density;
        left=y;prev[i]=y;
        if(line>=last[i])continue;
        const aspect=(spine[j+10]-spine[j-10])*.05*density;
        const light=Math.max(-1,Math.min(1,1.76*aspect+.63*slope/Math.sqrt(1+slope*slope+front*front)));
        const snow=Math.max(0,Math.min(1,(456-y)/44+.47*n(u/8,z/9)-.33*front-.25*Math.abs(slope)));
        const warm=Math.max(0,Math.min(1,(414-y)/33))*Math.max(0,light)**1.48;
        const t=(.5+light*.13)*(.08+.92*snow);
        for(let r=line;r<last[i];r++){
          const q=(r*cols+i)*4;
          if(blue){
            const moonlight=t*.65+warm*.48;
            a[q]=15+122*moonlight;a[q+1]=30+145*moonlight;a[q+2]=57+174*moonlight;
          }else{
            a[q]=44+116*t+175*warm;a[q+1]=44+109*t+80*warm;a[q+2]=87+117*t+19*warm;
          }
          a[q+3]=255;
        }
        last[i]=line
      }
    }
    ctx.putImageData(img,0,0);c.drawImage(plate,0,320,W,190)
  }
  ridge(58,x=>411+jitter()*15,.9,'#8c799a');
  mountains();
  band(411,529,'#9f96d000','#958db9c3');
  for(let k=0;k<3;k++){
    const color=['#444270','#282c58','#131936'][k];
    const hill=x=>501+64*k-(77+9*k)*Math.abs(2*x/W-1)+9*Math.sin(x*.009+k*2);
    ridge(24,x=>hill(x)+jitter()*5,.55,color);
    c.fillStyle=color;
    for(let x=-5;x<W+5;x+=1.19+k*.67+random()*1.7){
      const height=(11+24*k)*(.58+.75*random()+.31*n(x/19,k)),y=hill(x)+6+5*k*k-height;
      c.beginPath();
      for(let branch=1;branch<=9;branch++){
        const t=height*branch/9,spread=t*(.13+random()*.1);
        c.moveTo(x,y+t*.56-3);
        c.lineTo(x-spread,y+t);
        c.lineTo(x,y+t*.90);
        c.lineTo(x+spread,y+t);
      }
      c.fill()
      if(k===2){
        c.fillStyle='#a2afec34'
        c.beginPath()
        for(let j=0;j<21;j++){
          const f=random(),s=(j%2?1:-1)*height*f*(.08+.13*random());
          c.moveTo(x,y+height*f*.83);c.lineTo(x+s,y+height*f);
          c.lineTo(x+s*.66,y+height*f-height*.047)
        }
        c.fill();c.fillStyle=color
      }
    }
    band(468+65*k,640,'#c3b3dd00',k===2?'#7b75ac29':'#9989b2a8','#877daa');
    for(let i=0;i<W*.14;i++){
      const x=random()*W,y=hill(x)+32+jitter()*29;
      glow(x,y,50+random()*128,8+random()*29,k===2?'#796eaa0b':'#dfb6de2f')
    }
  }
  for(let x=0;x<W;x++){
    const y=629+8*n(x/52,5)+5*n(x/12,7)+2*n(x/3,4);
    c.fillStyle='#8f89ae73';c.fillRect(x,y,1.25,640-y)
  }
  // Fragment the reflected ridges into strips, with greater displacement near the viewer.
  band(640,1000,'#353460','#4d4569','#433457','#241d3c');
  c.globalAlpha=.115;
  for(let y=640;y<1000;y+=2){
    const d=y-640;
    c.drawImage(canvas,0,(638-d*.64)*h/1000,w,Math.ceil(.004*h),jitter()*(4+d*.055)-50,y,W+100,2.3)
  }
  c.globalAlpha=1;
  band(637,655,'#dddcfc4b','#aba6e200');
  for(let i=0;i<W*.22;i++){
    const x=random()*W,y=632+jitter()*17;
    glow(x,y,30+random()*75,9+random()*21,'#a59adf13')
  }
  for(let i=0;i<W*1.4;i++){
    const y=640+random()**1.5*360;
    c.fillStyle=i%3?'#ffd3ed28':'#13163544';
    c.fillRect(random()*W,y,random()**3*100,.25+random()*.85)
  }
  c.globalCompositeOperation='screen';
  for(let x=0;x<W;x+=55+random()*129){
    for(let i=0;i<80;i++)glow(x+jitter()*41,800+jitter()*145,3+random()*22,random()*3,'#ff97695c')
    glow(x,807,63,208,'#ed94754b')
  }
  c.globalCompositeOperation='source-over';
  // Long pressure lines converge towards the banks. Break up the highlights.
  for(const side of [-1,1]){
    for(let i=-12;i<=12;i++){
      const start=W*.5+201*i
      for(let y=682;y<=1000;y+=1.5){
        const x=start+side*(y-835)*4.9+1.3*n(y/3,i);
        if(x<0||x>W)continue;
        c.globalAlpha=(y-682)/318*(.10+.55*random()**2);
        c.fillStyle='#ffcdad';c.fillRect(x,y,4+random()*8,.61+random()*.74)
      }
    }
  }
  c.globalAlpha=1
  // Delicate fractured ice with foreshortening near the horizon.
  for(let i=0;i<W/64;i++){
    let x=random()*W,y=707+random()*297,dx=jitter()*32;
    c.beginPath();c.moveTo(x,y);
    for(let j=0;j<13;j++){
      dx+=jitter()*13;
      x+=dx+jitter()*7;y+=jitter()*9+(y-640)*.02;
      c.lineTo(x,y)
    }
    c.strokeStyle='#ffdce31a';c.lineWidth=.3+random()*.8;c.stroke();
  }
  // Keep the stage aligned to the orthographic framing on portrait screens.
  function winterPlate(){
    const velvet=theme==='nocturne',moon=theme==='moon'
    const shore=500+2020/Math.max(innerHeight<560?9.8:7.97,6140/W)
    const cx=W/2, mx=.795*W, my=Math.min(228,shore*.32)
    const mr=Math.min(32,W*.042)
    const atmosphere=velvet?['#080509','#160c12','#31151b','#14090d']:
      moon?['#02091c','#0b2147','#40669b','#101a30']:
           ['#19112f','#584071','#bb748d','#f6ae94']
    band(0,shore+2,...atmosphere)
    if(velvet){
      // Reflections in the dark panes of a candlelit arcade.
      glow(cx,355,390,550,'#a1512640')
      for(const side of [-1,1]){
        for(let x=252;x<cx+180;x+=114+81*random()){
          const px=cx+side*x
          glow(px,180,112,840,'#050307a1')
          glow(px+18,361,18,615,'#d2693324')
          glow(px+33,291,4,420,'#ef98351a')
        }
        for(let i=0;i<10;i++){
          const x=cx+side*(.49+.55*random())*cx, y=shore*(.13+.84*random())
          const r=3+random()**2*19
          glow(x,y,r*6,r*7,'#ec761a25')
          for(let j=0;j<6;j++){
            const X=x+jitter()*r*3,Y=y+jitter()*r*5
            const size=r*(.39+.74*random())
            const lens=c.createRadialGradient(X,Y,0,X,Y,size)
            lens.addColorStop(0,'#ffbd63')
            lens.addColorStop(.68,'#ffaf51')
            lens.addColorStop(.8,'#ffd292')
            lens.addColorStop(1,'#f1903700')
            c.fillStyle=lens;c.globalAlpha=.055+random()**3*.35
            c.fillRect(X-size,Y-size,2*size,2*size)
          }
          c.globalAlpha=1
        }
      }
      band(shore-156,shore,'#14090d00','#12090de0')
    }else{
      // Fine points remain subdued so the glass highlights read in front.
      for(let i=0;i<W*.18;i++){
        const x=random()*W,y=random()*400,r=.29+random()**6*1.2
        c.globalAlpha=(.17+random()*.59)*(1-y/460)
        if(r>1.1)glow(x,y,10,10,'#fff2d885')
        c.fillStyle='#fff8f1';c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
      }
      c.globalAlpha=1
      if(moon){
        glow(mx,my,260,230,'#83bcff68')
        glow(mx,my,mr*2.5,mr*2.5,'#d2e5fc89')
        const disc=c.createRadialGradient(mx-.4*mr,my-.5*mr,0,mx,my,mr)
        disc.addColorStop(0,'#fff8ed');disc.addColorStop(.93,'#d1e6fa');disc.addColorStop(1,'#ecf4ff')
        c.fillStyle=disc;c.beginPath();c.arc(mx,my,mr,0,Math.PI*2);c.fill()
        for(let j=0;j<45;j++){
          const angle=random()*6.28, d=.75*mr*Math.sqrt(random()), r=(.06+.18*random())*mr
          glow(mx+d*Math.cos(angle),my+d*Math.sin(angle),r,r,'#4863992b')
        }
      }else{
        glow(.24*W,.78*shore,453,262,'#ffa27dc1')
        glow(.2*W,.73*shore,150,76,'#ffe6beaa')
      }
      // Frayed horizontal high clouds, broken up by multiple scales of noise.
      for(let i=0;i<W*.75;i++){
        const x=random()*W
        const y=320+jitter()*158+46*n(x/280,2)+18*n(x/78,4)
        const r=26+random()**2*118
        glow(x,y,r,3+random()**2*20,moon?'#96b6e612':'#feb5a620')
      }
      c.save()
      c.translate(0,shore-650)
      ridge(70,x=>395+jitter()*24,.98,moon?'#29466c':'#83526c')
      if(moon)mountains(true)
      band(382,516,moon?'#7da5d400':'#eaae9e00',moon?'#7394baba':'#f5bfa7dd')
      for(let k=0;k<3;k++){
        const color=(moon?['#22395b','#132440','#081328']:['#845977','#583f64','#271f3b'])[k]
        const hill=x=>506+k*52-60*Math.abs(2*x/W-1)+19*Math.sin(x*.007+3*k)
        ridge(38,x=>hill(x)+jitter()*4,.5,color)
        c.fillStyle=color
        for(let x=0;x<W;x+=1.3+random()*(2+k)){
          const h=(11+16*k)*(.35+.85*random()+.54*n(x/18,k)),y=hill(x)+10-h
          c.beginPath()
          for(let j=1;j<=7;j++){
            const t=j*h/7,b=t*(.07+.14*random())
            c.moveTo(x,y+t*.41-1);c.lineTo(x-b,y+t);c.lineTo(x,y+t*.8);c.lineTo(x+b,y+t)
          }
          c.fill()
        }
        for(let j=0;j<W*.1;j++){
          const x=random()*W
          glow(x,hill(x)+26+jitter()*21,80+random()*131,6+random()*26,moon?'#9fc9f719':'#f3bac719')
        }
      }
      c.restore()
    }
    const floor=velvet?['#281619','#140c11','#060507']:
      moon?['#243754','#0e1a30','#060a18']:['#543a56','#332337','#150e22']
    band(shore,1000,...floor)
    // Break up reflections into short strips with distance-dependent distortion.
    c.globalAlpha=velvet?.27:.22
    for(let y=shore;y<1000;y+=2){
      const d=y-shore
      c.drawImage(canvas,0,(shore-6-d*.91)*h/1000,w,Math.ceil(h*.004),
        jitter()*(4+d*.08)-40,y,W+80,2.5)
    }
    c.globalAlpha=1
    for(let i=0;i<W*1.35;i++){
      const x=random()*W,y=shore+random()**1.7*(1000-shore)
      c.fillStyle=i%2?'#0a05131d':moon?'#bad6fa13':'#ffd5ab11'
      c.fillRect(x,y,random()**3*81,.3+random()*.78)
    }
    glow(cx,shore,W*1.35,16,moon?'#839eca31':velvet?'#13090df2':'#985d8634')
    glow(cx,shore+63,394,93,moon?'#9cc9f74f':'#ffa9654d')
    glow(cx,shore+73,271,36,'#080409d9')
    glow(cx,shore+74,195,15,'#020107af')
    const vignette=c.createRadialGradient(cx,476,Math.min(cx*.68,317),cx,476,Math.hypot(cx,523))
    vignette.addColorStop(0,'#05041200');vignette.addColorStop(1,'#03020aaf')
    c.fillStyle=vignette;c.fillRect(0,0,W,1000)
  }
}
