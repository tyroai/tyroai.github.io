import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useLocale } from "@/hooks/useLocale"

export function Term({ id, children }) {
  const { t } = useLocale()
  const text = t(`cbot.term.${id}`, "")
  if (!text) return <>{children}</>
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="cbot-term" tabIndex={0}>
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-64 text-pretty">
        {text}
      </TooltipContent>
    </Tooltip>
  )
}
