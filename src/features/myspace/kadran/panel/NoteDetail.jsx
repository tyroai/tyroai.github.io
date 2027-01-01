import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Notun üstüne gelince açılan ayrıntı (`x.detail`: başlık ve satırlar) — ör. onay bekleyen talebin
 * belgesi, tutarı, adımı. Dokunmatikte açılmaz; aynı bilgi Aç ile Onaylarım'da.
 */
export function NoteDetail({ detail, children }) {
  if (!detail) return children
  return (
    <Tooltip delayDuration={250}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" align="start" className="kd-note-tip" data-private="">
        <b>{detail.title}</b>
        {detail.lines.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}
