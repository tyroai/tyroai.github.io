// Yapıştırma: üç resimli adım. Her pencerede ışık, basılacak yerin üstünde durur.
import { useState } from "react"
import Settings01Icon from "@hugeicons/core-free-icons/Settings01Icon"
import { Button, Icon, Lens, Segmented } from "@tyro/ui"
import { LiveSignature } from "../desk/Live.jsx"

const MAC = typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform)
const WAY = {
  outlook: { rail: ["", "Hesaplar", "", ""], list: ["", "", "İmzalar", ""], save: "Kaydet" },
  gmail: { rail: ["Genel", "", "", ""], list: ["", "", "İmza", ""], save: "Değişiklikleri kaydet" },
}
const Ghost = ({ of, lit }) => of.map((t, i) => <i key={i} data-lit={t && lit ? "" : undefined} data-text={t ? "" : undefined}>{t}</i>)
export function Paste({ open, me, onCopy, onHtm, onClose }) {
  const [to, setTo] = useState("outlook"), w = WAY[to]
  return (
    <Lens open={open} id="yapistir" title="Nasıl yapıştırılır" onClose={onClose} foot={to === "outlook" ? <><span className="ty-gap sgi-foot">Klasik Outlook</span><Button kind="ghost" onClick={onHtm}>.htm indir</Button></> : undefined}>
      <Segmented label="Program" value={to} options={[{ id: "outlook", label: "Outlook" }, { id: "gmail", label: "Gmail" }]} onChange={setTo} />
      <ol className="sgi-steps" data-to={to}>
        <li><b>1</b><div className="sgi-sc sgi-sc-a"><span><LiveSignature identity={me} /></span></div><p><Button kind="ink" size="sm" onClick={onCopy}>Kopyala</Button></p></li>
        <li><b>2</b><div className="sgi-sc sgi-sc-b"><header><i /><u><Icon of={Settings01Icon} size={17} /></u></header><div className="rail"><Ghost of={w.rail} lit={to === "gmail"} /></div><div className="list"><Ghost of={w.list} lit /></div></div><p>{to === "gmail" ? "Ayarlar, Genel, İmza" : "Ayarlar, Hesaplar, İmzalar"}</p></li>
        <li><b>3</b><div className="sgi-sc sgi-sc-c"><header>{[14, 9, 9, 12, 9].map((n, i) => <i key={i} style={{ width: n * 2 }} />)}</header><span><LiveSignature identity={me} /></span><em>{w.save}</em></div><p><kbd>{MAC ? "⌘" : "Ctrl"}</kbd><kbd>V</kbd> sonra kaydet</p></li>
      </ol>
    </Lens>
  )
}
