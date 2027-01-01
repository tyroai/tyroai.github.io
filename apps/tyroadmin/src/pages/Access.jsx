// Yetkiler: tablo (kişi × uygulama), uygulamalar (kimde hangi düzey, bakım), roller (şablonlar). Bekleyen talepler üstte.
import { useMemo, useState } from "react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import UnfoldMoreIcon from "@hugeicons/core-free-icons/UnfoldMoreIcon"
import Wrench01Icon from "@hugeicons/core-free-icons/Wrench01Icon"
import { Button, Face, Faces, Field, go, Icon, Input, Lens, rel } from "@tyro/ui"
import { Card, Export, None, Page } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { addRole, APPS, app as appOf, approve, closedOf, deptRole, given, holders, isSpecial, LEVEL, level, lockOf, preview, previewTemplate, reach, reject, requests, roleById, roles, saveRole, say, setClosed, setLevel, setLevels, units, userOf, users, useSel, view } from "@/state/index.js"
import { finder, setQuery, useLook, useSift } from "@/state/route.js"
import { useHint } from "@/state/insights.jsx"
import { AppMark, AppName, Level, LevelKey, LevelPop, LevelRow, Spread, useConfirm, Who } from "@/look/parts.jsx"
import { CloseApp } from "@/look/CloseApp.jsx"
import "./Access.css"

const LOOKS = [{ id: "tablo", label: "Tablo" }, { id: "uygulamalar", label: "Uygulamalar" }, { id: "roller", label: "Roller" }]
const tally = (people, app) => people.reduce((m, u) => { m[u.levels[app]]++; return m }, { yok: 0, gorur: 0, duzenler: 0, yonetir: 0 })

export function Access() {
  const [look, setLook] = useLook("yetkiler", LOOKS), list = useSel(users), sift = useSift()
  const hint = useHint(...(look === "tablo" ? ["bos"] : look === "uygulamalar" ? ["bos"] : ["ozel"])), asks = useSel(requests)
  const acts = look === "roller" ? <NewRole /> : look === "tablo" ? <Export file="tyro yetkiler" sheet="Yetkiler" columns={[{ title: "Kişi", key: "name", width: 24 }, { title: "Birim", key: "unit", width: 18 }, { title: "Rol", key: "role", width: 18 }, ...APPS.map((a) => ({ title: a.short, get: (u) => level(u.levels[a.id]).label, width: 12 }))]} rows={list} /> : null
  return (
    <Page name="Yetkiler" looks={LOOKS} look={look} onLook={setLook} acts={acts} flow={look === "roller"} hint={asks.length && look === "tablo" ? null : hint}>
      {look === "tablo" ? <Matrix sift={sift} asks={asks} /> : look === "uygulamalar" ? <ByApp sift={sift} /> : <Roles />}
    </Page>
  )
}

// ── Bekleyen talepler ──
export function Asks({ list }) {
  const [all, setAll] = useState(false), rest = list.length - 3
  return <div className="yt-talepler"><ul className="yt-talep" data-light="talepler">{(all ? list : list.slice(0, 3)).map((r) => { const u = userOf(r.who); return (
    <li key={r.id} data-light={`talep-${r.id}`}>
      <Face name={u.name} size={38} tip={false} />
      <div><b>{u.name}</b><small data-tip={[rel(new Date(r.at)), r.why].filter(Boolean).join(": ")}>{appOf(r.app).short} istiyor</small></div>
      <AppMark id={r.app} size={30} />
      <div className="yt-talep-is"><Button size="sm" kind="ghost" onClick={() => say(`${u.first} için reddedildi`, reject(r.id))}>Reddet</Button><Button size="sm" onClick={() => say(`${u.first} artık ${appOf(r.app).short} açabilir`, approve(r.id))}>Onayla</Button></div>
    </li>) })}</ul>
    {rest > 0 && <Button size="sm" kind="ghost" onClick={() => setAll(!all)}>{all ? "Daralt" : `${rest} talep daha`}</Button>}</div>
}

