// Oturumlar: liste (kim, nereye, ne zaman, kaç dakika), yoğunluk (gün × saat), cihazlar ve yerler. Bu tarayıcının gerçek oturumları da burada.
import { lazy, Suspense, useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, clock, day, Face, Faces, go, iso, Lens, num, pct, rel } from "@tyro/ui"
import { Card, Export, None, Page, Table } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { app as appOf, APPS, askAgain, DAYS, DEVICES, endSessions, minutes, NOW, PANEL, punch, say, sessionOf, sessions, sessionsOf, TODAY, userOf, users, useSel } from "@/state/index.js"
import { finder, setQuery, useLook, useSift } from "@/state/route.js"
import { useHint } from "@/state/insights.jsx"
import { span } from "@/state/words.js"
import { AppMark, Here, Who } from "@/look/parts.jsx"
import { DeviceArt } from "./Sessions.Art.jsx"
import "./Sessions.css"

const Places = lazy(() => import("./Sessions.Map.jsx").then((m) => ({ default: m.Places })))
const LOOKS = [{ id: "liste", label: "Liste" }, { id: "yogunluk", label: "Yoğunluk" }, { id: "cihazlar", label: "Cihazlar" }]
export const WEEK = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"]
const two = (n) => String(n).padStart(2, "0"), DAY = 864e5
/** Gün süzgeci: bugün · dün · son 7 gün · belli bir gün (2026-12-29) */
const inDay = (t, g) => !g || (g === "bugun" ? t >= TODAY.getTime() : g === "dun" ? t >= TODAY.getTime() - DAY && t < TODAY.getTime() : g === "hafta" ? t >= TODAY.getTime() - 6 * DAY : iso(new Date(t)) === g)
/** Saat süzgeci "1-9": salı, 09 ile 10 arası · "1-0": gece, 00 ile 07 arası tek dilim */
const DAWN = 7, slotOf = (h) => (h < DAWN ? 0 : h), slotName = (h) => (h === 0 ? "gece" : `${two(h)}.00`)
const inHour = (t, s) => { if (!s) return true; const [d, h] = s.split("-").map(Number), x = new Date(t); return (x.getDay() + 6) % 7 === d && slotOf(x.getHours()) === h }
const STATE = { icinde: "İçinde", supheli: "Şüpheli", burasi: "Bu tarayıcı" }
const stateIs = (s, d) => !d || (d === "icinde" ? s.end === null : d === "supheli" ? !!s.odd : !!s.here)

export function Sessions() {
  const [look, setLook] = useLook("oturumlar", LOOKS), all = useSel(sessions), sift = useSift(), hint = useHint("giris", "iki"), ok = finder(sift.q)
  const rows = all.filter((s) => (!sift.q || ok(userOf(s.who)?.name ?? "", appOf(s.app).name, s.city, s.browser)) && (!sift.app || s.app === sift.app) && inDay(s.at, sift.gun) && (!sift.cihaz || s.device === sift.cihaz) && (!sift.sehir || s.city === sift.sehir) && stateIs(s, sift.durum) && inHour(s.at, sift.saat))
  const live = new Set(all.filter((s) => s.end === null).map((s) => s.who)).size, one = new URLSearchParams(location.hash.split("?")[1]).get("oturum"), [d, h] = (sift.saat ?? "").split("-").map(Number)
  const days = [{ id: "bugun", label: "Bugün" }, { id: "dun", label: "Dün" }, { id: "hafta", label: "Son 7 gün" }, ...(sift.gun && !["bugun", "dun", "hafta"].includes(sift.gun) ? [{ id: sift.gun, label: day(new Date(`${sift.gun}T00:00`)) }] : [])]
  return (
    <Page name="Oturumlar" sub={`${num(live)} kişi içinde`} looks={LOOKS} look={look} onLook={setLook} flow={look !== "liste"} hint={look === "liste" && !sift.on ? hint : null}
      acts={<Export file="tyro oturumlar" sheet="Oturumlar" columns={[{ title: "Kişi", get: (s) => userOf(s.who)?.name ?? "", width: 24 }, { title: "Uygulama", get: (s) => appOf(s.app).name, width: 18 }, { title: "Giriş", get: (s) => new Date(s.at), width: 18 }, { title: "Dakika", get: minutes, width: 10 }, { title: "Cihaz", get: (s) => DEVICES[s.device], width: 12 }, { title: "Tarayıcı", key: "browser", width: 14 }, { title: "Şehir", key: "city", width: 14 }, { title: "Not", get: (s) => s.odd?.text ?? "", width: 60 }]} rows={rows} />}
      bar={<SiftBar sift={sift} find="Kişi, uygulama, şehir" hits={(t) => users().filter((u) => finder(t)(u.name)).slice(0, 6).map((u) => ({ id: u.id, label: u.name, kind: u.unit, mark: <Face name={u.name} size={22} tip={false} />, run: () => sift.set({ q: u.name }) }))} picks={[{ key: "app", label: "Uygulama", all: "Bütün uygulamalar", options: [...APPS, PANEL].map((a) => ({ id: a.id, label: a.short })) }, { key: "gun", label: "Gün", all: "Son 30 gün", options: days }, ...(look === "cihazlar" ? [] : [{ key: "cihaz", label: "Cihaz", all: "Her cihaz", options: Object.entries(DEVICES).map(([id, label]) => ({ id, label })) }]), { key: "durum", label: "Durum", all: "Her durum", options: Object.entries(STATE).map(([id, label]) => ({ id, label, hint: all.filter((s) => stateIs(s, id)).length })) }]}>
        {sift.saat && <Button kind="soft" icon={Cancel01Icon} onClick={() => sift.set({ saat: null })}>{WEEK[d]} {slotName(h)}</Button>}{sift.sehir && <Button kind="soft" icon={Cancel01Icon} onClick={() => sift.set({ sehir: null })}>{sift.sehir}</Button>}
      </SiftBar>}>
      {!rows.length ? <Card><None onClear={sift.clear} /></Card> : look === "liste" ? <List rows={rows} why={sift.durum === "supheli"} /> : look === "yogunluk" ? <Punch rows={rows} app={sift.app} gun={sift.gun} /> : <Gear rows={rows} />}
      <One id={one} />
    </Page>
  )
}

