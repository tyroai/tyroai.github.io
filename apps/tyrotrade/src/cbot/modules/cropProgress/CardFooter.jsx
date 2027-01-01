import { Freshness } from "@/cbot/components/Freshness"
import { CardFoot } from "@/cbot/ui"

export function CardFooter({ data, fetchedAt, week, notes, more }) {
  const period = week ? week.period : data.period
  const releasedAt = week ? week.released : data.releasedAt
  return <CardFoot meta={<Freshness period={period} releasedAt={releasedAt} fetchedAt={fetchedAt} />} notes={notes} more={more} />
}
