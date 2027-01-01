// Organizasyon: şema (dal dal açılan ağaç), şirketler (şirket → ofis → birim tanımları), liste.
import { useEffect, useRef, useState } from "react"
import ArrowDataTransferHorizontalIcon from "@hugeicons/core-free-icons/ArrowDataTransferHorizontalIcon"
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import WarehouseIcon from "@hugeicons/core-free-icons/WarehouseIcon"
import { Button, Face, Faces, Find, go, Icon, Input, num, Pop, Select } from "@tyro/ui"
import { Card, Export, None, Page, Table } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { OFFICES } from "@tyro/world"
import { addFirm, addOffice, addUnit, canMove, deptRole, firmName, firms, moveTo, officeName, rename, reports, roles, say, setDeptRole, teamSize, units, userOf, users, useSel } from "@/state/index.js"
import { finder, setQuery, useLook, useSift } from "@/state/route.js"
import { useHint } from "@/state/insights.jsx"
import { toWhom } from "@/state/words.js"
import { Who } from "@/look/parts.jsx"
import { Tree } from "./Org.Tree.jsx"
import "./Org.css"

const LOOKS = [{ id: "sema", label: "Şema" }, { id: "sirketler", label: "Şirketler" }, { id: "liste", label: "Liste" }]

export function Org() {
  const [look, setLook] = useLook("organizasyon", LOOKS), list = useSel(users), sift = useSift(), hint = useHint("kume"), [move, setMove] = useState(null)
  return (
    <Page name="Organizasyon" sub={`${num(list.length)} kişi`} looks={LOOKS} look={look} onLook={setLook} hint={look === "sema" ? hint : null} acts={look === "liste" && <Export file="tyro organizasyon" sheet="Kişiler" columns={[{ title: "Kişi", key: "name", width: 24 }, { title: "Unvan", key: "title", width: 26 }, { title: "Birim", key: "unit", width: 18 }, { title: "Bağlı olduğu", get: (u) => userOf(u.bossId)?.name ?? "", width: 22 }, { title: "Şirket", get: (u) => firmName(u.firm), width: 18 }, { title: "Ofis", get: (u) => officeName(u.office), width: 16 }, { title: "Ekip", get: (u) => teamSize(u.id), width: 8 }]} rows={list} />}>
      {look === "sema" ? <Tree pick={sift.kim} onMove={setMove} /> : look === "sirketler" ? <Firms sift={sift} /> : <List sift={sift} onMove={setMove} />}
      <MovePop x={move} onClose={() => setMove(null)} />
    </Page>
  )
}

/** "Kime bağlansın?": ekibi olanlar önce. x: { id, el } */
function MovePop({ x, onClose }) {
  const [q, setQ] = useState(""), u = x && userOf(x.id)
  useEffect(() => setQ(""), [x])
  const ok = finder(q), list = u ? users().filter((t) => canMove(u.id, t.id) && ok(t.name, t.title, t.unit)).sort((a, b) => (q ? 0 : reports(b.id).length - reports(a.id).length)).slice(0, 8) : []
  return <Pop anchor={{ current: x?.el }} open={!!x} onClose={onClose} align="center" label="Kime bağlansın?" width="19rem">{u && <div className="og-tasi"><p>{u.name} kime bağlansın?</p><Find value={q} onChange={setQ} autoFocus placeholder="Kişi ara" />{list.map((t) => <button key={t.id} type="button" className="ty-opt" onClick={() => { onClose(); say(`${u.first} artık ${toWhom(t.first)} bağlı`, moveTo([u.id], t.id)) }}><Face name={t.name} size={28} tip={false} /><span>{t.name}</span><small>{reports(t.id).length ? `${reports(t.id).length} kişi` : t.unit}</small></button>)}{!list.length && <p className="ad-soluk">Uygun kişi yok</p>}</div>}</Pop>
}

