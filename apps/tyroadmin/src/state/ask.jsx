// Sor (⌘K): "Trade'e kim erişiyor?", "dün kaç kişi girdi?" gibi sorular ekrandaki seçicilerden cevaplanır. Cevap önce çizim, sonra en çok 14 sözcük.
import { clock, Face, Faces, fold, go, num, Num, rel, Spark } from "@tyro/ui"
import { AppMark, Level } from "@/look/parts.jsx"
import { app as appOf, appAcc, APPS } from "@/data/apps.js"
import { LEVEL, level } from "@/data/levels.js"
import { errors, openErrors, STATES } from "./errors.js"
import { idle } from "./insights.jsx"
import { reports } from "./org.js"
import { daysAway, STATE_NAMES, stateOf, userOf, users } from "./people.js"
import { requests } from "./requests.js"
import { daily, liveOf, sessions, useOf } from "./sessions.js"
import { useSel } from "./store.js"
import { toWhom } from "./words.js"

const CHIPS = ["Trade'e kim erişiyor?", "Dün kaç kişi girdi?", "Açık hatalar", "Şu an kim içeride?"]
/** Cevabın çizimi: en çok beş satır, satıra basınca kendi yeri açılır */
const Lines = ({ rows }) => <ul className="ad-cevap">{rows.slice(0, 5).map((r) => <li key={r.id}><button type="button" onClick={r.open}>{r.mark}<span><b>{r.name}</b>{r.sub && <small>{r.sub}</small>}</span>{r.end}</button></li>)}</ul>
const man = (u, sub, end) => ({ id: u.id, mark: <Face name={u.name} size={32} tip={false} />, name: u.name, sub, end, open: () => go(`kullanicilar/${u.id}`) })

/** Uygulamaya kim girer: düzey düzey sayı ve yüzler */
function reachOf(a, only) {
  const all = users().filter((u) => !u.off && u.levels[a.id] !== "yok"), by = [...LEVEL].reverse().filter((l) => l.id !== "yok" && (!only || l.id === only)).map((l) => ({ l, list: all.filter((u) => u.levels[a.id] === l.id) })).filter((x) => x.list.length), n = by.reduce((s, x) => s + x.list.length, 0)
  const run = () => go("yetkiler", { gorunum: "uygulamalar", app: a.id })
  return { visual: <><Num v={n} className="ty-big" /><ul className="ad-cevap">{by.map(({ l, list }) => <li key={l.id}><button type="button" onClick={run}><Level l={l.id} app={a.id} /><span><b>{l.label}</b></span><Faces people={list} max={5} size={26} /></button></li>)}</ul></>, text: only ? `${appAcc(a.id)} ${n} kişi ${level(only).label.toLocaleLowerCase("tr")}.` : `${appAcc(a.id)} ${n} kişi açabiliyor.`, actions: [{ label: "Yetkilerde aç", run }] }
}
/** O gün kaç kişi girdi: gun 0 bugün, 1 dün */
function dayOf(ago) {
  const all = daily(), d = all.at(-1 - ago), name = ago === 0 ? "Bugün" : ago === 1 ? "Dün" : `${ago} gün önce`
  return { visual: <><Num v={d.who.size} className="ty-big" /><Spark data={all.slice(0, all.length - ago).map((x) => x.who.size)} /></>, text: `${name} ${d.who.size} kişi girdi, ${num(d.n)} oturum açıldı.`, actions: [{ label: "Oturumları aç", run: () => go("oturumlar", { gorunum: "liste", gun: ago === 0 ? "bugun" : ago === 1 ? "dun" : undefined }) }] }
}
const inside = () => { const all = [...liveOf()].map(([id, ss]) => ({ u: userOf(id), s: ss[0] })).filter((x) => x.u); return { visual: <><Num v={all.length} className="ty-big" /><Lines rows={all.map(({ u, s }) => man(u, `${appOf(s.app).short}, ${clock(new Date(s.at))}`, <AppMark id={s.app} size={26} tip={false} />))} /></>, text: `Şu an ${all.length} kişi içeride.`, actions: [{ label: "Hepsini gör", run: () => go("oturumlar", { gorunum: "liste", durum: "icinde" }) }] } }
function broken(a) {
  const all = (a ? errors().filter((e) => e.app === a.id) : openErrors()), open = all.filter((e) => e.state !== "cozuldu")
  if (!all.length) return { text: a ? `${a.short} son 30 günde hata vermedi.` : "Açık hata yok." }
  return { visual: <Lines rows={all.map((e) => ({ id: e.id, mark: <AppMark id={e.app} size={32} tip={false} />, name: e.title, sub: `${e.n} kez, ${e.people.length} kişi`, end: <small>{STATES[e.state]}</small>, open: () => go(`hatalar/${e.id}`) }))} />, text: a ? `${a.short}: ${all.length} hata, ${open.length} tanesi açık.` : `${open.length} açık hata, ${open.filter((e) => !e.owner).length} tanesi sahipsiz.`, actions: [{ label: "Hataları aç", run: () => go("hatalar", { gorunum: "liste", app: a?.id, durum: a ? undefined : "acik" }) }] }
}
const away = () => { const list = idle(); return list.length ? { visual: <Lines rows={list.map((u) => man(u, u.unit, <small>{daysAway(u)} gün</small>))} />, text: `${list.length} kişi bir aydır hiç girmedi.`, actions: [{ label: "Listede aç", run: () => go("kullanicilar", { gorunum: "liste", durum: "uzak" }) }] } : { text: "Bir aydır girmeyen kimse yok." } }
const asking = () => { const list = requests(); return list.length ? { visual: <Lines rows={list.map((r) => ({ ...man(userOf(r.who), `${appAcc(r.app)} istiyor`, <AppMark id={r.app} size={26} tip={false} />), id: r.id, open: () => go("yetkiler", { gorunum: "tablo" }) }))} />, text: `${list.length} talep seni bekliyor.`, actions: [{ label: "Talepleri aç", run: () => go("yetkiler", { gorunum: "tablo" }) }] } : { text: "Bekleyen talep yok." } }
const strange = () => { const list = sessions().filter((s) => s.odd); return list.length ? { visual: <Lines rows={list.map((s) => ({ ...man(userOf(s.who), s.odd.kind === "saat" ? `gece ${clock(new Date(s.at))}` : s.city, <small>{rel(new Date(s.at))}</small>), id: s.id, open: () => go("oturumlar", { gorunum: "liste", oturum: s.id }) }))} />, text: `Son 30 günde ${list.length} şüpheli giriş var.`, actions: [{ label: "Oturumlarda aç", run: () => go("oturumlar", { gorunum: "liste", durum: "supheli" }) }] } : { text: "Şüpheli giriş yok." } }
function busiest() {
  const n = sessions().reduce((m, s) => m.set(s.app, (m.get(s.app) ?? 0) + 1), new Map()), list = APPS.map((a) => ({ a, n: n.get(a.id) ?? 0 })).sort((p, q) => q.n - p.n)
  return { visual: <Lines rows={list.map(({ a, n: v }) => ({ id: a.id, mark: <AppMark id={a.id} size={32} tip={false} />, name: a.short, sub: a.does, end: <small>{num(v)}</small>, open: () => go("yetkiler", { gorunum: "uygulamalar", app: a.id }) }))} />, text: `${list[0].a.short} önde: 30 günde ${num(list[0].n)} oturum.`, actions: [{ label: "Uygulamaları aç", run: () => go("genel", { gorunum: "uygulamalar" }) }] }
}
/** Kişi: açabildiği uygulamalar, durumu, son girişi */
const one = (u) => ({ visual: <><Face name={u.name} size={64} tip={false} /><span className="ad-imler">{APPS.map((a) => <AppMark key={a.id} id={a.id} size={30} off={u.levels[a.id] === "yok"} />)}</span></>, text: `${u.name}, ${u.role}: ${u.open.length} uygulama, ${STATE_NAMES[stateOf(u)].toLocaleLowerCase("tr")}.`, actions: [{ label: "Kişiyi aç", run: () => go(`kullanicilar/${u.id}`) }] })
const canOpen = (u, a) => { const l = u.levels[a.id], at = useOf(u.id, a.id); return { visual: <><Face name={u.name} size={64} tip={false} /><Level l={l} app={a.id} /></>, text: l === "yok" ? `${u.first} ${appAcc(a.id)} açamıyor.` : `${u.first} ${appAcc(a.id)} ${level(l).label.toLocaleLowerCase("tr")}${at ? `, son açtığı ${rel(new Date(at))}` : ""}.`, actions: [{ label: "Erişimini değiştir", run: () => go(`kullanicilar/${u.id}`) }] } }
const team = (u) => { const list = reports(u.id); return { visual: <Lines rows={list.map((x) => man(x, x.title))} />, text: list.length ? `${toWhom(u.first)} ${list.length} kişi bağlı.` : `${toWhom(u.first)} bağlı kimse yok.`, actions: [{ label: "Şemada aç", run: () => go("organizasyon", { gorunum: "sema", kim: u.id }) }] } }

