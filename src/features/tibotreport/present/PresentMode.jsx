import "@/lib/i18n/tibotReport"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Dialog } from "radix-ui"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import FullScreenIcon from "@hugeicons/core-free-icons/FullScreenIcon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import Pdf01Icon from "@hugeicons/core-free-icons/Pdf01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useReport } from "../ReportContext"
import { slidesOf } from "./deck"
import { Slide } from "./Slide"
import { SlidePicker } from "./SlidePicker"
import { useHiddenSlides } from "./useHiddenSlides"
import { useIdle } from "./useIdle"
import "./slides.css"
import "./present.css"

const SWIPE = 48
const toggleFull = () =>
  document.fullscreenElement
    ? document.exitFullscreen?.()
    : document.documentElement.requestFullscreen?.().catch(() => {})

function Tool({ icon, label, ...rest }) {
  return (
    <ActionButton tone="plain" iconOnly aria-label={label} title={label} {...rest}>
      <HugeiconsIcon icon={icon} strokeWidth={1.9} aria-hidden="true" />
    </ActionButton>
  )
}

/**
 * Sunum: raporun o anki dönemi ve filtresiyle, tam ekran. Ok tuşları, boşluk, tıklama ya da kaydırma
 * gezdirir; G slaytları gösterir, F tam ekran, Esc kapatır. Düğmeler fare durunca çekilir.
 */
export default function PresentMode({ model, scope, onClose, onPdf }) {
  const { t, words } = useReport()
  const all = useMemo(() => slidesOf(model), [model])
  const [hidden, toggleHidden] = useHiddenSlides()
  const slides = useMemo(() => {
    const kept = all.filter((k) => !hidden.includes(k))
    // Filtreden geriye yalnız kapatılmış slaytlar kaldıysa hepsi gelir: sunum boş açılmasın.
    return kept.length ? kept : all
  }, [all, hidden])
  const [current, setCurrent] = useState(slides[0])
  const [back, setBack] = useState(false)
  const [picking, setPicking] = useState(false)
  const idle = useIdle(2500) && !picking
  const tall = useMediaQuery("(max-aspect-ratio: 1/1)")
  const at = Math.max(0, slides.indexOf(current))
  const go = useCallback(
    (next) => {
      const k = Math.min(slides.length - 1, Math.max(0, next))
      setBack(k < at)
      setCurrent(slides[k])
    },
    [slides, at],
  )
  useBackToClose(true, onClose)

  // Tam ekrandan Esc ile çıkmak sunumu da kapatır; F ile çıkmak kapatmaz.
  const byKey = useRef(false)
  useEffect(() => {
    let was = Boolean(document.fullscreenElement)
    const onChange = () => {
      const now = Boolean(document.fullscreenElement)
      if (was && !now && !byKey.current) onClose()
      was = now
      byKey.current = false
    }
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [onClose])
  const full = () => {
    byKey.current = Boolean(document.fullscreenElement)
    toggleFull()
  }

  const onKeyDown = (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const key = e.key.toLowerCase()
    if (key === "g") setPicking((v) => !v)
    else if (key === "f") full()
    else if (picking) return
    else if (key === "arrowright" || key === "arrowdown" || key === "pagedown") go(at + 1)
    else if (key === "arrowleft" || key === "arrowup" || key === "pageup") go(at - 1)
    else if (key === " " && !e.target.closest("button")) go(at + 1)
    else if (key === "home") go(0)
    else if (key === "end") go(slides.length - 1)
    else return
    e.preventDefault()
  }
  const from = useRef(null)
  const onStage = (e) => {
    const moved = from.current == null ? 0 : e.clientX - from.current
    from.current = null
    if (Math.abs(moved) > SWIPE) return go(at + (moved < 0 ? 1 : -1))
    // Dokunuş ya da tıklama: solun üçte biri geri, gerisi ileri.
    const box = e.currentTarget.getBoundingClientRect()
    go(at + (e.clientX - box.left < box.width / 3 ? -1 : 1))
  }

  return (
    <Dialog.Root open onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          className="trs-mode trp-root"
          data-idle={idle || undefined}
          data-tall={tall || undefined}
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          // Odak sahnede başlar: ilk düğme seçili gibi görünmesin.
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            e.currentTarget.focus()
          }}
          onEscapeKeyDown={(e) => {
            if (!picking) return
            e.preventDefault()
            setPicking(false)
          }}
        >
          <Dialog.Title className="sr-only">{t("tibotReport.present")}</Dialog.Title>
          <div
            className="trs-stage"
            onPointerDown={(e) => {
              from.current = e.clientX
            }}
            onPointerUp={onStage}
          >
            <div
              key={current}
              className="trs-frame trs-live"
              data-back={back || undefined}
              role="group"
              aria-roledescription={t("tibotReport.present.slide")}
              aria-live="polite"
            >
              {slides.length > 0 && (
                <Slide name={slides[at]} model={model} scope={scope} at={at} of={slides.length} />
              )}
            </div>
          </div>
          <div className="trs-tools">
            <Tool
              icon={GridViewIcon}
              label={t("tibotReport.present.pick")}
              aria-pressed={picking}
              onClick={() => setPicking((v) => !v)}
            />
            <Tool
              icon={Pdf01Icon}
              label={t("tibotReport.pdf.deck")}
              onClick={() => onPdf("deck", slides)}
            />
            {document.fullscreenEnabled && (
              <Tool icon={FullScreenIcon} label={t("tibotReport.present.full")} onClick={full} />
            )}
            <Tool icon={Cancel01Icon} label={t("tibotReport.present.close")} onClick={onClose} />
          </div>
          <nav className="trs-nav" hidden={picking} aria-label={t("tibotReport.present.pick")}>
            <Tool
              icon={ArrowLeft01Icon}
              label={t("tibotReport.present.prev")}
              disabled={at === 0}
              onClick={() => go(at - 1)}
            />
            <span className="trs-dots">
              {slides.map((k, i) => (
                <button
                  key={k}
                  type="button"
                  aria-current={i === at ? "step" : undefined}
                  aria-label={`${words.num(i + 1)}. ${t(`tibotReport.present.${k}`)}`}
                  onClick={() => go(i)}
                />
              ))}
            </span>
            <Tool
              icon={ArrowRight01Icon}
              label={t("tibotReport.present.next")}
              disabled={at === slides.length - 1}
              onClick={() => go(at + 1)}
            />
          </nav>
          {picking && (
            <SlidePicker
              all={all}
              shown={slides}
              current={slides[at]}
              onToggle={toggleHidden}
              onGo={(k) => {
                setPicking(false)
                go(slides.indexOf(k))
              }}
              model={model}
              scope={scope}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
