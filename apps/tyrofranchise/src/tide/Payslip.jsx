// Bayi hakedişi merceği: tutar bir şelaledir. Paylar soldan katılır, kesintiler sağdan ayrılır, altta net kalır.
import { useEffect, useMemo, useState } from "react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, Chip, day, Face, Lens, Menu, money, moneyFull, monthYear, Num, pct, Slider, sum, Tag, toast, useSize } from "@tyro/ui"
import { PEOPLE } from "@tyro/world"
import { approve, dispute as openDispute, DISPUTES, hold, monthDate, needsEye, openDealer, PAYOUT_STATES, payoutLines, payoutSeries, settle, STEPS, useSel, view } from "@/state/index.js"
import { payoutXlsx } from "@/export/payouts.js"
import { Months } from "./Months.jsx"

const ROW = 46, face = (n) => PEOPLE.find((p) => p.name === n) ?? { name: n }

export function Payslip({ p, onClose, onMonth, onPrint }) {
  const lines = useSel(payoutLines, p.id), past = useSel(payoutSeries, p.dealer), [kind, setKind] = useState(null), [all, setAll] = useState(false), [ask, setAsk] = useState(null)
  useEffect(() => { setKind(null); setAll(false); setAsk(null) }, [p.id])
  const odd = needsEye(p) && p.odd && !p.hold // iadesi sıra dışı: önce inceleme, onay ikinci sırada
  const closed = p.step >= STEPS.length - 1, free = p.step >= 0 && !closed, open = p.dispute?.state === "acik", shown = kind ? lines.filter((l) => l.kind === kind) : lines
  const own = view.use((v) => v.dealer) != null // bayi gözünde onay ve karar merkezin: yalnız itiraz kalır
  const act = (text, undo) => toast(text, { undo })
  const stop = () => act(`${p.name} incelemede`, hold(p.id)), pass = () => act(`${p.name}: ${STEPS[p.step + 1].label.toLocaleLowerCase("tr")}`, approve(p.id))
  const next = p.step === 2 ? "Onayla" : p.step === 3 ? "Ödendi say" : "Sıradaki adıma geç"
  return (
    <Lens open id={p.id} onClose={onClose} title={p.name} sub={`${monthYear(monthDate(p.m))} · ${p.tier}`} label={`${p.name} hakedişi`} actions={<Button size="sm" kind="ghost" onClick={() => openDealer(p.dealer)}>Bayi</Button>}
      foot={<>
        {p.hold && !own ? <Button kind="ink" icon={CheckmarkCircle02Icon} onClick={() => act("İnceleme bitti", hold(p.id, false))}>İncelemeyi bitir</Button> : free && !open && !own ? <>{odd && <Button kind="ink" icon={PauseIcon} onClick={stop}>İncelemeye al</Button>}<Button kind={odd ? "ghost" : "ink"} icon={odd ? undefined : CheckmarkCircle02Icon} onClick={pass}>{next}</Button></> : <Tag tone={PAYOUT_STATES[p.status].tone}>{PAYOUT_STATES[p.status].label}</Tag>}
        <span className="ty-gap" />
        <Button kind="ghost" icon={PrinterIcon} tip="Yazdır" onClick={() => onPrint(p)} />
        <Menu align="end" side="top" label="Diğer işlemler" items={[...(free && !p.hold && !own && !odd ? [{ id: "tut", label: "İncelemeye al", icon: PauseIcon, run: stop }] : []), ...(free && !open ? [{ id: "itiraz", label: "İtiraz kaydet", icon: Alert02Icon, run: () => setAsk({ reason: DISPUTES[0], amount: Math.round(p.gross * 0.08) }) }] : []), { id: "xlsx", label: "Excel indir", icon: Download04Icon, run: () => payoutXlsx(p, lines) }]}><Button kind="ghost" icon={MoreHorizontalIcon} tip="Diğer" /></Menu>
      </>}>
      <Cascade p={p} kind={kind} onKind={(k) => { setKind(k === kind ? null : k); setAll(false) }} />
      {open && !own && <Verdict key={p.dispute.amount} p={p} act={act} />}
      {open && own && <div className="gg-claim" data-open><div className="ty-row"><Tag tone="warn">{p.dispute.reason}</Tag><span className="ty-gap" /><b className="ty-tab">{moneyFull(p.dispute.amount)}</b></div></div>}
      {ask && !open && (
        <div className="gg-claim">
          <div className="ty-row" data-wrap>{DISPUTES.map((d) => <Chip key={d} on={ask.reason === d} onClick={() => setAsk({ ...ask, reason: d })}>{d}</Chip>)}</div>
          <Slider value={ask.amount} min={0} max={Math.max(1000, Math.round(p.gross * 0.4))} step={10} onChange={(amount) => setAsk({ ...ask, amount })} label="İtiraz tutarı" format={moneyFull} />
          <div className="ty-row"><b className="ty-tab">{moneyFull(ask.amount)}</b><span className="ty-gap" /><Button size="sm" kind="ghost" onClick={() => setAsk(null)}>Vazgeç</Button><Button size="sm" disabled={!ask.amount} onClick={() => { act("İtiraz açıldı", openDispute(p.id, ask)); setAsk(null) }}>İtirazı aç</Button></div>
        </div>)}
      {p.step >= 0 && <Chain p={p} />}
      <Months data={past.map((x) => ({ m: x.m, v: Math.max(0, x.net) }))} value={p.m} onChange={onMonth} width="100%" label="Geçmiş aylar" />
      {lines.length > 0 && (
        <ul className="gg-lines" aria-label="Dayanak satırlar">
          {shown.slice(0, all ? 400 : 8).map((l) => <li key={`${l.no}${l.kind}`} data-back={l.share < 0 || undefined}><time>{day(l.date)}</time><div><b>{l.biz}</b><span>{l.kind} · {l.pkg} · {moneyFull(Math.abs(l.net))}</span></div><b className="ty-tab">{moneyFull(l.share)}</b></li>)}
          {!all && shown.length > 8 && <li><Button size="sm" kind="ghost" onClick={() => setAll(true)}>{shown.length} satırın tümü</Button></li>}
        </ul>)}
    </Lens>
  )
}

