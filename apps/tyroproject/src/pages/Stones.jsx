// Taşlar: kilometre taşları. Takvim ayları, Liste ayrıntıyı, Bağlar kimin kimi beklediğini gösterir.
import { useMemo } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, Input, iso, month, num, parseIso, pct, useRoute, useSize } from "@tyro/ui"
import { HOME, LAST, MONTHS, PHASES, PROJECT, SOON, TODAY, TODAY_D, actions, dOf, dateAt, openProject, openStone, setQuery, toWorkday, usePlan, when, yarn } from "@/state/index.js"
import { AREA_PICK, Bar, Card, Dot, Export, Key, Lanes, More, None, PROJECT_PICK, Page, Pills, StoneTag, Table, days, finder, hitsOf, useLook } from "@/look/parts.jsx"
import { Day } from "./Overview.jsx"
import { useSift } from "@/state/route.js"
import "./pages.css"

const LOOKS = [{ id: "takvim", label: "Takvim" }, { id: "liste", label: "Liste" }, { id: "baglar", label: "Bağlar" }]
const KIND = [{ id: "bekleyen", label: "Bekleyen", tone: "var(--fv-cast)", ok: (t) => !t.done }, { id: "riskli", label: "Gecikebilir", tone: "var(--fv-neg)", ok: (t) => t.risk }, { id: "kaydi", label: "Ertelenmiş", tone: "var(--fv-warn)", ok: (t) => t.slips > 0 }, { id: "gecti", label: "Tamamlandı", tone: "var(--fv-pos)", ok: (t) => t.done }]

