// Afiş merceği: önce afişin kendisi ve getirdiği tık, sonra ne zaman, kime, ne yazıyor, nasıl görünüyor. Her dokunuş hemen afişe geçer; en altta tek iş.
import { useEffect, useRef, useState } from "react"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import DiceFaces05Icon from "@hugeicons/core-free-icons/DiceFaces05Icon"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import { COMPANIES, PEOPLE } from "@tyro/world"
import { Button, day, downloadBlob, Field, Icon, Input, Lens, num, pct, Segmented, Select, Spark, Switch, toast, useTheme, Why } from "@tyro/ui"
import { Art, ARTS } from "../art/index.jsx"
import { Mark, pal, PALETTES } from "../brand/index.js"
import { Banner, bannerSvg, LAYOUTS } from "../cards/index.jsx"
import { toBlob } from "../export/raster.js"
import { audience, campaign, campaignDays, campaignTotals, carriers, D, identity, overlaps, removeCampaign, store, useSign } from "../state/index.js"
import { loose, patch, whole } from "./Campaign.model.js"
import { Phase } from "../look/parts.jsx"
import { Safe } from "./Team.safe.jsx"

const DEPTS = [...new Set(PEOPLE.map((p) => p.dept))].sort((a, b) => a.localeCompare(b, "tr"))
/** Yazarken afiş canlı değişir, bırakınca tek adım olur */
function Words({ c, k, label }) {
  const from = useRef(null), set = (v) => store.set((s) => ({ ...s, campaigns: { ...s.campaigns, [c.id]: whole(c, { ...s.campaigns[c.id], [k]: v }) } }))
  const end = (keep) => { const f = from.current; from.current = null; if (!f) return; const v = String(campaign(c.id)?.[k] ?? "").trim(), old = f.v; store.set(() => f.s); if (keep && v !== old && (v || !/^title/.test(k))) patch(c.id, { [k]: v }, "Yazı değişti") }
  const last = useRef(end); last.current = end
  useEffect(() => () => last.current(true), [])
  return <Field label={label}><Input value={c[k] ?? ""} maxLength={/^title/.test(k) ? 40 : 22} onFocus={() => { from.current = { s: store.get(), v: c[k] ?? "" } }} onChange={(v) => { from.current ??= { s: store.get(), v: c[k] ?? "" }; set(v) }} onBlur={() => end(true)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(false); e.currentTarget.blur() } }} /></Field>
}
/** Kime: her şirket bir taş, içindeki noktalar kişileri. Afişi taşıyacak olan yanar */
function Who({ c, save }) {
  const got = new Set(audience(c.id)), all = c.target.companies, flip = (id) => { const n = !all.length ? [id] : all.includes(id) ? all.filter((x) => x !== id) : [...all, id]; save({ target: { ...c.target, companies: n.length === COMPANIES.length ? [] : n } }, "Hedef değişti") }
  const firms = COMPANIES.map((f) => ({ f, l: PEOPLE.filter((p) => identity(p.id).companyId === f.id) })).filter((x) => x.l.length).sort((a, b) => b.l.length - a.l.length)
  return (
    <section>
      <div className="ty-row sgc-line"><h4>Kimin imzasında</h4><span className="ty-3 ty-s">{got.size} kişi</span><span className="ty-gap" /><Select multiple all="Bütün birimler" label="Birim" options={DEPTS} value={c.target.depts} onChange={(v) => save({ target: { ...c.target, depts: v } }, "Hedef değişti")} align="end" /></div>
      <div className="sgc-firms">{firms.map(({ f, l }) => <button key={f.id} type="button" aria-pressed={!all.length || all.includes(f.id)} aria-label={f.short} data-tip={`${f.short} · ${l.filter((p) => got.has(p.id)).length}/${l.length}`} style={{ flexGrow: Math.sqrt(l.length) }} onClick={() => flip(f.id)}><b><Mark company={f.id} size={16} color="currentColor" />{f.short.replace("TYRO ", "")}</b><span>{l.map((p) => <i key={p.id} data-on={got.has(p.id) || undefined} />)}</span></button>)}</div>
    </section>
  )
}

