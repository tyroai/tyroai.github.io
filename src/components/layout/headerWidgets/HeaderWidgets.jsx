import { lazy, Suspense, useCallback, useMemo, useRef, useState } from "react"
import { widgetAvailable } from "@/features/widgets/layout"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useRmAccess } from "@/features/rm/data/useRmAccess"
import { useRadioPlayer } from "@/hooks/useRadioPlayer"
import { useWeather } from "@/hooks/useWeather"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EditTray } from "./EditTray"
import { CardRefreshScope } from "@/components/common/cardRefresh/CardRefreshScope"
import { HeaderCardHandle } from "./HeaderCardHandle"
import { useHeaderFlash } from "./headerFlash"
import { useHeaderSay } from "./headerSay"
import { headerFaceOf, headerLookOf, headerTitleKey, useHeaderWidgets } from "./headerStore"
import { SmartProbes } from "./SmartProbes"
import { pickTop } from "./smartTop"
import { StackPanel } from "./StackPanel"
import { setStackTop, useStackTop } from "./stackTop"
import { StackGlyph, TrayIcon, TrayOverlay, WidgetPanel } from "./trayParts"
import { TRAY_BTN, faceWidth, panelClass } from "./trayStyles"
import { useTrayFits } from "./useTrayFits"
import { LiveCapsule } from "./faces/LiveCapsule"
import { RadioTrayControls } from "./faces/RadioTray"
import { RadioBars } from "./WidgetLabels"
import "./trayFlash.css"
import "./trayLooks.css"

const STACK =
  "w-[min(24rem,calc(100vw-1.5rem))] gap-0 rounded-[2.25rem] bg-popover/90 p-2 pt-2.5 text-base ring-1 ring-foreground/10 shadow-[0_28px_70px_-24px_rgb(15_23_42/0.45)] backdrop-blur-xl dark:shadow-[0_28px_70px_-20px_rgb(0_0_0/0.8)]"

function RadioCapsule({ mobile, children }) {
  const radio = useRadioPlayer()
  const on = !mobile && Boolean(radio.station)
  return (
    <div
      className={cn(
        on ? "radio-capsule flex h-9 shrink-0 items-center rounded-full border p-0.5" : "contents",
        on &&
          (radio.status === "playing"
            ? "radio-chip-live border-transparent"
            : "border-border/70 bg-card/80"),
      )}
    >
      {children}
      {on && <RadioTrayControls />}
    </div>
  )
}

function WidgetButton({ id, look, chip, face, mobile }) {
  const { t } = useLocale()
  const flash = useHeaderFlash()
  const [open, setOpen] = useState(false)
  const title = t(headerTitleKey(id))
  const overlay = (
    <TrayOverlay
      mobile={mobile}
      open={open}
      onOpenChange={setOpen}
      title={title}
      className={panelClass(id)}
      goo={id !== "radio"}
      trigger={
        <TrayIcon
          id={id}
          title={title}
          chip={id === "radio" ? undefined : chip}
          face={face}
          className={cn(
            flash?.id === id && "tray-flash",
            id === "radio" && "radio-tray-orb rounded-full",
          )}
        />
      }
    >
      <CardRefreshScope>
        <div className="group/stack relative">
          <WidgetPanel id={id} look={look} />
          <HeaderCardHandle id={id} look={look} />
        </div>
      </CardRefreshScope>
    </TrayOverlay>
  )
  if (id === "radio") return <RadioCapsule mobile={mobile}>{overlay}</RadioCapsule>
  if (id === "tibot-rings")
    return (
      <LiveCapsule id={id} bare>
        {overlay}
      </LiveCapsule>
    )
  if (id === "sticky")
    return (
      <LiveCapsule id={id} bare>
        {overlay}
      </LiveCapsule>
    )
  return overlay
}

export function RadioTrayFace() {
  const { looks, faces } = useHeaderWidgets()
  const mobile = useIsMobile()
  return (
    <WidgetButton
      id="radio"
      look={headerLookOf(looks, "radio")}
      chip={looks.radio}
      face={headerFaceOf(faces, "radio")}
      mobile={mobile}
    />
  )
}

const WeatherDetail = lazy(() => import("./faces/WeatherDetail"))

