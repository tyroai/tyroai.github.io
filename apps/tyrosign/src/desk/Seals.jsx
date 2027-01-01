// Sürümler: ipe dizili mühürler. Bir mühre dokununca masa o güne döner; "Bu hâle dön" onu yeniden yayımlar.
import { useEffect, useRef } from "react"
import { day, Button, Lens, monthYear, toast } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { closingText, SIGNATURES } from "../signatures/list.js"
import { changesOf, discardDraft, revertTo, sealsOf, useSign } from "../state/index.js"
import { wax, waxSpec } from "./Envelope.jsx"

/** Tek mühür resmi; imleç üstünden geçerken ışığı döner */
export function SealImage({ spec, size = 84, cracks = 0 }) {
  const cv = useRef(null), key = JSON.stringify(spec), light = useRef((x, y) => {})
  useEffect(() => { let on = true; wax(spec).then((m) => { if (!on) return; light.current = (lx, ly) => { const c = cv.current; if (!c) return; const g = c.getContext("2d"), was = m.paint({ lx, ly, cracks: Array.from({ length: cracks }, () => 1) }); g.clearRect(0, 0, 320, 320); g.drawImage(was, 0, 0) }; light.current(-0.6, -0.7) }); return () => { on = false } }, [key, cracks]) // eslint-disable-line
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); light.current((e.clientX - r.left) / r.width * 2.4 - 1.2, (e.clientY - r.top) / r.height * 2.4 - 1.2) }
  return <canvas ref={cv} className="sgm-seal" width={320} height={320} style={{ width: size, height: size }} onPointerMove={move} onPointerLeave={() => light.current(-0.6, -0.7)} />
}
const NAME = { palette: (v) => (v ? pal(v).label : undefined), closing: (v) => closingText(v) || "Yok", signature: (v) => SIGNATURES.find((s) => s.id === v)?.label, lang: (v) => ({ tr: "Türkçe", en: "İngilizce", both: "İki dil" })[v], darkSafe: (v) => (v ? "Açık" : "Kapalı"), hidden: (v) => (v.length ? `${v.length} alan` : "Yok"), banner: (v) => ({ auto: "Yayındaki", none: "Yok" })[v] ?? "Sabit" }
export const say = (key, v) => NAME[key]?.(v ?? "") ?? (Array.isArray(v) || ["photo", "seed", "card", "art", "paper", "companyId", "officeId"].includes(key) ? null : String(v ?? ""))
/** Fark satırı: eski → yeni; palet ise iki damla */
export const Diff = ({ c }) => <li><span>{c.label}</span>{c.key === "palette" ? <b><i className="sgm-tone" style={{ background: pal(c.from ?? "muhur").accent }} /><i className="sgm-tone" style={{ background: pal(c.to ?? "muhur").accent }} /></b> : <b>{say(c.key, c.to) ?? "Yeni"}</b>}</li>

export function Seals({ open, me, peek, onPeek, onClose }) {
  useSign()
  if (!open) return null
  const list = [...sealsOf(me.id)].reverse(), draft = changesOf(me.id), at = list.find((s) => s.no === peek)
  const back = () => { const r = revertTo(me.id, peek); onPeek(null); if (r) toast(`${peek}. sürüme dönüldü`, { undo: r.undo }) }
  return (
    <Lens open id="surumler" title="Sürümler" onClose={onClose} foot={peek && peek !== list[0]?.no ? <><Button kind="ink" onClick={back}>Bu hâle dön</Button><Button kind="ghost" onClick={() => onPeek(null)}>Bugüne dön</Button></> : draft.length > 0 ? <Button onClick={() => { const undo = discardDraft(me.id); if (undo) toast("Yayındaki hâle dönüldü", { undo }) }}>Yayındaki hâle dön</Button> : undefined}>
      <ol className="sgm-line">
        {draft.length > 0 && <li data-draft><span className="sgm-wet" style={{ "--tone": pal(me.palette).accent }} /><div><b>Yayında değil</b><ul>{draft.slice(0, 5).map((c) => <Diff key={c.key} c={c} />)}</ul></div></li>}
        {list.map((s, k) => {
          const old = list[k + 1]?.content, live = k === 0
          return (
            <li key={s.no}>
              <button type="button" aria-pressed={at ? s.no === peek : live} aria-label={`Sürüm ${s.no}, ${day(s.at)}`} onClick={() => onPeek(live ? null : s.no)}>
                <SealImage spec={waxSpec(me.id, s.content, s.no)} size={live ? 104 : 80} cracks={live ? Math.min(5, draft.length) : 0} />
                <span><b>{s.reason}</b><small>{Date.now() - new Date(s.at) > 25e9 ? monthYear(s.at) : day(s.at)}{live ? ", yayında" : ""}</small>{old && s.content.role !== old.role && <small>{s.content.role}</small>}</span>
                <em>{s.no}</em>
              </button>
            </li>
          )
        })}
      </ol>
    </Lens>
  )
}
