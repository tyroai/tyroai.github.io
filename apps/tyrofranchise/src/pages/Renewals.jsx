// Yenileme: Takvim hangi gün ne dolduğunu, Liste kimi arayacağını, Pano işin nerede kaldığını gösterir.
import { useMemo } from "react"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import { Button, day, dayLong, go, Lens, money, moneyFull, num, Select, toast, usePhone, useRoute, weekday } from "@tyro/ui"
import { assign, dateOf, extend, GRACE, HORIZON, kept, letGo, remind, renew, renewals, rescued, riskWhy, RISK_DAYS, setQuery, TODAY, useSel } from "@/state/index.js"
import { PEOPLE } from "@tyro/world/people.js"
import { Bar, Card, Cust, finder, Key, None, Page, PRODUCT_PICK, REGION_PICK, State, Table, useDealerPick, useLook, useSift } from "@/look/parts.jsx"
import { Lanes, Only, PickBar, pickColumn, Risk, Strip, usePicks } from "@/look/desk.jsx"
import { dueText } from "@/look/tables.jsx"
import { Tile } from "@/look/marks.jsx"
import { renewalsXlsx } from "@/export/renewals.js"
import "./Renewals.css"

const LOOKS = [{ id: "takvim", label: "Takvim" }, { id: "liste", label: "Liste" }, { id: "pano", label: "Pano" }]
/** Kuyruğun dilimleri: özet şeridi, liste ve bağlantılar aynı adları kullanır */
const PARTS = { gecikti: (r) => r.due < 0 && r.due >= -GRACE, hafta: (r) => r.due >= 0 && r.due <= 7, ay: (r) => r.due >= -GRACE && r.due <= RISK_DAYS, hatirlatildi: (r) => r.reminded > 0 && r.due >= -GRACE, kacti: (r) => r.due < -GRACE }
const sumOf = (xs, f = (r) => r.amount) => xs.reduce((s, r) => s + f(r), 0), danger = (r) => r.amount * r.risk
const did = (text, undo) => toast(text, { undo })
const why = (r) => `${r.why.filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => x.label).join(", ")}`
const tell = (rs) => did(rs.length > 1 ? `${num(rs.length)} müşteriye hatırlatıldı` : `${rs[0].biz}: hatırlatıldı`, remind(rs)), close = (rs) => did(rs.length > 1 ? `${num(rs.length)} abonelik yenilendi` : `${rs[0].biz} yenilendi`, renew(rs)), wait = (rs) => did(`${num(rs.length)} aboneliğe 7 gün süre`, extend(rs))

