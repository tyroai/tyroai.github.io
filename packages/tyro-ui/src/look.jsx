// Ekranların ortak iskeleti: başlık, "Görünüm" düğmesi, arama ve süzgeç satırı, kart, tablo, okunur küçük işaretler.
// Renkler uygulamadan gelir (--fv-…): her uygulama kendi look.css'inde yalnız bu değişkenleri verir. Kullanım: import { Page, Card } from "@tyro/ui/look.jsx"
import { useEffect, useRef, useState } from "react"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import { Button, Find, Pop, Segmented } from "./controls.jsx"
import { Ledger } from "./Ledger.jsx"
import { toast } from "./Toast.jsx"
import { downloadXlsx } from "./lib/export.js"
import { pct, slug, tx } from "./lib/format.js"
import { usePhone, useRoute } from "./lib/hooks.js"
import "./look.css"

export { Hint } from "./Hint.jsx"

/**
 * Sayfanın görünümü: önce adres (?gorunum=), sonra en son seçilen, yoksa ilki. const useLook = lookOf(view, "ufuk")
 * view: { looks: { sayfa: görünüm } } tutan kalıcı depo. İlk görünüm tercih sayılmaz, yalnız seçilen hatırlanır.
 */
export const lookOf = (view, home) => function useLook(page, looks, first = looks[0].id) {
  const kept = view.use().looks?.[page], { query, parts, go } = useRoute(home), ok = (x) => looks.some((l) => l.id === x), look = ok(query.gorunum) ? query.gorunum : ok(kept) ? kept : first
  useEffect(() => { if (look !== kept && (kept || look !== first)) view.set((v) => ({ ...v, looks: { ...v.looks, [page]: look } })) }, [look]) // eslint-disable-line
  return [look, (id, more) => go(parts.join("/"), { ...query, ...more, gorunum: id }, { replace: true })]
}

