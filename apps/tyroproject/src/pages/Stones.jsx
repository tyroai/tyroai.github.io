// Kilometre taşları: Takvim ayları, Liste hepsini, Bağlar kimin kimi beklediğini gösterir.
import { useMemo, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, month, num, usePhone } from "@tyro/ui"
import { MONTHS, PHASES, PROJECT, SOON, TODAY, TODAY_D, actions, dOf, dateAt, openStone, toWorkday, usePlan, when } from "@/state/index.js"
import { AREA_PICK, Bar, Card, Export, Hint, Key, Lanes, None, Only, PROJECT_PICK, Page, Pills, StoneTag, Swatch, Table, days, finder, hitsOf, useFew, useLook } from "@/look/parts.jsx"
import { Day } from "./Overview.jsx"
import { useInsights } from "@/state/insights.jsx"
import { useSift } from "@/state/route.js"
import "./pages.css"

const LOOKS = [{ id: "takvim", label: "Takvim" }, { id: "liste", label: "Liste" }, { id: "baglar", label: "Bağlar" }]
const KIND = [{ id: "bekleyen", label: "Bekleyen", tone: "var(--fv-cast)", ok: (t) => !t.done }, { id: "riskli", label: "Yakın risk", tone: "var(--fv-neg)", ok: (t) => t.risk }, { id: "kaydi", label: "Ertelenmiş", tone: "var(--fv-warn)", ok: (t) => t.slips > 0 }, { id: "gecti", label: "Tamamlandı", tone: "var(--fv-pos)", ok: (t) => t.done }]

export function Stones() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("taslar", LOOKS), tyro = useInsights().filter((x) => x.kind === "kayan")
  const all = useMemo(() => { const ok = finder(sift.q); return D.stones().filter((t) => (!sift.proje || t.pr === sift.proje) && (!sift.konu || PROJECT.get(t.pr).area === sift.konu) && ok(t.name, PROJECT.get(t.pr).name)) }, [D, sift.q, sift.proje, sift.konu])
  const kind = KIND.find((k) => k.id === (sift.durum ?? (look === "liste" ? "bekleyen" : null))), rows = useMemo(() => (kind ? all.filter(kind.ok) : all), [all, kind]), wait = D.stones().filter((t) => !t.done), View = { takvim: Months, liste: List, baglar: Bonds }[look]
  return (
    <Page name="Kilometre taşları" sub={`${num(wait.length)} bekliyor, ${num(D.atRisk().length)} tanesi ${SOON} gün içinde gecikebilir`} className={`pj-taslar is-${look}`} looks={LOOKS} look={look} onLook={setLook} flow={look !== "liste"} hint={<Hint of={tyro} />}
      acts={<Export file="Kilometre taşları" rows={rows} columns={[{ title: "Kilometre taşı", key: "name", width: 26 }, { title: "Proje", value: (t) => PROJECT.get(t.pr).name, width: 24 }, { title: "Aşama", value: (t) => PHASES[t.k] }, { title: "İlk plan", value: (t) => dateAt(t.first), format: "dd.mm.yyyy" }, { title: "Planlanan", value: (t) => dateAt(t.d), format: "dd.mm.yyyy" }, { title: "Olası gün", value: (t) => dateAt(t.p80), format: "dd.mm.yyyy" }, { title: "Erteleme", key: "slips" }, { title: "Gecikme olasılığı", value: (t) => t.late, format: "0%" }]} />}
      bar={<Bar sift={sift} find="Taş ya da proje ara" hits={hitsOf(["tas"])} picks={[PROJECT_PICK, AREA_PICK]}><Pills label="Durum" value={kind?.id} onPick={(v) => sift.set({ durum: v ?? (look === "liste" ? "hepsi" : null) })} items={KIND.map((k) => ({ ...k, n: all.filter(k.ok).length }))} /></Bar>}>
      {rows.length ? <View D={D} rows={rows} /> : <Card><None onClear={sift.clear} /></Card>}
    </Page>
  )
}

