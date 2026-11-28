// ════════════════════════════════════════════════════════════════════════════
// planExport — Tahmin Listesi (nihai plan) Excel + PDF çıktısı
// ────────────────────────────────────────────────────────────────────────────
// Satış Tahmini sayfasındaki export deseniyle aynı: Excel için SheetJS lazy CDN
// yüklemesi, PDF için window.open + window.print. Çıktı EKRANDA GÖRÜNENİ yansıtır
// (arama filtresi aktifse filtre bilgisi başlığa yazılır).
// ════════════════════════════════════════════════════════════════════════════

import { baseAmountOf } from './weeklyPlan.js'
import type { Plan, PlanRow } from './weeklyPlan.js'

// Ay → ürün kümülatif gruplama (TahminListesiPage'de hesaplanır, burada tüketilir)
export type PlanProductGroup = {
  pid: string
  /** Satır örneği kimliği — aynı ürün+ay birden fazla kez olabilir (farklı cari) */
  lineId: string
  name: string
  /** Kategori L2 — üst kırılım */
  seg2: string
  /** Kategori L3 — L2 altındaki kırılım */
  seg: string
  /** Teslim rotası (ERP maliyet grubu) — aylık tutar bu rotadan hesaplanır */
  costGroup: string
  /** Marj yüzdesi (madde 4) — null → marjsız */
  marginPct: number | null
  cariId: string
  cariName: string
  cariMixed: boolean
  weeks: PlanRow[]
  qty: number
  /**
   * AI'ın önerdiği aylık miktar ("Aylık Miktar (AI)", salt-okunur — SOP Faz I
   * madde 2). null → AI önerisi yok (elle eklenen, kilitli ya da yalnız ERP'den
   * gelen satır).
   */
  aiQty: number | null
  /** Satır ERP'deki daha önce yapılmış tahminden geldi (kilitsiz, düzenlenebilir) */
  fromErp: boolean
  unitPrice: number | null
  /** Marj öncesi aylık tutar */
  baseAmount: number
  /** Marjlı aylık tutar — ERP'ye giden */
  amount: number
  /** ERP'deki kesinleşmiş (kilitli) veriden gelen satır — salt-okunur */
  locked: boolean
}
// Kategori L3 kırılımı — ekranda L2 ile ürün arasında
export type PlanSegmentGroup = {
  seg: string                 // '' → L3 tanımsız ürünler
  products: PlanProductGroup[]
  qty: number
  /** AI önerisi toplamı — hiçbir üründe AI önerisi yoksa null */
  aiQty: number | null
  /** Marj öncesi */
  baseAmount: number
  /** Marjlı */
  amount: number
}
// Kategori L2 kırılımı — ekranda ay ile L3 arasındaki ÜST kırılım
export type PlanL2Group = {
  seg2: string                // '' → L2 tanımsız ürünler
  segments: PlanSegmentGroup[]
  qty: number
  /** AI önerisi toplamı — hiçbir üründe AI önerisi yoksa null */
  aiQty: number | null
  /** Marj öncesi */
  baseAmount: number
  /** Marjlı */
  amount: number
}
export type PlanMonthGroup = {
  monthKey: string
  label: string
  /** Ekran hiyerarşisi: ay → L2 → L3 → ürün */
  l2Groups: PlanL2Group[]
  /** Düz ürün listesi — Excel/PDF bunu kullanır (pivotlanabilir olsun diye) */
  products: PlanProductGroup[]
  qty: number
  /** AI önerisi toplamı — hiçbir üründe AI önerisi yoksa null */
  aiQty: number | null
  /** Marj öncesi */
  baseAmount: number
  /** Marjlı */
  amount: number
}

export type PlanExportInput = {
  plan: Plan
  months: PlanMonthGroup[]
  /** Aktif arama filtresi — doluysa çıktı kısmi, başlıkta belirtilir */
  query?: string
  /** Filtre uygulanmış satır sayısı / plandaki toplam satır sayısı */
  shownRows: number
  totalRows: number
}

// ────────────────────────────────────────────────────────────────────────────
// Yardımcılar
// ────────────────────────────────────────────────────────────────────────────
const num2 = (v: number | null | undefined): number | null =>
  v == null || !isFinite(v) ? null : +Number(v).toFixed(2)

// Tutar hücresi — fiyat listesinde kayıt yoksa tutar 0 çıkar; hücreyi BOŞ bırak.
// (0 yazmak "geliri sıfır" gibi okunur; ekranda da '—' gösteriliyor.)
const amtCell = (v: number | null | undefined): number | null =>
  v == null || !(v > 0) ? null : num2(v)

