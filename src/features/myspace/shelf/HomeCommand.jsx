import { useRef, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"
import { useVisualViewport } from "@/hooks/useVisualViewport"
import "@/lib/i18n/homeLayout"
import { DockAsk } from "./DockAsk"
import "./homeCommand.css"

export function HomeCommand({ briefCta, onNewChat, onCommand, editing = false }) {
  const { t } = useLocale()
  const mobile = useIsMobile()
  const ref = useRef(null)
  const [focused, setFocused] = useState(false)
  const { keyboardUp, keyboardOffset } = useVisualViewport()
  const lift = mobile && focused && keyboardUp ? keyboardOffset : 0
  if (editing) return null
  return (
    <div className="hcd-wrap">
      <section
        ref={ref}
        data-widget="ask"
        data-tour="ask"
        aria-label={t("widgets.ask.title")}
        className="hcd @container/hcd"
        style={lift ? { transform: `translateY(${-lift}px)` } : undefined}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
        }}
      >
        <DockAsk
          briefCta={briefCta}
          onNewChat={onNewChat}
          onCommand={onCommand}
          placeholder={t(mobile ? "homeLayout.shelf.commandShort" : "homeLayout.shelf.command")}
        />
      </section>
    </div>
  )
}
