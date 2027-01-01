// İmza: posta gözü. Küre imzaya bakar; bozuk yer varsa ışığını oraya tutar. Bıçağı çekince gece iner. Adres: #/imza · #/imza/<parça> · #/imza/yapistir
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import { Button, Dock, isCalm, Menu, Segmented, toast, useKeys, useSize, usePhone, useTheme } from "@tyro/ui"
import { pal, portraitUrl } from "../brand/index.js"
import { copySignature, downloadHtm, downloadTxt, readySignature } from "../export/clipboard.js"
import { SIGNATURES } from "../signatures/index.js"
import { changesOf, healthOf, seal, setDesign, useIdentity, useView, view } from "../state/index.js"
import { CLIENTS } from "./Signature.dark.js"
import { Eye } from "./Signature.eye.jsx"
import { Eyeglass } from "./Signature.frames.jsx"
import { PartLens } from "./Signature.lens.jsx"
import { Paste } from "./Signature.paste.jsx"
import { Rack } from "./Signature.rack.jsx"
import "./Signature.css"

/** Denetimin imzadaki yeri: ışık oraya düşer */
const PLACE = { genislik: ["table"], agirlik: ['[data-part="banner"]', '[data-part="photo"]', "img"], kontrast: ['[data-part="role"]', '[data-part="name"]'], altmetin: ["img"], baglanti: ['[data-part="mail"]', '[data-part="phone"]', "a"], zorunlu: ['[data-part="name"]'], afis: ['[data-part="banner"]'], koyu: ['[data-part="mark"]', "img"] }

