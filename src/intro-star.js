// A floating cut crystal with long axial facets and a slowly turning inner fire.
function drawIntroStar(c,time){
 const {PI,cos,sin}=Math
 const beat=.94+.06*cos(time*5)
 c.save()
 c.scale(beat,beat)
 const haze=c.createRadialGradient(0,0,0,0,0,158)
 for(const [t,a] of [[0,.98],[.14,.61],[.39,.23],[1,0]])haze.addColorStop(t,`rgba(255,167,70,${a})`)
 c.fillStyle=haze;c.fillRect(-158,-158,316,316)
 c.lineJoin='round'
 for(let j=0;j<8;j++){
  c.save();c.rotate(j*PI/4)
  const reach=j%2?43:j%4?74:98
  const flash=.5+.5*cos(time*4+j*PI/2)
  for(const s of [-1,1]){
   const facet=c.createLinearGradient(0,0,0,-reach)
   facet.addColorStop(0,'#fffdf3')
   facet.addColorStop(.25,s<0?'#ffe6ab':`rgb(255,${154+flash*78},${66+flash*90})`)
   facet.addColorStop(.8,s<0?'#fff5d6':'#ffcd73')
   facet.addColorStop(1,'#ffffff')
   c.beginPath();c.moveTo(0,0);c.lineTo(s*8,-19)
   c.quadraticCurveTo(s*2,-reach*.33,0,-reach)
   c.closePath();c.fillStyle=facet;c.fill()
   c.strokeStyle='#fff2c988';c.lineWidth=1.2;c.stroke()
  }
  c.restore()
 }
 c.fillStyle='#fffef3'
 c.beginPath();c.arc(0,0,14,0,PI*2);c.fill()
 for(let i=0;i<7;i++){
  const a=i*2.4+time*.88,r=47+14*sin(3*time+i)
  c.beginPath();c.arc(cos(a)*r,sin(a)*r,1.8+sin(i+time*4),0,PI*2);c.fill()
 }
 c.restore()
}
