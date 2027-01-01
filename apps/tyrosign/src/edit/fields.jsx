// İmzanın alanları: balon da form da aynı parçaları kullanır. Yazınca imza canlı değişir, biçimi kendiliğinden düzelir.
import { useEffect, useRef, useState } from "react"
import Briefcase01Icon from "@hugeicons/core-free-icons/Briefcase01Icon"
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import Call02Icon from "@hugeicons/core-free-icons/Call02Icon"
import Camera01Icon from "@hugeicons/core-free-icons/Camera01Icon"
import Globe02Icon from "@hugeicons/core-free-icons/Globe02Icon"
import Image01Icon from "@hugeicons/core-free-icons/Image01Icon"
import Linkedin01Icon from "@hugeicons/core-free-icons/Linkedin01Icon"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import PaintBoardIcon from "@hugeicons/core-free-icons/PaintBoardIcon"
import QrCodeIcon from "@hugeicons/core-free-icons/QrCodeIcon"
import QuillWrite01Icon from "@hugeicons/core-free-icons/QuillWrite01Icon"
import SmartPhone01Icon from "@hugeicons/core-free-icons/SmartPhone01Icon"
import UserIcon from "@hugeicons/core-free-icons/UserIcon"
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon"
import ViewOffIcon from "@hugeicons/core-free-icons/ViewOffIcon"
import { Button, Icon, Select, Switch, toast } from "@tyro/ui"
import { CLOSINGS, closingText, PARTS } from "../signatures/index.js"
import { campaigns, clearPhoto, commitField, hint, live, OFFICES, SAMPLE, setDesign, setFields, setPhoto, toggleHidden, typeField } from "../state/index.js"

export const ICON = { name: UserIcon, role: Briefcase01Icon, company: Building03Icon, phone: SmartPhone01Icon, office: Call02Icon, mail: Mail01Icon, web: Globe02Icon, linkedin: Linkedin01Icon, address: Location01Icon, photo: Image01Icon, mark: PaintBoardIcon, qr: QrCodeIcon, banner: Megaphone01Icon, closing: QuillWrite01Icon }
/** Parçanın yazılan alanları */
export const KEYS = { name: ["name"], role: ["role", "roleEn"], phone: ["phone"], office: ["ext"], mail: ["mail"], linkedin: ["linkedin"] }
const MODE = { phone: "tel", mail: "email", ext: "numeric", linkedin: "url" }, AUTO = { name: "name", role: "organization-title", phone: "tel", mail: "email" }
/** Yazma durunca söylenir: kişi daha yazarken uyarı çıkmaz */
function useStill(v, ms = 650) { const [s, set] = useState(v); useEffect(() => { const t = setTimeout(() => set(v), ms); return () => clearTimeout(t) }, [v, ms]); return s === v }

