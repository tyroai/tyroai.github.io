// Kişi merceği: önce imzasının gerçek önizlemesi (solda yayındaki, sağda yenisi), sonra ne eksik, en altta tek iş.
import { useEffect, useMemo, useRef, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import SmartPhone01Icon from "@hugeicons/core-free-icons/SmartPhone01Icon"
import { ME, PEOPLE, person } from "@tyro/world"
import { Button, day, Face, Field, Input, iso, Lens, rel, toast } from "@tyro/ui"
import { bannerOn, cardPath, changesOf, commitField, decide, dress, fillPhones, identity, identityAt, KEY_LABEL, lateBanner, OFFICES, pendingOf, reasonsOf, remind, remindedAt, revertTo, refresh, roleEn, SEEDS, T, typeField, useSign } from "../state/index.js"
import { pal } from "../brand/index.js"
import { Status } from "../look/parts.jsx"
import { closingText, SIGNATURES } from "../signatures/list.js"
import { Stack } from "./Person.stack.jsx"
import { Seals } from "./Person.seals.jsx"
import "./Person.css"

const named = { closing: (v) => closingText(v) || "Yok", palette: (v) => (v ? pal(v).label : undefined), signature: (v) => SIGNATURES.find((p) => p.id === v)?.label, officeId: (v) => OFFICES.find((o) => o.id === v)?.city, banner: (v) => ({ auto: "Kendiliğinden", none: "Yok" })[v] ?? "Sabit", darkSafe: (v) => (v ? "Açık" : "Kapalı") }
const say = (k, v) => named[k]?.(v) ?? (typeof v === "string" || typeof v === "number" ? v || "Boş" : "Değişti")
/** Afişi kendiliğinden seçilen imzada bugün hangi afiş duruyorsa o görünür */
const worn = (i) => (i.bannerMode === "auto" ? { ...i, banner: bannerOn(i.id, iso(T)) } : i)

/** order: listede o an görünen kişiler; ok tuşları ve başlıktaki oklar bu sırayla gezer */
export function PersonLens({ id, order, onClose, go }) {
  useSign()
  const [past, setPast] = useState(null), known = SEEDS.has(id), list = order?.some((p) => p.id === id) ? order : PEOPLE
  useEffect(() => setPast(null), [id])
  const walk = (d) => { const i = list.findIndex((p) => p.id === id); go?.(`ekip/${list[(i + d + list.length) % list.length].id}`, Object.fromEntries(new URLSearchParams(location.hash.split("?")[1] ?? "")), { replace: true }) }
  const w = useRef(walk); w.current = walk
  useEffect(() => { if (!known) return undefined; const f = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.defaultPrevented || e.metaKey || e.altKey || e.target.closest?.("input, textarea, [role=slider], [role=radiogroup], .ty-pop, .ty-ask, .ty-lit")) return; e.preventDefault(); w.current(d) }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f) }, [known])
  if (!known) return null
  return <Inside key={id} {...{ id, onClose, go, past, setPast, walk }} />
}

