// Öbek merceği: ağa takılan abonelikler. Önce çizim (riske göre dizilmiş inciler), sonra rakam, liste ve eylem.
import { useEffect, useMemo, useRef, useState } from "react"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import Logout01Icon from "@hugeicons/core-free-icons/Logout01Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { Button, clamp, day, Empty, Face, Lens, Menu, money, moneyFull, Num, num, pct, sum, toast, useSize, Why } from "@tyro/ui"
import { person } from "@tyro/world"
import { assign, dateOf, dealers, extend, LEAVE, letGo, openDealer, remind, renew, rescued, riskWhy, useSel } from "@/state/index.js"
import { renewalsXlsx } from "@/export/renewals.js"
import { dye } from "./field.js"

/** rows: seçilen abonelikler · title · onClose · onLift(satırlar): damlalar kalkmadan hemen önce */
export function Catch({ rows, id, title, onClose, onLift }) {
  const [off, setOff] = useState(() => new Set())
  useEffect(() => setOff(new Set()), [id])
  const on = rows.filter((r) => !off.has(r.id)), lost = rows.length > 0 && rows.every((r) => r.state === "kacti"), amount = sum(on, (r) => r.amount), risk = sum(on, (r) => (lost ? 0 : r.amount * r.risk)), one = new Set(rows.map((r) => r.dealer)).size === 1 ? rows[0]?.dealer : null
  const reps = useSel(repsOf), flip = (k) => setOff((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })
  const do_ = (text, fn) => { if (on.length) toast(text, { undo: fn() }) }, n = num(on.length)
  const days = rows.length ? [Math.min(...rows.map((r) => r.due)), Math.max(...rows.map((r) => r.due))] : null
  const span = days && (days[0] === days[1] ? day(dateOf(days[0])) : `${day(dateOf(days[0]))} – ${day(dateOf(days[1]))}`)
  const pay = () => { // ödeme güncel fiyattan doğar: bildirim gerçek tutarı söyler
    if (!on.length) return
    onLift?.(on); const was = rescued().amount, undo = renew(on), got = money(rescued().amount - was); toast(`${n} abonelik ${lost ? "geri döndü" : "yenilendi"}, ${got}`, { undo }); if (on.length === rows.length) onClose() }
  const more = [
    ...(lost ? [] : [...[3, 7, 14].map((d) => ({ id: `s${d}`, label: `${d} gün süre ver`, icon: Clock01Icon, run: () => do_(`${n} aboneliğe ${d} gün verildi`, () => extend(on, d)) })), "-"]),
    ...LEAVE.map((w) => ({ id: w, label: w, icon: Logout01Icon, hint: "kayıp say", tone: "bad", run: () => { do_(`${n} abonelik kayıp sayıldı`, () => letGo(on, w)); if (on.length === rows.length) onClose() } })), "-",
    { id: "xlsx", label: "Excel indir", icon: Download04Icon, run: () => renewalsXlsx(on, "yenileme-secim") },
  ]
  return (
    <Lens open id={id} onClose={onClose} title={title} sub={days && [span !== title && span, `${num(rows.length)} abonelik`].filter(Boolean).join(" · ")} label="Seçilen yenilemeler"
      actions={one && <Button size="sm" kind="ghost" onClick={() => openDealer(one)}>Bayi</Button>}
      foot={rows.length > 0 && <>
        {lost ? <Button kind="ink" icon={CheckmarkCircle02Icon} disabled={!on.length} onClick={pay}>Geri kazan</Button> : <Button kind="ink" icon={Notification01Icon} disabled={!on.length} onClick={() => do_(`${n} işletmeye hatırlatıldı`, () => remind(on))}>Hatırlat</Button>}
        {!lost && <Button icon={CheckmarkCircle02Icon} disabled={!on.length} onClick={pay}>Yenilendi</Button>}
        <span className="ty-gap" />
        <Menu align="end" side="top" label="Sorumlu" items={reps.map((p) => ({ id: p.id, label: p.name, hint: p.city, mark: <i className="gg-mark"><Face name={p.name} photo={p.photo} size={20} tip={false} /></i>, run: () => do_(`${n} iş ${p.first} üzerinde`, () => assign(on, p.id)) }))}><Button kind="ghost" icon={UserAdd01Icon} tip="Ata" disabled={!on.length} /></Menu>
        <Menu align="end" side="top" label="Diğer işlemler" items={more}><Button kind="ghost" icon={MoreHorizontalIcon} tip="Diğer" disabled={!on.length} /></Menu>
      </>}>
      {!rows.length ? <Empty mood="happy">Kıyı temiz</Empty> : <>
        {!lost && rows.length > 1 && <Pearls rows={rows} off={off} onFlip={flip} onFrom={(v) => setOff(new Set(rows.filter((r) => r.risk < v).map((r) => r.id)))} />}
        <div className="gg-sums">
          <div><Num v={amount} kind="money" className="ty-mid" /><span className="ty-3 ty-s">{lost ? "kaçtı" : "bekleyen"}</span></div>
          {!lost && <div><Num v={risk} kind="money" className="ty-mid gg-risk" /><span className="ty-3 ty-s">kaçabilir</span></div>}
        </div>
        <ul className="gg-list">
          {[...rows].sort((a, b) => b.amount * b.risk - a.amount * a.risk).map((r) => (
            <li key={r.id} data-off={off.has(r.id) || undefined}>
              <button type="button" className="gg-pearl" role="checkbox" aria-checked={!off.has(r.id)} aria-label={r.biz} onClick={() => flip(r.id)}><i style={{ "--q": lost ? 0 : dye(r.risk), "--d": `${0.5 + 0.5 * Math.sqrt(r.amount / 10400)}rem` }} /></button>
              <div onClick={() => flip(r.id)}><b>{r.biz}</b><span>{one ? r.pkgName : r.dealerName} · {day(r.date)}{r.silent > 30 && ` · ${r.silent} gün sessiz`}{r.reminded > 0 && " · hatırlatıldı"}</span></div>
              {r.owner && <Face name={r.owner.name} photo={r.owner.photo} size={20} />}
              <span className="gg-amt"><b className="ty-tab">{moneyFull(r.amount)}</b>{lost ? <span>kaçtı</span> : <Why {...riskWhy(r)} align="end"><span className="gg-pct" data-hot={r.risk > 0.3 || undefined}>{pct(r.risk)}</span></Why>}</span>
            </li>))}
        </ul>
      </>}
    </Lens>
  )
}
/** Atanabilecek kişiler: kapsamdaki bayilerin temsilcileri */
const repsOf = () => { const ids = [...new Set(dealers().map((d) => d.rep))]; const key = ids.join(); if (cache.key !== key) cache = { key, list: ids.map(person).filter(Boolean) }; return cache.list }
let cache = { key: null, list: [] }

