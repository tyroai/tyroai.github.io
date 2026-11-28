// ════════════════════════════════════════════════════════════════════════════
// PricingPage — Fiyat Yönetimi (Dataverse READ-ONLY görüntüleyici)
// ────────────────────────────────────────────────────────────────────────────
// Fiyatlar ÜRÜN BAZLI (revizyon madde 5): sayfaya her girişte Dataverse'ten tüm
// ürünlerin fiyat başlıkları ve maliyet satırları (maliyet türü + tutar + para
// birimi + dönem) okunur ve akordiyon kartlar halinde gösterilir. Satış
// Tahmini'nde en son HESAPLANAN trader(lar) home snapshot'ta tutulur; bu kodlar
// yalnızca TERCİH — aynı ürünün birden fazla trader başlığı varsa hangisinin
// gösterileceğini belirler.
//
// MARJ BU SAYFADA YOK (revizyon madde 4): fiyat yalnızca maliyetten oluşuyor;
// marj Tahmin Listesi'nde satır bazında YÜZDE olarak giriliyor. ERP'de kalmış
// eski marj kalemleri (pricingDataverse → legacyMarginLines) ne listede ne de
// herhangi bir toplamda yer alıyor; kartta yalnızca sayısı sessiz bir notla
// belirtiliyor.
// ════════════════════════════════════════════════════════════════════════════

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronRight, RefreshCw, AlertTriangle, Package, Info, Tag, Layers, CheckCircle2, Coins, CalendarRange, Route } from 'lucide-react'
import { PageHeader, Surface, Button, Badge, SearchField, EmptyState, LoadingState, Notice, SectionHeader, IconChip } from './ui'
import { useMsal } from '../lib/forecast/msalContext.jsx'
import { useHomeSnapshot } from '../lib/forecast/homeSnapshot.js'
import { MONTHS_TR_FULL } from '../lib/forecast/format.js'
import { loadPriceSheetsWithMeta, sheetTotals, isCommonCostGroup, type DvPriceSheet, type DvPriceLine, type SheetTotal, type PriceSheetsMeta } from '../lib/forecast/pricingDataverse'

function fmtAmount(n: number): string {
  return n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
}
function totalsToLabel(totals: SheetTotal[]): string {
  if (totals.length === 0) return '—'
  return totals.map((t) => `${fmtAmount(t.amount)} ${t.currency}`).join('  +  ')
}
// TZ-güvenli: ISO string'in tarih kısmını doğrudan biçimlendir (00:00Z kaymasını önler)
function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso
}
function monthLabelOf(iso: string | null): string {
  if (!iso) return '—'
  const m = String(iso).match(/^(\d{4})-(\d{2})/)
  if (!m) return iso
  const idx = parseInt(m[2], 10) - 1
  return `${MONTHS_TR_FULL[idx] || m[2]} ${m[1]}`
}

/** ISO tarihin ay anahtarı — 'YYYY-MM'. TZ-güvenli (string kesme). */
function ymOf(iso: string | null): string {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})/)
  return m ? `${m[1]}-${m[2]}` : ''
}
/** 'YYYY-MM' → bir sonraki ay */
function nextYm(ym: string): string {
  let y = parseInt(ym.slice(0, 4), 10)
  let mo = parseInt(ym.slice(5, 7), 10) + 1
  if (mo > 12) { mo = 1; y += 1 }
  return `${y}-${String(mo).padStart(2, '0')}`
}
/** Ayın ilk/son günü, ERP'nin kullandığı biçimde ('YYYY-MM-DDT00:00:00Z') */
function monthBounds(ym: string): { start: string; end: string } {
  const y = parseInt(ym.slice(0, 4), 10)
  const mo = parseInt(ym.slice(5, 7), 10)
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  return {
    start: `${ym}-01T00:00:00Z`,
    end: `${ym}-${String(last).padStart(2, '0')}T00:00:00Z`,
  }
}
/** Kalem tek bir ayın tamamını mı kapsıyor, yoksa aya mı taşıyor? */
function spansBeyondMonth(l: DvPriceLine, ym: string): boolean {
  const s = ymOf(l.startDate)
  const e = ymOf(l.endDate) || s
  return s !== ym || e !== ym
}