export function Renewals() {
  const sift = useSift(), phone = usePhone(), { query } = useRoute("genel"), [look, setLook] = useLook("yenileme", LOOKS), all = useSel(renewals, useMemo(() => ({ from: -60, to: HORIZON }), [])), paid = useSel(kept, -60, HORIZON), saved = useSel(rescued), ok = finder(sift.q)
  const fits = (r) => (!sift.bolge || r.region === sift.bolge) && (!sift.bayi || r.dealer === sift.bayi) && (!sift.urun || r.pkg === sift.urun) && (!sift.plan || r.plan === sift.plan) && ok(r.biz, r.dealerName, r.pkgName, r.type)
  const only = query.sec && query.sec.includes(".") ? new Set(query.sec.split(".")) : null, rows = useMemo(() => all.filter((r) => fits(r) && (!only || only.has(r.s.toString(36)))), [all, sift.bolge, sift.bayi, sift.urun, sift.plan, sift.q, query.sec]), done = useMemo(() => paid.filter(fits), [paid, sift.bolge, sift.bayi, sift.urun, sift.plan, sift.q]) // eslint-disable-line
  const part = (k) => rows.filter(PARTS[k]), late = part("gecikti"), week = part("hafta"), month = part("ay"), told = part("hatirlatildi"), lost = part("kacti"), pick = (k) => () => sift.set({ durum: sift.durum === k ? null : k }), list = sift.durum && PARTS[sift.durum] ? part(sift.durum) : rows.filter((r) => r.due >= -GRACE), View = { takvim: Calendar, liste: List, pano: Board }[look]
  const one = query.sec && !only ? all.find((r) => r.id === query.sec) : null
  return (
    <Page name="Yenileme" sub={`${RISK_DAYS} günde ${num(month.length)} abonelik, ${money(sumOf(month, danger))} riskte`} looks={LOOKS} look={look} onLook={(l) => setLook(l, { gun: null, sec: null })}
      acts={<Button icon={FileExportIcon} tip={phone ? "Dışa aktar" : undefined} aria-label="Dışa aktar" onClick={() => renewalsXlsx(list)}>{phone ? null : "Dışa aktar"}</Button>}
      bar={<><Bar sift={sift} find="Müşteri, bayi, ürün ara" picks={[REGION_PICK, useDealerPick(), PRODUCT_PICK, { key: "plan", label: "Dönem", all: "Yıllık ve aylık", options: ["Yıllık", "Aylık"] }]}>{only && <Only onClear={() => setQuery({ sec: null })}>Seçilen {num(only.size)} yenileme</Only>}</Bar>
        <Strip items={[
          { id: "gecikti", name: "Gecikti", v: num(late.length), note: money(sumOf(late)), tone: late.length ? "kotu" : undefined, on: sift.durum === "gecikti", onClick: pick("gecikti"), tip: `Hoşgörü ${GRACE} gün` },
          { id: "hafta", name: "Bu hafta doluyor", v: num(week.length), note: money(sumOf(week)), on: sift.durum === "hafta", onClick: pick("hafta") },
          { id: "ay", name: "30 gün içinde", v: num(month.length), note: money(sumOf(month)), on: sift.durum === "ay", onClick: pick("ay"), tip: "Gecikenler dahil" },
          { id: "hatirlatildi", name: "Hatırlatıldı", v: num(told.length), note: told.length ? money(sumOf(told)) : "henüz yok", on: sift.durum === "hatirlatildi", onClick: pick("hatirlatildi") },
          { id: "kurtarilan", name: "Kurtarılan, 30 gün", v: money(saved.amount), note: `${num(saved.n)} abonelik`, tone: "iyi", tip: "Vadesi geçtikten sonra yenilenenler" },
          { id: "kacti", name: "Kaçtı, 60 gün", v: num(lost.length), note: money(sumOf(lost)), on: sift.durum === "kacti", onClick: pick("kacti") },
        ]} /></>}>
      <View {...{ rows: sift.durum ? list : rows, list, done, sift, query, lost }} />
      {one && <Detail r={one} />}
    </Page>
  )
}

