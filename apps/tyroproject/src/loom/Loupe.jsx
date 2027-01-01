// Büyüteç: ad sütununa parmakla dokununca en yakın üç kişi parmağın yanında büyür. Kaydırınca seçer, bırakınca açar;
// kısa dokunuşta açık kalır ve doğru kişiye ikinci dokunuş yeter. Seyrek dizilişte gerek yoktur, kişi doğrudan açılır.
import { useRef, useState } from "react"
import { Face, clamp, pct } from "@tyro/ui"
import { TEAM, openPerson } from "../state/index.js"
import { OPEN } from "./layout.js"
import { tap } from "./useTouch.js"

const ROW = 46, WIDE = 30, HELD = 420
/** names: satır → adın y'si (her karede yazılır) · off: vurguyu bırak */
export function useLoupe({ eng, names, off }) {
  const [at, set] = useState(null), f = useRef(null), last = useRef(0)
  const line = () => [...names.current].filter(([r]) => r !== OPEN)
  const aim = (y) => { const l = line(); let k = 0; l.forEach(([, v], i) => { if (Math.abs(v - y) < Math.abs(l[k][1] - y)) k = i }); return { k, l } }
  const show = ({ k, l }) => { const a = clamp(k - 1, 0, Math.max(0, l.length - 3)); eng.current.set({ row: l[k][0] }); set({ row: l[k][0], y: l[k][1], rows: l.slice(a, a + 3).map(([r]) => r) }) }
  const close = () => { f.current = null; set(null); off() }
  return {
    at,
    /** Adın düğmesi: klavye ve ekran okuyucu doğrudan açar, dokunuşun ardından gelen tıklama sayılmaz */
    open: (id) => { if (performance.now() - last.current < 700) return; openPerson(id) },
    choose: (row) => { close(); openPerson(TEAM[row].id) },
    /** Ad sütunundaysa dokunuşu üstlenir */
    down: (ev, x, y) => {
      if (at) { last.current = performance.now(); close(); return true }
      if (ev.pointerType !== "touch" || x >= eng.current.box.left) return false
      const q = aim(y), [row, v] = q.l[q.k] ?? [], open = names.current.get(OPEN) ?? Infinity
      if (row == null || Math.abs(v - y) > Math.min(24, Math.abs(open - y))) return false // Sahipsiz bir kişi değildir
      const gap = Math.min(...[q.k - 1, q.k + 1].map((i) => (q.l[i] ? Math.abs(q.l[i][1] - v) : 99)))
      last.current = performance.now(); f.current = { y, row, t: last.current, slid: false, wide: gap >= WIDE }
      if (!f.current.wide) show(q)
      return true
    },
    move: (y) => {
      const q = f.current
      if (!q) return false
      if (Math.abs(y - q.y) > 6) q.slid = true
      if (q.slid && !q.wide) { const n = aim(y), r = n.l[n.k][0]; if (r !== q.row) { q.row = r; tap(4); show(n) } }
      return true
    },
    up: (ev) => {
      const q = f.current
      if (!q) return false
      f.current = null; last.current = performance.now()
      if (ev.type === "pointercancel") close()
      else if (q.wide ? !q.slid : q.slid || last.current - q.t > HELD) { close(); openPerson(TEAM[q.row].id) }
      return true
    },
  }
}
export function Loupe({ at, choose, D, h, box }) {
  const i = at.rows.indexOf(at.row), tall = at.rows.length * ROW + 12, top = clamp(at.y - 6 - (i + 0.5) * ROW, 64, h - box.bottom - tall)
  return (
    <div className="pl-loupe" style={{ left: box.left - 2, top, "--ray": `${at.y - top}px` }}>
      {at.rows.map((r) => {
        const t = TEAM[r], hot = D.bulges().find((b) => b.p === t.id), v = hot?.peak ?? D.person(t.id).occupancy
        return <button key={r} type="button" aria-current={r === at.row || undefined} onClick={() => choose(r)}><Face name={t.name} photo={t.photo} size={r === at.row ? 34 : 26} tip={false} /><b>{t.first}</b><em data-tone={hot ? (v >= 1.2 ? "bad" : "warn") : undefined}>{pct(v)}</em></button>
      })}
    </div>
  )
}