/**
 * Kalem birden fazla ayı kapsıyorsa geçerlilik aralığını gösterir. Ay bazlı
 * gruplamadan sonra aynı kalem birkaç ayda birden görünüyor; rozet olmadan
 * kullanıcı bunu tekrar eden ayrı kayıtlar sanıyor.
 */
function SpanBadge({ line, ym }: { line: DvPriceLine; ym: string }) {
  if (!spansBeyondMonth(line, ym)) return null
  // Çakışan kayıt ayıklamasında aralığı daraltılan kalem: ERP'deki gerçek aralık
  // daha geniş, ama daha yeni bir kayıt bazı ayları devralmış (SOP Faz I madde 3).
  const title = line.trimmedFrom
    ? `Bu kalem ERP'de ${fmtDate(line.trimmedFrom.startDate)} – ${fmtDate(line.trimmedFrom.endDate)} aralığı için tanımlı. Aynı kalem ve ay için daha yeni bir kayıt olduğundan burada yalnızca ${fmtDate(line.startDate)} – ${fmtDate(line.endDate)} arasında geçerli (en son girilen veri esas alınır). ERP'deki eski kayıt silinmedi.`
    : `Bu kalem ${fmtDate(line.startDate)} – ${fmtDate(line.endDate)} aralığı için tanımlı ve kapsadığı her ayda görünür. Tek bir ERP kaydıdır — değiştirmek tüm aylara yansır.`
  return (
    <span
      title={title}
      className="ml-2 hidden text-[11.5px] tabular-nums text-subtle-foreground sm:inline"
    >
      {fmtDate(line.startDate)} – {fmtDate(line.endDate)}
    </span>
  )
}

// Dönem içindeki ERP kalemlerinin maliyet grubu kırılımı.
// UYARLANABİLİR: ERP mserp_costtypegroup'u kademeli dolduruyor. Dönemdeki
// HİÇBİR kalemde grup yoksa gruplama açılmıyor ve liste bugünkü gibi düz
// kalıyor — tek bir "Grup tanımsız" başlığı altına her şeyi toplamak boş bir
// kırılım katmanı eklemekten ibaret olurdu. Alan doldukça kırılım kendiliğinden
// devreye giriyor, yeni deploy gerekmiyor.
type CostGroup = {
  name: string          // her zaman dolu — grubu olmayanlar ungroupedLines'ta
  /** Rotanın kendi kalemleri + ortak kalemler (Satınalma vb.) */
  lines: DvPriceLine[]
  /** Bu satırlardan hangileri ORTAK — ekranda "ortak" rozetiyle işaretlenir */
  commonIds: Set<string>
  totals: SheetTotal[]
  /**
   * Rotanın toplamı (tek para birimindeyse; değilse null). Rota karşılaştırması
   * ve "en uygun" işareti bundan — kur çevrimi olmadığı için karışık para
   * birimli rota karşılaştırılamaz.
   */
  total: number | null
}

// Aktif kalemleri para birimine göre topla. Kur çevrimi YOK — Tahmin
// Listesi'ndeki buildPriceAmountIndex de bir dönemi kur çevirmeden topluyor.
function totalsOf(lines: DvPriceLine[]): SheetTotal[] {
  const byCur = new Map<string, number>()
  for (const l of lines) {
    if (l.active) byCur.set(l.currency, (byCur.get(l.currency) || 0) + l.amount)
  }
  return [...byCur.entries()].map(([currency, amount]) => ({ currency, amount }))
}

