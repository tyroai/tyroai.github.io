import { safeExternalUrl } from "@/lib/utils"
import { TYRO_APPS } from "@/tyro-brand/tyroApps"
import { openTyroApp } from "@/tyro-brand/tyroPassage"

// Katalog kartının adresi uygulamanın kendisiyse (ör. tyroTicket: `https://tyroai.github.io/tyro-ticket`)
// yeni sekme değil, aynı sekmede uygulama içi geçiş. Üretim adresi geliştirmede de içeride açılır.
const SELF_HOSTS = ["tyroai.github.io"]

/** Uygulama içi yol (`/tyro-ticket?tab=overview`) ya da dış adreste null. */
export function internalAppPath(raw) {
  if (typeof window === "undefined") return null
  try {
    const u = new URL(String(raw ?? "").trim(), window.location.origin)
    const self = u.origin === window.location.origin || SELF_HOSTS.includes(u.hostname)
    return self && u.pathname !== "/" ? `${u.pathname}${u.search}${u.hash}` : null
  } catch {
    return null
  }
}

/** Adres bir tyro uygulamasıysa kaydı (`tyro-brand/tyroApps.js`), değilse null. */
export function tyroAppOf(raw) {
  const path = internalAppPath(raw)
  return path ? (TYRO_APPS.find((a) => a.path !== "/" && path.startsWith(a.path.replace(/\/$/, ""))) ?? null) : null
}

/**
 * Geçişin küresini `el`den kaldırır: `tyroPassage` küreyi sol üstteki logodan uçurur, karttan açılan uygulamada ise
 * küre tıklanan çizimin içinde duruyor. Sahne kurulduktan hemen sonra (ilk boyamadan önce) ilk karelerin yeri, kürenin
 * boyu ve ışığın merkezi oraya alınır. Sahne beklenen biçimde değilse hiçbir şey yapmaz; geçiş logodan başlar.
 */
function liftFrom(el) {
  const stage = document.querySelector("html > .tg")
  const r = el?.getBoundingClientRect()
  const anim = (q) => stage?.querySelector(q)?.getAnimations?.()[0]
  const [x, y, orb, wash] = [".tg-x", ".tg-y", ".tg-orb", ".tg-wash"].map(anim)
  const fly = stage?.querySelector(".tg-fly")
  if (!r?.width || !fly || !x || !y || !orb || !wash) return
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const k = r.width / stage.querySelector(".tg-orb").offsetWidth
  const start = (a, ...values) => {
    const frames = a.effect.getKeyframes()
    values.forEach((v, i) => (frames[i].transform = v))
    a.effect.setKeyframes(frames)
  }
  const tx = `translateX(${cx - parseFloat(fly.style.left)}px)`
  const ty = `translateY(${cy - parseFloat(fly.style.top)}px)`
  start(x, tx, tx)
  start(y, ty, ty)
  start(orb, `scale(${k})`, `scale(${k * 1.1},${k * 0.84})`)
  const far = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy)) / 0.75
  Object.assign(stage.querySelector(".tg-wash").style, {
    left: `${cx - far}px`,
    top: `${cy - far}px`,
    width: `${2 * far}px`,
    height: `${2 * far}px`,
  })
}

/**
 * Kartı açar. Demo: tyro uygulamaları (`/tyroforecast/`, `/tyroproject/` …) tyro geçişiyle açılır
 * (ortak marka paketi `tyroPassage`). Ana uygulamanın içindeki sayfalar (`inside`) ve öteki iç yollar
 * yönlendiriciyle, dış adresler yeni sekmede. `from`: geçişin küresinin kalkacağı öğe (vitrindeki küre).
 */
export function openAppUrl(raw, navigate, { from } = {}) {
  const app = tyroAppOf(raw)
  if (app) {
    openTyroApp(app.id, app.inside ? { go: navigate } : undefined)
    if (from) liftFrom(from)
    return
  }
  const path = internalAppPath(raw)
  if (path) {
    navigate(path)
    return
  }
  const safe = safeExternalUrl(raw)
  if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
}
