// Yapıştırma: üç resimli adım. Her pencerede ışık, basılacak yerin üstünde durur.
import { useEffect, useState } from "react"
import Settings01Icon from "@hugeicons/core-free-icons/Settings01Icon"
import { Button, Icon, isMac, Lens, Segmented } from "@tyro/ui"
import { LiveSignature } from "../desk/Live.jsx"

const WAY = {
  outlook: { label: "Yeni Outlook", rail: ["", "Hesaplar", "", ""], list: ["", "", "İmzalar", ""], path: "Ayarlar, Hesaplar, İmzalar", save: "Kaydet" },
  klasik: { label: "Eski Outlook", rail: ["", "Posta", "", ""], list: ["", "İmzalar…", "", ""], path: "Dosya, Seçenekler, Posta, İmzalar", save: "Tamam" },
  gmail: { label: "Gmail", rail: ["Genel", "", "", ""], list: ["", "", "İmza", ""], path: "Ayarlar, Genel, İmza", save: "Değişiklikleri kaydet" },
}
const Ghost = ({ of, lit }) => of.map((t, i) => <i key={i} data-lit={t && lit ? "" : undefined} data-text={t ? "" : undefined}>{t}</i>)
/** client: o an bakılan posta programı; rehber onunla açılır */
export function Paste({ open, me, client, onCopy, onHtm, onClose }) {
  const [to, setTo] = useState("outlook"), w = WAY[to]
  useEffect(() => { if (open && WAY[client]) setTo(client) }, [open, client])
  return (
    <Lens open={open} id="yapistir" title="Nasıl yapıştırılır" onClose={onClose} foot={to === "klasik" ? <><span className="ty-gap sgi-foot">İmza klasörüne koymak için</span><Button kind="ghost" onClick={onHtm}>.htm indir</Button></> : undefined}>
      <Segmented label="Program" value={to} options={Object.entries(WAY).map(([id, x]) => ({ id, label: x.label }))} onChange={setTo} />
      <ol className="sgi-steps" data-to={to}>
        <li><b>1</b><div className="sgi-sc sgi-sc-a"><span><LiveSignature identity={me} /></span></div><p><Button kind="ink" size="sm" onClick={onCopy}>Kopyala</Button></p></li>
        <li><b>2</b><div className="sgi-sc sgi-sc-b">{to === "klasik" ? <header data-old=""><u>Dosya</u><i /><i /></header> : <header><i /><u><Icon of={Settings01Icon} size={17} /></u></header>}<div className="rail"><Ghost of={w.rail} lit={to !== "outlook"} /></div><div className="list"><Ghost of={w.list} lit /></div></div><p>{w.path}</p></li>
        <li><b>3</b><div className="sgi-sc sgi-sc-c"><header>{[14, 9, 9, 12, 9].map((n, i) => <i key={i} style={{ width: n * 2 }} />)}</header><span><LiveSignature identity={me} /></span><em>{w.save}</em></div><p><kbd>{isMac ? "⌘" : "Ctrl"}</kbd><kbd>V</kbd> sonra kaydet</p></li>
      </ol>
    </Lens>
  )
}