// ── Takvim ──
const START = -((TODAY.getDay() + 6) % 7) - 14, WEEKS = 8, DAYS = Array.from({ length: WEEKS * 7 }, (_, i) => START + i)
function Calendar({ rows, done, query }) {
  const by = useMemo(() => { const m = new Map(DAYS.map((d) => [d, { d, open: 0, lost: 0, paid: 0, risk: 0, items: [], kept: [] }])); for (const r of rows) { const x = m.get(r.due); if (x) { x.items.push(r); x[r.due < -GRACE ? "lost" : "open"] += r.amount; x.risk += danger(r) } } for (const k of done) { const x = m.get(k.due); if (x) { x.kept.push(k); x.paid += k.amount } } return m }, [rows, done])
  const top = Math.max(1, ...[...by.values()].map((x) => x.open + x.lost + x.paid)), on = query.gun != null && by.has(+query.gun) ? +query.gun : DAYS.find((d) => d >= 0 && by.get(d).items.length) ?? 0, x = by.get(on)
  return (
    <div className="fw-iki" style={{ "--yan": "24rem" }}>
      <Card light="takvim" name={`${day(dateOf(START))} ile ${day(dateOf(START + DAYS.length - 1))} arası`} side={<Key items={[["Yenilendi", "kutu", "var(--fv-pos)"], ["Bekliyor", "kutu", "var(--fv-bar)"], ["Gecikti", "kutu", "var(--fv-warn)"], ["Kaçtı", "kutu", "var(--fv-rest)"]]} />}>
        <div className="yn-takvim" role="grid" aria-label="Yenileme takvimi" style={{ "--h": WEEKS }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className="yn-gunadi">{weekday(dateOf(START + i))}</span>)}
          {DAYS.map((d) => { const c = by.get(d), date = dateOf(d), sum = c.open + c.lost + c.paid, n = c.items.length + c.kept.length; return (
            <button key={d} type="button" role="gridcell" className="yn-gun" aria-pressed={d === on} data-bugun={d === 0 || undefined} data-gecmis={d < 0 || undefined} data-tatil={date.getDay() % 6 === 0 || undefined} disabled={!n} onClick={() => setQuery({ gun: d })} data-tip={n ? `${dayLong(date)}: ${num(c.items.length)} bekliyor, ${num(c.kept.length)} yenilendi` : undefined}>
              <span><b>{d === 0 ? "Bugün" : date.getDate() === 1 || d === START ? day(date) : date.getDate()}</b>{n > 0 && <small>{num(n)}</small>}</span>
              {n > 0 && <><em>{money(sum)}</em><i style={{ width: `${Math.max(0.08, Math.sqrt(sum / top)) * 100}%` }}>{[["var(--fv-pos)", c.paid], [d < 0 ? "var(--fv-warn)" : "var(--fv-bar)", c.open], ["var(--fv-rest)", c.lost]].map(([t, v]) => v > 0 && <u key={t} style={{ flex: v, background: t }} />)}</i></>}
            </button>) })}
        </div>
      </Card>
      <Card light="gun" name={on === 0 ? "Bugün" : `${dayLong(dateOf(on))}, ${weekday(dateOf(on), true)}`} side={x.items.some((r) => !r.reminded && r.due >= -GRACE) && <Button size="sm" kind="ink" onClick={() => tell(x.items.filter((r) => !r.reminded && r.due >= -GRACE))}>Hepsine hatırlat</Button>}>
        <div className="ag-uc yn-uc"><div><label>Bekleyen</label><strong>{num(x.items.length)}</strong></div><div><label>Tutar</label><strong>{money(x.open + x.lost)}</strong></div><div><label>Riskte</label><strong>{money(x.risk)}</strong></div></div>
        <div className="fw-govde">{x.items.length ? <ul className="yn-sira">{[...x.items].sort((a, b) => danger(b) - danger(a)).map((r) => <Row key={r.id} r={r} />)}</ul> : <p className="fw-bos">Bu günün bütün yenilemeleri tamam</p>}
          {x.kept.length > 0 && <><h4 className="ag-h">Yenilendi, {num(x.kept.length)} abonelik, {money(x.paid)}</h4><ul className="yn-sira" data-tamam>{x.kept.slice(0, 20).map((k) => <li key={k.id}><Cust c={{ id: k.cust, name: k.biz }} s={28} sub={`${k.pkgName}, ${k.dealerName}`} link /><em>{moneyFull(k.amount)}</em></li>)}</ul></>}</div>
      </Card>
    </div>
  )
}
const Row = ({ r }) => <li><button type="button" className="yn-ac" onClick={() => setQuery({ sec: r.id })}><Cust c={{ id: r.cust, name: r.biz, big: r.big }} s={32} sub={`${r.pkgName}, ${r.dealerName}`} /></button><em>{moneyFull(r.amount)}<Risk v={r.risk} tip={why(r)} /></em><Button size="sm" kind={r.reminded ? "ghost" : "soft"} disabled={r.due < -GRACE} onClick={() => tell([r])}>{r.reminded ? "Hatırlatıldı" : "Hatırlat"}</Button></li>

