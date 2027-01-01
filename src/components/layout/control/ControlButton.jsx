import { HugeiconsIcon } from "@hugeicons/react"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import ViewOffSlashIcon from "@hugeicons/core-free-icons/ViewOffSlashIcon"
import VoiceIcon from "@hugeicons/core-free-icons/VoiceIcon"
import { useSyncExternalStore } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useFocusMode } from "@/lib/focusMode"
import { usePresentMode } from "@/lib/presentMode"
import { cn } from "@/lib/utils"
import { readLiveListening, subscribeLive } from "@/components/layout/live-translate/liveIntent"
import { ControlGlyph } from "./ControlGlyph"

const BTN =
  "relative inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-xl px-1.5 text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 aria-expanded:bg-accent pointer-coarse:after:absolute pointer-coarse:after:-inset-1"

const notListening = () => false

export function ControlButton({ ref, className, live, ...rest }) {
  const { t } = useLocale()
  const focus = useFocusMode().until != null
  const present = usePresentMode()
  const listening = useSyncExternalStore(subscribeLive, readLiveListening, notListening)
  const label = [
    t("control.title"),
    focus && t("control.onFocus"),
    present && t("control.onPresent"),
    listening && t("liveTranslate.openListening"),
  ]
    .filter(Boolean)
    .join(", ")
  return (
    <button ref={ref} type="button" data-tour="control" className={cn(BTN, className)} {...rest}>
      { }
      <span className="sr-only">{label}</span>
      {live}
      {focus && (
        <HugeiconsIcon
          icon={Moon02Icon}
          strokeWidth={1.8}
          aria-hidden="true"
          className="size-4 text-brand"
        />
      )}
      {listening && (
        <HugeiconsIcon
          icon={VoiceIcon}
          strokeWidth={1.8}
          aria-hidden="true"
          className="size-4 text-destructive"
        />
      )}
      {present && (
        <HugeiconsIcon
          icon={ViewOffSlashIcon}
          strokeWidth={1.8}
          aria-hidden="true"
          className="size-4 text-brand"
        />
      )}
      <ControlGlyph className="size-5" />
    </button>
  )
}
