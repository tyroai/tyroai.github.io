// ════════════════════════════════════════════════════════════════════════════
// Bütçe Tahmini — SOP Faz I madde 4
// ────────────────────────────────────────────────────────────────────────────
// İş biriminin mali yıl (Temmuz–Haziran) boyunca hangi üründen kaç TON satmayı
// beklediği. Mali bir tablo DEĞİL — tutar yok, yalnızca miktar.
//
//   • Satır = ürün + pazar (İç Piyasa / İhracat). Aynı ürün için en fazla iki
//     satır: bir İç Piyasa, bir İhracat (Dataverse tekil anahtarı da bunu
//     zorunlu kılıyor).
//   • + Satır → ürün kodu listesinden seçilir, ad otomatik gelir; pazar seçilir;
//     Temmuz'dan Haziran'a ay ay ton girilir.
//   • Veriler düzenlenebilir (yılda bir revize edilir); kaydet toplu yapılır.
//
// Kayıtlar Dataverse'te tyro_ForecastBudget tablosunda (TyroForecast çözümü,
// "tyro Forecast User" rolü). AI tahmini Satış Tahmini → Aktar sırasında bu
// tabloyu okur: bütçesi olan ürün+ayda toplam tahmin bütçeye eşittir ve İç
// Piyasa bütçesi yurt içi, İhracat bütçesi yurt dışı carilere dağıtılır.
// ════════════════════════════════════════════════════════════════════════════

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogA11y } from '../lib/useDialogA11y'
import { Plus, RefreshCw, Save, AlertTriangle, Loader2, Search, Target, Trash2, Undo2, Info, Sigma, Home, Globe, BarChart3 } from 'lucide-react'
import { PageHeader, Surface, Button, Badge, SearchField, Select, ToolbarDivider, EmptyState, LoadingState, Notice, Group, Segmented, SectionHeader, TH } from './ui'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { useMsal } from '../lib/forecast/msalContext.jsx'
import { useHomeSnapshot } from '../lib/forecast/homeSnapshot.js'
import {
  fetchForecastBudgets, createForecastBudget, updateForecastBudget, deleteForecastBudget,
  fetchForecastCostPrices, FORECAST_ROLE_NAME,
} from '../lib/forecast/dataverseService.js'
import {
  BUDGET_MONTHS, BUDGET_MARKET_LABEL, currentFiscalYear, shiftFiscalYear, fiscalYearStart,
  type BudgetMarket, type BudgetRecord,
} from '../lib/forecast/budget.js'
import { ConfirmDialog } from './ConfirmDialog'
import { useConfirm } from '../lib/useConfirm'
import { pushToast } from '../lib/toastStore'

const MARKET_ORDER: BudgetMarket[] = ['ic', 'ihr']

type Row = BudgetRecord & {
  /** Ekrandaki anahtar — kayıtlıysa Dataverse id, değilse 'new:…' */
  key: string
  isNew: boolean
}
type CatalogItem = { pid: string; name: string; group: string }

const sumTons = (tons: Array<number | null>) => tons.reduce<number>((s, v) => s + (v ?? 0), 0)
const fmtTon = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })

function parseTrNumber(text: string): number {
  const t = text.trim().replace(/\s/g, '')
  // "1.234,5" (TR) ve "1234.5" ikisini de kabul et
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return Number(norm)
}

function fyLabel(fy: string): string {
  const s = fiscalYearStart(fy)
  return Number.isFinite(s) ? `Temmuz ${s} – Haziran ${s + 1}` : fy
}

