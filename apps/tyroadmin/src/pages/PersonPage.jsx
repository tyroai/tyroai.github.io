// Kişinin kendi sayfası: hangi uygulamaya hangi düzeyde girer (basınca değişir), son oturumları, aldığı hatalar, kime bağlı.
import { useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import { Button, clock, day, Face, go, Menu, rel, Select, toast } from "@tyro/ui"
import { Card } from "@tyro/ui/look.jsx"
import { Detail } from "@tyro/ui/work.jsx"
import { APPS, app as appOf, askAgain, chain, clearSpecial, endSessions, errorsOf, firmName, level, lockOf, ME_ID, minutes, officeName, previewRole, reports, roles, say, sessionsOf, setLevel, setOff, setRole, useOf, userOf, useSel, DEVICES } from "@/state/index.js"
import { setQuery } from "@/state/route.js"
import { span } from "@/state/words.js"
import { AppMark, Here, LevelRow, useConfirm, UserState } from "@/look/parts.jsx"
import { seenText } from "./People.jsx"
import "./PersonPage.css"

export function PersonPage({ id }) {
  const u = useSel(userOf, id), rs = useSel(roles), [confirm, ask] = useConfirm(), mine = id === ME_ID
  if (!u) return null
  const give = (r) => r !== u.roleId && ask({ title: `${rs.find((x) => x.id === r).name} rolü verilecek`, plan: previewRole([id], r), always: true, run: () => say(`${u.first} artık ${rs.find((x) => x.id === r).name}`, setRole([id], r)) })
  return <Detail tall home="kullanicilar" setQuery={setQuery} className="ks-sayfa" mark={<span className="ks-yuz"><Face name={u.name} size={84} tip={false} />{u.live.length > 0 && <i />}</span>} name={u.name} tags={<UserState u={u} />} sub={<>{u.title}, {u.unit}<span className="ks-posta">{officeName(u.office)}, {firmName(u.firm)}</span></>}
    acts={<><span data-tip={mine ? "Kendi yönetici rolünü değiştiremezsin" : "Kişinin rolü"}>{mine ? <Button disabled>{u.role}</Button> : <Select kind="soft" align="end" label="Rol" value={u.roleId} options={rs.map((r) => ({ id: r.id, label: r.name, hint: r.about }))} onChange={give} />}</span>
      <Menu align="end" label="Daha fazlası" items={[{ id: "posta", label: "E-postayı kopyala", icon: Mail01Icon, run: () => navigator.clipboard?.writeText(u.mail).then(() => toast("E-posta kopyalandı"), () => toast(u.mail)) }, { id: "yeniden", label: "Yeniden giriş iste", disabled: mine || u.off, run: () => say(`${u.first} yeniden giriş yapacak`, askAgain(id)) }, "-", u.off ? { id: "ac", label: "Etkinleştir", run: () => say(`${u.first} yeniden etkin`, setOff([id], false)) } : { id: "kapa", label: mine ? "Kendini pasife alamazsın" : "Pasife al", tone: "bad", disabled: mine, run: () => say(`${u.first} pasif, hiçbir yere giremez`, setOff([id], true)) }]}><Button icon={MoreHorizontalIcon} aria-label="Daha fazlası" /></Menu></>}>
    <div className="ks-iki">
      <Card name="Uygulamalara erişim" light="erisim" side={u.special.length > 0 && <Button size="sm" kind="ghost" onClick={() => say(`${u.first} rolüne döndü`, clearSpecial(id))}>Rolüne döndür</Button>}><ul className="ks-erisim">{APPS.map((a) => { const at = u.levels[a.id] === "yok" ? null : useOf(id, a.id), special = u.special.includes(a.id); return <li key={a.id}><AppMark id={a.id} size={36} off={u.levels[a.id] === "yok"} tip={false} /><div><b>{a.short}{special && <i className="ad-ozel" data-tip="Rolünden farklı, elle verilmiş" />}</b><small>{u.levels[a.id] === "yok" ? "Erişimi yok" : at ? `${rel(new Date(at)).replace(/^./, (c) => c.toLocaleUpperCase("tr"))} açtı` : "Henüz açmadı"}</small></div><LevelRow app={a.id} value={u.levels[a.id]} lock={lockOf(id, a.id)} label={`${u.name}, ${a.short}`} onChange={(to) => say(`${u.first}: ${a.short} ${level(to).label.toLocaleLowerCase("tr")}`, setLevel(id, a.id, to))} /></li> })}</ul></Card>
      <div className="ks-yan"><Bond u={u} /><Broken id={id} /></div>
    </div>
    <Recent id={id} />{confirm}
  </Detail>
}

/** Kime bağlı, kim ona bağlı */
function Bond({ u }) {
  const up = chain(u.id).slice(0, -1), down = reports(u.id)
  return <Card name="Kime bağlı" light="baglilik" side={<Button size="sm" kind="ghost" onClick={() => go("organizasyon", { gorunum: "sema", kim: u.id })}>Şemada gör</Button>}><div className="ks-zincir">
    {up.map((x) => <button key={x.id} type="button" onClick={() => go(`kullanicilar/${x.id}`)}><Face name={x.name} size={32} tip={false} /><span><b>{x.name}</b><small>{x.title}</small></span></button>)}
    <div data-ben=""><Face name={u.name} size={32} tip={false} /><span><b>{u.name}</b><small>{down.length ? `${down.length} kişi ona bağlı` : u.title}</small></span></div>
    {down.length > 0 && <p>{down.map((x) => <button key={x.id} type="button" data-tip={`${x.name}, ${x.title}`} aria-label={x.name} onClick={() => go(`kullanicilar/${x.id}`)}><Face name={x.name} size={30} tip={false} /></button>)}</p>}
  </div></Card>
}
function Broken({ id }) {
  const list = useSel(errorsOf, id).slice(0, 4)
  return <Card name="Aldığı hatalar" light="hatalari">{list.length ? <ul className="ks-hata">{list.map((e) => <li key={e.id}><button type="button" onClick={() => go(`hatalar/${e.id}`)}><AppMark id={e.app} size={30} tip={false} /><span><b>{e.title}</b><small>{e.hits.filter((h) => h.who === id).length} kez, {rel(new Date(e.hits.find((h) => h.who === id).at))}</small></span></button></li>)}</ul> : <p className="fw-bos">Son 30 günde hata almadı</p>}</Card>
}
function Recent({ id }) {
  const all = useSel(sessionsOf, id), [n, setN] = useState(6), live = all.filter((s) => s.end === null && !s.here), list = all.slice(0, n), top = Math.max(...list.map(minutes), 30)
  return <Card name="Son oturumları" light="oturumlari" className="ks-oturum" side={live.length > 0 && <Button size="sm" kind="ghost" icon={Cancel01Icon} onClick={() => say("Oturumu kapandı", endSessions(live))}>Oturumunu kapat</Button>}>{list.length ? <><ul>{list.map((s) => <li key={s.id} style={{ "--u": appOf(s.app).tone }}><AppMark id={s.app} size={30} tip={false} /><b>{appOf(s.app).short}{s.here && <Here />}{s.odd && <span className="fv-durum" data-t="uyari" data-tip={s.odd.text}>Şüpheli</span>}</b><span>{day(new Date(s.at))}, {clock(new Date(s.at))}</span><i><u style={{ width: `${(minutes(s) / top) * 100}%` }} /></i><em>{s.end === null ? "içinde" : span(minutes(s))}</em><small>{DEVICES[s.device]}, {s.city}</small></li>)}</ul>{all.length > n && <button type="button" className="fw-daha" onClick={() => setN((k) => k + 20)}>{all.length - n} oturum daha</button>}</> : <p className="fw-bos">Son 30 günde oturumu yok, {seenText(userOf(id))}</p>}</Card>
}
