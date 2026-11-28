// ════════════════════════════════════════════════════════════════════════════
// ExecutiveSummaryHero — dark navy hero kartı (YÖNETİCİ ÖZETİ)
// ────────────────────────────────────────────────────────────────────────────
// Referans patern: orange-glow pill üstte, narrative paragraph altında,
// gradient highlight'lı kelimeler, en altta 3 stat. Premium executive feel.
// ════════════════════════════════════════════════════════════════════════════

import { HugeiconsIcon } from '@hugeicons/react'
import { AiBrain04Icon, ChartLineData01Icon, TradeUpIcon, PercentSquareIcon } from '@hugeicons/core-free-icons'
import { motion } from 'framer-motion'
import { buildExecutiveSummary } from '../../lib/forecast/buildExecutiveSummary.jsx'
import { fmtTon, fmtPct } from '../../lib/forecast/format.js'

type Snapshot = {
  traderName: string
  filterScope: string
  resolvedSubCount: number
  totalQtyLast12: number
  yoy: number | null
  horizon: number
  forecastTotal: number
  /** Seçim ölçütünün yüzdesi — aralıklı seride dönem toplamı sapması, diğerinde WAPE */
  bestModelError: number | null
  bestModelMetricKey?: string | null
  bestModelMetricLabel?: string | null
  intermittenceIndex: number | null
  character: string
  topCustomers: Array<{ id: string; name: string | null; pct: number }>
  historyKeys: string[]
}

export function ExecutiveSummaryHero({ snapshot }: { snapshot: Snapshot }) {
  const summary = buildExecutiveSummary(snapshot)

  // Aktivite: kaç ay aktif / toplam ay
  const totalMonths = snapshot.historyKeys.length
  const activeMonths = snapshot.intermittenceIndex != null
    ? Math.round(snapshot.intermittenceIndex * totalMonths)
    : null

  // Doğruluk = 100 − sapma (clamp 0-100). Sapma, modelin SEÇİLDİĞİ ölçüt:
  // aralıklı seride dönem toplamı sapması, diğerinde aylık WAPE. Önceki sürüm
  // ham MAPE kullanıyordu; aralıklı seride MAPE binlerce çıktığı için doğruluk
  // her zaman %0'a çakılıyordu.
  const accuracy = snapshot.bestModelError != null
    ? Math.max(0, Math.min(100, 100 - snapshot.bestModelError))
    : null

  return (
    <section
      className="relative flex h-full flex-col overflow-hidden rounded-2xl"
      style={{
        background: 'linear-gradient(135deg, #0a1f4a 0%, #1e467a 50%, #1d4ed8 100%)',
      }}
    >
      {/* Subtle dot pattern overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.10) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          opacity: 0.4,
        }}
      />
      {/* Orange glow blob — sağ alt köşede ambient ışık */}
      <div
        aria-hidden="true"
        className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(240,122,35,0.18) 0%, transparent 65%)' }}
      />
      {/* Üst gradient şerit */}
      <div
        aria-hidden="true"
        className="h-[3px]"
        style={{ background: 'linear-gradient(90deg, #f07a23 0%, #fbbf24 50%, #f07a23 100%)' }}
      />
      <div className="relative flex flex-1 flex-col p-4 md:p-5">
        {/* "YÖNETİCİ ÖZETİ" pill — self-start sayesinde içerik genişliği, full-stretch yok */}
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
          className="inline-flex w-fit items-center gap-1.5 self-start rounded-md px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider"
          style={{
            background: 'rgba(240,122,35,0.18)',
            color: '#fcd34d',
            border: '1px solid rgba(251,191,36,0.30)',
            boxShadow: '0 0 18px rgba(240,122,35,0.20)',
          }}
        >
          <HugeiconsIcon icon={AiBrain04Icon} size={15} strokeWidth={2} />
          YÖNETİCİ ÖZETİ
        </motion.span>

        {/* Narrative paragraph */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
          className="mt-3 text-[14px] font-medium leading-[1.55] text-white md:text-[15.5px] md:leading-[1.5]"
        >
          {summary}
        </motion.p>

        {/* 3 stat row — mt-auto wrapper pushes block to bottom (matches chart card height) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
          className="mt-auto pt-4"
        >
          <div
            className="grid grid-cols-3 gap-px overflow-hidden rounded-xl"
            style={{ background: 'rgba(255,255,255,0.08)' }}
          >
            <HeroStat
              icon={ChartLineData01Icon}
              label="Son 12 Ay"
              value={fmtTon(snapshot.totalQtyLast12)}
            />
            <HeroStat
              icon={TradeUpIcon}
              label="Aktivite"
              value={activeMonths != null && totalMonths > 0
                ? `${activeMonths}/${totalMonths} ay`
                : '—'}
            />
            <HeroStat
              icon={PercentSquareIcon}
              label="Model Doğruluk"
              value={accuracy != null ? `%${accuracy.toFixed(0)}` : '—'}
              sub={snapshot.yoy != null ? `YoY ${fmtPct(snapshot.yoy)}` : undefined}
            />
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ────────────────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function HeroStat({ icon, label, value, sub }: { icon: any; label: string; value: string; sub?: string }) {
  return (
    <div
      className="px-3 py-2.5 transition-colors hover:bg-white/[0.04] md:px-4 md:py-3"
      style={{ background: 'rgba(13,30,68,0.45)' }}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-200/85">
        <HugeiconsIcon icon={icon} size={11} strokeWidth={2.2} />
        {label}
      </div>
      <div className="mt-1 text-[16px] font-extrabold leading-none tracking-tight tabular-nums text-white md:text-[19px]">
        {value}
      </div>
      {sub && (
        <div className="mt-0.5 text-[11px] font-medium text-slate-300">{sub}</div>
      )}
    </div>
  )
}
