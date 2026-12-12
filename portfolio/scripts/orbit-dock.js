function installDock() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let row, icons = [], hot, touch = null, releaseTimer, frame = 0, previousTime = 0
  let x = null, pitch, reach, zoom, spread
  const linkAt = node => node?.closest?.('.socials > a')
  // Same mass, stiffness and damping as SocialDock.tsx. The two real roots
  // give the exact damped step for any frame rate, including dropped frames.
  const mass = .16, stiffness = 320, damping = 20
  const disc = Math.sqrt(damping*damping - 4*mass*stiffness)
  const slow = (-damping + disc) / (2*mass)
  const fast = (-damping - disc) / (2*mass)
  function advance(axis, goal, e1, e2) {
    const offset = axis.value - goal
    const a = (axis.speed - fast*offset) / (slow-fast)
    const b = offset - a
    axis.value = goal + a*e1 + b*e2
    axis.speed = slow*a*e1 + fast*b*e2
    if (Math.abs(axis.value-goal) < .0005 && Math.abs(axis.speed) < .01) {
      axis.value = goal
      axis.speed = 0
      return false
    }
    return true
  }
  function animate(now) {
    frame = 0
    if (!row?.isConnected || reduced.matches) return reset()
    const dt = previousTime ? Math.min(.065, (now-previousTime) / 1000) : 1/60
    previousTime = now
    const e1 = Math.exp(slow*dt), e2 = Math.exp(fast*dt)
    let moving = false
    for (const icon of icons) {
      // Both magnification and rotation depend on the continuous mouse
      // position, never on which link currently owns the brand colour.
      const d = x == null ? 1 : Math.max(-1, Math.min(1, (icon.cx-x)/reach))
      const level = (1 + Math.cos(Math.PI*d)) * .5
      const lean = Math.sin(Math.PI*d) * (1-d*d)
      const a = advance(icon.lift, level, e1, e2)
      const b = advance(icon.lean, lean, e1, e2)
      moving ||= a || b
      const s = icon.lift.value, t = icon.lean.value
      const transform = s || t
        ? 'translate3d(' + (spread*t).toFixed(2) + 'px,' + (-4*s).toFixed(2) + 'px,0) rotate(' +
          (5*t).toFixed(2) + 'deg) scale(' + (1+zoom*s).toFixed(4) + ')'
        : ''
      if (icon.last !== transform) {
        icon.svg.style.transform = transform
        icon.last = transform
      }
    }
    if (moving) frame = requestAnimationFrame(animate)
    else {
      previousTime = 0
      if (x === null) reset()
    }
  }
  function measure(dock) {
    reset()
    row = dock
    // Layout reads are limited to entry or viewport changes. Only the
    // child SVGs are transformed, so the anchors remain stable hit targets.
    icons = Array.from(dock.querySelectorAll('a'), link => {
      const rect = link.getBoundingClientRect()
      return {link, svg:link.querySelector('svg'), cx:rect.left+rect.width/2,
        last:'', lift:{value:0,speed:0}, lean:{value:0,speed:0}}
    })
    pitch = Math.max(1, (icons.at(-1).cx-icons[0].cx)/Math.max(1,icons.length-1))
    reach = Math.min(118, 2.35*pitch)
    zoom = Math.max(.42, Math.min(.72, .47 + (pitch-30)*.015))
    spread = Math.min(10, pitch*.235)
    dock.style.setProperty('--dock-half-step', pitch*.5+'px')
  }
  function setHot(link, colour) {
    if (hot !== link) {
      hot?.removeAttribute('data-dock-active')
      hot?.removeAttribute('data-dock-label')
      hot = link
      hot?.setAttribute('data-dock-label', '')
    }
    hot?.toggleAttribute('data-dock-active', colour)
  }
  function reset() {
    clearTimeout(releaseTimer)
    cancelAnimationFrame(frame)
    previousTime = frame = 0
    touch = x = null
    setHot(null, false)
    for (const icon of icons) icon.svg.style.transform = ''
    row?.style.removeProperty('--dock-half-step')
    row = null
    icons = []
  }
  function aim(dock, link, pointerX, colour = true) {
    if (dock !== row) measure(dock)
    clearTimeout(releaseTimer)
    const target = pointerX ?? icons.find(icon => icon.link === link)?.cx
    if (target == null || target < icons[0].cx-pitch/2 || target > icons.at(-1).cx+pitch/2) return settle()
    setHot(link, colour)
    x = target
    if (!frame && !reduced.matches) frame = requestAnimationFrame(animate)
  }
  function settle() {
    if (!row) return
    const focused = linkAt(document.activeElement)
    if (focused?.matches(':focus-visible')) return aim(focused.parentElement, focused, null, false)
    setHot(null, false)
    if (reduced.matches) return reset()
    x = null
    if (!frame) frame = requestAnimationFrame(animate)
  }
  // Delegation also handles a new home page after navigating back.
  function hover(event) {
    if (event.pointerType === 'touch' || touch !== null) return
    const dock = event.target.closest?.('.socials')
    if (dock) aim(dock, linkAt(event.target), event.clientX)
  }
  document.addEventListener('pointerover', hover, {passive:true})
  document.addEventListener('pointermove', hover, {passive:true})
  document.addEventListener('pointerout', event => {
    if (row && event.pointerType !== 'touch' && row.contains(event.target) && !row.contains(event.relatedTarget)) settle()
  }, {passive:true})
  document.addEventListener('pointerdown', event => {
    const link = linkAt(event.target)
    if (!link) { if (row) reset(); return }
    if (event.pointerType !== 'touch' || !event.isPrimary) return
    aim(link.parentElement, link, null)
    touch = event.pointerId
  }, {passive:true})
  document.addEventListener('pointerup', event => {
    if (touch !== event.pointerId) return
    touch = null
    releaseTimer = setTimeout(settle, 220)
  }, {passive:true})
  document.addEventListener('pointercancel', event => {
    if (touch === event.pointerId) { touch = null; settle() }
  }, {passive:true})
  document.addEventListener('focusin', event => {
    const link = linkAt(event.target)
    if (link?.matches(':focus-visible')) aim(link.parentElement, link, null, false)
    else if (row && !link) settle()
  })
  document.addEventListener('focusout', event => {
    if (event.target === hot && !linkAt(event.relatedTarget) && touch === null) settle()
  })
  window.addEventListener('blur', reset)
  window.addEventListener('resize', reset, {passive:true})
  reduced.addEventListener('change', reset)
}
