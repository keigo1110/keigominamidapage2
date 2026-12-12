// A project keeps its identity on the orbit, along a section arc, and in the index.
const lastVisited=Object.create(null)
function seedOf(key){
 let n=1110
 for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619)
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}

// A single, sparse veil of stars. Rasterized only on mount and resize.
function paintDust(ctx,w,h){
 const random=seedOf('Minamida'),home=root.dataset.zone==='home'
 const tint=home?'122,168,240':root.dataset.zone==='startup'?'110,202,190':'233,181,113'
 ctx.save()
 ctx.translate(w*.53,h*.48)
 ctx.scale(w/850,h/525)
 ctx.rotate(-.31)
 const glow=ctx.createRadialGradient(0,0,10,0,0,420)
 glow.addColorStop(0,'rgba('+tint+',.022)')
 glow.addColorStop(.57,'rgba('+tint+',.062)')
 glow.addColorStop(1,'rgba('+tint+',0)')
 ctx.save()
 ctx.scale(1.17,.41)
 ctx.fillStyle=glow
 ctx.fillRect(-450,-450,900,900)
 ctx.restore()
 for(let i=0;i<910;i++){
   const x=(random()-.5)*851
   const y=(random()+random()+random()-1.5)*(62+Math.abs(x)*.147)+Math.sin(x/123)*20
   const mag=random()**5,sz=.53+1.15*mag
   ctx.globalAlpha=(.11+mag*.43)*(1-Math.abs(x)*.0017)
   ctx.fillStyle=i%5===0?'#ffe5af':'#c7daff'
   ctx.fillRect(x,y,sz,sz)
 }
 ctx.restore()
}

// The same phase that places the three planets projects the individual works.
// The two independent studies follow a slightly wider orbit.
function solarLights(sky,worlds){
 const host=sky.appendChild(document.createElement('div'))
 host.className='solar-lights';host.setAttribute('aria-hidden','true')
 const points=[]
 function add(w,i,offset,track=1){
  const dot=host.appendChild(document.createElement('i'))
  dot.dataset.light=w.id
  if(i<0)dot.className='independent'
  dot.style.setProperty('--delay',Math.round(seedOf(w.id)()*180)+'ms')
  points.push({dot,i,offset,track})
 }
 worlds.forEach(({el},i)=>{
  const works=areas[Number(el.dataset.planet)].projects
  for(const [j,work] of works.entries()){
   const gap=works.length>2?.102:.226
   add(work,i,i*Math.PI*2/3-.73-j*gap-.046*seedOf(work.id)())
  }
 })
 if(sky.querySelector('.k0')){
  const free=Object.values(entries).filter(e=>!e.a)
  free.forEach(({w},j)=>add(w,-1,3.35+j*.38,1.09))
 }
 return (phase,point,w,h)=>{
  for(const {dot,i,offset,track} of points){
   const [x,y,z]=point(i<0?offset+.19*Math.sin(phase):phase+offset)
   dot.style.transform='translate3d('+(w*.5+track*x).toFixed(2)+'px,'+(h*.477+track*y).toFixed(2)+'px,0) scale('+(1+z*.27).toFixed(3)+')'
  }
 }
}

function lightIndex(tab){
 const allDots=[]
 const sky=$('.sky')
 const orbit=new Map(all('.solar-lights i').map(dot=>[dot.dataset.light,dot]))
 if(tab==='startup')sky.querySelectorAll('.rings circle').forEach((circle,i)=>{
   const id=areas[5].projects[i].id
   circle.dataset.light=id;orbit.set(id,circle)
 })
 const last=lastVisited[tab]
 let picked=null
 const inside=new IntersectionObserver(changes=>{
  for(const change of changes){
   if(!change.isIntersecting)continue
   change.target.classList.add('formed')
   inside.unobserve(change.target)
  }
 },{rootMargin:'0px 0px -2% 0px'})
 for(const grid of all('.collection .grid')){
  const heading=(grid.closest('.services')||grid).previousElementSibling
  const arc=document.createElement('div')
  arc.className='horizon'
  arc.setAttribute('aria-hidden','true')
  arc.innerHTML='<svg viewBox="0 0 1000 36" preserveAspectRatio="none"><path d="M0 30 Q500 -12 1000 30" vector-effect="non-scaling-stroke"/></svg>'
  const pieces=[...grid.children]
  for(const [i,card] of pieces.entries()){
   const id=card.dataset.work,random=seedOf(id)
   const dot=arc.appendChild(document.createElement('i'))
   const t=pieces.length===1?.24:(i+.6+.43*(random()-.5))/(pieces.length+.15)
   dot.style.left=t*100+'%'
   dot.style.top=(30-84*t*(1-t))*100/36+'%'
   dot.style.setProperty('--dx',(random()-.5)*64+'px')
   dot.style.setProperty('--dy',-6-random()*28+'px')
   dot.style.setProperty('--delay',Math.round(random()*225)+'ms')
   dot.style.setProperty('--diameter',(2.3+random()*1.6).toFixed(2)+'px')
   dot.dataset.light=id
   allDots.push({id,dot,orbit:orbit.get(id),card,planet:entries[id].a?.i})
  }
  heading.prepend(arc)
  inside.observe(arc)
 }
 function light(id,planet){
   const key=id||'group'+planet
   if(picked===key)return
   picked=key
   for(const orb of sky.querySelectorAll('.orb'))orb.classList.toggle('has-focus',planet!=null&&+orb.dataset.planet===planet)
   for(const p of allDots){
    const chosen=id?p.id===id:planet!=null&&p.planet===planet
    p.dot.classList.toggle('lit',chosen)
    p.orbit?.classList.toggle('lit',chosen)
    p.card.classList.toggle('marked',p.id===id)
   }
 }
 function pointTo(el){
   const work=el?.closest?.('.piece')?.dataset.work
   const jump=el?.closest?.('.smalllinks a')?.hash.slice(1)
   const group=el?.closest?.('.orb')?.dataset.planet??entries[jump]?.a?.i
   if(jump&&tab==='startup')light(jump)
   else if(group!==undefined)light(null,+group)
   else light(work||last)
 }
 function enter(e){if(e.pointerType!=='touch')pointTo(e.target)}
 function leave(){pointTo(document.activeElement?.matches(':focus-visible')?document.activeElement:null)}
 function out(e){pointTo(e.relatedTarget)}
 root.addEventListener('pointerover',enter)
 root.addEventListener('pointerleave',leave)
 root.addEventListener('focusin',enter)
 root.addEventListener('focusout',out)
 light(last)
 return {destroy(){
  inside.disconnect()
  root.removeEventListener('pointerover',enter)
  root.removeEventListener('pointerleave',leave)
  root.removeEventListener('focusin',enter)
  root.removeEventListener('focusout',out)
 }}
}
function settleIndex(){
 if(reduce.matches||pausedCloud)return
 let step=0
 const visible=all('.piece').filter(card=>{
   const b=card.getBoundingClientRect()
   return b.bottom>0&&b.top<innerHeight+80
 })
 for(const card of visible){
   card.animate([{opacity:.38,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:275,delay:Math.min(6,step++)*24,fill:'backwards',easing:'cubic-bezier(.21,.73,.27,1)'})
 }
}
