// Genel bakış: dört rakam, uygulamaların günü ve içindeki yüzler, bekleyen işler, son 30 gün. Kim ne kullanıyor, sorun var mı, benden ne bekleniyor.
import { useState } from "react"
import { clock, Face, Faces, go, iso, num, rel, toast, useSize } from "@tyro/ui"
import { Big, bend, Card, Key, Page, Section } from "@tyro/ui/look.jsx"
import { Jobs, Trend } from "@tyro/ui/work.jsx"
import { APPS, app as appOf, appAcc, approve, assign, askAgain, daily, daysAway, errorApps, freeHand, liveIn, minutes, NOW, openErrors, requests, sessions, setOff, todaySum, TODAY, userOf, users, useSel } from "@/state/index.js"
import { useLook } from "@/state/route.js"
import { idle, useHint } from "@/state/insights.jsx"
import { span, toWhom } from "@/state/words.js"
import { AppMark } from "@/look/parts.jsx"
import { Ridges } from "./Overview.Ridges.jsx"
import "./Overview.css"

const LOOKS = [{ id: "pano", label: "Pano" }, { id: "uygulamalar", label: "Uygulamalar" }, { id: "kisiler", label: "Kişiler" }]

export function Overview() {
  const [look, setLook] = useLook("genel", LOOKS), hint = useHint("bos", "giris", "iki")
  return <Page name="Genel bakış" looks={LOOKS} look={look} onLook={setLook} flow hint={look === "pano" ? hint : null}>{look === "pano" ? <Board /> : look === "uygulamalar" ? <Apps /> : <Today />}</Page>
}

/** Özet rakam: sağında küçük seyir ya da ilgili yüzler ve işaretler */
const Kpi = ({ name, v, note, data, side, onClick }) => <button type="button" className="gb-kpi" onClick={onClick}><label>{name}</label><Big>{v}</Big><p>{note}</p><span>{side || (data && <Trend data={data} w={84} h={34} tone="var(--fv-cast)" fill />)}</span></button>

function Board() {
  const t = useSel(todaySum), days = useSel(daily), errs = useSel(openErrors), asks = useSel(requests), work = days.filter((d) => d.workday).slice(-12), lone = errs.filter((e) => !e.owner).length
  return <>
    <div className="gb-rakam" data-light="rakamlar">
      <Kpi name="Bugün aktif kişi" v={num(t.people)} note={`Her günkü ${t.usual.people}`} data={work.map((d) => d.who.size)} onClick={() => go("genel", { gorunum: "kisiler" })} />
      <Kpi name="Oturum" v={num(t.n)} note={`Her günkü ${t.usual.n}`} data={work.map((d) => d.n)} onClick={() => go("oturumlar", { gorunum: "liste", gun: "bugun" })} />
      <Kpi name="Açık hata" v={num(errs.length)} note={lone ? `${lone} tanesi sahipsiz` : "Hepsine bakılıyor"} onClick={() => go("hatalar", { gorunum: "liste" })} side={[...new Set(errs.map((e) => e.app))].slice(0, 3).map((a) => <AppMark key={a} id={a} size={28} />)} />
      <Kpi name="Bekleyen talep" v={num(asks.length)} note={asks[0] ? `En eskisi ${rel(new Date(Math.min(...asks.map((r) => r.at))))}` : "Bekleyen yok"} onClick={() => go("yetkiler", { gorunum: "tablo" })} side={asks.length > 0 && <Faces people={asks.map((r) => userOf(r.who))} max={3} size={30} />} />
    </div>
    <Section name="Şu an kim nerede?" light="seritler" side={<Key items={[["Bugün", "kutu", "var(--fv-cast)"], ["Her günkü", "kutu", "var(--fv-band)"]]} />}><Ridges /></Section>
    <div className="fv-altin gb-alt">
      <Section name="Senden beklenenler" light="isler"><Card><Waiting /></Card></Section>
      <Section name="Son 30 gün" light="otuz"><Card><Month /></Card></Section>
    </div>
  </>
}

