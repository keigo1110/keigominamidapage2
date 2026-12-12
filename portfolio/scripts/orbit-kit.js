// Port the navigation's measured pill and the original stiffness, mass and damping.
function glassNavigation(){
 const host=$('.tabs'),pill=host.querySelector('.nav-liquid-glass')
 host.prepend(pill)
 const state=[0,0],goal=[0,0],velo=[0,0]
 let frame=0,last=0,ready=false
 function paint(){
  pill.style.transform='translate3d('+state[0]+'px,0,0)'
  pill.style.width=state[1]+'px'
 }
 function move(t){
  frame=0
  const dt=Math.min(.06,Math.max(.003,(t-last)/1000));last=t
  let done=true
  for(let j=0;j<2;j++){
   for(let i=0;i<16;i++){
    velo[j]+=((goal[j]-state[j])*360-velo[j]*32)/.85*dt/16
    state[j]+=velo[j]*dt/16
   }
   if(Math.abs(state[j]-goal[j])>.03||Math.abs(velo[j])>.5)done=false
  }
  if(done||reduce.matches){state.splice(0,2,...goal);velo.fill(0)}
  else frame=requestAnimationFrame(move)
  paint()
 }
 function update(instant=false){
  const link=host.querySelector('[aria-current]')
  if(!link)return
  goal[0]=link.offsetLeft;goal[1]=link.offsetWidth
  if(instant||!ready||reduce.matches){
   cancelAnimationFrame(frame);frame=0;ready=true;state.splice(0,2,...goal);velo.fill(0);paint()
  }else if(!frame){last=performance.now();frame=requestAnimationFrame(move)}
 }
 const ro=new ResizeObserver(()=>update(true));ro.observe(host)
 host.querySelectorAll('a').forEach(el=>ro.observe(el))
 return update
}
let skyItems=[],illustration,zoomView
function cleanSky(){
 skyItems.forEach(t=>t.destroy());skyItems=[]
 illustration?.destroy();illustration=null
}
function world(canvas,a,drawPins){
 if([0,2,5].includes(a.i))return filmWorld(canvas,a,drawPins)
 if(a.i===1)return createCloud(canvas,drawPins)
 if(a.i===3||a.i===4){
  const images=a.projects.map(w=>media[w.id])
  return drawPins?createPanorama(canvas,images,drawPins,(i,auto)=>navigate(a.projects[i].id,auto?'cycle':'push')):createPanorama(canvas,images)
 }
 return bookWorld(canvas,drawPins)
}
function renderOverview(){
 skyItems.push($('.sky .k0, .sky .k3')?solarOrbit($('.sky')):localMotion($('.sky')))
 for(const c of all('.orb canvas'))skyItems.push(world(c,areas[+c.parentElement.dataset.planet]))
 const small=$('.piece .reconstruction')
 if(small)skyItems.push(createCloud(small,undefined,true))
}
// A click pins only this project. A deliberate pause via the transport
// carries across pages, as does the OS motion preference.
let pinnedHere=false
function setMotionPaused(value,local=false){
 if(pausedCloud===value)return
 pinnedHere=value&&local
 pauseField()
 document.documentElement.classList.toggle('still',pausedCloud)
 const btn=$('.controlCloud')
 if(btn)paintTransport(btn)
 clouds.forEach(fn=>fn())
 window.dispatchEvent(new Event('motionchange'))
}
const motionLabel=paused=>paused?tr('アニメーションを再生','Play animation'):tr('アニメーションを一時停止','Pause animation')
function paintTransport(b){
 const hint=$('.move-globe')
 if(hint)hint.textContent=hint.dataset.gesture+(reduce.matches?'':tr('　'+hint.dataset.action+'で'+(pausedCloud?'再生':'一時停止'),' · '+hint.dataset.action+(pausedCloud?' to resume rotation':' to pause rotation')))
 b.title=motionLabel(pausedCloud)
 b.setAttribute('aria-label',b.title)
 b.innerHTML='<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'+(pausedCloud?'M6 4L16 10L6 16Z':'M5 4h3v12H5ZM12 4h3v12h-3Z')+'"/></svg>'
}
function installPause(){
 const container=$('.sky')||$('.planetView')
 if(!container)return
 const b=document.createElement('button')
 b.className='controlCloud'
 b.onclick=()=>setMotionPaused(!pausedCloud)
 paintTransport(b);container.append(b)
}