// Dosya adı için YEREL tarih — toISOString() UTC verir, TR'de akşam saatlerinde
// bir önceki günü yazardı.
const todayLocal = (): string => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const traderLabelOf = (plan: Plan): string =>
  (plan.trader?.codes || []).filter(Boolean).join(', ') || '—'

const fileSlug = (plan: Plan): string => {
  const codes = (plan.trader?.codes || []).filter(Boolean)
  return codes.length === 1 ? codes[0] : `${codes.length}trader`
}

const genStr = (plan: Plan): string => {
  try { return new Date(plan.generatedAt).toLocaleString('tr-TR') } catch { return '—' }
}

const escHtml = (s: unknown): string =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const tonFmt = (v: number): string => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 })
const aiFmt = (v: number | null): string => (v == null ? '—' : tonFmt(v))

/** Satırın kaynağı — Excel/PDF "Kaynak" sütunu */
const sourceLabel = (p: PlanProductGroup): string =>
  p.locked ? 'Kilitli (ERP)'
    : p.weeks.some((w) => w.manual) ? 'Manuel'
      : p.fromErp ? 'ERP (önceki tahmin)'
        : 'Tahmin'
const amtFmt = (v: number | null): string =>
  v == null || v <= 0 ? '—' : v.toLocaleString('tr-TR', { maximumFractionDigits: 2 })

// SheetJS'i lazy yükle (Satış Tahmini export'uyla aynı CDN sürümü)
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

// SheetJS minimal yüzeyi — global CDN objesi tiplenmemiş
type Aoa = Array<Array<string | number | null>>
type XlsxLike = {
  utils: {
    book_new(): unknown
    aoa_to_sheet(data: Aoa): { [k: string]: unknown; '!cols'?: Array<{ wch: number }> }
    book_append_sheet(wb: unknown, ws: unknown, name: string): void
  }
  writeFile(wb: unknown, fileName: string): void
}

