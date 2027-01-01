// İmza: posta gözü. Küre imzaya bakar; bozuk yer varsa ışığını oraya tutar. Bıçağı çekince gece iner.
// Düzenle açıkken imzanın her parçasına dokunulur, yanında balonu açılır; sağdaki form aynı alanların tamamıdır. Adres: #/imza · #/imza/duzenle[?sekme=renk|sira] · #/imza/<parça> · #/imza/yapistir
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import { Button, Dock, isCalm, Menu, Segmented, toast, useKeys, useSize, usePhone, useTheme } from "@tyro/ui"
import { pal, portraitUrl } from "../brand/index.js"
import { copySignature, downloadHtm, downloadTxt, readySignature } from "../export/clipboard.js"
import { Bubble } from "../edit/Bubble.jsx"
import { PaintDrop } from "../edit/Colors.jsx"
import { Form } from "../edit/Form.jsx"
import { PARTS, SIGNATURES } from "../signatures/index.js"
import { changesOf, healthOf, keepDesign, seal, setDesign, tryDesign, useIdentity, useView, view } from "../state/index.js"
import { useCamera, useEscape, Zoomer } from "../zoom/Zoom.jsx"
import { CLIENTS } from "./Signature.dark.js"
import { Eye } from "./Signature.eye.jsx"
import { Eyeglass } from "./Signature.frames.jsx"
import { Paste } from "./Signature.paste.jsx"
import { Rack } from "./Signature.rack.jsx"
import "./Signature.css"

/** Denetimin imzadaki yeri: ışık oraya düşer */
const PLACE = { genislik: ["> div > table:last-child"], agirlik: ['[data-part="banner"]', '[data-part="photo"]', "img"], kontrast: ['[data-part="role"]', '[data-part="name"]'], altmetin: ["img"], baglanti: ['[data-part="mail"]', '[data-part="phone"]', "a"], zorunlu: ['[data-part="name"]'], afis: ['[data-part="banner"]'], koyu: ['[data-part="mark"]', "img"] }