/** Şelale: genişlik o ana kadarki toplam. Satıra basınca dayandığı ödemeler süzülür */
function Cascade({ p, kind, onKind }) {
  const [box, { w }] = useSize()
  const steps = useMemo(() => [
    { id: "İlk satış", v: p.first, note: `${moneyFull(p.sales)} × ${pct(p.rates.first)}` }, { id: "Yenileme", v: p.renew, note: `${moneyFull(p.renewals)} × ${pct(p.rates.renew)}` }, ...(p.bonus ? [{ id: "Prim", v: p.bonus, note: `Yenileme ${pct(p.rate)}` }] : []),
    ...(p.adjust > 0 ? [{ id: "Düzeltme", v: p.adjust, note: "Kabul edilen itiraz" }] : []), { id: "Marka katkısı", v: -p.brand, note: "Cironun %4,5'i" }, ...(p.claw ? [{ id: "İade", v: -p.claw, note: p.times >= 2.5 ? `Olağanın ${Math.round(p.times)} katı` : `${moneyFull(p.refunds)} geri ödendi`, tip: `${moneyFull(p.refunds)} geri ödendi`, bad: true }] : []), ...(p.adjust < 0 ? [{ id: "Düzeltme", v: p.adjust }] : []), ...(p.carry ? [{ id: "Devir", v: p.carry, note: p.carry > 0 ? "Sonraki aydan düşer" : "Önceki ayın açığı" }] : []),
  ], [p])
  const X = 142, room = Math.max(40, w - X - 118), k = room / Math.max(1, p.gross + Math.max(0, p.adjust)), H = steps.length * ROW + 14
  let run = 0
  const parts = steps.map((s, i) => { const y = i * ROW + ROW / 2, a = run, b = (run += s.v), t = Math.max(1.4, Math.abs(s.v) * k), th = Math.min(t, 26); return { ...s, i, y, a: X + Math.max(0, Math.min(a, b)) * k, b: X + Math.max(a, b) * k, th, end: X + Math.max(0, b) * k, before: X + Math.max(0, a) * k } })
  return (
    <div className="gg-cascade">
      <div ref={box} className="gg-fall" style={{ height: H }}>
        {w > 0 && <svg width={w} height={H} className="ty-draw" aria-hidden="true">
          <defs>
            <linearGradient id="gg-fl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} /><stop offset=".55" style={{ stopColor: "var(--ty-light)" }} /><stop offset="1" style={{ stopColor: "var(--ty-light)" }} /></linearGradient>
            <linearGradient id="gg-in"><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} stopOpacity="0" /><stop offset=".7" style={{ stopColor: "var(--ty-light-hi)" }} /></linearGradient>
            {["ink-3", "bad"].map((t) => <linearGradient key={t} id={`gg-out-${t}`}><stop offset="0" style={{ stopColor: `var(--ty-${t})` }} stopOpacity=".75" /><stop offset="1" style={{ stopColor: `var(--ty-${t})` }} stopOpacity="0" /></linearGradient>)}
            <pattern id="gg-thr" width="3" height="8" patternUnits="userSpaceOnUse"><path d="M.5 0v8" stroke="#fff" strokeOpacity=".22" strokeWidth=".8" /></pattern>
          </defs>
          {parts.map((s, i) => { const y0 = i ? parts[i - 1].y + ROW / 2 : s.y, y1 = s.y + ROW / 2, last = i === parts.length - 1; return (
            <g key={s.id} opacity={kind && kind !== s.id ? 0.35 : 1} className="gg-part">
              {i > 0 && s.v > 0 && s.a > X && <rect x={X} y={y0} width={s.a - X} height={ROW} fill="url(#gg-solid)" className="gg-water" />}
              {s.v > 0 ? <path d={`M${X - 30} ${s.y - s.th / 2}C${X} ${s.y - s.th / 2} ${s.b} ${s.y - s.th / 2} ${s.b} ${y1}H${s.a}C${s.a} ${s.y + s.th / 2} ${X} ${s.y + s.th / 2} ${X - 30} ${s.y + s.th / 2}Z`} fill="url(#gg-in)" className="gg-in" /> : <>
                <rect x={X} y={y0} width={Math.max(1.5, s.end - X)} height={y1 - y0 + (last ? 14 : 0)} className="gg-water" />
                <path d={`M${s.end} ${y0}H${s.before}C${s.before} ${s.y - s.th / 2} ${s.before + 8} ${s.y - s.th / 2} ${s.before + 34} ${s.y - s.th / 2}V${s.y + s.th / 2}C${s.end + 4} ${s.y + s.th / 2} ${s.end} ${s.y + 4} ${s.end} ${y0}Z`} fill={`url(#gg-out-${s.bad ? "bad" : "ink-3"})`} />
              </>}
            </g>) })}
          <rect x={X} y={0} width={room} height={H} fill="url(#gg-thr)" style={{ mixBlendMode: "overlay" }} />
          <rect x={X} y={H - 3} width={Math.max(1.5, (parts[parts.length - 1]?.end ?? X) - X)} height="3" rx="1.5" className="gg-pool" />
        </svg>}
        {parts.map((s) => { const can = ["İlk satış", "Yenileme", "İade"].includes(s.id), In = can ? "button" : "div"; return <In key={s.id} type={can ? "button" : undefined} className="gg-step" data-tip={s.tip} aria-pressed={can ? kind === s.id : undefined} onClick={can ? () => onKind(s.id) : undefined}><span>{s.id}<small data-bad={(s.bad && p.times >= 2.5) || undefined}>{s.note}</small></span><b data-bad={s.bad || undefined}>{s.v < 0 ? "−" : i0(s.i)}{moneyFull(Math.abs(s.v))}</b></In> })}
      </div>
      <div className="gg-net"><span className="ty-3 ty-s">Net</span><Num v={p.net} kind="money" full className="ty-mid" /></div>
    </div>
  )
}
const i0 = (i) => (i ? "+" : "")