// ────────────────────────────────────────────────────────────────────────────
// Excel — 3 sheet: Özet · Aylık Plan · Haftalık Plan
// ────────────────────────────────────────────────────────────────────────────
export function exportPlanExcel({ plan, months, query, shownRows, totalRows }: PlanExportInput): void {
  if (!plan || months.length === 0) { alert('Aktarılacak tahmin listesi yok.'); return }

  withXlsx((raw) => {
    const X = raw as XlsxLike
    const wb = X.utils.book_new()

    const addSheet = (name: string, data: Aoa, widths: number[]) => {
      const ws = X.utils.aoa_to_sheet(data)
      ws['!cols'] = widths.map((wch) => ({ wch }))
      X.utils.book_append_sheet(wb, ws, name)
    }

    const totalQty = months.reduce((s, m) => s + m.qty, 0)
    const totalAmount = months.reduce((s, m) => s + m.amount, 0)
    const productCount = new Set(months.flatMap((m) => m.products.map((p) => p.pid))).size

    // ─── Sheet 1: Özet ───
    const summary: Aoa = [
      ['tyro Forecast — Tahmin Listesi (nihai plan)'],
      [],
      ['— Plan —'],
      ['Trader kod(ları)', traderLabelOf(plan)],
      ['Trader ad(ları)', (plan.trader?.names || []).filter(Boolean).join(', ') || '—'],
      ['Kapsam', plan.trader?.scope === 'ana' ? 'Ana Trader' : 'Trader'],
      ['Model', plan.modelLabel || '—'],
      ['Senaryo', plan.scenarioLabel || 'Yok'],
      ['Geçmiş baz alma', plan.baselineLabel || 'Tüm geçmiş'],
      ['Aktarım zamanı', genStr(plan)],
      ['Arama filtresi', query ? `"${query}" (${shownRows} / ${totalRows} satır)` : 'Yok — tüm plan'],
      [],
      ['— Toplamlar —'],
      ['Ay sayısı', months.length],
      ['Ürün sayısı', productCount],
      ['Satır sayısı (hafta)', shownRows],
      ['— bunlardan manuel', months.reduce((s, m) =>
        s + m.products.reduce((ps, p) => ps + p.weeks.filter((w) => w.manual).length, 0), 0)],
      ['Toplam Miktar (ton)', num2(totalQty)],
      ['Toplam Tutar (marj öncesi)', amtCell(months.reduce((s, m) => s + m.baseAmount, 0))],
      ['Toplam Tutar (marjlı)', amtCell(totalAmount)],
      [],
      ['— Ay Bazında —'],
      ['Ay', 'Ürün', 'Miktar (ton)', 'Marjlı Tutar'],
      ...months.map((m): Array<string | number | null> =>
        [m.label, m.products.length, num2(m.qty), amtCell(m.amount)]),
      ['TOPLAM', productCount, num2(totalQty), amtCell(totalAmount)],
    ]
    addSheet('Özet', summary, [26, 22, 16, 16])

    // ─── Sheet 2: Aylık Plan (ürün kümülatif — ekrandaki ana tablo) ───
    const monthlyHeader: Array<string | number | null> = [
      'Ay', 'Ürün Kodu', 'Ürün Adı', 'Ürün Grubu (L2)', 'Alt Grup (L3)', 'Cari Kodu', 'Cari Adı',
      'Maliyet Grubu', 'Marj %', 'Aylık Miktar (AI)', 'Aylık Miktar (ton)', 'Birim Maliyet (/ton)', 'Aylık Tutar (marj öncesi)', 'Marjlı Tutar', 'Kaynak',
    ]
    const monthlyRows: Aoa = []
    for (const m of months) {
      for (const p of m.products) {
        monthlyRows.push([
          m.label, p.pid, p.name || '', p.seg2 || '', p.seg || '',
          p.cariId || '', p.cariMixed ? 'Karışık' : (p.cariName || ''),
          p.costGroup || '', p.marginPct ?? null,
          num2(p.aiQty), num2(p.qty), num2(p.unitPrice), p.locked ? null : amtCell(p.baseAmount), amtCell(p.amount),
          sourceLabel(p),
        ])
      }
      // Ay toplam satırı — Excel'de ay blokları arası ayrım
      // 15 sütun: Ay, Kod, Ad, L2, L3, CariKod, CariAd, MaliyetGrubu, Marj%,
      //           MiktarAI, Miktar, BirimMaliyet, MarjÖncesiTutar, MarjlıTutar, Kaynak
      monthlyRows.push([`${m.label} — TOPLAM`, '', '', '', '', '', '', '', '', num2(m.aiQty), num2(m.qty), null, amtCell(m.baseAmount), amtCell(m.amount), ''])
    }
    addSheet('Aylık Plan', [monthlyHeader, ...monthlyRows], [16, 16, 34, 22, 20, 14, 30, 16, 8, 18, 18, 18, 22, 16, 16])

    // ─── Sheet 3: Haftalık Plan (en ince kırılım — pivot/analiz için) ───
    const weeklyHeader: Array<string | number | null> = [
      'Ay', 'Hafta', 'Dönem', 'Ürün Kodu', 'Ürün Adı', 'Ürün Grubu (L2)', 'Alt Grup (L3)',
      'Cari Kodu', 'Cari Adı', 'Maliyet Grubu', 'Marj %', 'Miktar (AI)', 'Miktar (ton)', 'Birim Maliyet (/ton)', 'Tutar (marj öncesi)', 'Marjlı Tutar', 'Kaynak',
    ]
    const weeklyRows: Aoa = []
    for (const m of months) {
      for (const p of m.products) {
        for (const w of p.weeks) {
          weeklyRows.push([
            m.label, w.weekNo, w.period, w.pid, w.name || '', w.seg2 || '', w.seg || '',
            w.cariId || '', w.cariName || '', w.costGroup || '',
            w.marginPct ?? null,
            num2(w.aiQty ?? null), num2(w.qty), num2(w.unitPrice ?? null),
            w.locked ? null : amtCell(parseFloat(baseAmountOf(w)) || 0), amtCell(parseFloat(w.amount) || 0),
            w.locked ? 'Kilitli (ERP)' : w.manual ? 'Manuel' : w.fromErp ? 'ERP (önceki tahmin)' : 'Tahmin',
          ])
        }
      }
    }
    addSheet('Haftalık Plan', [weeklyHeader, ...weeklyRows], [16, 8, 24, 16, 34, 22, 20, 14, 30, 16, 8, 14, 14, 18, 20, 16, 18])

    X.writeFile(wb, `TYRO_TahminListesi_${fileSlug(plan)}_${todayLocal()}.xlsx`)
  })
}

