// Doğruluk: Tahta ve liste (her ok bir ürün, merkez gerçek satış), Tahmin ve gerçek (ne dedik, ne oldu) ve Denge (hangisinde eksik, hangisinde fazla).
import { useMemo, useRef, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import DartIcon from "@hugeicons/core-free-icons/DartIcon"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import WeightScaleIcon from "@hugeicons/core-free-icons/WeightScaleIcon"
import { Button, Icon, Orb, Select, day, month, num, pct, sayUndo, toast, useKeys, usePhone, useRoute, useSize } from "@tyro/ui"
import { Pic, PicName } from "../look/Pic.jsx"
import { Bar, Card, Export, KEY, Key, None, Page, Rows, State, Table, axis, bend, marks, useLook, useSift } from "../look/parts.jsx"
import { ALL, applyFix, applyFixes, bestFix, board, clearFix, fixesOf, fmt, lastYear, openProduct, score, store, usePlan, worldOf } from "../state/index.js"
import { Board } from "./Accuracy.Board.jsx"
import { radiusOf, rising } from "./Accuracy.board.js"
import "./Accuracy.css"

const LOOKS = [{ id: "tahta", label: "Tahta ve liste", icon: DartIcon }, { id: "karsi", label: "Tahmin ve gerçek", icon: ChartLineData01Icon }, { id: "denge", label: "Denge", icon: WeightScaleIcon }]
const KIND = [{ id: "duzelt", label: "Düzeltilebilir" }, { id: "fazla", label: "Fazla tahmin" }, { id: "eksik", label: "Eksik tahmin" }]
const lira = fmt("lira"), LEVEL = 0.01, grade = (v) => (v >= 0.945 ? 3 : v >= 0.925 ? 2 : v >= 0.9 ? 1 : 0), side = (v) => (Math.abs(v) < LEVEL ? "dengede" : v > 0 ? "fazla" : "eksik")
/** Yatay yere en yakın düşen itme (ln): dağınıklık sabit, yanlılık değişir */
function pushFor(u, r) {
  const e = 1 - r.isabet, n2 = Math.max(0, e * e - r.sapma * r.sapma); let best = 0, cost = Infinity
  for (let q = -60; q <= 60; q++) { const b = (1 + r.sapma) * Math.exp(q / 200) - 1, err = Math.sqrt(n2 + b * b), d = Math.abs((b / err) * radiusOf(err) - u); if (d < cost) { cost = d; best = q / 200 } }
  return best
}
const Gap = ({ v }) => <span className="s6-sap" data-t={side(v) === "dengede" ? "0" : v > 0 ? "+" : "-"}>{side(v) === "dengede" ? "dengede" : `${pct(Math.abs(v), 1)} ${side(v)}`}</span>
const Then = ({ f }) => <span className="s6-on"><b>{pct(f.before, 1)}</b><Icon of={ArrowRight01Icon} size={14} /><b data-y="">{pct(f.after, 1)}</b></span>

export default function Accuracy() {
  const w = usePlan(), fixed = store.use((s) => s.fixes), raw = useSift(), [look, setLook] = useLook("isabet", LOOKS), { query, go } = useRoute("ufuk"), put = (patch) => go("isabet", { ...query, ...patch }, { replace: true })
  const b = board(w), fixes = fixesOf(w), kind = KIND.some((k) => k.id === query.sapma) ? query.sapma : null, round = /^[0-5]$/.test(query.sinav ?? "") ? Number(query.sinav) : null, asked = query.sec ?? query.urun, on = b.rows.some((r) => r.code === asked) ? asked : null
  const sift = { ...raw, sel: { family: raw.sel.family }, clear: () => go("isabet", { gorunum: query.gorunum }, { replace: true }), dirty: !!(raw.q || raw.sel.family || kind || round != null) }
  const rows = b.rows.map((r) => { const s = score(w, { code: r.code }), q = round == null ? s : s.rounds[round], f = fixes.find((x) => x.code === r.code); return { ...r, isabet: q.isabet, sapma: q.sapma, rounds: s.rounds, can: f } })
  const list = rows.filter((r) => (!raw.sel.family || r.family === raw.sel.family) && raw.hit(r.code, r.name, r.family) && (!kind || (kind === "duzelt" ? r.can || r.fix : side(r.sapma) === kind))), exam = round == null ? b.all : b.all.rounds[round], used = Object.values(fixed).filter(Boolean).length
  const act = {
    pick: (code) => put({ sec: code ?? undefined, urun: undefined }),
    fix: (code, push) => { const name = b.rows.find((r) => r.code === code).name; if (Math.abs(push - (fixed[code] ?? 0)) < 0.004) return; const undo = Math.abs(push) < 0.004 ? clearFix(code) : applyFix(code, Math.round(push * 1000) / 1000); if (undo) toast(`${name}: isabet ${pct(score(worldOf({ ...w.what, fixes: { ...fixed, [code]: push } }), { code }).isabet, 1)}`, { undo }) },
    clear: (code) => toast("Düzeltme geri alındı", { undo: clearFix(code) }),
    all: () => toast(`${fixes.length} tahmin düzeltildi`, { undo: applyFixes(Object.fromEntries(fixes.map((f) => [f.code, f.push]))) }),
    wipe: () => toast("Düzeltmeler kaldırıldı", { undo: applyFixes(Object.fromEntries(Object.keys(fixed).map((k) => [k, 0]))) }),
  }
  useKeys({ escape: () => { if (query.mercek || !on || look !== "tahta") return false; act.pick(null); return undefined }, "mod+z": (e) => { if (e.target.closest?.("input")) return false; sayUndo(store.undo()); return undefined } })
  const columns = [{ title: "Kod", key: "code" }, { title: "Ürün", key: "name", width: 34 }, { title: "Aile", key: "family", width: 18 }, { title: "İsabet", get: (r) => r.isabet, format: "0.0%" }, { title: "Sapma", get: (r) => r.sapma, format: "+0.0%;-0.0%" }, ...b.all.rounds.map((r, i) => ({ title: day(r.date), get: (x) => x.rounds[i].isabet, format: "0.0%" })).reverse()]
  const View = { tahta: Darts, karsi: Versus, denge: Scales }[look]
  return (
    <Page name="Doğruluk" sub="Tahmin ne kadar tuttu?" looks={LOOKS} look={look} onLook={setLook} acts={<><Export file="Doğruluk" columns={columns} rows={list} />{fixes.length > 0 ? <Button kind="ink" onClick={act.all}>{fixes.length === 1 ? "Tahmini düzelt" : `${fixes.length} tahmini düzelt`}</Button> : used > 0 ? <Button icon={Undo02Icon} onClick={act.wipe}>Düzeltmeleri geri al</Button> : null}</>}
      bar={<Bar sift={sift} show={["aile"]} months={false} unit={false} placeholder="Ürün adı ya da kod ara" onProduct={act.pick} extra={<><Select label="Sapma" all="Bütün sapmalar" options={KIND} value={kind} onChange={(v) => put({ sapma: v ?? undefined })} /><Select label="Sınav" all="Son 6 sınav" options={b.all.rounds.map((r, i) => ({ id: String(i), label: day(r.date), hint: pct(r.isabet, 1) }))} value={round == null ? null : String(round)} onChange={(v) => put({ sinav: v ?? undefined })} /></>} />}>
      <View {...{ w, b, rows, list, fixes, fixed, round, on, act, sift, exam, kind }} />
    </Page>
  )
}
const Fix = ({ r, act, size = "sm", kind }) => (r.can ? <Button size={size} kind={kind} onClick={(e) => { e.stopPropagation(); act.fix(r.code, r.can.push) }}>Düzelt</Button> : r.fix ? <Button size={size} kind="ghost" icon={Undo02Icon} tip="Düzeltmeyi geri al" onClick={(e) => { e.stopPropagation(); act.clear(r.code) }} /> : null)
/** Altı sınavın boyu: en kötüsü de görünsün diye taban veriden gelir */
const Six = ({ r, low }) => <span className="s6-alti" role="img" aria-label={`Altı sınav: ${[...r.series].reverse().map((v) => pct(v)).join(", ")}`}>{[...r.rounds].reverse().map((x) => <i key={x.at} data-tip={`${day(x.date)} · ${pct(x.isabet, 1)}`} style={{ height: `${4 + ((x.isabet - low) / (1 - low)) * 18}px`, background: `var(--ac-${grade(x.isabet)})`, boxShadow: `inset 0 2.5px 0 var(--ac-${grade(x.isabet)}i)` }} />)}</span>
const lowest = (rows) => Math.min(...rows.flatMap((r) => r.series)) - 0.02

// ── Tahta ve liste ──
function Darts({ w, rows, list, fixes, fixed, round, on, act, sift, exam, b }) {
  const phone = usePhone(), [draft, setDraft] = useState(null), held = useRef(null), low = lowest(rows), shown = new Set(list.map((r) => r.code))
  // Çekilen ok kendi sınavını yeniden verir: yeri gerçekten o düzeltmenin sonucudur
  const live = useMemo(() => (draft ? score(worldOf({ ...w.what, fixes: { ...fixed, [draft.code]: draft.push } }), { code: draft.code }) : null), [w, draft, fixed])
  const arrows = useMemo(() => rows.map((r) => { const q = live && draft.code === r.code ? live : r, up = rising(r.series), f = r.can; return { code: r.code, name: r.name, family: r.family, isabet: q.isabet, sapma: q.sapma, up, value: w.sums({ code: r.code }, "lira").mid, tone: f ? "isik" : r.fix ? "duzgun" : "sade", holes: r.rounds.map((x) => ({ isabet: x.isabet, sapma: x.sapma, up })), after: f && round == null ? { isabet: f.after, sapma: (1 + f.sapma) * Math.exp(f.push - r.fix) - 1, up } : undefined } }), [b, w, live, draft, round, fixes]) // eslint-disable-line
  const pull = round != null ? null : {
    start: (code) => { held.current = { code, r: b.rows.find((x) => x.code === code), raf: 0 }; if (on !== code) act.pick(code) },
    move: (u) => { const d = held.current; if (!d) return; d.push = (fixed[d.code] ?? 0) + pushFor(u, d.r); cancelAnimationFrame(d.raf); d.raf = requestAnimationFrame(() => setDraft({ code: d.code, push: d.push })) },
    end: () => { const d = held.current; held.current = null; cancelAnimationFrame(d?.raf); setDraft(null); if (d?.push != null) act.fix(d.code, d.push) },
    cancel: () => { cancelAnimationFrame(held.current?.raf); held.current = null; setDraft(null) },
    nudge: (code, s) => act.fix(code, (fixed[code] ?? 0) + s),
  }
  const me = rows.find((r) => r.code === on), now = live && draft.code === on ? live : me, best = me && !me.can && !me.fix && bestFix(w, me.code)
  return (
    <div className="s6a">
      <Card className="s6a-k" light="hedef">
        <div className="s6a-ust"><div><label>Genel isabet</label><strong>{pct(exam.isabet, 1)}</strong></div>{round == null && <div data-tip="Ürünlerin satışla ağırlıklı ortalaması"><label>Ürün bazında</label><strong>{pct(b.byProduct, 1)}</strong></div>}<Key items={[["Düzeltilebilir", "nokta", "var(--fv-cast)"], ["Diğer ürün", "nokta", "var(--ty-ink-4)"]]} /></div>
        <div className="s6a-th"><Board arrows={arrows} on={on} lit={shown.size < rows.length ? (a) => shown.has(a.code) : undefined} onPick={(code, keep) => act.pick(code && (keep || code !== on) ? code : null)} pull={pull} still={!!draft} phone={phone} notes={[]} round={round} /></div>
        <div className="s6a-sec" aria-live="polite">{me ? <><Pic code={me.code} s={44} /><span><b>{me.name}</b><small>İsabet {pct(now.isabet, 1)}, {side(now.sapma) === "dengede" ? "dengede" : `${pct(Math.abs(now.sapma), 1)} ${side(now.sapma)}`}</small></span>{me.can ? <><Then f={me.can} /><Fix r={me} act={act} size={undefined} kind="light" /></> : me.fix ? <Button icon={Undo02Icon} onClick={() => act.clear(me.code)}>Düzeltmeyi geri al</Button> : best?.after - best?.before > 0.002 ? <><Then f={best} /><Button onClick={() => act.fix(me.code, best.push)}>Düzelt</Button></> : <State t="iyi">En iyi yerinde</State>}{!phone && <Button kind="ghost" onClick={() => openProduct(me.code)}>Ürünü aç</Button>}</>
          : <><Orb size={32} /><span><b>{fixes.length ? `${fixes.length} tahmin kolayca düzelir` : "Düzeltilecek tahmin kalmadı"}</b><small>Her ok bir ürün, merkez gerçek satış</small></span>{fixes.length > 0 && <Button kind="light" onClick={act.all}>Hepsini düzelt</Button>}</>}</div>
      </Card>
      <Card name="Ürünler" light="sinavlar" side={<span className="ty-s ty-3">{list.length} ürün</span>}>{list.length ? <Table dense label="Ürünlerin isabeti" rows={list} id={(r) => r.code} picked={on} onPick={(r) => act.pick(r.code === on ? null : r.code)} sortBy={["isabet", 1]} columns={[
        { key: "name", title: "Ürün", width: "41%", render: (r) => <PicName p={r} s={28} /> }, { key: "isabet", title: "İsabet", right: true, width: "13%", tip: "Yüzde yüz: tahmin bire bir tuttu", render: (r) => <b>{pct(r.isabet, 1)}</b> },
        { key: "six", title: "Son 6 sınav", width: "20%", sort: false, tip: "Tahmin geçmişe dönüp yeniden denenir", render: (r) => <Six r={r} low={low} /> }, { key: "sapma", title: "Sapma", width: "26%", tip: "Gerçekten ne kadar fazla ya da eksik", render: (r) => <span className="s6-d"><Gap v={r.sapma} /><Fix r={r} act={act} /></span> }]} /> : <None onClear={sift.clear} />}</Card>
    </div>
  )
}

// ── Tahmin ve gerçek: bir yıl önceki tahmin, yaşanan yılın yanında ──
function Year({ w, code }) {
  const x = lastYear(w, { code }), [ref, { w: g, h: y }] = useSize(), [at, setAt] = useState(null)
  const list = useMemo(() => { const a = Array.from({ length: 12 }, () => [0, 0]); x.actual.forEach((v, i) => { const q = Math.min(11, Math.floor((i / x.actual.length) * 12)); a[q][0] += v; a[q][1] += x.run.mid[i] }); const d = ALL[x.at + 2]; return a.map(([real, said], i) => ({ real, said, date: new Date(d.getFullYear(), d.getMonth() + i, 1) })) }, [x])
  const top = Math.max(...list.flatMap((m) => [m.real, m.said])) * 1.08, L = 68, R = 16, B = 26, X = (i) => L + ((i + 0.5) / 12) * (g - L - R), Y = (v) => 12 + (1 - v / top) * (y - 12 - B), real = list.map((m, i) => [X(i), Y(m.real)]), said = list.map((m, i) => [X(i), Y(m.said)]), read = axis(lira), pitch = (g - L - R) / 12
  return (
    <div ref={ref} className="fv-cizgi" onPointerLeave={() => setAt(null)}>{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Geçen yılın tahmini ve gerçekleşen satış">
      {marks(top, y < 190 ? 2 : 4).filter((v) => v < top).map((v) => <g key={v}><line x1={L} x2={g - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 10} y={Y(v) + 4} textAnchor="end" className="fv-eks">{read(v)}</text></g>)}
      {at != null && <line x1={X(at)} x2={X(at)} y1={12} y2={y - B} className="fv-oku" />}
      <path d={`${bend(said)}L${bend([...real].reverse()).slice(1)}Z`} className="fv-band" /><path d={bend(real)} className="fv-gec" /><path d={bend(said)} className="fv-tah" />
      {list.map((m, i) => (pitch < 30 && i % 2 ? null : <text key={i} x={X(i)} y={y - 7} textAnchor="middle" className="fv-eks" data-on={i === at || undefined}>{month(m.date)}</text>))}
    </svg>}
      {g > 0 && <div className="fv-hits" style={{ left: L, right: R }}>{list.map((m, i) => <button key={i} type="button" aria-label={`${month(m.date, true)}: tahmin ${lira(m.said)}, gerçekleşen ${lira(m.real)}`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)} />)}</div>}
      {at != null && g > 0 && <div className="fv-balon" style={{ left: X(at), top: 16, pointerEvents: "none" }} data-sol={X(at) > g - 240 || undefined}><h4>{month(list[at].date, true)} {list[at].date.getFullYear()}</h4><Rows items={[["Tahmin", lira(list[at].said), "t"], ["Gerçekleşen", lira(list[at].real), "g"], ["Sapma", pct(list[at].said / list[at].real - 1, 1)]]} /></div>}
    </div>
  )
}
function Versus({ w, rows, list, on, act, sift, round, b }) {
  const pool = list.length ? list : rows, me = pool.find((r) => r.code === on) ?? [...pool].sort((a, c) => !!c.can - !!a.can || a.isabet - c.isabet)[0], year = lastYear(w, { code: me.code })
  return (
    <div className="s6b">
      <Card name={<span className="s3b-t"><Pic code={me.code} s={36} />{me.name}</span>} side={<Key items={[KEY.cast, KEY.past, ["Aradaki fark", "kutu", "var(--fv-band)"]]} />}>
        <div className="s6b-c"><Year key={me.code} w={w} code={me.code} /><aside>
          <div><label>Geçen yıl tahmin</label><strong>{lira(year.sum.tahmin)}</strong></div><div><label>Gerçekleşen</label><strong>{lira(year.sum.gercek)}</strong></div><div><label>Son 6 sınavda isabet</label><strong>{pct(score(w, { code: me.code }).isabet, 1)}</strong><small>{side(me.sapma) === "dengede" ? "dengede" : `${pct(Math.abs(me.sapma), 1)} ${side(me.sapma)}`}</small></div>
          <div className="s6b-o">{me.can ? <><Orb size={26} /><span>Düzeltince {pct(me.can.after, 1)}</span></> : me.fix ? <State t="iyi">Düzeltildi</State> : null}</div>{me.can ? <Fix r={me} act={act} size={undefined} kind="light" /> : me.fix ? <Button icon={Undo02Icon} onClick={() => act.clear(me.code)}>Geri al</Button> : <Button onClick={() => openProduct(me.code)}>Ürünü aç</Button>}
        </aside></div>
      </Card>
      <Card name="Altı sınavda isabet" light="sinavlar" side={<Key items={[["İyi", "kutu", "var(--ac-3)"], ["Orta", "kutu", "var(--ac-1)"], ["Zayıf", "kutu", "var(--ac-0)"]]} />}>{list.length ? <Table dense label="Ürünlerin altı sınavı" rows={list} id={(r) => r.code} picked={me.code} onPick={(r) => act.pick(r.code)} sortBy={["isabet", 1]} columns={[
        { key: "name", title: "Ürün", width: "27%", render: (r) => <PicName p={r} s={28} /> }, ...b.all.rounds.map((x, i) => ({ key: `r${i}`, title: day(x.date), width: "7.6%", get: (r) => r.rounds[i].isabet, render: (r) => <span className="s6-not" data-on={round === i || undefined} style={{ background: `var(--ac-${grade(r.rounds[i].isabet)})`, color: `var(--ac-${grade(r.rounds[i].isabet)}i)` }}>{num(r.rounds[i].isabet * 100)}</span> })).reverse(),
        { key: "isabet", title: "İsabet", right: true, width: "10%", render: (r) => <b>{pct(r.isabet, 1)}</b> }, { key: "sapma", title: "Sapma", width: "17.4%", render: (r) => <Gap v={r.sapma} /> }]} /> : <None onClear={sift.clear} />}</Card>
    </div>
  )
}

