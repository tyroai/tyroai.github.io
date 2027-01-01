// Ayarlar: genel (her ayar tek satır), uygulamalar (kendi parametreleri ve bakım), geçmiş (kim, neyi, neyden neye).
import { useState } from "react"
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import HierarchySquare01Icon from "@hugeicons/core-free-icons/HierarchySquare01Icon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import Settings01Icon from "@hugeicons/core-free-icons/Settings01Icon"
import ShieldUserIcon from "@hugeicons/core-free-icons/ShieldUserIcon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { Button, clock, day, Face, Faces, go, Icon, Input, num, sayUndo, Segmented, Select, Switch, toast, useTheme } from "@tyro/ui"
import { Card, Export, None, Page } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { DATASETS, datasetId } from "@tyro/world/datasets.js"
import { ALWAYS, app as appOf, APPS, canUndo, changeSet, closedOf, domains, history, holders, KINDS, paramsOf, paramText, resetApps, say, setClosed, setDomains, setParam, setSetting, SETTINGS, setting, settingText, setTips, stored, TODAY, tips, undo, userOf, useSel } from "@/state/index.js"
import { finder, setQuery, useLook, useSift } from "@/state/route.js"
import { useHint } from "@/state/insights.jsx"
import { AppMark, Level } from "@/look/parts.jsx"
import { CloseApp } from "@/look/CloseApp.jsx"
import { SetArt } from "./Settings.Art.jsx"
import "./Settings.css"

const LOOKS = [{ id: "genel", label: "Genel" }, { id: "uygulamalar", label: "Uygulamalar" }, { id: "gecmis", label: "Geçmiş" }]
export function Settings() {
  const [look, setLook] = useLook("ayarlar", LOOKS), hint = useHint("iki")
  return <Page name="Ayarlar" looks={LOOKS} look={look} onLook={setLook} flow hint={look === "genel" ? hint : null}>{look === "genel" ? <General /> : look === "uygulamalar" ? <Apps /> : <Past />}</Page>
}

/** Tek satır: ad, kısa açıklama, denetim */
const Row = ({ id, name, note, mark, children }) => <li data-light={id ? `ayar-${id}` : undefined}>{mark}<div><b>{name}</b><small>{note}</small></div><span className="ay-denet">{children}</span></li>
const Part = ({ name, children, light }) => <section className="ay-bolum" data-light={light}><h3>{name}</h3><Card>{children}</Card></section>
/** Az seçenek yan yana, çok seçenek açılır listede */
function Pick({ of: x, value, onChange }) {
  if (!x.options) return <Switch on={!!value} onChange={onChange} label={x.name} />
  return x.options.length > 4 ? <Select kind="soft" align="end" label={x.name} value={value} options={x.options} onChange={onChange} /> : <Segmented label={x.name} value={value} options={x.options} onChange={onChange} />
}

function General() {
  const now = datasetId(), [theme, setT] = useTheme(), on = useSel(tips)
  useSel(setting, "sure")
  const row = (x) => <Row key={x.id} id={x.id} name={x.name} note={x.note}><Pick of={x} value={setting(x.id)} onChange={(v) => v !== setting(x.id) && say(`${x.name}: ${settingText(x.id, v).toLocaleLowerCase("tr")}`, setSetting(x.id, v))} /></Row>, part = (p) => SETTINGS.filter((x) => x.part === p).map(row)
  return <div className="ay-genel">
    <Part name="Varsayılanlar" light="varsayilan">
      <div className="ay-setler" role="radiogroup" aria-label="Veri seti">{DATASETS.map((d) => <button key={d.id} type="button" role="radio" aria-checked={d.id === now} data-tip={d.desc.tr} onClick={() => d.id !== now && changeSet(d.id)}><SetArt id={d.id} /><span>{d.label.tr}</span></button>)}</div>
      <ul className="ay-liste"><Row name="Tema" note="Bütün uygulamalarda geçer"><Segmented label="Tema" value={theme} options={[{ id: "light", label: "Açık", icon: Sun03Icon }, { id: "dark", label: "Koyu", icon: Moon02Icon }]} onChange={(t) => { if (t === theme) return; const was = theme; setT(t); toast(t === "dark" ? "Koyu tema" : "Açık tema", { undo: () => setT(was) }) }} /></Row>{part("varsayilan")}</ul>
    </Part>
    <Part name="Güvenlik" light="guvenlik"><ul className="ay-liste">{part("guvenlik")}<Domains /></ul></Part>
    <Part name="TYRO" light="tyro"><ul className="ay-liste"><Row id="oneri" name="Öneriler" note="Bütün uygulamalarda, kürenin içinde"><Switch on={on} label="Öneriler" onChange={(v) => say(v ? "TYRO önerileri açık" : "TYRO önerileri kapalı", setTips(v))} /></Row>{part("tyro")}</ul></Part>
    <Part name="Kayıt saklama" light="saklama"><ul className="ay-liste">{part("saklama")}</ul></Part>
    <Part name="Demo verisi" light="demo"><Reset /></Part>
  </div>
}

