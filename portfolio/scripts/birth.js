// The orbit owns left/top and scale. This launch only adds a temporary
// displacement, with zero relative velocity as it reaches the orbit.
const runningBirths = new WeakMap()
function birth(sky) {
  runningBirths.get(sky)?.destroy()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const blocked = () => still.matches || document.hidden || document.documentElement.classList.contains('still')
  const idle = {destroy() {}}
  if (!sky?.isConnected || blocked() || !sky.animate || !CSS.supports('translate', '1px')) return idle
  const box = sky.getBoundingClientRect()
  const w = box.width, h = box.height, cx = w * .52, cy = h * .5
  if (!w || !h) return idle
  const planets = [...sky.querySelectorAll('.orb')].map(orb => {
    const b = orb.getBoundingClientRect()
    return {orb, x: b.left + b.width / 2 - box.left - cx, y: b.top + b.height / 2 - box.top - cy}
  })
  if (!planets.length) return idle

  const dust = document.createElement('canvas')
  dust.className = 'birth-dust'
  dust.setAttribute('aria-hidden', 'true')
  const ctx = dust.getContext('2d')
  if (!ctx) return idle
  const ratio = Math.min(devicePixelRatio || 1, 2, 1920 / w)
  dust.width = Math.ceil(w * ratio)
  dust.height = Math.ceil(h * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, cx * ratio, cy * ratio)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  sky.append(dust)

  const duration = 940
  const animations = []
  const clamp = n => Math.max(0, Math.min(1, n))
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n))
  const play = (target, frames) => {
    if (target) animations.push(target.animate(frames, {duration, fill:'backwards'}))
  }
  planets.forEach(({orb, x, y}, i) => {
    const launch = .105 + .029 * i
    const path = [], growth = []
    for (let k = 0; k <= 32; k++) {
      const t = k / 32
      const u = clamp((t - launch) / (1 - launch))
      const rest = (1 - u) ** 3
      const bend = .56 * u * (1 - u) ** 2
      const dx = -x * rest + y * bend, dy = -y * rest - x * bend
      path.push({offset:t, translate:dx + 'px ' + dy + 'px', opacity:smooth(u / .22)})
      // Expansion trails separation so the planets have space between them.
      growth.push({offset:t, scale:String(1 - .985 * (1 - u) ** 2.45)})
    }
    play(orb, path)
    play(orb.querySelector('canvas, img'), growth)
    for (const label of orb.querySelectorAll('.flag, .tag')) {
      if(label.style.visibility==='hidden')continue
      play(label, [{opacity:0, offset:0}, {opacity:0, offset:launch + .42, easing:'ease-out'}, {offset:1}])
    }
  })

  // Most grains follow a tilted disc, a smaller fraction scatter out of plane.
  const rand = Math.random
  const grains = Array.from({length:Math.min(360, Math.round(106 + w * .3))}, (_, i) => {
    const a = i * 2.39996 + rand() * .17
    const spread = .13 + .84 * Math.sqrt(rand())
    const x = Math.cos(a) * w * .46 * spread
    const y = Math.sin(a) * h * .44 * spread * (i % 3 ? .32 + rand() * .17 : 1)
    return {
      x, y:y - x * .19, delay:.04 + rand() * .095, life:.43 + rand() * .43,
      size:.38 + rand() ** 3 * 1.17, alpha:.3 + rand() * .66,
      color:['#fff5d5','#f3c573','#f0b257','#ffdf9a'][i % 4]
    }
  })
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  light.addColorStop(0, '#ffffff')
  light.addColorStop(.07, '#fff8e6cd')
  light.addColorStop(.2, '#ffd7966b')
  light.addColorStop(.45, '#ed9f4532')
  light.addColorStop(1, '#e9a43d00')
  function glow(x, y, alpha) {
    if (alpha <= 0 || !x || !y) return
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.scale(x,y)
    ctx.fillStyle = light
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  function paint(t) {
    ctx.clearRect(-cx, -cy, w+1, h+1)
    const pulse = smooth(t / .105) * (1 - smooth((t - .105) / .39))
    const r = Math.min(w * .19, h * .31, 110)
    const reach = r * (.12 + .88 * smooth(t / .22))
    glow(reach, reach, .46 * pulse)
    glow(reach * 2.3, 2.3, pulse)
    glow(1.5, reach * .66, pulse * .76)
    glow(6 + 7 * pulse, 6 + 7 * pulse, pulse)
    for (const g of grains) {
      const a = (t - g.delay) / g.life
      if (a <= 0 || a >= 1) continue
      const distance = 1 - (1 - a) ** 2.7
      const trail = .002 + .052 * (1 - a) ** 3
      ctx.globalAlpha = g.alpha * smooth(a * 8) * (1 - smooth((a - .18) / .82))
      ctx.strokeStyle = g.color
      ctx.lineWidth = g.size
      ctx.beginPath()
      ctx.moveTo(g.x * (distance - trail), g.y * (distance - trail))
      ctx.lineTo(g.x * distance, g.y * distance)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  let raf = 0, ended = false
  const controller = {destroy}
  runningBirths.set(sky, controller)
  function destroy() {
    if (ended) return
    ended = true
    cancelAnimationFrame(raf)
    for (const a of animations) a.cancel()
    animations.length = 0
    dust.remove()
    dust.width = dust.height = 0
    still.removeEventListener('change', destroy)
    document.removeEventListener('visibilitychange', destroy)
    window.removeEventListener('motionchange', destroy)
    window.removeEventListener('resize', destroy)
    sky.removeEventListener('focusin', showTarget)
    runningBirths.delete(sky)
  }
  function showTarget(event) {
    if (event.target.closest('.orb:focus-visible')) destroy()
  }
  function tick() {
    const t = animations[0].currentTime / duration
    if (t >= 1 || !dust.isConnected || blocked() || animations[0].playState === 'idle') return destroy()
    paint(t)
    raf = requestAnimationFrame(tick)
  }
  still.addEventListener('change', destroy)
  document.addEventListener('visibilitychange', destroy)
  window.addEventListener('motionchange', destroy)
  window.addEventListener('resize', destroy)
  sky.addEventListener('focusin', showTarget)
  raf = requestAnimationFrame(tick)
  return controller
}
