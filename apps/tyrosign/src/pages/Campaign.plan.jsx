// Takvim: her afiş kendi gününde bir çubuk. Ortadan tut kaydır, ucundan tut uzat; ok tuşlarıyla da olur. Boş güne basınca o aralık için afiş açılır.
import { useRef, useState } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, clamp, day, Icon, month, num, Segmented, useSize, useTheme } from "@tyro/ui"
import { Card, Key } from "@tyro/ui/look.jsx"
import { pal } from "../brand/index.js"
import { Banner } from "../cards/index.jsx"
import { campaignTotals } from "../state/index.js"
import { Phase, setQuery } from "../look/parts.jsx"
import { at, cover, feasts, loose, months, n, RANGES } from "./Campaign.model.js"

/** Çubuğun yanındaki söz; planlı ve taslağın tarihi zaten adının altında */
const left = (c) => { const e = n(c.end); return c.phase === "live" ? (e ? `${e} gün kaldı` : "Bugün bitiyor") : c.phase === "ended" ? `${num(campaignTotals(c.id).clicks)} tık getirdi` : "" }
/** Neresi tutulur: bitmiş afiş yerinde durur, yayındakinin yalnız sonu oynar */
const grip = (c) => ({ all: c.phase === "planned" || c.phase === "draft", end: c.phase !== "ended" })

