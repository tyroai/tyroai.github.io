// Tezgâh: kim, ne zaman, ne üzerinde; nerede sıkışıyoruz? Tek çizim: gerçek bir dokuma.
import { useEffect, useMemo, useRef, useState } from "react"
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Fire02Icon from "@hugeicons/core-free-icons/Fire02Icon"
import SortByDown02Icon from "@hugeicons/core-free-icons/SortByDown02Icon"
import { Button, Dock, Empty, Hero, Icon, Menu, Num, Segmented, Stage, Why, pct, toast, useKeys, useLight, usePhone } from "@tyro/ui"
import { MEMBER, PROJECT, actions, focusProject, openProject, plan, scene, usePlan, view, when, yarn } from "../state/index.js"
import { Weave } from "../loom/Weave.jsx"
import { arrange } from "../loom/layout.js"
import { offer } from "../loom/offer.js"
import "./Loom.css"

const ZOOM = [{ id: "hafta", label: "Hafta" }, { id: "ay", label: "Ay" }, { id: "ceyrek", label: "Çeyrek" }]
const BY = [{ id: "kisi", label: "Kişi", tip: "Birlikte çalışanlar yan yana" }, { id: "proje", label: "Proje", tip: "Asıl işine göre" }, { id: "bolum", label: "Bölüm" }]