// ── Takvim: dört ay yan yana, okla ileri geri; kart başka aya bırakılınca söz oraya taşınır ──
function Months({ rows }) {
  const n = 4, [from, setFrom] = useState(0), at = (by) => new Date(TODAY.getFullYear(), TODAY.getMonth() + by, 1), far = rows.map((t) => monthsTo(t.d)), low = Math.min(0, ...far), high = Math.max(0, Math.max(...far) - n + 1)
  const lanes = Array.from({ length: n }, (_, j) => { const i = from + j, a = dOf(at(i)), b = dOf(at(i + 1)), items = rows.filter((t) => t.d >= a && t.d < b), risk = items.filter((t) => !t.done && t.late > 0.5).length; return { id: String(i), a, b, name: at(i).toLocaleDateString("tr", { month: "long", ...(at(i).getMonth() === 0 || !j ? { year: "numeric" } : {}) }), tone: i ? "var(--fv-bar)" : "var(--fv-cast)", items, note: risk ? <span data-t="kotu">{num(risk)} tanesi gecikebilir</span> : "" } })
  const drop = (t, l) => { const own = lanes.find((x) => t.d >= x.a && t.d < x.b), d = toWorkday(Math.max(TODAY_D + 1, Math.min(l.b - 3, l.a + (t.d - (own?.a ?? l.a))))); actions.moveStone(t.id, d) }
  return <div className="pj-aylar"><div className="pj-aylar-ok"><Button kind="ghost" icon={ArrowLeft01Icon} tip="Önceki ay" aria-label="Önceki ay" disabled={from <= low} onClick={() => setFrom(from - 1)} /><b>{at(from).toLocaleDateString("tr", { month: "long" })} – {at(from + n - 1).toLocaleDateString("tr", { month: "long", year: "numeric" })}</b><Button kind="ghost" icon={ArrowRight01Icon} tip="Sonraki ay" aria-label="Sonraki ay" disabled={from >= high} onClick={() => setFrom(from + 1)} /></div>
    <Lanes label="Aylara göre kilometre taşları" lanes={lanes} onDrop={drop} can={(t) => !t.done} empty="Bu ay boş" step={5} card={(t) => <button type="button" className="pj-taskart" onClick={() => openStone(t.id)}>
      <Day d={t.d} /><span className="pj-iki"><b data-bitti={t.done || undefined}>{t.name}</b><small>{PROJECT.get(t.pr).name}</small></span>
      {!t.done && t.tone !== "good" && <StoneTag t={t} />}
    </button>} /></div>
}
const monthsTo = (d) => { const x = dateAt(d); return (x.getFullYear() - TODAY.getFullYear()) * 12 + x.getMonth() - TODAY.getMonth() }

// ── Liste: satır merceği açar ──
const List = ({ rows }) => { const phone = usePhone(); return <Card light="liste"><Table min={phone ? 1 : 48} rows={rows} label="Kilometre taşları" sortBy={["soz", 1]} onPick={(t) => openStone(t.id)} columns={[
  { key: "soz", title: "Planlanan", width: "12%", get: (t) => t.d, render: (t) => <Day d={t.d} /> },
  { key: "ad", title: "Kilometre taşı", width: "38%", get: (t) => t.name, render: (t) => <span className="fw-kim"><Swatch id={t.pr} size={34} /><span><b data-bitti={t.done || undefined}>{t.name}</b><small>{PROJECT.get(t.pr).name}</small></span></span> },
  { key: "olasi", title: "Olası gün", width: "18%", tip: "240 denemenin beşte dördünde bu güne yetişiyor", get: (t) => t.p80, render: (t) => (t.done ? "–" : <span className="pj-tarih">{when(t.p80)}{t.p80 > t.d + 2 && <small data-t="kotu">{days(t.p80 - t.d)}</small>}</span>) },
  { key: "kaydi", title: "Erteleme", width: "14%", get: (t) => t.slips, render: (t) => (t.slips ? `${t.slips} kez` : "–") },
  { key: "durum", title: "Durum", width: "18%", get: (t) => (t.done ? -1 : t.late), render: (t) => <StoneTag t={t} /> },
].filter((c) => !phone || ["soz", "ad", "durum"].includes(c.key)).map((c) => (phone ? { ...c, width: { soz: "20%", ad: "48%", durum: "32%" }[c.key] } : c))} /></Card> }

