// Kişi merceği: bütün yüzeyleri tek yığında. Perde solda mühürdeki hâli (dışarıda görünen), sağda şimdiki hâli gösterir.
import { useEffect, useMemo, useRef, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import SmartPhone01Icon from "@hugeicons/core-free-icons/SmartPhone01Icon"
import { ME, PEOPLE, person } from "@tyro/world"
import { Button, day, Face, Field, Input, Lens, toast } from "@tyro/ui"
import { cardPath, changesOf, commitField, decide, dress, identity, identityAt, KEY_LABEL, lateBanner, OFFICES, pendingOf, reasonsOf, releaseBanners, remind, remindedAt, revertTo, sealPeople, SEEDS, STATUS, typeField, useSign, fillPhones, roleEn } from "../state/index.js"
import { pal } from "../brand/index.js"
import { closingText, SIGNATURES } from "../signatures/list.js"
import { Stack } from "./Person.stack.jsx"
import { Seals } from "./Person.seals.jsx"
import "./Person.css"

const named = { closing: (v) => closingText(v) || "Yok", palette: (v) => (v ? pal(v).label : undefined), signature: (v) => SIGNATURES.find((p) => p.id === v)?.label, officeId: (v) => OFFICES.find((o) => o.id === v)?.city, banner: (v) => ({ auto: "Kendiliğinden", none: "Yok" })[v] ?? "Sabit", darkSafe: (v) => (v ? "Açık" : "Kapalı") }
const say = (k, v) => named[k]?.(v) ?? (typeof v === "string" || typeof v === "number" ? v || "Boş" : "Değişti")

export function PersonLens({ id, onClose, go, query }) {
  useSign()
  const [past, setPast] = useState(null), known = SEEDS.has(id)
  useEffect(() => setPast(null), [id])
  // Ok tuşları: duvarda bir sonrakine
  const walk = (d) => { const i = PEOPLE.findIndex((p) => p.id === id); go?.(`ekip/${PEOPLE[(i + d + PEOPLE.length) % PEOPLE.length].id}`, query) }
  const w = useRef(walk); w.current = walk
  useEffect(() => { if (!known) return undefined; const f = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.defaultPrevented || e.metaKey || e.altKey || e.target.closest?.("input, textarea, [role=slider], [role=radiogroup], .sge-card, .ty-pop, .ty-ask, .ty-lit")) return; e.preventDefault(); w.current(d) }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f) }, [known])
  if (!known) return null
  return <Inside key={id} {...{ id, onClose, go, past, setPast, walk }} />
}

