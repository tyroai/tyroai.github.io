import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import FavouriteIcon from "@hugeicons/core-free-icons/FavouriteIcon"
import { BrandText } from "@/components/brand/BrandText"
import { useLocale } from "@/hooks/useLocale"
import { openAppUrl, tyroAppOf } from "@/lib/appLink"
import { TYRO_APPS, appHint, canOpen } from "@/tyro-brand/tyroApps"
import { warmTyroApp } from "@/tyro-brand/tyroPassage"
import { nodes } from "./cizim"
import { ENSTRUMAN } from "./enstrumanlar"
import "./vitrin.css"

const SAKIN = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
const DOKUNMATIK = () => window.matchMedia?.("(hover: none)").matches
const ORTA = { x: 0, y: 0 }

/**
 * Çizimi uyandırır ve uyutur. Uyurken kare hesabı yok; uyanınca `k` yumuşakça 1'e çıkar, bırakınca 0'a iner ve durur.
 * Hareketi azalt açıksa çizim tek karede uyanık hâline geçer, oynamaz.
 */
function useUyanis(svgRef, boya) {
  const st = useRef({ k: 0, hedef: 0, t: 99, s: 0, m: { ...ORTA }, mh: ORTA, kare: 0, son: 0 })
  useLayoutEffect(() => {
    if (svgRef.current) boya(nodes(svgRef.current), 0, 99, ORTA, 0)
    const q = st.current
    return () => {
      cancelAnimationFrame(q.kare)
      q.kare = 0
    }
  }, [svgRef, boya])
  return useMemo(() => {
    const adim = (an) => {
      const q = st.current
      const svg = svgRef.current
      q.kare = 0
      if (!svg) return
      const dt = Math.min(0.05, (an - (q.son || an)) / 1000)
      q.son = an
      q.t += dt
      q.k += (q.hedef - q.k) * (1 - Math.exp(-dt * (q.hedef ? 5.5 : 3.8)))
      if (!q.hedef && q.k < 0.004) q.k = 0
      q.s += dt * q.k
      q.m.x += (q.mh.x - q.m.x) * (1 - Math.exp(-dt * 9))
      q.m.y += (q.mh.y - q.m.y) * (1 - Math.exp(-dt * 9))
      boya(nodes(svg), q.k, q.t, q.m, q.s)
      if (q.hedef || q.k > 0 || q.t < 1.8) q.kare = requestAnimationFrame(adim)
      else q.son = 0
    }
    return {
      uyan() {
        const q = st.current
        if (q.hedef) return
        q.hedef = 1
        q.t = 0
        if (SAKIN()) {
          if (svgRef.current) boya(nodes(svgRef.current), 1, 99, ORTA, 0)
          return
        }
        if (!q.kare) q.kare = requestAnimationFrame(adim)
      },
      uyu() {
        const q = st.current
        q.hedef = 0
        q.mh = ORTA
        if (SAKIN()) {
          if (svgRef.current) boya(nodes(svgRef.current), 0, 99, ORTA, 0)
        } else if (!q.kare) q.kare = requestAnimationFrame(adim)
      },
      bak(x, y) {
        st.current.mh = { x, y }
      },
    }
  }, [svgRef, boya])
}

