// Enler: her konunun birincileri. Kürsü kutlar, Tablo karşılaştırır, Yükselen ve düşen uyarır.
import { useMemo } from "react"
import { money, num, pct, Segmented, Select, useRoute } from "@tyro/ui"
import { board, dealers, setQuery, SPANS, SUBJECTS, subject, useSel, view } from "@/state/index.js"
import { Bar, Card, Export, finder, hitsOf, Mark, None, openRow, Page, PRODUCT_PICK, REGION_PICK, signed, Table, Up, useLook, useSift } from "@/look/parts.jsx"
import { Bar as Fill } from "@/look/charts.jsx"
import { Storefront, Stars } from "@/look/marks.jsx"
import "./Top.css"

const LOOKS = [{ id: "kursu", label: "Kürsü" }, { id: "tablo", label: "Tablo" }, { id: "hareket", label: "Yükselen ve düşen" }]
/** Ölçüler: v değer · was önceki dönem · ok: sıralamaya girer mi */
export const MEASURES = [
  { id: "tahsilat", label: "Tahsilat", v: (r) => r.rev, was: (r) => r.revWas, f: money },
  { id: "abonelik", label: "Abonelik", v: (r) => r.live, was: (r) => r.was, f: num },
  { id: "yeni", label: "Yeni satış", v: (r) => r.fresh, was: (r) => r.freshWas, f: num },
  { id: "yenileme", label: "Yenileme oranı", v: (r) => r.breath, was: null, f: (v) => pct(v), ok: (r) => r.breathN >= 12, full: 1 },
  { id: "buyume", label: "Büyüme", v: (r) => r.growth, was: null, f: (v) => signed(pct)(v), ok: (r) => r.was >= 15 },
]
const ranked = (rows, m) => rows.filter((r) => m.v(r) != null && (!m.ok || m.ok(r))).sort((a, b) => m.v(b) - m.v(a))

export function Top() {
  const sift = useSift(), { query } = useRoute("genel"), own = view.use((v) => v.dealer), [look, setLook] = useLook("enler", LOOKS), by = SUBJECTS.some((s) => s.id === query.konu) && !(own && ["bayi", "il", "satisci"].includes(query.konu)) ? query.konu : own ? "urun" : "bayi", m = MEASURES.find((x) => x.id === query.olcu) ?? MEASURES[0], span = +(query.sure ?? 90)
  const only = useMemo(() => ({ ...(sift.bolge && { region: sift.bolge }), ...(sift.urun && by !== "urun" && { pkg: PRODUCT_PICK.options.findIndex((p) => p.id === sift.urun) }) }), [sift.bolge, sift.urun, by]), all = useSel(board, by, span, only), ok = finder(sift.q), rows = useMemo(() => ranked(all, m), [all, m]), places = useMemo(() => new Map(rows.map((r, i) => [r.id, i + 1])), [rows]), shown = rows.filter((r) => ok(r.name, r.sub)), View = { kursu: Podium, tablo: List, hareket: Moves }[look]
  const before = useMemo(() => { if (!m.was) return new Map(); return new Map([...all].filter((r) => m.was(r) > 0).sort((a, b) => m.was(b) - m.was(a)).map((r, i) => [r.id, i + 1])) }, [all, m])
  const subjects = SUBJECTS.filter((s) => !own || !["bayi", "il", "satisci"].includes(s.id))
  return (
    <Page name="Enler" sub={`${SPANS.find((s) => s.id === span)?.label ?? ""}, ${m.label.toLocaleLowerCase("tr")} sırası`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file={`Enler ${subject(by).label}`} rows={shown} columns={[{ title: subject(by).label, key: "name", width: 30 }, { title: "Tahsilat", key: "rev", format: "#,##0" }, { title: "Önceki dönem", key: "revWas", format: "#,##0" }, { title: "Abonelik", key: "live" }, { title: "Yeni", key: "fresh" }, { title: "Kaçan", key: "lost" }, { title: "Yenileme", key: "breath", format: "0.0%" }, { title: "Büyüme", key: "growth", format: "0.0%" }]} />}
      bar={<div className="fv-bar en-bar" data-light="suzgec">
        <Segmented label="Konu" options={subjects.map((s) => ({ id: s.id, label: s.label }))} value={by} onChange={(v) => setQuery({ konu: v, q: null })} />
        <Select label="Ölçü" options={MEASURES} value={m.id} onChange={(v) => setQuery({ olcu: v })} /><Segmented size="sm" label="Dönem" options={SPANS.map((s) => ({ id: String(s.id), label: s.label }))} value={String(span)} onChange={(v) => setQuery({ sure: v })} />
        {!own && <Select label="Bölge" all="Bütün bölgeler" options={REGION_PICK.options} value={sift.bolge ?? null} onChange={(v) => sift.set({ bolge: v })} />}{by !== "urun" && <Select label="Ürün" all="Bütün ürünler" options={PRODUCT_PICK.options} value={sift.urun ?? null} onChange={(v) => sift.set({ urun: v })} />}
      </div>}>
      {shown.length ? <View {...{ rows: shown, by, m, places, before, span, sift, all }} /> : <Card><None onClear={sift.clear} /></Card>}
    </Page>
  )
}
/** Kaç sıra çıktı ya da indi */
const Step = ({ now, was }) => { const d = was ? was - now : null; return d == null ? <span className="en-adim" data-t="yeni">yeni</span> : d ? <span className="en-adim" data-t={d > 0 ? "+" : "-"} data-tip={`Önceki dönem ${was}. sıra`}><svg viewBox="0 0 8 8" aria-hidden="true"><path d={d > 0 ? "M4 1 7.500 7h-7z" : "M4 7 .5 1h7z"} /></svg>{Math.abs(d)}</span> : <span className="en-adim" data-tip="Sırası değişmedi">=</span> }

