// Kürelerin içindeki yavaş döngüler (ışığın akması, nefes, bakınma, süre halkası) saniyede dokuz kez ilerler.
// Çizim SVG'nin içinde olduğu için tarayıcı her karede bütün sayfanın yerleşimini yeniden hesaplıyordu; oysa bu
// hareketler saniyede bir iki piksel. Burada hepsi tek vuruşta, tek stil hesabıyla yazılır. Göz kırpma hızlıdır: o
// yalnız kırptığı anda gerçek hızında oynar. Ekranda olmayan küre, arka plandaki sekme ve 25 saniyedir dokunulmayan
// ekran durur (uygulamanın dinlenme kipiyle aynı süre: src/lib/restMode.js).
const LOOP = /(?:^|-)tyro-.*-(flow|spin|float|breathe|blink|scan-body|scan|tilt|think|plan|steps|listen|focus|connect|wait|pulse|ring)$/
const TIMER = "orb-timer"
const TICK = 110
// Küreyi dolanan çizgi hızlıdır: o görünürken vuruş sıklaşır.
const QUICK_TICK = 45
const REST_MS = 25_000
// Kapağın indiği aralıklar (mascot.mjs › blink): kare kare oynasın diye biraz öncesinden başlar.
const BLINKS = [
  [0.405, 0.455],
  [0.875, 0.925],
]

const ease = (u) => u * u * (3 - 2 * u)
// Anahtar kareleri eksik olan ikisi elle; ötekiler tarayıcının kendi anahtar karelerinden okunur (film).
const DRAW = {
  spin: (s, p) => (s.transform = `rotate(${(360 * ease(p)).toFixed(2)}deg)`),
  timer: (s, p) => (s.strokeDashoffset = (100 * (1 - Math.min(1, p))).toFixed(2)),
}
const NUMBER = /-?\d+(?:\.\d+)?/g

/** Döngünün iki karesi arasını yazan işlev. Kareler aynı kalıpta değilse null döner, hareket tarayıcıda kalır. */
function film(a) {
  const keys = a.effect.getKeyframes()
  const prop = ["transform", "strokeDashoffset", "opacity"].find((x) => x in (keys[0] ?? {}))
  const frames = keys.map((k) => {
    const text = String(k[prop])
    return { at: k.computedOffset, text, shape: text.replace(NUMBER, "#"), n: (text.match(NUMBER) ?? []).map(Number), even: k.easing === "linear" }
  })
  if (!prop || frames.length < 2 || frames.some((f) => f.shape !== frames[0].shape || f.text.includes("3d"))) return null
  return (s, p) => {
    let i = 0
    while (i < frames.length - 2 && frames[i + 1].at <= p) i++
    const [from, to] = [frames[i], frames[i + 1]]
    const u = Math.min(1, Math.max(0, (p - from.at) / (to.at - from.at || 1)))
    const k = from.even ? u : ease(u)
    let j = 0
    s[prop] = from.text.replace(NUMBER, () => (from.n[j] + (to.n[j] - from.n[j++]) * k).toFixed(3))
  }
}

const held = new Map()
let timer = 0
let last = 0
let touched = 0
let eyes = null

function adopt(a) {
  const el = a.effect?.target
  const box = el?.ownerSVGElement
  const kind = a.animationName === TIMER ? "timer" : LOOP.exec(a.animationName ?? "")?.[1]
  if (!kind || !box || held.has(el)) return
  const { duration, iterations } = a.effect.getTiming()
  if ((kind === "timer") !== (iterations === 1) || !(duration > 1500)) return
  const draw = kind === "blink" ? null : (DRAW[kind] ?? film(a))
  if (kind !== "blink" && !draw) return
  const h = { kind, duration, box, draw, t: a.currentTime ?? 0, blink: null }
  held.set(el, h)
  box.__near ??= true
  eyes?.observe(box)
  if (kind === "blink") {
    h.blink = a
    a.pause()
  } else {
    el.style.transition = "none"
    draw(el.style, (h.t % duration) / duration)
    el.style.animation = "none"
  }
  if (!timer) {
    last = performance.now()
    timer = setTimeout(tick, TICK)
  }
}

function tick() {
  const now = performance.now()
  const dt = Math.min(400, now - last)
  last = now
  let quick = false
  const resting = document.hidden || !document.hasFocus() || now - touched > REST_MS
  for (const [el, h] of held) {
    if (!el.isConnected) {
      held.delete(el)
      continue
    }
    // Süre halkası gerçek zamanı gösterir, dinlenirken de dolar; ötekiler durur.
    if ((resting && h.kind !== "timer") || !h.box.__near) continue
    h.t += dt
    if (h.kind !== "blink") {
      quick ||= h.kind === "ring"
      h.draw(el.style, h.kind === "timer" ? h.t / h.duration : (h.t % h.duration) / h.duration)
      if (h.kind === "timer" && h.t >= h.duration) held.delete(el)
      continue
    }
    const p = (h.t % h.duration) / h.duration
    const shut = BLINKS.some(([a, b]) => p >= a && p <= b)
    if (shut === (h.open === false)) continue
    h.open = !shut
    if (shut) {
      h.blink.currentTime = h.t
      h.blink.play()
    } else h.blink.pause()
  }
  timer = held.size ? setTimeout(tick, quick ? QUICK_TICK : TICK) : 0
}

export function startCalmOrbs() {
  if (typeof document.getAnimations !== "function") return
  touched = performance.now()
  for (const e of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"])
    window.addEventListener(e, () => (touched = performance.now()), { passive: true, capture: true })
  window.addEventListener("focus", () => (touched = performance.now()))
  if (typeof IntersectionObserver === "function")
    eyes = new IntersectionObserver((list) => list.forEach((e) => (e.target.__near = e.isIntersecting)), { rootMargin: "80px" })
  document.addEventListener(
    "animationstart",
    (e) => {
      if (!(e.target instanceof Element) || !(e.animationName === TIMER || LOOP.test(e.animationName))) return
      for (const a of e.target.getAnimations()) adopt(a)
    },
    true,
  )
}
