// ════════════════════════════════════════════════════════════════════════════
// Tahmini Döviz Kurları — mserp_tryaiforecastexchangerateentities (READ-ONLY)
// ────────────────────────────────────────────────────────────────────────────
// Trader'lar kur tahminlerini ERP'de giriyor; bu ekran yalnızca OKUYOR.
// Hiçbir yazma yolu yok — bilinçli: kaynak ERP, burada düzenlemek iki yerde
// farklı doğru üretirdi.
//
// Ekranın işi filtrelemek ve karşılaştırmak: kur çifti + yıl + ay kırılımında
// veri az ama çok boyutlu, o yüzden hem serbest arama hem de her boyut için
// ayrı filtre var; sütunlar sıralanabilir ve seçim Excel'e aktarılabilir.
// ════════════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search, RefreshCw, AlertTriangle, ArrowRight, ArrowUp, ArrowDown,
  Download, FilterX, ChevronRight, Coins, ListOrdered, ArrowRightLeft, CalendarRange, Building2,
} from 'lucide-react'
import {
  PageHeader, Surface, Button, Badge, SearchField, Select, Toolbar, ToolbarDivider,
  EmptyState, LoadingState, IconChip, TH,
} from './ui'
import { useMsal } from '../lib/forecast/msalContext.jsx'
import { fetchForecastExchangeRates } from '../lib/forecast/dataverseService.js'

type Rate = {
  id: string
  company: string
  year: number | null
  monthNo: number | null
  monthLabel: string
  from: string
  to: string
  pair: string
  rate: number | null
  createdBy: string
  createdAt: string | null
  modifiedBy: string
  modifiedAt: string | null
  primaryField: string
}

type SortKey = 'company' | 'year' | 'monthNo' | 'pair' | 'rate' | 'modifiedAt'
type SortDir = 1 | -1

// Kur 4 haneye kadar anlamlı olabiliyor (ör. EUR/USD 1,0842) ama TRY kurları
// tam sayıya yakın; sabit 4 hane yerine anlamlı basamağı koruyup sondaki
// gereksiz sıfırları atıyoruz.
function fmtRate(n: number | null): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function fmtTime(ts: number | null): string {
  if (!ts) return ''
  try { return new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) } catch { return '' }
}

// SheetJS lazy yükleme — planExport.ts ile AYNI CDN sürümü. xlsx npm
// bağımlılığı değil; ikisi farklı sürüm çekerse aynı sayfada iki kopya yüklenir.
type Aoa = Array<Array<string | number | null>>
type XlsxLike = {
  utils: {
    book_new(): unknown
    aoa_to_sheet(data: Aoa): { [k: string]: unknown; '!cols'?: Array<{ wch: number }> }
    book_append_sheet(wb: unknown, ws: unknown, name: string): void
  }
  writeFile(wb: unknown, fileName: string): void
}

function withXlsx(run: (X: unknown) => void): void {
  const w = window as unknown as { XLSX?: unknown }
  if (w.XLSX) { run(w.XLSX); return }
  const sc = document.createElement('script')
  sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
  sc.onload = () => {
    if (w.XLSX) run(w.XLSX)
    else alert('Excel kütüphanesi yüklenemedi.')
  }
  sc.onerror = () => alert('Excel kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edin.')
  document.head.appendChild(sc)
}