function WeatherButton({ look, chip, face, mobile }) {
  const { t } = useLocale()
  const w = useWeather()
  const flash = useHeaderFlash()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  if (w.status !== "ready")
    return <WidgetButton id="weather" look={look} chip={chip} face={face} mobile={mobile} />
  const title = t(headerTitleKey("weather"))
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <TrayIcon
            ref={ref}
            id="weather"
            title={title}
            chip={chip}
            face={face}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={cn(flash?.id === "weather" && "tray-flash")}
          />
        </TooltipTrigger>
        <TooltipContent>{title}</TooltipContent>
      </Tooltip>
      {open && (
        <Suspense fallback={null}>
          <WeatherDetail open onOpenChange={setOpen} w={w} returnFocusRef={ref} />
        </Suspense>
      )}
    </>
  )
}

function StackButton({ items, looks, faces, mobile }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const title = t("headerWidgets.title")
  const stackTop = useStackTop()
  const [scores, setScores] = useState({})
  const onScore = useCallback(
    (id, score) => setScores((s) => (s[id] === score ? s : { ...s, [id]: score })),
    [],
  )
  const live = pickTop(scores, items) ?? (items.includes(stackTop) ? stackTop : items[0])
  const [pinned, setPinned] = useState(null)
  const top = open && pinned ? pinned : live
  const flash = useHeaderFlash()
  return (
    <>
      <SmartProbes items={items} onScore={onScore} />
      <TrayOverlay
        mobile={mobile}
        open={open}
        onOpenChange={(next) => {
          if (next) setStackTop(live)
          setPinned(next ? live : null)
          setOpen(next)
        }}
        title={title}
        align="end"
        className={STACK}
        trigger={
          <button
            type="button"
            className={cn(TRAY_BTN, flash && items.includes(flash.id) && "tray-flash")}
          >
            <span className="sr-only">
              {t("headerWidgets.stack", { name: t(headerTitleKey(top)), n: items.length })}
            </span>
            <StackGlyph items={items} top={top} face={headerFaceOf(faces, top)} />
            { }
            {top !== "radio" && items.includes("radio") && <RadioBars />}
          </button>
        }
      >
        <StackPanel items={items} looks={looks} />
      </TrayOverlay>
    </>
  )
}

function useTrayAvailable() {
  const { feed, todo, selfService, tibot } = usePageAccess()
  const rm = useRmAccess().state === "granted"
  return useCallback(
    (id) => widgetAvailable(id, { feed, todo, selfService, rm, tibot }),
    [feed, todo, selfService, rm, tibot],
  )
}

export function TrayAccess({ children }) {
  return children(useTrayAvailable())
}

export default function HeaderWidgets({ free, editing }) {
  const { t } = useLocale()
  const { items: saved, looks, faces } = useHeaderWidgets()
  const said = useHeaderSay()
  const available = useTrayAvailable()
  const items = useMemo(() => saved.filter(available), [saved, available])
  const mobile = useIsMobile()
  const tray = useRef(null)
  const fits = useTrayFits(
    mobile ? null : free,
    tray,
    items.reduce((sum, id) => sum + faceWidth(id, headerFaceOf(faces, id), looks[id]), 0) +
      (editing ? 44 + items.length * 12 : 0),
  )
  const inline = !mobile && fits

  if (editing)
    return (
      <EditTray
        ref={tray}
        inline={inline}
        mobile={mobile}
        items={items}
        looks={looks}
        available={available}
      />
    )
  if (!items.length) return null
  return (
    <div
      ref={tray}
      role="group"
      aria-label={t("headerWidgets.title")}
      data-tour="tray"
      className="flex shrink-0 items-center"
    >
      { }
      <span role="status" className="sr-only">
        {said}
      </span>
      {inline || items.length === 1 ? (
        items.map((id) =>
          id === "weather" ? (
            <WeatherButton
              key={id}
              look={headerLookOf(looks, id)}
              chip={looks[id]}
              face={headerFaceOf(faces, id)}
              mobile={mobile}
            />
          ) : (
            <WidgetButton
              key={id}
              id={id}
              look={headerLookOf(looks, id)}
              chip={looks[id]}
              face={headerFaceOf(faces, id)}
              mobile={mobile}
            />
          ),
        )
      ) : (
        <>
          <StackButton items={items} looks={looks} faces={faces} mobile={mobile} />
          { }
          {items.includes("sticky") && <LiveCapsule id="sticky" bare />}
          {items.includes("tibot-rings") && <LiveCapsule id="tibot-rings" bare />}
        </>
      )}
    </div>
  )
}
