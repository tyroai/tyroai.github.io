// Onay zinciri: beş yüz, aralarında tel. İmzalanan yere kadar tel mürekkep, sıradaki kişi ışıkta. Son imzada bütün plan kurur.
import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Face, Icon, day, toast } from "@tyro/ui"
import { CHAIN, approveNext, recallPlan, store } from "../state/index.js"

export function Chain({ phone }) {
  const { step, log } = store.use((s) => s.round), all = CHAIN.length, done = step >= all, next = CHAIN[step]?.person.name.split(" ")[0]
  const sign = () => { const undo = approveNext(); if (undo) toast(step === 0 ? "Onaya gönderildi" : step + 1 === all ? "Plan onaylandı, aylar kilitlendi" : `${next} onayladı`, { undo }) }
  return (
    <div className="pl-chain" data-done={done || undefined}>
      <ol>{CHAIN.map(({ person: p, duty }, i) => { const at = i < step ? "in" : i === step ? "now" : "next", who = log[i]; return (
        <li key={p.id ?? p.name} data-at={at}>
          <button type="button" disabled={at !== "now"} aria-label={`${p.name}, ${duty}${at === "in" ? ", imzaladı" : ""}`} data-tip={`${p.name} · ${at === "in" && who ? day(who.at) : duty}`} onClick={sign}><Face name={p.name} photo={p.photo} size={phone ? 26 : 32} tip={false} />{at === "in" && <i><Icon of={Tick02Icon} size={10} weight={3} /></i>}</button>
        </li>) })}</ol>
      {!done && <Button kind="ink" size="sm" onClick={sign}>{step === 0 ? "Onaya gönder" : "Onayla"}</Button>}
      {step > 0 && <Button kind="ghost" size="sm" icon={ArrowTurnBackwardIcon} tip="Geri çek" aria-label="Planı geri çek" onClick={() => toast("Plan geri çekildi", { undo: recallPlan() })} />}
    </div>
  )
}
