// Kullanıcılar: liste, birimler, kartlar. Davet, pasife alma, toplu rol. Kişiye basınca kendi sayfası açılır.
import { useState } from "react"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { Button, Face, Field, go, Input, Lens, Menu, num, rel, Select } from "@tyro/ui"
import { Card, Export, None, Page, Table } from "@tyro/ui/look.jsx"
import { pickColumn, PickBar, SiftBar, usePicks } from "@tyro/ui/work.jsx"
import { APPS, daysAway, deptRole, domains, firmName, invite, level, officeName, previewRole, reports, roleById, roles, say, setOff, setRole, STATE_NAMES, stateOf, units, userOf, users, useSel } from "@/state/index.js"
import { finder, useLook, useSift } from "@/state/route.js"
import { useHint } from "@/state/insights.jsx"
import { AppMark, useConfirm, UserState, Who } from "@/look/parts.jsx"
import "./People.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "birimler", label: "Birimler" }, { id: "kartlar", label: "Kartlar" }]
/** Son giriş: "şimdi", "bugün", "12 gün önce" */
export const seenText = (u) => (u.invited && !u.seen ? "Henüz girmedi" : u.live.length ? "şimdi" : rel(new Date(u.seen)))
/** Açabildiği uygulamalar: kapalı olan soluk */
export const Opens = ({ u, size = 22 }) => <span className="ad-imler">{APPS.map((a) => <AppMark key={a.id} id={a.id} size={size} off={u.levels[a.id] === "yok"} tip={false} />)}</span>

export function People() {
  const [look, setLook] = useLook("kullanicilar", LOOKS), all = useSel(users), us = useSel(units), rs = useSel(roles), sift = useSift(), [form, setForm] = useState(null), hint = useHint("uzak")
  const ok = finder(sift.q), rows = all.filter((u) => ok(u.name, u.title, u.unit, u.role, u.mail) && (!sift.birim || u.dept === sift.birim) && (!sift.rol || u.roleId === sift.rol) && (!sift.durum || stateOf(u) === sift.durum))
  const count = (s) => all.filter((u) => stateOf(u) === s).length, states = Object.keys(STATE_NAMES).filter(count)
  return (
    <Page name="Kullanıcılar" sub={`${num(all.length)} kişi`} looks={LOOKS} look={look} onLook={setLook} flow={look !== "liste"} hint={sift.durum ? null : hint}
      acts={<><Export file="tyro kullanicilar" sheet="Kullanıcılar" columns={[{ title: "Kişi", key: "name", width: 24 }, { title: "Unvan", key: "title", width: 26 }, { title: "Birim", key: "unit", width: 18 }, { title: "Rol", key: "role", width: 18 }, { title: "E-posta", key: "mail", width: 32 }, { title: "Durum", get: (u) => STATE_NAMES[stateOf(u)], width: 18 }, { title: "Kaç gün önce girdi", get: (u) => (u.seen ? daysAway(u) : ""), width: 18 }]} rows={rows} /><Button kind="ink" icon={UserAdd01Icon} onClick={() => setForm({ name: "", mail: "", title: "", dept: "Satış", bossId: "k3", roleId: null })}>Davet et</Button></>}
      bar={<SiftBar sift={sift} find="Ad, unvan, e-posta" hits={(t) => all.filter((u) => finder(t)(u.name, u.title)).slice(0, 6).map((u) => ({ id: u.id, label: u.name, kind: u.unit, mark: <Face name={u.name} size={22} tip={false} />, run: () => go(`kullanicilar/${u.id}`) }))} picks={[{ key: "birim", label: "Birim", all: "Bütün birimler", options: us.map((g) => ({ id: g.id, label: g.name, hint: g.people.length })) }, { key: "rol", label: "Rol", all: "Bütün roller", options: rs.map((r) => ({ id: r.id, label: r.name })) }, { key: "durum", label: "Durum", all: "Her durum", options: states.map((s) => ({ id: s, label: STATE_NAMES[s], hint: count(s) })) }]} />}>
      {!rows.length ? <Card><None onClear={sift.clear} /></Card> : look === "liste" ? <List rows={rows} /> : look === "birimler" ? <Units rows={rows} /> : <Cards rows={rows} />}
      <Invite form={form} set={setForm} />
    </Page>
  )
}