// ── Bağlar: her satır bir "önce → sonra". Ortadaki yol ortak takvimde durur; payı en az olan üstte ──
function Bonds({ D, rows }) {
  const [sel, setSel] = useState(null), ids = new Set(rows.map((t) => t.id)), all = D.bonds().filter((b) => (ids.has(b.from) || ids.has(b.to)) && !D.stone(b.to).done).sort((a, b) => a.room - b.room)
  const chain = useMemo(() => { if (!sel) return null; const out = new Set([sel]), go = (id, from, to) => D.bonds().forEach((b) => b[from] === id && !out.has(b[to]) && (out.add(b[to]), go(b[to], from, to))); go(sel, "from", "to"); go(sel, "to", "from"); return out }, [D, sel])
  const list = chain ? all.filter((b) => chain.has(b.from) && chain.has(b.to)).sort((a, b) => a.a - b.a) : all, [few, more] = useFew(list, chain ? 99 : 5, "bağ"), lo = Math.min(TODAY_D, ...few.map((b) => b.a)) - 7, hi = Math.max(...few.map((b) => Math.max(b.b, b.a + b.lag))) + 7, x = (d) => `${((d - lo) / (hi - lo)) * 100}%`, W = (n) => `${(n / (hi - lo)) * 100}%`
  const months = MONTHS.filter((m) => m.w * 7 > lo + 2 && m.w * 7 < hi - 6), gap = Math.ceil(months.length / 7), side = (id) => { const t = D.stone(id); return <button type="button" className="pj-bag-uc" onClick={() => openStone(id)}><Swatch id={t.pr} size={34} /><span className="pj-iki"><b>{t.name}</b><small>{PROJECT.get(t.pr).name}</small></span></button> }
  if (!all.length) return <Card light="baglar"><p className="fw-bos">Bu süzgeçte birbirini bekleyen kilometre taşı yok</p></Card>
  return <Card light="baglar" name={chain ? "Zincirin tamamı" : "Payı en az olan bağlar"} side={chain && <Only onClear={() => setSel(null)}>{D.stone(sel).name}</Only>}>
    <div className="pj-bag">
      <div className="pj-bag-bas"><span>Önce bu bitecek</span><div>{months.map((m, i) => i % gap === 0 && <span key={+m.date} style={{ left: x(m.w * 7) }}>{m.date.getMonth() === 0 ? m.date.getFullYear() : month(m.date)}</span>)}</div><span>Sonra bu başlayacak</span></div>
      {few.map((b) => { const bad = b.room < 0, near = !bad && b.room < 7; return <div key={b.from + b.to} className="pj-bag-satir" data-light={`bag-${b.to}`}>{side(b.from)}
        <button type="button" className="pj-bag-yol" aria-pressed={!!chain} onClick={() => setSel(chain ? null : b.to)} aria-label={`${D.stone(b.from).name} ile ${D.stone(b.to).name} arası: ${bad ? `${-b.room} gün çakışıyor` : `${b.room} gün pay`}. Zinciri göster`} data-tip={chain ? "Bütün bağlara dön" : "Zincirini göster"}>
          <s style={{ left: x(TODAY_D) }} /><i style={{ left: x(b.a), width: W(Math.min(b.lag, b.b - b.a)) }} />{!bad && <u style={{ left: x(b.a + b.lag), width: W(b.room) }} />}{bad && <u data-t="kotu" style={{ left: x(b.b), width: W(-b.room) }} />}
          <span className="pj-tas" style={{ left: x(b.a) }} /><span className="pj-tas" data-t={bad ? "bad" : near ? "warn" : undefined} style={{ left: x(b.b) }} />
          <em data-t={bad ? "kotu" : near ? "uyari" : undefined} style={{ left: `clamp(3.5rem, ${x((b.a + Math.max(b.b, b.a + b.lag)) / 2)}, calc(100% - 3.5rem))` }}>{bad ? `${-b.room} gün çakışıyor` : `${b.room} gün pay`}</em></button>
        {side(b.to)}</div> })}{more}
    </div>
    <footer className="fv-foot"><Key items={[["Arada gereken süre", "kutu", "var(--fv-bar)"], ["Pay", "kutu", "var(--fv-band)"], ["Çakışma", "kutu", "var(--fv-neg)"]]} /><span>Çizgiye bas, zinciri kalsın</span></footer>
  </Card>
}
