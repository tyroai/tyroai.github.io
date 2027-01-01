import { fetchRecordHistory } from "../../lib/recordHistory"
import { HistoryList } from "../../history/HistoryList"
import { createSessionCache } from "@/lib/sessionCache"
import { useRecordRead } from "../useRecordRead"

// Kayıt → geçmiş (adlar ve yorumlar): yalnız bellekte, çıkışta düşer.
const cache = createSessionCache({ name: "recordHistory", ttlMs: 2 * 60_000 })

/** Kaydın iş akışı geçmişi; akışı olmayan (ya da başkasının) kayıtta bölüm çizilmez. */
export function RecordHistory({ record }) {
  const history = useRecordRead(cache, fetchRecordHistory, record.kind, record.id)
  if (history.status === "ready" && history.rows.length === 0) return null
  return <HistoryList history={history} />
}
