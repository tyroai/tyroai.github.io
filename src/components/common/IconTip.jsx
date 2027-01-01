import { Kbd } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function IconTip({ label, keys, side = "bottom", children, ...trigger }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild {...trigger}>
        {children}
      </TooltipTrigger>
      <TooltipContent side={side} sideOffset={6}>
        {label}
        {keys?.map((k) => (
          <Kbd key={k}>{k}</Kbd>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}
