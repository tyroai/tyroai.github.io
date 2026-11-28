// ════════════════════════════════════════════════════════════════════════════
// Home Dashboard Snapshot
// ────────────────────────────────────────────────────────────────────────────
// Satış Tahmini sayfasında "Hesapla" çalıştığında forecast sonucundan compact
// bir snapshot localStorage'a yazılır. Anasayfa bu snapshot'u okuyup executive
// dashboard'ı doldurur. Tek bir snapshot tutulur (son hesaplama).
// ════════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react'
import { evictFcstForSpace } from './fcstCache.js'
import { FORECAST_MODELS } from './forecastModels.js'

export const HOME_SNAPSHOT_KEY = 'tyroforecast_home_snapshot_v1'

// Snapshot şeması sürümü.
// v2: metrik devrimi. Önceki sürüm ham MAPE taşıyordu; anasayfa doğruluğu
//     "100 − MAPE" ile hesapladığı için aralıklı serilerde MAPE binlerce çıkıp
//     doğruluk %0'a çakılıyordu. Artık modelin SEÇİLDİĞİ ölçüt (bestModelError
//     + metricKey/metricLabel) ve yanında wape/mase/horizonWape/bias taşınıyor.
//     Eski snapshot'lar okunmaz — yanlış sayı göstermek boş ekrandan kötüdür.
// v3: Top Müşteriler'den belge carileri (B ile başlayan) ve TGFZ şirketi
//     çıkarıldı. Snapshot topCustomers/allCustomers'ı hazır tuttuğu için eski
//     kayıt bump olmadan anasayfada onları göstermeye devam ederdi.
// v4: GRUP İÇİ cariler de çıkarıldı (D365 müşteri grubu sonu 'GI') — grup
//     şirketlerine yapılan satış gerçek pazar talebi değil.
// v5: grup içi satış tahminin kendisinden düşüldü — snapshot'taki tüm miktarlar,
//     doğruluk metrikleri ve Top listeleri yeni evrene göre yeniden hesaplanmalı.
export const HOME_SNAPSHOT_VERSION = 5

