// Projenin sayfası: ne durumda, ne zaman biter, kim çalışıyor, ne harcanıyor. Beş sekme; her şey buradan değişir.
import { useEffect, useMemo, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, Menu, money, month, num, pct, sum, usePhone, useSize } from "@tyro/ui"
import { MEMBER, PHASES, PROJECT, SKILLS, TEAM, TODAY_D, actions, dateAt, openPerson, openProject, openStone, setQuery, usePlan, when, yarn } from "@/state/index.js"
import { Big, Card, Detail, Export, Fill, Health, Hint, Key, More, Section, State, StoneTag, Table, Weeks, Who, days, signed, useFew } from "@/look/parts.jsx"
import { Cloth } from "@/look/Cloth.jsx"
import { Swatch } from "@/motif/Swatch.jsx"
import { useInsights } from "@/state/insights.jsx"
import { useTab } from "@/state/route.js"
import { Todo } from "./Overview.jsx"
import { AddTask, List as TaskList } from "./Tasks.jsx"
import { Track } from "./StoneLens.jsx"
import { MoneyPanel } from "./Budget.jsx"
import "./pages.css"

export function ProjectPage({ id }) {
  const D = usePlan(), p = D.project(id), done = p.state === "bitti", f = p.finish, open = p.tasks.filter((t) => !t.done), tyro = useInsights().filter((x) => x.pr === id), tabs = [{ id: "ozet", label: "Özet" }, { id: "gorevler", label: "Görevler", n: open.length }, { id: "ekip", label: "Ekip", n: p.team.length }, { id: "tarihler", label: "Tarihler", n: p.stones.length }, { id: "butce", label: "Bütçe" }], tab = useTab(tabs)
  return (
    <Detail home="projeler" setQuery={setQuery} tabs={tabs} tab={tab} tall mark={<Swatch id={id} size={64} />} name={p.name} tags={<Health p={p} />} sub={`${p.areaName}, ${MEMBER.get(p.lead).name} yürütüyor, ${MEMBER.get(p.owner).name} istedi`}
      acts={<>{!done && <><Button icon={ArrowLeft01Icon} tip="Bütün projeyi bir hafta öne al" aria-label="Bir hafta öne" disabled={!D.segsIn(id).every((x) => x.w > 0)} onClick={() => actions.shiftProject(id, -1)} /><Button icon={ArrowRight01Icon} tip="Bütün projeyi bir hafta ertele" aria-label="Bir hafta ertele" onClick={() => actions.shiftProject(id, 1)} /></>}<AddTask pr={id} /></>}
      kpis={[
        { name: "Biten iş", v: pct(p.progress), note: done ? "tamamlandı" : `plana göre ${pct(p.planned)} olmalı`, onClick: () => setQuery({ sekme: "gorevler" }) }, { name: done ? "Bitti" : "Planlanan bitiş", v: when(p.end), note: done ? "" : f.slip > 2 ? `olası ${when(f.p80)}` : "zamanında", onClick: () => setQuery({ sekme: "tarihler" }) },
        ...(done ? [] : [{ name: "Geç kalma olasılığı", v: pct(f.late), note: f.slip > 2 ? `${num(f.slip)} gün gecikebilir` : "plan tutuyor", onClick: () => { setQuery({ sekme: null }); setTimeout(() => document.querySelector('[data-light="bitis"]')?.scrollIntoView({ block: "center", behavior: "smooth" }), 60) } }]),
        { name: "Bütçe", v: pct(p.budget.ratio), note: `${money(p.budget.eac)} / ${money(p.budget.cap)}`, onClick: () => setQuery({ sekme: "butce" }) },
      ]}>
      <div className="pj-sayfa">{tab === "ozet" && <Hint of={tyro} />}{tab === "ozet" ? <Summary D={D} p={p} open={open} /> : tab === "gorevler" ? <TaskList rows={p.tasks} project={false} /> : tab === "ekip" ? <Crew D={D} p={p} /> : tab === "tarihler" ? <Dates D={D} p={p} /> : <Money p={p} />}</div>
    </Detail>
  )
}

