import { Suspense, lazy, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import { PageHeading } from "@/components/common/SectionHeading"
import { PageShell } from "@/components/layout/PageShell"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { lastQuery } from "@/lib/filesNav"
import { FILES_PAGE } from "@/lib/filesPolicy"
import { FeedDocs } from "../FeedDocs"
import { FilesSkeleton } from "../files/FilesStates"

// Arama, gezinme ve filtre katmanı ayrı parçada: sayfa açılmadan indirilmez.
const FeedFind = lazy(() => import("./FeedFind").then((m) => ({ default: m.FeedFind })))

/**
 * Bul (`/find`): kişiler, ofisler ve dosyalar tek kutuda. Önce Keşfet'in bir sekmesiydi; kendi
 * sayfası oldu, menüde Keşfet'in altında. Eski `/feed?sec=docs…` adresleri sorgusuyla buraya gelir.
 * İçerik Keşfet'tekiyle aynı (`FeedFind`); ayrıntı `docs/features/kesfet-bul.md`.
 */
export function FindPage() {
  const { t } = useLocale()
  const phone = useIsMobile()
  const now = useMinuteNow()
  const [params] = useSearchParams()
  const scrollerRef = useRef(null)
  const home =
    !["floc", "fsrc", "ft", "fd", "fp"].some((k) => params.has(k)) &&
    lastQuery().trim().length < FILES_PAGE.minQuery
  return (
    <div ref={scrollerRef} className="ms-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
      <PageShell className={phone ? "pb-28" : "pb-16"}>
        {/* Telefonda üst çubuk sayfanın adını taşır. */}
        {phone ? (
          <h1 className="sr-only">{t("nav.find")}</h1>
        ) : (
          <PageHeading eyebrow={t("myfiles.eyebrow")} title={t("feed.docs.title")} />
        )}
        <div className="mt-6 min-w-0 max-sm:mt-2">
          {FILES_PAGE.enabled ? (
            <Suspense fallback={<FilesSkeleton home={home} />}>
              <FeedFind scrollerRef={scrollerRef} now={now} />
            </Suspense>
          ) : (
            <FeedDocs />
          )}
        </div>
      </PageShell>
    </div>
  )
}