// ────────────────────────────────────────────────────────────────────────────
// PDF — window.open + print (ay bazlı ürün tabloları)
// ────────────────────────────────────────────────────────────────────────────
export function exportPlanPDF({ plan, months, query, shownRows, totalRows }: PlanExportInput): void {
  if (!plan || months.length === 0) { alert('Aktarılacak tahmin listesi yok.'); return }

  const w = window.open('', '_blank')
  if (!w) { alert('Popup engelli — bu site için popup izni verin.'); return }

  try {
    const totalQty = months.reduce((s, m) => s + m.qty, 0)
    const totalAmount = months.reduce((s, m) => s + m.amount, 0)
    const productCount = new Set(months.flatMap((m) => m.products.map((p) => p.pid))).size
    const traderLabel = traderLabelOf(plan)
    const traderNames = (plan.trader?.names || []).filter(Boolean).join(', ')
    const dateStr = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

    const monthTablesHTML = months.map((m) => {
      const rows = m.products.map((p) => `<tr>
        <td style="font-family:monospace;font-weight:600">${escHtml(p.pid)}${
          p.locked
            ? ' <span style="font-family:inherit;font-size:8px;font-weight:700;color:#fff;background:#334155;padding:1px 3px;border-radius:3px">KİLİTLİ</span>'
            : p.weeks.some((w) => w.manual)
              ? ' <span style="font-family:inherit;font-size:8px;font-weight:700;color:#1d4ed8;background:#eff6ff;padding:1px 3px;border-radius:3px">MANUEL</span>'
              : p.fromErp
                ? ' <span style="font-family:inherit;font-size:8px;font-weight:700;color:#047857;background:#ecfdf5;padding:1px 3px;border-radius:3px">ERP</span>'
                : ''}</td>
        <td>${escHtml(p.name || '—')}</td>
        <td style="color:#475569">${escHtml(p.seg2 || '—')}</td>
        <td style="color:#475569">${escHtml(p.seg || '—')}</td>
        <td style="color:#475569">${escHtml(p.costGroup || '—')}</td>
        <td style="text-align:right;color:#475569">${p.marginPct != null ? `%${escHtml(String(p.marginPct))}` : '—'}</td>
        <td>${p.cariId
          ? `<span style="font-family:monospace;font-weight:600">${escHtml(p.cariId)}</span>${
              p.cariMixed ? ' <em style="color:#b45309">(karışık)</em>'
                          : (p.cariName ? `<div style="font-size:9px;color:#64748b">${escHtml(p.cariName)}</div>` : '')}`
          : '<em style="color:#94a3b8">belirlenmedi</em>'}</td>
        <td style="text-align:right;color:#475569">${aiFmt(p.aiQty)}</td>
        <td style="text-align:right;font-weight:600">${tonFmt(p.qty)}</td>
        <td style="text-align:right;color:#475569">${p.unitPrice != null ? amtFmt(p.unitPrice) : '—'}</td>
        <td style="text-align:right;color:#475569">${p.locked ? '—' : amtFmt(p.baseAmount)}</td>
        <td style="text-align:right;font-weight:600">${amtFmt(p.amount)}</td>
      </tr>`).join('')
      return `<div class="month-block">
        <h2>${escHtml(m.label)}
          <span style="float:right;font-size:11px;color:#64748b;text-transform:none;letter-spacing:0">
            ${m.products.length} ürün · Toplam Miktar <strong>${tonFmt(m.qty)}</strong> ton · Marjlı Tutar <strong>${amtFmt(m.amount)}</strong>
          </span>
        </h2>
        <table>
          <thead><tr>
            <th>Ürün Kodu</th><th>Ürün Adı</th><th>Ürün Grubu (L2)</th><th>Alt Grup (L3)</th><th>Maliyet Grubu</th><th style="text-align:right">Marj %</th><th>Cari Hesabı</th>
            <th style="text-align:right">Aylık Miktar (AI)</th>
            <th style="text-align:right">Aylık Miktar (ton)</th>
            <th style="text-align:right">Birim Maliyet</th>
            <th style="text-align:right">Aylık Tutar</th>
            <th style="text-align:right">Marjlı Tutar</th>
          </tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr>
            <!-- 12 sütun: Kod, Ad, L2, L3, MaliyetGrubu, Marj%, Cari, MiktarAI, Miktar, BirimMaliyet, Tutar, MarjlıTutar -->
            <td colspan="7" style="font-weight:700">${escHtml(m.label)} — TOPLAM</td>
            <td style="text-align:right;font-weight:700;color:#475569">${aiFmt(m.aiQty)}</td>
            <td style="text-align:right;font-weight:700">${tonFmt(m.qty)}</td>
            <td></td>
            <td style="text-align:right;font-weight:700">${amtFmt(m.baseAmount)}</td>
            <td style="text-align:right;font-weight:700">${amtFmt(m.amount)}</td>
          </tr></tfoot>
        </table>
      </div>`
    }).join('')

    const filterBanner = query ? `
      <div style="margin:14px 0;padding:10px 14px;border-radius:8px;background:#fff7ed;border-left:4px solid #ea580c">
        <div style="font-size:10px;color:#9a3412;text-transform:uppercase;letter-spacing:.04em;font-weight:600">Kısmi liste — arama filtresi aktif</div>
        <div style="margin-top:3px;font-size:12px;color:#7c2d12">"${escHtml(query)}" · ${shownRows} / ${totalRows} satır gösteriliyor</div>
      </div>` : ''

    const scenarioBanner = plan.scenarioLabel ? `
      <div style="margin:14px 0;padding:10px 14px;border-radius:8px;background:#fef9c3;border-left:4px solid #ca8a04">
        <div style="font-size:10px;color:#854d0e;text-transform:uppercase;letter-spacing:.04em;font-weight:600">Senaryo uygulanmış</div>
        <div style="margin-top:3px;font-size:12px;color:#713f12">${escHtml(plan.scenarioLabel)}</div>
      </div>` : ''

    const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8"/>
  <title>tyro Forecast — Tahmin Listesi — ${escHtml(traderLabel)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    body { font-family: -apple-system, 'Segoe UI', Inter, Arial, sans-serif; color: #1a2332; margin: 0; padding: 18px; font-size: 12px; }
    h1 { font-size: 22px; margin: 0 0 4px; letter-spacing: -.02em; }
    h2 { font-size: 13px; margin: 18px 0 6px; color: #1e467a; text-transform: uppercase; letter-spacing: .05em; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
    .meta { font-size: 11px; color: #64748b; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 16px 0; }
    .kpi { padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; }
    .kpi-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; font-weight: 600; }
    .kpi-value { font-size: 18px; font-weight: 700; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 4px; }
    th { text-align: left; padding: 6px 8px; background: #f1f5f9; font-weight: 600; color: #475569; border-bottom: 2px solid #cbd5e1; font-size: 10px; text-transform: uppercase; letter-spacing: .04em; }
    td { padding: 5px 8px; border-bottom: 1px solid #e5e7eb; }
    tfoot td { border-top: 2px solid #cbd5e1; border-bottom: none; background: #f8fafc; }
    .month-block { margin-bottom: 14px; }
    @media print { .month-block { page-break-inside: avoid; } }
    .footer { margin-top: 20px; padding-top: 10px; border-top: 1px solid #e5e7eb; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <header style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1e467a;padding-bottom:10px">
    <div>
      <h1>tyro Forecast — Tahmin Listesi</h1>
      <div class="meta">Trader: <strong>${escHtml(traderLabel)}</strong>${traderNames ? ` (${escHtml(traderNames)})` : ''} · Model: <strong>${escHtml(plan.modelLabel || '—')}</strong> · ${months.length} ay · ${shownRows.toLocaleString('tr-TR')} haftalık satır</div>
      <div class="meta" style="margin-top:2px">Geçmiş baz alma: <strong>${escHtml(plan.baselineLabel || 'Tüm geçmiş')}</strong> · Aktarım: ${escHtml(genStr(plan))}</div>
    </div>
    <div class="meta" style="text-align:right">
      <div>Rapor: ${dateStr}</div>
      <div style="margin-top:2px">Tutar = miktar × birim fiyat</div>
    </div>
  </header>

  ${scenarioBanner}
  ${filterBanner}

  <div class="kpi-grid">
    <div class="kpi"><div class="kpi-label">Ay</div><div class="kpi-value">${months.length}</div></div>
    <div class="kpi"><div class="kpi-label">Ürün</div><div class="kpi-value">${productCount}</div></div>
    <div class="kpi"><div class="kpi-label">Toplam Miktar</div><div class="kpi-value">${tonFmt(totalQty)} ton</div></div>
    <div class="kpi"><div class="kpi-label">Toplam Tutar (marjlı)</div><div class="kpi-value">${amtFmt(totalAmount)}</div></div>
  </div>

  ${monthTablesHTML}

  <div class="footer">
    <span>TYRO Tech · TYRO AI · tyroforecast</span>
    <span>${dateStr}</span>
  </div>
</body>
</html>`

    w.document.open()
    w.document.write(html)
    w.document.close()
    setTimeout(() => {
      try { w.print() } catch { /* kullanıcı iptal etti */ }
    }, 600)
  } catch (err) {
    console.error('[exportPlanPDF]', err)
    const msg = err instanceof Error ? err.message : String(err)
    w.document.body.innerHTML = `<pre style="padding:20px;color:#be123c;font:14px monospace">PDF hata: ${escHtml(msg)}</pre>`
  }
}
