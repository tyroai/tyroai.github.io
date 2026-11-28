import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { splitWords } from "@/cbot/lib/headline"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { useLocale } from "@/hooks/useLocale"
import { domainStyle } from "@/cbot/domains"

/** Vurgulu değer: üstüne gelince (ya da odaklanınca) karşılaştırma tablosunu gösterir. */
function Chip({ tip, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <b className="cbot-chip" tabIndex={0}>
          {children}
        </b>
      </TooltipTrigger>
      <TooltipContent side="top" className="cbot-chip-tip">
        {/* TooltipContent esnek satırdır: içerik tek bir blok altında durur, satırlar yan yana dizilmez. */}
        <div className="cbot-chip-tip-body">
          <p className="cbot-chip-tip-title">{tip.title}</p>
          {tip.rows.map((row, i) => (
            <p className="cbot-chip-tip-row" key={`${row.label}-${i}`}>
              <span>{row.label}</span>
              <b>{row.value}</b>
            </p>
          ))}
          {tip.note ? <p className="cbot-chip-tip-note">{tip.note}</p> : null}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

/**
 * Cümleyi kelime kelime çizer: her kelime kısa bir gecikmeyle belirir (tyroTrade selamlamasındaki gibi).
 * Kalın parçanın metni `tips` içinde varsa o parça tooltip'li vurgulu değer olur.
 */
function Words({ children, start = 0, tips }) {
  return splitWords(children).map((part, p) => {
    const nodes = part.tokens.map((token, k) =>
      token.i === undefined ? (
        token.text
      ) : (
        <span key={`${p}-${k}`} className="cbot-w" style={{ "--i": token.i + start }}>
          {token.text}
        </span>
      ),
    )
    if (!part.bold) return <span key={p}>{nodes}</span>
    const tip = tips?.[part.tokens.map((token) => token.text).join("")]
    return tip ? (
      <Chip key={p} tip={tip}>
        {nodes}
      </Chip>
    ) : (
      <b key={p}>{nodes}</b>
    )
  })
}

const wordCount = (text) => splitWords(text).reduce((n, part) => n + part.tokens.filter((t) => t.i !== undefined).length, 0)

/**
 * Insight bloğu (çerçevesiz): sayfanın bu hafta ne söylediği. Etiket (parıltı simgesi + ad; haleli alan noktası sayfa başlığının üst satırında durur), büyük cümle (rakamlar alan
 * renginde vurgulu, üstüne gelince karşılaştırma tooltip'i), altında kısa yorum, en altta kaynak ve veri tarihi.
 * `extra`: yorumun altına gelen ek içerik (Dashboard'da öne çıkanlar listesi). İkisi de veriden kurallı
 * şablonla üretilir, yapay zekâ çıktısı DEĞİLDİR: etiket "AI" demez ("i" simgesi de yok: o yardım/dipnot anlamı taşır).
 * Simge kullanıcının seçimi (parıltı); metin kurallı olduğu için dürüstlük etiketin sözünde ve ipucunda durur. Kelimeler sırayla belirir; metin değişince (ürün seçimi) blok yeniden belirir.
 */
export function Insight({ domain, label, hint, source, read, tips, extra, children }) {
  const { locale } = useLocale()
  return (
    <section className="cbot-insight" style={domain ? domainStyle(domain) : undefined} aria-label={label}>
      <div className="cbot-insight-head t-callout">
        <span className="cbot-insight-label" title={hint} lang={locale}>
          <span className="cbot-insight-icon" aria-hidden="true" inert>
            <BrandOrb surface="chat" state="idle" size={20} />
          </span>
          {label}
        </span>
        {source ? <span className="cbot-insight-src">{source}</span> : null}
      </div>
      <p className="cbot-insight-text t-title1" key={children}>
        <Words tips={tips}>{children}</Words>
      </p>
      {read ? (
        <p className="cbot-insight-read" key={read}>
          <Words start={wordCount(children)}>{read}</Words>
        </p>
      ) : null}
      {extra}
    </section>
  )
}
