// Tahsilat: Liste her ödemeyi bulur, Aylar gidişi ve ayın içini gösterir, Gün gün hangi günlerin güçlü olduğunu.
import { useMemo, useState } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, day, dayLong, go, Lens, month, money, moneyFull, num, pct, useRoute, useSize, weekday } from "@tyro/ui"
import { BILLS, daily, dateOf, flow, monthDate, monthFrom, monthKey, NOW, PACKAGES, PAY_STATES, payments, payRow, setQuery, useSel } from "@/state/index.js"
import { slipPng } from "@/export/slip.js"
import { PrintSlip } from "@/export/Print.jsx"
import { Bar, Card, Cust, Export, Key, More, None, Page, Prod, PRODUCT_PICK, REGION_PICK, State, Table, Up, useDealerPick, useLook, useSift } from "@/look/parts.jsx"
import { Only, Strip } from "@/look/desk.jsx"
import { Bar as Fill, Columns } from "@/look/charts.jsx"
import { PAY_EXPORT, payColumns } from "@/look/tables.jsx"
import { Tile } from "@/look/marks.jsx"
import { monthCard, TIP } from "./Overview.jsx"
import "./Payments.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "aylar", label: "Aylar" }, { id: "gunler", label: "Gün gün" }], long = (m) => monthDate(m).toLocaleDateString("tr", { month: "long", year: "numeric" })
const MONTHS = { key: "ay", label: "Ay", all: "Bütün aylar", options: Array.from({ length: NOW + 1 }, (_, i) => ({ id: monthKey(NOW - i), label: long(NOW - i) })) }, KINDS = { key: "tur", label: "İşlem", all: "Bütün işlemler", options: ["İlk satış", "Yenileme"] }, BILL = { key: "fatura", label: "Fatura", all: "Her fatura", options: Object.entries(BILLS).map(([id, b]) => ({ id, label: b.label })) }, STATES = { key: "durum", label: "Ödeme", all: "Her ödeme", options: Object.entries(PAY_STATES).map(([id, b]) => ({ id, label: b.label })) }

export function Payments() {
  const sift = useSift(), { query } = useRoute("genel"), [look, setLook] = useLook("tahsilat", LOOKS), dealers = useDealerPick(), pkg = PACKAGES.findIndex((p) => p.id === sift.urun), gun = query.gun != null && look === "liste" ? +query.gun : undefined
  const ids = useSel(payments, useMemo(() => ({ q: sift.q, month: look === "liste" ? sift.ay : undefined, dealer: sift.bayi, pkg: sift.urun, kind: sift.tur, state: sift.durum, bill: sift.fatura, day: gun }), [sift.q, sift.ay, sift.bayi, sift.urun, sift.tur, sift.durum, sift.fatura, gun, look])), rows = useMemo(() => ids.map(payRow), [ids])
  const only = useMemo(() => ({ ...(sift.bayi && { dealer: sift.bayi }), ...(pkg >= 0 && { pkg }), ...(sift.bolge && { region: sift.bolge }) }), [sift.bayi, pkg, sift.bolge]), View = { liste: List, aylar: Months, gunler: Days }[look]
  return (
    <Page name="Tahsilat" sub={look === "liste" ? `${num(rows.length)} ödeme${sift.ay ? `, ${long(monthFrom(sift.ay))}` : ""}` : "KDV hariç"} looks={LOOKS} look={look} onLook={(l) => setLook(l, { sec: null, gun: null })} acts={look === "liste" && <Export file="Tahsilat" rows={rows} columns={PAY_EXPORT} />}
      bar={<Bar sift={sift} find={look === "liste" && "Müşteri, bayi, kod ya da belge no"} picks={look === "liste" ? [MONTHS, dealers, PRODUCT_PICK, KINDS, STATES, BILL] : [REGION_PICK, dealers, PRODUCT_PICK]}>{gun != null && <Only onClear={() => setQuery({ gun: null })}>{dayLong(dateOf(gun))}</Only>}</Bar>}>
      <View {...{ rows, sift, query, only }} />
      {query.sec && <Slip no={+query.sec} />}
    </Page>
  )
}
function List({ rows, sift, query }) {
  const t = useMemo(() => { const z = { n: 0, gross: 0, net: 0, renew: 0, back: 0, backN: 0, bill: 0, billV: 0, wait: 0, waitV: 0 }; for (const r of rows) { if (r.state === "iade") { z.back += r.gross; z.backN++ } else { z.n++; z.gross += r.gross; z.net += r.net; if (r.kind === "Yenileme") z.renew += r.gross } if (r.bill === "kesilmedi") { z.bill++; z.billV += r.gross } if (r.state === "isleniyor") { z.wait++; z.waitV += r.gross } } return z }, [rows])
  const flip = (k, v) => () => sift.set({ [k]: sift[k] === v ? null : v })
  return (
    <div className="th-liste">
      <Strip items={[{ id: "t", name: "Tahsil edilen", v: money(t.gross), note: `KDV hariç ${money(t.net)}` }, { id: "n", name: "Ödeme", v: num(t.n), note: t.n ? `ortalama ${money(t.gross / t.n)}` : null }, { id: "y", name: "Yenilemeden gelen", v: pct(t.gross ? t.renew / t.gross : 0), note: money(t.renew) }, { id: "i", name: "İşleniyor", v: num(t.wait), note: money(t.waitV), on: sift.durum === "isleniyor", onClick: flip("durum", "isleniyor") }, { id: "b", name: "İade", v: num(t.backN), note: money(t.back), tone: t.backN ? "kotu" : undefined, on: sift.durum === "iade", onClick: flip("durum", "iade") }, { id: "f", name: "Faturası kesilmedi", v: num(t.bill), note: money(t.billV), tone: t.bill ? "uyari" : undefined, on: sift.fatura === "kesilmedi", onClick: flip("fatura", "kesilmedi") }]} />
      <Card light="tahsilat-liste">{rows.length ? <Table dense label="Tahsilat" min={54} rows={rows} id={(r) => r.no} columns={payColumns()} picked={+query.sec} onPick={(r) => setQuery({ sec: r.no })} /> : <None onClear={sift.clear} />}<footer className="fv-foot"><span>{num(rows.length)} satır</span><span>Satıra basınca fişi açılır</span></footer></Card>
    </div>
  )
}