function Podium({ rows, by, m, places, before }) {
  const [a, b, c] = rows, rest = rows.slice(3, 15), top = m.full ?? Math.max(...rows.map((r) => Math.abs(m.v(r))), 1e-9)
  const Box = ({ r, n }) => { const d = by === "bayi" && dealers().find((x) => x.id === r.id); return (
    <button type="button" className="en-kutu" data-n={n} onClick={() => openRow(by, r)}>
      <span className="en-cizim">{d ? <Storefront d={d} h={n === 1 ? 172 : 138} /> : <Mark by={by} r={r} s={n === 1 ? 108 : 84} />}</span>
      <span className="en-taban"><i>{n}</i><b>{r.name}</b><small>{d ? <Stars tier={d.tier} /> : null}{r.sub}</small><strong>{m.f(m.v(r))}</strong><span>{m.was ? <><Up v={m.was(r) ? m.v(r) / m.was(r) - 1 : null} /><Step now={places.get(r.id)} was={before.get(r.id)} /></> : <small>{num(r.live)} abonelik</small>}</span></span>
    </button>) }
  return (
    <div className="fr-iki" style={{ "--yan": "minmax(22rem, 38%)" }}>
      <div className="en-kursu" data-light="kursu">{b && <Box r={b} n={2} />}{a && <Box r={a} n={1} />}{c && <Box r={c} n={3} />}</div>
      <Card name={rest.length ? `4 ile ${3 + rest.length} arası` : "Sıralama"} light="sirala" side={rows.length > 15 && <button type="button" className="fv-more" onClick={() => setQuery({ gorunum: "tablo" })}>{num(rows.length)} kayıt</button>}>
        <div className="fr-govde"><ul className="fr-sira" style={{ "--k": "1.25rem auto minmax(0,1fr) 5rem" }}>{rest.map((r) => <li key={r.id}><button type="button" onClick={() => openRow(by, r)}><span className="fr-no">{places.get(r.id)}</span><Mark by={by} r={r} s={34} /><span className="fr-adc"><b>{r.name}</b><Fill v={Math.abs(m.v(r)) / top} /></span><em>{m.f(m.v(r))}<small>{m.was ? <Up v={m.was(r) ? m.v(r) / m.was(r) - 1 : null} d={0} /> : r.sub}</small></em></button></li>)}</ul></div>
      </Card>
    </div>
  )
}
function List({ rows, by, m, places, before, sift }) {
  const top = Math.max(...rows.map((r) => r.rev), 1)
  const columns = [
    { key: "no", title: "Sıra", width: "8%", get: (r) => places.get(r.id), render: (r) => <span className="en-sira"><b>{places.get(r.id)}</b>{m.was && <Step now={places.get(r.id)} was={before.get(r.id)} />}</span> },
    { key: "name", title: subject(by).label, width: "25%", render: (r) => <span className="fr-kim"><Mark by={by} r={r} s={32} /><span><b>{r.name}</b>{r.sub && <small>{r.sub}</small>}</span></span> },
    { key: "rev", title: "Tahsilat", right: true, width: "19%", render: (r) => <span className="en-para"><Fill v={r.rev / top} /><b>{money(r.rev)}</b></span>, total: (xs) => money(xs.reduce((s, r) => s + r.rev, 0)) },
    { key: "revGrowth", title: "Önceki döneme", right: true, width: "11%", render: (r) => <Up v={r.revGrowth} /> },
    { key: "live", title: "Abonelik", right: true, width: "9%", render: (r) => num(r.live), total: (xs) => num(xs.reduce((s, r) => s + r.live, 0)) },
    { key: "fresh", title: "Yeni", right: true, width: "7%", render: (r) => num(r.fresh), total: (xs) => num(xs.reduce((s, r) => s + r.fresh, 0)) },
    { key: "lost", title: "Kaçan", right: true, width: "7%", render: (r) => num(r.lost), total: (xs) => num(xs.reduce((s, r) => s + r.lost, 0)) },
    { key: "breath", title: "Yenileme", right: true, width: "8%", get: (r) => (r.breathN >= 12 ? r.breath : null), render: (r) => (r.breathN >= 12 ? pct(r.breath) : "–") },
    { key: "growth", title: "Büyüme", right: true, width: "8%", render: (r) => <Up v={r.growth} /> },
  ]
  return <Card light="tablo"><Table key={by + m.id} dense min={54} label={`${subject(by).label} sıralaması`} rows={rows} columns={columns} sortBy={["no", 1]} onPick={(r) => openRow(by, r)} /><footer className="fv-foot"><span>{num(rows.length)} {subject(by).one}{sift.q ? " bulundu" : ""}</span><span>Başlığa basınca sıralanır</span></footer></Card>
}
function Moves({ rows, by, m, all, sift }) {
  const q = m.was ? m : MEASURES[1], ok = finder(sift.q), list = all.filter((r) => ok(r.name, r.sub) && q.was(r) > 0 && q.v(r) !== q.was(r)).map((r) => ({ ...r, diff: q.v(r) - q.was(r), k2: q.v(r) / q.was(r) - 1 })).sort((a, b) => b.diff - a.diff), ups = list.filter((r) => r.diff > 0).slice(0, 12), downs = list.filter((r) => r.diff < 0).reverse().slice(0, 12), peak = Math.max(1, ...[...ups, ...downs].map((r) => Math.abs(r.diff)))
  const Side = ({ xs, up }) => <div className="fr-govde"><ul className="fr-sira" style={{ "--k": "auto minmax(0,1fr) minmax(3rem,30%) 5.25rem" }}>{xs.map((r) => <li key={r.id}><button type="button" onClick={() => openRow(by, r)}><Mark by={by} r={r} s={34} /><span className="fr-adc"><b>{r.name}</b><small className="ty-3">{q.f(q.was(r))} → {q.f(q.v(r))}</small></span><Fill v={Math.abs(r.diff) / peak} tone={up ? "var(--fv-pos)" : "var(--fv-neg)"} /><em>{signed(q.f)(r.diff)}<small><Up v={r.k2} d={0} /></small></em></button></li>)}</ul>{!xs.length && <p className="fr-bos">{up ? "Yükselen yok" : "Düşen yok"}</p>}</div>
  return <div className="fr-iki" style={{ "--yan": "minmax(0,1fr)" }}><Card name={`En çok yükselen, ${q.label.toLocaleLowerCase("tr")}`} light="yukselen"><Side xs={ups} up /></Card><Card name="En çok düşen" light="dusen"><Side xs={downs} /></Card></div>
}