/** Talepler, sahipsiz hatalar, şüpheli giriş, uzun süredir girmeyenler: satırda tek düğme */
function Waiting() {
  const list = useSel(() => {
    const out = requests().map((r) => { const u = userOf(r.who); return { id: r.id, mark: <Face name={u.name} size={36} tip={false} />, name: u.name, text: `${appAcc(r.app)} görmek istiyor`, value: r.real ? "Yeni" : rel(new Date(r.at)), label: "Onayla", open: () => go("yetkiler", { gorunum: "tablo" }), run: () => toast(`${u.first} artık ${appAcc(r.app)} açabilir`, { undo: approve(r.id) }) } })
    for (const [i, e] of openErrors().filter((x) => !x.owner).slice(0, 2).entries()) { const who = userOf(freeHand(i)); out.push({ id: e.id, mark: <AppMark id={e.app} size={36} />, name: e.title, text: `${e.people.length} kişide, sorumlusu yok`, value: `${e.n} kez`, tone: e.people.length > 6 ? "kotu" : undefined, label: `${toWhom(who.first)} ver`, open: () => go(`hatalar/${e.id}`), run: () => toast(`${who.first} bakıyor`, { undo: assign(e, who.id) }) }) }
    const s = sessions().find((x) => x.odd && NOW - x.at < 7 * 864e5 && !(userOf(x.who)?.again > x.at))
    if (s) { const u = userOf(s.who); out.push({ id: s.id, mark: <Face name={u.name} size={36} tip={false} />, name: u.name, text: s.odd.kind === "saat" ? "Alışılmadık saatte girdi" : "Alışılmadık yerden girdi", value: s.odd.kind === "saat" ? clock(new Date(s.at)) : s.city, tone: "uyari", label: "Yeniden girsin", open: () => go("oturumlar", { gorunum: "liste", oturum: s.id }), run: () => toast(`${u.first} yeniden giriş yapacak`, { undo: askAgain(u.id) }) }) }
    const away = idle()
    if (away.length) out.push({ id: "uzak", mark: <Face name={away[0].name} size={36} tip={false} />, name: `${away.length} kişi bir aydır girmedi`, text: away.map((u) => u.first).join(", "), value: `${Math.max(...away.map(daysAway))} gün`, label: "Pasife al", open: () => go("kullanicilar", { gorunum: "liste", durum: "uzak" }), run: () => toast(`${away.length} kişi pasif`, { undo: setOff(away.map((u) => u.id), true) }) })
    return out
  })
  return <Jobs list={list} n={6} big empty="Bekleyen iş kalmadı" />
}