/** Süre: çubuk dört saate göre; içindeyse uygulamanın ışığında */
const Long = ({ s }) => <span className="ot-sure" style={{ "--u": appOf(s.app).tone }} data-canli={s.end === null || undefined}><i><u style={{ width: `${Math.min(100, Math.max(4, (minutes(s) / 210) * 100))}%` }} /></i>{s.end === null ? "içinde" : span(minutes(s))}</span>
function List({ rows, why }) {
  return <Card light="liste"><Table key={why} min={58} label="Oturumlar" rows={rows} onPick={(s) => setQuery({ oturum: s.id })} columns={[
    { key: "who", title: "Kişi", width: "22%", get: (s) => userOf(s.who)?.name ?? "", render: (s) => <Who id={s.who} size={32} /> },
    { key: "app", title: "Uygulama", width: "15%", get: (s) => appOf(s.app).short, render: (s) => <span className="ot-uyg"><AppMark id={s.app} size={26} tip={false} />{appOf(s.app).short}</span> },
    { key: "at", title: "Giriş", width: "14%", get: (s) => -s.at, render: (s) => <span className="ad-tab">{s.at >= TODAY.getTime() ? "Bugün" : day(new Date(s.at))}, {clock(new Date(s.at))}</span> },
    ...(why ? [{ key: "why", title: "Neden şüpheli", width: "49%", get: (s) => s.odd.text, render: (s) => <span className="ot-neden"><span className="fv-durum" data-t="uyari">{s.odd.kind === "saat" ? "Gece girişi" : "Başka şehir"}</span>{s.odd.text}</span> }] : [
    { key: "long", title: "Süre", width: "17%", get: (s) => -minutes(s), render: (s) => <Long s={s} /> },
    { key: "gear", title: "Cihaz ve yer", width: "16%", get: (s) => `${DEVICES[s.device]} ${s.city}`, render: (s) => <span>{DEVICES[s.device]}<small className="ad-soluk">, {s.city}</small></span> },
    { key: "note", title: "", sort: false, width: "16%", get: (s) => (s.odd ? 0 : s.here ? 1 : 2), render: (s) => (s.here ? <Here /> : s.odd ? <span className="ot-neden" data-tip={s.odd.text}><span className="fv-durum" data-t="uyari">Şüpheli</span><small>{s.odd.kind === "saat" ? "gece girişi" : "başka şehir"}</small></span> : s.closed ? <span className="ad-soluk">Kapatıldı</span> : null) }]),
  ]} /></Card>
}