/** Tek yazı alanı. Enter: bitir ve sonrakine · Esc: yazılanı geri al · onDone(undo): kaydedildi · mute: uyarıyı balon söylüyor */
export function Line({ me, k, label, auto, onNext, onPrev, onEsc, onDone, onFocus, trap, mute }) {
  const ref = useRef(null), v = me[k] ?? "", still = useStill(v), tip = still && !mute ? hint(k, v, me) : null
  const end = () => { const undo = commitField(me.id, k); if (undo) onDone?.(undo) }, ending = useRef(end); ending.current = end
  useEffect(() => { if (!auto) return; const n = ref.current; n?.focus({ preventScroll: true }); n?.select() }, [auto])
  useEffect(() => () => ending.current(), [])
  const key = (e) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); end(); if (onNext) onNext(); else e.currentTarget.blur() }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); e.currentTarget.blur(); onEsc?.() } // yazılan kalır, vazgeçmek için geri al
    if (e.key === "Tab" && trap) { const go = e.shiftKey ? onPrev : onNext; if (go) { e.preventDefault(); end(); go() } }
  }
  return (
    <div className="sgy-line">
      <input ref={ref} className="sgy-input" data-key={k} aria-label={label} value={v} placeholder={SAMPLE[k]} inputMode={MODE[k]} autoComplete={AUTO[k] ?? "off"} spellCheck={false} enterKeyHint={onNext ? "next" : "done"} aria-invalid={!!tip || undefined}
        onChange={(e) => { const t = e.target, back = /^delete/.test(e.nativeEvent.inputType ?? ""); typeField(me.id, k, live(k, t.value, t.selectionStart === t.value.length && !(back && k === "phone" && t.value.length < 5))) }} onFocus={onFocus} onBlur={end} onKeyDown={key} />
      {tip && <span className="sgy-hint" role="status">{tip.text}{tip.fix && <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => { typeField(me.id, k, tip.fix.value); end() }}>{tip.fix.label}</button>}</span>}
    </div>
  )
}
/** Göz: alan imzada görünsün mü */
export function Eye({ me, part, say }) {
  const off = me.hidden.includes(part), need = me.required?.includes(part)
  return <Button kind="ghost" className="sgy-eye" icon={off ? ViewOffIcon : ViewIcon} aria-pressed={!off} aria-label={`${PARTS[part]} imzada ${off ? "gizli" : "görünüyor"}`} tip={off ? "Göster" : need ? "Gizle, şirkette zorunlu" : "Gizle"} onClick={() => say(off ? `${PARTS[part]} görünüyor` : `${PARTS[part]} gizlendi`, toggleHidden(me.id, part))} />
}
const load = async (me, f, say) => { if (!f) return; if (!f.type?.startsWith("image/")) { toast("Bu bir görsel değil", { tone: "bad" }); return } try { say("Fotoğraf değişti", await setPhoto(me.id, f)) } catch { toast("Bu görsel açılamadı", { tone: "bad" }) } }
/** Fotoğraf: dokun ya da üstüne bırak */
export function Photo({ me, say, size = "4.5rem" }) {
  const file = useRef(null), [over, set] = useState(false)
  return (
    <div className="sgy-photo" data-over={over || undefined} style={{ "--s": size }} onDragOver={(e) => { e.preventDefault(); set(true) }} onDragLeave={() => set(false)} onDrop={(e) => { e.preventDefault(); set(false); load(me, e.dataTransfer.files[0], say) }}>
      <button type="button" aria-label={me.photo ? "Fotoğrafı değiştir" : "Fotoğraf ekle"} data-tip={me.photo ? "Değiştir ya da bırak" : "Seç ya da bırak"} onClick={() => file.current.click()}>{me.photo ? <img src={me.photo} alt="" /> : <Icon of={UserIcon} size={26} />}<span><Icon of={Camera01Icon} size={14} /></span></button>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { load(me, e.target.files[0], say); e.target.value = "" }} />
    </div>
  )
}
export const dropPhoto = (me, say) => say("Fotoğraf kaldırıldı", clearPhoto(me.id))
export const Office = ({ me, say, align = "end" }) => <Select label="Ofis" align={align} value={me.office?.id} options={OFFICES.map((o) => ({ id: o.id, label: o.name, hint: o.address.split(", ").pop() }))} onChange={(officeId) => officeId !== me.office?.id && say("Ofis değişti", setFields(me.id, { officeId }))} />
export function Banner({ me, say, align = "end" }) {
  const list = campaigns().filter((c) => c.phase === "live"), mode = me.bannerMode ?? "auto"
  return <Select label="Afiş" align={align} value={mode} options={[{ id: "auto", label: "Yayındaki" }, ...list.map((c) => ({ id: c.id, label: c.title })), ...(mode !== "auto" && mode !== "none" && !list.some((c) => c.id === mode) ? [{ id: mode, label: me.banner?.title ?? mode }] : []), { id: "none", label: "Afişsiz" }]} onChange={(banner) => say("Afiş değişti", setDesign(me.id, { banner }))} />
}
export const Safe = ({ me, say }) => <label className="sgy-safe"><span>Koyu temada zemin</span><Switch label="Koyu temada zemin" on={!!me.darkSafe} onChange={(x) => say(x ? "Koyu tema onarıldı" : "Zemin kaldırıldı", setDesign(me.id, { darkSafe: x }))} /></label>
/** Kapanış sözü: hazır dördü ya da kişinin kendi sözü; seçiliye yeniden dokununca kalkar */
export function Closing({ me, say, auto }) {
  const ready = CLOSINGS.some((c) => c.id === me.closing), own = me.closing && !ready ? me.closing : "", [text, set] = useState(own), en = me.lang === "en", pick = (v) => v !== (me.closing ?? null) && say(v ? "Kapanış değişti" : "Kapanış kalktı", setDesign(me.id, { closing: v }))
  useEffect(() => { set(own) }, [own])
  return (
    <div className="sgy-close">
      <div role="group" aria-label="Kapanış">{CLOSINGS.map((c) => <button key={c.id} type="button" className="sgy-chip" aria-pressed={me.closing === c.id} onClick={() => pick(me.closing === c.id ? null : c.id)}>{en ? c.en : c.tr}</button>)}</div>
      <input className="sgy-input" aria-label="Kendi sözün" autoFocus={auto && !me.closing && matchMedia("(hover: hover)").matches} maxLength={60} placeholder="Kendi sözün" value={text} onChange={(e) => set(e.target.value)} onBlur={() => { const v = text.trim(); if (v !== own) pick(v || null) }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); set(own); e.currentTarget.blur() } }} />
    </div>
  )
}
/** Parçanın bugünkü metni: satırda ve balonda okunur */
export const valueOf = (me, part) => ({ company: me.companyName, web: me.web, address: me.address, office: me.officePhone, mark: me.companyName, qr: "Dijital kartın", closing: closingText(me.closing, me.lang) })[part] ?? me[part] ?? ""
