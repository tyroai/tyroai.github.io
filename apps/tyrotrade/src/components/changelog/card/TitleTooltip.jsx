import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function TitleTooltip({ label, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {
}
      <TooltipContent side="top" align="start" sideOffset={6} className="max-w-[16.25rem] text-pretty">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
