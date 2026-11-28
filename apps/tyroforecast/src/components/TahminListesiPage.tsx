// ════════════════════════════════════════════════════════════════════════════
// TahminListesiPage — Haftalık ürün tahmin planı (localStorage)
// ────────────────────────────────────────────────────────────────────────────
// Satış Tahmini → "Aktar" ile gönderilen plan burada listelenir. Ay/hafta bazlı
// ürün tahmin miktarları; Miktar & Tutar düzenlenebilir, Cari seçilebilir,
// satırlar silinebilir. Tümü localStorage'da tutulur.
// ════════════════════════════════════════════════════════════════════════════

import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogA11y } from '../lib/useDialogA11y'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Calendar03Icon,
  Delete02Icon,
  PackageIcon,
  Cancel01Icon,
  CheckmarkBadge02Icon,
  File02Icon,
  CloudDownloadIcon,
} from '@hugeicons/core-free-icons'
import { Search, ChevronDown, ChevronRight, UserRound, Plus, Loader2, PencilLine, Wand2, TriangleAlert, CheckCheck, Lock, CalendarRange, Scale, Coins } from 'lucide-react'
import { PageHeader, Button, Badge, SearchField, ToolbarDivider, Notice, EmptyState, IconChip, TH } from './ui'
import {
  readPlan, writePlan, clearPlan,
  buildManualRows, emptyManualPlan, futureMonthKeys, monthLabel, buildPriceAmountIndex,
  PLAN_VERSION, DEFAULT_COST_GROUP, stripInternalCustomers,
  WEEKS_PER_MONTH, lineKeyOf, duplicateProductRows, rewriteProductMonth, splitMonthQty, hasCariDuplicate,
  setProductMargin, repriceProduct, baseAmountOf,
  currentMonthKey,
} from '../lib/forecast/weeklyPlan.js'
import { ConfirmDialog } from './ConfirmDialog'
import { useConfirm } from '../lib/useConfirm'
import { useMsal } from '../lib/forecast/msalContext.jsx'
import { useHomeSnapshot } from '../lib/forecast/homeSnapshot.js'
import { fetchForecastCostPrices, fetchIntercompanyAccounts, fetchMainTraderIds } from '../lib/forecast/dataverseService.js'
import type { Plan, PlanRow, PlanCariCandidate } from '../lib/forecast/weeklyPlan.js'
import { exportPlanExcel, exportPlanPDF } from '../lib/forecast/planExport'
import {
  buildFinalizeTargets, finalizePlan, fetchErpRowsForMonths, ownerNameOf, FCE_FALLBACK_COMPANY,
} from '../lib/forecast/planFinalize'
import {
  applyLockSync, lockCheckMonths, lockedMonthsOf, resolveMainTrader, MAIN_TRADER_SOURCE_LABEL,
  LOCK_MONTHS_AHEAD,
} from '../lib/forecast/planRules'
import { pushToast } from '../lib/toastStore'
import type { PlanMonthGroup, PlanProductGroup, PlanSegmentGroup, PlanL2Group } from '../lib/forecast/planExport'