/** Günde kaç kişi girdi: bugün koyu, tatil ince */
function Month() {
  const days = useSel(daily), [ref, { w, h }] = useSize(), [hot, set] = useState(null), top = Math.max(...days.map((d) => d.who.size), 1), B = 26, T = 54, step = w / days.length, Y = (v) => T + (1 - v / top) * (h - T - B), i = hot ?? days.length - 1, d = days[i]
  return <div ref={ref} className="gb-ay" onMouseLeave={() => set(null)}>{w > 0 && <>
    <p><strong>{d.who.size}</strong><span>{i === days.length - 1 ? "bugün" : new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" }).format(d.d)}<small>{d.n} oturum</small></span></p>
    <svg width={w} height={h} aria-hidden="true">{days.map((x, k) => { const bw = Math.min(16, step * 0.62), q = Math.max(3, h - B - Y(x.who.size)); return <rect key={k} x={step * (k + 0.5) - bw / 2} y={h - B - q} width={bw} height={q} rx={Math.min(5, bw / 2)} fill={k === i ? "var(--fv-cast)" : x.workday ? "var(--fv-bar)" : "var(--fv-rest)"} opacity={k === i || hot == null ? 1 : 0.55} /> })}
      {days.map((x, k) => (days.length - 1 - k) % 7 === 0 && <text key={k} x={step * (k + 0.5)} y={h - 6} textAnchor={k === days.length - 1 ? "end" : "middle"} dx={k === days.length - 1 ? step / 2 : 0} className="fv-eks">{k === days.length - 1 ? "Bugün" : new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(x.d)}</text>)}</svg>
    <div className="fv-hits" style={{ left: 0, right: 0 }}>{days.map((x, k) => <button key={k} type="button" aria-label={`${iso(x.d)}: ${x.who.size} kişi`} onMouseEnter={() => set(k)} onFocus={() => set(k)} onBlur={() => set(null)} onClick={() => go("oturumlar", { gorunum: "liste", gun: iso(x.d) })} />)}</div>
  </>}</div>
}

// ── Uygulamalar: her kart kendi ışığında ──
function Apps() {
  const all = useSel(users), days = useSel(daily), errs = useSel(errorApps), list = useSel(sessions)
  return <div className="gb-uyg" data-light="kartlar">{APPS.map((a) => { const used = new Set(list.filter((s) => s.app === a.id).map((s) => s.who)).size, can = all.filter((u) => u.levels[a.id] !== "yok").length, live = liveIn(a.id), open = errs.find((e) => e.app === a.id)?.open ?? 0, work = days.filter((d) => d.workday).map((d) => d.apps[a.id] ?? 0); return (
    <button key={a.id} type="button" className="fv-kart gb-kart" style={{ "--u": a.tone }} onClick={() => go("yetkiler", { gorunum: "uygulamalar", app: a.id })}>
      <span className="gb-kart-bas"><AppMark id={a.id} size={42} tip={false} /><span><b>{a.short}</b><small>{a.does}</small></span>{open > 0 && <span className="fv-durum" data-t="uyari">{open} hata</span>}</span>
      <span className="gb-kart-sayi"><strong data-tip="Son 30 gün">{used}</strong><small>kişi girdi, {can} kişiye açık</small></span>
      <Wave data={work} />
      <span className="gb-kart-kim">{live.length ? <>{live.slice(0, 6).map((s) => <Face key={s.id} name={userOf(s.who).name} size={28} />)}<small>şu an içinde</small></> : <small>Şu an kimse yok</small>}</span>
    </button>) })}</div>
}
function Wave({ data }) {
  const [ref, { w }] = useSize(), h = 62, top = Math.max(...data, 1), p = data.map((v, i) => [(i / (data.length - 1)) * w, 6 + (1 - v / top) * (h - 10)])
  return <span ref={ref} className="gb-dalga">{w > 0 && <svg width={w} height={h} aria-hidden="true"><path d={`${bend(p)}L${w} ${h}L0 ${h}Z`} style={{ fill: "color-mix(in srgb, var(--u) var(--ad-tint), var(--ty-paper))" }} /><path d={bend(p)} style={{ fill: "none", stroke: "var(--u)", strokeWidth: 2.2, strokeLinecap: "round" }} /></svg>}</span>
}

// ── Kişiler: bugün kim, saat kaçta, nerede ──
function Today() {
  const [more, setMore] = useState(false), list = useSel(sessions).filter((s) => s.at >= TODAY.getTime()), [ref, { w }] = useSize(), t0 = TODAY.getTime(), from = Math.min(7, new Date(NOW).getHours()), to = Math.max(21, Math.min(24, new Date(NOW).getHours() + 1)), L = w > 700 ? 210 : 118, R = w > 700 ? 76 : 8, X = (t) => L + (((t - t0) / 36e5 - from) / (to - from)) * (w - L - R)
  const rows = [...list.reduce((m, s) => { m.has(s.who) ? m.get(s.who).push(s) : m.set(s.who, [s]); return m }, new Map())].map(([who, ss]) => ({ u: userOf(who), ss, live: ss.some((s) => s.end === null), mins: ss.reduce((a, s) => a + minutes(s), 0) })).sort((a, b) => b.live - a.live || b.ss[0].at - a.ss[0].at), shown = more ? rows : rows.slice(0, 16), hours = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((h) => (h - from) % (w > 700 ? 2 : 4) === 0), used = APPS.filter((a) => list.some((s) => s.app === a.id))
  return <Section name={`Bugün ${rows.length} kişi girdi`} note={`${rows.filter((r) => r.live).length} kişi şu an içinde`} side={<ul className="gb-lej">{used.map((a) => <li key={a.id}><AppMark id={a.id} size={20} tip={false} />{a.short}</li>)}</ul>} light="zaman"><Card className="gb-zaman"><div ref={ref}>{w > 0 && <>
    <div className="gb-saat">{hours.map((h) => <span key={h} style={{ left: X(t0 + h * 36e5) }}>{String(h).padStart(2, "0")}</span>)}</div>
    <ul>{shown.map((r) => <li key={r.u.id}><button type="button" onClick={() => go(`kullanicilar/${r.u.id}`)} aria-label={`${r.u.name}, ${r.ss.length} oturum`}>
      <span className="fw-kim" style={{ width: L - 16 }}><Face name={r.u.name} size={30} tip={false} /><span><b>{r.u.name}</b>{w > 700 && <small>{r.u.unit}</small>}</span></span>
      {r.ss.map((s) => { const a = Math.max(L, X(s.at)), b = Math.min(w - R, X(s.end ?? NOW)); return b > a - 1 && <i key={s.id} style={{ left: a, width: Math.max(8, b - a), "--u": appOf(s.app).tone }} data-canli={s.end === null || undefined} data-tip={`${appOf(s.app).short} · ${clock(new Date(s.at))}${s.end ? ` ile ${clock(new Date(s.end))} arası` : "'den beri"}`} /> })}
      {w > 700 && <em>{span(r.mins)}</em>}
    </button></li>)}</ul><u className="gb-simdi" style={{ left: X(NOW) }} aria-hidden="true" /></>}</div>{rows.length > shown.length && <button type="button" className="fw-daha" onClick={() => setMore(true)}>{rows.length - shown.length} kişi daha</button>}</Card></Section>
}