// ── Liste ──
const STATE = (r) => (r.due < -GRACE ? ["", "Kaçtı"] : r.due < 0 ? ["kotu", "Gecikti"] : r.reminded ? ["yeni", "Hatırlatıldı"] : r.due <= 7 ? ["uyari", "Bu hafta"] : ["", "Sırada"])
function List({ list, sift, query }) {
  const [on, picks] = usePicks(list), end = () => picks.clear()
  const columns = [
    pickColumn(picks, { name: (r) => r.biz }),
    { key: "biz", title: "Müşteri", width: "27%", render: (r) => <Cust c={{ id: r.cust, name: r.biz, big: r.big }} s={32} sub={r.dealerName} /> },
    { key: "pkgName", title: "Ürün", width: "13%", render: (r) => <span className="fw-kim"><Tile i={r.pkgNo} s={26} /><span>{r.pkgName}<small>{r.plan}</small></span></span> },
    { key: "due", title: "Vade", width: "12%", render: (r) => <span className="yn-vade" data-t={r.due < 0 ? "kotu" : r.due <= 7 ? "uyari" : undefined}><b>{dueText(r.due)}</b><small>{day(r.date)}</small></span> },
    { key: "amount", title: "Tutar", right: true, width: "10%", tip: "KDV hariç", render: (r) => <b>{moneyFull(r.amount)}</b>, total: (xs) => money(sumOf(xs)) },
    { key: "risk", title: "Kaçma riski", width: "13%", render: (r) => <Risk v={r.risk} tip={why(r)} /> },
    { key: "danger", title: "Riskteki", right: true, width: "9%", tip: "Tutar ile riskin çarpımı", get: danger, render: (r) => money(danger(r)), total: (xs) => money(sumOf(xs, danger)) },
    { key: "state", title: "Durum", width: "12%", get: (r) => STATE(r)[1], render: (r) => <State t={STATE(r)[0]}>{STATE(r)[1]}</State> },
  ]
  if (!list.length) return <Card><None onClear={() => { sift.clear(); setQuery({ sec: null }) }} /></Card>
  return (
    <Card light="liste"><Table label="Yenilemeler" min={58} rows={list} columns={columns} sortBy={["due", 1]} picked={query.sec} onPick={(r) => setQuery({ sec: r.id })} />
      <PickBar n={on.length} text={money(sumOf(on))} onClear={end}><button type="button" onClick={() => { tell(on); end() }}>Hatırlat</button><button type="button" onClick={() => { wait(on); end() }}>7 gün ver</button><button type="button" onClick={() => { close(on); end() }}>Yenilendi</button><button type="button" onClick={() => renewalsXlsx(on, "secilen-yenilemeler")}>Excel</button></PickBar>
      <footer className="fv-foot"><span>{num(list.length)} yenileme, {money(sumOf(list))}</span><span>Satıra basınca riskin nedeni ve işler açılır</span></footer>
    </Card>
  )
}

// ── Pano ──
function Board({ rows, done, lost }) {
  const open = rows.filter((r) => r.due >= -GRACE && r.due <= RISK_DAYS), hot = (xs) => [...xs].sort((a, b) => danger(b) - danger(a)), fresh = done.filter((k) => k.paid > -7).sort((a, b) => b.paid - a.paid || b.amount - a.amount), lanes = [
    { id: "sirada", name: "Aranacak", tone: "var(--fv-warn)", items: hot(open.filter((r) => !r.reminded)) }, { id: "soylendi", name: "Hatırlatıldı", tone: "var(--fr-new)", items: hot(open.filter((r) => r.reminded)) },
    { id: "tamam", name: "Yenilendi, son 7 gün", tone: "var(--fv-pos)", items: fresh }, { id: "kacti", name: "Kaçtı", tone: "var(--fv-rest)", items: hot(lost) },
  ].map((l) => ({ ...l, note: l.items.length ? money(sumOf(l.items)) : "" }))
  const drop = (r, l) => (l.id === "soylendi" ? tell([r]) : l.id === "tamam" ? close([r]) : did(`${r.biz} kayıp sayıldı`, letGo(r)))
  return <Lanes label="Yenileme panosu" lanes={lanes} can={(r, l) => !r.no && l.id !== "sirada" && !(l.id === "kacti" && r.due < -GRACE)} onDrop={drop} empty="Buraya sürükleyebilirsin" card={(r, l) => (
    <button type="button" onClick={() => (l.id === "tamam" ? go(`musteriler/${r.cust}`) : setQuery({ sec: r.id }))}>
      <Cust c={{ id: r.cust, name: r.biz, big: r.big }} s={30} sub={`${r.pkgName}, ${r.dealerName}`} />
      <span className="fw-satir"><b>{moneyFull(r.amount)}</b>{l.id === "tamam" ? <State t="iyi">{r.paid === 0 ? "bugün" : `${-r.paid} gün önce`}</State> : l.id === "kacti" ? <span>{dueText(r.due)}</span> : <State t={r.due < 0 ? "kotu" : r.due <= 7 ? "uyari" : ""}>{dueText(r.due)}</State>}</span>
      {(l.id === "sirada" || l.id === "soylendi") && <span className="fw-satir"><span>{r.why.filter((x) => x.v > 0).sort((a, b) => b.v - a.v)[0]?.label}</span><Risk v={r.risk} /></span>}
    </button>)} />
}

