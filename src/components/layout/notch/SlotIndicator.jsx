import "@/lib/i18n/notchInd"
import { forwardRef } from "react"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { useRadioPlayer } from "@/hooks/useRadioPlayer"
import { peekSelfService } from "@/hooks/useSelfService"
import { useWeather } from "@/hooks/useWeather"
import { fitText, focusTally, pendingRequestCount, tempText } from "@/lib/notchIndicator"
import { faceOf, faceOptionsOf } from "../headerWidgets/faceOptions"
import { MarketIndicator } from "../headerWidgets/faces/MarketLabel"
import {
  PendingMailIndicator,
  ReportIndicator,
  TravelIndicator,
} from "../headerWidgets/faces/moreLabels"
import { useFocusPeek, useWidgetPeek } from "../headerWidgets/faces/usePeeks"
import {
  ClockIndicator,
  HolidayIndicator,
  HorizonIndicator,
  MeetingIndicator,
  TimerIndicator,
} from "../headerWidgets/WidgetLabels"
import { useStickyCount } from "@/lib/stickyCount"
import { useTibotPeek } from "@/lib/tibot/tibotPeek"
import { RailButton } from "./RailButton"


function useWeatherIndicator(face) {
  const { t } = useLocale()
  const w = useWeather()
  if (w.status !== "ready") return null
  const span = w.forecast.days?.[0] ?? w.forecast.range24
  if (face.show === "range" && Number.isFinite(span?.max) && Number.isFinite(span?.min)) {
    const max = Math.round(span.max)
    const min = Math.round(span.min)
    return {
      text: `${tempText(max)}/${tempText(min)}`,
      sr: t("headerWidgets.rangeSr", { max, min }),
    }
  }
  const text = tempText(w.forecast.current?.temp)
  return text ? { text, sr: t("notchInd.temp", { n: Math.round(w.forecast.current.temp) }) } : null
}

function useRadioIndicator() {
  const { t } = useLocale()
  const radio = useRadioPlayer()
  return radio.status === "playing" ? { dot: true, sr: t("notchInd.playing") } : null
}

function useTodoIndicator(face) {
  const { t } = useLocale()
  const tally = focusTally(useFocusPeek())
  if (!tally) return null
  const { done, total, late } = tally
  const lateSr = late > 0 ? t("headerWidgets.todoLate", { n: late }) : null
  if (face.show === "late") return late > 0 ? { count: late, sr: lateSr, alert: true } : null
  return {
    text: `${done}/${total}`,
    sr: [t("headerWidgets.todoSr", { done, total }), lateSr].filter(Boolean).join(", "),
    alert: late > 0,
  }
}

function usePlannerIndicator() {
  const { t } = useLocale()
  const n = useWidgetPeek("planner")?.total ?? 0
  return n > 0 ? { count: n, sr: t("notchInd.planner", { n }) } : null
}

function useRequestsIndicator() {
  const { t } = useLocale()
  const { accounts } = useMsal()
  useMinuteNow()
  const last = peekSelfService(accounts[0], { stale: true })
  const n = last?.status === "ready" ? pendingRequestCount(last.data) : null
  return n > 0 ? { count: n, sr: t("notchInd.requests", { n }) } : null
}

function useStickyIndicator() {
  const { t } = useLocale()
  const n = useStickyCount()
  return n > 0 ? { count: n, sr: t("notchInd.sticky", { n }) } : null
}

function useTibotIndicator() {
  const { t } = useLocale()
  const peek = useTibotPeek()
  const n = peek?.assigned ?? 0
  if (!n) return null
  const sr = t(peek.late > 0 ? "notchInd.tibotLate" : "notchInd.tibot", { n, late: peek.late })
  return { count: n, sr }
}

const useFocusIndicator = (face) => useTodoIndicator({ ...face, show: "value" })

const fromHook = (useInd) =>
  function HookSource({ face, children }) {
    return children(useInd(face))
  }

const SOURCES = {
  weather: fromHook(useWeatherIndicator),
  radio: fromHook(useRadioIndicator),
  focus: fromHook(useFocusIndicator),
  "pending-mail": PendingMailIndicator,
  "next-meeting": MeetingIndicator,
  "focus-timer": TimerIndicator,
  "world-clock": ClockIndicator,
  holiday: HolidayIndicator,
  horizon: HorizonIndicator,
  travel: TravelIndicator,
  "report-day": ReportIndicator,
  market: MarketIndicator,
  planner: fromHook(usePlannerIndicator),
  requests: fromHook(useRequestsIndicator),
  sticky: fromHook(useStickyIndicator),
  "tibot-rings": fromHook(useTibotIndicator),
}

function makeButton(id, Source) {
  return forwardRef(function IndicatorButton({ face, label, count, ...props }, ref) {
    const { t } = useLocale()
    const f = faceOf(id, face)
    const quiet = faceOptionsOf(id).shows.length > 0 && f.show === "icon"
    return (
      <Source face={f}>
        {(ind) => {
          const on = quiet ? null : ind
          return (
            <RailButton
              ref={ref}
              label={label}
              srSuffix={on ? t("notchInd.suffix", { value: on.sr }) : undefined}
              count={on?.count ?? count}
              value={on?.count ? null : fitText(on?.text)}
              dot={Boolean(on?.dot)}
              alert={Boolean(on?.alert)}
              {...props}
            />
          )
        }}
      </Source>
    )
  })
}

const BUTTONS = Object.fromEntries(
  Object.entries(SOURCES).map(([id, Source]) => [id, makeButton(id, Source)]),
)

export const IndicatorRailButton = forwardRef(function IndicatorRailButton(
  { indicator, face, ...props },
  ref,
) {
  const Button = BUTTONS[indicator]
  if (!Button) return <RailButton ref={ref} {...props} />
  return <Button ref={ref} face={face} {...props} />
})