export function Plan({ list, phone, id, open, add, holiday, move, free, feast, range }) {
  const [ref, { w }] = useSize(), [theme] = useTheme(), dark = theme === "dark", r = RANGES.find((x) => x.id === range) ?? RANGES[1], [pan, setPan] = useState(0), [A, B] = phone ? r.phone : [r.a, r.b], a = A + pan, b = B + pan, span = b - a + 1
  const X = (k) => `${((k - a) / span) * 100}%`, W = (s, e) => `${((e - s + 1) / span) * 100}%`, per = w / span, [held, hold] = useState(null), grab = useRef(null), quiet = useRef(false)
  const gone = new Map(loose().map((l) => [l.id, l])), parts = cover(a, b), slot = feast && !feast.campaign && feast.days <= 90 && (feast.days - 3 <= b || (r.id === "ceyrek" && !pan)) ? feast : null
  const rows = [...list.filter((c) => n(c.end) >= a && n(c.start) <= b || gone.has(c.id) && b >= 0).map((c) => ({ k: n(c.start), c })), ...(slot ? [{ k: slot.days - 3, slot }] : [])].sort((x, y) => x.k - y.k)

  // ── Sürükleme ──
  const down = (e, c, mode) => { if (e.button) return; const g = grip(c); if (mode === "all" ? !g.all : mode === "start" ? !g.all : !g.end) return; e.stopPropagation(); quiet.current = false; grab.current = { c, mode, x: e.clientX, s: n(c.start), e: n(c.end) }; e.currentTarget.setPointerCapture(e.pointerId) }
  const shift = (g, d) => { const low = g.c.phase === "live" ? 0 : g.s; return { id: g.c.id, s: g.mode === "end" ? g.s : g.mode === "start" ? Math.min(g.s + d, g.e) : g.s + d, e: g.mode === "start" ? g.e : g.mode === "end" ? Math.max(g.e + d, low) : g.e + d } }
  const pull = (e) => { const g = grab.current; if (!g) return; const dx = e.clientX - g.x; if (!quiet.current && Math.abs(dx) < 4) return; quiet.current = true; hold(shift(g, Math.round(dx / per))) }
  const drop = (c, h) => { hold(null); if (h && (h.s !== n(c.start) || h.e !== n(c.end))) move(c.id, { start: at(h.s), end: at(h.e) }) }
  const up = (e) => { const g = grab.current; grab.current = null; if (g && quiet.current) drop(g.c, e.type === "pointercancel" ? null : held) }
  // Ok tuşu bütününü, Shift ile sonunu bir gün oynatır; tuş bırakılınca tek adım yazılır
  const keys = (e, c) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], g = grip(c); if (e.key === "Escape" && held) { e.preventDefault(); e.stopPropagation(); hold(null); return } if (!d || !(e.shiftKey ? g.end : g.all)) return; e.preventDefault(); const h = held?.id === c.id ? held : { s: n(c.start), e: n(c.end) }; hold(shift({ c, mode: e.shiftKey ? "end" : "all", ...h }, d)) }

  const bar = (c) => {
    const h = held?.id === c.id ? held : null, s = h ? h.s : n(c.start), e = h ? h.e : n(c.end), p = pal(c.palette, dark), g = grip(c), l = gone.get(c.id), wide = (e - s + 1) * per, room = (b - e) * per
    return <>
      <button type="button" className="sgc-cubuk" data-light={`afis-${c.id}`} data-faz={c.phase} data-tut={g.all || undefined} data-held={h ? "" : undefined} data-on={id === c.id || undefined} style={{ left: X(s), width: W(s, e), "--g": p.ground, "--a": p.accent }} aria-label={`${c.title}, ${day(at(s))} – ${day(at(e))}`}
        data-tip={h ? undefined : g.all ? "Tut, kaydır; basınca açılır" : g.end ? "Ucundan uzat; basınca açılır" : "Basınca açılır"}
        onPointerDown={(x) => down(x, c, "all")} onPointerMove={pull} onPointerUp={up} onPointerCancel={up} onClick={() => { if (quiet.current) { quiet.current = false; return } open(c.id) }} onKeyDown={(x) => keys(x, c)} onKeyUp={(x) => x.key.startsWith("Arrow") && held?.id === c.id && drop(c, held)} onBlur={() => held?.id === c.id && !grab.current && drop(c, held)}>
        <span data-olcek="" data-dar={wide < 96 ? "sanat" : wide < 186 ? "" : undefined} style={{ left: Math.max(0, a - s) * per }}><Banner campaign={c} dark={dark} /></span>
        {g.all && <i data-u="bas" onPointerDown={(x) => down(x, c, "start")} />}{g.end && <i data-u="son" onPointerDown={(x) => down(x, c, "end")} />}
      </button>
      {h ? <span className="sgc-gun" data-t="tut" style={{ left: X((s + e + 1) / 2) }}>{day(at(s))} – {day(at(e))}</span> : l ? <button type="button" className="sgc-kalan" data-light={`kopmayan-${c.id}`} style={{ left: X(Math.max(e + 1, 0.5)) }} data-tip={`${l.title} bitti, bu imzalarda duruyor`} onClick={() => free(l.people)}><b>{l.people.length} imzada duruyor</b><span>Yenisine geç</span></button>
        : !left(c) ? null : room > 130 ? <span className="sgc-gun" style={{ left: X(e + 1) }}>{left(c)}</span> : wide < 90 || (s - a) * per > 130 ? <span className="sgc-gun" data-sol="" style={{ left: X(s) }}>{left(c)}</span> : null}
    </>
  }
  const ticks = months(a, b).filter((m) => (b - m.k) * per > 64), step = span > 200 ? 0 : span > 60 ? 14 : 7, now = a <= 0 && b >= 0
  return (
    <Card light="cizgi" className="sgc-takvim" name="Hangi gün hangi afiş" side={<>
      {!phone && <Key items={[["Üst üste", "kutu", "var(--fv-warn)"], ["Boş gün", "tarama", "var(--fv-rest)"]]} />}
      <div className="sgc-gez"><Button size="sm" kind="ghost" icon={ArrowLeft01Icon} tip="Önceki günler" aria-label="Önceki günler" disabled={a <= -150} onClick={() => setPan((p) => p - Math.round(span / 3))} />{pan !== 0 && <Button size="sm" kind="ghost" onClick={() => setPan(0)}>Bugün</Button>}<Button size="sm" kind="ghost" icon={ArrowRight01Icon} tip="Sonraki günler" aria-label="Sonraki günler" disabled={b >= 220} onClick={() => setPan((p) => p + Math.round(span / 3))} /></div>
      <Segmented size="sm" label="Aralık" options={RANGES} value={r.id} onChange={(v) => { setPan(0); setQuery({ aralik: v === "ceyrek" ? null : v }) }} />
    </>}>
      <div className="sgc-ic">
        <div className="sgc-bas"><span /><div ref={ref}>
          {ticks.map((m) => <b key={+m.d} style={{ left: X(m.k) }}>{month(m.d, true)}{m.d.getMonth() === 0 ? ` ${m.d.getFullYear()}` : ""}</b>)}
          {step > 0 && Array.from({ length: Math.ceil(span / step) }, (_, i) => Math.ceil(a / step) * step + i * step).filter((k) => k && k > a && k < b - 1).map((k) => <span key={k} style={{ left: X(k + 0.5) }}>{day(at(k)).split(" ")[0]}</span>)}
          {feasts(a, b).map((f) => <i key={f.k} data-tip={`${f.name}, ${day(at(f.k))}`} style={{ left: X(f.k + 0.5) }} />)}
          {now && <em style={{ left: X(0.5) }}>Bugün</em>}
        </div></div>
        <div className="sgc-satirlar">
          <div className="sgc-zemin" aria-hidden="true"><span /><div>{ticks.map((m) => <i key={+m.d} style={{ left: X(m.k) }} />)}{parts.filter((x) => x.t === "ust" || (x.t === "bos" && x.e >= 0)).map((x) => <u key={x.s} data-t={x.t} style={{ left: X(Math.max(x.s, x.t === "bos" ? 0 : a)), width: W(Math.max(x.s, x.t === "bos" ? 0 : a), x.e) }} />)}{now && <b style={{ left: X(0.5) }} />}</div></div>
          <div className="sgc-satir" data-ozet=""><span><b>Doluluk</b></span><div className="sgc-yol">{parts.map((x) => { const s = x.t === "bos" ? Math.max(x.s, 0) : x.s, len = x.e - s + 1, px = len * per, free2 = x.t === "bos"; if (len < 1) return null; const look = { left: X(s), width: W(s, x.e) }
            return free2 ? <button key={x.s} type="button" data-t="bos" style={look} aria-label={`${len} boş gün, afiş ekle`} data-tip={`${day(at(s))} – ${day(at(x.e))} boş, afiş ekle`} onClick={() => add({ start: at(s), end: at(x.e), target: { companies: [], depts: [] } })}>{px > 84 ? `${len} gün boş` : px > 24 ? <Icon of={Add01Icon} size={14} /> : ""}</button>
              : x.t === "ust" ? <button key={x.s} type="button" data-t="ust" style={look} aria-label={`${x.most} afiş üst üste`} data-tip={`${x.on.map((c) => c.title).join(" ve ")}: ${x.people} ortak kişide önceliklisi görünür`} onClick={() => open(x.on.at(-1).id)}>{px > 104 ? `${x.most} afiş üst üste` : px > 20 ? x.most : ""}</button> : <i key={x.s} style={look} data-tip={x.on.map((c) => c.title).join(", ")} /> })}</div></div>
          {rows.map((x) => (x.c ? <div key={x.c.id} className="sgc-satir"><button type="button" className="sgc-ad" onClick={() => open(x.c.id)}><span><b>{x.c.title}</b><small>{day(x.c.start)} – {day(x.c.end)}</small></span><Phase of={x.c} /></button><div className="sgc-yol">{bar(x.c)}</div></div>
            : <div key="bayram" className="sgc-satir"><div className="sgc-ad"><span><b>{x.slot.name}</b><small>{day(x.slot.start)}, afişi yok</small></span></div><div className="sgc-yol"><button type="button" className="sgc-yer" data-light="bayram" style={{ left: `min(${X(x.slot.days - 3)}, 100% - 8rem)`, width: `max(8rem, ${W(x.slot.days - 3, clamp(n(x.slot.end), 0, 400))})` }} onClick={holiday}><Icon of={Add01Icon} size={15} />Afiş hazırla</button></div></div>))}
        </div>
      </div>
    </Card>
  )
}
