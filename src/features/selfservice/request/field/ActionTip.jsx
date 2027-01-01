import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function ActionTip({ label, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="text-[0.75rem]">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