const SIGN = ".sgi-glass > .sgi-win .sg-sign"
export default function Signature({ parts, query, go }) {
  const me = useIdentity(), v = useView(), phone = usePhone(), [theme] = useTheme(), [box, size] = useSize()
  // Düzenleme: adres parçayı taşır (balon), form geniş ekranda kendiliğinden, darda istenince açılır
  const part = Object.hasOwn(PARTS, parts[1] ?? "") ? parts[1] : null, edit = !!part || parts[1] === "duzenle", roomy = !phone && size.w >= 1040, [all, setAll] = useState(!!query.sekme), form = edit && (roomy || all), edge = form && !phone ? 424 : 0
  const tall = !phone && !edit && size.w > 0 && size.w < 720, zoom = phone ? 1 : edit ? Math.max(0.6, Math.min(1.5, (size.w - edge - 96) / 760, (size.h || 840) / 850)) : tall ? Math.min(1, size.w / 640, size.h / 1010) : Math.max(0.6, Math.min(1.5, size.w / 1230, (size.h || 840) / 850))
  const stage = useRef(null), beam = useRef(null), ready = useRef(null), [hot, setHot] = useState(null), [look, setLook] = useState({ x: -1, y: 0 })
  const checks = healthOf(me), sick = checks.filter((c) => !c.ok), at = checks.find((c) => c.id === hot) ?? sick[0] ?? null, p = pal(me.palette, theme === "dark"), variant = v.variant, client = CLIENTS.some((c) => c.id === v.client) ? v.client : "outlook"
  const rest = v.cut ?? 0.64, [day, setDay] = useState(1), cut = edit ? day : at?.id === "koyu" && hot ? 0 : rest, slow = useDeferredValue(me), photo = useMemo(() => portraitUrl(me, { size: 96 }), [me.photo, me.palette, me.slug])
  const setCut = (c) => (edit ? setDay(c) : view.set((s) => ({ ...s, cut: c, mailDark: c < 0.5 })))
  // Kopya dokunuşun içinde bitsin diye gerçek görseller önceden çizilir
  useEffect(() => { let live = true; ready.current = null; const t = setTimeout(() => readySignature(slow, variant).then((r) => { if (live) ready.current = r }, () => {}), 160); return () => { live = false; clearTimeout(t) } }, [slow, variant])

  // ── Kamera ve düzenleme ──
  const find = (q) => stage.current?.querySelector(`${SIGN} ${q}`), cam = useCamera({ body: () => stage.current?.querySelector(".sgi-glass")?.getBoundingClientRect(), home: () => (part && find(`[data-part="${part}"]`) ? find(`[data-part="${part}"]`) : find("> div"))?.getBoundingClientRect() }), near = cam.k > 1.02
  const keep = query.sekme ? { sekme: query.sekme } : undefined, pick = (x) => go(`imza/${x}`, keep, edit ? { replace: true } : undefined), shut = () => go("imza/duzenle", keep, { replace: true }), leave = () => { setAll(false); go("imza") }, start = () => go("imza/duzenle")
  const [lit, setLit] = useState({}), seen = part ?? lit.focus ?? lit.hover ?? null, onLit = (x, how) => { setLit((l) => (l[how] === x ? l : { ...l, [how]: x })); if (x && how === "focus" && part) shut() }
  const anchor = useCallback(() => { const sign = stage.current?.querySelector(`${SIGN} > div`)?.getBoundingClientRect(), q = stage.current?.querySelector(`${SIGN} [data-part="${part}"]`)?.getBoundingClientRect(); return sign ? { sign, part: q?.width ? q : sign } : null }, [part])
  const [seq, setSeq] = useState([]); useLayoutEffect(() => { if (!edit) return; const l = [...new Set([...(stage.current?.querySelectorAll(`${SIGN} [data-part]`) ?? [])].map((x) => x.dataset.part))]; setSeq((o) => (o.join() === l.join() ? o : l)) }, [edit, me, variant])
  const { fit, look: gaze } = cam
  useEffect(() => { fit() }, [fit, me.signature, client, variant, edit]) // başka tasarım, başka pencere: baştan bak
  useEffect(() => { setDay(1); setLit({}); if (!edit) setAll(false) }, [edit])
  useEffect(() => { if (query.sekme) setAll(true) }, [query.sekme])
  // Telefonda dokunulan parça okunacak kadar yaklaşır ve klavyenin üstünde kalır
  useEffect(() => { if (!phone || !edit) return undefined; const t = setTimeout(() => { const q = part && anchor()?.part; if (q) { const k = cam.k, w = q.width / k; gaze(q, Math.max(1.5, Math.min(2.6, (innerWidth * 0.78) / Math.max(60, w))), 0.5, 0.36) } else fit() }, 60); return () => clearTimeout(t) }, [phone, edit, part]) // eslint-disable-line
  // Esc: önce balon, sonra yakınlık, en son düzenleme (form kendi kapanır)
  useEscape(() => { if (part) { shut(); return true } if (near) { fit(); return true } if (edit && !form) { leave(); return true } return false })
  const gone = useRef(0), blank = (e) => { if (e.target.closest("[data-part], button, a, input, label, [role=slider], .ty-dock, .sgi-rack, .sgz")) return; if (part) shut(); else if (near) { gone.current = Date.now(); fit() } }
  const twice = (e) => { if (near || Date.now() - gone.current < 600 || e.target.closest("[data-part], [role=slider]") || !e.target.closest(".sgi-glass")) return; const b = cam.view.current.getBoundingClientRect(); cam.to(2, e.clientX - b.left, e.clientY - b.top) }

  // Işık: kürenin göz bebeğinden sorunlu yere
  useLayoutEffect(() => {
    const s = stage.current, svg = beam.current
    const place = () => {
      const q = !edit && !near && at && PLACE[at.id].map((x) => s.querySelector(`${at.id === "koyu" ? ".sgi-night" : ".sgi-glass > .sgi-win"} .sg-sign ${x}`)).find(Boolean), o = s.querySelector(".sgi-pupil"), b = s.getBoundingClientRect()
      if (!q || !o) { svg.style.opacity = 0; setLook((l) => (l.x === -0.6 ? l : { x: -0.6, y: 0.1 })); return }
      const t = q.getBoundingClientRect(), e = o.getBoundingClientRect(), ex = e.left + e.width / 2 - b.left, ey = e.top + e.height / 2 - b.top, r = { l: t.left - b.left, t: t.top - b.top, w: t.width, h: t.height }, cx = r.l + r.w / 2, cy = r.t + r.h / 2, d = Math.hypot(cx - ex, cy - ey) || 1
      // Koni: göz bebeğinin iki kenarı ile hedefin köşelerinin dış zarfı; ışık hedefi tam kaplar, taşmaz
      const nx = -(cy - ey) / d, ny = (cx - ex) / d, R = e.width * 0.3, g7 = 7
      svg.querySelector("polygon").setAttribute("points", hull([[ex + nx * R, ey + ny * R], [ex - nx * R, ey - ny * R], [r.l - g7, r.t - g7], [r.l + r.w + g7, r.t - g7], [r.l - g7, r.t + r.h + g7], [r.l + r.w + g7, r.t + r.h + g7]]).map((a) => a.map((n) => n.toFixed(1)).join(",")).join(" "))
      const spot = svg.querySelector("rect"), pad = 7; for (const [k, n] of Object.entries({ x: r.l - pad, y: r.t - pad, width: r.w + pad * 2, height: r.h + pad * 2 })) spot.setAttribute(k, n.toFixed(1))
      svg.style.opacity = 1
      setLook((l) => { const x = (cx - ex) / d, y = (cy - ey) / d; return Math.abs(l.x - x) + Math.abs(l.y - y) < 0.02 ? l : { x, y } })
    }
    place(); const id = setTimeout(place, 480); document.fonts?.ready.then(place)
    return () => clearTimeout(id)
  }, [at?.id, me, client, variant, size.w, size.h, slow, zoom, edit, near])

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
  useKeys({ c: copy, d: () => (edit ? leave() : start()), n: () => turn(), "+": () => cam.step(1), "=": () => cam.step(1), "-": () => cam.step(-1), 0: () => fit(), "[": () => step(-1), "]": () => step(1) })

  // Dar yerde (telefon, mercek açıkken, küçük pencere) boy ve dil üç noktanın içine toplanır: Kopyala hep tam görünür
  const slim = phone || (size.w > 0 && size.w - (edge || (parts[1] === "yapistir" ? 424 : 0)) < 800), sizes = [["full", "Tam", "Tam imza"], ["reply", "Yanıt", "Yanıt imzası"]], langs = [["tr", "TR", "Türkçe"], ["en", "EN", "İngilizce"], ["both", "İkisi", "İki dilde"]]
  const dusk = (edit ? day : rest) < 0.5, turn = () => setCut(dusk ? 1 : 0), setSize = (x) => view.set((s) => ({ ...s, variant: x })), setLang = (lang) => lang !== me.lang && act(langs.find(([k]) => k === lang)[2], setDesign(me.id, { lang }))
  const inside = slim ? [...sizes.map(([id, , label]) => ({ id, label, on: variant === id, run: () => setSize(id) })), "-", ...langs.map(([id, , label]) => ({ id, label, on: me.lang === id, run: () => setLang(id) })), "-", ...(phone ? [{ id: "gece", label: dusk ? "Yalnız gündüz" : "Yalnız gece", run: turn }, "-"] : [])] : []
  const say = (text, undo) => undo && !form && !phone && toast(text, { undo })
  const paint = <PaintDrop value={me.palette} dark={theme === "dark"} onTry={(id) => tryDesign(me.id, { palette: id })} onPick={(id, label) => act(`${label} paleti`, keepDesign(me.id, { palette: id }, `${label} paleti`))} side={phone ? "bottom" : "top"} />
  const editor = <Button kind={edit ? "ink" : "soft"} className="sgi-edit" icon={edit ? undefined : PencilEdit02Icon} aria-pressed={edit} tip={edit ? "Düzenlemeyi bitir" : "Her parçasını yerinde değiştir"} tipKey="D" onClick={edit ? leave : start}>{edit ? "Bitti" : "Düzenle"}</Button>
  const zoomer = <Zoomer className={phone ? "sgz-row" : ""} k={cam.k} onStep={cam.step} onFit={fit} />
  const dock = (
    <Dock flow={phone} label="İmza">
      <Segmented size="sm" label="Posta gözü" value={client} options={CLIENTS} onChange={(c) => view.set((s) => ({ ...s, client: c }))} />
      {!phone && <Button kind="ghost" icon={dusk ? Sun03Icon : Moon02Icon} tip={dusk ? "Gündüz" : "Gece"} tipKey="N" onClick={turn} />}
      {!slim && <>
        <hr />
        <Segmented size="sm" label="Boy" value={variant} options={sizes.map(([id, label]) => ({ id, label }))} onChange={setSize} />
        <hr />
        <Segmented size="sm" label="Dil" value={me.lang} options={langs.map(([id, label]) => ({ id, label }))} onChange={setLang} />
      </>}
      {!phone && <><hr />{paint}</>}
      <span className="sgi-send">
        <Menu side="top" align="end" label={slim ? "Boy, dil ve biçim" : "Başka biçim"} items={[...inside, { id: "htm", label: ".htm indir", run: save }, { id: "txt", label: ".txt indir", run: () => { downloadTxt(me, variant); toast(".txt indi") } }, { id: "nasil", label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") }]}><Button kind="ghost" icon={MoreHorizontalIcon} tip={slim ? "Boy, dil, biçim" : "Başka biçim"} /></Menu>
        {!phone && !form && <span data-light="duzenle">{editor}</span>}
        <span data-light="kopyala"><Button kind="ink" data-copy="" tip="Panoya al" tipKey="C" onClick={copy}>Kopyala</Button></span>
      </span>
    </Dock>
  )
  return (
    <>
      <section ref={(n) => { stage.current = n; box.current = n }} className="ty-stage sgi sg-desk" data-hot={hot ? "" : undefined} data-tall={tall || undefined} data-edit={edit || undefined} data-near={near || undefined} aria-label="İmza" onClick={blank} onDoubleClick={twice} style={{ "--edge": `${edge}px`, "--ground": p.ground, "--tint": p.tint, "--deep": theme === "dark" ? "#000" : p.ink, "--ink": p.ink, "--zoom": zoom, "--unzoom": 1 / zoom }}>
        {phone && <div className="sgi-quick"><span data-light="duzenle">{editor}</span>{!near && (edit ? <Button onClick={() => setAll(true)}>Tüm alanlar</Button> : paint)}<i />{zoomer}</div>}
        <div className="sgi-post" ref={cam.view} data-light="imza">
          <div className="sgi-cam" ref={cam.cam}><Eyeglass client={client} me={me} variant={variant} photo={photo} cut={cut} onCut={setCut} onPart={pick} picked={seen} edit={edit} /></div>
        </div>
        {!phone && zoomer}
        {!phone && dock}
        <svg ref={beam} className="sgi-beam" aria-hidden="true"><polygon /><rect rx="8" /></svg>
        {!edit && <div className="sgi-side">
          <div data-light="saglik"><Eye checks={checks} at={at?.id} onAt={setHot} onPick={mend} look={look} /></div>
          <div className="sgi-read" aria-live="polite">{at ? <><b>{at.label}</b><span>{at.value}</span>{at.fix && <Button kind="light" size="sm" onPointerEnter={() => setHot(at.id)} onClick={() => mend(at)}>{at.fix.label}</Button>}</> : <><b>Her yerde sağlam</b>{me.changed.length > 0 && !me.missing.length && <Button kind="light" size="sm" tip={`${me.changed.length} değişikliği yayına al`} onClick={stamp}>Mühürle</Button>}</>}</div>
        </div>}
        <Rack me={slow} now={me.signature} onPick={wear} />
      </section>
      {phone && !edit && dock}
      {part && !(form && phone) && <Bubble me={me} part={part} seq={seq} anchor={anchor} edge={edge} phone={phone} say={say} go={go} onPart={pick} onClose={shut} onAll={form ? undefined : () => setAll(true)} />}
      {form && <Form me={me} tab={query.sekme} part={part} onTab={(t) => go(parts.join("/"), t === "bilgi" ? undefined : { sekme: t }, { replace: true })} onLit={onLit} sheet={phone} say={say} go={go} onClose={roomy ? leave : () => { setAll(false); if (query.sekme) go("imza/duzenle", undefined, { replace: true }) }} />}
      <Paste open={parts[1] === "yapistir"} me={me} client={client} onCopy={copy} onHtm={save} onClose={() => go("imza")} />
    </>
  )
}
/** Dış zarf (Andrew) */
function hull(l) { l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (q) => { const o = []; for (const c of q) { while (o.length > 1) { const a = o[o.length - 2], b = o[o.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; o.pop() } o.push(c) } return o.slice(0, -1) }; return [...half(l), ...half([...l].reverse())] }
/** Kopya: imzanın bir sureti kalkar, Kopyala düğmesine iner */
function lift(s) {
  const from = s.querySelector(".sgi-glass > .sgi-win .sg-sign"), to = document.querySelector(".sgi-send [data-copy]")
  if (!from || !to || isCalm()) return
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = document.createElement("div")
  g.className = "sgi-copy"; g.append(from.firstElementChild.cloneNode(true)); Object.assign(g.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` }); g.setAttribute("aria-hidden", "true"); document.body.append(g)
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2
  g.animate([{ transform: "none", opacity: 0 }, { transform: "translateY(-14px) scale(1.02)", opacity: 1, offset: 0.24 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.3 - 30}px) scale(.55) rotate(2deg)`, opacity: 1, offset: 0.62 }, { transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(0)`, opacity: 0.4 }], { duration: 780, easing: "cubic-bezier(.5,.05,.2,1)" }).finished.finally(() => { g.remove(); to.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" }) })
}
