import { Freshness } from "@/cbot/components/Freshness"
import { CardFoot } from "@/cbot/ui"

/** Kart altlığı: güncellik satırı + kısa dipnotlar; uzun açıklamalar (`more`) açılırda. */
export function CardFooter({ data, fetchedAt, notes, more }) {
  return (
    <CardFoot
      meta={<Freshness period={data.period} releasedAt={data.releasedAt} fetchedAt={fetchedAt} />}
      notes={notes}
      more={more}
    />
  )
}