// ── Tek yenileme: riskin nedeni ve yapılacak iş ──
const TEAM = PEOPLE.filter((p) => /satış|müşteri|bayi/i.test(p.title ?? p.role ?? "")).slice(0, 8)
function Detail({ r }) {
  const w = riskWhy(r), top = Math.max(...r.why.map((x) => Math.abs(x.v)), 0.01), lost = r.due < -GRACE, shut = () => setQuery({ sec: null })
  return (
    <Lens open id={r.id} title={r.biz} sub={`${r.pkgName}, ${r.plan.toLocaleLowerCase("tr")}, ${r.terms}. dönem`} mark={<Tile i={r.pkgNo} s={40} />} onClose={shut} width="26rem" actions={<Button size="sm" kind="ghost" onClick={() => go(`musteriler/${r.cust}`)}>Müşteri</Button>}
      foot={<><Button kind="ink" onClick={() => { close([r]); shut() }}>{lost ? "Geri kazanıldı" : "Yenilendi"}</Button>{!lost && <><Button onClick={() => tell([r])}>{r.reminded ? "Yeniden hatırlat" : "Hatırlat"}</Button><Button onClick={() => wait([r])}>7 gün ver</Button></>}<span className="ty-gap" />{!lost && <Button kind="ghost" onClick={() => { did(`${r.biz} kayıp sayıldı`, letGo(r)); shut() }}>Kaçtı</Button>}</>}>
      <div className="fw-olcu" style={{ "--n": 3 }}><div><label>Tutar</label><strong>{moneyFull(r.amount)}</strong><p>KDV hariç</p></div><div><label>Vade</label><strong>{dueText(r.due)}</strong><p>{dayLong(r.date)}</p></div><div><label>Riskteki</label><strong>{money(danger(r))}</strong><p>%{Math.round(r.risk * 100)} olasılık</p></div></div>
      <h4 className="ag-h yn-bas">Neden kaçabilir?</h4>
      <ul className="yn-neden">{r.why.map((x) => <li key={x.label}><span>{x.label}</span><i data-iyi={x.v < 0 || undefined}><u style={{ width: `${(Math.abs(x.v) / top) * 100}%` }} /></i><b>{x.v < 0 ? "−" : "+"}%{Math.round(Math.abs(x.v) * 100)}</b></li>)}<li data-toplam><span>Kaçma olasılığı</span><span /><b>{w.rows[w.rows.length - 1].text}</b></li></ul>
      <h4 className="ag-h yn-bas">Kim ilgilensin?</h4>
      {TEAM.length > 0 && <div className="yn-kim"><Select label="Sorumlu" value={r.owner?.id ?? null} all={`${r.dealerName} bayisi`} options={TEAM.map((p) => ({ id: p.id, label: p.name }))} onChange={(v) => did(v ? "Sorumlu seçildi" : "Bayiye bırakıldı", assign(r, v ?? undefined))} /></div>}
      <dl className="fw-dl yn-dl"><dt>Bayi</dt><dd><button type="button" className="fw-git" onClick={() => go(`bayiler/${r.dealer}`)}>{r.dealerName}</button></dd><dt>Sektör</dt><dd>{r.type}</dd><dt>Cihaz</dt><dd>{r.silent > 30 ? `${r.silent} gündür sessiz` : "çalışıyor"}</dd><dt>Hatırlatma</dt><dd>{r.reminded ? `${r.reminded} kez` : "yok"}</dd></dl>
    </Lens>
  )
}
