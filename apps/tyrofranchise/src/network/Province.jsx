// İl merceği: çukurun ya da dağın yakından hâli. Boş ilde bekleyen adaylar, dolu ilde bayiler; iş buradan yapılır.
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, Delta, Empty, Icon, Lens, money, num, Num, pct, toast } from "@tyro/ui"
import { advance, candidatesFor, DOCS, dealers, openDealer, openShop, province, STAGES, useSel } from "@/state/index.js"
import { Lamp, Pins } from "./Lampet.jsx"

/** Aday: elde tutulan kart. Beş çubuk beş adım; sonuncusu yanınca bayi açılır */
function Candidate({ c, best, onOpen, onShow }) {
  const last = c.stage >= STAGES.length - 1, next = STAGES[c.stage + 1]?.label
  const go = () => { if (last) { const undo = openShop(c.id); onOpen?.(c); toast(`Yeni bayi: ${c.spot === "Merkez" ? c.city : c.spot}`, { undo }) } else toast(`${c.name}: ${next}`, { undo: advance(c.id) }) }
  return (
    <article className="ty-thing ag-aday">
      <button type="button" className="ag-aday-top" onClick={onShow} data-tip="Adayı aç">
        <span><b>{c.name}</b><small>{c.spot === "Merkez" ? `${c.city} merkez` : c.spot}, {c.years} yıl deneyim</small></span>
        <Num v={c.fit.score} unit="uyum" className="ty-mid" />
      </button>
      <div className="ag-steps" role="img" aria-label={`${c.stageName}, ${c.stage + 1}. adım`}>{STAGES.map((s, k) => <i key={s.id} data-on={k < c.stage || undefined} data-now={k === c.stage || undefined} data-tip={s.label} />)}</div>
      <div className="ty-row">
        <span className="ty-s ty-3" data-tip={c.missing.length ? `Eksik: ${c.missing.join(", ")}` : undefined}>{c.stageName}{c.missing.length ? `, ${c.missing.length}/${DOCS.length} belge eksik` : ""}</span>
        <Button kind={best ? "ink" : "soft"} size="sm" onClick={go} style={{ marginLeft: "auto" }}>{last ? "Bayi aç" : `${next} adımı`}</Button>
      </div>
    </article>
  )
}
export function ProvinceLens({ plate, onClose, onOpen, go }) {
  const p = useSel(province, plate), wait = useSel(candidatesFor, plate), all = useSel(dealers), here = all.filter((d) => d.plate === +plate).sort((a, b) => b.live - a.live), top = Math.max(...all.map((d) => d.live), 1)
  if (!p) return null
  const reach = p.biz + p.gap
  return (
    <Lens open id={`il-${plate}`} title={p.name} sub={p.region} onClose={onClose} foot={!wait.length && p.empty ? <Button onClick={() => go("adaylar")}>Bütün adaylar</Button> : undefined}>
      <div>
        <Num v={p.empty ? p.gap : p.live} unit={p.empty ? "işletme bekliyor" : "abonelik"} className="ty-mid ag-big" />
        <Pins value={p.biz} total={reach} label={`Ulaşılabilir ${num(reach)} işletmenin ${num(p.biz)} tanesi bizde`} />
        <div className="ty-row ty-s ty-3"><span data-tip={`Ulaşılabilir ${num(reach)} işletme`}>{pct(p.biz / Math.max(1, reach))} ulaşıldı</span>{p.gap > 0 && <span style={{ marginLeft: "auto" }}>{money(p.worth)} yıllık boşluk</span>}</div>
      </div>
      {here.length > 0 && <div className="ag-list">{here.map((d) => (
        <button key={d.id} type="button" className="ag-line" onClick={() => openDealer(d.id)}>
          <Lamp h={(d.live / top) ** 0.58} growth={d.growth} /><span><b>{d.name}</b><small>{d.tier}</small></span>{d.growth == null ? <small className="ty-3">yeni</small> : <Delta v={d.growth} digits={0} />}<b className="ty-tab">{num(d.live)}</b><Icon of={ArrowRight01Icon} size={14} />
        </button>))}</div>}
      {wait.map((c, k) => <Candidate key={c.id} c={c} best={!k} onOpen={onOpen} onShow={() => go(`adaylar/${c.id}`)} />)}
      {p.empty && !wait.length && <Empty size={52}>Bu ile başvuran yok</Empty>}
    </Lens>
  )
}
