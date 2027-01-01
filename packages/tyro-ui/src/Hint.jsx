// TYRO'nun sayfadaki önerisi: küre, tek cümle, tek düğme. Cümleye basınca konunun kendisi aydınlanır, düğme işi yapar (geri al bildirimi uygulamadan).
import { useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { useLight } from "./Light.jsx"
import { tx } from "./lib/format.js"
import { yonetim } from "@tyro/brand/tyroYonetim.js"

const KEY = "tyro-ipucu", today = () => new Date().toISOString().slice(0, 10)
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {} } catch { return {} } }

/**
 * of: uygulamanın içgörüsü { id, text, at, before, action: { label, run } } ya da bunların listesi (kapatılmamış ilki görünür)
 * Kapatılan öneri o gün bir daha çıkmaz. Öneri yoksa hiçbir şey çizilmez.
 */
export function Hint({ of }) {
  const [shut, setShut] = useState(read), { light } = useLight(), x = [of].flat().find((h) => h && shut[h.id] !== today())
  if (!x || !yonetim().tyro.oneri) return null // yönetim panelinden kapatılabilir
  const close = () => { const n = { ...Object.fromEntries(Object.entries(shut).filter(([, d]) => d === today())), [x.id]: today() }; setShut(n); try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* özel pencere */ } }
  return (
    <aside className="fv-ipucu" aria-label={tx("TYRO'nun önerisi", "TYRO's suggestion")} key={x.id}>
      <Orb size={30} />
      {x.at ? <button type="button" className="fv-ipucu-yazi" data-tip={tx("Yerini göster", "Show me")} onClick={() => light([x])}>{x.text}</button> : <p className="fv-ipucu-yazi">{x.text}</p>}
      <div className="fv-ipucu-is">
        {x.action && <Button kind="light" size="sm" onClick={x.action.run}>{x.action.label}</Button>}
        <Button kind="ghost" size="sm" icon={Cancel01Icon} tip={tx("Bugünlük kapat", "Hide for today")} aria-label={tx("Bugünlük kapat", "Hide for today")} onClick={close} />
      </div>
    </aside>
  )
}
