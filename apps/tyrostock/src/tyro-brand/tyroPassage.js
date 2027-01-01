/**
 * tyro uygulamaları arası GEÇİŞ. Bekleme ekranı değil, tek bir hareket: logonun "o"su olan küre yerinden
 * kalkar, ışığı ekranı kaplar, ortada yeni uygulamanın adını yazar, sonra yeni sayfanın logosundaki yerine
 * oturur ve ışığını geri toplar. İlerleme çubuğu, ikinci küre, "bağlanılıyor" yok.
 *
 *   kalkış (eski sayfa)  → `openTyroApp`: küre + ışık + ad yazılır, sonra sayfa değişir
 *   varış (yeni sayfa)   → `arriveTyroApp`: aynı kare ilk boyamada durur (index.html'deki satır içi betik,
 *                          `demo/apps/passagePlugin.mjs`), uygulama çizilince logo yerine uçar
 *
 * Hız: yeni sayfa tıklandığı anda arkada, ayrı süreçte açılmaya başlar (`ahead`); kalkış biterken hazırdır ve
 * çizimi hareketi takmaz. Desteklemeyen tarayıcıda (Safari, Firefox) yalnız dosyaları önden iner.
 *
 * Çerçevesiz ve bağımsız: React yok, kendi CSS'i var, `<html>`e eklenir. Hareketli her katman yalnız
 * transform/opacity kullanır (yeni uygulama açılırken ana iş parçacığı doluyken de akıcı kalsın diye).
 */
import { TYR, WORDMARK } from "./tyroWordmark.js"
import { STROKE, WORD_GAP, productPath } from "./productWord.js"
import { PRODUCT_COLORS, PRODUCT_COLORS_DARK } from "./productColors.js"
import { pageEn, tyroApp } from "./tyroApps.js"

const KEY = "tyro.gecis"
const { box, orb } = WORDMARK
const ORB_PX = 108 // kürenin en büyük hâli; küçük hâller bunun ölçeklenmişi (büyütülünce bulanır)
const OUT = "cubic-bezier(.16,1,.3,1)"
const GLIDE = "cubic-bezier(.62,.02,.16,1)"
const LILAC = "#b79cff"

const CSS = `
.tg{position:fixed;inset:0;z-index:2147483600;overflow:hidden;contain:strict;cursor:default;color:var(--ink);-webkit-user-select:none;user-select:none}
.tg-wash{position:absolute;border-radius:50%;will-change:transform;
  background:radial-gradient(closest-side,var(--paper) 0 78%,color-mix(in srgb,var(--tone) 12%,var(--paper)) 85%,color-mix(in srgb,var(--tone) 22%,transparent) 91%,transparent 98%)}
.tg-fly{position:absolute;transform-origin:0 0;will-change:transform}
.tg-fly svg{display:block;overflow:visible}
.tg-word{position:absolute;inset:0}
.tg-l{will-change:transform,opacity;transform-box:fill-box;transform-origin:center}
.tg-x,.tg-y{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
.tg-orb{position:absolute;left:${-ORB_PX / 2}px;top:${-ORB_PX / 2}px;width:${ORB_PX}px;height:${ORB_PX}px;will-change:transform}
.tg-orb>svg,.tg-lit{position:absolute;inset:0;width:100%;height:100%}
.tg-eyes{position:absolute;left:0;top:0;width:100%;height:100%;will-change:transform}
.tg-eyes i{position:absolute;width:12.9%;height:12.9%;top:49.05%;border-radius:50%;background:#fff;will-change:transform}
.tg-eyes i:first-child{left:33.05%}.tg-eyes i:last-child{left:55.05%}
.tg-rim{position:absolute;inset:-1px;border-radius:50%;opacity:0;will-change:transform,opacity;
  background:conic-gradient(from 0deg,transparent 0 45%,var(--tone) 82%,color-mix(in srgb,var(--tone) 45%,#fff) 99%,transparent 100%);
  -webkit-mask:radial-gradient(closest-side,transparent calc(100% - 7px),#000 calc(100% - 6px));mask:radial-gradient(closest-side,transparent calc(100% - 7px),#000 calc(100% - 6px))}
.tg-shade{position:absolute;left:-46px;top:62px;width:92px;height:16px;border-radius:50%;opacity:0;will-change:transform,opacity;
  background:radial-gradient(closest-side,color-mix(in srgb,var(--tone) 34%,rgba(10,10,20,.5)),transparent)}
`