// ── Denge: solda eksik, sağda fazla ──
function Scales({ rows, list, fixes, act, sift, exam, b, round }) {
  const reachOf = usePhone() ? 24 : 40, sorted = [...list].sort((a, c) => c.sapma - a.sapma), peak = Math.max(...rows.map((r) => Math.abs(r.sapma)), 0.01), floor = Math.min(0.9, ...fixes.map((f) => f.before)) - 0.06, at = (v) => `${Math.max(3, ((v - floor) / (1 - floor)) * 100)}%`, fixedRows = rows.filter((r) => r.fix)
  return (
    <div className="s6c">
      <Card name="Nerede yanılıyoruz?" light="siralama" side={<Key items={[["Eksik tahmin", "kutu", "var(--fv-less)"], ["Fazla tahmin", "kutu", "var(--fv-bar)"]]} />}>
        {sorted.length ? <><div className="s6c-b"><span>Ürün</span><span><i>stok yetmez</i><i>stok artar</i></span><span>İsabet</span></div>
          <ul className="s6c-l">{sorted.map((r) => { const d = Math.abs(r.sapma) / peak; return <li key={r.code} data-f={r.can ? "" : undefined}><button type="button" aria-label={`${r.name}: ${side(r.sapma) === "dengede" ? "dengede" : `${pct(Math.abs(r.sapma), 1)} ${side(r.sapma)} tahmin`}, isabet ${pct(r.isabet, 1)}`} onClick={() => openProduct(r.code)}><span><Pic code={r.code} s={24} /><em>{r.name}</em></span><i data-t={r.sapma > 0 ? "+" : "-"}><u style={{ width: `${d * reachOf}%` }} /><b style={{ [r.sapma > 0 ? "left" : "right"]: `calc(50% + ${d * reachOf}% + .5rem)` }}>{pct(Math.abs(r.sapma), 1)}</b></i><strong>{pct(r.isabet, 1)}</strong></button></li> })}</ul></> : <None onClear={sift.clear} />}
      </Card>
      <div className="s6c-y">
        <Card><div className="s6c-g"><div><label>Genel isabet</label><strong>{pct(exam.isabet, 1)}</strong></div>{round == null && <div data-tip="Ürünlerin satışla ağırlıklı ortalaması"><label>Ürün bazında</label><strong>{pct(b.byProduct, 1)}</strong></div>}</div></Card>
        <Card className="s6c-f" light="isler" name={<span className="s1c-bas"><Orb size={26} />Düzeltme önerileri</span>} side={fixes.length > 0 && <span className="ty-s ty-3">{fixes.length}</span>}>
          {fixes.map((f) => <article key={f.code}><header><Pic code={f.code} s={40} /><span><b>{f.name}</b><small><Gap v={f.sapma} /></small></span></header><div className="s6c-c"><i><u style={{ width: at(f.after) }} data-y="" /><u style={{ width: at(f.before) }} /></i></div><footer><Then f={f} /><Button size="sm" onClick={() => act.fix(f.code, f.push)}>Düzelt</Button></footer></article>)}
          {fixedRows.map((r) => <article key={r.code} className="s6c-t"><header><Pic code={r.code} s={32} /><span><b>{r.name}</b><small>Düzeltildi, isabet {pct(r.isabet, 1)}</small></span><Fix r={r} act={act} /></header></article>)}
          {!fixes.length && !fixedRows.length && <div className="fv-none"><span>Düzeltilecek tahmin yok</span></div>}
          {fixes.length > 1 && <Button kind="light" size="lg" onClick={act.all}>Hepsini düzelt</Button>}
        </Card>
      </div>
    </div>
  )
}