function Domains() {
  const list = useSel(domains), [draft, set] = useState(null), clean = (draft ?? "").trim().toLowerCase().replace(/^@/, ""), ok = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(clean) && !list.includes(clean)
  const add = () => { if (!ok) return; say(`${clean} eklendi`, setDomains([...list, clean])); set(null) }
  return <li className="ay-alan" data-light="ayar-alan"><div><b>İzinli alan adları</b><small>Davet yalnız bu adreslere gider</small></div><span className="ay-denet">{list.map((d) => <span key={d} className="ay-hap">{d}<button type="button" aria-label={`${d} adresini çıkar`} data-tip={list.length > 1 ? "Çıkar" : "En az bir alan adı kalır"} disabled={list.length < 2} onClick={() => say(`${d} çıkarıldı`, setDomains(list.filter((x) => x !== d)))}><Icon of={Cancel01Icon} size={12} /></button></span>)}{draft == null ? <Button size="sm" icon={PlusSignIcon} onClick={() => set("")}>Ekle</Button> : <form onSubmit={(e) => { e.preventDefault(); add() }}><Input autoFocus value={draft} placeholder="sirket.example" aria-label="Alan adı" onChange={set} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), set(null))} /><Button size="sm" type="submit" disabled={!ok}>Ekle</Button></form>}</span></li>
}

const size = (n) => (n < 1024 ? `${n} B` : `${num(n / 1024, 0)} KB`)
/** Uygulama uygulama başa döndür: önce ne silineceği görünür, sonra geri alınabilir */
function Reset() {
  const [picked, set] = useState([]), [, again] = useState(0)
  useSel(tips)
  const all = APPS.map((a) => ({ a, ...stored(a.id) })), some = all.filter((x) => x.keys.length), list = some.filter((x) => picked.includes(x.a.id)), n = list.reduce((s, x) => s + x.keys.length, 0)
  const run = () => { const undo = resetApps(list.map((x) => ({ id: x.a.id, keys: x.keys }))); toast(list.length > 1 ? `${list.length} uygulama başa döndü` : `${list[0].a.short} başa döndü`, { undo: () => { undo(); again((k) => k + 1) } }); set([]); again((k) => k + 1) }
  return <div className="ay-demo"><div className="ay-demo-app">{all.map(({ a, keys, size: s }) => <button key={a.id} type="button" aria-pressed={picked.includes(a.id)} disabled={!keys.length} style={{ "--u": a.tone }} onClick={() => set((p) => (p.includes(a.id) ? p.filter((x) => x !== a.id) : [...p, a.id]))}><AppMark id={a.id} size={34} off={!keys.length} tip={false} /><b>{a.short}</b><small>{keys.length ? size(s) : "Değişiklik yok"}</small></button>)}</div>
    <div className="ay-demo-alt"><p>{list.length ? `${list.map((x) => x.a.short).join(", ")}: bu tarayıcıdaki ${n} kayıt silinecek. Tema, veri seti ve yetkiler kalır.` : some.length ? "Başa dönecek uygulamaları seç" : "Bu tarayıcıda değişen uygulama yok"}</p><Button icon={ArrowReloadHorizontalIcon} disabled={!list.length} onClick={run}>Başa döndür</Button></div></div>
}

