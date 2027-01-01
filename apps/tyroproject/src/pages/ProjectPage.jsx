// Projenin sayfası: ne durumda, ne zaman biter, kim çalışıyor, ne harcanıyor. Beş sekme; her şey buradan değişir.
import { useEffect, useMemo, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, Menu, money, month, num, pct, sum, useSize } from "@tyro/ui"
import { MEMBER, PHASES, PROJECT, SKILLS, TEAM, TODAY_D, actions, dateAt, openPerson, openProject, setQuery, usePlan, when, yarn } from "@/state/index.js"
import { Big, Card, Detail, Export, Fill, Health, Key, More, State, StoneTag, Table, Weeks, Who, days, signed } from "@/look/parts.jsx"
import { Cloth } from "@/look/Cloth.jsx"
import { Swatch } from "@/motif/Swatch.jsx"
import { useTab } from "@/state/route.js"
import { Todo } from "./Overview.jsx"
import { AddTask, List as TaskList } from "./Tasks.jsx"
import { Stone } from "./Stones.jsx"
import { MoneyPanel } from "./Budget.jsx"
import "./pages.css"

export function ProjectPage({ id, query }) {
  const D = usePlan(), p = D.project(id), done = p.state === "bitti", f = p.finish, open = p.tasks.filter((t) => !t.done), tabs = [{ id: "ozet", label: "Özet" }, { id: "gorevler", label: "Görevler", n: open.length }, { id: "ekip", label: "Ekip", n: p.team.length }, { id: "tarihler", label: "Tarihler", n: p.stones.length }, { id: "butce", label: "Bütçe" }], tab = useTab(tabs)
  return (
    <Detail home="projeler" setQuery={setQuery} tabs={tabs} tab={tab} tall={tab === "ozet"} mark={<Swatch id={id} size={64} />} name={p.name} tags={<Health p={p} />} sub={`${p.areaName}, ${MEMBER.get(p.lead).name} yürütüyor, ${MEMBER.get(p.owner).name} istedi`}
      acts={<>{!done && <><Button icon={ArrowLeft01Icon} tip="Bütün projeyi bir hafta öne al" aria-label="Bir hafta öne" disabled={!D.segsIn(id).every((x) => x.w > 0)} onClick={() => actions.shiftProject(id, -1)} /><Button icon={ArrowRight01Icon} tip="Bütün projeyi bir hafta ertele" aria-label="Bir hafta ertele" onClick={() => actions.shiftProject(id, 1)} /></>}<AddTask pr={id} /></>}
      kpis={[
        { name: "Biten iş", v: pct(p.progress), note: done ? "tamamlandı" : `plana göre ${pct(p.planned)} olmalı` }, { name: done ? "Bitti" : "Planlanan bitiş", v: when(p.end), note: done ? "" : `${num(p.end - TODAY_D)} gün var` },
        { name: "Olası bitiş", v: done ? "–" : when(f.p80), note: done ? "" : f.slip > 2 ? `plandan ${num(f.slip)} gün sonra` : "zamanında", onClick: () => setQuery({ sekme: null }) }, { name: "Geç kalma olasılığı", v: done ? "–" : pct(f.late), note: done ? "" : "240 denemede" },
        { name: "Bütçe", v: pct(p.budget.ratio), note: `${money(p.budget.eac)} / ${money(p.budget.cap)}`, onClick: () => setQuery({ sekme: "butce" }) }, { name: "Sıradaki kilometre taşı", v: p.next ? when(p.next.d) : "–", note: p.next?.name ?? "kalmadı", onClick: () => setQuery({ sekme: "tarihler" }) },
      ]}>
      {tab === "ozet" ? <Summary D={D} p={p} open={open} /> : tab === "gorevler" ? <TaskList rows={p.tasks} project={false} /> : tab === "ekip" ? <Crew D={D} p={p} /> : tab === "tarihler" ? <Dates D={D} p={p} sec={query.sec} /> : <Money p={p} />}
    </Detail>
  )
}

