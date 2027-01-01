import { lazy, Suspense } from "react"
import { PAID_COOLDOWN_MS, useCardRefresh } from "@/components/common/cardRefresh/cardRefresh"

const PARTS = {
  "tibot-summary": lazy(() => import("./TibotNextWidget")),
  "tibot-rhythm": lazy(() => import("./TibotRunwayWidget")),
  "tibot-intro": lazy(() => import("./TibotPaceWidget")),
  "tibot-rings": lazy(() => import("./TibotRingsWidget")),
}

export function TibotGate({ id = "tibot-rings", className, ...rest }) {
  useCardRefresh(() => import("@/lib/tibot/tibotApi").then((m) => m.refreshTickets()), {
    cooldownMs: PAID_COOLDOWN_MS,
  })
  const Part = PARTS[id] ?? PARTS["tibot-rings"]
  return (
    <Suspense fallback={<div className={className} />}>
      <Part className={className} {...rest} />
    </Suspense>
  )
}
