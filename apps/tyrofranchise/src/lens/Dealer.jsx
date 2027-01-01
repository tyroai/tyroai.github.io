// Bayi merceği: dükkânın kendisi gösterge. Tabela lambaları puanın parçaları, vitrin paketler, hayalet kat sıradaki kademe.
import { useMemo, useState } from "react"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import EyeIcon from "@hugeicons/core-free-icons/EyeIcon"
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import WavesIcon from "@hugeicons/core-free-icons/WavesIcon"
import { Button, dayLong, Delta, Face, Lens, Menu, num, Num, pct, Slider, Tag, toast, useKeys, Why } from "@tyro/ui"
import { person } from "@tyro/world"
import { renewals, cancelVisit, dateOf, dealer, dealers, LAST, lookAs, MODULES, monthKey, MOODS, openDealer, promote, renewContract, setTarget, tierNext, useSel, view } from "@/state/index.js"
import { go } from "@tyro/ui/lib/hooks.js"
import { houseOf } from "@/shop/house.js"
import { Shop, ShopDefs } from "@/shop/Shop.jsx"
import { Lamps, Mix, NextFloor, partText } from "@/shop/Extras.jsx"
import { Pulse, Visits } from "@/shop/Pulse.jsx"
import { VisitButton } from "@/shop/VisitPop.jsx"
import "./Dealer.css"

const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => toast(`${what} kopyalandı`), () => toast(text))

/** Cephe sahnesi: ortada bayi, iki yanında komşu dükkânlar (dokununca ona geçilir) */
function Scene({ d, next, prev, after, why }) {
  const h = houseOf(d), extra = next ? 22 : 0, s = Math.min(2.75, 236 / h.w, 187 / (h.h + extra)), side = (x, dir) => { if (!x) return null; const q = houseOf(x), k = s * 0.8; return <button type="button" className="by-next-door" data-dir={dir} data-tip={x.name} data-tip-k={dir < 0 ? "J" : "K"} aria-label={x.name} style={{ width: (q.w + 19) * k, [dir < 0 ? "right" : "left"]: `calc(50% + ${(h.w / 2 + 11) * s}px)` }} onClick={() => openDealer(x.id)}><Shop house={q} /></button> }
  return (
    <div className="by-scene" data-mood={d.mood}>
      <div className="by-score">{d.live > 0 && <Why rows={why} source="Ölçülemeyen parça puanı düşürmez" label="Neden bu puan?"><Num v={d.score} unit="puan" className="ty-big" /></Why>}<Tag tone={MOODS[d.mood].tone}>{d.live ? MOODS[d.mood].label : "Bugün açıldı"}</Tag></div>
      {side(prev, -1)}{side(after, 1)}
      <div key={d.id} className="by-hero-shop" style={{ width: (h.w + 19) * s, marginBottom: -12 * s + 30 }}><Shop house={h}>{next && <NextFloor w={h.w} h={h.h} next={next} />}{d.live > 0 && <Lamps w={h.w} parts={d.parts} />}</Shop></div>
    </div>
  )
}

function Goal({ d, off }) {
  const [v, set] = useState(null), now = v ?? d.target
  return (
    <section className="by-sec">
      <header><b>Hedef</b><span className="ty-3">90 gün</span><i className="ty-gap" /><b>{d.fresh90}</b><span className="ty-3">/ {now}</span></header>
      {off ? null : <Slider label="90 günlük hedef" min={1} max={Math.max(30, d.fresh90 * 2, d.target + 10)} value={now} mark={d.fresh90} onChange={set} onCommit={(n) => { set(null); if (n !== d.target) toast(`Hedef ${n} abonelik`, { undo: setTarget(d.id, n) }) }} />}
    </section>
  )
}

