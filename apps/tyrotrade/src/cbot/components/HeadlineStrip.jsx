import { useCbotData } from "@/cbot/data/useCbotData"
import { kpiIcon } from "@/cbot/icons"
import { cbotPage } from "@/cbot/routes"
import { Insight, Kpi, KpiGrid, Skeleton } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"

// Her sayfa üst şeritte en çok üç gösterge taşır; kancalar önem sırasına göre dizer, üçe tamamlar.
const MAX = 3

// Canlı kaynağı olmayan sabit referansta (takvim) tarih yazılmaz: "alındı" bir yayın tarihi değildir.
const STATIC_SOURCES = new Set(["calendar"])

/** Özet kartının kaynak satırı: "Kaynak: USDA · WASDE · 09.10.2026" (tarih verinin dönemidir). */
function useSourceLine(coverage) {
  const { t } = useLocale()
  const { data } = useCbotData("manifest")
  if (!coverage) return null
  const source = t(`cbot.dashboard.src.${coverage}`)
  const period = data?.sources?.[coverage]?.period
  if (!period || STATIC_SOURCES.has(coverage)) return t("cbot.insight.sourceNoDate", { source })
  return t("cbot.insight.source", { source, date: formatDate(period) })
}

/**
 * Sayfanın üstündeki özet: tek cümle (özet kartı) + ana göstergeler. Modülün özet kancası Dashboard'unkiyle
 * aynıdır, bu yüzden sayfa ile Dashboard hiçbir zaman farklı rakam göstermez. Hata ve boş durumu
 * altındaki görünüm kendisi söyler; burada yalnız yükleme iskeleti vardır. `compact`: yalnız cümle
 * (birleşik Ürün Sayfası'nda göstergeler Dashboard'da zaten var, sayfa uzamasın). `coverage`: kaynak satırı için.
 */
export function HeadlineStrip({ pageId, coverage, product, useHeadline, compact = false }) {
  const { t } = useLocale()
  const { status, items } = useHeadline(product)
  const source = useSourceLine(coverage)
  if (status === "loading") return <Skeleton height={compact ? "5.5rem" : "12rem"} />
  // Değeri olmayan gösterge (ör. geçen yıl yayınlanmadı) boş kart olarak çizilmez; eksik 0 sayılmaz.
  const shown = items.filter((i) => i.value !== null && i.value !== undefined).slice(0, MAX)
  if (status !== "ready" || shown.length === 0) return null
  const page = cbotPage(pageId)
  const lead = items.find((i) => i.primary) ?? shown[0]
  const insight = lead.story ? (
    <Insight domain={page.domain} label={t("cbot.insight.label")} hint={t("cbot.insight.auto")} source={source} read={lead.read} tips={lead.tips}>
      {lead.story}
    </Insight>
  ) : null
  if (compact) return insight
  return (
    <>
      {insight}
      <KpiGrid cols={MAX}>
        {shown.map((item) => (
          <Kpi
            key={item.id}
            icon={kpiIcon(pageId, product)}
            domain={page.domain}
            to={item.link ? `${page.path}?p=${product}&${item.link}` : undefined}
            label={item.label}
            value={item.value}
            unit={item.unit}
            delta={item.delta}
            deltaDir={item.deltaDir}
            deltaLabel={item.deltaLabel}
            meter={item.meter}
            spark={item.spark}
            sparkInfo={item.sparkInfo}
          />
        ))}
      </KpiGrid>
    </>
  )
}
