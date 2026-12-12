// Model the two faces of the archive from its real, unfolded jacket.
function bookWorld(canvas,drawPins){
 const image=new Image(),g=canvas.getContext('2d'),box=canvas.parentElement
 const layer=document.createElement('canvas'),bg=layer.getContext('2d')
 let visible=false,dead=false,drag=null,frame=0,last=0,lastDrop=-Infinity,yaw=.2,pitch=.22,active=false
 const thumb=!drawPins
 const removeControls=thumb?null:artworkControls(box)
 const moving=()=>!reduce.matches&&!pausedCloud&&!mapOpen()
 function prepare(){
  const n=canvas.clientWidth
  if(!image.naturalWidth||!n||dead)return
  const width=Math.min(900,Math.max(320,Math.round(n*2)))
  if(canvas.width===width&&layer.width===width)return
  canvas.width=canvas.height=layer.width=layer.height=width
  bg.scale(width/1000,width/1000)
  const light=bg.createRadialGradient(255,140,10,255,140,885)
  light.addColorStop(0,'#77818c');light.addColorStop(.59,'#152033');light.addColorStop(1,'#050916')
  bg.fillStyle=light;bg.fillRect(0,0,1000,1000)
  bg.globalAlpha=.145;bg.drawImage(image,0,0,507,757,-10,-182,1060,1483);bg.globalAlpha=1
  bg.save();bg.translate(482,493);bg.rotate(-.255)
  for(let n=0;n<5;n++){
   bg.beginPath();bg.ellipse(0,0,544,224+n*16,0,0,Math.PI*2)
   bg.lineWidth=1;bg.strokeStyle='#d6dce385';bg.stroke()
  }
  bg.restore()
  let seed=44
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let k=0;k<490;k++){
   bg.fillStyle=k%4===1?'#ffeba4ad':'#eff4ff9e'
   bg.beginPath();bg.arc(rnd()*1000,rnd()*1000,rnd()*1.5,0,Math.PI*2);bg.fill()
  }
  const shine=bg.createRadialGradient(500,500,230,500,500,500)
  ;[[0,'#04081800'],[.76,'#01050a62'],[.937,'#00081bc5'],[.985,'#9ba9c541'],[1,'#f6fbffbc']].forEach(([n,c])=>shine.addColorStop(n,c))
  bg.fillStyle=shine;bg.fillRect(0,0,1000,1000)
  bg.beginPath();bg.arc(500,500,498,0,2*Math.PI);bg.lineWidth=4;bg.strokeStyle='#d0e6ff55';bg.stroke()
  active=true;draw();schedule()
 }
 function draw(){
  if(!active||dead)return
  const ratio=canvas.width/1000
  g.setTransform(ratio,0,0,ratio,0,0)
  g.drawImage(layer,0,0,1000,1000)
  g.translate(500,500);g.rotate(-.124)
  const s=Math.sin(yaw),c=Math.cos(yaw),u=Math.sin(pitch),v=Math.cos(pitch)
  const X=[c,s*u,-s*v],Y=[0,v,u],Z=[s,-c*u,c*v]
  function plane(A,B,C,signedDistance,w,h,fn){
   const side=signedDistance<0?-1:1
   if(C[2]*side<=.0002)return
   g.save()
   g.transform(A[0]*side,A[1]*side,B[0],B[1],signedDistance*C[0],signedDistance*C[1])
   g.translate(-w/2,-h/2);fn(w,h);g.restore()
  }
  // Paper edges and spine are distinct from either cover.
  function edge(w,h){
   const along=w>h
   g.fillStyle=along?'#b8b4b0':'#d5d4ce';g.fillRect(-1,-1,w+2,h+2)
   for(let j=1;j<79;j+=3){
    g.fillStyle=j%2?'#58596373':'#fffdf4aa'
    if(along)g.fillRect(0,j,w,1.3)
    else g.fillRect(j,0,1.3,h)
   }
  }
  for(const sign of [-1,1]){
   plane(X,Z,Y,sign*351,500,80,edge)
   plane(Z,Y,X,sign*250,80,702,sign>0?edge:(w,h)=>{
    const grad=g.createLinearGradient(0,0,w,0)
    grad.addColorStop(0,'#b1b3b4');grad.addColorStop(.28,'#fafafa');grad.addColorStop(1,'#9b9a99')
    g.fillStyle=grad;g.fillRect(-1,-1,w+2,h+2)
   })
   plane(X,Y,Z,sign*40,500,702,(w,h)=>{
    g.drawImage(image,sign>0?541:0,0,539,757,0,0,w,h)
    const sheen=g.createLinearGradient(0,0,w,0)
    sheen.addColorStop(0,'#14182069');sheen.addColorStop(.022,'#ffffff66')
    sheen.addColorStop(.037,'#34333635');sheen.addColorStop(.07,'#ffffff00')
    sheen.addColorStop(1,'rgba(6,13,20,'+Math.min(.58,.48*(1-Math.abs(Z[2])))+')')
    g.fillStyle=sheen;g.fillRect(0,0,w,h)
   })
  }
 }
 function tick(now){
  frame=0
  if(document.hidden||drag||!moving()||dead)return
  if(!last||now-last>=33){
   const delta=last?Math.min(now-last,90):0
   last=now
   // Linger over both covers, moving briskly through the narrow spine.
   // The normalisation gives the book the same 45 s orbit as the other works.
   const k=.52, speed=(1-k*Math.cos(2*yaw))/Math.sqrt(1-k*k)
   yaw+=delta*(2*Math.PI/45000)*speed
   pitch+=(.19+.08*Math.sin(yaw)-pitch)*(1-Math.exp(-delta*.002))
   if(visible)draw()
  }
  schedule()
 }
 function schedule(){
  if(active&&!dead&&!document.hidden&&moving()&&!drag&&!frame)frame=requestAnimationFrame(tick)
 }
 function motion(){
  cancelAnimationFrame(frame)
  frame=last=0
  schedule()
 }
 function down(e){
  if(e.button!==0||e.isPrimary===false||drag)return
  const r=canvas.getBoundingClientRect()
  if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)>r.width/2)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,w:r.width,yaw,pitch,moved:false}
  canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
 }
 function move(e){
  if(!drag||e.pointerId!==drag.id)return
  if(!drag.moved){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
   drag.moved=true
   pauseArtwork()
  }
  yaw=drag.yaw+(e.clientX-drag.x)*5.7/drag.w
  pitch=Math.max(-1.42,Math.min(1.42,drag.pitch-(e.clientY-drag.y)*3.7/drag.w))
  draw()
 }
 function up(e){
  if(!drag||e.pointerId!==drag.id)return
  if(drag.moved)lastDrop=performance.now()
  drag=null;canvas.style.cursor='grab';last=0;schedule()
 }
 function blockClick(e){
  if(e.detail&&performance.now()-lastDrop<240){e.preventDefault();e.stopImmediatePropagation()}
 }
 const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['click',blockClick]]
 if(!thumb){
  box.classList.add('archiveBook')
  events.forEach(([name,fn])=>canvas.addEventListener(name,fn))
  drawPins([[.162,.58]])
 }
 const io=new IntersectionObserver(entries=>{
  visible=entries[entries.length-1].isIntersecting
  if(visible)draw()
 })
 const ro=new ResizeObserver(prepare);io.observe(canvas);ro.observe(canvas)
 window.addEventListener('motionchange',motion);reduce.addEventListener('change',motion)
 document.addEventListener('visibilitychange',motion)
 image.onload=prepare;image.src=media.artwork9
 return {to(){},destroy(){
  dead=true;io.disconnect();ro.disconnect();cancelAnimationFrame(frame)
  removeControls?.()
  if(!thumb)events.forEach(([name,fn])=>canvas.removeEventListener(name,fn))
  window.removeEventListener('motionchange',motion);reduce.removeEventListener('change',motion)
  document.removeEventListener('visibilitychange',motion)
 }}
}