function Verdict({ p, act }) {
  const [v, set] = useState(p.dispute.amount)
  return (
    <div className="gg-claim" data-open>
      <div className="ty-row"><Tag tone="warn">{p.dispute.reason}</Tag><span className="ty-gap" /><b className="ty-tab">{moneyFull(v)}</b></div>
      <Slider value={v} min={0} max={Math.max(100, Math.round(p.dispute.amount * 1.5))} step={1} mark={p.dispute.amount} onChange={set} label="Kabul edilecek tutar" format={moneyFull} />
      <div className="ty-row"><span className="ty-3 ty-s">{p.dispute.by}</span><span className="ty-gap" /><Button size="sm" kind="ghost" onClick={() => act("İtiraz reddedildi", settle(p.id, false))}>Reddet</Button><Button size="sm" disabled={!v} onClick={() => act(`${moneyFull(v)} eklendi`, settle(p.id, true, v))}>Kabul et</Button></div>
    </div>
  )
}
/** Onay zinciri: kimin önünde */
const Chain = ({ p }) => (
  <div className="gg-chain" role="img" aria-label={`Adım: ${STEPS[p.step].label}`}>
    {STEPS.map((s, i) => <span key={s.id} data-done={i < p.step || p.step === STEPS.length - 1 || undefined} data-now={(i === p.step && p.step < STEPS.length - 1) || undefined} data-tip={s.who ? `${s.label}, ${s.who}` : s.label}>{s.who ? <Face name={s.who} photo={face(s.who).photo} size={26} tip={false} /> : <i />}</span>)}
  </div>
)
export const totalNet = (rows) => sum(rows, (r) => r.net)
