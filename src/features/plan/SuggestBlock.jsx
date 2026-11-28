import { useState } from "react"
import { ActionButton } from "@/components/common/ActionButton"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useLocale } from "@/hooks/useLocale"
import { SlotPicker } from "./SlotPicker"
import { clock, dayLong } from "./lib/planText"

/**
 * Takvimdeki TYRO önerisi: basınca hemen yazmaz, küçük bir kart açılır (Takvime ekle · Başka saat ·
 * Geç). "Başka saat" kartı kapatıp aynı kutuya yaslı saat seçiciyi açar.
 */
export function SuggestBlock({ row, start, end, height, style, busy, slot, act }) {
  const { t, locale } = useLocale()
  const s = row.suggestion
  const [open, setOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const time = `${clock(start, locale)}–${clock(end, locale)}`
  return (
    <SlotPicker
      {...slot}
      day={start}
      minutes={Math.round((end - start) / 60_000)}
      open={picking}
      onOpenChange={setPicking}
      onPick={(a, b) => act.moveSuggestion(s.task, a, b)}
    >
      <div className="pb" data-kind="suggest" style={style} data-private="">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="pb-hit"
              aria-label={`${t("plan.grid.suggest")}: ${row.title} · ${time}`}
            />
          </PopoverTrigger>
          <PopoverContent align="start" side="right" className="sb-pop">
            <p className="sb-kind">{t("plan.grid.suggest")}</p>
            <p className="sb-title" data-private="">
              {row.title || "—"}
            </p>
            <p className="sb-when">
              {dayLong(start, locale)} · {time}
            </p>
            <p className="sb-why">{t("plan.grid.suggestWhy")}</p>
            <div className="sb-acts">
              <ActionButton
                tone="prominent"
                size="inline"
                disabled={busy}
                aria-busy={busy || undefined}
                onClick={() => {
                  setOpen(false)
                  act.addSuggestion(s)
                }}
              >
                {t("plan.suggest.add")}
              </ActionButton>
              <ActionButton
                size="inline"
                onClick={() => {
                  setOpen(false)
                  requestAnimationFrame(() => setPicking(true))
                }}
              >
                {t("plan.suggest.other")}
              </ActionButton>
              <ActionButton
                tone="plain"
                size="inline"
                onClick={() => {
                  setOpen(false)
                  act.skipSuggestion(s)
                }}
              >
                {t("plan.suggest.skip")}
              </ActionButton>
            </div>
          </PopoverContent>
        </Popover>
        <span className="pb-title">{row.title || "—"}</span>
        {height >= 40 && <span className="pb-sub">{time}</span>}
      </div>
    </SlotPicker>
  )
}
