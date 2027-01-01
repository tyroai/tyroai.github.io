import "@/lib/i18n/tour"
import { lazy, Suspense, useMemo, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { useMailMessages } from "@/hooks/useMailMessages"
import { useFeedFresh } from "@/hooks/useFeedUnread"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useFocusTasks } from "@/hooks/useFocusTasks"
import { useMyCelebration } from "@/hooks/useMyCelebration"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { useWeather } from "@/hooks/useWeather"
import { previewCelebration, sceneFor } from "@/lib/myCelebration"
import { OverlayScrollbar } from "@/components/common/OverlayScrollbar"
import { PageShell } from "@/components/layout/PageShell"
import { useBoardCalendar, useMeetingLoad } from "@/features/widgets/useBoardCalendar"
import { useBoardBriefCta } from "@/features/widgets/useBoardData"
import { AppsSection } from "./AppsSection"
import { Tour } from "@/components/tour/Tour"
import { useBoardEditing } from "@/lib/boardEdit"
import { useMinuteNow } from "./useMinuteNow"
import { useWelcome } from "./welcome/useWelcome"
import { WelcomeLazy } from "./welcome/WelcomeLazy"
import "./homeGreeting.css"

function ScenesFallback() {
  return (
    <div data-board-pending="" aria-hidden="true" className="scn-pending">
      <span className="scn-pending-strip ms-skeleton" />
      <span className="scn-pending-row">
        <span className="ms-skeleton" />
        <span className="ms-skeleton" />
        <span className="ms-skeleton" />
      </span>
    </div>
  )
}
const LazyKadran = lazy(() => import("./kadran/KadranHome"))
function KadranBoard(props) {
  return (
    <Suspense fallback={<ScenesFallback />}>
      <LazyKadran {...props} />
    </Suspense>
  )
}
export function MySpacePage({ onOpenChat, onNewChat }) {
  const { t } = useLocale()
  const me = useMe()
  const editing = useBoardEditing()
  const pageAccess = usePageAccess()
  const feedOpen = pageAccess.feed

  const realCelebration = useMyCelebration()
  const [params, setParams] = useSearchParams()
  const welcome = useWelcome(params)
  const isAppAdmin = useIsAppAdmin() === true
  const canPreview = import.meta.env.DEV || isAppAdmin
  const previewKey = canPreview ? params.get("celebrate") : null
  const preview = useMemo(() => previewCelebration(previewKey), [previewKey])
  const celebration = preview ?? realCelebration
  const scene = useMemo(() => sceneFor(celebration), [celebration])
  const weather = useWeather()

  const now = useMinuteNow()

  const { cal, rangeStart, rangeEnd } = useBoardCalendar()
  const mail = useMailMessages(12)
  const feedFresh = useFeedFresh()
  const focus = useFocusTasks()

  const briefCta = useBoardBriefCta()

  const load = useMeetingLoad(cal.events, now, rangeStart, rangeEnd)

  const helpRef = useRef(null)

  const firstName = (me.name || "").split(" ")[0]
  const scrollRef = useRef(null)

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        data-myspace-scroll
        className="ms-scroll flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        <PageShell className="pb-16">
          <div className="ms-home @container/myspace">
            {
}
            <h1 className="sr-only">{t("nav.myspace")}</h1>

            { }
            <KadranBoard
              env={{
                weather,
                now,
                firstName,
                celebration,
                ctx: { cal, mail, focus, feedFresh, now, pageAccess },
                rangeStart,
                rangeEnd,
                briefCta,
                onNewChat,
                load,
                helpRef,
                scene,
                greeted: true,
              }}
            />

            { }
            <div aria-hidden="true" className="mt-8 @[34rem]/myspace:mt-12 lg:mt-14" />

            <AppsSection
              onOpenChat={onOpenChat}
              feedOpen={feedOpen}
              className="mt-6 @[34rem]/myspace:mt-10 lg:mt-12"
            />

            <footer className="mt-10 @[34rem]/myspace:mt-16 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="text-brand">
                  ✦
                </span>
                {t("myspace.footer")}
              </span>
              <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                { }
                <button
                  type="button"
                  onClick={() =>
                    setParams((p) => {
                      const next = new URLSearchParams(p)
                      next.set("tour", "1")
                      return next
                    })
                  }
                  className="relative rounded underline-offset-2 outline-none transition-colors pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3.5 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-brand/30"
                >
                  {t("tour.replay")}
                </button>
                { }
                <span>
                  {t("nav.myspace")} ·{" "}
                  <strong className="font-semibold text-foreground/80">tyro</strong>
                </span>
              </span>
            </footer>
          </div>
        </PageShell>
      </div>
      <OverlayScrollbar targetRef={scrollRef} avoidNotch />
      {welcome.open && (
        <WelcomeLazy
          onClose={welcome.close}
          briefCtx={{ cal, mail, focus, feedFresh, now, pageAccess }}
          onNewChat={onNewChat}
          firstName={firstName}
          celebration={celebration}
          weather={weather}
          cal={cal}
          focus={focus}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          now={now}
        />
      )}
      <Tour id="home" page when={!welcome.open} />
      { }
      <Tour id="home-edit" when={editing} />
    </div>
  )
}