export default function LoomPage({ pick }) {
  const D = usePlan(), look = view.use(), { pr: lit, preview: drawn } = scene.use(), preview = drawn?.quiet ? null : drawn, phone = usePhone(), loom = useRef(null), [mid, setMid] = useState(null), [live, setLive] = useState(null), { on: shining } = useLight()
  const pr = lit ?? (PROJECT.has(pick) ? pick : null), solo = MEMBER.has(pick) ? pick : null, busy = !!mid, bulges = (mid ?? live ?? D).bulges() // mid: Dengele oynarken ara plan, live: iplik eldeyken
  const hot = useMemo(() => { const m = new Map(); for (const b of bulges) if (!m.has(b.p)) m.set(b.p, b); return [...m.values()] }, [bulges])
  const rows = useMemo(() => arrange(look), [look.by, look.tight]) // eslint-disable-line -- diziliş seçilince kurulur; iplik taşınınca satırlar kaçmaz
  const finish = useMemo(() => { if (!pr) return null; const p = D.project(pr); return { ...p.finish, name: p.name, stones: p.stones.filter((t) => t.d > -60) } }, [pr, D])

  // Telefonda tek bir el değişimi varsa kimden kime olduğu yazılır, çoksa yalnız sayısı
  const moves = preview?.moves ?? [], named = phone ? (new Set(moves.map((m) => `${m.from}>${m.to}`)).size === 1 ? moves.slice(0, 1) : []) : moves.slice(0, 5)
  // Uygulanınca kaç kişi kalır: tek kişilik öneride ötekiler olduğu gibi sayılır
  const left = preview && new Set([...(preview.only ? D.bulges().filter((b) => b.p !== preview.only) : []), ...preview.left].map((b) => b.p)).size, then = preview && (!preview.only || left < hot.length) ? left : null

  // TYRO'nun gösterdiği, ışıkla birlikte söner
  useEffect(() => { if (!shining && scene.get().quiet) scene.set({ pr: null, preview: null, quiet: false }) }, [shining])
  useEffect(() => () => { if (scene.get().preview && !scene.get().quiet) scene.set({ preview: null }) }, [])

  const show = (only) => {
    if (offer(only)) loom.current.focus()
  }
  const apply = () => {
    const b = preview, from = plan.get()
    let undo = null
    scene.set({ preview: null }); setMid(D)
    loom.current.dance(b, from, b.only, () => { setMid(null); toast(`${b.moves.length} iplik taşındı`, { undo: () => undo?.() }) })
    undo = actions.applyBalance(b, { say: false })
  }
  const close = () => scene.set({ preview: null })
  useKeys({
    escape: () => { if (document.querySelector(".ty-lens, .ty-ask, .ty-lit, .ty-pop")) return false; if (busy) { loom.current.skip(); return true } if (preview) { close(); return true } if (lit) { scene.set({ pr: null }); return true } return false },
    d: () => { if (!busy && !preview) show() },
  })

  return (
    <Stage height="100%" className="pl" data-lens={pick ? "" : undefined} data-light="tezgah" onPointerDownCapture={busy ? () => loom.current.skip() : undefined}>
      <Weave ref={loom} D={D} rows={rows} bulges={bulges} look={look} pr={pr} solo={solo} finish={finish} preview={drawn} busy={busy} onPick={(id) => { if (id) focusProject(id); else if (preview) close(); else scene.set({ pr: null }) }} onPreview={show} onStep={setMid} onLive={setLive} />
      <Hero><div className="pl-hero">
        <Why label="Kim?" source="Pay aşılınca satır kabarır" rows={hot.length ? hot.map((b) => ({ label: `${MEMBER.get(b.p).first}, ${when(b.w0 * 7)}`, v: b.peak - 1, text: pct(b.peak), tone: b.peak >= 1.2 ? "var(--ty-bad)" : "var(--ty-warn)" })) : [{ label: "Herkes payında", text: pct(D.totals().occupancy) }]}><Num className="ty-big" v={hot.length} unit={then == null ? "sıkışan kişi" : undefined} /></Why>
        {then != null && <><Icon of={ArrowRight02Icon} size={26} /><Num className="ty-big pl-after" v={then} unit="sıkışan kişi" /></>}
      </div></Hero>
      {finish && !preview && pick !== pr && (
        <div className="pl-focus" style={{ "--yarn": yarn(pr) }}>
          <button type="button" data-tip="Projeyi aç" onClick={() => openProject(pr)}><i /><b>{finish.name}</b><span>{finish.done ? `${when(finish.end)} bitti` : `${when(finish.p50)} – ${when(finish.p90)}`}</span>{!finish.done && <em data-tone={finish.late > 0.5 ? "bad" : finish.late > 0.3 ? "warn" : "good"} data-tip="Geç kalma olasılığı">{pct(finish.late)} geç</em>}<Icon of={ArrowUpRight01Icon} size={15} /></button>
          {lit && <Button kind="ghost" size="sm" icon={Cancel01Icon} aria-label="Bütün iplikler" tip="Bütün iplikler" tipKey="Esc" onClick={() => scene.set({ pr: null })} />}
        </div>
      )}
      {look.tight && !rows.rows.length && <div className="pl-empty"><Empty mood="happy" action={<Button onClick={() => view.set({ tight: false })}>Herkesi göster</Button>}>Sıkışan yok</Empty></div>}
      <Dock>
        {preview ? (
          <>
            <Button kind="ghost" onClick={close}>Vazgeç</Button><hr />
            {named.map((m, i) => <span key={i} className="pl-move" style={{ "--yarn": yarn(m.pr) }} data-tip={`${PROJECT.get(m.pr).name}, ${m.part[1] - m.part[0] + 1} hafta, %${m.pct}`}>{MEMBER.get(m.from).first}<Icon of={ArrowRight02Icon} size={13} />{m.to === m.from ? `${Math.abs(m.by)} hafta` : MEMBER.get(m.to).first}</span>)}
            {(phone ? !named.length : moves.length > 5) && <span className="pl-move">{moves.length} iplik</span>}
            <Button kind="light" onClick={apply} autoFocus>Uygula</Button>
          </>
        ) : (
          <>
            <Segmented label="Zaman" options={ZOOM} value={look.zoom} onChange={(zoom) => view.set({ zoom })} /><hr />
            {phone ? <Menu side="top" label="Diziliş" items={BY.map((b) => ({ ...b, on: look.by === b.id, run: () => view.set({ by: b.id, tight: false }) }))}><Button kind="ghost" icon={SortByDown02Icon} tip="Diziliş" /></Menu>
              : <Segmented label="Diziliş" options={BY} value={look.tight ? null : look.by} onChange={(by) => view.set({ by, tight: false })} />}
            <Button kind="ghost" icon={Fire02Icon} tip="Yalnız sıkışanlar" aria-pressed={look.tight} lit={look.tight} onClick={() => view.set({ tight: !look.tight })} /><hr />
            <Button kind={hot.length ? "light" : "soft"} disabled={busy} data-light="dengele" tip="En az taşımayla indir" tipKey="D" onClick={() => show()}>Dengele</Button>
          </>
        )}
      </Dock>
    </Stage>
  )
}