export function ExchangeRatesPage() {
  const { account } = useMsal()
  const [rows, setRows] = useState<Rate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFetched, setLastFetched] = useState<number | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const [query, setQuery] = useState('')
  const [fYear, setFYear] = useState('')
  const [fFrom, setFFrom] = useState('')
  const [fTo, setFTo] = useState('')
  const [fCompany, setFCompany] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('pair')
  const [sortDir, setSortDir] = useState<SortDir>(1)
  const [newestFirst, setNewestFirst] = useState(false)
  // Kapalı gruplar tutuluyor (açık değil): varsayılan AÇIK olsun ki ekran
  // tarama için hazır gelsin, kullanıcı istediğini daraltsın.
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const toggle = (k: string) => setCollapsed((prev) => {
    const next = new Set(prev)
    if (next.has(k)) next.delete(k); else next.add(k)
    return next
  })

  useEffect(() => {
    if (!account) return
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = (await fetchForecastExchangeRates(account)) as Rate[]
        if (cancelled) return
        setRows(data)
        setLastFetched(Date.now())
      } catch (e) {
        if (cancelled) return
        setError(e instanceof Error ? e.message : String(e))
        setRows([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [account, refreshTick])

  // Filtre seçenekleri VERİDEN türetiliyor — sabit liste tutmak, ERP'ye yeni bir
  // para birimi veya yıl eklendiğinde ekranı sessizce eksik bırakırdı.
  const opts = useMemo(() => {
    const years = new Set<string>()
    const froms = new Set<string>()
    const tos = new Set<string>()
    const companies = new Set<string>()
    for (const r of rows) {
      if (r.year != null) years.add(String(r.year))
      if (r.from) froms.add(r.from)
      if (r.to) tos.add(r.to)
      if (r.company) companies.add(r.company)
    }
    const sorted = (s: Set<string>) => [...s].sort((a, b) => a.localeCompare(b, 'tr'))
    return {
      years: [...years].sort(),
      froms: sorted(froms),
      tos: sorted(tos),
      companies: sorted(companies),
    }
  }, [rows])

  const filterActive = !!(query.trim() || fYear || fFrom || fTo || fCompany)
  const clearFilters = useCallback(() => {
    setQuery(''); setFYear(''); setFFrom(''); setFTo(''); setFCompany('')
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return rows.filter((r) => {
      if (fYear && String(r.year) !== fYear) return false
      if (fFrom && r.from !== fFrom) return false
      if (fTo && r.to !== fTo) return false
      if (fCompany && r.company !== fCompany) return false
      if (!q) return true
      return [r.company, r.from, r.to, r.pair, r.monthLabel, String(r.year), r.createdBy, r.modifiedBy]
        .some((f) => String(f || '').toLocaleLowerCase('tr-TR').includes(q))
    })
  }, [rows, query, fYear, fFrom, fTo, fCompany])

  // ── Yıl → Ay → kur çiftleri ─────────────────────────────────────────────
  // Kurlar doğası gereği takvim verisi: aynı ayın çiftlerini yan yana görmek
  // ("Kasım'da USD kaç, EUR kaç") düz listede satır saymayı gerektiriyordu.
  // Sıralama artık grupların İÇİNDE çalışıyor; yıl/ay sırası kronolojik ve
  // yönü newestFirst ile çevriliyor.
  const groups = useMemo(() => {
    const byYear = new Map<number, Map<number, Rate[]>>()
    for (const r of filtered) {
      const y = r.year ?? 0
      const m = r.monthNo ?? 0
      if (!byYear.has(y)) byYear.set(y, new Map())
      const months = byYear.get(y)!
      if (!months.has(m)) months.set(m, [])
      months.get(m)!.push(r)
    }
    const dir = newestFirst ? -1 : 1
    return [...byYear.entries()]
      .sort((a, b) => (a[0] - b[0]) * dir)
      .map(([year, months]) => {
        const monthList = [...months.entries()]
          .sort((a, b) => (a[0] - b[0]) * dir)
          .map(([monthNo, rows]) => {
            const ordered = [...rows].sort((a, b) => {
              const av = a[sortKey]
              const bv = b[sortKey]
              // null'lar her zaman sona — sıralama yönünden bağımsız
              if (av == null && bv == null) return 0
              if (av == null) return 1
              if (bv == null) return -1
              const cmp = typeof av === 'string' && typeof bv === 'string'
                ? av.localeCompare(bv, 'tr')
                : Number(av) - Number(bv)
              // Eşitlikte sabit ikincil sıra — liste sıralama değişince zıplamasın
              return cmp !== 0 ? cmp * sortDir : a.pair.localeCompare(b.pair, 'tr')
            })
            return {
              monthNo,
              label: ordered[0]?.monthLabel || '—',
              rows: ordered,
              pairCount: new Set(ordered.map((r) => r.pair)).size,
            }
          })
        return {
          year,
          months: monthList,
          rowCount: monthList.reduce((n, m) => n + m.rows.length, 0),
          pairCount: new Set(monthList.flatMap((m) => m.rows.map((r) => r.pair))).size,
        }
      })
  }, [filtered, sortKey, sortDir, newestFirst])

  // Excel ve sayaçlar için düz liste — grup sırasıyla AYNI sırada.
  const sorted = useMemo(
    () => groups.flatMap((g) => g.months.flatMap((m) => m.rows)),
    [groups],
  )

  const stats = useMemo(() => {
    const pairs = new Set(filtered.map((r) => r.pair).filter(Boolean))
    const years = [...new Set(filtered.map((r) => r.year).filter((y): y is number => y != null))].sort()
    return {
      count: filtered.length,
      pairCount: pairs.size,
      yearLabel: years.length === 0 ? '—' : years.length === 1 ? String(years[0]) : `${years[0]}–${years[years.length - 1]}`,
      companyCount: new Set(filtered.map((r) => r.company).filter(Boolean)).size,
    }
  }, [filtered])

  const toggleSort = (k: SortKey) => {
    if (k === sortKey) setSortDir((d) => (d === 1 ? -1 : 1))
    else { setSortKey(k); setSortDir(1) }
  }

  const exportExcel = () => {
    withXlsx((raw) => {
      const X = raw as XlsxLike
      const header = ['Şirket', 'Yıl', 'Ay', 'Kaynak', 'Hedef', 'Kur Çifti', 'Kur',
        'Oluşturan', 'Oluşturma', 'Değiştiren', 'Değiştirme']
      // Kur ve yıl GERÇEK SAYI olarak yazılıyor (string değil) — Excel'de
      // pivotlanabilsin ve sıralanabilsin.
      const body: Aoa = sorted.map((r) => [
        r.company, r.year, r.monthLabel, r.from, r.to, r.pair, r.rate,
        r.createdBy, fmtDateTime(r.createdAt), r.modifiedBy, fmtDateTime(r.modifiedAt),
      ])
      const ws = X.utils.aoa_to_sheet([header, ...body])
      ws['!cols'] = [10, 8, 10, 10, 10, 12, 12, 18, 18, 18, 18].map((wch) => ({ wch }))
      const wb = X.utils.book_new()
      X.utils.book_append_sheet(wb, ws, 'Tahmini Kurlar')
      // YEREL tarih — toISOString() UTC verir, TR'de akşam saatlerinde dosya
      // adına bir sonraki günü yazardı.
      const d = new Date()
      const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      X.writeFile(wb, `TYRO_TahminiDovizKurlari_${stamp}.xlsx`)
    })
  }

  const hasData = rows.length > 0

  return (
    <div className="space-y-4">
      <PageHeader
        icon={<Coins className="h-5 w-5" strokeWidth={2} />}
        tone="teal"
        title="Kur tahminleri"
        meta={<Badge tone="neutral">Salt okunur</Badge>}
        subtitle={<>ERP'de yıl ve ay bazında tanımlı{lastFetched && <> · {fmtTime(lastFetched)} itibarıyla</>}</>}
        actions={
          <>
            {hasData && (
              <Button onClick={exportExcel} title="Görünen satırları Excel'e aktar" icon={<Download className="h-3.5 w-3.5" strokeWidth={2} />}>
                Excel
              </Button>
            )}
            <Button
              onClick={() => setRefreshTick((t) => t + 1)}
              disabled={!account}
              loading={loading}
              icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />}
            >
              Yenile
            </Button>
          </>
        }
        stats={hasData ? [
          { label: 'Kayıt', value: stats.count.toLocaleString('tr-TR'), tone: 'blue', icon: <ListOrdered className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'Kur çifti', value: stats.pairCount.toLocaleString('tr-TR'), tone: 'teal', icon: <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'Yıl', value: stats.yearLabel, tone: 'indigo', icon: <CalendarRange className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'Şirket', value: stats.companyCount.toLocaleString('tr-TR'), tone: 'violet', icon: <Building2 className="h-3.5 w-3.5" strokeWidth={2} /> },
        ] : undefined}
        toolbar={hasData && (
          <>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Para birimi, ay, şirket veya kullanıcı ara"
              className="w-full sm:w-72 sm:flex-none"
            />
            <Toolbar className="flex-1">
              <FilterSelect value={fYear} onChange={setFYear} options={opts.years} placeholder="Tüm yıllar" label="Yıl" />
              <FilterSelect value={fFrom} onChange={setFFrom} options={opts.froms} placeholder="Kaynak" label="Kaynak para birimi" />
              <FilterSelect value={fTo} onChange={setFTo} options={opts.tos} placeholder="Hedef" label="Hedef para birimi" />
              {opts.companies.length > 1 && (
                <FilterSelect value={fCompany} onChange={setFCompany} options={opts.companies} placeholder="Tüm şirketler" label="Şirket" />
              )}
              <ToolbarDivider />
              <Button
                variant="ghost"
                onClick={() => setNewestFirst((v) => !v)}
                title={newestFirst ? 'Şu an: en yeni dönem üstte' : 'Şu an: en eski dönem üstte'}
                icon={newestFirst
                  ? <ArrowDown className="h-3.5 w-3.5" strokeWidth={2} />
                  : <ArrowUp className="h-3.5 w-3.5" strokeWidth={2} />}
              >
                {newestFirst ? 'Yeni → Eski' : 'Eski → Yeni'}
              </Button>
              {filterActive && (
                <Button variant="ghost" onClick={clearFilters} icon={<FilterX className="h-3.5 w-3.5" strokeWidth={2} />}>
                  Temizle
                </Button>
              )}
              {filterActive && (
                <span className="ml-auto shrink-0 pl-2 text-[12px] tabular-nums text-subtle-foreground">
                  {filtered.length}/{rows.length} kayıt
                </span>
              )}
            </Toolbar>
          </>
        )}
      />

      {!account ? (
        <EmptyState title="Oturum gerekli" message="Kur tahminlerini görmek için giriş yap." />
      ) : loading && rows.length === 0 ? (
        <LoadingState label="Kur tahminleri okunuyor…" />
      ) : error ? (
        <EmptyState
          tone="error"
          icon={<AlertTriangle className="h-5 w-5" strokeWidth={2} />}
          title="Kur tahminleri alınamadı"
          message={error}
          action={<Button variant="primary" onClick={() => setRefreshTick((t) => t + 1)}>Tekrar dene</Button>}
        />
      ) : !hasData ? (
        <EmptyState
          icon={<Coins className="h-5 w-5" strokeWidth={1.8} />}
          title="Kur tahmini kaydı yok"
          message="ERP'de tanımlı tahmini döviz kuru bulunamadı. Kayıtlar Dynamics 365 tarafında oluşturulur."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" strokeWidth={1.8} />}
          title="Sonuç yok"
          message="Filtrelerle eşleşen kayıt bulunamadı."
          action={<Button onClick={clearFilters} icon={<FilterX className="h-3.5 w-3.5" strokeWidth={2} />}>Filtreleri temizle</Button>}
        />
      ) : (
        <div className="space-y-4">
          {groups.map((g) => {
            const yKey = `y:${g.year}`
            const yOpen = !collapsed.has(yKey)
            return (
              <Surface key={yKey} className="overflow-hidden">
                {/* YIL başlığı */}
                <button
                  type="button"
                  onClick={() => toggle(yKey)}
                  aria-expanded={yOpen}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.02] sm:px-5"
                >
                  <IconChip tone="teal" size={32}><CalendarRange className="h-4 w-4" strokeWidth={2} /></IconChip>
                  <h3 className="text-[17px] font-semibold tracking-[-0.015em] tabular-nums text-foreground">{g.year || '—'}</h3>
                  <span className="ml-auto flex items-center gap-1.5">
                    <Badge tone="neutral">{g.months.length} ay</Badge>
                    <Badge tone="neutral">{g.pairCount} kur çifti</Badge>
                    <Badge tone="neutral">{g.rowCount} kayıt</Badge>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 text-subtle-foreground transition-transform duration-200 ease-out ${yOpen ? 'rotate-90' : ''}`}
                    strokeWidth={2}
                  />
                </button>

                {yOpen && g.months.map((m) => {
                  const mKey = `m:${g.year}:${m.monthNo}`
                  const mOpen = !collapsed.has(mKey)
                  return (
                    <div key={mKey} className="border-t border-black/[0.06]">
                      {/* AY başlığı — kapalıyken o ayın kurları özet olarak */}
                      <button
                        type="button"
                        onClick={() => toggle(mKey)}
                        aria-expanded={mOpen}
                        className={`flex min-h-11 w-full items-center gap-2.5 py-2 pl-4 pr-4 text-left transition-colors sm:pl-5 ${mOpen ? 'bg-[#f6f8fc]' : 'hover:bg-black/[0.02]'}`}
                      >
                        <ChevronRight
                          aria-hidden="true"
                          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out ${mOpen ? 'rotate-90 text-primary' : 'text-subtle-foreground'}`}
                          strokeWidth={2.2}
                        />
                        <span className="w-20 text-[14px] font-semibold text-foreground">{m.label}</span>
                        <span className="text-[12px] text-subtle-foreground">{m.pairCount} çift</span>
                        {!mOpen && (
                          <span className="ml-auto hidden min-w-0 items-center justify-end gap-x-3 truncate text-[12px] tabular-nums text-muted-foreground sm:flex">
                            {m.rows.slice(0, 5).map((r) => (
                              <span key={r.id} className="shrink-0">
                                {r.from}→{r.to} <span className="font-medium text-foreground">{fmtRate(r.rate)}</span>
                              </span>
                            ))}
                            {m.rows.length > 5 && <span className="shrink-0">+{m.rows.length - 5}</span>}
                          </span>
                        )}
                      </button>

                      {mOpen && (
                        <div className="scroll-x bg-[#f6f8fc] px-3 pb-3 sm:px-4">
                          <table className="w-full min-w-[720px] border-collapse overflow-hidden rounded-lg bg-card text-[13px] shadow-[0_0_0_1px_rgba(15,23,42,0.07)]">
                            <thead>
                              <tr className="border-b border-black/[0.06] bg-[#fafafa]">
                                <Th label="Kur çifti" k="pair" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} indent />
                                <Th label="Kur" k="rate" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} align="right" />
                                <Th label="Şirket" k="company" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                                <th scope="col" className={`${TH} text-left`}>Oluşturan</th>
                                <Th label="Son değişiklik" k="modifiedAt" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                              </tr>
                            </thead>
                            <tbody>
                              {m.rows.map((r) => (
                                <tr key={r.id} className="border-b border-black/[0.04] last:border-b-0">
                                  <td className="py-2 pl-4 pr-3">
                                    {/* Yön okla: hangi tarafın kaynak olduğu anında okunur */}
                                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                      {r.from || '—'}
                                      <ArrowRight className="h-3 w-3 text-subtle-foreground" strokeWidth={2.2} aria-hidden="true" />
                                      {r.to || '—'}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-right text-[14px] font-semibold tabular-nums text-foreground">{fmtRate(r.rate)}</td>
                                  <td className="px-3 py-2 text-foreground/80">{r.company || '—'}</td>
                                  <td className="px-3 py-2 text-muted-foreground">{r.createdBy || '—'}</td>
                                  <td className="px-3 py-2 text-muted-foreground">
                                    <span className="tabular-nums">{fmtDateTime(r.modifiedAt)}</span>
                                    {r.modifiedBy && <span className="ml-1.5 text-subtle-foreground">· {r.modifiedBy}</span>}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )
                })}
              </Surface>
            )
          })}

          <p className="px-1 text-[12px] text-subtle-foreground">
            {sorted.length.toLocaleString('tr-TR')} kayıt gösteriliyor
            {filterActive && <> · {rows.length.toLocaleString('tr-TR')} kayıt içinden filtrelendi</>}
            {' · '}Kaynak: Dynamics 365
          </p>
        </div>
      )}
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────

function Th({ label, k, sortKey, sortDir, onSort, align = 'left', indent = false }: {
  label: string
  k: SortKey
  sortKey: SortKey
  sortDir: SortDir
  onSort: (k: SortKey) => void
  align?: 'left' | 'right'
  /** Gruplu tabloda ilk sütun, satırlardaki girintiyle hizalanır */
  indent?: boolean
}) {
  const active = sortKey === k
  return (
    <th
      scope="col"
      // aria-sort <th>'de geçerli (düğmede değil) — WCAG 4.1.2
      aria-sort={active ? (sortDir === 1 ? 'ascending' : 'descending') : 'none'}
      className={`${TH} ${indent ? 'pl-4' : ''} ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      <button
        type="button"
        onClick={() => onSort(k)}
        className={`group inline-flex items-center gap-1 transition-colors hover:text-foreground ${active ? 'text-foreground' : ''}`}
      >
        {label}
        {active
          ? (sortDir === 1
            ? <ArrowUp className="h-3 w-3" strokeWidth={2.4} />
            : <ArrowDown className="h-3 w-3" strokeWidth={2.4} />)
          : <ArrowUp aria-hidden="true" className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-50" strokeWidth={2.4} />}
      </button>
    </th>
  )
}

/** Filtre seçimi — ortak 32px Select; seçili filtre hafif mavi zeminle belli. */
function FilterSelect({ value, onChange, options, placeholder, label }: {
  value: string
  onChange: (v: string) => void
  options: string[]
  placeholder: string
  label: string
}) {
  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={value ? '!bg-blue-50 text-blue-800' : ''}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </Select>
  )
}
