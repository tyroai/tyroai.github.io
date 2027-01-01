import { useEffect, useState } from "react"

/**
 * İlk taslak okuması bitti mi? ERP gönderilmemiş izni listede "Onayda" verir; taslak bilgisi
 * gelmeden liste çizilirse satır bir an "İncelemede" görünüp "Gönderilmedi"ye döner. Sayfa bu
 * sürede iskelette kalır; okuma uzarsa (`ms`) beklemez, liste ERP'nin dediğiyle açılır.
 */
export function useDraftsSettled(v2, ms = 4000) {
  const loading = v2?.drafts?.status === "loading"
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!loading) return undefined
    const id = setTimeout(() => setLate(true), ms)
    return () => clearTimeout(id)
  }, [loading, ms])
  return !loading || late
}
