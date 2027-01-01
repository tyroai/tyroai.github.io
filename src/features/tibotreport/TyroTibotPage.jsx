import "@/lib/i18n/tibotReport"
import { useEffect } from "react"
import { PageHeading } from "@/components/common/SectionHeading"
import { PageShell } from "@/components/layout/PageShell"
import { useLocale } from "@/hooks/useLocale"
import { LoadStage } from "./load/LoadStage"
import { Report } from "./Report"
import { APP } from "./sections"
import { useTibotReport } from "./useTibotReport"
import "./stage.css"
import "./cards.css"
import "./tabs.css"
import "./guide.css"
import "./tools.css"
import "./report.css"
import "./context.css"
import "./flow.css"
import "./views.css"
import "./colors.css"

/**
 * tyroTicket — BT taleplerinin yönetici raporu (`docs/features/tyro-ticket.md`): giriş sekmesi özet,
 * öteki sekmeler tek soruya cevap verir. Ayrıntı basınca açılır; açıklama metni yok, her bölüm
 * görselle konuşur.
 */
export function TyroTibotPage() {
  const { t } = useLocale()
  const { doc, opened, jobs, problem, refresh, settle } = useTibotReport()
  const idle = opened && !doc && !jobs && !problem
  useEffect(() => {
    if (idle) refresh()
  }, [idle, refresh])
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="ms-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
        <PageShell className="pb-28">
          <div className="trp-root">
            {doc && !jobs ? (
              <Report doc={doc} refresh={refresh} problem={problem} />
            ) : (
              opened && (
                <>
                  <PageHeading eyebrow={t("tibotReport.eyebrow")} title={APP} />
                  <LoadStage
                    jobs={jobs}
                    done={doc !== null}
                    problem={problem}
                    onStart={refresh}
                    onEnd={settle}
                  />
                </>
              )
            )}
          </div>
        </PageShell>
      </div>
    </div>
  )
}