function Inside({ id, onClose, go, past, setPast, walk }) {
  const [typing, setTyping] = useState(false), p = identity(id), req = pendingOf(id), diff = changesOf(id).filter((c) => c.key !== "roleEn" && c.key !== "banner"), boss = PEOPLE.find((x) => x.name === req?.approver), late = lateBanner(p)
  const asked = useMemo(() => (req ? dress(p, { role: req.to, roleEn: roleEn(req.to) || p.roleEn }) : null), [p, req]), next = useMemo(() => (late ? { ...p, banner: bannerOn(id, iso(T)), bannerMode: "auto" } : p), [p, late, id])
  // Perdenin iki yüzü: eski sürüm seçiliyse o, yoksa yayındaki · sağda talep ya da yeni hâli
  const from = useMemo(() => (past ? worn(identityAt(id, past)) : p.seal ? worn(identityAt(id, p.seal.no)) : null), [p, past, id]), split = !!from && (!!past || diff.length > 0 || late || p.behind > 0 || !!asked)
  const done = p.status === "guncel", lost = p.missing.includes("phone"), why = reasonsOf(p), sent = remindedAt(id)
  const update = () => { const r = refresh([id]); if (r.undo) { setPast(null); toast(`${p.first} güncellendi`, { undo: r.undo }) } }
  const nudge = () => { const r = remind([id]), a = document.createElement("a"); a.href = r.href; a.click(); toast("Hatırlatma taslağı hazır", { undo: r.undo }) }
  const vote = (ok) => toast(ok ? "Onaylandı, güncellemeye hazır" : "Reddedildi", { undo: decide(req.id, ok) })
  const back = () => { const r = revertTo(id, past); if (r) { setPast(null); toast(`${past}. sürüme dönüldü`, { undo: r.undo }) } }
  return (
    <Lens open id={id} title={p.name} sub={`${p.role} · ${p.companyName}`} onClose={onClose} width="29rem" mark={<Face name={p.name} photo={p.photo} size={38} tip={false} />}
      actions={go && <><Button kind="ghost" icon={ArrowLeft01Icon} tip="Önceki kişi" aria-label="Önceki kişi" onClick={() => walk(-1)} /><Button kind="ghost" icon={ArrowRight01Icon} tip="Sonraki kişi" aria-label="Sonraki kişi" onClick={() => walk(1)} /></>}
      foot={<>
        {past ? <><Button kind="ink" onClick={back}>Bu hâle dön</Button><Button kind="ghost" onClick={() => setPast(null)}>Vazgeç</Button></>
          : <span data-light="kisi-muhurle">{done ? <span className="ty-2 ty-s">Yapılacak bir şey yok</span> : p.missing.length && !p.isMe ? <Button kind="ink" icon={Mail01Icon} onClick={nudge}>{sent ? "Yeniden hatırlat" : "Hatırlat"}</Button> : <Button kind="ink" disabled={p.missing.length > 0} tip={p.missing.length ? "Önce eksik alanı doldur" : undefined} onClick={update}>Güncelle</Button>}</span>}
        <span className="ty-gap" />
        {!p.isMe && !done && !p.missing.length && <Button kind="ghost" icon={Mail01Icon} tip={sent ? `Hatırlatıldı, ${day(sent)}` : "Hatırlat"} aria-label="Hatırlat" onClick={nudge} />}
        <Button kind="ghost" icon={SmartPhone01Icon} tip="Dijital kart" aria-label="Dijital kart" onClick={() => go?.(cardPath(id))} />
      </>}>
      <Stack from={from} to={past ? p : asked ?? next} split={split} id={id} now={!!asked && !past} />
      <section className="sgp-hal">
        <header><Status of={{ ...p, reasons: why }} /><small>{p.seal ? `Son güncelleme ${rel(p.seal.at)}` : "Hiç yayınlanmadı"}</small></header>
        {!past && !req && diff.map((c) => <p key={c.key} className="sgp-turn"><small>{KEY_LABEL[c.key]}</small><s>{say(c.key, c.from)}</s><b>{say(c.key, c.to)}</b></p>)}
        {late && <p className="sgp-turn"><small>Afiş</small><s>{p.banner.title}</s><b>{next.banner?.title ?? "Afişsiz"}</b></p>}
        {p.behind > 0 && <p className="sgp-turn"><small>Marka</small><b>Yeni tasarım {p.behind > 1 ? `(${p.behind} yenilik)` : "hazır"}</b></p>}
        {(lost || typing) && <div className="sgp-fix"><Field label="Cep numarası eksik"><Input value={p.phone} inputMode="tel" placeholder="+90" onChange={(v) => typeField(id, "phone", v)} onFocus={() => setTyping(true)} onBlur={() => { setTyping(false); const undo = commitField(id, "phone"); if (undo) toast("Cep numarası yazıldı", { undo }) }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); e.currentTarget.blur() } }} /></Field>{lost && person(id).phone && <Button size="sm" tip="Kadrodaki numara" onMouseDown={(e) => e.preventDefault()} onClick={() => toast("Cep numarası tamamlandı", { undo: fillPhones([id]) })}>{person(id).phone} kullan</Button>}</div>}
        {why.some((r) => r.id === "koyu") && <p className="ty-2 ty-s">İşareti koyu postada görünmüyor</p>}
      </section>
      {req && <section className="sgp-ask" data-light="talep">
        <h4>Unvan değişikliği istiyor</h4>
        <p className="sgp-turn"><small>Unvan</small><s>{req.from}</s><b>{req.to}</b></p>
        {req.approver === ME.name ? <div className="ty-row"><Button size="sm" onClick={() => vote(true)}>Onayla</Button><Button kind="ghost" size="sm" onClick={() => vote(false)}>Reddet</Button><span className="ty-gap" /><small className="ty-3">{day(req.at)}</small></div>
          : <div className="ty-row ty-3 ty-s"><Face name={req.approver} photo={boss?.photo} size={24} tip={false} />{req.approver} onaylayacak</div>}
      </section>}
      {p.seal && <section><h4>Eski sürümleri</h4><Seals id={id} past={past} onPick={(no) => setPast(no === past || no === p.seal?.no ? null : no)} /></section>}
    </Lens>
  )
}
