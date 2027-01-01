// Yükleme görseli: gişe. Gelen ayın bileti yazıcıdan çıkar, kopar ve yelpazedeki yerine gider. Birkaç ay
// birden gelirse yazıcı hızlanır. Fare: altındaki bilet yükselir. Basınca yelpazeden dalga geçer.
import { H, W, outline, paste, printTicket, topicColors } from "./ticket"

const SLOT = 70
const RADIUS = 560
const SPREAD = 0.86
const FLY_S = 0.5
const PRINT_S = 0.42
const FEEDS = 8
const WAVE_S = 1.2

const clamp = (v) => Math.min(1, Math.max(0, v))
const mix = (a, b, p) => a + (b - a) * p
const ease = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2)
/** Yazıcı kâğıdı adım adım sürer. */
const feed = (p) => {
  const at = Math.floor(p * FEEDS)
  return clamp((at + 1 - (1 - clamp((p * FEEDS - at) * 1.5)) ** 3) / FEEDS)
}

/** `get()` her karede okunur: `{ jobs, name, face(job) }`. Döner: durdurma. */
export function startBooth(canvas, get) {
  const g = canvas.getContext("2d")
  if (!g) return () => {}
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
  const look = { colors: topicColors(canvas.parentElement), scale: 1, font: "sans-serif" }
  // Yazıcının rengi de CSS'ten (`.trl-booth`).
  const { fontFamily, color: shell } = getComputedStyle(canvas)
  look.font = fontFamily
  const tickets = new Map()
  let line = []
  let [width, height, zoom, dpr, mid] = [0, 0, 1, 1, 0]
  let raf = 0
  let last = performance.now()
  let pointer = null
  let waves = []
  let full = false
  let resting = false

  const spotOf = (i, n) => {
    const angle = (i - (n - 1) / 2) * (SPREAD / Math.max(15, n - 1))
    const center = height / zoom + RADIUS - H
    return { x: Math.sin(angle) * RADIUS, y: center - Math.cos(angle) * RADIUS, angle, center }
  }
  const at = (x, y, angle, draw) => {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    draw()
    g.restore()
  }

  /** Biten ay sıraya girer; öndeki bilet basılır, bitince uçmaya başlar. */
  const advance = (jobs, dt, now) => {
    for (const job of jobs) {
      if (job.state !== "done") tickets.delete(job.key)
      else if (!tickets.has(job.key)) {
        const pic = printTicket(job, get().face(job), look)
        tickets.set(job.key, { pic, job, print: calm.matches ? 1 : 0, fly: calm.matches ? 1 : 0 })
        if (!calm.matches) line.push(job.key)
      }
    }
    line = line.filter((key) => tickets.has(key))
    const first = tickets.get(line[0])
    if (first) {
      first.print += dt / Math.max(0.13, PRINT_S / line.length)
      if (first.print >= 1) line.shift()
    }
    for (const one of tickets.values())
      if (one.print >= 1 && one.fly < 1) one.fly = Math.min(1, one.fly + dt / FLY_S)
    const ready = jobs.length > 0 && jobs.every((j) => (tickets.get(j.key)?.fly ?? 0) >= 0.7)
    if (ready && !full && !calm.matches) waves.push({ at: now, from: -SPREAD / 2 })
    full = ready
  }

  const draw = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const { jobs, name } = get()
    advance(jobs, dt, now)
    waves = waves.filter((v) => now - v.at < WAVE_S * 1000)
    g.setTransform(zoom * dpr, 0, 0, zoom * dpr, mid * dpr, 0)
    g.clearRect(-2000, -200, 4000, 4000)
    const n = jobs.length
    const spots = jobs.map((_, i) => spotOf(i, n))
    // Boş yerler: bekleyen ay soluk, okunan ay nabız gibi.
    for (const [i, job] of jobs.entries()) {
      if (tickets.get(job.key)?.fly) continue
      const pulse = job.state === "busy" && !calm.matches ? 0.5 + 0.5 * Math.sin(now / 190) : 0
      at(spots[i].x, spots[i].y, spots[i].angle, () => {
        outline(g)
        g.setLineDash(job.state === "wait" ? [4, 5] : [])
        g.strokeStyle = `rgb(255 255 255 / ${0.13 + pulse * 0.3})`
        g.lineWidth = 1
        g.stroke()
        g.setLineDash([])
      })
    }
    // Farenin altındaki bilet: görünen şerit biletin sol kenarı, sonuncunun tamamı.
    let hot = -1
    if (pointer && n)
      for (const [i, s] of spots.entries()) {
        const a = Math.atan2(pointer.x, s.center - pointer.y)
        const d = Math.hypot(pointer.x, s.center - pointer.y)
        const inside = a > s.angle - W / 2 / RADIUS && a < s.angle + W / 2 / RADIUS
        if (inside && Math.abs(d - RADIUS) < H / 2 && tickets.get(jobs[i].key)?.fly === 1) hot = i
      }
    const order = jobs.map((_, i) => i).filter((i) => i !== hot)
    if (hot >= 0) order.push(hot)
    for (const i of order) {
      const one = tickets.get(jobs[i].key)
      if (!one?.fly) continue
      const s = spots[i]
      const p = ease(one.fly)
      const arc = Math.sin(one.fly * Math.PI)
      one.lift = mix(one.lift ?? 0, i === hot ? 1 : 0, calm.matches ? 1 : 1 - Math.exp(-dt * 16))
      let up = one.lift * 40
      for (const v of waves) {
        const front = v.from + ((now - v.at) / 1000 / WAVE_S) * SPREAD * 1.5
        up += 18 * Math.exp(-(((s.angle - front) / 0.1) ** 2))
      }
      const tilt = arc * 0.14 * (i % 2 ? 1 : -1)
      at(
        mix(0, s.x, p) + Math.sin(s.angle) * up,
        mix(SLOT + H / 2, s.y, p) - Math.cos(s.angle) * up + arc * 14,
        s.angle * p + tilt,
        () => paste(g, one.pic),
      )
    }
    const printing = tickets.get(line[0])
    if (printing) {
      g.save()
      g.beginPath()
      g.rect(-W, SLOT, W * 2, H * 2)
      g.clip()
      at(0, SLOT - H / 2 + H * feed(clamp(printing.print)), 0, () => paste(g, printing.pic))
      g.restore()
    }
    machine(name, jobs.some((j) => j.state === "busy") && !calm.matches && Math.sin(now / 90) < 0)
  }

  const box = (x, y, w, h, r, color) => {
    g.fillStyle = color
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const machine = (name, blink) => {
    box(-128, -30, 256, SLOT + 30, 22, shell)
    box(-128, -30, 256, SLOT + 30, 22, "rgb(0 0 0 / 0.32)")
    box(-128, -30, 256, SLOT + 8, 22, shell)
    box(-W / 2 - 12, SLOT - 15, W + 24, 7, 3.5, "rgb(0 0 0 / 0.85)")
    g.font = `600 16px ${look.font}`
    g.textAlign = "left"
    g.fillStyle = "white"
    g.fillText(name, -106, 35)
    g.globalAlpha = blink ? 0.35 : 1
    box(94, 24.5, 9, 9, 4.5, look.colors[7])
    g.globalAlpha = 1
  }

  const loop = (now) => {
    // Çekim başlamadan sahne durgun: boşuna çizilmez.
    const idle = !waves.length && get().jobs.every((j) => j.state === "wait")
    if (width && !(idle && resting)) draw(now)
    resting = idle
    raf = requestAnimationFrame(loop)
  }
  const size = new ResizeObserver(() => {
    width = canvas.offsetWidth
    height = canvas.offsetHeight
    if (!width || !height) return
    dpr = Math.min(2, window.devicePixelRatio || 1)
    // Geniş kapta tuval bütün sahne, gişe yazının karşısındaki yarıda; dar kapta kendi satırında.
    const side = canvas.parentElement.clientHeight - height < 8
    const room = side ? width * 0.58 : width
    zoom = Math.min(1.05, room / 680, height / 500)
    mid = side ? width - room / 2 : width / 2
    if (side && getComputedStyle(canvas).direction === "rtl") mid = room / 2
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    look.scale = Math.max(1, zoom * dpr)
    for (const one of tickets.values()) one.pic = printTicket(one.job, get().face(one.job), look)
    draw(performance.now())
  })
  const spot = (e) => {
    const r = canvas.getBoundingClientRect()
    return { x: (e.clientX - r.left - mid) / zoom, y: (e.clientY - r.top) / zoom }
  }
  const on = {
    pointermove: (e) => (pointer = spot(e)),
    pointerleave: () => (pointer = null),
    pointerdown: () => {
      if (!calm.matches) waves = [...waves.slice(-2), { at: performance.now(), from: -SPREAD / 2 }]
    },
  }
  for (const [name, fn] of Object.entries(on)) canvas.addEventListener(name, fn)
  size.observe(canvas)
  raf = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(raf)
    size.disconnect()
    for (const [name, fn] of Object.entries(on)) canvas.removeEventListener(name, fn)
  }
}
