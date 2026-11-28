import { useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EventSidePreview } from "../../EventSidePreview"
import { hhmm } from "../lib/dayModel"
import { rowAction } from "./rowAction"

/**
 * Akışın satırı: saat (başlangıç, altında bitiş) · türün düğümü · iş ve ikinci satır · tek eylem.
 * Üstüne gelince kadranda o iş öne çıkar. TYRO kaydı da aynı satırla (`at`). Takvim kaydında
 * (toplantı, odak) satır uygulamanın toplantı önizlemesini açar (`EventSidePreview`: katılımcılar,
 * konum, gövde, Katıl): üstünde durunca ya da adına basınca; telefonda önizleme yok.
 * `startOnly` (Özet'in Sıradaki'si): yalnız başlangıç saati; aralık önizlemede ya da ipucunda.
 */
export function FlowRow({
  item: x,
  now,
  real = now,
  actions,
  onHighlight,
  event = null,
  picked = false,
  past = false,
  leaving = false,
  startOnly = false,
}) {
  const { t } = useLocale()
  const mobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const tyro = "at" in x
  const start = tyro ? x.at : x.start
  const end = !tyro && x.end !== x.start ? x.end : null
  const kind = tyro ? "tyro" : x.prop ? "prop" : x.invite ? "invite" : x.kind
  const row = (wrap, hover) => (
    <li
      {...hover}
      className="kd-row"
      data-kind={kind}
      data-id={x.id}
      data-picked={picked ? "" : undefined}
      data-past={past ? "" : undefined}
      data-done={x.kind === "task" && x.done ? "" : undefined}
      data-leaving={leaving ? "" : undefined}
      onPointerEnter={(e) => {
        hover?.onPointerEnter?.(e)
        onHighlight([x.id])
      }}
      onPointerLeave={(e) => {
        hover?.onPointerLeave?.(e)
        onHighlight(null)
      }}
    >
      <span className="kd-tm num">
        {hhmm(start)}
        {end != null && !startOnly && <span>{hhmm(end)}</span>}
      </span>
      <span className="kd-node" aria-hidden="true" />
      <span className="kd-main">
        {wrap ? (
          wrap(
            <button type="button" className="kd-main-b" aria-haspopup="dialog">
              <b data-private="">{x.title}</b>
            </button>,
          )
        ) : (
          <b data-private="">{x.title}</b>
        )}
        {x.meta && (
          <span>
            {/* Biten davet "yanıt bekliyor" demez. */}
            {x.invite && x.end <= real ? t("kadran.meta.inviteMissed") : x.meta}
          </span>
        )}
      </span>
      <span className="kd-row-act">{rowAction(x, real, actions, t, past)}</span>
    </li>
  )
  if (!event || mobile) {
    // Takvim önizlemesi olmayan satırda (odak önerisi) gizlenen aralık ipucunda.
    if (!startOnly || end == null || mobile) return row(null, null)
    return (
      <Tooltip>
        <TooltipTrigger asChild>{row(null, null)}</TooltipTrigger>
        <TooltipContent side="top" align="start">
          <span className="num">
            {hhmm(start)}–{hhmm(end)}
          </span>
        </TooltipContent>
      </Tooltip>
    )
  }
  return (
    <EventSidePreview event={event} open={open} onOpenChange={setOpen} mobile={false}>
      {(wrap, hover) => row(wrap, hover)}
    </EventSidePreview>
  )
}
