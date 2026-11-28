import { HugeiconsIcon } from "@hugeicons/react"
import UserRemove01Icon from "@hugeicons/core-free-icons/UserRemove01Icon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { PersonPopover } from "@/components/common/PersonPopover"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { range, TONE_CLASS, TONE_DOT } from "../kinds"
import { usePhone } from "../layout/phone"

// Durum → ton: yürürlükte yeşil, başlayacak kehribar (henüz etkin değil), bitmiş ve kapatılmış sakin.
const TONE = { active: "success", upcoming: "warning", ended: "neutral", closed: "neutral" }

/** Atamanın durum hapı — kayıt satırlarının hapıyla aynı biçim (`StatusPill`). */
function DelegationPill({ status }) {
  const { t } = useLocale()
  const tone = TONE[status]
  return (
    <span
      className={cn(
        "inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold leading-5",
        TONE_CLASS[tone],
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", TONE_DOT[tone])} />
      <span className="truncate">{t(`selfService.delegations.status.${status}`)}</span>
    </span>
  )
}

/**
 * Tek atama: kişi (foto ya da baş harfler) · ad · tarih aralığı · durum. Satıra basınca kişinin
 * kartı (`PersonPopover`: sohbet, e-posta, arama) — atamanın kendi ayrıntı penceresi yok.
 * `onEnd`: kapatılabilen atamada (kişinin verdiği, yürürlükte ya da başlayacak) satırın sonunda
 * "Sonlandır" — masaüstünde yazılı, telefonda simge (44 px); onayı panel açar.
 */
export function DelegationRow({ item, person, onEnd = null }) {
  const { t, locale } = useLocale()
  const phone = usePhone()
  const name = person.name
  return (
    // Ayraç içeriden başlar (fotoğrafın hizasından), ilk satırda yok — kayıt satırlarıyla aynı.
    <li
      data-private
      className="relative [&:not(:first-child)]:before:pointer-events-none [&:not(:first-child)]:before:absolute [&:not(:first-child)]:before:start-3 [&:not(:first-child)]:before:end-3 [&:not(:first-child)]:before:top-0 [&:not(:first-child)]:before:h-px [&:not(:first-child)]:before:bg-border/70"
    >
      <div className="flex min-w-0 items-center gap-1">
        <PersonPopover person={{ name, address: item.address }} align="start">
          {(trigger) => (
            <button
              {...trigger}
              type="button"
              title={t("selfService.profile.openCard", { name })}
              className={cn(
                "flex w-full min-w-0 flex-1 items-center gap-3 rounded-2xl text-start transition-colors",
                phone ? "min-h-14 px-2.5 py-3" : "px-3 py-3",
                "hover:bg-foreground/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 aria-expanded:bg-brand/[0.07]",
              )}
            >
              <PersonAvatar
                name={name}
                photo={person.photo}
                className="size-9 align-top [&>span:first-of-type]:text-[0.75rem]"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.875rem] font-semibold">{name}</span>
                <span className="mt-0.5 block truncate text-[0.75rem] tabular-nums text-muted-foreground">
                  {range(item.start, item.end, locale)}
                </span>
              </span>
              <DelegationPill status={item.status} />
            </button>
          )}
        </PersonPopover>
        {onEnd && (
          <button
            type="button"
            onClick={() => onEnd(item)}
            aria-haspopup="dialog"
            aria-label={t("selfService.delegations.end.aria", { name })}
            title={t("selfService.delegations.end.aria", { name })}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium text-danger-ink transition-colors hover:bg-danger/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              phone ? "size-11" : "me-1.5 h-control-sm px-3 text-[0.8125rem]",
            )}
          >
            <HugeiconsIcon
              icon={UserRemove01Icon}
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.9}
            />
            {!phone && t("selfService.delegations.end.short")}
          </button>
        )}
      </div>
    </li>
  )
}
