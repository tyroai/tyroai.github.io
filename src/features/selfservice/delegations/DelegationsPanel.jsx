import { useMemo, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import UserSwitchIcon from "@hugeicons/core-free-icons/UserSwitchIcon"
import { useLocale } from "@/hooks/useLocale"
import { sortDelegations } from "@/lib/selfServiceDelegations"
import { cn } from "@/lib/utils"
import { GHOST } from "../chips"
import { usePhone } from "../layout/phone"
import { StateDetail } from "../StateDetail"
import { DelegationRow } from "./DelegationRow"
import { EndConfirm } from "./EndConfirm"
import { useEndDelegation } from "./useEndDelegation"
import { nameFromId, useDelegatePeople } from "./useDelegatePeople"

// Bitmiş ve kapatılmış atamalardan ilk kaçı görünür; gerisi "Tümünü göster"le.
const PAST = 4
const DIRECTIONS = ["out", "in"]

/** Hiç atama yok: ne olduğunu söyler, tek eylem "Temsilci ata". */
function Empty({ onNew }) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="mt-1.5 flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-9 text-center"
    >
      <span className="grid size-11 place-items-center rounded-2xl bg-brand/10 text-brand-ink">
        <HugeiconsIcon
          icon={UserSwitchIcon}
          aria-hidden="true"
          className="size-5"
          strokeWidth={1.8}
        />
      </span>
      <p className="mt-3 text-[0.875rem] font-semibold text-foreground/85">
        {t("selfService.delegations.empty")}
      </p>
      <p className="mt-1 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
        {t("selfService.delegations.emptyText")}
      </p>
      {onNew && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => onNew("delegate")}
          className={cn(
            GHOST,
            "mt-4 bg-brand/[0.09] px-3.5 text-brand-ink hover:bg-brand/[0.15] hover:text-brand-ink",
          )}
        >
          <HugeiconsIcon icon={PlusSignIcon} aria-hidden="true" strokeWidth={2.2} />
          {t("selfService.cta.delegate")}
        </button>
      )}
    </motion.div>
  )
}

/** Bir yönün atamaları: yürürlükteki ve başlayacaklar hep, geçmişin ilk `PAST`ı. */
function Group({ direction, items, people, end }) {
  const { t, locale } = useLocale()
  const [all, setAll] = useState(false)
  const current = items.filter((d) => d.status === "active" || d.status === "upcoming")
  const past = items.length - current.length
  const shown = all ? items : items.slice(0, current.length + PAST)
  const title = t(`selfService.delegations.${direction}`)
  return (
    <section aria-label={title} className="min-w-0">
      <h3 className="flex items-baseline gap-2 px-3 pb-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {title}
        <span className="font-medium normal-case tracking-normal">· {items.length}</span>
      </h3>
      <ul className="ms-surface rounded-[1.5rem] p-1.5">
        {shown.map((d) => (
          <DelegationRow
            key={d.id}
            item={d}
            person={{
              name: people.get(d.address)?.name || nameFromId(d.user, locale),
              photo: people.get(d.address)?.photo ?? null,
            }}
            onEnd={end.canEnd(d) ? end.ask : null}
          />
        ))}
      </ul>
      {past > PAST && !all && (
        <div className="mt-2 flex justify-center">
          <button type="button" onClick={() => setAll(true)} className={cn(GHOST, "px-3")}>
            {t("selfService.delegations.showPast", { n: past })}
          </button>
        </div>
      )}
    </section>
  )
}

/**
 * TEMSİLCİLER sekmesi — kişinin iş akışı onaylarını devrettiği (`out`, "Atadıklarım") ve ona
 * devredilen (`in`, "Bana atananlar") atamalar; ERP'nin temsilci tablosundan
 * (`lib/selfServiceDelegations.js`). Görevli kullanılan kişide kendi verdiği yürürlükteki ya da
 * başlayacak atamayı kapatabilir ("Sonlandır", `useEndDelegation`). Dönem ve filtre bu
 * sekmede yok (atama yıla bağlı değil); boş yön gizlenir, ikisi de boşsa "Temsilci ata".
 */
export function DelegationsPanel({ data, onNew, onChanged }) {
  const { t, locale } = useLocale()
  const phone = usePhone()
  const end = useEndDelegation(onChanged)
  const raw = data?.delegations
  // Kapatılan atama ERP yeniden okunana dek burada kapalı görünür (satır anında "Kapatıldı").
  const items = useMemo(
    () => (raw ?? []).map((d) => (end.closed.has(d.id) ? { ...d, enabled: false } : d)),
    [raw, end.closed],
  )
  const groups = useMemo(() => {
    const sorted = sortDelegations(items)
    return DIRECTIONS.map((direction) => ({
      direction,
      items: sorted.filter((d) => d.direction === direction),
    })).filter((g) => g.items.length)
  }, [items])
  const people = useDelegatePeople(items.map((d) => d.address))
  const target = end.target
  const targetName = target
    ? people.get(target.address)?.name || nameFromId(target.user, locale)
    : ""

  if (data?.failed?.includes("delegations")) {
    const denied = data.denied?.delegations
    return (
      <div
        role="status"
        className="mt-1.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[0.8125rem] text-amber-800 dark:text-amber-300"
      >
        {t(denied ? "selfService.sectionDenied" : "selfService.sectionFailed")}
        <StateDetail detail={denied ?? data.errors?.delegations ?? null} tone="warn" />
      </div>
    )
  }
  if (!groups.length) return <Empty onNew={onNew} />
  return (
    <div className={cn("mt-1.5 min-w-0", phone ? "space-y-5 pt-3" : "space-y-6 pt-4")}>
      {groups.map((g) => (
        <Group
          key={g.direction}
          direction={g.direction}
          items={g.items}
          people={people}
          end={end}
        />
      ))}
      <EndConfirm end={end} name={targetName} />
    </div>
  )
}
