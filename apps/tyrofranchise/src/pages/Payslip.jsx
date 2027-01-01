// Bir bayinin hakedişi: tutarın nereden geldiği, kimde beklediği, itirazı ve dayandığı ödemeler.
import { useEffect, useState } from "react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, day, Face, Lens, Menu, moneyFull, monthYear, num, pct, Segmented, Select, Slider, toast } from "@tyro/ui"
import { PEOPLE } from "@tyro/world"
import { approve, dealer, dispute as claim, DISPUTES, hold, monthDate, needsEye, NOW, openDealer, PAYOUT_STATES, payoutLines, payoutSeries, settle, STEPS, useSel, view } from "@/state/index.js"
import { payoutXlsx } from "@/export/payouts.js"
import { Shop, State, Up } from "@/look/parts.jsx"
import { Columns } from "@/look/charts.jsx"

export const TONES = { off: "", light: "yeni", good: "iyi", warn: "uyari", bad: "kotu" }
export const PayState = ({ r }) => <State t={TONES[PAYOUT_STATES[r.status].tone]}>{PAYOUT_STATES[r.status].label}</State>
const face = (n) => PEOPLE.find((p) => p.name === n)?.photo
/** Onay yolu: kimden geçti, kimde bekliyor */
export const Path = ({ r, big }) => <span className="hk-yol" data-big={big || undefined} role="img" aria-label={r.step < 0 ? "Birikiyor" : `Adım: ${STEPS[r.step].label}`}>{STEPS.map((s, i) => <i key={s.id} data-d={r.step > i || r.step === STEPS.length - 1 || undefined} data-n={(r.step === i && r.step < STEPS.length - 1) || undefined} data-tip={`${s.label}${s.who ? `, ${s.who}` : ""}`}>{big && (s.who ? <Face name={s.who} photo={face(s.who)} size={30} tip={false} /> : <b>✓</b>)}{big && <small>{s.label}</small>}</i>)}</span>

