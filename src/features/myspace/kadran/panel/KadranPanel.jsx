import { useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useLocale } from "@/hooks/useLocale"
import { AkisView } from "./AkisView"
import { OzetView } from "./OzetView"
import { WorkIcon } from "./WorkIcon"
import "./panel.css"

const TABS = ["ozet", "akis"]
const EASE = [0.23, 1, 0.32, 1]
// Görünüm değişimi yönlü (arayüz temeli): ileri sağdan, geri soldan; giriş 200, çıkış 90 ms.
const SLIDE = {
  enter: (d) => ({ opacity: 0, x: d * 10 }),
  on: { opacity: 1, x: 0, transition: { duration: 0.2, ease: EASE } },
  exit: (d) => ({ opacity: 0, x: -d * 10, transition: { duration: 0.09, ease: "easeOut" } }),
}
const FADE = {
  enter: { opacity: 0 },
  on: { opacity: 1, transition: { duration: 0.15 } },
  exit: { opacity: 0, transition: { duration: 0.09 } },
}

/**
 * GÜN PANELİ (kadran kartının sağı): Özet · Akış sekmeleri (cam kapsülde iki çip; sağda mesai
 * simgesi). Panel kadranla tek durumu paylaşır (kart tutar): sekme, seçili iş, vurgu.
 */
export function KadranPanel({
  model,
  events,
  ctx,
  tab,
  setTab,
  picked,
  setPicked,
  onHighlight,
  actions,
  env,
  justDone = null,
}) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const uid = useId()
  const [filter, setFilter] = useState("all")
  // Satırın takvim kaydı (toplantı önizlemesi için).
  const byId = useMemo(() => new Map((events ?? []).map((e) => [e.id, e])), [events])
  const eventOf = (x) => (x.source?.type === "event" ? (byId.get(x.source.id) ?? null) : null)
  // Seçili sekmenin altında kayan beyaz başparmak (prototipteki gibi); yön içerik geçişini belirler.
  const seg = useRef(null)
  const thumb = useRef(null)
  const [dir, setDir] = useState(1)
  const placed = useRef(false)
  useLayoutEffect(() => {
    const on = seg.current?.querySelector('[aria-selected="true"]')
    const th = thumb.current
    if (!on || !th) return
    th.style.transition = placed.current && !reduce ? "" : "none"
    th.style.width = `${on.offsetWidth}px`
    th.style.transform = `translateX(${on.offsetLeft}px)`
    placed.current = true
  }, [tab, reduce, t])
  const go = (id) => {
    if (id === tab) return
    setDir(TABS.indexOf(id) > TABS.indexOf(tab) ? 1 : -1)
    setTab(id)
  }
  // Sekme listesi: ok tuşları, Home/End (ARIA sekme kalıbı); seçim odakla birlikte.
  const onKey = (e) => {
    const i = TABS.indexOf(tab)
    const to =
      e.key === "ArrowRight"
        ? (i + 1) % TABS.length
        : e.key === "ArrowLeft"
          ? (i - 1 + TABS.length) % TABS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? TABS.length - 1
              : -1
    if (to < 0) return
    e.preventDefault()
    go(TABS[to])
    requestAnimationFrame(() => document.getElementById(`${uid}-${TABS[to]}`)?.focus())
  }
  const focus = env.ctx.focus
  const overdue = useMemo(
    () =>
      focus?.mode === "todo" && !focus.loading
        ? focus.tasks.filter((x) => x.overdue && !x.done)
        : [],
    [focus],
  )
  // Özet'te bir türe dokununca Akış o türle açılır.
  const onKind = (kind) => {
    setFilter(kind === "accent" ? "all" : kind)
    setPicked(null)
    go("akis")
  }
  return (
    <div className="kd-panel">
      <div className="kd-panel-top">
        <div ref={seg} className="kd-seg" role="tablist" aria-label={t("kadran.panel")}>
          <span ref={thumb} className="kd-seg-thumb" aria-hidden="true" />
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`${uid}-${id}`}
              aria-selected={tab === id}
              aria-controls={`${uid}-panel`}
              tabIndex={tab === id ? 0 : -1}
              className="kd-seg-b"
              onClick={() => go(id)}
              onKeyDown={onKey}
            >
              {t(`kadran.tab.${id}`)}
            </button>
          ))}
        </div>
        {/* Kadran çevrilirken simge de seçilen ana göre (prototip). */}
        <WorkIcon model={model} now={ctx.now} />
      </div>
      <div
        id={`${uid}-panel`}
        className="kd-panel-body"
        role="tabpanel"
        aria-labelledby={`${uid}-${tab}`}
      >
        <AnimatePresence initial={false} mode="popLayout" custom={dir}>
          <motion.div
            key={tab}
            className="kd-panel-view"
            custom={dir}
            variants={reduce ? FADE : SLIDE}
            initial="enter"
            animate="on"
            exit="exit"
          >
            {tab === "ozet" ? (
              <OzetView
                model={model}
                ctx={ctx}
                onHighlight={onHighlight}
                onKind={onKind}
                actions={actions}
                env={env}
                overdue={overdue}
                eventOf={eventOf}
                justDone={justDone}
              />
            ) : (
              <AkisView
                model={model}
                ctx={ctx}
                filter={filter}
                setFilter={setFilter}
                picked={picked}
                actions={actions}
                onHighlight={onHighlight}
                eventOf={eventOf}
                env={env}
                overdue={overdue}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
