// Olay yerinin paneli: nerede, ne kadar yanıyor, üç çıkış yolu. Seçilen yol sahnede görünür; onaylanınca karar işler, sıradakine geçilir.
import { useEffect, useRef, useState } from "react"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Icon, money, Num, Orb, toast } from "@tyro/ui"
import { useWatch } from "../state/model.js"
import { DAY, fmtDay } from "../state/time.js"
import { days as span, lang, tx } from "../state/words.js"
import { waysOut } from "../lens/ways.js"

const usd = (v) => money(v, "USD"), COUNT = () => tx(["", "Tek yol var.", "İki yol var.", "Üç yol var."], ["", "One way out.", "Two ways out.", "Three ways out."])

/** s: sevkiyat · next: sıradaki karar · onShow(yol|null): sahnede göster · onDone(yol): sahnede canlandır · onBack: karar geri alındı */
export function Event({ s, next, onNext, onMore, onShow, onDone, onBack }) {
  const w = useWatch(), ways = waysOut(w, s), first = ways.find((x) => !x.asked) ?? ways[0], [pick, set] = useState(first.id), [did, setDid] = useState(null), box = useRef(null)
  const now = ways.find((x) => x.id === pick) ?? first, waited = Math.max(1, Math.round((w.now - s.notice) / DAY))
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { onShow(did ? null : now) }, [now.id, did]) // eslint-disable-line
  const run = () => { const undo = now.run(); if (!undo) return; setDid({ act: now.act, text: now.done }); onDone(now); toast(now.done, { undo: () => { undo(); setDid(null); onBack() } }) }
  return (
    <section className="td-olay" ref={box} tabIndex={-1} aria-label={`${s.label}, ${s.at}`}>
      <p className="td-olay-yer">{tx(`${s.at}, ${span(waited)}dür bekliyor`, `${s.at}, waiting ${span(waited)}`)}</p>
      <h3>{s.label}</h3>
      <p className="td-olay-para"><b data-dil={lang()}><Num v={s.risk.total} kind="money" cur="USD" /></b><span>{s.risk.perDay > 0 ? tx(`günde ${usd(s.risk.perDay)}`, `${usd(s.risk.perDay)} more a day`) : tx(`${fmtDay(s.clock.due)} yanmaya başlar`, `starts burning ${fmtDay(s.clock.due)}`)}</span></p>
      {did ? (
        <div className="td-olay-bitti" role="status"><i><Icon of={Tick02Icon} size={18} /></i><b>{did.text}</b></div>
      ) : <>
        <p className="td-olay-tyro"><Orb size={28} /><span>{COUNT()[ways.length]} {first.asked ? tx("Yanıt bekliyoruz.", "We are waiting for a reply.") : tx("İlkini seçerdim.", "I would take the first.")}</span></p>
        <div role="radiogroup" aria-label={tx("Çıkış yolları", "Ways out")} className="td-yollar" onKeyDown={(e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const i = (ways.indexOf(now) + d + ways.length) % ways.length; set(ways[i].id); e.currentTarget.children[i].focus() }}>
          {ways.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x === now} data-tip={x.tip || undefined} tabIndex={x === now ? 0 : -1} onClick={() => set(x.id)} onPointerEnter={(e) => e.pointerType !== "touch" && onShow(x)} onPointerLeave={() => onShow(now)}><b>{x.name}</b><small>{x.asked ? tx("Soruldu", "Asked") : x.note}</small>{x.gain != null && <em data-t={x.gain < 0 ? "iyi" : undefined}>{x.gain < 0 ? "−" : "+"}{usd(Math.abs(x.gain))}</em>}</button>)}
        </div>
      </>}
      <footer>{did ? <Button kind="light" onClick={onNext}>{next ? tx("Sıradaki karar", "Next decision") : tx("Dünyaya dön", "Back to the world")}</Button> : <Button kind="light" onClick={run}>{now.asked ? tx("Yeniden yaz", "Write again") : now.cta}</Button>}<Button kind="ghost" onClick={onMore}>{tx("Ayrıntılar", "Details")}</Button></footer>
    </section>
  )
}