export function BudgetPage() {
  const { account } = useMsal()
  const snapshot = useHomeSnapshot() as { allProducts?: Array<{ id: unknown; name?: string; seg?: string }> } | null
  const [fy, setFy] = useState(() => currentFiscalYear())
  const [rows, setRows] = useState<Row[]>([])
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [tick, setTick] = useState(0)
  // Yükleme durumu TÜRETİLİR: son biten okumanın anahtarı istenenle aynı değilse
  // yükleniyor (effect içinde senkron setState yapmamak için).
  const reqKey = `${fy}|${tick}`
  const [loadState, setLoadState] = useState<{ key: string; error: string | null } | null>(null)
  const loading = !!account && loadState?.key !== reqKey
  const error = loadState?.key === reqKey ? loadState.error : null
  const [query, setQuery] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [catalog, setCatalog] = useState<CatalogItem[] | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const { ask, confirmProps } = useConfirm()
  const newSeq = useRef(0)

  const fyOptions = useMemo(() => {
    const cur = currentFiscalYear()
    return [shiftFiscalYear(cur, -1), cur, shiftFiscalYear(cur, 1)]
  }, [])

  // ── Okuma ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!account) return
    let cancelled = false
    const key = `${fy}|${tick}`
    fetchForecastBudgets(account, [fy])
      .then((recs: unknown) => {
        if (cancelled) return
        setRows((recs as BudgetRecord[]).map((r) => ({ ...r, key: r.id || `srv:${r.itemCode}:${r.market}`, isNew: false })))
        setDirty(new Set())
        setLoadState({ key, error: null })
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadState({ key, error: e instanceof Error ? e.message : String(e) })
      })
    return () => { cancelled = true }
  }, [account, fy, tick])

  // Ürün listesi (lookup) — fiyat listesi başlıklarından (Tahmin Listesi'nin
  // Manuel Kayıt'ıyla aynı kaynak); ürün grubu son tahminin ürün listesinden.
  useEffect(() => {
    if (!account || catalog) return
    let cancelled = false
    const groupOf = new Map<string, string>()
    for (const p of snapshot?.allProducts || []) if (p?.seg) groupOf.set(String(p.id), p.seg)
    const nameOf = new Map<string, string>()
    for (const p of snapshot?.allProducts || []) if (p?.name) nameOf.set(String(p.id), p.name)
    fetchForecastCostPrices(account, [])
      .then((data: { headers: Array<{ itemId: string; itemName: string }> }) => {
        if (cancelled) return
        const byPid = new Map<string, CatalogItem>()
        for (const h of data.headers || []) {
          const pid = String(h.itemId || '').trim()
          if (!pid || byPid.has(pid)) continue
          byPid.set(pid, { pid, name: String(h.itemName || '').trim() || nameOf.get(pid) || '', group: groupOf.get(pid) || '' })
        }
        // Son tahminde geçen ama fiyat listesinde olmayan ürünler de seçilebilsin
        for (const [pid, name] of nameOf) {
          if (!byPid.has(pid)) byPid.set(pid, { pid, name, group: groupOf.get(pid) || '' })
        }
        setCatalog([...byPid.values()].sort((a, b) => a.pid.localeCompare(b.pid, 'tr')))
      })
      .catch((e: unknown) => { if (!cancelled) { setCatalog([]); setCatalogError(e instanceof Error ? e.message : String(e)) } })
    return () => { cancelled = true }
  }, [account, catalog, snapshot])

  // Kaydedilmemiş değişiklik varken sekme kapatılır/yenilenirse tarayıcı sorar
  useEffect(() => {
    if (dirty.size === 0) return
    const onBefore = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', onBefore)
    return () => window.removeEventListener('beforeunload', onBefore)
  }, [dirty])

  // ── Düzenleme ────────────────────────────────────────────────────────────
  const markDirty = (key: string) => setDirty((prev) => new Set(prev).add(key))
  const setMonth = (key: string, mi: number, v: number | null) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, tons: r.tons.map((t, i) => (i === mi ? v : t)) } : r)))
    markDirty(key)
  }
  const setAllMonths = (key: string, v: number | null) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, tons: r.tons.map(() => v) } : r)))
    markDirty(key)
  }
  const addRow = (input: { item: CatalogItem; market: BudgetMarket; tons: Array<number | null> }) => {
    const key = `new:${++newSeq.current}`
    setRows((prev) => [...prev, {
      key, isNew: true, fiscalYear: fy, itemCode: input.item.pid, itemName: input.item.name,
      itemGroup: input.item.group, market: input.market, tons: input.tons,
    }])
    markDirty(key)
    setShowAdd(false)
  }

  const removeRow = (row: Row) => {
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.key !== row.key))
      setDirty((prev) => { const n = new Set(prev); n.delete(row.key); return n })
      return
    }
    ask({
      title: 'Bütçe satırı silinsin mi?',
      message: 'Satır Dataverse\'ten silinir. AI bu ürün ve pazar için bir sonraki Aktar\'da kendi tahminini kullanır.',
      rows: [
        ['Ürün', `${row.itemCode}${row.itemName ? ` · ${row.itemName}` : ''}`],
        ['Pazar', BUDGET_MARKET_LABEL[row.market]],
        ['Yıllık toplam', `${fmtTon(sumTons(row.tons))} ton`],
      ],
      confirmLabel: 'Sil',
      onConfirm: async () => {
        try {
          await deleteForecastBudget(account, row.id)
          setRows((prev) => prev.filter((r) => r.key !== row.key))
          setDirty((prev) => { const n = new Set(prev); n.delete(row.key); return n })
          pushToast({ tone: 'success', title: 'Bütçe satırı silindi', detail: `${row.itemCode} · ${BUDGET_MARKET_LABEL[row.market]}` })
        } catch (e) {
          pushToast({ tone: 'error', title: 'Silinemedi', detail: e instanceof Error ? e.message : String(e) })
        }
      },
    })
  }

  const save = async () => {
    if (!account || dirty.size === 0) return
    setSaving(true)
    const targets = rows.filter((r) => dirty.has(r.key))
    const failed: string[] = []
    const failedKeys = new Set<string>()
    const next = [...rows]
    let ok = 0
    for (const r of targets) {
      try {
        if (r.isNew) {
          const created = (await createForecastBudget(account, r)) as BudgetRecord | null
          const i = next.findIndex((x) => x.key === r.key)
          if (i >= 0 && created) next[i] = { ...created, key: created.id || r.key, isNew: false }
        } else {
          await updateForecastBudget(account, r.id, r)
        }
        ok++
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e)
        const dup = /duplicate|already exists|zaten/i.test(msg)
        failed.push(`${r.itemCode} · ${BUDGET_MARKET_LABEL[r.market]}: ${dup ? 'bu ürün ve pazar için bu mali yılda zaten satır var' : msg}`)
        failedKeys.add(r.key)   // kaydedilemeyen satır "değişti" olarak kalır
      }
    }
    setRows(next)
    setDirty(failedKeys)
    setSaving(false)
    if (ok > 0) pushToast({ tone: 'success', title: 'Bütçe kaydedildi', detail: `${ok} satır · sonraki aktarımda AI kullanır` })
    if (failed.length > 0) pushToast({ tone: 'error', title: `${failed.length} satır kaydedilemedi`, detail: failed[0], meta: failed.length > 1 ? `+${failed.length - 1} satır daha` : undefined })
  }

  const discard = () => { setTick((t) => t + 1) }

  // ── Görünüm ──────────────────────────────────────────────────────────────
  const sorted = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR')
    return rows
      .filter((r) => !q || [r.itemCode, r.itemName, r.itemGroup, BUDGET_MARKET_LABEL[r.market]]
        .some((f) => String(f || '').toLocaleLowerCase('tr-TR').includes(q)))
      .sort((a, b) => (a.itemGroup || '~').localeCompare(b.itemGroup || '~', 'tr')
        || a.itemCode.localeCompare(b.itemCode, 'tr')
        || MARKET_ORDER.indexOf(a.market) - MARKET_ORDER.indexOf(b.market))
  }, [rows, query])

  const totals = useMemo(() => {
    const byMarket = { ic: BUDGET_MONTHS.map(() => 0), ihr: BUDGET_MONTHS.map(() => 0) }
    for (const r of sorted) r.tons.forEach((t, i) => { byMarket[r.market][i] += t ?? 0 })
    const all = BUDGET_MONTHS.map((_, i) => byMarket.ic[i] + byMarket.ihr[i])
    const total = all.reduce((s, v) => s + v, 0)
    return {
      ic: byMarket.ic, ihr: byMarket.ihr, all,
      icTotal: byMarket.ic.reduce((s, v) => s + v, 0),
      ihrTotal: byMarket.ihr.reduce((s, v) => s + v, 0),
      total,
      monthlyAvg: total / BUDGET_MONTHS.length,
    }
  }, [sorted])

  const existingKeys = useMemo(() => new Set(rows.map((r) => `${r.itemCode}|${r.market}`)), [rows])
  const permissionHint = error && /403|yetki|privilege/i.test(error)

  const fySelect = (
    <Select
      aria-label="Mali yıl"
      value={fy}
      onChange={(e) => {
        const next = e.target.value
        if (dirty.size === 0) { setFy(next); return }
        // Kaydedilmemiş değişiklik varsa uygulamanın onay penceresi (window.confirm değil)
        ask({
          title: 'Kaydedilmemiş değişiklikler var',
          message: `Mali yıl ${next} olursa ${dirty.size} satırdaki değişiklik kaybolur. Önce Kaydet'e basabilirsin.`,
          confirmLabel: 'Kaydetmeden geç',
          onConfirm: () => setFy(next),
        })
      }}
    >
      {fyOptions.map((o) => <option key={o} value={o}>{o}</option>)}
    </Select>
  )

  return (
    <div className="space-y-4">
      <PageHeader
        icon={<Target className="h-5 w-5" strokeWidth={2} />}
        tone="blue"
        title={fyLabel(fy)}
        subtitle="Aylık ton bütçesi · AI tahmini bu miktarlara göre yapılır"
        actions={
          <>
            {fySelect}
            <Button
              iconOnly
              aria-label="Yenile"
              title={dirty.size > 0 ? 'Önce kaydet ya da geri al' : 'Yenile'}
              onClick={() => setTick((t) => t + 1)}
              disabled={loading || dirty.size > 0}
              icon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={2} />}
            />
            <ToolbarDivider />
            {dirty.size > 0 && (
              <Button variant="ghost" compact onClick={discard} disabled={saving} title="Kaydedilmemiş değişiklikleri geri al" icon={<Undo2 className="h-3.5 w-3.5" strokeWidth={2} />}>
                Geri al
              </Button>
            )}
            <Button compact onClick={() => setShowAdd(true)} disabled={!account} icon={<Plus className="h-3.5 w-3.5" strokeWidth={2.2} />}>
              Satır ekle
            </Button>
            <Button variant="primary" onClick={save} disabled={saving || dirty.size === 0} loading={saving} icon={<Save className="h-3.5 w-3.5" strokeWidth={2} />}>
              Kaydet{dirty.size > 0 ? ` (${dirty.size})` : ''}
            </Button>
          </>
        }
        stats={[
          { label: 'Toplam bütçe', value: fmtTon(totals.total), hint: 'ton', tone: 'blue', icon: <Sigma className="h-3.5 w-3.5" strokeWidth={2.2} /> },
          { label: 'İç piyasa', value: fmtTon(totals.icTotal), hint: 'ton', tone: 'green', valueTone: true, icon: <Home className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'İhracat', value: fmtTon(totals.ihrTotal), hint: 'ton', tone: 'orange', valueTone: true, icon: <Globe className="h-3.5 w-3.5" strokeWidth={2} /> },
          { label: 'Aylık ortalama', value: fmtTon(totals.monthlyAvg), hint: 'ton', tone: 'violet', icon: <BarChart3 className="h-3.5 w-3.5" strokeWidth={2} /> },
        ]}
      />

      {!account ? (
        <EmptyState title="Oturum gerekli" message="Bütçeyi görmek için giriş yap." />
      ) : error ? (
        <EmptyState
          tone="error"
          icon={<AlertTriangle className="h-5 w-5" strokeWidth={2} />}
          title="Bütçe okunamadı"
          message={permissionHint
            ? `Dataverse'te "${FORECAST_ROLE_NAME}" rolü atanmamış olabilir — sistem yöneticisine ilet. (${error})`
            : error}
          action={<Button variant="primary" onClick={() => setTick((t) => t + 1)}>Tekrar dene</Button>}
        />
      ) : loading && rows.length === 0 ? (
        <LoadingState label="Bütçe yükleniyor…" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" strokeWidth={1.8} />}
          title={`${fy} için bütçe girilmemiş`}
          message="Ürünü ve pazarı seç, Temmuz'dan Haziran'a aylık tonları gir. Bütçesi olmayan ürünlerde AI kendi tahminini yapar."
          action={<Button variant="primary" onClick={() => setShowAdd(true)} icon={<Plus className="h-3.5 w-3.5" strokeWidth={2.2} />}>Satır ekle</Button>}
        />
      ) : (
        <>
        {/* Telefon (md altı): her satır bir kart — 12 ay 3×4 ızgarada. */}
        <div className="space-y-3 md:hidden">
          <SearchField value={query} onChange={setQuery} placeholder="Ürün, grup veya pazar ara" className="w-full" />
          {sorted.map((r) => {
            const isDirty = dirty.has(r.key)
            return (
              <Surface as="article" key={r.key} aria-label={`${r.itemCode} ${BUDGET_MARKET_LABEL[r.market]}`} className="overflow-hidden">
                <header className="flex items-start gap-2 px-4 pb-2 pt-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[15px] font-semibold tabular-nums text-foreground">{r.itemCode}</span>
                      <MarketBadge market={r.market} />
                      {isDirty && <Badge tone="orange">{r.isNew ? 'Yeni' : 'Değişti'}</Badge>}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-foreground/85">{r.itemName || '—'}</p>
                    {r.itemGroup && <p className="text-[12px] text-muted-foreground">{r.itemGroup}</p>}
                  </div>
                  <div className="-mr-2 -mt-1.5 flex shrink-0 items-center">
                    <FillAllButton row={r} onApply={(v) => setAllMonths(r.key, v)} touch />
                    <button
                      type="button"
                      onClick={() => removeRow(r)}
                      aria-label={`${r.itemCode} ${BUDGET_MARKET_LABEL[r.market]} satırını sil`}
                      className="grid h-11 w-11 place-items-center rounded-lg text-subtle-foreground active:bg-rose-50 active:text-rose-600"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
                    </button>
                  </div>
                </header>
                <div className="grid grid-cols-3 gap-2 px-4 pb-3">
                  {BUDGET_MONTHS.map(([col, , tr], i) => (
                    <label key={col} className="rounded-lg bg-black/[0.035] px-2 py-1">
                      <span className="block text-[11.5px] text-muted-foreground">{tr}</span>
                      <TonInput
                        wide
                        value={r.tons[i]}
                        ariaLabel={`${r.itemCode} ${BUDGET_MARKET_LABEL[r.market]} ${tr} (ton)`}
                        onCommit={(v) => setMonth(r.key, i, v)}
                      />
                    </label>
                  ))}
                </div>
                <footer className="flex items-center justify-between border-t border-black/[0.06] px-4 py-2.5 text-[13px]">
                  <span className="text-muted-foreground">Yıllık toplam</span>
                  <span className="font-semibold tabular-nums text-foreground">{fmtTon(sumTons(r.tons))} ton</span>
                </footer>
              </Surface>
            )
          })}
          <Group>
            {[
              ['Toplam iç piyasa', totals.icTotal, 'text-emerald-700'],
              ['Toplam ihracat', totals.ihrTotal, 'text-orange-700'],
              ['Genel toplam', totals.total, 'text-foreground'],
            ].map(([k, v, c]) => (
              <div key={k as string} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                <span className="text-muted-foreground">{k as string}</span>
                <span className={`font-semibold tabular-nums ${c as string}`}>{fmtTon(v as number)} ton</span>
              </div>
            ))}
          </Group>
        </div>

        <Surface className="hidden overflow-hidden md:block">
          <SectionHeader title="Bütçe satırları" count={sorted.length}>
            <SearchField value={query} onChange={setQuery} placeholder="Ürün, grup veya pazar ara" className="w-72" />
          </SectionHeader>
          <div className="scroll-x">
            <table className="w-full min-w-[1440px] border-collapse text-[13px]">
              <caption className="sr-only">{fy} bütçe tahmini — ürün ve pazar bazında aylık ton</caption>
              <thead>
                <tr className="border-b border-black/[0.07] bg-[#fafafa]">
                  <th scope="col" className={`${TH} sticky left-0 z-[2] bg-[#fafafa] pl-4 text-left shadow-[1px_0_0_rgba(15,23,42,0.06)]`}>Ürün kodu</th>
                  <th scope="col" className={`${TH} text-left`}>Ürün adı</th>
                  <th scope="col" className={`${TH} text-left`}>Grup</th>
                  <th scope="col" className={`${TH} text-left`}>Pazar</th>
                  <th scope="col" className={`${TH} bg-[#eef4ff] text-right text-[#0a5bd8]`}>Yıllık</th>
                  {BUDGET_MONTHS.map(([col, , tr]) => <th scope="col" key={col} className={`${TH} px-1.5 text-right`}>{tr}</th>)}
                  <th className="w-[76px]" aria-label="İşlemler" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => {
                  const isDirty = dirty.has(r.key)
                  return (
                    <tr key={r.key} className="group border-b border-black/[0.05] transition-colors hover:bg-black/[0.018]">
                      <td className="sticky left-0 z-[1] whitespace-nowrap bg-card py-1.5 pl-4 pr-3 font-semibold tabular-nums text-foreground shadow-[1px_0_0_rgba(15,23,42,0.06)] group-hover:bg-[#fafafa]">
                        <span className="inline-flex items-center gap-1.5">
                          {r.itemCode}
                          {isDirty && (
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-500" title={r.isNew ? 'Yeni — kaydedilmedi' : 'Değişti — kaydedilmedi'} />
                          )}
                        </span>
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-1.5 text-foreground/85" title={r.itemName}>{r.itemName || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-muted-foreground">{r.itemGroup || '—'}</td>
                      <td className="px-3 py-1.5"><MarketBadge market={r.market} /></td>
                      <td className="bg-[#f5f9ff] px-3 py-1.5 text-right text-[13.5px] font-semibold tabular-nums text-foreground">{fmtTon(sumTons(r.tons))}</td>
                      {BUDGET_MONTHS.map(([col, , tr], i) => (
                        <td key={col} className="px-0.5 py-1 text-right">
                          <TonInput
                            value={r.tons[i]}
                            ariaLabel={`${r.itemCode} ${BUDGET_MARKET_LABEL[r.market]} ${tr} (ton)`}
                            onCommit={(v) => setMonth(r.key, i, v)}
                          />
                        </td>
                      ))}
                      <td className="px-2 py-1">
                        <div className="flex items-center justify-end gap-0.5">
                          <FillAllButton row={r} onApply={(v) => setAllMonths(r.key, v)} />
                          <button
                            type="button"
                            onClick={() => removeRow(r)}
                            aria-label={`${r.itemCode} ${BUDGET_MARKET_LABEL[r.market]} satırını sil`}
                            title="Satırı sil"
                            className="grid h-7 w-7 place-items-center rounded-md text-subtle-foreground transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="bg-[#fafafa]">
                <TotalRow label="Toplam iç piyasa" total={totals.icTotal} months={totals.ic} tone="text-emerald-700" />
                <TotalRow label="Toplam ihracat" total={totals.ihrTotal} months={totals.ihr} tone="text-orange-700" />
                <TotalRow label="Genel toplam" total={totals.total} months={totals.all} tone="text-foreground" strong />
              </tfoot>
            </table>
          </div>
        </Surface>
        </>
      )}

      <Notice tone="info">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" strokeWidth={2} />
        <span>
          Tahmin Listesi'ne <strong className="font-semibold">Aktar</strong> yapıldığında AI bu tabloya bakar: bütçesi olan ürün ve ayda
          toplam tahmin bütçeye eşit olur; iç piyasa bütçesi yurt içi, ihracat bütçesi yurt dışı carilere son 3 yılın satış
          payına göre dağıtılır. Bir ürün için en fazla bir iç piyasa ve bir ihracat satırı girilebilir.
        </span>
      </Notice>

      {showAdd && (
        <AddBudgetModal
          fy={fy}
          catalog={catalog}
          catalogError={catalogError}
          existingKeys={existingKeys}
          onClose={() => setShowAdd(false)}
          onSubmit={addRow}
        />
      )}
      <ConfirmDialog {...confirmProps} />
    </div>
  )
}

// ── Alt bileşenler ────────────────────────────────────────────────────────

function MarketBadge({ market }: { market: BudgetMarket }) {
  return market === 'ic'
    ? <Badge tone="green">İç piyasa</Badge>
    : <Badge tone="orange">İhracat</Badge>
}

/** Toplam satırı — dolgulu renkli bant değil; açık gri zeminde, yalnız etiket renkli. */
function TotalRow({ label, total, months, tone, strong }: { label: string; total: number; months: number[]; tone: string; strong?: boolean }) {
  return (
    <tr className={`tabular-nums ${strong ? 'border-t border-black/[0.08] font-semibold text-foreground' : 'font-medium text-foreground/85'}`}>
      <td colSpan={4} className={`sticky left-0 z-[1] bg-[#fafafa] py-2 pl-4 pr-3 text-[12.5px] ${tone}`}>{label}</td>
      <td className="bg-[#eef4ff] px-3 py-2 text-right">{fmtTon(total)}</td>
      {months.map((v, i) => <td key={i} className="px-2 py-2 text-right">{fmtTon(v)}</td>)}
      <td />
    </tr>
  )
}

/**
 * "12×" — tüm aylara aynı miktar. Tarayıcının prompt() kutusu yerine düğmenin
 * altında küçük bir açılır alan: Enter uygular, Esc kapatır.
 */
function FillAllButton({ row, onApply, touch }: { row: Row; onApply: (v: number | null) => void; touch?: boolean }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const close = () => { setOpen(false); btnRef.current?.focus() }
  useDialogA11y(panelRef, close, { open, trap: false, lockScroll: false, initialFocus: inputRef })
  const apply = () => {
    const n = text.trim() === '' ? null : parseTrNumber(text)
    if (n != null && (!Number.isFinite(n) || n < 0)) return
    onApply(n == null ? null : Math.round(n * 1000) / 1000)
    close()
  }
  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          setText(row.tons.find((t) => t != null)?.toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 3 }) ?? '')
          setOpen((v) => !v)
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        title="Tüm aylara aynı miktarı yaz"
        aria-label={`${row.itemCode} ${BUDGET_MARKET_LABEL[row.market]}: tüm aylara aynı miktarı yaz`}
        className={`${touch ? 'h-11 min-w-11' : 'h-7'} rounded-md px-1.5 text-[12px] font-medium tabular-nums text-subtle-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground`}
      >
        12×
      </button>
      {open && (
        <div
          ref={panelRef}
          id={id}
          role="dialog"
          aria-label="Tüm aylara yaz"
          className="absolute right-0 top-[calc(100%+4px)] z-30 w-56 rounded-xl bg-card p-3 text-left shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_12px_32px_-8px_rgba(15,23,42,0.2)]"
        >
          <label className="block text-[12px] text-muted-foreground" htmlFor={`${id}-in`}>Her aya yazılacak miktar (ton)</label>
          <div className="mt-2 flex items-center gap-2">
            <input
              ref={inputRef}
              id={`${id}-in`}
              type="text"
              inputMode="decimal"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply() } }}
              className="h-8 min-w-0 flex-1 rounded-[7px] bg-black/[0.045] px-2.5 text-right text-[13px] tabular-nums text-foreground outline-none"
            />
            <Button variant="primary" size="md" onClick={apply}>Uygula</Button>
          </div>
        </div>
      )}
    </div>
  )
}

