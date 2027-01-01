// Ekip: kim ne kadar dolu, kim boş, iş kime geçer. Doluluk haftaları, Kişiler listeyi, Tezgâh bütün kumaşı gösterir.
import { lazy, Suspense, useMemo, useState } from "react"
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, Face, Icon, fold, month, num, pct, sum, useRoute } from "@tyro/ui"
import { HOME, MEMBER, NEAR, PROJECT, SKILLS, TEAM, actions, balance, derive, openPerson, openProject, setQuery, usePlan, when, yarn } from "@/state/index.js"
import { Bar, Card, Dot, Export, Key, More, None, Page, Pills, SKILL_PICK, State, Table, UNIT_PICK, Weeks, Who, finder, heat, hitsOf, useLook } from "@/look/parts.jsx"
import { dateAt } from "@/state/calendar.js"
import { useSift } from "@/state/route.js"
import "./pages.css"

const Loom = lazy(() => import("./Loom.jsx"))
const LOOKS = [{ id: "doluluk", label: "Doluluk" }, { id: "kisiler", label: "Kişiler" }, { id: "tezgah", label: "Atamalar" }]
const KIND = [{ id: "sikisan", label: "Sıkışan", tone: "var(--fv-neg)", ok: (p) => p.bulges.length > 0 }, { id: "bos", label: "Yeri olan", tone: "var(--fv-pos)", ok: (p) => p.room >= 25 }, { id: "izinli", label: "İzni yaklaşan", tone: "var(--fv-warn)", ok: (p) => p.leaves.some((l) => l.d0 < NEAR * 7) }]
const SPAN = 16
const first = (p) => MEMBER.get(p).first
export const toneOf = (p) => (p.bulges.length ? [p.squeeze.peak >= 1.2 ? "kotu" : "uyari", "Sıkışık"] : p.occupancy < 0.5 ? ["yeni", "Yeri var"] : ["iyi", "Dengede"])
export const Skills = ({ of, n = 3 }) => <span className="pj-beceri">{Object.entries(of).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => <span key={k} data-n={v} data-tip={`${SKILLS[k]}: ${["", "temel", "iyi", "uzman"][v]}`}>{SKILLS[k]}<i /><i /><i /></span>)}</span>

