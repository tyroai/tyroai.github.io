// Forecast ekranlarının ortak parçaları: sayfa çerçevesi, "Görünüm" düğmesi, arama ve süzgeç satırı, okunur grafikler.
import { useId } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, Icon, Orb, Segmented, Select, fold, go as goTo, month, monthYear, slug, usePhone, useRoute, useSize } from "@tyro/ui"
import { FAMILIES, KIN, PRODUCTS, QTY } from "../sets/index.js"
import { H, MONTHS, N, SPLIT, STONES } from "../ufuk/calendar.js"
import { REGIONS } from "../ufuk/data.js"
import { fmt } from "../state/format.js"
import { useScope } from "../state/hooks.js"
import { view } from "../state/store.js"
import { Pic } from "./Pic.jsx"
import { Search as Seek, Table as Wide, bend, axis, lookOf, marks } from "@tyro/ui/look.jsx"
import "./look.css"

export { Big, Card, Export, Goal, Hint, Key, None, Page, Rows, Section, State, Up, axis, bend, marks } from "@tyro/ui/look.jsx"
export const useLook = lookOf(view, "ufuk")
/** Kitin tablosu; telefonda yana kaymaz, yalnız `tel` genişliği verilen sütunlar kalır, ötekiler ayrıntıda */
export function Table({ columns, ...p }) { const few = usePhone() && columns.filter((c) => c.tel); return few?.length ? <div className="fv-tel"><Wide {...p} min={18} columns={few.map((c) => ({ ...c, width: c.tel }))} /></div> : <Wide {...p} columns={columns} /> }
/** Aynı sayfada başka görünüme tıklanarak geçiş: geri tuşu kalınan görünüme döner. hop("ufuk", "pano", "aylar", { ay }) */
export const hop = (page, from, to, more) => { const q = Object.fromEntries(new URLSearchParams(window.location.hash.split("?")[1] ?? "")); goTo(page, { ...q, gorunum: from }, { replace: true }); goTo(page, { ...q, ...more, gorunum: to }) }

// ── Biçim ──
export const useUnit = () => { const v = view.use(); return { unit: v.unit, m: v.months, f: fmt(v.unit) } }
/** İşaretli miktar: +₺12 Mn, −₺4 Mn */
export const plus = (f) => (v) => `${v > 0 ? "+" : ""}${f(v)}`
export const monAt = (i) => month(MONTHS[((i % 12) + 12) % 12].date)
export const monLong = (i) => month(MONTHS[i].date, true)
export const spanText = (m) => { const a = MONTHS[0].date, b = MONTHS[m - 1].date; return a.getFullYear() === b.getFullYear() ? `${month(a, true)} – ${month(b, true)} ${b.getFullYear()}` : `${monthYear(a)} – ${monthYear(b)}` }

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
/** Süzgecin adresi: başka sayfaya geçerken taşınır, go("nedenler", scopeOf(sel)) */
export const scopeOf = (sel) => ({ aile: sel.family && slug(sel.family), bolge: sel.region && slug(sel.region), urun: sel.code })
/** Arama: yazdıkça listeyi süzer, altında aile, bölge ve ürün önerir; seçilen öneri süzgeç olur */
function Search({ sift, placeholder, regions, onProduct }) {
  const hits = (t) => {
    const ws = fold(t).split(/\s+/).filter(Boolean), ok = (s) => { const x = fold(s); return ws.every((k) => x.includes(k)) }
    return [...FAMILIES.filter(ok).map((x) => ({ id: `a${x}`, label: x, kind: "Aile", mark: <Pic family={x} s={22} />, run: () => sift.setSel({ family: x, code: undefined }) })), ...(regions ? REGIONS.filter(ok).map((x) => ({ id: `b${x}`, label: x, kind: "Bölge", run: () => sift.setSel({ region: x }) })) : []),
      ...PRODUCTS.filter((p) => ok(`${p.code} ${p.name}`)).map((p) => ({ id: p.code, label: p.name, kind: p.code, mark: <Pic code={p.code} s={22} />, run: () => (onProduct ? onProduct(p) : sift.setSel({ code: p.code, family: p.family })) }))].slice(0, 8)
  }
  return <Seek value={sift.q} onChange={sift.setQ} hits={hits} placeholder={placeholder} />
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

/** Onda kaç: ihtimalin on küçük çubuğu */
export const Tens = ({ v }) => <span className="fv-onluk" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} data-d={i < Math.round(v * 10) || undefined} />)}</span>
export const KEY = { past: ["Gerçekleşen", "", "var(--fv-past)"], cast: ["Tahmin", "", "var(--fv-cast)"], band: ["Olası aralık", "kutu", "var(--fv-band)"], goal: ["Hedef", "kesik", "var(--ty-ink-2)"] }
/** Ürünün durumu: [ton, sözcük] */
export const stateOf = (p) => (p.pulse < -0.05 ? ["kotu", "Düşüyor"] : p.width > 0.12 ? ["uyari", "Belirsiz"] : p.gap / p.target < -0.04 ? ["uyari", "Hedef altı"] : p.yoy > 0.16 ? ["iyi", "Hızlanıyor"] : ["iyi", "Yolunda"])
export const familyState = (x) => { const g = x.gap / x.target; return g < -0.025 ? ["kotu", "Hedef altı"] : g < -0.01 ? ["uyari", "Sınırda"] : ["iyi", "Yolunda"] }

