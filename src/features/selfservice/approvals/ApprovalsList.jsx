import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import InboxCheckIcon from "@hugeicons/core-free-icons/InboxCheckIcon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { cn } from "@/lib/utils"
import { usePhone } from "../layout/phone"
import { ApprovalRow } from "./ApprovalRow"
import { groupByAge } from "@/lib/approvals/model"

const NOTE = "rounded-2xl bg-muted/50 px-4 py-3 text-[0.8125rem] text-foreground/80"

function Skeleton() {
  return (
    <div aria-hidden="true" className="mt-4 space-y-2">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="ms-skeleton block h-16 rounded-xl" />
      ))}
    </div>
  )
}

/** Gelen kutusu boş: ortalı soluk simge, başlık, tek satır neden (küçük sevinç: ✓ bir kez belirir). */
function Empty() {
  const { t } = useLocale()
  return (
    <div role="status" className="ap-empty">
      <span className="ap-empty-icon" aria-hidden="true">
        <HugeiconsIcon icon={InboxCheckIcon} strokeWidth={1.6} />
      </span>
      <p className="text-[0.9375rem] font-semibold text-foreground">{t("approvals.empty.title")}</p>
      <p className="text-[0.75rem] text-muted-foreground">{t("approvals.empty.body")}</p>
    </div>
  )
}

/**
 * Görevler, bekleme süresine göre üç grupta (bugün · bu hafta · daha önce), Self Servis listesinin
 * düzeni: küçük büyük harfli grup adı ve sayısı, altında beyaz kart. Yüklenirken iskelet; boşta
 * boş durum; filtreye uyan yoksa "temizle".
 */
export function ApprovalsList({
  status,
  rows,
  total,
  order,
  working,
  leaving,
  selected,
  onToggle,
  onOpen,
  onQuick,
  onClearFilters,
  openId,
}) {
  const { t } = useLocale()
  const phone = usePhone()
  const now = useMemo(() => new Date(), [rows]) // eslint-disable-line react-hooks/exhaustive-deps
  const groups = useMemo(() => groupByAge(rows, now, order), [rows, now, order])
  const emails = useMemo(() => [...new Set(rows.map((r) => r.originator.email))], [rows])
  const photos = usePeoplePhotos(emails)
  const selecting = selected.size > 0

  if (status === "loading") return <Skeleton />
  if (status === "error")
    return (
      <p role="status" className={`${NOTE} mt-4`}>
        {t("approvals.loadFailed")}
      </p>
    )
  if (total === 0) return <Empty />
  if (rows.length === 0)
    return (
      <div role="status" className={cn(NOTE, "mt-4 flex flex-wrap items-center gap-3")}>
        <span className="flex-1">{t("approvals.noMatch")}</span>
        <ActionButton tone="soft" size="inline" onClick={onClearFilters}>
          {t("approvals.clearFilters")}
        </ActionButton>
      </div>
    )
  return (
    <div className={cn("min-w-0", phone ? "space-y-5 pt-3" : "space-y-6 pt-4")}>
      {groups.map((g) => (
        <section key={g.key} aria-label={t(`approvals.group.${g.key}`)} className="min-w-0">
          <h3 className="flex items-baseline gap-2 px-3 pb-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            {t(`approvals.group.${g.key}`)}
            <span className="font-medium normal-case tracking-normal">· {g.items.length}</span>
          </h3>
          <ul className="ms-surface rounded-[1.5rem] p-1.5">
            {g.items.map((item) => (
              <ApprovalRow
                key={item.id}
                item={item}
                photo={photos.get(item.originator.email) ?? null}
                now={now}
                selected={selected.has(item.id)}
                selecting={selecting}
                working={working.has(item.id)}
                leaving={leaving.has(item.id)}
                active={openId === item.id}
                onToggle={onToggle}
                onOpen={onOpen}
                onQuick={onQuick}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
