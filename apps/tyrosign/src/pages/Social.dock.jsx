// Dok: sekiz sanat ailesi, palet damlaları ve zar. Zar yeni bir tohum atar; aynı tohum her zaman aynı eseri verir.
import { useRef, useState } from "react"
import { hash, useCalm } from "@tyro/ui"
import { Art, ARTS } from "../art/index.jsx"
import { PALETTES, pal } from "../brand/index.js"
import { surface } from "../state/index.js"
import { roving } from "./Card.rack.jsx"
import { KINDS } from "./Social.world.js"

export function Arts({ art, seed, palette, dark, onPick }) {
  return <div className="sgs-arts" role="radiogroup" aria-label="Sanat" data-light="sanatlar" onKeyDown={roving(ARTS.map((a) => a.id), art, onPick)}>{ARTS.map((a) => <button key={a.id} type="button" role="radio" aria-checked={art === a.id} aria-label={a.label} data-tip={a.label} tabIndex={art === a.id || (!art && a.id === ARTS[0].id) ? 0 : -1} onClick={() => onPick(a.id)}><Art kind={a.id} seed={seed} palette={palette} dark={dark} /></button>)}</div>
}
export function Drops({ palette, dark, onPick }) {
  return <div className="sgs-drops" role="radiogroup" aria-label="Palet" onKeyDown={roving(PALETTES.map((p) => p.id), palette, onPick)}>{PALETTES.map((p) => { const c = pal(p.id, dark); return <button key={p.id} type="button" role="radio" aria-checked={palette === p.id} aria-label={p.label} data-tip={p.label} tabIndex={palette === p.id || (!palette && p.id === "muhur") ? 0 : -1} onClick={() => onPick(p.id)}><i style={{ "--c": c.accent, "--d": c.second }} /></button> })}</div>
}
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }, TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }
/** Zar: basınca yuvarlanır, tohumun yüzünde durur */
export function Dice({ seed, onRoll }) {
  const [n, setN] = useState(0), face = (hash(seed) % 6) + 1, [x, y] = TURN[face], calm = useCalm(), busy = useRef(0)
  const roll = () => { const t = Date.now(); if (t - busy.current < 260) return; busy.current = t; if (!calm) setN(n + 1); onRoll() }
  return <button type="button" className="sgs-dice" data-light="zar" aria-label="Yeni eser" data-tip="Yeni eser" data-tip-k="R" onClick={roll}><span style={{ transform: `rotateX(${-20 + x + n * 360}deg) rotateY(${26 + y + n * 720}deg)` }}>{Object.entries(PIPS).map(([f, on]) => <i key={f} data-f={f}>{Array.from({ length: 9 }, (_, k) => <u key={k} data-on={on.includes(k) || undefined} />)}</i>)}</span></button>
}
/** Duvarın krokisi: dört iş gerçek oranında; dokununca oraya gidilir */
export function Plan({ map, at, onGo }) {
  const [x, y, w, h] = map.all
  return <div className="sgs-plan" role="radiogroup" aria-label="Yüzey" data-light={at ? "yuzeyler" : undefined} style={{ aspectRatio: `${w} / ${h}` }}>{KINDS.map((k) => { const [a, b, c, d] = map[k].at; return <button key={k} type="button" role="radio" aria-checked={at === k} aria-label={surface(k).label} data-tip={surface(k).label} style={{ left: `${((a - x) / w) * 100}%`, top: `${((b - y) / h) * 100}%`, width: `${(c / w) * 100}%`, height: `${(d / h) * 100}%` }} onClick={() => onGo(k)} /> })}</div>
}