// ── Özet: önce nakış, sonra üç soru ──
function Summary({ D, p, open }) {
  const done = p.state === "bitti", left = (t) => (done ? t.hours : t.ahead), crew = p.team.filter((t) => left(t) > 0).sort((a, b) => left(b) - left(a)), span = Math.max(1, p.end - p.start), at = (d) => Math.max(0, Math.min(1, (d - p.start) / span)), links = [...p.before.map((b) => ({ ...b, w: "Bekler" })), ...p.after.map((b) => ({ ...b, w: "Bekletir" }))]
  // Taş adları çakışmasın: yer bulamayan bir alt sıraya iner
  const ends = [], tiers = p.stones.map((t) => { const c = at(t.d) * 100, half = (t.name.length + 8) * 0.34, [a, b] = c > 94 ? [c - half * 2, c] : [c - half, c + half]; let k = ends.findIndex((e) => e < a - 0.6); if (k < 0) k = ends.length; ends[k] = b; return k })
  return <>
    <Card className="pj-kumas" light="kumas" name={done ? "Nakış tamamlandı" : `Nakışın ${pct(p.progress)} kadarı işlendi`} side={<Key items={[["Biten iş", "kutu", yarn(p.id)], ["Bekleyen iş", "duz", "var(--pj-tel)"]]} />}>
      <div className="pj-kumas-ic"><Cloth id={p.id} v={p.progress} h={84} cuts={p.stones.map((t) => at(t.d))} />
        {!done && p.start < TODAY_D && <span className="pj-plan" style={{ left: pct(p.planned).replace("%", "") + "%" }} data-tip={`Plana göre bugün ${pct(p.planned)} olmalıydı`} />}
        <ol style={{ "--kat": 1 + Math.max(...tiers) }}>{p.stones.map((t, i) => <li key={t.id} style={{ left: `${at(t.d) * 100}%`, "--t": tiers[i] }} data-son={at(t.d) > 0.94 || undefined} data-gecti={t.d < TODAY_D || undefined}><button type="button" onClick={() => openStone(t.id)}><b>{t.name}</b><small>{when(t.d)}</small></button></li>)}</ol>
      </div>
    </Card>
    {!done && <Section name="Ne zaman biter?"><div className="fv-altin"><Card light="bitis"><Odds p={p} /></Card><Why D={D} p={p} /></div></Section>}
    <Section name="Kim, ne yapıyor?"><div className="fv-altin">
      <Card light="gorevler" name="Sıradaki görevler" side={<More onClick={() => setQuery({ sekme: "gorevler" })}>{num(open.length)} görev</More>}><div className="fw-govde"><Todo list={open.slice(0, 5)} project={false} /></div></Card>
      <Card light="ekip" name="Kalan iş kimde?" side={<More onClick={() => setQuery({ sekme: "ekip" })}>{num(p.team.length)} kişi</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) 24% 3.25rem" }}>{crew.slice(0, 5).map((t) => <li key={t.p}><button type="button" onClick={() => openPerson(t.p)}><Who id={t.p} s={32} link={false} sub={false} /><Fill v={left(t) / left(crew[0])} tone={yarn(p.id)} /><em>{num(left(t))} sa</em></button></li>)}</ul></div></Card>
    </div></Section>
    {(!done || links.length > 0) && <Section name={done ? "Bağlı projeler" : "Risk ve bağlar"}><div className="fv-izg">
      {!done && <Card light="risk" name="Riski ne oluşturuyor?" side={<b data-t={p.tone === "bad" ? "kotu" : p.tone === "warn" ? "uyari" : undefined}>{pct(p.risk.v)}</b>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) 38% 3.5rem" }}>{p.risk.parts.map((r) => <li key={r.id}><div><span>{r.label}</span><Fill v={r.x} tone={r.x > 0.6 ? "var(--fv-neg)" : r.x > 0.3 ? "var(--fv-warn)" : "var(--fv-pos)"} /><em>{r.id === "ekip" ? `${r.text} kişi` : r.id === "kayma" ? `${r.text} kez` : pct(r.text)}</em></div></li>)}</ul></div></Card>}
      <Card light="baglar" name={links.length ? "Bağlı projeler" : "Bağlı proje yok"}>{links.length ? <div className="fw-govde"><ul className="fw-sira" style={{ "--k": "auto minmax(0,1fr) auto" }}>{links.map((b) => <li key={b.from + b.to}><button type="button" onClick={() => openProject(b.pr)}><Swatch id={b.pr} size={34} /><span className="pj-iki"><b>{PROJECT.get(b.pr).name}</b><small>{b.w === "Bekler" ? "bunu bekliyoruz" : "bizi bekliyor"}</small></span><em data-t={b.room < 0 ? "kotu" : undefined}>{b.room < 0 ? `${-b.room} gün çakışıyor` : `${b.room} gün pay`}</em></button></li>)}</ul></div> : <p className="pj-sakin">Kimseyi beklemiyor, kimseyi bekletmiyor</p>}</Card>
    </div></Section>}
  </>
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
  const list = (rows ?? []).filter((r) => Math.round(r.days)), top = Math.max(1, ...list.map((r) => Math.abs(r.days)))
  return <Card light="neden" name="Neden bu tarihte?" side={<b data-t={p.finish.slip > 2 ? "kotu" : undefined}>{days(p.finish.slip)}</b>}><div className="fw-govde">{rows && !list.length ? <p className="pj-sakin">Planı oynatan bir şey yok</p> : <ul className="pj-etki">{list.map((r) => <li key={r.id}><span>{r.label}</span><i><u data-t={r.days > 0 ? "kotu" : "iyi"} style={{ width: `${(Math.abs(r.days) / top) * 50}%`, [r.days > 0 ? "left" : "right"]: "50%" }} /></i><em data-t={r.days > 1 ? "kotu" : r.days < -1 ? "iyi" : undefined}>{signed((v) => `${Math.round(v)} gün`)(r.days)}</em></li>)}</ul>}</div><footer className="fv-foot"><span>Solda öne çeken</span><span>Sağda geciktiren</span></footer></Card>
}

// ── Ekip ──
function Crew({ D, p }) {
  const gap = p.gap && p.gap.ratio > 0.05 ? p.gap : null, rows = p.team.map((t) => ({ id: t.p, ...t, m: MEMBER.get(t.p), segs: D.segsIn(p.id).filter((x) => x.p === t.p && x.w + x.n > 0), near: D.person(t.p).near, hot: D.person(t.p).bulges.some((b) => b.segs.some((x) => x.pr === p.id)) }))
  const give = (r) => { const skills = new Set(r.segs.map((x) => x.skill)), a = Math.max(0, r.w0), b = Math.max(a, r.w1); return TEAM.filter((t) => t.id !== r.id && [...skills].some((k) => t.skills[k])).map((t) => ({ t, room: D.room(t.id, a, b).avg })).sort((x, y) => y.room - x.room).slice(0, 8).map(({ t, room }) => ({ id: t.id, label: t.name, hint: `${num(room * 0.4)} sa boş`, run: () => r.segs.filter((x) => t.skills[x.skill]).forEach((x, i) => actions.move(x.id, { to: t.id, part: [Math.max(0, x.w), x.w + x.n - 1] }, i ? { say: false } : undefined)) })) }
  return <div className="pj-sayfa">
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
// ── Tarihler: hepsi aynı eksende; satır merceği açar ──
function Dates({ D, p }) {
  const phone = usePhone(), list = p.stones.map((t) => D.stone(t.id)), from = p.start, to = Math.max(...list.map((t) => Math.max(t.d, t.done ? t.d : t.p80))) + 4
  return <Card light="tarihler" side={<Export file={`${p.name} tarihleri`} rows={list} columns={[{ title: "Kilometre taşı", key: "name", width: 26 }, { title: "Planlanan", value: (t) => dateAt(t.d), format: "dd.mm.yyyy" }, { title: "Olası gün", value: (t) => dateAt(t.p80), format: "dd.mm.yyyy" }]} />} name="Kilometre taşları"><Table min={phone ? 1 : 44} rows={list} label="Kilometre taşları" onPick={(t) => openStone(t.id)} columns={[
    { key: "ad", title: "Kilometre taşı", width: "27%", get: (t) => t.d, render: (t) => <span className="pj-iki"><b data-bitti={t.done || undefined}>{t.name}</b><small>{PHASES[t.k]}</small></span> },
    { key: "yol", title: "Başlangıçtan bitişe", width: "35%", sort: false, get: () => "", render: (t) => <Track t={t} from={from} to={to} /> },
    { key: "soz", title: "Planlanan", width: "12%", get: (t) => t.d, render: (t) => <b>{when(t.d)}</b> },
    { key: "olasi", title: "Olası gün", width: "12%", get: (t) => t.p80, render: (t) => (t.done ? "–" : <span className="pj-tarih">{when(t.p80)}{t.p80 > t.d + 2 && <small data-t="kotu">{days(t.p80 - t.d)}</small>}</span>) },
    { key: "durum", title: "Durum", width: "14%", get: (t) => t.late, render: (t) => <StoneTag t={t} /> },
  ].filter((c) => !phone || c.key !== "yol").map((c) => (phone ? { ...c, width: { ad: "32%", soz: "20%", olasi: "18%", durum: "30%" }[c.key] } : c))} /></Card>
}
// ── Bütçe ──
function Money({ p }) {
  const b = p.budget, rows = useMemo(() => p.team.map((t) => ({ ...t, v: t.hours * MEMBER.get(t.p).rate })).sort((x, y) => y.v - x.v), [p]), top = rows[0]?.v || 1, [few, more] = useFew(rows, 7, "kişi")
  return <div className="fv-altin pj-bugun"><MoneyPanel p={p} full /><Card light="emek" name="Emek kime gidiyor?" side={<Big>{money(sum(rows, (r) => r.v))}</Big>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) minmax(3rem,30%) 4.5rem" }}>{few.map((r) => <li key={r.p}><button type="button" onClick={() => openPerson(r.p)}><Who id={r.p} s={32} link={false} sub={false} /><Fill v={r.v / top} tone={yarn(p.id)} /><em>{money(r.v)}</em></button></li>)}</ul>{more}</div><footer className="fv-foot"><span>Satın alma</span><b>{money(sum(b.buys, (x) => x.v))}</b></footer></Card></div>
}
