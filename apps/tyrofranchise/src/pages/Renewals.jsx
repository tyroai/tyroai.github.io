// Yenileme, gelgit: denizden kaptığın kumsalda birikir. Çizim src/tide/Sea.jsx, seçim merceği src/tide/Catch.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import LeftToRightListBulletIcon from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import WavesIcon from "@hugeicons/core-free-icons/WavesIcon"
import { Button, day, Dock, Empty, Face, Find, Hero, Ledger, money, moneyFull, Num, pct, Segmented, Slider, Stage, sum, Tag, useKeys, usePhone, Why } from "@tyro/ui"
import { dateOf, dealers, GRACE, HORIZON, kpis, lostOnes, renewals, rescued, RISK_DAYS, riskWhy, seek, setQuery, SOON, STATES, tide, useSel, view, why } from "@/state/index.js"
import { renewalsXlsx } from "@/export/renewals.js"
import { Catch } from "@/tide/Catch.jsx"
import { along, coast, drained, swells } from "@/tide/field.js"
import { Sea } from "@/tide/Sea.jsx"
import "./Renewals.css"

const NONE = new Set(), code = (rows) => rows.map((r) => r.s.toString(36)).join(".")

/** query: gun (seçili gün) · sec (seçili abonelikler) · gorunum=defter · kiyi=paket · hafta=2 · risk */
export function Renewals({ query }) {
  const phone = usePhone(), as = view.use((v) => v.dealer), k = useSel(kpis), saved = useSel(rescued), days = useSel(tide), far = useSel(lostOnes), ds = useSel(dealers)
  const book = query.gorunum === "defter", by = as || query.kiyi === "paket" ? "paket" : "bolge", near = query.hafta === "2" || (phone && query.hafta !== "6")
  const [threshold, setThreshold] = useState(() => Math.min(0.6, Number(query.risk) || 0)), [ahead, setAhead] = useState(0), sea = useRef(null)
  useEffect(() => setThreshold(Math.min(0.6, Number(query.risk) || 0)), [query.risk]) // geri tuşu ve bağlantı da suyu alçaltır
  const items = useMemo(() => days.flatMap((d) => (phone && !book && d.d < -GRACE - 1 ? [] : d.items)), [days, phone, book])
  const shore = useMemo(() => coast(items, ds, by), [by, as]) // eslint-disable-line -- kıyı, iş yaptıkça yerinden oynamaz
  const range = useMemo(() => (near ? [-GRACE - (phone ? 1 : 2), SOON] : [phone ? -GRACE - 2 : -21, HORIZON]), [near, phone])
  // Seçim adreste durur: paylaşılan bağlantı aynı öbeği açar
  const asked = query.sec ?? (query.gun != null ? `g${query.gun}` : null)
  const rows = useMemo(() => {
    if (!asked) return null
    if (asked[0] === "g") return items.filter((r) => r.due === Number(asked.slice(1)))
    const ids = new Set(asked.split(".").map((x) => parseInt(x, 36))); return [...items, ...far.filter((r) => r.due < -21)].filter((r) => ids.has(r.s))
  }, [asked, items, far])
  const picked = useMemo(() => (rows?.length ? new Set(rows.map((r) => r.id)) : NONE), [rows])
  // Seçim tek ağla gösterilir; araya çok yabancı giriyorsa öbek öbek
  const nets = useMemo(() => {
    if (!rows?.length || query.gun != null) return []
    const lo = Math.min(...rows.map((r) => r.due)), hi = Math.max(...rows.map((r) => r.due)), ys = rows.map((r) => along(r, shore)), y0 = Math.min(...ys), y1 = Math.max(...ys)
    const mixed = items.filter((r) => { const y = along(r, shore); return r.due >= lo && r.due <= hi && y >= y0 && y <= y1 }).length
    return mixed < rows.length * 1.8 ? [rows] : swells(rows, shore).map((s) => s.items).filter((x) => x.length > 2)
  }, [rows, shore, items, query.gun])
  const pick = useCallback((xs, gun) => setQuery(gun != null ? { gun, sec: null } : { sec: xs?.length ? code(xs) : null, gun: null }, { replace: !!asked }), [asked])
  const close = useCallback(() => setQuery({ sec: null, gun: null }), [])
  useKeys({ escape: () => { if (!ahead) return false; setAhead(0) } }, ahead > 0 && !rows)
  useEffect(() => { if (rows) setAhead(0) }, [rows])
  const names = [...new Set(rows?.map((r) => (r.dealerName)) ?? [])], title = !rows ? "" : query.gun != null && !query.sec ? day(dateOf(Number(query.gun))) : names.length === 1 ? names[0] : `${names.length} bayi`
  const flood = useMemo(() => (ahead ? drained(items, ahead) : null), [items, ahead]), shown = useLate(saved.amount)
  // Asıl soru önde: kaçmak üzere olan para. Küre ileri çekilince aynı rakam "dokunmazsan" der. Kurtarılan sağda durur, mercek açılınca yanına kayar
  const whyGone = flood ? { rows: [{ label: "Vadesi dolacak", v: flood.all, text: moneyFull(flood.all) }, { label: "Yenilenmesi beklenen", v: flood.all - flood.gone, text: moneyFull(flood.all - flood.gone), op: "−" }, { label: "Kaçar", text: moneyFull(flood.gone), total: true }], source: `${day(dateOf(ahead))} gününe dek kimse dokunmazsa` } : why("risk")
  const hero = <Hero sub={flood ? <span className="gg-today">dokunmazsan kaçar</span> : `${RISK_DAYS} günde riskte`}><Why {...whyGone}><Num v={flood ? flood.gone : k.risk30} kind="money" still={ahead > 0} className={`ty-big${flood ? " gg-risk" : ""}`} /></Why></Hero>
  const side = <div className="ty-hero-side gg-side"><Why align="end" rows={[{ label: "Geç ödeyen", v: saved.amount - saved.today, text: moneyFull(saved.amount - saved.today) }, { label: "Bugün yenilenen", v: saved.today, text: moneyFull(saved.today), op: "+", tone: "var(--ty-light)" }, { label: "Kurtarılan", text: moneyFull(saved.amount), total: true }]} source="Son 30 gün, vadesinden sonra, güncel fiyatla, KDV hariç"><span id="gg-saved"><Num v={shown} kind="money" className="ty-mid" /></span></Why>{saved.today > 0 ? <span className="gg-today ty-s">+{money(saved.today)} bugün</span> : <span className="ty-3 ty-s">30 günde kurtarılan</span>}</div>
  const dock = (
    <Dock flow={book}>
      <Segmented label="Görünüm" value={book ? "defter" : "deniz"} onChange={(v) => setQuery({ gorunum: v === "defter" ? v : null })} options={[{ id: "deniz", icon: WavesIcon, tip: "Deniz" }, { id: "defter", icon: LeftToRightListBulletIcon, tip: "Defter" }]} />
      {!book && <><hr /><Segmented label="Ufuk" value={near ? "2" : "6"} onChange={(v) => setQuery({ hafta: v })} options={[{ id: "2", label: "2 hafta" }, { id: "6", label: "6 hafta" }]} /></>}
      {!book && !as && !phone && <><hr /><Segmented label="Kıyı" value={by} onChange={(v) => setQuery({ kiyi: v === "paket" ? v : null })} options={[{ id: "bolge", label: "Bölge" }, { id: "paket", label: "Paket" }]} /></>}
      <hr /><span className="gg-level" data-tip="Suyu alçalt: yalnız riskliler kalır"><Slider value={threshold} min={0} max={0.6} step={0.02} onChange={setThreshold} onCommit={(v) => setQuery({ risk: v || null })} label="En az risk" format={(v) => pct(v)} /></span><span className="gg-level-n ty-tab">{threshold ? `${pct(threshold)}+` : "Risk"}</span>
      {(book || !phone) && <><hr /><Button kind="ghost" icon={Download04Icon} tip="Excel indir" onClick={() => renewalsXlsx(renewals({ minRisk: threshold }))} /></>}
    </Dock>
  )
  return (
    <>
      {book ? <Book items={items} hero={hero} side={side} dock={dock} threshold={threshold} picked={picked} onPick={(r) => { const n = rows?.some((x) => x.id === r.id) ? rows.filter((x) => x.id !== r.id) : [...(rows ?? []), r]; pick(n) }} /> : (
        <Stage className="gg-stage" data-light="gelgit" data-lens={(rows && !phone) || undefined}>
          {items.length ? <Sea ref={sea} items={items} shore={shore} threshold={threshold} range={range} ahead={ahead} picked={picked} nets={nets} day={query.gun != null && !query.sec ? Number(query.gun) : null} onPick={pick} onAhead={setAhead} goal="#gg-saved" names={phone ? 2 : near ? 5 : 4} /> : <Empty>Bekleyen yenileme yok</Empty>}
          {hero}{side}{dock}
        </Stage>)}
      {rows && <Catch id={asked} rows={rows} title={title} onClose={close} onLift={(xs) => sea.current?.lift(xs)} />}
    </>
  )
}
/** Rakam, damlalar varınca yükselir (azalma beklemez) */
function useLate(v) { const [s, set] = useState(v); useEffect(() => { if (v <= s) { set(v); return undefined } const id = setTimeout(() => set(v), 620); return () => clearTimeout(id) }, [v]); return s } // eslint-disable-line

