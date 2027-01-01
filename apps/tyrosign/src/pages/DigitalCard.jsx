// Dijital kart: ekranın kendisi karttır, tutup çevrilir. Ön yüz kişi, arka yüz karekod. Kabuksuz. #/kart/<kısa ad>?v=<farklar>&yuz=arka
import { useEffect, useMemo, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import CallIcon from "@hugeicons/core-free-icons/CallIcon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Linkedin01Icon from "@hugeicons/core-free-icons/Linkedin01Icon"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import QrCodeIcon from "@hugeicons/core-free-icons/QrCodeIcon"
import Share08Icon from "@hugeicons/core-free-icons/Share08Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { Button, Empty, toast, useCalm, useKeys, useTheme } from "@tyro/ui"
import { Art } from "../art/index.jsx"
import { Lockup, Mark, pal, portraitUrl } from "../brand/index.js"
import { saveVcf } from "../export/vcf.js"
import { qr } from "../export/qr.js"
import { cardUrl, identityFromLink, useSign } from "../state/index.js"
import "./DigitalCard.css"

const Icon = ({ of, size = 20 }) => <HugeiconsIcon icon={of} size={size} strokeWidth={1.6} />
const digits = (s) => String(s ?? "").replace(/[^\d+]/g, "")
export const copyLink = async (url) => { try { await navigator.clipboard.writeText(url); toast("Bağlantı kopyalandı") } catch { toast("Kopyalanamadı, adresi seçip kopyala", { tone: "bad" }) } }
export const shareLink = (i, url) => navigator.share?.({ title: i.name, text: `${i.name}, ${i.companyName}`, url }).catch(() => {})

/** Kart, bulunduğu kabın ölçüsünde (telefon ekranı ya da mercekteki telefon). side: "front" | "back" */
export function Pocket({ i, dark, side = "front", onSide, url, back }) {
  const p = pal(i.palette, dark), q = useMemo(() => qr(url), [url]), box = useRef(null), drag = useRef(null), calm = useCalm(), has = (k) => !i.hidden.includes(k), en = i.lang === "en"
  const acts = [
    { id: "ara", label: en ? "Call" : "Ara", icon: CallIcon, href: `tel:${digits((has("phone") && i.phone) || i.officePhone)}` }, { id: "yaz", label: en ? "Mail" : "Yaz", icon: Mail01Icon, href: `mailto:${i.mail}` },
    has("address") && { id: "yol", label: en ? "Map" : "Yol", icon: Location01Icon, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${i.address} ${i.city}`)}`, out: true }, has("linkedin") && i.linkedin && { id: "linkedin", label: "LinkedIn", icon: Linkedin01Icon, href: `https://${i.linkedin}`, out: true },
  ].filter(Boolean)
  const lines = [[(has("phone") && i.phone) || i.officePhone, `tel:${digits((has("phone") && i.phone) || i.officePhone)}`], [i.mail, `mailto:${i.mail}`], [i.web, `https://${i.web}`], has("address") && [i.address.includes(i.city) ? i.address : `${i.address}, ${i.city}`, acts.find((a) => a.id === "yol")?.href]].filter(Boolean)
  const turn = (deg, ms) => { const c = box.current.firstElementChild; c.style.transition = ms ? `transform ${ms}ms cubic-bezier(.22,1,.36,1)` : "none"; c.style.transform = `rotateY(${deg}deg)` }
  const spin = useRef(side === "back" ? 180 : 0)
  useEffect(() => { const want = side === "back" ? 1 : 0; if (Math.abs((spin.current / 180) % 2) !== want) spin.current += 180; turn(spin.current, calm ? 0 : 760) }, [side, calm])
  // Yana çekince kart döner; bırakınca en yakın yüze oturur
  const down = (e) => { if (e.button) return; drag.current = { x: e.clientX, y: e.clientY, on: false, d: 0, w: box.current.clientWidth } }
  const move = (e) => { const g = drag.current; if (!g) return; const dx = e.clientX - g.x; if (!g.on) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.on = true; box.current.setPointerCapture(e.pointerId) } g.d = (dx / g.w) * 165; turn(spin.current + g.d, 0) }
  const up = () => { const g = drag.current; drag.current = null; if (!g?.on) return; box.current.dataset.moved = "1"; setTimeout(() => { if (box.current) delete box.current.dataset.moved }, 0); if (Math.abs(g.d) > 38) { spin.current += Math.sign(g.d) * 180; turn(spin.current, 620); onSide(side === "back" ? "front" : "back") } else turn(spin.current, 420) }
  const vars = { "--g": p.ground, "--t": p.tint, "--s": p.second, "--a": p.accent, "--ai": p.accentInk, "--i": p.ink, "--m": p.muted, "--l": p.line, "--on": p.onAccent }
  return (
    <div className="sgd-box" ref={box} style={vars} data-dark={dark || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={(e) => { if (box.current.dataset.moved) { e.preventDefault(); e.stopPropagation() } }}>
      <div className="sgd-card">
        <section className="sgd-face" inert={side === "back"} aria-label={i.name}>
          <div className="sgd-art"><Art kind={i.art} seed={i.seed} palette={i.palette} dark={dark} quiet={{ x: 0, y: 0.62, w: 1, h: 0.38 }} /></div>
          <header>{back && <button type="button" className="sgd-round" aria-label="Masaya dön" onClick={back}><Icon of={ArrowLeft01Icon} /></button>}<span className="sgd-lock"><Lockup company={i.companyId} size={24} color={p.accent} ink={p.ink} /></span><button type="button" className="sgd-round" aria-label="Karekodu göster" onClick={() => onSide("back")}><Icon of={QrCodeIcon} /></button></header>
          <div className="sgd-who">
            {has("photo") && <span className="sgd-pic"><img src={portraitUrl(i, { size: 320, dark })} alt={i.name} draggable="false" /></span>}
            <h1>{i.first}<br /><span>{i.last}</span></h1>
            <p><b>{en ? i.roleEn || i.role : i.role}</b><br />{i.companyName}</p>
          </div>
          <nav className="sgd-acts" aria-label="İletişim">{acts.map((a) => <a key={a.id} href={a.href} draggable="false" {...(a.out ? { target: "_blank", rel: "noreferrer" } : null)}><i><Icon of={a.icon} size={22} /></i>{a.label}</a>)}</nav>
          <ul>{lines.map(([t, href]) => <li key={t}><a href={href} draggable="false">{t}</a></li>)}</ul>
          <footer><button type="button" className="sgd-main" onClick={() => saveVcf(i).then(() => toast(en ? "Contact ready" : "Rehber kartı indi"))}><Icon of={UserAdd01Icon} />{en ? "Save contact" : "Rehbere ekle"}</button></footer>
        </section>
        <section className="sgd-face sgd-back" inert={side !== "back"} aria-label="Karekod">
          <div className="sgd-art"><Art kind={i.art} seed={i.seed} palette={i.palette} dark={!dark} /></div>
          <button type="button" className="sgd-code" aria-label="Ön yüze dön" onClick={() => onSide("front")}><svg viewBox={`-4 -4 ${q.n + 8} ${q.n + 8}`} aria-hidden="true"><path d={q.d} fill={pal(i.palette).ink} /></svg><span><Mark company={i.companyId} size={22} color={pal(i.palette).accent} />{i.name}</span></button>
          <div className="sgd-share"><button type="button" onClick={() => copyLink(url)}><Icon of={Copy01Icon} />{en ? "Copy link" : "Bağlantı"}</button>{navigator.share && <button type="button" onClick={() => shareLink(i, url)}><Icon of={Share08Icon} />{en ? "Share" : "Paylaş"}</button>}</div>
        </section>
      </div>
    </div>
  )
}
/** Sayfa doğrudan bu adresle mi açıldı: okutan kişiye uygulamaya dönüş gösterilmez */
const direct = () => /#\/?kart\//.test(performance.getEntriesByType?.("navigation")[0]?.name ?? "")

export default function DigitalCard({ parts, query, go }) {
  useSign()
  const [theme] = useTheme(), dark = theme === "dark", i = identityFromLink(parts[1] ?? "omer-gumus", query.v), [outside] = useState(direct), side = query.yuz === "arka" ? "back" : "front"
  const onSide = (s) => go(parts.join("/"), { v: query.v, yuz: s === "back" ? "arka" : undefined }, { replace: true })
  useKeys({ f: () => onSide(side === "back" ? "front" : "back"), escape: () => { if (side !== "back") return false; onSide("front"); return undefined } }, !!i)
  useEffect(() => { if (i) document.title = `${i.name}, ${i.companyName}`; return () => { document.title = "tyro Sign" } }, [i])
  if (!i) return <div className="sgd-none"><Empty action={<Button onClick={() => go("masa")}>Masaya dön</Button>}>Bu kart bulunamadı</Empty></div>
  const p = pal(i.palette, dark)
  return <main className="sgd" style={{ "--g": p.ground, "--t": p.tint, "--s": p.second, "--a": p.accent }}><Pocket i={i} dark={dark} side={side} onSide={onSide} url={query.v ? `${location.origin}${location.pathname}#/${parts.join("/")}?v=${query.v}` : cardUrl(i.id)} back={outside ? null : () => (history.length > 1 ? history.back() : go("masa"))} /></main>
}
