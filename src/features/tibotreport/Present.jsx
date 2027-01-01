import { lazy, Suspense } from "react"
import { useReport } from "./ReportContext"
import { BUCKETS, DIMENSIONS, isPerson } from "./lib/filters"
import { periodOfDays } from "./lib/period"
import { APP } from "./sections"

// Slaytlar ve kâğıt yalnız istenince iner.
const PresentMode = lazy(() => import("./present/PresentMode"))
const PrintLayer = lazy(() => import("./present/PrintLayer"))

/** Raporun kapsamı, parça parça: dönem, neye göre, açık filtreler. Kişi filtresinde ad yazılmaz. */
function useScope(model, period, filters) {
  const { t, doc, words } = useReport()
  const { base, today } = doc
  const { comparison } = model
  const parts = [words.periodName(base, period)]
  if (comparison)
    parts.push(
      t(`tibotReport.versus.${comparison.kind}`, {
        p: words.periodName(base, periodOfDays(base, today, comparison.from, comparison.to)),
      }),
    )
  for (const key of ["status", "mark", ...DIMENSIONS, ...BUCKETS]) {
    if (!filters[key].length) continue
    const [what, value] = words.conditionOf(doc, key, { [key]: filters[key] })
    parts.push(`${what}: ${isPerson(key) ? words.num(filters[key].length) : value}`)
  }
  return parts
}

/** Sunum ve PDF: ikisi de raporun o anki dönemi ve filtresiyle. `print`: basılacak olan ("page" ya da slaytlar). */
export function Present({ model, period, filters, asOf, on, onClose, print, onPrint }) {
  const scope = useScope(model, period, filters)
  return (
    <Suspense fallback={null}>
      {on && (
        <PresentMode
          model={model}
          scope={scope}
          onClose={onClose}
          onPdf={(kind, slides) => onPrint({ kind, slides })}
        />
      )}
      {print && (
        <PrintLayer
          {...print}
          model={model}
          scope={scope}
          asOf={asOf}
          name={`${APP} ${scope[0]}`}
          onDone={() => onPrint(null)}
        />
      )}
    </Suspense>
  )
}
