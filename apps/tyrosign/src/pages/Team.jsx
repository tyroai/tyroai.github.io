// Ekip: 72 yaka kartı tek duvarda. Kimin mührü güncelse çevresi aydınlık. Adres: #/ekip?durum=eski&diz=birim · #/ekip/<kimlik>
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { Button, day, Dock, downloadXlsx, Empty, Hero, lower, Num, Segmented, Stage, toast, usePhone, Why, pct } from "@tyro/ui"
import { brand, counts, remind, sealPeople, SEEDS, spread, STATUS, team, useSign } from "../state/index.js"
import { PersonLens } from "../lens/Person.jsx"
import { canSeal, ORDERS, why } from "./Team.layout.js"
import { Wall } from "./Team.wall.jsx"
import "./Team.css"

/** Mühürle'nin sayısı neden küçük: bu kartlar yırtık duruyor */
const gap = (list) => `${list.length} kişinin ${list.every((p) => p.missing.length === 1 && p.missing[0] === "phone") ? "cep numarası" : "alanı"} eksik`
export const mailTo = (href) => { const a = document.createElement("a"); a.href = href; a.click() }
export default function Team({ parts, query, go }) {
  const s = useSign(), phone = usePhone(), wall = useRef(null), [sel, setSel] = useState(() => new Set()), [torn, setTorn] = useState(false)
  const c = counts(), days = spread(), by = ORDERS.some((o) => o.id === query.diz) ? query.diz : "sirket", state = STATUS[query.durum] ? query.durum : null
  const people = useMemo(() => team().filter((p) => !state || p.status === state), [s, state])
  const id = SEEDS.has(parts[1]) ? parts[1] : null
  const scope = sel.size ? people.filter((p) => sel.has(p.id)) : people, late = scope.filter((p) => p.status !== "guncel"), ready = late.filter(canSeal), cut = late.filter((p) => p.missing.length)
  // Esc önce küreyi ya da merceği kapatır, sonra seçimi bırakır
  useEffect(() => { if (!sel.size || id) return; const f = (e) => { if (e.key === "Escape" && !e.defaultPrevented) setSel(new Set()) }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f) }, [sel, id])
  const show = (q) => { setSel(new Set()); go(id ? `ekip/${id}` : "ekip", { ...query, ...q }) }
  const seal = useCallback((ids) => { const r = sealPeople(ids); setSel(new Set()); if (r.done.length) toast(`${r.done.length} kişi mühürlendi`, { undo: r.undo }) }, [])
  const nudge = () => { const r = remind(late.map((p) => p.id)); mailTo(r.href); toast(`Taslak hazır, ${late.length} kişi`, { undo: r.undo }) }
  const sheet = () => downloadXlsx("tyro-sign-ekip", [{ name: "Ekip", columns: [{ key: "name", title: "Ad", width: 24 }, { key: "role", title: "Unvan", width: 32 }, { key: "companyName", title: "Şirket", width: 18 }, { key: "dept", title: "Birim", width: 18 }, { key: "state", title: "Durum", width: 12 }, { key: "why", title: "Neden", width: 26 }, { key: "no", title: "Marka sürümü", width: 14 }, { key: "at", title: "Yayın tarihi", width: 14 }, { key: "mail", title: "E-posta", width: 34 }], rows: scope.map((p) => ({ ...p, state: STATUS[p.status], why: why(p), no: p.seal?.brandNo ?? "", at: p.seal ? day(p.seal.at) : "" })) }])
  const got = days[days.length - 1].n, all = team(), miss = all.filter((p) => p.seal?.brandNo >= brand().no && p.missing.length).length, changed = got - miss - c.guncel
  const open = useCallback((k) => go(`ekip/${k}`, query), [query]) // eslint-disable-line
  const close = useCallback(() => go("ekip", query), [query]) // eslint-disable-line
  return (
    <>
      <Stage className="sge sg-wall" data-only={state || undefined} data-narrow={(!!id && !phone) || undefined} data-torn={torn || undefined} height="calc(100dvh - 4.4rem)">
        <Wall ref={wall} people={people} by={by} spread={days} pickedId={id} sel={sel} setSel={setSel} onPick={open} onSeal={seal} phone={phone} narrow={!!id && !phone} head={phone ? 268 : 172} />
        <Hero sub={<span className="sge-states" role="group" aria-label="Süz">{Object.keys(STATUS).map((k) => <button key={k} type="button" aria-pressed={state === k} onClick={() => show({ durum: state === k ? null : k })}><i className="sg-dot" data-status={k} /><b className="ty-tab">{c[k]}</b> {lower(STATUS[k])}</button>)}</span>}>
          <Why source={`${c.guncel} / ${c.total} = ${pct(c.rate)}`} rows={[{ label: "Yeni sürümü alan", v: got, text: String(got), tone: "var(--ty-light)" }, { label: "Sonradan değişen", v: changed, text: String(changed), op: "−" }, { label: "Alanı eksik", v: miss, text: String(miss), op: "−" }, { label: "Güncel", v: c.guncel, text: String(c.guncel), total: true }]}><Num className="ty-big" v={c.rate} kind="pct" digits={0} /></Why>
        </Hero>
        {!people.length && <div className="sge-none"><Empty mood="happy" action={<Button onClick={() => show({ durum: null })}>Herkesi göster</Button>}>{state === "guncel" ? "Henüz kimse güncel değil" : state === "eksik" ? "Eksik kimse yok" : "Herkes güncel"}</Empty></div>}
        <div className="sge-bar"><Dock label="Ekip">
          {sel.size > 0 ? <Button kind="ghost" size="sm" icon={Cancel01Icon} onClick={() => setSel(new Set())}>{sel.size} seçili</Button> : <Segmented options={ORDERS} value={by} onChange={(v) => show({ diz: v === "sirket" ? null : v })} label="Diz" />}
          <hr />
          <Button kind="ghost" icon={Download01Icon} tip="Listeyi indir" onClick={sheet} />
          <Button kind="ghost" icon={Mail01Icon} tip="Hatırlatma taslağı" disabled={!late.length} onClick={nudge} />
          <span data-light="ekip-muhurle"><Button kind="ink" size="sm" disabled={!ready.length} tip={cut.length ? gap(cut) : "Yeni hâllerini yayına al"} onPointerEnter={() => setTorn(cut.length > 0)} onPointerLeave={() => setTorn(false)} onFocus={(e) => setTorn(cut.length > 0 && e.currentTarget.matches(":focus-visible"))} onBlur={() => setTorn(false)} onClick={() => { setTorn(false); wall.current?.sweep(ready.map((p) => p.id)) }}>Mühürle{ready.length > 0 && <span className="sge-n ty-tab">{ready.length}</span>}</Button></span>
        </Dock></div>
      </Stage>
      <PersonLens id={id} onClose={close} go={go} query={query} />
    </>
  )
}