// ────────────────────────────────────────────────────────────────────────────
// Build snapshot — runForecast'tan toplanan ham veriyi compact format'a indir
// ────────────────────────────────────────────────────────────────────────────
export function buildHomeSnapshot({
  result,           // setFcstResult'a verilen tam obje
  uniqueProducts,
  uniqueCustomers,
  uniqueCompanies,
}) {
  if (!result || !result.profile) return null

  const profile = result.profile
  const fit = result.fitQty
  const bestId = fit?.bestId
  const best = bestId ? fit.results?.find((r) => r.id === bestId) : null
  // GÖSTERİLEN hata, modelin SEÇİLDİĞİ ölçütle aynı olmalı:
  //   aralıklı seri  → horizonWape (dönem toplamı sapması)
  //   diğer          → wape (aylık sapma)
  // Ham MAPE hiçbir durumda kullanılmıyor — sıfır satışlı aylarda patlıyor.
  const metricKey = fit?.metricKey || 'mase'
  const errOf = (r) => (metricKey === 'horizonWape'
    ? (r?.horizonWape ?? r?.wape ?? null)
    : (r?.wape ?? r?.horizonWape ?? null))
  const bestError = errOf(best)

  // Forecast aylık dizisi (en fazla 12 ay)
  const fcPoint = best?.forecast?.point || []
  const fcLow = best?.forecast?.lower || []
  const fcUp = best?.forecast?.upper || []

  // Tahmin aylarının key'leri. Tahmin içinde bulunulan aydan SONRA başlıyor
  // (result.forecastStartKey); eski sonuçlarda son geçmiş ay + 1.
  const histKeys = result.series?.keys || []
  const lastHistKey = histKeys[histKeys.length - 1] || ''
  const forecastMonths = []
  if ((result.forecastStartKey || lastHistKey) && fcPoint.length > 0) {
    let cur = result.forecastStartKey ? addMonths(result.forecastStartKey, -1) : lastHistKey
    for (let i = 0; i < fcPoint.length; i++) {
      cur = addMonths(cur, 1)
      forecastMonths.push({
        key: cur,
        qty: fcPoint[i],
        lower: fcLow[i] ?? null,
        upper: fcUp[i] ?? null,
      })
    }
  }
  const forecastTotal = fcPoint.reduce((s, v) => s + (v || 0), 0)

  // Tüm modellerin compact dizisi — Anasayfa chart'ında dropdown seçimi için.
  // Etiketler FORECAST_MODELS'ten geliyor: elle tutulan liste yeni modeller
  // (crostonSba, ens) eklendiğinde geride kalıyordu ve dropdown'da ham id
  // görünüyordu.
  const labelOf = (id) => FORECAST_MODELS.find((m) => m.id === id)?.label || id
  // Sıra motorun sıralamasıyla AYNI (fit.ranked) — ekran kendi ölçütünü
  // yeniden hesaplamasın, Satış Tahmini ile aynı sırayı göstersin.
  const rankPos = new Map((fit?.ranked || []).map((id, i) => [id, i]))
  const models = (fit?.results || [])
    .map((r) => ({
      id: r.id,
      label: labelOf(r.id),
      // error: sıralamanın dayandığı yüzdesel ölçüt (dropdown rozeti bunu gösterir)
      error: errOf(r),
      wape: r.wape ?? null,
      mase: r.mase ?? null,
      horizonWape: r.horizonWape ?? null,
      bias: r.bias ?? null,
      skipped: !!r.skipped,
      degenerate: !!r.degenerate,
      point: r.forecast?.point ?? [],
      lower: r.forecast?.lower ?? [],
      upper: r.forecast?.upper ?? [],
    }))
    .sort((a, b) => {
      if (a.skipped !== b.skipped) return a.skipped ? 1 : -1
      const ai = rankPos.has(a.id) ? rankPos.get(a.id) : Infinity
      const bi = rankPos.has(b.id) ? rankPos.get(b.id) : Infinity
      return ai - bi
    })

  return {
    version: HOME_SNAPSHOT_VERSION,
    fetchedAt: Date.now(),
    // Trader meta
    traderCode: result.displayCodes?.[0] || result.traderCode || '—',
    traderName: result.displayNames?.[0] || result.displayCodes?.[0] || '—',
    // Hesaplanan tüm trader kodları/adları — Fiyat Yönetimi bu kodlarla Dataverse'ten
    // fiyat başlıklarını/satırlarını okur (çoklu trader seçiminde hepsi taşınır).
    traderCodes: (Array.isArray(result.displayCodes) && result.displayCodes.length)
      ? result.displayCodes
      : (result.traderCode ? [result.traderCode] : []),
    traderNames: Array.isArray(result.displayNames) ? result.displayNames : [],
    filterScope: result.filterScope || 'trader',
    resolvedSubCount: result.resolvedSubCount || 0,
    subTraderCount: result.subTraders?.length || 0,
    // Üst 4 KPI ham verileri
    recordCount: result.recordCount || 0,
    uniqueCustomers: uniqueCustomers || 0,
    uniqueProducts: uniqueProducts || 0,
    uniqueCompanies: uniqueCompanies || 0,
    // Toplam miktar
    totalQtyAllTime: profile.totals?.qty || 0,
    totalQtyLast12: profile.lastYearTotals?.qty || 0,
    yoy: profile.yoy,
    // Tahmin
    horizon: result.horizon || 12,
    forecastTotal,
    forecastMonths,
    // Model + karakter
    bestModelId: bestId || null,
    // Seçim ölçütünün yüzdesi + hangi ölçüt olduğu (ekran doğru etiketlesin)
    bestModelError: bestError,
    bestModelMetricKey: metricKey,
    bestModelMetricLabel: fit?.metricLabel || null,
    bestModelMase: best?.mase ?? null,
    bestModelBias: best?.bias ?? null,
    seriesType: fit?.seriesType || null,
    modelCount: (fit?.results || []).filter((r) => !r.skipped).length,
    models,
    intermittenceIndex: profile.intermittenceIndex ?? null,
    character: profile.character || '—',
    // Top breakdown (zaten { id, name, qty, pct }) — Anasayfa kartlarında 3'er göster
    topProducts: (profile.topProducts || []).slice(0, 3),
    topCustomers: (profile.topDestinations || profile.topAccounts || []).slice(0, 3),
    topCompanies: (profile.topCompanies || []).slice(0, 3),
    // Tam listeler — Top kart detay paneli için (products/customers top 200, companies tam)
    allProducts: profile.allProducts || (profile.topProducts || []),
    allCustomers: profile.allDestinations || profile.topDestinations || profile.topAccounts || [],
    allCompanies: profile.allCompanies || (profile.topCompanies || []),
    // Geçmiş veri — chart + seasonal hesaplamaları için son 24 ay
    historyKeys: histKeys.slice(-24),
    historyQty: (result.series?.qty || []).slice(-24),
  }
}

