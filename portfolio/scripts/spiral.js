// The disc is rendered face-on. Projection and orbital motion belong to the map.
function spiral(kind) {
  const N = 736, R = N / 2
  const disc = document.createElement('canvas')
  disc.width = disc.height = N
  const ctx = disc.getContext('2d')
  const pixels = ctx.createImageData(N, N), rgba = pixels.data
  const tint = [[.62,.79,1], [1,.81,.56], [.54,.91,.89]][kind]
  const arms = [2,3,2][kind], pitch = [3.5,2.61,-3.07][kind]
  let seed = 217711 + kind * 193
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const field = new Float32Array(256 * 256)
  for (let i = 0; i < field.length; i++) field[i] = rand() - .5
  function noise(x,y) {
    const a = Math.floor(x), b = Math.floor(y), dx = x-a, dy = y-b
    const i = (a & 255), j = (a+1 & 255)
    const row = (b & 255) << 8, next = (b+1 & 255) << 8
    return (field[row+i]*(1-dx) + field[row+j]*dx)*(1-dy)
         + (field[next+i]*(1-dx) + field[next+j]*dx)*dy
  }

  // Sample gas and dust in a co-rotating frame. The inner disc turns more
  // rapidly, stretching the same cloud into sheared filaments near the core.
  const bands = 2048
  const radial = new Float32Array(bands * 5)
  for (let i=0; i<bands; i++) {
    const r = i / bands
    const a = pitch * Math.log(.136 + r) + kind * 1.8 + .24 * Math.sin(9*r + kind)
    radial[5*i] = Math.cos(a)
    radial[5*i+1] = Math.sin(a)
    radial[5*i+2] = Math.exp(-2.3*r) * Math.min(1, (1-r)**2*9)
    radial[5*i+3] = Math.exp(-16*r) * .58 + Math.exp(-r*r*98)*.16
    radial[5*i+4] = 1 - Math.exp(-r*r*81)
  }
  const density = new Float32Array(N*N)
  for (let y=0; y<N; y++) {
    const v = (y+.5-R)/R
    for (let x=0; x<N; x++) {
      const u = (x+.5-R)/R, radius = Math.sqrt(u*u + v*v)
      if (radius >= 1) continue
      const j = (radius * bands | 0)*5, index = y*N + x
      const px = u*radial[j] - v*radial[j+1], py = u*radial[j+1] + v*radial[j]
      const coarse = noise(px*6+47,py*6+11)
      const mid = noise(px*16+36,py*16+42)
      const small = noise(px*39,py*39)
      const fine = noise(px*88+9,py*88+75)
      const wisps = noise(u*48+19,v*48+73)
      const cloud = coarse + .87*mid + .72*small + .5*fine + .4*wisps
      const theta = Math.atan2(py,px) * arms + .69*coarse + .28*mid + .10*small + .11*wisps
      const peak = Math.cos(theta)
      const lane = Math.max(0, Math.cos(theta+.48+.45*mid+.17*fine))
      const ridge = 1 / (1+4.7*(1-peak))
      const branch = Math.max(0, Math.cos(theta*2-radius*10 + 1.2*cloud))
      const gap = Math.max(.055, 1 - lane**8 * (.67 + .34*coarse + .59*small + .49*fine + .52*wisps))
      const knot = Math.max(.1, 1 + 1.19*cloud)
      const gas = radial[j+2] * radial[j+4] * (.069 + .75*ridge + .19*branch**4) * gap * knot
      density[index] = gas
      const centre = radial[j+3] + radial[j+2]*.07
      const alpha = Math.min(1, centre + gas * (.55 + .69*rand()))
      const colour = Math.min(1, gas / (centre + gas + .012)) * (1-.55*alpha)
      const p = index*4
      rgba[p] = 255 * (1 + (tint[0]-1)*colour)
      rgba[p+1] = 255 * (1 + (tint[1]-1)*colour)
      rgba[p+2] = 255 * (1 + (tint[2]-1)*colour)
      rgba[p+3] = 255 * alpha
    }
  }
  // Cluster young stars along the bright side of the dust lanes.
  for (let i=0; i<78000; i++) {
    const x = (rand()*(N-20)|0)+10, y = (rand()*(N-20)|0)+10
    const c = x+y*N, d = density[c]
    if (rand() > d * 3.7) continue
    const mag = rand() ** 5
    const radius = mag > .97 ? 6 : mag > .77 ? 3 : 1
    const strength = (.22 + mag*.95) * Math.min(1, d * 6 + .28)
    for (let v=-radius; v<=radius; v++) {
      for (let u=-radius; u<=radius; u++) {
        const q = (c + v*N + u)*4
        const dist = u*u + v*v
        const f = strength / (1+dist*(radius===1 ? 7 : 2.6))
        rgba[q+3] += 255*f
        if (!dist) {
          rgba[q] += 80*f
          rgba[q+1] += 70*f
          rgba[q+2] += 65*f
        }
      }
    }
  }
  ctx.putImageData(pixels,0,0)
  const core = ctx.createRadialGradient(R,R,0,R,R,R*.16)
  core.addColorStop(0, '#ffffff')
  core.addColorStop(.065, '#fff9e0db')
  core.addColorStop(.19, '#ffecca64')
  core.addColorStop(.52, '#ffe4c322')
  core.addColorStop(1, '#ffebc500')
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = core
  ctx.fillRect(R*.84,R*.84,R*.32,R*.32)
  ctx.globalCompositeOperation = 'source-over'
  return disc
}