export function Team({ pick }) {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("ekip", LOOKS)
  const all = useMemo(() => { const ok = finder(sift.q); return D.people().filter((p) => (!sift.birim || p.unit === sift.birim) && (!sift.beceri || p.skills[sift.beceri]) && ok(p.name, p.role, p.city)) }, [D, sift.q, sift.birim, sift.beceri])
  const kind = KIND.find((k) => k.id === sift.durum), rows = useMemo(() => (kind ? all.filter(kind.ok) : all), [all, kind])
  return (
    <Page name="Ekip" sub={`${num(TEAM.length)} kişi, 12 haftada ${pct(D.totals().occupancy)} dolu`} className={`pj-ekip is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Ekip" rows={rows} columns={[{ title: "Kişi", key: "name", width: 22 }, { title: "Görev", key: "role", width: 24 }, { title: "Birim", key: "unit" }, { title: "Doluluk, 12 hafta", value: (p) => p.occupancy, format: "0%" }, { title: "Haftada boş saat", value: (p) => Math.round(p.room * 0.4) }, { title: "En dolu hafta", value: (p) => (p.squeeze ? dateAt(p.squeeze.peakW * 7) : null), format: "dd.mm.yyyy" }, { title: "Doruk", value: (p) => p.squeeze?.peak ?? null, format: "0%" }, { title: "Açık görev", value: (p) => p.tasks.length }]} />}
      bar={look === "tezgah" ? null : <Bar sift={sift} find="Kişi, görev, şehir ara" hits={hitsOf(["kisi"])} picks={[SKILL_PICK, UNIT_PICK]}><Pills label="Durum" value={sift.durum} onPick={(v) => sift.set({ durum: v })} items={KIND.map((k) => ({ ...k, n: all.filter(k.ok).length }))} /></Bar>}>
      {look === "tezgah" ? <Card className="pj-tezgah"><Suspense fallback={null}><Loom pick={pick} /></Suspense></Card> : !rows.length ? <Card><None onClear={sift.clear} /></Card> : look === "doluluk" ? <Heat D={D} rows={rows} /> : <People rows={rows} />}
    </Page>
  )
}

// ── Doluluk ──
function Heat({ D, rows }) {
  const { query } = useRoute(HOME), [id, w] = (query.sec ?? "").split("."), cell = MEMBER.has(id) ? { p: id, w: +w } : null, week = query.hafta != null && !cell ? +query.hafta : null, [trial, setTrial] = useState(false)
  const plan = useMemo(() => balance(D.s), [D]), V = trial && plan.moves.length ? derive(plan.state) : D
  const order = useMemo(() => [...rows].sort((a, b) => (b.squeeze?.over ?? 0) - (a.squeeze?.over ?? 0) || b.occupancy - a.occupancy), [rows]), ws = Array.from({ length: SPAN }, (_, i) => i), ids = rows.map((p) => p.id), changed = new Set(trial ? plan.moves.flatMap((m) => [m.from, m.to]) : [])
  return (
    <div className="fw-iki" style={{ "--yan": "22.5rem" }}>
      <Card light="doluluk" name={trial ? "Dengelenirse böyle olur" : "Hafta hafta doluluk"} side={<Key items={[["Rahat", "kutu", "var(--pj-y1)"], ["Dolu", "kutu", "var(--pj-y4)"], ["Payını aşan", "kutu", "var(--pj-over)"], ["İzin", "tarama", "var(--fv-rest)"]]} />}>
        <div className="pj-isi" style={{ "--n": SPAN }} role="grid" aria-label="Kişi ve haftaya göre doluluk">
          <div className="pj-isi-bas" role="row"><span>Kişi</span>{ws.map((x) => { const d = dateAt(x * 7); return <button key={x} type="button" aria-pressed={week === x} data-bugun={x === 0 || undefined} onClick={() => setQuery({ hafta: week === x ? null : x, sec: null })} data-tip={`${when(x * 7)} haftası`}><small>{x === 0 || d.getDate() <= 7 ? month(d) : ""}</small>{d.getDate()}</button> })}<span>12 hf.</span></div>
          <div className="pj-isi-toplam" role="row"><span>Ekip</span>{ws.map((x) => <i key={x}>{pct(V.occupancy(x, x, ids))}</i>)}<b>{pct(V.occupancy(0, NEAR - 1, ids))}</b></div>
          {order.map((p) => <div key={p.id} className="pj-isi-satir" role="row" data-light={`kisi-${p.id}`} data-degis={changed.has(p.id) || undefined}>
            <Who id={p.id} s={28} />
            {ws.map((x) => { const c = V.cell(p.id, x), over = c.v > 1.02; return <button key={x} type="button" className="pj-kare" role="gridcell" aria-pressed={cell?.p === p.id && cell.w === x} data-sutun={week === x || undefined} data-t={over ? "asan" : c.away > 0 && c.away >= c.load ? "izin" : undefined} data-k={!over && c.v >= 0.88 ? 4 : undefined} style={{ "--r": heat(c.v) }} aria-label={`${p.name}, ${when(x * 7)}: ${pct(c.v)}`} data-tip={`${p.first}, ${when(x * 7)} haftası: ${pct(c.v)}${c.away ? `, ${pct(c.away / c.base)} izin` : ""}`} onClick={() => setQuery({ sec: cell?.p === p.id && cell.w === x ? null : `${p.id}.${x}`, hafta: null })}>{c.v >= 0.05 ? Math.round(c.v * 100) : ""}</button> })}
            <b data-t={p.bulges.length ? "kotu" : undefined}>{pct(V.occupancy(0, NEAR - 1, [p.id]))}</b>
          </div>)}
        </div>
      </Card>
      {cell ? <CellPanel key={query.sec} D={D} {...cell} /> : week != null ? <WeekPanel D={D} w={week} ids={ids} /> : <Balance D={D} plan={plan} trial={trial} onTrial={setTrial} />}
    </div>
  )
}
const Shut = () => <Button size="sm" kind="ghost" icon={Cancel01Icon} aria-label="Kapat" tip="Kapat" onClick={() => setQuery({ sec: null, hafta: null })} />
/** Bir kişinin bir haftası: ne yapıyor, işini kim alabilir */
function CellPanel({ D, p, w }) {
  const m = MEMBER.get(p), c = D.cell(p, w), segs = [...c.segs].sort((a, b) => b.pct - a.pct), [on, setOn] = useState(segs[0]?.id ?? null), x = segs.find((s) => s.id === on), b = D.bulgesOf(p).find((q) => w >= q.w0 && w <= q.w1)
  const part = x && (b ? [Math.max(0, b.w0, x.w), Math.min(b.w1, x.w + x.n - 1)] : [w, Math.min(x.w + x.n - 1, w)]), free = x ? D.whoIsFree({ skill: x.skill, a: part[0], b: part[1], min: 5, except: [p] }).slice(0, 5) : []
  return <Card light="hucre" name={`${when(w * 7)} haftası`} side={<Shut />}>
    <div className="fw-govde pj-hucre">
      <Who id={p} s={40} />
      <div className="pj-pay" data-t={c.v > 1.02 ? "kotu" : undefined}><strong>{pct(c.v)}</strong><span>{c.v > 1.02 ? `payını haftada ${num(c.over * 0.4)} saat aşıyor` : `haftada ${num(c.room * 0.4)} saati boş`}</span></div>
      <div className="pj-pay-cubuk" style={{ "--top": Math.max(1, c.v) }}>{segs.map((s) => <i key={s.id} style={{ flexGrow: s.pct, background: yarn(s.pr) }} data-tip={`${PROJECT.get(s.pr).name}: %${s.pct}`} />)}{c.away > 0 && <i data-izin="" style={{ flexGrow: c.away }} data-tip="İzin" />}{c.room > 0 && <i data-bos="" style={{ flexGrow: c.room }} />}</div>
      {segs.length > 0 ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{segs.map((s) => <li key={s.id}><button type="button" aria-pressed={on === s.id} onClick={() => setOn(s.id)}><span className="pj-iki"><b>{PROJECT.get(s.pr).name}</b><small><i className="pj-benek" style={{ "--yarn": yarn(s.pr) }} />{SKILLS[s.skill]}</small></span><em>{pct(s.pct / c.base)}<small>{when(s.w * 7)} – {when((s.w + s.n - 1) * 7 + 4)}</small></em></button></li>)}</ul> : <p className="fw-bos">Bu hafta işi yok</p>}
      {x && <><h4 className="pj-ara">{PROJECT.get(x.pr).name} işini kim alabilir?</h4>{free.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto auto" }}>{free.map((f) => <li key={f.p}><div><Who id={f.p} s={28} sub={`${SKILLS[x.skill]}, ${["", "temel", "iyi", "uzman"][f.level]}`} /><em>{num(f.min * 0.4)} sa<small>boş</small></em><Button size="sm" onClick={() => { actions.move(x.id, { to: f.p, part, pct: Math.min(x.pct, Math.max(5, Math.floor(f.min / 5) * 5)) }); setQuery({ sec: null }) }}>Ver</Button></div></li>)}</ul> : <p className="fw-bos">Bu beceride boş kimse yok</p>}</>}
    </div>
    <footer className="fv-foot"><span>{m.role}</span><More onClick={() => openPerson(p)}>Kişi sayfası</More></footer>
  </Card>
}
function WeekPanel({ D, w, ids }) {
  const list = ids.map((id) => ({ p: id, ...D.cell(id, w) })), hot = list.filter((x) => x.v > 1.02).sort((a, b) => b.v - a.v), free = list.filter((x) => x.room >= 15).sort((a, b) => b.room - a.room).slice(0, 8), row = (x, v, bad) => <li key={x.p}><button type="button" onClick={() => setQuery({ sec: `${x.p}.${w}`, hafta: null })}><Who id={x.p} s={28} link={false} /><em data-t={bad ? "kotu" : undefined}>{v}</em></button></li>
  return <Card light="hafta" name={`${when(w * 7)} haftası`} side={<Shut />}><div className="fw-govde">
    <h4 className="pj-ara">Payını aşanlar</h4>{hot.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{hot.map((x) => row(x, pct(x.v), true))}</ul> : <p className="fw-bos">Kimse sıkışmıyor</p>}
    <h4 className="pj-ara">En çok yeri olanlar</h4><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{free.map((x) => row(x, `${num(x.room * 0.4)} sa boş`))}</ul>
  </div></Card>
}
/** Dengele: en az taşımayla kim kime ne verir; önce denenir, sonra uygulanır */
function Balance({ D, plan, trial, onTrial }) {
  const people = (X) => new Set(X.bulges().map((b) => b.p)).size, now = people(D), after = plan.moves.length ? people(derive(plan.state)) : now
  if (!now) return <Card light="dengele" name="Denge"><p className="fw-bos">Herkes payının içinde, taşınacak iş yok</p></Card>
  return <Card light="dengele" name="Nasıl dengelenir?" side={<span className="ty-3 ty-s">{num(plan.moves.length)} öneri</span>}>
    <div className="pj-once"><span><b data-t="kotu">{num(now)}</b>sıkışan kişi</span><Icon of={ArrowRight02Icon} size={20} /><span><b>{num(after)}</b>dengelenince</span></div>
    <div className="fw-govde"><ul className="pj-tasima">{plan.moves.map((m, i) => <li key={i} style={{ "--yarn": yarn(m.pr) }}>
      <span className="pj-el"><Face name={MEMBER.get(m.from).name} photo={MEMBER.get(m.from).photo} size={28} />{m.to !== m.from && <><Icon of={ArrowRight02Icon} size={14} /><Face name={MEMBER.get(m.to).name} photo={MEMBER.get(m.to).photo} size={28} /></>}</span>
      <span className="pj-iki"><b>{m.to !== m.from ? `${first(m.from)} → ${first(m.to)}` : `${first(m.from)} ${Math.abs(m.by)} hafta ${m.by > 0 ? "sonraya" : "öne"} alsın`}</b><small><i className="pj-benek" />{PROJECT.get(m.pr).name}, {when(m.part[0] * 7)}, {m.part[1] - m.part[0] + 1} hafta</small></span>
    </li>)}</ul></div>
    <footer className="pj-uygula"><Button aria-pressed={trial} onClick={() => onTrial(!trial)}>{trial ? "Eski hâli" : "Tabloda dene"}</Button><Button kind="ink" disabled={!plan.moves.length} onClick={() => { onTrial(false); actions.applyBalance(plan) }}>Uygula</Button></footer>
  </Card>
}

// ── Kişiler ──
const People = ({ rows }) => <Card light="liste"><Table min={62} rows={rows} label="Ekip" sortBy={["dolu", -1]} onPick={(p) => openPerson(p.id)} columns={[
  { key: "ad", title: "Kişi", width: "20%", get: (p) => fold(p.name), render: (p) => <Who id={p.id} s={34} /> },
  { key: "durum", title: "Durum", width: "10%", get: (p) => p.squeeze?.over ?? -p.room, render: (p) => { const [t, w] = toneOf(p); return <State t={t}>{w}</State> } },
  { key: "hafta", title: "12 hafta", width: "17%", sort: false, get: () => "", render: (p) => <Weeks v={p.near} /> },
  { key: "dolu", title: "Doluluk", width: "9%", right: true, get: (p) => p.occupancy, render: (p) => <b data-t={p.bulges.length ? "kotu" : undefined}>{pct(p.occupancy)}</b> },
  { key: "bos", title: "Haftada boş", width: "10%", right: true, get: (p) => p.room, render: (p) => `${num(p.room * 0.4)} saat` },
  { key: "is", title: "Projeleri", width: "18%", get: (p) => p.projects.length, render: (p) => p.projects.length ? <span className="pj-cok"><Dot pr={p.projects[0].pr} />{p.projects.length > 1 && <small data-tip={p.projects.slice(1).map((x) => PROJECT.get(x.pr).name).join(", ")}>+{p.projects.length - 1}</small>}</span> : "–" },
  { key: "beceri", title: "Becerileri", width: "16%", sort: false, get: () => "", render: (p) => <Skills of={p.skills} n={2} /> },
]} /></Card>
export const hoursOf = (p) => sum(p.projects, (x) => x.hours)
export { openProject }
