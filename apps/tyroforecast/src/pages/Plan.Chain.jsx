// Onay zinciri: beş yüz, aralarında tel. İmzalanan yere kadar tel mürekkep, plan kimdeyse ışık onda. Son imzada bütün plan kurur.
import { useRef } from "react"
import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Face, Icon, day, toast } from "@tyro/ui"
import { CHAIN, approveNext, inHand, recallPlan, refocus, store } from "../state/index.js"

/**
 * Gönderen yalnız gönderir: düğme gider, yerinde planın kimde olduğu yazar. Onay sıradaki kişinin kendi yüzündedir (demoda "… olarak onayla").
 * Yüzler hiç kaymaz: geri çekme solda, söz ile düğme sağda aynı genişlikte durur. Telefonda teller esner, geri çekme sözün yanına geçer.
 */
export function Chain({ phone }) {
  const { step, log } = store.use((s) => s.round), box = useRef(null), all = CHAIN.length, done = step >= all, first = (p) => p.name.split(" ")[0], next = CHAIN[step]?.person
  const sign = () => { const undo = approveNext(); if (!undo) return; toast(step === 0 ? "Onaya gönderildi" : step + 1 === all ? "Plan onaylandı, aylar kilitlendi" : `${first(next)} onayladı`, { undo }); refocus('.pl-chain li[data-at="now"] button', '.pl-chain [aria-label="Planı geri çek"]') }
  const back = step > 0 && <Button kind="ghost" size="sm" icon={ArrowTurnBackwardIcon} tip="Geri çek" aria-label="Planı geri çek" onClick={() => { toast("Plan geri çekildi", { undo: recallPlan() }); refocus(".pl-hand button") }} />
  return (
    <div ref={box} className="pl-chain" data-light="zincir" data-done={done || undefined}>
      {!phone && back}
      <ol>{CHAIN.map(({ person: p, duty }, i) => { const at = i < step ? "in" : i === step ? "now" : "next", who = log[i], act = at === "now" ? (i ? `${first(p)} olarak onayla` : "Onaya gönder") : null; return (
        <li key={p.id ?? p.name} data-at={at}>
          <button type="button" disabled={!act} aria-label={act && i ? `${p.name} olarak onayla` : `${p.name}, ${duty}${at === "in" ? ", imzaladı" : ""}`} data-tip={act ?? `${p.name} · ${at === "in" && who ? day(who.at) : duty}`} onClick={sign}><Face name={p.name} photo={p.photo} size={phone ? 26 : 32} tip={false} />{at === "in" && <i><Icon of={Tick02Icon} size={10} weight={3} /></i>}</button>
        </li>) })}</ol>
      <span className="pl-hand" aria-live="polite">{step === 0 ? <Button kind="ink" size="sm" onClick={sign}>Onaya gönder</Button> : <b key={step}>{done ? "Onaylandı" : inHand(first(next))}</b>}{phone && back}</span>
    </div>
  )
}
