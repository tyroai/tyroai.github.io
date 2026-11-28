// ════════════════════════════════════════════════════════════════════════════
// ExecutiveKpiCards — Anasayfa üst sıra (4 KPI)
// ────────────────────────────────────────────────────────────────────────────
// Toplam Sipariş · Toplam Miktar · Toplam Müşteri · Toplam Ürün
// Snapshot'tan beslenir; her kartın kendine has accent rengi + hover etkisi.
// ════════════════════════════════════════════════════════════════════════════

import { HugeiconsIcon } from '@hugeicons/react'
import {
  PackageAddIcon,
  DashboardSquareAddIcon,
  UserGroup03Icon,
  Archive02Icon,
} from '@hugeicons/core-free-icons'
import { fmtNumber, fmtTon } from '../../lib/forecast/format.js'
import { useCountUp } from '../../lib/anim/useCountUp.js'

type Snapshot = {
  recordCount: number
  totalQtyLast12: number
  yoy: number | null
  uniqueCustomers: number
  uniqueProducts: number
  topProducts: Array<{ id: string; name: string | null; pct: number }>
  topCustomers: Array<{ id: string; name: string | null; pct: number }>
}

export function ExecutiveKpiCards({ snapshot }: { snapshot: Snapshot }) {
  // ── User-friendly executive sub metinleri için hesaplar ──
  // Top-3 müşteri toplam paydası
  const top3CustomerPct = snapshot.topCustomers.slice(0, 3).reduce((s, c) => s + (c.pct || 0), 0)
  // Top-1 ürün payı (lider ürün konsantrasyonu)
  const top1ProductPct = snapshot.topProducts[0]?.pct ?? 0
  const top1ProductName = snapshot.topProducts[0]?.id ?? null

  // Toplam Sipariş alt metni — kayıt sayısına göre nüanslı
  const orderSub = snapshot.recordCount > 0
    ? 'Geçmiş satış işlem kayıtları'
    : 'Henüz işlem kaydı yok'

  // Toplam Miktar alt metni — YoY varsa kısa, yoksa açıklayıcı
  const qtySub = snapshot.yoy != null
    ? 'Son 12 ayda gerçekleşen'
    : 'Son 12 ay toplam satış'

  // Toplam Müşteri alt metni — konsantrasyon insight'ı + risk uyarısı
  let customerSub: string
  if (snapshot.uniqueCustomers === 0) {
    customerSub = 'Veri yok'
  } else if (top3CustomerPct >= 60) {
    customerSub = `Top 3 satışın %${top3CustomerPct.toFixed(0)}'i — yüksek bağımlılık`
  } else if (top3CustomerPct > 0) {
    customerSub = `Top 3 satışın %${top3CustomerPct.toFixed(0)}'ini oluşturuyor`
  } else {
    customerSub = 'Müşteri portföyü dağılımı'
  }

  // Toplam Ürün alt metni — lider ürün payı varsa onunla, yoksa portföy bilgisi
  let productSub: string
  if (snapshot.uniqueProducts === 0) {
    productSub = 'Veri yok'
  } else if (top1ProductName && top1ProductPct > 0) {
    productSub = `Lider: ${top1ProductName} (%${top1ProductPct.toFixed(0)})`
  } else {
    productSub = 'Ürün portföyü genişliği'
  }

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard
        accent="#1e467a"
        icon={<HugeiconsIcon icon={DashboardSquareAddIcon} size={13} strokeWidth={2} />}
        label="Toplam miktar"
        valueNumber={snapshot.totalQtyLast12}
        valueFmt={fmtTon}
        sub={qtySub}
      />
      <KpiCard
        accent="#1e467a"
        icon={<HugeiconsIcon icon={Archive02Icon} size={13} strokeWidth={2} />}
        label="Toplam sipariş"
        valueNumber={snapshot.recordCount}
        valueFmt={(n) => fmtNumber(Math.round(n))}
        sub={orderSub}
      />
      <KpiCard
        accent="#1e467a"
        icon={<HugeiconsIcon icon={UserGroup03Icon} size={13} strokeWidth={2} />}
        label="Toplam müşteri"
        valueNumber={snapshot.uniqueCustomers}
        valueFmt={(n) => fmtNumber(Math.round(n))}
        sub={customerSub}
      />
      <KpiCard
        accent="#1e467a"
        icon={<HugeiconsIcon icon={PackageAddIcon} size={13} strokeWidth={2} />}
        label="Toplam ürün"
        valueNumber={snapshot.uniqueProducts}
        valueFmt={(n) => fmtNumber(Math.round(n))}
        sub={productSub}
      />
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────

type KpiCardProps = {
  accent: string
  icon: React.ReactNode
  label: string
  valueNumber: number
  valueFmt: (n: number) => string
  sub: string
}

function KpiCard({ accent, icon, label, valueNumber, valueFmt, sub }: KpiCardProps) {
  // İlk çizimde değer doğrudan; yalnız yeni tahminle değişince 400ms geçiş
  const animated = useCountUp(valueNumber)

  return (
    // Planlama sayfalarındaki özet karolarıyla aynı: lacivert ikon çipi (%30),
    // etiket, büyük rakam, tek satır açıklama.
    <div data-accent-color={accent} className="relative min-w-0 overflow-hidden rounded-xl bg-card px-4 py-3.5 shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_1px_2px_rgba(15,23,42,0.04)]">
      <header className="flex items-center gap-2">
        <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-soft text-primary">{icon}</span>
        <span className="truncate text-[12.5px] font-medium text-muted-foreground">{label}</span>
      </header>
      <p className="mt-2 min-w-0 truncate text-[20px] font-semibold leading-none tracking-[-0.025em] tabular-nums text-foreground md:text-[24px]">
        {valueFmt(animated)}
      </p>
      <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-subtle-foreground" title={sub}>{sub}</p>
    </div>
  )
}