// Bir başlığın maliyet satırlarını ay bazında gruplar
type PeriodGroup = {
  /** Ay anahtarı 'YYYY-MM' — sıralama da bununla */
  key: string
  monthLabel: string
  rangeLabel: string
  lines: DvPriceLine[]
  totals: SheetTotal[]
  /** ROTA grupları — her biri kendi kalemleri + ortak kalemleri içerir */
  costGroups: CostGroup[]
  /**
   * Rota başlığı altına girmeyen kalemler — başlıksız, düz satır olarak basılır.
   * Rota varsa: grubu tanımsız kalemler. Hiç rota yoksa: ortak ('General')
   * kalemler dahil dönemin tüm kalemleri.
   */
  ungroupedLines: DvPriceLine[]
  /** Rota toplamlarının aralığı (tek para biriminde). Rota yoksa null. */
  routeRange: { min: number; max: number; currency: string; count: number } | null
}
/**
 * Maliyet satırlarını AYA göre gruplar. Bir kalem geçerlilik aralığının
 * kapsadığı HER ayda görünür.
 *
 * ESKİDEN tam (başlangıç, bitiş) çiftine göre gruplanıyordu. ERP'de yıllık
 * yazılan kalemler (ör. 323057 · Gümrük/Müşavir · 01.09.2026–01.03.2027) bu
 * yüzden yalnızca BAŞLANGIÇ ayında görünüyor, sonraki aylarda kayboluyordu:
 * Ekim'de 13 kalem olması gerekirken 7 çıkıyordu ve Mart 2027 hiç açılmıyordu.
 * Aynı ayda iki ayrı "Eylül 2026" başlığı belirmesi de bunun sonucuydu.
 *
 * Ölçüt Tahmin Listesi'ndeki buildPriceAmountIndex ile AYNI olmalı
 * (startYm <= ay <= endYm) — aksi halde ekranda gösterilen kalemler, aylık
 * tutarı üreten kalemlerle örtüşmez ve rota toplamı da eksik hesaplanır.
 *
 * Girdi yalnızca MALİYET kalemleri: eski marj satırları pricingDataverse'te
 * ayrıldı (legacyMarginLines), buraya hiç gelmiyor.
 */
function groupByPeriod(lines: DvPriceLine[]): PeriodGroup[] {
  const map = new Map<string, PeriodGroup>()
  const ensure = (ym: string): PeriodGroup => {
    let g = map.get(ym)
    if (!g) {
      const b = monthBounds(ym)
      g = {
        key: ym,
        monthLabel: monthLabelOf(b.start),
        rangeLabel: `${fmtDate(b.start)} – ${fmtDate(b.end)}`,
        lines: [],
        totals: [],
        costGroups: [],
        ungroupedLines: [],
        routeRange: null,
      }
      map.set(ym, g)
    }
    return g
  }
  for (const l of lines) {
    const startYm = ymOf(l.startDate)
    if (!startYm) continue
    const endYm = ymOf(l.endDate) || startYm
    // Kapsanan her aya ekle. Bozuk veriye karşı üst sınır: 120 ay.
    let ym = startYm
    for (let i = 0; ym <= endYm && i < 120; i++) {
      ensure(ym).lines.push(l)
      ym = nextYm(ym)
    }
  }
  const groups = [...map.values()]
  for (const g of groups) {
    g.lines.sort((a, b) => a.costType.localeCompare(b.costType, 'tr'))
    g.totals = totalsOf(g.lines)

    // ROTA grupları + ORTAK kalemler (bkz. pricingDataverse'teki semantik notu).
    // Rotalar alternatif olduğu için her birinin toplamı "ortak maliyetler +
    // o limanın lojistiği" olmalı. ORTAK olan: 'General' grubundaki kalemler
    // (Satınalma) — her rotanın içinde "ortak" rozetiyle tekrar gösteriliyor.
    //
    // "Grup tanımsız" diye bir başlık AÇMIYORUZ: ERP alanı kademeli dolduruyor,
    // o başlık listeyi anlamsız bir kovaya toplardı. Grubu olmayanlar başlıksız
    // düz satır olarak altta kalıyor.
    const commonLines = g.lines.filter((l) => isCommonCostGroup(l.costGroup))
    const commonIds = new Set(commonLines.map((l) => l.id))

    const byGroup = new Map<string, DvPriceLine[]>()
    for (const l of g.lines) {
      if (!l.costGroup || isCommonCostGroup(l.costGroup)) continue
      if (!byGroup.has(l.costGroup)) byGroup.set(l.costGroup, [])
      byGroup.get(l.costGroup)!.push(l)
    }

    if (byGroup.size > 0) {
      g.costGroups = [...byGroup.entries()]
        .map(([name, own]) => {
          // Ortak kalemler her rotanın ALTINDA, kendi kalemlerinden sonra
          const lines = [...own, ...commonLines]
          const totals = totalsOf(lines)
          // Karşılaştırma yalnızca tek para biriminde anlamlı (kur çevrimi yok)
          const total = totals.length === 1 ? totals[0].amount : null
          return { name, lines, commonIds, totals, total }
        })
        .sort((a, b) => {
          // En UCUZ rota üstte — trader'ın ilk bakışta arayacağı şey bu.
          if (a.total != null && b.total != null) return a.total - b.total
          if (a.total != null) return -1
          if (b.total != null) return 1
          return a.name.localeCompare(b.name, 'tr')
        })

      // Ay başlığı aralığı: rota toplamlarının en düşüğü ve en yükseği.
      // Rotalar birbirinin alternatifi — toplanmazlar.
      const amounts = g.costGroups
        .map((cg) => cg.total)
        .filter((v): v is number => v != null)
      if (amounts.length > 0) {
        const cur = g.costGroups.find((cg) => cg.totals.length === 1)?.totals[0].currency || ''
        g.routeRange = {
          min: Math.min(...amounts),
          max: Math.max(...amounts),
          currency: cur,
          count: g.costGroups.length,
        }
      }
      // Satınalma gibi ortak kalemler rotaların İÇİNDE gösteriliyor; düz
      // listede yalnızca grubu hiç tanımsız olanlar kalıyor.
      g.ungroupedLines = g.lines.filter((l) => !l.costGroup)
    } else {
      // Hiç rota yok → ortak kova da dahil her şey düz liste. (Ortak kalemler
      // ay toplamına giriyor; listede de görünmeleri gerekiyor.)
      g.ungroupedLines = g.lines
    }
  }
  groups.sort((a, b) => a.key.localeCompare(b.key))
  return groups
}
function fmtTime(ts: number | null): string {
  if (!ts) return ''
  try { return new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) } catch { return '' }
}