function TonInput({ value, onCommit, ariaLabel, wide = false }: {
  value: number | null
  onCommit: (v: number | null) => void
  ariaLabel: string
  /** Pencere ızgarasında hücreyi doldurur (tabloda sabit 68px) */
  wide?: boolean
}) {
  const shown = (v: number | null) => (v == null ? '' : v.toLocaleString('tr-TR', { maximumFractionDigits: 3, useGrouping: false }))
  const [draft, setDraft] = useState<string | null>(null)
  const skip = useRef(false)
  const commit = () => {
    if (skip.current) { skip.current = false; return }
    if (draft == null) return
    const text = draft
    setDraft(null)
    if (text.trim() === '') { if (value != null) onCommit(null); return }
    const n = parseTrNumber(text)
    if (!Number.isFinite(n) || n < 0) return
    const r = Math.round(n * 1000) / 1000
    if (value != null && Math.round(value * 1000) === Math.round(r * 1000)) return
    onCommit(r)
  }
  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft ?? shown(value)}
      placeholder="—"
      aria-label={ariaLabel}
      onFocus={(e) => { setDraft(shown(value)); e.currentTarget.select() }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') { skip.current = true; setDraft(null); e.currentTarget.blur() }
      }}
      enterKeyHint="next"
      autoComplete="off"
      className={`${wide ? 'w-full' : 'w-[64px]'} h-7 rounded-md bg-transparent px-1.5 text-right text-[13px] tabular-nums text-foreground outline-none transition-colors placeholder:text-subtle-foreground hover:bg-black/[0.04] focus:bg-card focus:shadow-[0_0_0_1.5px_hsl(var(--focus)/0.55)]`}
    />
  )
}

