// Local, muted study excerpts. Use the browser's native video decoder.
// Preserve the time of the current shot as the overview opens into a project.
const shotTime=new Map()
function clipSource(video,id){
 return video.canPlayType('video/mp4; codecs="avc1.42E01E"')?media[id]:media[id+'Alt']
}
function filmLink(w){
 const key=w===r[1]?'wave':w===r[3]?'leap':''
 if(!key)return ''
 return '<button class="watch" data-film="'+key+'" aria-haspopup="dialog"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="none" stroke="currentColor"/><path d="M8 6.5 14 10 8 13.5Z" fill="currentColor"/></svg>'+(key==='leap'?tr('跳躍を見比べる','Compare jumps'):tr('実験映像を見る','Watch the experiment'))+'</button>'
}
function openFilm(key){
 const d=$('#film'),jump=key==='leap'
 d.innerHTML='<div class="papers-head"><h2 id="filmTitle">'+(jump?tr('ドローンジャンプ','Drone Jump'):tr('Unitree G1の遠隔操作','Teleoperating the Unitree G1'))+'</h2>'+closeButton+'</div><video playsinline controls muted loop aria-label="'+tr('実験映像','Experiment video')+'"></video><p>'+(jump?tr('左がドローンを背負った跳躍、右が通常の跳躍です。','The jump on the left uses a backpack drone. The one on the right is unassisted.'):tr('右の操作者が手を振ると、左のG1が同じ動きをします。','When the operator on the right waves, the G1 on the left mirrors the gesture.'))+'</p>'
 const v=d.querySelector('video')
 v.style.aspectRatio=jump?'1024/522':'16/9'
 v.muted=true;v.poster=media[key+'Poster'];v.src=clipSource(v,key)
 d.onclose=()=>{v.pause();v.removeAttribute('src');v.load();d.replaceChildren();window.dispatchEvent(new Event('motionchange'))}
 d.showModal()
 window.dispatchEvent(new Event('motionchange'))
 v.play().catch(()=>{})
}
function localMotion(sky){
 const orbs=Array.from(sky.querySelectorAll('.orb')),dots=Array.from(sky.querySelectorAll('.rings circle'))
 const phases=[.52,2.36,4.02,.35,2.75,0,4.72]
 let raf=0,t=0,prev=0,visible=false
 const run=()=>visible&&!document.hidden&&!pausedCloud&&!mapOpen()&&!reduce.matches
 function orbit(now){
  raf=0
  if(!run())return
  if(now-prev>30){
   const dt=prev?Math.min(80,now-prev)/1000:0
   t+=dt
   prev=now
   const size=Math.min(sky.clientWidth/860,1.35)
   orbs.forEach(el=>{
    const i=+el.dataset.planet
    if(el.matches(':hover,:focus-visible'))return
    const angle=phases[i]+=dt*(i===5?.19:.215+i*.017)
    const radius=(i===5?7:i===0||i===3?13:17)*size
    const u=radius*Math.cos(angle),v=radius*.56*Math.sin(angle)
    el.style.translate=(u+.25*v).toFixed(2)+'px '+(v-.3*u).toFixed(2)+'px'
   })
   dots.forEach((dot,i)=>{
     const angle=2.98+Math.PI*i+t*.12
     dot.setAttribute('cx',480+480*Math.cos(angle))
     dot.setAttribute('cy',252+102*Math.sin(angle))
   })
  }
  raf=requestAnimationFrame(orbit)
 }
 function resume(){
  if(run()&&!raf){prev=0;raf=requestAnimationFrame(orbit)}
  if(!run()){cancelAnimationFrame(raf);raf=0}
 }
 const io=new IntersectionObserver(([r])=>{visible=r.isIntersecting;resume()})
 io.observe(sky);window.addEventListener('motionchange',resume)
 document.addEventListener('visibilitychange',resume);reduce.addEventListener('change',resume)
 return {destroy(){
  io.disconnect();cancelAnimationFrame(raf);window.removeEventListener('motionchange',resume)
  document.removeEventListener('visibilitychange',resume);reduce.removeEventListener('change',resume)
 }}
}
// The rig moves slightly from side to side as the robot waves. Track the
// blue visor, overhead camera and orange finger caps in the actual shot.
// All of the visible robot pixels still come from the original film.
function g1Layer(){
 const N=454,layer=document.createElement('canvas'),mask=document.createElement('canvas')
 layer.width=layer.height=mask.width=mask.height=N
 const ctx=layer.getContext('2d',{willReadFrequently:true}),m=mask.getContext('2d')
 const shoulder=new Path2D('M254 185 Q254 204 237 207 L208 216 Q191 220 200 239 L217 234 225 248 227 291 244 332 254 333 253 351 245 359 245 377 Q207 376 206 427 L204 454 347 454 342 394 Q339 373 301 374 L300 357 291 348 289 332 300 329 312 306 316 243 Q329 240 319 255 L317 279 320 310 326 335 332 365 350 365 348 328 343 314 343 294 341 272 344 250 Q357 215 322 214 L291 207 282 189 Z')
 const face=new Path2D('M248 146 Q269 129 290 145 L288 169 Q283 197 268 196 Q251 196 247 163 Z M237 132 L236 127 301 127 300 151 295 151 295 132 243 132 243 151 237 151 Z')
 const stillHand=new Path2D('M332 336 L365 332 372 320 378 317 392 318 394 323 383 325 380 332 405 331 Q413 329 414 338 L420 350 Q425 356 417 359 L397 367 373 368 360 361 337 364 Z')
 const sensor=new Path2D('M-8 104 L-12 51 Q-13 43 -2 43 Q9 43 10 52 L13 104 5 104 6 131 -2 131 -3 104 Z')
 function stroke(w,...pts){
  m.lineWidth=w;m.beginPath();m.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)m.lineTo(pts[i],pts[i+1])
  m.stroke()
 }
 return (frame,width)=>{
  const k=width/1280
  ctx.drawImage(frame,228*k,96*k,N*k,N*k,0,0,N,N)
  const data=ctx.getImageData(0,0,N,N),p=data.data
  let n=0,u=0,v=0,blue=0,center=0,h=0,top=0
  for(let y=58;y<315;y++){
   if((y>=88&&y<136)||(y>=190&&y<246))continue
   const end=y<88?299:y<190?315:338
   for(let x=y<246?231:28;x<end;x++){
    const j=(y*N+x)*4,R=p[j],G=p[j+1],B=p[j+2]
    if(y>245&&R>G+37&&R>B+32){n++;u+=x;v+=y}
    if(y>=136&&y<190&&B>R+47){blue++;center+=x}
    if(y<88&&R<140){h++;top+=x}
   }
  }
  const shift=(blue?center/blue:269)-269,offset=h?top/h:265
  const x=n?u/n:122,y=n?v/n:264
  const f=Math.max(0,Math.min(1,(x-54)/264))
  const wrist=132+f*103,wy=334+f*10
  const elbow=174+25*f,ey=292+17*f
  m.clearRect(0,0,N,N);m.save();m.lineCap='round';m.lineJoin='round'
  m.save();m.translate(offset,0);m.fill(sensor);m.restore()
  m.save();m.translate(shift,0);m.fill(face);m.restore()
  m.save();m.translate(shift*.39,0);m.fill(shoulder);m.restore()
  m.save();m.translate(shift*.73,0);m.fill(stillHand);m.restore()
  stroke(32,211+shift*.4,232,elbow,ey,wrist,wy)
  stroke(32,wrist,wy,.6*x+.4*wrist,.6*y+.4*wy)
  stroke(39,.27*x+.73*wrist,.27*y+.73*wy,.77*x+.23*wrist,.77*y+.23*wy)
  stroke(18,.74*x+.26*wrist,.74*y+.26*wy,x,y)
  stroke(13,x-12,y-1,x+14,y+2)
  m.restore()
  // Suppress the light wall at the edges of the fast-moving hand.
  for(let y=246;y<359;y++){
   for(let x=23;x<230;x++){
    const j=(y*N+x)*4,white=Math.min(p[j],p[j+1],p[j+2])
    const border=y<270?192:y<289?206:225
    const floor=(x>177&&y<280||x>112&&y>287)?199:150
    p[j+3]=Math.abs(p[j]-p[j+2])>27?255:Math.max(floor,(border-white)*13)
   }
  }
  ctx.putImageData(data,0,0)
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over'
  return layer
 }
}
function filmWorld(canvas,a,drawPins){
 const robot=a.i===0,ride=a.i===5
 const id=robot?'wave':ride?'journey':'leap'
 const video=document.createElement('video'),poster=new Image(),view=new Image()
 const cut=robot?g1Layer():null
 const ctx=canvas.getContext('2d',{alpha:false})
 let W=0,raf=0,last=0,shown=false,dead=false,ready=false,angle=0,goal=0,backdrop=null,polish=null,changed=true
 video.muted=video.defaultMuted=true;video.playsInline=true;video.loop=true
 video.preload='auto';video.disablePictureInPicture=true
 video.className='film-source';video.tabIndex=-1;video.setAttribute('aria-hidden','true')
 canvas.parentNode.append(video)
 const moving=()=>!dead&&!pausedCloud&&shown&&!document.hidden&&!mapOpen()&&!reduce.matches&&!document.getElementById('film').open
 const surface=draw=>{
  const c=document.createElement('canvas');c.width=c.height=W;const p=c.getContext('2d')
  p.scale(W/1000,W/1000);draw(p);return c
 }
 function radial(p,x,y,r,stops){
  const g=p.createRadialGradient(x,y,0,x,y,r)
  for(const [n,color] of stops)g.addColorStop(n,color)
  p.fillStyle=g;p.fillRect(0,0,1000,1000)
 }
 function plates(){
  if(!W)return
  if(robot)backdrop=surface(p=>{
    p.fillStyle='#101f34';p.fillRect(0,0,1000,1000)
    if(view.naturalWidth){
     p.save();p.globalCompositeOperation='luminosity';p.globalAlpha=.49
     p.drawImage(view,-230,75,1490,810);p.restore()
    }
    radial(p,535,390,537,[[0,'#001129bc'],[.59,'#0e204166'],[1,'#010617e9']])
    p.save();p.translate(500,509);p.rotate(-.255)
    for(let i=0;i<13;i++){
     p.beginPath();p.ellipse(0,0,516,18+i*38,0,0,Math.PI*2)
     p.lineWidth=i===5?2.1:1.35;p.strokeStyle=i===5?'#ffe5a29c':'#b3d4ff60';p.stroke()
     p.beginPath();p.ellipse(0,0,502*Math.sin(.12*(i+1)),512,0,0,Math.PI*2)
     p.strokeStyle='#aed5fd49';p.lineWidth=1;p.stroke()
    }
    p.restore()
  })
  polish=surface(p=>{
   if(ride){
    p.save();p.translate(505,650);p.rotate(-.29)
    for(let i=0;i<5;i++){
     p.beginPath();p.ellipse(0,0,606,150+i*21,0,.15,Math.PI-.3)
     p.lineWidth=i===3?2.9:1.45;p.strokeStyle=i===3?'#fff4bdcc':'#e0f9ed75';p.stroke()
    }
    p.restore()
   }
   if(robot)radial(p,568,336,107,[[0,'#15a0ff32'],[.7,'#0f8fff12'],[1,'#1092ff00']])
   const shade=ride?'031318':robot?'030d1e':'1c1010'
   radial(p,500,495,506,[[0,'#0000'],[.52,'#0000'],[.73,'#'+shade+'2b'],[.9,'#'+shade+'8d'],[.98,'#010816dc'],[1,'#03060cee']])
   radial(p,500,500,500,[[0,'#fff0'],[.927,'#fff0'],[.99,'#cce8ff39'],[1,'#e3f3ff9f']])
   radial(p,331,28,213,[[0,'#e2f3ff42'],[1,'#e2f3ff00']])
   const gloss=p.createLinearGradient(182,60,841,790)
   ;[[0,'#fff'],[.22,'#f9f9f9bf'],[.57,'#addefa30'],[1,'#b8daff60']].forEach(([k,col])=>gloss.addColorStop(k,col))
   p.lineWidth=6;p.strokeStyle=gloss;p.beginPath();p.arc(500,500,497,0,2*Math.PI);p.stroke()
  })
  changed=true;resume()
 }
 function draw(){
  if(!W||!polish||dead)return
  const src=ready&&video.readyState>=2?video:poster
  const vw=src.videoWidth||src.naturalWidth,vh=src.videoHeight||src.naturalHeight
  if(!vw)return
  ctx.setTransform(W/1000,0,0,W/1000,0,0)
  if(robot){
   ctx.drawImage(backdrop,0,0,1000,1000)
   ctx.drawImage(cut(src,vw),-75-angle*85,-31,1160,1160)
   if(drawPins)drawPins([[.338-angle*.126,.33+angle*.13],[.845-angle*.127,.546-angle*.146]])
  }else if(ride){
   ctx.drawImage(src,(vw-vh)*(.37+angle*.49),0,vh,vh,0,0,1000,1000)
   if(drawPins)drawPins([[.307-angle*.12,.35+angle*.15],[.802-angle*.094,.616-angle*.18]])
  }else{
   const k=vw/1024
   ctx.drawImage(src,55*k,0,538*k,vh,0,0,1000,1000)
   if(drawPins)drawPins([[.756,.603]])
  }
  ctx.drawImage(polish,0,0,1000,1000)
 }
 function frame(now){
  raf=0
  if(dead)return
  const dt=Math.min(90,now-last)
  if(changed||dt>39||angle!==goal){
    if(reduce.matches||Math.abs(goal-angle)<.0008)angle=goal
    else angle+=(goal-angle)*(1-Math.exp(-dt*.007))
    draw();last=now;changed=false
  }
  if(angle!==goal||moving()&&!video.paused)resume()
 }
 function resume(){if(!dead&&!raf)raf=requestAnimationFrame(frame)}
 function sync(){
  if(moving()){
   video.playbackRate=robot?.62:ride?.84:.86
   if(video.paused)video.play().catch(()=>{})
  }else video.pause()
  resume()
 }
 video.onloadedmetadata=()=>{if(!reduce.matches)video.currentTime=shotTime.get(id)??(id==='leap'?2.15:id==='wave'?.72:0)
  else video.currentTime=id==='leap'?2.2:id==='wave'?.84:0}
 video.onloadeddata=video.onplaying=video.onseeked=()=>{ready=true;changed=true;resume()}
 video.onerror=()=>{if(!dead&&video.getAttribute('src')!==media[id+'Alt']){video.src=media[id+'Alt'];sync()}}
 poster.onload=()=>{changed=true;resume()}
 poster.src=media[id+'Poster']
 if(robot){view.onload=plates;view.src=media.pov}
 video.src=clipSource(video,id)
 const io=new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;sync()})
 io.observe(canvas)
 const ro=new ResizeObserver(()=>{
  const size=Math.min(800,Math.round(canvas.clientWidth*Math.min(2,Math.max(devicePixelRatio,1.55))))
  if(size&&W!==size){canvas.width=canvas.height=W=size;plates()}
 })
 ro.observe(canvas)
 window.addEventListener('motionchange',sync);document.addEventListener('visibilitychange',sync)
 reduce.addEventListener('change',sync)
 return {to(i){goal=i;resume()},destroy(){
  dead=true;io.disconnect();ro.disconnect();cancelAnimationFrame(raf)
  if(ready)shotTime.set(id,video.currentTime)
  window.removeEventListener('motionchange',sync);document.removeEventListener('visibilitychange',sync)
  reduce.removeEventListener('change',sync)
  video.pause();video.removeAttribute('src');video.load();video.remove()
 }}
}
