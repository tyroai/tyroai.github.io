// Marka: renk kartelası yelpazesi. Adres: #/marka?sirket=TYBO&muhur=12 · mercek #/marka/<şirket kimliği>
import { startTransition, useCallback, useMemo, useRef, useState } from "react"
import { Button, day, Dock, parseIso, Segmented, Stage, toast, useTheme } from "@tyro/ui"
import { company } from "@tyro/world"
import { Lockup, MARKS, pal } from "../brand/index.js"
import { brand, brandSeals, setCompany, useIdentity } from "../state/index.js"
import { Fan } from "./Brand.fan.jsx"
import { CompanyLens } from "./Brand.lens.jsx"
import { lookAt, sealLook, unsealedCompanies, wear } from "./Brand.past.js"
import { Rules } from "./Brand.rules.jsx"
import { Veil } from "./Brand.veil.jsx"
import "./Brand.css"

const known = (id) => MARKS.some((m) => m.companyId === id)
export default function Brand({ parts, query, go }) {
  const me = useIdentity(), b = brand(), [trial, setTrial] = useState(null), lens = known(parts[1]) ? parts[1] : null
  const focus = lens ?? (known(query.sirket) ? query.sirket : me.companyId), seals = brandSeals().slice(-3), fresh = unsealedCompanies()
  const pastNo = seals.find((s) => String(s.no) === query.muhur)?.no ?? (fresh.length ? b.no : seals[seals.length - 2].no)
  const set = useCallback((q) => go(lens ? `marka/${lens}` : "marka", { ...query, ...q }, { replace: true }), [go, lens, query])
  // Kanatların üstünden hızla geçerken masa çizilmez; bir kanatta durunca kimlik o paleti giyer (kare düşmez)
  const dwell = useRef(0), preview = useCallback((t) => { clearTimeout(dwell.current); if (t) dwell.current = setTimeout(() => startTransition(() => setTrial(t)), 120); else setTrial(null) }, [])
  const look = trial && trial.id === focus ? { ...b.companies[focus], palette: trial.palette } : b.companies[focus]
  const now = useMemo(() => wear(focus, look), [focus, look.palette, look.signature, look.card, look.art, me]), was = useMemo(() => wear(focus, lookAt(pastNo, focus)), [focus, pastNo, me])
  // Masa bakılan paleti giyer: kanada dokununca yalnız kâğıtlar değil zemin de döner
  const [theme] = useTheme(), dark = theme === "dark", ton = pal(now.palette, dark)
  const put = (id, palette) => { if (b.companies[id].palette === palette) return; const undo = setCompany(id, { palette }, `${company(id).short} ${pal(palette).label}`); if (id !== focus) set({ sirket: id }); toast(`${company(id).short}: ${pal(palette).label}`, { undo }) }
  const pick = (id, again) => { if (lens) go(`marka/${id}`, query, { replace: true }); else if (again) go(`marka/${id}`, query); else set({ sirket: id }) }
  const stamp = () => { const r = sealLook(fresh.map((c) => company(c).short.replace("TYRO ", "")).join(", ")); set({ muhur: null }); toast(`Marka sürümü ${r.no} yayında`, { undo: r.undo }) }
  return (
    <>
      <Stage className="sgb-stage sg-desk" data-lens={lens ? "" : undefined} style={{ "--ground": ton.ground, "--tint": ton.tint, "--deep": dark ? "#000" : ton.ink }}>
        <Fan companies={b.companies} focus={focus} onFocus={pick} onWear={put} onTry={preview} />
        <button type="button" className="sgb-name" aria-label={`${company(focus).short} ayrıntısı`} data-tip="Çizimi, tonlar ve dosyalar" onClick={() => go(`marka/${focus}`, query)}><Lockup company={focus} size={40} color={pal(now.palette).accent} /></button>
        <Veil now={now} was={was} labels={[`Sürüm ${pastNo}`, trial ? pal(trial.palette).label : fresh.length ? "Taslak" : `Sürüm ${b.no}`]} />
        <Dock label="Marka">
          <Segmented label="Karşılaştır" size="sm" value={pastNo} onChange={(no) => set({ muhur: no })} options={seals.filter((s) => s.no !== b.no || fresh.length).map((s) => ({ id: s.no, label: `Sürüm ${s.no}`, tip: `${day(parseIso(s.at))}, ${s.reason}` }))} />
          <hr />
          <Button kind={fresh.length ? "ink" : "ghost"} size="sm" disabled={!fresh.length} tip={fresh.length ? `${fresh.length} şirketin yeni hâlini yayına al` : "Değişiklik yok"} onClick={stamp}>Mühürle</Button>
        </Dock>
      </Stage>
      <Rules identity={now} />
      <CompanyLens id={lens} onClose={() => go("marka", { ...query, sirket: focus })} />
    </>
  )
}