function List({ rows }) {
  const [picked, picks] = usePicks(rows), rs = useSel(roles), [confirm, ask] = useConfirm(), ids = picked.map((u) => u.id)
  const give = (r) => ask({ title: `${r.name} rolü verilecek`, plan: previewRole(ids, r.id), always: true, run: () => { say(ids.length > 1 ? `${ids.length} kişi ${r.name} oldu` : `${picked[0].first} ${r.name} oldu`, setRole(ids, r.id)); picks.clear() } })
  const allOff = picked.length > 0 && picked.every((u) => u.off)
  return <Card light="liste">
    <Table min={60} label="Kullanıcılar" rows={rows} onPick={(u) => go(`kullanicilar/${u.id}`)} columns={[
      pickColumn(picks),
      { key: "name", title: "Kişi", width: "24%", get: (u) => u.name, render: (u) => <Who id={u.id} size={34} /> },
      { key: "unit", title: "Birim", width: "13%", get: (u) => u.unit },
      { key: "role", title: "Rol", width: "14%", get: (u) => u.role, render: (u) => <span>{u.role}{u.special.length > 0 && <i className="ad-ozel kl-ozel" data-tip={`Rolünden farklı: ${u.special.map((a) => `${APPS.find((x) => x.id === a).short} ${level(u.levels[a]).label.toLocaleLowerCase("tr")}`).join(", ")}`} />}</span> },
      { key: "apps", title: "Uygulamalar", width: "23%", get: (u) => u.open.length, render: (u) => <Opens u={u} /> },
      { key: "seen", title: "Son giriş", width: "11%", get: (u) => -(u.seen ?? 0), render: (u) => <span data-tip={u.seen && !u.live.length ? new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(u.seen) : undefined}>{seenText(u)}</span> },
      { key: "state", title: "Durum", width: "15%", get: (u) => STATE_NAMES[stateOf(u)], render: (u) => <UserState u={u} /> },
    ]} />
    <PickBar n={picked.length} onClear={picks.clear}><Menu side="top" align="center" label="Rol ver" items={rs.map((r) => ({ id: r.id, label: r.name, hint: r.about, run: () => give(r) }))}><button type="button" data-ana="">Rol ver</button></Menu><button type="button" onClick={() => { const n = ids.filter((id) => id !== "k1").length, undo = setOff(ids, !allOff); if (undo) say(`${n} kişi ${allOff ? "yeniden etkin" : "pasif"}`, undo); else say("Kendi girişini kapatamazsın", null); picks.clear() }}>{allOff ? "Etkinleştir" : "Pasife al"}</button></PickBar>{confirm}
  </Card>
}

/** Birim birim: kim var, kimin başı, şu an kaç kişi içeride */
function Units({ rows }) {
  const us = useSel(units).map((g) => ({ ...g, rows: rows.filter((u) => u.dept === g.id) })).filter((g) => g.rows.length)
  return <div className="kl-birimler" data-light="birimler">{us.map((g) => { const lead = [...g.rows].sort((a, b) => reports(b.id).length - reports(a.id).length)[0], rest = g.rows.filter((u) => u !== lead), live = g.rows.filter((u) => u.live.length).length; return (
    <Card key={g.id} className="kl-birim"><header><div><h3>{g.name}</h3><p>{g.rows.length} kişi{live > 0 && `, ${live} kişi içinde`}</p></div><span className="ad-soluk" data-tip="Yeni gelen bu rolle başlar">{roleById(deptRole(g.id)).name}</span></header>
      <Who id={lead.id} size={44} onClick={() => go(`kullanicilar/${lead.id}`)} />
      <div className="kl-yuzler">{rest.map((u) => <button key={u.id} type="button" data-off={u.off || undefined} data-tip={`${u.name}, ${u.title}`} aria-label={u.name} onClick={() => go(`kullanicilar/${u.id}`)}><Face name={u.name} size={38} tip={false} />{u.live.length > 0 && <i />}</button>)}{!rest.length && <p className="ad-soluk">Tek kişilik birim</p>}</div>
    </Card>) })}</div>
}

