import { createElement, Suspense } from "react"
import { widgetSlot } from "@/lib/widgetSlots"

export function KadranGate({ env, className }) {
  const card = widgetSlot("tyro-kadran")
  const fallback = <div className="kd-card-pending ms-surface h-full rounded-[1.75rem]" />
  return (
    <div className={className} style={{ display: "flex", flexDirection: "column" }}>
      {card ? <Suspense fallback={fallback}>{createElement(card, { env })}</Suspense> : fallback}
    </div>
  )
}