function Inside({ id, onClose, go, past, setPast, walk }) {
  const [typing, setTyping] = useState(false), p = identity(id), req = pendingOf(id), diff = changesOf(id).filter((c) => c.key !== "roleEn"), boss = PEOPLE.find((x) => x.name === req?.approver)
  const asked = useMemo(() => (req ? dress(p, { role: req.to, roleEn: roleEn(req.to) || p.roleEn }) : null), [p, req])
  // Perdenin iki yüzü: eski mühür seçiliyse o, yoksa son mühür · sağda talep ya da kayıt
  const from = past ? identityAt(id, past) : p.seal ? identityAt(id, p.seal.no) : null, to = asked ?? p, split = !!from && (!!past || diff.length > 0 || !!asked)
  const seal = () => { const r = sealPeople([id], diff.some((c) => c.key === "role") ? "Yeni unvan" : "Yeni sürüm"); if (r.undo) { setPast(null); toast(`${p.first} mühürlendi`, { undo: r.undo }) } }
  const nudge = () => { const r = remind([id]), a = document.createElement("a"); a.href = r.href; a.click(); toast("Taslak hazır", { undo: r.undo }) }
  const vote = (ok) => toast(ok ? "Onaylandı, yayına hazır" : "Reddedildi", { undo: decide(req.id, ok) })
  const back = () => { const r = revertTo(id, past); if (r) { setPast(null); toast(`${past}. sürüme dönüldü`, { undo: r.undo }) } }
  const lost = p.missing.includes("phone"), ended = lateBanner(p), fresh = p.status === "guncel", asked0 = remindedAt(id)
  return (
    <Lens open id={id} title={p.name} sub={`${p.role} · ${p.companyName}`} onClose={onClose} mark={<i className="sg-dot sgp-dot" data-status={p.status} data-tip={reasonsOf(p).map((r) => r.label).join(", ") || STATUS[p.status]} />}
      actions={go && <><Button kind="ghost" icon={ArrowLeft01Icon} aria-label="Önceki kişi" onClick={() => walk(-1)} /><Button kind="ghost" icon={ArrowRight01Icon} aria-label="Sonraki kişi" onClick={() => walk(1)} /></>}
      foot={<>
        {past ? <><Button kind="ink" onClick={back}>Bu hâle dön</Button><Button kind="ghost" onClick={() => setPast(null)}>Vazgeç</Button></>
          : <span data-light="kisi-muhurle" data-tip={lost ? "Önce cep numarasını tamamla" : fresh ? "Zaten güncel" : p.missing.length ? "Önce eksiği tamamla" : "Yeni hâlini yayına al"}><Button kind="ink" disabled={p.missing.length > 0 || fresh} onClick={seal}>Mühürle</Button></span>}
        <span className="ty-gap" />
        <Button kind="ghost" icon={SmartPhone01Icon} tip="Dijital kart" onClick={() => go?.(cardPath(id))} />
        {!p.isMe && <Button kind="ghost" icon={Mail01Icon} tip={asked0 ? `Taslak ${day(asked0)}` : "Hatırlat"} disabled={fresh} onClick={nudge} />}
      </>}>
      <Stack from={from} to={to} split={split} id={id} now={!!asked} />
      {req && <section className="sgp-ask" data-light="talep">
        <p className="sgp-turn"><s>{req.from}</s><b>{req.to}</b></p>
        {req.approver === ME.name ? <div className="ty-row"><Button kind="soft" size="sm" onClick={() => vote(true)}>Onayla</Button><Button kind="ghost" size="sm" onClick={() => vote(false)}>Reddet</Button><span className="ty-gap" /><small className="ty-3">{day(req.at)}</small></div>
          : <div className="ty-row ty-3 ty-s"><Face name={req.approver} photo={boss?.photo} size={20} tip={false} />{req.approver} onaylayacak</div>}
      </section>}
      {!req && diff.length > 0 && !past && <section>{diff.map((c) => <p key={c.key} className="sgp-turn" data-tip={KEY_LABEL[c.key]}><s>{say(c.key, c.from)}</s><b>{say(c.key, c.to)}</b></p>)}</section>}
      {(lost || typing) && <section className="sgp-fix"><Field label="Cep"><Input value={p.phone} inputMode="tel" placeholder="+90" onChange={(v) => typeField(id, "phone", v)} onFocus={() => setTyping(true)} onBlur={() => { setTyping(false); const undo = commitField(id, "phone"); if (undo) toast("Cep numarası yazıldı", { undo }) }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); e.currentTarget.blur() } }} /></Field>{lost && person(id).phone && <Button size="sm" tip="Kadrodaki numara" onMouseDown={(e) => e.preventDefault()} onClick={() => toast("Cep numarası tamamlandı", { undo: fillPhones([id]) })}>{person(id).phone}</Button>}</section>}
      {ended && <section className="ty-row"><span className="ty-cut ty-2">{p.banner.title} bitti</span><span className="ty-gap" /><Button size="sm" onClick={() => toast("Afiş yenilendi", { undo: releaseBanners([id]) })}>Yenisine geç</Button></section>}
      <Seals id={id} past={past} onPick={(no) => setPast(no === past || no === p.seal?.no ? null : no)} />
    </Lens>
  )
}