// ── Özet ──
function Summary({ D, p, open }) {
  const done = p.state === "bitti", left = (t) => (done ? t.hours : t.ahead), crew = p.team.filter((t) => left(t) > 0).sort((a, b) => left(b) - left(a)), span = Math.max(1, p.end - p.start), at = (d) => Math.max(0, Math.min(1, (d - p.start) / span)), links = [...p.before.map((b) => ({ ...b, w: "Bekler" })), ...p.after.map((b) => ({ ...b, w: "Bekletir" }))]
  // Taş adları çakışmasın: yer bulamayan bir alt sıraya iner
  const ends = [], tiers = p.stones.map((t) => { const c = at(t.d) * 100, half = (t.name.length + 8) * 0.32, [a, b] = c > 94 ? [c - half * 2, c] : [c - half, c + half]; let k = ends.findIndex((e) => e < a - 0.6); if (k < 0) k = ends.length; ends[k] = b; return k })
  return <div className="fw-on2 pj-ozet">
    <Card style={{ "--s": 12 }} className="pj-kumas" light="kumas" name={done ? "Nakış tamamlandı" : `Nakışın ${pct(p.progress)} kadarı işlendi`} side={<Key items={[["Biten iş", "kutu", yarn(p.id)], ["Bekleyen iş", "duz", "var(--pj-tel)"]]} />}>
      <div className="pj-kumas-ic"><Cloth id={p.id} v={p.progress} h={84} cuts={p.stones.map((t) => at(t.d))} />
        {!done && p.start < TODAY_D && <span className="pj-plan" style={{ left: pct(p.planned).replace("%", "") + "%" }} data-tip={`Plana göre bugün ${pct(p.planned)} olmalıydı`} />}
        <ol style={{ "--kat": 1 + Math.max(...tiers) }}>{p.stones.map((t, i) => <li key={t.id} style={{ left: `${at(t.d) * 100}%`, "--t": tiers[i] }} data-son={at(t.d) > 0.94 || undefined} data-gecti={t.d < TODAY_D || undefined}><button type="button" onClick={() => setQuery({ sekme: "tarihler", sec: t.id })}><b>{t.name}</b><small>{when(t.d)}</small></button></li>)}</ol>
      </div>
    </Card>
    {!done && <Card style={{ "--s": 5 }} light="bitis" name="Ne zaman biter?" side={<span className="ty-3 ty-s">240 deneme</span>}><Odds p={p} /></Card>}
    {!done && <Why D={D} p={p} />}
    {!done && <Card style={{ "--s": 3 }} light="risk" name="Riski ne oluşturuyor?" side={<b data-t={p.tone === "bad" ? "kotu" : p.tone === "warn" ? "uyari" : undefined}>{pct(p.risk.v)}</b>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) 36% 3rem" }}>{p.risk.parts.map((r) => <li key={r.id}><div><span>{r.label}</span><Fill v={r.x} tone={r.x > 0.6 ? "var(--fv-neg)" : r.x > 0.3 ? "var(--fv-warn)" : "var(--fv-pos)"} /><em>{r.id === "ekip" ? `${r.text} kişi` : r.id === "kayma" ? `${r.text} kez` : pct(r.text)}</em></div></li>)}</ul></div></Card>}
    <Card style={{ "--s": 5 }} light="gorevler" name="Sıradaki görevler" side={<More onClick={() => setQuery({ sekme: "gorevler" })}>{num(open.length)} açık görev</More>}><div className="fw-govde"><Todo list={open.slice(0, 6)} project={false} /></div></Card>
    <Card style={{ "--s": 4 }} light="ekip" name="Kim çalışıyor?" side={<More onClick={() => setQuery({ sekme: "ekip" })}>{num(p.team.length)} kişi</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) 28% 3.25rem" }}>{crew.slice(0, 6).map((t) => <li key={t.p}><button type="button" onClick={() => openPerson(t.p)}><Who id={t.p} s={28} link={false} /><Fill v={left(t) / left(crew[0])} tone={yarn(p.id)} /><em>{num(left(t))} sa</em></button></li>)}</ul></div></Card>
    <Card style={{ "--s": 3 }} light="baglar" name="Bağlı projeler">{links.length ? <div className="fw-govde"><ul className="fw-sira" style={{ "--k": "auto minmax(0,1fr) auto" }}>{links.map((b) => <li key={b.from + b.to}><button type="button" onClick={() => openProject(b.pr)}><Swatch id={b.pr} size={28} /><span className="pj-iki"><b>{PROJECT.get(b.pr).name}</b><small>{b.w === "Bekler" ? "bunu bekliyoruz" : "bizi bekliyor"}</small></span><em data-t={b.room < 0 ? "kotu" : undefined}>{b.room < 0 ? days(b.room) : `${b.room} gün`}</em></button></li>)}</ul></div> : <p className="fw-bos">Kimseyi beklemiyor, kimseyi bekletmiyor</p>}</Card>
  </div>
}
/** 240 denemenin bitiş haftaları: sözden önce bitenler mor, sonra bitenler kırmızı */
function Odds({ p }) {
  // Dağılım dar ise gün gün, genişse hafta hafta
  const [ref, { w, h }] = useSize(), f = p.finish, all = f.all, first = Math.min(all[0], f.end), day = all.at(-1) - first <= 34, n0 = day ? 1 : 7, lo = Math.floor(first / 7) - (day ? 0 : 1), hi = Math.min(lo + 26, Math.ceil((all.at(-1) + 1) / 7)), count = day ? (hi - lo) * 7 : hi - lo + 1
  const bins = Array.from({ length: count }, (_, i) => { const a = lo * 7 + i * n0, q = all.filter((d) => d >= a && d < a + n0); return { a, early: q.filter((d) => d <= f.end).length, late: q.filter((d) => d > f.end).length } }), top = Math.max(...bins.map((b) => b.early + b.late), 1), B = 26, T = 30, step = (w - 24) / count, X = (d) => 12 + ((d - lo * 7) / n0) * step, Y = (v) => (v / top) * (h - T - B)
  return <><p className="pj-cumle">Büyük olasılıkla <b>{when(f.p50)}</b> ile <b>{when(f.p90)}</b> arası</p><div ref={ref} className="pj-olasi">{w > 0 && <svg width={w} height={h} role="img" aria-label={`Geç kalma olasılığı ${pct(f.late)}`}>
    {bins.map((b, i) => { const x = 12 + i * step + 1, a = Y(b.early), z = Y(b.late), n = b.early + b.late; return n > 0 && <g key={b.a} data-tip={`${when(b.a)}${day ? "" : " haftası"}: 100 denemenin ${Math.round((n / all.length) * 100)} tanesi`}><rect x={x} y={T} width={step - 2} height={h - T - B} fill="transparent" />{a > 0 && <rect x={x} y={h - B - a} width={step - 2} height={a} rx={Math.min(3, step / 4)} fill="var(--fv-bar)" />}{z > 0 && <rect x={x} y={h - B - a - z} width={step - 2} height={z} rx="3" fill="var(--fv-neg)" />}</g> })}
    <line x1={X(f.end + 0.5)} x2={X(f.end + 0.5)} y1={T - 8} y2={h - B} stroke="var(--ty-ink)" strokeWidth="2" strokeLinecap="round" /><text x={Math.min(w - 50, Math.max(36, X(f.end)))} y={14} textAnchor="middle" className="fv-eks" data-on="">Plan {when(f.end)}</text>
    {bins.map((b, i) => { const d = dateAt(b.a); return (day ? i % 7 === 0 : d.getDate() <= 7) && <text key={b.a} x={12 + i * step} y={h - 7} className="fv-eks">{day ? when(b.a) : month(d)}</text> })}
  </svg>}</div><div className="pj-alt-lej"><Key items={[["Plandan önce", "kutu", "var(--fv-bar)"], ["Plandan sonra", "kutu", "var(--fv-neg)"]]} /></div></>
}
/** Olası bitiş neden sözden sonra: etkiler gün gün */
function Why({ D, p }) {
  const [rows, set] = useState(null)
  useEffect(() => { set(null); const t = setTimeout(() => set(D.whyFinish(p.id)), 80); return () => clearTimeout(t) }, [D, p.id])
  const top = Math.max(1, ...(rows ?? []).map((r) => Math.abs(r.days)))
  return <Card style={{ "--s": 4 }} light="neden" name="Neden bu tarihte?" side={<b data-t={p.finish.slip > 2 ? "kotu" : undefined}>{days(p.finish.slip)}</b>}><div className="fw-govde"><ul className="pj-etki">{(rows ?? []).map((r) => <li key={r.id}><span>{r.label}</span><i>{Math.round(r.days) !== 0 && <u data-t={r.days > 0 ? "kotu" : "iyi"} style={{ width: `${(Math.abs(r.days) / top) * 50}%`, [r.days > 0 ? "left" : "right"]: "50%" }} />}</i><em data-t={r.days > 1 ? "kotu" : r.days < -1 ? "iyi" : undefined}>{Math.round(r.days) ? signed((v) => `${Math.round(v)} gün`)(r.days) : "etkisiz"}</em></li>)}</ul></div><footer className="fv-foot"><span>Solda öne çeken, sağda geciktiren etkiler</span></footer></Card>
}

// ── Ekip ──
function Crew({ D, p }) {
  const gap = p.gap && p.gap.ratio > 0.05 ? p.gap : null, rows = p.team.map((t) => ({ id: t.p, ...t, m: MEMBER.get(t.p), segs: D.segsIn(p.id).filter((x) => x.p === t.p && x.w + x.n > 0), near: D.person(t.p).near, hot: D.person(t.p).bulges.some((b) => b.segs.some((x) => x.pr === p.id)) }))
  const give = (r) => { const skills = new Set(r.segs.map((x) => x.skill)), a = Math.max(0, r.w0), b = Math.max(a, r.w1); return TEAM.filter((t) => t.id !== r.id && [...skills].some((k) => t.skills[k])).map((t) => ({ t, room: D.room(t.id, a, b).avg })).sort((x, y) => y.room - x.room).slice(0, 8).map(({ t, room }) => ({ id: t.id, label: t.name, hint: `${num(room * 0.4)} sa boş`, run: () => r.segs.filter((x) => t.skills[x.skill]).forEach((x, i) => actions.move(x.id, { to: t.id, part: [Math.max(0, x.w), x.w + x.n - 1] }, i ? { say: false } : undefined)) })) }
  return <div className="fw-yig" style={{ "--r": gap ? "auto minmax(0,1fr)" : "minmax(0,1fr)" }}>
    {gap && <div className="pj-uyari" data-light="bosluk"><span><b>{SKILLS[gap.skill]} işinin {pct(gap.ratio)} kadarını yapacak kimse yok</b><small>{when(gap.w0 * 7)} – {when(gap.w1 * 7 + 4)}</small></span>{gap.best > 0 && <Button kind="ink" onClick={() => actions.shiftProject(p.id, gap.best, "Kapasite bekleniyor")}>{gap.best} hafta ertele</Button>}</div>}
    <Card light="ekip"><Table min={58} rows={rows} label="Proje ekibi" sortBy={["saat", -1]} onPick={(r) => openPerson(r.id)} columns={[
      { key: "ad", title: "Kişi", width: "23%", get: (r) => r.m.name, render: (r) => <Who id={r.id} s={34} /> },
      { key: "zaman", title: "Ne zaman", width: "16%", get: (r) => r.w0, render: (r) => `${when(r.w0 * 7)} – ${when(r.w1 * 7 + 4)}` },
      { key: "pay", title: "Bu projeye payı", width: "13%", right: true, get: (r) => r.pct, render: (r) => `%${r.pct}` },
      { key: "saat", title: "Kalan saat", width: "11%", right: true, get: (r) => r.ahead || r.hours / 1e4, render: (r) => (r.ahead > 0 ? <b>{num(r.ahead)}</b> : "bitti") },
      { key: "hafta", title: "Bütün işleri, 12 hafta", width: "20%", sort: false, get: () => "", render: (r) => <Weeks v={r.near} /> },
      { key: "durum", title: "", width: "9%", get: (r) => +r.hot, render: (r) => r.hot && <State t="kotu">Sıkışık</State> },
      { key: "ver", title: "", width: "9%", right: true, sort: false, get: () => "", render: (r) => r.ahead > 0 && <span onClick={(e) => e.stopPropagation()}><Menu align="end" label="İşi devret" items={give(r)}><Button size="sm">Devret</Button></Menu></span> },
    ]} /></Card>
  </div>
}
// ── Tarihler ──
const Dates = ({ D, p, sec }) => { const list = p.stones.map((t) => D.stone(t.id)), sel = list.find((t) => t.id === sec) ?? list.find((t) => !t.done) ?? list.at(-1); return <div className="fw-iki" style={{ "--yan": "24rem" }}>
  <Card light="tarihler" side={<Export file={`${p.name} tarihleri`} rows={list} columns={[{ title: "Kilometre taşı", key: "name", width: 26 }, { title: "Planlanan", value: (t) => dateAt(t.d), format: "dd.mm.yyyy" }, { title: "Olası gün", value: (t) => dateAt(t.p80), format: "dd.mm.yyyy" }]} />} name="Kilometre taşları"><Table min={40} rows={list} label="Kilometre taşları" picked={sel.id} onPick={(t) => setQuery({ sec: t.id })} columns={[
    { key: "asama", title: "Aşama", width: "18%", get: (t) => t.k, render: (t) => PHASES[t.k] }, { key: "ad", title: "Kilometre taşı", width: "30%", get: (t) => t.name, render: (t) => <b data-bitti={t.done || undefined}>{t.name}</b> }, { key: "soz", title: "Planlanan", width: "15%", get: (t) => t.d, render: (t) => when(t.d) },
    { key: "olasi", title: "Olası gün", width: "19%", get: (t) => t.p80, render: (t) => (t.done ? "–" : <span className="pj-tarih">{when(t.p80)}{t.p80 > t.d + 2 && <small data-t="kotu">{days(t.p80 - t.d)}</small>}</span>) }, { key: "durum", title: "Durum", width: "18%", get: (t) => t.late, render: (t) => <StoneTag t={t} /> },
  ]} /></Card><Stone key={sel.id} D={D} t={sel} /></div> }
// ── Bütçe ──
function Money({ p }) {
  const b = p.budget, rows = useMemo(() => p.team.map((t) => ({ ...t, v: t.hours * MEMBER.get(t.p).rate })).sort((x, y) => y.v - x.v), [p]), top = rows[0]?.v || 1
  return <div className="fw-iki" style={{ "--yan": "24rem" }}><MoneyPanel p={p} full /><Card light="emek" name="Emek kime gidiyor?" side={<Big>{money(sum(rows, (r) => r.v))}</Big>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) minmax(3rem,30%) 4.5rem" }}>{rows.map((r) => <li key={r.p}><button type="button" onClick={() => openPerson(r.p)}><Who id={r.p} s={28} link={false} sub={`${num(r.hours)} saat`} /><Fill v={r.v / top} tone={yarn(p.id)} /><em>{money(r.v)}</em></button></li>)}</ul></div><footer className="fv-foot"><span>Satın alma</span><b>{money(sum(b.buys, (x) => x.v))}</b></footer></Card></div>
}
