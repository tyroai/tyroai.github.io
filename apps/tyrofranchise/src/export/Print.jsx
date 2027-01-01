// Yazdırılabilir döküm: ekranda görünmez, yazıcıya (ya da PDF'e) temiz bir A4 çıkar.
import { useEffect } from "react"
import { createPortal } from "react-dom"
import { dayLong, day, moneyFull, monthYear, pct, sum } from "@tyro/ui"
import { monthDate, PAY_STATES, PAYOUT_STATES, payoutLines, STEPS, TODAY } from "@/state/index.js"
import "./print.css"

function useSheet(onDone) {
  useEffect(() => {
    document.body.classList.add("gg-printing")
    const end = () => onDone(), id = setTimeout(() => window.print(), 60)
    window.addEventListener("afterprint", end)
    return () => { clearTimeout(id); window.removeEventListener("afterprint", end); document.body.classList.remove("gg-printing") }
  }, []) // eslint-disable-line
}
/** rows: tek hakediş ya da bütün ay · onDone: yazıcı penceresi kapanınca */
export function Print({ rows, onDone }) {
  const one = rows.length === 1 ? rows[0] : null, lines = one ? payoutLines(one.id) : []
  useSheet(onDone)
  if (!rows.length) return null
  const step = (label, note, v) => <tr><td>{label}</td><td>{note}</td><td>{moneyFull(v)}</td></tr>
  return createPortal(
    <div className="gg-print">
      <header><b>tyro franchise</b><span>{one ? "Hakediş dökümü" : "Hakediş özeti"}, {monthYear(monthDate(rows[0].m))}</span><span>{dayLong(TODAY)}</span></header>
      {one ? <>
        <h1>{one.name}</h1><p>{one.region}, {one.tier} kademesi, {PAYOUT_STATES[one.status].label}</p>
        <table><thead><tr><th>Kalem</th><th>Dayanak</th><th>Tutar</th></tr></thead><tbody>
          {step("İlk satış payı", `${moneyFull(one.sales)} × ${pct(one.rates.first)}`, one.first)}{step("Yenileme payı", `${moneyFull(one.renewals)} × ${pct(one.rates.renew)}`, one.renew)}{one.bonus > 0 && step("Yenileme primi", `Yenileme oranı ${pct(one.rate)}`, one.bonus)}{step("Marka katkısı", "Cironun %4,5'i", -one.brand)}{one.claw > 0 && step("İade kesintisi", `${moneyFull(one.refunds)} geri ödendi`, -one.claw)}{one.adjust !== 0 && step("Düzeltme", one.dispute?.reason ?? "", one.adjust)}{one.carry !== 0 && step("Devir", one.carry > 0 ? "Sonraki aydan düşer" : "Önceki ayın açığı", one.carry)}
        </tbody><tfoot><tr><td>Net hakediş</td><td>KDV hariç</td><td>{moneyFull(one.net)}</td></tr></tfoot></table>
        <h2>Dayandığı ödemeler</h2>
        <table><thead><tr><th>Tarih</th><th>İşletme</th><th>Tür</th><th>Paket</th><th>Matrah</th><th>Pay</th></tr></thead><tbody>{lines.map((l) => <tr key={`${l.no}${l.kind}`}><td>{day(l.date)}</td><td>{l.biz}</td><td>{l.kind}</td><td>{l.pkg}</td><td>{moneyFull(l.net)}</td><td>{moneyFull(l.share)}</td></tr>)}</tbody></table>
      </> : <table><thead><tr><th>Bayi</th><th>Kademe</th><th>Pay</th><th>Kesinti</th><th>Net</th><th>Durum</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.tier}</td><td>{moneyFull(r.gross)}</td><td>{moneyFull(-r.cut)}</td><td>{moneyFull(r.net)}</td><td>{PAYOUT_STATES[r.status].label}</td></tr>)}</tbody><tfoot><tr><td>{rows.length} bayi</td><td /><td>{moneyFull(sum(rows, (r) => r.gross))}</td><td>{moneyFull(-sum(rows, (r) => r.cut))}</td><td>{moneyFull(sum(rows, (r) => r.net))}</td><td /></tr></tfoot></table>}
      <footer>{STEPS.slice(0, 4).map((s) => <div key={s.id}><i /><b>{s.who}</b><span>{s.id === "hazir" ? "Hazırlayan" : s.id === "onay" ? "Onaylayan" : s.id === "odeme" ? "Ödeme" : s.label}</span></div>)}</footer>
    </div>, document.body)
}
/** Tek ödemenin fişi */
export function PrintSlip({ p, onDone }) {
  useSheet(onDone)
  const row = (a, b) => <tr><td>{a}</td><td>{b}</td></tr>
  return createPortal(
    <div className="gg-print">
      <header><b>tyro franchise</b><span>Ödeme fişi, {p.code}</span><span>{dayLong(p.date)}</span></header>
      <h1>{moneyFull(p.gross)}</h1><p>{p.biz}, {p.dealerName}, {PAY_STATES[p.state].label}</p>
      <table><tbody>{row(`${p.pkgName}, ${p.plan.toLocaleLowerCase("tr")}, ${p.kind.toLocaleLowerCase("tr")}`, moneyFull(p.net))}{row("KDV", moneyFull(p.vat))}{row("Ödeme yolu", p.way)}{p.refund && row("İade", dayLong(p.refund))}</tbody><tfoot>{row("KDV dahil", moneyFull(p.gross))}</tfoot></table>
    </div>, document.body)
}
