// Ödeme fişi: Tahsilat'ta ve müşterinin ödemelerinde satıra basınca açılır. Adresteki sec ödemenin numarasıdır.
import { useMemo, useState } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, day, dayLong, go, Lens, moneyFull, num } from "@tyro/ui"
import { BILLS, PAY_STATES, payments, payRow, setQuery, useSel } from "@/state/index.js"
import { slipPng } from "@/export/slip.js"
import { PrintSlip } from "@/export/Print.jsx"
import { State } from "@/look/parts.jsx"
import { Tile } from "@/look/marks.jsx"
import "./Payments.css"

/** Fiş ve aynı aboneliğin öteki ödemeleri. own: zaten müşterinin sayfasında */
export function Slip({ no, own }) {
  const p = payRow(no), ids = useSel(payments, useMemo(() => ({ cust: p?.cust }), [p?.cust])), past = useMemo(() => ids.map(payRow).filter((x) => x.s === p?.s), [ids, p?.s]), [print, setPrint] = useState(false)
  if (!p) return null
  return (
    <Lens open id={no} width="26rem" onClose={() => setQuery({ sec: null })} title={p.biz} sub={`${p.dealerName}, ${p.city}`} mark={<Tile i={p.pkgNo} s={40} />} label={`${p.biz} ödemesi`} actions={!own && <Button size="sm" kind="ghost" onClick={() => go(`musteriler/${p.cust}`)}>Müşteri</Button>}
      foot={<><Button kind="ink" icon={Download04Icon} onClick={() => slipPng(p)}>Fişi indir</Button><span className="ty-gap" /><Button kind="ghost" icon={PrinterIcon} tip="Yazdır" aria-label="Yazdır" onClick={() => setPrint(true)} /></>}>
      <div className="th-fis" data-iade={p.state === "iade" || undefined}>
        <div className="fw-satir"><span>{p.code}</span><span>{dayLong(p.date)}</span></div><strong>{moneyFull(p.gross)}</strong><div className="fr-pulluk"><State t={{ odendi: "iyi", isleniyor: "yeni", iade: "kotu" }[p.state]}>{PAY_STATES[p.state].label}</State><State t={BILLS[p.bill].tone}>Fatura {BILLS[p.bill].label.toLocaleLowerCase("tr")}</State></div>
        <dl className="fw-dl"><dt>{p.pkgName}, {p.plan.toLocaleLowerCase("tr")}</dt><dd>{moneyFull(p.net)}</dd><dt>KDV</dt><dd>{moneyFull(p.vat)}</dd><dt>İşlem</dt><dd>{p.kind}</dd><dt>Ödeme yolu</dt><dd>{p.way}</dd><dt>Belge no</dt><dd>{p.doc}</dd>{p.refund && <><dt>İade</dt><dd>{dayLong(p.refund)}</dd></>}</dl>
      </div>
      {past.length > 1 && <><h4 className="ag-h th-h">Bu aboneliğin {num(past.length)} ödemesi</h4><ul className="fw-sira th-gecmis" style={{ "--k": "4rem minmax(0,1fr) auto" }}>{past.map((x) => <li key={x.no}><button type="button" aria-pressed={x.no === no} onClick={() => setQuery({ sec: x.no })}><span>{day(x.date)}</span><small className="ty-3">{x.date.getFullYear()}, {x.kind.toLocaleLowerCase("tr")}</small><em>{moneyFull(x.gross)}</em></button></li>)}</ul></>}
      {print && <PrintSlip p={p} onDone={() => setPrint(false)} />}
    </Lens>
  )
}
