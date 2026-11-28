import { Delta, Term } from "@/cbot/ui"

/**
 * Karşılaştırma şeridi (`compareItems`): bu hafta büyük rakam, yanında geçen hafta / geçen yıl /
 * 5 yıl ortalamasından fark; her farkın altında karşılaştırılan değer yazılır. Eksik fark "—" kalır.
 */
export function CompareStrip({ items, label }) {
  return (
    <dl className="cbot-compare" aria-label={label}>
      {items.map((it) => (
        <div key={it.key} className="cbot-compare-item">
          <dt>{it.term ? <Term id={it.term}>{it.label}</Term> : it.label}</dt>
          <dd className="cbot-compare-fig num" data-main={it.main || undefined}>
            {it.main || it.dir === undefined ? it.value : <Delta dir={it.dir} size="lg">{it.value}</Delta>}
          </dd>
          <dd className="cbot-compare-cap">{it.caption}</dd>
        </div>
      ))}
    </dl>
  )
}
