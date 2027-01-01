// İsabet: 21 ürün, 21 ok. Merkez gerçek satış. Yatay kaçan ok hep aynı yana atıyordur, çekip düzeltilir; dikey kaçan dağınıktır.
import "./Accuracy.css"
import { useEffect, useMemo, useRef, useState } from "react"
import SunriseIcon from "@hugeicons/core-free-icons/SunriseIcon"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import { Button, Hero, Num, Orb, Stage, day, pct, toast, useKeys, usePhone, useRoute, useSize } from "@tyro/ui"
import { MiniHorizon } from "../ufuk/Mini.jsx"
import { applyFix, applyFixes, bestFix, board, clearFix, fixesOf, openProduct, score, seriesOf, signed, store, usePlan, useSlim, worldOf } from "../state/index.js"
import { Board } from "./Accuracy.Board.jsx"
import { radiusOf, rising, spotOf } from "./Accuracy.board.js"

const brief = (s) => s.split(" ").slice(0, 3).join(" ")
/** Yatay yere en yakın düşen itme (ln): dağınıklık sabit, yanlılık değişir */
function pushFor(u, r) {
  const e = 1 - r.isabet, n2 = Math.max(0, e * e - r.sapma * r.sapma); let best = 0, cost = Infinity
  for (let q = -60; q <= 60; q++) { const b = (1 + r.sapma) * Math.exp(q / 200) - 1, err = Math.sqrt(n2 + b * b), d = Math.abs((b / err) * radiusOf(err) - u); if (d < cost) { cost = d; best = q / 200 } }
  return best
}
export default function Accuracy() {
  const w = usePlan(), fixed = store.use((s) => s.fixes), phone = usePhone(), slim = useSlim(), { query, go } = useRoute("ufuk"), b = board(w), fixes = fixesOf(w), [draft, setDraft] = useState(null), held = useRef(null)
  const round = /^[0-5]$/.test(query.sinav ?? "") ? Number(query.sinav) : null, on = b.rows.some((r) => r.code === query.urun) ? query.urun : null, put = (p) => go("isabet", { ...query, ...p }, { replace: true })

  // Çekilen ok kendi sınavını yeniden verir: yeri gerçekten o düzeltmenin sonucudur
  const live = useMemo(() => (draft ? { ...score(worldOf({ ...w.what, fixes: { ...fixed, [draft.code]: draft.push } }), { code: draft.code }) } : null), [w, draft, fixed])
  const arrows = useMemo(() => b.rows.map((r) => {
    const s = live && draft.code === r.code ? live : score(w, { code: r.code }), q = round == null ? s : s.rounds[round], f = fixes.find((x) => x.code === r.code), up = rising(r.series)
    return { code: r.code, name: r.name, family: r.family, isabet: q.isabet, sapma: q.sapma, up, value: w.sums({ code: r.code }, "lira").mid, tone: f ? "isik" : r.fix ? "duzgun" : "sade", holes: s.rounds.map((x) => ({ isabet: x.isabet, sapma: x.sapma, up })), after: f && round == null ? { isabet: f.after, sapma: (1 + f.sapma) * Math.exp(f.push - r.fix) - 1, up } : undefined }
  }), [b, w, live, draft, round, fixes])
  const pick = (code, keep) => put({ urun: code && (keep || code !== on) ? code : undefined }), me = on && b.rows.find((r) => r.code === on), mine = live && draft.code === on ? live : me && score(w, { code: on }), fix = me && fixes.find((f) => f.code === on), best = me && !fix && bestFix(w, on)

  const commit = (code, push) => { const now = fixed[code] ?? 0, name = brief(b.rows.find((r) => r.code === code).name); if (Math.abs(push - now) < 0.004) return; const undo = Math.abs(push) < 0.004 ? clearFix(code) : applyFix(code, Math.round(push * 1000) / 1000); if (undo) toast(`${name}: isabet ${pct(score(worldOf({ ...w.what, fixes: { ...fixed, [code]: push } }), { code }).isabet, 1)}`, { undo }) }
  const pull = round != null ? null : {
    start: (code) => { held.current = { code, r: b.rows.find((x) => x.code === code), raf: 0 }; if (on !== code) put({ urun: code }) },
    move: (u) => { const d = held.current; if (!d) return; d.push = (fixed[d.code] ?? 0) + pushFor(u, d.r); cancelAnimationFrame(d.raf); d.raf = requestAnimationFrame(() => setDraft({ code: d.code, push: d.push })) },
    end: () => { const d = held.current; held.current = null; cancelAnimationFrame(d?.raf); setDraft(null); if (d?.push != null) commit(d.code, d.push) },
    cancel: () => { cancelAnimationFrame(held.current?.raf); held.current = null; setDraft(null) },
    nudge: (code, s) => commit(code, (fixed[code] ?? 0) + s),
  }
  const all = () => toast(`${fixes.length} ok yeniden atıldı`, { undo: applyFixes(Object.fromEntries(fixes.map((f) => [f.code, f.push]))) })
  const wipe = () => toast("Düzeltmeler kaldırıldı", { undo: applyFixes(Object.fromEntries(Object.keys(fixed).map((k) => [k, 0]))) })
  useKeys({ escape: () => { if (held.current) pull.cancel(); else if (query.mercek) return false; else if (on) pick(null); else if (round != null) put({ sinav: undefined }); else return false; return undefined }, "mod+z": () => { const l = store.undo(); if (l) toast(`${l} geri alındı`) } })

  const strip = useRef(null)
  useEffect(() => { const el = strip.current; el?.scrollTo({ left: round == null ? el.scrollWidth : (5 - round) * (el.scrollWidth / 6) - 40 }) }, [round, phone])
  const shown = round == null ? mine ?? b.all : (mine ?? b.all).rounds[round], rounds = (mine ?? b.all).rounds, used = Object.values(fixed).filter(Boolean).length
  return (
    <div className="is">
      <Sheet phone={phone}>{({ w: W, h: H }) => {
        const nx = W * 0.475 + Math.min(H * 0.415, W * 0.235) * 1.07 + 64, list = slim || on || round != null ? [] : [...fixes].sort((a, b) => spotOf({ ...a, up: rising(a.series) })[1] - spotOf({ ...b, up: rising(b.series) })[1]).map((f, i) => ({ ...f, x: nx, y: H / 2 - 24 + (i - (fixes.length - 1) / 2) * 92 }))
        return <>
          <Board arrows={arrows} on={on} onPick={pick} pull={pull} still={!!draft} phone={slim} notes={list} round={round} />
          <Hero sub={<>{!me && round == null && <span className="uf-name">toplamda</span>}<span data-tip="Gerçeğin olası aralığa düştüğü haftalar"><b>{pct(shown.kapsama)}</b> ışığın içinde</span>{!me && round == null && <span data-tip="21 ürünün satışla ağırlıklı ortalaması"><b>{pct(b.byProduct, 1)}</b> ürün bazında</span>}</>}>
            {(me || round != null) && <span className="is-who">{[me && brief(me.name), round != null && day(rounds[round].date)].filter(Boolean).join(", ")}</span>}<Num className="ty-big" v={shown.isabet} kind="pct" digits={1} still={!!draft} />
          </Hero>
          {list.map((f) => <div key={f.code} className="is-note" style={{ left: f.x, top: f.y }}><button type="button" onClick={() => pick(f.code)}><b>{brief(f.name)}</b><span>{pct(f.before)}<i />{pct(f.after)}</span></button><Button size="sm" onClick={() => commit(f.code, f.push)}>Düzelt</Button></div>)}
          {me && <div className="is-card" style={slim ? undefined : { left: nx }}>
            {!slim && <><span className="is-bias" data-side={Math.abs(mine.sapma) < 0.005 ? undefined : mine.sapma > 0 ? "r" : "l"}><Num className="ty-mid" v={Math.abs(mine.sapma)} kind="pct" digits={1} still={!!draft} />{Math.abs(mine.sapma) < 0.005 ? "dengede" : mine.sapma > 0 ? "fazla" : "eksik"}</span></>}
            {round == null && (fix ? <Button kind="light" onClick={() => commit(on, fix.push)}><Orb size={18} follow={false} />Düzelt, {pct(fix.after)}</Button> : me.fix ? <Button icon={Undo02Icon} onClick={() => toast("Düzeltme kalktı", { undo: clearFix(on) })}>{signed(Math.exp(me.fix) - 1)}</Button> : best.after - best.before > 0.002 ? <Button onClick={() => commit(on, best.push)}>Düzelt, {pct(best.after)}</Button> : null)}
            <Button kind="ghost" onClick={() => openProduct(on)}>Ürünü aç</Button>
          </div>}
          {(round != null || (!on && (fixes.length > 1 || used > 0))) && <div className="is-acts" style={slim ? undefined : { left: nx, top: list.length ? H / 2 - 24 + list.length * 46 + 14 : on ? H / 2 + 84 : H / 2 - 18 }}>
            {round != null ? <><Button size="sm" icon={SunriseIcon} onClick={() => go("ufuk", { an: rounds[round].at, urun: on ?? undefined })}>Ufukta aç</Button><Button kind="ghost" size="sm" onClick={() => put({ sinav: undefined })}>Hepsi</Button></>
              : <>{fixes.length > 1 && <Button kind="light" size="sm" onClick={all}><Orb size={16} follow={false} />Hepsini düzelt</Button>}{used > 0 && <Button kind="ghost" size="sm" icon={Undo02Icon} tip="Düzeltmeleri kaldır" onClick={wipe}>{used} düzeltme</Button>}</>}
          </div>}
        </>
      }}</Sheet>
      <div ref={strip} className="is-rounds" data-light="sinavlar" role="group" aria-label="Geçmiş sınavlar">{[...rounds].map((r, i) => [r, i]).reverse().map(([r, i]) => (
        <button key={r.at} type="button" aria-pressed={round === i} data-quiet={(round != null && round !== i) || undefined} aria-label={`${day(r.date)} sınavı, isabet ${pct(r.isabet, 1)}`} onClick={() => put({ sinav: round === i ? undefined : i })}>
          <MiniHorizon past={seriesOf(me ? { code: on } : {}, "ton").v} run={r.run} actual={r.actual} at={r.at} back={12} ahead={13} height={phone ? 64 : 84} n={34} from={0.5} dim={round != null && round !== i} />
          <span>{day(r.date)}<b>{pct(r.isabet, 1)}</b></span>
        </button>))}</div>
    </div>
  )
}
function Sheet({ phone, children }) {
  const [ref, size] = useSize()
  return <Stage className="is-stage" height={phone ? "max(30rem, calc(100dvh - 17rem))" : "max(31rem, calc(100dvh - 13.25rem))"}><div ref={ref} className="is-in">{children(size)}</div></Stage>
}