const STEP = 24
function Cards({ rows }) {
  const [n, setN] = useState(STEP)
  return <><div className="kl-kartlar" data-light="kartlar">{rows.slice(0, n).map((u) => <button key={u.id} type="button" className="fv-kart kl-kart" data-off={u.off || undefined} onClick={() => go(`kullanicilar/${u.id}`)}>
    <span className="kl-yuz"><Face name={u.name} size={72} tip={false} />{u.live.length > 0 && <i data-tip="Şu an içinde" />}</span><b>{u.name}</b><small>{u.title}</small><Opens u={u} /></button>)}</div>
    {rows.length > n && <div className="kl-daha"><Button onClick={() => setN((k) => k + STEP * 2)}>{rows.length - n} kişi daha</Button></div>}</>
}

/** Davet: ad, e-posta, birim, bağlı olacağı kişi, rol. Alan adı izinli değilse gönderilmez */
function Invite({ form, set }) {
  const us = useSel(units), rs = useSel(roles), all = useSel(users), [tried, setTried] = useState(false)
  if (!form) return null
  const put = (p) => set({ ...form, ...p }), host = form.mail.split("@")[1]?.trim().toLowerCase(), close = () => { set(null); setTried(false) }, role = form.roleId ?? deptRole(form.dept)
  const bad = form.name.trim().split(/\s+/).length < 2 ? "Adını ve soyadını yaz" : !/^\S+@\S+\.\S+$/.test(form.mail.trim()) ? "E-posta adresi eksik" : !domains().includes(host) ? `${host} izinli alan adlarında yok` : all.some((u) => u.mail === form.mail.trim()) ? "Bu e-posta zaten kayıtlı" : null
  const send = () => { if (bad) { setTried(true); return } const { id, undo } = invite(form); close(); say(`${form.name.trim().split(" ")[0]} davet edildi`, undo); go(`kullanicilar/${id}`) }
  const lead = us.find((g) => g.id === form.dept)?.people.slice().sort((a, b) => reports(b.id).length - reports(a.id).length)[0]
  return <Lens open onClose={close} id="davet" title="Yeni kullanıcı" sub="E-postayla davet" foot={<div className="ad-ayak"><Button kind="ghost" onClick={close}>Vazgeç</Button><Button kind="ink" icon={Mail01Icon} onClick={send}>Davet et</Button></div>}>
    <form className="kl-form" onSubmit={(e) => { e.preventDefault(); send() }}>
      <Field label="Ad soyad"><Input autoFocus value={form.name} onChange={(name) => put({ name })} /></Field>
      <Field label="E-posta"><Input type="email" value={form.mail} placeholder={`ad.soyad@${domains()[0] ?? ""}`} onChange={(mail) => put({ mail })} /></Field>
      <Field label="Unvan"><Input value={form.title} onChange={(title) => put({ title })} /></Field>
      <div className="kl-form-sec"><span>Birim</span><Select kind="soft" label="Birim" value={form.dept} options={us.map((g) => ({ id: g.id, label: g.name }))} onChange={(dept) => put({ dept, roleId: null, bossId: us.find((g) => g.id === dept).people.slice().sort((a, b) => reports(b.id).length - reports(a.id).length)[0].id })} /></div>
      <div className="kl-form-sec"><span>Bağlı olduğu</span><Select kind="soft" label="Bağlı olduğu" value={form.bossId} options={all.filter((u) => reports(u.id).length || u.id === lead?.id).map((u) => ({ id: u.id, label: u.name, hint: u.unit }))} onChange={(bossId) => put({ bossId })} /></div>
      <div className="kl-form-sec"><span>Rol</span><Select kind="soft" label="Rol" value={role} options={rs.map((r) => ({ id: r.id, label: r.name }))} onChange={(roleId) => put({ roleId })} /></div>
      <div className="kl-form-acik"><small>{userOf(form.bossId)?.first ?? ""} ekibinde, {firmName(userOf(form.bossId)?.firm)} {officeName(userOf(form.bossId)?.office)}. Açılacaklar:</small><span className="ad-imler">{APPS.map((a) => <AppMark key={a.id} id={a.id} size={30} off={roleById(role).levels[a.id] === "yok"} />)}</span></div>
      {tried && bad && <p className="kl-uyari" role="alert">{bad}</p>}<button type="submit" hidden />
    </form>
  </Lens>
}