const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const frame = () => new Promise((r) => requestAnimationFrame(r))
const settled = (a) => a.finished.catch(() => {})

/** Sayfa koyu mu: sınıf/öznitelik ya da ilk dolu zeminin parlaklığı. */
function isDarkPage() {
  const h = document.documentElement
  if (h.classList.contains("dark") || h.dataset.theme === "dark" || h.dataset.tyTheme === "dark") return true
  for (const el of [document.body, h]) {
    const m = el && getComputedStyle(el).backgroundColor.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/)
    if (m && (m[4] === undefined || Number(m[4]) > 0.5)) return 0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3] < 90
  }
  return false
}

/** Obsidyen küre (gözsüz; gözler ayrı katman). İki ışık üst üste: logonun leylağı ve uygulamanın rengi. Koyuda logodaki halka. */
function orbSvg(tone, dark) {
  const lit = (id) =>
    `<g class="tg-lit-${id}"><circle cx="100" cy="100" r="100" fill="url(#tg-${id})"/><circle cx="100" cy="100" r="98.8" fill="none" stroke="url(#tg-${id}r)" stroke-width="2.4"/></g>`
  const defs = (id, c) =>
    `<radialGradient id="tg-${id}" gradientUnits="userSpaceOnUse" cx="108" cy="184" r="66"><stop offset="0" stop-color="${c}" stop-opacity=".78"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="tg-${id}r" gradientUnits="userSpaceOnUse" x1="30" y1="20" x2="170" y2="180"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="${c}" stop-opacity=".45"/><stop offset=".62" stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity=".95"/></linearGradient>`
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="tg-b" gradientUnits="userSpaceOnUse" cx="66" cy="58" r="172"><stop offset="0" stop-color="#4b4b58"/><stop offset=".26" stop-color="#23232a"/><stop offset=".6" stop-color="#0e0e12"/><stop offset="1" stop-color="#020203"/></radialGradient><radialGradient id="tg-s"><stop offset="0" stop-color="#fff" stop-opacity=".46"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${defs("a", LILAC)}${defs("t", tone)}</defs>${dark ? '<circle cx="100" cy="100" r="102" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="8.1"/>' : ""}<circle cx="100" cy="100" r="100" fill="url(#tg-b)"/>${lit("a")}${lit("t")}<ellipse cx="64" cy="44" rx="50" ry="25" transform="rotate(-28 64 44)" fill="url(#tg-s)"/></svg>`
}

/** Sahne: son karesiyle kurulur (küre yerinde, ad yazılı). Kalkış bunun üzerine animasyon ekler. */
function buildStage(app, dark) {
  const tone = (dark ? PRODUCT_COLORS_DARK : PRODUCT_COLORS)[app.word] ?? "#7c5cff"
  const name = app.word ? productPath(app.word, orb.cx + orb.r + WORD_GAP + STROKE / 2) : null
  const unitsW = (name ? name.right + STROKE / 2 + 4 : WORDMARK.right) - box.x
  // Görünen mürekkebin sağ kenarı (kutunun sağındaki 4 birimlik pay ortalamaya girmez).
  const inkW = (name ? name.right + STROKE / 2 : WORDMARK.right) - box.x
  const vw = window.innerWidth
  const vh = window.innerHeight
  const H = Math.min(78, ((vw - 56) * box.h) / unitsW)
  const S = H / box.h
  const W = unitsW * S
  // Tam orta: yatayda "t"nin solundan son harfin sağına, dikeyde harflerin ve kürenin orta hattı.
  const left = (vw - inkW * S) / 2
  const top = vh / 2 - (orb.cy - box.y) * S
  const at = { x: (orb.cx - box.x) * S, y: (orb.cy - box.y) * S, k: (2 * orb.r * S) / ORB_PX }

  const el = document.createElement("div")
  el.className = "tg"
  el.setAttribute("role", "status")
  const title = `tyro${app.word ? ` ${app.word}` : ""}`
  el.setAttribute("aria-label", pageEn() ? `Opening ${title}` : `${title} açılıyor`)
  el.style.cssText = `--tone:${dark && !app.word ? `color-mix(in srgb,${tone} 55%,#fff)` : tone};--paper:${dark ? "#0c0c10" : "#fafafa"};--ink:${dark ? "#fff" : "#0b0b12"}`
  // Yolun parçaları: t (gövde + çizgi), y (iki kol), r.
  const part = TYR.split(/(?=M)/)
  const letters = [part.slice(0, 2), part.slice(2, 4), part.slice(4)]
    .map((ds) => `<g class="tg-l" fill="currentColor">${ds.map((d) => `<path d="${d}"/>`).join("")}</g>`)
    .join("")
  const strokes = name
    ? name.segs.flatMap((s) => s.d.split(/(?=M)/).map((d) => `<path d="${d}" transform="translate(${s.x} 0)"/>`)).join("")
    : ""
  el.innerHTML = `<style>${CSS}</style><div class="tg-wash"></div><div class="tg-fly" style="left:${left}px;top:${top}px;width:${W}px;height:${H}px"><div class="tg-word"><svg viewBox="${box.x} ${box.y} ${unitsW} ${box.h}" width="${W}" height="${H}" aria-hidden="true">${letters}<g class="tg-ink" fill="none" stroke="var(--tone)" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">${strokes}</g></svg></div><div class="tg-x" style="transform:translateX(${at.x}px)"><div class="tg-y" style="transform:translateY(${at.y}px)"><div class="tg-shade"></div><div class="tg-orb" style="transform:scale(${at.k})">${orbSvg(tone, dark)}<div class="tg-rim"></div><div class="tg-eyes"><i></i><i></i></div></div></div></div></div>`
  const $ = (q) => el.querySelector(q)
  $(".tg-lit-a").style.opacity = app.word ? 0 : 1
  $(".tg-lit-t").style.opacity = app.word ? 1 : 0
  return { el, $, app, W, H, S, left, top, at, vw, vh, size: { W, H } }
}

