const starMark='<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-30 16 16)" stroke="currentColor" stroke-width="1.45" fill="none"><ellipse cx="16" cy="16" rx="15" ry="6"/><path d="M7 11A10 10 0 1 1 6.5 18"/></g><circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="4.2" cy="18.1" r="2.2" fill="currentColor"/></svg>'
function solarOrbit(sky){
 sky.classList.add('solar')
 const ring=sky.querySelector('.rings')
 const worlds=[...sky.querySelectorAll('.orb')].map(el=>{
  const tag=el.querySelector('.tag'),rear=tag.cloneNode(true)
  rear.setAttribute('aria-hidden','true');el.append(rear)
  return {el,tag,rear}
 })
 const lights=solarLights(sky,worlds)
 const tau=2*Math.PI,cos=Math.cos,sin=Math.sin
 const center=sky.appendChild(document.createElement('i'))
 center.className='sun';center.setAttribute('aria-hidden','true')
 let phase=1.84,w,h,size,prev=0,raf=0,visible=true,drag=null,blocked=0,velocity=1
 function point(a){
  const z=sin(a),u=cos(a)
  return [(u*.278-z*.106)*w,(u*.135+z*.209)*h,z]
 }
 function resize(){
  w=sky.clientWidth;h=sky.clientHeight
  if(!w||!h)return
  size=worlds[0].el.offsetWidth
  worlds.forEach(k=>{k.tw=k.tag.offsetWidth;k.th=k.tag.offsetHeight})
  ring.setAttribute('viewBox','0 0 '+w+' '+h)
  const make=(start,end,f)=>{
   const pts=[]
   for(let j=0;j<=144;j++){
    const [x,y]=point(start+(end-start)*j/144)
    pts.push((w*.5+x*f).toFixed(1)+','+(h*.477+y*f).toFixed(1))
   }
   return 'M'+pts.join('L')
  }
  ring.innerHTML='<g fill="none" stroke-linecap="round"><path stroke="#ebce9644" stroke-width=".85" d="'+make(0,tau,1)+'"/><path stroke="#ffe6bc60" stroke-width="1.1" d="'+make(0,Math.PI,1)+'"/><path stroke="#c3dcff26" stroke-width=".9" stroke-dasharray="1 6" d="'+make(1.28,5.95,1.09)+'"/><path stroke="#ffe1a62c" stroke-width=".8" d="'+make(.36,2.27,.947)+'"/></g>'
  draw()
 }
 function draw(){
  if(!w)return
  lights(phase,point,w,h)
  worlds.forEach(({el,tag,rear,tw,th},i)=>{
   const a=phase+i*tau/3
   const [dx,dy,z]=point(a)
   const x=w*.5+dx,y=h*.477+dy,depth=(1+z)*.5
   const scale=.487+.513*Math.pow(depth,1.36)
   const r=size*scale/2
   el.style.transform='translate(-50%,-50%) translate3d('+dx.toFixed(2)+'px,'+dy.toFixed(2)+'px,0) scale('+scale.toFixed(5)+')'
   el.style.zIndex=2+Math.round(depth*5)
   const tx=Math.max(tw*.5+2,Math.min(w-tw*.5-2,x+dx*.107))
   const mix=active()?Math.min(1,Math.max(0,.5+dy/(.029*h))):Number(dy>=0)
   for(const face of [1,-1]){
    const label=face>0?tag:rear,alpha=face>0?mix:1-mix
    label.style.opacity=alpha
    label.style.visibility=alpha>0?'visible':'hidden'
    label.style.pointerEvents=alpha>.52?'auto':'none'
    const offset=face*(r+th*.5+Math.max(1,w*.005)+5*(1-alpha))
    label.style.transform='translate(-50%,-50%) scale('+(1/scale).toFixed(5)+') translate3d('+(tx-x).toFixed(2)+'px,'+offset.toFixed(2)+'px,0)'
   }
  })
 }
 const active=()=>visible&&!pausedCloud&&!reduce.matches&&!document.hidden&&!document.querySelector('dialog[open]')
 function loop(now){
  raf=0
  if(!active()||drag)return
  const dt=prev?Math.min(.12,(now-prev)*.001):0
  prev=now
  const desired=sky.querySelector('.orb:focus-visible')?0:1
  velocity+=(desired-velocity)*(1-Math.exp(-dt*(desired?5:22)))
  phase+=dt*tau/24*velocity
  if(velocity>.002)draw()
  raf=requestAnimationFrame(loop)
 }
 function resume(){
  if(active()&&!drag&&!raf){prev=0;raf=requestAnimationFrame(loop)}
  else if(!active()){cancelAnimationFrame(raf);raf=0;draw()}
 }
 function down(e){
  if(e.button!==0||!e.isPrimary||e.target.closest('button'))return
  drag={x:e.clientX,y:e.clientY,phase,id:e.pointerId};velocity=0
 }
 function move(e){
  if(!drag)return
  if(e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x
  if(Math.abs(dx)<5&&!drag.moved)return
  if(!drag.moved){sky.setPointerCapture(e.pointerId);drag.moved=true;sky.classList.add('grabbing')}
  phase=drag.phase-dx/w*tau*.84
  draw()
 }
 function up(e){
  if(!drag||e.pointerId!==drag.id||e.type==='lostpointercapture'&&e.target!==sky)return
  if(drag.moved)blocked=performance.now()+250
  drag=null;sky.classList.remove('grabbing');resume()
 }
 function click(e){
  if(e.detail&&performance.now()<blocked&&!e.target.closest('button')){
   e.preventDefault();e.stopImmediatePropagation()
  }
 }
 const io=new IntersectionObserver(([v])=>{visible=v.isIntersecting;resume()})
 const ro=new ResizeObserver(resize)
 const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['click',click,true]]
 events.forEach(args=>sky.addEventListener(...args))
 sky.ondragstart=e=>e.preventDefault()
 io.observe(sky);ro.observe(sky);document.addEventListener('close',resume,true)
 window.addEventListener('motionchange',resume);reduce.addEventListener('change',resume)
 document.addEventListener('visibilitychange',resume)
 resize();resume()
 document.fonts.ready.then(()=>{if(sky.isConnected)resize()})
 return {destroy(){
  document.removeEventListener('close',resume,true);io.disconnect();ro.disconnect();cancelAnimationFrame(raf)
  events.forEach(args=>sky.removeEventListener(...args))
  window.removeEventListener('motionchange',resume);reduce.removeEventListener('change',resume)
  document.removeEventListener('visibilitychange',resume)
 }}
}
function installBirth(first){
 const sky=$('.sky')
 const replay=document.createElement('button')
 replay.className='reignite'
 replay.title=tr('オープニングを再生','Replay intro')
 replay.setAttribute('aria-label',replay.title)
 replay.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.45"><path d="M7 3.5V8H2.5M4 7a9 9 0 1 1-.8 8.3"/><path fill="currentColor" stroke="none" d="m12.5 6.5 1.2 4.3L18 12l-4.3 1.2-1.2 4.3-1.2-4.3L7 12l4.3-1.2Z"/></svg>'
 sky.append(replay)
 let controller
 function ignite(){
  if(!sky.isConnected||document.hidden||reduce.matches||pausedCloud)return
  controller?.destroy()
  controller=birth(sky)
 }
 replay.onclick=ignite
 if(first&&sky.getBoundingClientRect().top<innerHeight)ignite()
 skyItems.push({destroy(){controller?.destroy()}})
}