type SnapshotLite = { traderCodes?: string[]; traderNames?: string[]; traderCode?: string; traderName?: string } | null

export function PricingPage() {
  const { account } = useMsal()
  const snapshot = useHomeSnapshot() as SnapshotLite

  // Son hesaplanan trader kodları/adları (home snapshot). useMemo → kimlik stabil.
  const traderCodes = useMemo<string[]>(() => {
    const codes = Array.isArray(snapshot?.traderCodes) && snapshot!.traderCodes!.length
      ? snapshot!.traderCodes!
      : (snapshot?.traderCode && snapshot.traderCode !== '—' ? [snapshot.traderCode] : [])
    return [...new Set(codes.map((c) => String(c || '').trim()).filter(Boolean))]
  }, [snapshot])
  const traderCodesKey = traderCodes.join('+')

  const [sheets, setSheets] = useState<DvPriceSheet[]>([])
  const [priceMeta, setPriceMeta] = useState<PriceSheetsMeta | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFetched, setLastFetched] = useState<number | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [query, setQuery] = useState('')
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  // Otomatik açma sezgisi yalnızca ilk yüklemede/trader değişiminde uygulanır —
  // manuel yenilemede kullanıcının açtığı kartlar kapanmasın.
  const expandInitedKeyRef = useRef<string | null>(null)

  // Sayfaya her giriş (mount) + trader değişimi + manuel yenile → Dataverse'ten oku.
  // Fiyatlar ÜRÜN BAZLI (revizyon madde 5): trader seçimi gerekmiyor, tüm
  // ürünler gelir. Trader yalnızca geçiş döneminde (ERP aynı ürün için birden
  // fazla trader başlığı tutarken) hangi başlığın gösterileceğini belirler.
  useEffect(() => {
    if (!account) return
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const { sheets: data, meta } = await loadPriceSheetsWithMeta(account, traderCodes)
        if (cancelled) return
        setSheets(data)
        setPriceMeta(meta)
        setLastFetched(Date.now())
        // Tek trader/az kart ise ilk kartı otomatik aç (sadece ilk kez)
        if (expandInitedKeyRef.current !== traderCodesKey) {
          expandInitedKeyRef.current = traderCodesKey
          setExpandedIds(data.length <= 3 ? new Set(data.map((s) => s.id)) : new Set())
        }
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : String(e))
        setSheets([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [account, traderCodesKey, refreshTick]) // eslint-disable-line react-hooks/exhaustive-deps

  // Arama yalnızca MALİYET kalemlerinde — eski marj satırları sheet.lines'ta yok,
  // "marj" araması gizlenmiş satırları geri getirmesin.
  const filteredSheets = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    if (!q) return sheets
    return sheets.filter((s) =>
      // Trader aranmaz — ekranda gösterilmiyor, fiyat ürün bazlı
      [s.itemId, s.itemName, ...s.lines.map((l) => l.costType)]
        .some((f) => String(f || '').toLocaleLowerCase('tr-TR').includes(q)))
  }, [sheets, query])

  // Üst istatistikler — yalnızca maliyet kalemleri. Eski marj satırları
  // pricingDataverse'te ayrıldığı için (legacyMarginLines) burada sayılmıyor.
  const stats = useMemo(() => {
    let lineCount = 0, activeCount = 0
    const byCur = new Map<string, number>()
    for (const s of sheets) {
      for (const l of s.lines) {
        lineCount++
        if (l.active) { activeCount++; byCur.set(l.currency, (byCur.get(l.currency) || 0) + l.amount) }
      }
    }
    const totals: SheetTotal[] = [...byCur.entries()].map(([currency, amount]) => ({ currency, amount }))
    return { sheetCount: sheets.length, lineCount, activeCount, totals }
  }, [sheets])

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const hasData = sheets.length > 0

  return (
    <div className="space-y-4">
      <PageHeader
        icon={<Tag className="h-5 w-5" strokeWidth={2} />}
        tone="blue"
        title="Ürün maliyetleri"
        meta={<Badge tone="neutral">Salt okunur</Badge>}
        subtitle={<>ERP maliyet kalemleri · marj hariç, her trader için aynı{lastFetched && <> · {fmtTime(lastFetched)} itibarıyla</>}</>}
        actions={!!account && (
          <Button
            onClick={() => setRefreshTick((t) => t + 1)}
            loading={loading}
            icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />}
          >
            Yenile
          </Button>
        )}
        stats={hasData ? [
          { label: 'Ürün', value: stats.sheetCount.toLocaleString('tr-TR'), icon: <Package className="h-3.5 w-3.5" strokeWidth={2} />, tone: 'blue' },
          { label: 'Maliyet kalemi', value: stats.lineCount.toLocaleString('tr-TR'), icon: <Layers className="h-3.5 w-3.5" strokeWidth={2} />, tone: 'indigo' },
          { label: 'Aktif kalem', value: stats.activeCount.toLocaleString('tr-TR'), icon: <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />, tone: 'green' },
          { label: 'Toplam (aktif)', value: stats.totals.length === 1 ? fmtAmount(stats.totals[0].amount) : totalsToLabel(stats.totals), hint: stats.totals.length === 1 ? stats.totals[0].currency : undefined, icon: <Coins className="h-3.5 w-3.5" strokeWidth={2} />, tone: 'blue' },
        ] : undefined}
      />

      {/* Çakışan maliyet kalemleri (SOP Faz I madde 3): oluşturulma tarihi ERP'den
          okunamadıysa hangisinin yeni olduğu bilinmiyor — çakışmalar ayıklanmadı. */}
      {account && !error && hasData && priceMeta && !priceMeta.createdAtAvailable && (
        <Notice>
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={2} />
          <span>
            <span className="font-semibold">Çakışan kalemler ayıklanamadı.</span>{' '}
            ERP'den oluşturulma tarihi okunamadı; aynı kalem ve ay için birden fazla kayıt varsa hepsi gösteriliyor ve toplanıyor.
          </span>
        </Notice>
      )}

      {!account ? (
        <EmptyState title="Oturum gerekli" message="Fiyat verilerini görmek için giriş yap." />
      ) : loading && sheets.length === 0 ? (
        <LoadingState label="Fiyat verileri yükleniyor…" />
      ) : error ? (
        <EmptyState
          tone="error"
          icon={<AlertTriangle className="h-5 w-5" strokeWidth={2} />}
          title="Fiyat verileri alınamadı"
          message={error}
          action={<Button variant="primary" onClick={() => setRefreshTick((t) => t + 1)}>Tekrar dene</Button>}
        />
      ) : !hasData ? (
        <EmptyState icon={<Package className="h-5 w-5" strokeWidth={1.8} />} title="Fiyat kaydı yok" message="Dataverse'te tanımlı fiyat başlığı bulunamadı." />
      ) : (
        <Surface className="overflow-hidden">
          <SectionHeader title="Ürünler" count={filteredSheets.length}>
            <SearchField value={query} onChange={setQuery} placeholder="Ürün veya maliyet türü ara" className="w-full sm:w-72" />
          </SectionHeader>
          {filteredSheets.length === 0 ? (
            <p className="px-5 py-12 text-center text-[13px] text-muted-foreground">"{query}" ile eşleşen ürün ya da maliyet türü yok.</p>
          ) : (
            <div className="divide-y divide-black/[0.06]">
              {filteredSheets.map((sheet) => (
                <PriceSheetRow
                  key={sheet.id}
                  sheet={sheet}
                  expanded={expandedIds.has(sheet.id)}
                  onToggle={() => toggleExpand(sheet.id)}
                />
              ))}
            </div>
          )}
        </Surface>
      )}
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// PriceSheetRow — 4 seviye: ÜRÜN (satır) › AY (beyaz kart) › ROTA (başlık) › KALEM
// Her seviye ayrı bir görsel dille: ürün = büyük satır + açıkken mavi ton;
// ay = kendi kartı, takvim çipi; rota = rota ikonu + toplam; kalem = girinti
// çizgisi, normal ağırlık.
// ────────────────────────────────────────────────────────────────────────────
function PriceSheetRow({
  sheet, expanded, onToggle,
}: {
  sheet: DvPriceSheet
  expanded: boolean
  onToggle: () => void
}) {
  const totals = useMemo(() => sheetTotals(sheet), [sheet])
  const periods = useMemo(() => groupByPeriod(sheet.lines), [sheet])
  const panelId = useId()
  const single = totals.length === 1 ? totals[0] : null

  return (
    <div className={expanded ? 'bg-[#f6f8fc]' : ''}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className={`flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors sm:px-5 ${expanded ? '' : 'hover:bg-black/[0.02]'}`}
      >
        <ChevronRight
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-out ${expanded ? 'rotate-90 text-primary' : 'text-subtle-foreground'}`}
          strokeWidth={2.2}
          aria-hidden="true"
        />
        <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[12.5px] font-semibold tabular-nums ${expanded ? 'bg-primary text-white' : 'bg-black/[0.05] text-foreground/80'}`}>
          {sheet.itemId}
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground">{sheet.itemName || '—'}</span>
        {!sheet.active && <Badge tone="neutral">Pasif</Badge>}
        <span className="hidden shrink-0 text-[12.5px] tabular-nums text-subtle-foreground sm:block">{sheet.lines.length} kalem</span>
        <span className="shrink-0 whitespace-nowrap text-right tabular-nums sm:w-36">
          {single ? (
            <>
              <span className="text-[15px] font-semibold text-foreground">{fmtAmount(single.amount)}</span>
              <span className="ml-1 text-[12px] font-medium text-subtle-foreground">{single.currency}</span>
            </>
          ) : <span className="text-[13px] font-semibold text-foreground">{totalsToLabel(totals)}</span>}
        </span>
      </button>

      {expanded && (
        <div id={panelId} className="space-y-3 px-4 pb-4 sm:pl-12 sm:pr-5">
          {sheet.legacyMarginLines.length > 0 && (
            <LegacyMarginNote count={sheet.legacyMarginLines.length} />
          )}
          {periods.length === 0 && (
            <p className="py-4 text-center text-[13px] text-muted-foreground">Bu ürün için maliyet kalemi yok.</p>
          )}
          {periods.map((g) => {
            const routeTotals = g.costGroups.map((c) => c.total).filter((v): v is number => v != null)
            const cheapest = routeTotals.length ? Math.min(...routeTotals) : null
            return (
              <section key={g.key} aria-label={g.monthLabel} className="overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_1px_2px_rgba(15,23,42,0.04)]">
                {/* AY başlığı */}
                <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-black/[0.06] px-4 py-2.5">
                  <IconChip tone="blue" size={24}><CalendarRange className="h-3.5 w-3.5" strokeWidth={2} /></IconChip>
                  <span className="text-[14px] font-semibold text-foreground">{g.monthLabel}</span>
                  <span className="hidden text-[12px] tabular-nums text-subtle-foreground sm:inline">{g.rangeLabel}</span>
                  {/* Rotalar ALTERNATİF — toplanmaz; aralık gösteriliyor. */}
                  <span className="ml-auto flex items-center gap-2 tabular-nums">
                    {g.routeRange && <Badge tone="blue">{g.routeRange.count} rota</Badge>}
                    <span className="text-[14px] font-semibold text-foreground">
                      {g.routeRange
                        ? (g.routeRange.min === g.routeRange.max
                          ? `${fmtAmount(g.routeRange.min)} ${g.routeRange.currency}`
                          : `${fmtAmount(g.routeRange.min)} – ${fmtAmount(g.routeRange.max)} ${g.routeRange.currency}`)
                        : totalsToLabel(g.totals)}
                    </span>
                  </span>
                </header>

                <div className="divide-y divide-black/[0.05]">
                  {g.costGroups.map((cg) => {
                    const best = cheapest != null && cg.total === cheapest && g.costGroups.length > 1
                    return (
                      <div key={`${g.key}##${cg.name}`} className="px-4 py-2.5">
                        {/* ROTA başlığı */}
                        <div className="flex items-center gap-2">
                          <Route className={`h-4 w-4 shrink-0 ${best ? 'text-emerald-600' : 'text-foreground/45'}`} strokeWidth={2} aria-hidden="true" />
                          <span className="min-w-0 truncate text-[13.5px] font-semibold text-foreground">{cg.name}</span>
                          {best && <Badge tone="green">En uygun</Badge>}
                          <span className="hidden text-[12px] text-subtle-foreground sm:inline">{cg.lines.length} kalem</span>
                          <span className={`ml-auto whitespace-nowrap text-[13.5px] font-semibold tabular-nums ${best ? 'text-emerald-700' : 'text-foreground'}`}>{totalsToLabel(cg.totals)}</span>
                        </div>
                        {/* KALEMLER — girinti çizgisi */}
                        <ul className="ml-[7px] mt-1.5 border-l-2 border-black/[0.06] pl-4">
                          {cg.lines.map((line) => (
                            <LineRow key={`${cg.name}:${line.id}`} line={line} ym={g.key} common={cg.commonIds.has(line.id)} />
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                  {g.ungroupedLines.length > 0 && (
                    <ul className="px-4 py-2">
                      {g.ungroupedLines.map((line) => <LineRow key={line.id} line={line} ym={g.key} />)}
                    </ul>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** ERP (D365) maliyet kalemi — salt okunur */
function LineRow({ line, ym, common }: { line: DvPriceLine; ym: string; common?: boolean }) {
  return (
    <li className={`flex min-h-8 items-center gap-2 py-1 ${line.active ? '' : 'opacity-55'}`}>
      <span className="min-w-0 flex-1 text-[13px] text-foreground/85 [overflow-wrap:anywhere]">
        {line.costType || '—'}
        {/* Ortak kalem her rotada tekrarlanıyor — aynı tutar kafa karıştırmasın */}
        {common && <Badge tone="neutral" className="ml-2" title="Ortak maliyet — her rotaya dahil edilir">Ortak</Badge>}
        {!line.active && <Badge tone="neutral" className="ml-2">Pasif</Badge>}
        <SpanBadge line={line} ym={ym} />
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="text-[13px] font-medium text-foreground">{fmtAmount(line.amount)}</span>
        <span className="ml-1 inline-block w-8 text-left text-[11.5px] text-subtle-foreground">{line.currency || '—'}</span>
      </span>
    </li>
  )
}

/**
 * ERP'de kalmış eski marj kalemleri gizlendi; yalnızca SAYISI belirtiliyor ki
 * ERP ekranıyla karşılaştıran kullanıcı "kalem eksik" sanmasın.
 */
function LegacyMarginNote({ count }: { count: number }) {
  return (
    <div className="flex items-start gap-2 text-[12px] leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-subtle-foreground" strokeWidth={2} />
      <span>{`ERP'de ${count.toLocaleString('tr-TR')} eski marj kalemi var — fiyata dahil edilmiyor; marj Tahmin Listesi'nde yüzde olarak giriliyor.`}</span>
    </div>
  )
}
