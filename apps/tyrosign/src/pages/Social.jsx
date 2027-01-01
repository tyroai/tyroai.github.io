// Sosyal: dört görsel aynı duvarda, aynı ışıkta, aynı tohumdan. #/sosyal duvarın tamamı · #/sosyal/<cover|post|background|avatar> yaklaşır.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import { ME, PEOPLE } from "@tyro/world"
import { Button, Dock, Hero, Menu, Stage, toast, useKeys, usePhone, useSize, useTheme } from "@tyro/ui"
import { ARTS } from "../art/index.jsx"
import { pal } from "../brand/index.js"
import { Surface } from "../cards/index.jsx"
import { savePng } from "../export/png.js"
import { change, identity, setSocial, surface, useIdentity, useView, view } from "../state/index.js"
import { PaintDrop } from "../edit/Colors.jsx"
import { stepZoom, useEscape, Zoomer } from "../zoom/Zoom.jsx"
import { Arts, Dice, Plan } from "./Social.dock.jsx"
import { Env } from "./Social.env.jsx"
import { Editable } from "./Social.text.jsx"
import { frame, KINDS, layout, nearest, neighbour } from "./Social.world.js"
import "./Social.css"

/** Bir ya da dört işe tek adımda: geri al da tek adımdır */
const hang = (id, kinds, patch, label) => change(label, (s) => { const p = s.people[id] ?? {}; return { ...s, people: { ...s.people, [id]: { ...p, social: { ...p.social, ...Object.fromEntries(kinds.map((k) => [k, { ...p.social?.[k], ...patch }])) } } } } })
/** Duvar künyesi: lambanın yanında tek sözcük, kamera nereye giderse gitsin 13 px */
const TAG = { cover: "LinkedIn", post: "Gönderi", background: "Toplantı", avatar: "Avatar" }
const same = (l) => (l.every((x) => x === l[0]) ? l[0] : undefined)
/** Biri öne çıkınca ötekiler kenara çekilir: künye ve ortam boş duvarda okunur */
const aside = (map, kind, on, phone) => { if (!on || on === kind) return undefined; const a = map[kind].at, b = map[on].at; if (phone) return `translateY(${Math.sign(a[1] - b[1]) * 1300}px)`; return `translate(${Math.abs(a[0] - b[0]) > 600 ? Math.sign(a[0] - b[0]) * 900 : 0}px, ${Math.sign(a[1] - b[1]) * 260}px)` }
function Work({ kind, me, dark, on, at, move, onOpen, children }) {
  const [host, setHost] = useState(null), [draft, setDraft] = useState(null), own = me.social[kind] ?? {}, [x, y, w, h] = at
  const say = { title: draft?.title, sub: draft?.sub }, save = (k, v) => toast("Yazı değişti", { undo: setSocial(me.id, kind, { [k]: v || null }, "Yazı değişti") })
  return (
    <div className="sgs-work" data-kind={kind} data-on={on || undefined} style={{ left: x, top: y, width: w, height: h, transform: move }}>
      {children}
      <div className="sgs-panel" ref={setHost} tabIndex={on ? -1 : undefined} data-light={on ? "gorsel" : undefined}>
        <Surface identity={me} surface={kind} dark={dark} {...say} label={`${surface(kind).label}, ${w} × ${h}`} />
        {on ? kind !== "avatar" && <Editable host={host} me={me} kind={kind} dark={dark} svgKey={`${draft?.title}|${draft?.sub}|${own.title}|${own.sub}|${me.name}|${me.role}|${me.lang}|${own.art}|${own.palette}|${dark}`} onDraft={setDraft} onCommit={save} /> : <button type="button" className="sgs-open" aria-label={surface(kind).label} data-tip={surface(kind).label} onClick={onOpen} />}
      </div>
      <i className="sgs-lamp" aria-hidden="true" /><span className="sgs-tag" aria-hidden="true">{TAG[kind]}</span>
    </div>
  )
}

