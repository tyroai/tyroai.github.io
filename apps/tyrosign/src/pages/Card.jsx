// Kartvizit: tek ışık altında tutulan yeni kart, arkasında elde kalan basılı deste. #/kartvizit[/deste|/indir|/telefon][?kisi=k12]
import { useEffect, useMemo, useRef, useState } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import FlipHorizontalIcon from "@hugeicons/core-free-icons/FlipHorizontalIcon"
import SmartPhone01Icon from "@hugeicons/core-free-icons/SmartPhone01Icon"
import { ME } from "@tyro/world"
import { Button, day, Dock, Hero, lightTarget, Num, parseIso, Stage, Tag, toast, useCalm, useKeys, usePhone, useTheme } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { CardFace, CARDS, PAPERS, surfaceSvg } from "../cards/index.jsx"
import { cardPath, cardUrl, SEEDS, setDesign, useIdentity, useView, view } from "../state/index.js"
import { stepZoom, useEscape, Zoomer } from "../zoom/Zoom.jsx"
import { CardLens } from "./Card.lens.jsx"
import { deckOf } from "./Card.model.js"
import { edgeOf, faceMaps } from "./Card.paper.js"
import { Papers, Rack } from "./Card.rack.jsx"
import { createScene } from "./Card.scene.js"
import "./Card.css"

/** Tarayıcıda WebGL var mı: bir kez sorulur, yoksa düz kart gösterilir */
let can; const webgl = () => { if (can === undefined) { const g = document.createElement("canvas").getContext("webgl2"); can = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext() } return can }
/** Sahneyi kurar, kimlik değiştikçe yüzleri yeniler. → [tuval, sahne, webgl var mı] */
function useCardScene(me, deck, { onSide, onHover }) {
  const canvas = useRef(null), api = useRef(null), was = useRef(null), [ok, setOk] = useState(true), [theme] = useTheme(), calm = useCalm(), phone = usePhone(), cb = useRef({}); cb.current = { onSide, onHover }
  useEffect(() => {
    if (!webgl()) { setOk(false); return undefined }
    try { api.current = createScene(canvas.current, { calm, onSide: (s) => cb.current.onSide(s), onHover: (h) => cb.current.onHover(h) }) } catch { setOk(false); return undefined }
    const box = canvas.current.parentElement, ro = new ResizeObserver(() => api.current?.size(box.clientWidth, box.clientHeight)); ro.observe(box)
    was.current = null
    return () => { ro.disconnect(); api.current?.dispose(); api.current = null }
  }, [calm])
  useEffect(() => { api.current?.theme(theme === "dark") }, [theme, calm])
  const front = useMemo(() => surfaceSvg(me, "card-front"), [me]), back = useMemo(() => surfaceSvg(me, "card-back", { url: cardUrl(me.id) }), [me])
  useEffect(() => {
    let on = true
    ;(async () => {
      const w = phone ? 1360 : 2040, a = await faceMaps(front, me, { w }), b = await faceMaps(back, me, { w, relief: a.relief })
      if (!on || !api.current) return
      const o = was.current, how = !o ? null : o.card !== me.card || o.id !== me.id ? "spin" : o.paper !== me.paper ? "sweep" : null
      api.current.card([a, b], edgeOf(me), how); if (!o) { if (view.get().side === "back") api.current.flip("back"); api.current.enter() }
      was.current = { card: me.card, paper: me.paper, id: me.id }; canvas.current?.setAttribute("data-ready", "")
    })()
    return () => { on = false }
  }, [front, back, me.paper, me.palette, phone, calm]) // eslint-disable-line
  const old = deck?.old, oldKey = old ? surfaceSvg(old, "card-front") : ""
  useEffect(() => {
    let on = true
    if (old) (async () => { const f = await faceMaps(oldKey, { ...old, paper: "mat" }, { w: 1020 }); if (on) api.current?.deck(deck.left, [f, f]) })()
    return () => { on = false }
  }, [oldKey, deck?.left, calm]) // eslint-disable-line
  return [canvas, api, ok, calm]
}

