import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { usePageAccess } from "@/hooks/usePageAccess"
import { newActions } from "../../welcome/newItems"
import { angS } from "../lib/geometry"
import { byId, nextItem } from "../lib/dayModel"
import { bubItems, calmMood, dayLoad, faceOptions, hoverLine, insanMood } from "./tyroMood"
import { useIdleStep, useTyroMoment } from "./useTyroMood"
import { CelebrationBurst } from "../../CelebrationBurst"
import { TyroFace } from "./TyroFace"
import { TyroBubble } from "./TyroBubble"
import { TyroRing } from "./TyroRing"
import "./tyroLayer.css"

const HOLD_MS = 450
// Açılış balonu ("Hızlı aksiyonlar için TYRO küresine tıkla"): uygulamanın her açılışında bir kez,
// INTRO_MS sonra günün balonlarına geçer. Bellekte: sayfalar arası gezinmede tekrar çıkmaz.
const INTRO_MS = 8000
let introShown = false
/**
 * Tyro kadranının HTML katmanı (`DialFrame`in çocuğu): ortada TYRO maskotu, altında konuşan
 * balon, küreye dokununca hızlı eylemler; basılı tutunca dinler, bırakınca `onTalk`. Maskotun
 * ruh hâli günden (`tyroMood`), kısa anlar ve uyku `useTyroMoment`ten. Gezinirken balon susar,
 * maskot o saate bakar.
 */
export function TyroLayer({
  ctx,
  hoverId,
  dragging,
  moment,
  onAsk,
  onTell,
  onJoin,
  onAddFocus,
  onTalk,
}) {
  const { model, now, real, scrubbing, t, reduce, special } = ctx
  const menuId = useId()
  const orbRef = useRef(null)
  const holdT = useRef(0)
  const held = useRef(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [touch] = useState(() => window.matchMedia?.("(pointer: coarse)").matches ?? false)
  const tm = useTyroMoment(moment, real)

  const line = useMemo(() => insanMood(model, now, scrubbing, t), [model, now, scrubbing, t])
  const hovered = hoverId ? byId(model, hoverId) : null
  const next = useMemo(() => nextItem(model, now), [model, now])
  const idle = calmMood(line.mood) && !tm.moment && !tm.asleep && !reduce && !hovered
  const idleStep = useIdleStep(idle)
  const load = useMemo(() => dayLoad(model, now), [model, now])
  const face = faceOptions({
    mood: line.mood,
    moment: tm.moment,
    asleep: tm.asleep,
    scrubbing,
    idleStep,
    special,
    load,
    reduce,
  })
  const mood = tm.moment ? tm.moment.state : tm.asleep ? "asleep" : line.mood

  const [intro, setIntro] = useState(() => !introShown)
  const endIntro = useCallback(() => {
    introShown = true
    setIntro(false)
  }, [])
  const say = tm.moment && (tm.moment.say ?? (tm.moment.sayKey ? t(tm.moment.sayKey) : null))
  // Süre yalnız balon ekrandayken işler: açılış selamı ya da üstüne gelinen kayıt önce konuşur.
  const introOnScreen = intro && !say && !hovered && !scrubbing && !dragging && !menuOpen
  useEffect(() => {
    if (!introOnScreen) return
    const id = window.setTimeout(endIntro, INTRO_MS)
    return () => window.clearTimeout(id)
  }, [introOnScreen, endIntro])
  const items = useMemo(() => {
    if (say) return [{ key: "moment", text: say }]
    if (hovered) return [{ key: "hover", text: hoverLine(hovered) }]
    if (intro) {
      const text = t(touch ? "kadran.tyro.tapHintTouch" : "kadran.tyro.tapHint")
      return [{ key: "intro", text, icon: "up", intro: true }]
    }
    if (tm.asleep) return [{ key: "sleep", text: t("kadran.tyro.asleep") }]
    return bubItems(model, now, line, t)
  }, [say, tm.asleep, hovered, intro, touch, model, now, line, t])

  // Kürenin halkasındaki dilimler: "Yeni" kısayolları (izin, masraf, avans, toplantı, görev, not).
  const access = usePageAccess()
  const navigate = useNavigate()
  const creates = useMemo(() => newActions(access, t, navigate), [access, t, navigate])
  const aim = hovered
    ? angS("at" in hovered ? hovered.at : (hovered.start + hovered.end) / 2)
    : null
  const rest = next ? angS(next.start) : null

  const act = (a) => {
    if (a.type === "join") onJoin?.(a.item)
    else if (a.type === "addFocus") onAddFocus?.()
    else if (a.type === "ask") onAsk?.(a.prompt)
    else if (a.type === "open") window.open(a.href, "_blank", "noopener,noreferrer")
  }

  const closeMenu = useCallback((refocus) => {
    setMenuOpen(false)
    if (refocus) orbRef.current?.focus()
  }, [])

  // Küre: dokun → hızlı eylemler; basılı tut → dinler, bırakınca konuşma açılır.
  const onDown = (e) => {
    if (e.button) return
    held.current = false
    window.clearTimeout(holdT.current)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    holdT.current = window.setTimeout(() => {
      held.current = true
      setMenuOpen(false)
      tm.show({ state: "listening", sayKey: "kadran.tyro.listening" })
    }, HOLD_MS)
  }
  const onUp = () => {
    window.clearTimeout(holdT.current)
    if (!held.current) return
    tm.clear()
    onTalk?.()
  }
  const onOrbClick = () => {
    if (held.current) {
      held.current = false
      return
    }
    if (intro) endIntro()
    setMenuOpen((o) => !o)
  }

  return (
    <>
      <button
        ref={orbRef}
        type="button"
        className="in-orb-hit"
        data-press="none"
        aria-label={t("kadran.tyro.orbLabel")}
        aria-expanded={menuOpen}
        aria-controls={menuId}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClick={onOrbClick}
        onContextMenu={(e) => e.preventDefault()}
      />
      <TyroFace face={face} mood={mood} aim={aim} rest={rest} reduce={reduce} />
      {special && <CelebrationBurst style={{ left: "50%", top: "44%" }} />}
      <TyroBubble
        items={items}
        hidden={scrubbing || dragging || menuOpen}
        onAct={act}
        onIntro={() => {
          endIntro()
          setMenuOpen(true)
        }}
        t={t}
        reduce={reduce}
      />
      <TyroRing
        id={menuId}
        open={menuOpen && !scrubbing}
        orbRef={orbRef}
        onAsk={() => onAsk?.()}
        onTell={onTell}
        creates={creates}
        onClose={closeMenu}
        t={t}
      />
    </>
  )
}
