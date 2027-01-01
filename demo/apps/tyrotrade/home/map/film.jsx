// Karar şeridi: bekleyip para yakan ya da yakacak sevkiyatlar, en pahalısı başta. Karta basınca olay yerine inilir.
import { useEffect, useRef } from "react"
import { money } from "@tyro/ui"
import { tx } from "../state/words.js"
import { coatOf } from "./coat.js"

const PICS = Object.fromEntries(Object.entries(import.meta.glob("./yer/{ship,box,truck,rail,air}?.webp", { eager: true, query: "?url", import: "default" })).map(([k, v]) => [k.slice(6, -5), v]))
export const pictureOf = (s) => PICS[`${s.mode}${coatOf(s)}`]
/** Bir yerde duran ve karar bekleyen: olay yeri açılır. Ötekilerde mercek */
export const stuck = (s) => s.stage === "wait" && s.risk.total > 0
export const queueOf = (ships) => ships.filter((s) => stuck(s) && !s.handled).sort((a, b) => b.risk.total - a.risk.total)
/** Neden bekliyor, iki sözle */
export const whyOf = (s) => ({ Berth: tx("Rıhtım", "Berth line"), Documents: tx("Belge", "Documents"), Receiver: tx("Silo dolu", "Silo full"), Customs: tx("Gümrükte", "Customs"), Border: tx("Sınır kuyruğu", "Border queue") })[s.hold?.kind] ?? tx("Bekliyor", "Waiting")

export function Film({ list, on, onPick, onHover }) {
  const box = useRef(null)
  useEffect(() => { const el = box.current?.querySelector('[aria-current="true"]'); if (el) box.current.scrollTo({ left: el.offsetLeft - 24, behavior: "smooth" }) }, [on])
  if (!list.length) return null
  return (
    <ol className="td-film" ref={box} aria-label={tx("Karar bekleyenler", "Waiting for a decision")} data-light="kararlar">
      {list.map((s) => (
        <li key={s.id}>
          <button type="button" aria-current={on === s.id || undefined} data-soruldu={s.nudged ? "" : undefined} aria-label={`${s.label}, ${s.at}, ${whyOf(s)}, ${money(s.risk.total, "USD")}`} onClick={() => onPick(s.id)} onPointerEnter={(e) => e.pointerType !== "touch" && onHover(s.id)} onPointerLeave={() => onHover(null)}>
            <img src={pictureOf(s)} alt="" width="400" height="168" draggable="false" />
            <b>{s.at}</b><small>{s.nudged ? tx("Soruldu", "Asked") : whyOf(s)}</small><em>{money(s.risk.total, "USD")}</em>
          </button>
        </li>))}
    </ol>
  )
}
