// Each source is a photograph already projected onto a single hemisphere.
// Rotate that hemisphere on a tilted axis and let a thin atmosphere complete
// full orbits. No mirrored faces, lettering or photographic seams on the limb.
function makeMapGlobe(el, i) {
  const image = el.querySelector('img')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!image || !ctx) return {draw(){},destroy(){}}
  const {sin,cos,atan2,sqrt,min,max,round,PI} = Math
  const axis = [-.19,.23,-.14,.32,-.34,.14,-.24][i]
  const ca = cos(axis), sa = sin(axis)
  const side = min([194,152,168,178,146,186,140][i], innerWidth <= 740 ? 138 : 220)
  const N = 512, mask = N-1, tau = 2*PI
  const rim = i===5 ? [169,245,229] : i>=3 ? [255,226,184] : [187,219,255]
  const bright = [1.0,1.24,1.07,.97,1.41,.977,.82][i]
  const start = [-.23,.16,-.14,.17,.3,.19,-.18][i]
  const amplitude = [.48,.39,.49,.5,.61,.52,.36][i]
  // The robot and the hand are off-centre in the originals.
  const centre = i===0 ? .19 : i===3 ? -.14 : 0
  const speed = [.59,-.66,.53,.52,-.58,-.49,.62][i]
  const radius = side/2
  const frame = ctx.createImageData(side,side)
  const rgba = frame.data
  const width = new Uint16Array(side)
  const area = side*side
  const row = new Uint32Array(area), longitude = new Uint16Array(area)
  const shade = new Float32Array(area), sheen = new Float32Array(area)
  let texture, lastTime = 0, tick = -1, dead = false
  canvas.width = canvas.height = side
  canvas.className = 'map-globe'
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:50%;pointer-events:none'

  // Reconstruct longitude for each latitude once. Taper the final sliver of
  // the photographed hemisphere into the unlit side, retaining its local hue.
  function prepare() {
    if (dead || texture || !image.naturalWidth) return
    const helper = document.createElement('canvas')
    const n = side+24
    helper.width = helper.height = n
    const h = helper.getContext('2d')
    if (!h) return
    h.translate(n/2,n/2)
    h.rotate(-axis)
    h.drawImage(image,-n/2,-n/2,n,n)
    let src
    try { src=h.getImageData(0,0,n,n).data } catch { return }
    texture = new Uint8ClampedArray(N*side*4)
    const meridian = new Float32Array(N), gain = new Float32Array(N)
    for(let u=0;u<N;u++) {
      const a = (u/N-.5)*tau
      const edge = max(0,-cos(a))
      meridian[u] = sin(max(-PI/2,min(PI/2,a)))
      gain[u] = 1/(1+edge*edge*19)
    }
    const middle=(n-1)*.5, inset=n*.478
    for(let y=0;y<side;y++) {
      const v = (y+.5-radius)/radius
      const latitude = sqrt(1-v*v)
      const sy = middle+v*inset, iy=sy|0, fy=sy-iy
      for(let u=0;u<N;u++) {
        const sx = middle+meridian[u]*latitude*inset, ix=sx|0, fx=sx-ix
        const j=(iy*n+ix)*4, p=(y*N+u)*4
        for(let c=0;c<3;c++) {
          const q=j+c, b=q+n*4
          texture[p+c] = gain[u]*((1-fy)*(src[q]*(1-fx)+src[q+4]*fx)
                          + fy*(src[b]*(1-fx)+src[b+4]*fx))
        }
      }
      width[y] = max(0,Math.floor(radius*(1-latitude)))
      for(let x=width[y]; x<side-width[y]; x++) {
        const u=(x+.5-radius)/radius, k=y*side+x
        const z2=1-u*u-v*v, z=sqrt(max(0,z2))
        row[k] = min(side-1,max(0,((v*ca-u*sa+1)*radius)|0))*N
        longitude[k] = round((.5+atan2(u*ca+v*sa,z)/tau)*N*64)
        // Screen-space illumination stays fixed while the surface rotates.
        const facing = -.49*u-.59*v+.64*z
        const half = max(0,-.27*u-.326*v+.906*z)
        shade[k] = bright * (.23+.55*max(0,facing+.22)+.41*z)
        sheen[k] = (.16+.85*max(0,facing))*(1-z)**3.1
                 + (i===6 ? .025 : .078)*half**32 + .018*z
        rgba[4*k+3] = 255*min(1,max(0,.5+z2*radius*.5))
      }
    }
    helper.width=helper.height=0
    draw(lastTime)
    el.insertBefore(canvas,image.nextSibling)
  }

  function draw(time) {
    if (dead) return
    lastTime = time
    if (!texture) return
    const slice = Math.floor(time*26 + i*.37)
    if (slice===tick) return
    tick=slice
    const angle = centre+amplitude*sin(time*speed+start)
    const shift = round(angle*N*64/tau)
    const tr=rim[0], tg=rim[1], tb=rim[2]
    for(let y=0;y<side;y++) {
      const end=(y+1)*side-width[y]
      for(let k=y*side+width[y]; k<end; k++) {
        const pos=longitude[k]+shift, p=4*k
        const j=(row[k]+(pos>>6 & mask))*4
        const q=(row[k]+((pos>>6)+1 & mask))*4
        const b=(pos & 63)*shade[k]/64, a=shade[k]-b, s=sheen[k]
        rgba[p]   = texture[j]*a   + texture[q]*b   + tr*s
        rgba[p+1] = texture[j+1]*a + texture[q+1]*b + tg*s
        rgba[p+2] = texture[j+2]*a + texture[q+2]*b + tb*s
      }
    }
    ctx.putImageData(frame,0,0)
    // Sparse motes on the visible half of an independently turning shell.
    ctx.fillStyle='rgb('+rim.join(',')+')'
    for(let j=0;j<76;j++) {
      const phi=j*2.39996 + time*speed*.86
      const z=cos(phi)
      if (z<0) continue
      const v=(j/75-.5)*1.9, u=sin(phi)*sqrt(1-v*v)
      const x=radius*(1+(u*ca-v*sa)*.977), y=radius*(1+(v*ca+u*sa)*.977)
      ctx.globalAlpha=z*(j%9===0?.52:.25)
      ctx.fillRect(x,y,j%9===0?1.75:1.2,1.4)
    }
    ctx.globalAlpha=1
  }
  if (image.complete) prepare()
  else image.addEventListener('load', prepare, {once:true})
  return {draw,destroy(){
    dead=true
    image.removeEventListener('load',prepare)
    canvas.remove()
    canvas.width=canvas.height=0
    texture=null
  }}
}
