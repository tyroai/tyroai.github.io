// Hakediş: ayın payı küreden bayilere ışık olarak akar, onay kapısında durur. Çizim src/tide/Flow.jsx, mercek src/tide/Payslip.jsx
import { useMemo, useState } from "react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, Delta, Dock, Empty, Find, Hero, Ledger, money, moneyFull, monthYear, Num, num, Stage, sum, Tag, toast, usePhone } from "@tyro/ui"
import { approve, LAST, monthDate, monthFrom, monthKey, NOW, payoutDesk, payouts, payoutSeries, payoutTotals, PAYOUT_STATES, seek, STEPS, useSel, view } from "@/state/index.js"
import { monthXlsx } from "@/export/payouts.js"
import { Print } from "@/export/Print.jsx"
import { Flow } from "@/tide/Flow.jsx"
import { Months } from "@/tide/Months.jsx"
import { Payslip } from "@/tide/Payslip.jsx"
import "./Payouts.css"

const COLS = [
  { key: "name", title: "Bayi", render: (r) => <b className="gg-strong">{r.name}</b> }, { key: "tier", title: "Kademe", width: "6.5rem" },
  { key: "step", title: "Adım", get: (r) => r.step, render: (r) => <span className="gg-dots" data-hold={r.hold || undefined} role="img" aria-label={`Adım: ${r.step < 0 ? "birikiyor" : STEPS[r.step].label}`}>{STEPS.map((s, i) => <i key={s.id} data-on={i <= r.step || undefined} />)}</span>, width: "6.5rem" },
  { key: "status", title: "Durum", get: (r) => PAYOUT_STATES[r.status].label, render: (r) => <Tag tone={PAYOUT_STATES[r.status].tone}>{PAYOUT_STATES[r.status].label}</Tag>, width: "9.5rem" },
  { key: "gross", title: "Pay", right: true, render: (r) => moneyFull(r.gross), total: (xs) => moneyFull(sum(xs, (r) => r.gross)), width: "8rem" },
  { key: "cut", title: "Kesinti", right: true, render: (r) => <span data-bad={r.claw > r.gross * 0.2 || undefined} className="gg-cut" data-tip={r.times >= 2.5 ? `İade olağanın ${num(Math.round(r.times))} katı` : undefined}>{r.cut ? `−${moneyFull(r.cut)}` : "–"}</span>, total: (xs) => `−${moneyFull(sum(xs, (r) => r.cut))}`, width: "8rem" },
  { key: "net", title: "Net", right: true, render: (r) => <b className="gg-strong">{moneyFull(r.net)}</b>, total: (xs) => moneyFull(sum(xs, (r) => r.net)), width: "8rem" },
]

const named = (xs) => xs.slice(0, 4).map((r) => r.name).join(", ") + (xs.length > 4 ? ` ve ${num(xs.length - 4)} bayi` : "")
/** Karar isteyenlerin tek sözcüğü */
const wordOf = (xs) => (xs.every((r) => r.status === "itiraz") ? "itiraz" : xs.every((r) => r.hold) ? "incelemede" : "karar")

