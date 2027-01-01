// İmza parçasının merceği: büyütecin altında gerçek parça (solu gündüz, sağı gece), altında alanı, görünürlüğü ve sırası.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon"
import { Button, Field, Input, Lens, Select, Switch, toast } from "@tyro/ui"
import { linesOf, PARTS, signatureHtml } from "../signatures/index.js"
import { LiveSignature } from "../desk/Live.jsx"
import { campaigns, cancelField, clearPhoto, commitField, moveOrder, OFFICES, setDesign, setFields, setPhoto, toggleHidden, typeField, useView } from "../state/index.js"
import { CLIENTS, through } from "./Signature.dark.js"

/** Büyüteç: parçayı ortaya getirir ve ne kadar sığıyorsa o kadar büyütür */
function Loupe({ me, part, off }) {
  const v = useView(), client = CLIENTS.some((c) => c.id === v.client) ? v.client : "outlook", ref = useRef(null), [at, setAt] = useState(null)
  const raw = useMemo(() => signatureHtml(off ? { ...me, hidden: me.hidden.filter((x) => x !== part) } : me), [me, part, off]), D = 264
  useLayoutEffect(() => {
    const root = ref.current?.querySelector(".sg-sign > div"), q = root?.querySelector(`[data-part="${part}"]`)
    if (!q) { setAt(null); return }
    const a = root.getBoundingClientRect(), z = a.width / root.offsetWidth || 1, range = document.createRange(); range.selectNodeContents(q)
    const t = q.nodeName === "IMG" ? q.getBoundingClientRect() : range.getBoundingClientRect(), w = Math.max(20, t.width / z), h = Math.max(14, t.height / z)
    setAt({ x: (t.left - a.left) / z + w / 2, y: (t.top - a.top) / z + h / 2, k: Math.min(3.4, (D * 0.78) / w, (D * 0.5) / h) })
  }, [raw, part])
  const own = +(raw.match(/width="(\d+)"/)?.[1] ?? 600), pane = (dark) => <div className={dark ? "sgi-lo-n" : "sgi-lo-d"} style={dark ? { background: CLIENTS.find((c) => c.id === client).dark } : undefined}><div style={{ width: own, transform: at ? `translate(${D / 2 - at.x * at.k}px, ${D / 2 - at.y * at.k}px) scale(${at.k})` : `translate(0, ${D / 3}px) scale(${D / own})` }}><LiveSignature identity={me} html={through(raw, client, dark)} /></div></div>
  return <div ref={ref} className="sgi-loupe" data-off={off || undefined} style={{ "--d": `${D}px` }} aria-hidden="true"><div>{pane(false)}{pane(true)}<i /></div></div>
}
/** Kayıttaki yazı alanı: yazınca imza canlı değişir, Enter bitirir, Esc vazgeçer */
function Live({ me, k, label, auto, ...rest }) {
  const end = () => { const undo = commitField(me.id, k); if (undo) toast(`${label} her yerde değişti`, { undo }) }, ref = useRef(null)
  useEffect(() => { if (auto && matchMedia("(hover: hover)").matches) ref.current?.querySelector("input").focus({ preventScroll: true }) }, [auto])
  return <div ref={ref}><Field label={label}><Input value={me[k] ?? ""} onChange={(x) => typeField(me.id, k, x)} onBlur={end} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancelField(); e.currentTarget.blur() } }} {...rest} /></Field></div>
}
/** Sıra: imzanın satırları. Tut, yerine bırak; seçili satır oklarla yürür */
function Order({ me, part, go }) {
  const box = useRef(null), text = Object.fromEntries(linesOf({ ...me, hidden: [] }).map((r) => [r.part, r.text]))
  const shift = (id, by) => { const undo = moveOrder(me.id, id, by); if (undo) toast(`${PARTS[id]} yer değişti`, { undo }) }
  const down = (e, id) => {
    if (e.button) return
    const el = e.currentTarget, rows = [...box.current.children], from = rows.indexOf(el), y0 = e.clientY, H = el.offsetHeight + 4; let to = from, far = false
    const move = (x) => { const dy = x.clientY - y0; if (!far && Math.abs(dy) < 5) return; if (!far) { far = true; el.dataset.held = "" } to = Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / H))); el.style.transform = `translateY(${dy}px)`; rows.forEach((r, i) => { if (r !== el) r.style.transform = i > from && i <= to ? `translateY(${-H}px)` : i < from && i >= to ? `translateY(${H}px)` : "" }) }
    const up = (x) => {
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); delete el.dataset.held
      box.current.dataset.still = ""; rows.forEach((r) => { r.style.transform = "" }); requestAnimationFrame(() => requestAnimationFrame(() => { if (box.current) delete box.current.dataset.still }))
      if (!far) return
      if (x.type === "pointerup") el.addEventListener("click", (c) => c.stopPropagation(), { once: true, capture: true }); setTimeout(() => el.blur(), 0)
      if (x.type === "pointerup" && to !== from) { const o = [...me.order]; o.splice(to, 0, o.splice(from, 1)[0]); toast(`${PARTS[id]} yer değişti`, { undo: setDesign(me.id, { order: o }, "Sıra değişti") }) }
    }
    if (e.pointerType !== "touch") el.setPointerCapture(e.pointerId)
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up)
  }
  return <div ref={box} className="sgi-order" role="listbox" aria-label="Sıra">{me.order.map((id) => <button key={id} type="button" role="option" aria-selected={id === part} data-off={me.hidden.includes(id) || undefined} onPointerDown={(e) => down(e, id)} onClick={() => go(`imza/${id}`)} onKeyDown={(e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); shift(id, d) } }}><b>{PARTS[id]}</b><span>{text[id] ?? "Boş"}</span></button>)}</div>
}
function Photo({ me }) {
  const file = useRef(null), put = async (f) => { if (!f) return; try { toast("Fotoğraf her yerde değişti", { undo: await setPhoto(me.id, f) }) } catch { toast("Bu görsel açılamadı", { tone: "bad" }) } }
  return <div className="ty-row"><Button onClick={() => file.current.click()}>Fotoğraf seç</Button>{me.photo && <Button kind="ghost" onClick={() => toast("Fotoğraf kaldırıldı", { undo: clearPhoto(me.id) })}>Kaldır</Button>}<input ref={file} type="file" accept="image/*" hidden onChange={(e) => { put(e.target.files[0]); e.target.value = "" }} /></div>
}
const Row = ({ label, children }) => <div className="sgi-set"><span>{label}</span>{children}</div>
const TEXT = { name: "name", phone: "phone", mail: "mail", linkedin: "linkedin" }