export default function Social({ parts, query, go }) {
  const me = useIdentity(), at = KINDS.includes(parts[1]) ? parts[1] : null, phone = usePhone(), map = layout(phone), [ref, { w, h }] = useSize(), [theme] = useTheme(), dark = query.koyu === "1", { ortam = true } = useView(), [busy, setBusy] = useState(false)
  const world = useRef(null), drag = useRef(null), pad = phone ? { l: 14, r: 14, t: at ? 96 : 20, b: 168 } : at ? { l: 56, r: 56, t: at === "post" ? 22 : 100, b: 104 } : { l: 40, r: 40, t: 24, b: 96 }
  const box = at ? (ortam || at === "avatar" ? map[at].see : map[at].at) : map.all, seat = frame(box, w || 1, h || 1, pad), wall = at ? frame(map.all, w || 1, h || 1, phone ? { l: 14, r: 14, t: 20, b: 168 } : { l: 40, r: 40, t: 24, b: 96 }) : seat
  // Yakınlık: kadrajın üstüne kat (z) ve kaydırma; başka işe geçince sıfırlanır
  const [eye, setEye] = useState({ at, z: 1, x: 0, y: 0 }), { z, x: ex, y: ey } = eye.at === at ? eye : { z: 1, x: 0, y: 0 }, cam = z > 1 ? { k: seat.k * z, x: ex, y: ey } : seat, camRef = useRef(cam), live = useRef(false); camRef.current = cam
  /** Ekrandaki (sx, sy) yerinde kalarak z katına; kadraj işin dışına çıkmaz */
  const look = (n, sx = w / 2, sy = h / 2, dx = 0, dy = 0, now) => { const m = Math.max(1, Math.min(3, n)), c = camRef.current, K = seat.k * m, [bx, by, bw, bh] = at ? map[at].at : box, hold = (v, a, len, mid) => Math.max(mid - (a + len) * K, Math.min(mid - a * K, v)); live.current = !!now; setEye(m <= 1.01 ? { at, z: 1, x: 0, y: 0 } : { at, z: m, x: hold(sx - ((sx - c.x) * K) / c.k + dx, bx, bw, w / 2), y: hold(sy - ((sy - c.y) * K) / c.k + dy, by, bh, h / 2) }) }
  const fit = () => look(1), back = () => { if (z > 1) fit(); else if (at) to(null) }, near = (d) => { if (!at) { if (d > 0) to(was.current ?? KINDS[0]); return } if (d < 0 && z <= 1.01) return to(null); const [bx, by, bw, bh] = map[at].at, c = camRef.current; look(stepZoom(z, d, 3), z === 1 ? c.x + (bx + bw / 2) * c.k : w / 2, z === 1 ? c.y + (by + bh / 2) * c.k : h / 2) }
  const to = (k) => go(`sosyal${k ? `/${k}` : ""}`, { koyu: dark ? 1 : undefined }), place = (dx = 0, dy = 0, live) => { const c = camRef.current, e = world.current; if (!e) return; e.style.transition = live ? "none" : ""; e.style.transform = `translate(${c.x + dx}px, ${c.y + dy}px) scale(${c.k})` }
  // İlk kadraj yerinde açılır; sonrakilere kamera kayar
  const seated = useRef(false); useLayoutEffect(() => { if (!w) return; place(0, 0, !seated.current || live.current); live.current = false; seated.current = true }, [cam.x, cam.y, cam.k]) // eslint-disable-line
  // Klavye odağı kaybolmaz: öne çıkan işe, dönünce bırakılan işe gider
  const was = useRef(at); useEffect(() => { const k = at ?? was.current; if (was.current !== at && document.activeElement === document.body) world.current?.querySelector(`[data-kind="${k}"] ${at ? ".sgs-panel" : ".sgs-open"}`)?.focus({ preventScroll: true }); was.current = at }, [at])
  // Tek iş seçiliyse yalnız ona, duvarın tamamında dördüne birden
  const scope = at ? [at] : KINDS, val = (key) => same(scope.map((k) => me.social[k]?.[key] ?? me[key])), art = val("art"), palette = val("palette"), seed = val("seed") ?? me.seed
  const set = (patch, label) => toast(label, { undo: hang(me.id, scope, patch, label) })
  const pickArt = (id) => id !== art && set({ art: id }, ARTS.find((a) => a.id === id).label), pickPal = (id) => id !== palette && set({ palette: id }, `${pal(id).label} paleti`), roll = () => set({ seed: `${me.slug}-${Math.random().toString(36).slice(2, 7)}` }, "Yeni eser")
  const save = async () => { setBusy(true); try { toast(`${await savePng(me, at ?? KINDS, { dark })} indi`) } catch { toast("Görsel hazırlanamadı", { tone: "bad" }) } finally { setBusy(false) } }
  const tone = (on) => on !== dark && go(parts.join("/"), { koyu: on ? 1 : undefined }, { replace: true })
  const step = (dx, dy) => () => { if (!at) return false; const n = neighbour(map, at, dx, dy); if (n) to(n); return undefined }
  useEscape(() => { if (!at) return false; back(); return true })
  useKeys({ "+": () => near(1), "=": () => near(1), "-": () => near(-1), 0: back, r: roll, arrowleft: step(-1, 0), arrowright: step(1, 0), arrowup: step(0, -1), arrowdown: step(0, 1) })
  // Duvar tutulur: çekince kamera kayar, bırakınca en yakın işe oturur; yakınken iş kendi içinde gezilir. Boşluğa dokunuş bir adım geri götürür
  const pts = useRef(new Map()), spot = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, span = () => { const [a, b] = [...pts.current.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 } }
  const down = (e) => { if (e.button || !at || e.target.closest("button, textarea, a, input, .ty-dock, .sgz")) return; pts.current.set(e.pointerId, spot(e)); if (pts.current.size === 2) { drag.current = { pinch: { ...span(), z } } } else drag.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: e.timeStamp, vx: 0, vy: 0, out: !e.target.closest(".sgs-work[data-on]") } }
  const move = (e) => {
    if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, spot(e))
    const g = drag.current; if (!g) return
    if (g.pinch) { if (pts.current.size === 2) { const s = span(); look((g.pinch.z * s.d) / (g.pinch.d || 1), s.x, s.y, 0, 0, true) } return }
    const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = Math.max(1, e.timeStamp - g.t)
    if (!g.on) { if (Math.hypot(dx, dy) < 6) return; g.on = true; e.currentTarget.setPointerCapture(e.pointerId) }
    if (z > 1) { look(z, w / 2, h / 2, dx - g.dx, dy - g.dy, true); Object.assign(g, { dx, dy }); return }
    g.vx = (dx - g.dx) / dt; g.vy = (dy - g.dy) / dt; Object.assign(g, { dx, dy, t: e.timeStamp }); place(dx, dy, true)
  }
  const up = (e) => { pts.current.delete(e.pointerId); const g = drag.current; if (g?.pinch && pts.current.size) return; drag.current = null; if (!g || g.pinch) return; if (!g.on) { if (g.out && e.type === "pointerup") back(); return } if (z > 1) return; const c = { ...cam, x: cam.x + g.dx + g.vx * 260, y: cam.y + g.dy + g.vy * 260 }, n = nearest(map, c, w / 2, h / 2); place(0, 0); if (n !== at) to(n) }
  // Tekerlek: ⌘ ile (ya da iki parmak açınca) imlecin altına yakınlaşır; yakınken gezdirir, değilken aşağı çevirmek duvara döndürür
  const calm = useRef(0); useEffect(() => { calm.current = Date.now() + 420 }, [at])
  useEffect(() => {
    const el = ref.current, f = (e) => {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); if (Date.now() < calm.current) return; const [sx, sy] = spot(e); if (!at) { if (e.deltaY < 0) to(nearest(map, cam, sx, sy)) } else if (z === 1 && e.deltaY > 0) to(null); else look(z * Math.exp(-e.deltaY * (Math.abs(e.deltaY) < 40 ? 0.012 : 0.0032)), sx, sy, 0, 0, true); return }
      if (z > 1) { e.preventDefault(); look(z, w / 2, h / 2, -e.deltaX, -e.deltaY, true); return }
      if (Math.abs(e.deltaY) >= 24 && at && e.deltaY > 0) { e.preventDefault(); to(null) }
    }
    el?.addEventListener("wheel", f, { passive: false }); return () => el?.removeEventListener("wheel", f)
  }) // eslint-disable-line
  const mates = useMemo(() => PEOPLE.filter((p) => p.id !== ME.id && identity(p.id).dept === me.dept).slice(0, 3).map((p) => p.id), [me.dept]), s = at && surface(at)
  return (
    <Stage className="sgs-stage sg-wall" height="100%" ref={ref} data-at={at ?? "all"} data-ortam={ortam || undefined} data-dark={theme === "dark" || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="sgs-world" ref={world} style={{ "--k": cam.k }}>
        {!at && <i className="sgs-all" data-light="yuzeyler" style={{ left: map.all[0], top: map.all[1], width: map.all[2], height: map.all[3] }} />}
        {w > 0 && KINDS.map((k) => <Work key={k} kind={k} me={me} dark={dark} on={at === k} at={map[k].at} move={aside(map, k, at, phone)} onOpen={() => to(k)}><Env kind={k} me={me} dark={dark} mates={mates} /></Work>)}
      </div>
      {s && <Hero sub={<><b>{s.label}</b></>}><span className="ty-big sgs-size">{s.w}<i>×</i>{s.h}</span></Hero>}
      <div className="sgs-side"><Plan map={map} at={at} onGo={(k) => to(k === at ? null : k)} /></div>
      {w > 0 && (at || !phone) && <Zoomer k={cam.k / wall.k} max={z >= 2.99 ? cam.k / wall.k : 99} away={!!at} fit={z > 1 ? "Sığdır" : "Duvar"} onStep={near} onFit={back} className={phone ? "sgz-row sgz-low" : ""} />}
      <Dock label="Görsel">
        <Arts art={art} seed={seed} palette={palette ?? me.palette} dark={dark} onPick={pickArt} />
        <Dice seed={seed} onRoll={roll} /><hr />
        <PaintDrop value={palette ?? me.palette} dark={dark} onPick={pickPal} />
        <Menu side="top" align="end" label="Görünüş" items={[{ id: "acik", label: "Açık ton", on: !dark, run: () => tone(false) }, { id: "koyu", label: "Koyu ton", on: dark, run: () => tone(true) }, ...(at && at !== "avatar" ? ["-", { id: "yerinde", label: "Yerinde gör", on: ortam, run: () => view.set({ ortam: true }) }, { id: "yalniz", label: "Yalnız görsel", on: !ortam, run: () => view.set({ ortam: false }) }] : [])]}><Button kind="ghost" icon={MoreHorizontalIcon} tip="Açık ya da koyu ton" /></Menu>
        <span className="sgs-get" data-light="gorsel-indir"><Button kind="ink" size="sm" icon={Download04Icon} disabled={busy} tip={at ? "PNG" : "Dördü tek pakette"} onClick={save}>{at ? "İndir" : `${KINDS.length} indir`}</Button></span>
      </Dock>
    </Stage>
  )
}