export function Stones() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("taslar", LOOKS)
  const all = useMemo(() => { const ok = finder(sift.q); return D.stones().filter((t) => (!sift.proje || t.pr === sift.proje) && (!sift.konu || PROJECT.get(t.pr).area === sift.konu) && ok(t.name, PROJECT.get(t.pr).name)) }, [D, sift.q, sift.proje, sift.konu])
  const kind = KIND.find((k) => k.id === (sift.durum ?? (look === "liste" ? "bekleyen" : null))), rows = useMemo(() => (kind ? all.filter(kind.ok) : all), [all, kind]), wait = D.stones().filter((t) => !t.done), View = { takvim: Months, liste: List, baglar: Bonds }[look]
  return (
    <Page name="Kilometre taşları" sub={`${num(wait.length)} bekliyor, ${num(D.atRisk().length)} tanesi ${SOON} gün içinde gecikebilir`} className={`pj-taslar is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Kilometre taşları" rows={rows} columns={[{ title: "Kilometre taşı", key: "name", width: 26 }, { title: "Proje", value: (t) => PROJECT.get(t.pr).name, width: 24 }, { title: "Aşama", value: (t) => PHASES[t.k] }, { title: "İlk plan", value: (t) => dateAt(t.first), format: "dd.mm.yyyy" }, { title: "Planlanan", value: (t) => dateAt(t.d), format: "dd.mm.yyyy" }, { title: "Olası gün", value: (t) => dateAt(t.p80), format: "dd.mm.yyyy" }, { title: "Erteleme", key: "slips" }, { title: "Gecikme olasılığı", value: (t) => t.late, format: "0%" }]} />}
      bar={<Bar sift={sift} find="Kilometre taşı ya da proje ara" hits={hitsOf(["tas"])} picks={[PROJECT_PICK, AREA_PICK]}><Pills label="Durum" value={kind?.id} onPick={(v) => sift.set({ durum: v ?? (look === "liste" ? "hepsi" : null) })} items={KIND.map((k) => ({ ...k, n: all.filter(k.ok).length }))} /></Bar>}>
      {rows.length ? <View D={D} rows={rows} /> : <Card><None onClear={sift.clear} /></Card>}
    </Page>
  )
}

// ── Takvim: her kolon bir ay; kart başka aya bırakılınca söz oraya taşınır ──
function Months({ D, rows }) {
  const at = (by) => new Date(TODAY.getFullYear(), TODAY.getMonth() + by, 1), lanes = Array.from({ length: 6 }, (_, i) => { const a = dOf(at(i)), b = dOf(at(i + 1)), items = rows.filter((t) => t.d >= a && t.d < b), risk = items.filter((t) => !t.done && t.late > 0.5).length; return { id: String(i), a, b, name: at(i).toLocaleDateString("tr", { month: "long", ...(at(i).getMonth() === 0 || !i ? { year: "numeric" } : {}) }), tone: i ? "var(--fv-bar)" : "var(--fv-cast)", items, note: risk ? <span data-t="kotu">{num(risk)} tanesi gecikebilir</span> : items.length ? "yolunda" : "" } })
  const drop = (t, l) => { const from = lanes.find((x) => t.d >= x.a && t.d < x.b), d = toWorkday(Math.max(TODAY_D + 1, Math.min(l.b - 3, l.a + (t.d - (from?.a ?? l.a))))); actions.moveStone(t.id, d) }
  return <Lanes label="Aylara göre kilometre taşları" lanes={lanes} onDrop={drop} can={(t) => !t.done} empty="Bu ay boş" card={(t) => <button type="button" onClick={() => openStone(t.id)}>
    <span className="pj-tas-ust"><Day d={t.d} /><span className="pj-iki"><b data-bitti={t.done || undefined}>{t.name}</b><small><i className="pj-benek" style={{ "--yarn": yarn(t.pr) }} />{PROJECT.get(t.pr).name}</small></span></span>
    <span className="fw-satir"><StoneTag t={t} />{!t.done && t.p80 > t.d + 2 && <span data-t="kotu" data-tip={`Olası gün ${when(t.p80)}`}>{days(t.p80 - t.d)}</span>}</span>
  </button>} />
}

// ── Liste ve ayrıntı ──
function List({ D, rows }) {
  const { query } = useRoute(HOME), sel = D.stone(query.sec) ?? rows.find((t) => t.risk) ?? rows.find((t) => !t.done) ?? rows[0]
  return <div className="fw-iki" style={{ "--yan": "21rem" }}>
    <Card light="liste"><Table min={44} rows={rows} label="Kilometre taşları" sortBy={["soz", 1]} onPick={(t) => setQuery({ sec: t.id })} picked={sel.id} columns={[
      { key: "soz", title: "Planlanan", width: "12%", get: (t) => t.d, render: (t) => <b>{when(t.d)}</b> },
      { key: "ad", title: "Kilometre taşı", width: "21%", get: (t) => t.name, render: (t) => <span data-bitti={t.done || undefined}>{t.name}</span> },
      { key: "proje", title: "Proje", width: "24%", get: (t) => PROJECT.get(t.pr).name, render: (t) => <Dot pr={t.pr} /> },
      { key: "olasi", title: "Olası gün", width: "14%", tip: "240 denemenin beşte dördünde bu güne yetişiyor", get: (t) => t.p80, render: (t) => (t.done ? "–" : <span className="pj-tarih">{when(t.p80)}{t.p80 > t.d + 2 && <small data-t="kotu">{days(t.p80 - t.d)}</small>}</span>) },
      { key: "kaydi", title: "Erteleme", width: "13%", get: (t) => t.slips, render: (t) => (t.slips ? `${t.slips} kez` : "–") },
      { key: "durum", title: "Durum", width: "16%", get: (t) => (t.done ? -1 : t.late), render: (t) => <StoneTag t={t} /> },
    ]} /></Card>
    <Stone key={sel.id} D={D} t={sel} />
  </div>
}
/** Bir taşın her şeyi: sözü, olası günü, geçmişi, kimleri beklettiği; söz buradan değişir */
export function Stone({ D, t }) {
  const p = PROJECT.get(t.pr), hit = (d) => D.impact(t.id, d).filter((x) => x.id !== t.id), week = t.done ? [] : hit(toWorkday(t.d + 7)), shut = useRoute(HOME).query.sec, move = (d) => { actions.moveStone(t.id, toWorkday(d)); setQuery({ sec: t.id }) } // tarih değişince seçim bu taşta kalır
  return <Card light={`tas-${t.id}`} name={t.name} side={shut && <Button size="sm" kind="ghost" icon={Cancel01Icon} aria-label="Seçimi bırak" onClick={() => setQuery({ sec: null })} />}>
    <div className="fw-govde pj-tasbilgi">
      <p className="fw-satir"><Dot pr={t.pr} /><StoneTag t={t} /></p>
      <div className="pj-uc"><span><small>Planlanan</small><b>{when(t.d)}</b></span><span data-t={t.p80 > t.d + 2 ? "kotu" : undefined}><small>{t.done ? "Tamamlandı" : "Olası gün"}</small><b>{when(t.done ? t.d : t.p80)}</b></span><span><small>Gecikme olasılığı</small><b>{t.done ? "–" : pct(t.late)}</b></span></div>
      {!t.done && <div className="pj-soz"><Button icon={ArrowLeft01Icon} tip="Bir hafta öne" aria-label="Bir hafta öne" disabled={t.d - 7 <= TODAY_D} onClick={() => move(t.d - 7)} /><Input type="date" value={iso(dateAt(t.d))} min={iso(TODAY)} onChange={(v) => { const d = v && dOf(parseIso(v)); if (d && d > TODAY_D && d !== t.d) move(d) }} /><Button icon={ArrowRight01Icon} tip="Bir hafta sonraya" aria-label="Bir hafta sonraya" onClick={() => move(t.d + 7)} /></div>}
      {week.length > 0 && <p className="pj-not">Bir hafta ertelersen {num(week.length)} kilometre taşı daha ertelenir: {week.slice(0, 3).map((x) => D.stone(x.id).name).join(", ")}</p>}
      <h4 className="pj-ara">Tarih geçmişi</h4>
      <ol className="pj-iz">{t.trail.map((x, i) => <li key={i} data-son={i === t.trail.length - 1 || undefined}><i /><b>{when(x.d)}</b><span>{i ? x.why ?? "Tarih değişti" : "İlk plan"}{i > 0 && <small>{days(x.d - t.trail[i - 1].d)}</small>}</span></li>)}</ol>
      {t.before.length + t.after.length > 0 && <><h4 className="pj-ara">Bağlı kilometre taşları</h4><ul className="fw-sira" style={{ "--k": "3.25rem minmax(0,1fr) auto" }}>{[...t.before.map((b) => [b, "Bekler"]), ...t.after.map((b) => [b, "Bekletir"])].map(([b, w]) => { const o = D.stone(b.id); return <li key={b.id}><button type="button" onClick={() => setQuery({ sec: b.id })}><small className="ty-3">{w}</small><span className="pj-iki"><b>{o.name}</b><small><i className="pj-benek" style={{ "--yarn": yarn(o.pr) }} />{PROJECT.get(o.pr).name}</small></span><em data-t={b.room < 0 ? "kotu" : undefined}>{b.room < 0 ? `${-b.room} gün çakışıyor` : `${b.room} gün pay`}</em></button></li> })}</ul></>}
    </div>
    <footer className="fv-foot"><span>{PHASES[t.k]} aşaması</span><More onClick={() => openProject(p.id, "tarihler")}>Projeyi aç</More></footer>
  </Card>
}

// ── Bağlar: hangi iş hangisini bekliyor ──
function Bonds({ D, rows }) {
  const [ref, { w, h }] = useSize(), { query } = useRoute(HOME), bonds = D.bonds(), set = new Set(rows.map((t) => t.pr)), ids = new Set(bonds.flatMap((b) => [b.from, b.to])), prs = [...new Set([...ids].map((id) => D.stone(id).pr))].filter((pr) => set.has(pr)).sort((a, b) => D.project(a).end - D.project(b).end), from = -28, to = LAST * 7
  const phone = w < 640, L = phone ? 104 : 212, R = 26, T = 34, x = (d) => L + ((Math.max(from, Math.min(to, d)) - from) / (to - from)) * (w - L - R), row = Math.max(44, (h - T - 12) / prs.length), y = (pr) => T + (prs.indexOf(pr) + 0.5) * row, H = T + prs.length * row + 8
  const on = D.stone(query.sec), lit = (b) => !on || b.from === on.id || b.to === on.id, sel = on && ids.has(on.id) ? on : null
  return <div className="fw-iki" style={{ "--yan": "23rem" }}>
    <Card light="baglar" name="Kim kimi bekliyor?" side={<Key items={[["Payı var", "duz", "var(--fv-bar)"], ["Payı az", "duz", "var(--fv-warn)"], ["Çakışıyor", "duz", "var(--fv-neg)"]]} />}>
      <div ref={ref} className="pj-bag">{w > 0 && <><svg width={w} height={Math.max(h, H)} role="img" aria-label="Projeler arası bağlar">
        {MONTHS.filter((m) => m.w * 7 > from && m.w * 7 < to - 8).map((m, i) => (!phone || i % 2 === 0) && <g key={+m.date}><line x1={x(m.w * 7)} x2={x(m.w * 7)} y1={T - 8} y2={H} className="fv-izgara" /><text x={x(m.w * 7) + 5} y={18} className="fv-eks" data-on={m.date.getMonth() === 0 || undefined}>{m.date.getMonth() === 0 ? m.date.getFullYear() : month(m.date)}</text></g>)}
        <line x1={x(TODAY_D)} x2={x(TODAY_D)} y1={T - 8} y2={H} stroke="var(--ty-ink)" strokeWidth="2" strokeLinecap="round" />
        {prs.map((pr) => { const p = D.project(pr); return <g key={pr}><line x1={x(p.start)} x2={x(p.end)} y1={y(pr)} y2={y(pr)} stroke={yarn(pr)} strokeWidth="9" strokeLinecap="round" opacity=".26" /><line x1={x(p.start)} x2={x(p.start + (p.end - p.start) * p.progress)} y1={y(pr)} y2={y(pr)} stroke={yarn(pr)} strokeWidth="9" strokeLinecap="round" opacity={p.progress > 0.01 ? 0.75 : 0} /></g> })}
        {bonds.filter((b) => set.has(D.stone(b.from).pr) && set.has(D.stone(b.to).pr)).map((b) => { const f = D.stone(b.from), t = D.stone(b.to), a = [x(f.d), y(f.pr)], z = [x(t.d), y(t.pr)], m = Math.max(24, Math.abs(z[0] - a[0]) * 0.5), c = b.room < 0 ? "var(--fv-neg)" : b.room < 7 ? "var(--fv-warn)" : "var(--fv-bar)", s = z[1] > a[1] ? -1 : 1; return <g key={b.from + b.to} opacity={lit(b) ? 1 : 0.14}><path d={`M${a[0]} ${a[1]}C${a[0] + m} ${a[1]} ${z[0] - m} ${z[1]} ${z[0]} ${z[1]}`} fill="none" stroke={c} strokeWidth="2.400" /><path d={`M${z[0] - 13} ${z[1] - 5 + s * 0}L${z[0] - 7} ${z[1]}L${z[0] - 13} ${z[1] + 5}`} fill="none" stroke={c} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></g> })}
      </svg>
      {prs.map((pr) => <button key={pr} type="button" className="pj-bag-ad" style={{ top: y(pr), width: L - 18 }} onClick={() => openProject(pr, "tarihler")}><i className="pj-benek" style={{ "--yarn": yarn(pr) }} /><span>{PROJECT.get(pr).name}</span></button>)}
      {[...ids].map((id) => D.stone(id)).filter((t) => set.has(t.pr)).map((t) => <button key={t.id} type="button" className="pj-bag-tas" aria-pressed={on?.id === t.id} data-t={t.done ? "off" : t.tone} style={{ left: x(t.d), top: y(t.pr) }} onClick={() => setQuery({ sec: on?.id === t.id ? null : t.id })} aria-label={t.name} data-tip={`${t.name}, ${when(t.d)}`} />)}</>}</div>
      <footer className="fv-foot"><span>Ok, bekleyen işe gider. Noktaya bas, yalnız onun bağları kalsın</span><span>{num(bonds.length)} bağ</span></footer>
    </Card>
    {sel ? <Stone key={sel.id} D={D} t={sel} /> : <Card light="dar" name="En dar bağlar"><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{[...bonds].filter((b) => !D.stone(b.to).done).sort((a, b) => a.room - b.room).slice(0, 8).map((b) => { const f = D.stone(b.from), t = D.stone(b.to); return <li key={b.from + b.to}><button type="button" onClick={() => setQuery({ sec: b.to })}><span className="pj-iki"><b>{t.name}</b><small>{f.name} bitmeden başlayamaz</small></span><em data-t={b.room < 0 ? "kotu" : b.room < 7 ? "uyari" : undefined}>{b.room < 0 ? `${-b.room} gün` : `${b.room} gün`}<small>{b.room < 0 ? "çakışıyor" : "pay"}</small></em></button></li> })}</ul></div></Card>}
  </div>
}