export function answer(q, plain = fold(q)) {
  const has = (...w) => w.some((x) => plain.includes(x)), word = (s) => new RegExp(`\\b${fold(s)}`).test(plain), a = APPS.slice(1).find((x) => word(x.word)) ?? (/\btyro\b/.test(plain) ? APPS[0] : null)
  const u = users().find((x) => word(x.name)) ?? users().filter((x) => word(x.first)).sort((x, y) => (reports(y.id).length - reports(x.id).length))[0]
  if (u && has("bagli", "ekib")) return team(u)
  if (u && a) return canOpen(u, a)
  if (has("hata", "bozuk", "sorun")) return broken(a)
  if (has("talep", "bekle", "istiyor")) return asking()
  if (has("supheli", "garip", "alisilmadik")) return strange()
  if (has("girmeyen", "girmiyor", "girmedi", "uzun suredir")) return away()
  if (has("en cok kullan", "en yogun", "hangi uygulama")) return busiest()
  if (a && has("yonet")) return reachOf(a, "yonetir")
  if (a && has("duzenl")) return reachOf(a, "duzenler")
  if (a) return reachOf(a)
  if (has("iceride", "icinde", "su an", "simdi")) return inside()
  if (has("dun")) return dayOf(1)
  if (has("bugun", "kac kisi", "kac oturum")) return dayOf(0)
  return u ? one(u) : null
}
const items = () => [
  ...users().map((u) => ({ id: u.id, group: "Kişi", label: u.name, hint: u.title, words: `${u.unit} ${u.role}`, mark: <Face name={u.name} size={22} tip={false} />, deep: true, run: () => go(`kullanicilar/${u.id}`) })),
  ...errors().map((e) => ({ id: e.id, group: "Hata", label: e.title, hint: appOf(e.app).short, words: e.page, mark: <AppMark id={e.app} size={22} tip={false} />, deep: true, run: () => go(`hatalar/${e.id}`) })),
  ...APPS.map((a) => ({ id: `y-${a.id}`, group: "Yetki", label: `${a.short} yetkileri`, hint: a.does, mark: <AppMark id={a.id} size={22} tip={false} />, deep: true, run: () => go("yetkiler", { gorunum: "uygulamalar", app: a.id }) })),
]
const box = { answer, chips: CHIPS }
export function useAsk() { box.items = useSel(items); return box }
