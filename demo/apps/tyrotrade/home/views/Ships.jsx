// Sevkiyatlar: aranır, süzülür, sıralanır liste. Satıra basınca sevkiyat yanda açılır; son sütun işi burada bitirir.
import { Button, num, Segmented, Select } from "@tyro/ui"
import { Card, None, Table } from "@tyro/ui/look.jsx"
import { totals, useWatch } from "../state/model.js"
import { fmtDay, fmtTons } from "../state/time.js"
import { unitsOf } from "../state/modes.js"
import { tx, word } from "../state/words.js"
import { inStage, jobsOf, late, SETS, ShipMark, STAGES, stageName, StageTag, Track, usd } from "./parts.jsx"

const ORDER = { wait: 0, berth: 1, sea: 2, load: 3, booked: 4, open: 5, done: 6 }
/** Rakamdan gelince sıralama: ?sort= */
const SORT = { risk: ["risk", -1], pl: ["pl", -1], eta: ["eta", 1] }

/** İşi olmayan satırın sakin sözü: sırada ne var */
export const calm = (s) => (s.handled ? tx("Ele alındı", "Handled") : s.stage === "done" ? tx("Kapandı", "Closed") : s.stage === "sea" ? tx("Varış bekleniyor", "Arrival next") : s.stage === "berth" ? tx("Teslim sürüyor", "Unloading now") : s.stage === "wait" ? tx("Sırasını bekliyor", "Waiting its turn") : tx("Planında", "On plan"))

export function Ships({ rows, pool, sift, sort, open, on }) {
  const w = useWatch(), jobs = new Map(jobsOf(w, rows, open).map((j) => [j.id, j])), m = totals(rows), count = (k) => pool.filter((s) => inStage(s, k)).length
  const sets = SETS().map(([id, label]) => ({ id, label, n: count(id) })).filter((x) => x.n || x.id === sift.stage), stages = [["canli", stageName("canli")], ...STAGES()].map(([id, label]) => ({ id, label, n: count(id) })).filter((x) => x.n || x.id === sift.stage)
  const columns = [
    { key: "label", title: tx("Sevkiyat", "Shipment"), width: "21.5%", get: (s) => s.label, render: (s) => <span className="fw-kim" data-light={`ship:${s.id}`} data-tip={[s.nos.join(", "), s.segment, unitsOf(s)].filter(Boolean).join(" · ")}><ShipMark s={s} /><span><b>{s.label}</b><small>{word(s.cargo)}, {fmtTons(s.tons)}</small></span></span> },
    { key: "stage", title: tx("Durum", "Status"), width: "14%", get: (s) => ORDER[s.stage] - (s.clock?.over ? 0.5 : 0), render: (s) => <StageTag s={s} /> },
    { key: "yol", title: tx("Yol", "Route"), width: "17%", get: (s) => `${s.from} ${s.to}`, render: (s) => <span className="td-sefer"><small><span>{s.from}</span><span>{s.to}</span></small><Track s={s} now={w.now} /></span> },
    { key: "eta", title: tx("Varış", "Arrival"), width: "9%", get: (s) => s.notice, render: (s) => <span className="td-iki"><b>{fmtDay(s.notice)}</b><small data-t={s.slip > 1 ? "kotu" : undefined}>{["open", "booked", "load"].includes(s.stage) ? tx("planlanan", "planned") : late(s)}</small></span> },
    { key: "risk", title: tx("Bekleme bedeli", "Waiting cost"), right: true, width: "11%", get: (s) => s.risk.total || s.risk.settled, render: (s) => (s.risk.total ? <span className="td-iki" data-sag=""><b data-t="kotu">{usd(s.risk.total)}</b><small>{s.risk.soFar ? tx(`${usd(s.risk.soFar)} yandı`, `${usd(s.risk.soFar)} burnt`) : tx("henüz yanmadı", "none burnt yet")}</small></span> : s.risk.settled ? <span className="td-iki" data-sag=""><b>{usd(s.risk.settled)}</b><small>{tx("kapandı", "settled")}</small></span> : <span className="ty-3">{tx("yok", "none")}</span>) },
    { key: "pl", title: tx("Beklenen kâr", "Expected profit"), tip: tx("Bekleme bedeli düşülmüş", "Waiting cost taken off"), right: true, width: "11.5%", get: (s) => s.pl?.atPlan ?? null, render: (s) => (s.pl ? <b className="td-para" data-t={s.pl.atPlan < 0 ? "kotu" : undefined}>{usd(s.pl.atPlan)}</b> : <span className="ty-3">{tx("hesap yok", "not set")}</span>) },
    { key: "is", title: tx("Sıradaki adım", "Next step"), right: true, get: (s) => -(s.needs[0]?.rank ?? 0), render: (s) => { const j = jobs.get(s.id); return j ? <Button size="sm" data-tip={s.needs[0].text} onClick={(e) => { e.stopPropagation(); j.run() }}>{j.label}</Button> : <span className="td-sakin">{calm(s)}</span> } },
  ]
  return (
    <div className="td-gemiler">
      <Card light="liste">
        <div className="td-kume">
          <Segmented label={tx("Hızlı küme", "Quick set")} value={sets.some((x) => x.id === sift.stage) ? sift.stage : sift.stage ? null : "all"} onChange={(k) => sift.set({ stage: k === "all" ? null : k })} options={[{ id: "all", label: <>{tx("Hepsi", "All")} <b>{num(pool.length)}</b></> }, ...sets.map(({ id, label, n }) => ({ id, label: <>{label} <b>{num(n)}</b></> }))]} />
          <Select label={tx("Durum", "Status")} all={tx("Bütün durumlar", "Any status")} align="end" value={stages.some((x) => x.id === sift.stage) ? sift.stage : null} onChange={(stage) => sift.set({ stage })} options={stages.map(({ id, label, n }) => ({ id, label, hint: num(n) }))} />
        </div>
        {rows.length ? <Table key={sort ?? ""} min={60} rows={rows} columns={columns} picked={on} onPick={(s) => open(s.id)} sortBy={SORT[sort] ?? ["stage", 1]} label={tx("Sevkiyatlar", "Shipments")} /> : <None onClear={sift.clear} />}
        <footer className="fv-foot"><span>{tx(`${num(rows.length)} sevkiyat, ${fmtTons(rows.reduce((a, s) => a + s.tons, 0))} yük`, `${num(rows.length)} shipments, ${fmtTons(rows.reduce((a, s) => a + s.tons, 0))} of cargo`)}</span><span>{tx(`riskte ${usd(m.total)}`, `${usd(m.total)} at risk`)}</span></footer>
      </Card>
    </div>
  )
}
