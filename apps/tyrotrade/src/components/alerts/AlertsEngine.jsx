import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { isMsalConfigured } from "@/lib/msal"
import { isFixedCostsPath } from "@/lib/fixedCostsLink"
import { ALERTS, ruleEnabled } from "@/lib/alertsPolicy"
import {
  ownerHash,
  readAlertSnapshot,
  writeAlertSnapshot,
  snapshotIsStale,
  clearAlertsRanFlag,
  hasAlertsRunThisLoad,
  markAlertsRunThisLoad,
} from "@/lib/alertsStore"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  UYARI MOTORU — arka planda koşar, HİÇBİR ŞEY ÇİZMEZ
 * ═══════════════════════════════════════════════════════════════════════
 *
 * `DashboardLayout`ta mount edilir (sayfada değil — kullanıcı nereye
 * düşerse düşsün çalışsın diye; `FreightAutoRefresh` ile aynı gerekçe) ve
 * kapıları SIRAYLA denetler. Her kapı bir istek tasarrufudur:
 *
 *  1. Özellik açık mı (`ALERTS.enabled`)
 *  2. Oturum var mı — girişsiz oturumda hiç deneme
 *  3. `canOpenRoute(access, "fixed-costs")` → **açamayan hiç istek atmaz**.
 *     Sayfanın engellediği satırların özetini bildirimde göstermek, kapıyı
 *     bilgi düzeyinde delmek olurdu.
 *  4. Sekme başına bir kez — bayrak İSTEKTEN ÖNCE yazılır ki StrictMode'un
 *     çift mount'u iki tarama başlatmasın (`FreightAutoRefresh`in kuralı).
 *  5. Özet 6 saatten tazeyse ve AYNI aya aitse atla.
 *
 * ⚠️ **BOŞTA ÇALIŞIR, GİRİŞLE YARIŞMAZ.** Girişte ağ zaten kalabalık:
 * freight aynası yenileniyor ve sohbet ısınıyor (medyan 16,5 sn).
 * `requestIdleCallback` tek başına milisaniyelerde ateşliyor — darboğaz CPU
 * değil AĞ. Bu yüzden her iki dalda da bir miktar beklenir.
 *
 * ⚠️ **GECİKME 5.000 → 1.500 ms** (2026-09-10, istek üzerine). Beş saniye
 * SONUCUN BEDELSİZ OLDUĞU dünyada seçilmişti: pencere sonucu bir sonraki
 * açılışa bırakıyordu, yani kimse beklemiyordu. Pencere artık sonucu o
 * oturumda gösterdiği için o saniyeler DOĞRUDAN kullanıcının ekrana bakıp
 * beklediği süreye ekleniyor.
 *
 * ⚠️ Kazanç ÖLÇÜLMEDİ ve garanti değil: sorgular erken başlayınca freight
 * yenilemesiyle aynı anda ağa giriyorlar ve tarayıcının kaynak başına
 * eşzamanlı bağlantı tavanında sıraya girebilirler. Bu yüzden aynı turda
 * `AlertsResult.timings` eklendi — bir sonraki karar tahminle değil
 * ölçümle verilsin.
 */
const IDLE_DELAY_MS = 1500

export function AlertsEngine() {
  const access = useAccess()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  // Sabit Giderler açıkken tarama bekler: aynı F&O sorgusu sayfayla yarışıp açılışı uzatıyordu.
  const onFixedCosts = isFixedCostsPath(useLocation().pathname)

  useEffect(() => {
    if (!ALERTS.enabled) return undefined
    if (!ruleEnabled("fixed-costs-overspend")) return undefined
    if (isMsalConfigured && !identity) return undefined
    if (!canOpenRoute(access, "fixed-costs")) return undefined
    if (onFixedCosts) return undefined

    const owner = ownerHash(identity)
    let cancelled = false
    // ⚠️ Tur ÖZET YAZARAK bitti mi? Bitmediyse bayrak silinir, yoksa bu
    // sekme kalıcı olarak ölür (bkz. `clearAlertsRanFlag`).
    let wrote = false

    const snap = readAlertSnapshot(owner)
    const nowMs = Date.now()

    // ⚠️ **BAYRAK TEK BAŞINA YETMEZ — ÖZETLE BİRLİKTE OKUNUR.** "Bu sekmede
    // koştum" bilgisi yalnızca ORTADA BİR ÖZET VARSA anlamlıdır. Yarıda
    // kalmış bir turdan sonra bayrak yazılı ama özet yoktu ve sekme kalıcı
    // olarak ölüyordu (sahada ölçüldü: üç girişte de uyarı çıkmadı,
    // Bildirimler "ilk hesap birazdan" diyordu). İki koşulu birlikte
    // sormak, eski sürümün bıraktığı bayrağı da kendiliğinden iyileştirir.
    if (hasAlertsRunThisLoad() && snap) return undefined

    // ⚠️ Tarama kapısı `rescanAfterMs` (0 = her sekmede yeniden hesapla),
    // `staleAfterMs` DEĞİL — o yalnız sayfanın "bayat" nitelemesi. İkisi
    // aynı sayıyken zil, yanındaki tablodan 6 saat eski kalabiliyordu
    // (2026-09-18, sahada ölçüldü). Bkz. alertsPolicy.
    if (snap && !snapshotIsStale(snap, ALERTS.rescanAfterMs, nowMs))
      return undefined

    // ⚠️ Bayrak İSTEKTEN ÖNCE (StrictMode'un çift mount'u tek tarama).
    markAlertsRunThisLoad()

    const run = async () => {
      try {
        const { evaluateOverspend } = await import("@/freight/lib/alerts/fixedCostsOverspend")
        const result = await evaluateOverspend(access, new Date())
        if (cancelled) return
        writeAlertSnapshot({
          owner,
          at: new Date().toISOString(),
          period: result.period,
          status: result.status,
          budgetMissing: result.budgetMissing ?? false,
          errorKind: result.errorKind,
          errorMessage: result.errorMessage,
          items: result.items,
        })
        wrote = true
        // ⚠️ EKRANA DEĞİL KONSOLA: bu bir teşhis aracı, kullanıcının
        // izlemesi gereken bir durum değil (`getWarmTimings` ile aynı
        // karar). Hangi turun baskın olduğu buradan okunur.
        if (result.timings) console.info("[alerts] süreler:", result.timings)
      } catch (err) {
        // Uyarı bir HİZMETTİR, bir özellik değil: düştüğünde kullanıcıya
        // "uyarıların alınamadı" demek, hiç istemediği bir konuda ikinci
        // bir uyarı olurdu. Teşhis konsolda.
        console.debug("[alerts] değerlendirme düştü:", err)
      } finally {
        if (!wrote) clearAlertsRanFlag()
      }
    }

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setTimeout(run, IDLE_DELAY_MS), { timeout: 8000 })
      : window.setTimeout(run, IDLE_DELAY_MS)

    return () => {
      cancelled = true
      // Tur bitmeden sökülüyoruz (çıkış, yenileme, StrictMode): bayrağı
      // bırakmak sonraki yüklemeyi de engellerdi.
      if (!wrote) clearAlertsRanFlag()
      if (window.requestIdleCallback && window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [access, identity, onFixedCosts])

  return null
}
