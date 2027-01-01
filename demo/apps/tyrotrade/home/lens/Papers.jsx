// Belgeler (altı kâğıt, onaylı olan mühürlü), yazılacak mektup ve geminin karar kaydı.
import { useEffect, useRef, useState } from "react"
import { Button, toast } from "@tyro/ui"
import UndoIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import { revert } from "../state/decisions.js"
import { fmtClock, fmtDay, wall } from "../state/time.js"
import { lang, tx } from "../state/words.js"

const says = (k) => ({ approved: tx("onaylı", "approved"), draft: tx("taslakta", "in draft"), missing: tx("eksik", "missing"), later: tx("beklenen", "due") }[k])

export function Papers({ docs, onAsk }) {
  return (
    <ul className="th-papers" aria-label={tx("Belgeler", "Documents")}>
      {docs.map((d, i) => {
        const open = d.status === "draft" || d.status === "missing", Tag = open ? "button" : "span"
        return (
          <li key={d.name}>
            <Tag type={open ? "button" : undefined} role={open ? undefined : "img"} className="th-paper-doc" data-status={d.status} data-blocks={d.blocks || undefined} onClick={open ? onAsk : undefined} data-tip={`${d.name}, ${says(d.status)}${d.status === "later" ? ` ${fmtDay(d.at)}` : ""}`} aria-label={`${d.name}, ${says(d.status)}`}>
              <svg viewBox="0 0 44 56" aria-hidden="true">
                <path className="sheet" d="M3 4.500Q3 3 4.500 3H30L41 14V51.500Q41 53 39.500 53H4.500Q3 53 3 51.500Z" /><path className="fold" d="M30 3V12.500Q30 14 31.500 14H41Z" />
                {d.status !== "missing" && <path className="ink" d={`M9 14H${20 + i}M9 21H35M9 26.500H33M9 32H${28 + (i % 3) * 2}`} />}
                {d.status === "approved" && <g className="stamp" transform={`rotate(${[-14, 9, -6, 16, -19, 5][i]} 29 42)`}><circle cx="29" cy="42" r="8" /><circle cx="29" cy="42" r="5.800" strokeWidth=".7" /><path d="M26 42.200L28.300 44.400L32.200 39.800" /></g>}
                {d.status === "draft" && <path className="pen" d="M9 41.500Q12 37 14.500 41T20 41.500T26 40.500" />}
              </svg>
            </Tag>
          </li>
        )
      })}
    </ul>
  )
}

/** Mektup: kime yazıldığı belli, metni düzenlenir. value/onChange gövde */
export function Letter({ draft, value, onChange, onClose }) {
  const box = useRef(null), area = useRef(null)
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); area.current?.focus({ preventScroll: true }) }, [draft.kind])
  const key = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose() } }
  return (
    <section ref={box} className="th-letter" aria-label={draft.subject} onKeyDownCapture={key}>
      <svg className="th-letter-flap" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L50 11L100 0" /></svg>
      <header><b>{draft.to}</b><span className="ty-cut">{draft.firm === draft.to ? draft.mail : draft.firm}</span>{lang() === "tr" && <em data-tip="Alıcı yabancı, mektup İngilizce gider">EN</em>}</header>
      <textarea ref={area} aria-label={tx("Mesaj", "Message")} lang="en" rows={Math.min(8, value.split("\n").length + 2)} value={value} onChange={(e) => onChange(e.target.value)} />
    </section>
  )
}

export function Log({ list }) {
  const [stuck, set] = useState(null)
  return (
    <ul className="th-log" aria-label={tx("Kararlar", "Decisions")}>
      {list.map((e) => (
        <li key={e.key}>
          <time>{fmtClock(wall(new Date(e.at)))}</time><span className="ty-cut">{e.label}</span>
          <Button kind="ghost" size="sm" icon={UndoIcon} tip={stuck === e.key ? tx("Önce yenisini geri al", "Undo the newer one first") : tx("Geri al", "Undo")} aria-label={tx(`Geri al: ${e.label}`, `Undo ${e.label}`)} onClick={() => { const redo = revert(e.key); if (redo) toast(tx(`Geri alındı: ${e.label}`, `Undid: ${e.label}`), { undo: redo }); else set(e.key) }} />
        </li>
      ))}
    </ul>
  )
}