// ── Çizim ──
/** Satır içi seyir: geçen yıl (koyu) ve tahmin (turuncu) */
export function Trend({ once, next, g = 120, y = 30, w: thick = 1.75 }) {
  const a = [...once, ...next], top = Math.max(...a), low = Math.min(...a) * 0.86, X = (i) => 2 + (i / (a.length - 1)) * (g - 4), Y = (v) => y - 3 - ((v - low) / (top - low || 1)) * (y - 6), p = a.map((v, i) => [X(i), Y(v)]), k = once.length
  return <svg className="fv-seyir" width={g} height={y} viewBox={`0 0 ${g} ${y}`} aria-hidden="true"><path d={bend(p.slice(0, k))} fill="none" stroke="var(--fv-past)" strokeWidth={thick} strokeLinecap="round" /><path d={bend(p.slice(k - 1))} fill="none" stroke="var(--fv-cast)" strokeWidth={thick + 0.35} strokeLinecap="round" /><circle cx={p[k - 1][0]} cy={p[k - 1][1]} r="2.400" fill="var(--ty-ink)" /></svg>
}
export const trendOf = (w, sel, unit) => { const m = w.months(sel, unit); return { once: m.map((x) => x.last), next: m.map((x) => x.value) } }

/**
 * Aylık satış: geçen yıl koyu, tahmin turuncu, olası aralık açık turuncu, hedef kesikli. Küre bugünde durur.
 * months: 12 ayın tamamı · m: gösterilen ileri ay · at/onAt: okunan ay · card(i): okuma kartı · extra: ikinci tahmin (deneme)
 * flag: { at, text } bir ayın üstünde duran tek etiket (en açık ay); basınca onAt(ay, true)
 */
export function Line({ months, m = 12, band, goal = true, at: on, onAt, card, extra, past = true, floor = 0, days = true, flag, f, label = "Aylık satış: gerçekleşen, tahmin ve hedef" }) {
  const [ref, { w: g, h: y }] = useSize(), id = useId(), next = months.slice(0, m), old = past ? months.map((x) => x.last) : [], n = old.length, a = [...old, ...next.map((x) => x.value)], read = axis(f)
  const L = 68, R = 18, T = flag ? 42 : 14, B = days ? 46 : 26, bands = band?.slice(0, m), top = Math.max(...a, ...(bands ?? []).map((b) => b[1]), ...(goal ? next.map((x) => x.target) : []), ...(extra ?? [])) * 1.04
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
      {flag && <line x1={X(n + flag.at)} x2={X(n + flag.at)} y1={26} y2={by} className="fv-bayrak-dik" />}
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
      {flag && g > 0 && <button type="button" className="fv-bayrak" data-sol={X(n + flag.at) > g - 260 || undefined} style={{ left: X(n + flag.at) }} onClick={() => onAt?.(flag.at, true)}>{flag.text}</button>}
      {card && g > 0 && s != null && <div className="fv-balon" style={{ left: X(s), top: Math.max(6, Math.min(y - 168, Y(a[s]) - 16)), pointerEvents: "none" }} data-sol={X(s) > g - 240 || undefined}>{card(on)}</div>}
    </div>
  )
}
export { KIN, QTY }