export default function Card({ parts, query, go }) {
  const id = SEEDS.has(query.kisi) ? query.kisi : ME.id, me = useIdentity(id), deck = useMemo(() => deckOf(id), [me, id]), side = useView().side, lens = parts[1] // eslint-disable-line
  const [theme] = useTheme(), dark = theme === "dark", phone = usePhone(), tone = pal(me.palette, dark)
  const [hot, setHot] = useState(null), [k, setK] = useState(1), near = k > 1.05, to = (p) => go(`kartvizit${p ? `/${p}` : ""}`, query.kisi ? { kisi: query.kisi } : undefined)
  const [canvas, api, ok, calm] = useCardScene(me, deck, { onSide: (s) => view.set({ side: s }), onHover: setHot })
  const flip = () => { api.current?.flip(); if (!ok) view.set({ side: side === "front" ? "back" : "front" }) }
  const zoom = (n) => setK(api.current?.zoom(n, null, null, true) ?? 1), fit = () => zoom(1), step = (d) => zoom(stepZoom(k, d))
  useEffect(() => { setK(api.current?.zoom(1, null, null, true) ?? 1) }, [me.card, id]) // eslint-disable-line
  useEffect(() => { api.current?.lens(lens ? 424 : 0) }, [lens, ok]) // eslint-disable-line
  useEffect(() => lightTarget("kart", () => { const b = api.current?.box(), r = canvas.current?.getBoundingClientRect(); return b && r ? { left: r.left + b.x, top: r.top + b.y, width: b.w, height: b.h } : null }), [api, canvas])
  const card = (c) => { if (c !== me.card) toast(`${CARDS.find((x) => x.id === c).label} kartı`, { undo: setDesign(id, { card: c }) }) }
  // Yaldız ve kabartma işarette yaşar: bakılan yüzde işaret yoksa kart öbür yüzüne döner
  const plated = (s) => surfaceSvg(me, `card-${s}`, { url: "." }).includes('data-ink="mark"')
  const paper = (p) => { if (p !== me.paper && p !== "mat" && !plated(side) && plated(side === "back" ? "front" : "back")) setTimeout(flip, 420); if (p !== me.paper) toast(`${PAPERS.find((x) => x.id === p).label} kâğıt`, { undo: setDesign(id, { paper: p }) }) }
  useKeys({ f: flip, "+": () => step(1), "=": () => step(1), "-": () => step(-1), 0: fit })
  useEscape(() => { if (lens || !near) return false; fit(); return true })
  // Dokunma: tek parmak çevirir, iki parmak yaklaştırır
  const touch = useRef(new Map()), pinch = useRef(0), at = (e) => { const r = canvas.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const span = () => { const [a, b] = [...touch.current.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
  const down = (e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); touch.current.set(e.pointerId, at(e)); if (touch.current.size === 2) { api.current?.up(); pinch.current = span() } else setHot(api.current?.down(...at(e))) }
  const move = (e) => { if (touch.current.has(e.pointerId)) touch.current.set(e.pointerId, at(e)); if (touch.current.size === 2) { const s = span(); setK(api.current?.zoom(s / (pinch.current || s), ...at(e)) ?? 1); pinch.current = s } else api.current?.move(...at(e)) }
  const up = (e) => { if (!touch.current.delete(e.pointerId) || touch.current.size) return; pinch.current = 0; const what = api.current?.up(); if (what === "card") flip(); if (what === "empty" && near) fit(); if (what === "deck") to("deste") }
  useEffect(() => { const el = canvas.current, f = (e) => { e.preventDefault(); setK(api.current?.zoom(Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 40 ? 0.012 : 0.0022)), ...at(e)) ?? 1) }; el?.addEventListener("wheel", f, { passive: false }); return () => el?.removeEventListener("wheel", f) }, [ok, calm]) // eslint-disable-line

  const keys = (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); api.current?.nudge(...d) } if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip() } }
  return (
    <Stage className="sgk-stage sg-desk" height="100%" style={{ "--ground": tone.ground, "--tint": tone.tint, "--deep": dark ? "#000" : tone.ink }} data-near={near || undefined} data-lens={lens ? "" : undefined}>
      {ok
        ? <canvas key={calm ? "sakin" : "canli"} ref={canvas} className="sgk-canvas" data-light="kart" data-hot={hot ?? undefined} tabIndex={0} role="button" aria-label={`Kartvizit, ${side === "back" ? "arka" : "ön"} yüz. Çevirmek için Enter`} data-tip={hot === "deck" ? `${deck.left} basılı kart` : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => api.current?.leave()} onKeyDown={keys} />
        : <button type="button" className="sgk-flat" data-light="kart" data-side={side} aria-label="Kartı çevir" onClick={flip}><CardFace identity={me} /><CardFace identity={me} side="back" /></button>}
      {deck && <Hero sub={<span className="sgk-yap"><Button size="sm" tip="Baskı dosyasını hazırla" onClick={() => to("indir")}>Yeniden bastır</Button>{deck.info.length ? <Tag tone="bad" tip={deck.info.map((x) => `${x.label}: ${x.from}`).join(" · ")}>{deck.info[0].label} eskidi</Tag> : <Tag tone="good" tip="Karttaki bilgi bugünküyle aynı">Bilgi geçerli</Tag>}</span>}>
        <button type="button" className="sgk-left" data-light="kart-kalan" data-tip={`${day(parseIso(deck.end))} gibi biter`} onClick={() => to("deste")}><Num v={deck.left} className="ty-big" unit="kart kaldı" /></button>
      </Hero>}
      {ok && <Zoomer k={k} onStep={step} onFit={fit} className={phone ? "sgz-row sgz-corner" : ""} />}
      <div className="sgk-foot">
        {phone && <Rack me={me} onPick={card} />}
        <Dock label="Kart">
          {!phone && <><Rack me={me} onPick={card} /><hr /></>}
          <Papers me={me} onPick={paper} /><hr />
          <span className="sgk-tools">
          <Button kind="ghost" icon={FlipHorizontalIcon} tip={side === "back" ? "Ön yüz" : "Arka yüz"} tipKey="F" onClick={flip} />
          <Button kind="ghost" icon={SmartPhone01Icon} tip="Dijital kart" onClick={() => to("telefon")} /></span>
          <span data-light="kart-indir"><Button kind="ink" size="sm" icon={Download04Icon} onClick={() => to("indir")}>İndir</Button></span>
        </Dock>
      </div>
      <CardLens at={lens} me={me} deck={deck} side={side} onClose={() => to("")} onOpen={(p) => (p === "ac" ? go(cardPath(id)) : to(p))} />
    </Stage>
  )
}