export default function Signature({ parts, go }) {
  const me = useIdentity(), v = useView(), phone = usePhone(), [theme] = useTheme(), [box, size] = useSize()
  const tall = !phone && size.w > 0 && size.w < 720, zoom = phone ? 1 : tall ? Math.min(1, size.w / 640, size.h / 1010) : Math.max(0.6, Math.min(1.5, size.w / 1230, (size.h || 840) / 850))
  const stage = useRef(null), beam = useRef(null), ready = useRef(null), [hot, setHot] = useState(null), [look, setLook] = useState({ x: -1, y: 0 })
  const checks = healthOf(me), sick = checks.filter((c) => !c.ok), at = checks.find((c) => c.id === hot) ?? sick[0] ?? null, p = pal(me.palette, theme === "dark"), variant = v.variant, client = CLIENTS.some((c) => c.id === v.client) ? v.client : "outlook"
  const rest = v.cut ?? 0.64, cut = at?.id === "koyu" && hot ? 0 : rest, slow = useDeferredValue(me), photo = useMemo(() => portraitUrl(me, { size: 96 }), [me.photo, me.palette, me.slug])
  const setCut = (c) => view.set((s) => ({ ...s, cut: c, mailDark: c < 0.5 }))
  // Kopya dokunuşun içinde bitsin diye gerçek görseller önceden çizilir
  useEffect(() => { let live = true; ready.current = null; readySignature(slow, variant).then((r) => { if (live) ready.current = r }, () => {}); return () => { live = false } }, [slow, variant])

  // Işık: kürenin göz bebeğinden sorunlu yere
  useLayoutEffect(() => {
    const s = stage.current, svg = beam.current
    const place = () => {
      const q = at && PLACE[at.id].map((x) => s.querySelector(`${at.id === "koyu" ? ".sgi-night" : ".sgi-glass > .sgi-win"} .sg-sign ${x}`)).find(Boolean), o = s.querySelector(".sgi-pupil"), b = s.getBoundingClientRect()
      if (!q || !o) { svg.style.opacity = 0; setLook((l) => (l.x === -0.6 ? l : { x: -0.6, y: 0.1 })); return }
      const t = q.getBoundingClientRect(), e = o.getBoundingClientRect(), ex = e.left + e.width / 2 - b.left, ey = e.top + e.height / 2 - b.top, r = { l: t.left - b.left, t: t.top - b.top, w: t.width, h: t.height }, cx = r.l + r.w / 2, cy = r.t + r.h / 2, d = Math.hypot(cx - ex, cy - ey) || 1
      // Koni: göz bebeğinin iki kenarı ile hedefin köşelerinin dış zarfı; ışık hedefi tam kaplar, taşmaz
      const nx = -(cy - ey) / d, ny = (cx - ex) / d, R = e.width * 0.3, g7 = 7
      svg.querySelector("polygon").setAttribute("points", hull([[ex + nx * R, ey + ny * R], [ex - nx * R, ey - ny * R], [r.l - g7, r.t - g7], [r.l + r.w + g7, r.t - g7], [r.l - g7, r.t + r.h + g7], [r.l + r.w + g7, r.t + r.h + g7]]).map((a) => a.map((n) => n.toFixed(1)).join(",")).join(" "))
      const g = svg.querySelector("linearGradient"); for (const [k, n] of Object.entries({ x1: ex, y1: ey, x2: cx, y2: cy })) g.setAttribute(k, n.toFixed(1))
      const spot = svg.querySelector("rect"), pad = 7; for (const [k, n] of Object.entries({ x: r.l - pad, y: r.t - pad, width: r.w + pad * 2, height: r.h + pad * 2 })) spot.setAttribute(k, n.toFixed(1))
      svg.style.opacity = 1
      setLook((l) => { const x = (cx - ex) / d, y = (cy - ey) / d; return Math.abs(l.x - x) + Math.abs(l.y - y) < 0.02 ? l : { x, y } })
    }
    place(); const id = setTimeout(place, 480); document.fonts?.ready.then(place)
    return () => clearTimeout(id)
  }, [at?.id, me, client, variant, size.w, size.h, slow, zoom])

  const act = (text, undo) => undo && toast(text, { undo })
  // Sağlam dilime dokununca ışık orada kalır (parmakla da okunur), bozuk olan onarılır
  const mend = (c) => { if (c.ok) { setHot(c.id); return } setHot(null); act(`${c.label} onarıldı`, c.fix.run()) }
  const stamp = () => { const r = seal(me.id, changesOf(me.id).map((c) => c.label).slice(0, 2).join(", ")); if (r) act(`Sürüm ${r.no} yayında`, r.undo) }
  const wear = (id) => id !== me.signature && act(`${SIGNATURES.find((x) => x.id === id).label} imzası`, setDesign(me.id, { signature: id }))
  const step = (d) => { const i = SIGNATURES.findIndex((x) => x.id === me.signature); wear(SIGNATURES[(i + d + SIGNATURES.length) % SIGNATURES.length].id) }
  const copy = async () => {
    const way = await copySignature(ready.current ?? (await readySignature(me, variant)), me.lang)
    if (!way) return toast("Tarayıcı panoyu açmadı", { tone: "bad", action: { label: ".htm indir", run: save } })
    lift(stage.current)
    return toast(way === "rich" ? "İmza panoda" : "Yalnız metin kopyalandı", { ms: 6000, tone: way === "rich" ? undefined : "bad", action: { label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") } })
  }
  const save = async () => { downloadHtm(me, variant, ready.current ?? (await readySignature(me, variant))); toast(".htm indi") }
  useKeys({ c: copy, n: () => setCut(rest < 0.5 ? 1 : 0), "[": () => step(-1), "]": () => step(1) })

  // Dar yerde (telefon, mercek açıkken, küçük pencere) boy ve dil üç noktanın içine toplanır: Kopyala hep tam görünür
  const slim = phone || (size.w > 0 && size.w - (parts[1] ? 424 : 0) < 656), sizes = [["full", "Tam", "Tam imza"], ["reply", "Yanıt", "Yanıt imzası"]], langs = [["tr", "TR", "Türkçe"], ["en", "EN", "İngilizce"], ["both", "İkisi", "İki dilde"]]
  const turn = () => setCut(rest < 0.5 ? 1 : 0), setSize = (x) => view.set((s) => ({ ...s, variant: x })), setLang = (lang) => lang !== me.lang && act(langs.find(([k]) => k === lang)[2], setDesign(me.id, { lang }))
  const inside = slim ? [...sizes.map(([id, , label]) => ({ id, label, on: variant === id, run: () => setSize(id) })), "-", ...langs.map(([id, , label]) => ({ id, label, on: me.lang === id, run: () => setLang(id) })), "-", ...(phone ? [{ id: "gece", label: rest < 0.5 ? "Yalnız gündüz" : "Yalnız gece", run: turn }, "-"] : [])] : []
  const dock = (
    <Dock flow={phone} label="İmza">
      <Segmented size="sm" label="Posta gözü" value={client} options={CLIENTS} onChange={(c) => view.set((s) => ({ ...s, client: c }))} />
      {!phone && <Button kind="ghost" icon={rest < 0.5 ? Sun03Icon : Moon02Icon} tip={rest < 0.5 ? "Gündüz" : "Gece"} tipKey="N" onClick={turn} />}
      {!slim && <>
        <hr />
        <Segmented size="sm" label="Boy" value={variant} options={sizes.map(([id, label]) => ({ id, label }))} onChange={setSize} />
        <hr />
        <Segmented size="sm" label="Dil" value={me.lang} options={langs.map(([id, label]) => ({ id, label }))} onChange={setLang} />
      </>}
      <span className="sgi-send" data-light="kopyala">
        <Menu side="top" align="end" label={slim ? "Boy, dil ve biçim" : "Başka biçim"} items={[...inside, { id: "htm", label: ".htm indir", run: save }, { id: "txt", label: ".txt indir", run: () => { downloadTxt(me, variant); toast(".txt indi") } }, { id: "nasil", label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") }]}><Button kind="ghost" icon={MoreHorizontalIcon} tip={slim ? "Boy, dil, biçim" : "Başka biçim"} /></Menu>
        <Button kind="ink" tip="Panoya al" tipKey="C" onClick={copy}>Kopyala</Button>
      </span>
    </Dock>
  )
  return (
    <>
      <section ref={(n) => { stage.current = n; box.current = n }} className="ty-stage sgi sg-desk" data-hot={hot ? "" : undefined} data-tall={tall || undefined} aria-label="İmza" style={{ "--ground": p.ground, "--tint": p.tint, "--deep": theme === "dark" ? "#000" : p.ink, "--ink": p.ink, "--zoom": zoom, "--unzoom": 1 / zoom }}>
        <i className="sgi-pool" aria-hidden="true" />
        <div className="sgi-post" data-light="imza">
          <Eyeglass client={client} me={me} variant={variant} photo={photo} cut={cut} onCut={setCut} onPart={(x) => go(`imza/${x}`)} picked={parts[1]} />
        </div>
        {!phone && dock}
        <svg ref={beam} className="sgi-beam" aria-hidden="true"><defs><linearGradient id="sgi-ray" gradientUnits="userSpaceOnUse"><stop offset="0" className="a" /><stop offset="1" className="b" /></linearGradient></defs><polygon fill="url(#sgi-ray)" /><rect rx="8" /></svg>
        <div className="sgi-side">
          <div data-light="saglik"><Eye checks={checks} at={at?.id} onAt={setHot} onPick={mend} look={look} /></div>
          <div className="sgi-read" aria-live="polite">{at ? <><b>{at.label}</b><span>{at.value}</span>{at.fix && <Button kind="light" size="sm" onPointerEnter={() => setHot(at.id)} onClick={() => mend(at)}>{at.fix.label}</Button>}</> : <><b>Her yerde sağlam</b>{me.changed.length > 0 && !me.missing.length && <Button kind="light" size="sm" tip={`${me.changed.length} değişikliği yayına al`} onClick={stamp}>Mühürle</Button>}</>}</div>
        </div>
        <Rack me={slow} now={me.signature} onPick={wear} />
      </section>
      {phone && dock}
      <PartLens part={parts[1]} me={me} go={go} onClose={() => go("imza")} />
      <Paste open={parts[1] === "yapistir"} me={me} onCopy={copy} onHtm={save} onClose={() => go("imza")} />
    </>
  )
}
/** Dış zarf (Andrew) */
function hull(l) { l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (q) => { const o = []; for (const c of q) { while (o.length > 1) { const a = o[o.length - 2], b = o[o.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; o.pop() } o.push(c) } return o.slice(0, -1) }; return [...half(l), ...half([...l].reverse())] }
/** Kopya: imzanın bir sureti kalkar, Kopyala düğmesine iner */
function lift(s) {
  const from = s.querySelector(".sgi-glass > .sgi-win .sg-sign"), to = document.querySelector(".sgi-send .ty-btn[data-kind='ink']")
  if (!from || !to || isCalm()) return
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = document.createElement("div")
  g.className = "sgi-copy"; g.append(from.firstElementChild.cloneNode(true)); Object.assign(g.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` }); g.setAttribute("aria-hidden", "true"); document.body.append(g)
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2
  g.animate([{ transform: "none", opacity: 0 }, { transform: "translateY(-14px) scale(1.02)", opacity: 1, offset: 0.24 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.3 - 30}px) scale(.55) rotate(2deg)`, opacity: 1, offset: 0.62 }, { transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(0)`, opacity: 0.4 }], { duration: 780, easing: "cubic-bezier(.5,.05,.2,1)" }).finished.finally(() => { g.remove(); to.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" }) })
}