// ── Tablo ──
function Matrix({ sift, asks }) {
  const all = useSel(units), rs = useSel(roles), kept = view.use((v) => v.openDept), [at, setAt] = useState(null), [confirm, ask] = useConfirm()
  const ok = finder(sift.q), busy = sift.q || sift.rol || sift.tur || sift.birim
  const shown = all.map((g) => ({ ...g, rows: g.people.filter((u) => ok(u.name, u.title, u.unit, u.role) && (!sift.birim || g.id === sift.birim) && (!sift.rol || u.roleId === sift.rol) && (!sift.tur || u.special.length > 0)) })).filter((g) => g.rows.length)
  const open = kept ?? ["Yönetim", "Satış"], isOpen = (g) => !!busy || open.includes(g.id)
  const flip = (id) => view.set((v) => ({ ...v, openDept: open.includes(id) ? open.filter((x) => x !== id) : [...open, id] }))
  const every = all.every((g) => open.includes(g.id)), nSpecial = users().filter((u) => u.special.length).length
  const cell = (e, u, a) => setAt({ el: e.currentTarget, kind: "kisi", id: u.id, app: a.id, title: `${u.name}, ${a.short}`, sub: isSpecial(u.id, a.id) ? "Rolünden farklı, elle verilmiş" : `${u.role} rolünden geliyor`, value: u.levels[a.id], base: given(u.id, a.id), lock: lockOf(u.id, a.id) })
  const group = (e, g, a) => { const t = tally(g.people, a.id), one = LEVEL.find((l) => t[l.id] === g.people.length); setAt({ el: e.currentTarget, kind: "birim", g, app: a.id, title: `${g.name}, ${a.short}`, sub: `${g.people.length} kişiye birlikte ver`, value: one?.id, base: roleById(deptRole(g.id)).levels[a.id] }) }
  const pick = (to) => {
    if (at.kind === "kisi") { const u = userOf(at.id); return say(`${u.first}: ${appOf(at.app).short} ${level(to).label.toLocaleLowerCase("tr")}`, setLevel(at.id, at.app, to)) }
    const plan = preview(at.g.people.map((u) => ({ id: u.id, app: at.app, to })))
    ask({ title: `${at.g.name}: ${appOf(at.app).short} ${level(to).label.toLocaleLowerCase("tr")}`, plan, run: () => say(`${plan.people.length} kişinin erişimi değişti`, setLevels(plan.rows, `${at.g.name}, ${appOf(at.app).name}`)) })
  }
  return (
    <div className="yt-dikey">
      {asks.length > 0 && <Asks list={asks} />}
      <SiftBar sift={sift} find="Kişi ara" hits={(t) => users().filter((u) => finder(t)(u.name, u.title)).slice(0, 6).map((u) => ({ id: u.id, label: u.name, kind: u.unit, mark: <Face name={u.name} size={22} tip={false} />, run: () => go(`kullanicilar/${u.id}`) }))}
        picks={[{ key: "birim", label: "Birim", all: "Bütün birimler", options: all.map((g) => ({ id: g.id, label: g.name, hint: g.people.length })) }, { key: "rol", label: "Rol", all: "Bütün roller", options: rs.map((r) => ({ id: r.id, label: r.name })) }]}
        end={<LevelKey />}>
        <button type="button" className="fv-hap" aria-pressed={!!sift.tur} data-tip="Rolünden farklı yetkisi olanlar" onClick={() => sift.set({ tur: sift.tur ? null : "ozel" })}>Özel<b>{nSpecial}</b></button>
      </SiftBar>
      <Card className="yt-kart" light="tablo">
        {shown.length ? <div className="yt-kay"><table className="yt-tablo" aria-label="Kişi ve uygulama yetkileri">
          <colgroup><col className="yt-ad" />{APPS.map((a) => <col key={a.id} />)}</colgroup>
          <thead><tr><th scope="col"><button type="button" className="fv-more" disabled={!!busy} onClick={() => view.set((v) => ({ ...v, openDept: every ? [] : all.map((g) => g.id) }))}><Icon of={UnfoldMoreIcon} size={15} />{every ? "Hepsini kapat" : "Hepsini aç"}</button></th>
            {APPS.map((a) => <th key={a.id} scope="col"><button type="button" data-tip={`${a.name}: ${reach(a.id)} kişi`} onClick={() => setQuery({ gorunum: "uygulamalar", app: a.id })}><AppMark id={a.id} size={26} tip={false} /><span>{a.short}</span></button></th>)}</tr></thead>
          {shown.map((g) => <tbody key={g.id} data-acik={isOpen(g) || undefined}>
            <tr className="yt-birim" data-light={`birim-${g.id}`}><th scope="rowgroup"><button type="button" aria-expanded={isOpen(g)} onClick={() => flip(g.id)}><Icon of={ArrowDown01Icon} size={16} /><b>{g.name}</b><small>{g.rows.length}</small>{!isOpen(g) && <Faces people={g.rows} max={4} size={24} />}</button></th>
              {APPS.map((a) => { const t = tally(g.people, a.id), n = g.people.length - t.yok; return <td key={a.id}><button type="button" aria-label={`${g.name}, ${a.short}: ${g.people.length} kişiden ${n}`} onClick={(e) => group(e, g, a)} data-bos={!n || undefined}><Spread app={a.id} n={t} total={g.people.length} /><small>{n || "Yok"}</small></button></td> })}</tr>
            {isOpen(g) && g.rows.map((u) => <tr key={u.id} data-light={`kisi-${u.id}`} data-off={u.off || undefined}><th scope="row"><Who id={u.id} size={30} sub={u.off ? "Girişi kapalı" : u.title} onClick={() => go(`kullanicilar/${u.id}`)} /></th>
              {APPS.map((a) => <td key={a.id}><button type="button" aria-label={`${u.name}, ${a.short}: ${level(u.levels[a.id]).label}`} data-kilit={lockOf(u.id, a.id) ? "" : undefined} onClick={(e) => cell(e, u, a)}><Level l={u.levels[a.id]} app={a.id} special={u.special.includes(a.id)} /></button></td>)}</tr>)}
          </tbody>)}
        </table></div> : <None onClear={sift.clear} />}
      </Card>
      <LevelPop at={at} onClose={() => setAt(null)} onPick={pick} />{confirm}
    </div>
  )
}

