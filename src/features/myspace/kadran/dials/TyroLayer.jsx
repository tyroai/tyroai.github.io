import { useCallback, useId, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { usePageAccess } from "@/hooks/usePageAccess"
import { newActions } from "../../welcome/newItems"
import { angS } from "../lib/geometry"
import { inviteJoins, meetAction } from "../lib/meetPhase"
import { byId, nextItem } from "../lib/dayModel"
import { bubItems, calmMood, dayLoad, faceOptions, hoverLine, insanMood } from "./tyroMood"
import { useIdleStep, useTyroMoment } from "./useTyroMood"
import { TyroFace } from "./TyroFace"
import { TyroBubble } from "./TyroBubble"
import { TyroMenu } from "./TyroMenu"
import "./tyroLayer.css"

const HOLD_MS = 450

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
  onPrepare,
  onSummary,
  onAddFocus,
  onTalk,
}) {
  const { model, now, real, scrubbing, t, reduce, special } = ctx
  const menuId = useId()
  const orbRef = useRef(null)
  const holdT = useRef(0)
  const held = useRef(false)
  const [menuOpen, setMenuOpen] = useState(false)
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

  const say = tm.moment && (tm.moment.say ?? (tm.moment.sayKey ? t(tm.moment.sayKey) : null))
  const items = useMemo(() => {
    if (say) return [{ key: "moment", text: say }]
    if (tm.asleep) return [{ key: "sleep", text: t("kadran.tyro.asleep") }]
    if (hovered) return [{ key: "hover", text: hoverLine(hovered) }]
    return bubItems(model, now, line, t)
  }, [say, tm.asleep, hovered, model, now, line, t])

  // Menünün toplantı düğmesi evreye göre (uygulamanın toplantı penceresi gibi): sıradaki toplantı
  // 15 dakikadan uzaksa Hazırlan, yakın ya da sürüyorsa Katıl; sıradaki yoksa son bir saatte biten
  // Teams toplantısının Özet'i.
  const meet = useMemo(() => {
    if (next?.kind === "meet" && (!next.invite || inviteJoins(next, now))) {
      const a = meetAction(next, now)
      if (a === "join") return { kind: "join", run: () => onJoin?.(next) }
      if (a === "prepare") return { kind: "prepare", run: () => onPrepare?.(next) }
    }
    const done = model.items
      .filter((x) => x.kind === "meet" && x.online && x.end <= now && now - x.end <= 60)
      .sort((a, b) => b.end - a.end)[0]
    return done ? { kind: "summary", run: () => onSummary?.(done) } : null
  }, [next, now, model, onJoin, onPrepare, onSummary])
  // Kürenin menüsünün ikinci sırası: "Yeni" kısayolları (izin, masraf, avans, toplantı, görev, not).
  const access = usePageAccess()
  const navigate = useNavigate()
  const creates = useMemo(() => newActions(access, t, navigate), [access, t, navigate])
  const canFocus = model.items.some((x) => x.prop && x.kind === "focus" && x.end > now)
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
      <TyroBubble
        items={items}
        hidden={scrubbing || dragging || menuOpen}
        onAct={act}
        t={t}
        reduce={reduce}
      />
      <TyroMenu
        id={menuId}
        open={menuOpen && !scrubbing}
        orbRef={orbRef}
        meet={meet}
        canFocus={canFocus}
        onFocus={onAddFocus}
        onAsk={() => onAsk?.()}
        onTell={onTell}
        creates={creates}
        onClose={closeMenu}
        t={t}
      />
    </>
  )
}
