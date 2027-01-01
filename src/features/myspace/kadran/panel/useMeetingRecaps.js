import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { loadMeetingInsight } from "@/hooks/useMeetingInsight"
import { INSIGHT } from "@/lib/meetingInsights"
import { recapCandidates } from "../lib/recapCandidates"
import { isAsleep, onWake } from "@/lib/sleepMode"

/**
 * Bugün biten toplantılardan Copilot özeti GERÇEKTEN olanlar (Özet'in "N toplantı özetin var"ı).
 * Sorgu toplantı özeti penceresininkiyle aynı (`useMeetingInsight` önbelleği; ≤ 3 paralel, izin
 * sessizce — pencere açmaz): lisans, transkript ya da izin yoksa liste boş kalır, cümle hiç yazılmaz.
 * Yeni biten toplantının "yok"u yarım saatte bir yeniden sorulur (özet saatler içinde gelir) —
 * YALNIZ uyanıkken (`lib/sleepMode`): dakika saati arka planda da işliyor, uykudaki uygulama (sekme
 * gizli ya da 15 dk dokunulmadı) Graph'a sormaz; uyanınca (süresi geçmişse) bir kez sorulur.
 */
export function useMeetingRecaps(model, eventOf, real) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const list = recapCandidates(model, eventOf, real)
  const key = list.map((c) => c.item.id).join("|")
  const tick = Math.floor(real / 30)
  const [found, setFound] = useState({ key: "", ids: [] })
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && setShown((n) => n + 1)
    // Uyanınca (sekmeye dönüş ya da 15 dk boşluktan sonra ilk dokunuş): `lib/sleepMode`.
    return onWake(onVisible)
  }, [])
  useEffect(() => {
    if (!key || !account || isAsleep()) return undefined
    let live = true
    Promise.all(
      list.map((c) =>
        loadMeetingInsight(instance, account, c.event).then((r) =>
          r.status === INSIGHT.ready ? c.item.id : null,
        ),
      ),
    ).then((ids) => live && setFound({ key, ids: ids.filter(Boolean) }))
    return () => {
      live = false
    }
    // Liste her çizimde yeni dizi; kimliği `key` taşıyor. `tick` yarım saatte bir: önbellek kesin
    // cevapları tekrar sormaz, yalnız yeni biten toplantının "yok"unu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, instance, account, tick, shown])
  // DEV: örnek günde (`?kadranDemo=1`) en son biten toplantının özeti var sayılır; üretimde ölü kod.
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("kadranDemo"))
    return list.slice(0, 1).map((c) => c.item)
  if (found.key !== key) return []
  return list.filter((c) => found.ids.includes(c.item.id)).map((c) => c.item)
}