// ── Uygulamaların kendi ayarları: soldan uygulama seç, sağda ayarları, durumu ve son değişiklikleri ──
function Apps() {
  const [shut, setShut] = useState(null), sift = useSift(), log = useSel(history), [, again] = useState(0)
  const a = APPS.find((x) => x.id === sift.app) ?? APPS[1], closed = closedOf(a.id), list = paramsOf(a.id), on = useSel(holders)[a.id], who = ["yonetir", "duzenler", "gorur"].flatMap((l) => on[l]), kept = stored(a.id), past = log.filter((x) => x.app === a.id).slice(0, 5)
  const reset = () => { const undo = resetApps([{ id: a.id, keys: kept.keys }]); toast(`${a.short} başa döndü`, { undo: () => { undo(); again((k) => k + 1) } }); again((k) => k + 1) }
  return <div className="ay-uyg" style={{ "--u": a.tone }}>
    <div className="ay-raf" data-light="uygulamalar">{APPS.map((x) => { const n = paramsOf(x.id).filter((p) => p.changed).length; return <button key={x.id} type="button" aria-pressed={x.id === a.id} style={{ "--u": x.tone }} onClick={() => setQuery({ app: x.id })}><AppMark id={x.id} size={36} full={x.id === a.id} tip={false} /><b>{x.short}</b>{closedOf(x.id) ? <span className="fv-durum" data-t="uyari">Bakımda</span> : n > 0 && <i className="ad-ozel" data-tip={`${n} ayarı değişmiş`} />}</button> })}</div>
    <div className="ay-sag">
      <Card light="uygulama"><div className="ay-bas"><AppMark id={a.id} size={56} tip={false} /><div><h3>{a.name}</h3><p>{closed ? closed.note || "Bakımda, kimse giremiyor" : a.does}</p></div>{a.id === ALWAYS ? <span className="ay-durum" data-tip="Ana uygulama kimseye kapanmaz">Hep açık</span> : <span className="ay-durum" data-kapali={!!closed || undefined}>{closed ? "Bakımda" : "Açık"}<Switch on={!closed} label={`${a.short} açık`} onChange={(v) => (v ? say(`${a.short} yeniden açık`, setClosed(a.id, null)) : setShut({ id: a.id, note: "" }))} /></span>}</div>
        <ul className="ay-liste">{list.map((p) => <Row key={p.id} name={<>{p.name}{p.changed && <i className="ad-ozel" data-tip={`Varsayılanı ${paramText(p, p.first).toLocaleLowerCase("tr")}`} />}</>} note={p.note}><Pick of={p} value={p.value} onChange={(v) => v !== p.value && say(`${a.short}: ${p.name.toLocaleLowerCase("tr")} değişti`, setParam(a.id, p, v))} /></Row>)}
          <Row name="Kimlere açık" note={`${who.length} kişi`}><button type="button" className="ay-kimler" aria-label={`${a.short} yetkileri`} data-tip="Yetkilerde aç" onClick={() => go("yetkiler", { gorunum: "uygulamalar", app: a.id })}><Faces people={who} max={6} size={30} /></button></Row>
          <Row name="Demo verisi" note={kept.keys.length ? `Bu tarayıcıda ${kept.keys.length} kayıt, ${size(kept.size)}` : "Bu tarayıcıda değişiklik yok"}><Button size="sm" icon={ArrowReloadHorizontalIcon} disabled={!kept.keys.length} tip="Kayıtları siler; tema, veri seti ve yetkiler kalır" onClick={reset}>Başa döndür</Button></Row></ul></Card>
      {past.length > 0 && <Card name="Son değişiklikler" light="uygulama-gecmis" side={<Button size="sm" kind="ghost" onClick={() => go("ayarlar", { gorunum: "gecmis", app: a.id })}>Hepsi</Button>} className="ay-gun"><ul>{past.map((x) => <Line key={x.id} x={x} short />)}</ul></Card>}
    </div><CloseApp x={shut} set={setShut} /></div>
}