// Ürün grubu rozeti — soft pastel palet. Her değer deterministik olarak aynı
// renge eşlenir (string hash → palet index). Gözü yormayan 50-level pastel bg +
// 700-level metin + düşük-alpha aynı-ton border.
const SEG_PALETTE = [
  { bg: '#eef2ff', text: '#4f46e5' }, // indigo
  { bg: '#ecfeff', text: '#0e7490' }, // cyan
  { bg: '#f0fdf4', text: '#15803d' }, // green
  { bg: '#fff7ed', text: '#c2410c' }, // orange
  { bg: '#fdf4ff', text: '#a21caf' }, // fuchsia
  { bg: '#fef2f2', text: '#be123c' }, // rose
  { bg: '#f0f9ff', text: '#0369a1' }, // sky
  { bg: '#fefce8', text: '#a16207' }, // amber
  { bg: '#f5f3ff', text: '#7c3aed' }, // violet
  { bg: '#ecfdf5', text: '#047857' }, // emerald
  { bg: '#fff1f2', text: '#9f1239' }, // pink
  { bg: '#f7fee7', text: '#4d7c0f' }, // lime
  { bg: '#eff6ff', text: '#1d4ed8' }, // blue
  { bg: '#fdf2f8', text: '#be185d' }, // magenta
]
type SegColor = { bg: string; text: string }
// Distinct ürün grubu değerlerini SIRAYLA palete dağıt → komşu değerler belirgin
// şekilde farklı renk alır (hash çakışmasıyla benzer tonlara düşmez).
function buildSegColorMap(segs: string[]): Map<string, SegColor> {
  const map = new Map<string, SegColor>()
  const distinct = [...new Set(segs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'))
  distinct.forEach((s, i) => map.set(s, SEG_PALETTE[i % SEG_PALETTE.length]))
  return map
}

// Plan şeması weeklyPlan.d.ts'te, ay/ürün gruplama şeması planExport.ts'te tek
// kaynaktan tanımlı — export çıktısıyla ekran aynı tipleri paylaşır.
// Manuel eklemede kullanılan ürün katalogu: fiyat listesi başlıklarından türetilir
// (yalnızca fiyat tanımı olan ürünler — fiyatı da aynı sorgudan geliyor).
type CatalogItem = { pid: string; name: string }

type Row = PlanRow
type CariCandidate = PlanCariCandidate
type ProductGroup = PlanProductGroup
type MonthGroup = PlanMonthGroup
type SegmentGroup = PlanSegmentGroup
type L2Group = PlanL2Group

export function TahminListesiPage() {
  const { account } = useMsal()
  const snapshot = useHomeSnapshot()
  const [plan, setPlan] = useState<Plan | null>(() => readPlan())
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  // Cross-tab / aktar sonrası senkron
  useEffect(() => {
    const refresh = () => setPlan(readPlan())
    window.addEventListener('tyroforecast:plan-changed', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('tyroforecast:plan-changed', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const persist = (next: Plan) => { setPlan(next); writePlan(next) }
  // Revizyon madde 1: tahminden gelen aylık miktar ve tutar ürün satırında
  // AYLIK güncellenir, haftalara otomatik ve eşit bölünür. Haftalık giriş yok.
  // Miktar değişince birim fiyat varsa tutar yeniden hesaplanır; elle girilen
  // aylık tutar fiyat listesinin üstüne yazar (weeklyPlan.rewriteProductMonth).
  const setProductMonth = (rowIds: string[], patch: { monthQty?: number; monthAmount?: number | '' }) => {
    if (!plan) return
    persist({ ...plan, rows: rewriteProductMonth(plan.rows, rowIds, patch) })
  }
  // Cari ürün-seviyesi bir alan: ürünün TÜM haftalarının carisini birden değiştir.
  // cariId '' → alan boşaltılır (trader cariyi henüz belirlemek istemiyorsa).
  const onCariChangeProduct = (rowIds: string[], cariId: string, cariName: string) => {
    if (!plan) return
    const idset = new Set(rowIds)
    // Aynı ürün + ay + cari İKİ satırda olamaz (SOP Faz I madde 5) — ERP'de de
    // anahtar ürün + tarih + cari; ikinci satır sessizce birinciye toplanırdı.
    const src = plan.rows.find((r) => idset.has(r.id))
    if (src && cariId && hasCariDuplicate(plan.rows, src.pid, src.monthKey, cariId, idset)) {
      pushToast({
        tone: 'error',
        title: 'Bu cari zaten listede',
        detail: `${src.pid} · ${monthLabel(src.monthKey)} için ${cariName || cariId} satırı var. Başka bir cari seç.`,
        duration: 7000,
      })
      return
    }
    persist({ ...plan, rows: plan.rows.map((r) => (idset.has(r.id) ? { ...r, cariId, cariName } : r)) })
  }
  // Maliyet grubu (teslim rotası) ürün-seviyesi bir alan: ürünün TÜM haftalarını
  // birden değiştirir. Rota değişince BİRİM MALİYET de değişir — marj öncesi tutar
  // yeniden hesaplanır (miktar × birim maliyet), marjlı tutar ondan. Fiyat
  // listesinde o rota için kayıt yoksa birim fiyat null olur ve tutar boşalır;
  // trader elle girebilir.
  const onCostGroupChange = (rowIds: string[], pid: string, monthKey: string, costGroup: string) => {
    if (!plan) return
    const unitPrice = priceIndex ? priceIndex.get(pid, monthKey, costGroup) : null
    persist({ ...plan, rows: repriceProduct(plan.rows, rowIds, { costGroup, unitPrice }) })
  }
  // Revizyon madde 4: marj satırda YÜZDE olarak girilir, marj öncesi tutara
  // eklenir; ERP'ye marjlı tutar gider. Fiyat/maliyet tarafında marj yok.
  const onMarginChange = (rowIds: string[], marginPct: number | '') => {
    if (!plan) return
    persist({ ...plan, rows: setProductMargin(plan.rows, rowIds, marginPct) })
  }

  // Ürünün tüm haftalarını (o ay için) sil
  const deleteProduct = (rowIds: string[]) => {
    if (!plan) return
    const idset = new Set(rowIds)
    persist({ ...plan, rows: plan.rows.filter((r) => !idset.has(r.id)) })
  }
  const toggleProduct = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }
  const { ask, confirmProps } = useConfirm()
  const clearAll = () => ask({
    title: 'Tahmin listesi silinsin mi?',
    message: 'Liste tarayıcıdan tamamen silinir. Satış Tahmini ekranından Aktar diyerek tahminleri yeniden getirebilirsin — ancak ELLE eklediğin kayıtlar ve değiştirdiğin cariler/miktarlar geri gelmez.',
    rows: [
      ['Ay sayısı', `${new Set(plan?.rows.map((r) => r.monthKey) ?? []).size} ay`],
      ['Ürün sayısı', `${new Set(plan?.rows.map((r) => r.pid) ?? []).size} ürün`],
      ['Satır sayısı', `${plan?.rows.length ?? 0} haftalık satır`],
      ['Elle eklenen', `${(plan?.rows ?? []).filter((r) => r.manual).length} satır`],
    ],
    confirmLabel: 'Listeyi sil',
    onConfirm: () => { clearPlan(); setPlan(null) },
  })

  // ── Grup içi cari temizliği (bir kez) ───────────────────────────────────
  // Plan localStorage'da duruyor ve readPlan sürüm kontrolü yapmıyor: tahmin
  // önbelleğini tazelemek ELDE DURAN listeyi değiştirmiyor. Filtre eklenmeden
  // önce kurulmuş listelerde grup içi cari kalmış olabilir ve Kesinleştir onu
  // ERP'ye yazardı. Satır silinmiyor, yalnızca carisi boşaltılıyor.
  const strippedRef = useRef(false)
  useEffect(() => {
    if (strippedRef.current || !account) return
    let cancelled = false
    fetchIntercompanyAccounts(account)
      .then((internal: Set<string>) => {
        if (cancelled || strippedRef.current) return
        strippedRef.current = true
        const current = readPlan()
        if (!current) return
        const res = stripInternalCustomers(current, internal)
        if (res.cleared === 0 && res.plan === current) return
        writePlan(res.plan!)
        setPlan(res.plan)
        if (res.cleared > 0) {
          pushToast({
            tone: 'info',
            title: 'Grup içi cariler boşaltıldı',
            detail: `${res.cleared} satırda gerçek müşteriyi seç.`,
            meta: res.names.length ? `${res.names.slice(0, 2).join(', ')}${res.names.length > 2 ? ` +${res.names.length - 2}` : ''}` : undefined,
            duration: 8000,
          })
        }
      })
      .catch(() => { strippedRef.current = true })
    return () => { cancelled = true }
  }, [account])

  // ── Kilit senkronu (revizyon madde 6) ───────────────────────────────────
  // Kesinleştirilmiş ve KİLİTLENMİŞ aylar yeniden tahmin edilmez: o ayların
  // tahmin satırları ERP'deki kesinleşmiş veriyle değiştirilir ve salt-okunur
  // gösterilir. İçinde bulunulan/geçmiş aylar listeden çıkarılır. Liste açılınca,
  // yeni Aktar'dan sonra (generatedAt değişir) ve kesinleştirmeden sonra çalışır.
  // Kural ve türetme planRules.ts'te.
  const [lockError, setLockError] = useState<string | null>(null)
  const [lockTick, setLockTick] = useState(0)
  const lockSyncedRef = useRef('')
  const planGen = plan?.generatedAt ?? 0
  const planHasRows = (plan?.rows.length ?? 0) > 0
  useEffect(() => {
    if (!account || !planHasRows) return
    const current = currentMonthKey()
    const sig = `${planGen}|${current}|${lockTick}`
    if (lockSyncedRef.current === sig) return
    const start = readPlan()
    if (!start) return
    let cancelled = false
    fetchErpRowsForMonths(account, lockCheckMonths(start, current))
      .then((erpRows) => {
        if (cancelled) return
        lockSyncedRef.current = sig
        setLockError(null)
        // Ağ turu sürerken trader listede değişiklik yapmış olabilir — en güncel
        // planın üzerine uygula.
        const latest = readPlan()
        if (!latest) return
        const locked = lockedMonthsOf(erpRows, latest.trader?.codes || [])
        // erpRows: yeni Aktar'dan çıkan planda kilitsiz aylardaki ERP tahminleri de
        // listeye getirilir (SOP Faz I madde 2) — bir kez, plan.erpMergePending ile.
        const res = applyLockSync(latest, { currentMonth: current, locked, erpRows })
        if (!res.changed) return
        writePlan(res.plan)
        setPlan(res.plan)
        // Kısa özet; ayrıntı listenin kendisinde (kilitli ay bandı, ERP rozetleri).
        const parts = [
          res.replaced > 0 ? `${res.lockedMonths.map(monthLabel).join(', ')} kilitli` : '',
          res.merged > 0 ? `${res.merged} satır ERP tahminiyle dolduruldu` : '',
          res.pruned > 0 ? `${res.pruned} geçmiş satır çıkarıldı` : '',
        ].filter(Boolean)
        if (parts.length > 0) {
          pushToast({ tone: 'info', title: 'Liste ERP ile güncellendi', detail: parts.join(' · ') })
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setLockError(e instanceof Error ? e.message : String(e))
      })
    return () => { cancelled = true }
  }, [account, planGen, planHasRows, lockTick])

  // Kilitli aylar (ERP verisi gösterilen) — manuel eklemede seçilemez
  const lockedMonthSet = useMemo(
    () => new Set((plan?.rows || []).filter((r) => r.locked).map((r) => r.monthKey)),
    [plan],
  )

  // ── Kesinleştirme ───────────────────────────────────────────────────────
  // Liste ERP'ye (TRYAISalesForecastExportTable) aktarılır. Aynı dönem tekrar
  // kesinleştirilirse ERP'deki satırlar üzerine yazılır; plandan çıkarılmış
  // satırlar ERP'den silinir. KİLİTLİ aylara dokunulmaz; içinde bulunulan ayı
  // takip eden 3 ay (LOCK_MONTHS_AHEAD) bu aktarımla kilitlenir. Eşleme ve fark hesabı planFinalize.ts'te.
  const [finalizing, setFinalizing] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const kesinlestir = async () => {
    if (!plan || !account || preparing) return
    const owner = ownerNameOf(account as { username?: string; name?: string })
    const company = cs?.company || FCE_FALLBACK_COMPANY
    const codes = (plan.trader.codes || []).filter(Boolean)
    const current = currentMonthKey()
    setPreparing(true)
    // ANA TRADER (revizyon madde 3): filtrede seçilen ana trader → trader master
    // → kendi kodu. ERP bu alanı doğruluyor; yanlış değerde her satır 400 alıyor.
    let master: Map<string, string> | null = null
    let lockedMonths: string[]
    try {
      try { master = await fetchMainTraderIds(account, codes) } catch { /* filtreye / kendi koduna düşülür */ }
      // Kilit durumu onaydan ÖNCE okunur ki trader hangi ayların aktarılmayacağını
      // ve hangilerinin bu aktarımla kilitleneceğini görsün.
      const erpRows = await fetchErpRowsForMonths(account, lockCheckMonths(plan, current))
      lockedMonths = [...lockedMonthsOf(erpRows, codes).keys()]
    } catch (e) {
      pushToast({
        tone: 'error',
        title: 'Kilit durumu okunamadı',
        detail: 'Aktarım yapılmadı; biraz sonra tekrar dene.',
        meta: e instanceof Error ? e.message : String(e),
      })
      return
    } finally {
      setPreparing(false)
    }
    const main = resolveMainTrader(plan.trader, master)
    const preview = buildFinalizeTargets(plan, {
      owner, company, mainTraderId: main.id, currentMonth: current, lockedMonths,
    })
    if (preview.targets.length === 0) {
      pushToast({
        tone: 'info',
        title: 'Aktarılacak satır yok',
        detail: preview.skippedLocked > 0 && preview.skippedEmpty === 0
          ? `${preview.lockedMonths.map(monthLabel).join(', ')} kilitli.`
          : preview.skippedEmpty > 0
            ? `${preview.skippedEmpty} satırın miktarı ya da tutarı boş.`
            : 'Ürün kodu olan satır yok.',
      })
      return
    }

    const donem = preview.monthLabels.length === 1
      ? preview.monthLabels[0]
      : `${preview.monthLabels[0]} – ${preview.monthLabels[preview.monthLabels.length - 1]} (${preview.monthLabels.length} ay)`
    const rows: Array<[string, string]> = [
      ['Dönem', donem],
      ['Ürün', `${preview.productCount} ürün`],
      ['ERP satırı', `${preview.targets.length} haftalık satır`],
      ['Toplam miktar', `${preview.totalQty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton`],
      ['Toplam tutar', preview.totalAmount > 0 ? preview.totalAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—'],
      ['Trader', (plan.trader.codes || []).join(', ') || '—'],
      ['Ana trader', preview.targets[0]?.mainTraderId
        ? `${preview.targets[0].mainTraderId}${MAIN_TRADER_SOURCE_LABEL[main.source] ? ` (${MAIN_TRADER_SOURCE_LABEL[main.source]})` : ''}`
        : '—'],
      ['Owner', owner || '—'],
      ['Şirket', company],
    ]
    // Kilit kuralları (revizyon madde 6) — onaydan önce görünmeli
    if (preview.lockNowMonths.length > 0) {
      rows.push(['Kilitlenecek', `${preview.lockNowMonths.map(monthLabel).join(', ')} — bu aktarımdan sonra değiştirilemez`])
    }
    if (preview.lockedMonths.length > 0) {
      rows.push(['Kilitli', `${preview.lockedMonths.map(monthLabel).join(', ')} — ERP verisi korunur, aktarılmaz`])
    }
    if (preview.skippedPast > 0) {
      rows.push(['Geçmiş ay', `${preview.skippedPast} satır — içinde bulunulan veya geçmiş aya ait, aktarılmaz`])
    }
    // Sessiz veri kaybı olmasın: ERP anahtarı (tarih+ürün+cari) hafta içinde tek
    // satır kabul ettiği için birleştirilen satırları ve carisiz satırları
    // trader ONAYLAMADAN ÖNCE görmeli.
    if (preview.mergedRows > 0) {
      rows.push(['Birleştirilen', `${preview.mergedRows} satır — aynı ürün+cari+hafta tek satırda toplandı`])
    }
    if (preview.withoutCari > 0) {
      rows.push(['Carisi boş', `${preview.withoutCari} satır — hesap numarasız aktarılır`])
    }
    if (preview.skippedEmpty > 0) {
      const ps = preview.skippedProducts
      const liste = ps.slice(0, 3).join(', ') + (ps.length > 3 ? ` +${ps.length - 3} ürün` : '')
      rows.push(['Aktarılmayan', `${preview.skippedEmpty} satır — miktarı veya tutarı boş (${liste})`])
    }

    ask({
      tone: 'default',
      title: 'Tahmin listesi ERP\'ye aktarılsın mı?',
      message: `Liste TYRO Satış Tahmini Listesi tablosuna yazılır. Aynı dönem daha önce kesinleştirildiyse o kayıtların üzerine yazılır, listeden çıkardığın satırlar ERP'den silinir. İçinde bulunulan ayı takip eden ${LOCK_MONTHS_AHEAD} ay bu aktarımla KİLİTLENİR — kilitli ayı yalnızca ERP'de admin değiştirebilir. "Aylık Miktar (AI)" ERP'ye gitmez; yalnızca "Aylık Miktar (ton)" aktarılır.`,
      rows,
      confirmLabel: 'Kesinleştir',
      cancelLabel: 'Vazgeç',
      onConfirm: async () => {
        setFinalizing(true)
        try {
          const res = await finalizePlan(account, preview, { traderCodes: plan.trader.codes || [] })
          // Yeni kilitlenen aylar listede ERP verisiyle, salt-okunur görünsün
          setLockTick((t) => t + 1)
          const parts = [
            res.created > 0 ? `${res.created} yeni` : '',
            res.updated > 0 ? `${res.updated} güncellendi` : '',
            res.deleted > 0 ? `${res.deleted} silindi` : '',
            res.skippedLocked > 0 ? `${res.skippedLocked} kilitli` : '',
          ].filter(Boolean)
          const lockMeta = res.newlyLockedMonths.length > 0
            ? `Kilitlendi: ${res.newlyLockedMonths.map(monthLabel).join(', ')}`
            : ''
          if (res.errors.length > 0 || res.conflicts.length > 0) {
            // Kısmi başarı da başarıdır ama sessiz geçilemez: hangi satırın
            // yazılamadığı ve kimin satırına çarptığımız görünmeli.
            const det = [
              parts.length > 0 ? parts.join(', ') : 'satır yazılamadı',
              res.conflicts.length > 0 ? `${res.conflicts.length} çakışma` : '',
              res.errors.length > 0 ? `${res.errors.length} hata` : '',
            ].filter(Boolean).join(' · ')
            pushToast({
              tone: res.created + res.updated + res.deleted > 0 ? 'info' : 'error',
              title: res.errors.length > 0 ? 'Kısmen aktarıldı' : 'Aktarıldı, çakışma var',
              detail: det,
              meta: res.errors[0] ? res.errors[0].message : (res.conflicts[0]
                ? `İlk çakışma: ${res.conflicts[0].itemId} · ${res.conflicts[0].forecastDate} · ${res.conflicts[0].otherTraderId}`
                : undefined),
            })
          } else {
            pushToast({
              tone: 'success',
              title: 'ERP\'ye aktarıldı',
              detail: `${donem} · ${preview.productCount} ürün · ${parts.join(', ') || 'değişiklik yok'}`,
              meta: [company, lockMeta].filter(Boolean).join(' · '),
            })
          }
        } catch (e) {
          pushToast({
            tone: 'error',
            title: 'Kesinleştirme başarısız',
            detail: e instanceof Error ? e.message : String(e),
          })
        } finally {
          setFinalizing(false)
        }
      },
    })
  }

  // Satır kopyala: aynı ürün+ay, yeni cari (ve istenirse yeni miktar). Kaynak
  // satırlar DEĞİŞMEZ; yeni satır örneği (lineId) olarak eklenir.
  const [copySource, setCopySource] = useState<ProductGroup | null>(null)
  const copyRow = (src: ProductGroup, patch: { cariId: string; cariName: string; monthQty: number }) => {
    if (!plan) return
    const rows = duplicateProductRows(src.weeks, patch)
    persist({ ...plan, rows: [...plan.rows, ...rows] })
    setCopySource(null)
  }

  // ── Manuel kayıt ────────────────────────────────────────────────────────
  // Ürün katalogu ve birim fiyat AYNI Dataverse çağrısından gelir:
  // başlıklar → seçilebilecek ürünler (fiyatı tanımlı olanlar),
  // satırlar   → buildPriceAmountIndex ile ürün+ay birim maliyeti (marj hariç —
  //              marj listede satıra yüzde olarak girilir).
  const [showAdd, setShowAdd] = useState(false)
  // Katalog + fiyat index'i, YÜKLENDİĞİ TRADER anahtarıyla birlikte tutulur. Trader
  // değişirse (plan başka sekmede değişti, liste temizlenip snapshot trader'ına
  // düşüldü) eski veri otomatik geçersiz olur — yanlış trader'ın ürün ve birim
  // fiyatı yazılmasın. Effect içinde state sıfırlamak yerine anahtar eşleştiriyoruz.
  const [catalogState, setCatalogState] = useState<{
    key: string
    items: CatalogItem[]
    priceIndex: PriceIndex | null
    /** ERP şirket kodu — fiyat başlıklarından okunur, kesinleştirmede yazılır */
    company: string
    error: string | null
  } | null>(null)

  // Trader kodları: plan varsa ondan, yoksa son hesaplama snapshot'ından
  const traderCodes = useMemo<string[]>(() => {
    const fromPlan = (plan?.trader?.codes || []).filter(Boolean)
    if (fromPlan.length > 0) return fromPlan
    return Array.isArray(snapshot?.traderCodes) ? snapshot!.traderCodes!.filter(Boolean) : []
  }, [plan, snapshot])
  const traderCodesKey = traderCodes.join('+')

  // Cari seçim listesi: plan varsa ondan, yoksa son hesaplama snapshot'ından —
  // ikisi de aynı kaynaktan (profile.allDestinations) gelir. Böylece plansız
  // başlayan manuel listede de cari seçilebilir.
  const customerOptions = useMemo<Array<{ id: string; name: string | null }>>(() => {
    const fromPlan = plan?.customers || []
    if (fromPlan.length > 0) return fromPlan
    const snap = Array.isArray(snapshot?.allCustomers) ? snapshot!.allCustomers! : []
    return snap.map((c: { id: unknown; name?: string | null }) => ({ id: String(c.id), name: c.name || null }))
  }, [plan, snapshot])

  // Geçerli katalog: yalnızca AKTİF trader için yüklenmiş olan
  const cs = catalogState && catalogState.key === traderCodesKey ? catalogState : null
  const catalog = cs?.items ?? null
  const priceIndex = cs?.priceIndex ?? null
  const catalogError = cs?.error ?? null
  // Yükleniyor STATE değil türetilmiş — effect içinde senkron setState yapmamak için
  const catalogLoading = showAdd && !!account && !cs

  // Fiyat kataloğu aktif trader için bir kez yüklenir. Hata da anahtarla
  // saklanır → sonsuz tekrar denemez; kullanıcı "Tekrar dene" ile temizler.
  //
  // ESKİDEN yalnızca Manuel Kayıt modalı açılınca yükleniyordu (showAdd koşulu).
  // Maliyet grubu seçicisi eklenince bu yetmez oldu: ANA TABLO da fiyat
  // indeksine ihtiyaç duyuyor (rota seçenekleri routesOf'tan geliyor). Modal
  // açılmadığı için priceIndex null kalıyor ve seçici her satırda "—"
  // gösteriyordu.
  //
  // Fiyatlar ÜRÜN BAZLI (revizyon madde 5): trader filtresi yok, katalog tüm
  // fiyatlı ürünleri içerir. Trader kodları yalnızca aynı ürünün birden fazla
  // trader başlığı olduğunda hangisinin kullanılacağını belirler — anahtar
  // olarak kalıyor ki trader değişince doğru başlık yeniden seçilsin.
  useEffect(() => {
    if (!account) return
    if (catalogState && catalogState.key === traderCodesKey) return
    let cancelled = false
    const key = traderCodesKey
    fetchForecastCostPrices(account, traderCodes)
      .then((data: { headers: Array<{ itemId: string; itemName: string; dataAreaId?: string }>; lines: unknown[] }) => {
        if (cancelled) return
        const byPid = new Map<string, string>()
        // Şirket kodu başlıklarda tekrar eder; ilk dolu değer alınır. Kesinleştirme
        // ERP'ye yazarken bunu gönderiyor (mserp_dataareaid zorunlu).
        let company = ''
        for (const h of data.headers || []) {
          if (!company) company = String(h.dataAreaId || '').trim()
          const pid = String(h.itemId || '').trim()
          if (!pid) continue
          if (!byPid.get(pid)) byPid.set(pid, String(h.itemName || '').trim())
        }
        setCatalogState({
          key,
          items: [...byPid.entries()]
            .map(([pid, name]) => ({ pid, name }))
            .sort((a, b) => a.pid.localeCompare(b.pid, 'tr')),
          priceIndex: buildPriceAmountIndex(data),
          company,
          error: null,
        })
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setCatalogState({ key, items: [], priceIndex: null, company: '', error: e instanceof Error ? e.message : String(e) })
      })
    return () => { cancelled = true }
  }, [account, traderCodesKey, catalogState]) // eslint-disable-line react-hooks/exhaustive-deps

  const lockedMonthKeys = useMemo(() => [...lockedMonthSet].sort(), [lockedMonthSet])

  // Manuel satırları plana ekle. Plan yoksa (hiç aktarım yapılmamışsa) boş bir
  // manuel plan dokümanı kurulur.
  const addManual = (input: {
    pid: string; name: string; monthKey: string; monthQty: number
    cariId: string; cariName: string; unitPrice: number | null
  }) => {
    // Ürün grubu (L2/L3) planda aynı ürün varsa oradan gelir; fiyat listesinde
    // kategori bilgisi yok. Bulunamazsa satır "tanımsız" gruplarda toplanır.
    const src = plan?.rows.find((r) => r.pid === input.pid && (r.seg || r.seg2))
    // Teslim rotası: varsayılan DAPDerince, o ürün+ayda yoksa ilk tanımlı rota.
    // Birim fiyat SEÇİLEN rotadan hesaplanır (modaldeki önizleme de öyle).
    const routes = priceIndex?.routesOf(input.pid, input.monthKey) ?? []
    const costGroup = routes.includes(DEFAULT_COST_GROUP) ? DEFAULT_COST_GROUP : (routes[0] || '')
    const unitPrice = priceIndex
      ? priceIndex.get(input.pid, input.monthKey, costGroup)
      : input.unitPrice
    // Marj yüzdesi listede satıra girilir (madde 4) — manuel kayıt marjsız başlar
    const rows = buildManualRows({
      ...input, unitPrice, costGroup, marginPct: null,
      seg: src?.seg || '', seg2: src?.seg2 || '',
    })
    const base = plan || emptyManualPlan({
      traderCodes,
      traderNames: Array.isArray(snapshot?.traderNames) ? snapshot!.traderNames! : [],
      scope: 'trader',
      customers: customerOptions,
    })
    // Aynı ürün + ay + CARİ planda varsa — KAYNAĞI NE OLURSA OLSUN (tahmin, ERP'den
    // gelen ya da önceki manuel kayıt) — o satır manuel kayıtla DEĞİŞTİRİLİR
    // (ürün + ay + cari tekrarı yasak, SOP Faz I madde 5). Aynı ürün+ayın BAŞKA
    // carilere ait satırları korunur: bir ürün+ay artık birden çok cariye
    // bölünmüş geliyor. Modaldeki uyarılarla aynı predicate.
    const { pid: mPid, monthKey: mKey } = rows[0]
    const cariKey = String(input.cariId || '').trim()
    const isSame = (r: Row) => !r.locked && r.pid === mPid && r.monthKey === mKey
      && String(r.cariId || '').trim() === cariKey
    const replacedRows = base.rows.filter(isSame)
    const kept = base.rows.filter((r) => !isSame(r))
    // Aynı ürün+ayda başka satır kalıyorsa yeni kayıt ayrı bir satır örneği olur
    // (id ve gruplama çakışmasın). AI önerisi değiştirilen satırdan taşınır —
    // trader kendi miktarını girse de "Aylık Miktar (AI)" görünmeye devam eder.
    const needsLine = kept.some((r) => r.pid === mPid && r.monthKey === mKey)
    const lineId = needsLine ? `m-${cariKey || 'x'}-${Date.now().toString(36)}` : undefined
    const aiByWeek = new Map<number, number>()
    for (const r of replacedRows) {
      if (r.aiQty != null) aiByWeek.set(r.weekNo, (aiByWeek.get(r.weekNo) || 0) + Number(r.aiQty))
    }
    const finalRows: Row[] = rows.map((r) => ({
      ...r,
      ...(lineId ? { lineId, id: `manual:${mPid}__${mKey}__${lineId}__W${r.weekNo}` } : {}),
      ...(aiByWeek.size > 0 ? { aiQty: +(aiByWeek.get(r.weekNo) || 0).toFixed(3) } : {}),
    }))
    persist({ ...base, rows: [...kept, ...finalRows] })
    setShowAdd(false)
  }

  // Arama filtresi
  const filteredRows = useMemo(() => {
    if (!plan) return []
    const q = query.trim().toLocaleLowerCase('tr-TR')
    if (!q) return plan.rows
    return plan.rows.filter((r) =>
      [r.pid, r.name, r.seg2, r.seg, r.cariId, r.cariName, r.period].some((f) =>
        String(f || '').toLocaleLowerCase('tr-TR').includes(q)))
  }, [plan, query])

  // Ay → ürün grubu → ürün → haftalar (kümülatif). Ay satırı = haftaların toplamı.
  const months = useMemo<MonthGroup[]>(() => {
    const mm = new Map<string, { monthKey: string; label: string; prod: Map<string, Row[]> }>()
    for (const r of filteredRows) {
      if (!mm.has(r.monthKey)) {
        mm.set(r.monthKey, { monthKey: r.monthKey, label: (r.period.split(' · ')[0] || r.monthKey), prod: new Map() })
      }
      const g = mm.get(r.monthKey)!
      // Gruplama anahtarı ürün + SATIR ÖRNEĞİ: aynı ürün+ay iki farklı cariye
      // satılabiliyor, kopyalar ayrı satır olarak durmalı (miktarlar toplanmasın).
      const lk = lineKeyOf(r)
      if (!g.prod.has(lk)) g.prod.set(lk, [])
      g.prod.get(lk)!.push(r)
    }
    return [...mm.values()]
      .sort((a, b) => (a.monthKey < b.monthKey ? -1 : a.monthKey > b.monthKey ? 1 : 0))
      .map((g) => {
        const products: ProductGroup[] = [...g.prod.values()]
          .map((weeks) => {
            weeks.sort((a, b) => a.weekNo - b.weekNo)
            const pid = weeks[0]?.pid || ''
            const lineId = weeks[0]?.lineId || ''
            const qty = weeks.reduce((s, w) => s + (Number(w.qty) || 0), 0)
            // amount MARJLI (ERP'ye giden), baseAmount marj öncesi (madde 4)
            const amount = weeks.reduce((s, w) => s + (parseFloat(w.amount) || 0), 0)
            const baseAmount = weeks.reduce((s, w) => s + (parseFloat(baseAmountOf(w)) || 0), 0)
            const cariId = weeks[0]?.cariId || ''
            const cariName = weeks[0]?.cariName || ''
            const cariMixed = weeks.some((w) => w.cariId !== cariId)
            // Birim fiyat ürün+ay bazında sabit → ilk haftadan al (bilgi/tooltip için)
            const unitPrice = weeks.find((w) => w.unitPrice != null)?.unitPrice ?? null
            // AI önerisi (SOP madde 2) — hiçbir haftada yoksa null ("—")
            const aiQty = weeks.some((w) => w.aiQty != null)
              ? weeks.reduce((s, w) => s + (Number(w.aiQty) || 0), 0)
              : null
            return {
              pid, lineId, name: weeks[0]?.name || '',
              seg2: weeks[0]?.seg2 || '', seg: weeks[0]?.seg || '',
              costGroup: weeks[0]?.costGroup || '',
              marginPct: weeks[0]?.marginPct ?? null,
              cariId, cariName, cariMixed, weeks, qty, aiQty, unitPrice, baseAmount, amount,
              // ERP'deki kesinleşmiş veriden gelen satır — salt-okunur
              locked: weeks.every((w) => !!w.locked),
              // ERP'deki önceki (kilitsiz) tahminden gelen satır — düzenlenebilir
              fromErp: weeks.some((w) => !!w.fromErp),
            }
          })
          // Aynı ürünün örnekleri yan yana: ürün koduna göre, sonra cariye göre
          .sort((a, b) => a.pid.localeCompare(b.pid, 'tr') || a.cariId.localeCompare(b.cariId, 'tr'))
        // Ürün grubu kırılımı İKİ SEVİYELİ: ay → L2 (üst grup) → L3 (alt grup)
        // → ürün → hafta. Tanımsız olanlar tek grupta ve EN SONDA toplanır.
        // Toplamlar alttan yukarı hesaplanır (ürün → L3 → L2 → ay) ki her
        // seviyedeki başlık kendi altındakilerin toplamını göstersin.
        const sumOf = <T,>(arr: T[], f: (x: T) => number) => arr.reduce((s, x) => s + f(x), 0)
        // AI toplamı: alttakilerin hiçbirinde AI önerisi yoksa null ("—")
        const sumAi = <T extends { aiQty: number | null },>(arr: T[]): number | null =>
          arr.some((x) => x.aiQty != null) ? arr.reduce((s, x) => s + (x.aiQty ?? 0), 0) : null
        const undefLast = (a: string, b: string) =>
          (!a !== !b ? (a ? -1 : 1) : a.localeCompare(b, 'tr'))

        const l2Map = new Map<string, Map<string, ProductGroup[]>>()
        for (const p of products) {
          const k2 = p.seg2 || ''
          const k3 = p.seg || ''
          if (!l2Map.has(k2)) l2Map.set(k2, new Map())
          const byL3 = l2Map.get(k2)!
          if (!byL3.has(k3)) byL3.set(k3, [])
          byL3.get(k3)!.push(p)
        }
        const l2Groups: L2Group[] = [...l2Map.entries()]
          .map(([seg2, byL3]) => {
            const segments: SegmentGroup[] = [...byL3.entries()]
              .map(([seg, ps]) => ({
                seg,
                products: ps,
                qty: sumOf(ps, (x) => x.qty),
                aiQty: sumAi(ps),
                baseAmount: sumOf(ps, (x) => x.baseAmount),
                amount: sumOf(ps, (x) => x.amount),
              }))
              .sort((a, b) => undefLast(a.seg, b.seg))
            return {
              seg2,
              segments,
              qty: sumOf(segments, (x) => x.qty),
              aiQty: sumAi(segments),
              baseAmount: sumOf(segments, (x) => x.baseAmount),
              amount: sumOf(segments, (x) => x.amount),
            }
          })
          .sort((a, b) => undefLast(a.seg2, b.seg2))

        const qty = products.reduce((s, p) => s + p.qty, 0)
        const amount = products.reduce((s, p) => s + p.amount, 0)
        const baseAmount = products.reduce((s, p) => s + p.baseAmount, 0)
        // products düz liste olarak KALIYOR — Excel/PDF onu kullanıyor
        return { monthKey: g.monthKey, label: g.label, l2Groups, products, qty, aiQty: sumAi(products), baseAmount, amount }
      })
  }, [filteredRows])

  const totalQty = useMemo(() => filteredRows.reduce((s, r) => s + (Number(r.qty) || 0), 0), [filteredRows])
  const totalAmount = useMemo(() => filteredRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0), [filteredRows])
  // Ürün grubu renkleri — TÜM satırlardaki distinct değerlere göre (filtreden bağımsız stabil)
  // Renkler ÜST kırılıma (L2) göre — aynı L2'nin altındaki tüm L3'ler aynı renk
  // ailesinde görünsün. Filtreden bağımsız stabil kalması için tüm satırlardan.
  const segColorMap = useMemo(
    () => buildSegColorMap((plan?.rows || []).map((r) => r.seg2 || '')), [plan])

  // Excel / PDF — ekranda görüneni (arama filtresi dahil) aktarır; filtre aktifse
  // çıktının kısmi olduğu başlıkta belirtilir.
  const exportInput = () => ({
    plan: plan as Plan,
    months,
    query: query.trim(),
    shownRows: filteredRows.length,
    totalRows: plan?.rows.length || 0,
  })

  // Manuel ekleme modalı, plan boş olsa da açılabilmeli (sıfırdan liste kurma)
  const addModal = showAdd ? (
    <ManualAddModal
      catalog={catalog}
      loading={catalogLoading}
      error={catalogError}
      onRetry={() => setCatalogState(null)}
      priceIndex={priceIndex}
      customers={customerOptions}
      existing={plan?.rows || []}
      lockedMonths={lockedMonthSet}
      hasAccount={!!account}
      hasTrader={traderCodes.length > 0}
      onClose={() => setShowAdd(false)}
      onSubmit={addManual}
    />
  ) : null

  const copyModal = copySource ? (
    <CopyRowModal
      source={copySource}
      customers={customerOptions}
      candidates={plan?.productCustomers?.[copySource.pid] || []}
      existingCariIds={(plan?.rows || [])
        .filter((r) => r.pid === copySource.pid && r.monthKey === copySource.weeks[0]?.monthKey)
        .map((r) => r.cariId)}
      onClose={() => setCopySource(null)}
      onSubmit={(patch) => copyRow(copySource, patch)}
    />
  ) : null

  if (!plan || plan.rows.length === 0) {
    return (
      <>
        <EmptyPlan onManualAdd={() => setShowAdd(true)} />
        {addModal}
      </>
    )
  }

  let genStr = '—'
  try { genStr = new Date(plan.generatedAt).toLocaleString('tr-TR') } catch { /* noop */ }

  const traderTitle = (plan.trader.codes || []).join(', ') || 'Tahmin listesi'
  const mainCodes = plan.trader.scope !== 'ana' ? (plan.trader.mainCodes || []) : []

  return (
    <div className="space-y-4">
      <PageHeader
        icon={<CalendarRange className="h-5 w-5" strokeWidth={2} />}
        tone="blue"
        title={traderTitle}
        meta={plan.scenarioLabel ? <Badge tone="orange">{plan.scenarioLabel}</Badge> : undefined}
        subtitle={
          <>
            {mainCodes.length > 0 && <span title="Filtrede seçilen ana trader — ERP'deki Ana Trader alanına yazılır">Ana trader {mainCodes.join(', ')} · </span>}
            {plan.modelLabel} · Geçmiş: {plan.baselineLabel} · {genStr}
          </>
        }
        actions={
          <>
            <Button compact onClick={() => setShowAdd(true)} title="Listeye elle yeni kayıt ekle" icon={<Plus className="h-3.5 w-3.5" strokeWidth={2.2} />}>
              Manuel kayıt
            </Button>
            <Button compact onClick={() => exportPlanExcel(exportInput())} title="Nihai tahmin listesini Excel olarak indir (Özet · Aylık · Haftalık)" icon={<HugeiconsIcon icon={File02Icon} size={14} strokeWidth={1.9} className="text-emerald-700" />}>
              Excel
            </Button>
            <Button compact onClick={() => exportPlanPDF(exportInput())} title="Nihai tahmin listesini PDF olarak yazdır" icon={<HugeiconsIcon icon={CloudDownloadIcon} size={14} strokeWidth={1.9} className="text-rose-600" />}>
              PDF
            </Button>
            <Button variant="ghost" compact onClick={clearAll} className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" title="Listeyi temizle" icon={<HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />}>
              Temizle
            </Button>
            <ToolbarDivider />
            <Button
              variant="primary"
              onClick={kesinlestir}
              disabled={finalizing || preparing || !account || filteredRows.length === 0}
              loading={finalizing || preparing}
              title="Nihai tahmin listesini ERP'ye aktar (TYRO Satış Tahmini Listesi)"
              icon={<CheckCheck className="h-3.5 w-3.5" strokeWidth={2.4} />}
            >
              {finalizing ? 'Aktarılıyor…' : preparing ? 'Hazırlanıyor…' : 'Kesinleştir'}
            </Button>
          </>
        }
        stats={[
          { label: 'Ay', value: String(months.length), tone: 'indigo', icon: <CalendarRange className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'Ürün', value: String(new Set(filteredRows.map((r) => r.pid)).size), tone: 'blue', icon: <HugeiconsIcon icon={PackageIcon} size={14} strokeWidth={2} /> },
          { label: 'Toplam miktar', value: totalQty.toLocaleString('tr-TR', { maximumFractionDigits: 1 }), hint: 'ton', tone: 'blue', icon: <Scale className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'Toplam tutar (marjlı)', value: totalAmount > 0 ? totalAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—', tone: 'blue', icon: <Coins className="h-3.5 w-3.5" strokeWidth={2} /> },
        ]}
        toolbar={
          <>
            <SearchField value={query} onChange={setQuery} placeholder="Ürün, grup, cari veya dönem ara" className="w-full sm:max-w-md" />
            <span className="ml-auto hidden shrink-0 text-[12px] tabular-nums text-subtle-foreground sm:inline">
              {query ? `${filteredRows.length} / ${plan.rows.length}` : plan.rows.length} satır
            </span>
          </>
        }
      />

      {/* Eski şemalı plan uyarısı: v4'ten önce satırlarda seg2 (kategori L2) yoktu. */}
      {(plan.version || 0) < PLAN_VERSION && (
        <Notice>
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={2} />
          <span>
            <span className="font-semibold">Bu plan eski şemayla oluşturulmuş.</span>{' '}
            Üst grup bilgisi olmadığı için ürünler "Üst grup tanımsız" altında görünüyor. Satış Tahmini'nden
            <strong className="font-semibold"> Aktar</strong>'ı tekrar çalıştırınca gruplar doğru gelir; elle eklenen kayıtların üzerine yazılır.
          </span>
        </Notice>
      )}

      {/* Kilitli aylar (revizyon madde 6) — neden düzenlenemediği ilk bakışta görünsün */}
      {lockedMonthKeys.length > 0 && (
        <Notice tone="neutral">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-foreground/60" strokeWidth={2} />
          <span>
            <span className="font-semibold">Kilitli aylar: {lockedMonthKeys.map(monthLabel).join(', ')}.</span>{' '}
            Bu aylar daha önce kesinleştirildi; yeniden tahmin edilmez, ERP'deki kesinleşmiş veri gösteriliyor.
            Kilitli ay yalnızca ERP'de admin tarafından revize edilebilir.
          </span>
        </Notice>
      )}
      {lockError && (
        <Notice>
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={2} />
          <span>
            <span className="font-semibold">Kilit durumu ERP'den okunamadı.</span>{' '}
            Kilitli aylar henüz işaretlenmemiş olabilir; Kesinleştir aktarımdan önce ERP'yi yeniden kontrol eder ve kilitli aya yazmaz.
            <span className="mt-0.5 block text-[12px] opacity-80">{lockError}</span>
          </span>
        </Notice>
      )}

      {months.length === 0 ? (
        <EmptyState icon={<Search className="h-5 w-5" strokeWidth={1.8} />} title="Sonuç yok" message={`"${query}" ile eşleşen ürün, grup, cari ya da dönem bulunamadı.`} />
      ) : (
        months.map((m) => (
          <MonthCard
            key={m.monthKey}
            month={m}
            customers={plan.customers}
            productCustomers={plan.productCustomers || {}}
            segColorMap={segColorMap}
            expanded={expanded}
            queryActive={query.trim().length > 0}
            onCopyProduct={setCopySource}
            onToggleProduct={toggleProduct}
            onCariChangeProduct={onCariChangeProduct}
            routesOf={(pid, monthKey) => priceIndex?.routesOf(pid, monthKey) ?? []}
            onCostGroupChange={onCostGroupChange}
            onMarginChange={onMarginChange}
            onMonthChange={setProductMonth}
            onDeleteProduct={deleteProduct}
          />
        ))
      )}

      {addModal}
      {copyModal}
      <ConfirmDialog {...confirmProps} />
    </div>
  )
}

// Miktar gösterimi (ton). Haftalar 3 ondalıklı bölündüğü için (1 → 0,25)
// 1 ondalık yetmiyor; gereksiz sıfırlar yazılmaz.
function fmtQty(v: number): string {
  return v.toLocaleString('tr-TR', { maximumFractionDigits: 3 })
}

// Kullanıcı girişini sayıya çevirir. Virgül varsa ondalık ayırıcı virgüldür ve
// noktalar binlik sayılır ("1.234,5"); yoksa nokta ondalıktır ("1234.5").
function parseTrNumber(s: string): number {
  const t = s.trim().replace(/\s/g, '')
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return Number(norm)
}

// ────────────────────────────────────────────────────────────────────────────
// MonthValueInput — aylık miktar / tutar güncellemesi (revizyon madde 1)
// Yazarken plan değişmez; değer Enter'da veya odaktan çıkınca uygulanır, Esc
// geri alır. Her tuşta 4 haftayı yeniden bölmek hem gereksiz hem de "1," gibi
// yarım girişlerde değeri bozardı. type="text": number input fare tekerleğiyle
// değer değiştiriyor ve TR klavyedeki virgülü kabul etmiyor.
// ────────────────────────────────────────────────────────────────────────────
function MonthValueInput({ value, decimals, onCommit, ariaLabel, title, placeholder, widthClass = 'w-28' }: {
  value: number | null | undefined
  decimals: number
  /** Tailwind genişlik sınıfı — marj % alanı dar */
  widthClass?: string
  /** '' → alan boşaltıldı */
  onCommit: (v: number | '') => void
  ariaLabel: string
  title?: string
  placeholder?: string
}) {
  const shown = (v: number | null | undefined) => (v == null
    ? ''
    : v.toLocaleString('tr-TR', { maximumFractionDigits: decimals, useGrouping: false }))
  const [draft, setDraft] = useState<string | null>(null)
  const skipCommit = useRef(false)

  const commit = () => {
    if (skipCommit.current) { skipCommit.current = false; return }
    if (draft == null) return
    const text = draft
    setDraft(null)
    if (text.trim() === '') {
      if (value != null) onCommit('')
      return
    }
    const n = parseTrNumber(text)
    if (!Number.isFinite(n) || n < 0) return            // geçersiz → eski değer
    const scale = 10 ** decimals
    if (value != null && Math.round(n * scale) === Math.round(value * scale)) return
    onCommit(Math.round(n * scale) / scale)
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft ?? shown(value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      title={title}
      onFocus={(e) => { setDraft(shown(value)); e.currentTarget.select() }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') { skipCommit.current = true; setDraft(null); e.currentTarget.blur() }
      }}
      className={`${widthClass} h-7 rounded-[6px] bg-black/[0.04] px-2 text-right text-[13px] font-medium tabular-nums text-foreground outline-none transition-colors placeholder:font-normal placeholder:text-subtle-foreground hover:bg-black/[0.06] focus:bg-card focus:shadow-[0_0_0_1.5px_hsl(var(--focus)/0.55)]`}
    />
  )
}

/** buildPriceAmountIndex çıktısı — rota seçimiyle birim maliyet (marj hariç) */
type PriceIndex = {
  get(pid: string, monthKey: string, costGroup?: string): number | null
  routesOf(pid: string, monthKey: string): string[]
}

// Ürün grubu (L3) rozeti
function SegBadge({ seg, segColorMap }: { seg: string; segColorMap: Map<string, SegColor> }) {
  if (!seg) return <span className="text-subtle-foreground">—</span>
  const c = segColorMap.get(seg) || SEG_PALETTE[0]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold"
      style={{ background: c.bg, color: c.text, border: `1px solid ${c.text}1f` }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c.text }} />
      {seg}
    </span>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// MonthCard — bir ay: ürünler kümülatif (aylık miktar/tutar). Aylık miktar ve
// tutar ürün satırında güncellenir ve 4 haftaya eşit bölünür; satır açılınca
// haftalar bilgi olarak görünür (revizyon madde 1). Kilitli ay salt-okunur (madde 6).
// ────────────────────────────────────────────────────────────────────────────
function MonthCard({
  month, customers, productCustomers, segColorMap, expanded, queryActive,
  onToggleProduct, onCariChangeProduct, routesOf, onCostGroupChange, onMarginChange,
  onMonthChange, onDeleteProduct, onCopyProduct,
}: {
  month: MonthGroup
  customers: Array<{ id: string; name: string | null }>
  productCustomers: Record<string, CariCandidate[]>
  segColorMap: Map<string, SegColor>
  expanded: Set<string>
  /** Arama aktif mi — aktifse ürün grubu satırları zorla açık kalır */
  queryActive: boolean
  onToggleProduct: (key: string) => void
  onCariChangeProduct: (rowIds: string[], cariId: string, cariName: string) => void
  /** O ürün+ayda tanımlı teslim rotaları — seçicinin seçenekleri */
  routesOf: (pid: string, monthKey: string) => string[]
  /** Teslim rotası değişti → birim maliyet ve tutarlar yeniden hesaplanır */
  onCostGroupChange: (rowIds: string[], pid: string, monthKey: string, costGroup: string) => void
  /** Marj yüzdesi değişti → marjlı tutar marj öncesinden hesaplanır (madde 4) */
  onMarginChange: (rowIds: string[], marginPct: number | '') => void
  /** Aylık miktar/tutar → 4 haftaya eşit bölünür */
  onMonthChange: (rowIds: string[], patch: { monthQty?: number; monthAmount?: number | '' }) => void
  onDeleteProduct: (rowIds: string[]) => void
  onCopyProduct: (p: ProductGroup) => void
}) {
  // Ayın tamamı ERP'den gelen kilitli satırlardan oluşuyorsa ay kilitli
  const monthLocked = month.products.length > 0 && month.products.every((p) => p.locked)
  return (
    <section aria-label={month.label} className={`overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_1px_2px_rgba(15,23,42,0.04)] ${monthLocked ? 'bg-[#fbfbfc]' : ''}`}>
      {/* AY başlığı — kartın en güçlü seviyesi: büyük ad + ayın rakamları */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-black/[0.06] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <IconChip tone={monthLocked ? 'slate' : 'blue'} size={32}>
            {monthLocked ? <Lock className="h-4 w-4" strokeWidth={2} /> : <HugeiconsIcon icon={Calendar03Icon} size={16} strokeWidth={2} />}
          </IconChip>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground">{month.label}</h3>
              {monthLocked && (
                <Badge tone="neutral" title="Bu ay daha önce kesinleştirildi ve kilitlendi — ERP'deki kesinleşmiş veri gösteriliyor. Yalnızca ERP'de admin tarafından değiştirilebilir.">
                  Kilitli · ERP
                </Badge>
              )}
            </div>
            <p className="text-[12px] text-muted-foreground">
              {month.l2Groups.length} üst grup · {month.l2Groups.reduce((n, g) => n + g.segments.length, 0)} alt grup · {month.products.length} ürün
            </p>
          </div>
        </div>
        <dl className="ml-auto flex items-end gap-6 text-right tabular-nums">
          <div>
            <dt className="text-[11.5px] text-muted-foreground">Miktar</dt>
            <dd className="text-[16px] font-semibold leading-tight text-foreground">
              {month.qty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}<span className="ml-1 text-[12px] font-medium text-subtle-foreground">ton</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] text-muted-foreground">Marjlı tutar</dt>
            <dd className="text-[16px] font-semibold leading-tight text-foreground">
              {month.amount > 0 ? month.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—'}
            </dd>
          </div>
        </dl>
      </header>

      {/* Telefon (md altı): her ürün satırı düzenlenebilir bir kart — 11 sütunlu
          tabloda ekrana yalnız 2 sütun sığıyor, hangi ürünün satırında olduğun
          kayboluyordu. Gruplama (üst grup → alt grup) başlık olarak korunur. */}
      <div className="md:hidden">
        {month.l2Groups.map((lg) => (
          <div key={`m-${lg.seg2}`}>
            {lg.segments.map((sg) => (
              <div key={`m-${lg.seg2}-${sg.seg}`}>
                <div className="sticky top-14 z-[1] flex items-center gap-2 border-b border-black/[0.06] bg-[#f6f8fc]/95 px-4 py-2 backdrop-blur">
                  {lg.seg2 ? <SegBadge seg={lg.seg2} segColorMap={segColorMap} /> : null}
                  <span className="min-w-0 truncate text-[13px] font-semibold text-foreground">{sg.seg || 'Alt grup tanımsız'}</span>
                  <span className="ml-auto shrink-0 text-[12.5px] font-semibold tabular-nums text-foreground/70">
                    {sg.qty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton
                  </span>
                </div>
                <ul className="divide-y divide-black/[0.06]">
                  {sg.products.map((p) => (
                    <li key={`${month.monthKey}__${p.pid}__${p.lineId}`}>
                      <ProductCardMobile
                        p={p}
                        monthKey={month.monthKey}
                        customers={customers}
                        productCustomers={productCustomers}
                        routesOf={routesOf}
                        onCariChangeProduct={onCariChangeProduct}
                        onCostGroupChange={onCostGroupChange}
                        onMarginChange={onMarginChange}
                        onMonthChange={onMonthChange}
                        onDeleteProduct={onDeleteProduct}
                        onCopyProduct={onCopyProduct}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Ürün tablosu (kümülatif) — satır tıklanınca haftalar açılır (md ve üstü) */}
      <div className="scroll-x hidden md:block">
        <table className="w-full min-w-[1100px] border-collapse text-[13px]">
          <caption className="sr-only">{month.label} tahmin satırları</caption>
          <thead>
            <tr className="border-b border-black/[0.07] bg-[#fafafa]">
              <th className="sticky left-0 z-[2] w-8 bg-[#fafafa] px-2 py-2" aria-label="Aç/kapa" />
              <th scope="col" className={`${TH} sticky left-8 z-[2] bg-[#fafafa] text-left shadow-[1px_0_0_rgba(15,23,42,0.06)]`}>Ürün kodu</th>
              <th scope="col" className={`${TH} text-left`}>Ürün adı</th>
              <th
                className={`${TH} text-left`}
                title="Satışın yapılacağı cari — ürünün aylık tahmini, carilerin son 3 yıldaki satış payına göre cari satırlarına bölünür. Değiştirilebilir veya boş bırakılabilir; aynı ürün+ay için aynı cari iki kez olamaz."
              >
                Cari hesabı
              </th>
              <th
                className={`${TH} text-left`}
                title="Teslim rotası (ERP maliyet grubu). Birim maliyet ve marj öncesi tutar bu rotanın kalemlerinden hesaplanır."
              >
                Maliyet grubu
              </th>
              <th
                className={`${TH} text-right`}
                title="Marj yüzdesi — marj öncesi tutara bu oranda tutar eklenir; ERP'ye marjlı tutar gider."
              >
                Marj %
              </th>
              <th
                className={`${TH} text-right`}
                title="AI'ın önerdiği aylık miktar — salt-okunur. ERP'ye gitmez; ERP'ye giden miktar Miktar (ton)."
              >
                AI miktar
              </th>
              <th
                className={`${TH} text-right`}
                title="ERP'ye aktarılacak aylık miktar — düzenlenebilir, 4 haftaya eşit bölünür. ERP'de önceki tahmin varsa o değer gelir."
              >
                Miktar (ton)
              </th>
              <th className={`${TH} text-right`} title="Marj öncesi aylık tutar — miktar × birim maliyet; elle güncellenebilir">
                Tutar
              </th>
              <th className={`${TH} text-right`} title="Marj öncesi tutar + marj — ERP'ye bu gider">
                Marjlı tutar
              </th>
              <th className="w-[72px]" aria-label="İşlemler" />
            </tr>
          </thead>
          <tbody>
            {month.l2Groups.map((lg) => {
              const l2Key = `${month.monthKey}##L2##${lg.seg2}`
              // Arama aktifken tüm kırılımlar zorla açılır — aksi halde eşleşen
              // ürünler kapalı grupların arkasında kalıp "sonuç yok" görünürdü.
              const l2Open = expanded.has(l2Key) || queryActive
              const l2ProductCount = lg.segments.reduce((n, x) => n + x.products.length, 0)
              return (
                <Fragment key={l2Key}>
                  {/* ÜST GRUP (kategori L2) satırı */}
                  <tr className="border-b border-[#dfe7f5] bg-[#f1f5fd] transition-colors hover:bg-[#ebf1fc]">
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleProduct(l2Key)}
                        aria-label={l2Open ? 'Alt grupları kapat' : 'Alt grupları aç'}
                        aria-expanded={l2Open}
                        disabled={queryActive}
                        className="grid h-6 w-6 place-items-center rounded-md text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
                      >
                        {l2Open ? <ChevronDown className="h-4 w-4" strokeWidth={2.4} /> : <ChevronRight className="h-4 w-4" strokeWidth={2.4} />}
                      </button>
                    </td>
                    {/* 5 sütun: Ürün Kodu · Ürün Adı · Cari Hesabı · Maliyet Grubu · Marj % */}
                    <td className="px-3 py-2" colSpan={5}>
                      <span className="sticky left-10 inline-flex flex-wrap items-center gap-2">
                        {lg.seg2
                          ? <SegBadge seg={lg.seg2} segColorMap={segColorMap} />
                          : <span className="text-[11px] italic text-muted-foreground">Üst grup tanımsız</span>}
                        <span className="text-[12px] text-foreground/55">
                          {lg.segments.length} alt grup · {l2ProductCount} ürün
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-violet-700">
                      {lg.aiQty != null
                        ? lg.aiQty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })
                        : <span className="font-normal text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right text-[14px] font-semibold tabular-nums text-foreground">
                      {lg.qty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums text-foreground/70">
                      {lg.baseAmount > 0
                        ? lg.baseAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                        : <span className="font-normal text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right text-[14px] font-semibold tabular-nums text-foreground">
                      {lg.amount > 0
                        ? lg.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                        : <span className="font-normal text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2" />
                  </tr>

                  {l2Open && lg.segments.map((sg) => {
              // Anahtar L2'yi DE içerir: aynı L3 adı iki ayrı L2 altında
              // görünebiliyor (ör. "Mısır" hem Bakliyat hem Tahıl altında),
              // yalnızca L3 ile anahtarlamak ikisini birlikte açıp kapatırdı.
              const segKey = `${month.monthKey}##${lg.seg2}##${sg.seg}`
              const segOpen = expanded.has(segKey) || queryActive
              return (
                <Fragment key={segKey}>
                  {/* ALT GRUP (kategori L3) satırı — L2'nin altında, girintili */}
                  <tr className="border-b border-black/[0.05] bg-[#fafafa] transition-colors hover:bg-[#f4f4f5]">
                    <td className="py-1.5 pl-5 pr-2 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleProduct(segKey)}
                        aria-label={segOpen ? 'Ürünleri kapat' : 'Ürünleri aç'}
                        aria-expanded={segOpen}
                        disabled={queryActive}
                        className="grid h-5 w-5 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:opacity-40"
                      >
                        {segOpen ? <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.2} /> : <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />}
                      </button>
                    </td>
                    <td className="py-1.5 pl-3 pr-3" colSpan={5}>
                      {/* Renkli badge ÜST grupta; alt grup sade metin — hiyerarşi
                          görsel olarak da okunsun, iki badge yan yana yarışmasın. */}
                      <span className="sticky left-10 inline-flex flex-wrap items-center gap-2">
                        <span className="h-3.5 w-px bg-black/15" aria-hidden="true" />
                        {sg.seg
                          ? <span className="text-[13px] font-medium text-foreground">{sg.seg}</span>
                          : <span className="text-[12.5px] italic text-muted-foreground">Alt grup tanımsız</span>}
                        <span className="text-[12px] text-subtle-foreground">
                          {sg.products.length} ürün
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-medium tabular-nums text-violet-700/90">
                      {sg.aiQty != null
                        ? sg.aiQty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })
                        : <span className="font-normal text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums text-foreground">
                      {sg.qty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-foreground/65">
                      {sg.baseAmount > 0
                        ? sg.baseAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                        : <span className="font-normal text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums text-foreground">
                      {sg.amount > 0
                        ? sg.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                        : <span className="font-normal text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-1.5" />
                  </tr>

                  {segOpen && sg.products.map((p) => {
              const key = `${month.monthKey}__${p.pid}__${p.lineId}`
              const open = expanded.has(key)
              const rowIds = p.weeks.map((w) => w.id)
              return (
                <Fragment key={key}>
                  {/* Ürün özet satırı (aylık kümülatif) */}
                  <tr className={`group border-b border-black/[0.05] transition-colors hover:bg-black/[0.015] ${open ? 'bg-[#fcfcfd]' : ''}`}>
                    <td className="sticky left-0 z-[1] bg-card px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleProduct(key)}
                        aria-label={open ? 'Haftaları kapat' : 'Haftaları aç'}
                        aria-expanded={open}
                        className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                      >
                        {open ? <ChevronDown className="h-4 w-4" strokeWidth={2.2} /> : <ChevronRight className="h-4 w-4" strokeWidth={2.2} />}
                      </button>
                    </td>
                    <td className="sticky left-8 z-[1] bg-card py-1.5 pl-3 pr-3 font-semibold tabular-nums text-foreground shadow-[1px_0_0_rgba(15,23,42,0.06)] md:pl-10">
                      <span className="inline-flex items-center gap-1.5">
                        {p.pid}
                        {p.weeks.some((w) => w.manual) && (
                          <Badge tone="blue" title="Elle eklenen kayıt (tahminden gelmedi)">
                            <PencilLine className="h-3 w-3" strokeWidth={2.2} />
                            Manuel
                          </Badge>
                        )}
                        {!p.locked && p.fromErp && (
                          <Badge tone="green" title="Bu satırın miktarı ve tutarı ERP'deki önceki tahminden geldi (ay kilitli değil, düzenlenebilir). ERP yalnızca marjlı tutarı sakladığı için marj yüzdesi bilinmiyor.">
                            ERP
                          </Badge>
                        )}
                      </span>
                    </td>
                    <td className="max-w-[240px] truncate whitespace-nowrap px-3 py-1.5 text-foreground" title={p.name || undefined}>{p.name || '—'}</td>
                    <td className="px-3 py-1.5">
                      {p.locked ? (
                        <span
                          className="inline-flex max-w-[230px] items-center gap-1.5 truncate text-[11.5px]"
                          title={p.cariId ? `${p.cariId}${p.cariName ? ` · ${p.cariName}` : ''} — ERP'deki kesinleşmiş cari` : 'ERP\'de cari boş'}
                        >
                          {p.cariId
                            ? <><span className="font-bold text-foreground">{p.cariId}</span>{p.cariName && <span className="truncate text-muted-foreground">· {p.cariName}</span>}</>
                            : <span className="italic text-muted-foreground">cari yok</span>}
                        </span>
                      ) : (
                        <CariPicker
                          value={p.cariId}
                          valueName={p.cariMixed ? 'Karışık' : p.cariName}
                          candidates={productCustomers[p.pid] || []}
                          customers={customers}
                          onChange={(cariId, cariName) => onCariChangeProduct(rowIds, cariId, cariName)}
                        />
                      )}
                    </td>
                    <td className="px-3 py-1.5">
                      {p.locked ? (
                        // ERP export tablosu rotayı saklamıyor — kesinleşmiş
                        // tutar onu zaten içeriyor.
                        <span className="text-[11px] italic text-muted-foreground" title="Rota ERP'ye ayrı yazılmıyor; kesinleşmiş tutarın içinde">
                          ERP'deki tutar
                        </span>
                      ) : (
                        <CostGroupPicker
                          value={p.costGroup}
                          options={routesOf(p.pid, month.monthKey)}
                          onChange={(cg) => onCostGroupChange(rowIds, p.pid, month.monthKey, cg)}
                        />
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      {/* Marj yüzdesi (madde 4) — marj öncesi tutara eklenir */}
                      {p.locked ? (
                        <span className="text-subtle-foreground" title="ERP yalnızca marjlı tutarı saklıyor">—</span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <span className="text-[12px] text-subtle-foreground">%</span>
                          <MonthValueInput
                            value={p.marginPct}
                            decimals={2}
                            placeholder="0"
                            widthClass="w-16"
                            ariaLabel={`${p.pid} marj yüzdesi`}
                            title="Marj yüzdesi — marj öncesi tutara bu oranda tutar eklenir; ERP'ye marjlı tutar gider"
                            onCommit={(v) => onMarginChange(rowIds, v)}
                          />
                        </span>
                      )}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-violet-700/90"
                      title={p.aiQty != null
                        ? (p.weeks.some((w) => w.aiBasis === 'budget')
                          ? 'AI önerisi — Bütçe Tahmini\'ne göre dağıtıldı (salt-okunur, ERP\'ye gitmez)'
                          : 'AI önerisi — modelin tahmini (salt-okunur, ERP\'ye gitmez)')
                        : p.locked ? 'Kilitli ay — AI tahmini yapılmaz' : 'Bu satır için AI önerisi yok'}
                    >
                      {p.aiQty != null
                        ? (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {p.weeks.some((w) => w.aiBasis === 'budget') && (
                              <Badge tone="green">Bütçe</Badge>
                            )}
                            {fmtQty(p.aiQty)}
                          </span>
                        )
                        : <span className="text-subtle-foreground">—</span>}
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums text-foreground">
                      {p.locked ? (
                        fmtQty(p.qty)
                      ) : (
                        <MonthValueInput
                          value={p.qty}
                          decimals={3}
                          ariaLabel={`${p.pid} aylık miktar (ton)`}
                          title="Aylık miktar (ton) — 4 haftaya eşit bölünür"
                          onCommit={(v) => onMonthChange(rowIds, { monthQty: v === '' ? 0 : v })}
                        />
                      )}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-foreground"
                      title={p.unitPrice != null && !p.locked
                        ? `${fmtQty(p.qty)} ton × ${p.unitPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} = ${p.baseAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`
                        : undefined}
                    >
                      {p.locked ? (
                        <span className="text-subtle-foreground" title="ERP yalnızca marjlı tutarı saklıyor">—</span>
                      ) : (
                        // Marj öncesi aylık tutar — güncellenebilir, 4 haftaya eşit
                        // bölünür. Miktar değişince birim maliyetten yeniden hesaplanır.
                        <>
                          <MonthValueInput
                            value={p.baseAmount > 0 ? p.baseAmount : null}
                            decimals={2}
                            placeholder="—"
                            ariaLabel={`${p.pid} aylık tutar (marj öncesi)`}
                            title={p.unitPrice != null
                              ? 'Marj öncesi aylık tutar — 4 haftaya eşit bölünür. Miktar değişince birim maliyetten yeniden hesaplanır.'
                              : 'Fiyat listesinde kayıt yok — marj öncesi aylık tutarı gir, 4 haftaya eşit bölünür'}
                            onCommit={(v) => onMonthChange(rowIds, { monthAmount: v })}
                          />
                          {p.unitPrice != null && (
                            <span className="mt-0.5 block text-[11px] leading-tight text-subtle-foreground">
                              {p.unitPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} /ton
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td
                      className="px-3 py-1.5 text-right tabular-nums text-foreground"
                      title={!p.locked && p.marginPct
                        ? `${p.baseAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} + %${p.marginPct} marj = ${p.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} — ERP'ye bu gider`
                        : 'ERP\'ye giden tutar'}
                    >
                      <span className="text-[13.5px] font-semibold">
                        {p.amount > 0 ? p.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : <span className="text-subtle-foreground">—</span>}
                      </span>
                      {!p.locked && !!p.marginPct && p.baseAmount > 0 && (
                        <span className="block text-[11px] leading-tight text-emerald-700">
                          +%{p.marginPct.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} marj
                        </span>
                      )}
                      {p.locked && p.unitPrice != null && (
                        <span className="block text-[11px] font-semibold leading-tight text-muted-foreground">
                          {p.unitPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} /ton
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-1.5">
                      {p.locked ? (
                        <div className="flex items-center justify-center" title="Kilitli — yalnızca ERP'de admin tarafından değiştirilebilir">
                          <Lock aria-hidden="true" className="h-3.5 w-3.5 text-slate-500" strokeWidth={2.2} />
                          <span className="sr-only">Kilitli</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => onCopyProduct(p)}
                            aria-label="Satırı kopyala"
                            title="Kopyala ve yeni tahmin satırı oluştur (farklı cari)"
                            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                          >
                            <Wand2 className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(rowIds)}
                            aria-label="Ürünü listeden çıkar"
                            title="Ürünü (tüm haftalar) sil"
                            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>

                  {/* Haftalar (açıkken) — aylık değerden türetilir, bilgi amaçlı.
                      Hafta bazında giriş ve silme yok: ay 4 EŞİT haftaya bölünüyor. */}
                  {open && p.weeks.map((w) => {
                    const wBase = parseFloat(baseAmountOf(w)) || 0
                    const wAmount = parseFloat(w.amount) || 0
                    return (
                      <tr key={w.id} className="border-b border-black/[0.04] bg-[#fcfcfd]">
                        <td className="px-2 py-1" />
                        <td className="py-1 pl-10 pr-3 text-[12px] text-subtle-foreground" colSpan={5}>
                          <span className="sticky left-10 inline-flex items-center gap-2">
                            <span className="h-3 w-px shrink-0 bg-black/15" />
                            Hafta {w.weekNo}
                          </span>
                        </td>
                        <td className="px-3 py-1 text-right text-[11.5px] tabular-nums text-violet-700/70">
                          {w.aiQty != null ? fmtQty(Number(w.aiQty) || 0) : <span className="text-subtle-foreground">—</span>}
                        </td>
                        <td className="px-3 py-1 text-right text-[11.5px] tabular-nums text-muted-foreground">
                          {fmtQty(Number(w.qty) || 0)}
                        </td>
                        <td className="px-3 py-1 text-right text-[11.5px] tabular-nums text-muted-foreground">
                          {!w.locked && wBase > 0
                            ? wBase.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                            : <span className="text-subtle-foreground">—</span>}
                        </td>
                        <td className="px-3 py-1 text-right text-[11.5px] tabular-nums text-muted-foreground">
                          {wAmount > 0
                            ? wAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
                            : <span className="text-subtle-foreground">—</span>}
                        </td>
                        <td className="px-3 py-1" />
                      </tr>
                    )
                  })}
                </Fragment>
              )
                  })}
                </Fragment>
              )
                  })}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}


// ────────────────────────────────────────────────────────────────────────────
// ProductCardMobile — telefonda bir ürün satırı (tablonun karşılığı)
// Aynı veri ve aynı eylemler: cari, rota, marj, AI önerisi, aylık miktar/tutar,
// kopyala, sil. Alanlar etiketli ve dokunmatik boyutta (≥44px); haftalar
// açılır bölümde. Kilitli satır salt-okunur.
// ────────────────────────────────────────────────────────────────────────────
function ProductCardMobile({
  p, monthKey, customers, productCustomers, routesOf,
  onCariChangeProduct, onCostGroupChange, onMarginChange, onMonthChange, onDeleteProduct, onCopyProduct,
}: {
  p: ProductGroup
  monthKey: string
  customers: Array<{ id: string; name: string | null }>
  productCustomers: Record<string, CariCandidate[]>
  routesOf: (pid: string, monthKey: string) => string[]
  onCariChangeProduct: (rowIds: string[], cariId: string, cariName: string) => void
  onCostGroupChange: (rowIds: string[], pid: string, monthKey: string, costGroup: string) => void
  onMarginChange: (rowIds: string[], marginPct: number | '') => void
  onMonthChange: (rowIds: string[], patch: { monthQty?: number; monthAmount?: number | '' }) => void
  onDeleteProduct: (rowIds: string[]) => void
  onCopyProduct: (p: ProductGroup) => void
}) {
  const rowIds = p.weeks.map((w) => w.id)
  const budgetBased = p.weeks.some((w) => w.aiBasis === 'budget')
  const fmtAmt = (v: number) => (v > 0 ? v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—')
  const label = 'block text-[12px] text-muted-foreground'
  return (
    <article className={`px-4 py-3.5 ${p.locked ? 'bg-slate-50' : ''}`} aria-label={`${p.pid} ${p.name}`}>
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[15px] font-semibold tabular-nums text-foreground">{p.pid}</span>
            {p.weeks.some((w) => w.manual) && (
              <Badge tone="blue"><PencilLine aria-hidden="true" className="h-3 w-3" strokeWidth={2.2} />Manuel</Badge>
            )}
            {!p.locked && p.fromErp && <Badge tone="green">ERP</Badge>}
            {p.locked && (
              <Badge tone="neutral"><Lock aria-hidden="true" className="h-3 w-3" strokeWidth={2.2} />Kilitli</Badge>
            )}
          </div>
          <p className="mt-0.5 text-[13px] leading-snug text-foreground/85">{p.name || '—'}</p>
        </div>
        {!p.locked && (
          <div className="-mr-2 -mt-1.5 flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => onCopyProduct(p)}
              aria-label={`${p.pid} satırını kopyala (farklı cari)`}
              className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground transition-colors active:bg-muted"
            >
              <Wand2 aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => onDeleteProduct(rowIds)}
              aria-label={`${p.pid} satırını sil`}
              className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground transition-colors active:bg-rose-50 active:text-rose-600"
            >
              <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      <div className="mt-2.5">
        <span className={label}>Cari hesabı</span>
        <div className="mt-1">
          {p.locked ? (
            <span className="text-[13px] font-semibold text-foreground">{p.cariId || 'cari yok'}{p.cariName ? ` · ${p.cariName}` : ''}</span>
          ) : (
            <CariPicker
              wide
              value={p.cariId}
              valueName={p.cariMixed ? 'Karışık' : p.cariName}
              candidates={productCustomers[p.pid] || []}
              customers={customers}
              onChange={(cariId, cariName) => onCariChangeProduct(rowIds, cariId, cariName)}
            />
          )}
        </div>
      </div>

      {!p.locked && (
        <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2.5">
          <div className="min-w-0">
            <span className={label}>Maliyet grubu</span>
            <div className="mt-1">
              <CostGroupPicker wide value={p.costGroup} options={routesOf(p.pid, monthKey)} onChange={(cg) => onCostGroupChange(rowIds, p.pid, monthKey, cg)} />
            </div>
          </div>
          <div>
            <span className={label}>Marj %</span>
            <div className="mt-1">
              <MonthValueInput value={p.marginPct} decimals={2} placeholder="0" widthClass="w-20 pointer-coarse:min-h-11" ariaLabel={`${p.pid} marj yüzdesi`} onCommit={(v) => onMarginChange(rowIds, v)} />
            </div>
          </div>
        </div>
      )}

      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <div>
          <span className={label}>Miktar (AI)</span>
          <p className="mt-1 flex min-h-11 items-center gap-1.5 text-[14px] font-semibold tabular-nums text-violet-700">
            {p.aiQty != null ? fmtQty(p.aiQty) : <span className="text-subtle-foreground">—</span>}
            {p.aiQty != null && budgetBased && (
              <Badge tone="green">Bütçe</Badge>
            )}
          </p>
        </div>
        <div>
          <span className={label}>Miktar (ton)</span>
          <div className="mt-1">
            {p.locked
              ? <p className="flex min-h-11 items-center text-[14px] font-bold tabular-nums text-foreground">{fmtQty(p.qty)}</p>
              : <MonthValueInput value={p.qty} decimals={3} widthClass="w-full pointer-coarse:min-h-11" ariaLabel={`${p.pid} aylık miktar (ton)`} onCommit={(v) => onMonthChange(rowIds, { monthQty: v === '' ? 0 : v })} />}
          </div>
        </div>
        <div>
          <span className={label}>Aylık tutar</span>
          <div className="mt-1">
            {p.locked
              ? <p className="flex min-h-11 items-center text-[14px] text-subtle-foreground">—</p>
              : <MonthValueInput value={p.baseAmount > 0 ? p.baseAmount : null} decimals={2} placeholder="—" widthClass="w-full pointer-coarse:min-h-11" ariaLabel={`${p.pid} aylık tutar (marj öncesi)`} onCommit={(v) => onMonthChange(rowIds, { monthAmount: v })} />}
            {!p.locked && p.unitPrice != null && (
              <span className="mt-0.5 block text-[11px] text-muted-foreground">{p.unitPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} /ton</span>
            )}
          </div>
        </div>
        <div>
          <span className={label}>Marjlı tutar</span>
          <p className="mt-1 flex min-h-11 flex-col justify-center text-[15px] font-semibold tabular-nums text-foreground">
            {fmtAmt(p.amount)}
            {!p.locked && !!p.marginPct && p.baseAmount > 0 && (
              <span className="text-[11px] font-semibold text-emerald-700">+%{p.marginPct.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} marj</span>
            )}
          </p>
        </div>
      </div>

      <details className="group mt-2">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[12px] font-semibold text-muted-foreground [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden="true" className="h-4 w-4 transition-transform duration-150 group-open:rotate-90" strokeWidth={2.2} />
          Haftalar
        </summary>
        <ul className="mb-1 space-y-1 rounded-lg bg-black/[0.035] px-3 py-2">
          {p.weeks.map((w) => (
            <li key={w.id} className="flex items-center justify-between text-[12px] tabular-nums">
              <span className="text-muted-foreground">Hafta {w.weekNo}</span>
              <span className="font-semibold text-foreground">{fmtQty(Number(w.qty) || 0)} ton · {fmtAmt(parseFloat(w.amount) || 0)}</span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// CostGroupPicker — teslim rotası (ERP maliyet grubu) seçimi
// Aylık tutar SEÇİLEN rotanın fiyat kalemlerinden hesaplanıyor, o yüzden bu
// alan bir görüntü tercihi değil: değiştirince tutar değişiyor.
// Sade bir <select>: seçenekler az (2-4 rota) ve aranacak bir şey yok —
// CariPicker'daki gibi portal combobox burada fazla olurdu.
// ────────────────────────────────────────────────────────────────────────────
function CostGroupPicker({ value, options, onChange, wide = false }: {
  value: string
  options: string[]
  onChange: (v: string) => void
  /** Telefon kartında tam genişlik */
  wide?: boolean
}) {
  // Seçenek yok: ya fiyat listesi henüz yüklenmedi ya da ERP'de o ürün+ay için
  // maliyet grubu tanımlı değil. Planda kayıtlı bir rota varsa yine de
  // gösteriyoruz — kullanıcı neyle hesaplandığını görebilsin.
  if (options.length === 0) {
    return value ? (
      <span
        className="inline-flex items-center rounded-md border border-border/60 bg-muted/25 px-2 py-0.5 text-[11px] font-semibold text-foreground/80"
        title="Fiyat listesi yüklenmeden seçenekler listelenemiyor; bu, planda kayıtlı rota."
      >
        {value}
      </span>
    ) : (
      <span
        className="text-[11px] italic text-subtle-foreground"
        title="Bu ürünün bu ayındaki fiyat kalemlerine ERP'de maliyet grubu (teslim rotası) tanımlanmamış"
      >
        —
      </span>
    )
  }
  // Plandaki rota artık fiyat listesinde yoksa kaybolmasın: seçeneklere eklenir
  // ve işaretlenir, aksi halde select sessizce başka bir rotayı gösterirdi.
  const stale = value && !options.includes(value)
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      title={stale
        ? `"${value}" fiyat listesinde artık yok — tutar hesaplanamıyor, bir rota seçin`
        : 'Teslim rotası — aylık tutar bu rotanın fiyat kalemlerinden hesaplanır'}
      aria-label="Maliyet grubu (teslim rotası)"
      className={`h-8 w-full cursor-pointer rounded-[7px] bg-card px-2 text-[13px] font-medium transition-colors hover:bg-zinc-50 pointer-coarse:min-h-11 ${wide ? '' : 'min-w-[120px] max-w-[170px]'} ${
        stale ? 'text-amber-700 shadow-[0_0_0_1px_rgba(217,119,6,0.5)]' : 'text-foreground shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)]'
      }`}
    >
      {stale && <option value={value}>{value} (listede yok)</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// CariPicker — aranabilir cari hesabı combobox (portal dropdown)
// Menü iki bölümlü: (1) ürünün geçmiş carileri (paya göre sıralı — tahminin kaynağı),
// (2) trader'ın tüm carileri. Ayrıca "Boş bırak" ile alan temizlenebilir.
// ────────────────────────────────────────────────────────────────────────────
function CariPicker({
  value, valueName, candidates, customers, onChange, labelledBy, wide = false,
}: {
  /** Telefon kartında tam genişlik */
  wide?: boolean
  value: string
  valueName: string
  candidates: CariCandidate[]
  customers: Array<{ id: string; name: string | null }>
  onChange: (cariId: string, cariName: string) => void
  /** Görünür etiketin id'si (form içinde) */
  labelledBy?: string
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [pos, setPos] = useState<{ x: number; top?: number; bottom?: number; w: number; maxH: number } | null>(null)

  // Açılır liste de pencere yığınına girer: Esc YALNIZ listeyi kapatır (içinde
  // bulunduğu "Manuel Kayıt" penceresini değil) ve odak düğmeye döner; Tab
  // listeyi kapatıp doğal sırayla ilerler (lib/useDialogA11y, trap: false).
  // Esc ve Tab'da odak önce cari düğmesine döner: Esc'te kullanıcı yerinde
  // kalır, Tab'da tarayıcı odağı düğmeden SONRAKİ alana taşır (doğal sıra).
  const close = () => { setOpen(false); btnRef.current?.focus() }
  useDialogA11y(menuRef, close, { open, trap: false, lockScroll: false, initialFocus: inputRef })

  useEffect(() => {
    if (!open || !btnRef.current) { setPos(null); return }
    const update = () => {
      const r = btnRef.current!.getBoundingClientRect()
      const vw = window.innerWidth
      // Klavye açıkken görünür alan küçülür (iOS/Android)
      const vh = window.visualViewport?.height ?? window.innerHeight
      // Cari adları uzun → geniş açılsın, ama dar telefonda ekrandan taşmasın
      const w = Math.min(Math.max(360, r.width * 2), 440, vw - 16)
      const x = Math.max(8, Math.min(r.left, vw - w - 8))
      const below = vh - r.bottom - 12
      const above = r.top - 12
      // Altta yer yoksa yukarı aç (sayfanın altındaki satırlar, açık klavye)
      if (below < 260 && above > below) {
        setPos({ x, bottom: window.innerHeight - r.top + 4, w, maxH: Math.min(400, above) })
      } else {
        setPos({ x, top: r.bottom + 4, w, maxH: Math.min(400, below) })
      }
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    window.visualViewport?.addEventListener('resize', update)
    const onDoc = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (btnRef.current?.contains(t)) return
      if (t.closest('[data-cari-menu]')) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      window.visualViewport?.removeEventListener('resize', update)
      document.removeEventListener('pointerdown', onDoc)
    }
  }, [open])

  const match = (id: string, name: string | null, s: string) =>
    !s ||
    String(id).toLocaleLowerCase('tr-TR').includes(s) ||
    String(name || '').toLocaleLowerCase('tr-TR').includes(s)

  const search = q.trim().toLocaleLowerCase('tr-TR')
  // Ürünün geçmiş carileri — menünün üstünde ayrı bölüm
  const filteredCandidates = useMemo(
    () => candidates.filter((c) => match(c.id, c.name, search)),
    [candidates, search],
  )
  // Tüm cariler — aday bölümünde zaten görünenler tekrarlanmaz
  const filtered = useMemo(() => {
    const candIds = new Set(filteredCandidates.map((c) => c.id))
    return customers.filter((c) => !candIds.has(c.id) && match(c.id, c.name, search))
  }, [customers, filteredCandidates, search])

  // Klavyeyle gezilecek düz seçenek listesi (başlıklar hariç)
  type Opt = { key: string; id: string; name: string | null; kind: 'clear' | 'cand' | 'all'; cand?: CariCandidate }
  const options = useMemo<Opt[]>(() => [
    ...(value ? [{ key: 'clear', id: '', name: null, kind: 'clear' as const }] : []),
    ...filteredCandidates.map((c) => ({ key: `cand-${c.id}`, id: c.id, name: c.name, kind: 'cand' as const, cand: c })),
    ...filtered.map((c) => ({ key: `all-${c.id}`, id: c.id, name: c.name, kind: 'all' as const })),
  ], [value, filteredCandidates, filtered])
  const activeIdx = Math.min(active, Math.max(0, options.length - 1))

  // Seçili carinin bu üründeki geçmiş payı ve miktarı (varsa) — tahminin gücünü
  // gösterir. Miktar revizyon madde 2 ile geldi; eski planlarda yok.
  const valueCand = useMemo(
    () => (value ? candidates.find((c) => c.id === value) ?? null : null),
    [candidates, value],
  )
  const valuePct = valueCand?.pct ?? null
  const valueQty = valueCand?.qty ?? null

  const pick = (id: string, name: string | null) => {
    onChange(id, name || '')
    setOpen(false)
    btnRef.current?.focus()
  }

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(activeIdx + 1, options.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(activeIdx - 1, 0)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1) }
    else if (e.key === 'Enter') {
      e.preventDefault()
      const o = options[activeIdx]
      if (o) pick(o.id, o.name)
    }
  }
  // Etkin seçenek görünür kalsın
  useEffect(() => {
    if (!open) return
    document.getElementById(`${listId}-${activeIdx}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIdx, listId])

  const optionCls = (i: number, selected: boolean) =>
    `flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-[13px] transition-colors pointer-coarse:py-3 ${
      i === activeIdx ? 'bg-muted/70' : ''} ${selected ? 'font-semibold text-primary' : 'text-foreground/85'}`
  let idx = -1

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => { setOpen((v) => !v); setQ(''); setActive(0) }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : `Cari hesabı: ${value ? `${value}${valueName ? ` ${valueName}` : ''}` : 'seçilmedi'}`}
        title={value
          ? `${value}${valueName ? ` · ${valueName}` : ''}${valuePct != null ? ` — bu ürünün geçmiş satışlarının %${valuePct.toFixed(1)}'i` : ''}${valueQty != null ? ` (${fmtHistQty(valueQty)}, son 3 yıl)` : ''}`
          : 'Cari seçilmedi — seçmek için tıkla'}
        className={`flex h-8 w-full ${wide ? '' : 'min-w-[190px] max-w-[230px]'} items-center gap-2 rounded-[7px] bg-card px-2 text-left text-[13px] transition-colors hover:bg-zinc-50 pointer-coarse:min-h-11 ${value ? 'shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)]' : 'shadow-[0_0_0_1px_rgba(15,23,42,0.11)] [box-shadow:inset_0_0_0_1px_rgba(15,23,42,0.18)]'}`}
      >
        <span
          aria-hidden="true"
          className="grid h-5 w-5 shrink-0 place-items-center rounded-md"
          style={value
            ? { background: 'rgba(30,70,122,0.08)', color: '#1e467a' }
            : { background: 'rgba(100,116,139,0.10)', color: '#475569' }}
        >
          <UserRound className="h-3 w-3" strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1 truncate">
          {value ? (
            <>
              <span className="font-bold text-foreground">{value}</span>
              {valueName && <span className="ml-1 font-normal text-muted-foreground">· {valueName}</span>}
            </>
          ) : (
            <span className="font-semibold italic text-subtle-foreground">Cari seç</span>
          )}
        </span>
        {valuePct != null && (
          <span className="shrink-0 rounded bg-muted/60 px-1 py-px text-[11px] font-bold tabular-nums text-muted-foreground">
            %{valuePct.toFixed(0)}
          </span>
        )}
        <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ${open ? 'rotate-180' : ''}`} strokeWidth={2} />
      </button>

      {open && pos && createPortal(
        <div
          ref={menuRef}
          data-cari-menu
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-pop animate-[dialogIn_150ms_var(--ease-out)]"
          // 9999: manuel ekleme modalı z-9998'de — menü onun ÜSTÜNDE olmalı, yoksa
          // opak kartın arkasında kalır ve modaldeki cari seçimi kullanılamaz.
          style={{ position: 'fixed', left: pos.x, top: pos.top, bottom: pos.bottom, width: pos.w, maxHeight: pos.maxH, zIndex: 9999 }}
        >
          <div className="shrink-0 border-b border-border/60 p-2">
            <label className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/20 px-2 py-1.5">
              <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
              <input
                ref={inputRef}
                autoFocus
                type="text"
                value={q}
                onChange={(e) => { setQ(e.target.value); setActive(0) }}
                onKeyDown={onInputKey}
                placeholder="Cari ara (kod / ad)…"
                aria-label="Cari ara"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={options.length > 0 ? `${listId}-${activeIdx}` : undefined}
                className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
              />
            </label>
          </div>
          <ul id={listId} role="listbox" aria-label="Cariler" className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
            {/* Alanı boşalt — trader cariyi henüz belirlemek istemiyorsa */}
            {value && (() => {
              const i = ++idx
              return (
                <li
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={false}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick('', null)}
                  onMouseEnter={() => setActive(i)}
                  className={`${optionCls(i, false)} font-semibold text-muted-foreground`}
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2.4} className="mt-0.5 shrink-0" aria-hidden="true" />
                  Boş bırak
                </li>
              )
            })()}

            {/* Ürünün geçmiş carileri — tahminin dayandığı liste */}
            {filteredCandidates.length > 0 && (
              <>
                <li role="presentation" className="flex items-baseline justify-between gap-2 px-3 pb-1 pt-2 text-[12px] font-medium text-muted-foreground">
                  <span>Bu ürünün geçmiş carileri</span>
                  <span className="font-medium normal-case tracking-normal">pay · miktar (son 3 yıl)</span>
                </li>
                {filteredCandidates.map((c) => {
                  const i = ++idx
                  const selected = c.id === value
                  return (
                    <li
                      key={`cand-${c.id}`}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={selected}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => pick(c.id, c.name)}
                      onMouseEnter={() => setActive(i)}
                      className={optionCls(i, selected)}
                    >
                      <span className="shrink-0 font-bold">{c.id}</span>
                      {c.name && <span className="min-w-0 flex-1 font-normal leading-snug text-muted-foreground">· {c.name}</span>}
                      {(c.pct != null || c.qty != null) && (
                        <span className="ml-auto flex shrink-0 items-center gap-1">
                          {c.pct != null && (
                            <span className="rounded bg-muted/60 px-1 py-px text-[11px] font-bold tabular-nums text-muted-foreground">
                              %{c.pct.toFixed(0)}
                            </span>
                          )}
                          {c.qty != null && (
                            <span className="rounded bg-primary/[0.07] px-1 py-px text-[11px] font-bold tabular-nums text-primary">
                              {fmtHistQty(c.qty)}
                            </span>
                          )}
                        </span>
                      )}
                      {selected && <CheckmarkBadgeMini />}
                    </li>
                  )
                })}
              </>
            )}

            {/* Trader'ın tüm carileri */}
            {filtered.length > 0 && (
              <>
                {filteredCandidates.length > 0 && (
                  <li role="presentation" className="mt-1 border-t border-border/60 px-3 pb-1 pt-2 text-[12px] font-medium text-muted-foreground">
                    Tüm cariler
                  </li>
                )}
                {filtered.map((c) => {
                  const i = ++idx
                  const selected = c.id === value
                  return (
                    <li
                      key={c.id}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={selected}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => pick(c.id, c.name)}
                      onMouseEnter={() => setActive(i)}
                      className={optionCls(i, selected)}
                    >
                      <span className="shrink-0 font-bold">{c.id}</span>
                      {c.name && <span className="min-w-0 flex-1 font-normal leading-snug text-muted-foreground">· {c.name}</span>}
                      {selected && <CheckmarkBadgeMini />}
                    </li>
                  )
                })}
              </>
            )}

            {options.length === 0 && (
              <li role="presentation" className="px-3 py-3 text-center text-[12px] italic text-muted-foreground">Sonuç yok</li>
            )}
          </ul>
        </div>,
        document.body,
      )}
    </>
  )
}

// Geçmiş satış miktarı (ton) — rozet kısa kalsın: 100 ton üstü tam sayı
function fmtHistQty(t: number): string {
  return `${t.toLocaleString('tr-TR', { maximumFractionDigits: t >= 100 ? 0 : 1 })} t`
}

function CheckmarkBadgeMini() {
  return <HugeiconsIcon icon={CheckmarkBadge02Icon} size={13} strokeWidth={2.2} className="ml-auto shrink-0 text-primary" />
}

// ────────────────────────────────────────────────────────────────────────────
// CopyRowModal — "Kopyala ve yeni tahmin satırı" sihirbazı.
// Aynı ürünü aynı ay içinde İKİNCİ bir cariye satmak için: kaynak satırın verisi
// aynen gelir, değiştirilebilir alanlar (cari + aylık miktar) sorulur. Kaynak
// satır DEĞİŞMEZ; yeni satır ayrı bir örnek olarak eklenir.
//
// Ürün ve ay bilinçli olarak SABİT: birim fiyat ürün+ay bazında geldiği için ay
// değişirse fiyatın yeniden sorgulanması gerekir. Başka ürün/ay için "Manuel
// Kayıt" akışı var.
// ────────────────────────────────────────────────────────────────────────────
function CopyRowModal({
  source, customers, candidates, existingCariIds, onClose, onSubmit,
}: {
  source: ProductGroup
  customers: Array<{ id: string; name: string | null }>
  candidates: CariCandidate[]
  existingCariIds: string[]
  onClose: () => void
  onSubmit: (patch: { cariId: string; cariName: string; monthQty: number }) => void
}) {
  const [cariId, setCariId] = useState('')
  const [cariName, setCariName] = useState('')
  const [qty, setQty] = useState(() => source.qty.toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 3 }))

  // Esc · odak tuzağı · odak dönüşü · kaydırma kilidi (lib/useDialogA11y)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogA11y(panelRef, onClose)

  const monthLabelText = source.weeks[0]?.period.split(' · ')[0] || ''
  const monthQty = parseTrNumber(qty)
  const validQty = Number.isFinite(monthQty) && monthQty > 0
  // Bölme ve tutar duplicateProductRows ile AYNI formül (splitMonthQty)
  const weekQtys = validQty ? splitMonthQty(monthQty) : []
  const weekQty = weekQtys[0] ?? 0
  const unitPrice = source.unitPrice
  const newAmount = unitPrice != null && validQty
    ? +weekQtys.reduce((s, q) => s + +(q * unitPrice).toFixed(2), 0).toFixed(2)
    : null
  // Aynı ürün + ay + cari tekrarına izin verilmez (SOP Faz I madde 5)
  const sameCari = !!cariId && existingCariIds.includes(cariId)
  const canSubmit = !!cariId && validQty && !sameCari

  return createPortal(
    <div className="fixed inset-0 z-[9998] grid items-end overscroll-contain sm:place-items-center sm:p-4">
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/40 animate-[fadeIn_180ms_var(--ease-out)]" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-modal animate-[sheetUp_280ms_var(--ease-drawer)] sm:max-h-[88dvh] sm:max-w-[520px] sm:rounded-2xl sm:pb-0 sm:animate-[dialogIn_180ms_var(--ease-out)]">
        <div aria-hidden="true" className="h-[3px]" style={{ background: 'linear-gradient(90deg, #1e467a 0%, #3b82f6 100%)' }} />

        <header className="flex items-center gap-2.5 border-b border-border/60 px-5 py-3.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Wand2 className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[15px] font-bold tracking-tight text-foreground">Kopyala ve Yeni Tahmin Satırı</h2>
            <p className="text-[11px] text-muted-foreground">Aynı ürün ve ay, farklı cari — kaynak satır değişmez</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2.2} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Kaynak satır — değişmeyen alanlar */}
          <div className="rounded-xl border border-border/60 bg-muted/20 px-3.5 py-3">
            <div className="text-[13px] font-medium text-foreground">
              Kaynak satır (değişmez)
            </div>
            <dl className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Ürün</dt>
                <dd className="min-w-0 truncate text-right font-semibold text-foreground">
                  {source.pid}{source.name ? ` · ${source.name}` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Ay</dt>
                <dd className="font-semibold text-foreground">{monthLabelText}</dd>
              </div>
              {source.seg && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Ürün grubu</dt>
                  <dd className="font-semibold text-foreground">{source.seg}</dd>
                </div>
              )}
              {/* Kopya, kaynağın rotasını ve dolayısıyla birim fiyatını taşır —
                  aynı ürün+ay olduğu için fiyat değişmiyor. */}
              {source.costGroup && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Maliyet grubu</dt>
                  <dd className="font-semibold text-foreground">{source.costGroup}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Mevcut cari</dt>
                <dd className="min-w-0 truncate text-right font-semibold text-foreground">
                  {source.cariId ? `${source.cariId}${source.cariName ? ` · ${source.cariName}` : ''}` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Mevcut miktar / tutar</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {source.qty.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ton
                  {source.amount > 0 && ` · ${source.amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`}
                </dd>
              </div>
            </dl>
          </div>

          {/* Değiştirilebilir alanlar */}
          <div>
            <label className="text-[13px] font-medium text-foreground">
              Yeni cari hesabı
            </label>
            <div className="mt-1.5">
              <CariPicker
                value={cariId}
                valueName={cariName}
                candidates={candidates}
                customers={customers}
                onChange={(id, name) => { setCariId(id); setCariName(name) }}
              />
            </div>
            {sameCari && (
              <p role="alert" className="mt-1.5 rounded-md bg-rose-50 px-2 py-1.5 text-[11px] font-semibold leading-relaxed text-rose-800">
                Bu cari bu ürün+ay için listede zaten var — aynı cariye ikinci satır açılamaz. Mevcut satırın miktarını düzenle ya da başka bir cari seç.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="copy-qty" className="text-[13px] font-medium text-foreground">
              Yeni satırın aylık miktarı (ton)
            </label>
            <input
              id="copy-qty"
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-card px-2.5 py-2 text-right text-[12.5px] font-bold tabular-nums text-foreground outline-none focus:border-primary/40"
            />
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Kaynak satırın miktarıyla geldi. Miktarı iki cari arasında bölüştürüyorsan
              kaynak satırın miktarını da listeden düşürmen gerekir — bu sihirbaz kaynağa dokunmaz.
            </p>
          </div>

          {/* Önizleme */}
          <div className="rounded-xl border border-primary/20 bg-primary/[0.04] px-3.5 py-3">
            <div className="text-[13px] font-medium text-primary">Oluşturulacak satır</div>
            <dl className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Cari</dt>
                <dd className="min-w-0 truncate text-right font-semibold text-foreground">
                  {cariId ? `${cariId}${cariName ? ` · ${cariName}` : ''}` : <span className="italic text-muted-foreground">seçilmedi</span>}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Haftalık miktar</dt>
                <dd className="font-semibold tabular-nums text-foreground">
                  {validQty ? `~${fmtQty(weekQty)} ton × ${WEEKS_PER_MONTH} hafta` : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-primary/15 pt-1.5">
                <dt className="font-semibold text-foreground">Aylık tutar (marj öncesi)</dt>
                <dd className="font-extrabold tabular-nums text-foreground">
                  {newAmount != null ? newAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—'}
                </dd>
              </div>
              {/* Marj yüzdesi kaynaktan taşınır (duplicateProductRows) */}
              {!!source.marginPct && newAmount != null && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Marjlı tutar (+%{source.marginPct.toLocaleString('tr-TR', { maximumFractionDigits: 2 })})</dt>
                  <dd className="font-semibold tabular-nums text-foreground">
                    {(+(newAmount * (1 + source.marginPct / 100)).toFixed(2)).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}
                  </dd>
                </div>
              )}
            </dl>
            {source.unitPrice == null && (
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                Kaynak satırda birim fiyat yok — yeni satırın tutarı da boş gelir, listede aylık tutarı elle girebilirsin.
              </p>
            )}
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-border/60 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-[7px] bg-card px-3 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)] transition-colors hover:bg-zinc-50"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSubmit({ cariId, cariName, monthQty })}
            className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-cta px-3.5 text-[13px] font-medium text-white shadow-[0_1px_1px_rgba(15,23,42,0.14)] transition-colors hover:bg-cta-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Wand2 className="h-3.5 w-3.5" strokeWidth={2.2} />
            Satırı oluştur
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}

// ────────────────────────────────────────────────────────────────────────────
// ManualAddModal — elle kayıt ekleme.
// Ürün listesi ve birim fiyat aynı Dataverse çağrısından gelir; ürün+ay seçilince
// fiyat varsa tutar canlı hesaplanır (tahmin satırlarıyla aynı formül).
// ────────────────────────────────────────────────────────────────────────────
function ManualAddModal({
  catalog, loading, error, onRetry, priceIndex, customers, existing, lockedMonths, hasAccount, hasTrader, onClose, onSubmit,
}: {
  catalog: CatalogItem[] | null
  loading: boolean
  error: string | null
  onRetry: () => void
  priceIndex: PriceIndex | null
  customers: Array<{ id: string; name: string | null }>
  existing: Row[]
  /** Kilitli aylar — kesinleşmiş, kayıt eklenemez (revizyon madde 6) */
  lockedMonths: Set<string>
  hasAccount: boolean
  hasTrader: boolean
  onClose: () => void
  onSubmit: (input: {
    pid: string; name: string; monthKey: string; monthQty: number
    cariId: string; cariName: string; unitPrice: number | null
  }) => void
}) {
  const months = useMemo(
    () => futureMonthKeys(12).filter((m) => !lockedMonths.has(m)),
    [lockedMonths],
  )
  const [pid, setPid] = useState('')
  const [monthKey, setMonthKey] = useState(months[0] || '')
  const [qty, setQty] = useState('')
  const [cariId, setCariId] = useState('')
  const [cariName, setCariName] = useState('')
  const [prodQuery, setProdQuery] = useState('')

  // Esc · odak tuzağı · odak dönüşü · kaydırma kilidi (lib/useDialogA11y)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogA11y(panelRef, onClose)

  const selected = catalog?.find((c) => c.pid === pid) || null
  // Önizleme birim fiyatı, satır oluşturulurken kullanılacak AYNI rotadan
  // gelmeli — aksi halde modalde görünen tutar kaydedilen tutardan farklı olurdu.
  const previewRoutes = pid && monthKey && priceIndex ? priceIndex.routesOf(pid, monthKey) : []
  const previewGroup = previewRoutes.includes(DEFAULT_COST_GROUP)
    ? DEFAULT_COST_GROUP
    : (previewRoutes[0] || '')
  // Birim maliyet MARJ HARİÇ — marj yüzdesi satır eklendikten sonra listede girilir
  const unitPrice = pid && monthKey && priceIndex
    ? priceIndex.get(pid, monthKey, previewGroup) : null
  const monthQty = parseTrNumber(qty)
  const validQty = Number.isFinite(monthQty) && monthQty > 0
  // Bölme buildManualRows ile BİREBİR aynı (splitMonthQty): her hafta ayrı
  // yuvarlanır, tutar haftalık tutarların toplamıdır. Aksi halde önizlemede
  // görülen tutar listeye yazılandan farklı çıkar.
  const weekQtys = validQty ? splitMonthQty(monthQty) : []
  const weekQty = weekQtys[0] ?? 0
  const monthAmount = unitPrice != null && validQty
    ? +weekQtys.reduce((s, q) => s + +(q * unitPrice).toFixed(2), 0).toFixed(2)
    : null
  // Haftalara bölünen efektif aylık miktar — yalnızca 3 ondalıktan fazla
  // girilirse sapar (bölme toplamı korur)
  const effectiveMonthQty = validQty ? +weekQtys.reduce((s, q) => s + q, 0).toFixed(3) : 0
  // Aynı ürün + ay + CARİ planda zaten varsa uyar (o satırın üzerine yazılacak —
  // tekrar yasak, SOP Faz I madde 5). Aynı ürün+ay başka carilerle varsa yeni
  // cari satırı olarak eklenir, onlara dokunulmaz.
  const sameCariOf = (r: Row) => String(r.cariId || '').trim() === cariId.trim()
  const duplicate = !!pid && existing.some((r) => !r.locked && r.pid === pid && r.monthKey === monthKey && sameCariOf(r))
  const otherCaris = !!pid && !duplicate && existing.some((r) => !r.locked && r.pid === pid && r.monthKey === monthKey)
  const canSubmit = !!pid && !!monthKey && validQty

  const filteredCatalog = useMemo(() => {
    const s = prodQuery.trim().toLocaleLowerCase('tr-TR')
    const list = catalog || []
    if (!s) return list
    return list.filter((c) =>
      c.pid.toLocaleLowerCase('tr-TR').includes(s) ||
      c.name.toLocaleLowerCase('tr-TR').includes(s))
  }, [catalog, prodQuery])
  // Uzun listeyi kısaltıyoruz ama SESSİZCE değil — kaç tanesinin gösterildiği yazılır
  const CATALOG_VISIBLE = 60
  const visibleCatalog = filteredCatalog.slice(0, CATALOG_VISIBLE)
  const hiddenCount = filteredCatalog.length - visibleCatalog.length

  return createPortal(
    <div className="fixed inset-0 z-[9998] grid items-end overscroll-contain sm:place-items-center sm:p-4">
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/40 animate-[fadeIn_180ms_var(--ease-out)]" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-modal animate-[sheetUp_280ms_var(--ease-drawer)] sm:max-h-[88dvh] sm:max-w-[560px] sm:rounded-2xl sm:pb-0 sm:animate-[dialogIn_180ms_var(--ease-out)]">
        <div aria-hidden="true" className="h-[3px]" style={{ background: 'linear-gradient(90deg, #1e467a 0%, #3b82f6 100%)' }} />

        <header className="flex items-center gap-2.5 border-b border-border/60 px-5 py-3.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <PencilLine className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[15px] font-bold tracking-tight text-foreground">Manuel Kayıt Ekle</h2>
            <p className="text-[11px] text-muted-foreground">Aylık miktar 4 eşit haftaya bölünür</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2.2} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {!hasAccount ? (
            <p className="rounded-lg bg-muted/30 px-3 py-2.5 text-[12px] text-muted-foreground">
              Ürün listesi için oturum gerekli — giriş yaptıktan sonra tekrar dene.
            </p>
          ) : !hasTrader ? (
            <p className="rounded-lg bg-muted/30 px-3 py-2.5 text-[12px] text-muted-foreground">
              Trader bilinmiyor. Satış Tahmini'nde bir trader hesapla, sonra manuel kayıt ekle.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Ürün */}
              <div>
                <label className="text-[13px] font-medium text-foreground">Ürün</label>
                {loading ? (
                  <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5 text-[12px] text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} />
                    Fiyat listesinden ürünler getiriliyor…
                  </div>
                ) : error ? (
                  <div className="mt-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5">
                    <p className="text-[11.5px] leading-relaxed text-rose-700">Ürün listesi alınamadı: {error}</p>
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-2 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Tekrar dene
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="mt-1.5 flex items-center gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2 focus-within:border-primary/35 focus-within:bg-card">
                      <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
                      <input
                        type="text"
                        autoFocus
                        value={prodQuery}
                        onChange={(e) => setProdQuery(e.target.value)}
                        placeholder="Ürün kodu veya adı ara…"
                        className="min-w-0 flex-1 border-0 bg-transparent text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground focus:outline-none focus:ring-0"
                      />
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-muted-foreground">
                        {filteredCatalog.length} / {(catalog || []).length} ürün
                      </span>
                    </label>
                    <ul className="mt-1.5 max-h-[168px] overflow-y-auto rounded-lg border border-border/60">
                      {filteredCatalog.length === 0 ? (
                        <li className="px-3 py-3 text-center text-[11.5px] italic text-muted-foreground">
                          {(catalog || []).length === 0 ? 'Fiyat tanımlı ürün bulunamadı' : 'Sonuç yok'}
                        </li>
                      ) : (
                        <>
                          {visibleCatalog.map((c) => (
                            <li key={c.pid}>
                              <button
                                type="button"
                                onClick={() => setPid(c.pid)}
                                aria-pressed={c.pid === pid}
                                className={`flex w-full items-baseline gap-2 px-3 py-1.5 text-left text-[12px] transition-colors ${
                                  c.pid === pid ? 'bg-primary/8 font-semibold text-primary' : 'text-foreground/85 hover:bg-muted/40'}`}
                              >
                                <span className="shrink-0 font-bold tabular-nums">{c.pid}</span>
                                <span className="min-w-0 flex-1 truncate font-normal text-muted-foreground">{c.name || '—'}</span>
                                {c.pid === pid && <CheckmarkBadgeMini />}
                              </button>
                            </li>
                          ))}
                          {hiddenCount > 0 && (
                            <li className="border-t border-border/60 px-3 py-2 text-center text-[11px] italic text-muted-foreground">
                              +{hiddenCount} ürün daha — aramayı daraltın
                            </li>
                          )}
                        </>
                      )}
                    </ul>
                  </>
                )}
              </div>

              {/* Ay + miktar */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ma-month" className="text-[13px] font-medium text-foreground">Ay</label>
                  <select
                    id="ma-month"
                    value={monthKey}
                    onChange={(e) => setMonthKey(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-border bg-card px-2.5 py-2 text-[12.5px] font-semibold text-foreground outline-none focus:border-primary/40"
                  >
                    {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ma-qty" className="text-[13px] font-medium text-foreground">Aylık Miktar (ton)</label>
                  <input
                    id="ma-qty"
                    type="text"
                    inputMode="decimal"
                    enterKeyHint="done"
                    autoComplete="off"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full rounded-lg border border-border bg-card px-2.5 py-2 text-right text-[12.5px] font-bold tabular-nums text-foreground outline-none focus:border-primary/40"
                  />
                </div>
              </div>

              {/* Cari */}
              <div>
                <label className="text-[13px] font-medium text-foreground">Cari Hesabı</label>
                <div className="mt-1.5">
                  <CariPicker
                    value={cariId}
                    valueName={cariName}
                    candidates={[]}
                    customers={customers}
                    onChange={(id, name) => { setCariId(id); setCariName(name) }}
                  />
                </div>
                {customers.length === 0 && (
                  <p className="mt-1 text-[11px] italic text-muted-foreground">
                    Cari listesi plan ile birlikte gelir — boş bırakıp sonra doldurabilirsin
                  </p>
                )}
              </div>

              {/* Özet */}
              <div className="rounded-xl border border-border/60 bg-muted/20 px-3.5 py-3">
                <div className="text-[13px] font-medium text-foreground">Önizleme</div>
                <dl className="mt-2 space-y-1.5 text-[12px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Ürün</dt>
                    <dd className="min-w-0 truncate text-right font-semibold text-foreground">
                      {pid ? `${pid}${selected?.name ? ` · ${selected.name}` : ''}` : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Haftalık miktar</dt>
                    <dd className="font-semibold tabular-nums text-foreground">
                      {validQty
                        ? `~${fmtQty(weekQty)} ton × ${WEEKS_PER_MONTH} hafta`
                        : '—'}
                    </dd>
                  </div>
                  {/* Yuvarlama sapması varsa gizlemek yerine göster */}
                  {validQty && effectiveMonthQty !== monthQty && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Listeye yazılacak miktar</dt>
                      <dd className="font-semibold tabular-nums text-amber-700">
                        {fmtQty(effectiveMonthQty)} ton
                        <span className="ml-1 font-normal text-muted-foreground">(haftaya bölünme)</span>
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Birim fiyat</dt>
                    <dd className="font-semibold tabular-nums text-foreground">
                      {unitPrice != null
                        ? `${unitPrice.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} /ton`
                        : <span className="italic text-muted-foreground">fiyat listesinde yok</span>}
                    </dd>
                  </div>
                  {/* Birim fiyat SEÇİLEN rotadan geliyor — hangisi olduğu
                      görünmezse trader tutarın nereden çıktığını bilemez.
                      Satır eklendikten sonra listeden değiştirilebiliyor. */}
                  {previewRoutes.length > 0 && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Maliyet grubu</dt>
                      <dd className="min-w-0 text-right">
                        <span className="font-semibold text-foreground">{previewGroup}</span>
                        {previewRoutes.length > 1 && (
                          <span className="ml-1 text-[11px] text-muted-foreground">
                            (+{previewRoutes.length - 1} rota · listeden değiştirilebilir)
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3 border-t border-border/60 pt-1.5">
                    <dt className="font-semibold text-foreground">Aylık tutar (marj öncesi)</dt>
                    <dd className="font-extrabold tabular-nums text-foreground">
                      {monthAmount != null ? monthAmount.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : '—'}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  Marj yüzdesi satır eklendikten sonra listede, maliyet grubunun sağındaki alandan girilir.
                </p>
                {unitPrice == null && pid && monthKey && !loading && (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    Bu ürünün seçilen ayı kapsayan fiyat kaydı yok — tutar boş eklenir, listede aylık tutarı elle girebilirsin.
                  </p>
                )}
                {lockedMonths.size > 0 && (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    Kilitli aylar ({[...lockedMonths].sort().map(monthLabel).join(', ')}) listede yok — kesinleşmiş aya kayıt eklenemez.
                  </p>
                )}
                {duplicate && (
                  <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] font-semibold leading-relaxed text-amber-800">
                    Bu ürün seçilen ayda bu cari{cariId ? '' : ' (boş cari)'} için listede zaten var — eklerseniz o satırın üzerine manuel kayıt olarak yazılır (aynı cariye ikinci satır açılmaz).
                  </p>
                )}
                {otherCaris && (
                  <p className="mt-2 rounded-md bg-sky-50 px-2 py-1.5 text-[11px] font-semibold leading-relaxed text-sky-800">
                    Bu ürün seçilen ayda başka carilerle listede var — bu kayıt yeni bir cari satırı olarak eklenir, diğerleri değişmez.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-border/60 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-[7px] bg-card px-3 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_rgba(15,23,42,0.11),0_1px_1px_rgba(15,23,42,0.05)] transition-colors hover:bg-zinc-50"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSubmit({
              pid,
              name: selected?.name || '',
              monthKey,
              monthQty,
              cariId,
              cariName,
              unitPrice,
            })}
            className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-cta px-3.5 text-[13px] font-medium text-white shadow-[0_1px_1px_rgba(15,23,42,0.14)] transition-colors hover:bg-cta-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            Listeye ekle
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}

// ────────────────────────────────────────────────────────────────────────────
function EmptyPlan({ onManualAdd }: { onManualAdd: () => void }) {
  return (
    <div className="space-y-4">
      <section
        className="relative overflow-hidden rounded-2xl"
        style={{ background: 'linear-gradient(135deg, #0a1f4a 0%, #1e467a 55%, #1d4ed8 100%)' }}
      >
        <div aria-hidden="true" className="h-[3px]" style={{ background: 'linear-gradient(90deg, #f07a23 0%, #fbbf24 50%, #f07a23 100%)' }} />
        <div className="relative px-5 py-12 text-center md:px-8 md:py-16">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl text-white shadow-[0_10px_32px_-8px_rgba(0,0,0,0.40)]" style={{ background: 'linear-gradient(135deg, #f07a23 0%, #fbbf24 100%)' }}>
            <HugeiconsIcon icon={Calendar03Icon} size={38} strokeWidth={1.6} />
          </div>
          <h2 className="mt-5 text-[22px] font-extrabold tracking-tight text-white md:text-[26px]">Henüz tahmin aktarılmadı</h2>
          <p className="mx-auto mt-3 max-w-xl text-[13px] leading-relaxed text-slate-200/90 md:text-[14px]">
            Satış Tahmini sayfasında bir trader seçip <strong className="text-amber-200">Hesapla</strong> yaptıktan sonra
            <strong className="text-amber-200"> Aktar</strong> butonuna bas. O anki filtre ve seçili modele göre ürünlerin
            ay/hafta bazlı tahmin miktarları buraya aktarılır — miktar ve tutarı düzenleyebilirsin.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={onManualAdd}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-[12.5px] font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur transition hover:bg-white/20"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              Manuel kayıt ekle
            </button>
            <p className="mt-2 text-[11px] text-slate-300/80">
              Tahmin beklemeden elle de kayıt girebilirsin
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border/60 px-5 py-4 md:px-6 md:py-5" style={{ background: 'linear-gradient(135deg, rgba(30,70,122,0.05), rgba(59,130,246,0.03))' }}>
        <div className="flex flex-wrap items-center gap-3">
          <HugeiconsIcon icon={CheckmarkBadge02Icon} size={18} strokeWidth={1.9} color="#f07a23" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-bold text-foreground">Nasıl çalışır?</div>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
              Miktar aylık girilir ve 4 eşit haftaya bölünür. Ürün grubu (L3) otomatik gelir; ürünün
              aylık tahmini, carilerin son 3 yıldaki satış payına göre cari satırlarına bölünür — cariyi
              değiştirebilir veya boş bırakabilirsin, aynı ürün+ay için aynı cari iki kez olamaz.
              "Aylık Miktar (AI)" AI'ın önerisidir ve ERP'ye gitmez; ERP'ye "Aylık Miktar (ton)" gider.
              ERP'de o ay için daha önce yaptığın tahmin varsa ton alanına o gelir.
              Tutar, fiyat listesindeki ton başına birim maliyet ile miktarın çarpımıdır; satıra
              girdiğin marj yüzdesi bunun üstüne eklenir ve ERP'ye marjlı tutar gider. Kesinleştirdiğinde
              takip eden {LOCK_MONTHS_AHEAD} ay kilitlenir.
              Tüm değişiklikler tarayıcında saklanır.
            </p>
          </div>
          <HugeiconsIcon icon={PackageIcon} size={20} strokeWidth={1.6} color="#1e467a" className="hidden sm:block" />
        </div>
      </section>
    </div>
  )
}