/** Arama: yazdıkça listeyi süzer (onChange), altında öneri verir; seçilen öneri kendi işini yapar. hits(metin) → [{ id, label, kind, mark, run }] */
export function Search({ value, onChange, hits, placeholder }) {
  const [t, setT] = useState(value), [open, show] = useState(false), [on, setOn] = useState(0), box = useRef(null), wait = useRef(0)
  useEffect(() => setT(value), [value])
  const list = open && t.trim() ? hits(t) : []
  const type = (v) => { setT(v); setOn(0); show(true); clearTimeout(wait.current); wait.current = setTimeout(() => onChange(v), 140) }
  const pick = (o) => { clearTimeout(wait.current); show(false); setT(""); onChange(""); o.run() }
  const keys = (e) => {
    if (!list.length) return
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (d) { e.preventDefault(); setOn((i) => (i + d + list.length) % list.length) } else if (e.key === "Enter") { e.preventDefault(); pick(list[on]) }
  }
  return (
    <div className="fv-find" ref={box}>
      <Find value={t} onChange={type} placeholder={placeholder} role="combobox" aria-expanded={list.length > 0} aria-autocomplete="list" onKeyDown={keys} onFocus={() => t && show(true)} />
      <Pop anchor={box} open={list.length > 0} onClose={() => show(false)} role="listbox" label={tx("Öneriler", "Suggestions")} width={box.current?.offsetWidth}>
        <div className="fv-hit-list">{list.map((o, i) => <button key={o.id} type="button" role="option" tabIndex={-1} aria-selected={i === on} aria-checked={i === on} className="ty-opt" onMouseEnter={() => setOn(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}>{o.mark}<span>{o.label}</span><small>{o.kind}</small></button>)}</div>
      </Pop>
    </div>
  )
}

// ── Sayfa ──
/** flow: pano ve özet sayfaları aşağı akar (tek ekrana sıkıştırılmaz) · hint: TYRO'nun bu sayfadaki tek önerisi, <Hint of={…} /> */
export function Page({ name, sub, looks, look, onLook, acts, bar, hint, flow, children, className = "" }) {
  return (
    <div className={`fv-page ${className}`} data-akis={flow ? "" : undefined}>
      <header className="fv-head">
        <div><h2>{name}</h2>{sub && <p>{sub}</p>}</div>
        {acts && <div className="fv-acts">{acts}</div>}
        {looks && <div className="fv-view" data-light="gorunum"><span aria-hidden="true">{tx("Görünüm", "View")}</span><Segmented label={tx("Görünüm", "View")} value={look} onChange={onLook} options={looks} /></div>}
      </header>
      {bar}
      {hint}
      <div className="fv-body">{children}</div>
    </div>
  )
}
/** Aşağı akan sayfada bölüm: ad, en çok bir kısa not, sağda en çok bir iş */
export const Section = ({ name, note, side, children, light, className = "" }) => <section className={`fv-bolum ${className}`} data-light={light}><header><h3>{name}</h3>{note && <p>{note}</p>}{side && <div>{side}</div>}</header>{children}</section>
/** Ekrandaki listeyi Excel'e verir */
export const Export = ({ file, sheet, columns, rows }) => { const phone = usePhone(), run = async () => { await downloadXlsx(`${slug(file)}.xlsx`, [{ name: sheet ?? file.slice(0, 31), columns, rows }]); toast(tx("Liste indirildi", "List downloaded")) }; return phone ? <Button icon={FileExportIcon} tip={tx("Dışa aktar", "Export")} onClick={run} /> : <Button icon={FileExportIcon} onClick={run}>{tx("Dışa aktar", "Export")}</Button> }
export const Card = ({ name, side, children, className = "", light, style }) => <section className={`fv-kart ${className}`} data-light={light} style={style}>{(name || side) && <header><h3>{name}</h3><div>{side}</div></header>}{children}</section>
/** min: tablonun okunur kaldığı en küçük en (rem); ekran darsa sütunlar ezilmez, tablo yana kayar */
export const Table = ({ min, ...p }) => <div className="fv-scroll" data-min={min ? "" : undefined} style={min ? { "--en": `${min}rem` } : undefined}><Ledger {...p} /></div>
export const None = ({ onClear, children = tx("Bu süzgece uyan kayıt yok", "Nothing matches these filters") }) => <div className="fv-none"><span>{children}</span>{onClear && <Button size="sm" onClick={onClear}>{tx("Süzgeci temizle", "Clear filters")}</Button>}</div>

/** Büyük rakam: birimi küçük yazılır (₺7,46 Mr) */
export const Big = ({ children: t }) => { const i = String(t).indexOf(" "); return i < 0 ? <strong>{t}</strong> : <strong>{t.slice(0, i)}<small>{t.slice(i + 1)}</small></strong> }

// ── Küçük işaretler: renk tek başına konuşmaz, yanında biçim ve sözcük durur ──
export const Up = ({ v, d = 1, good = true }) => { const flat = v == null || Math.abs(v) * 100 < 0.5 / 10 ** d; return <span className="fv-ok" data-t={flat ? "0" : (v > 0) === good ? "+" : "-"}><svg viewBox="0 0 10 10" aria-hidden="true"><path d={flat ? "M2 5h6" : v > 0 ? "M5 8.400V1.800M2.100 4.700 5 1.800l2.900 2.900" : "M5 1.600v6.600M2.100 5.300 5 8.200l2.900-2.900"} /></svg><span className="ty-sr">{flat ? "" : v > 0 ? tx("artış ", "up ") : tx("düşüş ", "down ")}</span>{pct(Math.abs(v ?? 0), d)}</span> }
export const State = ({ t, children, tip }) => <span className="fv-durum" data-t={t} data-tip={tip}><svg viewBox="0 0 12 12" aria-hidden="true">{t === "iyi" ? <path d="m2.800 6.300 2.100 2.100 4.300-4.700" /> : t === "kotu" ? <path d="M6 2.400v4.300M6 9.300h.01" /> : t === "uyari" ? <path d="M6 2.400v4.300M6 9.300h.01" /> : t === "yeni" ? <path d="M6 2.600v6.800M2.600 6h6.800" /> : <path d="M2.800 6h6.400" />}</svg>{children}</span>
/** items: [[ad, biçim, renk]] · biçim: "" çizgi, kesik, kutu, centik, nokta */
export const Key = ({ items }) => <ul className="fv-lej">{items.map(([name, kind, tone]) => <li key={name}><i data-tip={kind} style={{ "--r": tone }} />{name}</li>)}</ul>
/** Hedefe göre: dolu çubuk ve hedef çentiği */
export const Goal = ({ v, h, full = 1.1, bad }) => <span className="fv-hedef" data-k={bad || undefined} role="img" aria-label={tx(`Hedefin ${pct(v / h)} kadarı`, `${pct(v / h)} of target`)} data-tip={tx(`Hedefin ${pct(v / h, 1)} kadarı`, `${pct(v / h, 1)} of target`)}><i style={{ width: `${Math.min(1, v / (h * full)) * 100}%` }} /><u style={{ left: `${(1 / full) * 100}%` }} /></span>
export const Rows = ({ items }) => <dl className="fv-dl">{items.map(([k, v, t]) => [<dt key={k}>{t && <i data-tip={t} />}{k}</dt>, <dd key={`${k}v`}>{v}</dd>])}</dl>

// ── Çizim yardımcıları ──
const line = (p) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")
/** Yumuşak ama taşmayan eğri (tekdüze kübik) */
export function bend(p) {
  const n = p.length; if (n < 3) return line(p)
  const d = [], m = []
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]))
  m[0] = d[0]; m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])
  let s = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  for (let i = 0; i < n - 1; i++) { const h = (p[i + 1][0] - p[i][0]) / 3; s += `C${(p[i][0] + h).toFixed(1)} ${(p[i][1] + m[i] * h).toFixed(1)} ${(p[i + 1][0] - h).toFixed(1)} ${(p[i + 1][1] - m[i + 1] * h).toFixed(1)} ${p[i + 1][0].toFixed(1)} ${p[i + 1][1].toFixed(1)}` }
  return s
}
const stepOf = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)), k = v / p; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * p }
/** 0'dan (ya da alttan) üste yuvarlak çizgiler */
export function marks(top, n = 4, from = 0) { const s = stepOf((top - from) / n), out = []; for (let v = Math.ceil(from / s - 1e-9) * s; v <= top * 1.0001; v += s) out.push(Number(v.toPrecision(12))); return out }
/** Eksen yazısı: sıfır yalın, sondaki nokta yok */
export const axis = (f) => (v) => (v ? f(v).replace(/\.$/, "") : "0")