// ── Geçmiş: kim, neyi, neyden neye ──
const STEP = 30, TINT = { yetki: "--u-tyro", rol: "--u-tyro", talep: "--u-trade", kisi: "--u-stock", birim: "--u-franchise", baglilik: "--u-franchise", bakim: "--u-forecast", oturum: "--u-project", hata: "--u-sign", ayar: "--u-admin" }
const SIGN = { ayar: Settings01Icon, rol: ShieldUserIcon, birim: HierarchySquare01Icon, kisi: UserAdd01Icon }
const spell = (t) => (t >= TODAY.getTime() ? "Bugün" : t >= TODAY.getTime() - 6 * 864e5 ? "Son 7 gün" : "Daha önce")
function Past() {
  const all = useSel(history), can = useSel(canUndo), sift = useSift(), [n, more] = useState(STEP), ok = finder(sift.q), rows = all.filter((x) => ok(x.subject, x.app ? appOf(x.app).name : "", userOf(x.by)?.name ?? "", x.toText, x.fromText) && (!sift.tur || x.kind === sift.tur) && (!sift.kim || x.by === sift.kim) && (!sift.app || x.app === sift.app)), kinds = Object.keys(KINDS).filter((k) => all.some((x) => x.kind === k))
  const parts = [...rows.slice(0, n).reduce((m, x) => { const k = spell(x.at); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); return m }, new Map())]
  return <div className="ay-gecmis"><div className="ay-suz"><SiftBar sift={sift} find="Kişi, uygulama, ayar" picks={[{ key: "tur", label: "Tür", all: "Her değişiklik", options: kinds.map((k) => ({ id: k, label: KINDS[k] })) }, { key: "kim", label: "Yapan", all: "Herkes", options: [...new Set(all.map((x) => x.by))].map((id) => ({ id, label: userOf(id).name })) }, { key: "app", label: "Uygulama", all: "Bütün uygulamalar", options: APPS.map((a) => ({ id: a.id, label: a.short })) }]} /><span>{can && <Button icon={Undo02Icon} tip="⌘Z" onClick={() => sayUndo(undo())}>Son değişikliği geri al</Button>}<Export file="tyro degisiklik kaydi" sheet="Değişiklikler" columns={[{ title: "Ne zaman", get: (x) => new Date(x.at), width: 18 }, { title: "Yapan", get: (x) => userOf(x.by)?.name ?? "", width: 22 }, { title: "Tür", get: (x) => KINDS[x.kind], width: 14 }, { title: "Ne", key: "subject", width: 28 }, { title: "Uygulama", get: (x) => (x.app ? appOf(x.app).name : ""), width: 18 }, { title: "Eski", key: "fromText", width: 20 }, { title: "Yeni", key: "toText", width: 20 }, { title: "Geri alındı", get: (x) => (x.undone ? "Evet" : ""), width: 12 }]} rows={rows} /></span></div>
    <Card light="gecmis">{rows.length ? <>{parts.map(([k, list]) => <section key={k} className="ay-gun"><h4>{k}</h4><ul>{list.map((x) => <Line key={x.id} x={x} />)}</ul></section>)}{rows.length > n && <button type="button" className="fw-daha" onClick={() => more((v) => v + STEP)}>{rows.length - n} değişiklik daha</button>}</> : <None onClear={sift.clear} />}</Card></div>
}
function Line({ x, short }) {
  const by = userOf(x.by), isLevel = x.kind === "yetki" || (x.kind === "talep" && x.to !== "Reddedildi"), tag = (v, text) => (isLevel && x.app && v ? <span className="ay-dz"><Level l={v} app={x.app} small />{text}</span> : text), today = x.at >= TODAY.getTime()
  return <li data-geri={x.undone ? "" : undefined}><time>{today ? clock(new Date(x.at)) : day(new Date(x.at))}{!today && <small>{clock(new Date(x.at))}</small>}</time><span className="ay-tur" style={{ "--u": `var(${TINT[x.kind]})` }}>{KINDS[x.kind]}</span>
    <span className="ay-ne">{x.who && x.kind !== "bakim" ? <Face name={userOf(x.who)?.name ?? x.subject} size={28} tip={false} /> : x.app ? <AppMark id={x.app} size={28} tip={false} /> : <i><Icon of={SIGN[x.kind] ?? Settings01Icon} size={15} /></i>}<b>{x.subject}</b>{x.app && x.who && !short && <AppMark id={x.app} size={22} />}</span>
    <span className="ay-fark">{x.fromText && <><span className="ad-soluk">{tag(x.from, x.fromText)}</span><Icon of={ArrowRight01Icon} size={13} /></>}<b>{tag(x.to, x.toText || "Değişti")}</b></span>
    <span className="ay-yapan">{x.undone ? <em data-tip={`${day(new Date(x.undone))} ${clock(new Date(x.undone))}`}>Geri alındı</em> : null}<Face name={by.name} size={24} />{by.first}</span></li>
}
