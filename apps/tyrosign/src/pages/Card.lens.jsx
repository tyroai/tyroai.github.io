// Kartvizitin mercekleri: deste (ne kaldı, ne zaman biter, ne eskidi) · indir (baskı föyü ve denetim) · telefon (dijital kart).
import { useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import LinkSquare02Icon from "@hugeicons/core-free-icons/LinkSquare02Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, day, Lens, Lit, linear, NowOrb, num, parseIso, pct, Segmented, time, toast, useTheme, Why } from "@tyro/ui"
import { CardFace, surfaceSvg } from "../cards/index.jsx"
import { savePdf } from "../export/pdf.js"
import { fileOf, savePng } from "../export/png.js"
import { saveVcf } from "../export/vcf.js"
import { cardUrl, T } from "../state/index.js"
import { preflight, scanTotals } from "./Card.model.js"
import { copyLink, Pocket } from "./DigitalCard.jsx"

/** Destenin ömrü: baskıdan bugüne mürekkep, bugünden sonra ışık */
function Burn({ deck }) {
  const w = 364, h = 172, end = parseIso(deck.end), x = time([parseIso(deck.at), end], [6, w - 8]), y = linear([0, deck.qty], [h - 30, 16]), now = [x(T), y(deck.left)], pts = [...deck.burn.map((b) => [x(parseIso(b.d)), y(b.left)]), now].filter((p) => p[0] <= now[0]), line = pts.map((p, k) => `${k ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("")
  return (
    <svg className="sgk-burn" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${deck.left} kart kaldı, ${day(end)} gibi biter`}>
      <Lit id="sgkb" />
      <defs><linearGradient id="sgkb-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-ink)" stopOpacity=".2" /><stop offset="1" stopColor="var(--ty-ink)" stopOpacity="0" /></linearGradient></defs>
      <path d={`M${now[0]} ${now[1]}L${x(end) - 34} ${h - 30}H${w - 2}Z`} fill="url(#sgkb-beam)" />
      <path d={`${line}V${h - 30}H${pts[0][0]}Z`} fill="url(#sgkb-ink)" /><path d={line} fill="none" stroke="var(--ty-ink)" strokeWidth="2" strokeLinejoin="round" filter="url(#sgkb-soft)" />
      <path d={`M${now[0]} ${now[1]}L${x(end)} ${h - 30}`} stroke="var(--ty-light)" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 6" />
      <path d={`M0 ${h - 30}H${w}`} stroke="var(--ty-line-2)" /><NowOrb x={now[0]} y={now[1]} r={8} />
      <g fontSize="11.5" fill="var(--ty-ink-3)"><text x={pts[0][0]} y={h - 11}>{day(parseIso(deck.at))}</text><text x={pts[0][0] + 6} y={y(deck.qty) - 5}>{deck.qty}</text><text x={now[0]} y={now[1] - 15} textAnchor="middle" fill="var(--ty-ink)" fontWeight="560">{deck.left}</text><text x={w} y={h - 11} textAnchor="end" fill="var(--ty-light-ink)" fontWeight="560">{day(end)}</text></g>
    </svg>
  )
}
function Scans({ id }) {
  const s = useMemo(() => scanTotals(id), [id]), top = Math.max(...s.list.map((x) => x.n), 1)
  return (
    <section>
      <div className="ty-row"><b className="ty-mid">{num(s.n)}</b><span className="sgk-dim">okutma, 26 haftada</span><span className="ty-gap" /><Why align="end" rows={[["Okutma, 26 hafta", num(s.n)], ["Rehbere ekleyen", num(s.saved)], ["Oran", pct(s.rate)]]} source="Dijital kartın açılışları"><b className="sgk-lit">{pct(s.rate)}</b></Why><span className="sgk-dim">rehbere girdi</span></div>
      <div className="sgk-scans" role="img" aria-label={`26 haftada ${s.n} okutma`}>{s.list.map((x) => <i key={x.d} data-tip={`${day(parseIso(x.d))} haftası: ${x.n} okutma, ${x.saved} kayıt`} style={{ height: `${(x.n / top) * 100}%`, "--k": x.saved / (x.n || 1) }} />)}</div>
    </section>
  )
}
function Deck({ me, deck }) {
  const bad = deck.info.length > 0, rows = [...deck.info, ...deck.look]
  return (
    <>
      <Burn deck={deck} />
      <div className="sgk-pair"><span data-tip={`Destede, sürüm ${deck.sealNo}`}><CardFace identity={deck.old} label="Destedeki kart" /></span><span data-tip="Şimdiki"><CardFace identity={me} label="Şimdiki kart" /></span></div>
      {rows.length > 0 && <ul className="sgk-diff">{rows.map((r) => <li key={r.key} data-bad={deck.info.includes(r) || undefined}><span>{r.label}</span><s>{r.from}</s><b>{r.to}</b></li>)}</ul>}
      <p className="sgk-note" data-bad={bad || undefined}><HugeiconsIcon icon={bad ? Alert02Icon : Tick02Icon} size={16} strokeWidth={1.8} />{bad ? "Karttaki bilgi eskidi, yenisini bas" : "Bilgi aynı, elindekileri dağıtabilirsin"}</p>
      <Scans id={me.id} />
    </>
  )
}
/** Baskı föyü: taşma, kesim ve güvenli pay kartın üstünde; denetim satırına gelince ilgili yer yanar */
function Sheet({ me, side, hot }) {
  const svg = useMemo(() => surfaceSvg(me, `card-${side}`, { bleed: true, url: cardUrl(me.id) }), [me, side]), cut = [[-3, 0], [88, 0], [-3, 55], [88, 55]], up = [[0, -3], [85, -3], [0, 58], [85, 58]]
  return (
    <div className="sgk-sheet" data-hot={hot}>
      <div className="sgk-art" dangerouslySetInnerHTML={{ __html: svg }} />
      <svg viewBox="-13 -13 111 81" aria-hidden="true">
        {cut.map(([x, y]) => <path key={`c${x}${y}`} d={`M${x < 0 ? x - 1 : x + 1} ${y}h${x < 0 ? -6 : 6}`} />)}{up.map(([x, y]) => <path key={`u${x}${y}`} d={`M${x} ${y < 0 ? y - 1 : y + 1}v${y < 0 ? -6 : 6}`} />)}
        <path className="sgk-bleed" fillRule="evenodd" d="M-3-3h91v61h-91ZM0 0h85v55h-85Z" /><rect className="sgk-safe" x="3" y="3" width="79" height="49" />
      </svg>
    </div>
  )
}
/** Dosya hazırlama: aynı anda bir iş. Baskı düğmesi merceğin ayağında, öteki dosyalar gövdesinde; ikisi bunu paylaşır */
function useJob() {
  const [busy, setBusy] = useState(null)
  const run = async (id, f) => { setBusy(id); try { toast(`${await f()} indi`) } catch { toast("Dosya hazırlanamadı", { tone: "bad" }) } finally { setBusy(null) } }
  return { busy, run }
}
function Out({ me, side: first, job: { busy, run } }) {
  const [side, setSide] = useState(first), [hot, setHot] = useState(null), checks = useMemo(() => preflight(me), [me])
  const files = [["on", "Ön yüz", ".png", () => savePng(me, "card-front")], ["arka", "Arka yüz", ".png", () => savePng(me, "card-back")], ["vcf", "Rehber kartı", ".vcf", () => saveVcf(me)]]
  return (
    <>
      <div className="sgk-press"><Sheet me={me} side={side} hot={hot} /><Segmented size="sm" label="Yüz" value={side} onChange={setSide} options={[{ id: "front", label: "Ön" }, { id: "back", label: "Arka" }]} /></div>
      <ul className="sgk-checks">{checks.map((c) => <li key={c.id} data-bad={!c.ok || undefined} data-tip={c.tip} onPointerEnter={() => { setHot(c.id); if (c.id === "kod") setSide("back") }} onPointerLeave={() => setHot(null)}><HugeiconsIcon icon={c.ok ? Tick02Icon : Alert02Icon} size={15} strokeWidth={2} /><span>{c.label}</span><b>{c.value}</b></li>)}</ul>
      <div className="sgk-files">{files.map(([id, label, ext, f]) => <button key={id} type="button" className="ty-thing" disabled={!!busy} data-tip={id === "vcf" ? `${me.slug}.vcf` : fileOf(me, id === "on" ? "card-front" : "card-back")} onClick={() => run(id, f)}><span className="sgk-mini" data-kind={id}>{id === "vcf" ? <b>{me.first[0]}{me.last[0]}</b> : <CardFace identity={me} side={id === "on" ? "front" : "back"} />}</span>{label}<small>{ext}</small></button>)}</div>
    </>
  )
}
function Phone({ me }) {
  const [side, setSide] = useState("front"), [theme] = useTheme()
  return <div className="sgk-phone"><div><Pocket i={me} dark={theme === "dark"} side={side} onSide={setSide} url={cardUrl(me.id)} /></div></div>
}
export function CardLens({ at, me, deck, side, onClose, onOpen }) {
  const job = useJob(), kind = { deste: deck && "deste", indir: "indir", telefon: "telefon" }[at]
  if (!kind) return null
  const of = {
    deste: { title: "Basılı deste", sub: deck && `${deck.qty} karttan ${deck.used} dağıtıldı`, body: () => <Deck me={me} deck={deck} />, foot: <Button kind={deck?.info.length ? "ink" : "soft"} onClick={() => onOpen("indir")}>Yeniden bastır</Button> },
    indir: { title: "İndir", sub: "85 × 55 mm", body: () => <Out me={me} side={side} job={job} />, foot: <Button kind="ink" icon={Download04Icon} disabled={!!job.busy} onClick={() => job.run("pdf", async () => (await savePdf(me)).name)}>{job.busy === "pdf" ? "Hazırlanıyor" : "Baskı PDF'i"}</Button> },
    telefon: { title: "Dijital kart", sub: "Karekod burayı açar", body: () => <Phone me={me} />, foot: <><Button kind="ink" icon={LinkSquare02Icon} onClick={() => onOpen("ac")}>Tam sayfa</Button><Button icon={Copy01Icon} onClick={() => copyLink(cardUrl(me.id))}>Bağlantı</Button></> },
  }[kind]
  return <Lens open id={kind} title={of.title} sub={of.sub} foot={of.foot} onClose={onClose}>{of.body()}</Lens>
}
