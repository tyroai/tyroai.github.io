// Sevkiyatlar: aranır, süzülür, sıralanır liste. Satıra basınca sevkiyat yanda açılır; son sütun işi burada bitirir.
import { Button, num } from "@tyro/ui"
import { Card, None, Table } from "@tyro/ui/look.jsx"
import { Pills } from "@tyro/ui/work.jsx"
import { totals, useWatch } from "../state/model.js"
import { fmtDay, fmtTons } from "../state/time.js"
import { unitsOf } from "../state/modes.js"
import { tx, word } from "../state/words.js"
import { inStage, jobsOf, late, ShipMark, STAGES, StageTag, Track, usd } from "./parts.jsx"

const ORDER = { wait: 0, berth: 1, sea: 2, load: 3, booked: 4, open: 5, done: 6 }
export function Ships({ rows, pool, sift, open, on }) {
  const w = useWatch(), jobs = new Map(jobsOf(w, rows, open).map((j) => [j.id, j])), m = totals(rows)
  const pills = [["is", tx("İş bekleyen", "Needs you"), "var(--ty-light)"], ["risk", tx("Para yakan", "Costing money"), "var(--td-burn)"], ...STAGES()].map(([id, label, tone]) => ({ id, label, tone, n: pool.filter((s) => inStage(s, id)).length })).filter((p) => p.n || p.id === sift.stage)
  const columns = [
    { key: "label", title: tx("Sevkiyat", "Shipment"), width: "13.5rem", get: (s) => s.label, render: (s) => <span className="fw-kim" data-light={`ship:${s.id}`}><ShipMark s={s} /><span><b>{s.label}</b><small>{s.nos[0]} · {s.segment}</small></span></span> },
    { key: "stage", title: tx("Durum", "Status"), width: "8.75rem", get: (s) => ORDER[s.stage] - (s.clock?.over ? 0.5 : 0), render: (s) => <StageTag s={s} /> },
    { key: "yol", title: tx("Yol", "Route"), width: "13rem", get: (s) => `${s.from} ${s.to}`, render: (s) => <span className="td-sefer"><Track s={s} now={w.now} /><small><span>{s.from}</span><span>{s.to}</span></small></span> },
    { key: "cargo", title: tx("Yük", "Cargo"), width: "7.5rem", get: (s) => s.tons, render: (s) => <span className="td-iki"><b>{fmtTons(s.tons)}{unitsOf(s) && <em>{unitsOf(s)}</em>}</b><small>{word(s.cargo)}</small></span> },
    { key: "eta", title: tx("Varış", "Arrival"), width: "6rem", get: (s) => s.notice, render: (s) => <span className="td-iki"><b>{fmtDay(s.notice)}</b><small data-t={s.slip > 1 ? "kotu" : undefined}>{["open", "booked", "load"].includes(s.stage) ? tx("planlanan", "planned") : late(s)}</small></span> },
    { key: "risk", title: tx("Bekleme bedeli", "Waiting cost"), right: true, width: "7rem", get: (s) => s.risk.total || s.risk.settled, render: (s) => (s.risk.total ? <span className="td-iki" data-sag=""><b data-t="kotu">{usd(s.risk.total)}</b><small>{s.risk.soFar ? tx(`${usd(s.risk.soFar)} yandı`, `${usd(s.risk.soFar)} burnt`) : tx("henüz yanmadı", "none burnt yet")}</small></span> : s.risk.settled ? <span className="td-iki" data-sag=""><b>{usd(s.risk.settled)}</b><small>{tx("kapandı", "settled")}</small></span> : <span className="ty-3">–</span>) },
    { key: "pl", title: tx("Beklenen kâr", "Expected profit"), right: true, width: "7rem", get: (s) => s.pl?.atPlan ?? null, render: (s) => (s.pl ? <b className="td-para" data-t={s.pl.atPlan < 0 ? "kotu" : undefined}>{usd(s.pl.atPlan)}</b> : <span className="ty-3">–</span>) },
    { key: "is", title: tx("Sıradaki adım", "Next step"), right: true, get: (s) => -(s.needs[0]?.rank ?? 0), render: (s) => { const j = jobs.get(s.id); return j ? <Button size="sm" data-tip={s.needs[0].text} onClick={(e) => { e.stopPropagation(); j.run() }}>{j.label}</Button> : <small className="ty-3">{s.handled ? tx("Ele alındı", "Handled") : s.stage === "done" ? "–" : tx("Planında", "On plan")}</small> } },
  ]
  return (
    <div className="td-gemiler">
      <Pills label={tx("Durum", "Status")} value={sift.stage} onPick={(stage) => sift.set({ stage })} items={pills} />
      <Card light="liste">{rows.length ? <Table min={70} rows={rows} columns={columns} picked={on} onPick={(s) => open(s.id)} sortBy={["stage", 1]} label={tx("Sevkiyatlar", "Shipments")} /> : <None onClear={sift.clear} />}
        <footer className="fv-foot"><span>{tx(`${num(rows.length)} sevkiyat, ${fmtTons(rows.reduce((a, s) => a + s.tons, 0))} yük`, `${num(rows.length)} shipments, ${fmtTons(rows.reduce((a, s) => a + s.tons, 0))} of cargo`)}</span><span>{tx(`riskte ${usd(m.total)}`, `${usd(m.total)} at risk`)}</span></footer>
      </Card>
    </div>
  )
}