// 'YYYY-MM' formatlı string'e n ay ekle
function addMonths(key, n) {
  const [yStr, mStr] = key.split('-')
  let y = parseInt(yStr, 10)
  let m = parseInt(mStr, 10) - 1 + n
  while (m >= 12) { y++; m -= 12 }
  while (m < 0) { y--; m += 12 }
  return `${y}-${String(m + 1).padStart(2, '0')}`
}

// ────────────────────────────────────────────────────────────────────────────
// Read / write
// ────────────────────────────────────────────────────────────────────────────
export function writeHomeSnapshot(snapshot) {
  if (!snapshot) return
  const data = JSON.stringify(snapshot)
  // Quota hatasında fcst cache'ten yer açıp tekrar dene — snapshot dashboard'ın
  // TEK veri kaynağı olduğu için yazımın başarılı olması kritik (sessizce eski
  // snapshot'a düşmek "tam liste gözükmüyor" hatasına yol açıyordu).
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      localStorage.setItem(HOME_SNAPSHOT_KEY, data)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('tyroforecast:snapshot-changed'))
      }
      return
    } catch (_) {
      // Yer aç (en eski fcst cache entry'lerini düşür) ve tekrar dene
      const freed = evictFcstForSpace(5)
      if (freed === 0) {
        console.warn('[HomeSnapshot] write failed — quota dolu, açılacak yer yok')
        return
      }
    }
  }
}

export function readHomeSnapshot() {
  try {
    const raw = localStorage.getItem(HOME_SNAPSHOT_KEY)
    if (!raw) return null
    const snap = JSON.parse(raw)
    // Eski şemalı snapshot'ı GÖSTERMEYİZ. v1 ham MAPE taşıyordu; onu ekranda
    // kullanmak doğruluğu %0'a çakıyor ve trader'a yanlış bilgi veriyor.
    // Atınca anasayfa "hesaplama yok" durumuna düşer ve kullanıcı Satış
    // Tahmini'nden yeniden hesaplar — yanlış sayıdan iyisi budur.
    if (!snap || (snap.version || 0) < HOME_SNAPSHOT_VERSION) {
      localStorage.removeItem(HOME_SNAPSHOT_KEY)
      return null
    }
    return snap
  } catch (_) {
    return null
  }
}

export function clearHomeSnapshot() {
  try {
    localStorage.removeItem(HOME_SNAPSHOT_KEY)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tyroforecast:snapshot-changed'))
    }
  } catch (_) { /* silent */ }
}

// ────────────────────────────────────────────────────────────────────────────
// React hook — Anasayfa'da snapshot'ı reactive olarak okur.
// Storage event (cross-tab) ve custom event (same-tab) dinler.
// ────────────────────────────────────────────────────────────────────────────
export function useHomeSnapshot() {
  const [snapshot, setSnapshot] = useState(() => readHomeSnapshot())

  useEffect(() => {
    const refresh = () => setSnapshot(readHomeSnapshot())
    const onStorage = (e) => { if (e.key === HOME_SNAPSHOT_KEY) refresh() }
    window.addEventListener('storage', onStorage)
    window.addEventListener('tyroforecast:snapshot-changed', refresh)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('tyroforecast:snapshot-changed', refresh)
    }
  }, [])

  return snapshot
}
