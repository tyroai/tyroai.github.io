import { Kbd } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Simge düğmesinin ipucu: düğmenin adı ve varsa kısayol tuşu. Tarayıcının `title` balonu yerine
 * (geç açılır, yanındaki düğmenin üstüne biner, kısayol gösteremez). Başka bir tetiğin (açılır kart,
 * menü) içine `asChild` ile girebilir: gelen özellikler düğmeye geçer. Dokunmatikte açılmaz.
 */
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