export function PartLens({ part, me, go, onClose }) {
  const ok = Object.hasOwn(PARTS, part ?? "")
  if (!ok) return null
  const off = me.hidden.includes(part), i = me.order.indexOf(part), need = me.required?.includes(part), say = (t, undo) => undo && toast(t, { undo })
  const banners = campaigns().filter((c) => c.phase === "live"), mode = me.bannerMode ?? "auto"
  return (
    <Lens open id={part} title={PARTS[part]} onClose={onClose} actions={i >= 0 && <><Button kind="ghost" icon={ArrowUp01Icon} tip="Yukarı al" disabled={i === 0} onClick={() => say(`${PARTS[part]} yukarı`, moveOrder(me.id, part, -1))} /><Button kind="ghost" icon={ArrowDown01Icon} tip="Aşağı al" disabled={i === me.order.length - 1} onClick={() => say(`${PARTS[part]} aşağı`, moveOrder(me.id, part, 1))} /></>}>
      <Loupe me={me} part={part} off={off} />
      {TEXT[part] && <Live key={part} me={me} k={TEXT[part]} label={PARTS[part]} auto inputMode={part === "phone" ? "tel" : part === "mail" ? "email" : undefined} />}
      {part === "role" && <><Live me={me} k="role" label="Unvan" auto /><Live me={me} k="roleEn" label="İngilizce" /></>}
      {part === "office" && <Live me={me} k="ext" label="Dahili" auto inputMode="numeric" />}
      {(part === "office" || part === "address") && <Row label="Ofis"><Select label="Ofis" align="end" value={me.office?.id} options={OFFICES.map((o) => ({ id: o.id, label: o.address.split(", ").pop() }))} onChange={(officeId) => say("Ofis her yerde değişti", setFields(me.id, { officeId }))} /></Row>}
      {(part === "company" || part === "web") && <Row label={part === "web" ? me.web : me.companyName}><Button kind="ghost" onClick={() => go(`marka/${me.companyId}`)}>Markada aç</Button></Row>}
      {part === "photo" && <Photo me={me} />}
      {part === "qr" && <Row label="Okutan bunu görür"><Button kind="ghost" onClick={() => go("kartvizit/telefon")}>Dijital kartı aç</Button></Row>}
      {part === "mark" && <Row label="Koyuda zemini"><Switch label="Koyuda zemini" on={!!me.darkSafe} onChange={(x) => say(x ? "Koyu tema onarıldı" : "Zemin kaldırıldı", setDesign(me.id, { darkSafe: x }))} /></Row>}
      {part === "banner" && <Row label="Afiş"><Select label="Afiş" align="end" value={mode} options={[{ id: "auto", label: "Yayındaki" }, ...banners.map((c) => ({ id: c.id, label: c.title })), ...(mode !== "auto" && mode !== "none" && !banners.some((c) => c.id === mode) ? [{ id: mode, label: me.banner?.title ?? mode }] : []), { id: "none", label: "Afişsiz" }]} onChange={(banner) => say("Afiş değişti", setDesign(me.id, { banner }))} /></Row>}
      {part !== "name" && <Row label={need ? "Görünsün, zorunlu" : "Görünsün"}><Switch label="Görünsün" on={!off} onChange={() => say(off ? `${PARTS[part]} görünüyor` : `${PARTS[part]} gizlendi`, toggleHidden(me.id, part))} /></Row>}
      {i >= 0 && <Order me={me} part={part} go={go} />}
    </Lens>
  )
}
