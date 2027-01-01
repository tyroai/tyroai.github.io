import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { usePhone } from "../layout/phone"
import { ACTION_ICON, KIND_ICON, KIND_TONE, primaryOf, secondaryOf } from "./kindLook"
import { docLine, headline, waitText } from "./lib/approvalText"

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

/** Bekleme hapı: süresi geçti kırmızı, uzun süredir bekliyor kehribar, taze gri. */
export function WaitPill({ wait, className }) {
  return (
    <span data-tone={wait.tone} className={cn("ap-wait", className)}>
      <span aria-hidden="true" className="ap-wait-dot" />
      <span className="truncate">{wait.text}</span>
    </span>
  )
}

/** Gönderenin yüzü, köşesinde belge türünün simgesi (türün tonunda). */
export function OriginatorFace({ item, photo, className }) {
  return (
    <span className={cn("relative inline-block shrink-0", className)}>
      <PersonAvatar
        name={item.originator.name}
        photo={photo}
        className="size-full rounded-full [&>span:first-of-type]:text-[0.8125rem]"
      />
      <span
        aria-hidden="true"
        className="ap-kind-badge"
        style={{ "--tone": `var(--tone-${KIND_TONE[item.kind]})` }}
      >
        <HugeiconsIcon icon={KIND_ICON[item.kind]} strokeWidth={2} />
      </span>
    </span>
  )
}

function QuickActions({ item, onQuick, disabled }) {
  const { t } = useLocale()
  const primary = primaryOf(item)
  const second = secondaryOf(item)
  return (
    <div className="flex items-center gap-1">
      {item.actions.includes(second) && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onQuick(item, second)}
          className={cn("ap-row-btn ap-row-btn--soft", FOCUS)}
        >
          <HugeiconsIcon icon={ACTION_ICON[second]} aria-hidden="true" strokeWidth={2} />
          {t(`approvals.action.${second}`)}
        </button>
      )}
      {item.actions.includes(primary) && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onQuick(item, primary)}
          className={cn("ap-row-btn ap-row-btn--primary", FOCUS)}
        >
          <HugeiconsIcon icon={ACTION_ICON[primary]} aria-hidden="true" strokeWidth={2.2} />
          {t(`approvals.action.${primary}`)}
        </button>
      )}
    </div>
  )
}

/**
 * Tek görev — Self Servis kayıt satırının dili (ayraç ikonun hizasından, iki satır yazı, sağda
 * ayırt eden değer ve durum hapı). Başta gönderenin yüzü; masaüstünde üstüne gelince yüzün
 * yerinde seçim kutusu (toplu işlem) ve sağ sütunun yerinde Reddet · Onayla. Dokunmatikte satır
 * yalnız pencereyi açar; eylemler orada. İşlenirken sağda "İşleniyor", bitince satır solar.
 */
export function ApprovalRow({
  item,
  photo,
  now,
  selected,
  selecting,
  working,
  leaving,
  active,
  onToggle,
  onOpen,
  onQuick,
}) {
  const { t, locale } = useLocale()
  const phone = usePhone()
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const value = headline(item, t, locale)
  const wait = waitText(item, t, locale, now)
  const shown = !phone && !working && (hover || focus)
  return (
    <li
      data-leaving={leaving || undefined}
      data-selected={selected || undefined}
      data-selecting={selecting || undefined}
      onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => setFocus(e.target.matches(":focus-visible"))}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocus(false)}
      className="ap-row"
    >
      <div className="ap-row-inner">
        <button
          type="button"
          onClick={() => onOpen(item)}
          aria-current={active || undefined}
          className={cn(
            "group/row flex w-full min-w-0 items-center gap-3 rounded-2xl text-start transition-colors",
            phone ? "min-h-14 px-2.5 py-3" : "px-3 py-3",
            "hover:bg-foreground/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
            selected && "bg-brand/[0.07] hover:bg-brand/[0.09]",
          )}
        >
          <OriginatorFace item={item} photo={photo} className="ap-face size-10" />
          <span data-private="" className="min-w-0 flex-1">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="truncate text-[0.875rem] font-semibold text-foreground">
                {item.originator.name}
              </span>
              <span className="hidden shrink-0 text-[0.75rem] text-muted-foreground @[30rem]/ss:inline">
                {t(`approvals.kind.${item.kind}`)}
              </span>
            </span>
            <span className="line-clamp-2 text-[0.75rem] text-muted-foreground">
              {docLine(item, t, locale)}
              <span className="hidden @[40rem]/ss:inline"> · {item.step}</span>
            </span>
          </span>
          <span
            className={cn(
              "flex shrink-0 flex-col items-end gap-1 transition-opacity duration-150",
              shown && "opacity-0",
            )}
          >
            {value && (
              <span
                data-private=""
                className="text-[0.875rem] font-semibold tabular-nums text-foreground"
              >
                {value}
              </span>
            )}
            {working ? (
              <span className="ap-wait" data-tone="neutral">
                <HugeiconsIcon icon={Loading03Icon} aria-hidden="true" className="ap-spin" />
                {t("approvals.row.working")}
              </span>
            ) : (
              <WaitPill wait={wait} className="max-w-[10rem]" />
            )}
          </span>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            aria-hidden="true"
            className={cn(
              "hidden size-4 shrink-0 text-muted-foreground/50 transition group-hover/row:translate-x-0.5 group-hover/row:text-muted-foreground rtl:rotate-180",
              !phone && "@[30rem]/ss:block",
            )}
          />
        </button>
        {!phone && (
          <button
            type="button"
            role="checkbox"
            aria-checked={selected}
            aria-label={t("approvals.row.select", { name: item.originator.name })}
            onClick={() => onToggle(item.id)}
            className={cn("ap-check", FOCUS)}
          >
            <HugeiconsIcon icon={Tick02Icon} aria-hidden="true" strokeWidth={2.6} />
          </button>
        )}
        {shown && (
          <div className="absolute inset-y-0 end-10 hidden items-center @[30rem]/ss:flex">
            <QuickActions item={item} onQuick={onQuick} disabled={working} />
          </div>
        )}
      </div>
    </li>
  )
}