// ── Aylar ──
function Months({ sift, only }) {
  const fl = useSel(flow, only), at = sift.ay ? monthFrom(sift.ay) : TIP, x = fl[at], was = at >= 12 ? fl[at - 12].rev : null, list = useMemo(() => fl.map((f, m) => ({ id: f.key, m, first: f.first, renew: f.renew, back: f.back, rev: f.rev, was: m >= 12 ? fl[m - 12].rev : null, up: m >= 12 && fl[m - 12].rev ? f.rev / fl[m - 12].rev - 1 : null })).reverse(), [fl]), pick = (m) => setQuery({ ay: monthKey(m) })
  const ids = useSel(payments, useMemo(() => ({ month: monthKey(at), dealer: sift.bayi, pkg: sift.urun }), [at, sift.bayi, sift.urun])), rows = useMemo(() => ids.map(payRow).filter((r) => r.state !== "iade"), [ids]), by = (k, f) => { const m = new Map(); for (const r of rows) { const y = m.get(r[k]) ?? m.set(r[k], { k: r[k], v: 0, n: 0, r }).get(r[k]); y.v += r.net; y.n++ } return [...m.values()].sort((a, b) => b.v - a.v).slice(0, f) }, prods = by("pkgNo", 6), shops = by("dealerName", 6), ways = by("way", 3), total = rows.reduce((s, r) => s + r.net, 0) || 1, top = (xs) => xs[0]?.v || 1
  const columns = [
    { key: "m", title: "Ay", width: "20%", render: (r) => <b>{long(r.m)}</b> }, { key: "first", title: "İlk satış", right: true, width: "15%", render: (r) => money(r.first) }, { key: "renew", title: "Yenileme", right: true, width: "15%", render: (r) => money(r.renew) }, { key: "back", title: "İade", right: true, width: "12%", render: (r) => (r.back ? `−${money(r.back)}` : "–") },
    { key: "rev", title: "Toplam", right: true, width: "15%", render: (r) => <b>{money(r.rev)}</b> }, { key: "up", title: "Geçen yıla göre", right: true, width: "18%", render: (r) => (r.m === NOW ? <State t="yeni">Sürüyor</State> : r.up == null ? <span className="ty-3">–</span> : <Up v={r.up} />) },
  ]
  return (
    <div className="fr-iki" style={{ "--yan": "22.5rem" }}>
      <div className="fr-yig" style={{ "--r": "minmax(0, 1.05fr) minmax(0, 1fr)" }}>
        <Card name="Aylık tahsilat" light="tahsilat-ay" side={<Key items={[["Yenileme", "kutu", "var(--fr-renew)"], ["İlk satış", "kutu", "var(--fr-first)"], ["Geçen yıl", "centik", "var(--fv-past)"]]} />}><Columns months={fl.slice(NOW - 17).map((f, i) => ({ m: NOW - 17 + i, parts: [f.renew, f.first], was: NOW - 17 + i >= 12 ? fl[NOW - 29 + i].renew + fl[NOW - 29 + i].first : null }))} tones={["var(--fr-renew)", "var(--fr-first)"]} on={at} onPick={pick} half card={monthCard()} label="Aylık tahsilat" /></Card>
        <Card><Table dense label="Aylar" min={42} rows={list} columns={columns} picked={monthKey(at)} onPick={(r) => pick(r.m)} /></Card>
      </div>
      <Card light="ay-kart" name={long(at)} side={<Button size="sm" onClick={() => go("tahsilat", { gorunum: "liste", ay: monthKey(at), bayi: sift.bayi, urun: sift.urun })}>Ödemeleri aç</Button>}>
        <div className="ag-uc th-uc"><div><label>Toplam</label><strong>{money(x.rev)}</strong></div><div><label>Geçen yıla göre</label><strong>{was && at < NOW ? <Up v={x.rev / was - 1} /> : at === NOW ? <small>ay sürüyor</small> : "–"}</strong></div><div><label>Ödeme</label><strong>{num(rows.length)}</strong></div></div>
        <div className="fr-govde">
          <h4 className="ag-h">Ürüne göre</h4><ul className="fr-sira" style={{ "--k": "minmax(0,1fr) minmax(3rem,38%) 4.25rem" }}>{prods.map((r) => <li key={r.k}><button type="button" onClick={() => go(`urunler/${PACKAGES[r.k].id}`)}><Prod i={r.k} s={26} sub={null} /><Fill v={r.v / top(prods)} tone={PACKAGES[r.k].tone} /><em>{money(r.v)}</em></button></li>)}</ul>
          {!sift.bayi && <><h4 className="ag-h">En çok tahsilat yapan bayiler</h4><ul className="fr-sira" style={{ "--k": "minmax(0,1fr) minmax(3rem,38%) 4.25rem" }}>{shops.map((r) => <li key={r.k}><button type="button" onClick={() => go(`bayiler/${r.r.dealer}`)}><span>{r.k}</span><Fill v={r.v / top(shops)} /><em>{money(r.v)}</em></button></li>)}</ul></>}
          <h4 className="ag-h">Ödeme yolu</h4><ul className="fr-sira" style={{ "--k": "minmax(0,1fr) minmax(3rem,38%) 4.25rem" }}>{ways.map((r) => <li key={r.k}><div><span>{r.k}</span><Fill v={r.v / total} tone="var(--ty-ink-3)" /><em>{pct(r.v / total)}</em></div></li>)}</ul>
        </div>
      </Card>
    </div>
  )
}