const COLS = [
  { key: "due", title: "Vade", get: (r) => r.due, render: (r) => <time>{day(r.date)}</time>, width: "6rem" },
  { key: "biz", title: "İşletme", get: (r) => r.biz, render: (r) => <span className="gg-cell"><b>{r.biz}</b>{r.owner && <Face name={r.owner.name} photo={r.owner.photo} size={20} />}</span> },
  { key: "dealerName", title: "Bayi", width: "9rem" }, { key: "pkgName", title: "Paket", width: "7rem" },
  { key: "state", title: "Durum", get: (r) => STATES[r.state].label, render: (r) => <Tag tone={STATES[r.state].tone}>{r.reminded ? "Hatırlatıldı" : STATES[r.state].label}</Tag>, width: "10rem" },
  { key: "risk", title: "Risk", right: true, get: (r) => (r.state === "kacti" ? -1 : r.risk), render: (r) => (r.state === "kacti" ? "–" : <span onClick={(e) => e.stopPropagation()}><Why {...riskWhy(r)} align="end"><span className="gg-pct" data-hot={r.risk > 0.3 || undefined}>{pct(r.risk)}</span></Why></span>), width: "5.5rem" },
  { key: "amount", title: "Tutar", right: true, get: (r) => r.amount, render: (r) => moneyFull(r.amount), total: (xs) => moneyFull(sum(xs, (r) => r.amount)), width: "8rem" },
]
const hope = (r) => (r.state === "kacti" ? 0 : r.amount * r.risk)
/** Telefonda: bayi adın, tutar riskin altında durur */
const SMALL = [
  { ...COLS[0], width: "3.75rem" },
  { key: "biz", title: "İşletme", get: (r) => r.biz, render: (r) => <span className="gg-two"><b>{r.biz}</b><small>{r.dealerName}{r.reminded > 0 && ", hatırlatıldı"}</small></span> },
  { key: "risk", title: "Riskte", right: true, get: (r) => (r.state === "kacti" ? -1 : hope(r)), render: (r) => <span className="gg-two"><b className="gg-pct" data-hot={(r.risk > 0.3 && r.state !== "kacti") || undefined}>{r.state === "kacti" ? "kaçtı" : moneyFull(hope(r))}</b><small>{moneyFull(r.amount)}</small></span>, total: (xs) => moneyFull(sum(xs, hope)), width: "5.25rem" },
]
function Book({ items, hero, side, dock, threshold, picked, onPick }) {
  const [q, setQ] = useState(""), phone = usePhone(), rows = useMemo(() => seek(items.filter((r) => r.state === "kacti" ? !threshold : r.risk >= threshold), q, (r) => [r.biz, r.dealerName, r.pkgName, r.plan, r.region, STATES[r.state].label, r.owner?.name]), [items, threshold, q])
  const slim = picked.size > 0 && !phone
  const cols = useMemo(() => [{ key: "sec", title: "", sort: false, width: "2.25rem", render: (r) => <i className="gg-tickbox" data-on={picked.has(r.id) || undefined} /> }, ...(phone ? SMALL : slim ? COLS.filter((c) => !["pkgName", "state"].includes(c.key)) : COLS)], [picked, phone, slim])
  return (
    <div className="ty-page gg-book" data-light="gelgit" data-lens={slim || undefined}>
      <div className="gg-book-top">{hero}{side}</div>
      <div className="ty-row gg-book-find"><Find value={q} onChange={setQ} placeholder="İşletme, bayi" /></div>
      <Ledger columns={cols} rows={rows} empty="Eşleşen abonelik yok" onPick={onPick} picked={null} sortBy={["risk", -1]} foot="Toplam" label="Yenileme defteri" />
      {dock}
    </div>
  )
}
