import { createElement, Suspense } from "react"
import { widgetSlot } from "@/lib/widgetSlots"

/**
 * Kadran kartının panodaki kapısı: kartın kendisi Anasayfa'nın özelliğinde (`myspace/kadran`),
 * kabuk onu yuvaya kaydeder (`lib/widgetSlots`); veriler sayfanın (`env`: takvim, görevler, hava,
 * sohbet). Kart inene dek aynı boyda boş cam yüzey: sıra zıplamaz.
 */
export function KadranGate({ env, className }) {
  const card = widgetSlot("tyro-kadran")
  const fallback = <div className="kd-card-pending ms-surface h-full rounded-[1.75rem]" />
  return (
    <div className={className} style={{ display: "flex", flexDirection: "column" }}>
      {card ? <Suspense fallback={fallback}>{createElement(card, { env })}</Suspense> : fallback}
    </div>
  )
}