// ── Gün gün: 53 haftanın her günü bir kare ──
const BACK = 371, HEAT = (k) => (k <= 0 ? "var(--fr-m0)" : `var(--fr-m${1 + Math.min(4, Math.floor(Math.sqrt(k) * 4.999))})`)
function Days({ only, query, sift }) {
  const map = useSel(daily, BACK, only), [box, { w }] = useSize(), [hot, setHot] = useState(null), off = (dateOf(0).getDay() + 6) % 7, weeks = 53, first = -(weeks - 1) * 7 - off, top = useMemo(() => { const v = [...map.values()].map((x) => x.v).sort((a, b) => a - b); return v[Math.floor(v.length * 0.97)] || 1 }, [map])
  const on = query.gun != null ? +query.gun : [...map.keys()].filter((d) => d <= 0).sort((a, b) => b - a)[0] ?? 0, L = 38, T = 22, s = w ? Math.max(9, (w - L) / weeks) : 0, cells = useMemo(() => Array.from({ length: weeks * 7 }, (_, i) => first + i).filter((d) => d <= 0 && d > -BACK), [first])
  const names = useMemo(() => { const out = []; let was = -1; for (let k = 0; k < weeks; k++) { const d = dateOf(first + k * 7); if (d.getMonth() !== was) { out.push([k, month(d)]); was = d.getMonth() } } return out.filter((x, i) => !out[i + 1] || out[i + 1][0] - x[0] > 1) }, [first])
  const ids = useSel(payments, useMemo(() => ({ day: on, dealer: sift.bayi, pkg: sift.urun }), [on, sift.bayi, sift.urun])), rows = useMemo(() => ids.map(payRow), [ids]), x = map.get(on) ?? { v: 0, n: 0 }, week = useMemo(() => { const t = Array.from({ length: 7 }, () => ({ v: 0, n: new Set() })); for (const d of cells) { const i = (dateOf(d).getDay() + 6) % 7; t[i].v += map.get(d)?.v ?? 0; t[i].n.add(d) } return t.map((y, i) => ({ i, v: y.v / Math.max(1, y.n.size) })) }, [cells, map]), high = Math.max(...week.map((y) => y.v), 1), best = useMemo(() => [...map].sort((a, b) => b[1].v - a[1].v).slice(0, 8), [map])
  return (
    <div className="fr-iki" style={{ "--yan": "22.5rem" }}>
      <div className="fr-yig" style={{ "--r": "auto minmax(0, 1fr)" }}>
        <Card name="Son bir yıl, gün gün" light="tahsilat-gun" side={<span className="th-lej">az{[1, 2, 3, 4, 5].map((i) => <i key={i} style={{ background: `var(--fr-m${i})` }} />)}çok</span>}>
          <div ref={box} className="th-gunler" style={{ height: T + s * 7 || 110 }} onMouseLeave={() => setHot(null)}>{s > 0 && <svg width={L + weeks * s} height={T + s * 7} role="group" aria-label="Günlük tahsilat">
            {names.map(([k, t]) => <text key={k} x={L + k * s} y={12} className="fv-eks">{t}</text>)}{[0, 2, 4, 6].map((i) => <text key={i} x={0} y={T + i * s + s * 0.7} className="fv-eks">{weekday(dateOf(first + i))}</text>)}
            {cells.map((d) => { const k = Math.floor((d - first) / 7), i = (d - first) % 7, v = map.get(d)?.v ?? 0; return <rect key={d} x={L + k * s + 1} y={T + i * s + 1} width={s - 2.5} height={s - 2.5} rx={Math.min(5, s * 0.22)} fill={HEAT(v / top)} stroke={d === on ? "var(--ty-ink)" : d === hot ? "var(--ty-ink-3)" : "none"} strokeWidth="1.800" onMouseEnter={() => setHot(d)} onClick={() => setQuery({ gun: d })} data-tip={`${dayLong(dateOf(d))}: ${v ? `${money(v)}, ${num(map.get(d).n)} ödeme` : "ödeme yok"}`} style={{ cursor: "pointer" }} /> })}
          </svg>}</div>
        </Card>
        <div className="th-alt">
          <Card name="Haftanın günleri" side={<span className="ty-3 ty-s">günlük ortalama</span>}><div className="fr-govde"><ul className="fr-sira" style={{ "--k": "5.5rem minmax(0,1fr) 4.5rem" }}>{week.map((y) => <li key={y.i}><div><span>{weekday(dateOf(first + y.i), true)}</span><Fill v={y.v / high} tone={y.v === high ? "var(--fv-cast)" : undefined} /><em>{money(y.v)}</em></div></li>)}</ul></div></Card>
          <Card name="En güçlü günler"><div className="fr-govde"><ul className="fr-sira" style={{ "--k": "minmax(0,1fr) auto auto" }}>{best.map(([d, y], i) => <li key={d}><button type="button" aria-pressed={d === on} onClick={() => setQuery({ gun: d })}><span><i className="fr-no">{i + 1}</i> {dayLong(dateOf(d))}</span><small className="ty-3">{num(y.n)} ödeme</small><em>{money(y.v)}</em></button></li>)}</ul></div></Card>
        </div>
      </div>
      <Card light="gun-kart" name={on === 0 ? "Bugün" : dayLong(dateOf(on))} side={<More onClick={() => go("tahsilat", { gorunum: "liste", gun: on, bayi: sift.bayi, urun: sift.urun })}>Listede aç</More>}>
        <div className="ag-uc th-uc"><div><label>Tahsilat</label><strong>{money(x.v)}</strong></div><div><label>Ödeme</label><strong>{num(x.n)}</strong></div><div><label>{weekday(dateOf(on), true)} ortalaması</label><strong>{money(week[(dateOf(on).getDay() + 6) % 7].v)}</strong></div></div>
        <div className="fr-govde">{rows.length ? <ul className="fr-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{rows.slice(0, 60).map((r) => <li key={r.no}><button type="button" onClick={() => setQuery({ sec: r.no })}><Cust c={{ id: r.cust, name: r.biz, big: / Grubu$/.test(r.biz) }} s={30} sub={`${r.pkgName}, ${r.dealerName}`} /><em>{moneyFull(r.net)}<small>{r.kind}</small></em></button></li>)}</ul> : <p className="fr-bos">Bu gün ödeme yok</p>}</div>
      </Card>
    </div>
  )
}

/** Ödeme fişi ve müşterinin öteki ödemeleri */
function Slip({ no }) {
  const p = payRow(no), ids = useSel(payments, useMemo(() => ({ cust: p?.cust }), [p?.cust])), past = useMemo(() => ids.map(payRow).filter((x) => x.s === p?.s), [ids, p?.s]), [print, setPrint] = useState(false)
  if (!p) return null
  return (
    <Lens open id={no} width="26rem" onClose={() => setQuery({ sec: null })} title={p.biz} sub={`${p.dealerName}, ${p.city}`} mark={<Tile i={p.pkgNo} s={40} />} label={`${p.biz} ödemesi`} actions={<Button size="sm" kind="ghost" onClick={() => go(`musteriler/${p.cust}`)}>Müşteri</Button>}
      foot={<><Button kind="ink" icon={Download04Icon} onClick={() => slipPng(p)}>Fişi indir</Button><span className="ty-gap" /><Button kind="ghost" icon={PrinterIcon} tip="Yazdır" aria-label="Yazdır" onClick={() => setPrint(true)} /></>}>
      <div className="th-fis" data-iade={p.state === "iade" || undefined}>
        <div className="fr-satir"><span>{p.code}</span><span>{dayLong(p.date)}</span></div><strong>{moneyFull(p.gross)}</strong><div className="fr-pulluk"><State t={{ odendi: "iyi", isleniyor: "yeni", iade: "kotu" }[p.state]}>{PAY_STATES[p.state].label}</State><State t={BILLS[p.bill].tone}>Fatura {BILLS[p.bill].label.toLocaleLowerCase("tr")}</State></div>
        <dl className="fr-dl"><dt>{p.pkgName}, {p.plan.toLocaleLowerCase("tr")}</dt><dd>{moneyFull(p.net)}</dd><dt>KDV</dt><dd>{moneyFull(p.vat)}</dd><dt>İşlem</dt><dd>{p.kind}</dd><dt>Ödeme yolu</dt><dd>{p.way}</dd><dt>Belge no</dt><dd>{p.doc}</dd>{p.refund && <><dt>İade</dt><dd>{dayLong(p.refund)}</dd></>}</dl>
      </div>
      {past.length > 1 && <><h4 className="ag-h th-h">Bu aboneliğin {num(past.length)} ödemesi</h4><ul className="fr-sira th-gecmis" style={{ "--k": "4rem minmax(0,1fr) auto" }}>{past.map((x) => <li key={x.no}><button type="button" aria-pressed={x.no === no} onClick={() => setQuery({ sec: x.no })}><span>{day(x.date)}</span><small className="ty-3">{x.date.getFullYear()}, {x.kind.toLocaleLowerCase("tr")}</small><em>{moneyFull(x.gross)}</em></button></li>)}</ul></>}
      {print && <PrintSlip p={p} onDone={() => setPrint(false)} />}
    </Lens>
  )
}
