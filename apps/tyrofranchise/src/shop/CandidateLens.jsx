// Aday merceği: şantiyesi, uyum puanı, belgeleri, yolu. Son adımda dükkânın ışığı yanar.
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import UserRemove01Icon from "@hugeicons/core-free-icons/UserRemove01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, dayLong, Icon, Lens, Menu, Num, num, toast, Why } from "@tyro/ui"
import { addDays, today } from "@tyro/ui"
import { advance, bestPlace, candidate, dealer, DOCS, dropCandidate, openDealer, placeCandidate, setDoc, STAGES, useSel } from "@/state/index.js"
import { kmText } from "./fitness.js"
import { houseOf, siteOf } from "./house.js"
import { Shop } from "./Shop.jsx"
import { Site } from "./Site.jsx"
import "@/lens/Dealer.css"

const NEXT = ["Görüşmeye geç", "Bölgeyi ver", "Sözleşmeye geç", "Eğitime geç", "Bayiyi aç"]
/** Uyumu düşüren komşu, arkada küçük: koruma alanındaki dükkân ya da aynı ilde yeri söz verilmiş aday; tabelasında aradaki yol yazar. Basınca o açılır */
function Neighbour({ near, clash, onOpen }) {
  const shop = useSel(near.hopeful ? candidate : dealer, near.id)
  if (!shop) return null
  const h = near.hopeful ? siteOf(shop) : houseOf(shop), s = Math.min(1.2, 92 / (h.w + 19))
  return (
    <button type="button" className="by-next" data-clash={clash || undefined} onClick={() => (near.hopeful ? onOpen(near.id) : openDealer(near.id))} data-tip={clash ? `${near.name} koruma alanında` : `${near.name} ile aynı ilde, boşluk bölüşülür`}>
      <span><b>{kmText(near.km)}</b>{near.name}</span><i style={{ width: (h.w + 19) * s, marginBottom: -12 * s }}>{near.hopeful ? <Site house={h} sign={false} /> : <Shop house={h} sign={false} />}</i>
    </button>
  )
}
const Scale = ({ n }) => <span className="by-coins" data-tip={`Sermaye ${n}/4`}>{[1, 2, 3, 4].map((k) => <i key={k} data-ok={k <= n || undefined} />)}</span>

export function CandidateLens({ id, onOpen, onClose, onBirth }) {
  const c = useSel(candidate, id)
  if (!c) return null
  const h = siteOf(c), f = c.fit, s = 3, next = f.clash ?? f.rival, to = c.stage < 3 ? bestPlace(c) : null, better = to && to.score > f.score + 8 && to.plate !== c.plate // yer sözleşmeyle kesinleşir
  const why = [...f.parts.map((p) => ({ label: p.label, v: p.got, text: `${p.got} / ${p.max}`, op: "+", tone: p.got / p.max < 0.5 ? "var(--ty-ink-4)" : "var(--ty-light)" })), ...(f.clash ? [{ label: `${f.clash.name} koruma alanı`, text: kmText(f.clash.km), op: "×", tone: "var(--ty-bad)" }] : []), { label: "Uyum", text: num(f.score), total: true }]
  const move = () => { const last = c.stage === STAGES.length - 1, undo = advance(id); toast(last ? `${h.name} açıldı` : `${c.name}: ${STAGES[c.stage + 1].label.toLocaleLowerCase("tr")}`, { undo }); if (last) onBirth(c) }
  const menu = [{ label: "Telefon", hint: c.phone, icon: Copy01Icon, run: () => navigator.clipboard?.writeText(c.phone).then(() => toast("Telefon kopyalandı"), () => {}) }, "-", { label: "Listeden çıkar", icon: UserRemove01Icon, tone: "bad", run: () => { toast(`${c.name} çıkarıldı`, { undo: dropCandidate(id) }); onClose() } }]
  return (
    <Lens open id={id} title={c.name} sub={`${c.spot === "Merkez" ? "" : `${c.spot}, `}${c.city} · ${c.source}`} onClose={onClose} actions={<Menu items={menu} align="end" label="Aday"><Button kind="ghost" icon={MoreHorizontalIcon} aria-label="Aday işlemleri" /></Menu>}
      foot={<><Button kind="ink" onClick={move}>{NEXT[c.stage]}</Button>{better && <Button kind="light" data-tip={`Uyum ${f.score} yerine ${to.score}`} onClick={() => toast(`${c.name}, ${to.province.name}: uyum ${to.score}`, { undo: placeCandidate(id, to) })}>{to.province.name} daha uygun</Button>}</>}>
      <div className="by-scene" data-mood={f.score < 40 ? "sonuyor" : undefined} data-next={next ? "" : undefined}>
        <div className="by-score"><Why rows={why} source="Koruma alanı 6 km" label="Neden bu uyum?"><Num v={f.score} unit="uyum" className="ty-big" /></Why></div>
        <div key={`${id}${c.stage}`} className="by-hero-shop" style={{ width: (h.w + 19) * s, marginBottom: -12 * s + 30 }}><Site house={h} /></div>
        {next && <Neighbour key={next.id} near={next} clash={!!f.clash} onOpen={onOpen} />}
      </div>
      <ol className="by-path">{STAGES.map((st, i) => <li key={st.id} data-now={i === c.stage || undefined} data-done={i < c.stage || undefined} data-late={(i === c.stage && c.late) || undefined}><i><b style={{ width: i < c.stage ? "100%" : i === c.stage ? `${Math.min(1, c.wait / st.days) * 100}%` : 0 }} /></i><span>{st.label}</span><small>{i === c.stage ? `${c.wait}/${st.days} gün` : ""}</small></li>)}</ol>
      <div className="by-facts">
        <div data-tip={`Başvuru ${dayLong(addDays(today(), c.applied))}`}><Num v={c.years} unit="yıl" className="ty-mid" /><span className="ty-3 ty-s">deneyim</span></div>
        <div><Num v={f.province.gap} className="ty-mid" /><span className="ty-3 ty-s">boş işletme</span></div>
        <div><Scale n={c.capital} /><span className="ty-3 ty-s">sermaye</span></div>
      </div>
      <div className="by-papers">{DOCS.map(([k, label]) => <button key={k} type="button" aria-pressed={!!c.docs[k]} data-tip={c.docs[k] ? "Geldi" : "Geldi olarak işaretle"} onClick={() => toast(`${label} ${c.docs[k] ? "bekleniyor" : "geldi"}`, { undo: setDoc(id, k, !c.docs[k]) })}><i>{c.docs[k] && <Icon of={Tick02Icon} size={16} weight={2.2} />}</i>{label}</button>)}</div>
      {f.near && f.near.id !== next?.id && <section className="by-sec"><header><b>En yakın {f.near.hopeful ? "aday" : "bayi"}</b><span className="ty-3">{f.near.name}</span><i className="ty-gap" /><b>{kmText(f.near.km)}</b></header></section>}
    </Lens>
  )
}
