import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function TileTip({ hint, title, children }) {
  if (!hint) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      { }
      <TooltipContent className="flex-col items-start gap-0.5">
        {title && <span className="font-semibold">{title}</span>}
        <span>{hint}</span>
      </TooltipContent>
    </Tooltip>
  )
}