/** parts: hakedis / 2026-12 / b-12 */
export function Payouts({ parts, query, go }) {
  const phone = usePhone(), m = monthFrom(parts[1]) ?? LAST, key = monthKey(m), rows = useSel(payouts, m), t = useSel(payoutTotals, m), before = useSel(payoutTotals, Math.max(0, m - 1)), past = useSel(payoutSeries)
  const [q, setQ] = useState(""), [paper, setPaper] = useState(null), p = parts[2] ? rows.find((r) => r.dealer === parts[2]) : null
  const to = (month, dealer) => go(["hakedis", monthKey(month), dealer].filter(Boolean).join("/"), query, { replace: !!dealer === !!parts[2] })
  const pass = (ids) => { const xs = rows.filter((r) => ids.includes(r.id)); toast(`${num(xs.length)} hakediş onaylandı, ${money(sum(xs, (r) => r.net))}`, { undo: approve(ids) }) }
  const cols = useMemo(() => (phone ? COLS.filter((c) => ["name", "step", "net"].includes(c.key)) : COLS), [phone]), own = view.use((v) => v.dealer) != null, desk = useSel(payoutDesk, m), ready = own ? [] : desk.ready, eye = own ? [] : desk.decide // bayi kendi hakedişini onaylayamaz, itiraz eder
  const seen = useMemo(() => seek(rows, q, (r) => [r.name, r.tier, r.region, PAYOUT_STATES[r.status].label]), [rows, q])
  const why = { rows: [{ label: "İlk satış payı", v: t.first, text: moneyFull(t.first) }, { label: "Yenileme payı", v: t.renew, text: moneyFull(t.renew), op: "+" }, { label: "Prim", v: t.bonus, text: moneyFull(t.bonus), op: "+", tone: "var(--ty-good)" }, { label: "Marka katkısı", v: t.brand, text: moneyFull(t.brand), op: "−" }, { label: "İade kesintisi", v: t.claw, text: moneyFull(t.claw), op: "−", tone: "var(--ty-bad)" }, ...(t.adjust ? [{ label: "Düzeltme", v: t.adjust, text: moneyFull(Math.abs(t.adjust)), op: t.adjust > 0 ? "+" : "−" }] : []), ...(t.carry ? [{ label: "Devir", v: t.carry, text: moneyFull(Math.abs(t.carry)), op: t.carry > 0 ? "+" : "−" }] : []), { label: "Net", text: moneyFull(t.net), total: true }], source: `${monthYear(monthDate(m))}, ${num(t.n)} bayi, KDV hariç` }
  return (
    <>
      <Stage className="gg-pay" data-light="hakedis-akis" data-lens={(p && !phone) || undefined}>
        {rows.length ? <Flow rows={rows} month={m} focus={p?.id ?? null} why={why} onPick={(id) => to(m, id.split(":")[0])} onApprove={own ? null : pass} /> : <Empty>Bu ay hakediş yok</Empty>}
        <Hero sub={<><span>{monthYear(monthDate(m))}</span>{m > 0 && m < NOW && before.net > 0 && rows.length > 0 && <Delta v={t.net / Math.max(1, before.net) - 1} />}</>}><Num v={t.net} kind="money" className="ty-big" /></Hero>
        <Dock>
          {!phone && rows.length > 0 && <><Button kind="ghost" icon={PrinterIcon} tip="Yazdır" onClick={() => setPaper(rows)} /><Button kind="ghost" icon={Download04Icon} tip="Excel indir" onClick={() => monthXlsx(key, rows)} /><hr /></>}
          <Months data={past.map((x) => ({ m: x.m, v: x.net }))} value={m} onChange={(n) => to(n, parts[2])} width={phone ? 150 : 200} />
          {rows.length > 0 && <hr />}{rows.length > 0 && <span className="gg-state">{ready.length > 0 ? <Button kind="ink" size="sm" icon={CheckmarkCircle02Icon} tip={eye.length ? `Ayrı karar ister: ${named(eye)}` : undefined} onClick={() => pass(ready.map((r) => r.id))}>{num(ready.length)} onayla</Button>
            : eye.length > 0 ? <Button size="sm" className="gg-eye" icon={Alert02Icon} tip={named(eye)} onClick={() => to(m, eye[(eye.findIndex((r) => r.id === p?.id) + 1) % eye.length].dealer)}>{num(eye.length)} {wordOf(eye)}</Button>
            : <Tag tone={m === NOW ? "off" : rows.length === 1 ? PAYOUT_STATES[rows[0].status].tone : "good"}>{m === NOW ? "Birikiyor" : rows.length === 1 ? PAYOUT_STATES[rows[0].status].label : rows.every((r) => r.step >= STEPS.length - 1) ? "Ödendi" : "Onaylandı"}</Tag>}</span>}
        </Dock>
      </Stage>
      {rows.length > 0 && <div className="ty-page gg-pay-book">
        {rows.length > 6 && <div className="ty-row"><Find value={q} onChange={setQ} placeholder="Bayi" style={{ width: "13rem" }} /></div>}
        <Ledger columns={cols} rows={seen} empty="Böyle bir hakediş yok" picked={p?.id} onPick={(r) => to(m, r.dealer)} foot={`${num(seen.length)} bayi`} label="Hakediş defteri" />
      </div>}
      {p && <Payslip p={p} onClose={() => to(m)} onMonth={(n) => to(n, p.dealer)} onPrint={(x) => setPaper([x])} />}
      {paper && <Print rows={paper} onDone={() => setPaper(null)} />}
    </>
  )
}