function AddBudgetModal({ fy, catalog, catalogError, existingKeys, onClose, onSubmit }: {
  fy: string
  catalog: CatalogItem[] | null
  catalogError: string | null
  existingKeys: Set<string>
  onClose: () => void
  onSubmit: (input: { item: CatalogItem; market: BudgetMarket; tons: Array<number | null> }) => void
}) {
  const [q, setQ] = useState('')
  const [item, setItem] = useState<CatalogItem | null>(null)
  const [market, setMarket] = useState<BudgetMarket>('ic')
  const [tons, setTons] = useState<Array<number | null>>(() => BUDGET_MONTHS.map(() => null))
  const [fill, setFill] = useState('')

  // Esc · odak tuzağı · odak dönüşü · kaydırma kilidi (lib/useDialogA11y)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogA11y(panelRef, onClose)

  const filtered = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr-TR')
    const list = catalog || []
    return (s ? list.filter((c) => c.pid.toLocaleLowerCase('tr-TR').includes(s) || c.name.toLocaleLowerCase('tr-TR').includes(s)) : list).slice(0, 60)
  }, [catalog, q])
  // Elle kod: listede yoksa yazılan kodla devam edilebilsin
  const typedCode = q.trim()
  const canUseTyped = !!typedCode && /^[\w.-]+$/.test(typedCode) && !(catalog || []).some((c) => c.pid === typedCode)

  const taken = (m: BudgetMarket) => !!item && existingKeys.has(`${item.pid}|${m}`)
  const duplicate = taken(market)
  const total = sumTons(tons)
  const canSubmit = !!item && !duplicate

  return createPortal(
    <div className="fixed inset-0 z-[9998] grid items-end overscroll-contain sm:place-items-center sm:p-4">
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/40 animate-[fadeIn_180ms_var(--ease-out)]" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-card pb-[env(safe-area-inset-bottom)] shadow-modal animate-[sheetUp_280ms_var(--ease-drawer)] sm:max-h-[88dvh] sm:max-w-[640px] sm:rounded-2xl sm:pb-0 sm:animate-[dialogIn_180ms_var(--ease-out)]">
        <header className="flex items-center gap-3 border-b border-black/[0.06] px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">Bütçe satırı ekle</h2>
            <p className="text-[12px] text-muted-foreground">{fyLabel(fy)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat" className="hit grid h-7 w-7 place-items-center rounded-full bg-black/[0.05] text-muted-foreground transition-colors hover:bg-black/[0.08] hover:text-foreground">
            <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2.2} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Ürün */}
          <div>
            <label className="text-[13px] font-medium text-foreground">Ürün</label>
            {item ? (
              <div className="mt-1.5 flex h-10 items-center gap-2 rounded-lg bg-black/[0.035] px-3">
                <span className="text-[13px] font-semibold tabular-nums text-foreground">{item.pid}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">{item.name || '—'}{item.group ? ` · ${item.group}` : ''}</span>
                <Button size="sm" variant="ghost" onClick={() => setItem(null)}>Değiştir</Button>
              </div>
            ) : (
              <>
                <label className="mt-1.5 flex h-8 items-center gap-2 rounded-[8px] bg-black/[0.045] px-2.5">
                  <Search className="h-3.5 w-3.5 text-subtle-foreground" strokeWidth={2} />
                  <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün kodu veya adı ara" className="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none placeholder:text-subtle-foreground" />
                </label>
                <div className="mt-2 max-h-52 divide-y divide-black/[0.05] overflow-y-auto rounded-lg shadow-[0_0_0_1px_rgba(15,23,42,0.08)]">
                  {catalog == null ? (
                    <div className="flex items-center gap-2 px-3 py-3 text-[12px] text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Ürün listesi yükleniyor…</div>
                  ) : (
                    <>
                      {filtered.map((c) => (
                        <button key={c.pid} type="button" onClick={() => setItem(c)} className="flex h-9 w-full items-center gap-2 px-3 text-left text-[13px] transition-colors hover:bg-black/[0.03]">
                          <span className="w-20 shrink-0 font-medium tabular-nums text-foreground">{c.pid}</span>
                          <span className="min-w-0 flex-1 truncate text-foreground/80">{c.name || '—'}</span>
                          {c.group && <span className="shrink-0 text-[12px] text-subtle-foreground">{c.group}</span>}
                        </button>
                      ))}
                      {canUseTyped && (
                        <button type="button" onClick={() => setItem({ pid: typedCode, name: '', group: '' })} className="h-9 w-full px-3 text-left text-[13px] font-medium text-primary hover:bg-black/[0.03]">
                          Listede yok — "{typedCode}" koduyla devam et
                        </button>
                      )}
                      {filtered.length === 0 && !canUseTyped && (
                        <div className="px-3 py-3 text-[12px] text-muted-foreground">Eşleşen ürün yok.{catalogError ? ` (${catalogError})` : ''}</div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Pazar */}
          <div>
            <label className="text-[13px] font-medium text-foreground">Pazar</label>
            <div className="mt-1.5">
              <Segmented
                label="Pazar"
                value={market}
                onChange={(m) => { if (!taken(m)) setMarket(m) }}
                options={MARKET_ORDER.map((m) => ({ value: m, label: `${BUDGET_MARKET_LABEL[m]}${taken(m) ? ' · var' : ''}` }))}
              />
            </div>
            {duplicate && (
              <p className="mt-1.5 text-[12px] text-rose-700">Bu ürün için {BUDGET_MARKET_LABEL[market]} satırı bu mali yılda zaten var — tablodan düzenle.</p>
            )}
          </div>

          {/* Aylar */}
          <div>
            <div className="flex items-end justify-between gap-2">
              <label className="text-[13px] font-medium text-foreground">Aylık miktar (ton)</label>
              <span className="flex items-center gap-2 text-[12px] text-muted-foreground">
                Her aya
                <input value={fill} onChange={(e) => setFill(e.target.value)} placeholder="ör. 375" inputMode="decimal" aria-label="Her aya yazılacak miktar" className="h-7 w-20 rounded-[7px] bg-black/[0.045] px-2 text-right text-[13px] tabular-nums outline-none" />
                <Button
                  size="sm"
                  onClick={() => {
                    const n = fill.trim() === '' ? null : parseTrNumber(fill)
                    if (n != null && (!Number.isFinite(n) || n < 0)) return
                    setTons(BUDGET_MONTHS.map(() => (n == null ? null : Math.round(n * 1000) / 1000)))
                  }}
                >
                  Uygula
                </Button>
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {BUDGET_MONTHS.map(([col, , tr], i) => (
                <label key={col} className="rounded-lg bg-black/[0.035] px-2 py-1">
                  <span className="block text-[11.5px] text-muted-foreground">{tr}</span>
                  <TonInput wide value={tons[i]} ariaLabel={`${tr} (ton)`} onCommit={(v) => setTons((p) => p.map((t, j) => (j === i ? v : t)))} />
                </label>
              ))}
            </div>
            <p className="mt-2 text-right text-[12.5px] text-muted-foreground">Yıllık toplam <strong className="font-semibold tabular-nums text-foreground">{fmtTon(total)} ton</strong></p>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-black/[0.06] px-5 py-3">
          <Button onClick={onClose}>Vazgeç</Button>
          <Button variant="primary" disabled={!canSubmit} onClick={() => item && onSubmit({ item, market, tons })}>
            Tabloya ekle
          </Button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