export function DealerLens({ id, onClose }) {
  const d = useSel(dealer, id), all = useSel(dealers), next = useSel(tierNext, id), own = view.use((v) => v.dealer) != null
  const row = useMemo(() => [...all].sort((a, b) => b.live - a.live), [all]), i = row.findIndex((x) => x.id === id), prev = row[i - 1], after = row[i + 1]
  useKeys({ j: () => prev && openDealer(prev.id), k: () => after && openDealer(after.id) })
  if (!d) return null
  const why = [...d.parts.map((p) => ({ label: `${p.label}, ${partText(p)}`, v: p.got, text: `${num(p.got)} / ${num(p.max)}`, op: "+", tone: p.got / p.max < 0.5 ? "var(--ty-ink-4)" : "var(--ty-light)" })), { label: "Puan", text: num(d.score), total: true }]
  const last = d.visits[0], who = last && person(last.who), first = (n) => n.split(" ")[0], term = LAST
  const menu = [
    { label: "Telefon", hint: d.phone, icon: Copy01Icon, run: () => copy(d.phone, "Telefon") }, { label: "E-posta", hint: d.mail.split("@")[0], icon: Copy01Icon, run: () => copy(d.mail, "E-posta") }, "-",
    { label: "Yenilemeleri", icon: WavesIcon, run: () => go("yenileme", { bayi: null, sec: renewals({ dealer: d.id }).map((r) => r.s.toString(36)).join(".") || null }) }, { label: "Hakedişi", icon: Coins01Icon, run: () => go(`hakedis/${monthKey(term)}/${d.id}`) },
    ...(own ? [] : ["-", { label: "Bayi gözüyle bak", icon: EyeIcon, run: () => lookAs(d.id) }]),
  ]
  return (
    <Lens open id={id} title={d.name} sub={`${d.district === d.name || d.district === d.city ? "" : `${d.district}, `}${d.city} · ${d.owner}`} onClose={onClose}
      actions={<Menu items={menu} align="end" label="Bayi"><Button kind="ghost" icon={MoreHorizontalIcon} aria-label="Bayi işlemleri" /></Menu>}
      foot={own ? null : <><VisitButton key={id} d={d} />{next?.ready && <Button kind="soft" onClick={() => toast(`${d.name} artık ${next.next}`, { undo: promote(id) })}>{next.next} yap</Button>}</>}>
      <ShopDefs />
      <Scene d={d} next={next} prev={prev} after={after} why={why} />
      {d.live > 0 && <><div className="by-facts">
        <div data-tip="Canlı abonelik, üç ayda değişimi"><Num v={d.live} className="ty-mid" /><span className="by-unit"><span className="ty-3 ty-s">abonelik</span><Delta v={d.growth} /></span></div>
        <div data-tip="Son bir yılda yenileyenlerin payı"><Num v={d.breath} kind="pct" className="ty-mid" /><span className="by-unit"><span className="ty-3 ty-s">{d.breath == null ? "ilk yılı" : "yenileme"}</span>{d.breath != null && <Delta v={d.breathDelta} />}</span></div>
        <div data-tip="Canlı aboneliklerin yıllık tutarı, KDV hariç"><Num v={d.arr} kind="money" className="ty-mid" /><span className="ty-3 ty-s">yıllık ciro</span></div>
      </div>
      <Mix mix={d.mix} />
      <Pulse id={id} /></>}
      <Goal d={d} off={own} />
      {next && (
        <section className="by-sec">
          <header><b>{next.next}</b><span className="ty-3">kademesi</span></header>
          <div className="by-checks">{next.checks.map((c) => <div key={c.label} data-ok={c.ok || undefined}><span className="by-gate"><i style={{ height: `${Math.min(1, c.value / c.need) * 100}%` }} /></span><b>{c.kind === "pct" ? (d.breath == null ? "–" : pct(c.value)) : num(c.value)}</b><small>{c.label} {c.kind === "pct" ? pct(c.need) : c.need}</small></div>)}</div>
        </section>
      )}
      <section className="by-sec">
        <header><b>Ziyaret</b><span className="ty-3">{d.seen == null ? "henüz yok" : `${d.seen} gün önce`}</span></header>
        <Visits d={d} person={person} onCancel={(v) => toast("Ziyaret iptal", { undo: cancelVisit(v.id) })} />
        {last && <blockquote><Face name={who.name} photo={who.photo} size={26} /><p>{last.note}</p></blockquote>}
      </section>
      <section className="by-sec">
        <header><b>Sözleşme</b><span className={d.contract <= 60 ? "by-soon" : "ty-3"}>{num(d.contract)} gün</span><i className="ty-gap" />{!own && d.contract <= 180 ? <Button size="sm" onClick={() => toast("Üç yıl uzadı", { undo: renewContract(id) })}>Üç yıl uzat</Button> : <span className="ty-3">{dayLong(dateOf(d.contract))}</span>}</header>
        <span className="by-term"><i style={{ width: `${Math.min(1, d.contract / 1095) * 100}%` }} data-low={d.contract <= 60 || undefined} /></span>
      </section>
      {d.team.length > 0 && (
        <section className="by-sec">
          <header><b>Ekip</b><span className="ty-3">eğitimi {pct(d.trained)}</span></header>
          <div className="by-team">{d.team.map((m) => <div key={m.id}><Face name={m.name} size={28} tip={m.role} /><span className="ty-cut">{m.name}</span><span className="by-pips">{m.done.map((ok, k) => <i key={k} data-ok={ok || undefined} data-tip={`${MODULES[k]}${ok ? "" : ", eksik"}`} />)}</span></div>)}</div>
        </section>
      )}
    </Lens>
  )
}
