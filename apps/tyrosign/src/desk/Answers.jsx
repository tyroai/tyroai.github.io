// Sor'un çizimleri: cevap önce resimle gelir. Ana paketi ağırlaştırmamak için ilk soruda yüklenir.
import { useMemo } from "react"
import { Faces, Num, Spark } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { Banner } from "../cards/index.jsx"
import { signatureHtml } from "../signatures/index.js"
import { contentOf } from "../state/index.js"
import { through } from "../pages/Signature.dark.js"
import { SEGS } from "../pages/Signature.eye.jsx"
import { LiveSignature, LiveSurface } from "./Live.jsx"
import { SealImage } from "./Seals.jsx"
import { waxSpec } from "./Envelope.jsx"

const paper = { padding: "1rem 1.125rem", borderRadius: 12, background: "#fff", boxShadow: "var(--ty-sh-1)", overflow: "hidden" }
const Row = ({ gap = 14, children, ...style }) => <div style={{ display: "flex", alignItems: "center", gap, ...style }}>{children}</div>
const SHOW = {
  imza: ({ me, dark }) => { const html = useMemo(() => (dark ? through(signatureHtml(me), "outlook", true) : undefined), [me, dark]); return <div style={{ ...paper, background: dark ? "#1f1f1f" : "#fff" }}><LiveSignature identity={me} html={html} /></div> },
  palet: ({ me }) => <Row><div style={{ width: 190, borderRadius: 6, overflow: "hidden", boxShadow: "var(--ty-sh-2)", flex: "none" }}><LiveSurface identity={me} surface="card-front" /></div><div style={{ flex: 1, borderRadius: 8, overflow: "hidden", boxShadow: "var(--ty-sh-1)" }}><LiveSurface identity={me} surface="cover" /></div></Row>,
  kart: ({ me }) => <Row gap={18}>{["card-front", "card-back"].map((x, i) => <div key={x} style={{ flex: 1, borderRadius: 6, overflow: "hidden", boxShadow: "var(--ty-sh-2)", rotate: `${i ? 1.2 : -1.2}deg` }}><LiveSurface identity={me} surface={x} /></div>)}</Row>,
  gorsel: ({ me, k }) => <div style={{ width: { cover: "100%", background: 380, post: 196, avatar: 148 }[k], maxWidth: "100%", borderRadius: k === "avatar" ? "50%" : 10, overflow: "hidden", boxShadow: "var(--ty-sh-2)" }}><LiveSurface identity={me} surface={k} /></div>,
  duvar: ({ me }) => <Row gap={12}><div style={{ flex: 2.6, display: "grid", gap: 12 }}>{["cover", "background"].map((k) => <div key={k} style={{ borderRadius: 7, overflow: "hidden", boxShadow: "var(--ty-sh-2)", width: k === "background" ? "72%" : undefined }}><LiveSurface identity={me} surface={k} /></div>)}</div><div style={{ flex: 1, display: "grid", gap: 12, justifyItems: "center" }}>{["post", "avatar"].map((k) => <div key={k} style={{ borderRadius: k === "avatar" ? "50%" : 7, overflow: "hidden", boxShadow: "var(--ty-sh-2)", width: k === "avatar" ? "62%" : "100%" }}><LiveSurface identity={me} surface={k} /></div>)}</div></Row>,
  kisiler: ({ people, v }) => <Row gap={16}><b className="ty-big"><Num v={v ?? people.length} /></b><Faces people={people} max={9} size={34} /></Row>,
  saglik: ({ checks }) => <Row gap={18}><svg viewBox="0 0 300 300" width="112" height="112" fill="none" strokeLinecap="round" strokeWidth="27" role="img" aria-label="Sağlık halkası">{checks.map((c, k) => <path key={c.id} d={SEGS[k].d} stroke={c.ok ? "var(--ty-ink-4)" : "var(--ty-light)"} transform={c.ok ? undefined : `translate(${Math.cos(SEGS[k].a) * 11} ${Math.sin(SEGS[k].a) * 11})`} />)}</svg><b className="ty-big"><Num v={checks.filter((c) => c.ok).length} /><small className="ty-3" style={{ fontSize: "0.45em" }}> / 8</small></b></Row>,
  muhur: ({ me }) => <Row gap={12}><SealImage spec={waxSpec(me.id, me.seal ? me.seal.content : contentOf(me.id), me.seal?.no ?? 1)} size={124} cracks={Math.min(5, me.changed.length)} /><b className="ty-big"><Num v={me.seal?.no ?? 0} /></b></Row>,
  okutma: ({ weeks }) => <Row gap={18}><b className="ty-big"><Num v={weeks.reduce((a, x) => a + x.n, 0)} /></b><div style={{ flex: 1 }}><Spark data={weeks.map((x) => x.n)} height={64} tone="var(--ty-light)" /></div></Row>,
  deste: ({ print, me }) => { const left = print.qty - print.used, n = Math.round(left / 10); return <Row gap={20}><b className="ty-big"><Num v={left} /></b><div style={{ position: "relative", width: 150, height: 62 + n * 3 }}>{Array.from({ length: n }, (_, i) => <i key={i} style={{ position: "absolute", left: (i * 7) % 3, bottom: i * 3, width: 130, height: 50, borderRadius: 4, background: i === n - 1 ? pal(me.palette).ground : "#f6f4f2", boxShadow: "0 1px 0 rgb(0 0 0 / .16), 2px 3px 5px rgb(0 0 0 / .07)", transform: "skewX(-14deg)" }} />)}</div></Row> },
  afis: ({ campaign }) => <div style={{ borderRadius: 10, overflow: "hidden", boxShadow: "var(--ty-sh-2)" }}><Banner campaign={campaign} /></div>,
  gun: ({ days }) => <Row gap={16}><b className="ty-big"><Num v={days} /></b><svg viewBox="0 0 300 26" style={{ flex: 1, height: 26 }} aria-hidden="true"><path d="M8 13H292" stroke="var(--ty-line-2)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" /><circle cx="8" cy="13" r="6" fill="var(--ty-ink)" /><circle cx="290" cy="13" r="8" fill="var(--ty-light)" /></svg></Row>,
}
export default function Answer({ kind, ...o }) { const S = SHOW[kind]; return <S {...o} /> }
