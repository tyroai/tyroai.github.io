// Adaylar: Hat kimin hangi adımda olduğunu, Liste kalabalığı, Harita boş pazarı ve ona uyan adayı gösterir.
import { useCallback, useMemo, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Call02Icon from "@hugeicons/core-free-icons/CallIcon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import UserRemove01Icon from "@hugeicons/core-free-icons/UserRemove01Icon"
import { addDays, Button, Chip, dayLong, Face, go, Icon, Lens, Menu, money, num, Select, toast, today, useRoute } from "@tyro/ui"
import { useHint } from "@/state/insights.jsx"
import { advance, bestPlace, candidate, candidates, DOCS, dropCandidate, fit, openDealer, placeCandidate, provinces, setDoc, setQuery, setStage, STAGES, useSel } from "@/state/index.js"
import { Bar, Card, Export, finder, More, None, Page, Silhouette, Table, useLook, useSift } from "@/look/parts.jsx"
import { Lanes, PickBar, pickColumn, usePicks } from "@/look/desk.jsx"
import { Fit, tone } from "@/look/Fit.jsx"
import { shade, Turkey } from "@/look/Turkey.jsx"
import { REGIONS } from "@tyro/world"
import "./Candidates.css"

const LOOKS = [{ id: "hat", label: "Hat" }, { id: "liste", label: "Liste" }, { id: "harita", label: "Harita" }], HUE = ["var(--fv-rest)", "var(--fr-new)", "var(--fv-warn)", "var(--fv-bar)", "var(--fv-pos)"]
const over = (c) => c.wait / STAGES[c.stage].days
/** İlk sıra: süresi en çok aşılan, sonra uyumu en yüksek */
const SORTS = [{ id: "ilgi", label: "İlgi isteyen önce", by: (a, b) => b.late - a.late || (a.late ? over(b) - over(a) : b.fit.score - a.fit.score) }, { id: "uyum", label: "Uyuma göre", by: (a, b) => b.fit.score - a.fit.score }, { id: "bekleme", label: "En çok bekleyen", by: (a, b) => over(b) - over(a) }, { id: "yeni", label: "En yeni", by: (a, b) => a.wait - b.wait }], SOURCES = ["Web", "Tavsiye", "Fuar", "Mevcut işletme", "Sosyal medya"]
const NEXT = ["Görüşmeye geç", "Bölgeyi ver", "Sözleşmeye geç", "Eğitime geç", "Bayiyi aç"], lower = (t) => t.toLocaleLowerCase("tr")
const move = (c) => { const last = c.stage === STAGES.length - 1, undo = advance(c.id); toast(last ? `${c.city} bayisi açıldı` : `${c.name}: ${lower(STAGES[c.stage + 1].label)}`, { undo }); return last }
/** Belgeler: gelen dolu, bekleyen boş */
const Docs = ({ c }) => <span className="ad-belge" role="img" aria-label={`${DOCS.length - c.missing.length} / ${DOCS.length} belge`} data-tip={c.missing.length ? `Bekleyen: ${c.missing.join(", ")}` : "Belgeler tamam"}>{DOCS.map(([k]) => <i key={k} data-d={c.docs[k] || undefined} />)}</span>
const Wait = ({ c }) => <span className="ad-sure" data-gec={c.late || undefined} data-tip={`Adımın süresi ${STAGES[c.stage].days} gün`}><i><u style={{ width: `${Math.min(1, c.wait / STAGES[c.stage].days) * 100}%` }} /></i>{c.wait} gün</span>
const Coins = ({ n }) => <span className="ad-para" role="img" aria-label={`Sermaye ${n} / 4`} data-tip={`Sermaye ${n} / 4`}>{[1, 2, 3, 4].map((k) => <i key={k} data-d={k <= n || undefined} />)}</span>
const Who = ({ c, s = 32 }) => <span className="fw-kim"><Face name={c.name} size={s} tip={false} /><span><b>{c.name}</b><small>{c.spot === "Merkez" ? c.city : `${c.spot}, ${c.city}`}</small></span></span>

export function Candidates({ parts, query, go: to }) {
  const sift = useSift(), { query: q } = useRoute("genel"), [look, setLook] = useLook("adaylar", LOOKS), all = useSel(candidates), land = useSel(provinces), [hint] = useHint("bosluk"), ok = finder(sift.q), sort = SORTS.find((s) => s.id === q.sira) ?? SORTS[0], region = useMemo(() => new Map(land.map((p) => [p.plate, p.region])), [land])
  const base = all.filter((c) => (!sift.bolge || region.get(c.plate) === sift.bolge) && (!sift.kaynak || c.source === sift.kaynak) && ok(c.name, c.city, c.spot, c.source)), late = base.filter((c) => c.late), list = base.filter((c) => (!sift.gec || c.late) && (look === "hat" || sift.asama == null || c.stage === +sift.asama)).sort(sort.by), View = { hat: Line, liste: List, harita: Places }[look], open = (c) => to(`adaylar/${c.id}`, query)
  return (
    <Page name="Adaylar" sub={`${num(list.length)} aday`} looks={LOOKS} look={look} onLook={(l) => setLook(l, { asama: null })} hint={hint}
      acts={<Export file="Adaylar" rows={list} columns={[{ title: "Aday", key: "name", width: 24 }, { title: "İl", key: "city", width: 14 }, { title: "Yer", key: "spot", width: 16 }, { title: "Adım", key: "stageName", width: 14 }, { title: "Adımda gün", key: "wait" }, { title: "Uyum", get: (c) => c.fit.score, key: "u" }, { title: "Deneyim, yıl", key: "years" }, { title: "Sermaye", key: "capital" }, { title: "Eksik belge", get: (c) => c.missing.join(", "), key: "b", width: 26 }, { title: "Kaynak", key: "source", width: 16 }]} />}
      bar={<Bar sift={sift} find="Aday, il, semt ara" picks={[{ key: "bolge", label: "Bölge", all: "Bütün bölgeler", options: REGIONS }, { key: "kaynak", label: "Kaynak", all: "Her kaynak", options: SOURCES }, ...(look === "hat" ? [] : [{ key: "asama", label: "Adım", all: "Her adım", options: STAGES.map((s, i) => ({ id: String(i), label: s.label, hint: num(base.filter((c) => c.stage === i).length) })) }])]} end={look === "hat" && <Select label="Sırala" options={SORTS} value={sort.id} align="end" onChange={(v) => setQuery({ sira: v === SORTS[0].id ? null : v })} />}>
        <Chip on={!!sift.gec} onClick={() => sift.set({ gec: sift.gec ? null : 1 })}>Süresi geçen {num(late.length)}</Chip></Bar>}>
      {list.length ? <View {...{ list, sift, query: q, open, land }} /> : <Card><None onClear={sift.clear} /></Card>}
      {parts[1] && <CandidateLens key={parts[1]} id={parts[1]} onClose={() => to("adaylar", query)} />}
    </Page>
  )
}

// ── Hat ──
/** Kartta üç bilgi: ad, il, tek işaret (süresi geçtiyse gün, geçmediyse uyum); gerisi mercekte. Kolon kalabalıksa oku listeyi o adımla açar */
function Line({ list, open }) {
  const lanes = STAGES.map((s, i) => { const items = list.filter((c) => c.stage === i), late = items.filter((c) => c.late).length; return { id: s.id, stage: i, name: s.label, tone: HUE[i], items, note: late ? `${num(late)} gecikti` : `hedef ${s.days} gün`, act: items.length > 5 && <button type="button" className="ad-hepsi" aria-label={`${s.label} adımı, listede aç`} data-tip="Listede aç" onClick={() => go("adaylar", { gorunum: "liste", asama: i })}><Icon of={ArrowRight01Icon} size={16} /></button> } })
  return <div className="ad-hat"><Lanes label="Aday hattı" lanes={lanes} step={5} empty="Bu adımda aday yok" can={(c, l) => l.stage !== c.stage} onDrop={(c, l) => toast(`${c.name}: ${lower(l.name)}`, { undo: setStage(c.id, l.stage) })} card={(c) => (
    <button type="button" className="ad-kart" onClick={() => open(c)}><span><b>{c.name}</b><small>{c.city}</small></span>{c.late ? <em data-tip={`Adımın süresi ${STAGES[c.stage].days} gün`}>{c.wait} gün</em> : <Fit v={c.fit.score} s={34} />}</button>)} /></div>
}

// ── Liste ──
function List({ list, open }) {
  const [on, picks] = usePicks(list)
  const columns = [
    pickColumn(picks), { key: "name", title: "Aday", width: "28%", render: (c) => <Who c={c} s={34} /> },
    { key: "fit", title: "Uyum", width: "10%", tip: "Boşluk, deneyim, sermaye ve belgeden 100 puan", get: (c) => c.fit.score, render: (c) => <Fit v={c.fit.score} /> }, { key: "stage", title: "Adım", width: "15%", render: (c) => <span className="ad-adim"><i style={{ background: HUE[c.stage] }} />{c.stageName}</span> },
    { key: "wait", title: "Bekleme", width: "17%", get: over, render: (c) => <Wait c={c} /> }, { key: "docs", title: "Belge", width: "10%", get: (c) => -c.missing.length, render: (c) => <Docs c={c} /> }, { key: "source", title: "Kaynak", width: "14%" },
  ]
  return (
    <Card light="aday-liste"><Table label="Adaylar" min={52} tel={["name", "fit", "wait"]} rows={list} columns={columns} sortBy={["fit", -1]} onPick={open} />
      <PickBar n={on.length} onClear={picks.clear}><button type="button" onClick={() => { const undo = on.map((c) => advance(c.id)); toast(`${num(on.length)} aday ilerledi`, { undo: () => undo.reverse().forEach((f) => f()) }); picks.clear() }}>İlerlet</button><button type="button" onClick={() => { const undo = on.map((c) => dropCandidate(c.id)); toast(`${num(on.length)} aday çıkarıldı`, { undo: () => undo.reverse().forEach((f) => f()) }); picks.clear() }}>Listeden çıkar</button></PickBar>
    </Card>
  )
}

// ── Harita ──
function Places({ list, query, open, land, sift }) {
  const [more, setMore] = useState(false), il = query.il ? land.find((p) => p.plate === +query.il) : null, by = useMemo(() => { const m = new Map(); for (const c of list) (m.get(c.plate) ?? m.set(c.plate, []).get(c.plate)).push(c); return m }, [list]), top = Math.max(...land.map((p) => p.worth), 1), rows = useMemo(() => land.filter((p) => !sift.bolge || p.region === sift.bolge).sort((a, b) => b.worth - a.worth), [land, sift.bolge]), pins = useMemo(() => list.map((c) => ({ id: c.id, lon: c.lon, lat: c.lat, label: c.name, tone: tone(c.fit.score), tip: `${c.name}: uyum ${c.fit.score}, ${lower(c.stageName)}` })), [list]), pick = (plate) => setQuery({ il: +query.il === plate ? null : plate })
  const rise = useCallback((p) => (land.find((x) => x.plate === p)?.worth ?? 0) / top, [land, top])
  const here = il ? by.get(il.plate) ?? [] : [], others = useMemo(() => (il ? list.filter((c) => c.plate !== il.plate && c.stage < 2).map((c) => ({ c, f: fit(c, { plate: il.plate, lat: il.lat, lon: il.lon }) })).filter((x) => x.f.score > 0).sort((a, b) => b.f.score - a.f.score).slice(0, 5) : []), [il, list])
  return (
    <div className="fw-iki" style={{ "--yan": "22rem" }}>
      <Card light="aday-harita"><Turkey fill={(p) => shade((land.find((x) => x.plate === p)?.worth ?? 0) / top)} rise={rise} tip={(p) => { const x = land.find((y) => y.plate === p); return x && `${x.name}: ${money(x.worth)} yıllık boşluk, ${num(by.get(p)?.length ?? 0)} aday` }} region={sift.bolge} picked={il?.plate} onProvince={pick} pins={pins} onPin={(id) => open({ id })} onBack={() => setQuery({ il: null, bolge: null })} legend={["Dolu pazar", "Boş pazar"]} label="Boş pazar ve adaylar" /></Card>
      {il ? <Card name={<span className="fw-baslik"><Silhouette plate={il.plate} s={36} /><span>{il.name}<small className="ty-3 ag-alt">{il.dealers.length ? `${num(il.dealers.length)} bayi var` : "Henüz bayi yok"}</small></span></span>} side={<Button size="sm" kind="ghost" onClick={() => setQuery({ il: null })}>Kapat</Button>}>
        <div className="ag-uc th-uc"><div><label>Yıllık boşluk</label><strong>{money(il.worth)}</strong></div><div><label>Ulaşılmamış</label><strong>{num(il.gap)}</strong></div><div><label>Aday</label><strong>{num(here.length)}</strong></div></div>
        <div className="fw-govde"><h4 className="ag-h">Bu ilin adayları</h4>{here.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{here.map((c) => <li key={c.id}><button type="button" onClick={() => open(c)}><Who c={c} s={30} /><Fit v={c.fit.score} s={32} /></button></li>)}</ul> : <p className="fw-bos">Bu ilden başvuru yok</p>}
          {others.length > 0 && <><h4 className="ag-h">Başka illerden uyanlar</h4><ul className="ad-oneri">{others.map(({ c, f }) => <li key={c.id}><button type="button" onClick={() => open(c)}><Who c={c} s={30} /></button><Fit v={f.score} s={32} /><Button size="sm" onClick={() => toast(`${c.name}, ${il.name}: uyum ${f.score}`, { undo: placeCandidate(c.id, { plate: il.plate, lat: il.lat, lon: il.lon, spot: "Merkez" }) })}>Öner</Button></li>)}</ul></>}</div>
      </Card> : <Card name="Nerede yer var?" side={<span className="ty-3 ty-s">yıllık boşluk</span>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1.9fr) minmax(2.5rem,1fr) 4.25rem" }}>{rows.slice(0, more ? 81 : 8).map((p) => <li key={p.plate} data-light={`bosluk-${p.plate}`}><button type="button" onClick={() => pick(p.plate)}><span className="fw-kim"><Silhouette plate={p.plate} s={28} /><span><b>{p.name}</b><small>{num(by.get(p.plate)?.length ?? 0)} aday{p.dealers.length ? "" : ", bayi yok"}</small></span></span><span className="fw-cubuk"><u style={{ width: `${(p.worth / rows[0].worth) * 100}%` }} /></span><em>{money(p.worth)}</em></button></li>)}</ul></div>{!more && rows.length > 8 && <footer className="fv-foot"><span /><More onClick={() => setMore(true)}>{num(rows.length)} ilin hepsi</More></footer>}</Card>}
    </div>
  )
}

// ── Aday ──
function CandidateLens({ id, onClose }) {
  const c = useSel(candidate, id)
  if (!c) return null
  const f = c.fit, near = f.clash ?? f.near, to = c.stage < 3 ? bestPlace(c) : null, better = to && to.score > f.score + 8 && to.plate !== c.plate, last = c.stage === STAGES.length - 1
  return (
    <Lens open id={id} width="27rem" title={c.name} sub={`${c.spot === "Merkez" ? "" : `${c.spot}, `}${c.city}`} mark={<Face name={c.name} size={44} tip={false} />} onClose={onClose}
      actions={<><Button kind="ghost" icon={Call02Icon} tip={c.phone} aria-label="Telefonu kopyala" onClick={() => navigator.clipboard?.writeText(c.phone).then(() => toast("Telefon kopyalandı"), () => toast(c.phone))} /><Menu items={[{ id: "cik", label: "Listeden çıkar", icon: UserRemove01Icon, run: () => { toast(`${c.name} çıkarıldı`, { undo: dropCandidate(id) }); onClose() } }]} align="end" label="Aday işlemleri"><Button kind="ghost" icon={MoreHorizontalIcon} aria-label="Aday işlemleri" /></Menu></>}
      foot={<><Button kind="ink" onClick={() => { if (move(c)) go(`bayiler/b-${c.id}`) }}>{NEXT[c.stage]}</Button>{better && <Button data-tip={`Uyum ${f.score} yerine ${to.score}`} onClick={() => toast(`${c.name}, ${to.province.name}: uyum ${to.score}`, { undo: placeCandidate(id, to) })}>{to.province.name} daha uygun</Button>}</>}>
      <ol className="ad-yol">{STAGES.map((s, i) => <li key={s.id} data-d={i < c.stage || undefined} data-n={i === c.stage || undefined} data-gec={(i === c.stage && c.late) || undefined}><button type="button" onClick={() => i !== c.stage && toast(`${c.name}: ${lower(s.label)}`, { undo: setStage(id, i) })} data-tip={i === c.stage ? `${c.wait} gündür burada, hedef ${s.days}` : `${s.label} adımına al`}><i />{s.label}</button></li>)}</ol>
      <div className="ad-puan"><Fit v={f.score} s={76} /><div><b>{f.score >= 70 ? "Güçlü uyum" : f.score >= 45 ? "Orta uyum" : f.clash ? "Koruma alanında" : "Zayıf uyum"}</b>{near ? <span>En yakın {near.hopeful ? "aday" : "bayi"}, {num(near.km, near.km < 10 ? 1 : 0)} km: <button type="button" className="fw-git" onClick={() => (near.hopeful ? go(`adaylar/${near.id}`) : openDealer(near.id))}>{near.name}</button></span> : <span>Yakında bayi yok</span>}</div></div>
      <ul className="ad-parca">{f.parts.map((p) => <li key={p.id}><span>{p.label}</span><i><u style={{ width: `${(p.got / p.max) * 100}%`, background: p.got / p.max < 0.5 ? "var(--fv-warn)" : "var(--fv-pos)" }} /></i><b>{p.got}<small> / {p.max}</small></b></li>)}</ul>
      <div className="fw-olcu ad-olcu" style={{ "--n": 3 }}><div><label>Deneyim</label><strong>{c.years} <small>yıl</small></strong></div><div><label>Boş işletme</label><strong>{num(f.province.gap)}</strong></div><div><label>Sermaye</label><Coins n={c.capital} /></div></div>
      <h4 className="ag-h ad-h">Belgeler</h4>
      <ul className="ad-belgeler">{DOCS.map(([k, label]) => <li key={k}><button type="button" aria-pressed={!!c.docs[k]} onClick={() => toast(`${label} ${c.docs[k] ? "bekleniyor" : "geldi"}`, { undo: setDoc(id, k, !c.docs[k]) })}><i>{c.docs[k] ? "✓" : ""}</i>{label}{!c.docs[k] && <small>bekleniyor</small>}</button></li>)}</ul>
      <dl className="fw-dl ad-dl"><dt>Başvuru</dt><dd>{dayLong(addDays(today(), c.applied))}</dd><dt>Kaynak</dt><dd>{c.source}</dd><dt>Telefon</dt><dd>{c.phone}</dd><dt>E-posta</dt><dd>{c.mail}</dd></dl>
    </Lens>
  )
}
