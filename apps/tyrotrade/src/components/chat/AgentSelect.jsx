import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { IconOrLogo } from "@/components/common/IconOrLogo"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"

export function AgentSelect({ value, onChange }) {
  const { t } = useLocale()
  const { agents, getAgent } = useConfig()
  const current = getAgent(value)

  return (
    <DropdownMenu>
      {/* Nested Tooltip + DropdownMenu — both wrap the same Button via
          asChild. Radix's focus management hides the tooltip the moment
          the menu opens, so they don't double-render. */}
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              aria-label={current?.name}
              // Çerçevesiz hap (tyroAI ile aynı): "+" menüsü ek, referans ve laboratuvarı topladığı için
              // satırda yer açıldı; ad telefonda da görünür, uzun ad 7,5rem'de kısalır.
              className="h-9 min-w-0 gap-1 rounded-full px-2.5 text-[0.8125rem] font-medium text-muted-foreground shadow-none hover:bg-muted data-[state=open]:bg-muted @max-3xl/chat:h-8"
            >
              <span className="grid size-4 shrink-0 place-items-center overflow-hidden rounded-sm">
                <IconOrLogo iconName={current?.iconName} logo={current?.logo} className="size-4" />
              </span>
              <span className="max-w-[11.25rem] truncate max-sm:max-w-[7.5rem]">{current?.name}</span>
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                // Chevron KALIR: adı gizlenmiş bir ikon, tek başına
                // "bu bir seçici" demiyor — dokunmatikte tahmin ettirmek
                // pahalı. 12px'lik bir ok, adın yerini tutmadan açılırlığı
                // söyleyen en ucuz işaret.
                className="size-3 shrink-0 text-muted-foreground/70 sm:size-3.5"
              />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          {t("chat.tooltip.agent")}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        align="start"
        side="top"
        sideOffset={8}
        className="w-[min(280px,calc(100vw-2rem))] sm:w-56"
      >
        {agents.map((agent) => (
          <DropdownMenuItem
            key={agent.id}
            onClick={() => onChange?.(agent.id)}
            className="flex items-center gap-2"
          >
            <span className="grid size-4 shrink-0 place-items-center overflow-hidden rounded-sm text-brand-deep">
              <IconOrLogo
                iconName={agent.iconName}
                logo={agent.logo}
                className="size-4"
              />
            </span>
            <span className="flex-1">{agent.name}</span>
            {value === agent.id && (
              <HugeiconsIcon icon={Tick01Icon} className="size-3.5 text-brand-via" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