export function CampaignLens({ id, onClose, onOpen, onReuse, onFree }) {
  useSign()
  const [theme] = useTheme(), dark = theme === "dark", [lang, setLang] = useState("tr"), c = campaign(id)
  if (!c) return null
  const en = lang === "en", save = (p, label) => patch(id, p, label), p = pal(c.palette, dark), t = campaignTotals(id), days = campaignDays(id), clash = overlaps(id), on = carriers(id).length, left = loose().find((x) => x.id === id)
  const png = async () => { downloadBlob(await toBlob(bannerSvg(c, { lang }), 600, 150, "image/png"), `${c.id}-600x150.png`); toast("Afiş indi") }
  const drop = () => { const undo = removeCampaign(id); onClose(); toast("Afiş kaldırıldı", { undo }) }
  const when = (k, v) => { if (!v) return; const n = { start: c.start, end: c.end, [k]: v }; if (n.end < n.start) n[k === "start" ? "end" : "start"] = v; save(n, "Tarih değişti") }
  return (
    <Lens open id={id} title={c.title} sub={`${day(c.start)} – ${day(c.end)}${on ? `, ${on} imzada` : ""}`} onClose={onClose} width="29rem"
      actions={<Segmented size="sm" options={[{ id: "tr", label: "TR" }, { id: "en", label: "EN" }]} value={lang} onChange={setLang} label="Dil" />}
      foot={<>
        {c.phase === "draft" && <Button kind="ink" onClick={() => toast("Afiş takvimde", { undo: save({ draft: false }, "Afiş yayına alındı") })}>Yayına al</Button>}
        {c.phase === "planned" && <Button onClick={() => toast("Taslağa alındı", { undo: save({ draft: true }, "Taslağa alındı") })}>Taslağa al</Button>}
        {c.phase === "live" && <Button onClick={() => toast("Afiş bitti", { undo: save(c.start > D(-1) ? { draft: true } : { end: D(-1) }, "Afiş bitirildi") })}>Bugün bitir</Button>}
        {c.phase === "ended" && <Button kind="ink" onClick={() => onReuse(c)}>Yeniden kullan</Button>}
        <span className="ty-gap" />
        <Button kind="ghost" icon={Download01Icon} tip="PNG indir" aria-label="PNG indir" onClick={png} />
        {c.phase !== "ended" && <Button kind="ghost" icon={Copy01Icon} tip="Kopyasını çıkar" aria-label="Kopyasını çıkar" onClick={() => onReuse(c)} />}
        <Button kind="ghost" icon={Delete02Icon} tip="Kaldır" aria-label="Kaldır" onClick={drop} />
      </>}>
      <div className="sgc-show"><Banner campaign={c} lang={lang} /></div>
      {left && <section className="ty-row sgc-birak"><span><b>{left.people.length} imzada</b> hâlâ duruyor</span><span className="ty-gap" /><Button size="sm" onClick={() => onFree(left.people)}>Yenisine geç</Button></section>}
      {days.length > 1 ? <section className="sgc-clicks">
        <div><Why source={`${num(t.sent)} iletiden ${num(t.clicks)} tıklama`} rows={[{ label: "Tıklama", v: t.clicks, text: num(t.clicks), tone: p.accent }, { label: "Giden ileti", v: t.sent, text: num(t.sent), op: "÷" }, { label: "Oran", v: t.rate, text: pct(t.rate, 2), total: true }]}><b className="ty-mid ty-tab">{num(t.clicks)} tık</b></Why><small className="ty-3">bin iletide {num(t.rate * 1000, 1)}</small></div>
        <Spark data={days.map((x) => x.clicks)} height={58} tone={p.accent} orb={c.phase === "live"} tip={(i) => <><b>{num(days[i].clicks)}</b> {day(days[i].d)}</>} label="Günlük tıklama" />
      </section> : <p className="sgc-durum"><Phase of={c} />{c.phase === "draft" ? "Yayına alınca günü gelince çıkar" : "Günü gelince kendiliğinden çıkar"}</p>}
      <section><h4>Ne zaman</h4>
        <div className="sgc-when-row"><Field label="Başlangıç"><Input type="date" value={c.start} onChange={(v) => when("start", v)} /></Field><Field label="Bitiş"><Input type="date" value={c.end} onChange={(v) => when("end", v)} /></Field></div>
        {clash.map((x) => { const o = campaign(x.id), under = o.priority > c.priority || (o.priority === c.priority && o.start > c.start); return <button key={x.id} type="button" className="sgc-clash" onClick={() => onOpen(x.id)} data-tip={under ? "Ortak kişilerde o görünür" : "Ortak kişilerde bu görünür"}><span data-under={under || undefined}><i style={{ background: p.accent }} /><i style={{ background: pal(o.palette, dark).accent }} /></span><span className="ty-cut">{x.title}</span><small className="ty-3 ty-tab">{x.days} gün üst üste, {x.people} kişi</small></button> })}
        {clash.length > 0 && <div className="ty-row sgc-once"><span className="ty-2">Üst üste gelince bu görünsün</span><span className="ty-gap" /><Switch on={c.priority > 1} label="Öncelikli" onChange={(v) => save({ priority: v ? 2 : 1 }, "Öncelik değişti")} /></div>}
      </section>
      <Who c={c} save={save} />
      <section><h4>Ne yazıyor</h4><div className="sgc-words"><Words key={`t${lang}${id}`} c={c} k={en ? "titleEn" : "title"} label="Başlık" /><Words key={`c${lang}${id}`} c={c} k={en ? "ctaEn" : "cta"} label="Düğme" /></div></section>
      <section className="sgc-gorunus"><h4>Nasıl görünüyor</h4>
        <div className="sgc-layouts" role="radiogroup" aria-label="Kurulum">{LAYOUTS.map((l) => <button key={l.id} type="button" role="radio" aria-checked={c.layout === l.id} aria-label={l.label} data-tip={l.label} data-olcek="" onClick={() => save({ layout: l.id }, "Kurulum değişti")}><Banner campaign={{ ...c, layout: l.id }} lang={lang} /></button>)}</div>
        <div className="sgc-pals" role="radiogroup" aria-label="Palet">{PALETTES.map((x) => { const q = pal(x.id); return <button key={x.id} type="button" role="radio" aria-checked={c.palette === x.id} aria-label={x.label} data-tip={x.label} style={{ "--p1": q.accent, "--p2": q.second, "--p3": q.tint }} onClick={() => save({ palette: x.id }, "Palet değişti")} /> })}</div>
        <div className="sgc-arts" role="radiogroup" aria-label="Sanat">{ARTS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={c.art === x.id} aria-label={x.label} data-tip={x.label} onClick={() => save({ art: x.id }, "Sanat değişti")}><Safe ratio={1.5} key={`${c.seed}|${c.palette}`} tone={p.tint}><Art kind={x.id} seed={c.seed} palette={c.palette} ratio={1.5} /></Safe></button>)}<button type="button" className="sgc-dice" aria-label="Yeni eser" data-tip="Zar at" onClick={() => save({ seed: `${c.id}-${Math.random().toString(36).slice(2, 7)}` }, "Yeni eser")}><DiceIcon /></button></div>
      </section>
    </Lens>
  )
}
const DiceIcon = () => <Icon of={DiceFaces05Icon} size={20} />
