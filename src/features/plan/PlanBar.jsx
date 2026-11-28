import { useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import CalendarAdd01Icon from "@hugeicons/core-free-icons/CalendarAdd01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import TaskDone01Icon from "@hugeicons/core-free-icons/TaskDone01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { IconTip } from "@/components/common/IconTip"
import { RefreshButton } from "@/components/common/RefreshButton"
import { SearchField } from "@/components/common/SearchField"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { PlanNarrateButton } from "./PlanNarrate"
import { SlotPicker } from "./SlotPicker"
import { dayLong, dayShort, monthLong } from "./lib/planText"

const LEGEND = [
  "meeting",
  "focus",
  "task",
  "suggest",
  "leave",
  "teamLeave",
  "celebration",
  "holiday",
]
const FILTERS = ["all", "meetings", "tasks", "suggestions"]

/** Araç çubuğu: hafta gezgini solda, "Oluştur" grubu sağda; altında renk açıklaması. */
export function PlanBar({
  days,
  day,
  scope,
  onScope,
  onShift,
  onToday,
  create,
  busyFocus,
  slot,
  onRefresh,
  refreshing,
  phone = false,
}) {
  const { t, locale } = useLocale()
  const [focusOpen, setFocusOpen] = useState(false)
  // Menüden "Odak" seçildi: saat seçici menü kapanıp odak döndükten SONRA açılır (aksi hâlde
  // menünün odağı geri vermesi yeni açılan kartı kapatır).
  const wantFocus = useRef(false)
  const scopes = ["day", "week", "month"].map((value) => ({
    value,
    label: t(`plan.scope.${value}`),
  }))
  const range =
    scope === "day"
      ? dayLong(day, locale)
      : scope === "month"
        ? monthLong(day, locale)
        : `${dayShort(days[0], locale)} – ${dayShort(days[days.length - 1], locale)}`
  return (
    <>
      <div className="pl-bar">
        <div className="pl-bar-nav">
          <IconTip label={t("plan.nav.prev")} keys={["←"]}>
            <ActionButton
              tone="plain"
              iconOnly
              className="pl-arrow"
              aria-label={t("plan.nav.prev")}
              onClick={() => onShift(-1)}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} />
            </ActionButton>
          </IconTip>
          <IconTip label={t("plan.week.today")} keys={["T"]}>
            <ActionButton className="pl-tight" onClick={onToday} aria-label={t("plan.week.today")}>
              <HugeiconsIcon icon={Calendar03Icon} className="pl-tight-ico" />
              <span className="pl-tight-label">{t("plan.week.today")}</span>
            </ActionButton>
          </IconTip>
          <IconTip label={t("plan.nav.next")} keys={["→"]}>
            <ActionButton
              tone="plain"
              iconOnly
              className="pl-arrow"
              aria-label={t("plan.nav.next")}
              onClick={() => onShift(1)}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} />
            </ActionButton>
          </IconTip>
          <SegmentedControl
            options={scopes}
            value={scope}
            onChange={onScope}
            label={t("plan.scope.label")}
            className="pl-scope"
          />
          <span className="pl-bar-range">{range}</span>
          <RefreshButton
            onRefresh={onRefresh}
            busy={refreshing}
            iconOnly
            className={phone ? "pl-refresh pl-refresh-fill" : "pl-refresh"}
          />
        </div>
        {!phone && (
          <div className="pl-bar-new pl-new-full" role="group" aria-label={t("plan.new.label")}>
            {/* Anlat renkli ana düğme ve başta; Toplantı ikinci, yalnız simge (ürün sahibi). */}
            <PlanNarrateButton narrate={create.narrate} />
            <IconTip label={t("plan.new.meetingTip")}>
              <ActionButton iconOnly onClick={create.meeting} aria-label={t("plan.new.meeting")}>
                <HugeiconsIcon icon={CalendarAdd01Icon} />
              </ActionButton>
            </IconTip>
            {/* Dar kapta yalnız simge: ad `aria-label` ve ipucunda kalır, satır kırılmaz. */}
            <IconTip label={t("plan.new.taskTip")}>
              <ActionButton
                className="pl-new"
                onClick={create.task}
                aria-label={t("plan.new.task")}
              >
                <HugeiconsIcon icon={TaskDone01Icon} />
                <span className="pl-new-label">{t("plan.new.task")}</span>
              </ActionButton>
            </IconTip>
            <SlotPicker {...slot} onPick={create.focus}>
              <IconTip label={t("plan.new.focusTip")}>
                <ActionButton
                  className="pl-new"
                  aria-busy={busyFocus || undefined}
                  aria-label={t("plan.new.focus")}
                >
                  <HugeiconsIcon icon={Target02Icon} />
                  <span className="pl-new-label">{t("plan.new.focus")}</span>
                </ActionButton>
              </IconTip>
            </SlotPicker>
            {create.leave && (
              <IconTip label={t("plan.new.leaveTip")}>
                <ActionButton
                  className="pl-new"
                  onClick={create.leave}
                  aria-label={t("plan.new.leave")}
                >
                  <HugeiconsIcon icon={Sun03Icon} />
                  <span className="pl-new-label">{t("plan.new.leave")}</span>
                </ActionButton>
              </IconTip>
            )}
          </div>
        )}
        {/* En dar masaüstü kabı: dört düğme tek "+" menüsünde (satır kırılmasın). */}
        {!phone && (
          <div className="pl-bar-new pl-new-compact">
            <PlanNarrateButton narrate={create.narrate} iconOnly />
            <SlotPicker
              {...slot}
              open={focusOpen}
              onOpenChange={setFocusOpen}
              onPick={create.focus}
            >
              <span className="pl-new-anchor">
                <DropdownMenu>
                  <IconTip label={t("plan.new.label")}>
                    <DropdownMenuTrigger asChild>
                      <ActionButton iconOnly aria-label={t("plan.new.label")}>
                        <HugeiconsIcon icon={Add01Icon} />
                      </ActionButton>
                    </DropdownMenuTrigger>
                  </IconTip>
                  <DropdownMenuContent
                    align="end"
                    onCloseAutoFocus={(e) => {
                      if (!wantFocus.current) return
                      wantFocus.current = false
                      e.preventDefault()
                      setFocusOpen(true)
                    }}
                  >
                    <DropdownMenuItem onSelect={create.meeting}>
                      <HugeiconsIcon icon={Calendar03Icon} />
                      {t("plan.new.meeting")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={create.task}>
                      <HugeiconsIcon icon={TaskDone01Icon} />
                      {t("plan.new.task")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => (wantFocus.current = true)}>
                      <HugeiconsIcon icon={Target02Icon} />
                      {t("plan.new.focus")}
                    </DropdownMenuItem>
                    {create.leave && (
                      <DropdownMenuItem onSelect={create.leave}>
                        <HugeiconsIcon icon={Sun03Icon} />
                        {t("plan.new.leave")}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </span>
            </SlotPicker>
          </div>
        )}
      </div>
      {!phone && (
        <ul className="pl-legend" aria-label={t("plan.legend.label")}>
          {LEGEND.map((k) => (
            <li key={k}>
              <span className="pl-legend-key" data-k={k} aria-hidden="true" />
              {t(`plan.legend.${k}`)}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/**
 * Listenin filtre çipleri ve araması ("/" ile odak). Telefonda çip yok (ürün sahibi): yalnız
 * panelden gelen etkin filtre tek çip olarak görünür ve ✕ ile kalkar; arama başlıktaki büyüteçle
 * açılır (`searching`), kutu boşken odağı kaybedince kapanır.
 */
export function PlanFilters({
  value,
  onChange,
  query,
  onQuery,
  phone = false,
  searching = false,
  onSearching,
}) {
  const { t } = useLocale()
  const input = useRef(null)
  const open = !phone || searching || Boolean(query)
  useEffect(() => {
    if (phone && searching) input.current?.focus()
  }, [phone, searching])
  if (phone && !open && value === "all") return null
  return (
    <div className="pl-filter-row" data-phone={phone ? "" : undefined}>
      {phone ? (
        value !== "all" && (
          <button
            type="button"
            className="pl-chip pl-chip-on"
            aria-pressed="true"
            aria-label={t("plan.filter.clear", { name: t(`plan.filter.${value}`) })}
            onClick={() => onChange("all")}
          >
            {t(`plan.filter.${value}`)}
            <HugeiconsIcon icon={Cancel01Icon} />
          </button>
        )
      ) : (
        <div className="pl-filters" role="group" aria-label={t("plan.filter.label")}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className="pl-chip"
              aria-pressed={value === f}
              onClick={() => onChange(f)}
            >
              {t(`plan.filter.${f}`)}
            </button>
          ))}
        </div>
      )}
      {open && (
        <SearchField
          value={query}
          onChange={onQuery}
          placeholder={t("plan.search.placeholder")}
          label={t("plan.search.label")}
          shortcut={!phone}
          inputRef={input}
          inputProps={phone ? { onBlur: () => !query && onSearching?.(false) } : undefined}
          className="pl-search"
        />
      )}
    </div>
  )
}
