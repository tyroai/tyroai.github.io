import { dirOf } from "@/cbot/lib/headline"
import { Breakdown, Card } from "@/cbot/ui"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { CHART_GROUPS } from "./logic"
import { GROUP_TERM } from "./terms"

const has = (v) => v !== null && v !== undefined

/**
 * Kim ne kadar pozisyon taşıyor: dört katılımcı grubunun net pozisyonu, haftalık değişimi ve
 * alım/satım ayrıntısı. Çubuk, grubun net büyüklüğünün dört grubun toplam net büyüklüğündeki payıdır;
 * yön (alıcı ya da satıcı) metinde yazılır, çubuk rengiyle verilmez.
 */
export function GroupBreakdown({ snapshot, fmt }) {
  const { t } = useLocale()
  const groups = CHART_GROUPS.map((id) => snapshot.groups.find((g) => g.id === id)).filter((g) => g && has(g.net))
  const total = groups.reduce((sum, g) => sum + Math.abs(g.net), 0)
  if (total <= 0) return null
  const rows = groups.map((g) => ({
    key: g.id,
    label: t(`cbot.cot.group.${g.id}`),
    term: GROUP_TERM[g.id],
    share: (Math.abs(g.net) / total) * 100,
    text: fmt.int(g.net),
    ...(has(g.change) ? { delta: fmt.signed(g.change), deltaDir: dirOf(g.change) } : {}),
    sub: t(g.net < 0 ? "cbot.insight.cot.short" : "cbot.insight.cot.long", { long: fmt.int(g.long), short: fmt.int(g.short) }),
  }))
  return (
    <Card title={t("cbot.insight.cot.title")} subtitle={t("cbot.insight.cot.subtitle", { date: formatDate(snapshot.period) })}>
      <Breakdown rows={rows} />
    </Card>
  )
}
