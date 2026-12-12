// A procedural illustration of the changing workspace in the IGS paper.
// Store samples in 3D. Each local patch has its own observation time and revision.
// No camera feed, research data or pre-rendered frames.
let pausedCloud=false,cloudStart=performance.now(),cloudTime=2.35
function restartCloud(){
 if(pausedCloud)return
 cloudTime=.25;cloudStart=performance.now()
}
function pauseField(){
 if(!pausedCloud)cloudTime+=(performance.now()-cloudStart)/1000
 cloudStart=performance.now();pausedCloud=!pausedCloud
}
const clouds=new Set()
function createCloud(canvas,drawPins,flat=false){
 const ctx=canvas.getContext('2d',{alpha:false}),PI=Math.PI,TAU=2*PI
 const {cos,sin,abs,pow,max,min,sqrt,floor}=Math
 let seed=93211
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const set=[],mouse=[],pal=['#5892c8','#dfefff','#96cdfc','#355c9b','#1d3557','#f5d78c','#ff8348','#8af6ea','#99b8db','#f8fbff','#eaae57','#517397']
 function add(x,y,z,k,sz=1,s=0,mobile=false){
  const i=floor(x*3+6),j=floor(z*3+3),l=floor(y*3+6)
  const patch=(i*.091+j*.047+l*.104+s*.045+100)%1
  const q=rand(),v=.5+rand()*.9
  ;(mobile?mouse:set).push({x,y,z,k,r:sz*v,phase:patch,prob:q,alt:rand(),batch:s})
 }
 function surface(n,at,k,size=1,s=0){
  for(let i=0;i<n;i++){
   const u=rand(),v=rand()
   add(...at(u,v),typeof k==='number'?k:k(u,v),size,s)
  }
 }
 function edge(p1,p2,k,sz=1,den=120){
  const d=Math.hypot(...p1.map((v,i)=>v-p2[i]))
  for(let i=0;i<d*den;i++){
   const q=rand()
   add(...p1.map((e,j)=>e+(p2[j]-e)*q+(rand()-.5)*.009),k,sz)
  }
 }
 function plate(a,b,c,d,k,sz,fill,n,s){
  edge(a,b,k,sz);edge(b,c,k,sz);edge(c,d,k,sz);edge(d,a,k,sz)
  if(fill!=null)surface(n,(x,y)=>a.map((z,i)=>z+x*(b[i]-z)+y*(d[i]-z)),fill,.97,s)
 }
 // Desk and legs
 const v=[-1.02,.26,-.54],w=[1.02,.26,-.54],x=[1.02,.26,.64],y=[-1.02,.26,.64]
 plate(v,w,x,y,2,1.05,(a,b)=>rand()>.24?0:8,6200,1)
 for(const [X,Y,Z] of [v,w,x,y]){
  surface(330,(a,b)=>[X+.032*cos(a*TAU),Y+b*.6,Z+.032*sin(a*TAU)],0,.81)
 }
 // Monitor and its stand, at rear left
 const A=[-.86,-.57,-.33],B=[-.025,-.57,-.43],C=[-.025,-.01,-.43],D=[-.86,-.01,-.33]
 plate(A,B,C,D,9,1.26,(u,v)=>v<.09||u<.03||u>.975||v>.93?2:4,2800,2)
 surface(700,(u,v)=>[-.46+.032*sin(u*TAU),v*.26,-.36+.032*cos(u*TAU)],2,1.08)
 surface(380,(u,v)=>[-.46+.18*sin(u*TAU)*v,.244,-.36+.12*cos(u*TAU)*v],1,.92)
 // Keyboard
 plate([-.79,.229,.026],[-.105,.229,.057],[-.14,.229,.348],[-.835,.229,.316],1,.77,(u,v)=>u*15%1>.8||v*5%1>.8?1:3,1350,3)
 // Laptop and second screen
 plate([.1,-.32,-.26],[.745,-.32,-.21],[.74,.225,-.117],[.11,.225,-.17],7,1.2,(u,v)=>u<.05||v>.94||u>.95||v<.05?8:4,1590,5)
 plate([.11,.225,-.17],[.74,.225,-.117],[.683,.225,.315],[.04,.225,.243],1,.91,(u,v)=>v<.67&&u*12%1>.17?3:1,1180,6)
 // Animated pixel traces on both screens.
 for(let i=0;i<1370;i++){
  let t=rand(),v=rand()
  const left=i%2
  add(left?-.798+t*.71:.16+t*.53,left?-.13-.045*rand():.105-.038*rand(),left?-.29-.1*t:-.14+.09*t, left?7:5,1.1,left?7:8)
 }
 // A bright mouse-sized ellipsoid moves across the part of the desk we resample.
 for(let n=0;n<850;n++){
  const a=TAU*rand(),d=rand()
  add(.106*sqrt(1-d*d)*cos(a),.24-.12*d,.149*sqrt(1-d*d)*sin(a),rand()<.9?6:5,1.23,0,true)
 }
 // A loose outer shell of samples and depth noise.
 for(let n=0;n<(flat?850:3550);n++){
  const y=2*rand()-1,a=TAU*rand(),l=sqrt(1-y*y),r=1.17*(1-.21*pow(rand(),6))
  if(l*sin(a)>.32&&abs(y)<.7&&rand()>.08)continue
  add(l*cos(a)*r,y*r,l*sin(a)*r,rand()<.045?5:[0,3,2,11][floor(rand()*4)],.67,9)
 }
 let W=0,H=0,R=0,sheet,raf=0,T=reduce.matches?2.35:cloudTime,previous=0,target=-.3,ang=-.3,visible=true,dead=false
 const sprite=32
 const stamps=document.createElement('canvas'),sc=stamps.getContext('2d')
 stamps.width=pal.length*sprite;stamps.height=sprite
 for(let k=0;k<pal.length;k++){
  const x=k*sprite+16,g=sc.createRadialGradient(x,16,0,x,16,16)
  ;[[0,'ff'],[.26,'ef'],[.48,'94'],[.74,'37'],[1,'00']].forEach(([p,v])=>g.addColorStop(p,pal[k]+v))
  sc.fillStyle=g;sc.fillRect(k*sprite,0,sprite,sprite)
 }
 function resize(){
  const size=Math.max(2,Math.min(860,Math.round((canvas.clientWidth||370)*Math.min(2,devicePixelRatio||1))))
  if(W===size||dead)return
  W=canvas.width=size;H=canvas.height=flat?Math.round(size/1.88):size
  R=flat?H*.505:W*.424
  sheet=ctx.createRadialGradient(W*.46,H*.43,0,W*.5,H*.5,W*.51)
  ;[[0,'#142642'],[.63,'#061127'],[.92,'#010410'],[.977,flat?'#020409':'#17263c'],[1,flat?'#020409':'#ddecff']].forEach(([i,c])=>sheet.addColorStop(i,c))
  if(flat){
   sheet=ctx.createRadialGradient(W*.5,H*.5,0,W*.5,H*.5,H*.5)
   sheet.addColorStop(0,'#0b1628');sheet.addColorStop(1,'#000')
  }
  render()
 }
 function render(){
  if(!W||dead)return
  ctx.globalAlpha=1;ctx.fillStyle=sheet;ctx.fillRect(0,0,W,H)
  const turn=flat?.076:ang+.094*sin(T*.41),co=cos(turn),si=sin(turn),ti=flat?.89:.45,up=cos(ti),dp=sin(ti)
  const phase=T/5.2%1,cycle=floor(T/5.2),unit=R*.024
  function dot(x,y,z,k,r,a){
   const vx=x*co+z*si,d=z*co-x*si,vy=y*up+d*dp-(flat?.17:0),vz=d*up-y*dp
   const lens=R/(1-.12*vz),px=W*.5+vx*lens,py=H*(flat?.505:.487)+vy*lens
   const size=max(1.8,unit*r*(1+.145*vz))
   ctx.globalAlpha=min(1,max(0,a*(1+.19*vz)))
   ctx.drawImage(stamps,k*sprite,0,sprite,sprite,px-size/2,py-size*.429,size,size*.858)
  }
  // New samples emerge in batches. Re-observation retires old splats locally.
  for(const p of set){
   const age=(phase-p.phase+1)%1
   const epoch=cycle-(phase<p.phase?1:0),density=epoch%2===0?p.prob:p.alt
   if(T<1.7 && p.phase>T/1.7 && density>(p.batch===9?.5:.12))continue
   if(density>.84||age>.83&&density>.15+(1-age)*4)continue
   let y=p.y,z=p.z,k=p.k
   const bright=age<.15?1-age/.15:0
   if(p.batch===7||p.batch===8){
    const m=p.batch===7
    const latched=epoch+p.phase,shift=sin(7*p.x+latched*4.1)*.57+cos(12*p.x-latched*2.2)*.28
    y-=(.5+shift*.52)*(m?.35:.31)
    if(!m)z-=(.105-y)*.16
   }
   if(flat&&p.batch===9)continue
   if(p.batch===9){dot(p.x,y,z,p.k,p.r+(bright*.35),.36+.47*bright);continue}
   const n=epoch%2===0?p.prob:p.alt
   const blur=bright*bright*n
   const alpha=(k===4?.49:p.batch===1?.38:.74)+bright*.58
   dot(p.x+(p.alt-.5)*.07*blur,y-.041*blur,z+.062*blur,bright>.87&&p.prob<.41?9:k,p.r*(1+.65*bright),alpha)
  }
  const places=[[-.57,.505],[.027,.397],[.69,.471],[.02,.396]]
  const t=(T+1.27)/2.64,idx=floor(t)%4,frac=t%1
  for(const p of mouse){
   const age=(frac-.23-p.prob*.19),fresh=age>=0
   const pos=places[(idx+Number(fresh))%4]
   dot(p.x+pos[0],p.y-.045*max(0,1-abs(age)*13)*p.alt,p.z+pos[1],abs(age)<.036?9:p.k,p.r,.9)
  }
  ctx.globalAlpha=1
  if(drawPins){
   const u=turn+.3
   drawPins([[.286-.16*sin(u),.716],[.804-.16*sin(u),.358]])
  }
 }
 function loop(now){
  raf=0
  if(dead||!visible||document.hidden||mapOpen())return
  if(reduce.matches){T=Math.max(T,2.35);ang=target;render();return}
  const dt=previous?min(.099,(now-previous)/1000):.075
  const delta=abs(ang-target)>.0008
  if(dt>=(delta?.014:flat?.065:.043)){
   T=cloudTime+(pausedCloud?0:(now-cloudStart)/1000)
   previous=now
   ang+=(target-ang)*(1-Math.exp(-dt*6.6))
   if(!delta)ang=target
   render()
  }
  if(!pausedCloud||delta)raf=requestAnimationFrame(loop)
 }
 const resume=()=>{if(!raf&&!dead){previous=0;raf=requestAnimationFrame(loop)}}
 const ro=new ResizeObserver(resize),io=new IntersectionObserver(([v])=>{visible=v.isIntersecting;if(visible)resume()})
 io.observe(canvas);ro.observe(canvas);resize();resume()
 clouds.add(resume);document.addEventListener('visibilitychange',resume);reduce.addEventListener('change',resume)
 return {to(i){target=i===1?.58:-.3;resume()}, destroy(){
  dead=true;ro.disconnect();io.disconnect();cancelAnimationFrame(raf);clouds.delete(resume)
  reduce.removeEventListener('change',resume);document.removeEventListener('visibilitychange',resume)
 }}
}
