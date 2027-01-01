import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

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