/** İnciler riske göre dizilir; tutamak çekilince solunda kalanlar seçimden düşer */
function Pearls({ rows, off, onFlip, onFrom }) {
  const [box, { w }] = useSize(), [from, setFrom] = useState(0), drag = useRef(false), H = 104, pad = 12
  const max = Math.max(0.5, ...rows.map((r) => r.risk)) + 0.04, x = (v) => pad + ((w - pad * 2) * v) / max
  const dots = useMemo(() => { // sıkışmadan istiflenen inciler
    if (!w) return []
    const put = []
    for (const r of [...rows].sort((a, b) => a.risk - b.risk)) { const q = 3.2 + 4.6 * Math.sqrt(r.amount / 10400), px = x(r.risk); let k = 0, y = H / 2 - 8; while (k < 40 && put.some((p) => Math.hypot(p.x - px, p.y - y) < p.q + q + 1.2)) { k++; y = H / 2 - 8 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 3.4 } put.push({ r, q, x: px, y: clamp(y, q + 2, H - 28) }) }
    return put
  }, [rows, w]) // eslint-disable-line
  const at = (e) => { const b = box.current.getBoundingClientRect(), v = clamp(((e.clientX - b.left - pad) / (b.width - pad * 2)) * max, 0, max - 0.02), snap = Math.round(v * 100) / 100; setFrom(snap); onFrom(snap) }
  return (
    <div ref={box} className="gg-pearls" style={{ height: H }}>
      <svg width={w} height={H} className="ty-draw">
        <defs>{[0, 0.5, 1].map((q) => <radialGradient key={q} id={`gg-p${q * 2}`} cx=".34" cy=".28" r=".85"><stop offset="0" stopColor="#fff" /><stop offset={0.32 + q * 0.06} style={{ stopColor: q ? "var(--ty-light-hi)" : "var(--ty-raise)" }} /><stop offset="1" style={{ stopColor: q === 1 ? "var(--ty-light)" : q ? "color-mix(in oklab, var(--ty-light) 62%, var(--ty-raise))" : "color-mix(in oklab, var(--ty-ink) 26%, var(--ty-raise))" }} /></radialGradient>)}</defs>
        <line x1={pad} x2={w - pad} y1={H - 19} y2={H - 19} stroke="var(--ty-line-2)" />
        {[0.2, 0.4, 0.6, 0.8].filter((v) => v < max).map((v) => <text key={v} x={x(v)} y={H - 4} textAnchor="middle" fontSize="10.5" fill="var(--ty-ink-3)">{pct(v)}</text>)}
        {dots.map(({ r, q, x: cx, y }) => { const d = dye(r.risk), k = d > 0.66 ? 2 : d > 0.2 ? 1 : 0; return <circle key={r.id} cx={cx} cy={y} r={q} fill={`url(#gg-p${k})`} opacity={off.has(r.id) ? 0.22 : 1} className="gg-dot" data-tip={`${r.biz}, ${moneyFull(r.amount)}`} onClick={() => onFlip(r.id)} /> })}
      </svg>
      {w > 0 && <button type="button" className="gg-weir" role="slider" aria-label="En az risk" aria-valuemin={0} aria-valuemax={Math.round(max * 100)} aria-valuenow={Math.round(from * 100)} aria-valuetext={pct(from)} data-tip="Az risklileri dışarıda bırak" style={{ left: x(from) }}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); drag.current = true; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={(e) => drag.current && at(e)} onPointerUp={() => { drag.current = false }}
        onKeyDown={(e) => { const d = { ArrowRight: 0.05, ArrowLeft: -0.05 }[e.key]; if (d) { e.preventDefault(); const v = clamp(from + d, 0, max - 0.02); setFrom(v); onFrom(v) } }} />}
    </div>
  )
}
