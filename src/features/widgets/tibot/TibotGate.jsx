import { lazy, Suspense } from "react"
import { PAID_COOLDOWN_MS, useCardRefresh } from "@/components/common/cardRefresh/cardRefresh"

// Ticket widget'ları yalnız kitledekilere: her kart, veri katmanı ve pencere kendi parçasında iner.
const PARTS = {
  "tibot-summary": lazy(() => import("./TibotNextWidget")),
  "tibot-rhythm": lazy(() => import("./TibotRunwayWidget")),
  "tibot-intro": lazy(() => import("./TibotPaceWidget")),
  "tibot-rings": lazy(() => import("./TibotRingsWidget")),
}

/**
 * Ticket widget'larının tembel kapısı: `tibot-rings` (Ticket Talepler · Halka), `tibot-summary` (Sıra sende),
 * `tibot-rhythm` (Pist), `tibot-intro` (Tempo). Kimlikler eski adlarıyla: kayıtlı düzenler korunur.
 */
export function TibotGate({ id = "tibot-rings", className, ...rest }) {
  // ••• › Yenile: Ticket listesi ve yıl sayıları akıştan (Power Automate). Art arda basış bekletilir;
  // API modülü tembel kalsın diye çağrı anında iner.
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
