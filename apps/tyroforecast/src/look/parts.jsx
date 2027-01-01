// Forecast ekranlarının ortak parçaları: sayfa çerçevesi, "Görünüm" düğmesi, arama ve süzgeç satırı, okunur grafikler.
import { useEffect, useId, useMemo, useRef, useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import { Button, Find, Icon, Ledger, Orb, Pop, Segmented, Select, downloadXlsx, fold, month, monthYear, pct, slug, toast, usePhone, useRoute, useSize } from "@tyro/ui"
import { FAMILIES, KIN, PRODUCTS, QTY } from "../sets/index.js"
import { H, MONTHS, N, SPLIT, STONES } from "../ufuk/calendar.js"
import { REGIONS } from "../ufuk/data.js"
import { fmt } from "../state/format.js"
import { useScope } from "../state/hooks.js"
import { view } from "../state/store.js"
import { Pic } from "./Pic.jsx"
import "./look.css"

// ── Biçim ──
export const useUnit = () => { const v = view.use(); return { unit: v.unit, m: v.months, f: fmt(v.unit) } }
/** İşaretli miktar: +₺12 Mn, −₺4 Mn */
export const plus = (f) => (v) => `${v > 0 ? "+" : ""}${f(v)}`
export const monAt = (i) => month(MONTHS[((i % 12) + 12) % 12].date)
export const monLong = (i) => month(MONTHS[i].date, true)
export const spanText = (m) => { const a = MONTHS[0].date, b = MONTHS[m - 1].date; return a.getFullYear() === b.getFullYear() ? `${month(a, true)} – ${month(b, true)} ${b.getFullYear()}` : `${monthYear(a)} – ${monthYear(b)}` }
export const PER = QTY.per
const cut = (v) => v.replace(/\.$/, "")

// ── Veri ──
/** Ayın %80 aralığı: haftalık yollardan */
export const rangeOf = (w, sel = {}, unit = "lira") => w.once(`aylikaralik${unit}${JSON.stringify(sel)}`, () => {
  const r = w.run(sel, unit)
  return w.months(sel, unit).map((m) => {
    const s = Array.from(r.paths, (p) => { let x = 0; for (let i = 0; i < H; i++) for (const [k, q] of SPLIT[N + i]) if (k === m.key) x += p[i] * q; return x }).sort((a, b) => a - b)
    const mid = (s[s.length / 2] + s[s.length / 2 - 1]) / 2 || 1
    return [m.value * (s[Math.floor(s.length * 0.1)] / mid), m.value * (s[Math.floor(s.length * 0.9)] / mid)]
  })
})
const at = (d) => (d.getFullYear() - MONTHS[0].date.getFullYear()) * 12 + d.getMonth() - MONTHS[0].date.getMonth() + (d.getDate() - 1) / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
/** Hareketli günler: ay ekseninde kesirli yer (0…12) */
export const DAYS = STONES.filter((s) => s.key !== "yilbasi").map((s) => ({ key: s.key, name: s.label, a: at(s.from), b: at(s.to) })).filter((s) => s.b > 0 && s.a < 12)
export const monthPos = at

// ── Süzgeç: arama + aile + bölge + ürün; hepsi adreste, görünüm değişince kalır ──
export function useSift() {
  const [sel, setSel] = useScope(), { query, parts, go } = useRoute("ufuk"), q = query.ara ?? "", words = fold(q).split(/\s+/).filter(Boolean)
  const setQ = (t) => go(parts.join("/"), { ...Object.fromEntries(new URLSearchParams(window.location.hash.split("?")[1] ?? "")), ara: t || undefined }, { replace: true })
  const hit = (...text) => { const t = fold(text.join(" ")); return words.every((x) => t.includes(x)) }
  /** Süzgece uyan ürün mü */
  const has = (p) => (!sel.family || p.family === sel.family) && (!sel.code || p.code === sel.code) && hit(p.code, p.name, p.family)
  const clear = () => go(parts.join("/"), { ...query, ara: undefined, aile: undefined, bolge: undefined, urun: undefined }, { replace: true })
  return { sel, setSel, q, setQ, hit, has, clear, dirty: !!(q || sel.family || sel.region || sel.code) }
}
/** Sayfanın görünümü: önce adres (?gorunum=), sonra en son bakılan, yoksa ilki */
export function useLook(page, looks, first = looks[0].id) {
  const kept = view.use().looks?.[page], { query, parts, go } = useRoute("ufuk"), ok = (x) => looks.some((l) => l.id === x), look = ok(query.gorunum) ? query.gorunum : ok(kept) ? kept : first
  useEffect(() => { if (look !== kept && (kept || look !== first)) view.set((v) => ({ ...v, looks: { ...v.looks, [page]: look } })) }, [look]) // eslint-disable-line
  return [look, (id, more) => go(parts.join("/"), { ...query, ...more, gorunum: id }, { replace: true })]
}

/** Arama: yazdıkça listeyi süzer, altında aile, bölge ve ürün önerir; seçilen öneri süzgeç olur */
function Search({ sift, placeholder, regions, onProduct }) {
  const [t, setT] = useState(sift.q), [open, show] = useState(false), [on, setOn] = useState(0), box = useRef(null), wait = useRef(0)
  useEffect(() => setT(sift.q), [sift.q])
  const list = useMemo(() => {
    const ws = fold(t).split(/\s+/).filter(Boolean); if (!ws.length) return []
    const ok = (s) => { const x = fold(s); return ws.every((k) => x.includes(k)) }
    return [...FAMILIES.filter(ok).map((x) => ({ id: `a${x}`, label: x, kind: "Aile", mark: <Pic family={x} s={22} />, run: () => sift.setSel({ family: x, code: undefined }) })), ...(regions ? REGIONS.filter(ok).map((x) => ({ id: `b${x}`, label: x, kind: "Bölge", run: () => sift.setSel({ region: x }) })) : []),
      ...PRODUCTS.filter((p) => ok(`${p.code} ${p.name}`)).map((p) => ({ id: p.code, label: p.name, kind: p.code, mark: <Pic code={p.code} s={22} />, run: () => (onProduct ? onProduct(p) : sift.setSel({ code: p.code, family: p.family })) }))].slice(0, 8)
  }, [t, sift, regions, onProduct])
  const type = (v) => { setT(v); setOn(0); show(true); clearTimeout(wait.current); wait.current = setTimeout(() => sift.setQ(v), 140) }
  const pick = (o) => { clearTimeout(wait.current); show(false); setT(""); sift.setQ(""); o.run() }
  const keys = (e) => {
    if (!open || !list.length) return
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (d) { e.preventDefault(); setOn((i) => (i + d + list.length) % list.length) } else if (e.key === "Enter") { e.preventDefault(); pick(list[on]) }
  }
  return (
    <div className="fv-find" ref={box}>
      <Find value={t} onChange={type} placeholder={placeholder} role="combobox" aria-expanded={open && list.length > 0} aria-autocomplete="list" onKeyDown={keys} onFocus={() => t && show(true)} />
      <Pop anchor={box} open={open && list.length > 0} onClose={() => show(false)} role="listbox" label="Öneriler" width={box.current?.offsetWidth}>
        <div className="fv-hit-list">{list.map((o, i) => <button key={o.id} type="button" role="option" tabIndex={-1} aria-selected={i === on} aria-checked={i === on} className="ty-opt" onMouseEnter={() => setOn(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}>{o.mark}<span>{o.label}</span><small>{o.kind}</small></button>)}</div>
      </Pop>
    </div>
  )
}
const familyOptions = FAMILIES.map((x) => ({ id: x, label: x, mark: <Pic family={x} s={22} /> }))
/** Süzgeç satırı. show: gösterilecek süzgeçler · extra: sayfanın kendi süzgeçleri */
export function Bar({ sift, placeholder = "Ürün, aile ya da bölge ara", show = ["aile", "bolge"], months = true, unit = true, units, extra, onProduct }) {
  const v = view.use(), item = sift.sel.code && PRODUCTS.find((p) => p.code === sift.sel.code)
  return (
    <div className="fv-bar" role="search">
      <Search sift={sift} placeholder={placeholder} regions={show.includes("bolge")} onProduct={onProduct} />
      <div className="fv-suz">
      {show.includes("aile") && <Select label="Aile" all="Bütün aileler" options={familyOptions} value={sift.sel.family} onChange={(x) => sift.setSel({ family: x ?? undefined, ...(x ? null : { code: undefined }) })} />}
      {show.includes("bolge") && <Select label="Bölge" all="Bütün bölgeler" options={REGIONS} value={sift.sel.region} onChange={(x) => sift.setSel({ region: x ?? undefined })} />}
      {item && <span className="fv-only"><Pic code={item.code} s={20} /><span>{item.name}</span><button type="button" aria-label="Ürün süzgecini kaldır" onClick={() => sift.setSel({ code: undefined })}><Icon of={Cancel01Icon} size={13} /></button></span>}
      {extra}
      {sift.dirty && <Button kind="ghost" size="sm" onClick={sift.clear}>Temizle</Button>}
      <span className="ty-gap" />
      {months && <Segmented label="Dönem" value={v.months} onChange={(x) => view.set({ months: x })} options={[{ id: 3, label: "3 ay" }, { id: 6, label: "6 ay" }, { id: 12, label: "12 ay" }]} />}
      {unit && <Segmented label="Birim" value={v.unit} onChange={(x) => view.set({ unit: x })} options={units ?? [{ id: "lira", label: "₺" }, { id: "ton", label: QTY.name }]} />}
      </div>
    </div>
  )
}

// ── Sayfa ──
export function Page({ name, sub, looks, look, onLook, acts, bar, children, className = "" }) {
  return (
    <div className={`fv-page ${className}`}>
      <header className="fv-head">
        <div><h2>{name}</h2>{sub && <p>{sub}</p>}</div>
        {acts && <div className="fv-acts">{acts}</div>}
        {looks && <div className="fv-view" data-light="gorunum"><span aria-hidden="true">Görünüm</span><Segmented label="Görünüm" value={look} onChange={onLook} options={looks} /></div>}
      </header>
      {bar}
      <div className="fv-body">{children}</div>
    </div>
  )
}
/** Ekrandaki listeyi Excel'e verir */
export const Export = ({ file, sheet, columns, rows }) => { const phone = usePhone(), run = async () => { await downloadXlsx(`${slug(file)}.xlsx`, [{ name: sheet ?? file.slice(0, 31), columns, rows }]); toast("Liste indirildi") }; return phone ? <Button icon={FileExportIcon} tip="Dışa aktar" onClick={run} /> : <Button icon={FileExportIcon} onClick={run}>Dışa aktar</Button> }
export const Card = ({ name, side, children, className = "", light, style }) => <section className={`fv-kart ${className}`} data-light={light} style={style}>{(name || side) && <header><h3>{name}</h3><div>{side}</div></header>}{children}</section>
export const Table = (p) => <div className="fv-scroll"><Ledger {...p} /></div>
export const None = ({ onClear, children = "Bu süzgece uyan kayıt yok" }) => <div className="fv-none"><span>{children}</span>{onClear && <Button size="sm" onClick={onClear}>Süzgeci temizle</Button>}</div>

/** Büyük rakam: birimi küçük yazılır (₺7,46 Mr) */
export const Big = ({ children: t }) => { const i = String(t).indexOf(" "); return i < 0 ? <strong>{t}</strong> : <strong>{t.slice(0, i)}<small>{t.slice(i + 1)}</small></strong> }

// ── Küçük işaretler: renk tek başına konuşmaz, yanında biçim ve sözcük durur ──
export const Up = ({ v, d = 1, good = true }) => { const flat = v == null || Math.abs(v) * 100 < 0.5 / 10 ** d; return <span className="fv-ok" data-t={flat ? "0" : (v > 0) === good ? "+" : "-"}><svg viewBox="0 0 10 10" aria-hidden="true"><path d={flat ? "M2 5h6" : v > 0 ? "M5 8.400V1.800M2.100 4.700 5 1.800l2.900 2.900" : "M5 1.600v6.600M2.100 5.300 5 8.200l2.900-2.900"} /></svg><span className="ty-sr">{flat ? "" : v > 0 ? "artış " : "düşüş "}</span>{pct(Math.abs(v ?? 0), d)}</span> }
export const State = ({ t, children, tip }) => <span className="fv-durum" data-t={t} data-tip={tip}><svg viewBox="0 0 12 12" aria-hidden="true">{t === "iyi" ? <path d="m2.800 6.300 2.100 2.100 4.300-4.700" /> : t === "kotu" ? <path d="M6 2.400v4.300M6 9.300h.01" /> : t === "uyari" ? <path d="M6 2.400v4.300M6 9.300h.01" /> : <path d="M2.800 6h6.400" />}</svg>{children}</span>
/** items: [[ad, biçim, renk]] · biçim: "" çizgi, kesik, kutu, centik, nokta */
export const Key = ({ items }) => <ul className="fv-lej">{items.map(([name, kind, tone]) => <li key={name}><i data-tip={kind} style={{ "--r": tone }} />{name}</li>)}</ul>
export const KEY = { past: ["Gerçekleşen", "", "var(--fv-past)"], cast: ["Tahmin", "", "var(--fv-cast)"], band: ["Olası aralık", "kutu", "var(--fv-band)"], goal: ["Hedef", "kesik", "var(--ty-ink-2)"] }
/** Hedefe göre: dolu çubuk ve hedef çentiği */
export const Goal = ({ v, h, full = 1.1, bad }) => <span className="fv-hedef" data-k={bad || undefined} role="img" aria-label={`Hedefin ${pct(v / h)} kadarı`} data-tip={`Hedefin ${pct(v / h, 1)} kadarı`}><i style={{ width: `${Math.min(1, v / (h * full)) * 100}%` }} /><u style={{ left: `${(1 / full) * 100}%` }} /></span>
/** Ürünün durumu: [ton, sözcük] */
export const stateOf = (p) => (p.pulse < -0.05 ? ["kotu", "Düşüyor"] : p.width > 0.12 ? ["uyari", "Belirsiz"] : p.gap / p.target < -0.04 ? ["uyari", "Hedef altı"] : p.yoy > 0.16 ? ["iyi", "Hızlanıyor"] : ["iyi", "Yolunda"])
export const familyState = (x) => { const g = x.gap / x.target; return g < -0.025 ? ["kotu", "Hedef altı"] : g < -0.01 ? ["uyari", "Sınırda"] : ["iyi", "Yolunda"] }
export const Rows = ({ items }) => <dl className="fv-dl">{items.map(([k, v, t]) => [<dt key={k}>{t && <i data-tip={t} />}{k}</dt>, <dd key={`${k}v`}>{v}</dd>])}</dl>

// ── Çizim ──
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
export const axis = (f) => (v) => (v ? cut(f(v)) : "0")
/** Satır içi seyir: geçen yıl (koyu) ve tahmin (turuncu) */
export function Trend({ once, next, g = 120, y = 30, w: thick = 1.75 }) {
  const a = [...once, ...next], top = Math.max(...a), low = Math.min(...a) * 0.86, X = (i) => 2 + (i / (a.length - 1)) * (g - 4), Y = (v) => y - 3 - ((v - low) / (top - low || 1)) * (y - 6), p = a.map((v, i) => [X(i), Y(v)]), k = once.length
  return <svg className="fv-seyir" width={g} height={y} viewBox={`0 0 ${g} ${y}`} aria-hidden="true"><path d={bend(p.slice(0, k))} fill="none" stroke="var(--fv-past)" strokeWidth={thick} strokeLinecap="round" /><path d={bend(p.slice(k - 1))} fill="none" stroke="var(--fv-cast)" strokeWidth={thick + 0.35} strokeLinecap="round" /><circle cx={p[k - 1][0]} cy={p[k - 1][1]} r="2.400" fill="var(--ty-ink)" /></svg>
}
export const trendOf = (w, sel, unit) => { const m = w.months(sel, unit); return { once: m.map((x) => x.last), next: m.map((x) => x.value) } }

/**
 * Aylık satış: geçen yıl koyu, tahmin turuncu, olası aralık açık turuncu, hedef kesikli. Küre bugünde durur.
 * months: 12 ayın tamamı · m: gösterilen ileri ay · at/onAt: okunan ay · card(i): okuma kartı · extra: ikinci tahmin (deneme)
 */
export function Line({ months, m = 12, band, goal = true, at: on, onAt, card, extra, past = true, floor = 0, days = true, f, label = "Aylık satış: gerçekleşen, tahmin ve hedef" }) {
  const [ref, { w: g, h: y }] = useSize(), id = useId(), next = months.slice(0, m), old = past ? months.map((x) => x.last) : [], n = old.length, a = [...old, ...next.map((x) => x.value)], read = axis(f)
  const L = 68, R = 18, T = 14, B = days ? 46 : 26, bands = band?.slice(0, m), top = Math.max(...a, ...(bands ?? []).map((b) => b[1]), ...(goal ? next.map((x) => x.target) : []), ...(extra ?? [])) * 1.04
  const X = (i) => L + ((i + 0.5) / a.length) * (g - L - R), Y = (v) => T + (1 - (v - floor) / (top - floor)) * (y - T - B), by = Y(floor), P = a.map((v, i) => [X(i), Y(v)]), now = X(n - 0.5), s = on == null || on >= m ? null : n + on, pitch = (g - L - R) / a.length
  const left = { clipPath: `url(#${id}l)` }, right = n ? { clipPath: `url(#${id}r)` } : undefined, from = n ? [P[n - 1]] : []
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label={label}>
      {marks(top, y < 190 ? 2 : 4, floor).filter((v) => v < top).map((v) => <g key={v}><line x1={L} x2={g - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 10} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
      {days && DAYS.filter((t) => t.key !== "bayram" && t.a < m).map((t) => <g key={`${t.key}${t.a}`}><rect x={X(n - 0.5 + Math.max(0, t.a))} width={Math.max(5, X(t.b) - X(Math.max(0, t.a)))} y={T} height={by - T} className="fv-gun" /><text x={(X(n - 0.5 + t.a) + X(n - 0.5 + t.b)) / 2} y={by + 37} textAnchor="middle" className="fv-gunad">{g < 520 ? "" : t.name.replace(" Bayramı", "")}</text></g>)}
      {n > 0 && <defs><clipPath id={`${id}l`}><rect x="0" y="0" width={now} height={y} /></clipPath><clipPath id={`${id}r`}><rect x={now} y="0" width={g} height={y} /></clipPath></defs>}
      {n > 0 && <path {...left} d={`${bend(P.slice(0, n + 1))}L${P[n][0]} ${by}L${P[0][0]} ${by}Z`} className="fv-gecalan" />}
      {bands && <path {...right} d={`${bend([...from, ...bands.map((b, i) => [X(n + i), Y(b[1])])])}L${bend([...from, ...bands.map((b, i) => [X(n + i), Y(b[0])])].reverse()).slice(1)}Z`} className="fv-band" />}
      {a.map((_, i) => { const d = i < n ? i : i - n; if (i !== s && pitch < 34 && d % (pitch < 16 ? 3 : 2)) return null; return <text key={i} x={X(i)} y={by + 19} textAnchor="middle" className="fv-eks" data-on={i === s || undefined}>{monAt(d)}</text> })}
      {s != null && <line x1={X(s)} x2={X(s)} y1={T} y2={by} className="fv-oku" />}
      {n > 0 && <path {...left} d={bend(P)} className="fv-gec" />}
      {goal && <path d={bend(next.map((x, i) => [X(n + i), Y(x.target)]))} className="fv-hdf" />}
      <path {...right} d={bend(P)} className="fv-tah" data-solgun={extra ? "" : undefined} />
      {extra && <path {...right} d={bend([...from, ...extra.slice(0, m).map((v, i) => [X(n + i), Y(v)])])} className="fv-tah" />}
      {s != null && <circle cx={X(s)} cy={Y(extra ? extra[on] : a[s])} r="6" className="fv-nokta" />}
      {n > 0 && <g><line x1={now} x2={now} y1={T + 12} y2={by} className="fv-bugun" /><text x={now} y={T + 4} textAnchor="middle" className="fv-bugunad">Bugün</text></g>}
      {n > 0 && <foreignObject x={now - 13} y={(P[n - 1][1] + P[n][1]) / 2 - 13} width="26" height="26" style={{ overflow: "visible" }}><Orb size={26} look={{ x: 0.9, y: -0.3 }} /></foreignObject>}
    </svg>}
      {onAt && g > 0 && <div className="fv-hits" style={{ left: X(n - 0.5), right: R }}>{next.map((x, i) => <button key={x.key} type="button" aria-pressed={i === on} aria-label={`${monLong(i)}: tahmin ${f(x.value)}, hedef ${f(x.target)}`} onMouseEnter={() => onAt(i)} onFocus={() => onAt(i)} onClick={() => onAt(i, true)} />)}</div>}
      {card && g > 0 && s != null && <div className="fv-balon" style={{ left: X(s), top: Math.max(6, Math.min(y - 168, Y(a[s]) - 16)), pointerEvents: "none" }} data-sol={X(s) > g - 240 || undefined}>{card(on)}</div>}
    </div>
  )
}
export { KIN, QTY }