/** Işık: merkezi (x, y) olan, tam açıkken ekranı kaplayan daire. */
function placeWash({ $, vw, vh }, x, y) {
  const far = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y))
  const r = far / 0.75
  Object.assign($(".tg-wash").style, { left: `${x - r}px`, top: `${y - r}px`, width: `${2 * r}px`, height: `${2 * r}px` })
  return $(".tg-wash")
}

/** Uygulama adının/kürenin sayfadaki yeri: sol üst köşede (kenar çubuğu ya da üst başlık), görünür olan. */
function findHome(word) {
  const seen = (el) => {
    if (el.closest(".tg,.tys-pop")) return null
    const r = el.getBoundingClientRect()
    if (r.width < 8 || r.height < 6 || r.left < 0 || r.left > 360 || r.top < 0 || r.top > 130) return null
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null
    return { el, r }
  }
  const pick = (q) => [...document.querySelectorAll(q)].map(seen).filter(Boolean).sort((a, b) => a.r.top - b.r.top)[0]
  const w = pick(word ? `[data-tyro-word="${word}"]` : "[data-tyro-word]")
  if (w) {
    const s = w.r.height / box.h
    return { ...w, kind: "word", x: w.r.left + (orb.cx - box.x) * s, y: w.r.top + (orb.cy - box.y) * s, d: 2 * orb.r * s }
  }
  const o = pick("[data-tyro-orb]")
  return o ? { ...o, kind: "orb", x: o.r.left + o.r.width / 2, y: o.r.top + o.r.height / 2, d: o.r.width * 0.95 } : null
}

const warmed = new Set()
/** Üstüne gelinen uygulamanın sayfası ve giriş parçaları önden iner; geçişin sonunda hazır olsun. */
export function warmTyroApp(app) {
  if (!app || app.inside) return
  if (warmed.has(app.path) || navigator.connection?.saveData) return
  warmed.add(app.path)
  fetch(app.path, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.text() : ""))
    .then((html) => {
      for (const [, href] of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)) {
        const l = document.createElement("link")
        l.rel = "prefetch"
        l.href = href
        document.head.appendChild(l)
      }
    })
    .catch(() => warmed.delete(app.path))
}

/** Yeni sayfayı arkada açtırır (Chromium: speculation rules). Geçiş işareti önce yazılır ki oradaki perde ilk karede hazır olsun. */
function ahead(path) {
  if (!HTMLScriptElement.supports?.("speculationrules")) return
  const s = document.createElement("script")
  s.type = "speculationrules"
  s.textContent = JSON.stringify({ prerender: [{ source: "list", urls: [path], eagerness: "immediate" }] })
  document.head.appendChild(s)
}
const note = (id, dark) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id, dark, t: Date.now() }))
  } catch {
    /* depolama kapalıysa yeni sayfa geçişsiz açılır */
  }
}

