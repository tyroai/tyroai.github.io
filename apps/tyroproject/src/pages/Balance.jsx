// Dengele: en az taşımayla kim kime ne verir. Doluluk'ta yan kartta, Atamalar'da mercekte durur.
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon"
import { Button, Face, Icon, Lens, num } from "@tyro/ui"
import { MEMBER, PROJECT, actions, derive, when, yarn } from "@/state/index.js"
import { Card, useFew } from "@/look/parts.jsx"

const first = (p) => MEMBER.get(p).first, people = (D) => new Set(D.bulges().map((b) => b.p)).size
function Moves({ D, plan, n = 99 }) {
  const after = plan.moves.length ? people(derive(plan.state)) : people(D), [few, more] = useFew(plan.moves, n, "adım")
  return <>
    <div className="pj-once"><span><b data-t="kotu">{num(people(D))}</b>sıkışan kişi</span><Icon of={ArrowRight02Icon} size={20} /><span><b>{num(after)}</b>dengelenince</span></div>
    <ul className="pj-tasima">{few.map((m, i) => <li key={i} style={{ "--yarn": yarn(m.pr) }}>
      <span className="pj-el"><Face name={MEMBER.get(m.from).name} photo={MEMBER.get(m.from).photo} size={28} />{m.to !== m.from && <><Icon of={ArrowRight02Icon} size={14} /><Face name={MEMBER.get(m.to).name} photo={MEMBER.get(m.to).photo} size={28} /></>}</span>
      <span className="pj-iki"><b>{m.to !== m.from ? `${first(m.from)} → ${first(m.to)}` : `${first(m.from)} ${Math.abs(m.by)} hafta ${m.by > 0 ? "sonraya" : "öne"} alsın`}</b><small><i className="pj-benek" />{PROJECT.get(m.pr).name}, {m.part[1] - m.part[0] + 1} hafta</small></span>
    </li>)}</ul>{more}
  </>
}
/** Önce tabloda denenir, sonra uygulanır */
export function Balance({ D, plan, trial, onTrial }) {
  if (!people(D)) return <Card light="dengele" name="Denge"><p className="fw-bos">Herkes payının içinde, taşınacak iş yok</p></Card>
  return <Card light="dengele" name="Nasıl dengelenir?"><div className="fw-govde"><Moves D={D} plan={plan} n={5} /></div>
    <footer className="pj-uygula"><Button aria-pressed={trial} disabled={!plan.moves.length} onClick={() => onTrial(!trial)}>{trial ? "Eski hâli" : "Tabloda dene"}</Button><Button kind="ink" disabled={!plan.moves.length} onClick={() => { onTrial(false); actions.applyBalance(plan) }}>Uygula</Button></footer>
  </Card>
}
export const BalanceLens = ({ D, plan, onClose }) => <Lens open id="denge" onClose={onClose} width="25rem" title="Nasıl dengelenir?" sub={`${when(plan.moves[0]?.part[0] * 7 || 0)} haftasından itibaren ${num(plan.moves.length)} taşıma`}
  foot={<><span style={{ flex: 1 }} /><Button onClick={onClose}>Vazgeç</Button><Button kind="ink" disabled={!plan.moves.length} onClick={() => { onClose(); actions.applyBalance(plan) }}>Uygula</Button></>}><div className="pj-mercek-ic"><Moves D={D} plan={plan} /></div></Lens>
