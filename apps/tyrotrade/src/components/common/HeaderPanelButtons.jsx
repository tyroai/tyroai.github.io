import { forwardRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import CloudServerIcon from "@hugeicons/core-free-icons/CloudServerIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { Button } from "@/components/ui/button"
import { Mail01Icon as AnimatedMailIcon } from "@/components/ui/mail-01"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useAnimatedIcon } from "@/hooks/useAnimatedIcon"
import { cn } from "@/lib/utils"

/**
 * Header'daki posta ve dosya düğmeleri — panelin VARSAYILAN tetikleyicisi. Panel çentikten
 * açılırken (`trigger` prop'u) bunlar çizilmez. `forwardRef` ŞART: `PopoverTrigger asChild`
 * ref'i, `onClick`i ve `data-state`i buradan düğmeye geçirir.
 */
export const MailHeaderButton = forwardRef(function MailHeaderButton(
  { label, unread = 0, ...props },
  ref,
) {
  // Zarf, DÜĞMENİN üstüne gelince oynar; boyut düğmedeki `[&_svg]:!size-5`ten gelir.
  const { icon, hoverProps } = useAnimatedIcon({ icon: Mail01Icon, animatedIcon: AnimatedMailIcon })
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          {...hoverProps}
          {...props}
          className="relative size-9 rounded-xl [&_svg]:!size-5"
        >
          {icon}
          {/* --badge, marka token'ı değil: rozet bilinçli olarak paletten bağımsız (index.css). */}
          {unread > 0 && (
            <span className="absolute top-0.5 right-0.5 grid h-[0.9375rem] min-w-[0.9375rem] place-items-center rounded-full bg-badge px-1 text-[0.5625rem] font-bold leading-none text-badge-foreground ring-2 ring-background">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
})

export const FilesHeaderButton = forwardRef(function FilesHeaderButton(
  { label, className, ...props },
  ref,
) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          {...props}
          // Posta düğmesiyle aynı sınıflar; ikon boyutu buradaki `[&_svg]:!size-5`ten.
          className={cn("size-9 rounded-xl [&_svg]:!size-5", className)}
        >
          <HugeiconsIcon icon={CloudServerIcon} />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
})