/** Vitrinin bir penceresi: uygulamanın ışığı, çizimi, yazı logosu ve ipucu. */
function Pencere({ app, urun, favorite, onToggleFavorite, kayit, yalin }) {
  const { t } = useLocale()
  const navigate = useNavigate()
  const svgRef = useRef(null)
  const ref = useRef(null)
  const id = `vt${useId().replace(/[^a-z0-9]/gi, "")}`
  const { Ciz, boya, box, odak } = ENSTRUMAN[urun.id]
  const hal = useUyanis(svgRef, boya)
  useEffect(() => kayit(ref.current, hal), [kayit, hal])

  const ac = (e) => {
    // Yeni sekme isteyen kısayollar ve orta tuş tarayıcının işi.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    e.preventDefault()
    openAppUrl(app.url, navigate, { from: ref.current.querySelector("[data-kure]") })
  }
  return (
    <div className="vt-w" data-urun={urun.id} ref={ref} style={{ "--ox": `${odak[0]}%`, "--oy": `${odak[1]}%` }}>
      <a
        href={urun.path}
        className="vt-a"
        onClick={ac}
        onPointerEnter={(e) => {
          if (e.pointerType === "touch") return
          warmTyroApp(urun)
          hal.uyan()
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          hal.bak(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
        }}
        onPointerLeave={(e) => e.pointerType !== "touch" && hal.uyu()}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && hal.uyan()}
        onBlur={hal.uyu}
      >
        <svg ref={svgRef} className="vt-cizim" viewBox={`0 0 ${box[0]} ${box[1]}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <Ciz id={id} />
        </svg>
        <span className="vt-yazi">
          <BrandText suffix={urun.word} anchor={false} className="h-[18px]" />
          {!yalin && <span className="vt-ipucu">{appHint(urun)}</span>}
        </span>
        <HugeiconsIcon icon={ArrowUpRight01Icon} className="vt-ok" strokeWidth={2} aria-hidden="true" />
      </a>
      {!yalin && <button
        type="button"
        className="vt-kalp"
        data-dolu={favorite || undefined}
        aria-pressed={favorite}
        aria-label={`${favorite ? t("favorites.remove") : t("favorites.add")}: tyro ${urun.word}`}
        title={favorite ? t("favorites.remove") : t("favorites.add")}
        onClick={onToggleFavorite}
      >
        <HugeiconsIcon icon={FavouriteIcon} className="size-[0.9375rem]" strokeWidth={2} />
      </button>}
    </div>
  )
}

/** Uygulama, vitrinde çizimi olan bir tyro uygulaması mı? */
export const vitrindeVar = (app) => Boolean(ENSTRUMAN[tyroAppOf(app.url)?.id])

/** Işıkların sırası: ekrana ilk girişte soldan sağa birer kez, dokunmatikte ekranın ortasına gelen uyanır. */
function useSira(kimlik) {
  const haller = useRef(new Map())
  const kagit = useRef(null)
  const kayit = useCallback((el, hal) => {
    haller.current.set(el, hal)
    return () => haller.current.delete(el)
  }, [])
  useEffect(() => {
    const el = kagit.current
    if (!el || SAKIN() || typeof IntersectionObserver === "undefined") return undefined
    const saatler = []
    const sonra = (f, ms) => saatler.push(setTimeout(f, ms))
    const sirali = () => [...el.querySelectorAll(".vt-w")].map((w) => [w, haller.current.get(w)]).filter((x) => x[1])
    const tur = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        tur.disconnect()
        sirali().forEach(([w, hal], i) => {
          sonra(hal.uyan, 120 + i * 170)
          sonra(() => !w.matches(":hover") && hal.uyu(), 1750 + i * 170)
        })
      },
      { threshold: 0.45 },
    )
    tur.observe(el)
    // Dokunmatikte üzerine gelmek yok: ekranın orta kuşağındaki pencere uyanık.
    let orta = null
    if (DOKUNMATIK()) {
      orta = new IntersectionObserver(
        (list) => list.forEach((e) => haller.current.get(e.target)?.[e.isIntersecting ? "uyan" : "uyu"]()),
        { rootMargin: "-42% 0px -42% 0px" },
      )
      sirali().forEach(([w]) => orta.observe(w))
    }
    return () => {
      saatler.forEach(clearTimeout)
      tur.disconnect()
      orta?.disconnect()
    }
  }, [kimlik])
  return { kagit, kayit }
}

/**
 * AI Çözümler: yedi uygulama tek kâğıtta, ince çizgiyle ayrılmış yedi ışıklı pencere (kart ızgarası değil). Ekrana ilk
 * girişte ışıklar soldan sağa birer kez uyanır; fareyle üzerine gelince, dokunmatikte ekranın ortasına gelince uyanır.
 */
export function Vitrin({ title, apps, isFavorite, onToggleFavorite }) {
  const acik = apps.filter((a) => canOpen(tyroAppOf(a.url))) // yönetim panelinden kapatılan pencere durmaz
  const { kagit, kayit } = useSira(acik.map((a) => a.id).join("|"))

  if (!acik.length) return null
  return (
    <section className="vt">
      <h2 className="vt-baslik">{title}</h2>
      <div className="vt-kagit" data-tam={acik.length === 7 || undefined} data-tek={acik.length % 2 === 1 || undefined} ref={kagit}>
        {acik.map((app) => (
          <Pencere key={app.id} app={app} urun={tyroAppOf(app.url)} favorite={isFavorite(app)} onToggleFavorite={() => onToggleFavorite(app)} kayit={kayit} />
        ))}
      </div>
    </section>
  )
}

/** Küçük şerit (Yenilikler): yalnız çizim ve ad; her pencere yine uygulamanın kapısı. */
export function VitrinSerit({ ids }) {
  const { kagit, kayit } = useSira(ids.join("|"))
  const apps = ids.map((id) => TYRO_APPS.find((a) => a.id === id)).filter((a) => a && ENSTRUMAN[a.id])
  return (
    <div className="vt vt-serit">
      <div className="vt-kagit" data-tek={apps.length % 2 === 1 || undefined} ref={kagit}>
        {apps.map((a) => (
          <Pencere key={a.id} app={{ id: a.id, url: a.path }} urun={a} kayit={kayit} yalin />
        ))}
      </div>
    </div>
  )
}

/** Tek pencere (arama önizlemesi): açılır açılmaz uyanık. `onOpen`: geçiş başlayınca arama penceresi kapanır. */
export function VitrinTek({ id, onOpen }) {
  const urun = TYRO_APPS.find((a) => a.id === id)
  const kayit = useCallback((el, hal) => {
    const s = setTimeout(hal.uyan, 60)
    return () => clearTimeout(s)
  }, [])
  if (!urun || !ENSTRUMAN[id]) return null
  return (
    <div className="vt vt-tek" onClick={(e) => !e.metaKey && !e.ctrlKey && !e.shiftKey && onOpen?.()}>
      <div className="vt-kagit">
        <Pencere key={id} app={{ id, url: urun.path }} urun={urun} kayit={kayit} yalin />
      </div>
    </div>
  )
}