// ── Liste ──
function List({ sift, onMove }) {
  const all = useSel(users), us = useSel(units), ok = finder(sift.q), rows = all.filter((u) => ok(u.name, u.title, u.unit, userOf(u.bossId)?.name ?? "", officeName(u.office)) && (!sift.birim || u.dept === sift.birim))
  return (
    <div className="og-dikey">
      <SiftBar sift={sift} find="Kişi, unvan, yönetici" picks={[{ key: "birim", label: "Birim", all: "Bütün birimler", options: us.map((g) => ({ id: g.id, label: g.name, hint: g.people.length })) }]} />
      <Card light="liste">{rows.length ? <Table min={56} label="Kişiler" rows={rows} onPick={(u) => go(`kullanicilar/${u.id}`)} columns={[
        { key: "name", title: "Kişi", width: "26%", get: (u) => u.name, render: (u) => <Who id={u.id} /> },
        { key: "unit", title: "Birim", width: "15%", get: (u) => u.unit },
        { key: "boss", title: "Bağlı olduğu", width: "22%", get: (u) => userOf(u.bossId)?.name ?? "", render: (u) => (u.bossId ? <Who id={u.bossId} size={26} sub={null} /> : <span className="ad-soluk">En üstte</span>) },
        { key: "office", title: "Ofis", width: "18%", get: (u) => `${firmName(u.firm)} ${officeName(u.office)}`, render: (u) => <span>{officeName(u.office)}<small className="ad-soluk"> · {firmName(u.firm).replace("TYRO ", "")}</small></span> },
        { key: "team", title: "Ekip", right: true, width: "8%", get: (u) => teamSize(u.id), render: (u) => teamSize(u.id) || <span className="ad-soluk">–</span> },
        { key: "is", title: "", sort: false, width: "11%", right: true, get: () => "", render: (u) => u.bossId && <Button size="sm" kind="ghost" icon={ArrowDataTransferHorizontalIcon} onClick={(e) => { e.stopPropagation(); onMove({ id: u.id, el: e.currentTarget }) }}>Taşı</Button> },
      ]} /> : <None onClear={sift.clear} />}</Card>
    </div>
  )
}