/** Tek oturum: ne zaman, nereden, neden şüpheli; o günün öteki oturumlarıyla */
function One({ id }) {
  useSel(sessions)
  const s = id && sessionOf(id), u = s && userOf(s.who), close = () => setQuery({ oturum: null })
  if (!s || !u) return <Lens open={false} onClose={close} />
  const d0 = new Date(s.at).setHours(0, 0, 0, 0), same = sessionsOf(s.who).filter((x) => x.at >= d0 && x.at < d0 + DAY).sort((a, b) => a.at - b.at), from = Math.min(7, ...same.map((x) => new Date(x.at).getHours())), to = Math.min(24, Math.max(20, ...same.map((x) => ((x.end ?? NOW) - d0) / 36e5))), X = (t) => (((t - d0) / 36e5 - from) / (to - from)) * 100
  const asked = u.again > s.at
  return <Lens open onClose={close} id={id} mark={<Face name={u.name} size={40} tip={false} />} title={u.name} sub={`${appOf(s.app).name}, ${s.at >= TODAY.getTime() ? "bugün" : day(new Date(s.at))} ${clock(new Date(s.at))}`}
    foot={<div className="ad-ayak"><Button kind="ghost" onClick={() => go(`kullanicilar/${u.id}`)}>Kişiyi aç</Button>{s.odd && !asked && <Button kind={s.end === null ? "soft" : "ink"} onClick={() => say(`${u.first} yeniden giriş yapacak`, askAgain(u.id))}>Yeniden giriş iste</Button>}{s.end === null && !s.here && <Button kind="ink" onClick={() => say(`${u.first}: ${appOf(s.app).short} oturumu kapandı`, endSessions([s]))}>Oturumu kapat</Button>}</div>}>
    <div className="ot-tek" style={{ "--u": appOf(s.app).tone }}>
      {s.odd && <div className="ot-supheli"><b>Neden şüpheli?</b><p>{s.odd.text}.</p>{asked && <small>Yeniden giriş istendi, {rel(new Date(u.again))}</small>}</div>}
      <div className="ot-sayi"><strong>{s.end === null ? "İçinde" : span(minutes(s))}</strong><span>{s.end === null ? `${span(minutes(s))} oldu` : `${clock(new Date(s.at))} ile ${clock(new Date(s.end))} arası`}{s.here && <Here />}</span></div>
      <div className="ot-gun"><h4>O gün</h4><div>{same.map((x) => <button key={x.id} type="button" aria-pressed={x.id === s.id} aria-label={`${appOf(x.app).short}, ${clock(new Date(x.at))}`} data-tip={`${appOf(x.app).short} · ${clock(new Date(x.at))}, ${span(minutes(x))}`} onClick={() => setQuery({ oturum: x.id })} style={{ left: `${X(x.at)}%`, width: `${Math.max(2.5, X(x.end ?? NOW) - X(x.at))}%`, "--u": appOf(x.app).tone }}><i /></button>)}</div><p><span>{two(from)}.00</span><span>{two(Math.round(to) % 24)}.00</span></p></div>
      <dl><div><dt>Cihaz</dt><dd><DeviceArt id={s.device} w={54} />{DEVICES[s.device]}, {s.browser}</dd></div><div><dt>Yer</dt><dd>{s.city}{s.office ? ", ofisten" : s.here ? "" : ", ofis dışından"}</dd></div></dl>
    </div>
  </Lens>
}

