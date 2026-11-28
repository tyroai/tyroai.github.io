import { useRef, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { SidePreview } from "../preview/SidePreview"

/**
 * Alt çubuğun kabı ve ayrıntısı (ürün sahibi: üstüne gelince detay çıksın): takvim kaydında
 * (toplantı, odak) farede kısa bir an durunca uygulamanın toplantı önizlemesi açılır — çubuğun
 * üstünde, sığmazsa yanında (`SidePreview`: katılımcılar, konum, gövde, Katıl). Öteki işlerde
 * (görev, TYRO önerisi) adın üstünde ipucu: tam ad ve ikinci satır (çubukta ad kesilebiliyor).
 * Önizleme yalnız yazının (ad, saat, simge) üstünde durunca: düğmelerin (Katıl, Özet, ×, sayfa
 * okları) üstündeyken sayaç başlamaz, yazıya dönünce yeniden başlar. Telefonda önizleme yok.
 */
export function PillShell({ x, eventOf, className = "kd-next", children, ...rest }) {
  const mobile = useIsMobile()
  const [open, setOpen] = useState(false)
  const event = x && !("at" in x) ? (eventOf?.(x) ?? null) : null
  const armed = useRef(false)
  // Düğmeyi ayıran üstüne gelme: SidePreview'un bekleme sayacı yalnız yazı alanında kurulur.
  const textOnly = (hover) =>
    hover && {
      onPointerMove: (e) => {
        if (e.target.closest("button, a")) {
          if (armed.current) hover.onPointerLeave(e)
          armed.current = false
        } else if (!armed.current) {
          armed.current = true
          hover.onPointerEnter(e)
        }
      },
      onPointerLeave: (e) => {
        armed.current = false
        hover.onPointerLeave(e)
      },
    }
  if (event && !mobile)
    return (
      <SidePreview
        kind="event"
        item={event}
        open={open}
        onOpenChange={setOpen}
        mobile={false}
        sides={["top", "right", "left"]}
      >
        {(_wrap, hover) => (
          <div className={className} {...rest} {...textOnly(hover)}>
            {children}
          </div>
        )}
      </SidePreview>
    )
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  )
}

/** Adın ipucu (takvim kaydı olmayan iş): tam ad ve ikinci satır. */
export function PillName({ x, children }) {
  const mobile = useIsMobile()
  if (mobile || !x) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-[22rem] text-[0.75rem]">
        <span className="block font-semibold">{x.title}</span>
        {x.meta && <span className="block opacity-80">{x.meta}</span>}
      </TooltipContent>
    </Tooltip>
  )
}
