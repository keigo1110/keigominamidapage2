function mapOpen(){return document.getElementById("universe").open}
// The map is a camera over the seven existing themes. Project titles and URLs
// are taken from the page, including the two ungrouped publications.
const nebulae=[]
function closeUniverse(){
 const d=$('#universe')
 if(d.open)d.close()
 d.cleanup?.()
}
function showUniverse(mode){
 const dialog=$('#universe')
 if(dialog.open)return
 dialog.cleanup?.()
 const restored=mode==='pop'?history.state:null
 if(restored?.base&&current!==restored.base)navigate(restored.base,'pop',restored.y||0)
 if(mode==='push'){
  history.replaceState({y:scrollY},'')
  history.pushState({map:true,base:current,y:scrollY},'','#map')
 }
 const groups=[
  {label:pageName.home,tab:'home',ids:[0,1,2],color:'#b5d9ff',size:.605,axis:-.365},
  {label:pageName.artwork,tab:'artwork',ids:[3,4,6],color:'#f5ca8d',size:.50,axis:.37},
  {label:pageName.startup,tab:'startup',ids:[5],color:'#99dfcf',size:.399,axis:-.23}
 ]
 syncLanguageLink()
 const groupIndex=i=>groups.findIndex(g=>g.ids.includes(i))
 const count=i=>groups[i].ids.reduce((sum,id)=>sum+areas[id].projects.length,0)+(i===0?2:0)
 const icon=(p)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg>'
 const listIcon=icon('M4 6h.5M9 6h11M4 12h.5M9 12h11M4 18h.5M9 18h11')
 const tile=(i)=>'<button class="satellite" data-planet-id="'+i+'" aria-label="'+tr(areas[i].name+'を表示','Show '+areas[i].name)+'" style="--tint:'+groups[groupIndex(i)].color+'"><img draggable="false" alt="" src="'+media['moon'+i]+'"><span>'+areas[i].name+'</span></button>'
 const names=groups.map((g,i)=>'<button class="cluster-name" data-group="'+i+'" style="--tint:'+g.color+'" aria-label="'+tr(g.label+'の一覧を表示','Browse '+g.label)+'"><strong>'+g.label+'</strong><span>'+count(i)+tr('件','')+'</span></button>').join('')
 const panelLinks=items=>items.map((p,i)=>'<a href="#'+p.id+'"><small>'+two(i+1)+'</small><span>'+esc(p.title)+'</span>'+ic('next')+'</a>').join('')
 const section=id=>'<section class="map-section"><button data-planet-id="'+id+'"><img src="'+media['moon'+id]+'" alt=""><b>'+areas[id].name+'</b></button>'+panelLinks(areas[id].projects)+'</section>'
 const whole=i=>groups[i].ids.map(section).join('')+(i===0?'<section class="map-section"><b>'+tr('その他の研究','Other research')+'</b>'+panelLinks([r[5],r[6]])+'</section>':'')
 const index=groups.map((g,i)=>'<div class="map-col" style="--tint:'+g.color+'"><a class="coltitle" href="#'+g.tab+'">'+g.label+'<small>'+count(i)+tr('件','')+'</small></a>'+whole(i)+'</div>').join('')
 const header=$('.top'),anchor=document.createElement('div'),launcher=$('#starMap')
 anchor.style.height='var(--head)'
 anchor.setAttribute('aria-hidden','true')
 header.before(anchor)
 const wasKeyboard=launcher.matches(':focus-visible')
 launcher.setAttribute('aria-expanded','true')
 launcher.setAttribute('aria-label',tr('サイトマップを閉じる','Close site map'))
 launcher.title=tr('サイトマップを閉じる','Close site map')
 const currentTab=header.querySelector('[aria-current]')
 currentTab?.removeAttribute('aria-current')
 dialog.classList.remove('listing','focused')
 dialog.innerHTML='<div class="map-space" tabindex="-1" autofocus><canvas class="stardust" aria-hidden="true"></canvas>'+names+groups.flatMap(g=>g.ids).map(tile).join('')+'</div>'+
 '<div class="map-console"><button aria-label="'+tr('全体に戻る','Reset view')+'" title="'+tr('全体に戻る','Reset view')+'" class="map-home">'+icon('M3 12a9 9 0 1 0 2.1-5.8L3 9M3 4v5h5')+'</button><button class="map-stop"></button></div>'+
 '<aside class="map-sheet" aria-labelledby="mapHeading" hidden></aside><div class="map-index" hidden>'+index+'</div>'
 const tools=document.createElement('div')
 tools.className='map-tools'
 tools.innerHTML='<button class="map-list">'+listIcon+tr('一覧','List')+'</button><button class="map-exit" aria-label="'+tr('閉じる','Close')+'" title="'+tr('閉じる','Close')+'">'+ic('close')+'</button>'
 dialog.prepend(header)
 dialog.append(tools)
 const get=sel=>dialog.querySelector(sel)
 const space=get('.map-space'),canvas=get('.stardust'),sheet=get('.map-sheet'),listing=get('.map-index')
 const ctx=canvas.getContext('2d',{alpha:false}),clusters=[...dialog.querySelectorAll('.cluster-name')]
 const moons=areas.map(a=>get('.satellite[data-planet-id="'+a.i+'"]'))
 const globes=moons.map(makeMapGlobe)
 const tags=moons.map(m=>{
  const bottom=m.querySelector('span'),top=bottom.cloneNode(true)
  top.setAttribute('aria-hidden','true'); m.append(top)
  return {bottom,top}
 })
 const toggle=get('.map-stop'),indexButton=get('.map-list')
 const PI=Math.PI,cos=Math.cos,sin=Math.sin,limit=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
 let w,h,ratio,small,focal,stage,selected=-1,detail=-1,inIndex=false,paused=pausedCloud
 let epoch=0,last=0,raf=0,live=true,moveTo=0,zoom=0,focus=-1,freezeUntil=0
 let yaw=0,pitch=0,goalY=0,goalP=0,pressed=null,ignoreClick=0,hover=null
 let tracing=-1
 const trailStrength=areas.map(()=>0)
 let seed=1974
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const stars=Array.from({length:1550},()=>[rand()*1.8-.9,rand()*1.8-.9,rand()*.94-.51,.18+1.32*rand()**6,rand()])
 const sparks=groups.map((g,k)=>Array.from({length:730},()=>{
  const r=.041+.5*rand()**.88
  return [r,rand()*PI*2,(rand()+rand()+rand()-1.5)*r*.36,.24+rand()**4*1.2,rand()]
 }))
 const motion=()=>!paused&&!reduce.matches
 const requested=()=>{if(live&&!raf&&!inIndex&&!document.hidden)raf=requestAnimationFrame(frame)}
 function updateStop(){
  toggle.innerHTML=icon(paused?'M7 4v16l13-8Z':'M8 5v14M16 5v14')
  toggle.title=motionLabel(paused)
  toggle.setAttribute('aria-label',toggle.title)
 }
 function resize(){
  w=space.clientWidth;h=space.clientHeight
  if(!w||!h)return
  small=(w<740&&h>w*.72)||w<h*1.08;dialog.classList.toggle('portrait',small)
  ratio=Math.min(devicePixelRatio,Math.max(1,1850/w),2)
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0)
  focal=Math.max(w,h)*1.35
  // The three discs get more vertical separation in portrait. Each uses
  // one rotated coordinate system for its dust, orbit, and planet centres.
  stage=small?
    [[.466,.177,.026],[.536,.504,-.005],[.438,.818,.025]]:
    [[.247,.365,.037],[.746,.285,-.041],[.59,.744,.055]]
  const base=small?limit(Math.min(w*.133,h*.076),31,80):limit(Math.min(w*.068,h*.119),30,128)
  clusters.forEach((node,k)=>{
   groups[k].labelW=node.querySelector('strong').offsetWidth
   groups[k].labelH=node.offsetHeight-(small?4:10)
  })
  moons.forEach((m,i)=>{
   const d=base*[1,.88,.92,.99,.90,1.03,.86][i]
   m.style.width=d+'px';m.style.height=d+'px'
   tags[i].d=d
   tags[i].tw=tags[i].bottom.offsetWidth
   tags[i].th=tags[i].bottom.offsetHeight
  })
  requested()
 }
 function choose(k,id=-1){
  inIndex=false;listing.hidden=true;indexButton.innerHTML=listIcon+tr('一覧','List')
  dialog.classList.remove('listing');space.inert=false
  if(k!==selected){goalY=goalP=0}
  selected=k;detail=id;tracing=-1;hover=null
  if(k!==-1)focus=k
  moveTo=k<0?0:1
  dialog.classList.toggle('focused',k>=0)
  clusters.forEach((b,i)=>b.disabled=k>=0&&i!==k)
  moons.forEach((m,i)=>{
   m.disabled=k>=0&&groupIndex(i)!==k
   m.setAttribute('aria-pressed',i===id?'true':'false')
  })
  sheet.hidden=k<0
  if(k>=0){
   const g=groups[k],a=areas[id]
   sheet.style.setProperty('--tint',g.color)
   const parent=a?g.label:tr('全体','overview')
   sheet.innerHTML='<div class="sheet-caption">'+
    '<button class="map-return" aria-label="'+tr(parent+'に戻る','Back to '+parent)+'" '+(a?'data-group="'+k+'"':'data-return')+'>'+ic('before')+(a?parent:tr('全体に戻る','Overview'))+'</button>'+
    '<span>'+(a?a.projects.length:count(k))+tr('件','')+'</span></div>'+
    '<h3 id="mapHeading" tabindex="-1">'+(a?a.name:g.label)+'</h3>'+
    '<div class="sheet-rows">'+(a?panelLinks(a.projects):whole(k))+'</div>'+
    (a?'':'<a class="map-route" href="#'+g.tab+'">'+tr(navs[g.tab]+'を開く','Open '+navs[g.tab])+ic('right')+'</a>')
   sheet.scrollTop=0
   if(!reduce.matches)sheet.animate([{opacity:0,transform:small?'translateY(15px)':'translateX(20px)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.22,.72,.24,1)'})
   if(dialog.matches(':focus-within')&&document.activeElement.matches(':focus-visible'))get('.map-sheet h3').focus({preventScroll:true})
  }
  if(reduce.matches)zoom=moveTo
  freezeUntil=performance.now()+860;requested()
 }
 function list(){
  if(inIndex){choose(selected,detail);return}
  inIndex=true;space.getAnimations().forEach(animation=>animation.cancel());space.inert=true;dialog.classList.add('listing');sheet.hidden=true;listing.hidden=false
  listing.scrollTop=0;indexButton.innerHTML=starMark+tr('マップ','Map')
  cancelAnimationFrame(raf);raf=0
 }
 // The optical axis points to +Z. Inverting the resting view makes the same
 // constellation usable in a wide viewport and in a hand-held portrait view.
 function frame(now){
  raf=0
  if(!live||inIndex||!w||!h||document.hidden)return

  const dt=last?Math.min(.075,(now-last)/1000):.016;last=now
  if(motion()&&!pressed)epoch+=dt
  const smooth=reduce.matches?1:1-Math.exp(-dt*(pressed?23:6.8))
  yaw=mix(yaw,goalY,smooth);pitch=mix(pitch,goalP,smooth)
  zoom=mix(zoom,moveTo,reduce.matches?1:1-Math.exp(-dt*8.8))
  if(Math.abs(zoom-moveTo)<.0007)zoom=moveTo
  const sx=sin(yaw),cx=cos(yaw),sy=sin(pitch),cy=cos(pitch)
  const short=Math.min(w,h),amp=small?w*.8:short
  const projected=(x,y,z)=>{
   const u=cx*x+sx*z,depth=cx*z-sx*x,v=cy*y-sy*depth
   const d=focal/(focal-cy*depth-sy*y)
   return [w/2+u*d,h/2+v*d,d]
  }
  const node=(i)=>{
   const [x,y,z]=stage[i],target=small?[.5,.246]:[.308,.50]
   const q=focus===i?zoom:0
   const [px,py,s]=projected((x-.5)*w,(y-.5)*h,z*amp)
   return [mix(x*w+limit(px-x*w,-.035*w,.035*w),target[0]*w,q),
           mix(y*h+limit(py-y*h,-.018*h,.018*h),target[1]*h,q),s]
  }
  ctx.globalCompositeOperation='source-over';ctx.fillStyle='#010206';ctx.fillRect(0,0,w,h)
  for(let i=0;i<stars.length;i++){
   const [x,y,z,r,l]=stars[i],q=projected(x*w,y*h,z*amp)
   if(q[0]<0||q[1]<0||q[0]>w||q[1]>h)continue
   const s=r*q[2]*(small?.81:1)
   ctx.globalAlpha=.22+.54*l+.142*sin(epoch*(.52+l)+i)
   ctx.fillStyle=i%7===0?'#f6dcac':'#d3e3ff';ctx.fillRect(q[0],q[1],s,s)
  }
  ctx.globalAlpha=1
  const cores=groups.map((_,i)=>node(i))
  const order=[0,1,2].sort((a,b)=>cores[a][2]-cores[b][2])
  ctx.save();ctx.setLineDash([1.5,7]);ctx.strokeStyle='rgba(183,205,242,.21)';ctx.globalAlpha=1-zoom;ctx.lineWidth=.8
  for(let i=0;i<3;i++){
   const [x,y]=cores[i],[ex,ey]=cores[(i+1)%3]
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+ex)*.5-(y-ey)*.18,(y+ey)*.5-(ex-x)*.18,ex,ey);ctx.stroke()
  }
  ctx.restore()
  for(const k of order){
   const g=groups[k], core=cores[k]
   const opacity=k===focus?1:1-zoom
   const [x,y,mag]=core
   const zoomK=k===focus?zoom:0
   const extent=small?Math.min(w*[.338,.325,.313][k],h*.262):Math.min(w*[.192,.175,.18][k],h*[.44,.40,.419][k])
   const radius=mix(extent,small?Math.min(w*.345,h*.38):Math.min(w*.223,h*.485),zoomK)
   const tilt=g.axis*(small?.62:1)+yaw*.26+sin(epoch*.109+k*1.21)*.034
   const flatten=limit((small?.49:[.435,.472,.49][k])+pitch*(k===1?-.41:.46)+.038*cos(epoch*.22+k),.25,.74)
   const a=cos(tilt),b=sin(tilt)
   const margin=Math.max(...g.ids.map(id=>tags[id].d*.596+tags[id].th+(small?9:12)))
   const maxY=Math.max(14,Math.min(y,h-y)-margin)
   const yLimit=Math.min(maxY,small?h*mix(.094,.15,zoomK):h*mix([.182,.162,.15][k],.35,zoomK))
   const scaleY=Math.min(1,yLimit/(radius*Math.hypot(b,flatten*a)))
   const xx=radius*a,xy=radius*b*scaleY,yx=-radius*b*flatten,yy=radius*a*flatten*scaleY
   const orbitRadius=.397,D=radius/orbitRadius
   const angle=epoch*(2*PI/[42,-47,38][k])+yaw*1.24
   const group=clusters[k]
   const hot=hover===k?1:0
   const position=(el,X,Y,s,t)=>{
    el.style.transform='translate3d('+X.toFixed(2)+'px,'+Y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+s.toFixed(4)+')'
    el.style.opacity=t.toFixed(3)
    el.style.visibility=t<.012?'hidden':'visible'
   }
   const labelSize=small?1:limit(mag,.9,1.12)
   let labelX=x,labelY=y+(small||k===2?0:Math.min(h*.009,8))
   if(opacity>.01){
    ctx.save();ctx.translate(x,y);ctx.scale(1,scaleY);ctx.rotate(tilt);ctx.scale(1,flatten);ctx.rotate(angle)
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=opacity*.97
    ctx.drawImage(nebulae[k],-D/2,-D/2,D,D)
    ctx.restore()
    ctx.save();ctx.translate(x,y);ctx.scale(1,scaleY);ctx.rotate(tilt)
    ctx.lineWidth=.72
    for(let i=0;i<2;i++){
     ctx.beginPath();ctx.strokeStyle=g.color;ctx.globalAlpha=((i===0?.24:.10)+hot*.07)*opacity
     const r=D*(.397+.047*i)
     ctx.ellipse(0,0,r,r*flatten,0,0,2*PI);ctx.stroke()
    }
    ctx.fillStyle=g.color
    for(const [r,a,z,sz,l] of sparks[k]){
     const phi=a+angle*(.60+.212/(.135+r))
     const u=cos(phi)*r,v=sin(phi)*r
     const depth=v*Math.sqrt(1-flatten*flatten)+z*flatten
     const factor=1/(1-depth*.39)
     const radius=sz*factor*(small?.78:1)
     ctx.globalAlpha=(.22+.69*l)*opacity
     ctx.fillRect(u*D*factor,(v*flatten+z)*D*factor,radius,radius)
    }
    ctx.restore()
   }
   g.ids.forEach((id,j)=>{
    const phi=angle+[2.83,3.80,.60][k]+j*2*PI/g.ids.length
    const u=cos(phi),v=sin(phi)
    const pt=[x+xx*u+yx*v,y+xy*u+yy*v]
    const m=moons[id]
    if(opacity>.012)globes[id].draw(epoch)
    // A moving point of light ties a planet to its parent galaxy.
    const aim=tracing===id||tracing===-1&&(id===detail||hover===k)?1:0
    if(aim||trailStrength[id]>.01){
     const b=trailStrength[id]=motion()?mix(trailStrength[id],aim,1-Math.exp(-dt*(aim?7:12))):aim
     const X=pt[0],Y=pt[1],bend=j===1?-.24:.24
     const mx=(x+X)*.5-(Y-y)*bend,my=(y+Y)*.5+(X-x)*bend
     ctx.save()
     ctx.strokeStyle=g.color;ctx.fillStyle=g.color;ctx.lineWidth=.94
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(mx,my,X,Y)
     ctx.globalAlpha=b*.6*opacity;ctx.stroke()
     const t=motion()?((epoch*.44+j*.27)%1):.5,inv=1-t
     const px=inv*inv*x+2*t*inv*mx+t*t*X,py=inv*inv*y+2*t*inv*my+t*t*Y
     ctx.globalAlpha=opacity*b;ctx.shadowBlur=10;ctx.shadowColor=g.color
     ctx.beginPath();ctx.arc(px,py,1.95,0,PI*2);ctx.fill()
     ctx.restore()
    }
    const depth=(v+1)*.5
    const factor=(.682+.485*depth)*(1+zoomK*(id===detail?.53:.21))
    m.style.zIndex=3+Math.round(depth*20)
    position(m,pt[0],pt[1],factor,opacity)
    const {top,bottom,d,tw,th}=tags[id]
    // Move a caption only when a foreground sphere would graze the type.
    const dx=pt[0]-labelX,dy=pt[1]-labelY
    const vx=dx-limit(dx,-g.labelW*labelSize/2,g.labelW*labelSize/2)
    const vy=dy-limit(dy,-g.labelH*labelSize/2,g.labelH*labelSize/2)
    const gap=Math.hypot(vx,vy),need=d*factor*.5+(id===detail?14:7)-gap
    if(need>-6&&gap>.01){
     const nudge=need>6?need:(need+6)**2/24
     labelX-=vx*nudge/gap;labelY-=vy*nudge/gap
    }
    const alpha=motion()?limit(.5+(pt[1]-y)/Math.max(3,radius*.034),0,1):Number(pt[1]>=y)
    const margin=small?8:16
    const cx=limit(pt[0],margin+tw*.5,w-margin-tw*.5)
    for(const tag of [top,bottom]){
     const sign=tag===top?-1:1,weight=sign<0?1-alpha:alpha
     tag.style.opacity=weight.toFixed(3)
     tag.style.visibility=weight<.004||opacity<.012?'hidden':'visible'
     tag.style.pointerEvents=weight>.52?'auto':'none'
     const offset=d*factor*.5+(id===detail?12:small?4:7)+th*.5+2*(1-weight)
     tag.style.transform='translate(-50%,-50%) scale('+(1/factor).toFixed(5)+') translate3d('+(cx-pt[0]).toFixed(2)+'px,'+(offset*sign).toFixed(2)+'px,0)'
    }
   })
   position(group,labelX,labelY,labelSize,opacity)
  }
  ctx.globalAlpha=1
  if(motion()||Math.abs(yaw-goalY)+Math.abs(pitch-goalP)>.0005||zoom!==moveTo)requested()
 }
 function leave(){
  if(history.state?.map&&location.hash==='#map'){history.back();return}
  closeUniverse()
  history.replaceState({y:scrollY},'',urlFor(current))
  syncLanguageLink()
 }
 function reset(){
  goalY=goalP=0;choose(-1)
 }
 function back(){
  if(inIndex)list()
  else if(selected>=0)reset()
  else leave()
 }
 dialog.oncancel=e=>{e.preventDefault();back()}
 dialog.onclick=e=>{
  if(e.detail&&performance.now()<ignoreClick){e.preventDefault();e.stopPropagation();return}
  const el=e.target.closest('a,button')
  e.stopPropagation()
  if(!el){if(e.target===canvas&&selected>=0)reset();return}
  if(el===launcher){leave();return}
  if(el.tagName==='A'){
   if(!el.getAttribute('href')?.startsWith('#'))return
   if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
   e.preventDefault()
   const id=el.hash.slice(1)
   closeUniverse()
   if(location.hash==='#map'){
    history.replaceState({...history.state,base:current,k:selected,id:detail,list:inIndex,offset:inIndex?listing.scrollTop:sheet.scrollTop},'')
    history.pushState({y:0},'',urlFor(id))
    navigate(id,'pop',0)
   }else navigate(id)
   return
  }
  if(el.matches('.map-exit'))leave()
  else if(el.matches('.map-stop')){paused=!paused;updateStop();requested()}
  else if(el.matches('.map-home,[data-return]'))reset()
  else if(el.matches('.map-list'))list()
  else if(el.hasAttribute('data-planet-id')){
   const id=+el.dataset.planetId;choose(groupIndex(id),id)
  }
  else if(el.hasAttribute('data-group'))choose(+el.dataset.group)
 }
 space.onpointerover=e=>{
  const m=e.target.closest('button')
  tracing=m?.dataset.planetId==null?-1:+m.dataset.planetId
  hover=m?(m.dataset.group!=null?+m.dataset.group:groupIndex(+m.dataset.planetId)):null
  requested()
 }
 space.onpointerleave=()=>{hover=null;tracing=-1;requested()}
 space.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  pressed={id:e.pointerId,x:e.clientX,y:e.clientY,yy:goalY,pp:goalP}
 }
 space.onpointermove=e=>{
  if(!pressed||e.pointerId!==pressed.id)return
  const dx=e.clientX-pressed.x,dy=e.clientY-pressed.y
  if(!pressed.held&&Math.hypot(dx,dy)<5)return
  if(!pressed.held){space.setPointerCapture(e.pointerId);pressed.held=true;space.classList.add('holding')}
  goalY=limit(pressed.yy+dx/w*1.98,-.71,.71);goalP=limit(pressed.pp-dy/h*1.6,-.52,.52)
  requested()
 }
 space.onpointercancel=space.onpointerup=space.onlostpointercapture=e=>{
  if(!pressed||pressed.id!==e.pointerId||e.type==='lostpointercapture'&&e.target!==space)return
  if(pressed.held){
   ignoreClick=performance.now()+230
   goalY=goalY*.38;goalP=goalP*.38
   space.classList.remove('holding')
  }
  pressed=null;requested()
 }
 space.onwheel=e=>{
  e.preventDefault()
  if(Math.abs(e.deltaY)<5||performance.now()<freezeUntil)return
  if(selected>=0&&e.deltaY>0){reset();return}
  if(selected<0&&e.deltaY<0){
   const k=clusters.map((b,i)=>{const q=b.getBoundingClientRect();return [i,Math.hypot(q.x+q.width*.5-e.clientX,q.y-e.clientY)]}).sort((a,b)=>a[1]-b[1])[0][0]
   choose(k)
  }
 }
 function keys(e){
  if(!dialog.open||inIndex||e.target.closest('header'))return
  if(e.key==='Home'){e.preventDefault();reset()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(((selected<0?0:selected)+(e.key==='ArrowRight'?1:2))%3)}
 }
 const watch=()=>{last=0;requested()}
 const ro=new ResizeObserver(resize)
 dialog.cleanup=()=>{
  if(!live)return
  anchor.replaceWith(header)
  currentTab?.setAttribute('aria-current','page')
  updateGlass(true)
  launcher.setAttribute('aria-expanded','false')
  launcher.setAttribute('aria-label',openMapLabel)
  launcher.title=mapLabel
  syncLanguageLink()
  globes.forEach(g=>g.destroy())
  live=false;cancelAnimationFrame(raf);ro.disconnect()
  document.removeEventListener('visibilitychange',watch);document.removeEventListener('keydown',keys)
  reduce.removeEventListener('change',watch)
  dialog.replaceChildren();dialog.cleanup=null;dialog.onclick=null;dialog.oncancel=null
  if(wasKeyboard)requestAnimationFrame(()=>{if(!dialog.open&&document.activeElement===document.body)launcher.focus({preventScroll:true})})
  window.dispatchEvent(new Event('motionchange'));clouds.forEach(fn=>fn())
 }
 dialog.onclose=()=>{if(!dialog.open)dialog.cleanup?.()}
 dialog.showModal();updateGlass(true);window.dispatchEvent(new Event('motionchange'))
 document.addEventListener('visibilitychange',watch);document.addEventListener('keydown',keys)
 reduce.addEventListener('change',watch)
 for(let k=0;k<3;k++)if(!nebulae[k])nebulae[k]=spiral(k)
 updateStop();ro.observe(space);resize()
 if(restored?.k>=0){zoom=1;choose(restored.k,restored.id);sheet.scrollTop=restored.offset||0}
 if(restored?.list){list();listing.scrollTop=restored.offset||0}
 if(!reduce.matches&&!restored?.list)space.animate([{opacity:.05,transform:'scale(.93)'},{opacity:1,transform:'scale(1)'}],{duration:650,easing:'cubic-bezier(.18,.78,.25,1)'})
}
