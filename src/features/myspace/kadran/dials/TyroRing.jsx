import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import BubbleChatIcon from "@hugeicons/core-free-icons/BubbleChatIcon"
import FlashIcon from "@hugeicons/core-free-icons/FlashIcon"
import { RING, hubRadius, labelPoint, slicePath, startFor } from "../lib/ringGeometry"
import { RingGoo } from "./RingGoo"
import "./tyroRing.css"

// Her dilimin rengi sayfanın kayıt tonlarından (kadranın lejantıyla aynı aile).
const TONE = {
  leave: "leave",
  expense: "holiday",
  advance: "team-leave",
  meeting: "meeting",
  task: "task",
  voice: "celebration",
}
// Sağda ERP işleri (İzin · Masraf · Avans), altta TYRO'ya anlat, solda takvim ve not.
const ERP = new Set(["leave", "expense", "advance"])
// Köşeyi yuvarlayan çizgi: yol köşe payı kadar içeriden çizilir, bu enle tam ölçüye büyür.
const ROUND = RING.corner * 2
// Odak halkası camın 2 px dışında görünür (birim ≈ 3 px).
const FOCUS = ROUND + 1.4

/**
 * Küreye dokununca açılan HALKA menü: ortada küre ve altında "Hızlı aksiyonlar" balonu (düğme
 * değil; küreye dokunmak menüyü kapatır), çevresinde pasta dilimleri saat yönünde: sağda İzin ·
 * Masraf · Avans, tam altta (saat 6) TYRO'ya anlat (Anlat yalnız Türkçe anlar; öteki dillerde aynı
 * yerde TYRO'ya sor), solda Toplantı · Görev · Sesli not. Dilimler kürenin çevresinden yapışkan damlalarla
 * (`RingGoo`) sırayla açılır, birlikte söner. Her dilim gerçek bir düğme: tıklanan yer dilimin
 * şekli (SVG yolu), odak ve klavye düğmede. ← → ↑ ↓ halkada döner, Escape kapatır ve odağı küreye
 * döndürür; halkanın dışına dokunmak kapatır. Kullanılamayan eylem çizilmez.
 */
export function TyroRing({ id, open, orbRef, onAsk, onTell, creates = [], onClose, t }) {
  const node = useRef(null)
  const gid = `ir-${useId().replace(/:/g, "")}`
  // Kapanış da oynar: kapanırken 140 ms "closing" çizilir, sonra gizlenir.
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  useEffect(() => {
    if (open || !shown) return
    const id = setTimeout(() => setShown(false), 140)
    return () => clearTimeout(id)
  }, [open, shown])

  useLayoutEffect(() => {
    if (open) node.current?.querySelector(".ir-s[data-tyro]")?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (node.current?.contains(e.target) || orbRef.current?.contains(e.target)) return
      onClose(false)
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open, onClose, orbRef])

  const slices = useMemo(() => {
    const tyro = onTell
      ? { key: "tell", tyro: true, icon: SparklesIcon, label: t("kadran.tyro.tell"), run: onTell }
      : { key: "ask", tyro: true, icon: BubbleChatIcon, label: t("kadran.tyro.ask"), run: onAsk }
    const list = [
      ...creates.filter((c) => ERP.has(c.key)),
      tyro,
      ...creates.filter((c) => !ERP.has(c.key)),
    ]
    const n = list.length
    const start = startFor(
      list.findIndex((c) => c.tyro),
      n,
    )
    return list.map((c, i) => ({
      ...c,
      tone: TONE[c.key],
      d: slicePath(i, n, start),
      at: labelPoint(i, n, start),
    }))
  }, [creates, onTell, onAsk, t])

  const onKey = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation()
      onClose(true)
      return
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step && e.key !== "Home" && e.key !== "End") return
    const list = [...node.current.querySelectorAll(".ir-s")]
    const at = list.indexOf(document.activeElement)
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? list.length - 1
          : (at + step + list.length) % list.length
    list[next]?.focus()
    e.preventDefault()
  }
  const run = (fn) => () => {
    onClose(false)
    fn?.()
  }

  return (
    <div
      ref={node}
      id={id}
      className="in-menu in-ring"
      role="group"
      aria-label={t("kadran.tyro.menu")}
      hidden={!open && !shown}
      data-closing={!open && shown ? "" : undefined}
      style={{ "--hub": hubRadius() * 2 }}
      onKeyDown={onKey}
    >
      <svg className="ir-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="ir-g0" />
          <stop offset="1" className="ir-g1" />
        </linearGradient>
      </svg>
      {open && <RingGoo slices={slices} />}
      <div className="ir-new" role="group" aria-label={t("insight.welcome.new")}>
        {slices.map((s, i) => (
          <button
            key={s.key}
            type="button"
            className="ir-s"
            data-tone={s.tone}
            data-key={s.key}
            data-tyro={s.tyro ? "" : undefined}
            style={{ "--i": i }}
            onClick={run(s.run)}
          >
            <svg
              className="ir-shape"
              viewBox="-50 -50 100 100"
              aria-hidden="true"
              focusable="false"
            >
              <path className="ir-ring" d={s.d} strokeWidth={FOCUS} />
              <path
                className="ir-p"
                d={s.d}
                fill={`url(#${gid})`}
                stroke={`url(#${gid})`}
                strokeWidth={ROUND}
              />
              <path className="ir-tint" d={s.d} strokeWidth={ROUND} />
            </svg>
            <span className="ir-lab" style={{ "--lx": s.at.x, "--ly": s.at.y }}>
              <span className="ir-ic" aria-hidden="true">
                <HugeiconsIcon icon={s.icon} size={14} strokeWidth={2} />
              </span>
              <span className="ir-t">{s.label}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="ir-hub">
        <p className="ir-hub-l">
          <HugeiconsIcon icon={FlashIcon} size={12} strokeWidth={2} aria-hidden="true" />
          <span>{t("kadran.tyro.pick")}</span>
        </p>
      </div>
    </div>
  )
}