const parts = (p) => [
  { id: "İlk satış", v: p.first, note: `${moneyFull(p.sales)} satışın ${pct(p.rates.first)} payı`, tone: "var(--fr-first)" }, { id: "Yenileme", v: p.renew, note: `${moneyFull(p.renewals)} yenilemenin ${pct(p.rates.renew)} payı`, tone: "var(--fr-renew)" },
  ...(p.bonus ? [{ id: "Prim", v: p.bonus, note: `Yenileme oranı ${pct(p.rate)}`, tone: "var(--fv-pos)" }] : []), { id: "Marka katkısı", v: -p.brand, note: "Cironun %4,5'i", tone: "var(--fv-rest)" }, ...(p.claw ? [{ id: "İade", v: -p.claw, note: p.times >= 2.5 ? `Olağanın ${Math.round(p.times)} katı` : `${moneyFull(p.refunds)} geri ödendi`, tone: "var(--fv-neg)", bad: p.times >= 2.5 }] : []),
  ...(p.adjust ? [{ id: "Düzeltme", v: p.adjust, note: "Kabul edilen itiraz", tone: "var(--fv-pos)" }] : []), ...(p.carry ? [{ id: "Devir", v: p.carry, note: p.carry > 0 ? "Sonraki aya kalan açık" : "Önceki aydan açık", tone: "var(--fv-rest)" }] : []),
]
export function Payslip({ p, onClose, onMonth, onPrint }) {
  const d = useSel(dealer, p.dealer), lines = useSel(payoutLines, p.id), past = useSel(payoutSeries, p.dealer), own = view.use((v) => v.dealer) != null, [kind, setKind] = useState("hepsi"), [all, setAll] = useState(false), [ask, setAsk] = useState(null)
  useEffect(() => { setKind("hepsi"); setAll(false); setAsk(null) }, [p.id])
  const rows = parts(p), top = Math.max(...rows.map((r) => Math.abs(r.v)), 1), before = past[p.m - 1]?.net, closed = p.step >= STEPS.length - 1, free = p.step >= 0 && !closed, open = p.dispute?.state === "acik", odd = needsEye(p) && p.odd && !p.hold, shown = kind === "hepsi" ? lines : lines.filter((l) => l.kind === kind), did = (t, undo) => toast(t, { undo }), stop = () => did(`${p.name} incelemede`, hold(p.id, true))
  const pass = () => did(closed ? "" : `${p.name}: ${p.step === STEPS.length - 2 ? "ödendi" : "onaylandı"}`, approve(p.id)), next = p.step === 2 ? "Onayla" : p.step === STEPS.length - 2 ? "Ödendi say" : "Sıradaki adıma geç"
  return (
    <Lens open id={p.id} onClose={onClose} width="29rem" title={p.name} sub={`${monthYear(monthDate(p.m))}, ${p.tier} kademesi`} mark={<Shop m={d?.mood} front={d?.front} s={42} />} label={`${p.name} hakedişi`} actions={<Button size="sm" kind="ghost" onClick={() => openDealer(p.dealer, "hakedis")}>Bayi</Button>}
      foot={<>
        {p.hold && !own ? <Button kind="ink" onClick={() => did("İnceleme bitti", hold(p.id, false))}>İncelemeyi bitir</Button> : free && !open && !own ? <>{odd && <Button kind="ink" icon={PauseIcon} onClick={stop}>İncelemeye al</Button>}<Button kind={odd ? "soft" : "ink"} onClick={pass}>{next}</Button></> : <PayState r={p} />}
        <span className="ty-gap" /><Button kind="ghost" icon={PrinterIcon} tip="Yazdır" aria-label="Yazdır" onClick={() => onPrint(p)} />
        <Menu align="end" side="top" label="Diğer işlemler" items={[...(free && !p.hold && !own && !odd ? [{ id: "tut", label: "İncelemeye al", icon: PauseIcon, run: stop }] : []), ...(free && !open ? [{ id: "itiraz", label: "İtiraz kaydet", icon: Alert02Icon, run: () => setAsk({ reason: DISPUTES[0], amount: Math.round(p.gross * 0.08) }) }] : []), { id: "xlsx", label: "Excel indir", icon: Download04Icon, run: () => payoutXlsx(p, lines) }]}><Button kind="ghost" icon={MoreHorizontalIcon} aria-label="Diğer işlemler" /></Menu>
      </>}>
      <div className="hk-net"><div><label>Net hakediş</label><strong>{moneyFull(p.net)}</strong>{before > 0 && <Up v={p.net / before - 1} />}</div><PayState r={p} /></div>
      {open && <Verdict key={p.dispute.amount} p={p} own={own} did={did} />}
      {ask && !open && <div className="hk-itiraz"><b>İtiraz kaydet</b><Select label="Neden" value={ask.reason} options={DISPUTES} onChange={(reason) => setAsk({ ...ask, reason })} /><Slider value={ask.amount} min={0} max={Math.max(1000, Math.round(p.gross * 0.4))} step={10} onChange={(amount) => setAsk({ ...ask, amount })} label="İtiraz tutarı" format={moneyFull} /><div className="fr-satir"><b>{moneyFull(ask.amount)}</b><span><Button size="sm" kind="ghost" onClick={() => setAsk(null)}>Vazgeç</Button><Button size="sm" kind="ink" disabled={!ask.amount} onClick={() => { did("İtiraz açıldı", claim(p.id, ask)); setAsk(null) }}>Kaydet</Button></span></div></div>}
      <ul className="hk-kalem">{rows.map((r) => <li key={r.id}><span><b>{r.id}</b><small data-t={r.bad ? "kotu" : undefined}>{r.note}</small></span><i><u style={{ width: `${Math.max(1.5, (Math.abs(r.v) / top) * 100)}%`, background: r.tone }} /></i><em data-eksi={r.v < 0 || undefined}>{r.v < 0 ? "−" : "+"}{moneyFull(Math.abs(r.v))}</em></li>)}<li data-toplam><span><b>Net</b></span><i /><em>{moneyFull(p.net)}</em></li></ul>
      {p.step >= 0 && <><h4 className="ag-h hk-h">Onay yolu</h4><Path r={p} big /></>}
      <h4 className="ag-h hk-h">Son 12 ay</h4>
      <div className="hk-aylar"><Columns months={past.slice(Math.max(0, NOW - 12)).map((x) => ({ m: x.m, parts: [x.net], was: null }))} tones={["var(--fv-bar)"]} on={p.m} onPick={onMonth} label="Aylık net hakediş" /></div>
      {lines.length > 0 && <><header className="hk-dayanak"><h4 className="ag-h hk-h">Dayandığı {num(lines.length)} ödeme</h4><Segmented size="sm" label="Tür" value={kind} onChange={(k) => { setKind(k); setAll(false) }} options={[{ id: "hepsi", label: "Hepsi" }, ...["İlk satış", "Yenileme", "İade"].filter((k) => lines.some((l) => l.kind === k)).map((k) => ({ id: k, label: k }))]} /></header>
        <ul className="hk-satirlar">{shown.slice(0, all ? 400 : 8).map((l) => <li key={`${l.no}${l.kind}`}><time>{day(l.date)}</time><span><b>{l.biz}</b><small>{l.kind}, {l.pkg}, {moneyFull(Math.abs(l.net))}</small></span><em data-eksi={l.share < 0 || undefined}>{moneyFull(l.share)}</em></li>)}</ul>{!all && shown.length > 8 && <button type="button" className="fr-daha" onClick={() => setAll(true)}>{num(shown.length - 8)} ödeme daha</button>}</>}
    </Lens>
  )
}
function Verdict({ p, own, did }) {
  const [v, set] = useState(p.dispute.amount)
  return <div className="hk-itiraz"><div className="fr-satir"><b>İtiraz: {p.dispute.reason.toLocaleLowerCase("tr")}</b><span>{p.dispute.by}</span></div>{own ? <div className="fr-satir"><span>Merkezin kararı bekleniyor</span><b>{moneyFull(p.dispute.amount)}</b></div> : <><Slider value={v} min={0} max={Math.max(100, Math.round(p.dispute.amount * 1.5))} step={1} mark={p.dispute.amount} onChange={set} label="Kabul edilecek tutar" format={moneyFull} /><div className="fr-satir"><b>{moneyFull(v)}</b><span><Button size="sm" kind="ghost" onClick={() => did("İtiraz reddedildi", settle(p.id, false))}>Reddet</Button><Button size="sm" kind="ink" disabled={!v} onClick={() => did(`${moneyFull(v)} eklendi`, settle(p.id, true, v))}>Kabul et</Button></span></div></>}</div>
}
