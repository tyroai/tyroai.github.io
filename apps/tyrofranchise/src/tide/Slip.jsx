// Ödeme fişi: kâğıt parçası gibi durur, altında aynı işletmenin bütün ödemeleri dizilir.
import { useMemo } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, day, dayLong, Lens, money, moneyFull, Num, Tag } from "@tyro/ui"
import { openDealer, PAY_STATES, payments, payRow, useSel } from "@/state/index.js"
import { slipPng } from "@/export/slip.js"

export function Slip({ no, onClose, onPick, onPrint }) {
  const p = payRow(no), every = useSel(payments), past = useMemo(() => every.filter((x) => payRow(x).s === p.s).map(payRow).reverse(), [every, p.s]), top = Math.max(...past.map((x) => x.gross))
  const i = past.findIndex((x) => x.no === no), key = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && past[i + d]) { e.preventDefault(); onPick(past[i + d].no) } }
  return (
    <Lens open id={no} onClose={onClose} title={p.biz} sub={`${p.dealerName} · ${p.pkgName}`} label={`${p.biz} ödemesi`} actions={<Button size="sm" kind="ghost" onClick={() => openDealer(p.dealer)}>Bayi</Button>}
      foot={<><Button kind="ink" icon={Download04Icon} onClick={() => slipPng(p)}>Fişi indir</Button><span className="ty-gap" /><Button kind="ghost" icon={PrinterIcon} tip="Yazdır" onClick={onPrint} /></>}>
      <div className="gg-slip-wrap" data-back={p.state === "iade" || undefined}>
        <div className="gg-slip">
          <div className="ty-row"><span className="ty-tab">{p.code}</span><span className="ty-gap" /><span>{day(p.date)}</span></div>
          <Num v={p.gross} kind="money" full className="ty-mid" />
          <dl><dt>{p.pkgName}, {p.plan.toLocaleLowerCase("tr")}</dt><dd>{moneyFull(p.net)}</dd><dt>KDV</dt><dd>{moneyFull(p.vat)}</dd><dt>{p.kind}</dt><dd>{p.way}</dd>{p.refund && <><dt>İade</dt><dd>{dayLong(p.refund)}</dd></>}</dl>
          <Tag tone={PAY_STATES[p.state].tone}>{PAY_STATES[p.state].label}</Tag>
        </div>
      </div>
      {past.length > 1 && <div className="gg-past" role="group" aria-label="İşletmenin ödemeleri" onKeyDown={key}>{past.map((x) => <button key={x.no} type="button" aria-pressed={x.no === no} aria-label={`${day(x.date)}, ${money(x.gross)}`} data-tip={`${dayLong(x.date)}, ${money(x.gross)}`} data-state={x.state} onClick={() => onPick(x.no)}><i style={{ "--r": `${0.5 + 1.1 * Math.sqrt(x.gross / top)}rem` }} /></button>)}</div>}
    </Lens>
  )
}