// ── Yoğunluk: haftanın hangi günü, hangi saati ──
function Punch({ rows, app, gun }) {
  const g = punch(rows).map((d) => d.reduce((m, h, i) => { m[slotOf(i)] = [...(m[slotOf(i)] ?? []), ...h]; return m }, {})), [hot, set] = useState(null), hours = [0, ...Array.from({ length: 24 - DAWN }, (_, i) => i + DAWN)].filter((h) => (h >= 7 && h <= 19) || g.some((d) => d[h].length))
  // Otuz günde bir gün dört, öteki beş kez geçer: daire, o günün bir tanesine düşen giriştir
  const times = WEEK.map((_, i) => DAYS.filter((d) => (d.getDay() + 6) % 7 === i && inDay(d.getTime(), gun)).length || 1), avg = (i, h) => g[i][h].length / times[i], flat = WEEK.flatMap((_, i) => hours.map((h) => ({ i, h, n: avg(i, h) }))), top = Math.max(...flat.map((x) => x.n), 0.01), peak = flat.reduce((a, b) => (b.n > a.n ? b : a))
  const on = hot ?? peak, list = g[on.i][on.h], ppl = [...new Set(list.map((s) => s.who))].map(userOf).filter(Boolean), dayN = g.map((d, i) => Object.values(d).reduce((a, h) => a + h.length, 0) / times[i]), dayTop = Math.max(...dayN, 1), one = (v) => num(v, v < 10 && v % 1 ? 1 : 0)
  const byApp = [...list.reduce((m, s) => m.set(s.app, (m.get(s.app) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]), tone = app ? appOf(app).tone : "var(--fv-cast)", see = (i, h) => go("oturumlar", { gorunum: "liste", saat: `${i}-${h}`, app, gun })
  return <div className="ot-yogun" style={{ "--u": tone }}>
    <Card className="ot-izgara" light="izgara"><div className="ot-delik" style={{ "--n": hours.length }} onMouseLeave={() => set(null)}>
      <span />{hours.map((h) => <b key={h} data-on={h === on.h || undefined}>{h === 0 ? "Gece" : two(h)}</b>)}<b className="ot-gunde">günde</b>
      {WEEK.map((name, i) => [<strong key={name} data-on={i === on.i || undefined}>{name}</strong>, ...hours.map((h) => { const n = g[i][h].length, r = Math.sqrt(avg(i, h) / top); return <button key={`${i}-${h}`} type="button" disabled={!n} data-on={(i === on.i && h === on.h) || undefined} aria-label={`${name} ${slotName(h)}, ${n} giriş`} onMouseEnter={() => set({ i, h })} onFocus={() => set({ i, h })} onClick={() => see(i, h)}>{n > 0 && <i style={{ "--r": `${Math.max(0.4375, r * 2.5)}rem`, "--k": `${26 + r * 74}%` }} />}</button> }), <em key={`${name}-n`}><i style={{ width: `${(dayN[i] / dayTop) * 100}%` }} /><span>{num(dayN[i])}</span></em>])}
    </div></Card>
    <Card className="ot-an" light="an"><div>
      <p>{hot ? "Bu dilimde" : "En kalabalık dilim"}</p><h3>{WEEK[on.i]}, {slotName(on.h)}</h3><div className="ot-sayi"><strong>{one(avg(on.i, on.h))}</strong><span>giriş, bir günde</span></div>
      <ul>{byApp.slice(0, 5).map(([id, n]) => <li key={id} style={{ "--u": appOf(id).tone }}><AppMark id={id} size={26} tip={false} /><span>{appOf(id).short}</span><i><u style={{ width: `${(n / byApp[0][1]) * 100}%` }} /></i><em>{one(n / times[on.i])}</em></li>)}</ul>
      <Faces people={ppl} max={7} size={30} /><Button onClick={() => see(on.i, on.h)}>{num(list.length)} girişi gör</Button>
    </div></Card>
  </div>
}

// ── Cihazlar: neyle ve nereden giriyorlar ──
function Gear({ rows }) {
  const by = (k) => [...rows.reduce((m, s) => m.set(s[k], (m.get(s[k]) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]), dev = by("device"), web = by("browser"), inn = rows.filter((s) => s.office).length, top = web[0]?.[1] ?? 1
  return <div className="ot-cihaz">
    <div className="ot-uclu" data-light="cihazlar">{dev.map(([id, n]) => { const who = [...new Set(rows.filter((s) => s.device === id).map((s) => s.who))].map(userOf).filter(Boolean), late = rows.filter((s) => s.device === id && (new Date(s.at).getHours() >= 18 || new Date(s.at).getHours() < 7)).length; return <button key={id} type="button" className="fv-kart ot-alet" onClick={() => go("oturumlar", { gorunum: "liste", cihaz: id })}><DeviceArt id={id} w={132} fill={n / rows.length} /><span><small>{DEVICES[id]}</small><strong>{pct(n / rows.length, 0)}</strong><small>{num(n)} oturum, {who.length} kişi</small>{late / n > 0.25 && <small>{pct(late / n, 0)} mesai dışında</small>}</span></button> })}</div>
    <div className="fv-altin">
      <Card name="Nereden giriliyor?" light="harita"><Suspense fallback={<div className="ot-harita" />}><Places rows={rows} /></Suspense></Card>
      <Card name="Ofisten mi, dışarıdan mı?" light="tarayici"><div className="ot-ofis"><i style={{ width: `${(inn / rows.length) * 100}%` }} /><p><span><strong>{pct(inn / rows.length, 0)}</strong><small>ofisten</small></span><span><strong>{pct(1 - inn / rows.length, 0)}</strong><small>dışarıdan</small></span></p></div><h4 className="ot-alt">Tarayıcı</h4><ul className="ot-web">{web.map(([b, n], i) => <li key={b}><b>{b}</b><i><u style={{ width: `${(n / top) * 100}%`, opacity: 1 - i * 0.16 }} /></i><em>{pct(n / rows.length, 0)}</em></li>)}</ul></Card>
    </div>
  </div>
}
