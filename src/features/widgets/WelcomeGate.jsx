import { createElement, Suspense } from "react"
import { widgetSlot } from "@/lib/widgetSlots"
import { useBrief } from "@/hooks/useBrief"
import { useBriefTips } from "./useBriefTips"

export function WelcomeGate({ ctx, className, ...rest }) {
  const brief = useBrief(ctx)
  const briefTips = useBriefTips(brief.tipData)
  const card = widgetSlot("tyro-welcome")
  const fallback = <div className="ms-surface h-full min-h-[13rem] rounded-[1.75rem]" />
  return (
    <div className={className} style={{ display: "flex", flexDirection: "column" }}>
      {card ? (
        <Suspense fallback={fallback}>
          {createElement(card, { ctx, brief, briefTips, ...rest })}
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  )
}
