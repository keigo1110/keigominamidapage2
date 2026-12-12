// Artwork details share one play/pause button. Reading mode belongs only to
// this visit. Do not replace a persistent pause set with the main button.
function pauseArtwork(){
  if(!pausedCloud)setMotionPaused(true,true)
}
function artworkControls(host){
  const land=host.closest('.land')||host
  const list=land.nextElementSibling?.matches('.destinations')?land.nextElementSibling:null
  function clicked(e){
    if(e.defaultPrevented||e.composedPath().some(el=>el.classList?.contains('controlCloud')))return
    if(e.target.closest('button,a,.visual,.pager'))pauseArtwork()
    else setMotionPaused(!pausedCloud,true)
  }
  land.addEventListener('click',clicked)
  list?.addEventListener('click',clicked)
  return ()=>{
    land.removeEventListener('click',clicked)
    list?.removeEventListener('click',clicked)
  }
}

// The map wraps at longitude 0. One horizontal unit is one project interval.
// Projection and the pin callback always use the same yaw and pitch.
function createPanorama(canvas,sources,drawPins,onSelect) {
  const {PI, sin, cos, floor, round, max, min, sqrt, abs, atan2, hypot} = Math
  const count=sources.length, step=2*PI/count
  const wrap=(a,n=count)=>((a%n)+n)%n
  const clamp=x=>min(1,max(0,x))
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
  const ctx=canvas.getContext('2d')
  const interactive=typeof onSelect==='function',thumb=!interactive&&!drawPins
  const host=canvas.closest('.globe')||canvas
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
  const make=(w,h)=>{
    const c=canvas.ownerDocument.createElement('canvas')
    c.width=w;c.height=h
    return c
  }
  const photos=[]
  const pinY=i=>i%2?-.135:.135
  const pitch0=i=>i%2?-.086:.11
  const paused=()=>mapOpen()||reduce.matches||(typeof pausedCloud!=='undefined'&&pausedCloud)
  let pitch=thumb?.035:pitch0(0), pose=thumb?.19:0, selected=0
  let dead=false, ready=false, atlas=null, full=null, preview=null
  let drag=null, frame=0, lastDrop=-Infinity, tween=null, notifying=false
  let previousWidth=0, savedCursor=host.style.cursor
  let visible=true, lastTick=0, age=0, idlePose=pose, idlePitch=pitch
  let visited=false
  const timer=interactive?host.parentElement.querySelector('.pager span'):null
  const removeControls=interactive?artworkControls(host):null
  const canOrbit=()=>ready&&!paused()&&!drag
  const project=()=>{
    if(!drawPins||dead)return
    const cp=cos(pitch),sp=sin(pitch)
    drawPins(sources.map((_,i)=>{
      const a=(i-pose)*step, y=pinY(i), l=sqrt(1-y*y), z=cos(a)*l
      return [.5+.5*l*sin(a),.5+.5*(cp*y-sp*z),cp*z+sp*y>.36]
    }))
  }

  // The sky and the ground come from the actual project images. We sample
  // small areas without lettering or objects to carry the texture through
  // the joins at high latitudes. This map is periodic in longitude.
  function texture(side) {
    const radius=side/2, spacing=round(step*radius)
    const w=spacing*count, sheet=make(w,side), p=sheet.getContext('2d',{willReadFrequently:true})
    const physical=photos[0].naturalWidth===photos[0].naturalHeight
    const tile=make(Math.ceil(2.52*spacing),side), q=tile.getContext('2d',{willReadFrequently:true})
    const mid=tile.width>>1
    function material(index,rect) {
      const im=photos[index], [x,y,b,h]=rect
      q.clearRect(0,0,256,256)
      if(im.naturalWidth)q.drawImage(im,x*im.naturalWidth,y*im.naturalHeight,b*im.naturalWidth,h*im.naturalHeight,0,0,256,256)
      return q.getImageData(0,0,256,256).data
    }
    const upper=physical?material(5,[.16,.64,.49,.32]):material(2,[.24,.11,.5,.79])
    const lower=physical?material(0,[.16,.26,.18,.155]):material(5,[.64,.29,.19,.4])
    let seed=5744
    const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const route=(a,j)=>.055+.12*sin(4*a-.45)+.084*sin(2*a+.4)+.04*sin(9*a+.45)
      +.01*j*(sin(3*a+.2)+.55*cos(11*a+.65))
    const heights=new Float32Array(w), shear=new Float32Array(w), grain=new Float32Array(w)
    for(let i=0;i<w;i++){
      const a=2*PI*i/w
      heights[i]=route(a,0)
      shear[i]=sin(7*a+.38)+.44*sin(15*a)+.21*sin(32*a)
      grain[i]=.5*cos(a*39)+.21*sin(81*a)+.18*cos(129*a)
    }
    // Weighted overlap in the same spherical coordinates, independent of
    // image order. The focus of each photo stays sharp. The low-frequency
    // colours extend beyond the photograph, with no rectangular clip.
    const blend=new Float32Array(w*side*4)
    // Subject centre, image width in radii and source focal coordinates.
    const layout=physical?[
      [.19,1.8,.485,.525],[-.29,2.06,.48,.6],[.28,1.78,.639,.606],
      [-.28,1.63,.47,.46],[.28,1.73,.51,.54],[-.305,1.92,.5,.49],
      [.26,1.68,.506,.56],[-.246,1.84,.5,.5]
    ]:[
      [.185,1.86,.5,.46],[-.295,1.8,.52,.46],[.23,2.17,.49,.49],
      [-.264,1.06,.495,.49],[.3,1.74,.5,.51],[-.27,1.84,.72,.52],
      [.24,1.81,.44,.535],[-.245,1.59,.556,.48]
    ]
    const haze=make(20,24), hctx=haze.getContext('2d',{willReadFrequently:true})
    for(let i=0;i<count;i++) {
      const im=photos[i]
      if(!im.naturalWidth)continue
      const [centre,scale,fx,fy]=layout[i], sign=(i%2?-1:1)
      const dw=scale*radius, dh=dw*im.naturalHeight/im.naturalWidth
      const top=(1+centre)*radius-dh*fy, start=mid-dw*fx
      q.clearRect(0,0,tile.width,side)
      q.drawImage(im,start,top,dw,dh)
      const source=q.getImageData(0,0,tile.width,side).data
      // A coarse copy provides continuous low-frequency light near borders.
      hctx.drawImage(im,0,0,20,24)
      const proxy=hctx.getImageData(0,0,20,24).data
      let sum=0
      for(let k=0;k<proxy.length;k+=4)sum+=proxy[k]*.21+proxy[k+1]*.72+proxy[k+2]*.07
      const negative=!physical&&sum>480*145
      const logo=!physical&&i===3
      // Bilinearly expand even the outlying colour samples. Repeating the
      // perimeter in the padding keeps horizontal bands out of the polar caps.
      q.clearRect(0,0,tile.width,side)
      q.drawImage(haze,start,top,dw,dh)
      if(top>0)q.drawImage(haze,0,0,20,1,start,0,dw,top+1)
      if(top+dh<side)q.drawImage(haze,0,23,20,1,start,top+dh-1,dw,side-top-dh+1)
      if(start>0)q.drawImage(tile,start+1,0,1,side,0,0,start+1,side)
      if(start+dw<tile.width)q.drawImage(tile,start+dw-2,0,1,side,start+dw-1,0,tile.width-start-dw+1,side)
      const blurred=q.getImageData(0,0,tile.width,side).data
      for(let j=0;j<side;j++) {
        const v=(j+.5)/radius-1, t=(j-top+.5)/dh
        const vy=sign*v
        const hfade=smooth(min(t,1-t)/(logo?.087:.24))
        const band=.13*sin(v*4.1+i*.73)+.074*sin(v*7.6+i*1.3)
        for(let k=0;k<tile.width;k++){
          const ix=(i*spacing+k-mid+w)%w
          const u=(k-mid)/spacing, s=(k+.5-start)/dw
          const ripple=.085*shear[ix]+.029*grain[ix]
          const contour=sign*(v-heights[ix]-.42*ripple)
          const centreline=u+band+.51*ripple
          const exposure=1-smooth((abs(centreline)-.14-.21*vy)*.97)
          if(exposure<.001)continue
          const pole=1-smooth((abs(v)-.72)*3.65)
          const density=exposure*exposure*(.07+.93*smooth((contour+.36)*1.73))*pole
          const pos=4*(j*tile.width+k)
          const fadeX=smooth(min(s,1-s)/(logo?.08:.255))
          const visibility=fadeX*hfade*source[pos+3]/255
          const amount=density*(.34+.66*visibility)
          const pixelWeight=visibility*(1-.36*smooth((abs(v)-.51)*2.2))
          const wash=(1-pixelWeight)*.82
          let red=source[pos]*pixelWeight+blurred[pos]*wash
          let green=source[pos+1]*pixelWeight+blurred[pos+1]*wash
          let blue=source[pos+2]*pixelWeight+blurred[pos+2]*wash
          const y=.21*red+.72*green+.07*blue
          if(!physical){
            const value=negative ? max(0,(255*(pixelWeight+wash)-y)*1.22) : max(0,y-9)*1.38
            red=value*.825+(red-y)*.61
            green=value*.88+(green-y)*.8
            blue=value*1.15+(blue-y)*.92
          } else {
            const light=.9+.31/(1+y*.017)
            red*=light;green*=light;blue*=light
          }
          const at=4*(j*w+ix)
          blend[at]+=red*amount;blend[at+1]+=green*amount;blend[at+2]+=blue*amount
          blend[at+3]+=amount
        }
      }
    }
    const layer=p.createImageData(w,side), data=layer.data
    for(let j=0;j<side;j++) {
      const y=(j+.5)/radius-1
      const pole=smooth((abs(y)-.64)/.36)
      const yaw=sin(y*5.5+.4),slant=.12*sin(y*3.7)
      for(let k=0;k<w;k++){
        const at=4*(j*w+k), exposure=blend[at+3]
        const flow=heights[k]+.032*shear[k]+grain[k]*.02
        const tx=abs(((k*2048/w+512+yaw*55+.5*flow*180)|0)%512-256)
        const ty=abs(((j*960/side+512+flow*126)|0)%512-256)
        const idx=4*(min(255,ty)*256+min(255,tx))
        const land=smooth((y-flow+.32)*1.5)
        const field=upper[idx+1]*(1-land)+lower[idx+1]*land
        const phase=y-flow*(.67+.42*yaw)+slant*shear[k]
        const vein=.5+.5*sin(52*phase+1.7*shear[k]+.7*grain[k])
        const sparkle=rng()
        const tint=physical ? .33*(field-93) : .36*field
        const ground=clamp((.22+.004*tint)*(.83+.24*vein))*(1-.84*pole)
        const strength=1/(exposure+.068)
        const dusk=.89*(1-pole)*(1-.25*abs(y))
        const base=ground*(120*(1-smooth(exposure*1.95))+37)
        const detail=(sparkle-.5)*(physical?11:5)*(1-pole)
        const gleam=(vein**6)*(.75+.3*shear[k])*(1-pole)*10
        const ink=base+detail+gleam
        const light=dusk*strength
        data[at]=blend[at]*light+ink*(physical?1.19:.69)+6
        data[at+1]=blend[at+1]*light+ink*(physical?.985:.82)+6
        data[at+2]=blend[at+2]*light+ink*(physical?.845:1.49)+(physical?7:14)
        data[at+3]=255
      }
    }
    p.putImageData(layer,0,0)
    const ink=physical?'255,218,155':'188,197,255'
    p.globalCompositeOperation='lighter'
    for(let j=-8;j<=8;j++){
      p.beginPath()
      for(let k=0;k<=w;k+=2)p.lineTo(k,radius*(1+route(2*PI*k/w,j)))
      p.strokeStyle='rgba('+ink+','+(j===0?.44:.11)+')'
      p.lineWidth=max(.72,side*.0014)
      p.stroke()
    }
    p.fillStyle='rgb('+ink+')'
    for(let i=0;i<side*17;i++) {
      const x=rng()*w, a=x*2*PI/w
      const v=i%3?route(a,0)+(rng()-.5)*(rng()**2*.54+.04):rng()*1.95-.975
      const rad=max(.56,side*.0036*(rng()**4))
      p.globalAlpha=.1+.6*rng()
      p.fillRect(x,(v+1)*radius,rad,rad)
    }
    const texture=p.getImageData(0,0,w,side).data
    tile.width=sheet.width=haze.width=0
    return {data:texture,w,h:side,spacing,physical}
  }

  // Yaw shifts the texture. Pitch recomputes the inverse projection only
  // when the user is tilting the globe, using symmetry around the centre.
  function surface(n,target) {
    const image=target.createImageData(n,n), out=image.data
    const first=new Uint16Array(n), row=new Uint32Array(n*n)
    const angle=new Float32Array(n*n), light=new Float32Array(n*n), rim=new Float32Array(n*n)
    const depth=new Float32Array(n*n)
    for(let j=0;j<n;j++){
      const y=(2*j+1)/n-1, horizontal=sqrt(max(0,1-y*y))
      first[j]=max(0,floor(n*(1-horizontal)*.5)-2)
      for(let i=first[j];i<n-first[j];i++) {
        const t=j*n+i, x=(2*i+1)/n-1, d=horizontal*horizontal-x*x
        const z=sqrt(max(0,d))
        depth[t]=z
        const dot=-.53*x-.67*y+.56*z
        const grazing=(1-z)**2
        const sunrise=clamp((-.61*x-.81*y)*.5+.5)
        light[t]=(.33+.8*smooth((dot+.45)/1.19))*(.4+.6*smooth(z/.65))
        const dawn=sunrise*sunrise*sunrise
        rim[t]=(12+42*sunrise**4)*grazing+
          (50+193*dawn*dawn)*grazing**5+
          155*Math.exp(-((x+.56)**2+(y+.79)**2)*145)+
          22*Math.exp(-((x+.5)**2+(y+.81)**2)*8)
        out[t*4+3]=255*clamp(.5+.25*n*d)
      }
    }
    return {n,target,image,angle,first,row,rim,light,depth,tilt:null}
  }
  function tiltMap(s){
    if(s.tilt===pitch)return
    const {n,first,depth,angle,row}=s
    const cp=cos(pitch),sp=sin(pitch), k=atlas.w/(2*PI)
    for(let j=0;j<n;j++) {
      const y=(2*j+1)/n-1
      for(let i=first[j];i<n/2;i++){
        const t=j*n+i, opposite=(j+1)*n-i-1
        const x=(2*i+1)/n-1,z=depth[t],v=(y*cp+z*sp)*.5+.5
        row[t]=row[opposite]=min(atlas.h-1,max(0,floor(v*atlas.h)))*atlas.w
        angle[t]=atan2(x,z*cp-y*sp)*k
        angle[opposite]=-angle[t]
      }
    }
    s.tilt=pitch
  }
  function draw(moving=false){
    if(dead)return
    if(atlas && full){
      const {data,w,spacing,physical}=atlas
      const output=moving?preview:full
      tiltMap(output)
      const {n,target,image,angle,first,row,rim,light}=output
      const out=image.data, offset=wrap(pose)*spacing
      const warm=physical?1:.84, cool=physical?.68:1
      for(let j=0;j<n;j++){
        const end=n-first[j]
        let t=j*n+first[j]
        for(let i=first[j];i<end;i++,t++) {
          let x=angle[t]+offset
          if(x<0)x+=w
          if(x>=w)x-=w
          const origin=row[t], left=x|0, f=x-left, a=(origin+left)*4
          const b=left===w-1?origin*4:a+4
          const hi=light[t]*f, lo=light[t]-hi, haze=rim[t], o=4*t
          out[o]=data[a]*lo+data[b]*hi+haze*warm
          out[o+1]=data[a+1]*lo+data[b+1]*hi+haze*.887
          out[o+2]=data[a+2]*lo+data[b+2]*hi+haze*cool
        }
      }
      target.putImageData(image,0,0)
      if(target!==ctx) {
        ctx.clearRect(0,0,canvas.width,canvas.height)
        ctx.drawImage(target.canvas,0,0,canvas.width,canvas.height)
      }
    }
    project()
  }
  function resize(){
    if(dead||!ready)return
    const css=canvas.clientWidth||canvas.getBoundingClientRect().width||240
    const n=max(4,min(thumb?488:790,round(css*min(2,window.devicePixelRatio||1))))
    if(n===previousWidth)return
    previousWidth=n
    canvas.width=canvas.height=n
    if(!atlas || n>atlas.h*1.25)atlas=texture(max(n,thumb?396:656))
    full=surface(n,ctx)
    preview=n>450 && interactive?surface(450,make(450,450).getContext('2d')):full
    draw()
    schedule()
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame)
    frame=0
  }
  function schedule(){
    if(frame||dead||document.hidden)return
    if(tween||drag?.moved||canOrbit())frame=requestAnimationFrame(tick)
  }
  function settle(yaw,tilt){
    tween=null
    pose=idlePose=wrap(yaw)
    pitch=idlePitch=tilt
    age=lastTick=0
    draw()
    schedule()
  }
  function notify(index,auto){
    notifying=true
    try {onSelect(index,auto)} finally {notifying=false}
  }
  // Scrolling changes which pixels need painting, never the orbit clock.
  // Keep the active project in sync even when only the text is on screen.
  function orbit(dt){
    age+=dt
    if(!interactive){
      pose=idlePose+age*count/45
      if(visible)draw()
      return
    }
    const t=age/(45/count),next=wrap(selected+1)
    // Never come to rest between works. The base angular speed carries
    // through the seam as the next photograph eases into the centre.
    if(timer)timer.style.setProperty('--progress',t<1?t:0)
    const approach=smooth((t-.67)/.33)
    pose=idlePose+.36*t+.64*approach
    pitch=idlePitch+(pitch0(next)-idlePitch)*approach
    if(t>=1){
      selected=next
      visited=true
      pose=idlePose=next
      pitch=idlePitch=pitch0(next)
      age-=45/count
      notify(next,true)
    }
    if(visible)draw(t<1&&approach>0)
  }
  function tick(now) {
    frame=0
    if(dead||document.hidden)return
    if(drag?.moved){draw(true);return}
    if(tween){
      const {start,dist,initial,tilt,began,duration}=tween,t=clamp((now-began)/duration)
      if(t>=1||reduce.matches){settle(start+dist,tilt);return}
      const s=smooth(t)
      pose=start+dist*s
      pitch=initial+(tilt-initial)*s
      draw(true)
    }else if(canOrbit()){
      if(!lastTick||now-lastTick>=33){
        const dt=lastTick?min(.09,(now-lastTick)/1000):0
        lastTick=now
        orbit(dt)
      }
    }
    schedule()
  }
  function to(index,instant=false,keepTilt=false){
    if(dead||!Number.isInteger(index)||index<0||index>=count)return
    if(selected===index&&notifying)return
    if(interactive&&(visited||keepTilt))pauseArtwork()
    if(selected===index&&tween&&!instant)return
    if(timer)timer.style.setProperty('--progress',0)
    visited=true
    selected=index
    stop()
    const dist=wrap(index-pose+count/2)-count/2
    const tilt=keepTilt ? pitch : pitch0(index)
    // Pausing affects automatic motion only. A chosen number still turns
    // into view along the shortest arc, including across 08 -> 01.
    if(reduce.matches||instant||!visible||document.hidden||abs(dist)+abs(tilt-pitch)<.0002){
      settle(index,tilt)
      return
    }
    tween={start:pose,dist,initial:pitch,tilt,began:performance.now(),duration:225+min(585,abs(dist)*265)}
    schedule()
  }
  function down(e) {
    if(e.button!==0||e.isPrimary===false||drag)return
    const box=canvas.getBoundingClientRect()
    const dx=e.clientX-box.left-box.width*.5,dy=e.clientY-box.top-box.height*.5
    if(dx*dx+dy*dy>box.width*box.width*.25&&!e.target.closest('.pin'))return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:pose,tilt:pitch,moved:false,w:max(1,box.width)}
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved){
      if(hypot(dx,dy)<5)return
      drag.moved=true;stop();tween=null
      pauseArtwork()
      if(host.hasPointerCapture(e.pointerId)===false)host.setPointerCapture(e.pointerId)
      host.style.cursor='grabbing'
    }
    pose=drag.from-dx/(drag.w*.342)
    pitch=max(-.92,min(.92,drag.tilt-dy*2.3/drag.w))
    schedule()
  }
  function up(e) {
    if(!drag||e.pointerId!==drag.id)return
    // Touch starts with implicit capture on the canvas or the pin. Moving
    // capture to its parent must not be mistaken for the end of the gesture.
    if(e.type==='lostpointercapture'&&e.target!==host)return
    const moved=drag.moved
    drag=null
    if(!moved){schedule();return}
    lastDrop=performance.now()
    host.style.cursor='grab'
    const idx=e.type==='pointerup'?wrap(round(pose)):selected
    const changed=idx!==selected
    to(idx,false,true)
    if(changed)notify(idx,false)
  }
  function blockClick(e){
    if(e.detail && performance.now()-lastDrop<240){e.preventDefault();e.stopImmediatePropagation()}
  }
  function motion(){
    stop();lastTick=0
    if(tween&&(reduce.matches||!visible||document.hidden))settle(selected,tween.tilt)
    else {
      if(visible&&paused()&&!drag&&!tween)draw()
      schedule()
    }
  }
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],
    ['pointercancel',up],['lostpointercapture',up],['click',blockClick]]
  if(interactive){
    host.style.cursor='grab'
    listeners.forEach(([name,fn])=>host.addEventListener(name,fn,true))
    window.addEventListener('pointerup',up)
    window.addEventListener('pointercancel',up)
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null
  observer?.observe(canvas)
  const watch=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting
    if(visible)draw()
  }):null
  watch?.observe(canvas)
  window.addEventListener('resize',resize)
  window.addEventListener('motionchange',motion)
  document.addEventListener('visibilitychange',motion)
  reduce.addEventListener('change',motion)
  project()
  let pending=count
  function done(){
    if(!dead&&--pending===0){ready=true;resize()}
  }
  for(const src of sources){
    const im=new Image()
    photos.push(im)
    im.onload=im.onerror=done
    im.src=src
  }
  function destroy(){
    dead=true;stop()
    if(interactive){
      removeControls()
      window.removeEventListener('pointerup',up)
      window.removeEventListener('pointercancel',up)
      listeners.forEach(([name,fn])=>host.removeEventListener(name,fn,true))
      if(drag && host.hasPointerCapture(drag.id))host.releasePointerCapture(drag.id)
      host.style.cursor=savedCursor
    }
    observer?.disconnect();watch?.disconnect()
    window.removeEventListener('resize',resize)
    window.removeEventListener('motionchange',motion)
    document.removeEventListener('visibilitychange',motion)
    reduce.removeEventListener('change',motion)
    photos.forEach(im=>{im.onload=im.onerror=null})
    photos.length=0
    full=preview=atlas=drag=tween=null
  }
  return {to,destroy}
}