// ── Uygulama uygulama ──
function ByApp({ sift }) {
  const h = useSel(holders), all = useSel(units), a = APPS.find((x) => x.id === sift.app) ?? APPS.find((x) => x.id === "trade"), closed = useSel(closedOf, a.id), [confirm, ask] = useConfirm(), [shut, setShut] = useState(null), total = useSel(users).length
  const give = (g, to) => { const plan = preview(g.people.map((u) => ({ id: u.id, app: a.id, to }))); ask({ title: `${g.name}: ${a.short} ${level(to).label.toLocaleLowerCase("tr")}`, plan, run: () => say(`${plan.people.length} kişinin erişimi değişti`, setLevels(plan.rows, `${g.name}, ${a.name}`)) }) }
  return (
    <div className="yt-iki">
      <ul className="yt-raf" data-light="uygulama-raf">{APPS.map((x) => { const t = h[x.id], n = total - t.yok.length; return <li key={x.id}><button type="button" aria-pressed={x.id === a.id} style={{ "--u": x.tone }} onClick={() => setQuery({ app: x.id })}><AppMark id={x.id} size={34} full={x.id === a.id} tip={false} /><span><b>{x.short}</b><Spread app={x.id} n={{ yonetir: t.yonetir.length, duzenler: t.duzenler.length, gorur: t.gorur.length }} total={total} /></span><em>{closedOf(x.id) ? <Icon of={Wrench01Icon} size={15} /> : n}</em></button></li> })}</ul>
      <div className="yt-sag" key={a.id} style={{ "--u": a.tone }}>
        <Card className="yt-ust" light="uygulama">
          <div className="yt-bas"><AppMark id={a.id} size={52} tip={false} /><div><h3>{a.name}</h3><p>{closed ? `Bakımda${closed.note ? `: ${closed.note}` : ""}` : a.does}</p></div>
            {a.id === "tyro" ? <span className="ad-soluk ad-not" data-tip="Ana uygulama kimseye kapanmaz">Hep açık</span> : closed ? <Button kind="ink" onClick={() => say(`${a.short} yeniden açık`, setClosed(a.id, null))}>Yeniden aç</Button> : <Button icon={Wrench01Icon} onClick={() => setShut({ id: a.id, note: "" })}>Bakıma al</Button>}</div>
          <div className="yt-dort">{["yonetir", "duzenler", "gorur", "yok"].map((l) => <section key={l} data-l={l}><header><Level l={l} app={a.id} /><b>{level(l).label}</b><strong>{h[a.id][l].length}</strong></header><div>{h[a.id][l].slice(0, l === "yok" ? 10 : 15).map((u) => <button key={u.id} type="button" aria-label={u.name} data-tip={u.name} onClick={() => go(`kullanicilar/${u.id}`)}><Face name={u.name} size={30} tip={false} /></button>)}{h[a.id][l].length > (l === "yok" ? 10 : 15) && <button type="button" className="yt-daha" onClick={() => setQuery({ gorunum: "tablo", app: null })}>+{h[a.id][l].length - (l === "yok" ? 10 : 15)}</button>}{!h[a.id][l].length && <p className="ad-soluk">Kimse yok</p>}</div></section>)}</div>
        </Card>
        <Card name="Birime topluca ver" light="birimler" className="yt-birimler"><ul className="ad-satirlar">{all.map((g) => { const t = tally(g.people, a.id), one = LEVEL.find((l) => t[l.id] === g.people.length); return <li key={g.id}><div className="ad-bas yt-bad"><b>{g.name}</b><small>{g.people.length} kişi</small></div><Faces people={g.people} max={5} size={26} /><Spread app={a.id} n={t} total={g.people.length} /><LevelRow compact value={one?.id} app={a.id} label={`${g.name}, ${a.short}`} onChange={(to) => give(g, to)} /></li> })}</ul></Card>
      </div>
      <CloseApp x={shut} set={setShut} />{confirm}
    </div>
  )
}
// ── Roller ──
const NewRole = () => <Button icon={PlusSignIcon} onClick={() => { const { id, undo } = addRole("misafir"); say("Yeni rol açıldı", undo); setQuery({ rol: id }) }}>Yeni rol</Button>
function Roles() {
  const list = useSel(roles), all = useSel(users), sift = useSift(), byRole = useMemo(() => all.reduce((m, u) => { (m[u.roleId] ??= []).push(u); return m }, {}), [all])
  return <><div className="yt-roller" data-light="roller">{list.map((r) => { const people = byRole[r.id] ?? []; return (
    <button key={r.id} type="button" className="fv-kart yt-rol" data-light={`rol-${r.id}`} aria-pressed={sift.rol === r.id} onClick={() => setQuery({ rol: r.id })}>
      <span className="yt-rol-bas"><span><b>{r.name}</b><small>{r.about}</small></span>{people.length > 0 ? <Faces people={people} max={3} size={28} /> : <small className="ad-soluk">Kimsede yok</small>}</span>
      <span className="yt-rol-izgara">{APPS.map((a) => <span key={a.id} data-yok={r.levels[a.id] === "yok" || undefined}><AppMark id={a.id} size={24} off={r.levels[a.id] === "yok"} /><Level l={r.levels[a.id]} app={a.id} small /></span>)}</span>
    </button>) })}</div>
    <div className="yt-rol-lej"><LevelKey special={false} /></div>
    <RoleLens key={sift.rol} id={sift.rol} people={byRole[sift.rol] ?? []} /></>
}
function RoleLens({ id, people }) {
  const r = id && roles().find((x) => x.id === id), [draft, set] = useState(() => r && { name: r.name, about: r.about, levels: r.levels }), close = () => setQuery({ rol: null })
  if (!r) return null
  const plan = previewTemplate(id, draft.levels), dirty = JSON.stringify(draft) !== JSON.stringify({ name: r.name, about: r.about, levels: r.levels })
  const save = () => { say(`${draft.name} kaydedildi`, saveRole(id, { ...draft, name: draft.name.trim() || r.name })); close() }
  return <Lens open onClose={close} id={id} title={r.name} sub={people.length ? `${people.length} kişide` : "Kimsede yok"} width="27rem" foot={<div className="ad-ayak yt-kaydet"><span>{!dirty ? "" : plan.people.length ? `${plan.people.length} kişi etkilenecek` : "Kimse etkilenmeyecek"}</span><Button kind="ghost" onClick={close}>Vazgeç</Button><Button kind="ink" disabled={!dirty} onClick={save}>Kaydet</Button></div>}>
    <div className="yt-rolform">
      <Field label="Ad"><Input value={draft.name} onChange={(name) => set({ ...draft, name })} /></Field>
      <Field label="Ne için"><Input value={draft.about} onChange={(about) => set({ ...draft, about })} /></Field>
      <ul>{APPS.map((a) => <li key={a.id}><AppName id={a.id} size={28} sub={null} /><LevelRow app={a.id} value={draft.levels[a.id]} lock={id === "yonetici" && a.id === "tyro" ? "Yönetici ana uygulamayı hep yönetir" : undefined} onChange={(to) => set({ ...draft, levels: { ...draft.levels, [a.id]: to } })} /></li>)}</ul>
      {people.length > 0 && <div className="yt-rolkim"><h4>Bu roldekiler</h4><div>{people.map((u) => <button key={u.id} type="button" aria-label={u.name} data-tip={u.name} onClick={() => go(`kullanicilar/${u.id}`)}><Face name={u.name} size={32} tip={false} /></button>)}</div></div>}
    </div>
  </Lens>
}