// ── Şirketler ──
const KIND = { hq: Building03Icon, office: Building03Icon, facility: WarehouseIcon, port: CargoShipIcon }
const kindOf = (id) => KIND[OFFICES.find((o) => o.id === id)?.kind] ?? Store01Icon
function Firms({ sift }) {
  const all = useSel(firms), rs = useSel(roles), f = all.find((x) => x.id === sift.sirket) ?? all[0], o = f.offices.find((x) => x.id === sift.ofis) ?? f.offices[0]
  const [add, setAdd] = useState(null), known = useSel(units).map((u) => ({ id: u.id, label: u.name })).filter((u) => !o?.units.some((x) => x.id === u.id))
  const done = (text, r, q) => { say(text, r.undo); setAdd(null); if (q) setQuery(q) }
  return (
    <div className="og-uc">
      <Card name="Şirketler" light="sirketler" side={<Button kind="ghost" size="sm" icon={PlusSignIcon} tip="Şirket ekle" onClick={() => setAdd("sirket")} />}><ul className="og-kat">
        {add === "sirket" && <Adder ask="Şirketin adı" city onClose={() => setAdd(null)} onSave={(name, city) => { const r = addFirm(name, city); done(`${name} eklendi`, r, { sirket: r.id, ofis: null }) }} />}
        {all.map((x) => <li key={x.id} data-on={x.id === f.id || undefined}><button type="button" aria-pressed={x.id === f.id} onClick={() => setQuery({ sirket: x.id, ofis: null })}><i className="og-damga">{x.name.replace("TYRO ", "").slice(0, 2)}</i><span><Editable value={x.name} onSave={(t) => say("Ad değişti", rename(x.key, x.name, t))} /><small>{x.sector}, {x.city}</small></span><em>{x.people.length || "–"}</em></button></li>)}
      </ul></Card>
      <Card name="Ofisler" light="ofisler" side={<Button kind="ghost" size="sm" icon={PlusSignIcon} tip="Ofis ekle" onClick={() => setAdd("ofis")} />}><ul className="og-kat">
        {add === "ofis" && <Adder ask="Ofisin adı" city onClose={() => setAdd(null)} onSave={(name, city) => { const r = addOffice(f.id, name, city); done(`${name} eklendi`, r, { ofis: r.id }) }} />}
        {f.offices.map((x) => <li key={x.id} data-on={x.id === o?.id || undefined}><button type="button" aria-pressed={x.id === o?.id} onClick={() => setQuery({ ofis: x.id })}><i className="og-damga"><Icon of={kindOf(x.id)} size={18} /></i><span><Editable value={x.name} onSave={(t) => say("Ad değişti", rename(x.key, x.name, t))} /><small>{x.city}</small></span>{x.people.length > 0 ? <Faces people={x.people} max={3} size={26} /> : <em>–</em>}</button></li>)}
        {!f.offices.length && add !== "ofis" && <li className="og-bos"><p>Henüz ofisi yok</p><Button size="sm" onClick={() => setAdd("ofis")}>Ofis ekle</Button></li>}
      </ul></Card>
      <Card name="Birimler" light="birimler" side={o && <Button kind="ghost" size="sm" icon={PlusSignIcon} tip="Birim ekle" onClick={() => setAdd("birim")} />}><ul className="og-kat og-birim">
        {add === "birim" && <Adder ask="Birimin adı" options={known} onClose={() => setAdd(null)} onSave={(name) => done(`${known.find((k) => k.id === name)?.label ?? name} eklendi`, addUnit(f.id, o.id, name))} />}
        {o?.units.map((x) => <li key={x.id}><div><span><Editable value={x.name} onSave={(t) => say("Ad değişti", rename(x.key, x.name, t))} /><small>{x.people.length ? `${x.people.length} kişi` : "Henüz kimse yok"}</small></span>{x.people.length > 0 && <Faces people={x.people} max={4} size={26} />}</div><div className="og-rol"><small data-tip="Bu birime yeni gelen bu yetkilerle başlar">Yeni gelenin rolü</small><Select size="sm" kind="soft" align="end" label="Yeni gelenin rolü" value={deptRole(x.id)} options={rs.map((r) => ({ id: r.id, label: r.name }))} onChange={(v) => v !== deptRole(x.id) && say(`${x.name}: yeni gelen ${rs.find((r) => r.id === v).name} olur`, setDeptRole(x.id, v))} /></div></li>)}
        {o && !o.units.length && add !== "birim" && <li className="og-bos"><p>Birim tanımlı değil</p><Button size="sm" onClick={() => setAdd("birim")}>Birim ekle</Button></li>}
      </ul></Card>
    </div>
  )
}
/** Yerinde ad değiştirme: kaleme bas, yaz, Enter */
function Editable({ value, onSave }) {
  const [t, set] = useState(null), box = useRef(null)
  const save = () => { const v = t?.trim(); set(null); if (v && v !== value) onSave(v) }
  if (t === null) return <b>{value}<span role="button" tabIndex={0} className="og-kalem" aria-label={`${value} adını değiştir`} data-tip="Adını değiştir" onClick={(e) => { e.stopPropagation(); set(value) }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); set(value) } }}><Icon of={PencilEdit02Icon} size={14} /></span></b>
  return <input ref={box} className="ty-input og-yaz" autoFocus value={t} aria-label="Yeni ad" onFocus={(e) => e.target.select()} onClick={(e) => e.stopPropagation()} onChange={(e) => set(e.target.value)} onBlur={save} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") save(); if (e.key === "Escape") { e.preventDefault(); set(null) } }} />
}
const TOWNS = [...new Set(OFFICES.map((o) => o.city))].sort((a, b) => a.localeCompare(b, "tr"))
/** Ekleme satırı: ad ve şehir, ya da hazır birimlerden seçim */
function Adder({ ask, city, options, onSave, onClose }) {
  const [name, set] = useState(""), [town, setTown] = useState("İstanbul"), ok = name.trim().length > 1
  const submit = (e) => { e.preventDefault(); if (ok) onSave(name.trim(), town) }
  return <li className="og-ekle"><form onSubmit={submit} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); onClose() } }}><Input autoFocus value={name} onChange={set} placeholder={ask} aria-label={ask} /><div>{city && <Select size="sm" kind="soft" label="Şehir" value={town} options={TOWNS} onChange={setTown} />}{options?.length > 0 && <Select size="sm" kind="soft" label="Hazır birim" all="Hazır birim" value={null} options={options} onChange={(v) => v && onSave(v)} />}<span className="ty-gap" /><Button size="sm" kind="ghost" onClick={onClose}>Vazgeç</Button><Button size="sm" kind="ink" type="submit" disabled={!ok}>Ekle</Button></div></form></li>
}
