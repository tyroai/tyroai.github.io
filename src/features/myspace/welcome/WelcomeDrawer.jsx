import "@/lib/i18n/insight"
import { useId, useLayoutEffect, useMemo, useRef } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import { motion, useTransform } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useBrief } from "@/hooks/useBrief"
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"
import { setWelcomeOpen } from "@/lib/welcomeGate"
import { useHelloChat } from "../hello/useHelloChat"
import { useHelloStory } from "../hello/useHelloStory"
import { useWelcomeOffer } from "../hello/useWelcomeOffer"
import { markOfferDone } from "../hello/offerDone"
import { useFitText } from "./useFitText"
import { useWelcomeDrag, QUICK } from "./useWelcomeDrag"
import { newItemPath } from "./newItems"
import { useRequestWarmup } from "./useRequestWarmup"
import { useWelcomeInk } from "./useWelcomeInk"
import { WelcomeActions } from "./WelcomeActions"
import { WelcomeBackdrop } from "./WelcomeBackdrop"
import { WelcomeCardLines } from "./WelcomeCardLines"
import { WeatherPearl } from "./WelcomeTokens"
import { skyOf, initialsOf } from "./welcomeText"
import "./welcome.css"

const openBell = () => document.querySelector("[data-bell-trigger]")?.click()

function openBoardOffer() {
  const target = [
    document.querySelector('[data-widget="tyro-welcome"] .welcome-offer'),
    document.querySelector(".home-greeting__cue"),
  ].find((el) => el && el.offsetParent)
  if (!target) return
  target.scrollIntoView({ block: "center", behavior: "smooth" })
  target.click()
}

export default function WelcomeDrawer({ onClose, onNewChat, briefCtx, ...data }) {
  const { t, locale } = useLocale()
  const titleId = useId()
  const sheetRef = useRef(null)
  const bodyRef = useRef(null)
  const textRef = useRef(null)
  const after = useRef(null)
  const ink = useWelcomeInk()
  const me = useMe()
  const navigate = useNavigate()
  const access = usePageAccess()
  const tone = useMemo(
    () => ({
      "--welcome-base": ink.base,
      "--welcome-mark": ink.mark,
      ...Object.fromEntries((ink.stops ?? []).map((c, i) => [`--welcome-g${i}`, c])),
    }),
    [ink],
  )
  const story = useHelloStory({
    weather: data.weather,
    cal: data.cal,
    focus: data.focus,
    now: +data.now,
    rangeStart: data.rangeStart,
    rangeEnd: data.rangeEnd,
    celebration: data.celebration,
  })
  const brief = useBrief(briefCtx)
  const offer = useWelcomeOffer(story, brief)
  const chat = useHelloChat(story, brief, offer)
  const rows = useMemo(() => {
    const sky = story.sky
    if (!sky || chat.some((r) => r.id === "weather")) return chat
    const [a, b = ""] = t("insight.welcome.weather", { temp: "\u0000", rest: sky.tip }).split(
      "\u0000",
    )
    const parts = [{ text: a }, { text: sky.temp, mark: true }, { text: b }]
    const pearl = <WeatherPearl kind={sky.kind} night={sky.night} />
    return [{ id: "weather", pearl, parts }, ...chat]
  }, [chat, story.sky, t])

  const { y, fade, progress, bind, open, close } = useWelcomeDrag(sheetRef, () => {
    onClose()
    const next = after.current
    after.current = null
    next?.()
  })

  useLayoutEffect(() => {
    open()
    sheetRef.current?.focus({ preventScroll: true })
  }, [open])
  useLayoutEffect(() => {
    setWelcomeOpen(true)
    return () => setWelcomeOpen(false)
  }, [])
  useBackToClose(true, () => {
    close()
    return true
  })
  useFitText(bodyRef, textRef)

  const chromeOpacity = useTransform(progress, [0.55, 1], [0, 1])
  const warm = useRequestWarmup()
  const then = (fn) => {
    after.current = fn
    close(0, QUICK)
  }

  return createPortal(
    <motion.div
      className="welcome-root"
      style={{ ...bind.style, opacity: fade }}
      onPointerDown={bind.onPointerDown}
      onPointerMove={bind.onPointerMove}
      onPointerUp={bind.onPointerUp}
      onPointerCancel={bind.onPointerCancel}
      onClickCapture={bind.onClickCapture}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <motion.div
        aria-hidden="true"
        className="welcome-scrim"
        style={{ opacity: progress }}
        onClick={() => close()}
      />
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-scheme={ink.scheme}
        style={{ y, ...tone }}
        className="welcome-sheet"
      >
        <div className="welcome-panel">
          <WelcomeBackdrop sky={skyOf(data.weather?.forecast?.current)} />
          <motion.div className="welcome-top" style={{ opacity: chromeOpacity }}>
            {
}
            <button
              type="button"
              className="welcome-avatar"
              aria-label={t("nav.profile")}
              onClick={() => then(() => navigate("/profile"))}
            >
              {me.photoUrl ? (
                <img src={me.photoUrl} alt="" className="welcome-avatar-face" />
              ) : (
                <span
                  aria-hidden="true"
                  className="welcome-glass welcome-avatar-face"
                  data-initials={initialsOf(me.fullName, locale)}
                />
              )}
              {me.photoUrl && <span aria-hidden="true" className="welcome-glass" data-over="" />}
            </button>
            <button
              type="button"
              className="welcome-btn"
              aria-label={t("bell.title")}
              onClick={() => then(openBell)}
            >
              <span aria-hidden="true" className="welcome-glass" />
              <HugeiconsIcon icon={Notification01Icon} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </motion.div>
          <div ref={bodyRef} className="welcome-body">
            <WelcomeCardLines
              ref={textRef}
              titleId={titleId}
              progress={progress}
              maxRows={2}
              story={story}
              rows={rows}
              offer={offer}
              firstName={data.firstName}
              onOffer={(o) =>
                then(() => {
                  if (!o.prompt) return openBoardOffer()
                  markOfferDone(o.doneKey)
                  setPendingAsk({ question: o.prompt, agent: "tyroOffice" })
                  requestOpenChat({ focusComposer: true })
                })
              }
            />
          </div>
          <button
            type="button"
            className="welcome-grip"
            aria-label={t("insight.welcome.close")}
            onClick={() => close()}
          >
            <span aria-hidden="true" />
          </button>
        </div>
        <WelcomeActions
          opacity={chromeOpacity}
          access={access}
          onNew={(kind) => {
            warm(kind)
            then(() => navigate(newItemPath(kind)))
          }}
          onAsk={() => then(() => onNewChat?.())}
        />
      </motion.div>
    </motion.div>,
    document.body,
  )
}