let live = null
const clear = () => {
  live?.el.remove()
  live = null
}

/**
 * Uygulamayı açar. `go`: aynı belgedeki yol (ana uygulama ↔ tyro ticket) yönlendiriciyle açılsın diye;
 * verilmezse sayfa değişir.
 */
export async function openTyroApp(id, { go } = {}) {
  const app = tyroApp(id)
  if (!app || live) return
  const dark = isDarkPage()
  const from = findHome()
  const st = (live = buildStage(app, dark))
  document.documentElement.appendChild(st.el)
  if (!go) {
    note(id, dark)
    warmTyroApp(app)
    ahead(app.path)
  }
  await (reduced() ? fadeIn(st) : depart(st, from))
  if (go) {
    go(app.path)
    await arrive(st)
    return
  }
  note(id, dark)
  window.location.assign(app.path)
  setTimeout(clear, 8000) // sayfa değişmezse perde kalmasın
}

async function fadeIn(st) {
  placeWash(st, st.vw / 2, st.vh / 2)
  await settled(st.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "both" }))
}

// ── Kalkış ──
async function depart(st, from) {
  const { $, el, at, W, H, left, top, app } = st
  const x0 = from ? from.x : st.vw / 2
  const y0 = from ? from.y : st.vh / 2
  const k0 = (from ? from.d : 40) / ORB_PX
  const wash = placeWash(st, x0, y0)
  const run = (target, frames, o) => target.animate(frames, { fill: "both", easing: "linear", ...o })

  // 1 · Işık küreden yayılır, arayüzün üstünden geçer.
  run(wash, [{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 440, easing: "cubic-bezier(.5,.06,.3,1)" })

  // 2 · Küre toplanıp sıçrar; yatay ve dikey yol ayrı eğrilerde, yani yay çizer. Ortada büyür, sonra
  //     durmadan logodaki yerine ("o") küçülür.
  const GO = 40
  const MID = 340
  const END = 640
  const o = (t) => t / END
  const dur = { duration: END }
  const mx = W / 2
  const my = H / 2
  const X = (v) => `translateX(${v}px)`
  const Y = (v) => `translateY(${v}px)`
  run($(".tg-x"), [
    { transform: X(x0 - left), offset: 0 },
    { transform: X(x0 - left), offset: o(GO), easing: "cubic-bezier(.6,.02,.24,1)" },
    { transform: X(mx), offset: o(MID), easing: OUT },
    { transform: X(at.x), offset: 1 },
  ], dur)
  run($(".tg-y"), [
    { transform: Y(y0 - top), offset: 0 },
    { transform: Y(y0 - top), offset: o(GO), easing: "cubic-bezier(.3,.46,.2,1)" },
    { transform: Y(my), offset: o(MID), easing: OUT },
    { transform: Y(at.y), offset: 1 },
  ], dur)
  const tilt = Math.sign(mx - (x0 - left)) || 1
  run($(".tg-orb"), [
    { transform: `scale(${k0})`, offset: 0, easing: "ease-out" },
    { transform: `scale(${k0 * 1.1},${k0 * 0.84})`, offset: o(GO), easing: "cubic-bezier(.4,.1,.2,1)" },
    { transform: `rotate(${tilt * 7}deg) scale(${0.62},${0.57})`, offset: o(185), easing: "cubic-bezier(.2,.5,.3,1)" },
    { transform: "rotate(0deg) scale(1)", offset: o(MID), easing: OUT },
    { transform: `scale(${at.k})`, offset: 1 },
  ], dur)
  run($(".tg-shade"), [
    { opacity: 0, transform: "scale(.4)", offset: 0 },
    { opacity: 0, transform: "scale(.4)", offset: 0.42 },
    { opacity: 0.55, transform: "scale(1)", offset: o(MID), easing: "ease-out" },
    { opacity: 0, transform: "scale(.5)", offset: 0.82 },
    { opacity: 0, transform: "scale(.5)", offset: 1 },
  ], dur)

  // 3 · Işığın rengi değişir: leylak söner, uygulamanın rengi yanar.
  if (app.word) {
    run($(".tg-lit-a"), [{ opacity: 1 }, { opacity: 0 }], { delay: 190, duration: 260 })
    run($(".tg-lit-t"), [{ opacity: 0 }, { opacity: 1 }], { delay: 160, duration: 260 })
  }

  // 4 · "t", "y", "r" kürenin arkasından yelpaze gibi açılır: küreyle aynı anda, aynı eğriyle yola çıkar,
  //     yani hiçbir harf kürenin öbür yanından taşmaz.
    const mid = mx / st.S + box.x
  el.querySelectorAll(".tg-l").forEach((p) => {
    const b = p.getBBox()
    const dx = mid - (b.x + b.width / 2)
    run(p, [{ transform: `translateX(${dx}px) scale(.7)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: "none", opacity: 1 }], { delay: MID, duration: END - MID, easing: OUT })
  })

  // 5 · Ürün adı tek kalemde yazılır; gözler kalemi izler.
  const pens = [...el.querySelectorAll(".tg-ink path")]
  const start = MID + 70
  let end = MID + 260
  if (pens.length) {
    const len = pens.map((p) => Math.max(1, p.getTotalLength()))
    const total = len.reduce((a, b) => a + b, 0)
    const span = Math.min(330, 150 + total * 0.07)
    let done = 0
    pens.forEach((p, i) => {
      const L = len[i]
      const a = start + (done / total) * span
      p.style.strokeDasharray = `${L} ${L + STROKE * 2}`
      run(p, [{ strokeDashoffset: L, opacity: 0 }, { opacity: 1, offset: 0.06 }, { strokeDashoffset: 0, opacity: 1 }], { delay: a, duration: Math.max(70, (L / total) * span * 1.5), easing: "cubic-bezier(.35,.1,.3,1)" })
      done += L
    })
    end = start + span + 30
  }
  const all = end + 20
  const e = (t) => Math.min(1, t / all)
  const look = Math.hypot(mx - (x0 - left), my - (y0 - top)) || 1
  const lx = ((mx - (x0 - left)) / look) * 9
  const ly = ((my - (y0 - top)) / look) * 7
  run($(".tg-eyes"), [
    { transform: "none", offset: 0 },
    { transform: `translate(${lx}%,${ly}%)`, offset: e(100), easing: "ease-out" },
    { transform: `translate(${lx * 0.6}%,${ly * 0.4}%)`, offset: e(MID - 70), easing: "ease-in-out" },
    { transform: "none", offset: e(MID), easing: "ease-in-out" },
    { transform: app.word ? "translate(5%,1%)" : "none", offset: e(start + 30), easing: "ease-in-out" },
    { transform: app.word ? "translate(12%,0)" : "none", offset: e(end - 50), easing: "ease-in-out" },
    { transform: "none", offset: 1 },
  ], { duration: all })
  blink(st, MID - 60)
  await wait(all)
}

function blink({ el }, delay = 0) {
  el.querySelectorAll(".tg-eyes i").forEach((i) =>
    i.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.08)" }, { transform: "scaleY(1)" }], { delay, duration: 190, easing: "ease-in-out" }),
  )
}

// ── Varış ──
/** Yeni sayfanın ilk boyamasında çağrılır (satır içi betik). İşaret yoksa hiçbir şey yapmaz. */
export function arriveTyroApp() {
  let s = null
  try {
    s = JSON.parse(sessionStorage.getItem(KEY) || "null")
    sessionStorage.removeItem(KEY)
  } catch {
    /* depolama kapalı */
  }
  const app = s && Date.now() - s.t < 15000 ? tyroApp(s.id) : null
  if (!app) return
  const put = () => {
    clear()
    live = buildStage(app, s.dark)
    live.el.style.background = "var(--paper)"
    live.$(".tg-wash").style.display = "none"
    document.documentElement.appendChild(live.el)
  }
  put()
  if (!document.prerendering) return void arrive(live)
  // Sayfa arkada açılıyor: perde hazır bekler, öne gelince varış başlar
  document.addEventListener("prerenderingchange", () => {
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      /* depolama kapalı */
    }
    if (live?.vw !== window.innerWidth || live?.vh !== window.innerHeight) put()
    arrive(live)
  }, { once: true })
}

/** Uygulamanın logosu çizilip yerinde durana kadar bekler; ışık bu sırada kürenin kenarında döner. */
async function waitHome(st) {
  const t0 = performance.now()
  const age = () => performance.now() - t0
  const rim = st.$(".tg-rim")
  rim.animate([{ transform: "rotate(-40deg)" }, { transform: "rotate(320deg)" }], { duration: 1150, iterations: Infinity, easing: "linear" })
  rim.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 260, duration: 260, fill: "both" })
  let last = ""
  let still = 0
  let nextBlink = 1300
  let loaded = document.readyState === "complete" ? 0 : null
  for (;;) {
    await frame()
    if (!st.el.isConnected) return null
    if (loaded === null && document.readyState === "complete") loaded = age()
    if (age() > nextBlink) {
      blink(st)
      nextBlink = age() + 1700
    }
    const home = findHome(st.app.word ?? "tyro")
    // Dar kenar çubuğunda yalnız küre var: yazının geç çizilmediğinden emin olmak için biraz beklenir.
    const ok = home && (home.kind === "word" || age() > 500)
    const key = ok ? `${Math.round(home.r.left)}|${Math.round(home.r.top)}|${Math.round(home.r.width)}` : ""
    still = ok && key === last ? still + 1 : 0
    last = key
    if (still > 2) return home
    // Giriş sayfasında kenar çubuğu yok: bekleme, perde sakince kalksın.
    if (loaded !== null && age() - loaded > (/\/login\/?$/.test(location.pathname) ? 350 : 3400)) return null
    if (age() > 12000) return null
  }
}

async function arrive(st) {
  const home = await waitHome(st)
  if (live !== st) return
  const { $, el, H } = st
  const run = (target, frames, o) => target.animate(frames, { fill: "both", ...o })
  $(".tg-rim").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "both" })
  const wash = $(".tg-wash")
  wash.style.display = ""
  wash.getAnimations().forEach((a) => a.cancel())
  if (!home || reduced()) {
    await settled(run(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out" }))
    clear()
    return
  }
  // Işık artık varış yerinden toplanır: sayfa uzak köşeden logoya doğru açılır.
  st.vw = window.innerWidth
  st.vh = window.innerHeight
  placeWash(st, home.x, home.y)
  await frame()
  el.style.background = "none"
  el.style.pointerEvents = "none"

  const fly = $(".tg-fly")
  const word = home.kind === "word"
  const k = word ? home.r.height / H : home.d / (ORB_PX * st.at.k)
  const box0 = fly.getBoundingClientRect()
  const tx = word ? home.r.left - box0.left : home.x - box0.left - st.at.x * k
  const ty = word ? home.r.top - box0.top : home.y - box0.top - st.at.y * k
  const FLY = 460
  home.el.style.opacity = "0"
  const moved = run(fly, [{ transform: "none" }, { transform: `translate(${tx}px,${ty}px) scale(${k})` }], { duration: FLY, easing: GLIDE })
  run(wash, [{ transform: "scale(1)" }, { transform: "scale(0)" }], { delay: 20, duration: FLY, easing: "cubic-bezier(.6,.02,.24,1)" })
  run($(".tg-eyes"), [{ transform: "none" }, { transform: "translate(-9%,-6%)", offset: 0.35 }, { transform: "none" }], { duration: FLY, easing: "ease-in-out" })
  if (word) {
    // Harfler ve ad, varacağı yerin rengine döner (koyu başlıkta beyaz gibi).
    const ink = getComputedStyle(home.el.querySelector("path") ?? home.el).fill
    if (/^rgb/.test(ink)) run(el, [{ color: getComputedStyle(el).color }, { color: ink }], { delay: FLY * 0.45, duration: FLY * 0.4 })
    const pen = home.el.querySelector("g[stroke]:last-of-type")
    const g = $(".tg-ink")
    if (pen && g) run(g, [{ stroke: getComputedStyle(g).stroke }, { stroke: getComputedStyle(pen).stroke }], { delay: FLY * 0.45, duration: FLY * 0.4 })
  } else {
    run($(".tg-word"), [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out" })
  }
  await settled(moved)
  // Teslim: gerçek logo belirir, taşınan silinir.
  home.el.style.transition = "opacity .09s linear"
  home.el.style.opacity = ""
  blink(st)
  await wait(70)
  await settled(run(fly, [{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: "linear" }))
  home.el.style.transition = ""
  clear()
}

// Tarayıcının geri tuşuyla dönülen sayfa kalkışın son karesinde donmuş gelmesin.
if (typeof window !== "undefined") window.addEventListener("pageshow", (e) => e.persisted && clear())
