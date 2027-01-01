import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { presenceState } from "@/hooks/usePresence"
import { graphPost, STATUS } from "@/lib/graph"
import { isAsleep, onWake } from "@/lib/sleepMode"

const REFRESH_MS = 120_000
// Hata sürdükçe bekleme uzar (2 → 4 → 8 → en çok 15 dk): servis düşükken dakikada bir sorulmasın.
const MAX_BACKOFF_MS = 15 * 60_000
const MAX_IDS = 100
// İzin yoksa (yönetici onayı) oturumda bir daha sorulmaz.
let denied = false

/**
 * Listede görünen kişilerin canlı durumu TEK istekle (`getPresencesByUserId`, kimliklerle — tek
 * tek adresle sormak hem yavaş hem adres UPN'den farklıysa boş). Yazarken her tuşta istek
 * gitmesin diye kısa bekleme; liste açık ve sekme görünürken iki dakikada bir tazelenir, sekme arka
 * plandayken ya da 15 dk dokunulmadıysa durur, uyanınca bayatsa hemen sorar. Kimlik → durum.
 */
export function usePresenceBatch(people) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = [...new Set((people ?? []).map((p) => p?.id).filter(Boolean))]
    .slice(0, MAX_IDS)
    .sort()
    .join(",")
  const [states, setStates] = useState(() => new Map())

  useEffect(() => {
    if (!key || !account || denied) return undefined
    let live = true
    let timer
    let wait = REFRESH_MS
    let lastAt = 0
    const schedule = (ms) => {
      clearTimeout(timer)
      timer = setTimeout(run, ms)
    }
    const run = async () => {
      // Uykuda (sekme gizli ya da 15 dk dokunulmadı) yoklama durur; uyanınca `onWake` sürdürür.
      if (isAsleep()) return
      lastAt = Date.now()
      const res = await graphPost(instance, account, {
        path: "/communications/getPresencesByUserId",
        scopes: ["Presence.Read.All"],
        body: { ids: key.split(",") },
      })
      if (!live) return
      if (res.status === STATUS.denied) {
        denied = true
        return
      }
      if (res.status === STATUS.ready) {
        wait = REFRESH_MS
        setStates((prev) => {
          const next = new Map(prev)
          for (const x of res.data?.value ?? []) next.set(x.id, presenceState(x.availability))
          return next
        })
      } else wait = Math.min(wait * 2, MAX_BACKOFF_MS)
      schedule(wait)
    }
    const onVisible = () => {
      if (!live) return
      const due = wait - (Date.now() - lastAt)
      schedule(Math.max(due, 350))
    }
    schedule(350)
    const offWake = onWake(onVisible)
    return () => {
      live = false
      clearTimeout(timer)
      offWake()
    }
  }, [key, instance, account])

  return states
}
